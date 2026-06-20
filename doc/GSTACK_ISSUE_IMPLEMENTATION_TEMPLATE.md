# Gstack Issue Implementation Template

Use this template to implement a specific issue in `constel`. It is smaller than the milestone template, but keeps the same quality gates.

## Issue Header

```markdown
## Issue: <short issue title>

### Issue Source
- Link or reference:
- Reported behavior:
- Expected behavior:
- Affected constellation/state/orbit/H3/estimator flow:
- User-visible impact:
```

## 1. Documentation Review

Before code changes, read the relevant docs and list them here.

```markdown
### Documentation Reviewed
- AGENTS.md
- README.md
- doc/Requirement.md
- doc/ArchitectureRoot.md
- doc/HLD.md
- doc/DD.md
- doc/milestone.md
- doc/GSTACK_IMPLEMENTATION_TEMPLATE.md
- doc/<relevant-domain-doc>.md
- src/<affected-module>/README.md
```

## 2. Current Behavior Discovery

```markdown
### Current Behavior
- Affected files:
- Affected classes/functions:
- Existing constants/enums:
- Existing shared/common logic:
- Existing tests:
- Reproduction steps:
- Actual result:
- Expected result:
- Root-cause hypothesis:
```

## 3. Requirements for the Fix

```markdown
### Requirements
- Functional requirement:
- Non-functional requirement:
- Input data:
- Output data:
- Edge cases:
- Failure modes:
- Backward compatibility:
```

## 4. Common Module Decision

Every issue must explicitly decide whether shared code belongs in `common/`.

```markdown
### Common Module Decision
- Shared functions to move/add under `common/`:
- Constants to move/add under `common/constants/`:
- Enums/status values to move/add under `common/enums/`:
- Validators to move/add under `common/validators/`:
- Errors to move/add under `common/errors/`:
- Interfaces/base abstractions to move/add under `common/interfaces/`:
- Config/defaults to move/add under `common/config/`:
- Decision if no common change is needed:
```

## 5. Implementation Plan

```markdown
### Implementation Plan
- Files to modify:
- Files to add:
- Tests to add/update:
- Data migration or import migration:
- Risk:
- Rollback strategy:
```

## 6. Validation Plan

Select every applicable test category. Do not skip a relevant category just because it is inconvenient.

```markdown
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
- Performance/scalability tests:
- Reliability/stability tests:
- Deterministic validation tests:
- Browser/gstack QA, if UI-visible:
```

## 7. Required Commands

Run the smallest relevant tests first while developing, then run the complete validation set before closing the issue.

```powershell
npm run lint
npm test -- --runInBand --silent
npm run test:coverage -- --runInBand --silent
python tests\unit\skyfield_backend.test.py
python tests\integration\api-routes.integration.test.py
python scripts\run_all_tests.py
```

If Java/Maven is relevant and available:

```powershell
cd server
mvn test
```

If the issue changes browser-visible behavior, run gstack/browser QA and record the steps.

## 8. Results

```markdown
### Results
- Lint:
- Jest:
- Coverage statements:
- Coverage branches:
- Coverage functions:
- Coverage lines:
- Python Skyfield unit:
- Python API integration:
- Java/Orekit:
- Browser/gstack QA:
- Remaining skipped tests:
- Remaining risks:
```

## 9. Failure Loop

Repeat this loop until the issue is genuinely done:

1. Run the relevant tests.
2. If anything fails, diagnose root cause.
3. Fix implementation or test defect.
4. Add missing regression coverage.
5. Re-run the failing tests.
6. Re-run the complete validation set.
7. Confirm coverage is at least 95% for statements, branches, functions, and lines.

Never disable, delete, weaken, or bypass tests to make the issue pass.

## 10. Issue Definition of Done

The issue is done only when:

- The root cause is understood and documented.
- The implementation satisfies the documented requirements.
- Any shared functions/constants/enums/validators/errors/config are centralized under `common/`.
- Unit, integration, e2e, functional, non-functional, and relevant specialized tests pass.
- Coverage is at least 95% for statements, branches, functions, and lines.
- No critical, major, or medium defects remain.
- `doc/Requirement.md`, `doc/ArchitectureRoot.md`, `doc/HLD.md`, and `doc/DD.md` are updated if behavior or architecture changed.
- `doc/milestone.md` records the issue, files changed, commands run, results, and remaining risks.
