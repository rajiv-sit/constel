# constel - Actual Architecture

## Real Project Structure

```
constel/
├── index.html                      # Main HTML entry point
├── main.js                         # Main application orchestrator
├── package.json                    # Node.js dependencies (h3-js)
├── package-lock.json               # Dependency lock file
├── style.css                       # Global styling
├── README.md                       # Project documentation
│
├── doc/                            # Documentation folder
│   ├── ARCHITECTURE.md             # Proposed architecture
│   ├── ACTUAL_ARCHITECTURE.md      # This file - actual architecture
│   ├── DOCUMENTATION_DIGEST.md     # Documentation summary
│   ├── FREE_TOOLS_COMPREHENSIVE_GUIDE.md
│   ├── H3_IMPLEMENTATION_SUMMARY.md
│   ├── H3_MAP_LAYER_GUIDE.md
│   ├── SATELLITE_POSITION_ESTIMATION.md
│   ├── SATELLITE_STATE_IMPROVEMENT_PROPOSAL.md
│   ├── space-analysis-ecosystem.html
│   ├── odtk_summary.html
│   └── MathSpec-Orbit Determination Tool Kit.pdf
│
├── image/                          # Image assets
│   └── constel.png                 # Constellation visualization image
│
├── h3/                             # H3 geospatial indexing
│   ├── data/                       # H3 data files
│   └── h3CellViz.js                # H3 cell visualization
│
├── node_modules/                   # NPM dependencies (h3-js)
│
├── Core Modules (Satellite Tracking)
│   ├── cesium.js                   # Cesium.js initialization & viewer setup
│   ├── sat.js                      # Satellite class & constellation manager
│   ├── main.js                     # Main event loop & orchestration
│   └── tle_proxy.py                # TLE proxy server (Python)
│
├── H3 Geospatial Modules
│   ├── h3MapLayer.js               # H3 hexagonal map layer (light brown outlines)
│   ├── h3Overlay.js                # H3 overlay visualization
│   ├── h3CellViz.js                # H3 cell visualization
│   ├── spatialIndex.js             # Spatial indexing utilities
│   └── spatialConfig.js            # H3 configuration & defaults
│
├── User Terminal (UT) Modules
│   ├── ut.js                       # User terminal spawning & movement
│   ├── lands.js                    # Landing station management
│   ├── pops.js                     # Point-of-presence (POP) management
│   └── groundCandidates.js         # Ground candidate selection
│
├── Network & Visualization Modules
│   ├── linkViz.js                  # Network link visualization
│   ├── ui.js                       # UI controls & toolbar
│   ├── sound.js                    # Audio feedback (button-11.wav)
│   └── validationHarness.js        # Validation & testing harness
│
├── Utility Modules
│   └── [other utility files]
│
├── Audio Assets
│   └── button-11.wav               # Click sound effect
│
└── Configuration & Build
    ├── tle_proxy.py                # TLE proxy server
    └── [other config files]
```

---

## Actual Module Organization

### 1. Core Visualization Layer

```
┌─────────────────────────────────────────────────────────┐
│              Core Visualization (Cesium.js)             │
├────────────────────────���────────────────────────────────┤
│                                                         │
│  cesium.js                                              │
│  ├─► Initialize Cesium viewer                          │
│  ├─► Setup 3D globe                                    │
│  ├─► Configure camera                                  │
│  ├─► Setup clock/time system                           │
│  └─► Export viewer instance                            │
│                                                         │
│  main.js (Orchestrator)                                │
│  ├─► Import all modules                                │
│  ├─► Initialize Cesium                                 │
│  ├─► Setup event listeners                             │
│  ├─► Manage clock updates                              │
│  ├─► Coordinate module interactions                    │
│  └─► Handle errors & status updates                    │
│                                                         │
└──────────────────────────────────────���──────────────────┘
```

**Files:**
- `cesium.js` - Cesium viewer initialization
- `main.js` - Application orchestrator
- `index.html` - HTML entry point
- `style.css` - Global styling

---

### 2. Satellite Tracking Module

