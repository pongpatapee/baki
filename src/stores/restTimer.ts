/**
 * Rest timer. Ephemeral (Zustand), but stores an absolute end timestamp so the countdown stays
 * correct across backgrounding. A local notification covers the case where the app is in the
 * background when the rest ends; in the foreground we fire a haptic.
 *
 * The "Rest complete" notification clears itself once it has done its job: a few seconds after it
 * fires while the app is open, a few minutes after it fires in the background, as soon as the app
 * comes back to the foreground, and whenever the timer is restarted, skipped or the workout ends.
 */
import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { cancelRestNotification, dismissRestNotification, scheduleRestNotification } from '@/lib/notifications';

/** How long a rest notification stays in the shade if it fired while the app was open. */
const FOREGROUND_NOTIFICATION_LINGER_MS = 5_000;
/**
 * …and if it fired while the app was in the background (only when JS still runs then, as it often
 * does on Android). By this point the reminder is stale.
 */
const BACKGROUND_NOTIFICATION_LINGER_MS = 3 * 60_000;

interface RestTimerState {
  /** Absolute epoch ms when the rest ends; null when no timer runs. */
  endAt: number | null;
  /** Length of the current rest including adjustments, for the progress bar. */
  totalSeconds: number;
  /** workout_exercise the rest belongs to (for display). */
  workoutExerciseId: string | null;
}

export const useRestTimer = create<RestTimerState>(() => ({ endAt: null, totalSeconds: 0, workoutExerciseId: null }));

let generation = 0;
let timeout: ReturnType<typeof setTimeout> | null = null;

// The timer lives in memory, so a fresh launch has none: clear a notification left over from a
// previous run (delivered, or still scheduled by a process that was killed mid-rest).
cancelRestNotification();

// Back in the app: a delivered "Rest complete" notification has nothing more to say.
AppState.addEventListener('change', (state) => {
  if (state === 'active') dismissRestNotification();
});

function clearLocal() {
  if (timeout) clearTimeout(timeout);
  timeout = null;
  generation++;
  cancelRestNotification();
}

function arm(endAt: number) {
  const gen = generation;
  const ms = Math.max(0, endAt - Date.now());
  timeout = setTimeout(() => {
    if (gen !== generation) return;
    // Fired late (JS was suspended in the background): the notification already told the user.
    const late = Date.now() - endAt > 2000;
    timeout = null;
    useRestTimer.setState({ endAt: null, totalSeconds: 0, workoutExerciseId: null });
    const active = AppState.currentState === 'active';
    if (!late) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // The banner and its sound still play; afterwards take the notification out of the shade,
    // counting from when it fired (JS timers can run late in the background).
    const linger = active ? FOREGROUND_NOTIFICATION_LINGER_MS : BACKGROUND_NOTIFICATION_LINGER_MS;
    setTimeout(
      () => {
        if (gen === generation) dismissRestNotification();
      },
      Math.max(0, endAt + linger - Date.now()),
    );
  }, ms);
  scheduleRestNotification(ms / 1000);
}

/** Starts (or restarts) the rest timer. 0 seconds = no timer. */
export function startRestTimer(seconds: number, workoutExerciseId: string | null = null): void {
  clearLocal();
  if (seconds <= 0) {
    useRestTimer.setState({ endAt: null, totalSeconds: 0, workoutExerciseId: null });
    return;
  }
  const endAt = Date.now() + seconds * 1000;
  useRestTimer.setState({ endAt, totalSeconds: seconds, workoutExerciseId });
  arm(endAt);
}

/** Adds (or with a negative value, removes) seconds; ends the timer if it would drop to zero. */
export function adjustRestTimer(deltaSeconds: number): void {
  const { endAt, totalSeconds } = useRestTimer.getState();
  if (endAt == null) return;
  const next = endAt + deltaSeconds * 1000;
  if (next <= Date.now()) {
    skipRestTimer();
    return;
  }
  clearLocal();
  useRestTimer.setState({ endAt: next, totalSeconds: Math.max(1, totalSeconds + deltaSeconds) });
  arm(next);
}

export function skipRestTimer(): void {
  clearLocal();
  useRestTimer.setState({ endAt: null, totalSeconds: 0, workoutExerciseId: null });
}
