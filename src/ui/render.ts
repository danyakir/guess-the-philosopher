import { APP_NAME } from '../config';
import { formatDateLabel } from '../game/day';
import { MAX_ATTEMPTS, cluesUnlocked, type GameState } from '../game/game';
import { formatYears } from '../game/clues';
import { articleParts } from '../game/article';
import type { Passage, Philosopher } from '../types';
import { createCombobox } from './dropdown';
import { h, initials } from './dom';

export interface AppContext {
  philosophers: Philosopher[];
  passage: Passage;
  answer: Philosopher;
  dayNumber: number;
  dateKey: string;
  state: GameState;
  /** How many clues were already on screen before this render (so only new ones fade in). */
  previousUnlocked: number;
  onGuess(id: string): void;
  onShowResult(): void;
}

function header(dateKey: string, dayNumber: number): HTMLElement {
  return h(
    'header',
    { class: 'topbar' },
    h('h1', {}, APP_NAME),
    h('p', { class: 'kicker' }, `Daily / ${formatDateLabel(dateKey)} / #${dayNumber}`),
  );
}

/** Landing screen shown before today's first guess. */
export function renderStart(root: HTMLElement, dateKey: string, onPlay: () => void): void {
  const play = h('button', { type: 'button', class: 'btn btn-light' }, 'Play');
  play.addEventListener('click', onPlay);
  root.replaceChildren(
    h(
      'main',
      { class: 'start' },
      h('h1', { class: 'hero' }, APP_NAME),
      h('p', { class: 'tagline' }, 'Read the passage. Name the mind behind it.'),
      h('p', { class: 'kicker' }, `Daily / ${formatDateLabel(dateKey)}`),
      play,
      h('p', { class: 'small' }, 'Six guesses. A new passage every day.'),
    ),
  );
  play.focus();
}

function attempts(state: GameState): HTMLElement {
  const boxes = Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
    const used = i < state.guesses.length;
    const right = used && state.status === 'won' && i === state.guesses.length - 1;
    return h('span', { class: `box ${right ? 'right' : used ? 'wrong' : ''}` });
  });
  const left = MAX_ATTEMPTS - state.guesses.length;
  return h(
    'div',
    { class: 'attempts', role: 'img', 'aria-label': `${left} guesses left` },
    ...boxes,
    h('span', { class: 'attempts-text' }, state.status === 'playing' ? `${left} guesses left` : ''),
  );
}

/** Wikipedia-style article that grows one sentence per clue. */
function article(answer: Philosopher, unlocked: number, previous: number, over: boolean): HTMLElement | null {
  if (unlocked === 0) return null;
  const parts = articleParts(answer);
  const subject = over ? answer.name : 'The mystery philosopher';
  const lead = h('p', {}, h('b', {}, subject), ' ', h('span', { class: fade(0, previous, over) }, parts[0]));
  for (let i = 1; i < Math.min(unlocked, 4); i++) {
    lead.append(' ', h('span', { class: fade(i, previous, over) }, parts[i] ?? ''));
  }
  const nodes: Node[] = [lead];
  if (unlocked >= 5) nodes.push(h('p', { class: fade(4, previous, over) }, parts[4] ?? ''));
  return h('section', { class: 'article', 'aria-live': 'polite' }, h('h2', {}, over ? answer.name : 'Mystery philosopher'), ...nodes);
}

function fade(i: number, previous: number, over: boolean): string {
  return !over && i >= previous ? 'fade' : '';
}

function portrait(p: Philosopher): HTMLElement {
  const fallback = h('div', { class: 'portrait-fallback' }, initials(p.name));
  if (!p.portraitUrl) return fallback;
  const img = h('img', { src: p.portraitUrl, alt: `Portrait of ${p.name}`, class: 'portrait' });
  img.addEventListener('error', () => img.replaceWith(fallback));
  return img;
}

/** Wikipedia-style reveal: portrait on top, name beside birth–death. */
export function renderReveal(p: Philosopher): HTMLElement {
  const credit =
    p.portraitUrl && p.portraitCredit
      ? h('a', { href: p.portraitCredit, target: '_blank', rel: 'noopener noreferrer', class: 'credit' }, 'Image: Wikipedia')
      : null;
  return h(
    'section',
    { class: 'reveal fade' },
    portrait(p),
    h(
      'div',
      { class: 'reveal-caption' },
      h('h2', {}, p.name),
      h('span', { class: 'lifespan' }, `(${formatYears(p.birthYear, p.deathYear)})`),
    ),
    credit,
    h('button', { type: 'button', class: 'btn btn-outline', id: 'show-result' }, 'See result'),
  );
}

export function renderApp(root: HTMLElement, ctx: AppContext): HTMLElement | null {
  const { state, answer, passage } = ctx;
  const over = state.status !== 'playing';
  const unlocked = over ? 5 : cluesUnlocked(state);

  const nodes: Node[] = [header(ctx.dateKey, ctx.dayNumber)];
  let reveal: HTMLElement | null = null;
  if (over) {
    reveal = renderReveal(answer);
    nodes.push(reveal);
  }
  nodes.push(
    h('section', { class: 'passage-block' }, h('blockquote', { class: 'passage' }, passage.text), attempts(state)),
  );
  if (!over) {
    const options = ctx.philosophers
      .filter((p) => !state.guesses.includes(p.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    nodes.push(createCombobox(options, ctx.onGuess).el);
  }
  if (state.guesses.length > 0) {
    nodes.push(
      h(
        'ul',
        { class: 'guessed' },
        ...state.guesses.map((id, i) => {
          const name = ctx.philosophers.find((p) => p.id === id)?.name ?? 'Unknown';
          const right = state.status === 'won' && i === state.guesses.length - 1;
          return h('li', { class: right ? 'right' : 'wrong' }, `${right ? '✓' : '✗'} ${name}`);
        }),
      ),
    );
  }
  const art = article(answer, unlocked, ctx.previousUnlocked, over);
  if (art) nodes.push(art);
  nodes.push(h('footer', { class: 'foot' }, 'A new passage every day at midnight, London time.'));

  root.replaceChildren(...nodes);
  if (reveal) root.querySelector('#show-result')?.addEventListener('click', ctx.onShowResult);
  else root.querySelector<HTMLInputElement>('.combo-input')?.focus({ preventScroll: true });
  return reveal;
}
