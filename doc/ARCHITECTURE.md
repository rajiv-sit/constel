# constel Architecture

## Project Structure Overview

```
constel/
├── build_debug/                    # Debug build tree (build_debug.bat launches rfs_app.exe)
├── build_release/                  # Release build tree (build_release.bat launches rfs_app.exe)
├── cmake/                          # CMake tooling and presets
├── config/                         # JSON configuration files
│   ├── default_tracker_config.json # Default configuration
│   └── user_overrides/             # User-specific overrides
├── docs/                           # Documentation
│   ├── architecture.md             # This document
│   ├── SATELLITE_STATE_IMPROVEMENT_PROPOSAL.md
│   ├── FREE_TOOLS_COMPREHENSIVE_GUIDE.md
│   ├── space-analysis-ecosystem.html
│   └── odtk_summary.html
├── include/                        # Public headers
│   ├── config/                     # Configuration management
│   ├── simulation/                 # Simulation engine
│   ├── filters/                    # Filtering algorithms
│   ├── tracking/                   # Tracking algorithms
│   └── visualization/              # Visualization components
├── src/                            # Implementation (mirrors include/)
│   ├── config/
│   ├── simulation/
│   ├── filters/
│   ├── tracking/
│   └── visualization/
├── shaders/                        # Runtime shader files
│   ├── grid.vs                     # Grid vertex shader
│   ├── grid.fs                     # Grid fragment shader
│   └── [other shaders]
├── bindings/                       # ImGui backend sources
│   └── imgui/                      # Local ImGui docking package
├── vendor/                         # Third-party libraries
│   └── splinter/                   # Splinter B-spline toolkit
│       ├── include/                # B-spline headers
│       ├── src/                    # B-spline implementation
│       └── [order-3 continuity, builder/generator code]
├── tests/                          # Test suites
│   └── unit/                       # GoogleTest suites
│       ├── test_satellite_core.cpp
│       ├── test_h3_tessellation.cpp
│       └── test_server_time.cpp
├── web/                            # Web frontend (Cesium.js based)
│   ├── app.js                      # Main application logic
│   ├── index.html                  # Entry point
│   └── styles.css                  # Styling
├── h3/                             # H3 geospatial indexing
│   ├── h3_regions.json             # H3 region definitions
│   └── [H3 library files]
├── h3_service/                     # H3 service backend
│   ├── __init__.py
│   ├── tessellation.py             # H3 tessellation logic
│   └── h3_regions.json
├── build_debug.bat                 # Debug build script
├── build_release.bat               # Release build script
├── CMakeLists.txt                  # CMake configuration
├── conanfile.py                    # Conan package manager config
├── requirements.txt                # Python dependencies
├── server.py                       # Python backend server
├── satellite_core.py               # Satellite core logic
├── h3_tessellation.py              # H3 tessellation
├── landing_stations.json           # Landing station data
├── earth_only_clean_circlemask_120pct.png  # Earth texture
├── earth-north-pole.jpg            # North pole texture
├── README-browser-app.md           # Browser app documentation
└── REPO_DIGEST.md                  # Repository digest
```

---

## Architectural Layers

### 1. **Frontend Layer** (Web-based, JavaScript/HTML/CSS)

```
┌─────────────────────────────────────────────────────────┐
│                    Web Frontend                         │
│  (Cesium.js 3D Visualization + ImGui Controls)         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────┐  ┌──────────────────┐           │
│  │   Cesium.js      │  │   ImGui Bindings │           │
│  │  3D Globe        │  │   UI Controls    ���           │
│  │  Visualization   │  │   Panels         │           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
│  ��──────────────────┐  ┌──────────────────┐           │
│  │   H3 Map Layer   │  │   Satellite      │           │
│  │   Hexagons       │  │   Visualization  │           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
│  ┌──────────────────┐  ┌──────────────────┐           │
│  │   Ground         │  │   Coverage       │           │
│  │   Candidates     │  │   Analysis       │           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
└─────────────────────────────────────────────────────────┘
         │
         │ HTTP/WebSocket
         ▼
```

