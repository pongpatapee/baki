import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { ActionSheet } from '@/components/workout/ActionSheet';
import { useTheme } from '@/theme/AppProviders';

/** Draws a row's thumbnail. `background` is the thumbnail's fill, for art that needs it. */
export type SelectArt = (state: { selected: boolean; background: string }) => ReactNode;

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  art?: SelectArt;
}

export interface SelectSection<T extends string> {
  title?: string;
  options: SelectOption<T>[];
}

type SingleProps<T extends string> = {
  multiple?: false;
  value: T | null;
  onChange: (value: T | null) => void;
  /** Adds a first row that clears the selection (e.g. "All Muscles"). */
  allLabel?: string;
  allArt?: SelectArt;
};

type MultiProps<T extends string> = {
  multiple: true;
  value: T[];
  onChange: (value: T[]) => void;
  allLabel?: undefined;
  allArt?: undefined;
};

/**
 * Bottom sheet with a sectioned list of choices. Single-select closes on tap; multi-select toggles
 * rows and closes with Done.
 */
export function SelectSheet<T extends string>(
  props: {
    visible: boolean;
    title: string;
    sections: SelectSection<T>[];
    onClose: () => void;
  } & (SingleProps<T> | MultiProps<T>),
) {
  const t = useTheme();
  const isSelected = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);

  const press = (v: T | null) => {
    if (props.multiple) {
      if (v == null) return;
      props.onChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
      return;
    }
    props.onChange(v);
    props.onClose();
  };

  return (
    <ActionSheet visible={props.visible} title={props.title} onClose={props.onClose}>
      {props.allLabel ? (
        <Row label={props.allLabel} art={props.allArt} selected={props.value == null} onPress={() => press(null)} />
      ) : null}
      {props.sections.map((section, si) => (
        <View key={section.title ?? si}>
          {section.title ? (
            <Text
              variant="label"
              muted
              weight={t.font.weight.semibold}
              style={{
                paddingHorizontal: t.spacing(5),
                paddingTop: t.spacing(4),
                paddingBottom: t.spacing(1),
                textTransform: t.font.sectionLabel.uppercase ? 'uppercase' : 'none',
                letterSpacing: t.font.sectionLabel.letterSpacing,
              }}
            >
              {section.title}
            </Text>
          ) : null}
          {section.options.map((o) => (
            <Row
              key={o.value}
              label={o.label}
              description={o.description}
              art={o.art}
              selected={isSelected(o.value)}
              multiple={props.multiple}
              onPress={() => press(o.value)}
            />
          ))}
        </View>
      ))}
      {props.multiple ? (
        <View style={{ paddingHorizontal: t.spacing(4), paddingTop: t.spacing(3) }}>
          <Button title="Done" onPress={props.onClose} fullWidth />
        </View>
      ) : null}
    </ActionSheet>
  );
}

function Row({
  label,
  description,
  art,
  selected,
  multiple,
  onPress,
}: {
  label: string;
  description?: string;
  art?: SelectArt;
  selected: boolean;
  multiple?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={multiple ? { checked: selected } : { selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing(3),
        paddingHorizontal: t.spacing(5),
        paddingVertical: art ? t.spacing(2) : t.spacing(3),
        backgroundColor: pressed ? t.colors.surfaceAlt : 'transparent',
      })}
    >
      {art ? (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: t.radius.md,
            backgroundColor: t.colors.surfaceAlt,
            borderWidth: 2,
            borderColor: selected ? t.colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {art({ selected, background: t.colors.surfaceAlt })}
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight={selected ? '600' : '400'} color={selected ? t.colors.primary : t.colors.text}>
          {label}
        </Text>
        {description ? (
          <Text variant="caption" muted>
            {description}
          </Text>
        ) : null}
      </View>
      {multiple ? (
        <Ionicons
          name={selected ? 'checkbox' : 'square-outline'}
          size={22}
          color={selected ? t.colors.primary : t.colors.textFaint}
        />
      ) : selected ? (
        <Ionicons name="checkmark" size={20} color={t.colors.primary} />
      ) : null}
    </Pressable>
  );
}
