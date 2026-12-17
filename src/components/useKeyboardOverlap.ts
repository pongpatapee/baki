import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform, type KeyboardEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * How many points the software keyboard covers at the bottom of the screen (0 when it is closed).
 *
 * Assumes the screen's root view reaches the bottom of the screen. That holds for full-screen stack
 * screens and iOS sheet modals, and on Android edge-to-edge, where content draws behind the
 * navigation bar and the window no longer resizes for the keyboard. Apply the result as
 * `paddingBottom` on that root view, and drop the bottom safe-area padding while it is non-zero.
 *
 * Pass `enabled = false` to stop listening (e.g. while a sheet using it is hidden).
 *
 * The overlap comes from the keyboard's own height, not from measuring the view in window
 * coordinates. Comparing a measureInWindow result with the keyboard's screenY left the footer half
 * covered on Android.
 */
export function useKeyboardOverlap(enabled = true) {
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    // Disabled: no listeners, so this never schedules layout animations for an unrelated screen.
    if (!enabled) return;
    const animate = (e: KeyboardEvent) => {
      // iOS reports the keyboard's own animation; Android reports a duration of 0 (no animation).
      if (e.duration > 0) {
        LayoutAnimation.configureNext({
          duration: Math.max(e.duration, 10),
          update: { duration: Math.max(e.duration, 10), type: LayoutAnimation.Types[e.easing] ?? 'keyboard' },
        });
      }
    };
    const onShow = (e: KeyboardEvent) => {
      animate(e);
      setKeyboardHeight(e.endCoordinates.height);
    };
    const onHide = (e: KeyboardEvent) => {
      animate(e);
      setKeyboardHeight(0);
    };
    // Android only emits the "did" events, and re-emits keyboardDidShow when the height changes.
    const ios = Platform.OS === 'ios';
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', onShow),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', onHide),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      // Events are missed while disabled; don't come back with a stale height.
      setKeyboardHeight(0);
    };
  }, [enabled]);

  if (!enabled || keyboardHeight === 0) return 0;
  // iOS reports the height from the screen's bottom edge, home-indicator area included. Android
  // reports it above the navigation bar (IME inset minus system-bar inset), and edge-to-edge content
  // extends under that bar, so add the bar back.
  return Platform.OS === 'android' ? keyboardHeight + insets.bottom : keyboardHeight;
}
