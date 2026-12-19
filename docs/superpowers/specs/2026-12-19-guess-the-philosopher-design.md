# Guess the Philosopher — Design

## Intent
A free, daily guessing game. Each day shows one passage by a philosopher; the player picks the author from a list. Wrong guesses unlock clues. Hosted as a static site on GitHub Pages (no server cost). Owner knows TypeScript/Node best, so everything is TypeScript.

## Goals
- Daily passage, same for everyone, day rolls over at midnight **Europe/London**.
- Passage count is arbitrary (35 now, 365 planned): day N shows passage `((daysSinceLaunch) mod count)`, ordered by `daily_order`; after the last one it loops to the first. Nothing hardcodes the count.
- 6 attempts: one with no clue, then one after each clue: (1) birth–death years, (2) birthplace, (3) major works, (4) major ideas, (5) biography. Guess via searchable dropdown of all philosophers (no need to know full names).
- End of game: reveal card first (portrait at top, name beside birth/death, Wikipedia-style), then a popup: win → "You made it in X guesses"; loss → who it was plus the passage explanation (explanation, source, translator).
- WikiTrivia-like slick feel (cards, rounded, soft shadows, motion) with our own palette, name and logo.
- Visit counts via GoatCounter (free, cookieless).
- Save today's game in browser localStorage so refresh doesn't reset it (no streaks for now).

## Non-goals / anti-goals
No backend, accounts, streaks, or hiding answers from dev tools (data is public in the shipped JSON). Must not clone WikiTrivia's branding. No DB credentials in the repo.

## Constraints
Public repo `danyakir/guess-the-philosopher`, GitHub Pages. Data source: Neon project `guess-the-philosopher` (tables `passages`, `philosophers`; 35/21 rows today). No image column → portraits fetched from Wikipedia at export time. Some philosophers have null dates/birthplace (e.g. Laozi) → show "Unknown" placeholder.

## Approaches
1. **Vite + vanilla TypeScript, export script to JSON (chosen).** Typed, no framework weight, simple Pages deploy.
2. React/Vite: heavier than needed.
3. Daily Action publishing only today's passage: hides answers but adds fragility. Possible later.

## Decisions
- Stack: TypeScript, Node, Vite, Vitest, tsx; `pg` for the export script (`DATABASE_URL` env, never committed).
- `scripts/export-data.ts` writes `public/data.json` (passages sorted by `daily_order`, philosophers, portrait URL + credit from Wikipedia REST API). Re-run and push when the DB grows.
- Launch date is a constant in `src/config.ts` (day 1 = launch day, London time).
- Deploy: GitHub Actions workflow builds and publishes to Pages.
- Every directory with code gets an `AGENTS.md` (purpose, conventions); root `AGENTS.md` covers repo-wide rules.
- GoatCounter code is a config value; placeholder until the owner creates the account.

## Left to the builder
Palette/typography/logo (warm parchment, deep indigo, gold accent proposed), animation details, Laozi placeholder wording, share-text format.
