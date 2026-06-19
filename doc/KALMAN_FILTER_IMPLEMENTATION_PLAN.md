# Kalman Filter Implementation Plan - Orbit Determination

## Overview

Based on the ODTK (Orbit Determination Tool Kit) mathematical specification, we need to implement:
1. **Extended Kalman Filter (EKF)** - for non-linear orbit determination
2. **Unscented Kalman Filter (UKF)** - for better non-linear handling
3. **Sequential Smoother** - for post-processing refinement
4. **Orbit Determination** - state and covariance estimation

---

## Architecture Decision: Separate Module vs Integration

### Recommended: **SEPARATE MODULE** ✅

**Rationale:**
1. **Modularity**: Kalman filtering is independent of SGP4/Skyfield/Orekit
2. **Reusability**: Can be used with any propagator
3. **Testability**: Can be tested independently
4. **Maintainability**: Easier to update without affecting other estimators
5. **Scalability**: Can add multiple filter variants

### Structure:
```
constel/
├── src/
│   ├── satellite/
│   │   ├── estimators/
│   │   │   ├── sgp4/
│   │   │   ├─��� skyfield/
│   │   │   ├── orekit/
│   │   │   └── kalman/                    ← NEW MODULE
│   │   │       ├── kalman-filter.js       (Base class)
│   │   │       ├── extended-kalman.js     (EKF implementation)
│   │   │       ├── unscented-kalman.js    (UKF implementation)
│   │   │       ├── kalman-estimator.js    (Estimator wrapper)
│   │   │       ├── orbit-determination.js (OD algorithms)
│   │   │       ├── covariance.js          (Covariance propagation)
│   │   │       └── measurement-models.js  (Measurement models)
│   │   └── propagators/
│   │       ├── sgp4-propagator.js         (Propagation interface)
│   │       ├── skyfield-propagator.js
│   │       └── orekit-propagator.js
│   └── core/
│       ├── matrix-utils.js                (Matrix operations)
│       └── numerical-integration.js       (RK4, etc.)
├── tests/
│   ├── unit/
│   │   └── kalman-filter.test.js
│   ├── integration/
│   │   └── kalman-orbit-determination.test.js
│   └── functional/
│       └── kalman-measurement-update.test.js
└── doc/
    └── KALMAN_FILTER_IMPLEMENTATION_PLAN.md
```

---

## Implementation Phases

### Phase 1: Foundation (Weeks 1-2)

#### 1.1 Matrix Utilities
```javascript
// src/core/matrix-utils.js
export class Matrix {
    constructor(rows, cols, data = null) {
        this.rows = rows;
        this.cols = cols;
        this.data = data || new Float64Array(rows * cols);
    }
    
    // Basic operations
    add(other) { /* ... */ }
    subtract(other) { /* ... */ }
    multiply(other) { /* ... */ }
    transpose() { /* ... */ }
    inverse() { /* ... */ }
    determinant() { /* ... */ }
    
    // Specialized operations
    choleskyDecomposition() { /* ... */ }
    eigenvalues() { /* ... */ }
    qrDecomposition() { /* ... */ }
    
    // Utilities
    clone() { /* ... */ }
    toArray() { /* ... */ }
    static identity(n) { /* ... */ }
    static zeros(rows, cols) { /* ... */ }
}
```

#### 1.2 Numerical Integration
```javascript
// src/core/numerical-integration.js
export class NumericalIntegrator {
    // Runge-Kutta 4th order
    static rk4(state, derivatives, dt) { /* ... */ }
    
    // Runge-Kutta 8th order (for high precision)
    static rk8(state, derivatives, dt) { /* ... */ }
    
    // Adaptive step size
    static adaptiveRK45(state, derivatives, dt, tolerance) { /* ... */ }
}
```

#### 1.3 Propagation Interface
```javascript
// src/satellite/propagators/propagator-interface.js
export class Propagator {
    // Must be implemented by subclasses
    propagate(state, time) { /* ... */ }
    getStateTransitionMatrix(state, time, dt) { /* ... */ }
    getMeasurementMatrix(state, measurementType) { /* ... */ }
}
```

