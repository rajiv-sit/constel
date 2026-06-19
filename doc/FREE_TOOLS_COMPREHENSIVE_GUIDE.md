# Comprehensive Guide to FREE Open-Source Space Analysis Tools

## Overview

This document lists **ALL FREE, OPEN-SOURCE tools** mentioned in the space-analysis-ecosystem.html guide. Only tools marked as "Open Source" are included (SaVoir and commercial tools are excluded).

---

## 1. Full Mission Analysis & Astrodynamics Tools

### GMAT (General Mission Analysis Tool)
- **Language**: C++
- **Developer**: NASA
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Orbit propagation
  - Maneuver design
  - Interplanetary missions
  - Closest free alternative to STK Astrogator
  - Cross-platform (Linux, Windows, macOS)
- **Links**:
  - Website: https://etd.gsfc.nasa.gov/capabilities/capabilities-listing/general-mission-analysis-tool-gmat/
  - GitHub: https://github.com/nasa/gmat
- **Use Case**: Complete mission design and trajectory optimization

### Basilisk
- **Language**: Python
- **Developer**: University of Colorado
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - High-fidelity spacecraft simulation
  - Python interface
  - Dynamics + flight software simulation
  - Excellent for research and spacecraft GNC
- **Links**:
  - GitHub: https://github.com/AVSLab/basilisk
  - Documentation: https://avslab.github.io/basilisk/
- **Use Case**: Spacecraft dynamics and guidance/navigation/control research

### OpenSatKit
- **Language**: Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Mission operations framework
  - Built around open-source components
  - Good for educational prototypes
  - Operational mission planning
  - Modular architecture
- **Links**:
  - GitHub: https://github.com/OpenSatKit/OpenSatKit
  - Documentation: https://opensatkit.github.io/
- **Use Case**: Mission operations and educational prototyping

---

## 2. Professional Astrodynamics Libraries

### Orekit
- **Language**: Java
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - **Strongest STK Components alternative**
  - Access calculations
  - Visibility analysis
  - TLE support
  - Frames & time systems
  - Orbit determination
  - Maneuver planning
  - Event detection
  - Used in academia, agencies, industry
- **Links**:
  - Website: https://www.orekit.org/
  - GitHub: https://github.com/CS-SI/Orekit
- **Use Case**: Professional-grade astrodynamics library for custom applications

### Tudat
- **Language**: C++ and Python
- **Developer**: Delft University
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Deep-space and orbital dynamics
  - Estimation and navigation
  - Very active research use
  - High-performance computing
  - Trajectory optimization
- **Links**:
  - Website: https://tudat.tudelft.nl/
  - GitHub: https://github.com/tudat-team/tudat
- **Use Case**: Advanced orbital dynamics and trajectory optimization research

### Nyx Space
- **Language**: Rust
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Modern Rust-based astrodynamics
  - Orbit determination
  - Trajectory design
  - Growing ecosystem
  - High performance
  - Memory safe
- **Links**:
  - GitHub: https://github.com/nyx-space/nyx
  - Documentation: https://docs.rs/nyx-space/
- **Use Case**: Modern, high-performance astrodynamics library

---

## 3. Python Ecosystem

### poliastro
- **Language**: Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Built on Astropy
  - Orbit mechanics
  - Lambert solvers
  - Maneuvers
  - Educational and research friendly
  - Easy to learn
- **Links**:
  - Website: https://www.poliastro.space/
  - GitHub: https://github.com/poliastro/poliastro
- **Use Case**: Educational and rapid prototyping for orbit mechanics

### Skyfield
- **Language**: Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Satellite positions
  - TLE propagation
  - Ground station visibility
  - Astronomical calculations
  - Very lightweight
  - Excellent documentation
- **Links**:
  - Website: https://rhodesmill.org/skyfield/
  - GitHub: https://github.com/skyfielders/python-skyfield
- **Use Case**: Lightweight satellite position calculations and TLE handling

### Astropy
- **Language**: Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Coordinate systems
  - Time standards
  - Ephemerides
  - Foundation for many tools
  - Industry standard
  - Actively maintained
- **Links**:
  - Website: https://www.astropy.org/
  - GitHub: https://github.com/astropy/astropy
- **Use Case**: Foundation library for astronomical and astrodynamics calculations

### SGP4
- **Language**: Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Fast TLE propagation
  - Industry-standard SGP4
  - Often used with Skyfield
  - Lightweight
  - High performance
- **Links**:
  - GitHub: https://github.com/brandon-rhodes/python-sgp4
  - PyPI: https://pypi.org/project/sgp4/
- **Use Case**: Fast TLE-based satellite position propagation

---

## 4. Constellation & Coverage Analysis

### CesiumJS
- **Language**: JavaScript/Web
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Browser-based visualization
  - Satellites & sensors
  - Coverage displays
  - Often paired with Orekit
  - Interactive 3D globe
  - Real-time updates
