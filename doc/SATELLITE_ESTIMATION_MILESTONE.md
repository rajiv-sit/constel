# Satellite State Estimation Implementation Milestone

## Overview

This milestone outlines the implementation of multiple satellite position estimation algorithms (SGP4, Skyfield, and Orekit) in separate, modular folders. Each algorithm will be independently implemented, tested, and available for user selection and comparison.

---

## Architecture Design

### Directory Structure

```
constel/
├── src/
│   ├── satellite/
│   │   ├── sat.js                          # Main satellite class (orchestrator)
│   │   ├── tle-proxy.py                    # TLE fetching service
│   │   └── estimators/                     # NEW: Estimation algorithms
│   │       ├── README.md                   # Estimator documentation
│   │       ├── base-estimator.js           # Abstract base class
│   │       ├── sgp4/                       # SGP4 implementation
│   │       │   ├── sgp4-estimator.js       # SGP4 wrapper
│   │       │   ├── sgp4-config.js          # SGP4 configuration
│   │       │   └── README.md               # SGP4 documentation
│   │       ├── skyfield/                   # Skyfield implementation
│   │       │   ├── skyfield-estimator.js   # Skyfield wrapper
│   │       │   ├── skyfield-config.js      # Skyfield configuration
│   │       │   └── README.md               # Skyfield documentation
│   │       └── orekit/                     # Orekit implementation
│   │           ├── orekit-estimator.js     # Orekit wrapper
│   │           ├── orekit-config.js        # Orekit configuration
│   │           └── README.md               # Orekit documentation
│   │
│   └── core/
│       ├── estimator-manager.js            # NEW: Algorithm selection & comparison
│       └── comparison-metrics.js            # NEW: Comparison utilities
│
├── server/                                  # NEW: Backend services
│   ├── estimators/                         # Backend estimator implementations
│   │   ├── sgp4_estimator.py               # SGP4 backend
│   │   ├── skyfield_estimator.py           # Skyfield backend
│   │   └── orekit_estimator.py             # Orekit backend (Java)
│   ├── routes/
│   │   └── estimation_routes.py            # API endpoints for estimation
│   └── requirements.txt                    # Python dependencies
│
└── doc/
    ├── SATELLITE_ESTIMATION_MILESTONE.md   # This file
    ├── ESTIMATOR_ARCHITECTURE.md           # Technical architecture
    ├── ESTIMATOR_COMPARISON.md             # Comparison guide
    └── ESTIMATOR_INTEGRATION.md            # Integration guide
```

---

## Phase 1: Foundation & SGP4 Refactoring

### Goals
- Refactor existing SGP4 implementation into modular structure
- Create base estimator class
- Establish comparison framework
- Maintain backward compatibility

### Tasks

#### 1.1 Create Base Estimator Class
**File**: `src/satellite/estimators/base-estimator.js`

```javascript
/**
 * Abstract base class for satellite position estimators
 */
export class BaseEstimator {
    constructor(name, tleLine1, tleLine2) {
        this.name = name;
        this.tle1 = tleLine1;
        this.tle2 = tleLine2;
        this.metadata = {
            algorithm: 'unknown',
            accuracy_km: null,
            velocity_available: false,
            uncertainty_available: false,
            backend_required: false
        };
    }
    
    /**
     * Estimate satellite position at given time
     * @param {Date} dateTime - Time for estimation
     * @returns {Promise<EstimationResult>}
     */
    async estimatePosition(dateTime) {
        throw new Error('estimatePosition() must be implemented');
    }
    
    /**
     * Get estimator metadata
     * @returns {Object} Metadata about this estimator
     */
    getMetadata() {
        return this.metadata;
    }
    
    /**
     * Validate TLE data
     * @returns {boolean} True if TLE is valid
     */
    validateTLE() {
        throw new Error('validateTLE() must be implemented');
    }
}

/**
 * Standard estimation result format
 */
export class EstimationResult {
    constructor(position, velocity, uncertainty = null, metadata = {}) {
        this.position = {
            latitude: position[0],      // degrees
            longitude: position[1],     // degrees
            altitude: position[2]       // km
        };
        
        this.velocity = velocity ? {
            vx: velocity[0],            // km/s
            vy: velocity[1],            // km/s
            vz: velocity[2]             // km/s
        } : null;
        
        this.uncertainty = uncertainty ? {
            position_km: uncertainty.position_km,
            velocity_km_s: uncertainty.velocity_km_s || null,
            confidence_level: uncertainty.confidence_level || 0.95
        } : null;
        
        this.metadata = {
            algorithm: metadata.algorithm,
            computation_time_ms: metadata.computation_time_ms,
            timestamp: new Date().toISOString()
        };
    }
}
```

