import { APP_NAME } from '../config';
import { MAX_ATTEMPTS, cluesUnlocked, type GameState } from '../game/game';
import { buildClues, formatYears, type Clue } from '../game/clues';
import type { Passage, Philosopher } from '../types';
import { createCombobox } from './dropdown';
import { h, initials } from './dom';

export interface AppContext {
  philosophers: Philosopher[];
  passage: Passage;
  answer: Philosopher;
  dayNumber: number;
  state: GameState;
  /** How many clues were already on screen before this render (so only new ones animate). */
  previousUnlocked: number;
  onGuess(id: string): void;
  onShowResult(): void;
}

function header(dayNumber: number): HTMLElement {
  const logo = h('span', { class: 'logo', 'aria-hidden': 'true' }, 'Δ');
  return h(
    'header',
    { class: 'topbar' },
    h('div', { class: 'brand' }, logo, h('h1', {}, APP_NAME)),
    h('span', { class: 'day-pill' }, `Passage #${dayNumber}`),
  );
}

function attemptDots(state: GameState): HTMLElement {
  const dots = Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
    const used = i < state.guesses.length;
    const right = used && state.status === 'won' && i === state.guesses.length - 1;
    return h('span', { class: `dot ${right ? 'right' : used ? 'wrong' : ''}` });
  });
  const left = MAX_ATTEMPTS - state.guesses.length;
  return h(
    'div',
    { class: 'attempts', role: 'img', 'aria-label': `${left} attempts left` },
    ...dots,
    h('span', { class: 'attempts-text' }, state.status === 'playing' ? `${left} left` : ''),
  );
}

function clueCard(clue: Clue | undefined, index: number, unlocked: boolean, animate: boolean): HTMLElement {
  if (!clue || !unlocked) {
    return h('div', { class: 'clue locked' }, h('span', { class: 'lock' }, '🔒'), `Clue ${index + 1}`);
  }
  const body =
    clue.kind === 'list' && Array.isArray(clue.value)
      ? h('ul', {}, ...clue.value.map((v) => h('li', {}, v)))
      : h('p', {}, String(clue.value));
  return h('div', { class: `clue open${animate ? ' enter' : ''}` }, h('h3', {}, clue.label), body);
}

function portrait(p: Philosopher): HTMLElement {
  const fallback = h('div', { class: 'portrait-fallback' }, initials(p.name));
  if (!p.portraitUrl) return fallback;
  const img = h('img', { src: p.portraitUrl, alt: `Portrait of ${p.name}`, class: 'portrait', loading: 'eager' });
  img.addEventListener('error', () => img.replaceWith(fallback));
  return img;
}

/** Wikipedia-style reveal: portrait on top, name beside birth–death. */
export function renderReveal(p: Philosopher, onShowResult: () => void): HTMLElement {
  const credit =
    p.portraitUrl && p.portraitCredit
      ? h('a', { href: p.portraitCredit, target: '_blank', rel: 'noopener noreferrer', class: 'credit' }, 'Image: Wikipedia')
      : null;
  return h(
    'section',
    { class: 'card reveal enter' },
    portrait(p),
    h(
      'div',
      { class: 'reveal-caption' },
      h('h2', {}, p.name),
      h('span', { class: 'lifespan' }, `(${formatYears(p.birthYear, p.deathYear)})`),
    ),
    credit,
    h('button', { type: 'button', class: 'btn btn-ghost', id: 'show-result' }, 'See result'),
  );
}

export function renderApp(root: HTMLElement, ctx: AppContext): HTMLElement | null {
  const { state, answer, passage } = ctx;
  const over = state.status !== 'playing';
  const unlocked = over ? 5 : cluesUnlocked(state);
  const clues = buildClues(answer);

  const quote = h('blockquote', { class: 'passage' }, passage.text);
  const passageCard = h(
    'section',
    { class: 'card passage-card' },
    h('p', { class: 'eyebrow' }, 'Who wrote this?'),
    quote,
    attemptDots(state),
  );

  const clueList = h(
    'section',
    { class: 'clues', 'aria-label': 'Clues' },
    ...clues.map((c, i) => clueCard(c, i, i < unlocked, i >= ctx.previousUnlocked && i < unlocked && !over)),
  );

  const guessed = h(
    'ul',
    { class: 'guessed' },
    ...state.guesses.map((id, i) => {
      const name = ctx.philosophers.find((p) => p.id === id)?.name ?? 'Unknown';
      const right = state.status === 'won' && i === state.guesses.length - 1;
      return h('li', { class: right ? 'right' : 'wrong' }, `${right ? '✓' : '✗'} ${name}`);
    }),
  );

  const nodes: Node[] = [header(ctx.dayNumber)];
  let reveal: HTMLElement | null = null;
  if (over) {
    reveal = renderReveal(answer, ctx.onShowResult);
    nodes.push(reveal);
  }
  nodes.push(passageCard);
  if (!over) {
    const options = ctx.philosophers
      .filter((p) => !state.guesses.includes(p.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    const combo = createCombobox(options, ctx.onGuess);
    nodes.push(h('section', { class: 'card guess-card' }, combo.el));
  }
  if (state.guesses.length > 0) nodes.push(guessed);
  nodes.push(clueList);
  nodes.push(h('footer', { class: 'foot' }, 'A new passage arrives every day at midnight (London).'));

  root.replaceChildren(...nodes);
  if (reveal) {
    root.querySelector('#show-result')?.addEventListener('click', ctx.onShowResult);
  } else {
    root.querySelector<HTMLInputElement>('.combo-input')?.focus({ preventScroll: true });
  }
  return reveal;
}
