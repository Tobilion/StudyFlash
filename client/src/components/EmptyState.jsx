import React from 'react';
import { MagneticButton } from './MagneticButton.jsx';

// Friendly inline-SVG illustration + message for empty lists.
export function EmptyState({ 
  title = 'No Data Available', 
  message, 
  actionText, 
  onAction 
}) {
  // If the old code just passed "message" as a single prop, treat it as the explanation
  const explanation = message || 'There is nothing here yet. Get started by adding a new item.';
  const headline = message && !message.includes('yet') ? 'Empty List' : title;

  return (
    <div className="empty-state">
      <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="24" width="60" height="46" rx="8" className="es-card" transform="rotate(-6 40 47)" />
        <rect x="34" y="18" width="60" height="46" rx="8" className="es-card es-card-top" />
        <circle cx="64" cy="38" r="5" className="es-dot" />
        <line x1="46" y1="52" x2="82" y2="52" className="es-line" />
        <line x1="46" y1="60" x2="72" y2="60" className="es-line" />
      </svg>
      <h3>{headline}</h3>
      <p>{explanation}</p>
      {onAction && actionText && (
        <MagneticButton onClick={onAction} style={{ marginTop: '8px' }}>
          {actionText}
        </MagneticButton>
      )}
    </div>
  );
}

