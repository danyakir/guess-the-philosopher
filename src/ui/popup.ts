import { MAX_ATTEMPTS, guessCount, type GameState } from '../game/game';
import { formatYear, formatYears } from '../game/clues';
import type { Passage, Philosopher } from '../types';
import { h } from './dom';
import { buildShareText } from './share';

export interface PopupOptions {
  state: GameState;
  passage: Passage;
  answer: Philosopher;
  msUntilNext: () => number;
  onNextDay: () => void;
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

function sourceLine(passage: Passage): HTMLElement | null {
  const parts = [
    passage.workTitle,
    passage.publicationYear !== null ? formatYear(passage.publicationYear) : null,
    passage.translator ? `trans. ${passage.translator}` : null,
  ].filter((x): x is string => Boolean(x));
  if (parts.length === 0) return null;
  const link = passage.passageSourceUrl
    ? h('a', { href: passage.passageSourceUrl, target: '_blank', rel: 'noopener noreferrer' }, passage.passageSourceName ?? 'Source')
    : null;
  return h('p', { class: 'source' }, parts.join(' · '), link ? ' — ' : null, link);
}

function explanationBlock(passage: Passage): HTMLElement | null {
  if (!passage.explanation) return null;
  const link = passage.explanationSourceUrl
    ? h('a', { href: passage.explanationSourceUrl, target: '_blank', rel: 'noopener noreferrer' }, passage.explanationSourceName ?? 'Source')
    : null;
  return h(
    'div',
    { class: 'explain' },
    h('h3', {}, 'The passage, explained'),
    h('p', {}, passage.explanation),
    link ? h('p', { class: 'source' }, 'Explanation: ', link) : null,
  );
}

export function showResultPopup(opts: PopupOptions): void {
  document.querySelector('dialog.result')?.remove();
  const { state, passage, answer } = opts;
  const won = state.status === 'won';
  const n = guessCount(state);

  const title = won
    ? `You made it in ${n} ${n === 1 ? 'guess' : 'guesses'}!`
    : 'Not this time';
  const sub = won
    ? `It was ${answer.name} (${formatYears(answer.birthYear, answer.deathYear)}).`
    : `The philosopher was ${answer.name} (${formatYears(answer.birthYear, answer.deathYear)}). You used all ${MAX_ATTEMPTS} attempts.`;

  const countdown = h('strong', { class: 'countdown' }, formatCountdown(opts.msUntilNext()));
  const shareBtn = h('button', { type: 'button', class: 'btn btn-primary' }, 'Share result');
  const closeBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, 'Close');

  const dialog = h(
    'dialog',
    { class: 'result' },
    h('div', { class: 'result-inner' },
      h('div', { class: `result-badge ${won ? 'win' : 'loss'}`, 'aria-hidden': 'true' }, won ? '✓' : '✗'),
      h('h2', {}, title),
      h('p', { class: 'result-sub' }, sub),
      sourceLine(passage),
      won ? null : explanationBlock(passage),
      h('p', { class: 'next' }, 'Next passage in ', countdown),
      h('div', { class: 'result-actions' }, shareBtn, closeBtn),
    ),
  );

  const timer = window.setInterval(() => {
    const ms = opts.msUntilNext();
    countdown.textContent = formatCountdown(ms);
    if (ms <= 1000) {
      window.clearInterval(timer);
      opts.onNextDay();
    }
  }, 1000);

  shareBtn.addEventListener('click', async () => {
    const text = `${buildShareText(state, state.dateKey)}\n${location.href.split('#')[0]}`;
    try {
      await navigator.clipboard.writeText(text);
      shareBtn.textContent = 'Copied!';
    } catch {
      shareBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => (shareBtn.textContent = 'Share result'), 1800);
  });
  const close = () => {
    window.clearInterval(timer);
    dialog.close();
    dialog.remove();
  };
  closeBtn.addEventListener('click', close);
  dialog.addEventListener('cancel', () => window.clearInterval(timer));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });

  document.body.append(dialog);
  dialog.showModal();
}
