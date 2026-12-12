# Stellarium integration plan and implementation

## Integration contract

One observer state is the source of truth for all sky rendering:

- Latitude and longitude: decimal degrees in the UI, converted to radians for the engine.
- Elevation: metres above sea level.
- Observation time: local browser input converted to UTC milliseconds, then Modified Julian Date (MJD) for the engine.
- View direction: azimuth and altitude in degrees in the UI, converted to radians.
- Field of view: degrees in the UI, converted to radians.

The selected object's catalogue RA/Dec are transformed by the engine from ICRF
to CIRS and then to OBSERVED horizontal coordinates. The UI must not invent
coordinates or derive a target's altitude/azimuth from a static demonstration
value.

## Deployment design

1. GitHub Actions checks out the application and a pinned Stellarium Web Engine
   source revision.
2. The workflow builds the engine JS/WASM with Emscripten and SCons.
3. The matching upstream sample sky-data directory is copied into the static
   deployment output.
4. The build verifies the engine files and required data-source metadata before
   running TypeScript checks, unit tests, and Vite production build.
5. The deploy job publishes the complete `dist/` directory to GitHub Pages.

The generated engine binaries are intentionally not committed to Git. The build patches the pinned upstream SCons flags to export `_free` and `_malloc` from WASM; the upstream JavaScript object bridge needs them to release temporary memory, and current Emscripten versions do not expose them implicitly.

## Data and geographic constraints

The bundled upstream `apps/test-skydata` catalogue is an integration-test
dataset, not the complete Gaia or deep-sky database. It contains real catalogue
records and survey tiles but has a limited coverage/depth. The app reports
engine/data loading status and does not present a synthetic star pattern as
real Stellarium data.

The sample Guéreins landscape is located in France. It is registered as an
optional demonstration and remains disabled by default. It must not be used as
a substitute for a terrain/horizon profile matching the observer coordinates.
A Korea-specific landscape and horizon profile is a later data-acquisition
milestone.

## Verification checklist

- [ ] GitHub Actions builds the pinned JS and WASM assets.
- [ ] Required star, constellation, DSO, Milky Way, solar-system, and sample
      landscape metadata files are present in the deployment artifact.
- [ ] TypeScript check and unit tests pass.
- [ ] GitHub Pages deployment succeeds.
- [ ] Browser smoke test confirms the WASM initializes, the canvas renders,
      catalogues and the default Guéreins landscape load, observer controls move
      the view, and clicking a celestial object updates RA/Dec/Alt/Az.
- [ ] A location-matched landscape is added only after its horizon metadata and
      azimuth orientation are validated.

## Upstream references

- Stellarium Web Engine: https://github.com/Stellarium/stellarium-web-engine
- Engine example: `apps/simple-html/stellarium-web-engine.html`
- Engine test sky data: `apps/test-skydata/`
- Engine licence: `LICENSE-AGPL-3.0.txt`
