import { describe, expect, it } from 'vitest';
import { buildShareText } from '../src/ui/share';
import type { GameState } from '../src/game/game';

describe('buildShareText', () => {
  it('shows score and squares for a win in 3', () => {
    const s: GameState = { dateKey: '2026-12-19', guesses: ['x', 'y', 'a'], status: 'won' };
    const t = buildShareText(s, '2026-12-19');
    expect(t).toContain('3/6');
    expect(t).toContain('🟥🟥🟩⬜⬜⬜');
  });
  it('shows X/6 for a loss', () => {
    const s: GameState = { dateKey: '2026-12-19', guesses: ['1', '2', '3', '4', '5', '6'], status: 'lost' };
    const t = buildShareText(s, '2026-12-19');
    expect(t).toContain('X/6');
    expect(t).toContain('🟥🟥🟥🟥🟥🟥');
  });
});
