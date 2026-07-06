import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * TiltCard implements 3D tilt tracking with spring physics and cursor-tracking glows.
 */
export function TiltCard({ children, className = '', onClick, style = {}, ...props }) {
  const cardRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  // Framer Motion coordinates for tilt (-0.5 to 0.5 range)
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Transform coordinates to degrees (max ±10deg)
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [10, -10]), { damping: 22, stiffness: 200 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-10, 10]), { damping: 22, stiffness: 200 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Mouse coords relative to center
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;
    
    x.set(mouseX / width);
    y.set(mouseY / height);

    // Also update CSS variables for Spotlight gradient
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    cardRef.current.style.setProperty('--mx', `${px}px`);
    cardRef.current.style.setProperty('--my', `${py}px`);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    setHovered(false);
  };

  const dynamicBg = hovered
    ? {
        backgroundImage: `radial-gradient(350px circle at var(--mx) var(--my), rgba(99, 102, 241, 0.08), transparent 80%)`,
        backgroundColor: 'var(--surface)',
      }
    : {};

  return (
    <motion.div
      ref={cardRef}
      className={`card glass ${className}`}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        ...dynamicBg,
        perspective: 800,
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      {...props}
    >
      <div style={{ transform: 'translateZ(10px)' }}>{children}</div>
    </motion.div>
  );
}
