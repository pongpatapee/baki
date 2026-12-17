import { activityCalendar, addDays, startOfDay } from '@/domain/activity';

// Wednesday, 2026-12-16, mid-afternoon local time.
const NOW = new Date(2026, 11, 16, 15, 0).getTime();
const at = (y: number, m: number, d: number, h = 10) => new Date(y, m, d, h).getTime();

describe('activityCalendar', () => {
  it('lays out whole weeks, Monday first, ending with the current week', () => {
    const cal = activityCalendar([], [], NOW, 4);
    expect(cal.weeks).toHaveLength(4);
    for (const w of cal.weeks) {
      expect(w.days).toHaveLength(7);
      expect(new Date(w.weekStart).getDay()).toBe(1);
    }
    const last = cal.weeks.at(-1)!;
    // Mon-Wed exist, Thu-Sun are in the future.
    expect(last.days.map((d) => d != null)).toEqual([true, true, true, false, false, false, false]);
    expect(last.days[2]!.date).toBe(startOfDay(NOW));
  });

  it('sums workouts and working sets per day, ignoring warm-ups and out-of-range workouts', () => {
    const workouts = [
      { id: 'a', title: 'Push', startedAt: at(2026, 11, 14, 7) },
      { id: 'b', title: 'Pull', startedAt: at(2026, 11, 14, 18) },
      { id: 'old', title: 'Old', startedAt: at(2025, 0, 1) },
    ];
    const sets = [
      { workoutId: 'a', setType: 'normal' as const },
      { workoutId: 'a', setType: 'warmup' as const },
      { workoutId: 'b', setType: 'failure' as const },
      { workoutId: 'b', setType: 'drop' as const },
      { workoutId: 'old', setType: 'normal' as const },
    ];
    const cal = activityCalendar(workouts, sets, NOW, 4);
    const day = cal.weeks.flatMap((w) => w.days).find((d) => d?.date === startOfDay(at(2026, 11, 14)))!;
    expect(day.workouts.map((w) => w.title)).toEqual(['Push', 'Pull']);
    expect(day.sets).toBe(3);
    expect(cal.workoutCount).toBe(2);
    expect(cal.activeDays).toBe(1);
  });

  it('shades by quartile of active days, and shows workouts without sets at the lowest level', () => {
    const workouts = [1, 2, 3, 4, 5].map((d) => ({ id: `w${d}`, title: '', startedAt: at(2026, 11, d) }));
    const sets = [
      ...Array.from({ length: 4 }, () => ({ workoutId: 'w2', setType: 'normal' as const })),
      ...Array.from({ length: 8 }, () => ({ workoutId: 'w3', setType: 'normal' as const })),
      ...Array.from({ length: 12 }, () => ({ workoutId: 'w4', setType: 'normal' as const })),
      ...Array.from({ length: 16 }, () => ({ workoutId: 'w5', setType: 'normal' as const })),
    ];
    const cal = activityCalendar(workouts, sets, NOW, 4);
    const level = (d: number) => cal.weeks.flatMap((w) => w.days).find((x) => x?.date === startOfDay(at(2026, 11, d)))!.level;
    expect([1, 2, 3, 4, 5].map(level)).toEqual([1, 1, 2, 3, 4]);
    expect(level(6)).toBe(0);
  });

  it('labels the columns where a month starts', () => {
    const cal = activityCalendar([], [], NOW, 10);
    const labels = cal.months.map((m) => new Date(m.monthStart).getMonth());
    expect(labels).toEqual([9, 10, 11]); // Oct, Nov, Dec
    // December starts on a Tuesday, so its label sits on the week of Nov 30.
    const dec = cal.months.find((m) => new Date(m.monthStart).getMonth() === 11)!;
    expect(new Date(cal.weeks[dec.week]!.weekStart).getDate()).toBe(30);
  });

  it('addDays is calendar-based across DST changes', () => {
    const start = startOfDay(at(2026, 2, 7));
    expect(new Date(addDays(start, 2)).getHours()).toBe(0);
    expect(new Date(addDays(start, 2)).getDate()).toBe(9);
  });
});
