import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { pickDuration } from '@/components/dialog';
import { Text } from '@/components/ui';
import { formatDurationLabel, type DurationUnit } from '@/domain/units';
import { useTheme } from '@/theme/AppProviders';

/**
 * A table cell for a duration. It shows the value with explicit units ("1m 30s") and opens a wheel
 * picker with labelled hour / minute / second columns, instead of a free-text "m:ss" field.
 */
export function DurationCell({
  value,
  placeholder,
  onChange,
  title = 'Duration',
  units = ['h', 'm', 's'],
  accessibilityLabel,
  style,
}: {
  /** Seconds, or null when unset. */
  value: number | null;
  /** Seconds shown faintly when unset (e.g. the previous set), also the picker's starting value. */
  placeholder?: number | null;
  /** Called with the picked seconds; 0 is reported as null (unset). */
  onChange: (seconds: number | null) => void;
  title?: string;
  units?: DurationUnit[];
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const hasValue = value != null && value > 0;
  const label = hasValue ? formatDurationLabel(value) : placeholder ? formatDurationLabel(placeholder) : '-';

  return (
    <Pressable
      onPress={() =>
        pickDuration({
          title,
          value: hasValue ? value : (placeholder ?? 0),
          units,
          onSubmit: (s) => onChange(s > 0 ? s : null),
        })
      }
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityValue={{ text: hasValue ? formatDurationLabel(value) : 'Not set' }}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 34,
          paddingHorizontal: 4,
          borderRadius: t.radius.sm,
          backgroundColor: t.colors.surfaceAlt,
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        color={hasValue ? t.colors.text : t.colors.textFaint}
        style={{ fontSize: t.font.size.md, fontWeight: '600', fontVariant: ['tabular-nums'] }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
