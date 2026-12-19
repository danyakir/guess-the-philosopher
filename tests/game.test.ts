import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS, applyGuess, cluesUnlocked, guessCount, newGame } from '../src/game/game';

const answer = 'a';
const play = (...ids: string[]) =>
  ids.reduce((s, id) => applyGuess(s, answer, id), newGame('2026-12-19'));

describe('game', () => {
  it('wins on a correct first guess', () => {
    const s = play('a');
    expect(s.status).toBe('won');
    expect(guessCount(s)).toBe(1);
  });
  it('wins on the sixth attempt after five wrong', () => {
    const s = play('b', 'c', 'd', 'e', 'f', 'a');
    expect(s.status).toBe('won');
    expect(guessCount(s)).toBe(MAX_ATTEMPTS);
  });
  it('loses after six wrong with five clues unlocked', () => {
    const s = play('b', 'c', 'd', 'e', 'f', 'g');
    expect(s.status).toBe('lost');
    expect(cluesUnlocked(s)).toBe(5);
  });
  it('ignores duplicate guesses', () => {
    expect(play('b', 'b').guesses).toEqual(['b']);
  });
  it('ignores guesses after the game ended', () => {
    const s = applyGuess(play('a'), answer, 'b');
    expect(s.guesses).toEqual(['a']);
  });
  it('unlocks one clue per wrong guess', () => {
    expect(cluesUnlocked(newGame('x'))).toBe(0);
    expect(cluesUnlocked(play('b'))).toBe(1);
    expect(cluesUnlocked(play('b', 'c'))).toBe(2);
  });
});