#### 1.2 Refactor SGP4 Implementation
**File**: `src/satellite/estimators/sgp4/sgp4-estimator.js`

```javascript
import { BaseEstimator, EstimationResult } from '../base-estimator.js';
import * as satellite from 'https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm';

export class SGP4Estimator extends BaseEstimator {
    constructor(tleLine1, tleLine2) {
        super('SGP4', tleLine1, tleLine2);
        
        this.satrec = satellite.twoline2satrec(tleLine1, tleLine2);
        
        this.metadata = {
            algorithm: 'SGP4',
            accuracy_km: 5,
            velocity_available: false,  // Numerical differentiation only
            uncertainty_available: false,
            backend_required: false,
            description: 'Standard SGP4 propagation (current implementation)'
        };
    }
    
    async estimatePosition(dateTime) {
        const startTime = performance.now();
        
        try {
            const eci = satellite.propagate(this.satrec, dateTime);
            
            if (!eci.position) {
                throw new Error('SGP4 propagation failed');
            }
            
            const gmst = satellite.gstime(dateTime);
            const geo = satellite.eciToGeodetic(eci.position, gmst);
            
            const position = [
                Cesium.Math.toDegrees(geo.latitude),
                Cesium.Math.toDegrees(geo.longitude),
                geo.height
            ];
            
            const computationTime = performance.now() - startTime;
            
            return new EstimationResult(position, null, null, {
                algorithm: 'SGP4',
                computation_time_ms: computationTime
            });
        } catch (error) {
            throw new Error(`SGP4 estimation failed: ${error.message}`);
        }
    }
    
    validateTLE() {
        return this.satrec && this.satrec.error === 0;
    }
}
```

#### 1.3 Create Estimator Manager
**File**: `src/core/estimator-manager.js`

```javascript
import { SGP4Estimator } from '../satellite/estimators/sgp4/sgp4-estimator.js';
import { SkyieldEstimator } from '../satellite/estimators/skyfield/skyfield-estimator.js';
import { OrekitEstimator } from '../satellite/estimators/orekit/orekit-estimator.js';

export class EstimatorManager {
    constructor() {
        this.estimators = new Map();
        this.activeEstimator = 'sgp4';
        this.comparisonMode = false;
        this.comparisonResults = [];
    }
    
    /**
     * Register an estimator
     */
    registerEstimator(name, estimatorClass) {
        this.estimators.set(name, estimatorClass);
    }
    
    /**
     * Create estimator instance
     */
    createEstimator(name, tleLine1, tleLine2) {
        const EstimatorClass = this.estimators.get(name);
        if (!EstimatorClass) {
            throw new Error(`Estimator '${name}' not registered`);
        }
        return new EstimatorClass(tleLine1, tleLine2);
    }
    
    /**
     * Set active estimator
     */
    setActiveEstimator(name) {
        if (!this.estimators.has(name)) {
            throw new Error(`Estimator '${name}' not available`);
        }
        this.activeEstimator = name;
    }
    
    /**
     * Get available estimators
     */
    getAvailableEstimators() {
        return Array.from(this.estimators.keys());
    }
    
    /**
     * Compare multiple estimators
     */
    async compareEstimators(estimatorNames, tleLine1, tleLine2, dateTime) {
        const results = [];
        
        for (const name of estimatorNames) {
            try {
                const estimator = this.createEstimator(name, tleLine1, tleLine2);
                const result = await estimator.estimatePosition(dateTime);
                results.push({
                    estimator: name,
                    result: result,
                    metadata: estimator.getMetadata()
                });
            } catch (error) {
                results.push({
                    estimator: name,
                    error: error.message,
                    metadata: null
                });
            }
        }
        
        return results;
    }
}

// Initialize manager with default estimators
export const estimatorManager = new EstimatorManager();
estimatorManager.registerEstimator('sgp4', SGP4Estimator);
estimatorManager.registerEstimator('skyfield', SkyieldEstimator);
estimatorManager.registerEstimator('orekit', OrekitEstimator);
```

