# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workflow rules

- A full rebuild is in progress. Read `TODO.md` first: it holds the phases, current status and decisions. Update it on every branch.
- One feature branch off `main` per task, conventional commits (`feat:`, `fix:`, `chore:` …). Merge into `main` locally with `--no-ff` only after the user approves.
- Never push without asking: pushing `main` deploys the live site.
- If anything is unclear, ask the user; don't assume.
- Rollback point for the pre-rebuild app: tag `legacy-v1`.

## Overview

React 18 + TypeScript + Vite PWA for randomly picking audio drama (Hörspiel) episodes. UI text is German. Currently ships two series: "Die drei ???" (`ddf`) and "Die drei ??? Kids" (`ddf-kids`).

## Commands

```bash
npm run dev      # Start dev server (port 3000)
npm run build    # TypeScript compile + Vite build (runs tsc -b first) — use this to type-check
npm run preview  # Preview production build
```

There is no test suite. `npm run lint` is defined but ESLint is neither installed nor configured, so it currently fails; use `npm run build` for verification.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and deploys `dist/` to GitHub Pages (served on a custom domain, so `base` in `vite.config.ts` is `/`).

## Architecture

**State Management**: Zustand store (`src/store/useAppStore.ts`) with persist middleware. Only `currentSeries` and `favorites` are persisted to localStorage under key `audiobook-picker-storage`; `episodes`, `selectedEpisode`, loading/error state are transient. Favorites are stored per series as `Record<seriesId, episodeNumber[]>`. Changing the persisted shape affects existing users' saved data.

**Routing**: `src/App.tsx` renders two different route trees depending on `currentSeries`: with no series selected, every path redirects to `/series-select`; otherwise `/`, `/favorites`, `/series-select` are available inside `Layout`.

**Series System**: Registry pattern in `src/config/series/`. Each series is a config file exporting a `SeriesConfig` (`src/types/Series.ts`). To add a new series:
1. Create config file `src/config/series/mySeries.ts`
2. Add episode JSON to `public/data/episodes/mySeries.json` and images/logo under `public/assets/<id>/`
3. Register in `src/config/series/index.ts` (`seriesRegistry`, keyed by series id)

Asset/data paths in series configs must be prefixed with `import.meta.env.BASE_URL` (see existing configs) — the README example without it is outdated.

**Data Flow**: `useEpisodes` fetches the current series' `dataFile` whenever `currentSeries` changes and writes into the store. Episode images resolve as `imageFolder` + `/` + episode `image`. `episodeNumber` is a zero-padded string (e.g. `"001"`) and is the identifier used for favorites.

**Components**: Named exports (not default; `App` is the exception). CSS modules for styling (`*.module.css`). Reusable UI lives in `src/components/common/`, each component in its own folder with an `index.ts` barrel.

**Hooks**: `src/hooks/` — `useSeries` (series selection), `useEpisodes` (data loading), `useFavorites` (favorites for current series).

## Import Patterns

```typescript
// Named exports from components
import { Layout } from './components/Layout/Layout';
import { Button } from './components/common';

// Types
import type { Episode, SeriesConfig } from './types';

// Hooks
import { useSeries, useEpisodes } from './hooks';
```
