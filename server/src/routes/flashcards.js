import { Router } from 'express';
import db from '../db.js';

const router = Router();

// fail_count = number of "Again" (quality_rating = 0) reviews — drives leech flagging client-side.
router.get('/topics/:topicId/flashcards', (req, res) => {
  res.json(db.prepare(`
    SELECT f.*, (SELECT COUNT(*) FROM review_logs rl WHERE rl.flashcard_id = f.id AND rl.quality_rating = 0) AS fail_count
    FROM flashcards f WHERE topic_id = ? ORDER BY id
  `).all(req.params.topicId));
});

router.post('/flashcards', (req, res) => {
  const { topic_id, question, answer } = req.body;
  if (!topic_id || !question || !answer) return res.status(400).json({ error: 'topic_id, question, answer required' });
  const info = db.prepare('INSERT INTO flashcards (topic_id, question, answer) VALUES (?, ?, ?)').run(topic_id, question, answer);
  res.status(201).json(db.prepare('SELECT * FROM flashcards WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/flashcards/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'not found' });
  db.prepare('UPDATE flashcards SET question = ?, answer = ? WHERE id = ?')
    .run(req.body.question ?? cur.question, req.body.answer ?? cur.answer, req.params.id);
  res.json(db.prepare('SELECT * FROM flashcards WHERE id = ?').get(req.params.id));
});

router.delete('/flashcards/:id', (req, res) => {
  db.prepare('DELETE FROM flashcards WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// Full dataset snapshot for offline caching
router.get('/snapshot', (req, res) => {
  res.json({
    years: db.prepare('SELECT * FROM years').all(),
    semesters: db.prepare('SELECT * FROM semesters').all(),
    courses: db.prepare('SELECT * FROM courses').all(),
    topics: db.prepare('SELECT * FROM topics').all(),
    flashcards: db.prepare('SELECT * FROM flashcards').all(),
    reviewLogs: db.prepare('SELECT flashcard_id, reviewed_at, quality_rating FROM review_logs').all(),
    studySessions: db.prepare('SELECT id, course_id, started_at, duration_min, kind FROM study_sessions').all(),
    fetched_at: new Date().toISOString()
  });
});

export default router;
