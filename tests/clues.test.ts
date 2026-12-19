import { describe, expect, it } from 'vitest';
import { buildClues, formatYears } from '../src/game/clues';
import type { Philosopher } from '../src/types';

const base: Philosopher = {
  id: 'p', name: 'Plato', birthYear: -428, deathYear: -348, birthPlace: 'Athens',
  tradition: null, philosophicalSchools: [], biography: 'Bio.', majorIdeas: ['Forms'],
  majorWorks: ['Republic'], portraitUrl: null, portraitCredit: null,
};

describe('formatYears', () => {
  it('formats BCE ranges', () => expect(formatYears(-428, -348)).toBe('428 BCE – 348 BCE'));
  it('formats CE ranges', () => expect(formatYears(1596, 1650)).toBe('1596 – 1650'));
  it('formats ranges crossing the eras', () => expect(formatYears(-4, 65)).toBe('4 BCE – 65 CE'));
  it('says Unknown when both are null', () => expect(formatYears(null, null)).toBe('Unknown'));
  it('uses ? for one missing year', () => expect(formatYears(1596, null)).toBe('1596 – ?'));
});

describe('buildClues', () => {
  it('always returns 5 clues in order', () => {
    expect(buildClues(base).map((c) => c.label)).toEqual([
      'Lived', 'Born in', 'Major works', 'Major ideas', 'Biography',
    ]);
  });
  it('shows Unknown for null dates and birthplace (Laozi-like)', () => {
    const c = buildClues({ ...base, birthYear: null, deathYear: null, birthPlace: null });
    expect(c[0]?.value).toBe('Unknown');
    expect(c[1]?.value).toBe('Unknown');
  });
  it('shows Unknown for empty lists and null biography', () => {
    const c = buildClues({ ...base, majorWorks: [], majorIdeas: [], biography: null });
    expect(c[2]?.value).toBe('Unknown');
    expect(c[3]?.value).toBe('Unknown');
    expect(c[4]?.value).toBe('Unknown');
  });
  it('keeps lists as lists', () => {
    expect(buildClues(base)[2]).toMatchObject({ kind: 'list', value: ['Republic'] });
  });
});
