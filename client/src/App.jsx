import React, { useState, useEffect, useCallback } from 'react';
import { refreshSnapshot, syncPendingReviews, pendingCount } from './api.js';
import { useOnlineStatus } from './hooks.js';
import { Dashboard } from './views/Dashboard.jsx';
import { Browse } from './views/Browse.jsx';
import { TopicView } from './views/TopicView.jsx';
import { Review } from './views/Review.jsx';
import { Focus } from './views/Focus.jsx';
import { Stats } from './views/Stats.jsx';

export default function App() {
  const [view, setView] = useState({ name: 'dashboard' });
  const online = useOnlineStatus();
  const [pending, setPending] = useState(0);

  const refreshPending = useCallback(() => { pendingCount().then(setPending); }, []);

  useEffect(() => {
    if (online) {
      syncPendingReviews().then(refreshPending);
      refreshSnapshot();
    } else {
      refreshPending();
    }
  }, [online]);

  useEffect(() => { refreshPending(); }, [view]);

  return (
    <>
      <header className="topbar">
        <h1 onClick={() => setView({ name: 'dashboard' })}>⚡ StudyFlash</h1>
        <div className="nav-actions">
          <button className={`secondary small ${view.name === 'focus' ? 'active-nav' : ''}`} onClick={() => setView({ name: 'focus' })}>Focus</button>
          <button className={`secondary small ${view.name === 'stats' ? 'active-nav' : ''}`} onClick={() => setView({ name: 'stats' })}>Stats</button>
          {pending > 0 && <span className="badge">{pending} review{pending === 1 ? '' : 's'} to sync</span>}
          <span className={`badge ${online ? '' : 'offline'}`}>{online ? 'Online' : 'Offline'}</span>
        </div>
      </header>
      <div className="container">
        {view.name === 'dashboard' && <Dashboard go={setView} online={online} />}
        {view.name === 'browse' && <Browse path={view.path || {}} go={setView} online={online} />}
        {view.name === 'topic' && <TopicView path={view.path} topic={view.topic} go={setView} online={online} />}
        {view.name === 'review' && (
          <Review scope={view.scope} label={view.label} go={setView} online={online}
            cap={view.cap} cram={view.cram} leeches={view.leeches} />
        )}
        {view.name === 'focus' && <Focus online={online} />}
        {view.name === 'stats' && <Stats online={online} />}
      </div>
    </>
  );
}
