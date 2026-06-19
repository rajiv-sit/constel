# Detailed Design

## Class and Module Design

### `Satellite`

File: `src/satellite/sat.js`

Purpose:

- Represent one TLE-backed satellite in the browser runtime.

State:

- `name`
- `tle1`
- `tle2`
- `satrec`
- `entity`
- `customOrbit`

Methods:

- `computeOrbit(minutes, startTime)`: sample future positions from the TLE propagator and store Cesium Cartesian coordinates.
- `addToViewer(viewer)`: create the Cesium entity for the satellite.
- `updatePosition(currentDate)`: propagate to the current time and update entity position.

Design constraints:

- TLE parsing must happen once during construction.
- Position updates must be cheap and safe when propagation fails.
- Orbit samples must be stable enough for visual inspection.

### `Constellation`

File: `src/satellite/sat.js`

Purpose:

- Own the selected constellation's satellite collection and TLE loading flow.

State:

- `viewer`
- `satellites`
- previous position/time fields used by runtime behavior
- highlighted/current satellite fields

Methods:

- `fetchTLEText(url, timeoutMs)`
- `fetchTLEFromSources(urls, selected)`
- `loadFromTLE(urls, SatelliteClass, selected)`
- `loadSelected(selected)`
- `clearAll()`

Algorithm:

1. Select source URLs and satellite class.
2. Fetch TLE text with timeout and no-store cache.
3. Validate non-empty response.
4. Split into trimmed non-empty lines.
5. Validate line triplets.
6. Clear old satellites.
7. Create satellites from valid triplets.
8. Compute orbit samples.
9. Add entities to Cesium.
10. Yield periodically during large loads.

### `Matrix` and `Vector`

File: `src/core/matrix-utils.js`

Purpose:

- Provide deterministic numeric containers for filters, measurement models, and tests.

Design:

- `Matrix` stores rectangular numeric data.
- `Vector` is a one-column matrix with vector-specific operations.
- Vector arithmetic must return `Vector` where callers rely on vector methods.

Core operations:

- add/subtract/scale
- multiply
- transpose
- inverse
- dot/magnitude/normalize for vectors

Complexity:

- Matrix multiplication: `O(r*c*k)` time, `O(r*c)` output space.
- Vector element operations: `O(n)` time, `O(n)` output space.

### Propagator Contract

Files:

- `src/satellite/propagators/propagator-interface.js`
- `src/satellite/propagators/sgp4-adapter.js`
- `src/satellite/propagators/skyfield-adapter.js`
- `src/satellite/propagators/orekit-adapter.js`

Purpose:

- Normalize propagation behavior for filters, estimators, and tests.

Required behavior:

- validate TLE data
- propagate state over time
- return state transition matrix
- predict measurements
- return measurement matrix for each supported measurement type

Error handling:

- Invalid TLEs return false or throw according to method contract.
- Unsupported measurement types must fail clearly.
- Optional backends must expose unavailable status instead of producing fake success.

### `KalmanFilter`

File: `src/satellite/estimators/kalman/kalman-filter.js`

Purpose:

- Linear filter for state and covariance update.

State:

- `state`
- `covariance`
- `propagator`
- `processNoise`
- `measurementNoise`
- `history`
- statistics

Time update algorithm:

1. Request transition matrix from propagator.
2. Propagate state.
3. Update covariance with transition and process noise.
4. Append history/statistics.

Measurement update algorithm:

1. Normalize measurement to vector form.
2. Predict measurement from current state.
3. Compute innovation.
4. Resolve measurement matrix `H`.
5. Resolve measurement noise `R` with matching dimension.
6. Compute innovation covariance `S = HPH^T + R`.
7. Compute Kalman gain `K = PH^T S^-1`.
8. Correct state.
9. Correct covariance.
10. Append history/statistics.

Complexity:

- State dimension is fixed at six for current satellite state.
- Matrix operations are effectively constant-time for current use, but general multiply/inverse costs apply.

### `ExtendedKalmanFilter`

File: `src/satellite/estimators/kalman/extended-kalman.js`

Purpose:

- Support nonlinear state transition and measurement behavior through Jacobians.