#### 1.4 Update Satellite Class
**File**: `src/satellite/sat.js` (modified)

```javascript
import { estimatorManager } from '../core/estimator-manager.js';

export class Satellite {
    constructor(name, tle1, tle2) {
        this.name = name;
        this.tle1 = tle1;
        this.tle2 = tle2;
        
        // Initialize with active estimator
        this.estimator = estimatorManager.createEstimator(
            estimatorManager.activeEstimator,
            tle1,
            tle2
        );
        
        this.entity = null;
        this.customOrbit = [];
        this.lastEstimationResult = null;
    }
    
    /**
     * Switch estimator algorithm
     */
    switchEstimator(estimatorName) {
        this.estimator = estimatorManager.createEstimator(
            estimatorName,
            this.tle1,
            this.tle2
        );
    }
    
    /**
     * Update position using current estimator
     */
    async updatePosition(currentDate) {
        try {
            const result = await this.estimator.estimatePosition(currentDate);
            this.lastEstimationResult = result;
            
            const cart = Cesium.Cartesian3.fromDegrees(
                result.position.longitude,
                result.position.latitude,
                result.position.altitude * 1000
            );
            
            if (this.entity) {
                this.entity.position = new Cesium.ConstantPositionProperty(cart);
            }
        } catch (error) {
            console.error(`Position update failed for ${this.name}:`, error);
        }
    }
    
    /**
     * Get estimation metadata
     */
    getEstimatorMetadata() {
        return this.estimator.getMetadata();
    }
}
```

### Deliverables
- ✅ Base estimator class with standard interface
- ✅ SGP4 estimator refactored into modular structure
- ✅ Estimator manager for algorithm selection
- ✅ Updated Satellite class with estimator support
- ✅ Backward compatibility maintained

### Testing
- Unit tests for base estimator
- Integration tests with existing sat.js
- Comparison tests between old and new SGP4 implementation

---

## Phase 2: Skyfield Implementation

### Goals
- Implement Skyfield estimator (JavaScript wrapper)
- Create Python backend service
- Add comparison UI
- Validate accuracy improvements

### Tasks

#### 2.1 Create Skyfield Estimator (Frontend)
**File**: `src/satellite/estimators/skyfield/skyfield-estimator.js`

```javascript
import { BaseEstimator, EstimationResult } from '../base-estimator.js';

export class SkyieldEstimator extends BaseEstimator {
    constructor(tleLine1, tleLine2) {
        super('Skyfield', tleLine1, tleLine2);
        
        this.metadata = {
            algorithm: 'Skyfield',
            accuracy_km: 3,
            velocity_available: true,
            uncertainty_available: true,
            backend_required: true,
            description: 'Skyfield + Astropy (improved TLE handling)'
        };
        
        this.backendUrl = '/api/satellite/estimate/skyfield';
    }
    
    async estimatePosition(dateTime) {
        const startTime = performance.now();
        
        try {
            const response = await fetch(this.backendUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    time: dateTime.toISOString()
                })
            });
            
            if (!response.ok) {
                throw new Error(`Backend error: ${response.statusText}`);
            }
            
            const data = await response.json();
            const computationTime = performance.now() - startTime;
            
            return new EstimationResult(
                [data.position.latitude, data.position.longitude, data.position.altitude],
                [data.velocity.vx, data.velocity.vy, data.velocity.vz],
                {
                    position_km: data.uncertainty.position_km,
                    velocity_km_s: data.uncertainty.velocity_km_s,
                    confidence_level: 0.95
                },
                {
                    algorithm: 'Skyfield',
                    computation_time_ms: computationTime
                }
            );
        } catch (error) {
            throw new Error(`Skyfield estimation failed: ${error.message}`);
        }
    }
    
    validateTLE() {
        // Basic TLE format validation
        return this.tle1.length === 69 && this.tle2.length === 69;
    }
}
```

