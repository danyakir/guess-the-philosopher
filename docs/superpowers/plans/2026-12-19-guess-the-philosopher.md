# Guess the Philosopher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static daily "guess the philosopher" game on GitHub Pages, fed from the Neon DB via an exported JSON file.

**Architecture:** `scripts/export-data.ts` dumps Neon to `public/data.json`. A Vite + vanilla TypeScript app loads it, derives today's passage from the London date (modulo passage count), runs a pure game-state machine, renders UI, persists today's game in localStorage. GitHub Actions builds and deploys to Pages.

**Tech Stack:** TypeScript (strict), Node 20+, Vite, Vitest, tsx, `pg`, GoatCounter.

**Spec:** `docs/superpowers/specs/2026-12-19-guess-the-philosopher-design.md`

## Global Constraints
- Day rolls over at midnight `Europe/London`; passage = `daysSinceLaunch mod passages.length`, passages sorted by `daily_order`. Never hardcode the passage count.
- 6 attempts: 1 with no clue, then clues in order: years, birthplace, major works, major ideas, biography.
- End: reveal card (portrait on top, name beside birth–death) first, then popup. Win: "You made it in X guesses". Loss: philosopher name + passage explanation (+ source, translator).
- Null dates/birthplace show an "Unknown" placeholder (e.g. Laozi).
- Own branding (name "Dialectic Daily" placeholder, parchment/indigo/gold palette); not a WikiTrivia clone.
- No DB credentials in the repo; `DATABASE_URL` via env only.
- Every code directory has an `AGENTS.md` (purpose, conventions); root `AGENTS.md` has repo-wide rules.
- Public repo `danyakir/guess-the-philosopher`. Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus
- Passage count of 1 (mod 1) and a launch date in the future (negative days) must not crash; negative days wrap correctly.
- London DST changeover days: the date key must come from `Intl` with `timeZone: 'Europe/London'`, not UTC math.
- Player in another timezone near midnight sees London's day.
- Stale localStorage from a previous day (or corrupted JSON) is discarded, not shown.
- Guessing the same philosopher twice, or after the game ended, is ignored.
- Philosopher with null/empty arrays for works or ideas still renders a sensible clue.
- Portrait missing or failing to load falls back to an initials placeholder.

---

### Task 1: Scaffold, tooling, AGENTS.md
**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts` (base `./`), `.gitignore`, `.env.example`, `AGENTS.md`, `src/AGENTS.md`, `scripts/AGENTS.md`, `tests/AGENTS.md`, `index.html`, `src/main.ts` (stub).
**Interfaces:** Produces npm scripts `dev`, `build`, `test` (vitest run), `typecheck` (tsc --noEmit), `export-data` (tsx scripts/export-data.ts).
- [ ] Step 1: Add deps (`vite typescript vitest tsx pg @types/pg @types/node`), strict tsconfig (ES2022, DOM, `noUncheckedIndexedAccess`).
- [ ] Step 2: Write AGENTS.md files: purpose, folder map, conventions (strict TS, pure logic in `src/game/`, no DOM in logic, tests beside behavior in `tests/`, small files, no `any`, conventional commit messages).
- [ ] Step 3: Run `npm run typecheck && npm run build` → both succeed.
- [ ] Step 4: Commit.

### Task 2: Types and day-index logic
**Files:** Create `src/types.ts`, `src/game/day.ts`; Test `tests/day.test.ts`.
**Interfaces:** Produces `Philosopher`, `Passage`, `GameData` types (fields mirror DB columns, camelCase, plus `portraitUrl`, `portraitCredit`); `londonDateKey(now: Date): string` (YYYY-MM-DD); `dayIndex(now: Date, launch: string, count: number): number`; `msUntilNextLondonMidnight(now: Date): number`.
- [ ] Step 1: Tests: `dayIndex` is 0 on launch day, 1 next London day, wraps to 0 at `count`, count=1 always 0, date before launch wraps non-negative; 23:30 UTC on a BST summer day is already next London day; DST change days give one-day steps; `msUntilNextLondonMidnight` ≈ 1h at 23:00 London.
- [ ] Step 2: Run → fail.
- [ ] Step 3: Implement using `Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'})`; day difference via `Date.UTC` of the two date keys; positive modulo.
- [ ] Step 4: Run → pass. Commit.

### Task 3: Game state machine
**Files:** Create `src/game/game.ts`; Test `tests/game.test.ts`.
**Interfaces:** Consumes types from Task 2. Produces `MAX_ATTEMPTS = 6`; `GameState { dateKey: string; guesses: string[] /*philosopher ids*/; status: 'playing'|'won'|'lost' }`; `newGame(dateKey): GameState`; `applyGuess(state, correctId, guessId): GameState` (pure; ignores duplicates and guesses after end); `cluesUnlocked(state): number` (0..5 = wrong guesses count, capped at 5); `guessCount(state): number`.
- [ ] Step 1: Tests: correct first guess → won, count 1; 5 wrong then correct → won in 6; 6 wrong → lost with 5 clues unlocked; duplicate guess ignored; guess after end ignored; clues unlocked equals wrong guesses.
- [ ] Step 2: Run → fail. Step 3: Implement. Step 4: Run → pass. Commit.

