# StudyFlash — CLAUDE.md

Single-user spaced-repetition flashcard PWA. Hierarchy: Year → Semester → Course → Topic → flashcards. SM-2 scheduling; offline review with sync-on-reconnect.

## Stack
- **Client:** React 18 + Vite 5 (PWA: service worker + IndexedDB). No router or state libs — single `App.jsx` with view switching.
- **Server:** Node 22 + Express 4, ES modules.
- **DB:** SQLite via built-in `node:sqlite` (no native deps). Files: `server/studyflash.db` (+ `-shm`/`-wal`).

## Structure
```
server/src/
  index.js       Express app; serves client/dist if present (production mode)
  db.js          SQLite connection + schema (years/semesters/courses/topics/flashcards/review_logs/study_sessions)
  sm2.js         SM-2 scheduling + previewIntervals (preview-only, no persistence)
  leech.js       LEECH_THRESHOLD constant (5) shared by routes/flashcards.js + routes/review.js
  routes/        hierarchy.js, flashcards.js, review.js, dashboard.js, export.js, sessions.js, stats.js
client/src/
  App.jsx        Thin shell: header + nav (Focus/Stats buttons), online/pending badges, view router
  hooks.js        useOnlineStatus
  views/          Dashboard, Browse, TopicView, Review, Focus (Pomodoro), Stats (one file per screen, <170 lines each)
  components/     Modal, EntityModal, Breadcrumb, ExportBar, CountUp, DonutRing, Confetti, EmptyState, Skeleton, Heatmap, SessionBuilder
  api.js         API layer + offline fallback & sync
  idb.js         IndexedDB wrapper (snapshot + queued review queue)
  sm2local.js    Client-side SM-2 mirror + previewIntervalsLocal/formatIntervalDays for offline reviews
  statsLocal.js  Client-side mirror of routes/stats.js — computes Stats view from snapshot when offline
  leech.js       LEECH_THRESHOLD (mirrors server/src/leech.js) + failCountMap() for offline leech detection
  styles.css     Dark theme (navy #0d1117 + indigo/cyan gradient accent), glassmorphism via .glass class
client/public/   sw.js (service worker), manifest, icons
```
No file over 400 lines (enforced per UPGRADE_PROMPT.md constraint); largest is styles.css at ~250 lines.

## Run
Dev (two terminals):
```bash
cd server && npm install && npm run dev    # API on :4000
cd client && npm install && npm run dev    # Vite on :5173, proxies /api → :4000
```
Production / single process:
```bash
cd client && npm run build
cd ../server && npm start                  # serves client/dist on :4000
```
Env (optional): `PORT` (default 4000), `DB_PATH` (default `server/studyflash.db`).

## API
CRUD on `/api/years|semesters|courses|topics|flashcards` (flashcards list includes a computed `fail_count`); `/api/review/due` (scope via `topic_id|course_id|semester_id|year_id`, plus `?cram=1` to ignore the due-date filter and `?leeches=1` to restrict to cards with `fail_count >= 5`); `POST /api/review/:cardId {rating: 0-3}` (0=Again…3=Easy); `POST /api/review/sync` for offline batch; `/api/dashboard`, `/api/export/csv|anki`, `/api/snapshot` (full dataset for offline cache, includes `reviewLogs` + `studySessions`).
`POST /api/sessions {course_id?, duration_min, kind: 'work'|'break'}` logs a completed Pomodoro interval. `GET /api/stats?days=182` returns `{heatmap, streak:{current,longest}, totalFocusHours, totalReviews, weekdayReviews[7], courseTimeSplit}` — heatmap day level (0-4) is `reviews + focusMin/25` bucketed; a day counts toward streak if `reviews>=1 OR focusMin>=10`.

