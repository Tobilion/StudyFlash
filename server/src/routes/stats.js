import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Activity heatmap level: 0 (none) .. 4 (max), driven by reviews + ~1 point per 25 focus-minutes.
function levelFor(reviews, focusMin) {
  const activity = reviews + focusMin / 25;
  if (activity <= 0) return 0;
  if (activity <= 2) return 1;
  if (activity <= 5) return 2;
  if (activity <= 9) return 3;
  return 4;
}

// GET /api/stats?days=182 — heatmap + streaks + focus/review breakdowns for the Stats view.
router.get('/stats', (req, res) => {
  const days = Math.max(7, Math.min(365, Number(req.query.days) || 182));

  const reviewRows = db.prepare(
    `SELECT date(reviewed_at) AS d, COUNT(*) AS n FROM review_logs
     WHERE reviewed_at >= datetime('now', ?) GROUP BY d`
  ).all(`-${days} days`);
  const focusRows = db.prepare(
    `SELECT date(started_at) AS d, SUM(duration_min) AS m FROM study_sessions
     WHERE kind = 'work' AND started_at >= datetime('now', ?) GROUP BY d`
  ).all(`-${days} days`);

  const byDay = new Map();
  for (const r of reviewRows) byDay.set(r.d, { reviews: r.n, focusMin: 0 });
  for (const r of focusRows) {
    const cur = byDay.get(r.d) || { reviews: 0, focusMin: 0 };
    cur.focusMin = r.m || 0;
    byDay.set(r.d, cur);
  }

  const heatmap = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const d = dt.toISOString().slice(0, 10);
    const { reviews = 0, focusMin = 0 } = byDay.get(d) || {};
    heatmap.push({ date: d, reviews, focusMin, level: levelFor(reviews, focusMin) });
  }

  // Streak: a day counts if >=1 review or >=10 focus minutes.
  let current = 0, longest = 0, run = 0;
  const cursor = new Date(today);
  for (let i = heatmap.length - 1; i >= 0; i--) {
    const day = heatmap[i];
    const counts = day.reviews >= 1 || day.focusMin >= 10;
    if (counts) run++; else run = 0;
    if (run > longest) longest = run;
  }
  // current streak: walk back from today (allow it to end yesterday if nothing logged yet today)
  {
    let idx = heatmap.length - 1;
    if (idx >= 0 && !(heatmap[idx].reviews >= 1 || heatmap[idx].focusMin >= 10)) idx--;
    while (idx >= 0 && (heatmap[idx].reviews >= 1 || heatmap[idx].focusMin >= 10)) { current++; idx--; }
  }

  const totalFocusMin = db.prepare(
    `SELECT COALESCE(SUM(duration_min), 0) AS m FROM study_sessions WHERE kind = 'work'`
  ).get().m;

  const weekdayRows = db.prepare(
    `SELECT CAST(strftime('%w', reviewed_at) AS INTEGER) AS wd, COUNT(*) AS n FROM review_logs GROUP BY wd`
  ).all();
  const weekdayReviews = [0, 0, 0, 0, 0, 0, 0];
  for (const r of weekdayRows) weekdayReviews[r.wd] = r.n;

  const totalReviews = db.prepare('SELECT COUNT(*) AS n FROM review_logs').get().n;

  const courseTimeSplit = db.prepare(
    `SELECT c.id, c.name, c.code, SUM(ss.duration_min) AS minutes
     FROM study_sessions ss JOIN courses c ON c.id = ss.course_id
     WHERE ss.kind = 'work' GROUP BY c.id ORDER BY minutes DESC`
  ).all();

  res.json({
    heatmap,
    streak: { current, longest },
    totalFocusHours: Math.round((totalFocusMin / 60) * 10) / 10,
    totalReviews,
    weekdayReviews,
    courseTimeSplit
  });
});

export default router;