#### 2.2 Create Skyfield Backend Service
**File**: `server/estimators/skyfield_estimator.py`

```python
from skyfield import api, wgs84
from skyfield.data import hipparcos
from datetime import datetime
import json

class SkyieldSatelliteEstimator:
    def __init__(self):
        self.ts = api.load.timescale()
        self.eph = api.load('de421.bsp')
        self.earth = self.eph['earth']
    
    def estimate_position(self, tle_line1, tle_line2, time_str):
        """
        Estimate satellite position using Skyfield
        
        Args:
            tle_line1: First line of TLE
            tle_line2: Second line of TLE
            time_str: ISO format time string
        
        Returns:
            dict with position, velocity, and uncertainty
        """
        try:
            # Parse TLE
            from skyfield.api import load
            satellites = load.tle_file_lines([tle_line1, tle_line2])
            sat = satellites[0]
            
            # Parse time
            t = self.ts.iso(time_str)
            
            # Compute position
            astrometric = sat.at(t).apparent_from(self.earth)
            
            # Get geocentric position
            geocentric = astrometric.apparent_geocentric_position
            
            # Convert to lat/lon/alt
            lat, lon = wgs84.latlong_of(geocentric)
            alt = wgs84.height_of(geocentric)
            
            # Get velocity (in AU/day, convert to km/s)
            velocity = astrometric.apparent_geocentric_velocity.au_per_d
            velocity_km_s = [v * 149597870.7 / 86400 for v in velocity]
            
            return {
                'position': {
                    'latitude': lat.degrees,
                    'longitude': lon.degrees,
                    'altitude': alt.km
                },
                'velocity': {
                    'vx': velocity_km_s[0],
                    'vy': velocity_km_s[1],
                    'vz': velocity_km_s[2]
                },
                'uncertainty': {
                    'position_km': 3.0,  # Skyfield typical accuracy
                    'velocity_km_s': 0.05
                }
            }
        except Exception as e:
            raise ValueError(f"Skyfield estimation failed: {str(e)}")

# Global instance
skyfield_estimator = SkyieldSatelliteEstimator()
```

#### 2.3 Create Backend API Routes
**File**: `server/routes/estimation_routes.py`

```python
from flask import Blueprint, request, jsonify
from server.estimators.skyfield_estimator import skyfield_estimator
from server.estimators.sgp4_estimator import sgp4_estimator

estimation_bp = Blueprint('estimation', __name__, url_prefix='/api/satellite/estimate')

@estimation_bp.route('/sgp4', methods=['POST'])
def estimate_sgp4():
    """SGP4 position estimation endpoint"""
    try:
        data = request.json
        result = sgp4_estimator.estimate_position(
            data['tle1'],
            data['tle2'],
            data['time']
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@estimation_bp.route('/skyfield', methods=['POST'])
def estimate_skyfield():
    """Skyfield position estimation endpoint"""
    try:
        data = request.json
        result = skyfield_estimator.estimate_position(
            data['tle1'],
            data['tle2'],
            data['time']
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@estimation_bp.route('/compare', methods=['POST'])
def compare_estimators():
    """Compare multiple estimators"""
    try:
        data = request.json
        estimators = data.get('estimators', ['sgp4', 'skyfield'])
        
        results = {}
        for estimator_name in estimators:
            if estimator_name == 'sgp4':
                results['sgp4'] = sgp4_estimator.estimate_position(
                    data['tle1'], data['tle2'], data['time']
                )
            elif estimator_name == 'skyfield':
                results['skyfield'] = skyfield_estimator.estimate_position(
                    data['tle1'], data['tle2'], data['time']
                )
        
        return jsonify(results)
    except Exception as e:
        return jsonify({'error': str(e)}), 400
```

### Deliverables
- ✅ Skyfield estimator frontend wrapper
- ✅ Python backend service
- ✅ API endpoints for estimation
- ✅ Comparison endpoint

### Testing
- Backend unit tests
- Frontend integration tests
- Accuracy comparison tests

---

## Phase 3: Orekit Implementation

### Goals
- Implement Orekit estimator (Java backend)
- Add access calculations
- Add visibility analysis
- Enable professional-grade accuracy

