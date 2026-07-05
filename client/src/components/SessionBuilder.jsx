import React, { useState, useEffect } from 'react';
import { Modal } from './Modal.jsx';
import { api, isOnline, getOfflineSnapshot } from '../api.js';

// Lets the user pick a review scope (year/semester/course/topic, or "any"), an optional
// session size cap, cram mode (ignore schedule, don't persist SM-2 updates), and a
// leeches-only filter — then hands a { scope, label, cap, cram, leeches } config to onStart.
export function SessionBuilder({ onStart, onClose }) {
  const [snap, setSnap] = useState(null);
  const [yearId, setYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [cap, setCap] = useState('');
  const [cram, setCram] = useState(false);
  const [leeches, setLeeches] = useState(false);

  useEffect(() => {
    (async () => {
      const s = isOnline() ? await api.snapshot().catch(() => getOfflineSnapshot()) : await getOfflineSnapshot();
      setSnap(s);
    })();
  }, []);

  if (!snap) return <Modal title="Custom session" onClose={onClose}><p className="empty">Loading…</p></Modal>;

  const semesters = snap.semesters.filter((s) => !yearId || s.year_id === Number(yearId));
  const courses = snap.courses.filter((c) => !semesterId || c.semester_id === Number(semesterId));
  const topics = snap.topics.filter((t) => !courseId || t.course_id === Number(courseId));

  const onYear = (v) => { setYearId(v); setSemesterId(''); setCourseId(''); setTopicId(''); };
  const onSemester = (v) => { setSemesterId(v); setCourseId(''); setTopicId(''); };
  const onCourse = (v) => { setCourseId(v); setTopicId(''); };

  const submit = (e) => {
    e.preventDefault();
    let scope = {}, label = 'All due cards';
    if (topicId) { scope = { topic_id: topicId }; label = topics.find((t) => t.id === Number(topicId))?.name || 'Topic'; }
    else if (courseId) { scope = { course_id: courseId }; label = courses.find((c) => c.id === Number(courseId))?.name || 'Course'; }
    else if (semesterId) { scope = { semester_id: semesterId }; label = semesters.find((s) => s.id === Number(semesterId))?.label || 'Semester'; }
    else if (yearId) { scope = { year_id: yearId }; label = snap.years.find((y) => y.id === Number(yearId))?.label || 'Year'; }
    onStart({ scope, label, cap: cap ? Number(cap) : null, cram, leeches });
    onClose();
  };

  return (
    <Modal title="Custom session" onClose={onClose}>
      <form onSubmit={submit}>
        <label>Year</label>
        <select value={yearId} onChange={(e) => onYear(e.target.value)}>
          <option value="">Any</option>
          {snap.years.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
        </select>

        <label>Semester</label>
        <select value={semesterId} onChange={(e) => onSemester(e.target.value)} disabled={!yearId}>
          <option value="">Any</option>
          {semesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>

        <label>Course</label>
        <select value={courseId} onChange={(e) => onCourse(e.target.value)} disabled={!semesterId}>
          <option value="">Any</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <label>Topic</label>
        <select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={!courseId}>
          <option value="">Any</option>
          {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>

        <label>Session size cap (optional)</label>
        <input type="number" min="1" placeholder="No limit" value={cap} onChange={(e) => setCap(e.target.value)} />

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={cram} onChange={(e) => setCram(e.target.checked)} />
          Cram mode — ignore schedule, don't save SM-2 updates
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={leeches} onChange={(e) => setLeeches(e.target.checked)} />
          Leeches only (failed 5+ times)
        </label>

        <div className="row">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit">Start session</button>
        </div>
      </form>
    </Modal>
  );
}
