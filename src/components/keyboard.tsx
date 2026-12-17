/**
 * Keyboard avoidance without a native module (Baki runs in Expo Go, and an OTA update can't add one).
 *
 * Android apps are edge-to-edge, so the window no longer resizes for the keyboard, and React
 * Native's KeyboardAvoidingView / ScrollView `automaticallyAdjustKeyboardInsets` don't cover it
 * there. Every screen with text inputs uses the same two pieces on both platforms instead:
 *
 * - `KeyboardAvoidingRoot`: the screen's root view. It pads its bottom by the part of the screen
 *   the keyboard covers, so everything inside (lists, footers, the rest-timer bar) ends at the
 *   keyboard's top edge.
 * - `KeyboardAwareScrollView`: a ScrollView that, once it has shrunk for the keyboard, scrolls the
 *   focused input back into view.
 *
 * The root must reach the bottom of the screen: true for stack screens and modals, and for tab
 * screens because the tab bar hides while the keyboard is open (see `(tabs)/_layout.tsx`).
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  ScrollView,
  TextInput,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardOverlap } from './useKeyboardOverlap';

/** Space kept between the focused input and the keyboard. */
const FOCUS_MARGIN = 24;

/** True while the software keyboard is open. */
export function useKeyboardVisible() {
  return useKeyboardOverlap() > 0;
}

/**
 * Root view that ends at the keyboard's top edge while it is open. With `safeBottom` it pads the
 * bottom safe area while the keyboard is closed (the keyboard covers that area when open).
 */
export function KeyboardAvoidingRoot({
  children,
  style,
  safeBottom = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  safeBottom?: boolean;
}) {
  const overlap = useKeyboardOverlap();
  const insets = useSafeAreaInsets();
  const paddingBottom = overlap > 0 ? overlap : safeBottom ? insets.bottom : 0;
  return <View style={[{ flex: 1 }, style, { paddingBottom }]}>{children}</View>;
}

/**
 * ScrollView that keeps the focused text input above the keyboard. Put it inside a
 * `KeyboardAvoidingRoot` (or another view that shrinks for the keyboard).
 */
export function KeyboardAwareScrollView({ onLayout, onScroll, scrollEventThrottle, ...props }: ScrollViewProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const keyboardVisible = useKeyboardVisible();
  const [layoutTick, setLayoutTick] = useState(0);

  const viewport = useRef(0);

  const ensureFocusedVisible = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput();
    const content = scrollRef.current?.getInnerViewRef();
    if (!input || !content || viewport.current <= 0) return;
    // Measured in this scroll view's content coordinates. Fails (and does nothing) when the focused
    // input isn't inside this scroll view, e.g. a search field on a screen pushed on top of it.
    input.measureLayout(
      content,
      (_x, y, _w, h) => {
        const top = offset.current;
        const bottom = top + viewport.current;
        if (y + h + FOCUS_MARGIN > bottom) {
          // Scroll down just enough, but never past the input's own top edge (tall multiline fields).
          const target = Math.min(y + h + FOCUS_MARGIN - viewport.current, y - FOCUS_MARGIN);
          scrollRef.current?.scrollTo({
            y: Math.max(top, target),
            animated: true,
          });
        } else if (y < top) {
          scrollRef.current?.scrollTo({
            y: Math.max(0, y - FOCUS_MARGIN),
            animated: true,
          });
        }
      },
      () => {},
    );
  }, []);

  // After the keyboard opens the root has shrunk; wait for that layout, then check the focused input.
  useEffect(() => {
    if (!keyboardVisible) return;
    const id = setTimeout(ensureFocusedVisible, 50);
    return () => clearTimeout(id);
  }, [keyboardVisible, layoutTick, ensureFocusedVisible]);

  // A focused field's height can change (multiline notes); re-check when the keyboard reappears too.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => setLayoutTick((n) => n + 1));
    return () => sub.remove();
  }, []);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout?.(e);
      viewport.current = e.nativeEvent.layout.height;
      setLayoutTick((n) => n + 1);
    },
    [onLayout],
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = e.nativeEvent.contentOffset.y;
      onScroll?.(e);
    },
    [onScroll],
  );

  return (
    <ScrollView
      ref={scrollRef}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      {...props}
      onLayout={handleLayout}
      onScroll={handleScroll}
      scrollEventThrottle={scrollEventThrottle ?? 16}
    />
  );
}
