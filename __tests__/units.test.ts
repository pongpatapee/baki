import {
  displayWeight,
  formatDuration,
  formatDurationLabel,
  joinDuration,
  parseDecimal,
  parseDuration,
  splitDuration,
  unitToKg,
} from '@/domain/units';

describe('units', () => {
  it('round-trips lb through kg', () => {
    expect(displayWeight(unitToKg(225, 'lb'), 'lb')).toBe('225');
  });
  it('formats durations', () => {
    expect(formatDuration(75)).toBe('1:15');
    expect(formatDuration(3725)).toBe('1:02:05');
  });
  it('parses user input', () => {
    expect(parseDuration('1:30')).toBe(90);
    expect(parseDuration('abc')).toBeNull();
    expect(parseDecimal('102,5')).toBe(102.5);
    expect(parseDecimal('')).toBeNull();
  });
});

describe('duration wheel helpers', () => {
  it('splits seconds across the shown units', () => {
    expect(splitDuration(3725, ['h', 'm', 's'])).toEqual({ h: 1, m: 2, s: 5 });
    expect(splitDuration(95, ['m', 's'])).toEqual({ h: 0, m: 1, s: 35 });
    // Seconds below the smallest unit are dropped; the largest unit is capped at its wheel maximum.
    expect(splitDuration(5430, ['h', 'm'])).toEqual({ h: 1, m: 30, s: 0 });
    expect(splitDuration(3725, ['m', 's'])).toEqual({ h: 0, m: 59, s: 5 });
    expect(splitDuration(-5, ['h', 'm', 's'])).toEqual({ h: 0, m: 0, s: 0 });
  });
  it('round-trips through joinDuration', () => {
    expect(joinDuration(splitDuration(3725, ['h', 'm', 's']))).toBe(3725);
    expect(joinDuration({ m: 1, s: 30 })).toBe(90);
  });
  it('formats with explicit units', () => {
    expect(formatDurationLabel(45)).toBe('45s');
    expect(formatDurationLabel(90)).toBe('1m 30s');
    expect(formatDurationLabel(120)).toBe('2m');
    expect(formatDurationLabel(3600)).toBe('1h 0m');
    expect(formatDurationLabel(3725)).toBe('1h 2m 5s');
    expect(formatDurationLabel(null)).toBe('-');
  });
});
