// Client-side mirror of server/src/routes/stats.js — used to render the Stats view
// from the offline snapshot (reviewLogs + studySessions) when the API is unreachable.
// Read-only: no new sessions are queued offline (see CLAUDE.md gotchas).

function levelFor(reviews, focusMin) {
  const activity = reviews + focusMin / 25;
  if (activity <= 0) return 0;
  if (activity <= 2) return 1;
  if (activity <= 5) return 2;
  if (activity <= 9) return 3;
  return 4;
}

export function computeStatsFromSnapshot(snap, days = 182) {
  const reviewLogs = snap.reviewLogs || [];
  const studySessions = snap.studySessions || [];

  const byDay = new Map();
  for (const r of reviewLogs) {
    const d = r.reviewed_at.slice(0, 10);
    const cur = byDay.get(d) || { reviews: 0, focusMin: 0 };
    cur.reviews += 1;
    byDay.set(d, cur);
  }
  for (const s of studySessions) {
    if (s.kind !== 'work') continue;
    const d = s.started_at.slice(0, 10);
    const cur = byDay.get(d) || { reviews: 0, focusMin: 0 };
    cur.focusMin += s.duration_min || 0;
    byDay.set(d, cur);
  }

  const heatmap = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - i);
    const d = dt.toISOString().slice(0, 10);
    const { reviews = 0, focusMin = 0 } = byDay.get(d) || {};
    heatmap.push({ date: d, reviews, focusMin, level: levelFor(reviews, focusMin) });
  }

  let longest = 0, run = 0;
  for (const day of heatmap) {
    const counts = day.reviews >= 1 || day.focusMin >= 10;
    if (counts) { run++; if (run > longest) longest = run; } else run = 0;
  }
  let current = 0;
  {
    let idx = heatmap.length - 1;
    if (idx >= 0 && !(heatmap[idx].reviews >= 1 || heatmap[idx].focusMin >= 10)) idx--;
    while (idx >= 0 && (heatmap[idx].reviews >= 1 || heatmap[idx].focusMin >= 10)) { current++; idx--; }
  }

  const totalFocusMin = studySessions.filter((s) => s.kind === 'work').reduce((s, r) => s + (r.duration_min || 0), 0);
  const weekdayReviews = [0, 0, 0, 0, 0, 0, 0];
  for (const r of reviewLogs) weekdayReviews[new Date(r.reviewed_at.replace(' ', 'T')).getDay()] += 1;

  const minutesByCourse = new Map();
  for (const s of studySessions) {
    if (s.kind !== 'work' || !s.course_id) continue;
    minutesByCourse.set(s.course_id, (minutesByCourse.get(s.course_id) || 0) + (s.duration_min || 0));
  }
  const courseTimeSplit = [...minutesByCourse.entries()]
    .map(([course_id, minutes]) => {
      const c = (snap.courses || []).find((x) => x.id === course_id);
      return { id: course_id, name: c?.name || 'Unknown', code: c?.code || '', minutes };
    })
    .sort((a, b) => b.minutes - a.minutes);

  return {
    heatmap,
    streak: { current, longest },
    totalFocusHours: Math.round((totalFocusMin / 60) * 10) / 10,
    totalReviews: reviewLogs.length,
    weekdayReviews,
    courseTimeSplit
  };
}

export function computeDashboardFromSnapshot(snap) {
  const flashcards = snap.flashcards || [];
  const reviewLogs = snap.reviewLogs || [];
  const courses = snap.courses || [];
  const topics = snap.topics || [];

  const todayStr = new Date().toISOString().slice(0, 10);
  const reviewsToday = reviewLogs.filter((r) => r.reviewed_at.slice(0, 10) === todayStr).length;

  const totalCards = flashcards.length;

  const now = new Date();
  const tomorrowLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const dueToday = flashcards.filter((f) => new Date(f.due_date.replace(' ', 'T')) <= tomorrowLocal).length;

  const stats = computeStatsFromSnapshot(snap);
  const streak = stats.streak.current;

  const coursesData = courses.map((c) => {
    const courseTopics = topics.filter((t) => t.course_id === c.id);
    const courseTopicIds = new Set(courseTopics.map((t) => t.id));
    const courseCards = flashcards.filter((f) => courseTopicIds.has(f.topic_id));
    const total = courseCards.length;
    const mastered = courseCards.filter((f) => f.repetitions >= 3 && f.interval >= 21).length;
    const due = courseCards.filter((f) => new Date(f.due_date.replace(' ', 'T')) <= now).length;
    return {
      id: c.id,
      name: c.name,
      code: c.code,
      total,
      mastered,
      due
    };
  });

  return {
    dueToday,
    streak,
    courses: coursesData,
    totalCards,
    reviewsToday
  };
}

