const KEY = 'taskflow-tasks';
const COLUMNS = { todo: 'To Do', progress: 'In Progress', done: 'Done' };
const ORDER = Object.keys(COLUMNS);
const $ = id => document.getElementById(id);
let tasks = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(tasks)); }
  catch { $('message').textContent = 'Could not save. Check browser storage settings.'; }
}

function update() { save(); render(); }

function move(id, status) {
  const task = tasks.find(t => t.id === id);
  if (!task || task.status === status) return;
  task.status = status;
  update();
  $('message').textContent = `Moved "${task.title}" to ${COLUMNS[status]}.`;
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, label, action) {
  const b = el('button', text);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.onclick = action;
  return b;
}

function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function createCard(task) {
  const overdue = task.due && task.due < today() && task.status !== 'done';
  const card = el('article', '', `card ${task.priority}${overdue ? ' overdue' : ''}`);
  card.draggable = true;
  card.dataset.id = task.id;
  card.append(el('p', task.title),
    el('small', `${task.priority} priority${task.due ? `, due ${task.due}` : ''}${overdue ? ' (overdue)' : ''}`));

  card.ondragstart = e => {
    e.dataTransfer.setData('text/plain', task.id);
    card.classList.add('dragging');
  };
  card.ondragend = () => card.classList.remove('dragging');

  // Keyboard and touch alternative to dragging
  const i = ORDER.indexOf(task.status);
  [[-1, '←'], [1, '→']].forEach(([step, arrow]) => {
    const target = ORDER[i + step];
    if (!target) return;
    card.append(button(arrow, `Move ${task.title} to ${COLUMNS[target]}`, () => {
      move(task.id, target);
      document.querySelector(`[data-id="${task.id}"] button`)?.focus();
    }));
  });
  card.append(button('Delete', `Delete ${task.title}`, () => {
    tasks = tasks.filter(t => t.id !== task.id);
    update();
  }));
  return card;
}

function render() {
  const query = $('search').value.trim().toLowerCase();
  const priority = $('filter').value;
  $('board').replaceChildren(...ORDER.map(status => {
    const column = el('section', '', 'column');
    const shown = tasks.filter(t => t.status === status &&
      t.title.toLowerCase().includes(query) && (!priority || t.priority === priority));
    column.append(el('h2', `${COLUMNS[status]} (${shown.length})`), ...shown.map(createCard));

    column.ondragover = e => { e.preventDefault(); column.classList.add('over'); };
    column.ondragleave = e => {
      if (!column.contains(e.relatedTarget)) column.classList.remove('over');
    };
    column.ondrop = e => {
      e.preventDefault();
      column.classList.remove('over');
      move(e.dataTransfer.getData('text/plain'), status);
    };
    return column;
  }));

  const percent = tasks.length
    ? Math.round(tasks.filter(t => t.status === 'done').length / tasks.length * 100) : 0;
  $('progress').value = percent;
  $('progressText').textContent = `${percent}% done`;
}

$('taskForm').onsubmit = e => {
  e.preventDefault();
  const title = $('title').value.trim();
  if (!title) return;
  tasks.push({ id: crypto.randomUUID(), title, priority: $('priority').value, due: $('due').value, status: 'todo' });
  e.target.reset();
  update();
};

$('search').oninput = render;
$('filter').onchange = render;

$('import').onclick = async () => {
  $('import').disabled = true;
  $('message').textContent = 'Importing…';
  try {
    const res = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const fresh = (await res.json())
      .map(t => ({ id: `api-${t.id}`, title: t.title, priority: 'Medium', due: '', status: t.completed ? 'done' : 'todo' }))
      .filter(t => !tasks.some(old => old.id === t.id));
    tasks.push(...fresh);
    update();
    $('message').textContent = `Imported ${fresh.length} tasks.`;
  } catch (err) {
    $('message').textContent = `Import failed (${err.message}). Try again.`;
  } finally {
    $('import').disabled = false;
  }
};

$('clear').onclick = () => {
  if (!confirm('Delete all tasks?')) return;
  tasks = [];
  update();
};

render();
