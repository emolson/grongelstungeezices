# Grongel Stungeez Ice Tracker

A lightweight, client-side interactive dashboard that tracks **Starter Ices** and **Bench Ices** for any NFL Sleeper fantasy league — built with React, TypeScript, Vite, and Tailwind CSS.

No backend or API keys required. Both `api.sleeper.app/v1` and `api.sleeper.com/stats/nfl` are queried directly from the browser with local IndexedDB caching.

## Default League

Pre-configured to load **Grongel Stungeez** (`1374445004717576192`), or paste any Sleeper League ID or full URL (`https://sleeper.com/leagues/<id>/matchup`) into the search bar.

## Ice Rules

- **Starter Ice:** Any player in a starting lineup slot (or an empty starter slot) who scores `<= 0` fantasy points in a scored week — for any reason (injury, bye, inactive/DNP, empty slot, or negative points).
- **Bench Ice:** Any player on the bench who scores `<= 0` fantasy points **AND** participated in that week's NFL game:
  - Individual players (`QB`, `RB`, `WR`, `TE`, `K`, `DL`, `LB`, `DB`, etc.): `gp >= 1` **AND** `off_snp + def_snp + st_snp >= 1` (any snap counts, including special teams).
  - Team Defenses (`DEF`): `gp >= 1` (Sleeper does not publish snap counts for Team D/ST).
- **Unscored Weeks:** Weeks without finalized scores (e.g., an active Week 17 before games finish) are automatically skipped.
- **Regular Season vs. Playoffs:** Uses your league's `playoff_week_start` setting so you can toggle between All Weeks, Regular Season, and Playoffs.

## Features

- Sortable Team Ice Leaderboard with proportional Starter vs. Bench bars
- Slide-over team detail drawer with week-by-week activity strip
- Filterable & sortable Ice Log (phase, type, team, week, position)
- One-click **Copy Chat Summary** formatted for Sleeper league chat
- **Export CSV** for the currently filtered events
- Shareable URLs (`?league=<id>&phase=<all|regular|playoffs>`)
- Previous season switcher (when Sleeper provides `previous_league_id`)

## Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Checks & Build

```bash
npm test          # Run Vitest unit tests
npm run typecheck # Run TypeScript strict checks
npm run build     # Build static bundle into dist/
```

## Live Hosting (Firebase)

Hosted on **Firebase Hosting**:

- **Live URL:** https://grongel-ices.web.app
- **Project ID:** `grongel-ices`

To rebuild and re-deploy updates:

```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting --project grongel-ices
```

Or run the combined script:

```bash
npm run deploy
```
