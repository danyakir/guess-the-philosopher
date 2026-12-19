import type { Philosopher } from '../types';

export interface Clue {
  label: string;
  kind: 'text' | 'list';
  value: string | string[];
}

const UNKNOWN = 'Unknown';

function year(y: number, otherIsBce: boolean): string {
  if (y < 0) return `${-y} BCE`;
  return otherIsBce ? `${y} CE` : String(y);
}

/** Single year, e.g. -380 → "380 BCE". */
export function formatYear(y: number): string {
  return y < 0 ? `${-y} BCE` : String(y);
}

export function formatYears(birth: number | null, death: number | null): string {
  if (birth === null && death === null) return UNKNOWN;
  const anyBce = (birth ?? 0) < 0 || (death ?? 0) < 0;
  const b = birth === null ? '?' : year(birth, anyBce);
  const d = death === null ? '?' : year(death, anyBce);
  return `${b} – ${d}`;
}

function list(label: string, items: string[]): Clue {
  const clean = items.filter((i) => i.trim() !== '');
  return clean.length > 0
    ? { label, kind: 'list', value: clean }
    : { label, kind: 'text', value: UNKNOWN };
}

function text(label: string, value: string | null): Clue {
  return { label, kind: 'text', value: value && value.trim() !== '' ? value : UNKNOWN };
}

/** Always five clues, in reveal order. */
export function buildClues(p: Philosopher): Clue[] {
  return [
    { label: 'Lived', kind: 'text', value: formatYears(p.birthYear, p.deathYear) },
    text('Born in', p.birthPlace),
    list('Major works', p.majorWorks),
    list('Major ideas', p.majorIdeas),
    text('Biography', p.biography),
  ];
}
