/**
 * Anatomy illustrations for muscle groups: one figure (front or back, whichever shows the muscle
 * best), zoomed in on the selected group, every muscle drawn as its own region with thin separating
 * lines, and the selected group filled with an accent.
 *
 * Pure string building (no React Native), so it is unit-testable and previewable in Node. Shapes are
 * authored for the figure's right half (viewer's left, x 0-50 of a 100 x 220 box) and mirrored.
 */
import type { MuscleGroup } from '@/domain/types';

type MuscleKey = MuscleGroup;

interface Region {
  /** Muscle group this region belongs to, or null for non-muscle parts (head, hands, knees...). */
  group: MuscleKey | null;
  d: string;
}

// ---------- Front (half) ----------
const FRONT_HALF: Region[] = [
  { group: 'neck', d: 'M44.5 22 L50 23 L50 33 L46 31.5 C45 28 44.5 25 44.5 22 Z' },
  { group: 'traps', d: 'M44.5 27 C45 29.5 46 31.5 47 33 L35 37.5 C38 33.5 41.5 30.5 44.5 27 Z' },
  { group: 'shoulders', d: 'M35 37.5 L39 39.5 C35 41 33 45 32 51 C29 52 26 53.5 24 55 C23 47 27 40 35 37.5 Z' },
  { group: 'chest', d: 'M39 39.5 L50 38 L50 58 C45 59.5 40 59 36 56 C33.5 53.5 32 51 32 51 C33 45 35 41 39 39.5 Z' },
  { group: 'lats', d: 'M32 51 C33.5 54 35 56 36 56 L35.5 66 C33.5 63 32 58 32 51 Z' },
  { group: 'abdominals', d: 'M41.5 59.2 L50 58 L50 100 L45 97 C43 87 41.5 73 41.5 59.2 Z' },
  { group: 'abdominals', d: 'M36 56 C38 58 39.5 58.8 41.5 59.2 C41.5 73 43 87 45 97 L38.5 93 C36 83 35 70 35.5 66 Z' },
  { group: null, d: 'M38.5 93 L45 97 L50 101 L50 109.5 L45 110 L39.4 106.5 L35.6 100.5 Z' },
  { group: 'biceps', d: 'M24 55 C26 53.5 29 52 32 51 C32 58 31 67 29 79 L22 80 C20.5 71 21.5 61 24 55 Z' },
  { group: 'forearms', d: 'M22 81 L29 80 C28.5 90 25 101 20.5 110 L15.5 109 C16 99 18 89 22 81 Z' },
  { group: null, d: 'M15.5 110 L20.5 111 C21 116 20 121 17.5 124 C15 124 13.5 121 13.5 117 C13.5 114 14.5 112 15.5 110 Z' },
  { group: 'abductors', d: 'M35.6 100.5 L39.4 106.5 C37.8 113 36.8 119 36 126 C32.8 119 32.6 108 35.6 100.5 Z' },
  {
    group: 'quadriceps',
    d: 'M39.4 106.5 L45 110 C45.3 122 45.6 135 46.2 147 L45.6 153 L36.4 153 C34.8 143 35 134 36 126 C36.8 119 37.8 113 39.4 106.5 Z',
  },
  { group: 'adductors', d: 'M45 110 L50 109.5 L49.8 118 C49 128 47.9 138 46.2 147 C45.6 135 45.3 122 45 110 Z' },
  { group: null, d: 'M36.6 154 L45.6 154 C46.1 157 46.1 160 45.6 162.5 L37 162.5 C36.4 160 36.3 157 36.6 154 Z' },
  { group: 'calves', d: 'M37 163.5 L45.6 163.5 C46.6 175 45.2 189 43.6 200 L38.8 200 C36.6 188 36 175 37 163.5 Z' },
  { group: null, d: 'M38.6 201 L43.6 201 C44.6 204 45.6 206 46.3 208.5 L37 208.5 C37.5 206 38.2 203.5 38.6 201 Z' },
];

