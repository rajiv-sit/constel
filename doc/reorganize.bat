@echo off
REM ConstellationVizFrontend - File Reorganization Script (Windows)
REM This script reorganizes files according to the architecture

setlocal enabledelayedexpansion

echo === ConstellationVizFrontend Reorganization ===
echo.

REM Step 1: Create directory structure
echo Step 1: Creating directory structure...
if not exist "src\core" mkdir src\core
if not exist "src\satellite" mkdir src\satellite
if not exist "src\h3" mkdir src\h3
if not exist "src\ut" mkdir src\ut
if not exist "src\network" mkdir src\network
if not exist "src\utils" mkdir src\utils
if not exist "public" mkdir public
if not exist "assets\audio" mkdir assets\audio
if not exist "assets\images" mkdir assets\images
if not exist "assets\data" mkdir assets\data
if not exist "config" mkdir config
if not exist "styles" mkdir styles
if not exist "tests\unit" mkdir tests\unit
if not exist "tests\integration" mkdir tests\integration
echo ^✓ Directory structure created
echo.

REM Step 2: Move core files
echo Step 2: Moving core files...
if exist "cesium.js" (
    move cesium.js src\core\ >nul
    echo   ^✓ cesium.js
)
if exist "main.js" (
    move main.js src\core\ >nul
    echo   ^✓ main.js
)
echo.

REM Step 3: Move satellite files
echo Step 3: Moving satellite files...
if exist "sat.js" (
    move sat.js src\satellite\ >nul
    echo   ^✓ sat.js
)
if exist "tle_proxy.py" (
    move tle_proxy.py src\satellite\ >nul
    echo   ^✓ tle_proxy.py
)
echo.

REM Step 4: Move H3 files
echo Step 4: Moving H3 geospatial files...
if exist "h3MapLayer.js" (
    move h3MapLayer.js src\h3\ >nul
    echo   ^✓ h3MapLayer.js
)
if exist "h3Overlay.js" (
    move h3Overlay.js src\h3\ >nul
    echo   ^✓ h3Overlay.js
)
if exist "h3CellViz.js" (
    move h3CellViz.js src\h3\ >nul
    echo   ^✓ h3CellViz.js
)
if exist "spatialIndex.js" (
    move spatialIndex.js src\h3\ >nul
    echo   ^✓ spatialIndex.js
)
if exist "spatialConfig.js" (
    move spatialConfig.js src\h3\ >nul
    echo   ^✓ spatialConfig.js
)
if exist "groundCandidates.js" (
    move groundCandidates.js src\h3\ >nul
    echo   ^✓ groundCandidates.js
)
echo.

REM Step 5: Move UT files
echo Step 5: Moving user terminal files...
if exist "ut.js" (
    move ut.js src\ut\ >nul
    echo   ^✓ ut.js
)
if exist "lands.js" (
    move lands.js src\ut\ >nul
    echo   ^✓ lands.js
)
if exist "pops.js" (
    move pops.js src\ut\ >nul
    echo   ^✓ pops.js
)
echo.

REM Step 6: Move network files
echo Step 6: Moving network ^& visualization files...
if exist "linkViz.js" (
    move linkViz.js src\network\ >nul
    echo   ^✓ linkViz.js
)
if exist "ui.js" (
    move ui.js src\network\ >nul
    echo   ^✓ ui.js
)
if exist "sound.js" (
    move sound.js src\network\ >nul
    echo   ^✓ sound.js
)
if exist "validationHarness.js" (
    move validationHarness.js src\network\ >nul
    echo   ^✓ validationHarness.js
)
echo.

REM Step 7: Move assets
echo Step 7: Moving assets...
if exist "button-11.wav" (
    move button-11.wav assets\audio\ >nul
    echo   ^✓ button-11.wav
)
if exist "constel.png" (
    move constel.png assets\images\ >nul
    echo   ^✓ constel.png
)
echo.

REM Step 8: Move styles
echo Step 8: Moving styles...
if exist "style.css" (
    move style.css styles\ >nul
    echo   ^✓ style.css
)
echo.