**Effort**: 40 hours
**Tests**: 20+ unit tests

---

### Phase 2: Base Kalman Filter (Weeks 2-3)

#### 2.1 Base Kalman Filter Class
```javascript
// src/satellite/estimators/kalman/kalman-filter.js
export class KalmanFilter {
    constructor(initialState, initialCovariance, propagator) {
        this.state = initialState;              // [x, y, z, vx, vy, vz]
        this.covariance = initialCovariance;    // 6x6 matrix
        this.propagator = propagator;
        this.processNoise = this.initializeProcessNoise();
        this.measurementNoise = this.initializeMeasurementNoise();
        this.history = [];
    }
    
    // Time update (prediction)
    timeUpdate(dt) {
        // Propagate state
        this.state = this.propagator.propagate(this.state, dt);
        
        // Propagate covariance
        const F = this.propagator.getStateTransitionMatrix(this.state, dt);
        this.covariance = F.multiply(this.covariance).multiply(F.transpose())
                            .add(this.processNoise);
    }
    
    // Measurement update (correction)
    measurementUpdate(measurement, measurementType) {
        // Get measurement matrix
        const H = this.propagator.getMeasurementMatrix(this.state, measurementType);
        
        // Compute innovation
        const predicted = this.predictMeasurement(measurementType);
        const innovation = measurement.subtract(predicted);
        
        // Compute Kalman gain
        const S = H.multiply(this.covariance).multiply(H.transpose())
                    .add(this.measurementNoise);
        const K = this.covariance.multiply(H.transpose()).multiply(S.inverse());
        
        // Update state
        this.state = this.state.add(K.multiply(innovation));
        
        // Update covariance
        const I = Matrix.identity(this.state.length);
        this.covariance = I.subtract(K.multiply(H)).multiply(this.covariance);
    }
    
    // Get current state
    getState() { return this.state; }
    
    // Get covariance
    getCovariance() { return this.covariance; }
    
    // Get uncertainty
    getUncertainty() {
        return {
            position_km: Math.sqrt(this.covariance.data[0]),
            velocity_km_s: Math.sqrt(this.covariance.data[21])
        };
    }
}
```

#### 2.2 Extended Kalman Filter
```javascript
// src/satellite/estimators/kalman/extended-kalman.js
export class ExtendedKalmanFilter extends KalmanFilter {
    constructor(initialState, initialCovariance, propagator) {
        super(initialState, initialCovariance, propagator);
        this.linearizationPoint = initialState.clone();
    }
    
    // EKF-specific time update
    timeUpdate(dt) {
        // Linearize around current state
        const F = this.computeStateTransitionMatrix(dt);
        
        // Propagate state (nonlinear)
        this.state = this.propagator.propagate(this.state, dt);
        
        // Propagate covariance (linear)
        this.covariance = F.multiply(this.covariance).multiply(F.transpose())
                            .add(this.processNoise);
        
        // Update linearization point
        this.linearizationPoint = this.state.clone();
    }
    
    // Compute state transition matrix via numerical differentiation
    computeStateTransitionMatrix(dt) {
        const epsilon = 1e-8;
        const n = this.state.length;
        const F = Matrix.zeros(n, n);
        
        for (let i = 0; i < n; i++) {
            const statePos = this.state.clone();
            const stateNeg = this.state.clone();
            
            statePos.data[i] += epsilon;
            stateNeg.data[i] -= epsilon;
            
            const propPos = this.propagator.propagate(statePos, dt);
            const propNeg = this.propagator.propagate(stateNeg, dt);
            
            for (let j = 0; j < n; j++) {
                F.data[j * n + i] = (propPos.data[j] - propNeg.data[j]) / (2 * epsilon);
            }
        }
        
        return F;
    }
}
```

