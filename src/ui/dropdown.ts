import { h } from './dom';
import type { Philosopher } from '../types';

export interface Combobox {
  el: HTMLElement;
  focus(): void;
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Searchable philosopher picker: pick an option, then press Guess (or Enter again). */
export function createCombobox(
  options: Philosopher[],
  onSubmit: (id: string) => void,
): Combobox {
  let selected: Philosopher | null = null;
  let active = -1;
  let matches: Philosopher[] = [];

  const input = h('input', {
    type: 'text',
    class: 'combo-input',
    placeholder: 'Type a philosopher’s name…',
    autocomplete: 'off',
    role: 'combobox',
    'aria-expanded': 'false',
    'aria-autocomplete': 'list',
    'aria-controls': 'combo-list',
  });
  const list = h('ul', { id: 'combo-list', class: 'combo-list', role: 'listbox', hidden: '' });
  const button = h('button', { type: 'button', class: 'btn btn-primary', disabled: '' }, 'Guess');
  const box = h('div', { class: 'combo' }, input, list);
  const el = h('div', { class: 'guess-row' }, box, button);

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  }

  function paint() {
    list.replaceChildren(
      ...matches.map((p, i) => {
        const li = h('li', { role: 'option', class: i === active ? 'active' : '' }, p.name);
        li.addEventListener('mousedown', (e) => {
          e.preventDefault();
          choose(p);
        });
        return li;
      }),
    );
    list.hidden = matches.length === 0;
    input.setAttribute('aria-expanded', String(matches.length > 0));
  }

  function choose(p: Philosopher) {
    selected = p;
    input.value = p.name;
    button.disabled = false;
    close();
  }

  function submit() {
    if (!selected) return;
    const id = selected.id;
    selected = null;
    input.value = '';
    button.disabled = true;
    onSubmit(id);
  }

  input.addEventListener('input', () => {
    selected = null;
    button.disabled = true;
    const q = fold(input.value.trim());
    matches = q === '' ? [] : options.filter((p) => fold(p.name).includes(q)).slice(0, 8);
    active = matches.length > 0 ? 0 : -1;
    paint();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && matches.length) {
      e.preventDefault();
      active = (active + 1) % matches.length;
      paint();
    } else if (e.key === 'ArrowUp' && matches.length) {
      e.preventDefault();
      active = (active - 1 + matches.length) % matches.length;
      paint();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = matches[active];
      if (!list.hidden && pick) choose(pick);
      else submit();
    } else if (e.key === 'Escape') {
      close();
    }
  });
  input.addEventListener('blur', close);
  button.addEventListener('click', submit);

  return { el, focus: () => input.focus() };
}
