#!/bin/bash

# ConstellationVizFrontend - File Reorganization Script
# This script reorganizes files according to the architecture

set -e  # Exit on error

echo "=== ConstellationVizFrontend Reorganization ==="
echo ""

# Step 1: Create directory structure
echo "Step 1: Creating directory structure..."
mkdir -p src/{core,satellite,h3,ut,network,utils}
mkdir -p public
mkdir -p assets/{audio,images,data}
mkdir -p config
mkdir -p styles
mkdir -p tests/{unit,integration}
echo "✓ Directory structure created"
echo ""

# Step 2: Move core files
echo "Step 2: Moving core files..."
[ -f cesium.js ] && mv cesium.js src/core/ && echo "  ✓ cesium.js"
[ -f main.js ] && mv main.js src/core/ && echo "  ✓ main.js"
echo ""

# Step 3: Move satellite files
echo "Step 3: Moving satellite files..."
[ -f sat.js ] && mv sat.js src/satellite/ && echo "  ✓ sat.js"
[ -f tle_proxy.py ] && mv tle_proxy.py src/satellite/ && echo "  ✓ tle_proxy.py"
echo ""

# Step 4: Move H3 files
echo "Step 4: Moving H3 geospatial files..."
[ -f h3MapLayer.js ] && mv h3MapLayer.js src/h3/ && echo "  ✓ h3MapLayer.js"
[ -f h3Overlay.js ] && mv h3Overlay.js src/h3/ && echo "  ✓ h3Overlay.js"
[ -f h3CellViz.js ] && mv h3CellViz.js src/h3/ && echo "  ✓ h3CellViz.js"
[ -f spatialIndex.js ] && mv spatialIndex.js src/h3/ && echo "  ✓ spatialIndex.js"
[ -f spatialConfig.js ] && mv spatialConfig.js src/h3/ && echo "  ✓ spatialConfig.js"
[ -f groundCandidates.js ] && mv groundCandidates.js src/h3/ && echo "  ✓ groundCandidates.js"
echo ""

# Step 5: Move UT files
echo "Step 5: Moving user terminal files..."
[ -f ut.js ] && mv ut.js src/ut/ && echo "  ✓ ut.js"
[ -f lands.js ] && mv lands.js src/ut/ && echo "  ✓ lands.js"
[ -f pops.js ] && mv pops.js src/ut/ && echo "  ✓ pops.js"
echo ""

# Step 6: Move network files
echo "Step 6: Moving network & visualization files..."
[ -f linkViz.js ] && mv linkViz.js src/network/ && echo "  ✓ linkViz.js"
[ -f ui.js ] && mv ui.js src/network/ && echo "  ✓ ui.js"
[ -f sound.js ] && mv sound.js src/network/ && echo "  ✓ sound.js"
[ -f validationHarness.js ] && mv validationHarness.js src/network/ && echo "  ✓ validationHarness.js"
echo ""

# Step 7: Move assets
echo "Step 7: Moving assets..."
[ -f button-11.wav ] && mv button-11.wav assets/audio/ && echo "  ✓ button-11.wav"
[ -f constel.png ] && mv constel.png assets/images/ && echo "  ✓ constel.png"
[ -d image ] && mv image/* assets/images/ 2>/dev/null && echo "  ✓ image files" || true
[ -d h3/data ] && cp -r h3/data/* assets/data/ 2>/dev/null && echo "  ✓ h3 data files" || true
echo ""

# Step 8: Move styles
echo "Step 8: Moving styles..."
[ -f style.css ] && mv style.css styles/ && echo "  ✓ style.css"
echo ""

# Step 9: Move HTML
echo "Step 9: Moving HTML..."
[ -f index.html ] && mv index.html public/ && echo "  ✓ index.html"
echo ""

# Step 10: Create module READMEs
echo "Step 10: Creating module documentation..."

cat > src/core/README.md << 'EOF'
# Core Module

Core visualization and application orchestration.

## Files
- `cesium.js` - Cesium.js viewer initialization
- `main.js` - Application orchestrator and event loop

## Dependencies
- Cesium.js (CDN)
- All other modules

## Description
The core module initializes the Cesium.js 3D globe viewer and orchestrates all other modules through the main event loop.
EOF
echo "  ✓ src/core/README.md"

cat > src/satellite/README.md << 'EOF'
# Satellite Module

Real-time satellite tracking and visualization.

## Files
- `sat.js` - Satellite class and constellation manager
- `tle-proxy.py` - TLE proxy server

## Features
- SGP4 propagation
- Multiple constellation support (GPS, Galileo, GLONASS, Kuiper, Starlink)
- Real-time position updates
- Ground candidate selection
- Orbit path visualization

## Dependencies
- satellite.js (CDN)
- h3 module (ground candidates)
EOF
echo "  ✓ src/satellite/README.md"

cat > src/h3/README.md << 'EOF'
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
- Spatial queries

## Dependencies
- h3-js (npm)
EOF
echo "  ✓ src/h3/README.md"

cat > src/ut/README.md << 'EOF'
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
- Live track integration

## Dependencies
- h3 module (spatial indexing)
EOF
echo "  ✓ src/ut/README.md"

cat > src/network/README.md << 'EOF'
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
- Audio feedback
- Validation testing

## Dependencies
- All other modules
EOF
echo "  ✓ src/network/README.md"

echo ""

# Step 11: Summary
echo "=== Reorganization Complete ==="
echo ""
echo "New structure:"
echo "  src/core/          - Core visualization"
echo "  src/satellite/     - Satellite tracking"
echo "  src/h3/            - H3 geospatial"
echo "  src/ut/            - User terminals"
echo "  src/network/       - Network & visualization"
echo "  public/            - Static web assets"
echo "  assets/            - Images, audio, data"
echo "  styles/            - CSS stylesheets"
echo "  config/            - Configuration files"
echo "  tests/             - Test files"
echo ""
echo "Next steps:"
echo "  1. Update import paths in src/core/main.js"
echo "  2. Update script references in public/index.html"
echo "  3. Test all functionality"
echo "  4. Update documentation"
echo ""
echo "✓ Done!"
