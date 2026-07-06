import React, { useEffect, useRef, useState } from 'react';

// Animates from 0 to `value` over `duration` ms once the element enters the viewport.
export function CountUp({ value, duration = 1000 }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);
  const containerRef = useRef(null);
  const [triggered, setTriggered] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !triggered) {
          setTriggered(true);
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [triggered]);

  useEffect(() => {
    if (!triggered) return;
    const target = Number(value) || 0;
    const start = performance.now();
    const from = 0;
    cancelAnimationFrame(rafRef.current);
    
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setDisplay(Math.round(from + (target - from) * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration, triggered]);

  return <span ref={containerRef}>{display}</span>;
}

