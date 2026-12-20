<div align="center">

<video src="https://github.com/danyakir/guess-the-philosopher/raw/main/docs/media/brag.mp4" poster="https://github.com/danyakir/guess-the-philosopher/raw/main/docs/media/brag.jpg" controls muted playsinline width="100%"></video>

<sub>If the video does not load, [watch it here](docs/media/brag.mp4).</sub>

# Guess the Philosopher

**A free daily game: read a passage, name the mind behind it.**

[Play it](https://danyakir.github.io/guess-the-philosopher/)

</div>

---

## What it is

Every day the game shows one passage of philosophy. You guess the author from a searchable list of 100+ philosophers. You get **six attempts**, and every wrong guess unlocks a clue, in this order:

1. Years lived
2. Birthplace
3. Major works
4. Major ideas
5. Biography

When you get it right (or run out of guesses) the result shows inline: who wrote it, a short portrait and bio, a plain-language explanation of the passage, the source work with a link to read the full text, and a spoiler-free share text (🟩🟥⬜).

The point is to make a small daily habit out of reading real philosophy. There are no accounts, no ads, and no server to run.

## How it is built

It is a fully static site. All the game logic runs in the browser. The answers ship inside the page's data file, which is an accepted trade-off for a casual game.

```
 Neon Postgres ──► scripts/export-data.ts ──► public/data.json ──► static site (Vite) ──► GitHub Pages
   (authoring)        (run by hand, Node)      (committed)          (runs in the browser)
```

### The three layers

**1. Content, authored in a database.** Passages, philosophers, clues and explanations live in a Neon Postgres database that only the author touches. `npm run export-data` reads it, fetches a portrait and credit link for each philosopher from Wikipedia (missing portraits fall back to initials), and writes a single `public/data.json`. That file is committed, so the deployed site never talks to a database.

**2. Game logic, pure and tested.** `src/game/` holds the rules as small pure functions with no DOM access. Dates and storage are passed in as parameters, so tests need no mocks.

| File | Responsibility |
|---|---|
| `day.ts` | Which day it is, and which passage to show |
| `game.ts` | The state machine: guesses, win/lose, how many clues are unlocked |
| `clues.ts` | Builds the five clues from a philosopher record |
| `article.ts` | Turns the clues into encyclopedia-style sentences |
| `storage.ts` | Saves and loads today's game in `localStorage`, tolerating corrupt data |

**3. UI, plain DOM.** `src/ui/` renders the game with a tiny `h()` element helper, with no framework. It includes the searchable dropdown, confetti, and the share text. `src/main.ts` loads `data.json`, wires the logic to the UI, and starts the game.

### How the daily passage is chosen

- The "day" is the calendar date in **Israel time** (`Asia/Jerusalem`), computed with `Intl`. It does not use UTC math or the player's local clock, so everyone around the world sees the same passage at the same moment.
- Passages are sorted by `dailyOrder`. Today's passage is `daysSinceLaunch mod passages.length`, so the game loops forever and works with any number of passages (currently 365).
- `LAUNCH_DATE` in `src/config.ts` anchors day 1.

### Details that are easy to get wrong

- Missing dates or birthplaces (for example Laozi) show as "Unknown" and never crash or leave a blank.
- Progress is saved per day, so reloading mid-game restores your guesses and clues, and a new day starts a fresh game.
- Visit and result counts use [GoatCounter](https://www.goatcounter.com) (privacy-friendly, no cookies). Set `GOATCOUNTER_CODE` in `src/config.ts` to your site code, or empty it to turn counting off.

## Project layout

```
public/data.json     Generated passages, philosophers and portraits (public by design)
scripts/             Node-only tooling (export-data.ts, portrait.ts)
src/config.ts        Launch date and GoatCounter code
src/types.ts         Shared data types
src/game/            Pure game logic, tested
src/ui/              DOM rendering, dropdown, confetti, share text
tests/               Vitest tests, one file per logic module
docs/                Design spec, implementation plan and the video above
.github/workflows/   GitHub Pages deploy
```

**Stack:** TypeScript (strict), Vite, Vitest, plain DOM, Fraunces and Inter fonts.

## Run it locally

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run typecheck
npm run build
```

## Updating the content

```sh
cp .env.example .env     # add your Neon DATABASE_URL (never commit it)
DATABASE_URL="postgresql://…" npm run export-data
git add public/data.json && git commit -m "Update data" && git push
```

Pushing to `main` redeploys the site.

## Deploy

GitHub Pages through Actions (`.github/workflows/deploy.yml`): every push to `main` runs the tests, builds, and publishes `dist/`. In the repo settings, set Pages → Source to **GitHub Actions**.

## Contributing and conventions

See [`AGENTS.md`](AGENTS.md) for coding conventions and the gotchas above in more detail. Logic in `src/game/` is written test-first.
