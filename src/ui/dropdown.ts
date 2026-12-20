import { h } from './dom';
import type { Philosopher } from '../types';

export interface Combobox {
  el: HTMLElement;
  focus(): void;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const MAX_SHOWN = 30;

/**
 * Searchable philosopher picker. Earlier wrong guesses sit at the top of the
 * empty list, crossed out and not selectable.
 */
export function createCombobox(
  options: Philosopher[],
  past: Philosopher[],
  onSubmit: (id: string) => void,
): Combobox {
  let selected: Philosopher | null = null;
  let active = -1;
  let matches: Philosopher[] = [];

  const input = h('input', {
    type: 'text',
    class: 'combo-input',
    placeholder: 'Who wrote this passage?',
    autocomplete: 'off',
    role: 'combobox',
    'aria-label': 'Name the philosopher',
    'aria-expanded': 'false',
    'aria-autocomplete': 'list',
    'aria-controls': 'combo-list',
  });
  const list = h('ul', { id: 'combo-list', class: 'combo-list', role: 'listbox', hidden: '' });
  const button = h('button', { type: 'submit', class: 'btn btn-light' }, 'Submit guess');
  const hint = h('p', { class: 'hint', role: 'alert' });
  const box = h('div', { class: 'combo' }, input, list);
  const el = h('form', { class: 'guess-row', novalidate: '' }, box, button, hint);

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  }

  function refresh() {
    const q = fold(input.value.trim());
    matches = (q === '' ? options : options.filter((p) => fold(p.name).includes(q))).slice(0, MAX_SHOWN);
    active = q !== '' && matches.length > 0 ? 0 : -1;
    paint(q);
  }

  function paint(q: string) {
    const items: HTMLElement[] = [];
    {
      for (const p of past.filter((x) => q === '' || fold(x.name).includes(q))) {
        items.push(
          h('li', { role: 'option', class: 'past', 'aria-disabled': 'true', 'aria-selected': 'false' }, h('span', {}, p.name), h('span', { class: 'x', 'aria-label': 'Already guessed' }, '×')),
        );
      }
    }
    matches.forEach((p, i) => {
      const li = h('li', { role: 'option', class: i === active ? 'active' : '', 'aria-selected': String(i === active) }, p.name);
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        choose(p);
      });
      items.push(li);
    });
    if (items.length === 0) items.push(h('li', { class: 'none' }, 'No matching philosophers.'));
    list.replaceChildren(...items);
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function choose(p: Philosopher) {
    selected = p;
    input.value = p.name;
    hint.textContent = '';
    close();
  }

  function submit() {
    if (!selected) {
      const exact = options.find((p) => fold(p.name) === fold(input.value.trim()));
      if (exact) selected = exact;
    }
    if (!selected) {
      hint.textContent = 'Choose a philosopher from the suggestions.';
      return;
    }
    const id = selected.id;
    selected = null;
    onSubmit(id);
  }

  input.addEventListener('input', () => {
    selected = null;
    hint.textContent = '';
    refresh();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && matches.length) {
      e.preventDefault();
      active = (active + 1) % matches.length;
      paint(fold(input.value.trim()));
    } else if (e.key === 'ArrowUp' && matches.length) {
      e.preventDefault();
      active = (active - 1 + matches.length) % matches.length;
      paint(fold(input.value.trim()));
    } else if (e.key === 'Enter') {
      const pick = matches[active];
      if (!list.hidden && pick) {
        e.preventDefault();
        choose(pick);
      }
    } else if (e.key === 'Escape') {
      close();
    }
  });
  input.addEventListener('blur', close);
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });

  return { el, focus: () => input.focus({ preventScroll: true }) };
}
