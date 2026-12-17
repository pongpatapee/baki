/**
 * Plate calculator. Works in whatever unit the caller uses (kg or lb); internally all math is done in
 * integer thousandths of that unit so 2.5 + 1.25 never turns into 3.7499999.
 *
 * Plates are assumed to be available in unlimited pairs. The loading for one side is the heaviest
 * achievable amount <= target, using the fewest plates (ties broken towards heavier plates). This is
 * exact even for plate sets where greedy fails (e.g. 15 and 10 kg plates for 20 kg per side).
 */
import { KG_PER_LB } from './units';
import type { ExerciseType, WeightUnit } from './types';

const SCALE = 1000;
const toMilli = (n: number) => Math.round(n * SCALE);
const fromMilli = (n: number) => n / SCALE;

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

/** How many sleeves get plates: 2 (pairs, the usual case) or 1 (landmine / T-bar style). */
export type LoadSides = 1 | 2;

export interface PlateCount {
  plate: number;
  count: number;
}

export interface PlateResult {
  /** Plates for ONE side, heaviest first. */
  perSide: PlateCount[];
  /** Flat list of plates for one side, heaviest first (handy for drawing). */
  perSideList: number[];
  /** Total weight actually loaded (bar + both sides). */
  achieved: number;
  /** target - achieved (>= 0 unless the target is below the bar). */
  remainder: number;
  /** True when the target is lighter than the empty bar. */
  belowBar: boolean;
}

/** Largest per-side load (in DP units) we are willing to solve for; protects against absurd input. */
const MAX_STEPS = 200_000;

/**
 * `sides` = 2 for a bar or machine loaded symmetrically (plates come in pairs), 1 for a lift
 * loaded on one sleeve only (landmine, T-bar row). `perSide` is then the whole load.
 */
export function calculatePlates(
  target: number,
  barWeight: number,
  availablePlates: readonly number[],
  sides: LoadSides = 2,
): PlateResult {
  const bar = Math.max(0, toMilli(barWeight));
  const tgt = toMilli(Math.max(0, target));
  const plates = [...new Set(availablePlates.map(toMilli).filter((p) => p > 0))].sort((a, b) => b - a);

  if (!Number.isFinite(target) || tgt < bar) {
    return { perSide: [], perSideList: [], achieved: fromMilli(bar), remainder: fromMilli(tgt - bar), belowBar: true };
  }
  const perSideTarget = Math.floor((tgt - bar) / sides);
  if (plates.length === 0 || perSideTarget === 0) {
    return { perSide: [], perSideList: [], achieved: fromMilli(bar), remainder: fromMilli(tgt - bar), belowBar: false };
  }

  const unit = plates.reduce((g, p) => gcd(g, p), 0);
  const steps = Math.floor(perSideTarget / unit);
  const sizes = plates.map((p) => p / unit);

  let chosen: number[];
  if (steps > MAX_STEPS) {
    chosen = greedy(steps, sizes);
  } else {
    // minCount[s] = fewest plates summing exactly to s; pick[s] = plate size index used last.
    const minCount = new Int32Array(steps + 1).fill(-1);
    const pick = new Int32Array(steps + 1).fill(-1);
    minCount[0] = 0;
    for (let s = 1; s <= steps; s++) {
      let bestCount = -1;
      let bestIdx = -1;
      // sizes are heaviest-first, so the first plate reaching the minimum is the heaviest.
      for (let i = 0; i < sizes.length; i++) {
        const prev = s - sizes[i]!;
        if (prev < 0) continue;
        const c = minCount[prev]!;
        if (c < 0) continue;
        if (bestCount < 0 || c + 1 < bestCount) {
          bestCount = c + 1;
          bestIdx = i;
        }
      }
      minCount[s] = bestCount;
      pick[s] = bestIdx;
    }
    let s = steps;
    while (s > 0 && minCount[s]! < 0) s--;
    chosen = [];
    while (s > 0) {
      const i = pick[s]!;
      chosen.push(sizes[i]!);
      s -= sizes[i]!;
    }
  }

  const perSideList = chosen.map((c) => c * unit).sort((a, b) => b - a);
  const perSideTotal = perSideList.reduce((a, b) => a + b, 0);
  const achieved = bar + perSideTotal * sides;
  const counts = new Map<number, number>();
  for (const p of perSideList) counts.set(p, (counts.get(p) ?? 0) + 1);
  return {
    perSide: [...counts.entries()].map(([plate, count]) => ({ plate: fromMilli(plate), count })),
    perSideList: perSideList.map(fromMilli),
    achieved: fromMilli(achieved),
    remainder: fromMilli(tgt - achieved),
    belowBar: false,
  };
}

function greedy(steps: number, sizes: number[]): number[] {
  const out: number[] = [];
  let left = steps;
  for (const p of sizes) {
    while (left >= p) {
      out.push(p);
      left -= p;
    }
  }
  return out;
}

