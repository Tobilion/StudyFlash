import React from 'react';

export function Skeleton({ rows = 3, height = 60 }) {
  return (
    <div className="skeleton-group">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-block" style={{ height }} />
      ))}
    </div>
  );
}
