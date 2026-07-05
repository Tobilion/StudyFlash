import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { CountUp } from '../components/CountUp.jsx';
import { DonutRing } from '../components/DonutRing.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { SessionBuilder } from '../components/SessionBuilder.jsx';

export function Dashboard({ go, online }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [builder, setBuilder] = useState(false);

  useEffect(() => {
    api.dashboard().then(setData).catch(() => setError('Dashboard unavailable offline. You can still review cached cards.'));
  }, []);

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Dashboard</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => go({ name: 'review', scope: {}, label: 'All due cards' })}>Review due cards</button>
          <button className="secondary" onClick={() => setBuilder(true)}>Custom session…</button>
          <button className="secondary" onClick={() => go({ name: 'browse' })}>Browse decks</button>
        </div>
      </div>

      {builder && (
        <SessionBuilder
          onStart={(cfg) => go({ name: 'review', ...cfg })}
          onClose={() => setBuilder(false)}
        />
      )}

      {error && <p className="empty">{error}</p>}
      {!data && !error && <Skeleton rows={4} height={80} />}
      {data && (
        <>
          <div className="dash-top">
            <div className="stats">
              <div className="stat glass">
                <div className="num"><CountUp value={data.dueToday} /></div>
                <div className="label">Due today</div>
              </div>
              <div className="stat glass">
                <div className="num"><CountUp value={data.streak} />🔥</div>
                <div className="label">Day streak</div>
              </div>
              <div className="stat glass">
                <div className="num"><CountUp value={data.reviewsToday} /></div>
                <div className="label">Reviews today</div>
              </div>
              <div className="stat glass">
                <div className="num"><CountUp value={data.totalCards} /></div>
                <div className="label">Total cards</div>
              </div>
            </div>
            <div className="donut-card glass">
              <DonutRing value={data.reviewsToday} total={data.reviewsToday + data.dueToday} label="Today's progress" />
            </div>
          </div>

          <h3>Course progress</h3>
          {data.courses.length === 0 && (
            <EmptyState message='No courses yet — hit "Browse decks" to set up your years, semesters and courses.' />
          )}
          {data.courses.map((c) => (
            <div key={c.id} className="list-item glass" style={{ flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <strong>{c.name}{c.code ? ` (${c.code})` : ''}</strong>
                <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                  {c.mastered ?? 0}/{c.total ?? 0} mastered · {c.due ?? 0} due
                </span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: c.total ? `${(100 * (c.mastered || 0)) / c.total}%` : '0%' }} />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
