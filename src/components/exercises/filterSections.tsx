/** Equipment and muscle choices with their illustrations, shared by the filter bar and the exercise form. */
import { EquipmentIcon, MuscleIllustration } from '@/components/illustrations/Illustrations';
import type { SelectArt, SelectSection } from '@/components/SelectSheet';
import {
  EQUIPMENT,
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUP_SECTIONS,
  type Equipment,
  type MuscleGroup,
} from '@/domain/types';
import { useTheme } from '@/theme/AppProviders';

function EquipmentArt({ equipment, selected }: { equipment: Equipment | null; selected: boolean }) {
  const t = useTheme();
  return <EquipmentIcon equipment={equipment} color={selected ? t.colors.primary : t.colors.textMuted} />;
}

function equipmentArt(e: Equipment | null): SelectArt {
  return function EquipmentThumb({ selected }) {
    return <EquipmentArt equipment={e} selected={selected} />;
  };
}

function muscleArt(m: MuscleGroup | null): SelectArt {
  return function MuscleThumb({ background }) {
    return <MuscleIllustration muscle={m} background={background} />;
  };
}

export const EQUIPMENT_SECTIONS: SelectSection<Equipment>[] = [
  { options: EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_LABELS[e], art: equipmentArt(e) })) },
];

export const MUSCLE_SECTIONS: SelectSection<MuscleGroup>[] = MUSCLE_GROUP_SECTIONS.map((s) => ({
  title: s.title,
  options: s.groups.map((m) => ({ value: m, label: MUSCLE_GROUP_LABELS[m], art: muscleArt(m) })),
}));

export const ALL_EQUIPMENT_ART = equipmentArt(null);
export const ALL_MUSCLES_ART = muscleArt(null);
