import React from 'react';

export function ExportBar({ scope }) {
  const q = new URLSearchParams(scope).toString();
  return (
    <span style={{ display: 'inline-flex', gap: 6 }}>
      <a href={`/api/export/csv${q ? '?' + q : ''}`} download><button className="secondary small">Export CSV</button></a>
      <a href={`/api/export/anki${q ? '?' + q : ''}`} download><button className="secondary small">Export Anki</button></a>
    </span>
  );
}
