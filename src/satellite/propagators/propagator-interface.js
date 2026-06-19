/**
 * Propagator Interface
 * Abstract base class for satellite propagators
 */

import { Matrix, Vector } from '../../core/matrix-utils.js';

/**
 * Abstract Propagator class
 * Defines interface for satellite propagation
 */
export class Propagator {
    /**
     * Constructor
     * @param {string} name - Propagator name
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     */
    constructor(name, tleLine1, tleLine2) {
        this.name = name;
        this.tle1 = tleLine1;
        this.tle2 = tleLine2;
    }

    /**
     * Propagate satellite state
     * Must be implemented by subclasses
     * @param {Vector} state - Current state [x, y, z, vx, vy, vz]
     * @param {number} dt - Time step in seconds
     * @returns {Vector} New state after propagation
     */
    propagate(state, dt) {
        throw new Error('propagate() must be implemented by subclass');
    }

    /**
     * Get state transition matrix (Jacobian of propagation)
     * Used for linearization in EKF
     * @param {Vector} state - Current state
     * @param {number} dt - Time step
     * @returns {Matrix} State transition matrix (6x6)
     */
    getStateTransitionMatrix(state, dt) {
        throw new Error('getStateTransitionMatrix() must be implemented by subclass');
    }

    /**
     * Get measurement matrix (Jacobian of measurement function)
     * Used for measurement updates
     * @param {Vector} state - Current state
     * @param {string} measurementType - Type of measurement ('range', 'range-rate', 'azel', 'gps')
     * @returns {Matrix} Measurement matrix
     */
    getMeasurementMatrix(state, measurementType) {
        throw new Error('getMeasurementMatrix() must be implemented by subclass');
    }

    /**
     * Predict measurement from state
     * @param {Vector} state - Current state
     * @param {string} measurementType - Type of measurement
     * @param {Object} stationData - Station information (position, velocity, etc.)
     * @returns {Vector} Predicted measurement
     */
    predictMeasurement(state, measurementType, stationData) {
        throw new Error('predictMeasurement() must be implemented by subclass');
    }

    /**
     * Get propagator metadata
     * @returns {Object} Metadata about propagator
     */
    getMetadata() {
        return {
            name: this.name,
            accuracy_km: null,
            velocity_available: true,
            uncertainty_available: false
        };
    }

    /**
     * Validate TLE
     * @returns {boolean} True if TLE is valid
     */
    validateTLE() {
        return Boolean(this.tle1 && this.tle2 && 
               this.tle1.length === 69 && 
               this.tle2.length === 69);
    }
}

/**
 * Mock Propagator for testing
 */
export class MockPropagator extends Propagator {
    /**
     * Constructor
     */
    constructor() {
        super('Mock', '', '');
    }

    /**
     * Simple mock propagation
     * @param {Vector} state - Current state
     * @param {number} dt - Time step
     * @returns {Vector} New state
     */
    propagate(state, dt) {
        const newState = state.clone();
        
        // Simple propagation: position += velocity * dt
        newState.data[0] += newState.data[3] * dt;
        newState.data[1] += newState.data[4] * dt;
        newState.data[2] += newState.data[5] * dt;
        
        // Velocity stays constant (no acceleration)
        
        return newState;
    }

    /**
     * Get state transition matrix
     * @param {Vector} state - Current state
     * @param {number} dt - Time step
     * @returns {Matrix} State transition matrix
     */
    getStateTransitionMatrix(state, dt) {
        const F = Matrix.identity(6);
        
        // Position depends on velocity
        F.set(0, 3, dt);
        F.set(1, 4, dt);
        F.set(2, 5, dt);
        
        return F;
    }

    /**
     * Get measurement matrix
     * @param {Vector} state - Current state
     * @param {string} measurementType - Type of measurement
     * @returns {Matrix} Measurement matrix
     */
    getMeasurementMatrix(state, measurementType) {
        switch (measurementType) {
            case 'range':
                // Range measurement: distance from origin
                const H_range = Matrix.zeros(1, 6);
                const r = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                if (r > 0) {
                    H_range.set(0, 0, state.data[0] / r);
                    H_range.set(0, 1, state.data[1] / r);
                    H_range.set(0, 2, state.data[2] / r);
                } else {
                    H_range.set(0, 0, 1);
                }
                return H_range;
                
            case 'range-rate':
                // Range-rate measurement: radial velocity
                const H_rangerate = Matrix.zeros(1, 6);
                const r2 = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                if (r2 > 0) {
                    H_rangerate.set(0, 0, state.data[0] / r2);
                    H_rangerate.set(0, 1, state.data[1] / r2);
                    H_rangerate.set(0, 2, state.data[2] / r2);
                    H_rangerate.set(0, 3, state.data[0] / r2);
                    H_rangerate.set(0, 4, state.data[1] / r2);
                    H_rangerate.set(0, 5, state.data[2] / r2);
                }
                return H_rangerate;
                
            case 'gps':
                // GPS measurement: position
                const H_gps = Matrix.zeros(3, 6);
                H_gps.set(0, 0, 1);
                H_gps.set(1, 1, 1);
                H_gps.set(2, 2, 1);
                return H_gps;
                
            default:
                throw new Error(`Unknown measurement type: ${measurementType}`);
        }
    }

    /**
     * Predict measurement
     * @param {Vector} state - Current state
     * @param {string} measurementType - Type of measurement
     * @param {Object} stationData - Station data
     * @returns {Vector} Predicted measurement
     */
    predictMeasurement(state, measurementType, stationData = {}) {
        
        switch (measurementType) {
            case 'range': {
                const r = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                return new Vector([r]);
            }
            
            case 'range-rate': {
                const r = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                const rdot = (state.data[0] * state.data[3] + 
                             state.data[1] * state.data[4] + 
                             state.data[2] * state.data[5]) / (r || 1);
                return new Vector([rdot]);
            }
            
            case 'gps':
                return new Vector([state.data[0], state.data[1], state.data[2]]);
                
            default:
                throw new Error(`Unknown measurement type: ${measurementType}`);
        }
    }

    /**
     * Get metadata
     * @returns {Object} Metadata
     */
    getMetadata() {
        return {
            name: 'Mock Propagator',
            accuracy_km: 1.0,
            velocity_available: true,
            uncertainty_available: false
        };
    }
}
