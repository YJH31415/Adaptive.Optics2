# Implementation status

## Implemented in the current baseline

- React + TypeScript + Vite single-page application.
- Repository-site base path and GitHub Pages Actions workflow.
- Runtime React error boundary and isolated WebGL failure message.
- Web Worker for simulation calculations.
- Deterministic Fourier-mode phase-screen surrogate with periodic frozen-flow translation.
- Finite-difference Shack-Hartmann slope sampling.
- Gaussian deformable-mirror influence functions and regularized interaction-matrix least-squares controller.
- Complex-pupil Fraunhofer PSF calculation with a circular pupil.
- Before/after/ideal PSF display, matrix excerpt, metrics, and Three.js surfaces.
- GitHub Actions build of the pinned official Stellarium Web Engine JS/WASM assets and a bundled, pinned upstream sample sky-data set.
- Stellarium observer location/elevation/UTC time, azimuth/altitude/FOV controls, and selected-object coordinate conversion (ICRF → CIRS → OBSERVED).
- Optional Guéreins sample landscape, disabled by default because it is not terrain for the selected observer location.

## Not yet implemented; do not claim as research-grade

- A statistically calibrated von Karman phase-screen generator with explicit outer/inner scales, correct spectral normalization, and ensemble structure-function validation.
- Multi-layer turbulence with altitude, wind vectors, and propagation between layers.
- Full Shack-Hartmann lenslet spot propagation and centroid detection with photon/read noise.
- Hardware-calibrated interaction matrix, tip-tilt stage, controller latency, loop gain, and closed-loop stability analysis.
- A production-grade complex FFT test suite, Airy first-zero validation, and measured Strehl/FWHM comparison.
- Real extended-source astronomical image assets and flux-calibrated convolution pipeline.
- A production-scale Gaia/HiPS star and deep-sky catalogue; the bundled upstream test dataset is intentionally limited.
- A location-matched Korean landscape/horizon dataset and terrain profile. The bundled Guéreins landscape is only a selectable demonstration.
- Browser end-to-end verification of the compiled WebAssembly engine and live data loading on the deployed GitHub Pages URL.
- Browser end-to-end tests on the deployed GitHub Pages URL.

The current phase screen and AO reconstructor are educational numerical approximations. The app labels demonstration sky data and should not be used to make observatory performance claims until the validation items above are completed.

## Recommended next milestones

1. Make the optical core physically calibrated: von Karman PSD, wavelength-dependent Fried parameter, complex FFT validation, and Airy pattern tests.
2. Add the Shack-Hartmann lenslet intensity/centroid model and derive the interaction matrix by actuator poke tests.
3. Add explicit real-time controller dynamics: sample frequency, latency, gain, sensor noise, and actuator stroke limits.
4. Integrate and test Stellarium with actual data sources, time/location/view controls, and selection events.
5. Add real target image assets with provenance/license metadata and convolve them with the computed PSF.
6. Add Playwright smoke tests for route load, canvas creation, simulation controls, worker errors, and production asset paths.


## Stellarium integration notes

The deploy workflow checks out Stellarium Web Engine at commit
`e7ed3c82f3deefc22fc9ad830c0b03f18cfb7c10`, builds its JavaScript/WASM files,
and copies the upstream `apps/test-skydata` resources into the Pages artifact.
The app does not silently use a fabricated star field when these assets are absent:
it displays an explicit engine-loading or connection error instead.

The sample catalogue is useful for integration testing but is not a complete
observational database. The Guéreins landscape is a French sample panorama and
is therefore disabled by default. A real local landscape must be selected only
when a matching horizon dataset exists for the observer coordinates.

The build workflow also patches the pinned upstream SCons configuration to
explicitly export Emscripten's `_free` and `_malloc` functions. The upstream
JavaScript bridge calls these functions to release temporary C strings and
buffers; newer Emscripten versions no longer expose them unless they are listed
in `EXPORTED_FUNCTIONS`.
