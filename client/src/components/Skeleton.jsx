import React, { useState, useEffect } from 'react';

// Delayed shimmer loading placeholder to avoid flash of load state for fast operations.
export function Skeleton({ rows = 3, height = 60, delay = 100 }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  if (!show) return null;

  return (
    <div className="skeleton-group">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-block" style={{ height }} />
      ))}
    </div>
  );
}

