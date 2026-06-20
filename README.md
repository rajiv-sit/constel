# constel

Constel is a browser-based Cesium visualizer for satellite constellation state, orbit, H3 spatial context, and routing analysis.

It ingests constellation TLE data, propagates satellite state in real time, supports estimator selection across SGP4, Skyfield, Orekit, Kalman EKF, and Kalman UKF concepts, maps ground-side context into H3 cells, and renders the result on a live globe.

![Kuiper constellation with landing stations and UTs in real time](./assets/images/constel.png)

## Purpose

For each satellite in a selected constellation, Constel is intended to answer:

- where the satellite is now
- where it will be in the near future
- what estimator path is preferred for state/orbit work
- what uncertainty or covariance context is available
- how its state relates to H3-backed ground and user-terminal context
- how it participates in visual route chains

The app is currently an engineering and visualization tool, not a production network planner.

## Supported Runtime

Supported constellations for normal use:

- GPS
- Galileo
- GLONASS
- Kuiper

Starlink remains experimental because live upstream access is not reliable in the current environment.

## Architecture Summary

The frontend is a static browser app:

- `index.html` loads Cesium, satellite.js, H3, styles, and the application entrypoint.
- `src/core/` initializes Cesium and orchestrates app state.
- `src/satellite/` loads TLEs, creates satellite entities, updates propagated positions, and displays selected satellite details.
- `src/satellite/estimators/` contains estimator abstractions and SGP4, Skyfield, Orekit, and Kalman-related implementations.
- `src/h3/` contains H3 indexing, candidate search, and overlay rendering.
- `src/ut/` models airborne and maritime user terminals plus landing stations and POPs.
- `src/network/` renders route links, UI helpers, audio feedback, and validation helpers.
- `common/` centralizes shared constants and definitions.
- `server/` contains optional Python and Java backend experiments for Skyfield/Orekit workflows.

Primary documentation lives in `doc/`. Only `README.md` and `AGENTS.md` are intended to remain at the repository root.

## Setup

Install JavaScript dependencies:

```bash
npm install
```

Optional backend checks require Python. Maven is required only for Java/Orekit tests.

## Run

Start the static app from the repository root:

```bash
npm run dev
```

Open:

```text
http://localhost:8002
```

If Python is not aliased as `python3` on Windows, run the equivalent directly:

```powershell
python -m http.server 8002
```

## Visualizer Usage

1. Select a constellation.
2. Select an estimator preference.
3. Click `Generate Constellation`.
4. Toggle landing stations, H3 map, user terminals, and route links as needed.
5. Click a satellite to inspect state and estimator metadata.

Expected behavior:

- satellites continue moving after selection
- estimator preference remains visible and persisted
- H3 map rendering remains responsive at low resolutions
- selected satellite covariance is lightweight and does not freeze animation
- normal app load has no missing local asset errors

## Testing

Run lint:

```bash
npm run lint
```

Run the full Jest suite:

```bash
npm test -- --runInBand --silent
```

Run coverage:

```bash
npm test -- --runInBand --coverage
```

Optional Python checks:

```bash
python tests\unit\skyfield_backend.test.py
python tests\integration\api-routes.integration.test.py
python scripts\run_all_tests.py
```

Optional Java/Orekit check when Maven is installed:

```bash
cd server
mvn test
cd ..
```

## Coverage Policy

Target coverage is 97% or higher for statements, branches, functions, and lines.

Coverage reports are generated locally under `coverage/` and are intentionally ignored by git. Do not commit generated coverage output, `jest-results.json`, Python bytecode, or Maven target artifacts.

Do not skip, weaken, delete, or bypass tests to get a green build. A failing test means the implementation, requirements, assumptions, coverage, or the test itself must be corrected.

## Troubleshooting

If the app does not update after changes, hard refresh the browser with `Ctrl+Shift+R`.

If `npm run dev` fails because `python3` is unavailable on Windows, use:

```powershell
python -m http.server 8002
```

If Maven is unavailable, Java/Orekit Maven validation is blocked by local tooling, not passed.

If the browser console reports missing local assets, check paths under `assets/` and verify the app is served from the repository root.

If coverage drops after adding a module, add meaningful tests for real behavior before raising thresholds or excluding files.
