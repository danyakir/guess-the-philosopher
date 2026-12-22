// Sends the daily GoatCounter summary to ntfy. Runs in GitHub Actions (see .github/workflows/daily-report.yml).
// Env: GOATCOUNTER_TOKEN, NTFY_TOPIC, optional FORCE=1 (send now), DATE=YYYY-MM-DD (with FORCE), DRY=1 (print only).
//
// GitHub often starts scheduled jobs hours late, so the job is started early, waits here until
// 22:05 Israel time, and sends late (never skips) if it started after that.
const SITE = 'https://danyakir.goatcounter.com';
const TZ = 'Asia/Jerusalem';
const force = process.env.FORCE === '1';
const dry = process.env.DRY === '1';

function israel(date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}

const now = israel(new Date());
// A scheduled run that starts before noon is last evening's run, badly delayed.
const late = !force && now.hour < 12;
const day = (force && process.env.DATE) || (late ? israel(new Date(Date.now() - 12 * 3_600_000)).day : now.day);

if (!force && !late) {
  const minutes = 22 * 60 + 5 - (now.hour * 60 + now.minute);
  if (minutes > 0) {
    console.log(`Waiting ${minutes} minutes until 22:05 Israel time.`);
    if (!dry) await new Promise((resolve) => setTimeout(resolve, minutes * 60_000));
  }
}

/** True if a scheduled report for this day already went out (manual sends are not tagged). */
async function alreadySent() {
  const res = await fetch(`https://ntfy.sh/${process.env.NTFY_TOPIC}/json?poll=1&since=12h&tags=daily`);
  if (!res.ok) return false;
  return (await res.text()).includes(`"message":"${day}:`);
}

if (!force && (await alreadySent())) {
  console.log(`Report for ${day} was already sent.`);
  process.exit(0);
}

// GoatCounter reads the clock time in start/end as UTC and does not apply an offset such as
// "+02:00", so the Israel calendar day has to be converted to UTC here.
function israelMidnight(date) {
  const offsetAt = (instant) =>
    new Intl.DateTimeFormat('en', { timeZone: TZ, timeZoneName: 'longOffset' })
      .formatToParts(instant)
      .find((p) => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00';
  // Israel changes clocks at 02:00, so take the offset in force just before midnight.
  return new Date(`${date}T00:00:00${offsetAt(new Date(`${date}T00:00:00+03:00`))}`);
}
const nextDay = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const utc = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
const start = utc(israelMidnight(day).getTime());
const end = utc(israelMidnight(nextDay).getTime() - 1000);

async function send(message) {
  if (dry) return console.log(message);
  const headers = { Title: 'Guess the Philosopher' };
  if (!force) headers.Tags = 'daily';
  const res = await fetch(`https://ntfy.sh/${process.env.NTFY_TOPIC}`, { method: 'POST', headers, body: message });
  if (!res.ok) throw new Error(`ntfy responded ${res.status}`);
}

try {
  const url = `${SITE}/api/v0/stats/hits?start=${start}&end=${end}&limit=100`;
  // GoatCounter occasionally answers with an error for a request that succeeds moments later.
  let res;
  for (let attempt = 1; attempt <= 5; attempt++) {
    res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.GOATCOUNTER_TOKEN}` } });
    if (res.ok) break;
    console.log(`GoatCounter attempt ${attempt} failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    if (attempt < 5) await new Promise((resolve) => setTimeout(resolve, attempt * 5_000));
  }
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
  await send(`${day}: ${players} players, ${wins} won${avg}, ${losses} lost, ${unfinished} unfinished.${difficulty}`);
  if (!dry) console.log('Report sent.');
} catch (err) {
  await send(`Daily report failed: ${err instanceof Error ? err.message : String(err)}`);
  throw err;
}
