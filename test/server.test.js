import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { createStore } from '../src/store.js';

let server;
let baseUrl;

before(async () => {
  const store = createStore([{ title: 'seed task' }]);
  server = await startServer({ port: 0, host: '127.0.0.1', store });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(() => {
  server?.close();
});

test('GET /health reports status and task count', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.tasks, 1);
});

test('GET / serves the web UI', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  const html = await res.text();
  assert.match(html, /<title>perj/);
});

test('full task lifecycle over the API', async () => {
  const created = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'ship the environment' }),
  });
  assert.equal(created.status, 201);
  const { task } = await created.json();
  assert.equal(task.title, 'ship the environment');
  assert.equal(task.done, false);

  const patched = await fetch(`${baseUrl}/api/tasks/${task.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ done: true }),
  });
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).task.done, true);

  const listed = await fetch(`${baseUrl}/api/tasks`);
  const { tasks } = await listed.json();
  assert.ok(tasks.some((t) => t.id === task.id && t.done === true));

  const removed = await fetch(`${baseUrl}/api/tasks/${task.id}`, {
    method: 'DELETE',
  });
  assert.equal(removed.status, 204);

  const missing = await fetch(`${baseUrl}/api/tasks/${task.id}`, {
    method: 'DELETE',
  });
  assert.equal(missing.status, 404);
});

test('POST /api/tasks rejects an empty title', async () => {
  const res = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: '   ' }),
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'title is required');
});

test('unknown API route returns 404', async () => {
  const res = await fetch(`${baseUrl}/api/nope`);
  assert.equal(res.status, 404);
});
