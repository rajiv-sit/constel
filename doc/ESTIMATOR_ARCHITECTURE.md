# Satellite Estimator Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (JavaScript)                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Satellite Class (Orchestrator)               │   │
│  │  - Manages estimator lifecycle                       │   │
│  │  - Switches between algorithms                       │   │
│  │  - Stores estimation results                         │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ▲                                   │
│                           │                                   │
│  ┌────────────────────────┴────────────────────────────┐    │
│  │      Estimator Manager (Algorithm Selection)        │    │
│  │  - Registers available estimators                   │    │
│  │  - Creates estimator instances                      │    │
│  │  - Manages comparison operations                    │    │
│  └────────────────────────────────────────────────────┘    │
│                           ▲                                   │
│        ┌────────────────���─┼──────────────────┐              │
│        │                  │                  │              │
│  ┌─────▼──────┐    ┌─────▼──────┐    ┌─────▼──────┐       │
│  │   SGP4     │    │  Skyfield  │    │   Orekit   │       │
│  │ Estimator  │    │ Estimator  │    │ Estimator  │       │
│  │ (Local)    │    │ (Backend)  │    │ (Backend)  │       │
│  └────────────┘    └────────────┘    └────────────┘       │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │    Comparison Panel (UI)                             │   │
│  │  - Estimator selection                               │   │
│  │  - Results visualization                             │   │
│  │  - Metrics display                                   │   │
│  └─────────────────────��────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                           ▼
                    HTTP/REST API
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Python/Java)                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         API Routes (Flask/FastAPI)                   │   │
│  │  - /api/satellite/estimate/sgp4                      │   │
��  │  - /api/satellite/estimate/skyfield                  │   │
│  │  - /api/satellite/estimate/orekit                    │   │
│  │  - /api/satellite/estimate/compare                   │   │
│  └──────────────────────────────────────────────────────┘   │
│                           ▲                                   │
│        ┌──────────────────┼──────────────────┐              │
│        │                  │                  │              │
│  ┌─────▼──────┐    ┌─────▼──────┐    ┌─────▼──────┐       │
│  │   SGP4     │    │  Skyfield  │    │   Orekit   │       │
│  │ Backend    │    │  Backend   │    │  Backend   │       │
│  │ (Python)   │    │  (Python)  │    │  (Java)    │       │
│  └────────────┘    └────────────┘    └────────────┘       │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. Base Estimator Class

**Location**: `src/satellite/estimators/base-estimator.js`

**Purpose**: Define standard interface for all estimators

**Key Methods**:
- `estimatePosition(dateTime)` - Core estimation method
- `getMetadata()` - Return estimator information
- `validateTLE()` - Validate TLE data

**Key Properties**:
- `name` - Estimator name
- `tle1`, `tle2` - TLE lines
- `metadata` - Algorithm characteristics

---

### 2. Estimator Implementations

#### SGP4 Estimator
**Location**: `src/satellite/estimators/sgp4/sgp4-estimator.js`

**Characteristics**:
- Local computation (no backend required)
- Uses satellite.js library
- Fast execution
- Limited accuracy (±5 km)
- No velocity vector
- No uncertainty quantification

**Data Flow**:
```
dateTime → SGP4 Propagation → ECI Coordinates → Geodetic Conversion → Result
```

#### Skyfield Estimator
**Location**: `src/satellite/estimators/skyfield/skyfield-estimator.js`

**Characteristics**:
- Backend-based (Python)
- Better TLE handling
- Improved accuracy (±3 km)
- Analytical velocity vectors
- Uncertainty estimates
- Slightly slower than SGP4

**Data Flow**:
```
dateTime → HTTP Request → Python Backend → Skyfield Computation → Result
```

#### Orekit Estimator
**Location**: `src/satellite/estimators/orekit/orekit-estimator.js`

**Characteristics**:
- Backend-based (Java)
- Professional-grade accuracy (±1 km)
- Full covariance matrices
- Access calculations
- Visibility analysis
- Slowest but most accurate

**Data Flow**:
```
dateTime → HTTP Request → Java Backend → Orekit Computation → Result
```

---

### 3. Estimator Manager

**Location**: `src/core/estimator-manager.js`

**Responsibilities**:
- Register available estimators
- Create estimator instances
- Switch active estimator
- Perform comparisons
- Manage estimator lifecycle

**Key Methods**:
```javascript
registerEstimator(name, EstimatorClass)
createEstimator(name, tle1, tle2)
setActiveEstimator(name)
getAvailableEstimators()
compareEstimators(names, tle1, tle2, dateTime)
```

---

### 4. Comparison Metrics

**Location**: `src/core/comparison-metrics.js`

**Calculations**:
- Position differences (horizontal, vertical, 3D)
- Velocity differences
- Computation time comparison
- Uncertainty comparison

**Methods**:
```javascript
calculatePositionDifference(result1, result2)
calculateVelocityDifference(result1, result2)
compareEstimations(results)
```

---

### 5. Comparison Panel

**Location**: `src/network/comparison-panel.js`

**Features**:
- Estimator selection checkboxes
- Real-time comparison
- Results visualization
- Metrics display
- Side-by-side comparison

