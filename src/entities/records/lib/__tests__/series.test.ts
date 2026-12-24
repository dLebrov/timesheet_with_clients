import { normalizeSeriesSlots, toUtcSeriesDate } from '../series';

describe('record series helpers', () => {
  it('preserves multiple times on the same weekday and removes exact duplicates', () => {
    const result = normalizeSeriesSlots([
      { weekday: 1, time: '09:00', endTime: '10:00' },
      { weekday: 1, time: '18:30' },
      { weekday: 1, time: '09:00', endTime: '10:30' },
    ]);

    expect(result).toEqual([
      { weekday: 1, time: '09:00', endTime: '10:30' },
      { weekday: 1, time: '18:30' },
    ]);
  });

  it('serializes a calendar date at UTC midnight', () => {
    expect(toUtcSeriesDate(2026, 0, 5)).toBe('2026-01-05T00:00:00.000Z');
  });
});
