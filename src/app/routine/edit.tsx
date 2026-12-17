import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showAlert } from '@/components/dialog';
import { KeyboardAvoidingRoot, KeyboardAwareScrollView } from '@/components/keyboard';
import { ReorderSheet } from '@/components/ReorderSheet';
import { useActionSheet } from '@/components/routines/ActionSheet';
import { RoutineExerciseEditor } from '@/components/routines/RoutineExerciseEditor';
import { Button, EmptyState, HeaderButton, Loading, TextField } from '@/components/ui';
import { getExercisesByIds } from '@/db/repositories/exercises';
import { detailToDraft, getRoutineDetail, saveRoutine } from '@/db/repositories/routines';
import { newId } from '@/db/ids';
import type { ExerciseRow } from '@/db/schema';
import {
  defaultSets,
  draftsEqual,
  isLinkedWithNext,
  linkWithNext,
  normalizeSupersets,
  removeFromSuperset,
  supersetColorIndex,
  type DraftExercise,
  type RoutineDraft,
} from '@/domain/routineEdit';
import { pickExercises } from '@/stores/exercisePicker';
import { useSettings, useTheme } from '@/theme/AppProviders';

interface Loaded {
  draft: RoutineDraft;
  info: Map<string, ExerciseRow>;
}

export default function RoutineEditScreen() {
  const params = useLocalSearchParams<{ id?: string; folderId?: string }>();
  const routineId = typeof params.id === 'string' && params.id ? params.id : null;
  const folderId = typeof params.folderId === 'string' && params.folderId ? params.folderId : null;
  const [loaded, setLoaded] = useState<Loaded | 'missing' | null>(() =>
    routineId ? null : { draft: { id: newId(), folderId, name: '', notes: null, exercises: [] }, info: new Map() },
  );

  useEffect(() => {
    if (!routineId) return;
    let cancelled = false;
    void getRoutineDetail(routineId).then((detail) => {
      if (cancelled) return;
      setLoaded(
        detail
          ? { draft: detailToDraft(detail), info: new Map(detail.exercises.map((e) => [e.exerciseId, e.exercise])) }
          : 'missing',
      );
    });
    return () => {
      cancelled = true;
    };
  }, [routineId]);

  if (loaded === 'missing') {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen
          options={{
            title: 'Edit Routine',
            headerLeft: () => <HeaderButton title="Close" onPress={() => router.back()} />,
          }}
        />
        <EmptyState icon="alert-circle-outline" title="Routine not found" message="It may have been deleted." />
      </View>
    );
  }
  if (!loaded) return <Loading />;
  return <RoutineEditor key={loaded.draft.id} isNew={!routineId} initial={loaded.draft} initialInfo={loaded.info} />;
}

