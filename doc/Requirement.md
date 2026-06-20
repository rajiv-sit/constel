# Requirements

## Product Purpose

`constel` is a browser-based satellite constellation state, orbit, and routing visualizer. For a selected constellation, the system ingests TLE data from configured servers, propagates satellite state in real time, estimates future states, determines orbit and uncertainty, maps satellite and ground-side entities into H3 cells, and renders the dynamic constellation on a Cesium globe.

The primary operating question is:

```text
For each satellite in the selected constellation, what is its current and future state, what orbit does it imply, what uncertainty surrounds that estimate, and how does that state map to H3-backed spatial/routing context?
```

## Functional Requirements

### Constellation and TLE Ingestion

- The system must support selecting a constellation from the UI.
- The system must fetch current TLE data from configured constellation sources.
- The system must support GPS, Galileo, GLONASS, and Kuiper as normal runtime constellations.
- Starlink is not part of the normal supported runtime path unless a local/proxy source is available.
- The system must validate TLE payload structure before rendering satellites.
- The system must reject empty, malformed, or incomplete TLE records.
- The system must tolerate source failure by trying configured fallback URLs where available.
- The system must expose status messages while fetching, validating, and rendering constellation data.

### Satellite State and Orbit Propagation

- For every valid TLE triplet, the system must create a satellite object with a parsed propagator record.
- The system must compute the satellite's current dynamic state at runtime.
- The system must compute future orbit samples for visual orbit-path rendering.
- The system must update satellite positions over time without requiring a full reload.
- The system must convert propagated orbital state into Cesium-compatible globe coordinates.
- The system must preserve enough state to inspect each satellite, including name, TLE lines, current position, and computed orbit path.
- The system must support estimator-backed satellite wrappers for propagation and comparison workflows.

### Propagator Backends

- The system must support an SGP4 propagation path through `satellite.js`.
- The system must support a Skyfield estimator/backend path for Python-based propagation and API validation.
- The system must support an Orekit estimator/backend path where Java and Maven are available.
- The system must keep propagator interfaces consistent across SGP4, Skyfield, Orekit, and mock/test propagators.
- Propagators must expose state transition behavior, measurement prediction behavior, and measurement matrix behavior required by filters and tests.

### Estimation, Uncertainty, and Orbit Determination

- The system must provide Kalman-filter-based estimation for satellite state refinement.
- The system must provide Extended Kalman Filter behavior for nonlinear state and measurement models.
- The system must provide Unscented Kalman Filter behavior for nonlinear uncertainty propagation.
- The system must support orbit determination from TLE-derived initial state plus time-ordered measurements.
- The system must track covariance, uncertainty, residuals, estimation history, and filter statistics.
- The system must support measurement types used by tests and adapters, including range, range-rate, GPS position, azimuth/elevation, and angle-style measurements.
- The system must handle measurement noise dimensions correctly for every measurement type.
- The system must not silently accept dimensionally invalid math.
- Estimation must be deterministic under identical inputs.

### H3 Spatial Mapping

- The system must map ground-side assets into H3 cells.
- The system must support H3 indexing for landing stations, POPs, and user terminals.
- The system must provide H3 nearby-cell queries for candidate pruning.
- The system must expose aggregate H3 counts for debugging and validation.
- The system must support visual H3 overlays for cells and candidate relationships.
- The system must support mapping dynamic satellite context to ground-side H3 candidates through current position, line-of-sight feasibility, and routing context.
- H3 state must be updatable when assets move or are removed.

### Routing and Visualization

- The system must render satellites, orbit paths, landing stations, POPs, user terminals, and route links on the globe.
- The system must support live route chains from user terminal to serving satellite, relay satellites, landing station, and POP.
- The system must apply route feasibility checks for satellite/user-terminal, satellite/satellite, and satellite/ground relationships.
- The system must include route hysteresis or stickiness to reduce rapid route flapping.
- The system must expose debug information for H3 state, route metrics, candidate counts, and validation results.

### User Terminal and Ground Infrastructure

- The system must model airborne user terminals with time-based motion.
- The system must model maritime user terminals with time-based motion.
- The system must index user terminals, landing stations, and POPs in H3 where applicable.
- The system must support constellation-aware routing context for user terminals.

### Validation and Testing

- The system must include unit, integration, e2e, functional, non-functional, regression, boundary, edge-case, negative, error-handling, performance, reliability, stability, and deterministic validation tests.
- All tests must pass before implementation is considered correct.
- Test coverage must be at least 95% for statements, branches, functions, and lines.
- Failing tests must be treated as implementation, requirement, or test defects.
- Tests must not be skipped, disabled, deleted, or weakened to create an artificial green build.

## Non-Functional Requirements

### Performance

