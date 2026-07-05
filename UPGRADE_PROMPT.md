# StudyFlash 2.0 — Visual Overhaul + Study Suite Upgrade

Read `CLAUDE.md` in this folder first and obey its gotchas (Node ≥22.13, SM-2 duplicated in `server/src/sm2.js` + `client/src/sm2local.js` — every scheduling change goes in BOTH; service worker only registers in production builds; `server/studyflash.db` is live data — never delete).

## Hard constraints
- Keep the existing stack: React 18 + Vite client, Express + `node:sqlite` server. No new heavy dependencies — no UI kits, no chart libraries (hand-draw charts with SVG/canvas), no CSS frameworks. Plain CSS (one `styles.css` or CSS modules).
- `App.jsx` is currently monolithic. As part of this work, split views into `client/src/views/` (Dashboard, Browse, Topic, Review, Stats) and shared pieces into `client/src/components/`. **No file over 400 lines.**
- Run the client build (`cd client && npm run build`) after each phase; do not proceed with a broken build. Verify server routes with a quick curl/fetch after backend changes.
- Do not break offline review or the sync queue (`api.js`, `idb.js`).

## Phase 1 — Visual overhaul (make it feel premium)
Design language: dark theme, near-black navy background `#0d1117`, one accent gradient (indigo `#6366f1` → cyan `#22d3ee`), soft glassmorphism cards (subtle border, blur, low-opacity fill), Inter or system font stack, generous spacing, rounded-xl corners.

- **Review screen is the hero.** Card flip: real 3D flip animation (CSS `transform: rotateY`, perspective) between question and answer. Rating buttons (Again/Hard/Good/Easy) color-coded red→green with hover lift and keyboard shortcuts (1–4, Space to flip). Progress bar for the session. On session finish: a summary screen (cards reviewed, accuracy, next-due preview) with a light confetti burst (small hand-rolled canvas particle effect, ~60 lines, no library).
- Dashboard: stat cards with animated count-up numbers, a ring/donut (SVG) for today's due-vs-done, per-course mastery bars with gradient fills.
- Browse: breadcrumb navigation for Year → Semester → Course → Topic, cards with hover elevation, empty states with friendly illustrations (inline SVG).
- Micro-interactions everywhere: 150–200ms transitions, button press scale, skeleton loaders while fetching. Fully responsive (usable on a phone).

## Phase 2 — Study suite: Pomodoro + stats (evolve into a productivity app)
- **Focus mode (Pomodoro):** new view. 25/5 default cycle (configurable work/break lengths), big animated ring countdown (SVG stroke-dashoffset), pause/skip, optional "attach to course" so sessions are attributed. Gentle chime via WebAudio (no audio files). Sessions POST to a new `study_sessions` table (`id, course_id NULL, started_at, duration_min, kind work|break`).
- **Stats view with GitHub-style heatmap:** 26 weeks of daily activity (reviews + focus minutes combined), 5 intensity levels, hover tooltip with per-day detail. Below it: current streak, longest streak, total focus hours, reviews per weekday (SVG bar chart), and per-course time split.
- **Streak logic:** a day counts if ≥1 review OR ≥10 focus minutes. Compute server-side in a new `/api/stats` route; keep SQL simple and indexed by date.
- Backend additions: `study_sessions` schema in `db.js`, routes `POST /api/sessions`, `GET /api/stats?range=...`. Extend `/api/snapshot` so the heatmap works offline (read-only offline; queue nothing new).

## Phase 3 — Review logic improvements
- Session builder: pick scope (topic/course/semester/year) + session size cap + "cram mode" toggle (ignores scheduling, doesn't write SM-2 updates).
- Show "next review in X days" feedback under each rating button before choosing (compute from SM-2 preview — implement the preview in BOTH sm2 files).
- Leech detection: card failed 5+ times gets flagged 🔥 in browse view with a "review leeches" filter.

## Acceptance criteria (verify each before declaring done)
1. `cd client && npm run build` clean; server starts; all existing CRUD/review/export flows still work.
2. Card flip, keyboard shortcuts (1–4, Space), and session summary + confetti work in the review flow.
3. Completing a Pomodoro writes a row to `study_sessions` and the heatmap/streak update.
4. Offline: build + `npm start`, go offline in DevTools → review still works, heatmap renders from snapshot, reviews sync on reconnect.
5. No file over 400 lines; SM-2 change (preview) present in both sm2 files.

Work phase by phase. After each phase, state what changed, what was verified, and update `CLAUDE.md` (replace stale info).
