// ===== TaskFlow – Week 3: localStorage, API import, search =====
const STORAGE_KEY = "taskflow.tasks";
const API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";
const STATUSES = ["todo", "inprogress", "done"];

// ---------- State ----------
let tasks = loadTasks();
let searchText = "";
let priorityFilter = "all";

// ---------- DOM ----------
const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const prioritySelect = document.getElementById("task-priority");
const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("priority-filter");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const messageEl = document.getElementById("message");

// ---------- Persistence ----------
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    showMessage("Could not save tasks in this browser.", "error");
  }
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return []; // empty or corrupted storage → start fresh, never crash
  }
}

// ---------- Helpers ----------
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function showMessage(text, type = "info") {
  messageEl.textContent = text;
  messageEl.className = "message " + type;
}

// ---------- Task actions ----------
function addTask(title, priority = "medium", status = "todo") {
  tasks.push({ id: newId(), title, priority, status });
  saveTasks();
  render();
}

function moveTask(id, direction) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const next = STATUSES.indexOf(task.status) + direction;
  if (next < 0 || next >= STATUSES.length) return;
  task.status = STATUSES[next];
  saveTasks();
  render();
}

function setStatus(id, status) {
  const task = tasks.find((t) => t.id === id);
  if (!task || !STATUSES.includes(status) || task.status === status) return;
  task.status = status;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

// ---------- Rendering ----------
function matchesFilters(task) {
  const matchesSearch = task.title.toLowerCase().includes(searchText.toLowerCase());
  const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
  return matchesSearch && matchesPriority;
}

function createCard(task) {
  const card = document.createElement("div");
  card.className = "card " + task.priority;
  card.draggable = true;
  card.dataset.id = task.id;

  const title = document.createElement("p");
  title.className = "card-title";
  title.textContent = task.title; // textContent avoids HTML injection from API/user text

  const footer = document.createElement("div");
  footer.className = "card-footer";

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = task.priority;

  const actions = document.createElement("div");
  actions.className = "actions";

  const idx = STATUSES.indexOf(task.status);
  const left = makeBtn("←", "Move left", () => moveTask(task.id, -1), idx === 0);
  const right = makeBtn("→", "Move right", () => moveTask(task.id, 1), idx === STATUSES.length - 1);
  const del = makeBtn("🗑", "Delete task", () => deleteTask(task.id), false);
  del.classList.add("del");

  actions.append(left, right, del);
  footer.append(badge, actions);
  card.append(title, footer);

  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", task.id);
    card.classList.add("dragging");
  });
  card.addEventListener("dragend", () => card.classList.remove("dragging"));
  return card;
}

function makeBtn(label, aria, onClick, disabled) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.setAttribute("aria-label", aria);
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

function render() {
  STATUSES.forEach((status) => {
    const list = document.getElementById("list-" + status);
    list.innerHTML = "";

    const inColumn = tasks.filter((t) => t.status === status);
    const visible = inColumn.filter(matchesFilters); // filtering never touches saved data

    visible.forEach((task) => list.appendChild(createCard(task)));

    if (visible.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = inColumn.length === 0 ? "No tasks yet" : "No matching tasks";
      list.appendChild(empty);
    }
    document.getElementById("count-" + status).textContent = visible.length;
  });
}

// ---------- API import ----------
async function importSampleTasks() {
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showMessage("Importing sample tasks...", "info");

  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Server responded with " + response.status);

    const data = await response.json();
    const imported = data.map((item) => ({
      id: newId(),
      title: item.title,
      priority: "medium",
      status: item.completed ? "done" : "todo",
    }));

    tasks = tasks.concat(imported);
    saveTasks();
    render();
    showMessage(`Imported ${imported.length} sample tasks.`, "success");
  } catch (err) {
    showMessage("Sorry, we couldn't import tasks. Check your internet connection and try again.", "error");
  } finally {
    importBtn.disabled = false;
    importBtn.textContent = "Import sample tasks";
  }
}

// ---------- Events ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  addTask(title, prioritySelect.value);
  form.reset();
  prioritySelect.value = "medium";
  titleInput.focus();
  showMessage("");
});

searchInput.addEventListener("input", () => {
  searchText = searchInput.value.trim();
  render();
});

filterSelect.addEventListener("change", () => {
  priorityFilter = filterSelect.value;
  render();
});

importBtn.addEventListener("click", importSampleTasks);

clearBtn.addEventListener("click", () => {
  if (tasks.length === 0) return showMessage("The board is already empty.", "info");
  if (confirm("Delete ALL tasks from the board? This cannot be undone.")) {
    tasks = [];
    saveTasks();
    render();
    showMessage("Board cleared.", "success");
  }
});

// Drag & drop between columns
document.querySelectorAll(".column").forEach((col) => {
  col.addEventListener("dragover", (e) => { e.preventDefault(); col.classList.add("drag-over"); });
  col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
  col.addEventListener("drop", (e) => {
    e.preventDefault();
    col.classList.remove("drag-over");
    setStatus(e.dataTransfer.getData("text/plain"), col.dataset.status);
  });
});

// ---------- Start ----------
render();
