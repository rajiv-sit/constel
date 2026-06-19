# H3 Enhancer Milestone Plan

## Objective

Introduce `h3-js` into `constel` to improve spatial indexing, candidate pruning, clustering, and future routing workflows involving:

- landing stations
- POPs
- user terminals (UTs)
- future ground-to-space-to-ground path selection
- future density and coverage overlays

This plan focuses on using H3 as a **ground-side spatial acceleration layer**, not as a replacement for orbital propagation or Cesium rendering.

---

## Implementation Status Snapshot

### Implemented

- `h3-js` integrated through browser ES module imports
- generic H3 spatial index module created: `spatialIndex.js`
- centralized H3 tuning module created: `spatialConfig.js`
- landing stations indexed by constellation in `lands.js`
- POPs indexed by constellation in `pops.js`
- UTs indexed in `ut.js`
- UT H3 updates optimized to only reindex on cell change
- routing-oriented candidate layer created: `groundCandidates.js`
- candidate pruning now includes:
  - H3 nearby-cell lookup
  - exact haversine distance sorting
  - max-distance filtering
  - shortlist truncation
- UT info panel shows H3 candidate summaries
- satellite info panel shows H3 candidate summaries
- H3 debug panel added to the UI
- H3 overlay module added: `h3Overlay.js`
- overlay supports:
  - source marker
  - candidate markers
  - candidate labels
  - source-to-candidate lines
- overlay toggle added to the UI
- H3 resolutions, shortlist sizes, summary limits, and max-distance thresholds are centralized in config

### Partially Implemented / Next Steps

- H3 overlays currently visualize shortlisted candidates, but not actual H3 cell boundaries
- no dedicated POP UI panel yet
- no explicit route object or route scoring engine yet
- no inter-satellite routing logic yet
- no benchmark harness yet for comparing H3 tuning options
- no automated tests yet for H3 modules

### Not Yet Implemented

- H3 cell polygon overlays on the globe
- zoom-dependent aggregation layers
- density heatmaps / choropleths
- route scoring / policy constraints / elevation-angle filtering
- persistent debug mode settings
- backend-assisted H3 workflows

---

## Why H3 in This Repo

The current frontend already supports:

- live constellation loading
- Cesium globe rendering
- landing station toggling
- UT spawning and movement
- satellite propagation via `satellite.js`

As the project grows toward:

- landing station → satellite → satellite → POP routing
- more landing stations and POPs
- more UTs and live feeds
- richer overlays and analytics

naive geographic comparisons will become expensive.

H3 solves this by:

- assigning lat/lon points to hierarchical hexagonal cells
- enabling fast nearby-cell lookup
- reducing all-to-all comparisons
- supporting clustering and aggregation naturally

---

## Scope

### In Scope

- integrate `h3-js` into the frontend
- spatially index landing stations
- spatially index POPs
- spatially index UTs
- define reusable spatial query utilities
- support candidate pruning for future routing
- support future clustering and density overlays
- define performance instrumentation and rollout phases

### Out of Scope for Initial H3 Integration

- replacing Cesium
- replacing `satellite.js`
- full inter-satellite routing engine
- full RF/link-budget modeling
- backend geospatial services
- WebAssembly/native H3 integration

---

## High-Level Architecture

### Existing Responsibilities

- **Cesium**: rendering globe, entities, labels, paths
- **satellite.js**: TLE parsing and orbital propagation
- **UI modules**: controls, status, info panels

### New Responsibility for H3

- **h3-js**: spatial indexing and candidate pruning for ground assets

### Conceptual Flow

1. Ground assets are assigned to H3 cells at chosen resolutions.
2. Query points or regions are converted to H3 cells.
3. Nearby cells are searched first.
4. Only shortlisted candidates go through exact geographic or visibility checks.
5. Cesium renders the final selected entities/links.

---

## Primary Use Cases

## 1. Landing Station Spatial Indexing

### Goal

Efficiently find landing stations near:

- a satellite subpoint
- a projected coverage region
- a UT region
- a POP region

### H3 Role

- map each landing station to an H3 cell
- query nearby cells around a target point
- reduce candidate landing stations before exact checks

### Current Status

Implemented.

### Benefits

- faster nearest-station lookup
- scalable station selection
- easier regional grouping and filtering

---

## 2. POP Spatial Indexing

### Goal

Efficiently find POPs near:

- landing stations
- downlink regions
- UT clusters
- projected service regions

### H3 Role

- map each POP to an H3 cell
- query nearby cells for candidate POPs
- support future ingress/egress path selection

