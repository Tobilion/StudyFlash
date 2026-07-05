# ⚡ StudyFlash

A single-user spaced-repetition flashcard PWA for course material, organized by **Year → Semester → Course → Topic**. Cards are scheduled with an SM-2 algorithm and reviews work offline, syncing back when you reconnect.

## Tech stack

- **Frontend:** React 18 + Vite (PWA with service worker + IndexedDB offline cache)
- **Backend:** Node.js + Express (REST API)
- **Database:** SQLite via Node's built-in `node:sqlite` — zero native dependencies, no separate DB server. (Schema is portable to PostgreSQL if you later want it.)

## Requirements

- **Node.js 22.13 or newer** (for the built-in SQLite module). Check with `node --version`.
- No environment variables required. Optional: `PORT` (default `4000`), `DB_PATH` (default `server/studyflash.db`).

## Setup & run (development)

Two terminals:

```bash
# Terminal 1 — API server on :4000
cd server
npm install
npm run dev

# Terminal 2 — Vite dev server on :5173 (proxies /api to :4000)
cd client
npm install
npm run dev
```

Open http://localhost:5173.

> Note: Node prints an "SQLite is an experimental feature" warning — harmless.

## Production / single-process mode

```bash
cd client && npm install && npm run build
cd ../server && npm install && npm start
```

The server detects `client/dist` and serves the built app itself — open http://localhost:4000. **Use this mode to test the PWA/offline features** (the service worker only registers in production builds).

## Using the app

1. **Browse decks** → create a Year, then Semesters, Courses, and Topics inside it. Each Topic has an optional notes link (e.g. a Google Drive URL).
2. Open a Topic and add Q&A flashcards.
3. **Review** from the dashboard (all due cards) or scoped to a Year/Semester/Course/Topic. Reveal the answer, then rate **Again / Hard / Good / Easy** — SM-2 computes the next due date.
4. The **dashboard** shows cards due today, your day streak, reviews today, and per-course mastery (mastered = 3+ successful reps and interval ≥ 21 days).
5. **Export** any scope as CSV or Anki-importable TSV (buttons appear at each level and inside topics; Anki: File → Import, tab-separated, Front/Back).

## Offline behavior (view + review only)

- The app snapshot (all decks/cards) is cached to IndexedDB whenever you're online.
- Offline, you can browse topics and run review sessions; ratings are applied locally (same SM-2 logic) and queued.
- When you're back online, queued reviews sync automatically (`POST /api/review/sync`) and the snapshot refreshes. A badge in the header shows pending reviews.
- Creating/editing/deleting anything requires a connection — those buttons are disabled offline.

## API overview

| Method | Path | Purpose |
|---|---|---|
| GET/POST/PUT/DELETE | `/api/years`, `/api/semesters`, `/api/courses`, `/api/topics` | Hierarchy CRUD |
| GET | `/api/years/:id/semesters` etc. | Children of a node |
| GET/POST/PUT/DELETE | `/api/flashcards`, `/api/topics/:id/flashcards` | Card CRUD |
| GET | `/api/review/due?topic_id=\|course_id=\|semester_id=\|year_id=` | Due cards (optionally scoped) |
| POST | `/api/review/:cardId` `{rating: 0-3}` | Submit one review (0=Again … 3=Easy) |
| POST | `/api/review/sync` `{reviews:[…]}` | Batch-sync offline reviews |
| GET | `/api/dashboard` | Due today, streak, per-course progress |
| GET | `/api/export/csv`, `/api/export/anki` | Exports (same scope params as due) |
| GET | `/api/snapshot` | Full dataset for offline caching |

## Project structure

```
server/
  src/index.js        Express app, serves client/dist in production
  src/db.js           SQLite connection + schema
  src/sm2.js          SM-2 scheduling
  src/routes/         hierarchy, flashcards, review, dashboard, export
client/
  src/App.jsx         Views: dashboard, browse, topic, review
  src/api.js          API layer + offline fallback & sync
  src/idb.js          IndexedDB wrapper (snapshot + queued reviews)
  src/sm2local.js     Client-side SM-2 mirror for offline reviews
  public/sw.js        Service worker (app-shell caching)
```
