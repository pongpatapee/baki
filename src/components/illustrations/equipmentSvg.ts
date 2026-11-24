/**
 * Line-art icons for equipment (and the few muscle "groups" a body map can't show), drawn on a
 * 48 x 48 grid with a uniform rounded stroke. Pure string building, like muscleSvg.
 */

export type IconKey =
  | 'none'
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'machine'
  | 'cable'
  | 'plate'
  | 'resistance_band'
  | 'suspension'
  | 'other'
  | 'all'
  | 'cardio';

const SHAPES: Record<IconKey, string> = {
  // Bodyweight: a flexed arm.
  none:
    '<path d="M15 12 C15 8.5 18 6.5 21.5 7 L25.5 7.8 C27.6 8.2 28.2 10.8 26.4 12.2 L23.6 13.8 C22.2 17.4 21.6 21.2 22 25 C24.6 22 29.6 21 33 23.4 C37 21.6 41.6 23.4 43.2 27.6 C44.6 31.6 43.6 36 40.6 39 C37.6 41.6 33 42 28 41.6 H13.6 C10 41.6 8.4 38.6 9.2 35 C10.6 27 12.6 19 15 12 Z"/>' +
    '<path d="M22 25 C23.4 28.2 26 29.8 29.2 29.8"/>',
  barbell:
    '<path d="M2.5 24 H45.5"/>' +
    '<rect x="8" y="11" width="5" height="26" rx="1.8"/><rect x="35" y="11" width="5" height="26" rx="1.8"/>' +
    '<rect x="13" y="15.5" width="3.5" height="17" rx="1.4"/><rect x="31.5" y="15.5" width="3.5" height="17" rx="1.4"/>' +
    '<path d="M19 21.5 V26.5 M29 21.5 V26.5"/>',
  dumbbell:
    '<path d="M17 24 H31 M3.5 24 H6 M42 24 H44.5"/>' +
    '<rect x="11" y="13" width="6" height="22" rx="2"/><rect x="31" y="13" width="6" height="22" rx="2"/>' +
    '<rect x="6" y="17" width="5" height="14" rx="1.8"/><rect x="37" y="17" width="5" height="14" rx="1.8"/>',
  kettlebell:
    '<path d="M15.5 19.5 V15 C15.5 10.3 19.3 6.5 24 6.5 C28.7 6.5 32.5 10.3 32.5 15 V19.5"/>' +
    '<path d="M20 18.5 V15.5 C20 13.3 21.8 11.5 24 11.5 C26.2 11.5 28 13.3 28 15.5 V18.5"/>' +
    '<path d="M11 30.5 C11 23.3 16.8 18 24 18 C31.2 18 37 23.3 37 30.5 C37 35.4 34.8 39.2 32 41.5 H16 C13.2 39.2 11 35.4 11 30.5 Z"/>',
  machine:
    '<path d="M6 42 H42 M9 42 V7 H29 V42"/>' +
    '<circle cx="19" cy="11.5" r="2.2"/><path d="M19 13.7 V24"/>' +
    '<rect x="13" y="24" width="12" height="4.5" rx="1"/><rect x="13" y="29.5" width="12" height="4.5" rx="1"/><rect x="13" y="35" width="12" height="4.5" rx="1"/>' +
    '<path d="M29 22 H37 C38.7 22 40 23.3 40 25 V33 M36 33 H42"/>',
  cable:
    '<path d="M24 2.5 V5.5"/><circle cx="24" cy="11" r="5.5"/><circle cx="24" cy="11" r="1.4"/>' +
    '<path d="M24 16.5 V27"/><path d="M24 27 L16 31 M24 27 L32 31"/>' +
    '<path d="M13 31 H35 C35 37.6 30.4 42 24 42 C17.6 42 13 37.6 13 31 Z"/>',
  plate:
    '<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="12.5"/><circle cx="24" cy="24" r="4"/>' +
    '<path d="M17 9.6 C19.2 8.8 21.6 8.4 24 8.4 C26.4 8.4 28.8 8.8 31 9.6"/>',
  resistance_band:
    '<path d="M14 31 C13 9 35 9 34 31 M18.6 31 C18 15 30 15 29.4 31"/>' +
    '<rect x="10.5" y="31" width="11" height="11" rx="4"/><rect x="26.5" y="31" width="11" height="11" rx="4"/>',
  suspension:
    '<rect x="20.5" y="3" width="7" height="4.5" rx="1.5"/>' +
    '<path d="M24 7.5 V13 M24 13 L14 33 M24 13 L34 33"/>' +
    '<rect x="8.5" y="33" width="11" height="5.5" rx="2.75"/><rect x="28.5" y="33" width="11" height="5.5" rx="2.75"/>' +
    '<path d="M14 38.5 V43 M34 38.5 V43"/>',
  other:
    '<rect x="6" y="6" width="36" height="36" rx="9"/>' +
    '<circle cx="16" cy="24" r="1.6" class="dot"/><circle cx="24" cy="24" r="1.6" class="dot"/><circle cx="32" cy="24" r="1.6" class="dot"/>',
  all:
    '<rect x="7" y="7" width="14" height="14" rx="3.5"/><rect x="27" y="7" width="14" height="14" rx="3.5"/>' +
    '<rect x="7" y="27" width="14" height="14" rx="3.5"/><rect x="27" y="27" width="14" height="14" rx="3.5"/>',
  cardio:
    '<path d="M24 40.5 C24 40.5 7 31 7 18.5 C7 12.5 11.5 8 17 8 C20 8 22.6 9.6 24 12 C25.4 9.6 28 8 31 8 C36.5 8 41 12.5 41 18.5 C41 31 24 40.5 24 40.5 Z"/>' +
    '<path d="M11 23 H18 L20.5 18 L24.5 29 L27.5 21 L29.5 23 H37"/>',
};

export const ICON_KEYS = Object.keys(SHAPES) as IconKey[];

/** SVG for an icon in a single colour. */
export function iconSvg(key: IconKey, color: string): string {
  const body = SHAPES[key].replace(/class="dot"/g, `fill="${color}" stroke="none"`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">` +
    `<g fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</g>` +
    `</svg>`
  );
}
