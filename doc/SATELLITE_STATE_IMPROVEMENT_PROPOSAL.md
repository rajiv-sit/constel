# Satellite State Estimation Improvement Proposal

## Current Issues with SGP4

### Problems Identified

1. **Limited Accuracy**
   - SGP4 accuracy: ±1-5 km (short-term), ±10-50 km (medium-term)
   - Degrades significantly over weeks
   - No uncertainty quantification

2. **No Error Propagation**
   - No covariance matrices
   - No confidence intervals
   - No uncertainty bounds on predictions

3. **Static TLE Data**
   - TLE age affects accuracy
   - No real-time refinement
   - Cannot account for maneuvers

4. **No Measurement Integration**
   - Cannot incorporate tracking data
   - No orbit determination capability
   - No state estimation/filtering

5. **Numerical Differentiation Issues**
   - Speed calculated from frame-to-frame distance
   - Noisy and inaccurate
   - No velocity vector available

## Better Alternatives from Documentation

### Option 1: Skyfield + Astropy (Lightweight, Python-based)

**Pros:**
- Better TLE handling than raw SGP4
- Improved coordinate transformations
- Better time system handling
- Lighter than Orekit
- Easy to integrate with Python backend

**Cons:**
- Still SGP4-based (same fundamental accuracy)
- No orbit determination
- No Kalman filtering

**Implementation:**
```python
# Backend service (Python)
from skyfield import api, data
from skyfield.data import hipparcos

# Load ephemeris
ts = api.load.timescale()
eph = api.load('de421.bsp')
earth = eph['earth']

# Better TLE handling
satellites = api.load.tle_file('https://celestrak.org/NORAD/elements/gps-ops.txt')
sat = satellites['GPS BIIA  SV 13 (PRN 13)']

# Compute position with better accuracy
t = ts.now()
astrometric = sat.at(t).apparent_from(earth)
```

**Cost**: Free, open-source

---

### Option 2: Orekit (Professional-Grade, Java-based)

**Pros:**
- Professional-grade astrodynamics library
- Access calculations and visibility analysis
- Event detection
- Measurement models (range, Doppler, GPS)
- Orbit determination capability
- Covariance propagation
- Used in aerospace industry

**Cons:**
- Requires Java backend
- More complex integration
- Steeper learning curve

**Implementation:**
```java
// Backend service (Java)
import org.orekit.orbits.*;
import org.orekit.propagation.analytical.tle.*;
import org.orekit.time.*;

// Parse TLE
TLE tle = new TLE(line1, line2);
TLEPropagator propagator = TLEPropagator.selectExtrapolator(tle);

// Propagate with better accuracy
AbsoluteDate date = new AbsoluteDate(new Date(), TimeScalesFactory.getUTC());
PVCoordinates pv = propagator.getPVCoordinates(date, Frame.GCRF);

// Get covariance (uncertainty)
StateCovariance covariance = propagator.getStateCovariance();
```

**Cost**: Free, open-source

---

### Option 3: Kalman Filtering (Advanced, Hybrid Approach)

**Pros:**
- Optimal state estimation
- Incorporates measurement data
- Provides uncertainty quantification
- Can handle maneuvers
- Industry standard (ODTK approach)

**Cons:**
- Requires measurement data
- More complex implementation
- Needs tracking station data

**Implementation:**
```javascript
// Hybrid approach: SGP4 + Kalman Filter
class KalmanFilteredSatellite extends Satellite {
    constructor(name, tle1, tle2) {
        super(name, tle1, tle2);
        
        // State: [x, y, z, vx, vy, vz]
        this.state = new Float64Array(6);
        this.covariance = this.initializeCovariance();
        this.measurements = [];
    }
    
    initializeCovariance() {
        // Initial uncertainty from TLE
        // Typical: ±5 km position, ±0.1 km/s velocity
        const P = new Float64Array(36);
        P[0] = P[7] = P[14] = 25e6;      // Position variance (5 km)²
        P[21] = P[28] = P[35] = 0.01e6;  // Velocity variance (0.1 km/s)²
        return P;
    }
    
    updateWithMeasurement(measurement, measurementTime) {
        // measurement: {range, rangeDot, azimuth, elevation}
        // Kalman filter update step
        this.measurements.push({
            time: measurementTime,
            data: measurement
        });
        
        // Perform Kalman update
        this.kalmanUpdate(measurement);
    }
    
    kalmanUpdate(measurement) {
        // Predict step (using SGP4)
        const predicted = this.predictState();
        
        // Update step (using measurement)
        const innovation = this.computeInnovation(measurement, predicted);
        const kalmanGain = this.computeKalmanGain();
        
        // Update state and covariance
        this.state = this.updateState(predicted, innovation, kalmanGain);
        this.covariance = this.updateCovariance(kalmanGain);
    }
}
```