#### 2.3 Unscented Kalman Filter
```javascript
// src/satellite/estimators/kalman/unscented-kalman.js
export class UnscentedKalmanFilter extends KalmanFilter {
    constructor(initialState, initialCovariance, propagator) {
        super(initialState, initialCovariance, propagator);
        
        // UKF parameters
        this.alpha = 1e-3;      // Spread of sigma points
        this.beta = 2;          // Optimal for Gaussian
        this.kappa = 0;         // Secondary scaling
        
        this.computeWeights();
    }
    
    computeWeights() {
        const n = this.state.length;
        const lambda = this.alpha ** 2 * (n + this.kappa) - n;
        
        this.Wm = new Float64Array(2 * n + 1);
        this.Wc = new Float64Array(2 * n + 1);
        
        this.Wm[0] = lambda / (n + lambda);
        this.Wc[0] = lambda / (n + lambda) + (1 - this.alpha ** 2 + this.beta);
        
        for (let i = 1; i < 2 * n + 1; i++) {
            this.Wm[i] = 1 / (2 * (n + lambda));
            this.Wc[i] = 1 / (2 * (n + lambda));
        }
    }
    
    // UKF-specific time update
    timeUpdate(dt) {
        // Generate sigma points
        const sigmaPoints = this.generateSigmaPoints();
        
        // Propagate sigma points
        const propagatedPoints = sigmaPoints.map(point => 
            this.propagator.propagate(point, dt)
        );
        
        // Compute mean and covariance
        this.state = this.computeWeightedMean(propagatedPoints);
        this.covariance = this.computeWeightedCovariance(propagatedPoints, this.state)
                            .add(this.processNoise);
    }
    
    generateSigmaPoints() {
        const n = this.state.length;
        const lambda = this.alpha ** 2 * (n + this.kappa) - n;
        
        const L = this.covariance.choleskyDecomposition();
        const points = [];
        
        // Mean point
        points.push(this.state.clone());
        
        // Positive and negative deviations
        for (let i = 0; i < n; i++) {
            const point = this.state.clone();
            const deviation = L.getColumn(i).scale(Math.sqrt(n + lambda));
            point.add(deviation);
            points.push(point);
            
            const pointNeg = this.state.clone();
            pointNeg.subtract(deviation);
            points.push(pointNeg);
        }
        
        return points;
    }
    
    computeWeightedMean(points) {
        const mean = new Vector(this.state.length);
        for (let i = 0; i < points.length; i++) {
            mean.add(points[i].scale(this.Wm[i]));
        }
        return mean;
    }
    
    computeWeightedCovariance(points, mean) {
        const cov = Matrix.zeros(this.state.length, this.state.length);
        for (let i = 0; i < points.length; i++) {
            const diff = points[i].subtract(mean);
            cov.add(diff.outerProduct(diff).scale(this.Wc[i]));
        }
        return cov;
    }
}
```

**Effort**: 60 hours
**Tests**: 30+ unit tests

---

### Phase 3: Orbit Determination (Weeks 3-4)

#### 3.1 Measurement Models
```javascript
// src/satellite/estimators/kalman/measurement-models.js
export class MeasurementModel {
    // Range measurement (distance from ground station)
    static rangeModel(state, stationPosition) {
        const satPos = state.slice(0, 3);
        const diff = satPos.subtract(stationPosition);
        return diff.magnitude();
    }
    
    // Range-rate measurement (Doppler)
    static rangeRateModel(state, stationPosition, stationVelocity) {
        const satPos = state.slice(0, 3);
        const satVel = state.slice(3, 6);
        
        const diff = satPos.subtract(stationPosition);
        const velDiff = satVel.subtract(stationVelocity);
        
        return diff.dot(velDiff) / diff.magnitude();
    }
    
    // Azimuth/Elevation measurement
    static azelModel(state, stationPosition, stationFrame) {
        const satPos = state.slice(0, 3);
        const diff = satPos.subtract(stationPosition);
        
        // Transform to station frame
        const local = stationFrame.transpose().multiply(diff);
        
        const range = local.magnitude();
        const azimuth = Math.atan2(local.data[1], local.data[0]);
        const elevation = Math.asin(local.data[2] / range);
        
        return { azimuth, elevation };
    }
    
    // GPS measurement
    static gpsModel(state, gpsPosition) {
        const satPos = state.slice(0, 3);
        return satPos.subtract(gpsPosition);
    }
}
```

