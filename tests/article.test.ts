import { describe, expect, it } from 'vitest';
import { articleParts, joinList } from '../src/game/article';
import type { Philosopher } from '../src/types';

const p: Philosopher = {
  id: 'p', name: 'Plato', birthYear: -428, deathYear: -348, birthPlace: 'Athens',
  tradition: null, philosophicalSchools: [], biography: 'Wrote dialogues.',
  majorIdeas: ['Forms', 'The Good'], majorWorks: ['Republic', 'Symposium', 'Phaedo'],
  portraitUrl: null, portraitCredit: null,
};

describe('joinList', () => {
  it('joins naturally', () => {
    expect(joinList(['a'])).toBe('a');
    expect(joinList(['a', 'b'])).toBe('a and b');
    expect(joinList(['a', 'b', 'c'])).toBe('a, b and c');
  });
});

describe('articleParts', () => {
  it('returns five parts in clue order, dates first in parentheses', () => {
    const parts = articleParts(p);
    expect(parts).toHaveLength(5);
    expect(parts[0]).toContain('(428 BCE – 348 BCE)');
    expect(parts[1]).toContain('Athens');
    expect(parts[2]).toContain('Republic, Symposium and Phaedo');
    expect(parts[3]).toContain('Forms and The Good');
    expect(parts[4]).toBe('Wrote dialogues.');
  });
  it('degrades gracefully for unknown data (Laozi-like)', () => {
    const parts = articleParts({ ...p, birthYear: null, deathYear: null, birthPlace: null, majorWorks: [], majorIdeas: [], biography: null });
    expect(parts[0]).toContain('dates unknown');
    expect(parts[1]).toContain('unknown');
    expect(parts[2]).toContain('unknown');
    expect(parts[3]).toContain('unknown');
    expect(parts[4]).toBe('Little is known about their life.');
  });
});
