# Guess the Philosopher — agent guide

## Purpose
A daily static web game. Each day shows one philosophical passage; the player guesses the author from a searchable list. Each wrong guess unlocks a clue (years, birthplace, major works, major ideas, biography). 6 attempts. Hosted free on GitHub Pages; no backend. Titled "Guess the Philosopher".

## Folder map
- `scripts/` — Node-only tooling. `export-data.ts` reads the Neon DB (`DATABASE_URL` env) and writes `public/data.json`.
- `public/data.json` — generated data (passages + philosophers + portraits). Public by design. Regenerate with `npm run export-data`, then commit.
- `src/types.ts` — shared data types.
- `src/game/` — pure logic: day index, game state machine, clues, storage. **No DOM access** except where a `Storage` object is passed in.
- `src/ui/` — DOM rendering, dropdown, confetti, share text (result shows inline, no popup).
- `src/config.ts` — launch date and GoatCounter code.
- `tests/` — Vitest tests, one file per logic module.
- `docs/superpowers/` — design spec and implementation plan.

## Commands
`npm run dev` · `npm test` · `npm run typecheck` · `npm run build` · `npm run export-data`

## Conventions
- TypeScript strict; no `any`; named exports; small single-purpose files.
- Pure functions take their inputs (dates, storage) as parameters so tests need no mocks.
- Test first for logic in `src/game/`.
- Conventional-style commit messages; end with the Co-Authored-By line when Claude commits.

## Easy to get wrong
- The "day" is Europe/London, computed via `Intl` with `timeZone: 'Europe/London'`, never UTC math or the player's local time.
- Passage for a day = `daysSinceLaunch mod passages.length`, passages sorted by `dailyOrder`. Never hardcode the passage count (it will grow to 365).
- Never commit `DATABASE_URL` or any credentials.
- `data.json` ships the answers; that is accepted. Do not claim otherwise.
- Null dates/birthplace (e.g. Laozi) must render as "Unknown", never crash or blank.
