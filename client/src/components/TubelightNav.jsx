import React, { useRef, useEffect, useState } from 'react';

/**
 * TubelightNav displays items with a sliding glow pill underneath the active tab.
 */
export function TubelightNav({ items, active, onChange }) {
  const containerRef = useRef(null);
  const [activeRect, setActiveRect] = useState(null);

  useEffect(() => {
    const updatePosition = () => {
      if (!containerRef.current) return;
      const activeElement = containerRef.current.querySelector('.tubelight-nav-item.active');
      if (activeElement) {
        setActiveRect({
          left: activeElement.offsetLeft,
          width: activeElement.offsetWidth,
        });
      } else {
        setActiveRect(null);
      }
    };

    updatePosition();
    // Wait briefly for fonts or layout settling
    const timer = setTimeout(updatePosition, 50);
    window.addEventListener('resize', updatePosition);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
    };
  }, [active, items]);

  return (
    <div className="tubelight-nav-container" ref={containerRef}>
      {activeRect && (
        <div
          className="tubelight-nav-pill"
          style={{
            left: `${activeRect.left}px`,
            width: `${activeRect.width}px`,
          }}
        />
      )}
      {items.map((item) => (
        <div
          key={item.id}
          className={`tubelight-nav-item ${item.id === active ? 'active' : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}
