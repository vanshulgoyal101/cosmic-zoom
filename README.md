# Cosmic Zoom

**An interactive "powers of ten" physics sandbox.** Zoom continuously across 44
orders of magnitude — from quarks and gluons up through atoms, molecules, cells,
the human scale, planets, and galaxies — with real [Matter.js](https://brm.io/matter-js/)
physics and reactive audio at every tier.

Built with React 19, TypeScript, Vite, and Matter.js.

---

## Features

- **Seven physics tiers** from Quantum Subatomic (10⁻¹⁸ m) to Galactic & Beyond
  (10²⁶ m), each with its own bodies, forces, and aesthetic.
- **Continuous logarithmic zoom** with an auto-zoom mode that loops the whole
  scale, plus a manual slider.
- **Live scientific HUD** showing the current unit, symbol, and a real-world size
  comparison for the exact zoom level.
- **Reactive audio engine** that shapes an ambient soundscape per tier.
- **Interactive spawning**, adjustable entropy, and toggleable gravity.

---

## Getting started

```bash
npm install
npm run dev
```

Open the printed URL, drag the zoom slider (or enable auto-zoom), and explore.

---

## Scripts

| Script              | Purpose                                      |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Vite dev server with HMR.                    |
| `npm run build`     | Type-check (`tsc -b`) then production build. |
| `npm run preview`   | Preview the production build.                |
| `npm run test`      | Run the Vitest suite in watch mode.          |
| `npm run test:run`  | Run the suite once (CI mode).                |
| `npm run coverage`  | Run tests with a V8 coverage report.         |
| `npm run lint`      | ESLint over the project (clean).             |

---

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). In short:

```
App.tsx
 └─ ZoomProvider (hooks/useSharedState)  ── shared zoom/audio/physics state
      ├─ utils/scale.ts   pure scale model: tiers, clamp/tier/wrap, scale details (tested)
      ├─ Canvas           renders the Matter.js world + custom draw layer
      │    └─ services/PhysicsTiers.ts   per-tier world setup/update/spawn
      ├─ services/AudioEngine.ts         reactive Web Audio soundscape
      ├─ DataHUD          scientific readout for the current zoom
      ├─ ScaleController  logarithmic zoom slider
      └─ SettingsPanel    entropy / gravity / spawn controls
```

The **scale model** (tier boundaries, zoom clamping, tier lookup, auto-zoom
wrap-around, and per-zoom scientific details) is fully extracted into
`src/utils/scale.ts` as pure functions, and `activeTier` is derived from `zoom`
via `useMemo` rather than duplicated in state.

---

## SEO

`index.html` ships a full SEO baseline: descriptive title, meta description,
keywords, canonical URL, Open Graph + Twitter cards, `theme-color`,
`WebApplication` JSON-LD, and a `<noscript>` fallback, plus `public/robots.txt`
and `public/sitemap.xml`. Update the origin (`https://cosmic-zoom.pages.dev`) to
match your deployment.

---

## Testing

**Vitest** (node environment) covers the pure scale model:

- `src/utils/scale.test.ts` — tier data integrity, `clampZoom`, `tierForZoom`,
  `wrapZoom`, and `getScaleDetails` across the entire range.

```bash
npm run test:run
```

---

## Tech stack

React 19 · TypeScript · Vite 8 · Matter.js · Web Audio API · Vitest.
