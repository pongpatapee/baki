/**
 * A vertical list whose rows can be dragged into a new order: press and hold a row (or grab its
 * handle right away), drag, and the other rows slide out of the way. Rows have a fixed height, which
 * keeps the position math on the UI thread simple and smooth.
 *
 * Built on react-native-gesture-handler and Reanimated (both in Expo Go). Inside an RN `<Modal>` it
 * must sit under its own GestureHandlerRootView (see ReorderSheet).
 */
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { movePosition, orderOf, positionsOf, type Positions } from '@/domain/reorder';
import { useTheme } from '@/theme/AppProviders';

export interface DraggableItem {
  id: string;
}

const SPRING = { damping: 22, stiffness: 260, mass: 0.6 };

export function DraggableList<T extends DraggableItem>({
  items,
  rowHeight,
  renderRow,
  onReorder,
  onDragStateChange,
}: {
  items: readonly T[];
  rowHeight: number;
  /** Content of a row (the drag handle is added on the right). */
  renderRow: (item: T) => ReactNode;
  /** Called once per drag, on release, with the new order (only if it changed). */
  onReorder: (ids: string[]) => void;
  /** True while a row is being dragged, e.g. to stop a surrounding ScrollView from scrolling. */
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const ids = useMemo(() => items.map((i) => i.id), [items]);
  const positions = useSharedValue<Positions>(positionsOf(ids));
  const activeId = useSharedValue<string | null>(null);

  // Adopt a new order from props (after a save, or items added/removed), unless mid-drag.
  const idsKey = ids.join('|');
  useEffect(() => {
    if (activeId.get() == null) positions.set(positionsOf(ids));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  return (
    <View style={{ height: items.length * rowHeight }}>
      {items.map((item, index) => (
        <DraggableRow
          key={item.id}
          id={item.id}
          initialIndex={index}
          count={items.length}
          rowHeight={rowHeight}
          positions={positions}
          activeId={activeId}
          onReorder={onReorder}
          onDragStateChange={onDragStateChange}
        >
          {renderRow(item)}
        </DraggableRow>
      ))}
    </View>
  );
}

function DraggableRow({
  id,
  initialIndex,
  count,
  rowHeight,
  positions,
  activeId,
  onReorder,
  onDragStateChange,
  children,
}: {
  id: string;
  initialIndex: number;
  count: number;
  rowHeight: number;
  positions: SharedValue<Positions>;
  activeId: SharedValue<string | null>;
  onReorder: (ids: string[]) => void;
  onDragStateChange?: (dragging: boolean) => void;
  children: ReactNode;
}) {
  const t = useTheme();
  const top = useSharedValue(initialIndex * rowHeight);
  const startTop = useSharedValue(0);
  const startOrder = useSharedValue('');
  const lift = useSharedValue(0);

  // Follow position changes made by other rows' drags (and order changes from props).
  useAnimatedReaction(
    () => positions.get()[id] ?? 0,
    (index, prev) => {
      if (index !== prev && activeId.get() !== id) top.set(withSpring(index * rowHeight, SPRING));
    },
  );

  const gestures = useMemo(() => {
    const begin = () => {
      'worklet';
      activeId.set(id);
      startTop.set(top.get());
      startOrder.set(orderOf(positions.get()).join('|'));
      lift.set(withTiming(1, { duration: 120 }));
      scheduleOnRN(dragFeedback);
      if (onDragStateChange) scheduleOnRN(onDragStateChange, true);
    };
    const update = (dy: number) => {
      'worklet';
      const max = (count - 1) * rowHeight;
      top.set(Math.min(Math.max(startTop.get() + dy, 0), max));
      const to = Math.round(top.get() / rowHeight);
      const from = positions.get()[id] ?? 0;
      if (to === from) return;
      positions.set(movePosition(positions.get(), id, to));
      scheduleOnRN(swapFeedback);
    };
    const end = () => {
      'worklet';
      if (activeId.get() !== id) return;
      top.set(withSpring((positions.get()[id] ?? 0) * rowHeight, SPRING));
      lift.set(withTiming(0, { duration: 160 }));
      activeId.set(null);
      if (onDragStateChange) scheduleOnRN(onDragStateChange, false);
      const order = orderOf(positions.get());
      if (order.join('|') !== startOrder.get()) scheduleOnRN(onReorder, order);
    };
    // Press and hold anywhere on the row, or drag the handle straight away.
    const make = (longPress: boolean) => {
      const g = Gesture.Pan()
        .onStart(begin)
        .onUpdate((e) => update(e.translationY))
        .onFinalize(end);
      return longPress ? g.activateAfterLongPress(220) : g.activeOffsetY([-4, 4]);
    };
    return { row: make(true), handle: make(false) };
  }, [id, count, rowHeight, positions, activeId, top, startTop, startOrder, lift, onReorder, onDragStateChange]);

  const style = useAnimatedStyle(() => ({
    top: top.get(),
    zIndex: activeId.get() === id ? 10 : 0,
    transform: [{ scale: 1 + lift.get() * 0.03 }],
    opacity: 1 - lift.get() * 0.05,
    boxShadow: lift.get() > 0 ? `0px ${4 * lift.get()}px ${14 * lift.get()}px ${t.colors.overlay}` : undefined,
  }));

  return (
    <GestureDetector gesture={gestures.row}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            height: rowHeight,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: t.colors.surface,
          },
          style,
        ]}
      >
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
        <GestureDetector gesture={gestures.handle}>
          <View
            accessibilityLabel="Drag to reorder"
            hitSlop={8}
            style={{ height: rowHeight, paddingHorizontal: t.spacing(4), justifyContent: 'center' }}
          >
            <Ionicons name="reorder-three" size={26} color={t.colors.textMuted} />
          </View>
        </GestureDetector>
      </Animated.View>
    </GestureDetector>
  );
}

function dragFeedback() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

function swapFeedback() {
  void Haptics.selectionAsync().catch(() => {});
}