- **Links**:
  - Website: https://cesium.com/
  - GitHub: https://github.com/CesiumGS/cesium
- **Use Case**: Web-based 3D visualization of satellites and coverage

---

## 5. Visualization Tools

### CesiumJS (also listed here)
- **Language**: JavaScript/Web
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Closest open-source STK globe replacement
  - Runs in browser
  - 3D visualization
  - Real-time updates
  - Highly customizable
- **Links**:
  - Website: https://cesium.com/
  - GitHub: https://github.com/CesiumGS/cesium
- **Use Case**: Professional 3D visualization for space applications

### Celestia
- **Language**: C++
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Interactive space visualization
  - Educational focus
  - Real-time rendering
  - Cross-platform
  - Extensible
- **Links**:
  - Website: https://celestiaproject.space/
  - GitHub: https://github.com/CelestiaProject/Celestia
- **Use Case**: Educational and interactive space visualization

### OpenSpace
- **Language**: C++
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Scientific visualization
  - Planetarium-scale displays
  - High-quality rendering
  - Research-focused
  - Immersive experience
- **Links**:
  - Website: https://www.openspaceproject.com/
  - GitHub: https://github.com/OpenSpace/OpenSpace
- **Use Case**: Scientific visualization and planetarium applications

---

## 6. Orbit Determination & Tracking

### Orekit (also listed above)
- **Language**: Java
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Full orbit determination capability
  - Batch processing
  - Sequential estimation
  - Measurement models
  - Parameter estimation
- **Links**:
  - Website: https://www.orekit.org/
  - GitHub: https://github.com/CS-SI/Orekit
- **Use Case**: Professional orbit determination and estimation

### Tudat (also listed above)
- **Language**: C++ and Python
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Estimation workflows
  - OD capabilities
  - Advanced algorithms
  - Research-grade
  - High performance
- **Links**:
  - Website: https://tudat.tudelft.nl/
  - GitHub: https://github.com/tudat-team/tudat
- **Use Case**: Advanced orbit determination research

### Find_Orb
- **Language**: C
- **Cost**: FREE (Open Source)
- **Capabilities**:
  - Asteroid orbit fitting
  - Satellite orbit fitting
  - Lightweight
  - Focused tool
  - Good for specific use cases
- **Links**:
  - GitHub: https://github.com/Bill-Gray/find_orb
  - Website: https://www.projectpluto.com/find_orb.htm
- **Use Case**: Specialized orbit fitting for asteroids and satellites

---

## Summary Table: All FREE Tools

| Tool | Language | Category | Primary Use | Complexity |
|------|----------|----------|-------------|-----------|
| **GMAT** | C++ | Mission Design | Trajectory optimization, maneuver planning | Medium |
| **Basilisk** | Python | Simulation | Spacecraft dynamics, GNC research | Medium |
| **OpenSatKit** | Python | Operations | Mission operations, educational | Low-Medium |
| **Orekit** | Java | Library | Access, visibility, OD (professional) | Medium-High |
| **Tudat** | C++/Python | Library | Advanced dynamics, trajectory optimization | High |
| **Nyx Space** | Rust | Library | Modern astrodynamics | Medium-High |
| **poliastro** | Python | Library | Orbit mechanics, educational | Low |
| **Skyfield** | Python | Library | Satellite positions, TLE handling | Low |
| **Astropy** | Python | Library | Coordinates, time, ephemerides | Low-Medium |
| **SGP4** | Python | Library | Fast TLE propagation | Low |
| **CesiumJS** | JavaScript | Visualization | 3D web-based visualization | Medium |
| **Celestia** | C++ | Visualization | Educational space visualization | Low-Medium |
| **OpenSpace** | C++ | Visualization | Scientific visualization, planetarium | Medium-High |
| **Find_Orb** | C | Orbit Fitting | Asteroid/satellite orbit fitting | Medium |

---

## Recommended Stacks by Use Case

### Use Case 1: Satellite Position Estimation (Current constel)
**Recommended Stack**:
1. **Skyfield** (Python) - Better TLE handling than raw SGP4
2. **Astropy** (Python) - Coordinate transformations
3. **CesiumJS** (JavaScript) - Visualization

**Installation**:
```bash
pip install skyfield astropy
npm install cesium
```

---

### Use Case 2: Professional Astrodynamics & Access Analysis
**Recommended Stack**:
1. **Orekit** (Java) - Primary astrodynamics library
2. **CesiumJS** (JavaScript) - Visualization
3. **Python** (Skyfield/poliastro) - Rapid prototyping

**Installation**:
```bash
sudo apt install default-jdk
pip install orekit skyfield poliastro
npm install cesium
```

---