## Gotchas
- **Node ≥ 22.13 required** — `node:sqlite` is built-in only from there. Node prints an "SQLite is an experimental feature" warning; harmless.
- **Service worker only registers in production builds** — test PWA/offline features via the single-process mode (`npm run build` then `npm start`), not the Vite dev server.
- **SM-2 logic is duplicated**: `server/src/sm2.js` and `client/src/sm2local.js` must stay in sync — any scheduling change must be made in both.
- Offline mode is **view + review only**; create/edit/delete requires a connection (buttons disabled offline). Queued reviews sync via `POST /api/review/sync` on reconnect.
- `server/studyflash.db*` is live user data — don't delete or commit-modify casually. SQLite runs in WAL mode (hence `-shm`/`-wal` files).
- Mastery definition (dashboard): 3+ successful reps and interval ≥ 21 days.
- **WAL mode needs real local disk** — running the server against `server/studyflash.db` on a network/virtualized mount (e.g. a sandboxed dev container with the project folder mounted from the host) throws `SQLITE_ERROR: disk I/O error` on `PRAGMA journal_mode = WAL`. Works fine on normal local disk (this is where the dev actually runs); not a code regression if hit in a sandboxed check.
- Client build requires the `@rollup/rollup-linux-x64-gnu` optional dependency on Linux — if `vite build` fails with `Cannot find module @rollup/rollup-linux-x64-gnu`, run `npm install @rollup/rollup-linux-x64-gnu --no-save` (npm optional-deps bug, not a project issue).
- **In a sandboxed dev container with this folder mounted from the host, that rollup fix can itself fail silently**: `npm install` reports success but the native `.node` file doesn't show up in directory listings (readdir-cache staleness on the virtualized mount — `stat`/`open` on the exact path can see it, `ls`/`find` can't, and Node's `require` resolution fails the same way). The mount also refuses to delete/overwrite existing files (`rm`/fresh `cp` over a path both fail with `EPERM`/`File exists` even though the file is genuinely there). Workaround used successfully: copy `client/{src,public,package.json,index.html,vite.config.js}` to a scratch dir on real local disk (e.g. `/tmp`), `npm install && npm run build` there, then copy the resulting `dist/` back. Same applies to a from-scratch server smoke test (copy `server/src` + `package.json` to `/tmp`, `npm install`, run with `DB_PATH` pointed at a scratch `.db` file). Not a code regression — just how this particular sandbox's mount behaves.
- The Linux sandbox shell used for verification does **not** persist background/long-running processes or scratch files (e.g. `/tmp`) across separate tool invocations — each shell call is its own fresh process tree. Multi-step scratch-dir work (copy → install → build) must happen inside a single shell invocation, not spread across several.
- **CRITICAL — file edits can land silently truncated on this sandbox's mount of the project folder.** Several edits during Phase 3 (`App.jsx`, `Dashboard.jsx`, `Review.jsx`, `TopicView.jsx`, `sm2.js`, `sm2local.js`, `flashcards.js`, `review.js`, `styles.css`) were reported as successful by the edit tool and read back correctly through it, but the actual bytes on the mount (as seen by the sandbox shell — `cat`/`wc -l`/build tools) were cut off mid-line, sometimes mid-word, always at the point where a large edit's *new* content began. The file's own edit-tool-reported state is not proof the disk write completed. **After any nontrivial edit/write to this project, verify from the shell** (`tail -c 200 <file>` or `wc -l` compared to expected) **before trusting a build or smoke test** — a build error like "Unexpected end of file" or "unexpected token" at the tail of a recently-edited file is almost always this, not a real code bug. Fix by reconstructing the full file with a `cat > file << 'EOF' ... EOF` heredoc directly in the shell (this write path has been reliable; the Edit/Write tool's own path to this mount has not). Re-verify with `tail`/`wc -l`/a real build after every fix — the same file can truncate again on a later edit.

## Phase 1 (visual overhaul) — done
Dark theme (navy `#0d1117`, indigo→cyan gradient, glassmorphism `.glass` cards, Inter font) across all views. `App.jsx` split into `views/` + `components/`, all under 400 lines. Review screen: real 3D CSS flip (`.flip-scene`/`.flip-card`), color-coded rating buttons with keyboard shortcuts (1-4 rate, Space flips), session progress bar, end-of-session summary with hand-rolled canvas confetti (`components/Confetti.jsx`). Dashboard: animated count-up stat cards (`components/CountUp.jsx`), SVG donut ring for today's due-vs-done (`components/DonutRing.jsx`), gradient-filled mastery bars. Browse/Topic: skeleton loaders while fetching, inline-SVG empty states (`components/EmptyState.jsx`), glass card hover elevation. `client/index.html` now loads Inter from Google Fonts (falls back to system font if offline).

