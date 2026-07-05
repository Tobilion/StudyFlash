// Client-side SM-2 mirror of server/src/sm2.js — used for offline reviews.
export function applySm2Local(card, rating) {
  let { ease_factor: ef, interval, repetitions } = card;
  const quality = [2, 3, 4, 5][rating];

  if (quality < 3) {
    repetitions = 0;
    interval = 10 / (60 * 24);
  } else {
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * ef);
    if (rating === 1) interval = Math.max(1, Math.round(interval * 0.8));
  }

  ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  ef = Math.max(1.3, ef);

  const due = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);
  return {
    ease_factor: Math.round(ef * 100) / 100,
    interval,
    repetitions,
    due_date: due.toISOString().replace('T', ' ').slice(0, 19)
  };
}

// Preview-only mirror of server/src/sm2.js previewIntervals — resulting interval (in days)
// for each rating (0=Again..3=Easy), without mutating the card. Always computed client-side
// (no network round trip) so it works the same online, offline, and in cram mode.
export function previewIntervalsLocal(card) {
  return [0, 1, 2, 3].map((rating) => applySm2Local(card, rating).interval);
}

// Format a fractional-day interval into a short human label: "10m", "6d", "3mo", "1y".
export function formatIntervalDays(days) {
  if (days < 1) return `${Math.max(1, Math.round(days * 24 * 60))}m`;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${Math.round(days / 365)}y`;
}
