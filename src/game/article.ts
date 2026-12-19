import type { Philosopher } from '../types';
import { formatYears } from './clues';

/** "a", "a and b", "a, b and c". */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function clean(items: string[]): string[] {
  return items.map((i) => i.trim()).filter(Boolean);
}

/**
 * The five clues as encyclopedia-style sentences, in reveal order.
 * Part 0 follows the (bold) subject name, so it starts with the dates in parentheses.
 */
export function articleParts(p: Philosopher): string[] {
  const years = formatYears(p.birthYear, p.deathYear);
  const works = clean(p.majorWorks);
  const ideas = clean(p.majorIdeas);
  const bio = p.biography?.trim();
  return [
    years === 'Unknown'
      ? '(dates unknown) is the author of this passage.'
      : `(${years}) is the author of this passage.`,
    p.birthPlace?.trim() ? `They were born in ${p.birthPlace.trim()}.` : 'Their birthplace is unknown.',
    works.length ? `Their major works include ${joinList(works)}.` : 'Their major works are unknown.',
    ideas.length ? `They are known for ideas such as ${joinList(ideas)}.` : 'Their major ideas are unknown.',
    bio ? bio : 'Little is known about their life.',
  ];
}