### Current Status

Implemented with placeholder POP datasets by constellation.

### Benefits

- faster POP candidate selection
- easier regional routing logic
- future support for POP density overlays

---

## 3. UT Spatial Indexing

### Goal

Efficiently manage and query UTs by region.

### H3 Role

- assign each UT to an H3 cell
- update cell membership as UTs move
- support nearby-UT queries and clustering

### Current Status

Implemented, including movement-aware reindex optimization.

### Benefits

- scalable UT lookup
- efficient regional summaries
- future heatmaps and density layers
- reduced nearest-neighbor search cost

---

## 4. Candidate Pruning for Routing

### Goal

Prepare for future path workflows such as:

- landing station → satellite
- landing station → satellite → satellite
- landing station → satellite → POP
- UT → satellite → landing station / POP

### H3 Role

H3 should not decide orbital routing directly, but it should reduce the ground-side search space.

### Current Status

Implemented as a reusable candidate layer in `groundCandidates.js`.

### Current Candidate Pipeline

1. convert query point to H3 cell
2. query nearby cells
3. compute exact haversine distance
4. filter by max-distance thresholds
5. truncate to shortlist size

### Benefits

- avoids brute-force checks against all ground assets
- creates a clean foundation for future routing logic

---

## 5. Clustering and Density Overlays

### Goal

Support future visual layers such as:

- landing station density
- POP density
- UT density
- service region summaries
- regional traffic overlays

### H3 Role

- aggregate counts by H3 cell
- render cell-based overlays or summaries
- support multi-resolution views

### Current Status

Partially implemented.

Implemented now:

- H3 summary counts in the debug panel
- top indexed cells shown for landing stations, POPs, and UTs

Not yet implemented:

- H3 cell polygon overlays
- density heatmaps
- zoom-dependent aggregation rendering

---

## Implemented Modules

## `spatialIndex.js`

### Responsibility

Centralized generic H3 indexing logic.

### Implemented Capabilities

- lat/lon → H3 cell
- insert/update/remove asset
- query nearby cells
- query exact cell contents
- aggregate counts by cell
- reverse lookup from asset ID to cell

---

## `spatialConfig.js`

### Responsibility

Centralized H3 tuning knobs.

### Implemented Config Areas

- landing resolution
- POP resolution
- UT resolution
- default ring sizes
- shortlist sizes
- max-distance thresholds
- debug summary limits

---

## `lands.js`

### Implemented

- landing station H3 indexing by constellation
- nearby landing station queries
- landing spatial summaries
- landing entities annotated with H3 cell IDs

---

## `pops.js`

### Implemented

- POP datasets by constellation
- POP H3 indexing
- nearby POP queries
- POP spatial summaries

---

## `ut.js`

### Implemented

- UT H3 indexing on creation
- movement-aware H3 updates
- nearby UT queries
- UT spatial summaries
- UT info includes H3 cell ID

---

## `groundCandidates.js`

### Implemented

- combined landing/POP/UT candidate lookup
- exact distance sorting
- max-distance filtering
- shortlist truncation
- reusable candidate APIs for future routing

---

## `h3Overlay.js`

### Implemented

- source marker rendering
- candidate marker rendering
- candidate labels
- source-to-candidate lines
- overlay visibility state
- overlay clearing

---

## `ui.js` and `sat.js`

### Implemented

- UT-side H3 candidate summaries
- satellite-side H3 candidate summaries
- overlay rendering triggered from UT selection
- overlay rendering triggered from satellite selection

---

## `main.js`

### Implemented

- H3 debug panel updates
- overlay toggle wiring
- runtime display of:
  - resolutions
  - indexed counts
  - top cells
  - max-distance thresholds

---

## Data Model Recommendations

## Asset Shape

Each indexed asset should have at least:

```js
{
  id: string,
  type: 'landing' | 'pop' | 'ut',
  lat: number,
  lon: number,
  metadata?: object
}
```

## Index Structure

Implemented internal structure:

```js
Map<h3Cell, Map<assetId, asset>>
```

Reverse lookup:

```js
Map<assetId, h3Cell>
```

Why:

- fast insert/remove/update
- easy cell reassignment for moving UTs
- easy aggregation by cell

---

## Resolution Strategy

### Current Defaults

- landing stations: 6
- POPs: 6
- UTs: 7

### Current Distance Thresholds

- landing stations: 4000 km
- POPs: 5000 km
- UTs: 2500 km

### Notes

These are now centralized in `spatialConfig.js` and can be tuned without changing the indexing/query modules.

---

