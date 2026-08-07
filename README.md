# perj

A minimal, **zero-dependency** task tracker built on the Node.js standard
library. It ships a small HTTP + JSON API and a single-page web UI, and is used
here as a working reference application for the Cloud Agent development
environment.

Because it has no third-party dependencies, it installs and runs completely
offline.

## Requirements

- Node.js >= 20 (developed against Node 22)

## Getting started

```bash
npm install      # no dependencies to fetch; sets up package metadata
npm start        # starts the server on http://localhost:3000
```

Then open <http://localhost:3000> and add, complete, and delete tasks.

The listening host/port can be overridden with the `HOST` and `PORT`
environment variables (defaults: `0.0.0.0:3000`).

## Scripts

| Command       | Description                                        |
| ------------- | -------------------------------------------------- |
| `npm start`   | Run the server.                                    |
| `npm run dev` | Run the server with `--watch` for auto-reload.     |
| `npm test`    | Run the unit and integration tests (`node --test`).|

## HTTP API

| Method   | Path               | Description                          |
| -------- | ------------------ | ------------------------------------ |
| `GET`    | `/health`          | Liveness check and task count.       |
| `GET`    | `/api/tasks`       | List all tasks.                      |
| `POST`   | `/api/tasks`       | Create a task (`{ "title": "..." }`).|
| `PATCH`  | `/api/tasks/:id`   | Update `title` and/or `done`.        |
| `DELETE` | `/api/tasks/:id`   | Delete a task.                       |

Example:

```bash
curl -s localhost:3000/api/tasks \
  -H 'content-type: application/json' \
  -d '{"title":"try perj"}'
```

## Project layout

```
src/server.js   HTTP server, routing, static file serving
src/store.js    In-memory task store (the only stateful piece)
public/         Web UI (HTML/CSS/JS, no build step)
test/           node:test unit and integration tests
```

## Cloud Agent environment

The development environment is defined in
[`.cursor/environment.json`](.cursor/environment.json): `npm install` prepares
the project and the `perj server` terminal runs `npm start` on port 3000.
