import React from 'react';

// SVG progress circle showing `value`/`total` with a gradient stroke.
export function DonutRing({ value = 0, total = 0, size = 120, stroke = 10, label, centerLabel }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const offset = circumference * (1 - pct);
  const gradId = `donutGrad-${size}`;

  const displayPercent = centerLabel ?? `${Math.round(pct * 100)}%`;

  return (
    <div className="donut-wrap" style={{ display: 'inline-block' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-2)" />
          </linearGradient>
        </defs>
        <circle 
          cx={size / 2} 
          cy={size / 2} 
          r={radius} 
          stroke="var(--ring-track)" 
          strokeWidth={stroke} 
          fill="none" 
        />
        <circle
          cx={size / 2} 
          cy={size / 2} 
          r={radius}
          stroke={`url(#${gradId})`} 
          strokeWidth={stroke} 
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="donut-arc"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
        />
        <text 
          x="50%" 
          y="50%" 
          textAnchor="middle" 
          className="donut-num" 
          dy="0.32em"
        >
          {displayPercent}
        </text>
      </svg>
      {label && <div className="donut-label">{label}</div>}
    </div>
  );
}

