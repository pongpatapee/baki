import { ICON_KEYS, iconSvg } from '@/components/illustrations/equipmentSvg';
import { MAPPED_MUSCLES, muscleSvg } from '@/components/illustrations/muscleSvg';
import { EQUIPMENT, MUSCLE_GROUPS } from '@/domain/types';

const COLORS = { body: '#111111', highlight: '#FF0000', line: '#FFFFFF' };

describe('muscle illustrations', () => {
  it('draws every muscle group except the ones shown as icons', () => {
    const iconOnly = MUSCLE_GROUPS.filter((m) => !MAPPED_MUSCLES.has(m) && m !== 'full_body');
    expect(iconOnly.sort()).toEqual(['cardio', 'other']);
  });

  it('highlights only the selected group', () => {
    for (const m of MAPPED_MUSCLES) expect(muscleSvg(m, COLORS)).toContain('fill="#FF0000"');
    expect(muscleSvg(null, COLORS)).not.toContain('#FF0000');
    // Full body fills everything except the head.
    expect(muscleSvg('full_body', COLORS).match(/fill="#111111"/g)).toHaveLength(1);
  });

  it('zooms in on the selected group with a square view box', () => {
    const viewBox = (svg: string) => svg.match(/viewBox="([^"]+)"/)![1]!.split(' ').map(Number);
    for (const m of MAPPED_MUSCLES) {
      const [, , w, h] = viewBox(muscleSvg(m, COLORS));
      expect(w).toBe(h);
      // Smaller than the whole 210-unit figure, so the muscle is readable at thumbnail size.
      expect(w).toBeLessThan(210);
    }
    // Calves sit low on the figure, chest high.
    expect(viewBox(muscleSvg('calves', COLORS))[1]).toBeGreaterThan(viewBox(muscleSvg('chest', COLORS))[1]!);
  });
});

describe('equipment icons', () => {
  it('has an icon for every equipment type, plus All, Cardio and Other', () => {
    for (const e of EQUIPMENT) expect(ICON_KEYS).toContain(e);
    expect(ICON_KEYS).toEqual(expect.arrayContaining(['all', 'cardio', 'other']));
  });

  it('uses the given colour', () => {
    expect(iconSvg('dumbbell', '#123456')).toContain('stroke="#123456"');
  });
});
