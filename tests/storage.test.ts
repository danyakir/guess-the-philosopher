import { describe, expect, it } from 'vitest';
import { loadGame, saveGame } from '../src/game/storage';
import type { GameState } from '../src/game/game';

function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: () => null,
    get length() { return m.size; },
  };
}

describe('storage', () => {
  const saved: GameState = { dateKey: '2026-12-19', guesses: ['a', 'b'], status: 'playing' };
  it('round-trips a valid save for the same day', () => {
    const s = fakeStorage();
    saveGame(s, saved);
    expect(loadGame(s, '2026-12-19')).toEqual(saved);
  });
  it('returns a fresh game when nothing is saved', () => {
    expect(loadGame(fakeStorage(), '2026-12-19')).toEqual({ dateKey: '2026-12-19', guesses: [], status: 'playing' });
  });
  it('discards a save from another day', () => {
    const s = fakeStorage();
    saveGame(s, saved);
    expect(loadGame(s, '2026-12-20').guesses).toEqual([]);
  });
  it('discards corrupted JSON and wrong shapes', () => {
    const s = fakeStorage();
    s.setItem('gtp:game', '{not json');
    expect(loadGame(s, '2026-12-19').guesses).toEqual([]);
    s.setItem('gtp:game', JSON.stringify({ dateKey: '2026-12-19', guesses: 'x', status: 'playing' }));
    expect(loadGame(s, '2026-12-19').guesses).toEqual([]);
  });
});
