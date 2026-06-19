# constel Documentation Digest

## Overview

The `/doc` folder contains three key resources:
1. **space-analysis-ecosystem.html** - Comprehensive guide to open-source alternatives to STK
2. **odtk_summary.html** - Summary of Orbit Determination Tool Kit theory and algorithms
3. **MathSpec-Orbit Determination Tool Kit.pdf** - Detailed technical reference (414 pages)

---

## 1. Open-Source Space Analysis Ecosystem Guide

### Purpose
Provides a comprehensive mapping of **open-source alternatives to STK (Systems Tool Kit)** for orbital mechanics, constellation analysis, and satellite mission design on Linux/WSL2 systems.

### Key Insight
**STK is a monolithic, integrated suite ($10,000+/year)** that combines all space analysis capabilities in one GUI. The open-source ecosystem requires **combining multiple specialized tools** (all free) to achieve similar functionality.

### STK Capabilities & Open-Source Alternatives

| STK Module | Purpose | Best Open-Source Alternative | Cost |
|-----------|---------|------------------------------|------|
| **STK Components** | Core astrodynamics library (orbit propagation, access calculations, visibility, event detection) | **Orekit** (Java) | FREE |
| **STK Astrogator** | Mission design (trajectory optimization, maneuver planning, interplanetary) | **GMAT**, Tudat | FREE |
| **STK Coverage** | Satellite coverage over ground areas, constellation analysis | **Orekit + CesiumJS** | FREE |
| **STK Access Analysis** | Line-of-sight calculations between satellites and ground stations | **Orekit** | FREE |
| **STK Constellations** | Multi-satellite system analysis and performance evaluation | **Orekit**, Basilisk | FREE |
| **STK Visualization** | 3D globe visualization, satellite tracking, sensor coverage | **CesiumJS** | FREE |
| **STK Mission Design** | Complete mission planning from concept to execution | **GMAT**, Tudat | FREE |
| **STK Engine Automation** | Scripting and batch processing | **Orekit (Java/Python)** | FREE |

### Recommended Stack for Ubuntu/WSL2

#### Core Tools:
1. **Orekit** (Java)
   - Primary astrodynamics library
   - Access calculations, visibility analysis, orbit determination
   - Strongest STK Components alternative
   - Used in academia, agencies, industry

2. **GMAT** (C++)
   - Mission design and trajectory optimization
   - Orbit propagation, maneuver design
   - Interplanetary missions
   - NASA-developed, closest free alternative to STK Astrogator

3. **CesiumJS** (Web)
   - 3D visualization and coverage display
   - Browser-based, highly customizable
   - Real-time updates
   - Closest open-source STK globe replacement

4. **Python Ecosystem**
   - **Skyfield**: Satellite positions, TLE propagation, ground station visibility
   - **poliastro**: Orbit mechanics, Lambert solvers, maneuvers
   - **Astropy**: Coordinate systems, time standards, ephemerides
   - **SGP4**: Fast TLE propagation (industry-standard)

#### Workflow Example:
```
Design mission in GMAT
    ↓
Perform access analysis with Orekit (Java/Python)
    ↓
Visualize results in CesiumJS (browser-based)
    ↓
Automate with Python scripts (Skyfield/poliastro)
```

### Additional Tools

#### Full Mission Analysis Tools:
- **Basilisk** (Python) - High-fidelity spacecraft simulation, dynamics + flight software
- **OpenSatKit** (Python) - Mission operations framework, operational planning

#### Professional Libraries:
- **Tudat** (C++/Python) - Deep-space dynamics, estimation, trajectory optimization
- **Nyx Space** (Rust) - Modern astrodynamics, orbit determination, trajectory design

#### Visualization Tools:
- **Celestia** - Interactive space visualization, educational focus
- **OpenSpace** - Scientific visualization, planetarium-scale displays

#### Orbit Determination:
- **Find_Orb** - Asteroid/satellite orbit fitting, lightweight

### Cost Comparison
- **STK (Commercial)**: $10,000+ per year per license
- **Open-Source Stack**: $0 (completely free)
- **SaVoir (Commercial)**: $5,000-15,000 per year

### Installation on Ubuntu/WSL2

```bash
# Python tools
sudo apt update
sudo apt install -y python3-pip python3-dev
pip install skyfield poliastro astropy sgp4

# Orekit (requires Java)
sudo apt install -y default-jdk
pip install orekit

# GMAT (download from SourceForge or build from source)
git clone https://github.com/nasa/gmat.git

# CesiumJS (browser-based, no installation needed)
# Include in HTML: <script src="https://cesium.com/downloads/cesiumjs/releases/1.104/Cesium.js"></script>
```

### Key Advantages
✅ All tools are Linux-native  
✅ No Windows admin required  
✅ Full integration possible  
✅ Professional-grade capabilities  
✅ Active development and community support  
✅ Suitable for research, education, and operations  

---

## 2. Orbit Determination Tool Kit (ODTK) Summary

### Purpose
Technical reference describing the mathematical foundations, estimation theory, force models, measurement models, and algorithms used in **ODTK** - a professional software suite for determining and predicting spacecraft orbits from tracking data.

### Main Topics

#### 1. Orbit Determination Methods
- Initial Orbit Determination (IOD)
- Least Squares (LS)
- Sequential Processing (SP)
- Batch filtering / sequential least squares
- Optimal orbit determination (Kalman filtering)

