const londonFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar date (YYYY-MM-DD) in London at the given instant. */
export function londonDateKey(now: Date): string {
  return londonFormat.format(now);
}

function keyToUtcDays(key: string): number {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Index into the ordered passage list for today; loops for any count. */
export function dayIndex(now: Date, launch: string, count: number): number {
  if (count <= 0) return 0;
  const days = keyToUtcDays(londonDateKey(now)) - keyToUtcDays(launch);
  return ((days % count) + count) % count;
}

/** Milliseconds until the London date next changes (DST-safe via search). */
export function msUntilNextLondonMidnight(now: Date): number {
  const today = londonDateKey(now);
  let lo = now.getTime();
  let hi = lo + 26 * 3_600_000;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (londonDateKey(new Date(mid)) === today) lo = mid;
    else hi = mid;
  }
  return hi - now.getTime();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-19" → "Dec 19th 2026". */
export function formatDateLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const suffix = d % 100 >= 11 && d % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[d % 10] ?? 'th';
  return `${MONTHS[m - 1]} ${d}${suffix} ${y}`;
}
