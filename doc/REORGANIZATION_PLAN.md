# constel - File Reorganization Plan

## Proposed Directory Structure

```
constel/
├── public/                         # Static web assets
│   ├── index.html                  # Main HTML entry point
│   └── favicon.ico                 # (optional)
│
├── src/                            # Source code
│   ├── core/                       # Core visualization & orchestration
│   │   ├── cesium.js               # Cesium.js initialization
│   │   ├── main.js                 # Application orchestrator
│   │   └── app.js                  # (optional) App initialization
│   │
│   ├── satellite/                  # Satellite tracking module
│   │   ├── sat.js                  # Satellite class & constellation manager
│   │   └── tle-proxy.py            # TLE proxy server (Python)
│   │
│   ├── h3/                         # H3 geospatial indexing
│   │   ├── h3MapLayer.js           # H3 hexagonal map layer
│   │   ├── h3Overlay.js            # H3 overlay visualization
│   │   ├── h3CellViz.js            # H3 cell visualization
│   │   ├── spatialIndex.js         # Spatial indexing utilities
│   │   ├── spatialConfig.js        # H3 configuration & defaults
│   │   └── groundCandidates.js     # Ground candidate selection
│   │
│   ├── ut/                         # User terminals (airborne & maritime)
│   │   ├── ut.js                   # User terminal management
│   │   ├── lands.js                # Landing station management
│   │   └── pops.js                 # Point-of-presence management
│   │
│   ├── network/                    # Network & visualization
│   │   ├── linkViz.js              # Network link visualization
│   │   ├── ui.js                   # UI controls & toolbar
│   │   ├── sound.js                # Audio feedback
│   │   └── validationHarness.js    # Validation & testing
│   │
│   └── utils/                      # Utility functions
│       └── (shared utilities)
│
├── assets/                         # Static assets
│   ├── audio/
│   │   └── button-11.wav           # Click sound effect
│   ├── images/
│   │   ├── constel.png             # Constellation visualization
│   │   └── (other images)
│   └── data/
│       ├── h3_regions.json         # H3 region definitions
│       └── (other data files)
│
├── config/                         # Configuration files
│   ├── default.json                # Default configuration
│   └── (user overrides)
│
├── styles/                         # CSS stylesheets
│   └── style.css                   # Global styling
│
├── doc/                            # Documentation
│   ├── ACTUAL_ARCHITECTURE.md      # Actual architecture
│   ├── SATELLITE_STATE_IMPROVEMENT_PROPOSAL.md
│   ├── FREE_TOOLS_COMPREHENSIVE_GUIDE.md
│   ├── H3_IMPLEMENTATION_SUMMARY.md
│   ├── H3_MAP_LAYER_GUIDE.md
│   ├── SATELLITE_POSITION_ESTIMATION.md
│   ├── space-analysis-ecosystem.html
│   ├── odtk_summary.html
│   └── MathSpec-Orbit Determination Tool Kit.pdf
│
├── tests/                          # Test files
│   ├── unit/
│   │   ├── test-satellite.js
│   │   ├── test-h3.js
│   │   └── test-ut.js
│   └── integration/
│       └── test-integration.js
│
├── h3/                             # H3 data (legacy, can be moved to assets/data)
│   ├── data/
│   │   └── h3_browser-demo-r2_res2.json
│   └── h3CellViz.js                # (duplicate, can be removed)
│
├── node_modules/                   # NPM dependencies
│   └── h3-js/
│
├── .gitignore                      # Git ignore rules
├── package.json                    # NPM dependencies
├── package-lock.json               # Dependency lock
├── README.md                       # Project documentation
├── REORGANIZATION_PLAN.md          # This file
└── index.html                      # (deprecated, move to public/)
```

---

## Migration Steps

### Step 1: Create Directory Structure
```bash
mkdir -p src/{core,satellite,h3,ut,network,utils}
mkdir -p public
mkdir -p assets/{audio,images,data}
mkdir -p config
mkdir -p styles
mkdir -p tests/{unit,integration}
```

