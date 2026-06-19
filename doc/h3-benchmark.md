# H3 Benchmark and Validation Harness

## Purpose

This document defines a lightweight manual benchmark and validation workflow for the H3-enhanced frontend.

It is intended to help verify:

- H3 indexing behavior
- candidate filtering behavior
- route summary generation
- overlay responsiveness
- live UT routing stability

This is a developer-facing harness, not an automated test suite.

---

## Areas Covered

### 1. H3 Spatial Indexing
Validate:
- landing station indexing
- POP indexing
- UT indexing
- H3 cell summaries
- H3 cell overlays

### 2. Candidate Filtering
Validate:
- nearby-cell candidate lookup
- max-distance filtering
- shortlist truncation
- candidate overlays

### 3. Routing Layer
Validate:
- UT → serving satellite link
- relay chain generation
- landing station connection
- POP continuation
- route hysteresis behavior

### 4. UI / Debug Layer
Validate:
- H3 debug panel
- H3 overlay toggle
- H3 cell toggle
- network link toggle
- UT info route summaries
- satellite info candidate summaries

---

## Manual Validation Checklist

## A. Startup Validation

1. Start the frontend:

```bash
cd /home/rs5420/workspace/constel
python3 -m http.server 8000
```

2. Open:

```text
http://localhost:8000
```

3. Confirm:
- app loads
- default constellation loads
- no permanent loading state
- H3 debug panel is visible

---

## B. Constellation Validation

For each working constellation:
- GPS
- Galileo
- GLONASS
- Kuiper

Validate:
- constellation loads successfully
- landing stations can be shown
- UTs can be shown
- H3 debug panel updates
- airborne UT routes realign to the selected constellation

Expected:
- landing indexed count changes by constellation
- POP indexed count changes by constellation
- route constellation in UT info matches selected constellation

---

## C. H3 Overlay Validation

1. Enable H3 overlay
2. Select a UT
3. Confirm:
- source marker appears
- candidate markers appear
- source-to-candidate lines appear

4. Select a satellite
5. Confirm:
- source marker changes to selected satellite
- candidate overlays update

Expected:
- overlay toggle hides/shows overlays correctly
- overlays clear when disabled

---

## D. H3 Cell Overlay Validation

1. Enable H3 cells
2. Confirm:
- polygon overlays appear for landing / POP / UT cells
- overlays refresh when constellation changes
- overlays refresh during runtime updates

Expected:
- cell colors match asset categories
- no stale polygons remain after toggle off

---

## E. Network Link Validation

1. Enable UTs
2. Enable links
3. Select a UT
4. Confirm live chain appears:
- UT → serving satellite
- serving satellite → relay chain
- relay chain → landing station
- landing station → POP

Expected:
- route is visible on globe
- UT info panel shows matching route summary
- H3 debug panel shows active routed UTs and hop counts

---

## F. Route Stability Validation

1. Select a UT
2. Observe route for at least 15 seconds
3. Confirm:
- serving satellite does not flap every frame
- relay chain remains relatively stable
- route summary remains coherent

Expected:
- hysteresis reduces rapid route switching

---

## G. Feasibility Validation

Observe routes and confirm:
- no obviously absurd UT-to-satellite links dominate the globe
- relay hops are shorter and more plausible than arbitrary global jumps
- landing and POP continuation only appear when feasible

Expected:
- route summaries may omit landing/POP if not feasible
- hop counts reflect actual rendered path

---

## H. Maritime Validation

1. Show UTs
2. Inspect maritime UTs
3. Confirm:
- maritime UTs move along persistent port-to-port routes
- maritime metadata appears in UT info
- maritime UTs participate in routing visualization

Expected:
- no simple random drift behavior for maritime UTs

---

## I. Airborne Validation

1. Inspect airborne UTs
2. Confirm:
- origin/destination base semantics appear
- route constellation appears
- landing station assignment aligns with selected constellation

Expected:
- airborne UTs behave like route-based flights, not random points

---

## Suggested Benchmark Scenarios

## Scenario 1: Baseline Runtime

- load GPS
- show UTs
- enable links
- enable H3 overlay
- enable H3 cells

Observe:
- responsiveness
- frame smoothness
- route stability

---

## Scenario 2: Constellation Switching

Switch repeatedly between:
- GPS
- Galileo
- GLONASS
- Kuiper

Observe:
- route reassignment correctness
- H3 debug panel refresh correctness
- overlay cleanup correctness

---

## Scenario 3: Selected UT Inspection

- select one airborne UT
- observe route summary
- observe route chain
- compare text and globe visuals

Expected:
- serving satellite in text matches first satellite in chain
- relay list matches visible relay chain
- landing and POP match visible endpoints

---

## Scenario 4: Selected Satellite Inspection

- select one satellite
- inspect candidate overlays
- inspect satellite info panel

Expected:
- candidate text matches visible candidate overlays

---

## Performance Observations to Record

When testing, record:

- constellation selected
- whether UTs are visible
- whether links are visible
- whether H3 overlays are visible
- whether H3 cells are visible
- approximate responsiveness
- whether route flapping occurs
- whether overlays become cluttered

---

## Known Current Limits

This harness should be interpreted with current implementation limits in mind:

- routing is heuristic, not globally optimal
- feasibility checks are threshold-based, not full RF/LOS models
- H3 cell overlays show top indexed cells, not all cells
- no automated assertions yet
- Starlink live loading may still depend on upstream availability

---

## Recommended Next Testing Upgrade

After this manual harness, the next step should be adding lightweight automated checks for:

- spatial index insert/update/remove
- candidate filtering thresholds
- route summary generation
- relay chain monotonic progress toward landing station

That would convert this from a manual validation guide into a repeatable engineering test workflow.
