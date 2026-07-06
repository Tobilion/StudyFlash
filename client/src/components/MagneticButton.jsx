import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * MagneticButton shifts slightly toward the cursor on hover and springs back on leave.
 */
export function MagneticButton({ 
  children, 
  className = '', 
  onClick, 
  style = {}, 
  type = 'button', 
  disabled = false,
  ...props 
}) {
  const buttonRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { damping: 16, stiffness: 160 });
  const springY = useSpring(y, { damping: 16, stiffness: 160 });

  const handleMouseMove = (e) => {
    if (!buttonRef.current || disabled) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Offset from center
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;
    
    // Attract toward pointer at 0.3x offset
    x.set(mouseX * 0.3);
    y.set(mouseY * 0.3);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={buttonRef}
      type={type}
      className={className}
      onClick={onClick}
      disabled={disabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        x: springX,
        y: springY,
      }}
      whileTap={disabled ? {} : { scale: 0.97 }}
      {...props}
    >
      {children}
    </motion.button>
  );
}
