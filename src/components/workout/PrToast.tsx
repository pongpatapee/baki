/**
 * Banner announcing a personal record the moment a set that sets one is checked off. Sits at the
 * top of the workout editor, hides itself after a few seconds, and can be tapped away.
 */
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import { formatPrValue } from '@/components/history/format';
import { Text } from '@/components/ui';
import type { WorkoutSetRow } from '@/db/schema';
import { prValue } from '@/domain/prs';
import { PR_KIND_LABELS, type PrKind } from '@/domain/types';
import { useSettings, useTheme } from '@/theme/AppProviders';

export interface PrToastItem {
  /** Changes for every new announcement, so the banner re-animates and its timer restarts. */
  id: string;
  exerciseName: string;
  /** The record-setting set's values. */
  values: Pick<WorkoutSetRow, 'weightKg' | 'reps' | 'durationS' | 'distanceM'>;
  kinds: PrKind[];
}

const VISIBLE_MS = 3500;

export function PrToast({ item, onDismiss }: { item: PrToastItem | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!item) return;
    const id = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(id);
  }, [item, onDismiss]);

  // The wrapper stays mounted so the banner's exit animation can run.
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center' }]}>
      {item ? <Banner key={item.id} item={item} onDismiss={onDismiss} /> : null}
    </View>
  );
}

function Banner({ item, onDismiss }: { item: PrToastItem; onDismiss: () => void }) {
  const t = useTheme();
  const s = useSettings();
  const details = item.kinds
    .map((k) => {
      const v = prValue(k, item.values);
      return v == null ? PR_KIND_LABELS[k] : `${PR_KIND_LABELS[k]} ${formatPrValue(k, v, s.weightUnit, s.distanceUnit)}`;
    })
    .join(' · ');
  return (
    <Animated.View entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(180)} style={{ marginTop: t.spacing(2) }}>
      <Pressable
        onPress={onDismiss}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`New personal record. ${item.exerciseName}. ${details}`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing(3),
          maxWidth: 420,
          marginHorizontal: t.spacing(4),
          paddingVertical: t.spacing(2.5),
          paddingHorizontal: t.spacing(4),
          borderRadius: t.radius.lg,
          backgroundColor: t.colors.surface,
          borderWidth: 1,
          borderColor: t.colors.pr,
          boxShadow: `0px 6px 18px ${t.colors.overlay}`,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: t.colors.prMuted,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="trophy" size={18} color={t.colors.pr} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text weight="700" numberOfLines={1}>
            New PR · {item.exerciseName}
          </Text>
          <Text variant="caption" muted numberOfLines={2}>
            {details}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
