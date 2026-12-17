/**
 * The exercise/set editor shared by the live workout ("active") and editing a finished workout
 * ("edit"). All edits are written to SQLite immediately; data comes back through live queries.
 */
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, View } from 'react-native';

import { showAlert } from '@/components/dialog';
import { ReorderSheet } from '@/components/ReorderSheet';
import { KeyboardAwareScrollView } from '@/components/keyboard';
import { setTypeColor } from '@/components/SetTypeBadge';
import { Button, Text } from '@/components/ui';
import {
  addExercisesToWorkout,
  addSet,
  removeFromSuperset,
  removeSet,
  removeWorkoutExercise,
  reorderWorkoutExercises,
  replaceWorkoutExercise,
  setSetCompleted,
  supersetWith,
  updateSet,
  updateWorkoutExercise,
} from '@/db/repositories/workouts';
import type { WorkoutSetRow } from '@/db/schema';
import { workoutPrs } from '@/domain/prs';
import { canUsePlateCalculator } from '@/domain/plates';
import { SET_TYPE_LABELS, SET_TYPES, type PrKind } from '@/domain/types';
import { formatRest, REST_PRESETS } from '@/domain/workout';
import { startRestTimer } from '@/stores/restTimer';
import { pickExercises } from '@/stores/exercisePicker';
import { useSettings, useTheme } from '@/theme/AppProviders';

import { ActionSheet, type SheetOption } from './ActionSheet';
import { ExerciseCard } from './ExerciseCard';
import { PrToast, type PrToastItem } from './PrToast';
import { PlateCalculatorSheet } from './PlateCalculatorSheet';
import { type SetValuesPatch } from './SetRow';
import { setsOf, usePriorBests, type WorkoutData } from './useWorkoutData';

const RPE_VALUES = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

/**
 * Live PRs per exercise id, then per set id. An exercise can appear in more than one card; like the
 * stored records, all of its completed sets in the workout count together, in card then set order.
 * `override` replaces one set (a set being checked off, before the write comes back).
 */
function livePrs(
  data: WorkoutData,
  priorBests: ReadonlyMap<string, ReadonlyMap<PrKind, number>>,
  override?: WorkoutSetRow,
): Map<string, Map<string, PrKind[]>> {
  const byExercise = new Map<string, { type: WorkoutData['exercises'][number]['exerciseType']; sets: WorkoutSetRow[] }>();
  for (const e of data.exercises) {
    if (!priorBests.has(e.exerciseId)) continue;
    const entry = byExercise.get(e.exerciseId) ?? { type: e.exerciseType, sets: [] };
    for (const s of setsOf(data, e.id)) entry.sets.push(override && s.id === override.id ? override : s);
    byExercise.set(e.exerciseId, entry);
  }
  const out = new Map<string, Map<string, PrKind[]>>();
  for (const [exerciseId, { type, sets }] of byExercise) {
    const completed = sets.filter((s) => s.completedAt != null).map((s) => ({ ...s, setId: s.id }));
    out.set(exerciseId, workoutPrs(type, priorBests.get(exerciseId)!, completed));
  }
  return out;
}

function reportError(e: unknown) {
  showAlert('Something went wrong', e instanceof Error ? e.message : String(e));
}