---

## Data Structures

### EstimationResult

```javascript
{
    position: {
        latitude: number,      // degrees
        longitude: number,     // degrees
        altitude: number       // km
    },
    velocity: {
        vx: number,           // km/s
        vy: number,           // km/s
        vz: number            // km/s
    } | null,
    uncertainty: {
        position_km: number,
        velocity_km_s: number | null,
        confidence_level: number
    } | null,
    metadata: {
        algorithm: string,
        computation_time_ms: number,
        timestamp: string
    }
}
```

### Estimator Metadata

```javascript
{
    algorithm: string,
    accuracy_km: number,
    velocity_available: boolean,
    uncertainty_available: boolean,
    backend_required: boolean,
    description: string
}
```

---

## Integration Points

### With Satellite Class

```javascript
// In sat.js
export class Satellite {
    constructor(name, tle1, tle2) {
        // Create estimator using manager
        this.estimator = estimatorManager.createEstimator(
            estimatorManager.activeEstimator,
            tle1,
            tle2
        );
    }
    
    async updatePosition(currentDate) {
        // Use estimator for position calculation
        const result = await this.estimator.estimatePosition(currentDate);
        // Update Cesium entity with result
    }
    
    switchEstimator(name) {
        // Switch to different algorithm
        this.estimator = estimatorManager.createEstimator(name, this.tle1, this.tle2);
    }
}
```

### With Main Application

```javascript
// In main.js
import { estimatorManager } from './core/estimator-manager.js';

// Initialize estimators
estimatorManager.registerEstimator('sgp4', SGP4Estimator);
estimatorManager.registerEstimator('skyfield', SkyieldEstimator);
estimatorManager.registerEstimator('orekit', OrekitEstimator);

// Set default
estimatorManager.setActiveEstimator('sgp4');

// Create comparison panel
const comparisonPanel = new ComparisonPanel('comparison-container');
```

---

## API Endpoints

### SGP4 Estimation
```
POST /api/satellite/estimate/sgp4
Content-Type: application/json

{
    "tle1": "1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990",
    "tle2": "2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345",
    "time": "2021-01-01T12:00:00Z"
}

Response:
{
    "position": {
        "latitude": 51.6461,
        "longitude": 339.8014,
        "altitude": 408.5
    },
    "velocity": null,
    "uncertainty": null,
    "metadata": {
        "algorithm": "SGP4",
        "computation_time_ms": 2.5
    }
}
```

### Skyfield Estimation
```
POST /api/satellite/estimate/skyfield
Content-Type: application/json

{
    "tle1": "...",
    "tle2": "...",
    "time": "2021-01-01T12:00:00Z"
}

Response:
{
    "position": {...},
    "velocity": {
        "vx": 7.5,
        "vy": -0.3,
        "vz": 0.1
    },
    "uncertainty": {
        "position_km": 3.0,
        "velocity_km_s": 0.05,
        "confidence_level": 0.95
    },
    "metadata": {...}
}
```

### Comparison
```
POST /api/satellite/estimate/compare
Content-Type: application/json

{
    "tle1": "...",
    "tle2": "...",
    "time": "2021-01-01T12:00:00Z",
    "estimators": ["sgp4", "skyfield", "orekit"]
}

Response:
{
    "sgp4": {...},
    "skyfield": {...},
    "orekit": {...}
}
```

---

## Error Handling

### Frontend Error Handling

```javascript
try {
    const result = await estimator.estimatePosition(dateTime);
} catch (error) {
    // Log error
    console.error(`Estimation failed: ${error.message}`);
    
    // Fallback to SGP4
    if (estimator.name !== 'SGP4') {
        const fallback = estimatorManager.createEstimator('sgp4', tle1, tle2);
        const result = await fallback.estimatePosition(dateTime);
    }
}
```

### Backend Error Handling

```python
@estimation_bp.route('/skyfield', methods=['POST'])
def estimate_skyfield():
    try:
        data = request.json
        result = skyfield_estimator.estimate_position(...)
        return jsonify(result)
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500
```

---

## Performance Considerations

### Computation Time

| Estimator | Time (ms) | Notes |
|-----------|-----------|-------|
| SGP4 | 2-5 | Local, very fast |
| Skyfield | 50-200 | Network + Python |
| Orekit | 100-500 | Network + Java |

### Optimization Strategies

1. **Caching**: Cache results for same time/satellite
2. **Batching**: Estimate multiple satellites in one request
3. **Async**: Non-blocking operations
4. **Throttling**: Limit update frequency

---

## Testing Strategy

### Unit Tests
- Test each estimator independently
- Validate TLE parsing
- Check result format

### Integration Tests
- Test estimator switching
- Test comparison operations
- Test error handling

### Validation Tests
- Compare against known positions
- Validate accuracy claims
- Check velocity vectors

---

## Future Enhancements

1. **Caching Layer**: Redis for result caching
2. **Batch Operations**: Estimate multiple satellites
3. **Historical Data**: Store estimation history
4. **Machine Learning**: Learn from measurement data
5. **Custom Algorithms**: User-defined estimators
