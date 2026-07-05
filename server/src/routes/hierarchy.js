import { Router } from 'express';
import db from '../db.js';

const router = Router();

// ---- Years ----
router.get('/years', (req, res) => {
  res.json(db.prepare('SELECT * FROM years ORDER BY id').all());
});
router.post('/years', (req, res) => {
  const { label } = req.body;
  if (!label) return res.status(400).json({ error: 'label required' });
  const info = db.prepare('INSERT INTO years (label) VALUES (?)').run(label);
  res.status(201).json(db.prepare('SELECT * FROM years WHERE id = ?').get(info.lastInsertRowid));
});
router.put('/years/:id', (req, res) => {
  db.prepare('UPDATE years SET label = ? WHERE id = ?').run(req.body.label, req.params.id);
  res.json(db.prepare('SELECT * FROM years WHERE id = ?').get(req.params.id));
});
router.delete('/years/:id', (req, res) => {
  db.prepare('DELETE FROM years WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ---- Semesters ----
router.get('/years/:yearId/semesters', (req, res) => {
  res.json(db.prepare('SELECT * FROM semesters WHERE year_id = ? ORDER BY id').all(req.params.yearId));
});
router.post('/semesters', (req, res) => {
  const { year_id, label } = req.body;
  if (!year_id || !label) return res.status(400).json({ error: 'year_id and label required' });
  const info = db.prepare('INSERT INTO semesters (year_id, label) VALUES (?, ?)').run(year_id, label);
  res.status(201).json(db.prepare('SELECT * FROM semesters WHERE id = ?').get(info.lastInsertRowid));
});
router.put('/semesters/:id', (req, res) => {
  db.prepare('UPDATE semesters SET label = ? WHERE id = ?').run(req.body.label, req.params.id);
  res.json(db.prepare('SELECT * FROM semesters WHERE id = ?').get(req.params.id));
});
router.delete('/semesters/:id', (req, res) => {
  db.prepare('DELETE FROM semesters WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ---- Courses ----
router.get('/semesters/:semesterId/courses', (req, res) => {
  res.json(db.prepare('SELECT * FROM courses WHERE semester_id = ? ORDER BY id').all(req.params.semesterId));
});
router.post('/courses', (req, res) => {
  const { semester_id, name, code = '' } = req.body;
  if (!semester_id || !name) return res.status(400).json({ error: 'semester_id and name required' });
  const info = db.prepare('INSERT INTO courses (semester_id, name, code) VALUES (?, ?, ?)').run(semester_id, name, code);
  res.status(201).json(db.prepare('SELECT * FROM courses WHERE id = ?').get(info.lastInsertRowid));
});
router.put('/courses/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'not found' });
  db.prepare('UPDATE courses SET name = ?, code = ? WHERE id = ?')
    .run(req.body.name ?? cur.name, req.body.code ?? cur.code, req.params.id);
  res.json(db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id));
});
router.delete('/courses/:id', (req, res) => {
  db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// ---- Topics ----
router.get('/courses/:courseId/topics', (req, res) => {
  res.json(db.prepare('SELECT * FROM topics WHERE course_id = ? ORDER BY id').all(req.params.courseId));
});
router.post('/topics', (req, res) => {
  const { course_id, name, notes_link = '' } = req.body;
  if (!course_id || !name) return res.status(400).json({ error: 'course_id and name required' });
  const info = db.prepare('INSERT INTO topics (course_id, name, notes_link) VALUES (?, ?, ?)').run(course_id, name, notes_link);
  res.status(201).json(db.prepare('SELECT * FROM topics WHERE id = ?').get(info.lastInsertRowid));
});
router.put('/topics/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'not found' });
  db.prepare('UPDATE topics SET name = ?, notes_link = ? WHERE id = ?')
    .run(req.body.name ?? cur.name, req.body.notes_link ?? cur.notes_link, req.params.id);
  res.json(db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id));
});
router.delete('/topics/:id', (req, res) => {
  db.prepare('DELETE FROM topics WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
