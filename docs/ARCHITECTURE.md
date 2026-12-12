# Architecture

## Runtime boundaries

- `src/components` contains UI-only components.
- `src/physics` contains deterministic numerical functions and typed inputs/outputs.
- `src/workers` is reserved for moving heavy FFT/control work off the main thread before increasing simulation resolution.
- `public/stellarium` is reserved for locally hosted Stellarium Web Engine artifacts. Do not commit large sky catalogs or assets unless their license and size are appropriate.

## Import rules

1. UI may import physics APIs.
2. Physics must never import React, DOM, or Three.js.
3. Three.js components receive numeric arrays and do not calculate atmospheric physics.
4. Sky-engine integration must be isolated behind an adapter with explicit loading/error states.

## GitHub Pages path safety

Vite uses the exact repository base `/Adaptive.Optics2/`. Runtime assets must use `import.meta.env.BASE_URL` or Vite-managed imports; avoid hard-coded root-relative asset paths. The workflow uploads only `dist/` using GitHub Pages artifact actions. No `gh-pages` branch or manual `dist` commit is needed.

## Failure isolation

- Missing Stellarium assets must not prevent the optics UI from mounting.
- WebGL failure must replace only the affected 3D panel with a readable message.
- Numerical exceptions must be caught at the simulation boundary and shown in the control panel.
- `index.html` owns the invariant that `#root` exists.