/** Smallest total-weight step achievable with these plates (two of the smallest plate). */
export function loadIncrement(availablePlates: readonly number[]): number {
  const positive = availablePlates.filter((p) => p > 0);
  if (positive.length === 0) return 0;
  return fromMilli(2 * Math.min(...positive.map(toMilli)));
}

// ---------- Unit-aware setup ----------

export const DEFAULT_KG_BAR = 20;
export const DEFAULT_KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export const DEFAULT_LB_BAR = 45;
export const DEFAULT_LB_PLATES = [45, 35, 25, 10, 5, 2.5];

export interface PlateSetup {
  bar: number;
  plates: number[];
  /** True when the setup is the built-in default for the unit (the user never customised it). */
  isDefault: boolean;
}

const sameList = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && [...a].sort((x, y) => y - x).every((v, i) => Math.abs(v - [...b].sort((x, y) => y - x)[i]!) < 1e-6);

/**
 * Bar + plates in the user's unit. Settings are stored in kg; a lb user who never customised the
 * setup gets the standard lb set (45 lb bar, 45/35/25/10/5/2.5 lb plates) rather than awkward
 * converted kg plates. Customised values are converted and rounded to 0.01.
 */
export function resolvePlateSetup(barWeightKg: number, availablePlatesKg: readonly number[], unit: WeightUnit): PlateSetup {
  const isKgDefault = Math.abs(barWeightKg - DEFAULT_KG_BAR) < 1e-6 && sameList(availablePlatesKg, DEFAULT_KG_PLATES);
  if (unit === 'kg') {
    return {
      bar: round2(barWeightKg),
      plates: [...availablePlatesKg].map(round2).sort((a, b) => b - a),
      isDefault: isKgDefault,
    };
  }
  if (isKgDefault) return { bar: DEFAULT_LB_BAR, plates: [...DEFAULT_LB_PLATES], isDefault: true };
  const bar = round2(barWeightKg / KG_PER_LB);
  const plates = availablePlatesKg.map((p) => round2(p / KG_PER_LB)).sort((a, b) => b - a);
  return { bar, plates, isDefault: Math.abs(bar - DEFAULT_LB_BAR) < 1e-6 && sameList(plates, DEFAULT_LB_PLATES) };
}

/** Converts a user-unit setup back to kg for storage. */
export function plateSetupToKg(bar: number, plates: readonly number[], unit: WeightUnit): { barWeightKg: number; availablePlatesKg: number[] } {
  const f = unit === 'kg' ? 1 : KG_PER_LB;
  return {
    barWeightKg: bar * f,
    availablePlatesKg: [...new Set(plates)].filter((p) => p > 0).sort((a, b) => b - a).map((p) => p * f),
  };
}

// ---------- In-workout plate calculator ----------

/** Exercise types whose sets log a total external load, so a plate calculator makes sense. */
const LOADED_TYPES: ReadonlySet<ExerciseType> = new Set<ExerciseType>(['weight_reps', 'weight_distance']);
/** Lifts loaded on one sleeve only (the other end is anchored). */
const ONE_SIDED = /\b(landmine|meadows|t[\s-]?bar)\b/i;
const SMITH = /\bsmith\b/i;
/** Machines that are loaded with plates rather than a weight stack. */
const PLATE_MACHINE =
  /\b(leg press|hack squat|pendulum squat|belt squat|calf press|seated calf raise|iso[\s-]?lateral|plate[\s-]?loaded|hammer strength|machine plates)\b/i;

/** Whether an exercise logs a total weight, i.e. the calculator can be used with it at all. */
export function canUsePlateCalculator(ex: { exerciseType: ExerciseType }): boolean {
  return LOADED_TYPES.has(ex.exerciseType);
}

/** What the logged weight starts from before plates: the default bar, or nothing (plates only). */
export type PlateBase = 'bar' | 'none';

export interface PlateLoadingProfile {
  sides: LoadSides;
  base: PlateBase;
}

/**
 * Built-in guess for how an exercise is loaded, or null when it isn't plate-loaded:
 * - landmine / T-bar / Meadows rows: one sleeve, plates only;
 * - barbells and Smith machines: both sides, on top of the bar;
 * - plate-loaded machines (leg press, hack squat, iso-lateral, ...): both sides, plates only
 *   (most people log the plates, not the sled; a sled weight can be set per exercise).
 */
export function defaultPlateLoading(ex: { equipment: string; exerciseType: ExerciseType; name: string }): PlateLoadingProfile | null {
  if (!canUsePlateCalculator(ex)) return null;
  const loadable = ex.equipment === 'barbell' || ex.equipment === 'machine';
  if (!loadable) return null;
  if (ONE_SIDED.test(ex.name)) return { sides: 1, base: 'none' };
  if (ex.equipment === 'barbell' || SMITH.test(ex.name)) return { sides: 2, base: 'bar' };
  if (PLATE_MACHINE.test(ex.name)) return { sides: 2, base: 'none' };
  return null;
}

