import React, { useState, useEffect } from 'react';

const GLYPHS = '!@#$%^&*()_+~`|}{[]\\:;?><,./-=';

/**
 * TextScramble scrambles letters on mount and resolves them left-to-right.
 */
export function TextScramble({ text, duration = 800, delay = 0 }) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    let active = true;
    let timer;
    
    const startTimeout = setTimeout(() => {
      const length = text.length;
      let frame = 0;
      const intervalMs = 25;
      const totalFrames = Math.round(duration / intervalMs);

      const run = () => {
        if (!active) return;
        frame++;
        const progress = frame / totalFrames;
        const resolved = Math.floor(progress * length);

        let scrambled = '';
        for (let i = 0; i < length; i++) {
          if (text[i] === ' ') {
            scrambled += ' ';
          } else if (i < resolved) {
            scrambled += text[i];
          } else {
            scrambled += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        }

        setDisplayText(scrambled);

        if (frame < totalFrames) {
          timer = setTimeout(run, intervalMs);
        } else {
          setDisplayText(text);
        }
      };

      run();
    }, delay);

    return () => {
      active = false;
      clearTimeout(startTimeout);
      clearTimeout(timer);
    };
  }, [text, duration, delay]);

  return <>{displayText}</>;
}
