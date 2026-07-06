import React, { useRef, useState } from 'react';

/**
 * SpotlightCard renders a glass card with cursor-tracking radial highlights.
 */
export function SpotlightCard({ children, className = '', onClick, style = {}, ...props }) {
  const cardRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cardRef.current.style.setProperty('--mx', `${x}px`);
    cardRef.current.style.setProperty('--my', `${y}px`);
  };

  const dynamicBg = hovered
    ? {
        backgroundImage: `radial-gradient(350px circle at var(--mx) var(--my), rgba(99, 102, 241, 0.08), transparent 80%)`,
        backgroundColor: 'var(--surface)',
      }
    : {};

  return (
    <div
      ref={cardRef}
      className={`card glass ${className}`}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleMouseMove}
      style={{ ...style, ...dynamicBg }}
      {...props}
    >
      {children}
    </div>
  );
}
