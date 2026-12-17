import {
  barWeightForExercise,
  defaultPlateSetIndex,
  exerciseBarWeightKg,
  resolvePlateSetup,
  usesPlateCalculator,
  withExerciseBarWeight,
} from '@/domain/plates';
import { SEED_EXERCISES as EXERCISES } from '@/db/seed/exercises';

describe('usesPlateCalculator', () => {
  const uses = (name: string, equipment: string, exerciseType = 'weight_reps' as const) =>
    usesPlateCalculator({ name, equipment, exerciseType });

  it('offers it for two-sided barbell and Smith machine lifts', () => {
    expect(uses('Squat (Barbell)', 'barbell')).toBe(true);
    expect(uses('Deadlift (Trap Bar)', 'barbell')).toBe(true);
    expect(uses('EZ Bar Biceps Curl', 'barbell')).toBe(true);
    expect(uses('Bench Press (Smith Machine)', 'machine')).toBe(true);
  });

  it('skips one-sided barbell lifts, other machines and other equipment', () => {
    expect(uses('Landmine Press', 'barbell')).toBe(false);
    expect(uses('Landmine 180', 'barbell')).toBe(false);
    expect(uses('T Bar Row', 'barbell')).toBe(false);
    expect(uses('T-Bar Row', 'barbell')).toBe(false);
    expect(uses('Meadows Rows (Barbell)', 'barbell')).toBe(false);
    expect(uses('Leg Press (Machine)', 'machine')).toBe(false);
    expect(uses('Bench Press (Dumbbell)', 'dumbbell')).toBe(false);
    expect(uses('Plate Front Raise', 'plate')).toBe(false);
  });

  it('requires a total-weight exercise type', () => {
    expect(usesPlateCalculator({ name: 'Barbell Hold', equipment: 'barbell', exerciseType: 'duration' })).toBe(false);
    expect(usesPlateCalculator({ name: 'Barbell Thing', equipment: 'barbell', exerciseType: 'weighted_bodyweight' })).toBe(false);
    expect(usesPlateCalculator({ name: 'Barbell Carry', equipment: 'barbell', exerciseType: 'weight_distance' })).toBe(true);
  });

  it('covers the seeded barbell library sensibly', () => {
    const offered = EXERCISES.filter((e) => usesPlateCalculator(e)).map((e) => e.id);
    expect(offered).toContain('ex_bench_press_barbell');
    expect(offered).toContain('ex_squat_barbell');
    expect(offered.some((id) => id.includes('landmine'))).toBe(false);
  });
});

describe('defaultPlateSetIndex', () => {
  it('picks the first unchecked set, else the last, else -1', () => {
    expect(defaultPlateSetIndex([])).toBe(-1);
    expect(defaultPlateSetIndex([{ completedAt: 1 }, { completedAt: null }, { completedAt: null }])).toBe(1);
    expect(defaultPlateSetIndex([{ completedAt: 1 }, { completedAt: 2 }])).toBe(1);
    expect(defaultPlateSetIndex([{ completedAt: null }])).toBe(0);
  });
});

describe('per-exercise bar weight', () => {
  it('reads valid overrides and ignores malformed settings', () => {
    expect(exerciseBarWeightKg({ ex_a: 25 }, 'ex_a')).toBe(25);
    expect(exerciseBarWeightKg({ ex_a: 0 }, 'ex_a')).toBe(0);
    expect(exerciseBarWeightKg({ ex_a: 25 }, 'ex_b')).toBeNull();
    expect(exerciseBarWeightKg({ ex_a: '25' }, 'ex_a')).toBeNull();
    expect(exerciseBarWeightKg({ ex_a: -1 }, 'ex_a')).toBeNull();
    expect(exerciseBarWeightKg({ ex_a: NaN }, 'ex_a')).toBeNull();
    expect(exerciseBarWeightKg(null, 'ex_a')).toBeNull();
    expect(exerciseBarWeightKg([25], '0')).toBeNull();
    expect(exerciseBarWeightKg({}, 'constructor')).toBeNull();
    expect(exerciseBarWeightKg({}, 'toString')).toBeNull();
  });

  it('sets, replaces and clears overrides without touching others', () => {
    const a = withExerciseBarWeight({}, 'ex_a', 25);
    expect(a).toEqual({ ex_a: 25 });
    const b = withExerciseBarWeight(a, 'ex_b', 10);
    expect(b).toEqual({ ex_a: 25, ex_b: 10 });
    expect(a).toEqual({ ex_a: 25 });
    expect(withExerciseBarWeight(b, 'ex_a', 15)).toEqual({ ex_a: 15, ex_b: 10 });
    expect(withExerciseBarWeight(b, 'ex_a', null)).toEqual({ ex_b: 10 });
  });

  it('heals malformed maps on write', () => {
    expect(withExerciseBarWeight({ bad: 'x', ok: 5 }, 'ex_a', 20)).toEqual({ ok: 5, ex_a: 20 });
    expect(withExerciseBarWeight('garbage', 'ex_a', 20)).toEqual({ ex_a: 20 });
    expect(withExerciseBarWeight(null, 'ex_a', null)).toEqual({});
  });

  it('resolves the bar in the user unit', () => {
    const kgSetup = resolvePlateSetup(20, [25, 20, 15, 10, 5, 2.5, 1.25], 'kg');
    const lbSetup = resolvePlateSetup(20, [25, 20, 15, 10, 5, 2.5, 1.25], 'lb');
    expect(barWeightForExercise(kgSetup, null, 'kg')).toBe(20);
    expect(barWeightForExercise(lbSetup, null, 'lb')).toBe(45);
    expect(barWeightForExercise(kgSetup, 25, 'kg')).toBe(25);
    // 35 lb typed by a lb user round-trips through kg storage.
    expect(barWeightForExercise(lbSetup, 35 * 0.45359237, 'lb')).toBe(35);
    // The override changes only the bar: lb plates stay the standard lb set.
    expect(lbSetup.plates).toEqual([45, 35, 25, 10, 5, 2.5]);
  });
});