#### 2. Estimation Theory & Kalman Filtering
- Gaussian probability distributions
- Covariance and uncertainty propagation
- Fundamental theorem of estimation
- Kalman filter derivation
- Sequential filtering
- Fixed-interval and variable-lag smoothers
- State-space transformations and observability

#### 3. Stochastic Modeling
- Gauss-Markov processes
- Vasicek processes
- Brownian motion
- White noise
- Clock noise models

#### 4. Spacecraft Dynamics & Force Models
- Two-body orbital motion
- Earth gravity field modeling
- Lunar gravity
- Atmospheric drag and lift
- Solar radiation pressure
- GPS-specific solar pressure models
- Impulsive and finite-duration maneuvers

#### 5. State Transition & Sensitivity Analysis
- State transition matrices
- Variational equations
- Partial derivatives with respect to dynamic parameters
- Error propagation through orbital dynamics

#### 6. Ground Station & Geometry Models
- Earth ellipsoid models
- Geodetic and geocentric coordinates
- Station location modeling
- Topocentric coordinate systems
- Observation geometry and line-of-sight calculations

#### 7. Tracking Measurement Models
- Azimuth/elevation angles
- Range
- Doppler
- TDOA (Time Difference of Arrival)
- FDOA (Frequency Difference of Arrival)
- DSN measurements
- TDRSS tracking
- GPS pseudorange
- GPS carrier phase measurements

#### 8. Atmospheric & Propagation Effects
- Tropospheric delay
- Ionospheric delay
- Atmospheric thermodynamics
- Solar corona effects
- Relativistic corrections in GPS measurements

#### 9. Least Squares Orbit Determination
- Batch least-squares estimation
- Normal equations
- Numerical solution methods
- Data editing and residual screening

#### 10. Initial Orbit Determination (IOD)
- Herrick–Gibbs method
- Gooding method
- Lambert-based approaches
- Treatment of measurement noise and outliers

### Overall Takeaway

ODTK is a **comprehensive mathematical specification** combining:
1. **Estimation theory** (Kalman filters, covariance analysis, smoothing)
2. **Orbital dynamics** (gravity, drag, solar pressure, maneuvers)
3. **Measurement modeling** (range, Doppler, GPS, TDRSS, TDOA/FDOA)
4. **Statistical uncertainty modeling**
5. **Operational orbit determination techniques**

### Target Audience
- Aerospace engineers
- Astrodynamicists
- Navigation specialists
- Developers implementing high-precision spacecraft orbit determination systems

---

## 3. MathSpec-Orbit Determination Tool Kit.pdf

### Overview
A 414-page technical reference document providing detailed mathematical specifications for ODTK's orbit determination algorithms.

### Content Structure
- Comprehensive mathematical foundations
- Estimation theory and Kalman filtering
- Force models and dynamics
- Measurement models
- Operational algorithms
- Uncertainty propagation
- State estimation techniques

### Use Case
Reference material for understanding the theoretical basis of professional orbit determination systems and implementing similar capabilities in custom software.

---

## Integration with constel

### Current Implementation
constel uses:
- **TLE + SGP4 propagation** for satellite position estimation
- **Cesium.js** for 3D visualization
- **Real-time clock updates** for animation

### Potential Enhancements from Documentation

#### From Open-Source Ecosystem Guide:
1. **Integrate Orekit** for advanced access calculations and visibility analysis
2. **Add constellation analysis** capabilities using Orekit
3. **Implement coverage analysis** for satellite footprints
4. **Enhance visualization** with CesiumJS features

#### From ODTK Documentation:
1. **Implement Kalman filtering** for improved position estimation
2. **Add measurement models** for tracking data integration
3. **Implement state transition matrices** for uncertainty propagation
4. **Add force model refinements** (atmospheric drag, solar pressure)

### Recommended Next Steps

1. **Short-term**: Integrate Orekit for access calculations
2. **Medium-term**: Add constellation coverage analysis
3. **Long-term**: Implement Kalman filtering for orbit determination

---

## Key Takeaways

### For Satellite Position Estimation:
- Current method (TLE + SGP4) is industry-standard and accurate for hours
- For improved accuracy, consider Kalman filtering (ODTK approach)
- Orekit provides professional-grade alternatives

### For Constellation Analysis:
- Open-source tools (Orekit, GMAT, CesiumJS) provide STK-equivalent capabilities
- No commercial license required
- All tools are Linux-native and free

### For Visualization:
- CesiumJS is the best open-source alternative to STK's visualization engine
- Already integrated in constel
- Can be enhanced with coverage analysis and measurement models

### For Operations:
- ODTK provides comprehensive orbit determination framework
- Kalman filtering is the standard approach for real-time estimation
- Measurement models are critical for accuracy

---

## References

### Documentation Files
- `space-analysis-ecosystem.html` - Open-source STK alternatives guide
- `odtk_summary.html` - ODTK theory and algorithms summary
- `MathSpec-Orbit Determination Tool Kit.pdf` - Technical reference (414 pages)

### Key Tools Mentioned
- **Orekit**: https://www.orekit.org/
- **GMAT**: https://etd.gsfc.nasa.gov/capabilities/capabilities-listing/general-mission-analysis-tool-gmat/
- **CesiumJS**: https://cesium.com/
- **Skyfield**: https://rhodesmill.org/skyfield/
- **poliastro**: https://www.poliastro.space/

### Related Documentation
- `SATELLITE_POSITION_ESTIMATION.md` - Current implementation details
- `H3_IMPLEMENTATION_SUMMARY.md` - H3 map layer integration
