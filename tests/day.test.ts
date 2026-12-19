import { describe, expect, it } from 'vitest';
import { dayIndex, londonDateKey, msUntilNextLondonMidnight } from '../src/game/day';

describe('londonDateKey', () => {
  it('uses London time, not UTC (BST summer: 23:30 UTC is next London day)', () => {
    expect(londonDateKey(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  });
  it('matches UTC in winter', () => {
    expect(londonDateKey(new Date('2026-01-01T23:30:00Z'))).toBe('2026-01-01');
  });
});

describe('dayIndex', () => {
  const launch = '2026-12-19';
  it('is 0 on launch day', () => {
    expect(dayIndex(new Date('2026-12-19T12:00:00Z'), launch, 35)).toBe(0);
  });
  it('is 1 the next London day', () => {
    expect(dayIndex(new Date('2026-12-20T00:30:00Z'), launch, 35)).toBe(1);
  });
  it('wraps to 0 at count', () => {
    expect(dayIndex(new Date('2027-01-23T12:00:00Z'), launch, 35)).toBe(0);
  });
  it('is always 0 when count is 1', () => {
    expect(dayIndex(new Date('2027-05-05T12:00:00Z'), launch, 1)).toBe(0);
  });
  it('wraps non-negative for dates before launch', () => {
    expect(dayIndex(new Date('2026-12-18T12:00:00Z'), launch, 35)).toBe(34);
  });
  it('steps one day across DST change (spring forward 2027-03-28)', () => {
    const a = dayIndex(new Date('2027-03-27T12:00:00Z'), '2027-03-27', 100);
    const b = dayIndex(new Date('2027-03-28T12:00:00Z'), '2027-03-27', 100);
    const c = dayIndex(new Date('2027-03-29T12:00:00Z'), '2027-03-27', 100);
    expect([a, b, c]).toEqual([0, 1, 2]);
  });
  it('steps one day across DST change (fall back 2026-10-25)', () => {
    const b = dayIndex(new Date('2026-10-25T12:00:00Z'), '2026-10-24', 100);
    const c = dayIndex(new Date('2026-10-26T12:00:00Z'), '2026-10-24', 100);
    expect([b, c]).toEqual([1, 2]);
  });
  it('returns 0 for an empty list instead of NaN', () => {
    expect(dayIndex(new Date('2026-12-19T12:00:00Z'), launch, 0)).toBe(0);
  });
});

describe('msUntilNextLondonMidnight', () => {
  it('is about one hour at 23:00 London (winter)', () => {
    const ms = msUntilNextLondonMidnight(new Date('2026-12-19T23:00:00Z'));
    expect(Math.abs(ms - 3600_000)).toBeLessThan(1000);
  });
  it('is about one hour at 23:00 London (summer)', () => {
    const ms = msUntilNextLondonMidnight(new Date('2026-07-01T22:00:00Z'));
    expect(Math.abs(ms - 3600_000)).toBeLessThan(1000);
  });
});

import { formatDateLabel } from '../src/game/day';
describe('formatDateLabel', () => {
  it('formats with an ordinal suffix', () => {
    expect(formatDateLabel('2026-12-19')).toBe('Dec 19th 2026');
    expect(formatDateLabel('2026-01-01')).toBe('Jan 1st 2026');
    expect(formatDateLabel('2026-03-02')).toBe('Mar 2nd 2026');
    expect(formatDateLabel('2026-03-03')).toBe('Mar 3rd 2026');
    expect(formatDateLabel('2026-03-11')).toBe('Mar 11th 2026');
    expect(formatDateLabel('2026-03-22')).toBe('Mar 22nd 2026');
  });
});
