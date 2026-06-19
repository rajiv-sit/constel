# High-Level Design

## Scope

This HLD describes the full `constel` runtime: constellation TLE ingestion, satellite propagation, state estimation, orbit determination, uncertainty tracking, H3 spatial mapping, route visualization, optional backend adapters, and validation.

## System Decomposition

```text
Application Shell
  Core Viewer
  Constellation Runtime
  Propagation Adapters
  Estimation and Orbit Determination
  H3 Spatial Runtime
  Ground/POP/UT Runtime
  Network Route Visualization
  UI and Debug Panels
  Optional Backend Services
  Validation and Test Harness
```

## Module Responsibilities

### Application Shell

Responsible for loading modules, initializing Cesium, binding UI events, and coordinating runtime updates.

Primary files:

- `index.html`
- `src/core/main.js`
- `src/core/cesium.js`

Responsibilities:

- initialize viewer
- register controls
- load selected constellation
- coordinate update loops
- connect satellite, H3, route, and debug modules

### Constellation Runtime

Primary files:

- `src/satellite/sat.js`
- `src/satellite/satellite-with-estimators.js`

Responsibilities:

- fetch TLE text
- validate TLE triplets
- create satellite instances
- parse TLE into propagator records
- compute future orbit samples
- update current satellite positions
- attach satellite entities to Cesium
- bridge satellites to estimator-aware workflows

### Propagation Adapters

Primary files:

- `src/satellite/propagators/propagator-interface.js`
- `src/satellite/propagators/sgp4-adapter.js`
- `src/satellite/propagators/skyfield-adapter.js`
- `src/satellite/propagators/orekit-adapter.js`

Responsibilities:

- normalize propagation behavior across backends
- provide state transition matrices
- predict measurements
- provide measurement matrices
- support mock propagation for deterministic tests

### Estimation and Orbit Determination

Primary files:

- `src/satellite/estimators/base-estimator.js`
- `src/satellite/estimators/kalman/kalman-filter.js`
- `src/satellite/estimators/kalman/extended-kalman.js`
- `src/satellite/estimators/kalman/unscented-kalman.js`
- `src/satellite/estimators/kalman/sequential-smoother.js`
- `src/satellite/estimators/kalman/orbit-determination.js`
- `src/satellite/estimators/kalman/measurement-models.js`
- `src/core/matrix-utils.js`
- `src/core/numerical-integration.js`

Responsibilities:

- maintain six-dimensional satellite state
- maintain covariance and uncertainty
- apply time updates
- apply measurement updates
- compute measurement predictions
- compute residuals
- process time-ordered measurements
- track estimation history and statistics
- support EKF and UKF nonlinear estimation paths
- provide smoothing where required

### H3 Spatial Runtime

Primary files:

- `src/h3/spatialIndex.js`
- `src/h3/spatialConfig.js`
- `src/h3/groundCandidates.js`
- `src/h3/h3MapLayer.js`
- `src/h3/h3Overlay.js`
- `src/h3/h3CellViz.js`

Responsibilities:

- map lat/lon assets to H3 cells
- update moved assets
- remove assets
- query current cell
- query nearby cells
- aggregate cell counts
- select candidate ground assets
- render H3 overlays and cell visualization
- feed route/debug panels with H3 evidence

### Ground, POP, and User-Terminal Runtime

Primary files:

- `src/ut/lands.js`
- `src/ut/pops.js`
- `src/ut/ut.js`

Responsibilities:

- load and render landing stations
- load and render POPs
- spawn airborne user terminals
- spawn maritime user terminals
- update user-terminal movement
- provide geodetic positions for H3 and routing

### Network Route Visualization

Primary files:

- `src/network/linkViz.js`
- `src/network/ui.js`
- `src/network/validationHarness.js`
- `src/network/sound.js`

Responsibilities:

- compute and render route links
- show user-terminal to satellite connections
- show relay satellite paths
- show satellite to landing station connections
- show landing station to POP links
- apply feasibility checks
- provide runtime validation/debug output

### UI and Comparison Panels

Primary files:

- `src/ui/estimator-selector.js`
- `src/ui/comparison-panel.js`
- `src/core/estimator-manager.js`
- `src/core/comparison-metrics.js`