## Performance Strategy

## Goals

- reduce brute-force geographic comparisons
- keep UI responsive
- avoid unnecessary reindexing
- support future scaling in asset counts

## Implemented Techniques

### 1. Candidate Pruning
H3 cells reduce exact comparisons.

### 2. Reverse Lookup Maps
Asset-to-cell tracking supports efficient updates.

### 3. Incremental UT Updates
UTs only reindex when crossing into a new H3 cell.

### 4. Separate Broad vs Exact Filtering
- broad filter: H3 nearby cells
- exact filter: haversine distance + max-distance thresholds

### 5. Centralized Tuning
Resolutions, shortlist sizes, and thresholds are centralized.

---

## Risks and Mitigations

## Risk 1: Wrong Resolution Choice
### Impact
Poor performance or poor candidate quality.
### Mitigation
Config is centralized; next step is benchmarking.

## Risk 2: Over-Coupling H3 to Cesium Entities
### Impact
Harder testing and maintenance.
### Mitigation
Core indexing remains in generic modules; rendering is layered separately.

## Risk 3: UT Reindexing Overhead
### Impact
Tick-time slowdown.
### Mitigation
Implemented cell-change-only reindexing.

## Risk 4: Premature Routing Complexity
### Impact
Architecture becomes tangled.
### Mitigation
Routing remains candidate-oriented only; no full route engine yet.

## Risk 5: Visual Clutter from Overlays
### Impact
Poor UX.
### Mitigation
Overlay toggle implemented; distance filtering implemented.

---

## Testing Plan

## Still Needed

- unit tests for `spatialIndex.js`
- unit tests for candidate filtering logic
- integration tests for UT movement and H3 updates
- benchmark comparisons for different resolutions and thresholds

## Manual Validation Already Supported

- H3 debug panel
- UT candidate summaries
- satellite candidate summaries
- overlay visualization on the globe

---

## Observability / Debugging

### Implemented

- H3 debug panel in toolbar
- indexed counts for landing stations, POPs, UTs
- top H3 cells shown per asset type
- max-distance thresholds shown
- overlay toggle
- source marker + candidate markers + lines

### Still Needed

- H3 cell polygon overlays
- candidate count metrics before/after filtering
- persistent debug preferences

---

## Suggested Next Implementation Order

1. Add H3 cell polygon overlays on the globe
2. Add candidate count metrics before/after filtering
3. Add route scoring hooks for landing/POP selection
4. Add elevation-angle / visibility filtering
5. Add benchmark tooling for H3 tuning
6. Add automated tests for H3 modules
7. Add zoom-dependent density overlays

---

## Concrete Milestones

## Milestone A — H3 Foundation
Status: **Done**
- dependency added
- generic spatial index module created
- config module created

## Milestone B — Landing Station Indexing
Status: **Done**
- landing stations indexed
- nearby landing station queries implemented
- debug output available

## Milestone C — POP Indexing
Status: **Done**
- POP schema introduced
- POP indexing and queries implemented

## Milestone D — UT Spatial Layer
Status: **Done**
- UT indexing integrated
- movement-aware reindexing implemented
- UT aggregation available

## Milestone E — Routing Candidate Layer
Status: **Done**
- satellite/UT candidate lookup implemented
- landing/POP shortlist generation implemented
- distance filtering implemented

## Milestone F — Visualization and Analytics
Status: **Partially Done**
Implemented:
- overlay toggle
- source/candidate overlays
- debug inspection tools
- summary counts

Remaining:
- H3 cell polygon overlays
- density heatmaps
- zoom-dependent aggregation visuals

---

## Definition of Done

The H3 enhancement effort is considered successful when:

- `h3-js` is integrated cleanly into the frontend
- landing stations, POPs, and UTs can all be spatially indexed
- nearby candidate queries are reusable and fast
- moving UTs update efficiently
- routing-related candidate pruning is available for future path logic
- optional debug/visual tools exist to inspect H3 behavior
- the architecture remains modular and does not entangle H3 with orbital propagation logic

### Current Assessment

Most of the initial H3 enhancement scope is now implemented.

The remaining work is primarily in:

- richer visualization of H3 cells
- route scoring / visibility logic
- benchmarking
- automated testing

---

## Final Recommendation

Use `h3-js` as a focused spatial acceleration layer for ground-side assets.

Do not use H3 to replace orbital calculations.

Use H3 to make future features practical:

- landing station selection
- POP selection
- UT regional indexing
- candidate pruning for routing
- density and clustering overlays

This gives the project a scalable foundation for the next stage of development.