#### 3.2 Orbit Determination Engine
```javascript
// src/satellite/estimators/kalman/orbit-determination.js
export class OrbitDetermination {
    constructor(initialTLE, propagator, filterType = 'ekf') {
        this.propagator = propagator;
        this.measurements = [];
        this.estimationHistory = [];
        
        // Initialize filter
        const initialState = this.tleToState(initialTLE);
        const initialCovariance = this.initializeCovariance();
        
        if (filterType === 'ekf') {
            this.filter = new ExtendedKalmanFilter(initialState, initialCovariance, propagator);
        } else if (filterType === 'ukf') {
            this.filter = new UnscentedKalmanFilter(initialState, initialCovariance, propagator);
        }
    }
    
    // Convert TLE to state vector
    tleToState(tle) {
        // Parse TLE and convert to Cartesian state
        const satrec = satellite.twoline2satrec(tle.line1, tle.line2);
        const positionAndVelocity = satellite.propagate(satrec, new Date());
        
        return new Vector([
            positionAndVelocity.position.x,
            positionAndVelocity.position.y,
            positionAndVelocity.position.z,
            positionAndVelocity.velocity.x,
            positionAndVelocity.velocity.y,
            positionAndVelocity.velocity.z
        ]);
    }
    
    // Initialize covariance from TLE uncertainty
    initializeCovariance() {
        // Typical TLE uncertainty: ±5 km position, ±0.1 km/s velocity
        const P = Matrix.zeros(6, 6);
        
        // Position variance (5 km)²
        P.data[0] = P.data[7] = P.data[14] = 25e6;
        
        // Velocity variance (0.1 km/s)²
        P.data[21] = P.data[28] = P.data[35] = 0.01e6;
        
        return P;
    }
    
    // Add measurement
    addMeasurement(measurement, measurementType, time, stationData = null) {
        this.measurements.push({
            value: measurement,
            type: measurementType,
            time: time,
            stationData: stationData
        });
    }
    
    // Process measurements
    processMeasurements() {
        let currentTime = this.filter.getState().time;
        
        for (const meas of this.measurements) {
            // Time update to measurement time
            const dt = (meas.time - currentTime) / 1000; // Convert to seconds
            this.filter.timeUpdate(dt);
            currentTime = meas.time;
            
            // Measurement update
            const measVector = this.formatMeasurement(meas);
            this.filter.measurementUpdate(measVector, meas.type);
            
            // Store history
            this.estimationHistory.push({
                time: meas.time,
                state: this.filter.getState().clone(),
                covariance: this.filter.getCovariance().clone(),
                uncertainty: this.filter.getUncertainty()
            });
        }
    }
    
    // Format measurement for filter
    formatMeasurement(measurement) {
        switch (measurement.type) {
            case 'range':
                return new Vector([measurement.value]);
            case 'range-rate':
                return new Vector([measurement.value]);
            case 'azel':
                return new Vector([measurement.value.azimuth, measurement.value.elevation]);
            case 'gps':
                return measurement.value; // Already a vector
            default:
                throw new Error(`Unknown measurement type: ${measurement.type}`);
        }
    }
    
    // Get estimated state
    getEstimatedState() {
        return this.filter.getState();
    }
    
    // Get covariance
    getCovariance() {
        return this.filter.getCovariance();
    }
    
    // Get uncertainty
    getUncertainty() {
        return this.filter.getUncertainty();
    }
    
    // Get estimation history
    getHistory() {
        return this.estimationHistory;
    }
}
```

**Effort**: 50 hours
**Tests**: 25+ integration tests

---

