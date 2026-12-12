# Physics model and validation notes

## Atmospheric phase

The first prototype uses a finite sum of spatial Fourier modes with a Kolmogorov-like high-frequency power-law envelope. Strength is scaled approximately as `(0.14 m / r0)^(5/6)`. A periodic phase screen is translated using a one-dimensional frozen-flow shift.

This is a visualization-grade surrogate, not a statistically rigorous von Karman generator. A research-grade implementation must generate complex Gaussian Fourier coefficients with PSD

`W_phi(kappa) = 0.023 r0^(-5/3) (kappa^2 + L0^(-2))^(-11/6)`

with explicit outer scale `L0`, optional inner scale `l0`, correct FFT frequency spacing, Hermitian symmetry, wavelength scaling, and ensemble tests against the expected phase structure function.

## Shack-Hartmann approximation

The prototype samples finite-difference phase gradients at subaperture locations and builds an actuator-to-slope interaction matrix from the Gaussian influence functions. A regularized least-squares system is solved by coordinate descent. This is a slope-reconstruction/control approximation, not a full Shack-Hartmann spot-centroid detector. A physical sensor should compute each lenslet spot centroid from propagated subaperture intensity and include photon/read noise, spot truncation, obscuration, and centroid validity masks.

## Deformable mirror

The mirror is a zonal Gaussian influence-function basis. The controller fits the negative measured slope vector using a regularized interaction matrix. This is not a hardware-calibrated reconstructor. A validated implementation should build `D` from actuator poke responses and solve `(D^T W D + lambda I)a = -D^T W s` using stable factorization or a validated iterative solver.

## Image formation

Fraunhofer PSF is proportional to `|FFT(A exp(i phi))|^2`. The ideal reference must retain the finite circular pupil and its Airy diffraction pattern. The app must not treat an ideal star as a zero-size pixel.

## Required validation before scientific claims

- Verify phase structure-function slope near 5/3 over the inertial range.
- Verify Fried-parameter normalization and wavelength scaling.
- Verify FFT energy conservation and Airy pattern against first-zero radius `1.22 lambda / D`.
- Verify DM residual decreases for a known low-order aberration.
- Verify WFS slope sign and scale using pure tip/tilt and defocus.
- Verify closed-loop stability under explicit delay, noise, and gain sweeps.

Displayed values are relative until these calibrations are implemented. Do not interpret current RMS or Strehl values as observatory-grade predictions.
