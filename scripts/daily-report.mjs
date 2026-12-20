// Sends the daily GoatCounter summary to ntfy. Runs in GitHub Actions (see .github/workflows/daily-report.yml).
// Env: GOATCOUNTER_TOKEN, NTFY_TOPIC, optional FORCE=1 (skip the 22:xx Israel-time check).
const SITE = 'https://danyakir.goatcounter.com';
const TZ = 'Asia/Jerusalem';

const parts = Object.fromEntries(
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date())
    .map((p) => [p.type, p.value]),
);
const today = `${parts.year}-${parts.month}-${parts.day}`;
// UTC offset of Israel right now, e.g. "+02:00", so the query covers the Israel calendar day.
const offset = new Intl.DateTimeFormat('en', { timeZone: TZ, timeZoneName: 'longOffset' })
  .formatToParts(new Date())
  .find((p) => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00';

// Two cron entries cover summer/winter time; only the run that lands at 22:xx Israel time reports.
if (process.env.FORCE !== '1' && parts.hour !== '22') {
  console.log(`Israel hour is ${parts.hour}, not 22; skipping.`);
  process.exit(0);
}

async function send(message) {
  const res = await fetch(`https://ntfy.sh/${process.env.NTFY_TOPIC}`, {
    method: 'POST',
    headers: { Title: 'Guess the Philosopher' },
    body: message,
  });
  if (!res.ok) throw new Error(`ntfy responded ${res.status}`);
}

try {
  const url = `${SITE}/api/v0/stats/hits?start=${today}T00:00:00${encodeURIComponent(offset)}&end=${today}T23:59:59${encodeURIComponent(offset)}&limit=100`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.GOATCOUNTER_TOKEN}` } });
  if (!res.ok) throw new Error(`GoatCounter responded ${res.status}`);
  const data = await res.json();
  const counts = new Map(data.hits.map((h) => [h.path.replace(/^\//, ''), h.count]));
  const n = (name) => counts.get(name) ?? 0;

  const players = n('game-started');
  const wins = n('game-won');
  const losses = n('game-lost');
  const unfinished = Math.max(0, players - wins - losses);
  let sum = 0;
  let winsByGuess = 0;
  for (let i = 1; i <= 6; i++) {
    sum += i * n(`game-won-in-${i}`);
    winsByGuess += n(`game-won-in-${i}`);
  }
  const avg = winsByGuess > 0 ? ` (avg ${(sum / winsByGuess).toFixed(1)} guesses)` : '';
  let difficulty = '';
  if (players >= 3) {
    const hard = losses / players > 0.4 || (winsByGuess > 0 && sum / winsByGuess >= 4.5);
    const easy = wins / players > 0.7 && winsByGuess > 0 && sum / winsByGuess <= 2.5;
    difficulty = hard ? ' Looks hard.' : easy ? ' Looks easy.' : ' Medium difficulty.';
  }
  await send(`${today}: ${players} players, ${wins} won${avg}, ${losses} lost, ${unfinished} unfinished.${difficulty}`);
  console.log('Report sent.');
} catch (err) {
  await send(`Daily report failed: ${err instanceof Error ? err.message : String(err)}`);
  throw err;
}