**Key Files:**
- `web/app.js` - Main application logic
- `web/index.html` - Entry point
- `web/styles.css` - Styling
- `h3MapLayer.js` - H3 hexagonal grid visualization
- `sat.js` - Satellite tracking and visualization
- `cesium.js` - Cesium.js initialization
- `main.js` - Main event loop and clock management

---

### 2. **Backend Layer** (Python/Flask)

```
┌─────────────────────────────────────────────────────────┐
│                  Python Backend Server                  │
│              (Flask + Astrodynamics Libraries)          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │         API Endpoints                            │  │
│  │  /api/tle - TLE data fetching                    │  │
│  │  /api/satellite/position - Position estimation  │  │
│  │  /api/h3/* - H3 tessellation endpoints           │  │
│  │  /api/access/* - Access calculations            │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │    Satellite Core Module                         │  │
│  │  (satellite_core.py)                             │  │
│  │  - TLE parsing and validation                    │  │
│  │  - SGP4 propagation (current)                    │  │
│  │  - Skyfield integration (Phase 1)                │  │
│  │  - Orekit integration (Phase 3)                  │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │    H3 Tessellation Module                        │  │
│  │  (h3_tessellation.py)                            │  │
│  │  - H3 cell generation                            │  │
│  │  - Region tessellation                           │  │
│  │  - Coverage analysis                             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │    H3 Service Module                             │  │
│  │  (h3_service/tessellation.py)                    │  │
│  │  - H3 region definitions                         │  │
│  │  - Spatial indexing                              │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
         │
         │ Python Libraries
         ▼
```

**Key Files:**
- `server.py` - Flask server and API endpoints
- `satellite_core.py` - Satellite position estimation
- `h3_tessellation.py` - H3 tessellation logic
- `h3_service/tessellation.py` - H3 service implementation
- `requirements.txt` - Python dependencies

---

### 3. **Data Layer**

```
┌─────────────────────────────────────────────────────────┐
│                   Data & Configuration                  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────┐  ┌──────────────────┐           │
│  │   TLE Data       │  │   Configuration  │           │
│  │  (Celestrak)     │  │   JSON Files     │           │
│  │  (Live API)      │  │  (default_*.json)│           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
│  ┌─���────────────────┐  ┌──────────────────┐           │
│  │   H3 Regions     │  │   Landing        │           │
│  │  (h3_regions.json)  │   Stations       │           │
│  │                  │  │  (JSON)          │           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
│  ┌──────────────────┐  ┌──────────────────┐           │
│  │   Earth Textures │  │   Ephemeris Data │           │
│  │  (PNG/JPG)       │  │  (DE421, etc)    │           │
│  └──────────────────┘  └──────────────────┘           │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Key Files:**
- `config/default_tracker_config.json` - Default configuration
- `h3_service/h3_regions.json` - H3 region definitions
- `landing_stations.json` - Landing station coordinates
- `earth_only_clean_circlemask_120pct.png` - Earth texture
- `earth-north-pole.jpg` - North pole texture

---

### 4. **Astrodynamics Libraries Layer**

```
┌────────────────────────��────────────────────────────────┐
│          Astrodynamics & Propagation Libraries          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Current Implementation (SGP4)                   │  │
│  │  - satellite.js (JavaScript)                     │  │
│  │  - python-sgp4 (Python)                          │  │
│  │  - Accuracy: ±1-5 km                             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌─────────────────────────────────────────���────────┐  │
│  │  Phase 1: Skyfield + Astropy (Recommended)       │  │
│  │  - Better TLE handling                           │  │
│  │  - Improved coordinate transformations           │  │
│  │  - Actual velocity vectors                       │  │
│  │  - Accuracy: ±1-3 km                             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Phase 3: Orekit (Professional-Grade)            │  │
│  │  - Access calculations                           │  │
│  │  - Visibility analysis                           │  │
│  │  - Orbit determination                           │  │
│  │  - Covariance propagation                        │  │
│  │  - Accuracy: ±0.5-2 km                           │  │
│  └────────────────────────────────────────���─────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Phase 4+: Advanced Tools                        │  │
│  │  - Tudat (Trajectory optimization)               │  │
│  │  - Basilisk (Spacecraft dynamics)                │  │
│  │  - Find_Orb (Orbit fitting)                      │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

