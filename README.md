# Guess the Philosopher

A free daily game: read a passage, guess the philosopher. Each wrong guess unlocks a clue (years → birthplace → major works → major ideas → biography). Six attempts. A static site on GitHub Pages — no server.

## Run locally
```sh
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## How the daily passage works
Passages are ordered by `daily_order`. Passage #1 shows on `LAUNCH_DATE` (`src/config.ts`), then one per day, **by Israel time (Asia/Jerusalem)**. After the last passage it loops back to #1, so any number of passages works. Change `LAUNCH_DATE` to re-anchor day 1.

## Updating the data (Neon → `public/data.json`)
```sh
DATABASE_URL="postgresql://…" npm run export-data
git add public/data.json && git commit -m "Update data" && git push
```
Pushing to `main` redeploys. The export also fetches portraits from Wikipedia (missing ones fall back to initials). Never commit `DATABASE_URL`.

Note: `data.json` is public, so anyone can read upcoming answers there. That is accepted for a casual game.

## Visit counts (GoatCounter)
1. Create a free site at <https://www.goatcounter.com>.
2. The site code (the part before `.goatcounter.com`) is set in `GOATCOUNTER_CODE` in `src/config.ts` (currently `danyakir`). Empty it to disable counting.

## Deploy
GitHub Pages via Actions (`.github/workflows/deploy.yml`). In the repo: Settings → Pages → Source: **GitHub Actions**.

See `AGENTS.md` for conventions.