/** The user's choices for one exercise; unset fields fall back to `defaultPlateLoading`. */
export interface ExercisePlateOptions {
  /** Show the Plates button on the exercise card. */
  enabled?: boolean;
  sides?: LoadSides;
}

function cleanOptions(v: unknown): ExercisePlateOptions | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const out: ExercisePlateOptions = {};
  if (typeof o.enabled === 'boolean') out.enabled = o.enabled;
  if (o.sides === 1 || o.sides === 2) out.sides = o.sides;
  return out.enabled === undefined && out.sides === undefined ? null : out;
}

/** The stored options for an exercise (empty when none). Tolerates malformed settings. */
export function exercisePlateOptions(all: unknown, exerciseId: string): ExercisePlateOptions {
  if (!all || typeof all !== 'object' || Array.isArray(all)) return {};
  if (!Object.prototype.hasOwnProperty.call(all, exerciseId)) return {};
  return cleanOptions((all as Record<string, unknown>)[exerciseId]) ?? {};
}

/**
 * Returns a new options map with `patch` merged into the exercise's options. A field set to
 * `undefined` goes back to the default; an exercise with nothing left is dropped. Malformed
 * entries are dropped so a corrupt setting heals on the next write.
 */
export function withExercisePlateOptions(
  all: unknown,
  exerciseId: string,
  patch: Partial<Record<keyof ExercisePlateOptions, unknown>>,
): Record<string, ExercisePlateOptions> {
  const out: Record<string, ExercisePlateOptions> = {};
  if (all && typeof all === 'object' && !Array.isArray(all)) {
    for (const [k, v] of Object.entries(all as Record<string, unknown>)) {
      const c = cleanOptions(v);
      if (c) out[k] = c;
    }
  }
  const merged = cleanOptions({ ...out[exerciseId], ...patch });
  delete out[exerciseId];
  if (merged) out[exerciseId] = merged;
  return out;
}

export interface PlateLoading extends PlateLoadingProfile {
  /** Show the Plates button on the card. */
  enabled: boolean;
}

/** Combines the built-in guess with the user's options for one exercise. */
export function resolvePlateLoading(
  ex: { equipment: string; exerciseType: ExerciseType; name: string },
  options: ExercisePlateOptions,
): PlateLoading {
  const guess = defaultPlateLoading(ex);
  const usable = canUsePlateCalculator(ex);
  return {
    enabled: usable && (options.enabled ?? guess != null),
    sides: options.sides ?? guess?.sides ?? 2,
    base: guess?.base ?? (ex.equipment === 'barbell' ? 'bar' : 'none'),
  };
}

/**
 * The set the calculator opens on: the first set not yet checked off (the one about to be lifted),
 * else the last set. -1 when there are no sets.
 */
export function defaultPlateSetIndex(sets: readonly { completedAt: number | null }[]): number {
  if (sets.length === 0) return -1;
  const i = sets.findIndex((s) => s.completedAt == null);
  return i >= 0 ? i : sets.length - 1;
}

/** Per-exercise bar or sled weights in kg, keyed by exercise id (e.g. a trap bar, EZ bar, leg press sled). */
export type ExerciseBarWeightsKg = Readonly<Record<string, number>>;

const validBarKg = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1000;

/** The exercise's own bar weight (kg), or null to use the default bar. Tolerates malformed settings. */
export function exerciseBarWeightKg(overrides: unknown, exerciseId: string): number | null {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return null;
  if (!Object.prototype.hasOwnProperty.call(overrides, exerciseId)) return null;
  const v = (overrides as Record<string, unknown>)[exerciseId];
  return validBarKg(v) ? v : null;
}

/**
 * Returns a new override map with the exercise's bar set (or removed when `barKg` is null). Drops
 * malformed entries so a corrupt setting heals on the next write.
 */
export function withExerciseBarWeight(overrides: unknown, exerciseId: string, barKg: number | null): Record<string, number> {
  const out: Record<string, number> = {};
  if (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) {
    for (const [k, v] of Object.entries(overrides as Record<string, unknown>)) if (validBarKg(v)) out[k] = v;
  }
  delete out[exerciseId];
  if (barKg != null && validBarKg(barKg)) out[exerciseId] = barKg;
  return out;
}

/** The bar/sled weight an exercise starts from when it has no override, in the user's unit. */
export function defaultBaseWeight(setup: PlateSetup, base: PlateBase): number {
  return base === 'bar' ? setup.bar : 0;
}

/**
 * Bar (or sled) weight in the user's unit: the exercise's own value if set, else its default
 * (the setup's bar, or 0 for plates-only machines).
 */
export function barWeightForExercise(setup: PlateSetup, overrideKg: number | null, unit: WeightUnit, base: PlateBase = 'bar'): number {
  if (overrideKg == null) return defaultBaseWeight(setup, base);
  return round2(unit === 'kg' ? overrideKg : overrideKg / KG_PER_LB);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
