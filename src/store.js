import { randomUUID } from 'node:crypto';

export class ValidationError extends Error {}

function normalizeTask(input) {
  const now = new Date().toISOString();
  return {
    id: input.id ?? randomUUID(),
    title: String(input.title ?? '').trim(),
    done: Boolean(input.done ?? false),
    createdAt: input.createdAt ?? now,
  };
}

/**
 * In-memory task store. State lives for the lifetime of the process, which is
 * all this demo needs; swapping in a durable backend would only touch this file.
 */
export function createStore(seed = []) {
  const tasks = new Map();

  for (const entry of seed) {
    const task = normalizeTask(entry);
    tasks.set(task.id, task);
  }

  return {
    list() {
      return [...tasks.values()].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      );
    },

    get(id) {
      return tasks.get(id) ?? null;
    },

    add(input = {}) {
      const title = String(input.title ?? '').trim();
      if (!title) {
        throw new ValidationError('title is required');
      }
      const task = normalizeTask({ ...input, title });
      tasks.set(task.id, task);
      return task;
    },

    update(id, patch = {}) {
      const existing = tasks.get(id);
      if (!existing) return null;
      const updated = {
        ...existing,
        ...('title' in patch ? { title: String(patch.title).trim() } : {}),
        ...('done' in patch ? { done: Boolean(patch.done) } : {}),
      };
      tasks.set(id, updated);
      return updated;
    },

    remove(id) {
      return tasks.delete(id);
    },

    clear() {
      tasks.clear();
    },

    get size() {
      return tasks.size;
    },
  };
}
