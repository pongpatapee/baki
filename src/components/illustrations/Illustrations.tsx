/**
 * Theme-aware muscle and equipment illustrations, rendered from SVG strings with Skia (already a
 * dependency for charts, and available in Expo Go).
 */
import { Canvas, ImageSVG, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';

import type { Equipment, MuscleGroup } from '@/domain/types';
import { useTheme } from '@/theme/AppProviders';

import { iconSvg, type IconKey } from './equipmentSvg';
import { MAPPED_MUSCLES, muscleSvg } from './muscleSvg';

function SvgCanvas({ svg, size }: { svg: string; size: number }) {
  const parsed = useMemo(() => Skia.SVG.MakeFromString(svg), [svg]);
  if (!parsed) return <View style={{ width: size, height: size }} />;
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <ImageSVG svg={parsed} x={0} y={0} width={size} height={size} />
    </Canvas>
  );
}

/**
 * Front and back anatomy figures with `muscle` highlighted. Cardio and Other have no body region,
 * so they get a line icon instead. `null` shows the figures with nothing highlighted.
 */
export function MuscleIllustration({
  muscle,
  size = 44,
  background,
}: {
  muscle: MuscleGroup | null;
  size?: number;
  /** Colour behind the figure; used for the lines between muscles. */
  background: string;
}) {
  const t = useTheme();
  if (muscle === 'cardio' || muscle === 'other') {
    return <LineIcon icon={muscle} size={size * 0.6} color={t.colors.textMuted} />;
  }
  const svg = muscleSvg(muscle && (MAPPED_MUSCLES.has(muscle) || muscle === 'full_body') ? muscle : null, {
    body: t.colors.textFaint,
    highlight: t.colors.primary,
    line: background,
  });
  return <SvgCanvas svg={svg} size={size} />;
}

/** Line icon for an equipment type (`null` = "All Equipment"). */
export function EquipmentIcon({ equipment, size = 26, color }: { equipment: Equipment | null; size?: number; color?: string }) {
  const t = useTheme();
  return <LineIcon icon={equipment ?? 'all'} size={size} color={color ?? t.colors.textMuted} />;
}

function LineIcon({ icon, size, color }: { icon: IconKey; size: number; color: string }) {
  return <SvgCanvas svg={iconSvg(icon, color)} size={size} />;
}
