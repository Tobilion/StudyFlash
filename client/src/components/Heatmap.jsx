import React from 'react';

// GitHub-style activity heatmap. `days` is an ascending array of
// { date: 'YYYY-MM-DD', reviews, focusMin, level: 0-4 }.
export function Heatmap({ days }) {
  if (!days?.length) return null;

  // Pad so the grid starts on Sunday, then chunk into week columns.
  const firstDow = new Date(days[0].date + 'T00:00:00').getDay();
  const cells = [...Array(firstDow).fill(null), ...days];
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <div className="heatmap-scroll">
      <div className="heatmap-grid">
        {weeks.map((week, wi) => (
          <div className="heatmap-col" key={wi}>
            {week.map((day, di) => (
              <div
                key={di}
                className={`heatmap-cell ${day ? `level-${day.level}` : 'level-empty'}`}
                title={day ? `${day.date}: ${day.reviews} review${day.reviews === 1 ? '' : 's'}, ${Math.round(day.focusMin)} focus min` : ''}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heatmap-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => <div key={l} className={`heatmap-cell level-${l}`} />)}
        <span>More</span>
      </div>
    </div>
  );
}
