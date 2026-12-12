# Adaptive Optics Simulator

A browser-based adaptive-optics learning and simulation platform. The project separates astronomical sky rendering, atmospheric phase-screen generation, wavefront sensing, deformable-mirror control, Fourier-optics image formation, and visualization.

## Status

The initial foundation includes a responsive 16:9-first interface, a deterministic numerical optics core, a moving von Karman phase screen (frozen-flow approximation), Shack–Hartmann slope sampling, a regularized least-squares deformable-mirror controller, FFT-based PSF generation, 3D views, and GitHub Pages CI/CD.

The Stellarium Web Engine adapter is prepared for locally hosted engine assets. The upstream engine is not bundled automatically: its official build requires Emscripten/SCons and the upstream project is AGPL-3.0. Until the engine assets and data sources are added, the sky panel uses a clearly labelled local fallback star field rather than pretending the engine is connected.

## Development

- Node.js 20+
- `npm ci`
- `npm run dev`
- `npm run typecheck`
- `npm run test`
- `npm run build`

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the Vite app with the repository base path `/Adaptive.Optics2/` and deploys `dist/` to GitHub Pages. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.

## Scientific model and limitations

- Phase screens use a finite-grid von Kármán-like spectral synthesis and Taylor frozen-flow translation. This is a pedagogical numerical model, not a calibrated site-specific atmosphere.
- The current wavefront sensor estimates subaperture phase gradients from the phase screen; it is not a photon-counting detector model.
- The deformable mirror uses Gaussian influence functions and a regularized least-squares fit. It is not a hardware-specific actuator model.
- The PSF is computed from the Fraunhofer diffraction model using a radix-2 FFT. Finite pupil diffraction is retained in the ideal reference.
- Extended-source imagery, photometric calibration, chromatic propagation, scintillation, multi-layer altitude propagation, realistic servo latency, and detector noise require additional validated modules before research-grade use.

## Architecture

See `docs/ARCHITECTURE.md` and `docs/PHYSICS.md`.

## License

Project source: MIT. Stellarium Web Engine is a separate upstream project under AGPL-3.0; its code and assets are not included here. Review upstream license obligations before bundling or modifying it.