### 5. **Visualization & Rendering Layer**

```
┌─────────────────────────────────────────────────────────┐
│           Visualization & Rendering                     │
├─────────────────��───────────────────────────────────────┤
│                                                         │
│  ┌───────────────���──────────────────────────────────┐  │
│  │  Cesium.js 3D Globe                              │  │
│  │  - Real-time satellite tracking                  │  │
│  │  - 3D visualization                              │  │
│  │  - Interactive controls                          │  │
│  │  - Camera management                             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  H3 Hexagonal Grid Layer                         │  │
│  │  - Light brown hexagon outlines                  │  │
│  │  - Variable resolution (0-5)                     │  │
│  │  - Interactive controls                          │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Shader System                                   │  │
│  │  - grid.vs (Vertex Shader)                       │  │
│  │  - grid.fs (Fragment Shader)                     │  │
│  │  - Custom rendering effects                      │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  ImGui Integration                               │  │
│  │  - Control panels                                │  │
│  │  - Real-time parameter adjustment                │  │
│  │  - Debug visualization                           │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow Architecture

### Satellite Position Estimation Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Data Flow: Satellite Tracking                │
└─────────────────────────────────────────────────────────────────┘

1. TLE Data Acquisition
   ┌──────────────────┐
   │  Celestrak API   │
   │  or Local API    │
   └────────┬─────────┘
            │
            ▼
   ┌──────────────���───────────────┐
   │  TLE Parser (satellite_core) │
   │  - Parse TLE lines           │
   │  - Validate format           │
   │  - Extract orbital elements  │
   └────────┬─────────────────────┘
            │
            ▼
2. Position Estimation (Current: SGP4)
   ┌──────────────────────────────┐
   │  SGP4 Propagation            │
   │  - Compute ECI position      │
   │  - Convert to geodetic       │
   │  - Calculate altitude        │
   └────────┬─────────────────────┘
            │
            ▼
3. Position Estimation (Phase 1: Skyfield)
   ┌──────────────────────────────┐
   │  Skyfield Backend            │
   │  - Better TLE handling       │
   │  - Improved transformations  │
   │  - Actual velocity vectors   │
   │  - Uncertainty quantification│
   └────────┬─────────────────────┘
            │
            ▼
4. Visualization
   ┌──────────────────────────────┐
   │  Cesium.js Rendering         │
   │  - Update entity position    │
   │  - Render on 3D globe        │
   │  - Update labels             │
   │  - Display orbit path        │
   └────────┬─────────────────────┘
            │
            ▼
5. User Interaction
   ┌──────────────────────────────┐
   │  Click Satellite             │
   │  - Highlight orbit           │
   │  - Show info panel           │
   │  - Calculate access          │
   │  - Display ground candidates │
   └──────────────────────────────┘
```

---

### H3 Tessellation Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Data Flow: H3 Tessellation                   │
└─────────────────────────────────────────────────────────────────┘

1. Resolution Selection
   ┌──────────────────┐
   │  User selects    │
   │  resolution 0-5  │
   └────────┬─────────┘
            │
            ▼
2. H3 Cell Generation
   ┌──────────────────────────────┐
   │  h3_tessellation.py          │
   │  - Get resolution-0 cells    │
   │  - Generate children cells   │
   │  - Build cell list           │
   └────────┬─────────────────────┘
            │
            ▼
3. Cell Boundary Computation
   ┌──────────────────────────────┐
   │  h3.cellToBoundary()         │
   │  - Get hexagon vertices      │
   │  - Convert to lat/lon        │
   │  - Create polygon            │
   └────────┬─────────────────────┘
            │
            ▼
4. Rendering
   ┌──────────────────────────────┐
   │  Cesium.js Polylines         │
   │  - Create polyline entities  │
   │  - Set light brown color     │
   │  - Render on globe           │
   │  - Update on resolution change
   └────────┬─────────────────────┘
            │
            ▼
5. User Interaction
   ┌──────────────────────────────┐
   │  Change Resolution           │
   │  - Clear old hexagons        │
   │  - Generate new cells        │
   │  - Render new grid           │
   │  - Update status display     │
   └──────────────────────────────┘
