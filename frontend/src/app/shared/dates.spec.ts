import { dateKey, fromKey, longDay, mondayOf, weeklyDates } from './dates';

describe('dates', () => {
  it('round-trips a day through the URL key at local noon', () => {
    const d = fromKey('2026-12-21');
    expect(dateKey(d)).toBe('2026-12-21');
    expect(d.getHours()).toBe(12);
    // Noon keeps the day when converted to UTC, whatever the time zone.
    expect(d.toISOString().slice(0, 10)).toBe('2026-12-21');
  });

  it('falls back to today for a broken key', () => {
    expect(dateKey(fromKey('not-a-date'))).toBe(dateKey(new Date()));
  });

  it('formats a day the way it is read out', () => {
    expect(longDay(fromKey('2026-12-21'))).toBe('Monday 21 December');
  });

  it('finds the Monday of a week, also from a Sunday', () => {
    expect(dateKey(mondayOf(fromKey('2026-12-27')))).toBe('2026-12-21');
  });

  it('books the chosen weekdays of the following weeks, not the current one', () => {
    const dates = weeklyDates([3, 1, 3], 2, fromKey('2026-12-23')).map(dateKey);
    expect(dates).toEqual(['2026-12-28', '2026-12-30', '2027-01-04', '2027-01-06']);
  });
});