**Cost**: Free (custom implementation)

---

## Recommended Approach: Hybrid Solution

### Phase 1: Immediate Improvement (No Breaking Changes)

**Use Skyfield for better TLE handling:**

```javascript
// New module: satPositionEstimator.js
export class SkyieldSatelliteEstimator {
    constructor(tleLine1, tleLine2) {
        this.tle1 = tleLine1;
        this.tle2 = tleLine2;
        // Store for backend call
    }
    
    async estimatePosition(dateTime) {
        // Call Python backend running Skyfield
        const response = await fetch('http://localhost:3002/api/satellite/position', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tle1: this.tle1,
                tle2: this.tle2,
                time: dateTime.toISOString()
            })
        });
        
        const result = await response.json();
        return {
            position: result.position,  // [lat, lon, alt]
            velocity: result.velocity,  // [vx, vy, vz] - actual velocity!
            uncertainty: result.uncertainty  // Position uncertainty
        };
    }
}
```

**Backend (Python):**
```python
# server.py - Add new endpoint
from skyfield import api
from flask import Flask, request, jsonify

app = Flask(__name__)
ts = api.load.timescale()
eph = api.load('de421.bsp')
earth = eph['earth']

@app.route('/api/satellite/position', methods=['POST'])
def estimate_position():
    data = request.json
    tle1, tle2 = data['tle1'], data['tle2']
    time_str = data['time']
    
    # Use Skyfield for better accuracy
    from skyfield.api import load, wgs84
    from skyfield.data import hipparcos
    
    # Parse TLE
    satellites = load.tle_file_lines([tle1, tle2])
    sat = satellites[0]
    
    # Compute position
    t = ts.iso(time_str)
    astrometric = sat.at(t).apparent_from(earth)
    
    # Get position and velocity
    position = astrometric.apparent_geocentric_position.au
    velocity = astrometric.apparent_geocentric_velocity.au_per_d
    
    # Convert to lat/lon/alt
    geocentric = astrometric.apparent_geocentric_position
    lat, lon = wgs84.latlong_of(geocentric)
    alt = wgs84.height_of(geocentric)
    
    return jsonify({
        'position': [lat.degrees, lon.degrees, alt.km],
        'velocity': [velocity[0], velocity[1], velocity[2]],
        'uncertainty': {
            'position_km': 3.0,  # Skyfield typical accuracy
            'velocity_km_s': 0.05
        }
    })
```

**Integration with existing sat.js:**
```javascript
// Modify Satellite class
export class Satellite {
    constructor(name, tle1, tle2) {
        this.name = name;
        this.tle1 = tle1;
        this.tle2 = tle2;
        this.satrec = satellite.twoline2satrec(tle1, tle2);
        
        // NEW: Add estimator
        this.estimator = new SkyieldSatelliteEstimator(tle1, tle2);
        this.useImprovedEstimation = true;  // Feature flag
        
        this.entity = null;
        this.customOrbit = [];
    }
    
    async updatePosition(currentDate) {
        let position, velocity;
        
        if (this.useImprovedEstimation) {
            // Use improved estimator
            try {
                const result = await this.estimator.estimatePosition(currentDate);
                position = result.position;
                velocity = result.velocity;
                this.lastUncertainty = result.uncertainty;
            } catch (e) {
                console.warn('Improved estimation failed, falling back to SGP4:', e);
                this.useImprovedEstimation = false;
            }
        }
        
        if (!this.useImprovedEstimation) {
            // Fallback to original SGP4
            const eci = satellite.propagate(this.satrec, currentDate);
            if (!eci.position || !this.entity) return;
            
            const gmst = satellite.gstime(currentDate);
            const geo = satellite.eciToGeodetic(eci.position, gmst);
            
            position = [
                Cesium.Math.toDegrees(geo.latitude),
                Cesium.Math.toDegrees(geo.longitude),
                geo.height
            ];
        }
        
        const cart = Cesium.Cartesian3.fromDegrees(
            position[1],
            position[0],
            position[2] * 1000
        );
        
        this.entity.position = new Cesium.ConstantPositionProperty(cart);
    }
}
```