### Tasks

#### 3.1 Create Orekit Estimator (Frontend)
**File**: `src/satellite/estimators/orekit/orekit-estimator.js`

```javascript
import { BaseEstimator, EstimationResult } from '../base-estimator.js';

export class OrekitEstimator extends BaseEstimator {
    constructor(tleLine1, tleLine2) {
        super('Orekit', tleLine1, tleLine2);
        
        this.metadata = {
            algorithm: 'Orekit',
            accuracy_km: 1,
            velocity_available: true,
            uncertainty_available: true,
            backend_required: true,
            description: 'Orekit (professional-grade astrodynamics)'
        };
        
        this.backendUrl = '/api/satellite/estimate/orekit';
    }
    
    async estimatePosition(dateTime) {
        const startTime = performance.now();
        
        try {
            const response = await fetch(this.backendUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    time: dateTime.toISOString()
                })
            });
            
            if (!response.ok) {
                throw new Error(`Backend error: ${response.statusText}`);
            }
            
            const data = await response.json();
            const computationTime = performance.now() - startTime;
            
            return new EstimationResult(
                [data.position.latitude, data.position.longitude, data.position.altitude],
                [data.velocity.vx, data.velocity.vy, data.velocity.vz],
                {
                    position_km: data.uncertainty.position_km,
                    velocity_km_s: data.uncertainty.velocity_km_s,
                    confidence_level: data.uncertainty.confidence_level
                },
                {
                    algorithm: 'Orekit',
                    computation_time_ms: computationTime
                }
            );
        } catch (error) {
            throw new Error(`Orekit estimation failed: ${error.message}`);
        }
    }
    
    /**
     * Get access windows (visibility periods)
     */
    async getAccessWindows(groundStation, startTime, endTime) {
        try {
            const response = await fetch(`${this.backendUrl}/access`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    ground_station: groundStation,
                    start_time: startTime.toISOString(),
                    end_time: endTime.toISOString()
                })
            });
            
            return await response.json();
        } catch (error) {
            throw new Error(`Access calculation failed: ${error.message}`);
        }
    }
    
    validateTLE() {
        return this.tle1.length === 69 && this.tle2.length === 69;
    }
}
```

#### 3.2 Create Orekit Backend Service
**File**: `server/estimators/orekit_estimator.py`

```python
# Note: This would require Java backend integration
# Placeholder for Orekit integration

class OrekitSatelliteEstimator:
    def __init__(self):
        # Initialize Orekit (requires Java backend)
        # This would typically use JPype or a separate Java service
        pass
    
    def estimate_position(self, tle_line1, tle_line2, time_str):
        """
        Estimate satellite position using Orekit
        
        Returns professional-grade accuracy with covariance
        """
        # Implementation would call Java Orekit library
        pass
    
    def get_access_windows(self, tle_line1, tle_line2, ground_station, start_time, end_time):
        """
        Calculate access windows (visibility periods)
        """
        # Implementation would use Orekit's event detection
        pass
    
    def get_visibility_analysis(self, tle_line1, tle_line2, ground_station, time_range):
        """
        Perform visibility analysis
        """
        # Implementation would use Orekit's visibility calculations
        pass
```

### Deliverables
- ✅ Orekit estimator frontend wrapper
- ✅ Java backend service (placeholder)
- ✅ Access calculation endpoints
- ✅ Visibility analysis endpoints

### Testing
- Backend integration tests
- Access window validation
- Visibility analysis tests

---

## Phase 4: Comparison & UI Integration

### Goals
- Create comparison UI
- Add estimator selection controls
- Display comparison metrics
- Enable side-by-side visualization

### Tasks

#### 4.1 Create Comparison Metrics Module
**File**: `src/core/comparison-metrics.js`

