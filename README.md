# GitNeuro

Your GitHub activity as a living neural network. Every repository is a **root**, every commit grows its own
**branch** off that root, and the whole thing sits inside a glowing wireframe brain that beats like a heart.

**Fully client-side.** No server, no database, no login. You paste a GitHub Personal Access Token once; it stays in
your browser and the app talks to `api.github.com` directly.

---

## Quick start

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # static site in dist/
npm run check      # type-check
```

1. Open the app and press **Connect GitHub**.
2. Paste a token ([github.com/settings/tokens](https://github.com/settings/tokens)):
   - **Fine-grained (recommended):** read-only, *Contents* and *Metadata*.
   - **Classic:** `repo` scope for private repos, `public_repo` for public only.
3. Your repos load and the brain grows.

## Features

- **Demo mode:** press *Try the demo* on the start screen to explore sample data without a token.
- **Collapsible panels:** the left (repos) and right (commit stream) panels collapse via the edge tabs; on phones only one opens at a time. State is remembered.
- **Repo detail:** selecting a repo shows stars, forks, a 12-week activity chart and recent authors, plus a link to GitHub.
- **Commit search:** filter the stream by message, author or sha.
- **Real line stats:** `+/-` counts are fetched lazily for the commits you scroll into view (one request each, cached).
- **Filters (Settings):** history range (all time / 12 months / 90 / 30 days), and whether to include private repos, forks and archived repos.
- **API quota:** remaining GitHub rate limit is shown in the bottom bar and settings.
- **Screenshot:** the camera button saves the brain as a PNG.
- **Scanline overlay** can be switched off in Settings.

## What you see

| Element | Meaning |
| --- | --- |
| Root on the cortex | One repository |
| Branch / twig / glowing tip | One commit (up to 500 per repo) |
| Position along the trunk | Age: oldest commits near the root, newest at the tip |
| Brightness of a branch | Recency of the commit |
| Colour | Repo's primary language |
| Heartbeat (lub-dub every 1.7s) | Whole scene pulses; a ripple travels brainstem to cortex |
| Cascades | Signals spreading through the neuron network |
| Side displays | ECG, language donut, repo radar, 35-day activity bars, counters |

The 16 newest commits per repo are hoverable nodes (sha, message, author).

## Controls

- **Rotate / zoom:** drag and scroll, or use the bar at the top.
- **Keyboard:** arrow keys rotate, `+` / `-` zoom, `R` resets, `Space` toggles auto-rotate.
- **Pick repos:** eye icon per repo in the sidebar, plus **All / None / Top 5 / Top 10**. Remembered per browser.
- **Select a repo:** click its root or its row; the commit stream shows its 60 newest commits.
- **Performance mode (HQ / Lite):** button in the top bar. Lite drops bloom, dust and half the neurons. It switches on
  automatically if the frame rate stays below about 28 fps.

## Live commit flash

With **Live commit flash** on (Settings, default on) the app checks visible repos for new commits every minute using
conditional requests (`ETag`), so unchanged repos cost no API quota. A new commit:

- grows one new branch at the tip (existing branches never move),
- flares the repo and fires a cascade from its root,
- shows a toast.

Polling pauses while the tab is hidden and backs off for 10 minutes if GitHub rate-limits the token.

## Data and limits

- Loads up to **40** most recently pushed repos (forks and archived excluded) and **500 commits per repo**
  (`MAX_LIMBS` in `src/components/brain/data.ts`, `maxRepos` / `commitLimit` in `src/lib/github.ts`).
- A repo with more than 500 commits shows its newest 500 as branches (pagination stops at the cap).
- Commit lists are cached per repo in `localStorage` and refetched only when the repo's `pushed_at` changes.
  **Refresh all data** in Settings bypasses the cache.
- The commit stream has no +/- line counts (GitHub's list endpoint does not return them).

## Security

The token is stored in `localStorage` (`git-neural:pat`) and sent only to `api.github.com`. Anything that can run
script in this page, or anyone with access to your browser profile, can read it. So:

- use a **fine-grained, read-only** token,
- press **Disconnect** on shared machines (it removes the token and the cache),
- never host this on a domain that serves untrusted scripts.

## Project layout

```
src/
  lib/github.ts               token store, GitHub client, pagination, ETag polling, cache
  hooks/useBrainData.ts       loads repos + commits (React Query)
  hooks/useLiveCommits.ts     live polling, new-commit events
  components/brain/
    data.ts                   GitHub data -> BranchData (model, no React)
    brainModel.ts             shape math: cortex, neurons, fibres, trees, limbs (no React)
    pulse.ts                  shared heartbeat + flare events
    BrainScene.tsx            canvas, bloom, quality, FPS guard
    Brain.tsx                 camera, controls, lighting-free scene composition
    BrainMesh.tsx             wireframe brain, neuron network, cascades, glass shells
    NeuralBranch.tsx          one repo: trunk, commit limbs, tips, hover cards
    Ambient.tsx, Core.tsx     rings, dust, central hub
  components/dashboard/       sidebar, commit stream, instruments, settings, HUD
  pages/                      Home, Dashboard
```

Stack: React 19, Vite, TypeScript, Tailwind, three.js with `@react-three/fiber`, `drei` and `postprocessing`,
React Query.

## Deploy

It is a static site (`dist/`), so any static host works.

- **Vercel:** import the repo; `vercel.json` already rewrites all routes to `index.html`.
- **Render:** `render.yaml` defines a static site (`npm ci && npm run build`, publish `dist`).
- **Anywhere else:** serve `dist/` with a fallback to `index.html`.

No environment variables are needed.
