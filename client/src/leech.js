// Mirrors server/src/leech.js — keep the threshold in sync. Used to flag/filter leech
// cards from the offline snapshot's reviewLogs (online requests get fail_count from the API instead).
export const LEECH_THRESHOLD = 5;

export function failCountMap(reviewLogs) {
  const m = new Map();
  for (const r of reviewLogs || []) {
    if (r.quality_rating !== 0) continue;
    m.set(r.flashcard_id, (m.get(r.flashcard_id) || 0) + 1);
  }
  return m;
}
