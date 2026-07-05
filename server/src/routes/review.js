import { Router } from 'express';
import db from '../db.js';
import { applySm2 } from '../sm2.js';
import { LEECH_THRESHOLD } from '../leech.js';

const router = Router();

// Due cards, optionally scoped: ?topic_id= | ?course_id= | ?semester_id= | ?year_id=
// ?cram=1 ignores the due_date filter (cram mode pulls the whole scope, not just what's due).
// ?leeches=1 restricts to cards that have failed (rating "Again") LEECH_THRESHOLD+ times.
router.get('/review/due', (req, res) => {
  const { topic_id, course_id, semester_id, year_id, cram, leeches } = req.query;
  let sql = `SELECT f.*, (SELECT COUNT(*) FROM review_logs rl WHERE rl.flashcard_id = f.id AND rl.quality_rating = 0) AS fail_count
    FROM flashcards f
    JOIN topics t ON f.topic_id = t.id
    JOIN courses c ON t.course_id = c.id
    JOIN semesters s ON c.semester_id = s.id
    WHERE 1=1`;
  const params = [];
  if (!cram) sql += ` AND f.due_date <= datetime('now')`;
  if (topic_id) { sql += ' AND t.id = ?'; params.push(topic_id); }
  else if (course_id) { sql += ' AND c.id = ?'; params.push(course_id); }
  else if (semester_id) { sql += ' AND s.id = ?'; params.push(semester_id); }
  else if (year_id) { sql += ' AND s.year_id = ?'; params.push(year_id); }
  if (leeches) sql += ` AND f.id IN (SELECT flashcard_id FROM review_logs WHERE quality_rating = 0 GROUP BY flashcard_id HAVING COUNT(*) >= ${LEECH_THRESHOLD})`;
  sql += ' ORDER BY f.due_date LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

// Batch sync of offline reviews: [{flashcard_id, rating, reviewed_at}] in chronological order
// NOTE: registered before /review/:cardId so "sync" isn't captured as a card id.
router.post('/review/sync', (req, res) => {
  const reviews = req.body.reviews;
  if (!Array.isArray(reviews)) return res.status(400).json({ error: 'reviews array required' });
  const results = [];
  const tx = db.transaction(() => {
    for (const r of reviews) {
      const card = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(r.flashcard_id);
      if (!card || !(r.rating >= 0 && r.rating <= 3)) { results.push({ id: r.flashcard_id, ok: false }); continue; }
      const next = applySm2(card, r.rating);
      db.prepare('UPDATE flashcards SET ease_factor = ?, interval = ?, repetitions = ?, due_date = ? WHERE id = ?')
        .run(next.ease_factor, next.interval, next.repetitions, next.due_date, card.id);
      db.prepare('INSERT INTO review_logs (flashcard_id, quality_rating, reviewed_at) VALUES (?, ?, ?)')
        .run(card.id, r.rating, r.reviewed_at || new Date().toISOString().replace('T', ' ').slice(0, 19));
      results.push({ id: card.id, ok: true });
    }
  });
  tx();
  res.json({ synced: results.filter(r => r.ok).length, results });
});

// Submit one review. rating: 0=Again 1=Hard 2=Good 3=Easy
router.post('/review/:cardId', (req, res) => {
  const rating = Number(req.body.rating);
  if (!(rating >= 0 && rating <= 3)) return res.status(400).json({ error: 'rating must be 0-3' });
  const card = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(req.params.cardId);
  if (!card) return res.status(404).json({ error: 'card not found' });

  const next = applySm2(card, rating);
  db.prepare('UPDATE flashcards SET ease_factor = ?, interval = ?, repetitions = ?, due_date = ? WHERE id = ?')
    .run(next.ease_factor, next.interval, next.repetitions, next.due_date, card.id);
  db.prepare('INSERT INTO review_logs (flashcard_id, quality_rating, reviewed_at) VALUES (?, ?, ?)')
    .run(card.id, rating, req.body.reviewed_at || new Date().toISOString().replace('T', ' ').slice(0, 19));

  res.json(db.prepare('SELECT * FROM flashcards WHERE id = ?').get(card.id));
});

export default router;
