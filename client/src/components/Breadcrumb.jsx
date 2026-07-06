import React from 'react';
import { motion } from 'framer-motion';

export function Breadcrumb({ path, go, topic }) {
  const linkAnim = {
    initial: { opacity: 0, x: -12 },
    animate: { opacity: 1, x: 0, transition: { duration: 0.25, ease: 'easeOut' } }
  };

  return (
    <div className="breadcrumb">
      <motion.span {...linkAnim}>
        <a onClick={() => go({ name: 'browse', path: {} })}>Home</a>
      </motion.span>
      {path.year && (
        <motion.span {...linkAnim} key={`yr-${path.year.id}`}>
          &nbsp;&rsaquo;&nbsp;<a onClick={() => go({ name: 'browse', path: { year: path.year } })}>{path.year.label}</a>
        </motion.span>
      )}
      {path.semester && (
        <motion.span {...linkAnim} key={`sem-${path.semester.id}`}>
          &nbsp;&rsaquo;&nbsp;<a onClick={() => go({ name: 'browse', path: { year: path.year, semester: path.semester } })}>{path.semester.label}</a>
        </motion.span>
      )}
      {path.course && (
        <motion.span {...linkAnim} key={`crs-${path.course.id}`}>
          &nbsp;&rsaquo;&nbsp;<a onClick={() => go({ name: 'browse', path })}>{path.course.name}</a>
        </motion.span>
      )}
      {topic && (
        <motion.span {...linkAnim} key={`top-${topic.id}`}>
          &nbsp;&rsaquo;&nbsp;<span style={{ color: 'var(--muted)' }}>{topic.name}</span>
        </motion.span>
      )}
    </div>
  );
}

