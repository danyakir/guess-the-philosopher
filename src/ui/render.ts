import { APP_NAME } from '../config';
import { formatDateLabel } from '../game/day';
import { MAX_ATTEMPTS, cluesUnlocked, guessCount, type GameState } from '../game/game';
import { formatYear, formatYears } from '../game/clues';
import { articleParts, joinList } from '../game/article';
import type { Passage, Philosopher } from '../types';
import { createCombobox } from './dropdown';
import { h, initials } from './dom';
import { buildShareText } from './share';

export interface AppContext {
  philosophers: Philosopher[];
  passage: Passage;
  answer: Philosopher;
  dayNumber: number;
  dateKey: string;
  state: GameState;
  /** Clues already on screen before this render, so only new ones fade in. */
  previousUnlocked: number;
  msUntilNext(): number;
  onGuess(id: string): void;
}

const pad = (n: number) => String(n).padStart(2, '0');

function countdown(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
}

function extLink(url: string | null, text: string | null): HTMLElement | null {
  return url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text ?? 'Read source') : null;
}

/** Landing screen shown before today's first guess. */
export function renderStart(root: HTMLElement, dateKey: string, onPlay: () => void): void {
  const play = h('button', { type: 'button', class: 'btn btn-light play' }, 'Play');
  play.addEventListener('click', onPlay);
  root.replaceChildren(
    h(
      'main',
      { class: 'start' },
      h('h1', { class: 'hero' }, APP_NAME),
      h('p', { class: 'tagline' }, 'Read the passage. Name the mind behind it.'),
      h('p', { class: 'label' }, `Daily / ${dateKey}`),
      play,
      h('p', { class: 'small' }, 'A new passage every day.'),
    ),
  );
  play.focus();
}

function attempts(state: GameState): HTMLElement {
  const won = state.status === 'won';
  const bars = Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
    const used = i < state.guesses.length;
    const hit = won && i === state.guesses.length - 1;
    return h('span', { class: `bar ${hit ? 'hit' : used ? 'used' : ''}` });
  });
  const left = MAX_ATTEMPTS - state.guesses.length;
  const text = state.status === 'playing' ? `${left} ${left === 1 ? 'guess' : 'guesses'} left` : won ? 'Identified' : 'Fully revealed';
  return h(
    'div',
    { class: 'attempts' },
    h('div', { class: 'bars', role: 'img', 'aria-label': `${state.guesses.length} of ${MAX_ATTEMPTS} guesses used` }, ...bars),
    h('span', { class: 'label tight' }, text),
  );
}

/** Wrong guess N reveals paragraph N, one at a time, no headings. */
function clues(answer: Philosopher, unlocked: number, previous: number): HTMLElement | null {
  if (unlocked === 0) return null;
  const parts = articleParts(answer);
  const years = formatYears(answer.birthYear, answer.deathYear);
  const texts = [years === 'Unknown' ? 'Dates unknown.' : `${years}.`, parts[1], parts[2], parts[3], parts[4]];
  const titles = ['Life', 'Early life', 'Selected works', 'Ideas and influence', 'Biography'];
  return h(
    'div',
    { class: 'clues', 'aria-live': 'polite' },
    ...texts.slice(0, unlocked).map((t, i) =>
      h('section', { class: `clue ${i >= previous ? 'fade' : ''}` }, h('h3', { class: 'label' }, titles[i] ?? ''), h('p', {}, t ?? '')),
    ),
  );
}

function portrait(p: Philosopher): HTMLElement | null {
  if (!p.portraitUrl) return h('div', { class: 'portrait-fallback' }, initials(p.name));
  const img = h('img', { src: p.portraitUrl, alt: `Portrait of ${p.name}`, class: 'portrait' });
  const fig = h('figure', { class: 'portrait-wrap' }, img);
  img.addEventListener('error', () => fig.replaceWith(h('div', { class: 'portrait-fallback' }, initials(p.name))));
  if (p.portraitCredit) fig.append(h('figcaption', {}, h('a', { href: p.portraitCredit, target: '_blank', rel: 'noopener noreferrer' }, 'Image source')));
  return fig;
}

