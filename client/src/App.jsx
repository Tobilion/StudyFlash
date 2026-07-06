import React, { useState, useEffect, useCallback } from 'react';
import { refreshSnapshot, syncPendingReviews, pendingCount, api, getOfflineSnapshot } from './api.js';
import { useOnlineStatus } from './hooks.js';
import { Dashboard } from './views/Dashboard.jsx';
import { Browse } from './views/Browse.jsx';
import { TopicView } from './views/TopicView.jsx';
import { Review } from './views/Review.jsx';
import { Focus } from './views/Focus.jsx';
import { Stats } from './views/Stats.jsx';
import { Landing } from './views/Landing.jsx';
import { GlowOrb } from './components/GlowOrb.jsx';
import { ScrollProgressBar } from './components/ScrollProgressBar.jsx';
import { TubelightNav } from './components/TubelightNav.jsx';
import { useToast } from './components/Toast.jsx';

export default function App() {
  const [view, setView] = useState({ name: 'dashboard' });
  const online = useOnlineStatus();
  const [pending, setPending] = useState(0);
  const [hasCards, setHasCards] = useState(null);
  const toast = useToast();

  const refreshPending = useCallback(() => { pendingCount().then(setPending); }, []);

  const checkHasCards = useCallback(async () => {
    try {
      const d = await api.dashboard();
      setHasCards(d.totalCards > 0);
    } catch {
      const snap = await getOfflineSnapshot();
      setHasCards(snap ? (snap.flashcards || []).length > 0 : false);
    }
  }, []);

  useEffect(() => {
    checkHasCards();
  }, [view, checkHasCards]);

  useEffect(() => {
    if (online) {
      syncPendingReviews().then((res) => {
        if (res && res.synced > 0) {
          toast(`Synced ${res.synced} offline reviews to the server.`, 'success');
        }
        refreshPending();
      });
      refreshSnapshot();
    } else {
      refreshPending();
    }
  }, [online, refreshPending, toast]);

  useEffect(() => { refreshPending(); }, [view, refreshPending]);

  // Network status toast alerts
  const [isFirstNetworkRun, setIsFirstNetworkRun] = useState(true);
  useEffect(() => {
    if (isFirstNetworkRun) {
      setIsFirstNetworkRun(false);
      return;
    }
    toast(
      online ? 'Server connection restored.' : 'You are working offline. Reviews will sync when reconnected.',
      online ? 'success' : 'info'
    );
  }, [online, toast]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'focus', label: 'Focus' },
    { id: 'stats', label: 'Stats' }
  ];

  const handleNavChange = (id) => {
    setView({ name: id });
  };

  const activeNavId = ['dashboard', 'focus', 'stats'].includes(view.name) ? view.name : 'dashboard';

  const renderDashboard = () => {
    if (hasCards === false) {
      return <Landing onStart={() => setView({ name: 'browse' })} />;
    }
    return <Dashboard go={setView} online={online} />;
  };

  return (
    <>
      <ScrollProgressBar />
      
      {/* Ambient background glows */}
      <GlowOrb size="400px" top="-10%" left="-5%" color="var(--accent)" opacity={0.12} />
      <GlowOrb size="380px" bottom="5%" right="-5%" color="var(--accent-2)" opacity={0.08} />

      <header className="topbar">
        <h1 onClick={() => setView({ name: 'dashboard' })}>⚡ StudyFlash</h1>
        <div className="nav-actions">
          <TubelightNav 
            items={navItems} 
            active={activeNavId} 
            onChange={handleNavChange} 
          />
          {pending > 0 && <span className="badge">{pending} review{pending === 1 ? '' : 's'} to sync</span>}
          <span className={`badge ${online ? '' : 'offline'}`}>{online ? 'Online' : 'Offline'}</span>
        </div>
      </header>
      <div className="container">
        {view.name === 'dashboard' && renderDashboard()}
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

