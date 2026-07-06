import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const ToastContext = createContext(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

/**
 * ToastProvider coordinates slide-in overlay notifications on the bottom right.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'info', title = '') => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => {
      const updated = [...prev, { id, message, type, title }];
      if (updated.length > 3) {
        return updated.slice(updated.length - 3); // Max 3 stacked
      }
      return updated;
    });
  }, []);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container">
        <AnimatePresence mode="pop-layout">
          {toasts.map((t) => (
            <ToastItem key={t.id} item={t} onClose={() => remove(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ item, onClose }) {
  const { type, message, title } = item;

  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  const iconMap = {
    success: '✨',
    error: '🚨',
    info: '💡'
  };

  const titleMap = {
    success: 'Success',
    error: 'Error',
    info: 'Info'
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className={`toast ${type}`}
    >
      <div className="toast-icon">{iconMap[type] || '🔔'}</div>
      <div className="toast-content">
        <div className="toast-title">{title || titleMap[type]}</div>
        <div className="toast-msg">{message}</div>
      </div>
      <button className="toast-close" onClick={onClose}>×</button>
      <div className="toast-progress">
        <motion.div
          className="toast-progress-fill"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 3.5, ease: 'linear' }}
          style={{ transformOrigin: 'left' }}
        />
      </div>
    </motion.div>
  );
}