```
┌─────────────────────────────────────────────────────────┐
│           Satellite Tracking & Visualization            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  sat.js                                                 │
│  ├─► Satellite class                                   │
│  │   ├─► TLE parsing (twoline2satrec)                  │
│  │   ├─► Orbit computation (SGP4)                      │
│  │   ├─► Position updates                              │
│  │   └─► Entity management                             │
│  │                                                     │
│  ├─► Constellation class                               │
│  │   ├─► TLE fetching (Celestrak API)                  │
│  │   ├─► Satellite loading                             │
│  │   ├─► Position updates (all satellites)             │
│  │   ├─► Highlighted satellite tracking                │
│  │   └─► Ground candidate calculations                 │
│  │                                                     │
│  └─► Click handling                                    │
│      ├─► Satellite selection                           │
│      ├─► Orbit highlighting                            │
│      ├─► Info panel updates                            │
│      └─► Ground candidate overlay                      │
│                                                         │
│  tle_proxy.py (Python Backend)                         │
│  └─► Proxy TLE requests from Celestrak                 │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Files:**
- `sat.js` - Satellite tracking logic
- `tle_proxy.py` - TLE proxy server

**Supported Constellations:**
- GPS
- Galileo
- GLONASS
- Kuiper
- Starlink

---

### 3. H3 Geospatial Module

```
┌─────────────────────────────────────────────────────────┐
│         H3 Hexagonal Grid & Geospatial Analysis        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  h3MapLayer.js (NEW - Light Brown Hexagons)            │
│  ├─► Generate H3 cells at resolution 0-5               │
│  ├─► Render hexagon outlines (light brown)             │
│  ├─► Toggle visibility                                 │
│  ├─► Refresh on resolution change                      │
│  └─► Display rendered count                            │
│                                                         │
│  h3Overlay.js                                           │
│  ├─► H3 overlay visualization                          │
│  ├─► Ground candidate overlay                          │
│  ├─► Coverage display                                  │
│  └─► Overlay management                                │
│                                                         │
│  h3CellViz.js                                           │
│  ├─► H3 cell visualization                             │
│  ├─► Cell highlighting                                 │
│  ├─► Cell selection                                    │
│  └─► Cell overlay rendering                            │
│                                                         │
│  spatialIndex.js                                        │
│  ├─► Spatial indexing utilities                        │
│  ├─► H3 cell queries                                   │
│  ├─► Distance calculations                             │
│  └─► Neighbor finding                                  │
│                                                         │
│  spatialConfig.js                                       │
│  ├─► H3 configuration defaults                         │
│  ├─► Query parameters                                  │
│  ├─► Debug limits                                      │
│  └─► Resolution settings                               │
│                                                         │
│  groundCandidates.js                                    │
│  ├─► Ground candidate selection                        │
│  ├─► Landing station queries                           │
│  ├─► POP queries                                       │
│  ├─► UT queries                                        │
│  └─► Distance-based filtering                          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Files:**
- `h3MapLayer.js` - H3 hexagonal map layer (NEW)
- `h3Overlay.js` - H3 overlay visualization
- `h3CellViz.js` - H3 cell visualization
- `spatialIndex.js` - Spatial indexing
- `spatialConfig.js` - Configuration
- `groundCandidates.js` - Ground candidate selection
- `h3/data/` - H3 data files
- `h3/h3CellViz.js` - H3 cell visualization (legacy)

**Features:**
- Resolution 0-5 support
- Light brown hexagon outlines
- Variable cell density
- Interactive controls
- Coverage analysis

---

### 4. User Terminal (UT) Module

```
┌─────────────────────────────────────────────────────────┐
│         User Terminals (Airborne & Maritime)            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ut.js                                                  │
│  ├─► Spawn airborne terminals                          │
│  ├─► Spawn maritime terminals                          │
│  ├─► Update UT movement                                │
│  ├─► Seed UTs from live tracks                         │
│  ├─► Click handling                                    │
│  ├─► Counter updates                                   │
│  ├─► Spatial summary queries                           │
│  └─► Route constellation management                    │
│                                                         │
│  lands.js                                               │
│  ├─► Landing station management                        │
│  ├─► Toggle visibility                                 │
│  ├─► Refresh stations                                  │
│  ├─► Spatial summary queries                           │
│  └─► Station data loading                              │
│                                                         │
│  pops.js                                                │
│  ├─► Point-of-presence (POP) management                │
│  ├─► POP visualization                                 │
���  ├─► Spatial summary queries                           │
│  └─► POP data loading                                  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Files:**
- `ut.js` - User terminal management
- `lands.js` - Landing station management
- `pops.js` - POP management

**Features:**
- Airborne terminal spawning
- Maritime terminal spawning
- Live track integration
- Movement simulation
- Spatial indexing

---

### 5. Network & Visualization Module

```
┌─────────────────────────────────────────────────────────┐
│        Network Links & Advanced Visualization           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  linkViz.js                                             │
│  ├─► UT -> Satellite links                             │
│  ├─► Satellite -> Satellite links                      │
│  ├─► Satellite -> Landing links                        │
│  ├─► Link visualization                                │
│  ├─► Link filtering                                    │
│  ├─► Route metrics                                     │
│  └─► Link management                                   │
│                                                         │
│  ui.js                                                  │
│  ├─► Toolbar setup                                     │
│  ├─► Button event handlers                             │
│  ├─► UT toggle controls                                │
│  ├─► Info panel updates                                │
│  └─► UI state management                               │
│                                                         │
│  sound.js                                               │
│  ├─► Click sound setup                                 │
│  ├─► Audio playback                                    │
│  └─► Sound effects                                     │
│                                                         │
│  validationHarness.js                                   │
│  ├─► Validation tests                                  │
│  ├─► Data integrity checks                             │
│  ├─► Performance metrics                               │
│  └─► Debug output                                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Files:**
- `linkViz.js` - Network link visualization
- `ui.js` - UI controls
- `sound.js` - Audio feedback
- `validationHarness.js` - Validation & testing
- `button-11.wav` - Click sound

