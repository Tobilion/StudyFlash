import React, { useState, useEffect, useRef } from 'react';
import { api, isOnline, getOfflineSnapshot } from '../api.js';
import { computeStatsFromSnapshot } from '../statsLocal.js';
import { CountUp } from '../components/CountUp.jsx';
import { Heatmap } from '../components/Heatmap.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { SpotlightCard } from '../components/SpotlightCard.jsx';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Stats() {
  const [data, setData] = useState(null);
  const [offlineNote, setOfflineNote] = useState(false);
  
  // Weekday SVG bars animation state
  const [animateBars, setAnimateBars] = useState(false);
  const chartRef = useRef(null);

  useEffect(() => {
    (async () => {
      if (isOnline()) {
        try { return setData(await api.stats()); } catch { /* fall through */ }
      }
      const snap = await getOfflineSnapshot();
      if (snap) { setOfflineNote(true); setData(computeStatsFromSnapshot(snap)); }
    })();
  }, []);

  useEffect(() => {
    if (!data) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAnimateBars(true);
        }
      },
      { threshold: 0.1 }
    );
    if (chartRef.current) {
      observer.observe(chartRef.current);
    }
    return () => {
      observer.disconnect();
    };
  }, [data]);

  if (!data) return <Skeleton rows={4} height={70} />;

  const maxWeekday = Math.max(1, ...data.weekdayReviews);
  const maxCourseMin = Math.max(1, ...data.courseTimeSplit.map((c) => c.minutes));
  const totalActivity = data.heatmap.reduce((s, d) => s + d.reviews + d.focusMin, 0);

  return (
    <div className="fade-up-item">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <span className="section-label">Performance</span>
          <h2 style={{ margin: 0 }}>Stats</h2>
        </div>
        {offlineNote && <span className="badge offline">Offline — Cached Data</span>}
      </div>

      <div className="dash-top" style={{ margin: '16px 0 28px' }}>
        <div className="stats">
          <SpotlightCard className="stat">
            <div className="num"><CountUp value={data.streak.current} />🔥</div>
            <div className="label">Current streak</div>
          </SpotlightCard>
          <SpotlightCard className="stat">
            <div className="num"><CountUp value={data.streak.longest} /></div>
            <div className="label">Longest streak</div>
          </SpotlightCard>
          <SpotlightCard className="stat">
            <div className="num"><CountUp value={data.totalFocusHours} /></div>
            <div className="label">Focus hours</div>
          </SpotlightCard>
          <SpotlightCard className="stat">
            <div className="num"><CountUp value={data.totalReviews} /></div>
            <div className="label">Total reviews</div>
          </SpotlightCard>
        </div>
      </div>

      <span className="section-label">Heatmap</span>
      <h3 className="section-title">Activity (26 weeks)</h3>
      {totalActivity === 0 ? (
        <EmptyState 
          title="No Logs Recorded"
          message="No activity logged yet — review some cards or run a focus session to start building your streak." 
        />
      ) : (
        <div className="glass" style={{ padding: '20px', marginBottom: '28px' }}>
          <Heatmap days={data.heatmap} />
        </div>
      )}

      <span className="section-label">Distribution</span>
      <h3 className="section-title">Reviews by weekday</h3>
      <div className="weekday-chart glass" ref={chartRef} style={{ marginBottom: '28px' }}>
        <svg viewBox="0 0 280 110" width="100%" height="110" preserveAspectRatio="none">
          {data.weekdayReviews.map((n, i) => {
            const barW = 28, gap = 12;
            const targetH = Math.round((n / maxWeekday) * 80);
            const h = animateBars ? targetH : 0;
            const x = i * (barW + gap) + gap / 2;
            return (
              <g key={i}>
                <rect 
                  x={x} 
                  y={90 - h} 
                  width={barW} 
                  height={h} 
                  rx="5" 
                  fill="url(#wkGrad)" 
                  style={{ transition: 'height 1s cubic-bezier(0.2, 0.8, 0.2, 1), y 1s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
                />
                <text x={x + barW / 2} y="104" textAnchor="middle" className="wk-label">{WEEKDAY_LABELS[i]}</text>
              </g>
            );
          })}
          <defs>
            <linearGradient id="wkGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent-2)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <span className="section-label">Breakdown</span>
      <h3 className="section-title">Focus time by course</h3>
      {data.courseTimeSplit.length === 0 ? (
        <EmptyState 
          title="No Sessions Setup"
          message="No focus sessions attached to a course yet." 
        />
      ) : (
        data.courseTimeSplit.map((c) => (
          <div key={c.id} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <strong>{c.name}{c.code ? ` (${c.code})` : ''}</strong>
              <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{Math.round(c.minutes)} min</span>
            </div>
            <div className="progress-bar" style={{ marginTop: '8px' }}>
              <div className="progress-fill" style={{ width: `${(100 * c.minutes) / maxCourseMin}%` }} />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