Design:

- Extends `KalmanFilter`.
- Uses nonlinear transition where configured.
- Uses linearized measurement/update behavior.
- Preserves EKF-specific history labels.

Use cases:

- Orbit determination where measurement models are nonlinear.
- Range, range-rate, and angle measurements with nonlinear geometry.

### `UnscentedKalmanFilter`

File: `src/satellite/estimators/kalman/unscented-kalman.js`

Purpose:

- Support nonlinear uncertainty propagation without explicit Jacobians.

Design:

- Extends `KalmanFilter`.
- Generates sigma points around the current state.
- Applies deterministic weights.
- Propagates sigma points through nonlinear functions.
- Preserves UKF-specific history/statistics.

Use cases:

- Nonlinear propagation/measurement behavior where Jacobian quality is weak or unavailable.

### `OrbitDetermination`

File: `src/satellite/estimators/kalman/orbit-determination.js`

Purpose:

- Estimate orbital state from TLE-derived initial state plus time-ordered measurements.

State:

- `tle`
- `propagator`
- `filterType`
- `filter`
- `measurements`
- `estimationHistory`
- `residuals`
- timing statistics

Algorithm:

1. Convert TLE to an initial six-dimensional state.
2. Initialize covariance from position and velocity uncertainty assumptions.
3. Construct EKF or UKF.
4. Accept typed measurements.
5. Sort measurements by time.
6. Apply filter time updates between measurements.
7. Apply measurement updates.
8. Store state, covariance, uncertainty, measurement, and residual.
9. Clear processed measurements.

Measurement formatting:

- `range`: scalar to one-element vector.
- `range-rate`: scalar to one-element vector.
- `gps`: vector position measurement.
- `azel` and `angle`: azimuth/elevation object to two-element vector.

Residual handling:

- Scalar residuals use absolute difference.
- Vector residuals use vector magnitude where appropriate.
- Invalid residual math must produce finite, testable results or explicit errors.

### Measurement Models

File: `src/satellite/estimators/kalman/measurement-models.js`

Purpose:

- Provide predicted measurement values and measurement noise defaults.

Supported measurement families:

- range
- range-rate
- GPS position
- azimuth/elevation
- angle

Design constraints:

- Measurement validation must reject incompatible shapes.
- Measurement prediction must avoid division by zero.
- Noise matrices must match measurement dimensions.

### H3 Spatial Index

File: `src/h3/spatialIndex.js`

Purpose:

- Map assets to H3 cells and support candidate lookup.

State:

- `cells`: map from H3 cell to assets in that cell.
- `assetToCell`: map from asset id to current H3 cell.
- `resolution`
- `idAccessor`

Methods:

- `getCellForLatLon(lat, lon)`
- `indexAsset(asset)`
- `removeAsset(assetId)`
- `updateAsset(asset)`
- `queryCell(cell)`
- `queryNearby(lat, lon, ringSize)`
- `aggregateCounts()`
- `getAssetCell(assetId)`
- `clear()`
- `size()`

Algorithm for `indexAsset`:

1. Reject missing asset or nonnumeric lat/lon.
2. Resolve asset id.
3. Convert lat/lon to H3 cell.
4. If asset moved, remove from previous cell bucket.
5. Insert asset copy with `h3Cell`.
6. Track asset-to-cell mapping.
7. Return new cell.

Complexity:

- Index/update/remove: expected `O(1)` map operations plus H3 conversion cost.
- Nearby query: `O(c + a)` where `c` is cells in the grid disk and `a` is assets in those cells.
- Aggregate counts: `O(n)` over indexed assets.

### Route Visualization

Files:

- `src/network/linkViz.js`
- `src/h3/groundCandidates.js`
- `src/network/validationHarness.js`

Purpose:

- Connect dynamic satellite state to user terminals and ground-side assets.

Design:

- Use current satellite and user-terminal positions.
- Use H3 candidate sets to reduce ground-side search.
- Apply feasibility checks.
- Render selected links.
- Preserve route stability through hysteresis/stickiness.

### Optional Python Backend

Files:

