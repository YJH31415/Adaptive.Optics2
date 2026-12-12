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
- Optional local Stellarium JS/WASM loader with fallback if the engine or star-catalog URL is missing.

## Not yet implemented; do not claim as research-grade

- A statistically calibrated von Karman phase-screen generator with explicit outer/inner scales, correct spectral normalization, and ensemble structure-function validation.
- Multi-layer turbulence with altitude, wind vectors, and propagation between layers.
- Full Shack-Hartmann lenslet spot propagation and centroid detection with photon/read noise.
- Hardware-calibrated interaction matrix, tip-tilt stage, controller latency, loop gain, and closed-loop stability analysis.
- A production-grade complex FFT test suite, Airy first-zero validation, and measured Strehl/FWHM comparison.
- Real extended-source astronomical image assets and flux-calibrated convolution pipeline.
- Stellarium engine binaries, compatible star catalog, observer/time/view synchronization, object selection callbacks, and live celestial coordinates.
- Browser end-to-end tests on the deployed GitHub Pages URL.

The current phase screen and AO reconstructor are educational numerical approximations. The app labels demonstration sky data and should not be used to make observatory performance claims until the validation items above are completed.

## Recommended next milestones

1. Make the optical core physically calibrated: von Karman PSD, wavelength-dependent Fried parameter, complex FFT validation, and Airy pattern tests.
2. Add the Shack-Hartmann lenslet intensity/centroid model and derive the interaction matrix by actuator poke tests.
3. Add explicit real-time controller dynamics: sample frequency, latency, gain, sensor noise, and actuator stroke limits.
4. Integrate and test Stellarium with actual data sources, time/location/view controls, and selection events.
5. Add real target image assets with provenance/license metadata and convolve them with the computed PSF.
6. Add Playwright smoke tests for route load, canvas creation, simulation controls, worker errors, and production asset paths.
