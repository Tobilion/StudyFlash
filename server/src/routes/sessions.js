import { Router } from 'express';
import db from '../db.js';

const router = Router();

// POST /api/sessions — log a completed Pomodoro work/break interval
router.post('/sessions', (req, res) => {
  const { course_id = null, duration_min, kind } = req.body;
  if (!duration_min || !['work', 'break'].includes(kind)) {
    return res.status(400).json({ error: 'duration_min and kind (work|break) required' });
  }
  const info = db.prepare(
    'INSERT INTO study_sessions (course_id, duration_min, kind) VALUES (?, ?, ?)'
  ).run(course_id, duration_min, kind);
  res.status(201).json(db.prepare('SELECT * FROM study_sessions WHERE id = ?').get(info.lastInsertRowid));
});

export default router;