### Use Case 3: Mission Design & Trajectory Optimization
**Recommended Stack**:
1. **GMAT** (C++) - Mission design tool
2. **Tudat** (C++/Python) - Advanced trajectory optimization
3. **CesiumJS** (JavaScript) - Visualization

**Installation**:
```bash
# GMAT: Download from https://sourceforge.net/projects/gmat/
# Tudat: pip install tudat
npm install cesium
```

---

### Use Case 4: Spacecraft Dynamics & GNC Research
**Recommended Stack**:
1. **Basilisk** (Python) - High-fidelity simulation
2. **Tudat** (C++/Python) - Dynamics library
3. **OpenSpace** (C++) - Scientific visualization

**Installation**:
```bash
pip install basilisk tudat
# OpenSpace: Build from source
```

---

### Use Case 5: Educational & Rapid Prototyping
**Recommended Stack**:
1. **poliastro** (Python) - Easy-to-learn orbit mechanics
2. **Skyfield** (Python) - Satellite positions
3. **Celestia** (C++) - Interactive visualization

**Installation**:
```bash
pip install poliastro skyfield
# Celestia: sudo apt install celestia
```

---

## Installation Guide for Ubuntu/WSL2

### Python Tools (Easiest)
```bash
# Update package manager
sudo apt update
sudo apt install -y python3-pip python3-dev

# Install all Python space analysis tools
pip install skyfield poliastro astropy sgp4

# Optional: Install Orekit (requires Java)
sudo apt install -y default-jdk
pip install orekit
```

### GMAT (Mission Design)
```bash
# Download from SourceForge
wget https://sourceforge.net/projects/gmat/files/GMAT/R2023a/GMAT-R2023a-Linux-x64.tar.gz
tar -xzf GMAT-R2023a-Linux-x64.tar.gz

# Or build from source
git clone https://github.com/nasa/gmat.git
cd gmat
# Follow build instructions in README
```

### CesiumJS (Web Visualization)
```bash
# Via npm
npm install cesium

# Or use CDN in HTML
# <script src="https://cesium.com/downloads/cesiumjs/releases/1.104/Cesium.js"></script>
```

### Celestia (Educational Visualization)
```bash
sudo apt install celestia
```

### OpenSpace (Scientific Visualization)
```bash
# Build from source
git clone https://github.com/OpenSpace/OpenSpace.git
cd OpenSpace
# Follow build instructions
```

---

## Cost Comparison

| Solution | Cost | Capabilities | Complexity |
|----------|------|--------------|-----------|
| **STK (Commercial)** | $10,000+/year | All-in-one | Low (GUI) |
| **SaVoir (Commercial)** | $5,000-15,000/year | Coverage analysis | Low (GUI) |
| **Open-Source Stack** | $0 | All-in-one (modular) | Medium (integration) |

---

## Key Advantages of FREE Tools

✅ **No licensing costs** - All completely free  
✅ **Linux-native** - No Windows admin required  
✅ **Open source** - Full transparency and customization  
✅ **Active development** - Regular updates and improvements  
✅ **Academic/Industry use** - Used by NASA, ESA, universities  
✅ **Modular** - Mix and match tools for your needs  
✅ **Community support** - GitHub issues, forums, documentation  

---

## Next Steps for constel

### Phase 1: Improve Satellite Position Estimation
- Replace raw SGP4 with **Skyfield** backend
- Add **Astropy** for better coordinate transformations
- Keep **CesiumJS** for visualization
- **Effort**: ~2 hours
- **Benefit**: ±1-3 km accuracy (vs ±1-5 km current)

### Phase 2: Add Access & Visibility Analysis
- Integrate **Orekit** for access calculations
- Add ground station visibility
- Display coverage footprints
- **Effort**: ~1-2 weeks
- **Benefit**: Professional-grade analysis

### Phase 3: Advanced Mission Design
- Integrate **GMAT** for trajectory optimization
- Add maneuver planning
- Support interplanetary missions
- **Effort**: ~2-4 weeks
- **Benefit**: Complete mission design capability

---

## References

- **GMAT**: https://etd.gsfc.nasa.gov/capabilities/capabilities-listing/general-mission-analysis-tool-gmat/
- **Basilisk**: https://avslab.github.io/basilisk/
- **OpenSatKit**: https://opensatkit.github.io/
- **Orekit**: https://www.orekit.org/
- **Tudat**: https://tudat.tudelft.nl/
- **Nyx Space**: https://github.com/nyx-space/nyx
- **poliastro**: https://www.poliastro.space/
- **Skyfield**: https://rhodesmill.org/skyfield/
- **Astropy**: https://www.astropy.org/
- **SGP4**: https://pypi.org/project/sgp4/
- **CesiumJS**: https://cesium.com/
- **Celestia**: https://celestiaproject.space/
- **OpenSpace**: https://www.openspaceproject.com/
- **Find_Orb**: https://www.projectpluto.com/find_orb.htm
