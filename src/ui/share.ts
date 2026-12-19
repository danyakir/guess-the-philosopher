import { APP_NAME } from '../config';
import { MAX_ATTEMPTS, guessCount, type GameState } from '../game/game';

/** Spoiler-free result text for sharing. */
export function buildShareText(state: GameState, dateKey: string): string {
  const last = state.guesses.length - 1;
  const squares: string[] = state.guesses.map((_, i) => (state.status === 'won' && i === last ? '🟩' : '🟥'));
  while (squares.length < MAX_ATTEMPTS) squares.push('⬜');
  const score = state.status === 'won' ? `${guessCount(state)}/${MAX_ATTEMPTS}` : `X/${MAX_ATTEMPTS}`;
  return `${APP_NAME} ${dateKey} ${score}\n${squares.join('')}`;
}
