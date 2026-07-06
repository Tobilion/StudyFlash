import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, getOfflineSnapshot, reviewCard } from '../api.js';
import { Confetti } from '../components/Confetti.jsx';
import { CountUp } from '../components/CountUp.jsx';
import { DonutRing } from '../components/DonutRing.jsx';
import { MagneticButton } from '../components/MagneticButton.jsx';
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
  const [ratingCounts, setRatingCounts] = useState({ 0: 0, 1: 0, 2: 0, 3: 0 });

  // Distraction free mode: dim and blur header navigation
  useEffect(() => {
    const header = document.querySelector('header.topbar');
    if (header) {
      header.style.opacity = '0.12';
      header.style.filter = 'blur(4px)';
      header.style.pointerEvents = 'none';
    }
    return () => {
      if (header) {
        header.style.opacity = '';
        header.style.filter = '';
        header.style.pointerEvents = '';
      }
    };
  }, []);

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
  }, [scope, cap, cram, leeches]);

  const card = queue ? queue[idx] : null;
  const previews = useMemo(() => (card ? previewIntervalsLocal(card) : []), [card]);

  const rate = useCallback(async (rating) => {
    if (!card) return;
    
    setRatingCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
    
    let updated;
    if (cram) {
      updated = card;
      setNextDue(`Cram mode — not saved (would be ${formatIntervalDays(previewIntervalsLocal(card)[rating])})`);
    } else {
      updated = await reviewCard(card, rating);
      if (updated.due_date) {
        setNextDue(`Next review due ${updated.due_date.slice(0, 10)}`);
      }
    }
    setDone((d) => d + 1);
    if (rating >= 2) setGoodOrBetter((g) => g + 1);
    setFlipped(false);
    setQueue((q) => {
      if (rating === 0) return [...q.slice(0, idx), ...q.slice(idx + 1), updated]; // Requeue Again at end
      return [...q.slice(0, idx), ...q.slice(idx + 1)];
    });
    setIdx((i) => (i >= (queue?.length ?? 1) - 1 ? 0 : i));
  }, [card, idx, queue, cram]);

  // Keyboard shortcuts: Space to flip/unflip, 1-4 to rate
  useEffect(() => {
    const onKey = (e) => {
      if (!card) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key in RATING_KEYS) {
        rate(RATING_KEYS[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, flipped, rate]);

  if (queue === null) {
    return <p className="empty">Loading review stage…</p>;
  }

  // Session complete screen
  if (!card) {
    const accuracy = done > 0 ? Math.round((100 * goodOrBetter) / done) : 0;
    return (
      <div className="session-summary fade-up-item">
        {done > 0 && <Confetti />}
        <div className="summary-card glass" style={{ width: '100%' }}>
          <span className="section-label">Session complete</span>
          <h2 style={{ margin: '0 0 20px', fontSize: '1.6rem' }}>
            {done > 0 ? '🎉 All caught up!' : `No cards due in "${label}"`}
          </h2>
          
          {done > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', marginBottom: '28px', gap: '16px', flexWrap: 'wrap' }}>
                <DonutRing value={goodOrBetter} total={done} size={110} stroke={8} label="Accuracy" />
                <div style={{ textAlign: 'left' }}>
                  <span className="section-label" style={{ fontSize: '9px' }}>Reviewed</span>
                  <div style={{ fontSize: '2rem', fontWeight: 900, background: 'var(--grad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    <CountUp value={done} />
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Flashcards total</div>
                </div>
              </div>

              {/* breakdown bars */}
              <div style={{ textAlign: 'left', marginBottom: '28px' }}>
                <span className="section-label" style={{ fontSize: '9px', marginBottom: '6px', display: 'block' }}>Response Breakdown</span>
                {[
                  { label: 'Again', count: ratingCounts[0], color: '#ef4444' },
                  { label: 'Hard', count: ratingCounts[1], color: '#f59e0b' },
                  { label: 'Good', count: ratingCounts[2], color: '#3b82f6' },
                  { label: 'Easy', count: ratingCounts[3], color: '#10b981' }
                ].map((item, idx) => {
                  const maxCount = Math.max(1, ...Object.values(ratingCounts));
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={idx} style={{ marginBottom: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', marginBottom: '2px' }}>
                        <span>{item.label}</span>
                        <span style={{ fontWeight: 600 }}>{item.count}</span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--surface-2)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div 
                          style={{ 
                            height: '100%', 
                            width: `${pct}%`, 
                            background: item.color, 
                            transition: 'width 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)' 
                          }} 
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {nextDue && <p className="sub" style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '24px' }}>{nextDue}</p>}
            </>
          )}
          
          <MagneticButton 
            className="large-cta"
            onClick={() => go({ name: 'dashboard' })} 
            style={{ width: '100%', padding: '12px' }}
          >
            Back to dashboard
          </MagneticButton>
        </div>
      </div>
    );
  }

  const progressPct = total > 0 ? Math.round((100 * done) / total) : 0;

  return (
    <div className="fade-up-item">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <span>
          Reviewing: <strong>{label}</strong>
          {cram && <span className="badge" style={{ marginLeft: 8 }}>Cram</span>}
          {leeches && <span className="badge" style={{ marginLeft: 8, color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.2)' }}>🔥 Leeches</span>}
        </span>
        <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
          {queue.length} remaining · {done} done
        </span>
      </div>
      
      {/* Session progress with text */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.74rem' }}>Progress</span>
        <span style={{ fontSize: '0.76rem', fontWeight: 600 }}>{done} of {total}</span>
      </div>
      <div className="progress-bar session-progress" style={{ marginTop: 0 }}>
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* 3D Flipping Stage */}
      <div className="flip-scene" onClick={() => setFlipped(!flipped)}>
        <div className={`flip-card ${flipped ? 'is-flipped' : ''}`}>
          <div className="flip-face flip-front">
            <div className="q">{card.question}</div>
            <div className="flip-hint">Tap card or press Space to flip</div>
          </div>
          <div className="flip-face flip-back">
            <div className="a">{card.answer}</div>
            <div className="flip-hint">Tap card or press Space to flip</div>
          </div>
        </div>
      </div>

      <div className="rating-row">
        {!flipped ? (
          <MagneticButton 
            onClick={() => setFlipped(true)}
            style={{ padding: '12px 28px' }}
          >
            Show answer <kbd>Space</kbd>
          </MagneticButton>
        ) : (
          <>
            <button className="rate-again" onClick={() => rate(0)}>
              <span>Again <kbd>1</kbd></span>
              <span className="rate-preview">→ {formatIntervalDays(previews[0])}</span>
            </button>
            <button className="rate-hard" onClick={() => rate(1)}>
              <span>Hard <kbd>2</kbd></span>
              <span className="rate-preview">→ {formatIntervalDays(previews[1])}</span>
            </button>
            <button className="rate-good" onClick={() => rate(2)}>
              <span>Good <kbd>3</kbd></span>
              <span className="rate-preview">→ {formatIntervalDays(previews[2])}</span>
            </button>
            <button className="rate-easy" onClick={() => rate(3)}>
              <span>Easy <kbd>4</kbd></span>
              <span className="rate-preview">→ {formatIntervalDays(previews[3])}</span>
            </button>
          </>
        )}
      </div>
      
      <p style={{ textAlign: 'center', marginTop: '28px' }}>
        <button className="secondary small" onClick={() => go({ name: 'dashboard' })}>End session</button>
      </p>
    </div>
  );
}