// ---------- Back (half) ----------
const BACK_HALF: Region[] = [
  { group: 'neck', d: 'M44.5 22 L50 23 L50 26 L44.8 27 C44.6 25.5 44.5 23.5 44.5 22 Z' },
  { group: 'traps', d: 'M44.8 27 L50 26 L50 64 C47 55 44.5 47 42 41.5 L35 37.5 C38.5 33.5 41.5 30 44.8 27 Z' },
  { group: 'shoulders', d: 'M35 37.5 L39 40 C35 42 33 46 32 51 C29 52 26 53.5 24 55 C23 47 27 40 35 37.5 Z' },
  { group: 'upper_back', d: 'M39 40 L42 41.5 C44 46 45.5 50 46.5 53 L40 55 C36.5 54 34 53 32 51 C33 46 35 42 39 40 Z' },
  {
    group: 'lats',
    d: 'M32 51 C34 53 36.5 54 40 55 L46.5 53 C47.8 57 49 61 50 64 L50 74 L43 86 L38 84 C35 76 33 64 32 51 Z',
  },
  { group: 'lower_back', d: 'M43 86 L50 74 L50 99 L45.5 97 C44 93.5 43.2 89.5 43 86 Z' },
  { group: null, d: 'M38 84 L43 86 C43.2 89.5 44 93.5 45.5 97 L38.5 95 C38 91 37.8 87.5 38 84 Z' },
  { group: 'triceps', d: 'M24 55 C26 53.5 29 52 32 51 C32 58 31 67 29 79 L22 80 C20.5 71 21.5 61 24 55 Z' },
  { group: 'forearms', d: 'M22 81 L29 80 C28.5 90 25 101 20.5 110 L15.5 109 C16 99 18 89 22 81 Z' },
  { group: null, d: 'M15.5 110 L20.5 111 C21 116 20 121 17.5 124 C15 124 13.5 121 13.5 117 C13.5 114 14.5 112 15.5 110 Z' },
  {
    group: 'glutes',
    d: 'M38.5 95 L45.5 97 L50 99 L50 117 C46 121.5 40 121 35.8 116 C34.8 109 35.8 101 38.5 95 Z',
  },
  {
    group: 'hamstrings',
    d: 'M35.8 116 C40 121 46 121.5 50 117 L49.6 121 C48.4 132 47 143 45.6 153 L36.4 153 C34.9 141 34.9 128 35.8 116 Z',
  },
  { group: null, d: 'M36.6 154 L45.6 154 C46.1 157 46.1 160 45.6 162.5 L37 162.5 C36.4 160 36.3 157 36.6 154 Z' },
  { group: 'calves', d: 'M37 163.5 L45.6 163.5 C47.8 170 47.8 179 44.6 187.5 L38.2 187.5 C35.4 179 35.2 170 37 163.5 Z' },
  { group: null, d: 'M38.4 188.5 L44.4 188.5 C44 192.5 43.8 196 43.6 200 L38.8 200 C38.7 196 38.5 192.5 38.4 188.5 Z' },
  { group: null, d: 'M38.6 201 L43.6 201 C44 203.5 44.4 206 44.4 208.5 L37.8 208.5 C38 206 38.3 203.5 38.6 201 Z' },
];

const HEAD = 'M50 1.5 C55.5 1.5 59 6 59 12 C59 18.5 55 23 50 23 C45 23 41 18.5 41 12 C41 6 44.5 1.5 50 1.5 Z';

/** Thin lines inside regions that suggest muscle detail (ab segments, quad heads...). */
const FRONT_DETAIL = 'M42.5 70 L50 69.5 M43.5 80 L50 79.5 M41.7 61 L44 62 M41.5 118 C41 130 40.8 142 40.6 152';
const BACK_DETAIL = 'M42.5 123 C42.3 133 41.6 143 41 152 M41.3 166 L41.3 186';

export interface MuscleColors {
  /** Unselected muscles and body parts. */
  body: string;
  /** Selected muscle group. */
  highlight: string;
  /** Separating lines between muscles (usually the background behind the figure). */
  line: string;
}

const MIRROR = 'matrix(-1 0 0 1 100 0)';

