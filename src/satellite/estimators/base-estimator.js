/**
 * Base Estimator Class
 * Abstract base class for satellite position estimators
 * 
 * All estimators must extend this class and implement:
 * - estimatePosition(dateTime)
 * - validateTLE()
 */

export class BaseEstimator {
    /**
     * Constructor
     * @param {string} name - Estimator name (e.g., 'SGP4', 'Skyfield', 'Orekit')
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     */
    constructor(name, tleLine1, tleLine2) {
        this.name = name;
        this.tle1 = tleLine1;
        this.tle2 = tleLine2;
        
        this.metadata = {
            algorithm: 'unknown',
            accuracy_km: null,
            velocity_available: false,
            uncertainty_available: false,
            backend_required: false,
            description: 'Base estimator (not implemented)'
        };
    }
    
    /**
     * Estimate satellite position at given time
     * Must be implemented by subclasses
     * 
     * @param {Date} dateTime - Time for estimation
     * @returns {Promise<EstimationResult>} Position estimation result
     * @throws {Error} If not implemented by subclass
     */
    async estimatePosition(dateTime) {
        throw new Error(`estimatePosition() must be implemented by ${this.name}`);
    }
    
    /**
     * Get estimator metadata
     * @returns {Object} Metadata about this estimator
     */
    getMetadata() {
        return { ...this.metadata };
    }
    
    /**
     * Validate TLE data
     * Must be implemented by subclasses
     * 
     * @returns {boolean} True if TLE is valid
     * @throws {Error} If not implemented by subclass
     */
    validateTLE() {
        throw new Error(`validateTLE() must be implemented by ${this.name}`);
    }
    
    /**
     * Get estimator name
     * @returns {string} Estimator name
     */
    getName() {
        return this.name;
    }
}

/**
 * Standard estimation result format
 * Returned by all estimators
 */
export class EstimationResult {
    /**
     * Constructor
     * @param {Array<number>} position - [latitude, longitude, altitude_km]
     * @param {Array<number>|null} velocity - [vx, vy, vz] in km/s or null
     * @param {Object|null} uncertainty - Uncertainty information or null
     * @param {Object} metadata - Additional metadata
     */
    constructor(position, velocity = null, uncertainty = null, metadata = {}) {
        if (!Array.isArray(position) || position.length !== 3) {
            throw new Error('Position must be [latitude, longitude, altitude_km]');
        }
        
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
            algorithm: metadata.algorithm || 'unknown',
            computation_time_ms: metadata.computation_time_ms || 0,
            timestamp: new Date().toISOString()
        };
    }
    
    /**
     * Validate result structure
     * @returns {boolean} True if result is valid
     */
    isValid() {
        return this.position &&
               typeof this.position.latitude === 'number' &&
               typeof this.position.longitude === 'number' &&
               typeof this.position.altitude === 'number' &&
               this.position.latitude >= -90 && this.position.latitude <= 90 &&
               this.position.longitude >= -180 && this.position.longitude <= 180 &&
               this.position.altitude >= 0;
    }
    
    /**
     * Get result as plain object
     * @returns {Object} Plain object representation
     */
    toJSON() {
        return {
            position: this.position,
            velocity: this.velocity,
            uncertainty: this.uncertainty,
            metadata: this.metadata
        };
    }
}