Responsibilities:

- register estimators
- switch estimator modes
- display comparison results
- compute state, accuracy, uncertainty, and performance metrics
- surface unavailable estimator states clearly

### Optional Backend Services

Primary files:

- `server/routes.py`
- `server/skyfield_backend.py`
- `server/OrekitBackend.java`
- `server/pom.xml`

Responsibilities:

- expose JSON API routes
- validate requests
- report missing backend availability deterministically
- provide optional server-side propagation/estimation behavior
- support Python and Java test coverage

## Core Runtime Flow

### Constellation Load

1. User selects a constellation.
2. `Constellation.loadSelected()` chooses TLE source configuration and satellite class.
3. `fetchTLEFromSources()` attempts source fetches.
4. TLE text is split, trimmed, and validated as name/line1/line2 triplets.
5. Existing satellites are cleared.
6. Each valid satellite is constructed.
7. Each satellite computes future orbit samples.
8. Each satellite is added to the Cesium viewer.
9. Runtime update loop refreshes current position.

### State Estimation

1. TLE or adapter provides initial state.
2. Initial covariance is created.
3. EKF or UKF is selected.
4. Measurements are added with type, time, and station metadata.
5. Measurements are sorted by time.
6. Filter time update advances to measurement time.
7. Measurement model predicts observed value.
8. Innovation and residual are computed.
9. Kalman gain updates state and covariance.
10. History, uncertainty, and statistics are recorded.

### H3 Mapping

1. Ground/user-terminal asset provides lat/lon.
2. Spatial index converts lat/lon to configured H3 cell.
3. Asset is inserted or moved between cell buckets.
4. Nearby-cell query returns candidate assets.
5. Candidate sets feed route selection and debug overlays.
6. Aggregates feed H3 debug panels.

### Route Visualization

1. Current satellite and user-terminal positions are available.
2. H3 candidate pruning identifies nearby ground-side options.
3. Feasibility checks validate links.
4. Route scoring and stickiness choose a stable chain.
5. Links are rendered and metrics updated.

## Data Flow Between Modules

```text
sat.js
  -> satellite.js satrec
  -> Cesium entity
  -> estimator adapters
  -> linkViz route state

ut/lands/pops
  -> spatialIndex
  -> groundCandidates
  -> linkViz
  -> h3 overlays

estimators
  -> matrix-utils
  -> propagator adapters
  -> measurement models
  -> comparison metrics
  -> UI panels
```

## External Dependencies

- Cesium: browser globe and entity rendering.
- satellite.js: browser TLE/SGP4 propagation.
- h3-js: H3 indexing and grid-disk queries.
- Jest, Babel, jsdom: JavaScript tests.
- Flask, Skyfield, Astropy, NumPy: optional Python backend.
- Java 11, Maven, Orekit, Spring Boot: optional Java backend.

## Integration Points

- Browser runtime integrates `sat.js`, `h3`, `ut`, and `network` modules.
- Estimator UI integrates `EstimatorManager`, estimator implementations, and comparison metrics.
- Kalman filters integrate propagator adapters, measurement models, and matrix utilities.
- Python route tests integrate Flask app configuration with backend availability behavior.
- Java/Orekit tests integrate only when Maven and Java are available.

## Common Module Target

The repo should introduce a top-level `common/` module and migrate shared definitions there over time.

Initial candidates:

- constellation names and support status
- TLE validation helpers
- measurement type names
- H3 default resolutions and debug limits
- route status names
- backend availability statuses
- numeric thresholds for range, elevation, covariance defaults, and validation tolerances
- shared error formatting

## Validation Design

The test suite must cover:

- math primitives
- numerical integration
- propagator contracts
- SGP4/Skyfield/Orekit estimators
- Kalman, EKF, UKF, smoothing, and orbit determination
- H3 spatial indexing and overlays
- UI estimator controls and comparison panels
- integration workflows
- functional orbit-determination workflows
- e2e browser-like flows
- non-functional and performance behavior
- Python API route behavior
- Java backend behavior where Maven is available

The target coverage gate is 95% for statements, branches, functions, and lines.