function figure(
  half: Region[],
  detail: string,
  selected: (g: MuscleKey | null) => boolean,
  c: MuscleColors,
  stroke: number,
): string {
  const paths = half
    .map((r) => `<path d="${r.d}" fill="${selected(r.group) ? c.highlight : c.body}"/>`)
    .join('');
  const lines = `<path d="${detail}" fill="none" stroke="${c.line}" stroke-width="${stroke * 0.8}" stroke-linecap="round"/>`;
  // Region outlines in the line colour draw the separations between muscles.
  return (
    `<g stroke="${c.line}" stroke-width="${stroke}" stroke-linejoin="round">` +
    `<path d="${HEAD}" fill="${c.body}"/>` +
    `<g>${paths}</g><g transform="${MIRROR}">${paths}</g>` +
    `</g>` +
    `<g>${lines}</g><g transform="${MIRROR}">${lines}</g>`
  );
}

/** Muscle groups with a region on each figure; others (cardio, other) have no body highlight. */
export const MAPPED_MUSCLES: ReadonlySet<MuscleKey> = new Set(
  [...FRONT_HALF, ...BACK_HALF].flatMap((r) => (r.group ? [r.group] : [])),
);

/** Groups drawn on the back figure; everything else is shown from the front. */
const BACK_VIEW: ReadonlySet<MuscleKey> = new Set([
  'traps',
  'triceps',
  'upper_back',
  'lats',
  'lower_back',
  'glutes',
  'hamstrings',
  'calves',
]);

/** The figure's extent: x 0-100, y 0-210 (head top to feet). */
const FIGURE = { top: 0, bottom: 210, left: 0, right: 100 };
/** Smallest crop, so small muscles keep enough of the body around them to be recognisable. */
const MIN_CROP = 64;
const CROP_PADDING = 13;
/** `null` / `full_body`: head to mid-thigh, which stays readable at thumbnail size. */
const WHOLE_CROP = { x: -22, y: -2, size: 144 };

/** Bounding box of paths made only of absolute M/L/C/Z commands (all coordinates are x y pairs). */
function bounds(ds: string[]): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const d of ds) {
    const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      minX = Math.min(minX, nums[i]!);
      maxX = Math.max(maxX, nums[i]!);
      minY = Math.min(minY, nums[i + 1]!);
      maxY = Math.max(maxY, nums[i + 1]!);
    }
  }
  return { minX, maxX, minY, maxY };
}

/** A square viewBox around `group` on a figure, centred on the body's midline. */
function cropFor(half: Region[], group: MuscleKey): { x: number; y: number; size: number } {
  const b = bounds(half.filter((r) => r.group === group).map((r) => r.d));
  // Regions are drawn on one half and mirrored, so the crop spans both sides of the midline (x = 50).
  const halfWidth = 50 - b.minX + CROP_PADDING;
  const height = b.maxY - b.minY + 2 * CROP_PADDING;
  const size = Math.min(FIGURE.bottom - FIGURE.top, Math.max(MIN_CROP, 2 * halfWidth, height));
  const cy = (b.minY + b.maxY) / 2;
  const y = Math.min(Math.max(FIGURE.top, cy - size / 2), FIGURE.bottom - size);
  return { x: 50 - size / 2, y, size };
}

/**
 * SVG for a muscle group in a square viewBox: one figure, zoomed in on the group. `null` and
 * `full_body` show the front figure's upper body (`full_body` with everything highlighted); groups without
 * a region (cardio, other) highlight nothing.
 */
export function muscleSvg(muscle: MuscleKey | null, colors: MuscleColors): string {
  const selected = (g: MuscleKey | null) => muscle === 'full_body' || (g != null && g === muscle);
  const back = muscle != null && BACK_VIEW.has(muscle);
  const half = back ? BACK_HALF : FRONT_HALF;
  const detail = back ? BACK_DETAIL : FRONT_DETAIL;
  const whole = muscle == null || muscle === 'full_body' || !MAPPED_MUSCLES.has(muscle);
  const box = whole ? WHOLE_CROP : cropFor(half, muscle);
  // Keep the separating lines about the same on-screen width at every zoom level.
  const stroke = Math.max(0.6, box.size / 110);
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(box.x)} ${r(box.y)} ${r(box.size)} ${r(box.size)}">` +
    figure(half, detail, selected, colors, r(stroke)) +
    `</svg>`
  );
}