REM Step 9: Move HTML
echo Step 9: Moving HTML...
if exist "index.html" (
    move index.html public\ >nul
    echo   ^✓ index.html
)
echo.

REM Step 10: Create module READMEs
echo Step 10: Creating module documentation...

(
echo # Core Module
echo.
echo Core visualization and application orchestration.
echo.
echo ## Files
echo - `cesium.js` - Cesium.js viewer initialization
echo - `main.js` - Application orchestrator and event loop
echo.
echo ## Dependencies
echo - Cesium.js (CDN)
echo - All other modules
echo.
echo ## Description
echo The core module initializes the Cesium.js 3D globe viewer and orchestrates all other modules through the main event loop.
) > src\core\README.md
echo   ^✓ src\core\README.md

(
echo # Satellite Module
echo.
echo Real-time satellite tracking and visualization.
echo.
echo ## Files
echo - `sat.js` - Satellite class and constellation manager
echo - `tle-proxy.py` - TLE proxy server
echo.
echo ## Features
echo - SGP4 propagation
echo - Multiple constellation support (GPS, Galileo, GLONASS, Kuiper, Starlink)
echo - Real-time position updates
echo - Ground candidate selection
echo - Orbit path visualization
echo.
echo ## Dependencies
echo - satellite.js (CDN)
echo - h3 module (ground candidates)
) > src\satellite\README.md
echo   ^✓ src\satellite\README.md

(
echo # H3 Geospatial Module
echo.
echo H3 hexagonal grid and geospatial analysis.
echo.
echo ## Files
echo - `h3MapLayer.js` - H3 hexagonal map layer
echo - `h3Overlay.js` - H3 overlay visualization
echo - `h3CellViz.js` - H3 cell visualization
echo - `spatialIndex.js` - Spatial indexing utilities
echo - `spatialConfig.js` - Configuration and defaults
echo - `groundCandidates.js` - Ground candidate selection
echo.
echo ## Features
echo - Variable resolution (0-5)
echo - Light brown hexagon outlines
echo - Ground candidate indexing
echo - Coverage analysis
echo - Spatial queries
echo.
echo ## Dependencies
echo - h3-js (npm)
) > src\h3\README.md
echo   ^✓ src\h3\README.md

(
echo # User Terminal Module
echo.
echo User terminal (airborne ^& maritime) management.
echo.
echo ## Files
echo - `ut.js` - User terminal spawning and movement
echo - `lands.js` - Landing station management
echo - `pops.js` - Point-of-presence management
echo.
echo ## Features
echo - Airborne terminal simulation
echo - Maritime terminal simulation
echo - Movement simulation
echo - Network routing
echo - Live track integration
echo.
echo ## Dependencies
echo - h3 module (spatial indexing)
) > src\ut\README.md
echo   ^✓ src\ut\README.md

(
echo # Network ^& Visualization Module
echo.
echo Network links and advanced visualization.
echo.
echo ## Files
echo - `linkViz.js` - Network link visualization
echo - `ui.js` - UI controls and toolbar
echo - `sound.js` - Audio feedback
echo - `validationHarness.js` - Validation and testing
echo.
echo ## Features
echo - UT-to-satellite links
echo - Satellite-to-satellite links
echo - Satellite-to-landing links
echo - Interactive controls
echo - Audio feedback
echo - Validation testing
echo.
echo ## Dependencies
echo - All other modules
) > src\network\README.md
echo   ^✓ src\network\README.md

echo.

REM Step 11: Summary
echo === Reorganization Complete ===
echo.
echo New structure:
echo   src\core\          - Core visualization
echo   src\satellite\     - Satellite tracking
echo   src\h3\            - H3 geospatial
echo   src\ut\            - User terminals
echo   src\network\       - Network ^& visualization
echo   public\            - Static web assets
echo   assets\            - Images, audio, data
echo   styles\            - CSS stylesheets
echo   config\            - Configuration files
echo   tests\             - Test files
echo.
echo Next steps:
echo   1. Update import paths in src\core\main.js
echo   2. Update script references in public\index.html
echo   3. Test all functionality
echo   4. Update documentation
echo.
echo ^✓ Done!
echo.
pause
