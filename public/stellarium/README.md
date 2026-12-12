# Stellarium Web Engine assets

This directory is intentionally not populated with third-party binaries. To enable the embedded engine, build the official Stellarium Web Engine and place its matching `stellarium-web-engine.js` and `stellarium-web-engine.wasm` files here. The app loads them from the repository base path at runtime and keeps the fallback sky view if they are missing.

The engine alone is not a complete sky database. Configure `VITE_STELLARIUM_STARS_URL` to a compatible stars data source and optionally `VITE_STELLARIUM_SKYCULTURE_URL` and `VITE_STELLARIUM_DSO_URL`. These endpoints must permit browser CORS requests and be available over HTTPS. Do not point these settings at private or unstable development URLs.

Official upstream project: https://github.com/Stellarium/stellarium-web-engine
License: AGPL-3.0 (or commercial license from upstream). Review obligations before distributing the engine binaries or modified code.