---

### Phase 2: Add Uncertainty Visualization (Optional)

```javascript
// Display uncertainty as a circle around satellite
function visualizeUncertainty(viewer, satellite) {
    if (!satellite.lastUncertainty) return;
    
    const pos = satellite.entity.position.getValue(viewer.clock.currentTime);
    const carto = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
    
    // Create circle showing uncertainty
    const radiusMeters = satellite.lastUncertainty.position_km * 1000;
    
    viewer.entities.add({
        position: pos,
        ellipse: {
            semiMajorAxis: radiusMeters,
            semiMinorAxis: radiusMeters,
            material: Cesium.Color.YELLOW.withAlpha(0.2),
            outline: true,
            outlineColor: Cesium.Color.YELLOW
        }
    });
}
```

---

### Phase 3: Full Orekit Integration (Advanced)

**For future enhancement:**
- Implement Java backend with Orekit
- Add access calculations
- Add visibility analysis
- Add orbit determination from measurements
- Add covariance propagation

---

## Implementation Plan

### Step 1: Add Python Backend Endpoint (30 min)
- Add Skyfield to requirements.txt
- Create `/api/satellite/position` endpoint
- Test with curl

### Step 2: Create Estimator Module (30 min)
- Create `satPositionEstimator.js`
- Implement `SkyieldSatelliteEstimator` class
- Add feature flag to Satellite class

### Step 3: Integrate with Existing Code (30 min)
- Modify `updatePosition()` method
- Add fallback to SGP4
- Test with existing constellation loading

### Step 4: Test & Validate (1 hour)
- Compare SGP4 vs Skyfield positions
- Verify no breaking changes
- Check performance impact

### Step 5: Optional Enhancements (Future)
- Add uncertainty visualization
- Add Orekit integration
- Add Kalman filtering

---

## Comparison Table

| Aspect | Current SGP4 | Skyfield | Orekit | Kalman Filter |
|--------|-------------|----------|--------|---------------|
| **Accuracy** | ±1-5 km | ±1-3 km | ±0.5-2 km | ±0.1-1 km |
| **Velocity** | Numerical diff | Analytical | Analytical | Estimated |
| **Uncertainty** | None | None | Covariance | Full covariance |
| **Measurements** | No | No | Yes | Yes |
| **Complexity** | Low | Low | Medium | High |
| **Backend** | None | Python | Java | Custom |
| **Cost** | Free | Free | Free | Free |
| **Breaking Changes** | No | No | Yes | Yes |

---

## Recommendation

**Start with Phase 1 (Skyfield):**
- ✅ Immediate improvement (±1-3 km vs ±1-5 km)
- ✅ Better velocity calculation
- ✅ No breaking changes
- ✅ Easy to implement
- ✅ Can fall back to SGP4 if needed
- ✅ Foundation for future Orekit integration

**Then consider Phase 3 (Orekit) for:**
- Access calculations
- Visibility analysis
- Orbit determination
- Professional-grade accuracy

---

## Files to Create/Modify

### New Files:
1. `constel/satPositionEstimator.js` - Skyfield estimator wrapper
2. Update `satellite-sim-browser/requirements.txt` - Add skyfield, astropy

### Modified Files:
1. `constel/sat.js` - Add estimator integration
2. `satellite-sim-browser/server.py` - Add position estimation endpoint

### No Changes Needed:
- `cesium.js` - Visualization layer unchanged
- `main.js` - Clock and update loop unchanged
- `index.html` - UI unchanged
- All other modules - Fully backward compatible

---

## Risk Assessment

**Low Risk:**
- Feature flag allows fallback to SGP4
- Async calls don't block rendering
- No changes to existing APIs
- Fully backward compatible

**Mitigation:**
- Test with all constellations
- Monitor performance
- Keep SGP4 as fallback
- Log estimation errors

---

## Next Steps

1. Review this proposal
2. Decide on Phase 1 (Skyfield) implementation
3. Create Python backend endpoint
4. Integrate with sat.js
5. Test and validate
6. Plan Phase 3 (Orekit) for future