## Phase 2 (Pomodoro + stats) — done
Backend: `study_sessions` table (`course_id? , started_at, duration_min, kind work|break`); `POST /api/sessions` logs a completed interval; `GET /api/stats` returns a 26-week heatmap, current/longest streak, total focus hours, total reviews, reviews-by-weekday, and per-course focus-minute split; `/api/snapshot` extended with `reviewLogs`/`studySessions` so the Stats view works offline.
Frontend: new **Focus** view (`views/Focus.jsx`) — configurable work/break lengths, big countdown ring (reuses `components/DonutRing.jsx` rather than a new ring component), pause/resume/skip, optional course attach, two-tone WebAudio chime on phase completion (no audio files), logs each completed/skipped interval via `api.createSession`. New **Stats** view (`views/Stats.jsx`) — stat cards, `components/Heatmap.jsx` (CSS-grid GitHub-style heatmap, native `title` tooltips), hand-rolled SVG weekday bar chart, per-course focus-time bars; falls back to `statsLocal.js` (mirrors `routes/stats.js`) when offline, same duplication pattern as `sm2.js`/`sm2local.js` — keep both in sync on any stats-logic change. `App.jsx` nav gained Focus/Stats buttons.
Verified: `npm run build` clean and a full server smoke test (`POST /api/sessions` → `GET /api/stats` → `GET /api/snapshot`) both run successfully — see Gotchas above for why this required a scratch-dir workaround in this sandbox, not a code issue.

## Phase 3 (review logic improvements) — done
Backend: `LEECH_THRESHOLD = 5` in new `server/src/leech.js`. `routes/flashcards.js`'s `GET /topics/:topicId/flashcards` now returns `fail_count` per card (correlated subquery on `review_logs` where `quality_rating = 0`, i.e. "Again"). `routes/review.js`'s `GET /review/due` gained `fail_count` too, plus `?cram=1` (skip the `due_date <= now` filter) and `?leeches=1` (restrict to `fail_count >= LEECH_THRESHOLD`) — the two combine for "review leeches regardless of schedule." `sm2.js` gained `previewIntervals(card)` — the resulting interval (days) for each rating 0-3, computed without persisting; mirrored as `previewIntervalsLocal` + `formatIntervalDays` in `sm2local.js` (always run client-side, no network round trip, so the preview works online/offline/cram identically).
Frontend: `components/SessionBuilder.jsx` — modal with cascading Year→Semester→Course→Topic selects (any level optional), session size cap, cram-mode checkbox, leeches-only checkbox; opened via a new "Custom session…" button on the Dashboard, hands `{scope, label, cap, cram, leeches}` to `go({name:'review', ...})`. `Review.jsx` now accepts `cap`/`cram`/`leeches` props: cram mode fetches/filters ignoring due dates and skips all persistence (no `POST /api/review`, no snapshot mutation, no queued offline review — rating just advances the local session); each rating button shows a live "next review in X" preview (`formatIntervalDays(previewIntervalsLocal(card)[rating])`) computed before the user picks. `TopicView.jsx` flags cards with `fail_count >= LEECH_THRESHOLD` with a 🔥 marker and a fail count, adds a "Show leeches only" checkbox filter, and — when a topic has leeches — a one-click "🔥 Review N leeches" button that starts a `cram + leeches` session scoped to that topic (this is the concrete "review leeches" flow; the general SessionBuilder covers arbitrary scope/cap/cram combinations). Offline parity: `client/src/leech.js` mirrors the threshold + adds `failCountMap(reviewLogs)`, used by `TopicView`'s and `Review`'s offline fallback paths since the live API's `fail_count` isn't available from the cached snapshot's flashcard rows directly.
Verified: full client build clean (54 modules) and a full server smoke test — created a card, failed it 5×, confirmed `fail_count: 5`, confirmed `?cram=1` returns a not-yet-due card, confirmed `?cram=1&leeches=1` returns the leech card while a bare `?leeches=1` (no cram) correctly excludes it since it isn't due yet. See the CRITICAL gotcha above — this phase is also where the silent mount-truncation issue was discovered and had to be worked around repeatedly.