- `server/routes.py`
- `server/skyfield_backend.py`

Purpose:

- Provide JSON endpoints for Skyfield-backed calculations and tests.

Design:

- Parse JSON with silent failure.
- Validate required fields before backend availability checks.
- Return deterministic JSON errors for invalid requests.
- Return unavailable status when Skyfield calculator is not available.

### Optional Java/Orekit Backend

Files:

- `server/OrekitBackend.java`
- `server/pom.xml`

Purpose:

- Provide Orekit-backed propagation capability where Java 11 and Maven are available.

Design:

- Keep Orekit dependency declarations in `pom.xml`.
- Keep Java backend optional for normal static-browser use.
- Tests requiring Maven must be explicitly blocked or run based on environment availability.

## Data Structures

| Data | Structure | Reason |
| --- | --- | --- |
| Satellite state | `Vector([x, y, z, vx, vy, vz])` | Standard six-dimensional orbit state |
| Covariance | `Matrix(6, 6)` | Required for Kalman-family filters |
| Measurements | scalar, `Vector`, or object | Different sensors expose different shapes |
| Orbit path | ordered Cesium Cartesian array | Direct rendering in Cesium |
| H3 cells | `Map<cell, Map<assetId, asset>>` | Fast cell bucket lookup |
| Asset location | `Map<assetId, cell>` | Fast move/remove behavior |
| Estimation history | ordered array | Tests and UI inspect chronological state |
| Residuals | ordered array | Orbit determination quality analysis |

## Error Handling Strategy

- TLE fetch errors include URL/status context.
- Empty TLE responses throw clear errors.
- Invalid TLE triplets are skipped or rejected deterministically.
- Invalid measurements throw before filter update.
- Dimension mismatches should fail tests rather than be swallowed.
- Optional backend unavailability must produce explicit unavailable responses.
- Invalid JSON must return JSON errors, not HTML or framework exceptions.
- H3 indexing must return `null` for invalid asset input.

## Common Module Refactoring Plan

Create a top-level `common/` module and migrate shared definitions in small, tested slices.

Initial structure:

```text
common/
  constants/
    constellations.js
    h3.js
    measurements.js
    thresholds.js
  enums/
    backend-status.js
    route-status.js
    estimator-type.js
  errors/
    errors.js
  validators/
    tle-validator.js
    geospatial-validator.js
    measurement-validator.js
  interfaces/
    propagator-contract.js
    estimator-contract.js
  config/
    runtime-defaults.js
  utils/
    time.js
    numeric.js
```

Migration rules:

- Move constants only with tests.
- Update imports in one module group at a time.
- Preserve public behavior.
- Add regression tests before and after moves.
- Do not create circular dependencies from `common/` back into feature modules.

## Test Design

Required test categories:

- Unit tests for every class/module.
- Integration tests for estimator/propagator/UI interactions.
- E2E tests for browser-visible constellation workflows.
- Functional tests for orbit determination and routing workflows.
- Non-functional tests for performance, reliability, and deterministic behavior.
- Boundary tests for TLE, H3, measurement, and matrix edge cases.
- Negative tests for malformed input and missing dependencies.
- Error-handling tests for API routes and estimator failures.
- Regression tests for every fixed defect.

Coverage target:

- statements: 95% or higher
- branches: 95% or higher
- functions: 95% or higher
- lines: 95% or higher

## Validation Commands

```powershell
npm run lint
npm test -- --runInBand --silent
npm run test:coverage -- --runInBand --silent
python tests\unit\skyfield_backend.test.py
python tests\integration\api-routes.integration.test.py
python scripts\run_all_tests.py
```

If Maven is installed:

```powershell
cd server
mvn test
```

## Implementation Risks

- Existing runtime imports include browser CDN paths that differ from Jest/npm imports.
- Current coverage is below the target and must be raised by meaningful tests.
- Moving shared code into `common/` can introduce circular imports if done broadly.
- Optional Skyfield/Orekit paths must remain optional.
- Large constellations can create browser responsiveness issues if rendering is not batched.
- H3 mapping of satellite state must be treated as geodetic/spatial context, not a replacement for orbital state.
