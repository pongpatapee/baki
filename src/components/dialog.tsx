/**
 * Themed dialogs that replace the platform's native Alert, so confirmations look like the rest
 * of the app.
 *
 *   showAlert('Delete workout?', 'It will be removed.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress }]);
 *   if (await confirmDialog({ title: 'Discard workout?', confirmText: 'Discard', destructive: true })) ...
 *   pickDuration({ title: 'Duration', value: 90, units: ['m', 's'], onSubmit: (s) => ... });
 *
 * `showAlert` takes the same arguments as `Alert.alert`. Requests are queued, so a button that
 * opens another dialog works. `<DialogHost />` is mounted once in the root layout; on iOS it renders
 * in a full-window overlay so it appears above native modal screens and sheets.
 */
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { FullWindowOverlay } from 'react-native-screens';
import { create } from 'zustand';

import { Button, Text } from '@/components/ui';
import { durationUnitMax, joinDuration, splitDuration, type DurationUnit } from '@/domain/units';
import { useTheme } from '@/theme/AppProviders';

// ---------- Requests ----------

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogOptions {
  /** Tapping outside or pressing Android back dismisses (runs `onDismiss`). Default: true when there is a cancel button. */
  cancelable?: boolean;
  onDismiss?: () => void;
}

interface AlertRequest {
  kind: 'alert';
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
  options: DialogOptions;
}

interface DurationRequest {
  kind: 'duration';
  id: number;
  title: string;
  value: number;
  units: DurationUnit[];
  onSubmit: (seconds: number) => void;
  onCancel?: () => void;
}

type DialogRequest = AlertRequest | DurationRequest;

const useDialogQueue = create<{ queue: DialogRequest[] }>(() => ({ queue: [] }));
let nextId = 1;

function enqueue(req: DialogRequest) {
  useDialogQueue.setState((s) => ({ queue: [...s.queue, req] }));
}

/** Removes the visible request, then runs `after` once the next frame has rendered. */
function finish(id: number, after?: () => void) {
  useDialogQueue.setState((s) => ({ queue: s.queue.filter((r) => r.id !== id) }));
  if (after) setTimeout(after, 0);
}

/** Drop-in replacement for `Alert.alert`. */
export function showAlert(title: string, message?: string, buttons?: DialogButton[], options?: DialogOptions): void {
  enqueue({
    kind: 'alert',
    id: nextId++,
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'OK' }],
    options: options ?? {},
  });
}

/** Two-button confirmation. Resolves true on confirm, false on cancel or dismiss. */
export function confirmDialog({
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Cancel',
  destructive,
}: {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    showAlert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) },
    );
  });
}

/** Wheel picker for a duration with labelled hour / minute / second columns. */
export function pickDuration(opts: {
  title: string;
  /** Initial value in seconds (null = 0). */
  value: number | null;
  units?: DurationUnit[];
  onSubmit: (seconds: number) => void;
  onCancel?: () => void;
}): void {
  enqueue({
    kind: 'duration',
    id: nextId++,
    title: opts.title,
    value: Math.max(0, Math.round(opts.value ?? 0)),
    units: opts.units ?? ['h', 'm', 's'],
    onSubmit: opts.onSubmit,
    onCancel: opts.onCancel,
  });
}

// ---------- Host ----------

export function DialogHost() {
  const current = useDialogQueue((s) => s.queue[0]);
  if (!current) return null;

  const dismiss = () => {
    if (current.kind === 'duration') {
      finish(current.id, current.onCancel);
      return;
    }
    const cancel = current.buttons.find((b) => b.style === 'cancel');
    const cancelable = current.options.cancelable ?? cancel != null;
    if (!cancelable) return;
    finish(current.id, () => {
      cancel?.onPress?.();
      current.options.onDismiss?.();
    });
  };

  const content = (
    <Backdrop onPress={dismiss}>
      {current.kind === 'alert' ? (
        <AlertCard key={current.id} request={current} />
      ) : (
        <DurationCard key={current.id} request={current} />
      )}
    </Backdrop>
  );

  if (Platform.OS === 'ios') return <FullWindowOverlay>{content}</FullWindowOverlay>;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      {content}
    </Modal>
  );
}

function Backdrop({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  const t = useTheme();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(150)} style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onPress} accessibilityLabel="Close" />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}