### Step 2: Move Core Files
```bash
# Core modules
mv cesium.js src/core/
mv main.js src/core/

# Satellite tracking
mv sat.js src/satellite/
mv tle_proxy.py src/satellite/

# H3 geospatial
mv h3MapLayer.js src/h3/
mv h3Overlay.js src/h3/
mv h3CellViz.js src/h3/
mv spatialIndex.js src/h3/
mv spatialConfig.js src/h3/
mv groundCandidates.js src/h3/

# User terminals
mv ut.js src/ut/
mv lands.js src/ut/
mv pops.js src/ut/

# Network & visualization
mv linkViz.js src/network/
mv ui.js src/network/
mv sound.js src/network/
mv validationHarness.js src/network/

# Assets
mv button-11.wav assets/audio/
mv constel.png assets/images/
mv h3/data/* assets/data/

# Configuration
mv style.css styles/
mv index.html public/

# Keep h3/ directory for legacy data
```

### Step 3: Update Import Paths

**In public/index.html:**
```html
<!-- Update script imports -->
<script type="module" src="../src/core/main.js"></script>
<link rel="stylesheet" href="../styles/style.css">
```

**In src/core/main.js:**
```javascript
// Update all imports
import { initCesium, viewer } from '../core/cesium.js';
import { Constellation, setupSatelliteClick } from '../satellite/sat.js';
import { toggleH3Layer, refreshH3Layer, ... } from '../h3/h3MapLayer.js';
import { spawnAirborneTerminals, ... } from '../ut/ut.js';
import { toggleLandingStations, ... } from '../ut/lands.js';
import { getPopSpatialSummary } from '../ut/pops.js';
import { setupToolbar, ... } from '../network/ui.js';
import { setupClickSound } from '../network/sound.js';
import { H3_DEBUG_LIMITS, ... } from '../h3/spatialConfig.js';
import { isH3OverlayVisible, ... } from '../h3/h3Overlay.js';
import { updateUTNetworkLinks, ... } from '../network/linkViz.js';
import { renderH3CellOverlays, ... } from '../h3/h3CellViz.js';
import { runValidationHarness } from '../network/validationHarness.js';
```

**In src/core/cesium.js:**
```javascript
// Update any relative imports
```

**In src/satellite/sat.js:**
```javascript
// Update imports
import { playClickSound } from '../network/sound.js';
import { getGroundCandidates } from '../h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '../h3/spatialConfig.js';
import { renderGroundCandidateOverlay, clearH3Overlay } from '../h3/h3Overlay.js';
```

**In src/h3/groundCandidates.js:**
```javascript
// Update imports if any
```

**In src/ut/ut.js:**
```javascript
// Update imports
import { getGroundCandidates } from '../h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '../h3/spatialConfig.js';
```

**In src/ut/lands.js:**
```javascript
// Update imports
import { getGroundCandidates } from '../h3/groundCandidates.js';
```

**In src/ut/pops.js:**
```javascript
// Update imports
```

**In src/network/ui.js:**
```javascript
// Update imports if any
```

**In src/network/linkViz.js:**
```javascript
// Update imports if any
```

**In src/network/validationHarness.js:**
```javascript
// Update imports if any
```

### Step 4: Update package.json

```json
{
  "name": "constellation-viz-frontend",
  "version": "1.0.0",
  "description": "Real-time satellite visualization and analysis platform",
  "main": "src/core/main.js",
  "scripts": {
    "start": "python -m http.server 8000",
    "dev": "python -m http.server 8000",
    "test": "node tests/unit/test-*.js"
  },
  "dependencies": {
    "h3-js": "^4.4.0"
  },
  "devDependencies": {},
  "keywords": ["satellite", "visualization", "h3", "cesium"],
  "author": "",
  "license": "MIT"
}
```