---

## Data Flow Architecture

### Satellite Tracking Flow

```
1. Application Startup
   ├─► index.html loads
   ├─► main.js imports all modules
   ├─► cesium.js initializes viewer
   └─► Cesium clock starts

2. Constellation Loading
   ├─► User selects constellation (GPS, Galileo, etc.)
   ├─► sat.js fetches TLE from Celestrak API
   ├─► TLE parsed with satellite.js (SGP4)
   ├─► Satellite entities created in Cesium
   └─► Satellites rendered on globe

3. Real-Time Updates (Clock Tick)
   ├─► Clock advances (60 FPS)
   ├─► constellation.updateAll(currentDate)
   │   ├─► For each satellite:
   │   │   ├─► SGP4 propagation
   │   │   ├─► Position calculation
   │   │   └─► Entity position update
   │   └─► Cesium renders updated positions
   └─► Repeat

4. Satellite Click
   ├─► User clicks satellite
   ├─► setupSatelliteClick handler triggered
   ├─► Satellite highlighted
   ├─► Orbit path displayed
   ├─► Ground candidates calculated
   ├─► Info panel updated
   └─► H3 overlay rendered
```

### H3 Map Layer Flow

```
1. User Interaction
   ├─► User clicks "Show H3 Map"
   ├─► User selects resolution (0-5)
   └─► User clicks "Refresh H3 Map"

2. H3 Cell Generation
   ├─► h3MapLayer.generateH3Cells(resolution)
   ├─► h3.getRes0Cells() gets 122 base cells
   ├─► For each cell, get children at resolution
   └─► Return array of H3 cell indices

3. Rendering
   ├─► h3MapLayer.renderH3Hexagons(viewer, cells)
   ├─► For each cell:
   │   ├─► h3.cellToBoundary() gets vertices
   │   ├─► Convert to Cartesian coordinates
   │   ��─► Create polyline entity
   │   ├─► Set light brown color (#D2B48C)
   │   └─► Add to viewer
   └─► Display rendered count

4. User Interaction
   ├─► Change resolution
   ├─► Click "Refresh H3 Map"
   ├─► Clear old hexagons
   ├─► Generate new cells
   ├─► Render new grid
   └─► Update status
```

### User Terminal Flow

```
1. Initialization
   ├─► spawnAirborneTerminals(viewer)
   │   └─► Create simulated aircraft
   ├─► spawnMaritimeTerminals(viewer)
   │   └─► Create simulated ships
   └─► updateUTCounter()

2. Movement Simulation
   ├─► Clock tick
   ├─► updateUTMovement(clock)
   │   ├─► Update each UT position
   │   ├─► Calculate new lat/lon
   │   └─► Update Cesium entity
   └─► Repeat

3. Network Routing
   ├─► updateUTNetworkLinks(viewer, constellation, time)
   ├─► For each UT:
   │   ├─► Find serving satellite
   │   ├─► Find relay satellites
   │   ├─► Find landing station
   │   └─► Render links
   └─► Update metrics

4. User Interaction
   ├─► Click UT
   ├─► Show UT info panel
   ├─► Display route information
   └─► Highlight network path
```

---

## Module Dependencies

```
main.js (Orchestrator)
├─► cesium.js
│   └─► Cesium.js library
├─► sat.js
│   ├─► satellite.js (SGP4)
│   ├─► sound.js
│   └─► groundCandidates.js
├─► h3MapLayer.js
│   ├─► h3-js library
│   └─► spatialConfig.js
├─► ut.js
│   ├─► groundCandidates.js
│   └─► spatialIndex.js
├─► lands.js
│   ├─► groundCandidates.js
│   └─► spatialIndex.js
├─► pops.js
│   └─► spatialIndex.js
├─► ui.js
├─► sound.js
├─► spatialConfig.js
├─► h3Overlay.js
├─► linkViz.js
├─► h3CellViz.js
└─► validationHarness.js
```

