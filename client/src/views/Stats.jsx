import React, { useState, useEffect } from 'react';
import { api, isOnline, getOfflineSnapshot } from '../api.js';
import { computeStatsFromSnapshot } from '../statsLocal.js';
import { CountUp } from '../components/CountUp.jsx';
import { Heatmap } from '../components/Heatmap.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Stats() {
  const [data, setData] = useState(null);
  const [offlineNote, setOfflineNote] = useState(false);

  useEffect(() => {
    (async () => {
      if (isOnline()) {
        try { return setData(await api.stats()); } catch { /* fall through */ }
      }
      const snap = await getOfflineSnapshot();
      if (snap) { setOfflineNote(true); setData(computeStatsFromSnapshot(snap)); }
    })();
  }, []);

  if (!data) return <Skeleton rows={4} height={70} />;

  const maxWeekday = Math.max(1, ...data.weekdayReviews);
  const maxCourseMin = Math.max(1, ...data.courseTimeSplit.map((c) => c.minutes));
  const totalActivity = data.heatmap.reduce((s, d) => s + d.reviews + d.focusMin, 0);

  return (
    <div>
      <h2 style={{ margin: '0 0 4px' }}>Stats</h2>
      {offlineNote && <p className="sub" style={{ color: 'var(--muted)' }}>Offline — showing cached data.</p>}

      <div className="dash-top">
        <div className="stats">
          <div className="stat glass">
            <div className="num"><CountUp value={data.streak.current} />🔥</div>
            <div className="label">Current streak</div>
          </div>
          <div className="stat glass">
            <div className="num"><CountUp value={data.streak.longest} /></div>
            <div className="label">Longest streak</div>
          </div>
          <div className="stat glass">
            <div className="num"><CountUp value={data.totalFocusHours} /></div>
            <div className="label">Focus hours</div>
          </div>
          <div className="stat glass">
            <div className="num"><CountUp value={data.totalReviews} /></div>
            <div className="label">Total reviews</div>
          </div>
        </div>
      </div>

      <h3>Activity (26 weeks)</h3>
      {totalActivity === 0
        ? <EmptyState message="No activity logged yet — review some cards or run a focus session to start building your streak." />
        : <Heatmap days={data.heatmap} />}

      <h3>Reviews by weekday</h3>
      <div className="weekday-chart glass">
        <svg viewBox="0 0 280 110" width="100%" height="110" preserveAspectRatio="none">
          {data.weekdayReviews.map((n, i) => {
            const barW = 28, gap = 12, h = Math.round((n / maxWeekday) * 80);
            const x = i * (barW + gap) + gap / 2;
            return (
              <g key={i}>
                <rect x={x} y={90 - h} width={barW} height={h} rx="5" fill="url(#wkGrad)" />
                <text x={x + barW / 2} y="104" textAnchor="middle" className="wk-label">{WEEKDAY_LABELS[i]}</text>
              </g>
            );
          })}
          <defs>
            <linearGradient id="wkGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="var(--accent-1)" />
              <stop offset="100%" stopColor="var(--accent-2)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <h3>Focus time by course</h3>
      {data.courseTimeSplit.length === 0
        ? <EmptyState message="No focus sessions attached to a course yet." />
        : data.courseTimeSplit.map((c) => (
          <div key={c.id} className="list-item glass" style={{ flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <strong>{c.name}{c.code ? ` (${c.code})` : ''}</strong>
              <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{Math.round(c.minutes)} min</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${(100 * c.minutes) / maxCourseMin}%` }} />
            </div>
          </div>
        ))}
    </div>
  );
}
