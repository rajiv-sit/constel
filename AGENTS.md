# Constel Agent Instructions

Use gstack skills for non-trivial software work.

This repository is a satellite constellation state, orbit determination, H3 mapping, and visualization system.

The core purpose is to ingest constellation TLE data from servers, then for each satellite determine:

- current dynamic state
- future propagated state
- orbit path
- uncertainty and covariance
- orbit determination from measurements
- H3 spatial mapping context
- routing context to user terminals, landing stations, and POPs
- real-time Cesium visualization state

Current propagation and estimation paths include:

- SGP4
- Skyfield
- Orekit
- Kalman Filter
- Extended Kalman Filter (EKF)
- Unscented Kalman Filter (UKF)

Kalman/EKF/UKF are used for state estimation, uncertainty determination, and orbit determination.

Mandatory phase order:

1. Problem Understanding
2. Full Markdown Documentation Review
3. Current System Discovery
4. Requirements Extraction
5. Architecture Review
6. HLD and DD Review or Update
7. Gap and Risk Analysis
8. Milestone Planning
9. Implementation
10. Validation and Testing
11. Optimization
12. Documentation and Milestone Update

Discovery rules:

- Do not implement before reading the repository Markdown documentation.
- Treat documentation as the primary source of truth.
- Read AGENTS.md, README.md, doc/Requirement.md, doc/ArchitectureRoot.md, doc/HLD.md, doc/DD.md, doc/milestone.md, doc/*.md, and module README files.
- Exclude external/vendor trees such as node_modules/ and the cloned gstack/ tooling repo.
- Do not rewrite before understanding current behavior.
- Preserve externally visible behavior unless requirements explicitly change it.
- Identify constellation flows, TLE data contracts, propagation interfaces, estimator contracts, H3 mapping behavior, UI flows, backend APIs, and validation constraints.
- Add characterization tests before risky rewrites.
- Prefer incremental modernization over broad replacement unless the architecture docs justify replacement.

Before implementation, create or update:

- doc/Requirement.md
- doc/ArchitectureRoot.md
- doc/HLD.md
- doc/DD.md
- doc/milestone.md

For every issue or milestone, document:

- Objective
- Documentation reviewed
- Current behavior
- Expected behavior
- Affected files/classes/functions
- Requirements
- Architecture/design impact
- Common module impact
- Tests to add or update
- Validation commands
- Results
- Remaining risks

Common module rules:

All shared functionality must be centralized under a top-level common/ module.

The common module should contain:

- common/constants/
- common/enums/
- common/errors/
- common/validators/
- common/interfaces/
- common/config/
- common/utils/

Move shared definitions into common/ when they are reused or likely to drift, including:

- constellation names
- estimator types
- measurement types
- backend statuses
- route statuses
- H3 defaults
- numeric thresholds
- validation rules
- shared error definitions
- common interfaces and base abstractions

Testing and validation rules:

- All tests must pass.
- Test coverage must be at least 97% for statements, branches, functions, and lines.
- Do not lower thresholds to pass validation.
- Do not skip, disable, delete, weaken, or bypass tests to create a green build.
- A failing test means implementation, assumptions, requirements, coverage, or the test itself is wrong.
- Diagnose the root cause, fix it, and rerun tests.
- Repeat until no failures remain.

Required test categories:

- Unit tests
- Integration tests
- End-to-end tests
- Functional tests
- Non-functional tests
- Regression tests
- Boundary tests
- Edge-case tests
- Negative tests
- Error-handling tests
- Performance and scalability tests
- Reliability and stability tests
- Deterministic validation tests
- Browser/gstack QA for UI-visible flows

Required validation commands:

```powershell
npm run lint
npm test -- --runInBand --silent
npm run test:coverage -- --runInBand --silent
python tests\unit\skyfield_backend.test.py
python tests\integration\api-routes.integration.test.py
python scripts\run_all_tests.py
```

If Maven is installed and Java/Orekit is relevant:

```powershell
cd server
mvn test
```

Use /office-hours or /autoplan for planning.
Use /plan-eng-review for architecture-sensitive decisions.
Use /investigate for unclear behavior, failing tests, or production bugs.
Use /cso for auth, secrets, network, data governance, audit, or security-sensitive areas.
Use /qa for browser/user-facing flows.
Use /review before merging.
Use /ship only after validation passes.

Definition of done:

- Requirements are implemented.
- Architecture/HLD/DD remain accurate.
- All tests pass.
- Coverage is at least 97%.
- Shared code is centralized under common/.
- Constants and enums are centralized.
- Edge cases are tested.
- No critical, major, or medium defects remain.
- doc/milestone.md records files changed, commands run, results, exit status, and remaining risks.

Templates:

- Milestone implementation: doc/GSTACK_IMPLEMENTATION_TEMPLATE.md
- Issue implementation: doc/GSTACK_ISSUE_IMPLEMENTATION_TEMPLATE.md
