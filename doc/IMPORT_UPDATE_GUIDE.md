# Import Path Update Guide

After reorganizing files, you need to update all import paths. This guide shows the changes needed for each file.

## File: src/core/main.js

### Before:
```javascript
import { initCesium, viewer } from './cesium.js';
import { Constellation, setupSatelliteClick } from './sat.js';
import { toggleH3Layer, refreshH3Layer, isH3LayerVisible, getRenderedCount } from './h3MapLayer.js';
import {
    spawnAirborneTerminals,
    spawnMaritimeTerminals,
    updateUTMovement,
    seedUTsFromTracks,
    setupUTClick,
    updateUTCounter,
    getUTSpatialSummary,
    setUTRouteConstellation
} from './ut.js';
import {
    toggleLandingStations,
    clearLandingStations,
    landingVisibleState,
    refreshLandingStations,
    getLandingSpatialSummary
} from './lands.js';
import { getPopSpatialSummary } from './pops.js';
import { setupToolbar, setupUTToggle, updateUTInfoPanel } from './ui.js';
import { setupClickSound } from './sound.js';
import { H3_DEBUG_LIMITS, H3_QUERY_DEFAULTS } from './spatialConfig.js';
import { isH3OverlayVisible, setH3OverlayVisibility, clearH3Overlay } from './h3Overlay.js';
import { updateUTNetworkLinks, isLinkVisible, setLinkVisibility, clearLinkViz, getAllUTRouteSummaries, getRouteMetrics } from './linkViz.js';
import { renderH3CellOverlays, isH3CellsVisible, setH3CellsVisible, clearH3Cells } from './h3CellViz.js';
import { runValidationHarness } from './validationHarness.js';
```

### After:
```javascript
import { initCesium, viewer } from './cesium.js';
import { Constellation, setupSatelliteClick } from '../satellite/sat.js';
import { toggleH3Layer, refreshH3Layer, isH3LayerVisible, getRenderedCount } from '../h3/h3MapLayer.js';
import {
    spawnAirborneTerminals,
    spawnMaritimeTerminals,
    updateUTMovement,
    seedUTsFromTracks,
    setupUTClick,
    updateUTCounter,
    getUTSpatialSummary,
    setUTRouteConstellation
} from '../ut/ut.js';
import {
    toggleLandingStations,
    clearLandingStations,
    landingVisibleState,
    refreshLandingStations,
    getLandingSpatialSummary
} from '../ut/lands.js';
import { getPopSpatialSummary } from '../ut/pops.js';
import { setupToolbar, setupUTToggle, updateUTInfoPanel } from '../network/ui.js';
import { setupClickSound } from '../network/sound.js';
import { H3_DEBUG_LIMITS, H3_QUERY_DEFAULTS } from '../h3/spatialConfig.js';
import { isH3OverlayVisible, setH3OverlayVisibility, clearH3Overlay } from '../h3/h3Overlay.js';
import { updateUTNetworkLinks, isLinkVisible, setLinkVisibility, clearLinkViz, getAllUTRouteSummaries, getRouteMetrics } from '../network/linkViz.js';
import { renderH3CellOverlays, isH3CellsVisible, setH3CellsVisible, clearH3Cells } from '../h3/h3CellViz.js';
import { runValidationHarness } from '../network/validationHarness.js';
```

---

## File: src/satellite/sat.js

### Before:
```javascript
import * as satellite from 'https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm';
import { playClickSound } from './sound.js';
import { getGroundCandidates } from './groundCandidates.js';
import { H3_DEBUG_LIMITS } from './spatialConfig.js';
import { renderGroundCandidateOverlay, clearH3Overlay } from './h3Overlay.js';
```

### After:
```javascript
import * as satellite from 'https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm';
import { playClickSound } from '../network/sound.js';
import { getGroundCandidates } from '../h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '../h3/spatialConfig.js';
import { renderGroundCandidateOverlay, clearH3Overlay } from '../h3/h3Overlay.js';
```

---

## File: src/ut/ut.js

### Before:
```javascript
import { getGroundCandidates } from './groundCandidates.js';
import { H3_DEBUG_LIMITS } from './spatialConfig.js';
// ... other imports
```

