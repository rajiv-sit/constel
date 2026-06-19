# Milestones

## Milestone 1: Math Primitive Contract
- Objective: Fix `Vector` operations and matrix/vector return types.
- Files to modify: `src/core/matrix-utils.js`.
- Verification: Run measurement model and matrix-related unit tests.
- Exit criteria: No `diff.magnitude is not a function` failures.
- Status: Completed

## Milestone 2: Filter and Propagator Behavior
- Objective: Fix Kalman/EKF/UKF histories, uncertainty reductions, and propagator expectations.
- Files to modify: `src/satellite/estimators/kalman/*`, `src/satellite/propagators/propagator-interface.js`.
- Verification: Run Kalman, smoother, orbit determination, and propagator tests.
- Exit criteria: JS estimation suites pass.
- Status: Completed

## Milestone 3: Numerical Integration
- Objective: Fix adaptive integrator accuracy and final-time behavior.
- Files to modify: `src/core/numerical-integration.js`.
- Verification: Run numerical integration tests.
- Exit criteria: Numerical tests pass.
- Status: Completed

## Milestone 4: Python API Tests
- Objective: Fix Flask validation response behavior.
- Files to modify: `server/skyfield_backend.py`, `server/routes.py`.
- Verification: Run Python test files directly.
- Exit criteria: Python tests pass.
- Status: Completed

## Milestone 5: Full Validation
- Objective: Run all available tests.
- Files to modify: none unless validation exposes additional failures.
- Verification: `npm test -- --runInBand --silent`, `npm run test:coverage -- --runInBand --silent`, Python test files, `npm run lint`, `python scripts/run_all_tests.py`.
- Exit criteria: Available tests pass or environmental blockers are explicitly identified.
- Status: Completed
