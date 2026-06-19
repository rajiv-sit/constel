# Architecture

## System Overview

`constel` is a static-browser-first constellation state platform with optional backend propagation services. The system ingests TLE data for a selected constellation, creates per-satellite propagator records, computes current and future orbital state, estimates uncertainty through Kalman-family filters, maps relevant assets into H3 spatial indexes, and renders the constellation and routing context in Cesium.

```text
User selects constellation
        |
        v
TLE source fetch and validation
        |
        v
Satellite objects and propagator records
        |
        +--> Current state propagation
        +--> Future orbit sampling
        +--> Estimator and orbit determination pipeline
        |
        v
Cesium entities, orbit paths, H3 cells, routes, debug panels
```

## Architecture Style

The primary runtime is a modular static browser application. It is not a bundled SPA and does not require a build step for normal use.

The repository also contains optional backend service code:

- Python/Flask Skyfield routes for server-side estimation and validation.
- Java/Spring/Orekit backend code for Orekit-based propagation where Java and Maven are available.

The resulting architecture is hybrid:

- Browser monolith for visualization, H3 mapping, routing, and most user interaction.
- Pluggable estimator/propagator adapters for SGP4, Skyfield, Orekit, and mock/test implementations.
- Optional service-backed propagation paths for higher-fidelity or backend-assisted workflows.

## Major Components

### Browser Runtime

- `index.html` loads styles, Cesium, and the application modules.
- `src/core/main.js` orchestrates viewer setup, constellation selection, user-terminal controls, H3 overlays, and route visualization.
- `src/core/cesium.js` initializes Cesium viewer behavior.

### TLE and Satellite State

- `src/satellite/sat.js` owns `Satellite`, `KuiperSatellite`, `StarlinkSatellite`, and `Constellation`.
- `Constellation` fetches TLE text, validates triplets, creates satellite instances, computes orbit samples, and updates status.
- `Satellite` parses TLE lines into a `satrec`, computes orbit samples, creates Cesium entities, and updates current position.

### Propagation and Estimation

- `src/satellite/propagators/propagator-interface.js` defines the common propagator contract used by filters and tests.
- `src/satellite/propagators/sgp4-adapter.js` adapts SGP4 behavior.
- `src/satellite/propagators/skyfield-adapter.js` adapts Skyfield behavior.
- `src/satellite/propagators/orekit-adapter.js` adapts Orekit behavior.
- `src/satellite/estimators/base-estimator.js` defines estimator lifecycle behavior.
- `src/satellite/estimators/sgp4/`, `skyfield/`, and `orekit/` provide backend-specific estimator wrappers.
- `src/satellite/estimators/kalman/` provides Kalman, EKF, UKF, smoother, measurement, and orbit-determination logic.

### Math and Numerical Core

- `src/core/matrix-utils.js` provides `Matrix` and `Vector` primitives.
- `src/core/numerical-integration.js` provides numerical integration for state propagation and tests.
- These modules are shared by estimators, filters, measurement models, and orbit determination.

### H3 Spatial Indexing

- `src/h3/spatialIndex.js` provides cell indexing, nearby lookup, aggregation, asset update, and removal.
- `src/h3/spatialConfig.js` centralizes H3 runtime/debug configuration.
- `src/h3/groundCandidates.js` selects ground candidates.
- `src/h3/h3MapLayer.js`, `h3Overlay.js`, and `h3CellViz.js` render H3 layers and overlays.

### Ground, POP, and User-Terminal Modeling

- `src/ut/lands.js` models landing stations.
- `src/ut/pops.js` models terrestrial POP endpoints.
- `src/ut/ut.js` models airborne and maritime user terminals and time-based movement.

### Routing and Network Visualization

- `src/network/linkViz.js` renders satellite/user-terminal/ground route links.
- `src/network/ui.js` provides controls.
- `src/network/validationHarness.js` provides lightweight runtime validation.
- `src/network/sound.js` provides UI feedback.

### UI Panels

- `src/ui/estimator-selector.js` exposes estimator selection behavior.
- `src/ui/comparison-panel.js` exposes estimator comparison behavior.
- `src/core/estimator-manager.js` coordinates estimator registration and switching.
- `src/core/comparison-metrics.js` computes comparison metrics.

### Optional Backends

- `server/routes.py` exposes Flask JSON routes.
- `server/skyfield_backend.py` implements Skyfield-backed calculation support.
- `server/OrekitBackend.java` implements Orekit-backed backend behavior.
- `server/pom.xml` declares Java/Orekit dependencies.

## End-to-End Data Flow

```text
Constellation selection
  -> TLE source URLs
  -> fetch TLE text
  -> validate triplets
  -> satellite.twoline2satrec
  -> current propagation and future orbit samples
  -> Cesium Cartesian coordinates
  -> entity rendering
  -> estimator state and covariance updates
  -> H3 indexing of ground/user-terminal context
  -> candidate selection and route visualization
  -> debug/validation panels
```

