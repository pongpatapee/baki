import {
  barWeightForExercise,
  calculatePlates,
  defaultPlateLoading,
  exercisePlateOptions,
  resolvePlateLoading,
  withExercisePlateOptions,
  defaultPlateSetIndex,
  exerciseBarWeightKg,
  resolvePlateSetup,
  withExerciseBarWeight,
} from '@/domain/plates';
import { SEED_EXERCISES as EXERCISES } from '@/db/seed/exercises';
import type { ExerciseType } from '@/domain/types';

describe('defaultPlateLoading', () => {
  const load = (name: string, equipment: string, exerciseType: ExerciseType = 'weight_reps') =>
    defaultPlateLoading({ name, equipment, exerciseType });

  it('loads barbells and Smith machines on both sides, on top of the bar', () => {
    for (const [name, eq] of [
      ['Squat (Barbell)', 'barbell'],
      ['Deadlift (Trap Bar)', 'barbell'],
      ['EZ Bar Biceps Curl', 'barbell'],
      ['Bench Press (Smith Machine)', 'machine'],
    ]) {
      expect(load(name!, eq!)).toEqual({ sides: 2, base: 'bar' });
    }
  });

  it('loads plate-loaded machines on both sides, plates only', () => {
    for (const name of [
      'Leg Press (Machine)',
      'Leg Press Horizontal (Machine)',
      'Single Leg Press (Machine)',
      'Hack Squat (Machine)',
      'Pendulum Squat (Machine)',
      'Belt Squat (Machine)',
      'Iso-Lateral Row (Machine)',
      'Shoulder Press (Machine Plates)',
      'Seated Calf Raise',
      'Calf Press (Machine)',
    ]) {
      expect([name, load(name, 'machine')]).toEqual([name, { sides: 2, base: 'none' }]);
    }
  });

  it('loads landmine, T-bar and Meadows lifts on one side, plates only', () => {
    expect(load('Landmine Press', 'barbell')).toEqual({ sides: 1, base: 'none' });
    expect(load('Landmine 180', 'barbell')).toEqual({ sides: 1, base: 'none' });
    expect(load('T Bar Row', 'barbell')).toEqual({ sides: 1, base: 'none' });
    expect(load('T-Bar Row (Machine)', 'machine')).toEqual({ sides: 1, base: 'none' });
    expect(load('Meadows Rows (Barbell)', 'barbell')).toEqual({ sides: 1, base: 'none' });
  });

  it('treats stack machines and other equipment as not plate-loaded', () => {
    expect(load('Lat Pulldown (Machine)', 'machine')).toBeNull();
    expect(load('Leg Extension (Machine)', 'machine')).toBeNull();
    expect(load('Bench Press (Dumbbell)', 'dumbbell')).toBeNull();
    expect(load('Plate Front Raise', 'plate')).toBeNull();
    expect(load('Leg Press (Cable)', 'cable')).toBeNull();
  });

  it('requires a total-weight exercise type', () => {
    expect(load('Barbell Hold', 'barbell', 'duration')).toBeNull();
    expect(load('Barbell Thing', 'barbell', 'weighted_bodyweight')).toBeNull();
    expect(load('Barbell Carry', 'barbell', 'weight_distance')).toEqual({ sides: 2, base: 'bar' });
  });

  it('covers the seeded library sensibly', () => {
    const offered = EXERCISES.filter((e) => defaultPlateLoading(e)).map((e) => e.id);
    expect(offered).toEqual(expect.arrayContaining(['ex_bench_press_barbell', 'ex_squat_barbell']));
    const legPress = EXERCISES.find((e) => /^Leg Press \(Machine\)$/.test(e.name));
    expect(legPress && defaultPlateLoading(legPress)).toEqual({ sides: 2, base: 'none' });
  });
});

