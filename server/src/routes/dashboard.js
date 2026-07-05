import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/dashboard', (req, res) => {
  const dueToday = db.prepare(
    `SELECT COUNT(*) AS n FROM flashcards WHERE due_date <= datetime('now', 'localtime', 'start of day', '+1 day')`
  ).get().n;

  // Streak: consecutive days (ending today or yesterday) with at least one review
  const days = db.prepare(
    `SELECT DISTINCT date(reviewed_at) AS d FROM review_logs ORDER BY d DESC LIMIT 365`
  ).all().map(r => r.d);
  let streak = 0;
  if (days.length) {
    const today = new Date();
    const fmt = (dt) => dt.toISOString().slice(0, 10);
    let cursor = new Date(today);
    if (days[0] !== fmt(cursor)) cursor.setDate(cursor.getDate() - 1); // allow streak ending yesterday
    for (const d of days) {
      if (d === fmt(cursor)) { streak++; cursor.setDate(cursor.getDate() - 1); }
      else break;
    }
  }

  // Per-course progress: mastered = repetitions >= 3 and interval >= 21 days
  const courses = db.prepare(`
    SELECT c.id, c.name, c.code,
      COUNT(f.id) AS total,
      SUM(CASE WHEN f.repetitions >= 3 AND f.interval >= 21 THEN 1 ELSE 0 END) AS mastered,
      SUM(CASE WHEN f.due_date <= datetime('now') THEN 1 ELSE 0 END) AS due
    FROM courses c
    LEFT JOIN topics t ON t.course_id = c.id
    LEFT JOIN flashcards f ON f.topic_id = t.id
    GROUP BY c.id ORDER BY c.id
  `).all();

  const totalCards = db.prepare('SELECT COUNT(*) AS n FROM flashcards').get().n;
  const reviewsToday = db.prepare(
    `SELECT COUNT(*) AS n FROM review_logs WHERE date(reviewed_at) = date('now', 'localtime')`
  ).get().n;

  res.json({ dueToday, streak, courses, totalCards, reviewsToday });
});

export default router;
