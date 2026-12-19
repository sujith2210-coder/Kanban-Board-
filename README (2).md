# TaskFlow – Collaborative Sprint & Kanban Workspace

A Kanban board built with plain HTML, CSS and JavaScript as part of the SkillMe remote web development internship.

## Week 3 Features
- **Persistence:** tasks are saved with `localStorage` (`JSON.stringify` / `JSON.parse`) and survive page refreshes. The app falls back to an empty board if nothing is saved.
- **Import sample tasks:** fetches 5 todos from the JSONPlaceholder API, converts them to the task shape (`completed` → `done`, otherwise `todo`), with an "Importing..." state and a friendly error message via `try`/`catch`.
- **Live search:** filters cards by title as you type (case-insensitive) without changing saved data.
- **Stretch goals:** "Clear board" button and a priority filter dropdown.
- **Also included:** add tasks with priority, move tasks with arrow buttons or drag & drop, delete tasks.

## Task shape
```js
{ id: "abc123", title: "Write README", priority: "medium", status: "todo" } // status: todo | inprogress | done
```

## Run locally
Open `index.html` in your browser (no build step needed).

## How to test
1. Add, move and delete tasks, then refresh – changes persist.
2. Click **Import sample tasks** – 5 tasks appear in the correct columns.
3. Turn off Wi-Fi and click import – an error message appears.
4. Type in the search box – only matching cards show; clear it to see all.
5. DevTools → Application → Local Storage shows the `taskflow.tasks` key.

## Tech
HTML5 · CSS3 · Vanilla JavaScript · Web Storage API · Fetch API
