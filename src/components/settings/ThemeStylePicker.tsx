import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { setSetting } from '@/db/repositories/settings';
import { useTheme } from '@/theme/AppProviders';
import { THEME_STYLE_ORDER, THEME_STYLES, type ThemeStyle } from '@/theme/tokens';

/**
 * A 2×2 grid of style previews. Each tile is drawn in that style's own colours for the current
 * light/dark mode, so it shows what picking it will look like.
 */
export function ThemeStylePicker() {
  const t = useTheme();
  const mode = t.dark ? 'dark' : 'light';

  const pick = (style: ThemeStyle) => {
    if (style === t.style) return;
    void Haptics.selectionAsync().catch(() => {});
    void setSetting('themeStyle', style);
  };

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing(3) }}>
      {THEME_STYLE_ORDER.map((key) => {
        const def = THEME_STYLES[key];
        const c = def[mode];
        const selected = key === t.style;
        return (
          <Pressable
            key={key}
            onPress={() => pick(key)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${def.name}: ${def.description}`}
            style={({ pressed }) => ({
              flexBasis: '47%',
              flexGrow: 1,
              borderRadius: t.radius.md + 2,
              borderWidth: 2,
              borderColor: selected ? t.colors.primary : 'transparent',
              padding: 2,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View
              style={{
                backgroundColor: c.background,
                borderRadius: t.radius.md,
                padding: t.spacing(3),
                gap: t.spacing(2),
                borderWidth: 1,
                borderColor: c.border,
              }}
            >
              {/* Miniature: a card holding a completed set row and a primary button. */}
              <View
                style={{
                  backgroundColor: c.surface,
                  borderRadius: Math.min(def.radius.lg, 12),
                  padding: 8,
                  gap: 6,
                  borderWidth: def.card[mode].border ? 1 : 0,
                  borderColor: c.border,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: c.successMuted,
                    borderRadius: 4,
                    paddingHorizontal: 6,
                    paddingVertical: 4,
                  }}
                >
                  <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c.textMuted, opacity: 0.5 }} />
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: Math.min(def.radius.sm, 4),
                      backgroundColor: c.success,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="checkmark" size={10} color={c.onSuccess} />
                  </View>
                </View>
                <View
                  style={{
                    height: 16,
                    borderRadius: Math.min(def.radius.button, 8),
                    backgroundColor: c.primary,
                  }}
                />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text weight="600" color={c.text} style={{ flex: 1 }} numberOfLines={1}>
                  {def.name}
                </Text>
                {selected ? <Ionicons name="checkmark-circle" size={16} color={c.primary} /> : null}
              </View>
              <Text variant="caption" color={c.textMuted} numberOfLines={2}>
                {def.description}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