### Phase 4: Sequential Smoother (Week 4)

#### 4.1 Fixed-Interval Smoother (Rauch-Tung-Striebel)
```javascript
// src/satellite/estimators/kalman/sequential-smoother.js
export class SequentialSmoother {
    constructor(filterHistory) {
        this.filterHistory = filterHistory;
        this.smoothedHistory = [];
    }
    
    // RTS Smoother
    smooth() {
        const N = this.filterHistory.length;
        
        // Initialize with last filter estimate
        let smoothedState = this.filterHistory[N - 1].state.clone();
        let smoothedCovariance = this.filterHistory[N - 1].covariance.clone();
        
        this.smoothedHistory[N - 1] = {
            state: smoothedState,
            covariance: smoothedCovariance
        };
        
        // Backward pass
        for (let k = N - 2; k >= 0; k--) {
            const Pk = this.filterHistory[k].covariance;
            const Pk1 = this.filterHistory[k + 1].covariance;
            const xk = this.filterHistory[k].state;
            const xk1 = this.filterHistory[k + 1].state;
            
            // Compute smoother gain
            const Ck = Pk.multiply(this.filterHistory[k].F.transpose())
                        .multiply(Pk1.inverse());
            
            // Smooth state
            smoothedState = xk.add(Ck.multiply(smoothedState.subtract(xk1)));
            
            // Smooth covariance
            smoothedCovariance = Pk.add(Ck.multiply(smoothedCovariance.subtract(Pk1))
                                          .multiply(Ck.transpose()));
            
            this.smoothedHistory[k] = {
                state: smoothedState,
                covariance: smoothedCovariance
            };
        }
        
        return this.smoothedHistory;
    }
    
    // Get smoothed history
    getSmoothedHistory() {
        return this.smoothedHistory;
    }
}
```

**Effort**: 30 hours
**Tests**: 15+ tests

---

## Integration with Existing Estimators

### 4.1 Kalman Estimator Wrapper
```javascript
// src/satellite/estimators/kalman/kalman-estimator.js
export class KalmanEstimator extends BaseEstimator {
    constructor(tleLine1, tleLine2, options = {}) {
        super('Kalman', tleLine1, tleLine2);
        
        this.propagator = options.propagator || new SGP4Propagator();
        this.filterType = options.filterType || 'ekf'; // 'ekf' or 'ukf'
        this.useSmoother = options.useSmoother !== false;
        
        this.orbitDetermination = new OrbitDetermination(
            { line1: tleLine1, line2: tleLine2 },
            this.propagator,
            this.filterType
        );
        
        this.metadata = {
            algorithm: 'Kalman Filter',
            accuracy_km: 0.1,
            velocity_available: true,
            uncertainty_available: true,
            backend_required: false,
            description: `${this.filterType.toUpperCase()} with orbit determination`
        };
    }
    
    // Estimate position
    async estimatePosition(dateTime) {
        // Time update
        const dt = (dateTime - this.lastUpdateTime) / 1000;
        this.orbitDetermination.filter.timeUpdate(dt);
        
        const state = this.orbitDetermination.getEstimatedState();
        const uncertainty = this.orbitDetermination.getUncertainty();
        
        return new EstimationResult(
            [state.data[0], state.data[1], state.data[2]],
            [state.data[3], state.data[4], state.data[5]],
            uncertainty,
            {
                algorithm: this.metadata.algorithm,
                computation_time_ms: performance.now() - startTime
            }
        );
    }
    
    // Add measurement
    addMeasurement(measurement, measurementType, time, stationData = null) {
        this.orbitDetermination.addMeasurement(
            measurement,
            measurementType,
            time,
            stationData
        );
    }
    
    // Process all measurements
    processMeasurements() {
        this.orbitDetermination.processMeasurements();
        
        if (this.useSmoother) {
            const smoother = new SequentialSmoother(
                this.orbitDetermination.estimationHistory
            );
            this.smoothedHistory = smoother.smooth();
        }
    }
    
    // Get covariance
    getCovariance() {
        return this.orbitDetermination.getCovariance();
    }
    
    // Validate TLE
    validateTLE() {
        return true; // Kalman filter works with any TLE
    }
}
```

