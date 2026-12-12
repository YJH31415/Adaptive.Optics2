# Stellarium Web Engine assets

The GitHub Pages workflow builds the official Stellarium Web Engine and places
its JavaScript and WebAssembly files in this directory at deploy time. It also
copies the matching upstream `apps/test-skydata` sample resources into
`data/`. Generated binaries and catalogue tiles are not committed to this
application repository.

## Runtime data sources

The application registers these sources from the same-origin `data/` directory:

- `stars`: upstream sample star catalogue (limited magnitude, not full Gaia).
- `skycultures/western`: Western constellation figures and labels.
- `dso`: upstream sample deep-sky-object tiles.
- `surveys/milkyway`: Milky Way survey imagery.
- `surveys/sso/moon` and `surveys/sso/sun`: solar-system survey textures.
- `mpcorb.dat` and `CometEls.txt`: sample minor-planet and comet elements.
- `landscapes/guereins`: French sample landscape, registered but hidden by default.

The Web Engine computes the observer-dependent sky view. Latitude/longitude are
passed in radians, elevation in metres, UTC as Modified Julian Date, and view
azimuth/altitude/FOV in radians. Selected-object RA/Dec are converted from ICRF
through CIRS to the observed horizontal frame before display.

## Geographic accuracy

The Guéreins sample landscape is not a Korean landscape and must not be enabled
as if it represented Seoul or another observing site. The default view keeps
that landscape hidden. A location-matched panorama/horizon profile is a separate
data requirement; the current sample dataset does not contain one for Korea.

## Licensing

The engine is distributed under AGPL-3.0 (or a commercial licence from the
upstream copyright holder). The deploy artifact includes the upstream licence
text. Review the AGPL obligations before redistributing a modified engine or
building a public derivative. The catalogue and landscape resources retain
their upstream provenance and are used here as the upstream integration-test
dataset.

Upstream project: https://github.com/Stellarium/stellarium-web-engine
