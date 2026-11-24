import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';

import { SelectSheet } from '@/components/SelectSheet';
import { SearchField, Text } from '@/components/ui';
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS, type Equipment, type MuscleGroup } from '@/domain/types';
import { useTheme } from '@/theme/AppProviders';

import { ALL_EQUIPMENT_ART, ALL_MUSCLES_ART, EQUIPMENT_SECTIONS, MUSCLE_SECTIONS } from './filterSections';
import type { ExerciseLibraryState } from './useExerciseLibrary';

/** Search field plus Equipment and Muscle filter buttons, each opening a selection sheet. */
export function ExerciseFilterBar({ lib, autoFocus }: { lib: ExerciseLibraryState; autoFocus?: boolean }) {
  const t = useTheme();
  const [open, setOpen] = useState<'equipment' | 'muscle' | null>(null);

  return (
    <View style={{ gap: t.spacing(2), paddingHorizontal: t.spacing(4), paddingBottom: t.spacing(2) }}>
      <SearchField
        value={lib.query}
        onChangeText={lib.setQuery}
        placeholder="Search exercises"
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCapitalize="none"
      />
      <View style={{ flexDirection: 'row', gap: t.spacing(2) }}>
        <FilterButton
          label={lib.equipment ? EQUIPMENT_LABELS[lib.equipment] : 'All Equipment'}
          active={lib.equipment != null}
          onPress={() => {
            Keyboard.dismiss();
            setOpen('equipment');
          }}
          onClear={() => lib.setEquipment(null)}
        />
        <FilterButton
          label={lib.muscle ? MUSCLE_GROUP_LABELS[lib.muscle] : 'All Muscles'}
          active={lib.muscle != null}
          onPress={() => {
            Keyboard.dismiss();
            setOpen('muscle');
          }}
          onClear={() => lib.setMuscle(null)}
        />
      </View>

      <SelectSheet<Equipment>
        visible={open === 'equipment'}
        title="Equipment"
        allLabel="All Equipment"
        allArt={ALL_EQUIPMENT_ART}
        sections={EQUIPMENT_SECTIONS}
        value={lib.equipment}
        onChange={lib.setEquipment}
        onClose={() => setOpen(null)}
      />
      <SelectSheet<MuscleGroup>
        visible={open === 'muscle'}
        title="Muscle Group"
        allLabel="All Muscles"
        allArt={ALL_MUSCLES_ART}
        sections={MUSCLE_SECTIONS}
        value={lib.muscle}
        onChange={lib.setMuscle}
        onClose={() => setOpen(null)}
      />
    </View>
  );
}

function FilterButton({
  label,
  active,
  onPress,
  onClear,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  onClear: () => void;
}) {
  const t = useTheme();
  const fg = active ? t.colors.primary : t.colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Filter: ${label}`}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: t.spacing(1.5),
        paddingHorizontal: t.spacing(3),
        borderRadius: t.radius.button,
        backgroundColor: active ? t.colors.primaryMuted : t.colors.surfaceAlt,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text weight="600" color={fg} numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Text>
      {active ? (
        <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Clear ${label} filter`}>
          <Ionicons name="close-circle" size={18} color={fg} />
        </Pressable>
      ) : (
        <Ionicons name="chevron-down" size={16} color={t.colors.textMuted} />
      )}
    </Pressable>
  );
}
