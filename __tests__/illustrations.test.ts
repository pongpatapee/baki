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
    // Full body fills everything except the two heads.
    expect(muscleSvg('full_body', COLORS).match(/fill="#111111"/g)).toHaveLength(2);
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
