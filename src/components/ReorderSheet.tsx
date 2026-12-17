/**
 * Bottom sheet for putting exercises in a new order by dragging (like Hevy's reorder mode).
 * Each drop is reported straight away through `onReorder`.
 */
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DraggableList } from '@/components/DraggableList';
import { Button, ExerciseAvatar, Text } from '@/components/ui';
import { useTheme } from '@/theme/AppProviders';

export interface ReorderItem {
  id: string;
  title: string;
  subtitle?: string;
  /** Exercise for the thumbnail. */
  exerciseId?: string;
  /** Superset colour, shown as a bar on the left. */
  color?: string | null;
}

const ROW_HEIGHT = 60;

export function ReorderSheet({
  visible,
  title = 'Reorder Exercises',
  items,
  onReorder,
  onClose,
}: {
  visible: boolean;
  title?: string;
  items: readonly ReorderItem[];
  onReorder: (ids: string[]) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [dragging, setDragging] = useState(false);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {/* Gestures inside an RN Modal need their own root. */}
      <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.overlay }]}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View
          style={{
            backgroundColor: t.colors.surface,
            borderTopLeftRadius: t.radius.lg,
            borderTopRightRadius: t.radius.lg,
            paddingTop: t.spacing(2),
            paddingBottom: insets.bottom + t.spacing(2),
            maxHeight: '85%',
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 36,
              height: 4,
              borderRadius: 2,
              backgroundColor: t.colors.border,
              marginBottom: t.spacing(2),
            }}
          />
          <View style={{ paddingHorizontal: t.spacing(4), paddingBottom: t.spacing(2), gap: 2 }}>
            <Text variant="heading" align="center">
              {title}
            </Text>
            <Text variant="caption" muted align="center">
              Hold and drag to reorder
            </Text>
          </View>
          <ScrollView bounces={false} scrollEnabled={!dragging}>
            <DraggableList
              items={items}
              rowHeight={ROW_HEIGHT}
              onReorder={onReorder}
              onDragStateChange={setDragging}
              renderRow={(item) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', height: ROW_HEIGHT, gap: t.spacing(3) }}>
                  <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: item.color ?? 'transparent' }} />
                  <ExerciseAvatar name={item.title} exerciseId={item.exerciseId} size={36} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text weight="600" numberOfLines={1}>
                      {item.title}
                    </Text>
                    {item.subtitle ? (
                      <Text variant="caption" muted numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>
              )}
            />
          </ScrollView>
          <View style={{ paddingHorizontal: t.spacing(4), paddingTop: t.spacing(3) }}>
            <Button title="Done" onPress={onClose} fullWidth />
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