function compiledBio(a: Philosopher): string {
  const works = a.majorWorks.map((w) => w.trim()).filter(Boolean);
  const ideas = a.majorIdeas.map((w) => w.trim()).filter(Boolean);
  return [
    a.biography?.trim(),
    a.birthPlace?.trim() ? `Born in ${a.birthPlace.trim()}.` : null,
    works.length ? `Major works include ${joinList(works)}.` : null,
    ideas.length ? `Known for ${joinList(ideas)}.` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

function finished(ctx: AppContext): HTMLElement {
  const { answer: a, passage: p, state } = ctx;
  const won = state.status === 'won';
  const n = guessCount(state);
  const origin = [p.originalLanguage, p.translator ? `Translated by ${p.translator}` : null].filter(Boolean).join(' · ');
  const title = `${p.workTitle ?? 'Original passage'}${p.publicationYear !== null ? ` · ${formatYear(p.publicationYear)}` : ''}`;

  const share = h('button', { type: 'button', class: 'btn btn-outline' }, 'Share result');
  share.addEventListener('click', async () => {
    const text = `${buildShareText(state, state.dateKey)}\n${location.href.split('#')[0]}`;
    try {
      await navigator.clipboard.writeText(text);
      share.textContent = 'Result copied';
    } catch {
      share.textContent = 'Copy failed';
    }
    window.setTimeout(() => (share.textContent = 'Share result'), 1800);
  });
  const timer = h('strong', {}, countdown(ctx.msUntilNext()));

  return h(
    'article',
    { class: 'finished', 'aria-live': 'polite' },
    won
      ? h(
          'div',
          { class: 'win' },
          h('h2', {}, 'Congratulations, you made it!'),
          h('p', { class: 'accent' }, `You found the mind behind the passage in ${n} ${n === 1 ? 'guess' : 'guesses'}.`),
        )
      : null,
    h(
      'div',
      { class: 'who' },
      h(
        'div',
        { class: 'who-text' },
        won ? null : h('span', { class: 'label' }, 'Today’s answer'),
        h('h2', { class: 'name' }, a.name),
        h('p', { class: 'years' }, formatYears(a.birthYear, a.deathYear)),
      ),
      portrait(a),
    ),
    h('p', { class: 'bio' }, compiledBio(a) || 'Little is known about their life.'),
    h(
      'section',
      { class: 'explained' },
      h('h2', {}, 'The passage, explained'),
      h('p', { class: 'bio' }, p.explanation ?? 'An explanation is not available for this passage.'),
      p.explanationSourceUrl ? h('p', { class: 'small' }, 'Further reading: ', extLink(p.explanationSourceUrl, p.explanationSourceName)) : null,
      h(
        'div',
        { class: 'origin' },
        h('h3', { class: 'label' }, 'Origin of the passage'),
        h('p', { class: 'origin-title' }, title),
        origin ? h('p', { class: 'small' }, origin) : null,
        p.passageSourceUrl ? h('p', { class: 'small' }, extLink(p.passageSourceUrl, p.passageSourceName)) : null,
      ),
      share,
      h('p', { class: 'small next' }, 'Next passage in ', timer),
    ),
  );
}

export function renderApp(root: HTMLElement, ctx: AppContext): () => void {
  const { state, answer, passage } = ctx;
  const over = state.status !== 'playing';
  const unlocked = over ? 5 : cluesUnlocked(state);

  const nodes: Node[] = [
    h('header', { class: 'topbar' }, h('h1', {}, APP_NAME), h('span', { class: 'label' }, `No. ${String(ctx.dayNumber).padStart(3, '0')}`)),
    h('div', { class: 'meta' }, h('span', { class: 'label' }, 'The daily passage'), h('span', { class: 'label soft' }, formatDateLabel(ctx.dateKey))),
    h('blockquote', { class: 'passage' }, `“${passage.text}”`),
    attempts(state),
  ];

  let focus: () => void = () => {};
  if (!over) {
    const options = ctx.philosophers
      .filter((p) => !state.guesses.includes(p.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    const past = state.guesses
      .map((id) => ctx.philosophers.find((p) => p.id === id))
      .filter((p): p is Philosopher => Boolean(p));
    const combo = createCombobox(options, past, ctx.onGuess);
    nodes.push(combo.el);
    focus = combo.focus;
    const c = clues(answer, unlocked, ctx.previousUnlocked);
    if (c) nodes.push(c);
  } else {
    nodes.push(finished(ctx));
  }
  nodes.push(h('footer', { class: 'foot' }, 'A new passage every day.'));
  root.replaceChildren(...nodes);

  // Live countdown on the finished view.
  const timer = root.querySelector('.next strong');
  if (timer) {
    const id = window.setInterval(() => {
      const ms = ctx.msUntilNext();
      timer.textContent = countdown(ms);
      if (ms <= 1000) {
        window.clearInterval(id);
        location.reload();
      }
    }, 1000);
  }
  return focus;
}