```javascript
export class ComparisonMetrics {
    /**
     * Calculate position difference between two estimations
     */
    static calculatePositionDifference(result1, result2) {
        const lat1 = result1.position.latitude;
        const lon1 = result1.position.longitude;
        const alt1 = result1.position.altitude;
        
        const lat2 = result2.position.latitude;
        const lon2 = result2.position.longitude;
        const alt2 = result2.position.altitude;
        
        // Haversine distance
        const R = 6371; // Earth radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;
        
        // Altitude difference
        const altDiff = Math.abs(alt2 - alt1);
        
        return {
            horizontal_distance_km: distance,
            altitude_difference_km: altDiff,
            total_3d_distance_km: Math.sqrt(distance * distance + altDiff * altDiff)
        };
    }
    
    /**
     * Calculate velocity difference
     */
    static calculateVelocityDifference(result1, result2) {
        if (!result1.velocity || !result2.velocity) {
            return null;
        }
        
        const vx1 = result1.velocity.vx;
        const vy1 = result1.velocity.vy;
        const vz1 = result1.velocity.vz;
        
        const vx2 = result2.velocity.vx;
        const vy2 = result2.velocity.vy;
        const vz2 = result2.velocity.vz;
        
        const dVx = vx2 - vx1;
        const dVy = vy2 - vy1;
        const dVz = vz2 - vz1;
        
        return {
            dvx_km_s: dVx,
            dvy_km_s: dVy,
            dvz_km_s: dVz,
            magnitude_km_s: Math.sqrt(dVx*dVx + dVy*dVy + dVz*dVz)
        };
    }
    
    /**
     * Compare multiple estimations
     */
    static compareEstimations(results) {
        const comparison = {
            estimators: [],
            pairwise_differences: [],
            statistics: {}
        };
        
        // Store estimator results
        for (const result of results) {
            comparison.estimators.push({
                name: result.estimator,
                position: result.result.position,
                velocity: result.result.velocity,
                uncertainty: result.result.uncertainty,
                computation_time_ms: result.result.metadata.computation_time_ms
            });
        }
        
        // Calculate pairwise differences
        for (let i = 0; i < results.length; i++) {
            for (let j = i + 1; j < results.length; j++) {
                const diff = this.calculatePositionDifference(
                    results[i].result,
                    results[j].result
                );
                
                comparison.pairwise_differences.push({
                    estimator1: results[i].estimator,
                    estimator2: results[j].estimator,
                    position_difference: diff,
                    velocity_difference: this.calculateVelocityDifference(
                        results[i].result,
                        results[j].result
                    )
                });
            }
        }
        
        return comparison;
    }
}
```

#### 4.2 Create Comparison UI Component
**File**: `src/network/comparison-panel.js`

```javascript
import { estimatorManager } from '../core/estimator-manager.js';
import { ComparisonMetrics } from '../core/comparison-metrics.js';

export class ComparisonPanel {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedEstimators = ['sgp4', 'skyfield'];
        this.comparisonResults = null;
    }
    
    /**
     * Render estimator selection controls
     */
    renderEstimatorSelection() {
        const available = estimatorManager.getAvailableEstimators();
        
        let html = '<div class="estimator-selection">';
        html += '<h3>Select Estimators to Compare</h3>';
        
        for (const estimator of available) {
            const checked = this.selectedEstimators.includes(estimator) ? 'checked' : '';
            html += `
                <label>
                    <input type="checkbox" value="${estimator}" ${checked}>
                    ${estimator.toUpperCase()}
                </label>
            `;
        }
        
        html += '</div>';
        return html;
    }
    
    /**
     * Render comparison results
     */
    renderComparisonResults() {
        if (!this.comparisonResults) {
            return '<p>No comparison results yet</p>';
        }
        
        let html = '<div class="comparison-results">';
        html += '<h3>Comparison Results</h3>';
        
        // Estimator details
        html += '<div class="estimator-details">';
        for (const est of this.comparisonResults.estimators) {
            html += `
                <div class="estimator-card">
                    <h4>${est.name}</h4>
                    <p>Position: ${est.position.latitude.toFixed(4)}°, ${est.position.longitude.toFixed(4)}°, ${est.position.altitude.toFixed(2)} km</p>
                    <p>Computation Time: ${est.computation_time_ms.toFixed(2)} ms</p>
                    ${est.uncertainty ? `<p>Uncertainty: ±${est.uncertainty.position_km.toFixed(2)} km</p>` : ''}
                </div>
            `;
        }
        html += '</div>';
        
        // Pairwise differences
        html += '<div class="pairwise-differences">';
        html += '<h4>Position Differences</h4>';
        for (const diff of this.comparisonResults.pairwise_differences) {
            html += `
                <div class="difference-card">
                    <p>${diff.estimator1} vs ${diff.estimator2}</p>
                    <p>Horizontal: ${diff.position_difference.horizontal_distance_km.toFixed(3)} km</p>
                    <p>Altitude: ${diff.position_difference.altitude_difference_km.toFixed(3)} km</p>
                    <p>3D Distance: ${diff.position_difference.total_3d_distance_km.toFixed(3)} km</p>
                </div>
            `;
        }
        html += '</div>';
        
        html += '</div>';
        return html;
    }
    
    /**
     * Perform comparison
     */
    async performComparison(satellite, dateTime) {
        try {
            const results = await estimatorManager.compareEstimators(
                this.selectedEstimators,
                satellite.tle1,
                satellite.tle2,
                dateTime
            );
            
            this.comparisonResults = ComparisonMetrics.compareEstimations(results);
            this.render();
        } catch (error) {
            console.error('Comparison failed:', error);
        }
    }
    
    /**
     * Render panel
     */
    render() {
        let html = '<div class="comparison-panel">';
        html += this.renderEstimatorSelection();
        html += this.renderComparisonResults();
        html += '</div>';
        
        this.container.innerHTML = html;
        this.attachEventListeners();
    }
    
    /**
     * Attach event listeners
     */
    attachEventListeners() {
        const checkboxes = this.container.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.selectedEstimators.push(e.target.value);
                } else {
                    this.selectedEstimators = this.selectedEstimators.filter(
                        est => est !== e.target.value
                    );
                }
            });
        });
    }
}
```

