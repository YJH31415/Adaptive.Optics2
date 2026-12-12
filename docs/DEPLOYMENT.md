# Development and deployment

## Local development

```bash
git clone https://github.com/YJH31415/Adaptive.Optics2.git
cd Adaptive.Optics2
npm install
npm run dev
```

Before pushing, run:

```bash
npm run typecheck
npm run test
npm run build
```

## GitHub Pages

1. Open the repository Settings.
2. Select Pages.
3. Set Build and deployment source to GitHub Actions.
4. Push to `main` or run the workflow manually from Actions.
5. Confirm the `Build and deploy to GitHub Pages` workflow has green build and deploy jobs.
6. Open `https://yjh31415.github.io/Adaptive.Optics2/`.

The Vite `base` value is deliberately set to `/Adaptive.Optics2/`. Do not change it to `/` for this project-site URL. Use Vite's `import.meta.env.BASE_URL` for runtime assets.

## Enabling Stellarium Web Engine

The application does not bundle upstream engine binaries or sky catalogs. To enable the real engine:

1. Review the official Stellarium Web Engine repository and AGPL-3.0/commercial licensing terms.
2. Build the official engine using its documented Emscripten and SCons toolchain (`make js`).
3. Place the matching `stellarium-web-engine.js` and `stellarium-web-engine.wasm` files in `public/stellarium/`.
4. Provide a compatible star catalog URL. Optional sky-culture and deep-sky-object URLs may also be configured.
5. In repository Settings → Secrets and variables → Actions → Variables, add `VITE_STELLARIUM_STARS_URL`, and optionally `VITE_STELLARIUM_SKYCULTURE_URL` and `VITE_STELLARIUM_DSO_URL`.
6. Push to `main` so Actions embeds those public URLs at build time.

Use repository Variables, not Secrets, for these URLs: Vite embeds `VITE_` values in the public browser bundle. The data endpoints must use HTTPS and allow CORS from the GitHub Pages origin. The JavaScript and WASM files must be from the same engine build.

If engine files or the star catalog are unavailable, the UI deliberately keeps the labelled fallback star map rather than presenting an empty canvas as a successful connection.
