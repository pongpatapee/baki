/**
 * GitHub-style activity calendar: one cell per day, weeks as columns (Monday on top), shaded by how
 * much training happened that day. Local time zone, like the rest of the stats.
 */
import { weekStart } from './stats';
import type { SetType } from './types';

export interface ActivityWorkout {
  id: string;
  title: string;
  startedAt: number;
}

export interface ActivitySet {
  workoutId: string;
  setType: SetType;
}

export interface ActivityDay {
  /** Local midnight. */
  date: number;
  workouts: { id: string; title: string }[];
  /** Completed non-warm-up sets. */
  sets: number;
  /** 0 = rest day, 1-4 = increasing intensity (quartiles of the active days in view). */
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ActivityCalendar {
  /** Oldest first. Each week has 7 entries, Monday first; days after today are null. */
  weeks: { weekStart: number; days: (ActivityDay | null)[] }[];
  /** Column index of each week that starts a new month, with the month's start (for labels). */
  months: { week: number; monthStart: number }[];
  workoutCount: number;
  activeDays: number;
}

/** Local midnight `n` days after the local midnight `dayMs` (DST-safe). */
export function addDays(dayMs: number, n: number): number {
  const d = new Date(dayMs);
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Smallest value v in `sorted` such that at least fraction q of the values are <= v. */
function quantile(sorted: readonly number[], q: number): number {
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))]!;
}

/**
 * Builds the calendar for the `weekCount` weeks ending with the current week.
 * A day's intensity is its working-set count; a day with a workout but no counted sets (all warm-up,
 * or cardio logged without sets) still shows as active, at the lowest level.
 */
export function activityCalendar(
  workouts: readonly ActivityWorkout[],
  sets: readonly ActivitySet[],
  nowMs: number,
  weekCount = 53,
): ActivityCalendar {
  const today = startOfDay(nowMs);
  const firstWeek = addDays(weekStart(nowMs), -7 * (weekCount - 1));

  const setsByWorkout = new Map<string, number>();
  for (const s of sets) {
    if (s.setType === 'warmup') continue;
    setsByWorkout.set(s.workoutId, (setsByWorkout.get(s.workoutId) ?? 0) + 1);
  }

  const byDay = new Map<number, ActivityDay>();
  for (const w of [...workouts].sort((a, b) => a.startedAt - b.startedAt)) {
    const date = startOfDay(w.startedAt);
    if (date < firstWeek || date > today) continue;
    let day = byDay.get(date);
    if (!day) {
      day = { date, workouts: [], sets: 0, level: 0 };
      byDay.set(date, day);
    }
    day.workouts.push({ id: w.id, title: w.title });
    day.sets += setsByWorkout.get(w.id) ?? 0;
  }

  // Quartile thresholds over active days, so the shading adapts to how much this person trains.
  const counts = [...byDay.values()].map((d) => d.sets).sort((a, b) => a - b);
  const thresholds = counts.length > 0 ? [0.25, 0.5, 0.75].map((q) => quantile(counts, q)) : [];
  for (const day of byDay.values()) {
    const above = thresholds.filter((t) => day.sets > t).length;
    day.level = (1 + above) as ActivityDay['level'];
  }

  const weeks: ActivityCalendar['weeks'] = [];
  const months: ActivityCalendar['months'] = [];
  for (let i = 0; i < weekCount; i++) {
    const ws = addDays(firstWeek, 7 * i);
    const days: (ActivityDay | null)[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(ws, d);
      if (date > today) days.push(null);
      else days.push(byDay.get(date) ?? { date, workouts: [], sets: 0, level: 0 });
    }
    weeks.push({ weekStart: ws, days });
    // Label a column when the month changes within it (or it is the first column).
    const first = new Date(ws);
    const lastDay = new Date(addDays(ws, 6));
    if (i === 0 || first.getMonth() !== lastDay.getMonth() || first.getDate() === 1) {
      const monthStart = i === 0 ? new Date(first.getFullYear(), first.getMonth(), 1) : new Date(lastDay.getFullYear(), lastDay.getMonth(), 1);
      if (months.at(-1)?.monthStart !== monthStart.getTime()) months.push({ week: i, monthStart: monthStart.getTime() });
    }
  }

  const days = [...byDay.values()];
  return {
    weeks,
    months,
    workoutCount: days.reduce((a, d) => a + d.workouts.length, 0),
    activeDays: days.length,
  };
}