---

## External Dependencies

### JavaScript Libraries (npm)
- **h3-js** (v4.4.0) - H3 geospatial indexing
- **satellite.js** (CDN) - SGP4 propagation
- **Cesium.js** (CDN) - 3D globe visualization

### Python Backend
- **Flask** - Web framework (for TLE proxy)
- **requests** - HTTP library

### Data Sources
- **Celestrak API** - Live TLE data
- **Local JSON files** - Landing stations, POPs, etc.

---

## Current Features

### Satellite Tracking
✅ Real-time satellite position estimation (SGP4)  
✅ Multiple constellation support (GPS, Galileo, GLONASS, Kuiper, Starlink)  
✅ Orbit path visualization  
✅ Satellite click interaction  
✅ Ground candidate selection  
✅ Speed calculation  

### H3 Geospatial
✅ H3 hexagonal grid visualization (NEW)  
✅ Variable resolution (0-5)  
✅ Light brown hexagon outlines  
✅ Interactive controls  
✅ Rendered count display  
✅ Ground candidate H3 indexing  

### User Terminals
✅ Airborne terminal spawning  
✅ Maritime terminal spawning  
✅ Movement simulation  
✅ Network routing  
✅ Link visualization  

### Visualization
✅ 3D Cesium globe  
✅ Real-time updates (60 FPS)  
✅ Interactive camera controls  
✅ Multiple visualization layers  
✅ Audio feedback  

---

## Proposed Enhancements

### Phase 1: Skyfield Integration (2-3 hours)
- Better TLE handling
- Improved coordinate transformations
- Actual velocity vectors
- Uncertainty quantification
- Accuracy: ±1-3 km (vs ±1-5 km current)

### Phase 2: Uncertainty Visualization (1-2 hours)
- Visual confidence intervals
- Uncertainty circles around satellites
- Accuracy display

### Phase 3: Orekit Integration (1-2 weeks)
- Access calculations
- Visibility analysis
- Orbit determination
- Covariance propagation
- Accuracy: ±0.5-2 km

### Phase 4+: Advanced Features
- Tudat: Trajectory optimization
- Basilisk: Spacecraft dynamics
- Find_Orb: Specialized orbit fitting
- Kalman filtering: Optimal state estimation

---

## File Statistics

| Category | Count | Files |
|----------|-------|-------|
| **Core Modules** | 3 | cesium.js, sat.js, main.js |
| **H3 Modules** | 6 | h3MapLayer.js, h3Overlay.js, h3CellViz.js, spatialIndex.js, spatialConfig.js, groundCandidates.js |
| **UT Modules** | 3 | ut.js, lands.js, pops.js |
| **Network Modules** | 4 | linkViz.js, ui.js, sound.js, validationHarness.js |
| **Configuration** | 2 | index.html, style.css |
| **Documentation** | 10 | Various .md files |
| **Assets** | 2 | button-11.wav, constel.png |
| **Python** | 1 | tle_proxy.py |
| **Total** | 31+ | All files |

---

## Architecture Characteristics

### Strengths
✅ **Modular design** - Each module has clear responsibility  
✅ **Real-time performance** - 60 FPS updates  
✅ **Extensible** - Easy to add new modules  
✅ **Web-based** - No installation required  
✅ **Open-source** - All dependencies are free  
✅ **Responsive** - Interactive controls  

### Current Limitations
⚠️ **SGP4 accuracy** - ±1-5 km (short-term)  
⚠️ **No uncertainty quantification** - No confidence intervals  
⚠️ **No orbit determination** - Cannot refine with measurements  
⚠️ **No access calculations** - Cannot compute visibility  
⚠️ **Numerical velocity** - Calculated from frame-to-frame distance  

### Improvement Path
→ Phase 1: Skyfield (better accuracy, actual velocity)  
→ Phase 2: Uncertainty visualization  
→ Phase 3: Orekit (professional-grade)  
→ Phase 4+: Advanced features  

---

## Conclusion

constel is a **web-based satellite visualization and analysis platform** that combines:

1. **Real-time 3D visualization** (Cesium.js)
2. **Satellite tracking** (SGP4 propagation)
3. **Geospatial analysis** (H3 hexagonal grids)
4. **User terminal simulation** (Airborne & maritime)
5. **Network routing** (Link visualization)
6. **Interactive controls** (UI & click handling)

The architecture is **modular, extensible, and ready for enhancement** through the proposed phased approach, enabling incremental improvements while maintaining backward compatibility.
