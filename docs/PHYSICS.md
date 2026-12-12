# Physics model and validation notes

## Atmospheric phase screen — von Karman spectrum

The phase generator synthesizes a real-valued random screen from Hermitian-symmetric complex Gaussian Fourier coefficients using

`W_phi(kappa) = 0.023 r0^(-5/3) (kappa^2 + kappa0^2)^(-11/6) exp(-(kappa l0)^2)`,
with `kappa0 = 2 pi / L0`. The finite realization is calibrated against the inertial-range Kolmogorov structure function `D_phi(rho)=6.88(rho/r0)^(5/3)`. The phase is in radians at the reference wavelength; the pupil phase is scaled by `550 nm / wavelength` during image formation.

The screen is translated with frozen flow using the configured wind speed and direction. The current implementation is a single periodic layer on a 64×64 grid. Multi-layer altitude-dependent turbulence, scintillation, finite exposure integration, and subharmonic low-frequency extension remain future work. The periodic boundary and finite grid limit the largest represented scales.

## Shack–Hartmann approximation

The current WFS uses sampled phase gradients and an actuator-to-slope interaction matrix. It is not yet a propagated lenslet spot-array centroid sensor and does not yet include photon/read noise, spot truncation, obscuration, or centroid validity masks.

## Deformable mirror

The mirror is a zonal Gaussian influence-function basis. A regularized least-squares system is solved by coordinate descent. It is a numerical educational model, not a hardware-calibrated reconstructor. The residual piston is removed; tip/tilt is not artificially removed from the residual.

## Image formation

Fraunhofer PSF is proportional to `|FFT(A exp(i phi))|^2`. The ideal reference retains the finite circular pupil and Airy diffraction pattern. Strehl and RMS are numerical model outputs and require calibration/ensemble validation before scientific interpretation.

## Required validation before scientific claims

- Verify phase structure-function slope near 5/3 over the inertial range across many seeds.
- Verify Fried-parameter normalization and wavelength scaling.
- Verify FFT energy conservation and Airy first-zero radius `1.22 lambda / D`.
- Verify DM residual decreases for known low-order aberrations.
- Verify WFS slope sign and scale using pure tip/tilt and defocus.
- Verify closed-loop stability under explicit delay, noise, and gain sweeps.

Do not interpret current values as observatory-grade predictions.