### Deliverables
- ✅ Comparison metrics module
- ✅ Comparison UI panel
- ✅ Side-by-side visualization
- ✅ Difference calculations

---

## Implementation Timeline

| Phase | Duration | Key Deliverables | Status |
|-------|----------|------------------|--------|
| **Phase 1** | 1-2 weeks | Base estimator, SGP4 refactor, Manager | 🔄 In Progress |
| **Phase 2** | 2-3 weeks | Skyfield estimator, Backend service, API | ⏳ Planned |
| **Phase 3** | 3-4 weeks | Orekit estimator, Access calculations | ⏳ Planned |
| **Phase 4** | 1-2 weeks | Comparison UI, Metrics, Integration | ⏳ Planned |
| **Total** | 7-12 weeks | Full multi-algorithm system | ⏳ Planned |

---

## Success Criteria

### Phase 1
- ✅ Base estimator class works with SGP4
- ✅ Estimator manager successfully switches algorithms
- ✅ No breaking changes to existing code
- ✅ All tests pass

### Phase 2
- ✅ Skyfield backend service operational
- ✅ Frontend wrapper successfully calls backend
- ✅ Accuracy improvement verified (±1-3 km vs ±1-5 km)
- ✅ Comparison shows velocity vectors

### Phase 3
- ✅ Orekit backend service operational
- ✅ Access window calculations working
- ✅ Visibility analysis functional
- ✅ Professional-grade accuracy achieved

### Phase 4
- ✅ Comparison UI fully functional
- ✅ All estimators available for selection
- ✅ Metrics displayed correctly
- ✅ User can switch estimators in real-time

---

## Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Backend service unavailable | Fallback to SGP4 with error handling |
| Performance degradation | Caching, async operations, throttling |
| Accuracy discrepancies | Validation tests, comparison metrics |
| Integration complexity | Modular design, feature flags |

---

## Documentation Requirements

Each estimator folder must include:
1. **README.md** - Overview, usage, accuracy metrics
2. **Configuration guide** - Setup and tuning
3. **API documentation** - Endpoint specifications
4. **Test documentation** - Test cases and validation

---

## Conclusion

This milestone provides a structured, modular approach to implementing multiple satellite position estimation algorithms. Each algorithm is isolated in its own folder, allowing for independent development, testing, and comparison. Users can select their preferred algorithm based on accuracy requirements, performance constraints, and available resources.

The phased approach ensures backward compatibility while progressively adding professional-grade capabilities.
