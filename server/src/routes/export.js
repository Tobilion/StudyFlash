import { Router } from 'express';
import db from '../db.js';

const router = Router();

function getCards({ topic_id, course_id, semester_id, year_id }) {
  let sql = `SELECT f.question, f.answer, t.name AS topic, c.name AS course, s.label AS semester, y.label AS year
    FROM flashcards f
    JOIN topics t ON f.topic_id = t.id
    JOIN courses c ON t.course_id = c.id
    JOIN semesters s ON c.semester_id = s.id
    JOIN years y ON s.year_id = y.id WHERE 1=1`;
  const params = [];
  if (topic_id) { sql += ' AND t.id = ?'; params.push(topic_id); }
  else if (course_id) { sql += ' AND c.id = ?'; params.push(course_id); }
  else if (semester_id) { sql += ' AND s.id = ?'; params.push(semester_id); }
  else if (year_id) { sql += ' AND y.id = ?'; params.push(year_id); }
  sql += ' ORDER BY y.id, s.id, c.id, t.id, f.id';
  return db.prepare(sql).all(...params);
}

const csvEscape = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// GET /api/export/csv?topic_id=|course_id=|semester_id=|year_id=
router.get('/export/csv', (req, res) => {
  const cards = getCards(req.query);
  const header = 'question,answer,topic,course,semester,year';
  const rows = cards.map(c =>
    [c.question, c.answer, c.topic, c.course, c.semester, c.year].map(csvEscape).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="studyflash-export.csv"');
  res.send([header, ...rows].join('\r\n'));
});

// GET /api/export/anki — tab-separated front/back, newlines converted to <br>
router.get('/export/anki', (req, res) => {
  const cards = getCards(req.query);
  const clean = (v) => String(v ?? '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
  const rows = cards.map(c => `${clean(c.question)}\t${clean(c.answer)}`);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="studyflash-anki.txt"');
  res.send(rows.join('\n'));
});

export default router;