## Propagator and Estimator Flow

```text
TLE initial state
  -> propagator adapter
  -> state transition
  -> predicted state
  -> measurement model
  -> innovation and residual
  -> Kalman/EKF/UKF update
  -> covariance and uncertainty
  -> estimation history
  -> orbit determination result
```

## H3 Mapping Flow

```text
Asset or dynamic context with lat/lon
  -> H3 cell at configured resolution
  -> asset bucket update
  -> nearby-cell query
  -> candidate pruning
  -> overlay/debug aggregation
  -> route and map visualization
```

For satellites, the direct orbital state is ECI/ECEF/geodetic/Cesium-position oriented. H3 integration is primarily used to connect satellite state to ground-side and user-terminal spatial context through geodetic projection, nearest cells, candidate ground assets, and route feasibility.

## Interfaces

### Satellite Interface

- `Satellite(name, tle1, tle2)`
- `computeOrbit(minutes, startTime)`
- `addToViewer(viewer)`
- `updatePosition(currentDate)`

### Constellation Interface

- `fetchTLEText(url, timeoutMs)`
- `fetchTLEFromSources(urls, selected)`
- `loadFromTLE(urls, SatelliteClass, selected)`
- `loadSelected(selected)`
- `clearAll()`

### Propagator Interface

Propagators must support:

- TLE validation.
- State propagation.
- State transition matrix production.
- Measurement prediction.
- Measurement matrix production.

### Estimator Interface

Estimators must support:

- initialization from state/covariance/options
- time update
- measurement update
- state retrieval
- covariance retrieval
- uncertainty/statistics retrieval
- history tracking

### H3 Spatial Index Interface

- `indexAsset(asset)`
- `updateAsset(asset)`
- `removeAsset(assetId)`
- `queryCell(cell)`
- `queryNearby(lat, lon, ringSize)`
- `aggregateCounts()`
- `getAssetCell(assetId)`
- `clear()`
- `size()`

## Technology Selection

- JavaScript: browser runtime, Cesium visualization, H3 indexing, SGP4 propagation, estimator logic, Jest tests.
- Python: optional Skyfield backend, Flask API routes, direct Python unit/integration tests.
- Java: optional Orekit backend for higher-fidelity orbital mechanics where Maven/Java are available.
- H3: spatial indexing and candidate pruning.
- Cesium: 3D globe rendering.
- satellite.js: primary browser SGP4 propagation from TLE.
- Jest/Babel/jsdom: JavaScript validation.

## Visualization Design

The visualizer must show:

- selected constellation
- satellite points and labels
- future orbit paths
- landing stations
- POPs
- airborne and maritime user terminals
- route links
- H3 cells and candidate overlays
- debug metrics and validation output

The visualizer is an engineering/debugging tool, not a production network planner. Visual output should prioritize inspection, state understanding, and validation evidence.

## Quality Architecture

The repository must maintain tests across:

- unit
- integration
- e2e
- functional
- non-functional
- performance
- Python backend validation
- Java backend validation where Maven is available

Coverage must reach at least 95% for statements, branches, functions, and lines. Existing lower thresholds are not final acceptance criteria.

## Common Module Direction

Shared definitions should be consolidated into a top-level `common/` module:

- constants
- enums
- validators
- errors
- interfaces
- base abstractions
- configuration helpers
- reusable utilities

This is especially relevant for constellation names, measurement types, route statuses, H3 defaults, validation rules, numeric thresholds, and backend status/error contracts.

## FMEA

| Failure Mode | Effect | Detection | Mitigation |
| --- | --- | --- | --- |
| TLE source unavailable | constellation cannot load | fetch error, status text, tests with mocked failure | fallback URLs, clear error response |
| TLE malformed | invalid satellites rendered or propagation failure | TLE validation tests | reject malformed triplets |
| CDN dependency unavailable | browser runtime failure | browser console, QA run | local npm test mocks, document runtime dependency |
| Propagator interface drift | estimators fail or produce invalid state | unit/integration tests | common propagator contract |
| Measurement dimension mismatch | filter update fails or stale state | Kalman tests | typed measurement normalization and noise dimensions |
| Singular covariance operation | estimator crash or invalid uncertainty | negative tests | explicit error handling and fallback strategy |
| H3 asset missing lat/lon | invalid cell mapping | spatial index tests | validators and null returns |
| Large constellation blocks UI | poor runtime responsiveness | performance tests, browser QA | batch rendering and animation-frame yielding |
| Optional backend missing | API or estimator path unavailable | backend tests | deterministic 503 or adapter unavailable state |
| Tests pass with low coverage | defects hidden in untested paths | coverage report | 95% threshold and missing-test milestones |
