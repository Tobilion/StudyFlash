import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api, isOnline, getOfflineSnapshot } from '../api.js';
import { DonutRing } from '../components/DonutRing.jsx';
import { MagneticButton } from '../components/MagneticButton.jsx';

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

// Two-tone chime via WebAudio — no audio files.
function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  } catch { /* AudioContext unsupported/blocked — silent no-op */ }
}

export function Focus({ online }) {
  const [workMin, setWorkMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [kind, setKind] = useState('work');
  const [totalSec, setTotalSec] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [note, setNote] = useState(null);
  const tickRef = useRef(null);

  useEffect(() => {
    (async () => {
      const snap = online ? await api.snapshot().catch(() => getOfflineSnapshot()) : await getOfflineSnapshot();
      if (snap?.courses) setCourses(snap.courses);
    })();
  }, [online]);

  useEffect(() => {
    if (!running) return;
    tickRef.current = setInterval(() => setRemaining((r) => r - 1), 1000);
    return () => clearInterval(tickRef.current);
  }, [running]);

  const logSession = useCallback(async (durationMin, phaseKind) => {
    if (durationMin < 0.25) return; // ignore negligible partial sessions
    if (!isOnline()) { setNote('Offline — this session was not recorded (sessions require a connection).'); return; }
    try {
      await api.createSession(phaseKind === 'work' && courseId ? Number(courseId) : null, durationMin, phaseKind);
      if (phaseKind === 'work') setCycles((c) => c + 1);
    } catch {
      setNote('Could not save this session to the server.');
    }
  }, [courseId]);

  // Phase complete: log full duration, chime, flip to the other phase.
  useEffect(() => {
    if (remaining > 0 || !running) return;
    setRunning(false);
    playChime();
    logSession(kind === 'work' ? workMin : breakMin, kind);
    const nextKind = kind === 'work' ? 'break' : 'work';
    const nextMin = nextKind === 'work' ? workMin : breakMin;
    setKind(nextKind);
    setTotalSec(nextMin * 60);
    setRemaining(nextMin * 60);
  }, [remaining, running, kind, workMin, breakMin, logSession]);

  const start = () => { setNote(null); setRunning(true); };
  const pause = () => setRunning(false);

  const skip = () => {
    const elapsedMin = (totalSec - remaining) / 60;
    setRunning(false);
    logSession(elapsedMin, kind);
    const nextKind = kind === 'work' ? 'break' : 'work';
    const nextMin = nextKind === 'work' ? workMin : breakMin;
    setKind(nextKind);
    setTotalSec(nextMin * 60);
    setRemaining(nextMin * 60);
  };

  const applyLengths = (w, b) => {
    setWorkMin(w); setBreakMin(b);
    if (!running) {
      const mins = kind === 'work' ? w : b;
      setTotalSec(mins * 60);
      setRemaining(mins * 60);
    }
  };

  const elapsed = totalSec - remaining;

  return (
    <div className="fade-up-item">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <span className="section-label">Timer</span>
          <h2 style={{ margin: 0 }}>Focus</h2>
        </div>
        <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>{cycles} session{cycles === 1 ? '' : 's'} completed today</span>
      </div>

      {note && <p className="empty" style={{ padding: '8px 0', color: 'var(--danger)' }}>{note}</p>}

      <div className="focus-ring-wrap">
        <DonutRing
          value={elapsed}
          total={totalSec}
          size={240}
          stroke={12}
          centerLabel={fmt(Math.max(0, remaining))}
          label={kind === 'work' ? '🎯 Focus session' : '☕ Break time'}
        />
      </div>

      <div className="rating-row">
        {!running ? (
          <MagneticButton onClick={start}>
            {elapsed > 0 ? 'Resume' : 'Start'}
          </MagneticButton>
        ) : (
          <MagneticButton className="secondary" onClick={pause}>
            Pause
          </MagneticButton>
        )}
        <MagneticButton className="secondary" onClick={skip}>
          Skip {kind === 'work' ? 'to break' : 'to focus'}
        </MagneticButton>
      </div>

      <div className="focus-settings glass">
        <div>
          <label>Focus length (min)</label>
          <input type="number" min="1" max="120" value={workMin} disabled={running}
            onChange={(e) => applyLengths(Number(e.target.value) || 1, breakMin)} />
        </div>
        <div>
          <label>Break length (min)</label>
          <input type="number" min="1" max="60" value={breakMin} disabled={running}
            onChange={(e) => applyLengths(workMin, Number(e.target.value) || 1)} />
        </div>
        <div>
          <label>Attach to course (optional)</label>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} disabled={running}>
            <option value="">— none —</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}{c.code ? ` (${c.code})` : ''}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