```

---

## Build System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Build System                               │
└─────────────────────────────────────────────────────────────────┘

build_debug.bat / build_release.bat
    │
    ├─► Conan (Dependency Management)
    │   └─► conanfile.py
    │       ├─► Fetch dependencies
    │       ├─► Generate CMake files
    │       └─► Setup build environment
    │
    ├─► CMake (Build Configuration)
    │   └─► CMakeLists.txt
    │       ├─► Configure project
    │       ├─► Set compiler flags
    │       ├─► Link libraries
    │       └─► Generate build files
    │
    ├─► Compiler (Build)
    │   ├─► Compile C++ sources
    │   ├─► Link object files
    │   └─► Generate executables
    │
    └─► Launch
        └─► build_debug/rfs_app.exe
            or
            build_release/rfs_app.exe
```

---

## Module Dependencies

```
┌─────────────────────────────────────────────────────────────────┐
│                    Module Dependencies                          │
└─────────────────────────────────────────────────────────────────┘

Frontend (JavaScript)
├─► Cesium.js (3D visualization)
├─► ImGui (UI controls)
├─► H3.js (H3 geospatial indexing)
└─► satellite.js (SGP4 propagation)

Backend (Python)
├─► Flask (Web framework)
├─► satellite-core (SGP4 propagation)
├─► Skyfield (Phase 1: Better TLE handling)
├─► Astropy (Coordinate transformations)
├─► h3-py (H3 geospatial indexing)
└─► Orekit (Phase 3: Professional astrodynamics)

C++ Core (Optional)
├─► CMake (Build system)
├─► Conan (Package manager)
├─► Splinter (B-spline toolkit)
├─► GoogleTest (Unit testing)
└─► OpenGL (Rendering)

Vendor Libraries
└─► splinter/ (B-spline order-3 continuity)
    ├─► Builder code
    └─► Generator code
```

---

## Configuration Management

```
┌─────────────────────────────────────────────────────────────────┐
│                  Configuration Hierarchy                        │
└─────────────────────────────────────────────────────────────────┘

1. Default Configuration
   └─► config/default_tracker_config.json
       ├─► Default satellite constellations
       ├─► Default visualization settings
       ├─► Default H3 resolution
       └─► Default API endpoints

2. User Overrides
   └─► config/user_overrides/
       ├─► Custom constellation settings
       ├─► Custom visualization preferences
       ├─► Custom H3 parameters
       └─► Custom API endpoints

3. Runtime Configuration
   └─► Environment variables
       ├─► API_PORT
       ├─► DEBUG_MODE
       ├─► H3_RESOLUTION
       └─► TLE_UPDATE_INTERVAL

4. Application State
   └─► In-memory configuration
       ├─► Current constellation
       ├─► Current H3 resolution
       ├─► Current visualization mode
       └─► Current camera position
```

---

## Testing Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Testing Framework                            │
└─────────────────────────────────────────────────────────────────┘

Unit Tests (GoogleTest)
├─► tests/unit/test_satellite_core.cpp
│   ├─► TLE parsing tests
│   ├─► SGP4 propagation tests
│   ├─► Position calculation tests
│   └─► Accuracy validation tests
│
├─► tests/unit/test_h3_tessellation.cpp
│   ├─► H3 cell generation tests
│   ├─► Boundary computation tests
│   ├─► Resolution tests
│   └─► Coverage tests
│
└─► tests/unit/test_server_time.cpp
    ├─► Time synchronization tests
    ├─► Clock management tests
    ├─► Frame rate tests
    └─► Performance tests

Integration Tests
├─► API endpoint tests
├─► Frontend-backend communication tests
├─► Data flow tests
└─► End-to-end scenario tests

