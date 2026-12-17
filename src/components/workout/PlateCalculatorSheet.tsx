/**
 * Plate calculator for one exercise of the live workout (like Hevy's): barbells, Smith machines
 * and plate-loaded machines. Opens on the set about to be lifted, shows how to load it, lets the
 * user try other weights and write the loadable weight back to the set. Per exercise, settings
 * remember the bar/sled weight, whether it's loaded on one or both sides, and whether the card
 * shows the Plates button.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';

import { showAlert } from '@/components/dialog';
import { setTypeColor, workingSetNumbers } from '@/components/SetTypeBadge';
import { PlateVisual, plateColor } from '@/components/stats/PlateVisual';
import { Button, Chip, Divider, Row, Segmented, Text, TextField } from '@/components/ui';
import { setSetting } from '@/db/repositories/settings';
import { updateSet, type WorkoutExerciseWithInfo } from '@/db/repositories/workouts';
import type { WorkoutSetRow } from '@/db/schema';
import {
  barWeightForExercise,
  calculatePlates,
  defaultBaseWeight,
  defaultPlateSetIndex,
  exerciseBarWeightKg,
  exercisePlateOptions,
  resolvePlateLoading,
  resolvePlateSetup,
  withExerciseBarWeight,
  withExercisePlateOptions,
  type ExercisePlateOptions,
} from '@/domain/plates';
import { setLabel } from '@/domain/routineEdit';
import { displayWeight, parseDecimal, trimNumber, unitToKg } from '@/domain/units';
import { useSettings, useTheme } from '@/theme/AppProviders';

import { ActionSheet } from './ActionSheet';

const BAR_PRESETS = { kg: [20, 15, 10, 25], lb: [45, 35, 25, 55] } as const;
const MAX_WEIGHT = 10_000;
const MAX_BAR = 1000;

function reportError(e: unknown) {
  showAlert('Something went wrong', e instanceof Error ? e.message : String(e));
}

export function PlateCalculatorSheet({
  visible,
  session,
  exercise,
  sets,
  onClose,
}: {
  visible: boolean;
  /** Changes on every open, so the content starts fresh without remounting the Modal. */
  session: number;
  /** Kept while the sheet fades out so its content doesn't collapse. */
  exercise: WorkoutExerciseWithInfo | null;
  sets: WorkoutSetRow[];
  onClose: () => void;
}) {
  return (
    <ActionSheet visible={visible} title="Plate Calculator" subtitle={exercise?.exerciseName} onClose={onClose} avoidKeyboard>
      {exercise ? <PlateCalculatorBody key={session} visible={visible} exercise={exercise} sets={sets} /> : null}
    </ActionSheet>
  );
}

