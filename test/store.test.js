import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, ValidationError } from '../src/store.js';

test('add creates a task with defaults', () => {
  const store = createStore();
  const task = store.add({ title: 'write tests' });
  assert.equal(task.title, 'write tests');
  assert.equal(task.done, false);
  assert.ok(task.id);
  assert.ok(task.createdAt);
  assert.equal(store.size, 1);
});

test('add trims the title and rejects empty titles', () => {
  const store = createStore();
  assert.equal(store.add({ title: '  spaced  ' }).title, 'spaced');
  assert.throws(() => store.add({ title: '   ' }), ValidationError);
  assert.throws(() => store.add({}), ValidationError);
});

test('list returns tasks sorted by creation time', () => {
  const store = createStore([
    { title: 'first', createdAt: '2020-01-01T00:00:00.000Z' },
    { title: 'third', createdAt: '2020-03-01T00:00:00.000Z' },
    { title: 'second', createdAt: '2020-02-01T00:00:00.000Z' },
  ]);
  assert.deepEqual(
    store.list().map((t) => t.title),
    ['first', 'second', 'third'],
  );
});

test('update patches title and done, and returns null for missing ids', () => {
  const store = createStore();
  const task = store.add({ title: 'toggle me' });
  const updated = store.update(task.id, { done: true });
  assert.equal(updated.done, true);
  assert.equal(updated.title, 'toggle me');
  assert.equal(store.update('nope', { done: true }), null);
});

test('remove deletes a task and reports success', () => {
  const store = createStore();
  const task = store.add({ title: 'delete me' });
  assert.equal(store.remove(task.id), true);
  assert.equal(store.remove(task.id), false);
  assert.equal(store.size, 0);
});
