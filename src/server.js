import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import process from 'node:process';
import { createStore, ValidationError } from './store.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, '..', 'public');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const MAX_BODY_BYTES = 1_000_000;

function sendJson(res, status, body) {
  if (body === null) {
    res.writeHead(status);
    res.end();
    return;
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > MAX_BODY_BYTES) {
        reject(new ValidationError('payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function sendStatic(res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const safePath = normalize(join(PUBLIC_DIR, rel));
  if (safePath !== PUBLIC_DIR && !safePath.startsWith(PUBLIC_DIR + '/')) {
    return sendJson(res, 403, { error: 'forbidden' });
  }
  try {
    const data = await readFile(safePath);
    const type = CONTENT_TYPES[extname(safePath)] ?? 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'not found' });
  }
}

/** Build the request handler around a store so tests can inject their own state. */
export function createApp(store = createStore()) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
      const { pathname } = url;

      if (pathname === '/health') {
        return sendJson(res, 200, { status: 'ok', tasks: store.size });
      }

      if (pathname === '/api/tasks') {
        if (req.method === 'GET') {
          return sendJson(res, 200, { tasks: store.list() });
        }
        if (req.method === 'POST') {
          const task = store.add(await readJson(req));
          return sendJson(res, 201, { task });
        }
        return sendJson(res, 405, { error: 'method not allowed' });
      }

      const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
      if (taskMatch) {
        const id = decodeURIComponent(taskMatch[1]);
        if (req.method === 'PATCH') {
          const task = store.update(id, await readJson(req));
          return task
            ? sendJson(res, 200, { task })
            : sendJson(res, 404, { error: 'not found' });
        }
        if (req.method === 'DELETE') {
          return store.remove(id)
            ? sendJson(res, 204, null)
            : sendJson(res, 404, { error: 'not found' });
        }
        return sendJson(res, 405, { error: 'method not allowed' });
      }

      if (req.method === 'GET') {
        return await sendStatic(res, pathname);
      }

      return sendJson(res, 404, { error: 'not found' });
    } catch (err) {
      if (err instanceof ValidationError) {
        return sendJson(res, 400, { error: err.message });
      }
      if (err instanceof SyntaxError) {
        return sendJson(res, 400, { error: 'invalid JSON body' });
      }
      return sendJson(res, 500, { error: 'internal server error' });
    }
  };
}

export function startServer({ port = 3000, host = '0.0.0.0', store } = {}) {
  const server = createServer(createApp(store));
  return new Promise((resolve) => {
    server.listen(port, host, () => resolve(server));
  });
}

const isEntrypoint =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isEntrypoint) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '0.0.0.0';
  const store = createStore([
    { title: 'Welcome to perj — click the checkbox to complete me', done: false },
    { title: 'Add your own task using the field above', done: false },
  ]);
  startServer({ port, host, store }).then(() => {
    console.log(`perj listening on http://${host}:${port}`);
  });
}