function RoutineEditor({
  isNew,
  initial,
  initialInfo,
}: {
  isNew: boolean;
  initial: RoutineDraft;
  initialInfo: Map<string, ExerciseRow>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const sheet = useActionSheet();

  const [draft, setDraft] = useState<RoutineDraft>(initial);
  const [exerciseInfo, setExerciseInfo] = useState<Map<string, ExerciseRow>>(initialInfo);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);

  const dirty = !draftsEqual(draft, initial);
  usePreventRemove(dirty && !finished, ({ repeat }) => {
    showAlert('Discard changes?', 'You have unsaved changes to this routine.', [
      { text: 'Keep Editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: repeat },
    ]);
  });
  useEffect(() => {
    if (finished) router.back();
  }, [finished]);

  // ---------- Mutations (stable callbacks so exercise cards can be memoized) ----------

  const updateExercises = useCallback((fn: (list: DraftExercise[]) => DraftExercise[]) => {
    setDraft((d) => ({ ...d, exercises: fn(d.exercises) }));
  }, []);

  const onChange = useCallback(
    (id: string, fn: (e: DraftExercise) => DraftExercise) =>
      updateExercises((list) => list.map((e) => (e.id === id ? fn(e) : e))),
    [updateExercises],
  );
  const onOpenReorder = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setReorderOpen(true);
  }, []);
  const onReorder = useCallback(
    (ids: string[]) =>
      updateExercises((list) => {
        const byId = new Map(list.map((e) => [e.id, e]));
        const moved = ids.flatMap((id) => byId.get(id) ?? []);
        // Keep anything the drag didn't know about (shouldn't happen) at the end.
        const rest = list.filter((e) => !ids.includes(e.id));
        return normalizeSupersets([...moved, ...rest], newId);
      }),
    [updateExercises],
  );
  const onLinkNext = useCallback(
    (index: number) => updateExercises((list) => linkWithNext(list, index, newId)),
    [updateExercises],
  );
  const onUnlink = useCallback(
    (index: number) => updateExercises((list) => removeFromSuperset(list, index, newId)),
    [updateExercises],
  );
  const onRemove = useCallback(
    (index: number) => updateExercises((list) => normalizeSupersets(list.filter((_, i) => i !== index), newId)),
    [updateExercises],
  );

  const rememberExercises = useCallback((rows: ExerciseRow[]) => {
    setExerciseInfo((m) => {
      const next = new Map(m);
      for (const r of rows) next.set(r.id, r);
      return next;
    });
  }, []);

  const onReplace = useCallback(
    (index: number) => {
      pickExercises({ title: 'Replace Exercise' }, ([id]) => {
        if (!id) return;
        void getExercisesByIds([id]).then((rows) => {
          rememberExercises(rows);
          updateExercises((list) => list.map((e, i) => (i === index ? { ...e, exerciseId: id } : e)));
        });
      });
    },
    [rememberExercises, updateExercises],
  );

  const addExercises = () => {
    pickExercises({ multiple: true, title: 'Add Exercises' }, (ids) => {
      void getExercisesByIds(ids).then((rows) => {
        rememberExercises(rows);
        const byId = new Map(rows.map((r) => [r.id, r]));
        const added: DraftExercise[] = ids.flatMap((exerciseId) => {
          const ex = byId.get(exerciseId);
          if (!ex) return [];
          return [
            {
              id: newId(),
              exerciseId,
              supersetGroup: null,
              restSeconds: null,
              notes: null,
              sets: defaultSets(newId, ex.exerciseType),
            },
          ];
        });
        updateExercises((list) => [...list, ...added]);
      });
    });
  };

  const save = async () => {
    if (!draft.name.trim()) {
      setNameError('Give your routine a name.');
      return;
    }
    setSaving(true);
    try {
      await saveRoutine({ ...draft, exercises: normalizeSupersets(draft.exercises, newId) });
      setFinished(true);
    } catch (e) {
      showAlert('Could not save routine', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const colors = useMemo(() => supersetColorIndex(draft.exercises), [draft.exercises]);
  const reorderItems = useMemo(
    () =>
      draft.exercises.map((e) => {
        const info = exerciseInfo.get(e.exerciseId);
        return {
          id: e.id,
          title: info?.name ?? 'Unknown exercise',
          subtitle: `${e.sets.length} ${e.sets.length === 1 ? 'set' : 'sets'}${e.supersetGroup != null ? ' · Superset' : ''}`,
          exerciseId: e.exerciseId,
          color: e.supersetGroup != null ? t.colors.chart[(colors.get(e.supersetGroup) ?? 0) % t.colors.chart.length] : null,
        };
      }),
    [draft.exercises, exerciseInfo, colors, t.colors.chart],
  );

  const header = (
    <Stack.Screen
      options={{
        title: isNew ? 'New Routine' : 'Edit Routine',
        headerLeft: () => <HeaderButton title="Cancel" onPress={() => router.back()} />,
        headerRight: () => <HeaderButton title="Save" variant="primary" onPress={save} loading={saving} />,
      }}
    />
  );

  const list = draft.exercises;
  return (
    <KeyboardAvoidingRoot style={{ backgroundColor: t.colors.background }}>
      {header}
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: t.spacing(4), paddingBottom: insets.bottom + t.spacing(12), gap: t.spacing(3) }}
      >
        <TextField
          value={draft.name}
          onChangeText={(name) => {
            setNameError(null);
            setDraft((d) => ({ ...d, name }));
          }}
          placeholder="Routine title"
          autoFocus={isNew}
          autoCapitalize="words"
          returnKeyType="done"
          error={nameError}
          style={{ fontSize: t.font.size.xl, fontWeight: t.font.weight.semibold }}
        />
        <TextField
          value={draft.notes ?? ''}
          onChangeText={(notes) => setDraft((d) => ({ ...d, notes }))}
          placeholder="Notes (optional)"
          multiline
          style={{ minHeight: 44, textAlignVertical: 'top' }}
        />

        {list.length === 0 ? (
          <EmptyState
            icon="barbell-outline"
            title="No exercises yet"
            message="Add exercises to build your routine."
          />
        ) : (
          <View>
            {list.map((item, index) => {
              const group = item.supersetGroup;
              const color = group != null ? t.colors.chart[(colors.get(group) ?? 0) % t.colors.chart.length]! : null;
              const linked = isLinkedWithNext(list, index);
              return (
                <View key={item.id}>
                  <RoutineExerciseEditor
                    item={item}
                    exercise={exerciseInfo.get(item.exerciseId)}
                    index={index}
                    count={list.length}
                    supersetColor={color}
                    linkedWithNext={linked}
                    weightUnit={settings.weightUnit}
                    distanceUnit={settings.distanceUnit}
                    defaultRestSeconds={settings.defaultRestSeconds}
                    newId={newId}
                    showSheet={sheet.show}
                    onChange={onChange}
                    onOpenReorder={onOpenReorder}
                    onLinkNext={onLinkNext}
                    onUnlink={onUnlink}
                    onReplace={onReplace}
                    onRemove={onRemove}
                  />
                  {index < list.length - 1 ? (
                    linked ? (
                      <View style={{ alignItems: 'center', height: t.spacing(5), justifyContent: 'center' }}>
                        <View style={{ position: 'absolute', top: 0, bottom: 0, width: 4, left: 0, backgroundColor: color ?? undefined }} />
                        <Ionicons name="link" size={16} color={color ?? t.colors.textMuted} />
                      </View>
                    ) : (
                      <View style={{ height: t.spacing(3) }} />
                    )
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        <Button title="Add Exercises" icon="add" size="lg" onPress={addExercises} />
      </KeyboardAwareScrollView>
      {sheet.element}
      <ReorderSheet
        visible={reorderOpen}
        items={reorderItems}
        onReorder={onReorder}
        onClose={() => setReorderOpen(false)}
      />
    </KeyboardAvoidingRoot>
  );
}
