import React, { useEffect, useState } from 'react';
import { GlowOrb } from '../components/GlowOrb.jsx';
import { TextScramble } from '../components/TextScramble.jsx';
import { MagneticButton } from '../components/MagneticButton.jsx';

/**
 * Landing view rendered when there are no decks/cards in the database.
 */
export function Landing({ onStart }) {
  const [flipped, setFlipped] = useState(false);
  const [timelineStep, setTimelineStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFlipped((f) => !f);
      setTimelineStep((s) => (s + 1) % 3);
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const intervals = ['1d', '6d', '15d'];

  return (
    <div className="landing-view">
      <GlowOrb size="400px" top="-10%" left="-10%" color="var(--accent)" opacity={0.16} />
      <GlowOrb size="500px" bottom="-15%" right="-10%" color="var(--accent-2)" opacity={0.12} />

      <div className="landing-hero fade-up-item">
        <span className="section-label">Spaced Repetition Flashcards</span>
        <h1 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '16px', lineHeight: 1.15 }}>
          <TextScramble text="Remember everything you study." />
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: '1.1rem', margin: '0 auto 32px', maxWidth: '580px', lineHeight: 1.6 }}>
          An intelligent offline-syncing flashcard application that schedules reviews at increasing intervals based on your recall strength.
        </p>
        <MagneticButton className="large-cta" onClick={onStart}>
          Create your first deck
        </MagneticButton>
      </div>

      <div className="landing-preview-card fade-up-item" style={{ animationDelay: '200ms' }}>
        <div className={`landing-preview-flip ${flipped ? 'is-flipped' : ''}`}>
          <div className="landing-preview-face landing-preview-front">
            <div>
              <span className="section-label" style={{ fontSize: '9px' }}>Question</span>
              <div style={{ marginTop: '8px' }}>What is StudyFlash?</div>
            </div>
          </div>
          <div className="landing-preview-face landing-preview-back">
            <div>
              <span className="section-label" style={{ fontSize: '9px', color: 'var(--accent-2)' }}>Answer</span>
              <div style={{ marginTop: '8px' }}>A premium study companion built with SM-2 spaced repetition algorithms.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="landing-timeline fade-up-item" style={{ animationDelay: '400ms' }}>
        <div className="landing-timeline-steps">
          <div className="landing-timeline-line">
            <div 
              className="landing-timeline-line-progress"
              style={{ width: `${(timelineStep / 2) * 100}%`, height: '2px', background: 'var(--grad)', position: 'absolute', top: 0, left: 0 }}
            />
          </div>
          {[0, 1, 2].map((step) => (
            <div
              key={step}
              className={`landing-timeline-dot ${step <= timelineStep ? 'active' : ''}`}
            >
              {intervals[step]}
            </div>
          ))}
        </div>
        <div className="landing-timeline-label" style={{ marginTop: '8px', fontSize: '0.68rem', textAlign: 'center', letterSpacing: '0.05em' }}>
          SM-2 interval growth timeline
        </div>
      </div>
    </div>
  );
}