describe('resolvePlateLoading', () => {
  const legPress = { name: 'Leg Press (Machine)', equipment: 'machine', exerciseType: 'weight_reps' as const };
  const pulldown = { name: 'Lat Pulldown (Machine)', equipment: 'machine', exerciseType: 'weight_reps' as const };
  const plank = { name: 'Plank', equipment: 'none', exerciseType: 'duration' as const };

  it('uses the built-in guess when nothing is set', () => {
    expect(resolvePlateLoading(legPress, {})).toEqual({ enabled: true, sides: 2, base: 'none' });
    expect(resolvePlateLoading(pulldown, {})).toEqual({ enabled: false, sides: 2, base: 'none' });
  });

  it('lets the user turn it on or off and change the sides', () => {
    expect(resolvePlateLoading(pulldown, { enabled: true })).toEqual({ enabled: true, sides: 2, base: 'none' });
    expect(resolvePlateLoading(legPress, { enabled: false }).enabled).toBe(false);
    expect(resolvePlateLoading(legPress, { sides: 1 }).sides).toBe(1);
  });

  it('never enables it for exercises without a total weight', () => {
    expect(resolvePlateLoading(plank, { enabled: true }).enabled).toBe(false);
  });

  it('defaults custom barbell exercises to the bar', () => {
    const custom = { name: 'Weird Lift', equipment: 'barbell', exerciseType: 'weight_reps' as const };
    expect(resolvePlateLoading(custom, {}).base).toBe('bar');
  });
});

describe('per-exercise plate options', () => {
  it('reads valid options and ignores malformed ones', () => {
    expect(exercisePlateOptions({ a: { enabled: true, sides: 1 } }, 'a')).toEqual({ enabled: true, sides: 1 });
    expect(exercisePlateOptions({ a: { enabled: 'yes', sides: 3 } }, 'a')).toEqual({});
    expect(exercisePlateOptions({ a: 5 }, 'a')).toEqual({});
    expect(exercisePlateOptions(null, 'a')).toEqual({});
    expect(exercisePlateOptions({}, 'constructor')).toEqual({});
  });

  it('merges patches, resets fields with undefined and drops empty entries', () => {
    const a = withExercisePlateOptions({}, 'a', { enabled: true });
    expect(a).toEqual({ a: { enabled: true } });
    const b = withExercisePlateOptions(a, 'a', { sides: 1 });
    expect(b).toEqual({ a: { enabled: true, sides: 1 } });
    expect(withExercisePlateOptions(b, 'a', { enabled: undefined })).toEqual({ a: { sides: 1 } });
    expect(withExercisePlateOptions({ a: { sides: 1 } }, 'a', { sides: undefined })).toEqual({});
    expect(withExercisePlateOptions({ bad: 'x', b: { sides: 2 } }, 'a', { enabled: false })).toEqual({
      b: { sides: 2 },
      a: { enabled: false },
    });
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

describe('one-sided loading', () => {
  const KG = [25, 20, 15, 10, 5, 2.5, 1.25];

  it('puts the whole load on one sleeve', () => {
    const r = calculatePlates(45, 0, KG, 1);
    expect(r.perSideList).toEqual([25, 20]);
    expect(r.achieved).toBe(45);
    expect(r.remainder).toBe(0);
  });

  it('reaches odd totals that pairs cannot', () => {
    expect(calculatePlates(1.25, 0, KG, 1).remainder).toBe(0);
    expect(calculatePlates(1.25, 0, KG, 2)).toMatchObject({ achieved: 0, remainder: 1.25 });
  });

  it('defaults to two sides', () => {
    expect(calculatePlates(100, 20, KG).perSideList).toEqual([25, 15]);
  });

  it('uses no bar for plates-only machines', () => {
    const setup = { bar: 20, plates: KG, isDefault: true };
    expect(barWeightForExercise(setup, null, 'kg', 'none')).toBe(0);
    expect(barWeightForExercise(setup, null, 'kg', 'bar')).toBe(20);
    expect(barWeightForExercise(setup, 50, 'kg', 'none')).toBe(50);
    const r = calculatePlates(180, barWeightForExercise(setup, null, 'kg', 'none'), KG);
    expect(r.perSideList).toEqual([25, 25, 25, 15]);
  });
});
