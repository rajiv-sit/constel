# Gstack Implementation Template

Use this template for every non-trivial implementation milestone in `constel`.

The repo purpose is to ingest constellation TLE data from servers, estimate current and future satellite state, determine orbit and uncertainty with SGP4/Skyfield/Orekit and Kalman/EKF/UKF paths, map satellite and ground/user-terminal context into H3, and render dynamic state in real time.

## Mandatory Execution Order

1. Problem Understanding
2. Full Markdown Documentation Review
3. Current System Discovery
4. Requirements Extraction
5. Architecture and Interface Review
6. HLD and DD Update
7. Gap and Risk Analysis
8. Milestone Planning
9. Implementation
10. Validation and Testing
11. Optimization
12. Documentation and Milestone Update

Do not implement before steps 1-8 are complete.

## Documentation Review Checklist

Read all repository Markdown files before implementation, excluding external/vendor trees such as `node_modules/` and the cloned `gstack/` tooling repo.

Minimum required docs:

- `AGENTS.md`
- `README.md`
- `doc/Requirement.md`
- `doc/ArchitectureRoot.md`
- `doc/HLD.md`
- `doc/DD.md`
- `doc/milestone.md`
- `doc/*.md`
- `scripts/README.md`
- `src/core/README.md`
- `src/h3/README.md`
- `src/network/README.md`
- `src/satellite/README.md`
- `src/ut/README.md`

Record the docs read in the milestone entry.

## Milestone Template

```markdown
## Milestone N: <Name>

### Objective
- <What user-visible or system behavior changes?>

### Project Purpose Alignment
- TLE ingestion impact:
- Current/future satellite state impact:
- Orbit determination impact:
- Uncertainty estimation impact:
- H3 mapping impact:
- Real-time visualization impact:

### Documentation Reviewed
- AGENTS.md
- README.md
- doc/Requirement.md
- doc/ArchitectureRoot.md
- doc/HLD.md
- doc/DD.md
- doc/milestone.md
- doc/<relevant-doc>.md
- src/<module>/README.md

### Current System Discovery
- Existing modules:
- Existing classes/interfaces:
- Existing constants/enums:
- Existing common/shared functions:
- Existing tests:
- Runtime/browser behavior:
- API/backend behavior:
- Risks and assumptions:

### Requirements
- Functional:
- Non-functional:
- Input data:
- Output data:
- Edge cases:
- Failure modes:

### Architecture and Design
- Architecture boundary:
- HLD changes needed:
- DD changes needed:
- Classes/interfaces:
- Data flow:
- Error handling:
- Time complexity:
- Space complexity:
- Resource ownership:

### Common Module Plan
- Shared functions to move to `common/`:
- Constants to move to `common/constants/`:
- Enums/status names to move to `common/enums/`:
- Validators to move to `common/validators/`:
- Errors to move to `common/errors/`:
- Interfaces/base abstractions to move to `common/interfaces/`:
- Configuration defaults to move to `common/config/`:
- Import migration steps:
- Regression tests required:

### Implementation Plan
- Files to modify:
- Files to add:
- Tests to add or update:
- Migration/refactor steps:
- Backward compatibility constraints:

### Validation Plan
- Unit tests:
- Integration tests:
- E2E tests:
- Functional tests:
- Non-functional tests:
- Regression tests:
- Boundary tests:
- Edge-case tests:
- Negative tests:
- Error-handling tests:
- Performance and scalability tests:
- Reliability and stability tests:
- Deterministic validation tests:
- Browser/gstack QA steps, if UI-visible:

### Commands Run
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

### Results
- Lint:
- Jest:
- Coverage statements:
- Coverage branches:
- Coverage functions:
- Coverage lines:
- Python Skyfield unit:
- Python API integration:
- Java/Orekit, if available:
- Browser/gstack QA, if applicable:

### Failure Loop
Repeat until all are true:

1. All tests pass.
2. Coverage is at least 95% for statements, branches, functions, and lines.
3. No test is skipped, disabled, bypassed, deleted, or weakened to make the suite green.
4. All common/shared code identified in this milestone is centralized under `common/`.
5. All constants, enums, status names, magic numbers, and configuration defaults identified in this milestone are centralized under `common/`.
6. Edge cases and failure modes are covered by tests.
7. No critical, major, or medium defects remain.

### Exit Criteria
- All documented requirements for this milestone are implemented.
- All tests pass.
- Coverage is at least 95% for statements, branches, functions, and lines.
- `common/` migration for this milestone is complete.
- `doc/Requirement.md`, `doc/ArchitectureRoot.md`, `doc/HLD.md`, and `doc/DD.md` are updated if behavior or architecture changed.
- `doc/milestone.md` is updated with objective, files changed, commands run, validation results, exit status, and remaining risks.
```

## Common Module Target Layout

```text
common/
  constants/
    constellations.js
    h3.js
    measurements.js
    thresholds.js
  enums/
    backend-status.js
    estimator-type.js
    route-status.js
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
    numeric.js
    time.js
```

Only move code into `common/` when it is shared across modules or centralizes a definition that would otherwise drift.

## Test Discipline

Tests are the validation contract for correctness. A failing test means one of the following is wrong:

- implementation
- requirement interpretation
- architecture assumption
- missing functionality
- missing coverage
- the test itself

Never ignore failing tests. Diagnose the root cause, fix the implementation or test defect, and rerun the suite.

## Coverage Discipline

The target is 95% or higher across:

- statements
- branches
- functions
- lines

Do not lower thresholds to pass. Add meaningful tests or refactor code into testable units.

## Gstack Skill Routing

Use gstack-style workflows when available:

- `/autoplan` or `/plan-eng-review`: before architecture-sensitive implementation.
- `/investigate`: for unclear behavior, failing tests, dependency direction, or runtime failure.
- `/cso`: before auth, secrets, data governance, audit, or network-policy work.
- `/qa`: for browser-visible workflows and real user-flow validation.
- `/review`: before merge/readiness.
- `/ship`: only after validation passes.
- `/context-save`: before handoff or interruption.
- `/context-restore`: before resuming paused work.

If a skill is unavailable, emulate the workflow manually and record the gap in `doc/milestone.md`.