### Step 5: Update .gitignore

```
# Dependencies
node_modules/
package-lock.json

# Build outputs
dist/
build/

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Environment
.env
.env.local
```

### Step 6: Create README for Each Module

**src/core/README.md:**
```markdown
# Core Module

Core visualization and application orchestration.

## Files
- `cesium.js` - Cesium.js viewer initialization
- `main.js` - Application orchestrator and event loop

## Dependencies
- Cesium.js (CDN)
- All other modules
```

**src/satellite/README.md:**
```markdown
# Satellite Module

Real-time satellite tracking and visualization.

## Files
- `sat.js` - Satellite class and constellation manager
- `tle-proxy.py` - TLE proxy server

## Features
- SGP4 propagation
- Multiple constellation support
- Real-time position updates
- Ground candidate selection
```

**src/h3/README.md:**
```markdown
# H3 Geospatial Module

H3 hexagonal grid and geospatial analysis.

## Files
- `h3MapLayer.js` - H3 hexagonal map layer
- `h3Overlay.js` - H3 overlay visualization
- `h3CellViz.js` - H3 cell visualization
- `spatialIndex.js` - Spatial indexing utilities
- `spatialConfig.js` - Configuration and defaults
- `groundCandidates.js` - Ground candidate selection

## Features
- Variable resolution (0-5)
- Light brown hexagon outlines
- Ground candidate indexing
- Coverage analysis
```

**src/ut/README.md:**
```markdown
# User Terminal Module

User terminal (airborne & maritime) management.

## Files
- `ut.js` - User terminal spawning and movement
- `lands.js` - Landing station management
- `pops.js` - Point-of-presence management

## Features
- Airborne terminal simulation
- Maritime terminal simulation
- Movement simulation
- Network routing
```

**src/network/README.md:**
```markdown
# Network & Visualization Module

Network links and advanced visualization.

## Files
- `linkViz.js` - Network link visualization
- `ui.js` - UI controls and toolbar
- `sound.js` - Audio feedback
- `validationHarness.js` - Validation and testing

## Features
- UT-to-satellite links
- Satellite-to-satellite links
- Satellite-to-landing links
- Interactive controls
```

---

## Benefits of Reorganization

✅ **Better organization** - Clear module separation  
✅ **Easier maintenance** - Find files quickly  
✅ **Scalability** - Easy to add new modules  
✅ **Testability** - Isolated test files  
✅ **Documentation** - Module-level READMEs  
✅ **Asset management** - Centralized assets  
✅ **Configuration** - Centralized config  

---

## Backward Compatibility

After reorganization:
- Update all import paths
- Update HTML script references
- Update Python imports
- Test all functionality
- Update documentation

---

## Implementation Checklist

- [ ] Create directory structure
- [ ] Move core files
- [ ] Move satellite files
- [ ] Move H3 files
- [ ] Move UT files
- [ ] Move network files
- [ ] Move assets
- [ ] Update import paths in main.js
- [ ] Update import paths in sat.js
- [ ] Update import paths in ut.js
- [ ] Update import paths in other modules
- [ ] Update HTML script references
- [ ] Update package.json
- [ ] Create .gitignore
- [ ] Create module READMEs
- [ ] Test all functionality
- [ ] Update documentation
- [ ] Commit changes

---

## Notes

1. **Legacy h3/ directory**: Can be kept for backward compatibility or removed after migration
2. **node_modules/**: Should remain at root level (npm convention)
3. **Import paths**: Use relative paths (e.g., `../h3/h3MapLayer.js`)
4. **CDN libraries**: Keep using CDN for Cesium.js and satellite.js
5. **Python backend**: Keep tle_proxy.py in src/satellite/ for easy access

---

## Next Steps

1. Review this plan
2. Create directory structure
3. Move files according to plan
4. Update import paths
5. Test functionality
6. Update documentation
7. Commit to version control
