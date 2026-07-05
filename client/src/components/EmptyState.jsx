import React from 'react';

// Friendly inline-SVG illustration + message for empty lists.
export function EmptyState({ message }) {
  return (
    <div className="empty-state">
      <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="24" width="60" height="46" rx="8" className="es-card" transform="rotate(-6 40 47)" />
        <rect x="34" y="18" width="60" height="46" rx="8" className="es-card es-card-top" />
        <circle cx="64" cy="38" r="5" className="es-dot" />
        <line x1="46" y1="52" x2="82" y2="52" className="es-line" />
        <line x1="46" y1="60" x2="72" y2="60" className="es-line" />
      </svg>
      <p>{message}</p>
    </div>
  );
}