- Satellite position updates must be lightweight enough for interactive browser visualization.
- Orbit sampling must avoid blocking the browser for large constellations.
- H3 indexing and nearby queries must reduce brute-force spatial comparisons where possible.
- Estimator and filter operations must remain bounded for the six-dimensional satellite state vector.
- Performance tests must cover core computation time for estimators and propagation workflows.

### Scalability

- The system must support constellations containing many satellites without requiring architectural changes.
- Rendering should batch or yield during large constellation loads to avoid long UI freezes.
- H3 indexes must scale by cell buckets rather than only by full-list scans.
- Future backend paths should support offloading high-cost propagation or estimation without changing frontend contracts.

### Reliability

- TLE fetch failures must surface clear errors.
- Invalid TLE records must be skipped or rejected deterministically.
- Math dimension errors must be visible during tests.
- Backend API routes must return deterministic JSON error responses for invalid input.
- Missing optional backends must not break core static visualization.

### Determinism

- Given the same TLE, timestamp, measurements, options, and backend response, estimators must produce repeatable state and uncertainty outputs.
- Test mocks must not depend on live network, wall-clock drift, real Skyfield availability, or real Orekit availability.
- Stochastic or noisy models must be controlled, seeded, or stubbed for tests.

### Safety and Maintainability

- Shared constants, enums, validators, interfaces, errors, base abstractions, and reusable helpers must be centralized under `common/`.
- Implementation must preserve module boundaries between core math, satellite propagation, estimation, H3 spatial indexing, UI, network visualization, and optional backends.
- New behavior must be documented in `doc/Requirement.md`, `doc/ArchitectureRoot.md`, `doc/HLD.md`, `doc/DD.md`, and `doc/milestone.md` when it changes architecture or validation expectations.
- No secrets, local credentials, or local generated artifacts should be committed.

### Resource Constraints

- The browser app must remain runnable as static files.
- Optional backend dependencies must remain optional for normal visualization use.
- Avoid adding heavy runtime dependencies unless they directly support propagation, estimation, H3 indexing, visualization, or validation.

## Data Definition

### Input Data

- Constellation selection: user-selected string such as `GPS`, `Galileo`, `GLONASS`, or `Kuiper`.
- TLE input: text records in three-line groups:
  - satellite name
  - TLE line 1 beginning with `1 `
  - TLE line 2 beginning with `2 `
- Measurement input:
  - scalar range or range-rate
  - vector GPS position
  - azimuth/elevation objects
  - typed measurement metadata and station data
- Ground/user-terminal input:
  - latitude
  - longitude
  - altitude where applicable
  - identifier
  - type and routing metadata

### Internal Data

- State vector: six-element vector `[x, y, z, vx, vy, vz]`.
- Covariance matrix: 6 by 6 matrix.
- Process noise matrix: 6 by 6 matrix.
- Measurement matrix: dimensions determined by measurement type.
- Measurement noise matrix: dimensions determined by measurement type.
- Orbit path: ordered Cesium Cartesian samples.
- H3 index:
  - cell to asset bucket map
  - asset id to cell map
- Estimation history:
  - timestamp
  - state
  - covariance
  - uncertainty
  - measurement
  - residual

### Output Data

- Rendered Cesium satellite entities.
- Current satellite positions.
- Future orbit path polylines or sampled paths.
- Estimator state, covariance, uncertainty, residuals, and statistics.
- H3 cell IDs and nearby candidate sets.
- Route link visualization and route metrics.
- JSON API responses from optional backend routes.
- Test reports and coverage summaries.

## Edge Cases

- Empty TLE responses.
- TLE payloads with fewer than three lines.
- TLE triplets with invalid line prefixes.
- Partial source failures when multiple TLE URLs are configured.
- Missing browser DOM nodes during UI updates.
- Zero-range measurement geometry.
- Measurement type and measurement value mismatches.
- Measurement noise dimension mismatch.
- Singular or ill-conditioned Kalman innovation covariance.
- Missing Skyfield or Orekit backend availability.
- Invalid JSON and missing fields in backend API routes.
- User terminals or assets with missing, null, NaN, or nonnumeric latitude/longitude.
- H3 asset updates that move from one cell to another.
- Large constellation loads that could block rendering.
- Concurrent updates of satellite position, route state, and H3 overlays.
- Network failures, CDN failures, and dependency failures.

## Acceptance Criteria

- All supported constellations can load valid TLE data and render satellites.
- Every satellite has current dynamic state, computed orbit path, and renderable entity state.
- Estimators can propagate/update state and report uncertainty deterministically.
- Orbit determination can process time-ordered measurements and report residual statistics.
- H3 indexing can map, update, remove, query, and aggregate supported assets.
- The complete automated test suite passes.
- Coverage is at least 95% for statements, branches, functions, and lines.
