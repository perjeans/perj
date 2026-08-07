const listEl = document.getElementById('task-list');
const formEl = document.getElementById('new-task');
const inputEl = document.getElementById('new-task-input');
const statusEl = document.getElementById('status');
const counterEl = document.getElementById('counter');

function setStatus(message, isError = false) {
  statusEl.textContent = message ?? '';
  statusEl.classList.toggle('status--error', Boolean(isError));
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore non-JSON error bodies */
    }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

function render(tasks) {
  listEl.replaceChildren();

  if (tasks.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No tasks yet. Add your first one above.';
    listEl.append(empty);
  } else {
    for (const task of tasks) {
      listEl.append(renderTask(task));
    }
  }

  const remaining = tasks.filter((t) => !t.done).length;
  counterEl.textContent = `${remaining} open · ${tasks.length} total`;
}

function renderTask(task) {
  const item = document.createElement('li');
  item.className = `task${task.done ? ' task--done' : ''}`;
  item.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task__checkbox';
  checkbox.checked = task.done;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" complete`);
  checkbox.addEventListener('change', () => toggleTask(task, checkbox.checked));

  const title = document.createElement('span');
  title.className = 'task__title';
  title.textContent = task.title;

  const del = document.createElement('button');
  del.className = 'task__delete';
  del.type = 'button';
  del.textContent = '\u00d7';
  del.setAttribute('aria-label', `Delete "${task.title}"`);
  del.addEventListener('click', () => deleteTask(task));

  item.append(checkbox, title, del);
  return item;
}

async function loadTasks() {
  try {
    const { tasks } = await api('/api/tasks');
    render(tasks);
    setStatus('');
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function addTask(title) {
  try {
    await api('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    inputEl.value = '';
    await loadTasks();
    setStatus('Task added.');
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function toggleTask(task, done) {
  try {
    await api(`/api/tasks/${encodeURIComponent(task.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ done }),
    });
    await loadTasks();
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function deleteTask(task) {
  try {
    await api(`/api/tasks/${encodeURIComponent(task.id)}`, { method: 'DELETE' });
    await loadTasks();
    setStatus('Task deleted.');
  } catch (err) {
    setStatus(err.message, true);
  }
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = inputEl.value.trim();
  if (!title) return;
  addTask(title);
});

loadTasks();
