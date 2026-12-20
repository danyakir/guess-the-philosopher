import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './style.css';
import { APP_NAME, GOATCOUNTER_CODE, LAUNCH_DATE } from './config';
import { applyGuess, type GameState } from './game/game';
import { dayIndex, londonDateKey, msUntilNextLondonMidnight } from './game/day';
import { loadGame, saveGame } from './game/storage';
import { renderApp, renderStart } from './ui/render';
import { launchConfetti } from './ui/confetti';
import { trackOnce } from './ui/analytics';
import { h } from './ui/dom';
import { cluesUnlocked } from './game/game';
import type { GameData } from './types';

function addAnalytics(): void {
  if (!GOATCOUNTER_CODE) return;
  const s = document.createElement('script');
  s.async = true;
  s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  s.src = '//gc.zgo.at/count.js';
  document.head.append(s);
}

async function loadData(): Promise<GameData> {
  const res = await fetch(`${import.meta.env.BASE_URL}data.json`);
  if (!res.ok) throw new Error(`data.json: ${res.status}`);
  return (await res.json()) as GameData;
}

function showError(root: HTMLElement, message: string): void {
  const retry = h('button', { type: 'button', class: 'btn btn-light' }, 'Try again');
  retry.addEventListener('click', () => location.reload());
  root.replaceChildren(h('div', { class: 'card error' }, h('h2', {}, 'Something went wrong'), h('p', {}, message), retry));
}

async function start(): Promise<void> {
  document.title = APP_NAME;
  addAnalytics();
  const root = document.getElementById('app');
  if (!root) return;
  root.replaceChildren(h('p', { class: 'loading' }, 'Loading today’s passage…'));

  let data: GameData;
  try {
    data = await loadData();
  } catch {
    showError(root, 'We couldn’t load today’s passage. Check your connection and try again.');
    return;
  }
  const passages = [...data.passages].sort((a, b) => a.dailyOrder - b.dailyOrder);
  if (passages.length === 0) {
    showError(root, 'There are no passages yet.');
    return;
  }

  const now = new Date();
  const dateKey = londonDateKey(now);
  const index = dayIndex(now, LAUNCH_DATE, passages.length);
  const passage = passages[index];
  const answer = data.philosophers.find((p) => p.id === passage?.philosopherId);
  if (!passage || !answer) {
    showError(root, 'Today’s passage is missing its philosopher.');
    return;
  }

  let state: GameState = loadGame(localStorage, dateKey);
  let shownUnlocked = cluesUnlocked(state);
  function paint(): void {
    const wasUnlocked = shownUnlocked;
    shownUnlocked = cluesUnlocked(state);
    const focus = renderApp(root as HTMLElement, {
      philosophers: data.philosophers,
      passage: passage as typeof passages[number],
      answer: answer as typeof data.philosophers[number],
      dayNumber: index + 1,
      dateKey,
      state,
      previousUnlocked: wasUnlocked,
      msUntilNext: () => msUntilNextLondonMidnight(new Date()),
      onGuess: (id) => {
        state = applyGuess(state, (answer as { id: string }).id, id);
        saveGame(localStorage, state);
        paint();
        trackOnce('game-started', dateKey);
        if (state.status === 'won') {
          trackOnce('game-won', dateKey, 'Won');
          trackOnce(`game-won-in-${state.guesses.length}`, dateKey, `Won in ${state.guesses.length} guesses`);
          launchConfetti();
        } else if (state.status === 'lost') trackOnce('game-lost', dateKey);
        window.scrollTo({ top: 0 });
      },
    });
    focus();
  }

  if (state.guesses.length === 0) renderStart(root, dateKey, () => paint());
  else paint();
}

void start();