Performance Tests
├─► Satellite rendering performance
├─► H3 tessellation performance
├─► API response time
└─► Memory usage profiling
```

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Deployment Structure                         │
└─────────────────────────────────────────────────────────────────┘

Development Environment
├─► Local build (build_debug.bat)
├─► Local Python server (server.py)
├─► Local web frontend (index.html)
└─► Local testing (GoogleTest)

Production Environment
├─► Release build (build_release.bat)
��─► Production Python server
│   ├─► Gunicorn/uWSGI
│   ├─► Nginx reverse proxy
│   └─► SSL/TLS encryption
├─► Production web frontend
│   ├─► Minified JavaScript
│   ├─► Optimized assets
│   └─► CDN distribution
└─► Production data
    ├─► Live TLE feeds
    ├─► Cached ephemeris data
    └─► Persistent configuration
```

---

## Key Technologies

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Cesium.js | 3D globe visualization |
| **Frontend** | ImGui | UI controls and panels |
| **Frontend** | H3.js | Hexagonal grid indexing |
| **Frontend** | JavaScript | Client-side logic |
| **Backend** | Flask | Web framework |
| **Backend** | Python | Server-side logic |
| **Astrodynamics** | SGP4 | Current satellite propagation |
| **Astrodynamics** | Skyfield | Phase 1 improvement |
| **Astrodynamics** | Orekit | Phase 3 professional-grade |
| **Geospatial** | H3 | Hexagonal grid system |
| **Build** | CMake | Build configuration |
| **Build** | Conan | Package management |
| **Testing** | GoogleTest | Unit testing |
| **Rendering** | OpenGL | Graphics rendering |
| **Splines** | Splinter | B-spline toolkit |

---

## Performance Characteristics

### Current Implementation (SGP4)
- **Satellite Position Accuracy**: ±1-5 km (short-term)
- **Computation Time**: ~1-5ms per satellite
- **Memory Usage**: ~5-10 MB
- **Supported Constellations**: GPS, Galileo, GLONASS, Kuiper, Starlink
- **Max Satellites**: 1000+ (depends on hardware)

### Phase 1 (Skyfield)
- **Satellite Position Accuracy**: ±1-3 km
- **Computation Time**: ~10-50ms per satellite
- **Memory Usage**: ~5-10 MB
- **Improvement**: Better velocity vectors, uncertainty quantification

### Phase 3 (Orekit)
- **Satellite Position Accuracy**: ±0.5-2 km
- **Computation Time**: ~50-200ms per satellite
- **Memory Usage**: ~50-100 MB
- **Additional Features**: Access calculations, visibility analysis

---

## Future Enhancement Roadmap

### Phase 1: Skyfield Integration (2-3 hours)
- ✅ Better TLE handling
- ✅ Improved coordinate transformations
- ✅ Actual velocity vectors
- ✅ Uncertainty quantification

### Phase 2: Uncertainty Visualization (1-2 hours)
- ✅ Visual confidence intervals
- ✅ Uncertainty circles around satellites
- ✅ Accuracy display

### Phase 3: Orekit Integration (1-2 weeks)
- ✅ Access calculations
- ✅ Visibility analysis
- ✅ Orbit determination
- ✅ Covariance propagation

### Phase 4+: Advanced Features
- ✅ Tudat: Trajectory optimization
- ✅ Basilisk: Spacecraft dynamics
- ✅ Find_Orb: Specialized orbit fitting
- ✅ Kalman filtering: Optimal state estimation

---

## Documentation References

- **SATELLITE_STATE_IMPROVEMENT_PROPOSAL.md** - Detailed enhancement proposal
- **FREE_TOOLS_COMPREHENSIVE_GUIDE.md** - All 14 free astrodynamics tools
- **space-analysis-ecosystem.html** - Open-source STK alternatives
- **odtk_summary.html** - Orbit determination theory
- **README-browser-app.md** - Browser application guide

---

## Conclusion

constel is a modular, scalable architecture that combines:
- **Real-time 3D visualization** (Cesium.js)
- **Satellite tracking** (SGP4/Skyfield/Orekit)
- **Geospatial analysis** (H3 hexagonal grids)
- **Professional astrodynamics** (multiple libraries)
- **Flexible configuration** (JSON-based)
- **Comprehensive testing** (GoogleTest)

The architecture supports incremental enhancement through a phased approach, allowing for immediate improvements (Phase 1) while maintaining backward compatibility and enabling future professional-grade capabilities (Phase 3+).