export function WorkoutEditor({
  data,
  previousSets,
  mode,
  header,
  footer,
  bottomInset = 0,
}: {
  data: WorkoutData;
  previousSets: Map<string, WorkoutSetRow[]>;
  mode: 'active' | 'edit';
  header?: ReactNode;
  footer?: ReactNode;
  /** Extra scroll padding at the bottom (e.g. the bottom safe area). */
  bottomInset?: number;
}) {
  const t = useTheme();
  const settings = useSettings();
  const workoutId = data.workout?.id ?? null;
  const { exercises } = data;

  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [restFor, setRestFor] = useState<string | null>(null);
  const [supersetFor, setSupersetFor] = useState<string | null>(null);
  const [setOptionsFor, setSetOptionsFor] = useState<string | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);
  // The exercise stays set while the sheet fades out; `session` remounts its content on every open.
  const [plates, setPlates] = useState<{ open: boolean; id: string | null; session: number }>({
    open: false,
    id: null,
    session: 0,
  });

  // ----- live PRs -----
  const priorBests = usePriorBests(
    workoutId,
    data.workout?.startedAt,
    exercises.map((e) => e.exerciseId),
  );
  /** PR kinds per set id, per exercise id. Missing until that exercise's baseline loads. */
  const prsByExercise = useMemo(() => livePrs(data, priorBests), [data, priorBests]);
  const [toast, setToast] = useState<PrToastItem | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  // Refs so the memoized row callbacks stay stable across data refreshes.
  const dataRef = useRef(data);
  const restRef = useRef({ mode, defaultRest: settings.defaultRestSeconds });
  const priorBestsRef = useRef<Map<string, Map<PrKind, number>>>(new Map());
  useLayoutEffect(() => {
    dataRef.current = data;
    restRef.current = { mode, defaultRest: settings.defaultRestSeconds };
    priorBestsRef.current = priorBests;
  }, [data, mode, settings.defaultRestSeconds, priorBests]);

  const supersetColors = useMemo(() => {
    const palette = t.colors.chart.slice(1);
    const map = new Map<string, string>();
    for (const e of exercises) {
      if (e.supersetGroup && !map.has(e.supersetGroup)) {
        map.set(e.supersetGroup, palette[map.size % palette.length]!);
      }
    }
    return map;
  }, [exercises, t.colors.chart]);

  const onToggleComplete = useCallback((set: WorkoutSetRow, completed: boolean, values: SetValuesPatch) => {
    setSetCompleted(set.id, completed, values).catch(reportError);
    if (!completed) return;
    const we = dataRef.current.exercises.find((e) => e.id === set.workoutExerciseId);
    // Announce a PR the moment the set that sets it is checked off (computed from the values being
    // saved, since the database write hasn't come back through the live query yet).
    const kinds =
      we && restRef.current.mode === 'active'
        ? livePrs(dataRef.current, priorBestsRef.current, {
            ...set,
            ...values,
            completedAt: set.completedAt ?? Date.now(),
          })
            .get(we.exerciseId)
            ?.get(set.id)
        : undefined;
    if (we && kinds?.length) {
      setToast({ id: `${set.id}:${Date.now()}`, exerciseName: we.exerciseName, values, kinds });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    if (restRef.current.mode !== 'active') return;
    const seconds = we?.restSeconds ?? restRef.current.defaultRest;
    startRestTimer(seconds, set.workoutExerciseId);
  }, []);

  const onChangeValues = useCallback((setId: string, values: Partial<SetValuesPatch>) => {
    updateSet(setId, values).catch(reportError);
  }, []);

  const onRemoveSet = useCallback((setId: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    removeSet(setId).catch(reportError);
  }, []);

  const onAddSet = useCallback((weId: string) => {
    void Haptics.selectionAsync().catch(() => {});
    addSet(weId).catch(reportError);
  }, []);

  const onChangeNotes = useCallback((weId: string, notes: string | null) => {
    updateWorkoutExercise(weId, { notes }).catch(reportError);
  }, []);

  const onOpenMenu = useCallback((id: string) => setMenuFor(id), []);
  const onOpenRest = useCallback((id: string) => setRestFor(id), []);
  const onOpenSetOptions = useCallback((id: string) => setSetOptionsFor(id), []);
  const onOpenPlates = useCallback((id: string) => {
    // Blur the set inputs first so a weight being typed is committed and shows in the calculator.
    Keyboard.dismiss();
    setPlates((p) => ({ open: true, id, session: p.session + 1 }));
  }, []);

  const addExercises = () => {
    if (!workoutId) return;
    pickExercises({ multiple: true, title: 'Add Exercises' }, (ids) => {
      addExercisesToWorkout(workoutId, ids).catch(reportError);
    });
  };

  // ----- sheets -----

  const menuExercise = exercises.find((e) => e.id === menuFor) ?? null;
  const menuOptions: SheetOption[] = menuExercise
    ? [
        {
          key: 'reorder',
          label: 'Reorder Exercises',
          icon: 'swap-vertical',
          onPress: () => setReorderOpen(true),
        },
        {
          key: 'replace',
          label: 'Replace Exercise',
          icon: 'repeat',
          onPress: () =>
            pickExercises({ multiple: false, title: 'Replace Exercise', excludeIds: [menuExercise.exerciseId] }, (ids) => {
              const id = ids[0];
              if (id) replaceWorkoutExercise(menuExercise.id, id).catch(reportError);
            }),
        },
        ...(exercises.length > 1
          ? [
              {
                key: 'superset',
                label: menuExercise.supersetGroup ? 'Change Superset' : 'Add to Superset',
                icon: 'link' as const,
                onPress: () => setSupersetFor(menuExercise.id),
              },
            ]
          : []),
        ...(menuExercise.supersetGroup
          ? [
              {
                key: 'unsuperset',
                label: 'Remove from Superset',
                icon: 'unlink' as const,
                onPress: () => removeFromSuperset(menuExercise.id).catch(reportError),
              },
            ]
          : []),
        ...(mode === 'active' && canUsePlateCalculator(menuExercise)
          ? [
              {
                key: 'plates',
                label: 'Plate Calculator',
                icon: 'barbell-outline' as const,
                onPress: () => onOpenPlates(menuExercise.id),
              },
            ]
          : []),
        ...(mode === 'active'
          ? [
              {
                key: 'rest',
                label: `Rest Timer (${formatRest(menuExercise.restSeconds ?? settings.defaultRestSeconds)})`,
                icon: 'timer-outline' as const,
                onPress: () => setRestFor(menuExercise.id),
              },
            ]
          : []),
        {
          key: 'remove',
          label: 'Remove Exercise',
          icon: 'trash-outline',
          destructive: true,
          onPress: () =>
            showAlert('Remove exercise?', `${menuExercise.exerciseName} and its sets will be removed.`, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: () => removeWorkoutExercise(menuExercise.id).catch(reportError),
              },
            ]),
        },
      ]
    : [];

  const restExercise = exercises.find((e) => e.id === restFor) ?? null;
  const restOptions: SheetOption[] = restExercise
    ? [
        {
          key: 'default',
          label: `Default (${formatRest(settings.defaultRestSeconds)})`,
          selected: restExercise.restSeconds == null,
          onPress: () => updateWorkoutExercise(restExercise.id, { restSeconds: null }).catch(reportError),
        },
        {
          key: 'off',
          label: 'Off',
          selected: restExercise.restSeconds === 0,
          onPress: () => updateWorkoutExercise(restExercise.id, { restSeconds: 0 }).catch(reportError),
        },
        ...REST_PRESETS.map((s) => ({
          key: String(s),
          label: formatRest(s),
          selected: restExercise.restSeconds === s,
          onPress: () => updateWorkoutExercise(restExercise.id, { restSeconds: s }).catch(reportError),
        })),
      ]
    : [];

  const supersetExercise = exercises.find((e) => e.id === supersetFor) ?? null;
  const supersetOptions: SheetOption[] = supersetExercise
    ? exercises
        .filter((e) => e.id !== supersetExercise.id)
        .map((e) => ({
          key: e.id,
          label: e.exerciseName,
          icon: 'barbell-outline' as const,
          color: e.supersetGroup ? supersetColors.get(e.supersetGroup) : undefined,
          selected: !!e.supersetGroup && e.supersetGroup === supersetExercise.supersetGroup,
          onPress: () => supersetWith(supersetExercise.id, e.id).catch(reportError),
        }))
    : [];

  const optionsSet = setOptionsFor
    ? (exercises.flatMap((e) => setsOf(data, e.id)).find((s) => s.id === setOptionsFor) ?? null)
    : null;
  const setTypeOptions: SheetOption[] = optionsSet
    ? [
        ...SET_TYPES.map((st) => ({
          key: st,
          label: SET_TYPE_LABELS[st],
          color: st === 'normal' ? undefined : setTypeColor(t, st),
          selected: optionsSet.setType === st,
          onPress: () => updateSet(optionsSet.id, { setType: st }).catch(reportError),
        })),
        {
          key: 'remove',
          label: 'Remove Set',
          icon: 'trash-outline' as const,
          destructive: true,
          onPress: () => removeSet(optionsSet.id).catch(reportError),
        },
      ]
    : [];

  const reorderItems = useMemo(
    () =>
      exercises.map((e) => {
        const sets = setsOf(data, e.id).length;
        return {
          id: e.id,
          title: e.exerciseName,
          subtitle: `${sets} ${sets === 1 ? 'set' : 'sets'}${e.supersetGroup ? ' · Superset' : ''}`,
          exerciseId: e.exerciseId,
          color: e.supersetGroup ? supersetColors.get(e.supersetGroup) : null,
        };
      }),
    [exercises, data, supersetColors],
  );
  const onReorder = useCallback(
    (ids: string[]) => {
      if (workoutId) reorderWorkoutExercises(workoutId, ids).catch(reportError);
    },
    [workoutId],
  );
  const openReorder = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setReorderOpen(true);
  }, []);

  const platesExercise = exercises.find((e) => e.id === plates.id) ?? null;

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: t.spacing(3), gap: t.spacing(3), paddingBottom: t.spacing(10) + bottomInset }}
      >
        {header}
        {exercises.map((e) => (
          <ExerciseCard
            key={e.id}
            exercise={e}
            sets={setsOf(data, e.id)}
            previousSets={previousSets.get(e.exerciseId)}
            prs={prsByExercise.get(e.exerciseId)}
            supersetColor={e.supersetGroup ? (supersetColors.get(e.supersetGroup) ?? null) : null}
            mode={mode}
            weightUnit={settings.weightUnit}
            distanceUnit={settings.distanceUnit}
            defaultRestSeconds={settings.defaultRestSeconds}
            onOpenMenu={onOpenMenu}
            onLongPress={exercises.length > 1 ? openReorder : undefined}
            onOpenRest={onOpenRest}
            onOpenPlates={mode === 'active' ? onOpenPlates : undefined}
            onAddSet={onAddSet}
            onChangeNotes={onChangeNotes}
            onOpenSetOptions={onOpenSetOptions}
            onToggleComplete={onToggleComplete}
            onChangeValues={onChangeValues}
            onRemoveSet={onRemoveSet}
          />
        ))}
        {exercises.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: t.spacing(8), gap: t.spacing(2) }}>
            <Ionicons name="barbell-outline" size={40} color={t.colors.textFaint} />
            <Text variant="heading">Get started</Text>
            <Text muted align="center">
              Add an exercise to start your workout
            </Text>
          </View>
        ) : null}
        <Button title="Add Exercises" icon="add" onPress={addExercises} />
        {footer}
      </KeyboardAwareScrollView>
      <PrToast item={toast} onDismiss={dismissToast} />

      <ActionSheet
        visible={!!menuExercise}
        title={menuExercise?.exerciseName}
        options={menuOptions}
        onClose={() => setMenuFor(null)}
      />
      <ActionSheet
        visible={!!restExercise}
        title="Rest Timer"
        subtitle={restExercise?.exerciseName}
        options={restOptions}
        onClose={() => setRestFor(null)}
      />
      <ActionSheet
        visible={!!supersetExercise}
        title="Superset with…"
        subtitle={supersetExercise?.exerciseName}
        options={supersetOptions}
        onClose={() => setSupersetFor(null)}
      />
      <ActionSheet
        visible={!!optionsSet}
        title="Set Type"
        options={setTypeOptions}
        onClose={() => setSetOptionsFor(null)}
      >
        {optionsSet ? (
          <View style={{ paddingHorizontal: t.spacing(5), paddingBottom: t.spacing(2), gap: t.spacing(2) }}>
            <Text variant="label" muted>
              RPE
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing(2) }}>
              {[null, ...RPE_VALUES].map((v) => {
                const active = optionsSet.rpe === v;
                return (
                  <Pressable
                    key={String(v)}
                    onPress={() => updateSet(optionsSet.id, { rpe: v }).catch(reportError)}
                    style={{
                      minWidth: 40,
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      borderRadius: t.radius.pill,
                      alignItems: 'center',
                      backgroundColor: active ? t.colors.primary : t.colors.surfaceAlt,
                    }}
                  >
                    <Text variant="label" color={active ? t.colors.onPrimary : t.colors.text}>
                      {v == null ? '–' : String(v)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ActionSheet>
      <ReorderSheet
        visible={reorderOpen}
        items={reorderItems}
        onReorder={onReorder}
        onClose={() => setReorderOpen(false)}
      />
      <PlateCalculatorSheet
        visible={plates.open && !!platesExercise}
        session={plates.session}
        exercise={platesExercise}
        sets={platesExercise ? setsOf(data, platesExercise.id) : []}
        onClose={() => setPlates((p) => ({ ...p, open: false }))}
      />
    </View>
  );
}