function Card({ children }: { children: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  return (
    <Animated.View
      entering={ZoomIn.duration(180).withInitialValues({ transform: [{ scale: 0.94 }] })}
      accessibilityViewIsModal
      style={{
        width: Math.min(340, width - t.spacing(12)),
        maxHeight: '80%',
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.lg,
        borderWidth: t.card.border ? StyleSheet.hairlineWidth : 0,
        borderColor: t.colors.border,
        padding: t.spacing(5),
        gap: t.spacing(4),
        boxShadow: '0px 12px 32px rgba(0,0,0,0.25)',
      }}
    >
      {children}
    </Animated.View>
  );
}

function AlertCard({ request }: { request: AlertRequest }) {
  const t = useTheme();
  // Actions first, the cancel button last (bottom), like a sheet.
  const actions = request.buttons.filter((b) => b.style !== 'cancel');
  const cancel = request.buttons.filter((b) => b.style === 'cancel');
  const press = (b: DialogButton) => finish(request.id, b.onPress);
  const onlyOne = request.buttons.length === 1;

  return (
    <Card>
      <View style={{ gap: t.spacing(2) }}>
        <Text variant="heading" align="center" accessibilityRole="header">
          {request.title}
        </Text>
        {request.message ? (
          <ScrollView style={{ maxHeight: 280 }} bounces={false}>
            <Text muted align="center">
              {request.message}
            </Text>
          </ScrollView>
        ) : null}
      </View>
      <View style={{ gap: t.spacing(2) }}>
        {actions.map((b, i) => (
          <Button
            key={`a${i}`}
            title={b.text}
            variant={b.style === 'destructive' ? 'destructive' : onlyOne || i === 0 ? 'primary' : 'secondary'}
            onPress={() => press(b)}
            fullWidth
          />
        ))}
        {cancel.map((b, i) => (
          <Button key={`c${i}`} title={b.text} variant="secondary" onPress={() => press(b)} fullWidth />
        ))}
      </View>
    </Card>
  );
}

// ---------- Duration wheel ----------

const ITEM_H = 40;
const VISIBLE = 5;
const UNIT_LABEL: Record<DurationUnit, string> = { h: 'h', m: 'min', s: 'sec' };

function DurationCard({ request }: { request: DurationRequest }) {
  const t = useTheme();
  const units = (['h', 'm', 's'] as DurationUnit[]).filter((u) => request.units.includes(u));
  const [parts, setParts] = useState(() => splitDuration(request.value, units));
  const total = joinDuration(parts);

  return (
    <Card>
      <Text variant="heading" align="center" accessibilityRole="header">
        {request.title}
      </Text>
      <View style={{ height: ITEM_H * VISIBLE, justifyContent: 'center' }}>
        {/* Selection band behind the centre row. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: ITEM_H,
            borderRadius: t.radius.md,
            backgroundColor: t.colors.surfaceAlt,
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: t.spacing(2) }}>
          {units.map((u) => (
            <View key={u} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <WheelColumn
                max={durationUnitMax(u)}
                value={parts[u]}
                onChange={(v) => setParts((p) => ({ ...p, [u]: v }))}
                accessibilityLabel={UNIT_LABEL[u]}
              />
              <Text weight="600" muted style={{ width: 34 }}>
                {UNIT_LABEL[u]}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: t.spacing(2) }}>
        <Button
          title="Cancel"
          variant="secondary"
          onPress={() => finish(request.id, request.onCancel)}
          style={{ flex: 1 }}
        />
        <Button title="Done" onPress={() => finish(request.id, () => request.onSubmit(total))} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

function WheelColumn({
  max,
  value,
  onChange,
  accessibilityLabel,
}: {
  max: number;
  value: number;
  onChange: (v: number) => void;
  accessibilityLabel: string;
}) {
  const t = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const lastIndex = useRef(value);
  const items = Array.from({ length: max + 1 }, (_, i) => i);
  const pad = (ITEM_H * (VISIBLE - 1)) / 2;

  useEffect(() => {
    ref.current?.scrollTo({ y: value * ITEM_H, animated: false });
    // Only position on mount; afterwards the scroll position is the source of truth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indexAt = (y: number) => Math.max(0, Math.min(max, Math.round(y / ITEM_H)));
  const settle = (y: number) => onChange(indexAt(y));

  return (
    <ScrollView
      ref={ref}
      style={{ height: ITEM_H * VISIBLE, width: 52 }}
      contentContainerStyle={{ paddingVertical: pad }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      nestedScrollEnabled
      scrollEventThrottle={16}
      onLayout={() => ref.current?.scrollTo({ y: value * ITEM_H, animated: false })}
      onScroll={(e) => {
        const i = indexAt(e.nativeEvent.contentOffset.y);
        if (i !== lastIndex.current) {
          lastIndex.current = i;
          void Haptics.selectionAsync().catch(() => {});
        }
      }}
      onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
      onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.y)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const next = e.nativeEvent.actionName === 'increment' ? Math.min(max, value + 1) : Math.max(0, value - 1);
        onChange(next);
        ref.current?.scrollTo({ y: next * ITEM_H, animated: true });
      }}
    >
      {items.map((i) => (
        <View key={i} style={{ height: ITEM_H, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            style={{
              fontSize: 22,
              fontWeight: i === value ? '700' : '500',
              color: i === value ? t.colors.text : t.colors.textFaint,
              fontVariant: ['tabular-nums'],
            }}
          >
            {String(i).padStart(2, '0')}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
