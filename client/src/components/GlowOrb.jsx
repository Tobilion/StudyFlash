import React from 'react';

/**
 * GlowOrb renders an ambient blurred circle placed fixed behind all elements.
 */
export function GlowOrb({ 
  size = '400px', 
  top, 
  left, 
  right, 
  bottom, 
  color = 'var(--accent)', 
  opacity = 0.14 
}) {
  const style = {
    position: 'fixed',
    width: size,
    height: size,
    borderRadius: '50%',
    backgroundColor: color,
    filter: 'blur(160px)',
    opacity: opacity,
    pointerEvents: 'none',
    zIndex: 0,
    top,
    left,
    right,
    bottom,
  };

  return <div className="glow-orb" style={style} />;
}
