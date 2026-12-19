export const MAX_ATTEMPTS = 6;
export const CLUE_COUNT = 5;

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GameState {
  dateKey: string;
  guesses: string[];
  status: GameStatus;
}

export function newGame(dateKey: string): GameState {
  return { dateKey, guesses: [], status: 'playing' };
}

/** Pure: returns the next state; ignores duplicates and guesses after the end. */
export function applyGuess(state: GameState, correctId: string, guessId: string): GameState {
  if (state.status !== 'playing' || state.guesses.includes(guessId)) return state;
  const guesses = [...state.guesses, guessId];
  let status: GameStatus = 'playing';
  if (guessId === correctId) status = 'won';
  else if (guesses.length >= MAX_ATTEMPTS) status = 'lost';
  return { ...state, guesses, status };
}

export function guessCount(state: GameState): number {
  return state.guesses.length;
}

/** One clue per wrong guess, capped at the number of clues. */
export function cluesUnlocked(state: GameState): number {
  const wrong = state.status === 'won' ? state.guesses.length - 1 : state.guesses.length;
  return Math.min(Math.max(wrong, 0), CLUE_COUNT);
}
