// API layer with offline awareness.
import { saveSnapshot, loadSnapshot, queueReview, getPendingReviews, clearPendingReviews } from './idb.js';
import { applySm2Local } from './sm2local.js';

const BASE = '/api';

async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  // hierarchy
  years: () => req('/years'),
  createYear: (label) => req('/years', { method: 'POST', body: JSON.stringify({ label }) }),
  updateYear: (id, label) => req(`/years/${id}`, { method: 'PUT', body: JSON.stringify({ label }) }),
  deleteYear: (id) => req(`/years/${id}`, { method: 'DELETE' }),

  semesters: (yearId) => req(`/years/${yearId}/semesters`),
  createSemester: (year_id, label) => req('/semesters', { method: 'POST', body: JSON.stringify({ year_id, label }) }),
  updateSemester: (id, label) => req(`/semesters/${id}`, { method: 'PUT', body: JSON.stringify({ label }) }),
  deleteSemester: (id) => req(`/semesters/${id}`, { method: 'DELETE' }),

  courses: (semesterId) => req(`/semesters/${semesterId}/courses`),
  createCourse: (semester_id, name, code) => req('/courses', { method: 'POST', body: JSON.stringify({ semester_id, name, code }) }),
  updateCourse: (id, data) => req(`/courses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCourse: (id) => req(`/courses/${id}`, { method: 'DELETE' }),

  topics: (courseId) => req(`/courses/${courseId}/topics`),
  createTopic: (course_id, name, notes_link) => req('/topics', { method: 'POST', body: JSON.stringify({ course_id, name, notes_link }) }),
  updateTopic: (id, data) => req(`/topics/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTopic: (id) => req(`/topics/${id}`, { method: 'DELETE' }),

  flashcards: (topicId) => req(`/topics/${topicId}/flashcards`),
  createFlashcard: (topic_id, question, answer) => req('/flashcards', { method: 'POST', body: JSON.stringify({ topic_id, question, answer }) }),
  updateFlashcard: (id, data) => req(`/flashcards/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFlashcard: (id) => req(`/flashcards/${id}`, { method: 'DELETE' }),

  dueCards: (scope = {}, opts = {}) => {
    const params = { ...scope };
    if (opts.cram) params.cram = 1;
    if (opts.leeches) params.leeches = 1;
    const q = new URLSearchParams(params).toString();
    return req(`/review/due${q ? '?' + q : ''}`);
  },
  submitReview: (cardId, rating) => req(`/review/${cardId}`, { method: 'POST', body: JSON.stringify({ rating }) }),
  dashboard: () => req('/dashboard'),
  snapshot: () => req('/snapshot'),

  stats: (days = 182) => req(`/stats?days=${days}`),
  createSession: (course_id, duration_min, kind) =>
    req('/sessions', { method: 'POST', body: JSON.stringify({ course_id, duration_min, kind }) })
};

// ---------- Offline layer ----------

export function isOnline() {
  return navigator.onLine;
}

export async function refreshSnapshot() {
  try {
    const snap = await api.snapshot();
    await saveSnapshot(snap);
    return snap;
  } catch {
    return loadSnapshot();
  }
}

export async function getOfflineSnapshot() {
  return loadSnapshot();
}

// Offline review: apply SM-2 locally to keep session scheduling sane,
// queue the rating, persist updated card back into snapshot.
export async function reviewCard(card, rating) {
  if (isOnline()) {
    try {
      return await api.submitReview(card.id, rating);
    } catch {
      // fall through to offline path (e.g. server down)
    }
  }
  const updated = { ...card, ...applySm2Local(card, rating) };
  await queueReview({ flashcard_id: card.id, rating, reviewed_at: new Date().toISOString().replace('T', ' ').slice(0, 19) });
  const snap = await loadSnapshot();
  if (snap) {
    snap.flashcards = snap.flashcards.map((f) => (f.id === card.id ? updated : f));
    await saveSnapshot(snap);
  }
  return updated;
}

export async function syncPendingReviews() {
  const pending = await getPendingReviews();
  if (!pending.length || !isOnline()) return { synced: 0 };
  try {
    const result = await req('/review/sync', {
      method: 'POST',
      body: JSON.stringify({ reviews: pending.map(({ flashcard_id, rating, reviewed_at }) => ({ flashcard_id, rating, reviewed_at })) })
    });
    await clearPendingReviews();
    await refreshSnapshot();
    return result;
  } catch {
    return { synced: 0 };
  }
}

export async function pendingCount() {
  return (await getPendingReviews()).length;
}
