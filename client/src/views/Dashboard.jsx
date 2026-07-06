import React, { useState, useEffect } from 'react';
import { api, getOfflineSnapshot } from '../api.js';
import { CountUp } from '../components/CountUp.jsx';
import { DonutRing } from '../components/DonutRing.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { SessionBuilder } from '../components/SessionBuilder.jsx';
import { SpotlightCard } from '../components/SpotlightCard.jsx';
import { TiltCard } from '../components/TiltCard.jsx';
import { MagneticButton } from '../components/MagneticButton.jsx';
import { Heatmap } from '../components/Heatmap.jsx';
import { computeDashboardFromSnapshot, computeStatsFromSnapshot } from '../statsLocal.js';

export function Dashboard({ go, online }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [builder, setBuilder] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const dashData = await api.dashboard();
        let statsData = null;
        try {
          statsData = await api.stats(98); // 14 weeks = 98 days
        } catch {
          // ignore
        }
        setData({ ...dashData, heatmap: statsData ? statsData.heatmap : null });
      } catch {
        const snap = await getOfflineSnapshot();
        if (snap) {
          const dashData = computeDashboardFromSnapshot(snap);
          const statsData = computeStatsFromSnapshot(snap, 98);
          setData({ ...dashData, heatmap: statsData.heatmap });
        } else {
          setError('Dashboard unavailable offline. You can still review cached cards.');
        }
      }
    };
    load();
  }, []);

  return (
    <div className="fade-up-item">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <span className="section-label">Overview</span>
          <h2 style={{ margin: 0 }}>Dashboard</h2>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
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
              <SpotlightCard className="stat">
                <div className="num"><CountUp value={data.dueToday} /></div>
                <div className="label">Due today</div>
              </SpotlightCard>
              <SpotlightCard className="stat">
                <div className="num"><CountUp value={data.streak} />🔥</div>
                <div className="label">Day streak</div>
              </SpotlightCard>
              <SpotlightCard className="stat">
                <div className="num"><CountUp value={data.reviewsToday} /></div>
                <div className="label">Reviews today</div>
              </SpotlightCard>
              <SpotlightCard className="stat">
                <div className="num"><CountUp value={data.totalCards} /></div>
                <div className="label">Total cards</div>
              </SpotlightCard>
            </div>
            <div className="donut-card glass">
              <DonutRing value={data.reviewsToday} total={data.reviewsToday + data.dueToday} label="Today's progress" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', margin: '24px 0 32px' }}>
            <MagneticButton 
              className="large-cta"
              onClick={() => go({ name: 'review', scope: {}, label: 'All due cards' })}
              disabled={data.dueToday === 0}
              style={{ padding: '14px 28px' }}
            >
              Start review
              <span className="badge" style={{ marginLeft: 8, background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff' }}>
                {data.dueToday} due
              </span>
            </MagneticButton>
          </div>

          <span className="section-label">Courses</span>
          <h3 className="section-title">Course progress</h3>
          {data.courses.length === 0 ? (
            <EmptyState 
              title="No Courses" 
              message='No courses yet — hit "Browse decks" to set up your years, semesters and courses.'
              actionText="Browse decks"
              onAction={() => go({ name: 'browse' })}
            />
          ) : (
            <div className="grid">
              {data.courses.map((c) => (
                <TiltCard 
                  key={c.id} 
                  onClick={() => go({ name: 'browse', path: {} })}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', minHeight: '140px' }}
                >
                  <div>
                    <strong style={{ fontSize: '1.05rem', display: 'block', marginBottom: '2px' }}>{c.name}</strong>
                    {c.code && <span className="sub" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{c.code}</span>}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                    <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                      {c.mastered ?? 0}/{c.total ?? 0} mastered
                      <div style={{ color: 'var(--accent-2)', marginTop: '2px', fontWeight: 600 }}>{c.due ?? 0} due</div>
                    </span>
                    <DonutRing value={c.mastered ?? 0} total={c.total ?? 0} size={50} stroke={5} />
                  </div>
                </TiltCard>
              ))}
            </div>
          )}

          {data.heatmap && (
            <div style={{ marginTop: '36px' }}>
              <span className="section-label">Activity</span>
              <h3 className="section-title">Recent Activity (14 weeks)</h3>
              <div className="glass" style={{ padding: '20px' }}>
                <Heatmap days={data.heatmap} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