### 4.2 Register with Estimator Manager
```javascript
// In estimator-manager.js
estimatorManager.registerEstimator('kalman-ekf', KalmanEstimator);
estimatorManager.registerEstimator('kalman-ukf', KalmanEstimator);
```

---

## Testing Strategy

### Unit Tests (Phase 1-4)
```javascript
// tests/unit/kalman-filter.test.js
describe('KalmanFilter', () => {
    test('should initialize with state and covariance', () => { /* ... */ });
    test('should perform time update', () => { /* ... */ });
    test('should perform measurement update', () => { /* ... */ });
    test('should compute uncertainty', () => { /* ... */ });
});

describe('ExtendedKalmanFilter', () => {
    test('should linearize around current state', () => { /* ... */ });
    test('should handle nonlinear propagation', () => { /* ... */ });
});

describe('UnscentedKalmanFilter', () => {
    test('should generate sigma points', () => { /* ... */ });
    test('should compute weighted mean', () => { /* ... */ });
    test('should handle non-Gaussian distributions', () => { /* ... */ });
});
```

### Integration Tests
```javascript
// tests/integration/kalman-orbit-determination.test.js
describe('OrbitDetermination', () => {
    test('should estimate orbit from measurements', () => { /* ... */ });
    test('should improve accuracy with more measurements', () => { /* ... */ });
    test('should handle measurement outliers', () => { /* ... */ });
});
```

### Functional Tests
```javascript
// tests/functional/kalman-measurement-update.test.js
describe('Measurement Update', () => {
    test('should update state with range measurement', () => { /* ... */ });
    test('should update state with range-rate measurement', () => { /* ... */ });
    test('should update state with GPS measurement', () => { /* ... */ });
});
```

---

## Implementation Timeline

| Phase | Component | Duration | Effort | Tests |
|-------|-----------|----------|--------|-------|
| 1 | Matrix Utils + Integration | 2 weeks | 40h | 20 |
| 2 | Base + EKF + UKF | 2 weeks | 60h | 30 |
| 3 | Orbit Determination | 1 week | 50h | 25 |
| 4 | Sequential Smoother | 1 week | 30h | 15 |
| **Total** | **Complete System** | **6 weeks** | **180h** | **90** |

---

## Deliverables

### Code
- ✅ Matrix utilities module
- ✅ Numerical integration module
- ✅ Base Kalman filter class
- ✅ Extended Kalman filter
- ✅ Unscented Kalman filter
- ✅ Orbit determination engine
- ✅ Sequential smoother
- ✅ Measurement models
- ✅ Kalman estimator wrapper
- ✅ Integration with estimator manager

### Tests
- ✅ 90+ test cases
- ✅ Unit tests for all components
- ✅ Integration tests
- ✅ Functional tests
- ✅ 80%+ code coverage

### Documentation
- ✅ Implementation guide
- ✅ API documentation
- ✅ Mathematical background
- ✅ Usage examples
- ✅ Performance analysis

---

## Success Criteria

1. **Accuracy**: ±0.1-1 km (vs ±1-5 km for SGP4)
2. **Covariance**: Full uncertainty quantification
3. **Measurements**: Support range, range-rate, GPS, azimuth/elevation
4. **Performance**: < 100ms per update
5. **Tests**: 90+ test cases, 80%+ coverage
6. **Integration**: Seamless with existing estimators

---

## Conclusion

The Kalman filter implementation will be a **separate module** that:
- Works independently of SGP4/Skyfield/Orekit
- Can use any propagator as backend
- Provides optimal state and covariance estimation
- Supports multiple filter variants (EKF, UKF)
- Includes sequential smoothing
- Integrates with existing estimator manager

This modular approach ensures maintainability, testability, and reusability while providing significant accuracy improvements for orbit determination.
