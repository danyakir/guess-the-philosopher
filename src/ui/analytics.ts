type GoatCounter = { count?: (v: { path: string; title?: string; event?: boolean }) => void };

/** Sends a GoatCounter event at most once per player per day per event name. */
export function trackOnce(name: 'game-started' | 'game-won' | 'game-lost', dateKey: string, title?: string): void {
  const key = `gtp:counted:${dateKey}:${name}`;
  try {
    if (localStorage.getItem(key)) return;
    const gc = (window as unknown as { goatcounter?: GoatCounter }).goatcounter;
    if (!gc?.count) return;
    gc.count({ path: name, title, event: true });
    localStorage.setItem(key, '1');
  } catch {
    /* analytics must never break the game */
  }
}
