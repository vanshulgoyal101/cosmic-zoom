# Cosmic Zoom — Architecture

## Overview

Cosmic Zoom is a fully client-side React application that renders an interactive
"powers of ten" journey through physical scale. A single shared context drives a
Matter.js physics world, a Web Audio soundscape, and a scientific HUD, all keyed
off one continuous logarithmic `zoom` value.

```
┌─────────────────────────────────────────────────────────────┐
│ App.tsx → ZoomProvider (hooks/useSharedState)                 │
│                                                               │
│   zoom (−18 … 26)  ──derived──▶ activeTier (useMemo)          │
│        │                                                      │
│        ├── Canvas ──▶ Matter.js world + custom draw layer     │
│        │      └── services/PhysicsTiers.ts (setup/update/spawn)│
│        ├── services/AudioEngine.ts (reactive Web Audio)       │
│        ├── DataHUD (getScaleDetails readout)                  │
│        ├── ScaleController (log zoom slider)                  │
│        └── SettingsPanel (entropy / gravity / spawn)          │
└─────────────────────────────────────────────────────────────┘
```

## The scale model — `utils/scale.ts`

All scale logic is pure and unit-tested:

- `ZOOM_MIN` / `ZOOM_MAX` — the inclusive bounds of the log-scale axis.
- `scaleTiers` — the seven `ScaleTier` definitions (id, zoom range, unit,
  comparison, description, colors). Boundaries are contiguous and non-overlapping.
- `clampZoom(zoom)` — clamps a value into range.
- `tierForZoom(zoom)` — resolves the tier containing a zoom level.
- `wrapZoom(zoom)` — wraps around the axis for continuous auto-zoom.
- `getScaleDetails(zoom)` — the precise scientific unit/symbol and a real-world
  size comparison for the current zoom (used by the HUD).

## Shared state — `hooks/useSharedState.tsx`

`ZoomProvider` exposes zoom, auto-zoom, zoom speed, volume/mute, entropy, gravity,
reset, and spawn requests through `useZoom()`. Key design points:

- `setZoom` funnels through `clampZoom`.
- `activeTier` is **derived** from `zoom` with `useMemo` (no duplicated state, no
  set-state-in-effect).
- Auto-zoom advances via `requestAnimationFrame`, using `wrapZoom` to loop.

## Physics — `services/PhysicsTiers.ts` & `components/Canvas.tsx`

`PhysicsTiers.ts` defines, per tier, a `setup`/`update`/`spawnElement` manager
that builds the Matter.js bodies and constraints (quark confinement, atomic
orbits, molecular meshes, cells, macro gravity, planetary orbits, galactic webs).
A shared `customRenderData` structure carries orbit paths, trails, and bond lists
to the renderer.

`Canvas.tsx` runs the Matter.js engine and a `requestAnimationFrame` render loop
that applies the logarithmic scale transform and calls a set of custom draw
helpers (`drawLocalAestheticExtras`, `drawCustomBody`, `drawBodyTrail`,
`drawConstraints`, `drawRipples`). These helpers are hoisted function declarations
grouped after the render effect; the effect's call region is annotated for the
`react-hooks/immutability` rule since call order precedes textual declaration.

## Audio — `services/AudioEngine.ts`

A lazily-initialized `AudioContext` (autoplay-policy safe, muted by default) drives
layered oscillators whose gains and frequencies are shaped per tier to give each
scale a distinct texture.

## Testing

`src/utils/scale.test.ts` exhaustively verifies the scale model: tier-data
integrity, clamping, tier lookup at boundaries, wrap-around, and `getScaleDetails`
across every integer zoom level. Physics/audio/render layers are inherently
imperative and are validated manually.

## Extending

- **New tier:** add a `ScaleTier` in `utils/scale.ts`, a `PhysicsTierManager` in
  `PhysicsTiers.ts`, and `getScaleDetails` entries for its zoom range.
- **New readout:** extend `getScaleDetails` (and its test).
- **Deployment:** set the canonical origin in `index.html`, `public/robots.txt`,
  and `public/sitemap.xml`, then `npm run build` and serve `dist/`.