### After:
```javascript
import { getGroundCandidates } from '../h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '../h3/spatialConfig.js';
// ... other imports
```

---

## File: src/ut/lands.js

### Before:
```javascript
import { getGroundCandidates } from './groundCandidates.js';
// ... other imports
```

### After:
```javascript
import { getGroundCandidates } from '../h3/groundCandidates.js';
// ... other imports
```

---

## File: src/h3/h3MapLayer.js

No changes needed (internal h3 module imports only)

---

## File: src/h3/h3Overlay.js

No changes needed (internal h3 module imports only)

---

## File: src/h3/h3CellViz.js

No changes needed (internal h3 module imports only)

---

## File: src/h3/spatialIndex.js

No changes needed (internal h3 module imports only)

---

## File: src/h3/spatialConfig.js

No changes needed (configuration file)

---

## File: src/h3/groundCandidates.js

No changes needed (internal h3 module imports only)

---

## File: src/network/ui.js

No changes needed (UI module)

---

## File: src/network/sound.js

No changes needed (sound module)

---

## File: src/network/linkViz.js

No changes needed (network module)

---

## File: src/network/validationHarness.js

No changes needed (validation module)

---

## File: public/index.html

### Before:
```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ConstellationViz</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cesium.com/downloads/cesiumjs/releases/1.104/Cesium.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/h3-js@4.1.0/dist/h3-js.umd.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm"></script>
</head>
<body>
    <!-- ... HTML content ... -->
    <script type="module" src="main.js"></script>
</body>
</html>
```

### After:
```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ConstellationViz</title>
    <link rel="stylesheet" href="../styles/style.css">
    <script src="https://cesium.com/downloads/cesiumjs/releases/1.104/Cesium.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/h3-js@4.1.0/dist/h3-js.umd.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm"></script>
</head>
<body>
    <!-- ... HTML content ... -->
    <script type="module" src="../src/core/main.js"></script>
</body>
</html>
```

---

## File: public/index.html - Asset References

### Before:
```html
<img src="image/constel.png" alt="Constellation">
<audio src="button-11.wav"></audio>
```

### After:
```html
<img src="../assets/images/constel.png" alt="Constellation">
<audio src="../assets/audio/button-11.wav"></audio>
```

---

## Summary of Changes

### Import Path Changes:
- `./cesium.js` → `./cesium.js` (same directory)
- `./sat.js` → `../satellite/sat.js`
- `./h3MapLayer.js` → `../h3/h3MapLayer.js`
- `./h3Overlay.js` → `../h3/h3Overlay.js`
- `./h3CellViz.js` → `../h3/h3CellViz.js`
- `./spatialIndex.js` → `../h3/spatialIndex.js`
- `./spatialConfig.js` → `../h3/spatialConfig.js`
- `./groundCandidates.js` → `../h3/groundCandidates.js`
- `./ut.js` → `../ut/ut.js`
- `./lands.js` → `../ut/lands.js`
- `./pops.js` → `../ut/pops.js`
- `./ui.js` → `../network/ui.js`
- `./sound.js` → `../network/sound.js`
- `./linkViz.js` → `../network/linkViz.js`
- `./validationHarness.js` → `../network/validationHarness.js`

### HTML Script References:
- `src="main.js"` → `src="../src/core/main.js"`
- `href="style.css"` → `href="../styles/style.css"`
- `src="image/..."` → `src="../assets/images/..."`
- `src="button-11.wav"` → `src="../assets/audio/button-11.wav"`

---

## Testing After Updates

1. **Check browser console** for any import errors
2. **Test satellite loading** - Load each constellation
3. **Test H3 map layer** - Toggle and change resolution
4. **Test user terminals** - Spawn and move UTs
5. **Test network links** - Visualize links
6. **Test audio** - Click buttons for sound
7. **Test validation** - Run validation harness

---

## Rollback Instructions

If something goes wrong, you can rollback by:

1. Moving files back to root directory
2. Reverting import paths to original
3. Reverting HTML script references

Or use git to revert changes:
```bash
git checkout .
```

---

## Notes

- All relative paths use `../` to go up one directory level
- CDN imports (Cesium.js, h3-js, satellite.js) remain unchanged
- Asset paths are relative to the HTML file location
- Test thoroughly after making changes
