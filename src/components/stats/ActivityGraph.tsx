/**
 * GitHub-style activity graph for the last year: one square per day, weeks as columns, shaded by
 * how many working sets were done. Tap a day to see what happened; tap again to open the workout.
 */
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';

import { Card, Row, Text } from '@/components/ui';
import { activityCalendar, startOfDay, type ActivityDay, type ActivitySet, type ActivityWorkout } from '@/domain/activity';
import { useTheme } from '@/theme/AppProviders';

const CELL = 13;
const GAP = 3;
const STEP = CELL + GAP;
const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const LABEL_WIDTH = 28;
/** A month label needs this many columns before the next one, or it is dropped (like GitHub). */
const MIN_LABEL_COLUMNS = 3;

const MONTH_FMT: Intl.DateTimeFormatOptions = { month: 'short' };
const DAY_FMT: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };

export function ActivityGraph({
  workouts,
  sets,
  nowMs,
}: {
  workouts: readonly ActivityWorkout[];
  sets: readonly ActivitySet[];
  nowMs: number;
}) {
  const t = useTheme();
  // The data may have loaded before midnight; move "today" forward whenever the tab is shown.
  const [focusedAt, setFocusedAt] = useState(nowMs);
  useFocusEffect(useCallback(() => setFocusedAt(Date.now()), []));
  const today = startOfDay(Math.max(nowMs, focusedAt));
  const cal = useMemo(() => activityCalendar(workouts, sets, today), [workouts, sets, today]);
  const [selected, setSelected] = useState<ActivityDay | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Primary at increasing opacity; level 0 is an empty square.
  const shades = useMemo(
    () => [t.colors.surfaceAlt, `${t.colors.primary}55`, `${t.colors.primary}88`, `${t.colors.primary}C4`, t.colors.primary],
    [t.colors.surfaceAlt, t.colors.primary],
  );

  const monthLabels = cal.months.filter((m, i) => {
    const next = cal.months[i + 1];
    return !next || next.week - m.week >= MIN_LABEL_COLUMNS;
  });
  const width = cal.weeks.length * STEP - GAP;

  return (
    <Card style={{ gap: t.spacing(3) }}>
      <Row justify="space-between" align="flex-end">
        <View style={{ flexShrink: 1 }}>
          <Text variant="heading">
            {cal.workoutCount} {cal.workoutCount === 1 ? 'workout' : 'workouts'}
          </Text>
          <Text variant="caption" muted>
            in the last year · {cal.activeDays} active {cal.activeDays === 1 ? 'day' : 'days'}
          </Text>
        </View>
        <Legend shades={shades} />
      </Row>

      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: LABEL_WIDTH, paddingTop: 18 }}>
          {WEEKDAY_LABELS.map((l, i) => (
            <View key={i} style={{ height: CELL, marginBottom: i < 6 ? GAP : 0, justifyContent: 'center' }}>
              <Text variant="caption" faint style={{ fontSize: 10, lineHeight: 12 }}>
                {l}
              </Text>
            </View>
          ))}
        </View>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          style={{ flex: 1 }}
        >
          <View style={{ width }}>
            <View style={{ height: 18 }}>
              {monthLabels.map((m) => (
                <Text
                  key={m.monthStart}
                  variant="caption"
                  faint
                  style={{ position: 'absolute', left: m.week * STEP, fontSize: 10, lineHeight: 12 }}
                >
                  {new Date(m.monthStart).toLocaleDateString(undefined, MONTH_FMT)}
                </Text>
              ))}
            </View>
            <Grid weeks={cal.weeks} shades={shades} selected={selected?.date ?? null} onSelect={setSelected} />
          </View>
        </ScrollView>
      </View>

      <DayDetail day={selected} />
    </Card>
  );
}

const Grid = memo(function Grid({
  weeks,
  shades,
  selected,
  onSelect,
}: {
  weeks: ReturnType<typeof activityCalendar>['weeks'];
  shades: string[];
  selected: number | null;
  onSelect: (day: ActivityDay | null) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: GAP }}>
      {weeks.map((w) => (
        <View key={w.weekStart} style={{ gap: GAP }}>
          {w.days.map((d, i) =>
            d ? (
              <Pressable
                key={d.date}
                onPress={() => onSelect(selected === d.date ? null : d)}
                hitSlop={1}
                accessibilityRole="button"
                accessibilityLabel={`${new Date(d.date).toLocaleDateString(undefined, DAY_FMT)}: ${
                  d.workouts.length === 0 ? 'rest day' : `${d.workouts.length} workout${d.workouts.length === 1 ? '' : 's'}`
                }`}
                style={{
                  width: CELL,
                  height: CELL,
                  borderRadius: 3,
                  backgroundColor: shades[d.level],
                  borderWidth: selected === d.date ? 1.5 : 0,
                  borderColor: t.colors.text,
                }}
              />
            ) : (
              <View key={`empty-${i}`} style={{ width: CELL, height: CELL }} />
            ),
          )}
        </View>
      ))}
    </View>
  );
});

function Legend({ shades }: { shades: string[] }) {
  return (
    <Row gap={1} align="center">
      <Text variant="caption" faint style={{ fontSize: 10 }}>
        Less
      </Text>
      {shades.map((c) => (
        <View key={c} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: c }} />
      ))}
      <Text variant="caption" faint style={{ fontSize: 10 }}>
        More
      </Text>
    </Row>
  );
}

function DayDetail({ day }: { day: ActivityDay | null }) {
  const t = useTheme();
  if (!day) {
    return (
      <Text variant="caption" faint>
        Tap a day for details
      </Text>
    );
  }
  const date = new Date(day.date).toLocaleDateString(undefined, DAY_FMT);
  if (day.workouts.length === 0) {
    return (
      <Text variant="caption" muted>
        {date} · Rest day
      </Text>
    );
  }
  return (
    <View style={{ gap: t.spacing(1) }}>
      <Text variant="caption" muted>
        {date} · {day.sets} working {day.sets === 1 ? 'set' : 'sets'}
      </Text>
      {day.workouts.map((w) => (
        <Pressable
          key={w.id}
          onPress={() => router.push(`/history/${w.id}`)}
          accessibilityRole="link"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}
        >
          <Text weight="600" color={t.colors.link} numberOfLines={1} style={{ flexShrink: 1 }}>
            {w.title || 'Workout'}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={t.colors.link} />
        </Pressable>
      ))}
    </View>
  );
}
