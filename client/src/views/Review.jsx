import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, getOfflineSnapshot, reviewCard } from '../api.js';
import { Confetti } from '../components/Confetti.jsx';
import { CountUp } from '../components/CountUp.jsx';
import { previewIntervalsLocal, formatIntervalDays } from '../sm2local.js';
import { LEECH_THRESHOLD, failCountMap } from '../leech.js';

const RATING_KEYS = { '1': 0, '2': 1, '3': 2, '4': 3 };

function filterByScope(snap, scope, { cram, leeches } = {}) {
  const now = new Date();
  let cards = cram ? snap.flashcards.slice() : snap.flashcards.filter((f) => new Date(f.due_date.replace(' ', 'T')) <= now);
  if (scope.topic_id) cards = cards.filter((f) => f.topic_id === Number(scope.topic_id));
  else if (scope.course_id) {
    const topicIds = new Set(snap.topics.filter((t) => t.course_id === Number(scope.course_id)).map((t) => t.id));
    cards = cards.filter((f) => topicIds.has(f.topic_id));
  } else if (scope.semester_id) {
    const courseIds = new Set(snap.courses.filter((c) => c.semester_id === Number(scope.semester_id)).map((c) => c.id));
    const topicIds = new Set(snap.topics.filter((t) => courseIds.has(t.course_id)).map((t) => t.id));
    cards = cards.filter((f) => topicIds.has(f.topic_id));
  } else if (scope.year_id) {
    const semIds = new Set(snap.semesters.filter((s) => s.year_id === Number(scope.year_id)).map((s) => s.id));
    const courseIds = new Set(snap.courses.filter((c) => semIds.has(c.semester_id)).map((c) => c.id));
    const topicIds = new Set(snap.topics.filter((t) => courseIds.has(t.course_id)).map((t) => t.id));
    cards = cards.filter((f) => topicIds.has(f.topic_id));
  }
  if (leeches) {
    const fails = failCountMap(snap.reviewLogs);
    cards = cards.filter((f) => (fails.get(f.id) || 0) >= LEECH_THRESHOLD);
  }
  return cards.sort((a, b) => a.due_date.localeCompare(b.due_date));
}

export function Review({ scope, label, go, online, cap, cram, leeches }) {
  const [queue, setQueue] = useState(null);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [goodOrBetter, setGoodOrBetter] = useState(0);
  const [nextDue, setNextDue] = useState(null); // preview text from last rating

  useEffect(() => {
    (async () => {
      try {
        let q = await api.dueCards(scope, { cram, leeches });
        if (cap) q = q.slice(0, cap);
        setQueue(q);
        setTotal(q.length);
      } catch {
        const snap = await getOfflineSnapshot();
        if (!snap) return setQueue([]);
        let cards = filterByScope(snap, scope, { cram, leeches });
        if (cap) cards = cards.slice(0, cap);
        setQueue(cards);
        setTotal(cards.length);
      }
    })();
  }, []); // load once per session

  const card = queue ? queue[idx] : null;
  const previews = useMemo(() => (card ? previewIntervalsLocal(card) : []), [card]);

  const rate = useCallback(async (rating) => {
    if (!card) return;
    let updated;
    if (cram) {
      updated = card; // cram mode: nothing persisted, SM-2 is preview-only
      setNextDue(`Cram mode — not saved (would be ${formatIntervalDays(previewIntervalsLocal(card)[rating])})`);
    } else {
      updated = await reviewCard(card, rating);
      if (updated.due_date) setNextDue(`Next review due ${updated.due_date.slice(0, 10)}`);
    }
    setDone((d) => d + 1);
    if (rating >= 2) setGoodOrBetter((g) => g + 1);
    setFlipped(false);
    setQueue((q) => {
      if (rating === 0) return [...q.slice(0, idx), ...q.slice(idx + 1), updated]; // Again: requeue at end
      return [...q.slice(0, idx), ...q.slice(idx + 1)];
    });
    setIdx((i) => (i >= (queue?.length ?? 1) - 1 ? 0 : i));
  }, [card, idx, queue, cram]);

  // Keyboard shortcuts: Space to flip, 1-4 to rate once flipped.
  useEffect(() => {
    const onKey = (e) => {
      if (!card) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!flipped) setFlipped(true);
      } else if (flipped && e.key in RATING_KEYS) {
        rate(RATING_KEYS[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, flipped, rate]);

  if (queue === null) return <p className="empty">Loading…</p>;

  if (!card) {
    const accuracy = done > 0 ? Math.round((100 * goodOrBetter) / done) : 0;
    return (
      <div className="session-summary">
        {done > 0 && <Confetti />}
        <div className="summary-card glass">
          <h2>{done > 0 ? '🎉 Session complete' : `No cards due in "${label}"`}</h2>
          {done > 0 && (
            <>
              <div className="summary-stats">
                <div><div className="num"><CountUp value={done} /></div><div className="label">Reviewed</div></div>
                <div><div className="num"><CountUp value={accuracy} />%</div><div className="label">Accuracy</div></div>
              </div>
              {nextDue && <p className="sub">{nextDue}</p>}
            </>
          )}
          <button onClick={() => go({ name: 'dashboard' })}>Back to dashboard</button>
        </div>
      </div>
    );
  }

  const progressPct = total > 0 ? Math.round((100 * done) / total) : 0;

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <span>
          Reviewing: <strong>{label}</strong>
          {cram && <span className="badge" style={{ marginLeft: 8 }}>Cram — not saved</span>}
          {leeches && <span className="badge" style={{ marginLeft: 8 }}>🔥 Leeches</span>}
        </span>
        <span className="sub" style={{ color: 'var(--muted)' }}>{queue.length} remaining · {done} done</span>
      </div>
      <div className="progress-bar session-progress">
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="flip-scene" onClick={() => !flipped && setFlipped(true)}>
        <div className={`flip-card ${flipped ? 'is-flipped' : ''}`}>
          <div className="flip-face flip-front">
            <div className="q">{card.question}</div>
            <div className="flip-hint">Space or tap to flip</div>
          </div>
          <div className="flip-face flip-back">
            <div className="a">{card.answer}</div>
          </div>
        </div>
      </div>

      <div className="rating-row">
        {!flipped
          ? <button onClick={() => setFlipped(true)}>Show answer <kbd>Space</kbd></button>
          : <>
              <button className="rate-again" onClick={() => rate(0)}><span>Again <kbd>1</kbd></span><span className="rate-preview">{formatIntervalDays(previews[0])}</span></button>
              <button className="rate-hard" onClick={() => rate(1)}><span>Hard <kbd>2</kbd></span><span className="rate-preview">{formatIntervalDays(previews[1])}</span></button>
              <button className="rate-good" onClick={() => rate(2)}><span>Good <kbd>3</kbd></span><span className="rate-preview">{formatIntervalDays(previews[2])}</span></button>
              <button className="rate-easy" onClick={() => rate(3)}><span>Easy <kbd>4</kbd></span><span className="rate-preview">{formatIntervalDays(previews[3])}</span></button>
            </>}
      </div>
      <p style={{ textAlign: 'center' }}>
        <button className="secondary small" onClick={() => go({ name: 'dashboard' })}>End session</button>
      </p>
    </div>
  );
}
