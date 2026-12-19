import { newGame, type GameState } from './game';

const KEY = 'gtp:game';

function isState(v: unknown): v is GameState {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.dateKey === 'string' &&
    Array.isArray(s.guesses) &&
    s.guesses.every((g) => typeof g === 'string') &&
    (s.status === 'playing' || s.status === 'won' || s.status === 'lost')
  );
}

/** Today's saved game, or a fresh one if missing, stale, or corrupted. */
export function loadGame(storage: Storage, dateKey: string): GameState {
  try {
    const raw = storage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isState(parsed) && parsed.dateKey === dateKey) return parsed;
    }
  } catch {
    /* fall through to a fresh game */
  }
  return newGame(dateKey);
}

export function saveGame(storage: Storage, state: GameState): void {
  try {
    storage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable (private mode / quota): play on without saving */
  }
}