### Task 4: Clue formatting and storage
**Files:** Create `src/game/clues.ts`, `src/game/storage.ts`; Test `tests/clues.test.ts`, `tests/storage.test.ts`.
**Interfaces:** Produces `formatYears(birth: number|null, death: number|null): string` ("428 BCE – 348 BCE", "Unknown" when both null); `buildClues(p: Philosopher): Clue[]` where `Clue { label: string; kind: 'text'|'list'; value: string|string[] }`, always 5 items in fixed order, empty/null → "Unknown"; `loadGame(storage: Storage, dateKey: string): GameState`, `saveGame(storage: Storage, state: GameState): void` (key `gtp:game`).
- [ ] Step 1: Tests: BCE/CE formatting; Laozi-like nulls give "Unknown" in clues 1–2; empty works array gives "Unknown"; `loadGame` returns `newGame` for stale date, missing key, and corrupted JSON; round-trips a valid save.
- [ ] Step 2–4: fail → implement → pass. Commit.

### Task 5: Data export script
**Files:** Create `scripts/export-data.ts`, `scripts/portrait.ts`; Test `tests/portrait.test.ts` (pure helper only).
**Interfaces:** Produces `public/data.json` as `GameData { passages: Passage[] (sorted by dailyOrder); philosophers: Philosopher[] }`; `pickPortrait(summary: WikiSummary): {url: string; credit: string} | null` pure helper.
- [ ] Step 1: Test `pickPortrait`: uses `thumbnail.source` (or `originalimage.source`), credit links to the page `content_urls.desktop.page`; null when no image.
- [ ] Step 2–3: Implement export: read `DATABASE_URL`, query both tables (only `verification_status = 'verified'`), fetch `https://en.wikipedia.org/api/rest_v1/page/summary/{name}` per philosopher with a descriptive User-Agent, map snake→camel, write JSON. Missing portrait → null (does not fail).
- [ ] Step 4: Run with the Neon connection string supplied via env (obtain via the Neon tool; never commit) → `data.json` has 35 passages, 21 philosophers; commit `public/data.json` (public data).

### Task 6: UI and branding
**Files:** Create `src/ui/render.ts`, `src/ui/dropdown.ts`, `src/ui/popup.ts`, `src/ui/share.ts`, `src/style.css`, `src/config.ts` (`LAUNCH_DATE`, `GOATCOUNTER_CODE`), `src/AGENTS.md` update, modify `src/main.ts`, `index.html`.
**Interfaces:** Consumes Tasks 2–4. `main.ts` loads `data.json`, computes today's passage, loads/saves state, wires render. `renderReveal(p, passage)` shows portrait top + "Name (birth–death)" caption; `showResultPopup(state, passage, philosopher, msToNext)`; `buildShareText(state, dateKey): string`.
- [ ] Step 1: Test `buildShareText` (win in 3 shows 🟥🟥🟩⬜⬜⬜-style line + guess count; loss shows X/6).
- [ ] Step 2: Implement UI: header with logo/name, passage card, searchable combobox of all philosophers (keyboard accessible, excludes already-guessed), attempt dots, clue cards that animate in, reveal card then popup (win/loss text per spec, countdown, share button, explanation block on loss), portrait `onerror` → initials placeholder. Palette: parchment bg, indigo ink, gold accent; serif display + sans body.
- [ ] Step 3: Add GoatCounter script tag using `GOATCOUNTER_CODE` (skipped when placeholder).
- [ ] Step 4: `npm run typecheck && npm test && npm run build` pass; click through win, loss, refresh-persistence and mobile width in the browser. Commit.

### Task 7: Repo, deploy, README
**Files:** Create `.github/workflows/deploy.yml`, `README.md`.
- [ ] Step 1: Workflow: on push to `main`, `npm ci`, test, build, `actions/upload-pages-artifact`, `actions/deploy-pages`; permissions `pages: write`, `id-token: write`.
- [ ] Step 2: README: what it is, how to run, how to refresh data (`DATABASE_URL=... npm run export-data`), how passages loop, GoatCounter setup, note that answers are visible in `data.json`.
- [ ] Step 3: `gh repo create danyakir/guess-the-philosopher --public --source . --push`; enable Pages with Actions source (`gh api -X POST repos/danyakir/guess-the-philosopher/pages -f build_type=workflow`); watch the run until green; open the live URL and verify.
