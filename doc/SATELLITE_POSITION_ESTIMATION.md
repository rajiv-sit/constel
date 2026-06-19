# Satellite Position Estimation in constel

## Overview

Satellite positions are estimated using **TLE (Two-Line Element) data** and the **SGP4 propagation model** via the **satellite.js library**. This is the industry-standard method for tracking real satellites.

## How It Works

### 1. TLE (Two-Line Element) Data

**What is TLE?**
- A standardized format for orbital parameters of satellites
- Contains 3 lines: satellite name + 2 lines of orbital elements
- Example:
  ```
  ISS (ZARYA)
  1 25544U 98067A   24169.50000000  .00016717  00000-0  29770-3 0  9005
  2 25544  51.6416 339.8014 0006703 130.5360 325.0288 15.54179074428652
  ```

**Where does TLE come from?**
- **Celestrak.org**: Free public source for GPS, Galileo, GLONASS, Kuiper TLEs
- **Starlink API**: Custom endpoint at `http://localhost:8010/api/tle?group=starlink`
- Updated regularly (daily or more frequently)

### 2. SGP4 Propagation Model

**What is SGP4?**
- Simplified General Perturbations 4 model
- Mathematical model that predicts satellite positions over time
- Accounts for:
  - Orbital mechanics (Kepler's laws)
  - Earth's oblateness (J2 perturbation)
  - Atmospheric drag
  - Gravitational perturbations

**How it works:**
1. Parse TLE data to extract orbital elements
2. Given a date/time, propagate the orbit forward/backward
3. Calculate satellite position in ECI (Earth-Centered Inertial) coordinates
4. Convert ECI to geodetic coordinates (latitude, longitude, altitude)
5. Convert to Cartesian coordinates for 3D visualization

### 3. Implementation in constel

#### Step 1: Load TLE Data

```javascript
// In sat.js - Constellation.loadSelected()
const url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=gps-ops&FORMAT=tle";
const text = await this.fetchTLEText(url);
```

**Supported Constellations:**
- **GPS**: `gps-ops` from Celestrak
- **Galileo**: `galileo` from Celestrak
- **GLONASS**: `glo-ops` from Celestrak
- **Kuiper**: `kuiper` from Celestrak
- **Starlink**: Custom API endpoint

#### Step 2: Parse TLE and Create Satellite Objects

```javascript
// In sat.js - Satellite constructor
this.satrec = satellite.twoline2satrec(tle1, tle2);
```

**What is `satrec`?**
- Satellite record object
- Contains parsed orbital elements
- Used by SGP4 to propagate positions

#### Step 3: Compute Orbit Path

```javascript
// In sat.js - Satellite.computeOrbit()
for (let m = 0; m <= minutes; m++) {
    const date = new Date(startTime.getTime() + m * 60000);
    const eci = satellite.propagate(this.satrec, date);
    
    // Convert ECI to geodetic
    const gmst = satellite.gstime(date);
    const geo = satellite.eciToGeodetic(eci.position, gmst);
    
    // Convert to Cartesian for Cesium
    const cart = Cesium.Cartesian3.fromDegrees(
        Cesium.Math.toDegrees(geo.longitude),
        Cesium.Math.toDegrees(geo.latitude),
        geo.height * 1000
    );
    this.customOrbit.push(cart);
}
```

**Key Functions:**
- `satellite.propagate(satrec, date)`: SGP4 propagation → ECI position
- `satellite.gstime(date)`: Greenwich Sidereal Time (needed for ECI→geodetic conversion)
- `satellite.eciToGeodetic(eci, gmst)`: Convert ECI to lat/lon/altitude
- `Cesium.Cartesian3.fromDegrees()`: Convert to 3D Cartesian coordinates

#### Step 4: Update Position in Real-Time

```javascript
// In sat.js - Satellite.updatePosition()
const eci = satellite.propagate(this.satrec, currentDate);
const gmst = satellite.gstime(currentDate);
const geo = satellite.eciToGeodetic(eci.position, gmst);

const cart = Cesium.Cartesian3.fromDegrees(
    Cesium.Math.toDegrees(geo.longitude),
    Cesium.Math.toDegrees(geo.latitude),
    geo.height * 1000
);

this.entity.position = new Cesium.ConstantPositionProperty(cart);
```

**Called every frame** via:
```javascript
// In main.js
viewer.clock.onTick.addEventListener(clock => {
    constellation.updateAll(clock.currentTime);
});
```

## Coordinate Systems

### ECI (Earth-Centered Inertial)
- Origin at Earth's center
- Fixed relative to stars (not rotating with Earth)
- X-axis points to vernal equinox
- Z-axis points to North Pole
- Used by SGP4 propagation

### Geodetic (Lat/Lon/Alt)
- Latitude: -90° to +90° (South to North)
- Longitude: -180° to +180° (West to East)
- Altitude: Height above WGS84 ellipsoid (meters)
- Used for human-readable positions

### Cartesian (ECEF)
- Earth-Centered, Earth-Fixed
- Rotates with Earth
- Used by Cesium for 3D visualization
- Conversion: `Cesium.Cartesian3.fromDegrees(lon, lat, alt)`

## Accuracy & Limitations

### Accuracy
- **Short-term (hours)**: ±1-5 km typical
- **Medium-term (days)**: ±10-50 km
- **Long-term (weeks)**: Accuracy degrades significantly
- Depends on TLE age and atmospheric conditions

### Limitations
1. **TLE Age**: Older TLEs = less accurate predictions
2. **Atmospheric Drag**: Unpredictable, especially for low-altitude satellites
3. **Maneuvers**: SGP4 cannot predict station-keeping maneuvers
4. **Perturbations**: Solar radiation pressure, lunar gravity not fully modeled

### Why Starlink is Different
- Starlink satellites are in lower orbits (550 km vs 20,000+ km for GPS)
- More affected by atmospheric drag
- Requires more frequent TLE updates
- Custom API endpoint provides fresher data

## Orbit Computation Parameters

```javascript
const ORBIT_MINUTES_BY_CONSTELLATION = {
    GPS: 90,        // ~12-hour orbit
    Galileo: 90,    // ~14-hour orbit
    GLONASS: 90,    // ~11.3-hour orbit
    Kuiper: 45,     // ~2-hour orbit (lower altitude)
    Starlink: 20    // ~90-minute orbit (very low altitude)
};
```

**Why different durations?**
- Higher orbits = longer orbital periods
- Starlink at 550 km completes orbit in ~90 minutes
- GPS at 20,200 km completes orbit in ~12 hours

## Real-Time Updates

### Clock System
```javascript
// In cesium.js
viewer.clock.clockRange = Cesium.ClockRange.UNBOUNDED;
viewer.clock.multiplier = 1;  // Real-time speed
viewer.clock.shouldAnimate = true;
viewer.clock.currentTime = Cesium.JulianDate.fromDate(new Date());
```

### Position Update Loop
```javascript
// In main.js
viewer.clock.onTick.addEventListener(clock => {
    constellation.updateAll(clock.currentTime);
});
```

**Frequency**: ~60 FPS (every ~16 ms)

## Speed Calculation

```javascript
// In sat.js - Constellation.updateHighlightedInfo()
const distanceMeters = Cesium.Cartesian3.distance(this.prevPos, pos);
const dtHours = (now - this.prevTime) / (1000 * 3600);
const speedKmh = (distanceMeters / 1000) / dtHours;
```

**Method**: Numerical differentiation
- Measure distance traveled between frames
- Divide by time elapsed
- Typical speeds:
  - GPS: ~3.9 km/s
  - Starlink: ~7.5 km/s
  - Kuiper: ~7.5 km/s

## Data Flow Diagram

```
TLE Data (Celestrak/API)
    ↓
Parse TLE → Create satrec object
    ↓
SGP4 Propagation (satellite.js)
    ↓
ECI Coordinates
    ↓
Convert to Geodetic (lat/lon/alt)
    ↓
Convert to Cartesian (ECEF)
    ↓
Cesium Visualization
    ↓
Real-time Updates via Clock
```

## Key Libraries

### satellite.js
- **Purpose**: SGP4 propagation model
- **Functions Used**:
  - `twoline2satrec()`: Parse TLE
  - `propagate()`: Compute position at time
  - `gstime()`: Greenwich Sidereal Time
  - `eciToGeodetic()`: Coordinate conversion

### Cesium.js
- **Purpose**: 3D visualization
- **Functions Used**:
  - `Cartesian3.fromDegrees()`: Create 3D position
  - `Ellipsoid.WGS84.cartesianToCartographic()`: Reverse conversion
  - `ConstantPositionProperty`: Set entity position

## Summary

**Current Method**: TLE + SGP4 Propagation
- **Pros**: Industry standard, accurate for hours, free data, real-time updates
- **Cons**: Accuracy degrades over time, requires fresh TLE data, cannot predict maneuvers

**Accuracy**: ±1-5 km for recent TLEs, degrades to ±50+ km over weeks

**Update Frequency**: 60 FPS (real-time)

**Supported Constellations**: GPS, Galileo, GLONASS, Kuiper, Starlink