function PlateCalculatorBody({
  visible,
  exercise,
  sets,
}: {
  visible: boolean;
  exercise: WorkoutExerciseWithInfo;
  sets: WorkoutSetRow[];
}) {
  const t = useTheme();
  const s = useSettings();
  const unit = s.weightUnit;
  const setup = useMemo(
    () => resolvePlateSetup(s.barWeightKg, s.availablePlatesKg, unit),
    [s.barWeightKg, s.availablePlatesKg, unit],
  );
  const options = exercisePlateOptions(s.exercisePlateOptions, exercise.exerciseId);
  const loading = resolvePlateLoading(
    { equipment: exercise.equipment, exerciseType: exercise.exerciseType, name: exercise.exerciseName },
    options,
  );
  const isBar = loading.base === 'bar';
  const defaultBar = defaultBaseWeight(setup, loading.base);
  const overrideKg = exerciseBarWeightKg(s.exerciseBarWeightsKg, exercise.exerciseId);
  const savedBar = barWeightForExercise(setup, overrideKg, unit, loading.base);

  // The set is chosen once when the sheet opens; if it disappears, fall back to the default again.
  const [selectedId, setSelectedId] = useState<string | null>(() => sets[defaultPlateSetIndex(sets)]?.id ?? null);
  // A typed weight belongs to one set; otherwise the field follows the selected set's stored weight
  // (so a late commit from the set row shows up).
  const [draftState, setDraftState] = useState<{ setId: string | null; text: string } | null>(null);
  const [customBar, setCustomBarState] = useState<string | null>(null);
  // Mirrors `customBar` synchronously: the field's end-editing event can fire after a preset was
  // tapped (or Custom toggled off) in the same gesture, and must not save the stale text then.
  const customBarRef = useRef<string | null>(null);
  const setCustomBar = (v: string | null) => {
    customBarRef.current = v;
    setCustomBarState(v);
  };

  // While a custom bar is being typed, calculate with it right away; it is saved on end-editing.
  const typedBar = customBar != null ? parseDecimal(customBar) : null;
  const bar = typedBar != null && typedBar >= 0 && typedBar <= MAX_BAR ? typedBar : savedBar;

  const numbers = useMemo(() => workingSetNumbers(sets), [sets]);
  const found = sets.findIndex((x) => x.id === selectedId);
  const selIndex = found >= 0 ? found : defaultPlateSetIndex(sets);
  const selected = sets[selIndex] ?? null;
  const selectedLabel = selected ? setLabel(selected.setType, numbers[selIndex] ?? null) : '';

  const draft = draftState && draftState.setId === (selected?.id ?? null) ? draftState.text : null;
  const setDraft = (text: string | null) => setDraftState(text == null ? null : { setId: selected?.id ?? null, text });
  const storedText = selected?.weightKg != null ? displayWeight(selected.weightKg, unit) : '';
  const text = draft ?? storedText;
  const target = parseDecimal(text);
  const validTarget = target != null && target >= 0 && target <= MAX_WEIGHT ? target : null;
  const result = useMemo(
    () => (validTarget != null ? calculatePlates(validTarget, bar, setup.plates, loading.sides) : null),
    [validTarget, bar, setup.plates, loading.sides],
  );

  const step = unit === 'kg' ? 2.5 : 5;
  const bump = (d: number) => setDraft(trimNumber(Math.min(MAX_WEIGHT, Math.max(0, (validTarget ?? bar) + d)), 2));

  const selectSet = (id: string) => {
    setSelectedId(id);
    setDraft(null);
  };

  // Write the weight that is actually on the bar (the closest loadable one) to the set.
  const achieved = result && !result.belowBar ? result.achieved : null;
  const applyKg = achieved != null ? unitToKg(achieved, unit) : null;
  const canApply = selected != null && applyKg != null && displayWeight(applyKg, unit) !== storedText;
  const apply = () => {
    if (!selected || achieved == null || applyKg == null) return;
    setDraft(trimNumber(achieved, 2));
    updateSet(selected.id, { weightKg: applyKg }).catch(reportError);
  };

  const saveBar = (value: number) => {
    const sameAsDefault = Math.abs(value - defaultBar) < 1e-6;
    const next = withExerciseBarWeight(s.exerciseBarWeightsKg, exercise.exerciseId, sameAsDefault ? null : unitToKg(value, unit));
    setSetting('exerciseBarWeightsKg', next).catch(reportError);
  };

  const saveOptions = (patch: Partial<Record<keyof ExercisePlateOptions, unknown>>) => {
    const next = withExercisePlateOptions(s.exercisePlateOptions, exercise.exerciseId, patch);
    setSetting('exercisePlateOptions', next).catch(reportError);
  };

  const commitCustomBar = () => {
    const pending = customBarRef.current;
    if (pending == null) return;
    const v = parseDecimal(pending);
    setCustomBar(null);
    if (v == null || v < 0 || v > MAX_BAR) return;
    saveBar(v);
  };

  // Closing the sheet doesn't always end editing (Android's Back hides the keyboard without
  // blurring), so a custom bar still being typed is saved when the sheet hides or unmounts.
  const commitRef = useRef(commitCustomBar);
  useLayoutEffect(() => {
    commitRef.current = commitCustomBar;
  });
  useEffect(() => {
    if (!visible) commitRef.current();
  }, [visible]);
  useEffect(() => () => commitRef.current(), []);

  const presets = useMemo(() => {
    const list = isBar ? [defaultBar, ...BAR_PRESETS[unit], 0, savedBar] : [0, ...BAR_PRESETS[unit], savedBar];
    const out: number[] = [];
    for (const v of list) if (!out.some((x) => Math.abs(x - v) < 1e-6)) out.push(v);
    return out;
  }, [isBar, defaultBar, unit, savedBar]);

  return (
    <View style={{ paddingHorizontal: t.spacing(4), paddingBottom: t.spacing(2), gap: t.spacing(3) }}>
      {sets.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Row gap={2}>
            {sets.map((set, i) => {
              const label = setLabel(set.setType, numbers[i] ?? null);
              const weight = set.weightKg != null ? ` · ${displayWeight(set.weightKg, unit)}` : '';
              return (
                <Chip
                  key={set.id}
                  label={`${label}${weight}`}
                  selected={i === selIndex}
                  color={set.setType === 'normal' ? undefined : setTypeColor(t, set.setType)}
                  icon={set.completedAt != null ? 'checkmark' : undefined}
                  onPress={() => selectSet(set.id)}
                />
              );
            })}
          </Row>
        </ScrollView>
      ) : null}

      <TextField
        label={selected ? `Set ${selectedLabel} weight (${unit})` : `Weight (${unit})`}
          containerStyle={{ flex: 1 }}
          value={text}
          onChangeText={setDraft}
          keyboardType="decimal-pad"
          returnKeyType="done"
          placeholder={trimNumber(bar, 2)}
          selectTextOnFocus
          accessibilityLabel="Target weight"
          style={{ fontSize: 22, fontWeight: '700', textAlign: 'center', paddingVertical: t.spacing(2) }}
      />
      <Row gap={2} justify="center">
        {[-2, -1, 1, 2].map((m) => (
          <Chip key={m} label={`${m > 0 ? '+' : '−'}${trimNumber(Math.abs(m * step), 2)}`} onPress={() => bump(m * step)} />
        ))}
      </Row>

      <View style={{ gap: t.spacing(2) }}>
        <Text variant="label" muted>
          {isBar ? 'Bar' : 'Sled / bar'} weight for this exercise ({unit})
        </Text>
        <Row wrap gap={2}>
          {presets.map((v) => (
            <Chip
              key={v}
              label={v === 0 ? 'None' : trimNumber(v, 2)}
              selected={customBar == null && Math.abs(v - savedBar) < 1e-6}
              onPress={() => {
                setCustomBar(null);
                saveBar(v);
              }}
            />
          ))}
          <Chip
            label="Custom"
            icon="create-outline"
            selected={customBar != null}
            onPress={() => setCustomBar(customBar == null ? trimNumber(savedBar, 2) : null)}
          />
        </Row>
        {customBar != null ? (
          <TextField
            value={customBar}
            onChangeText={setCustomBar}
            onEndEditing={commitCustomBar}
            keyboardType="decimal-pad"
            returnKeyType="done"
            placeholder={`${isBar ? 'Bar' : 'Sled'} weight (${unit})`}
            accessibilityLabel="Custom bar weight"
            autoFocus
            selectTextOnFocus
          />
        ) : null}
        <Text variant="caption" faint>
          {overrideKg != null
            ? ''
            : isBar
              ? `Using your default bar (${trimNumber(setup.bar, 2)} ${unit}). `
              : 'Counting plates only. Pick a sled weight if you include it when logging. '}
          Plates come from Settings.
        </Text>
      </View>
      {result == null ? (
        <Text muted align="center">
          {text.trim() ? 'Enter a valid weight.' : 'Enter a weight to see the plates.'}
        </Text>
      ) : result.belowBar ? (
        <Text muted align="center">
          That&apos;s lighter than the {isBar ? 'bar' : 'starting weight'} ({trimNumber(bar, 2)} {unit}).
        </Text>
      ) : (
        <View style={{ gap: t.spacing(2) }}>
          <PlateVisual plates={result.perSideList} available={setup.plates} />
          {result.perSide.length === 0 ? (
            <Text muted align="center">
              {isBar && bar > 0 ? 'Just the empty bar.' : 'No plates needed.'}
            </Text>
          ) : (
            <View>
              <Text variant="label" muted>
                {loading.sides === 2 ? 'Per side' : 'On the one loaded side'}
              </Text>
              {result.perSide.map((p, i) => (
                <View key={p.plate}>
                  {i > 0 ? <Divider /> : null}
                  <Row justify="space-between" style={{ paddingVertical: t.spacing(1.5) }}>
                    <Row gap={2}>
                      <View
                        style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: plateColor(t, p.plate, setup.plates) }}
                      />
                      <Text weight="600">
                        {trimNumber(p.plate, 2)} {unit}
                      </Text>
                    </Row>
                    <Text muted>× {p.count}</Text>
                  </Row>
                </View>
              ))}
            </View>
          )}
          <Divider />
          <Row justify="space-between">
            <Text muted>Total</Text>
            <Text weight="700">
              {trimNumber(result.achieved, 2)} {unit}
            </Text>
          </Row>
          {result.remainder > 1e-9 ? (
            <Text variant="label" color={t.colors.warning}>
              {trimNumber(result.remainder, 2)} {unit} short of {trimNumber(validTarget ?? 0, 2)} {unit}. That&apos;s the
              closest your plates allow.
            </Text>
          ) : null}
        </View>
      )}

      {canApply ? (
        <Button
          title={`Use ${trimNumber(achieved ?? 0, 2)} ${unit} for set ${selectedLabel}`}
          icon="checkmark"
          onPress={apply}
        />
      ) : null}

      <Divider />
      <View style={{ gap: t.spacing(3) }}>
        <Text variant="label" muted>
          Loaded on
        </Text>
        <Segmented<'2' | '1'>
          options={[
            { value: '2', label: 'Both sides' },
            { value: '1', label: 'One side' },
          ]}
          value={loading.sides === 1 ? '1' : '2'}
          onChange={(v) => saveOptions({ sides: v === '1' ? 1 : 2 })}
        />
        <Row justify="space-between">
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight="500">Plates button on this exercise</Text>
            <Text variant="caption" muted>
              Otherwise open it from the exercise&apos;s ⋯ menu
            </Text>
          </View>
          <Switch
            value={loading.enabled}
            onValueChange={(v) => saveOptions({ enabled: v })}
            trackColor={{ true: t.colors.primary, false: t.colors.surfaceAlt }}
            thumbColor={t.colors.onPrimary}
            ios_backgroundColor={t.colors.surfaceAlt}
            accessibilityLabel="Show the Plates button on this exercise"
          />
        </Row>
      </View>
    </View>
  );
}
