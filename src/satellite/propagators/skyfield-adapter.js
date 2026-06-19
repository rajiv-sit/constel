/**
 * Skyfield Propagator Adapter
 * Adapts Skyfield propagator to Kalman filter interface
 */

import { Propagator } from './propagator-interface.js';
import { Vector, Matrix } from '../../core/matrix-utils.js';

export class SkyfieldAdapter extends Propagator {
    /**
     * Constructor
     * @param {Object} skyfieldPropagator - Skyfield propagator instance
     * @param {string} tle1 - First line of TLE
     * @param {string} tle2 - Second line of TLE
     */
    constructor(skyfieldPropagator, tle1, tle2) {
        super('Skyfield', tle1, tle2);
        this.skyfield = skyfieldPropagator;
        this.epsilon = 1e-8;
    }

    /**
     * Propagate satellite state
     * @param {Vector} state - Current state [x, y, z, vx, vy, vz]
     * @param {number} dt - Time step in seconds
     * @returns {Vector} New state after propagation
     */
    propagate(state, dt) {
        try {
            // Use Skyfield propagator to get new state
            const newState = this.skyfield.propagate(state, dt);
            return newState;
        } catch (error) {
            console.error('Skyfield propagation error:', error);
            // Return unchanged state on error
            return state.clone();
        }
    }

    /**
     * Get state transition matrix via numerical differentiation
     * @param {Vector} state - Current state
     * @param {number} dt - Time step
     * @returns {Matrix} State transition matrix (6x6)
     */
    getStateTransitionMatrix(state, dt) {
        const n = 6;
        const F = Matrix.zeros(n, n);

        // Numerical differentiation
        for (let j = 0; j < n; j++) {
            // Perturb state in positive direction
            const statePlus = state.clone();
            statePlus.data[j] += this.epsilon;
            const propPlus = this.propagate(statePlus, dt);

            // Perturb state in negative direction
            const stateMinus = state.clone();
            stateMinus.data[j] -= this.epsilon;
            const propMinus = this.propagate(stateMinus, dt);

            // Compute Jacobian column
            for (let i = 0; i < n; i++) {
                const derivative = (propPlus.data[i] - propMinus.data[i]) / (2 * this.epsilon);
                F.set(i, j, derivative);
            }
        }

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
            case 'range': {
                const H = Matrix.zeros(1, 6);
                const r = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                if (r > 0) {
                    H.set(0, 0, state.data[0] / r);
                    H.set(0, 1, state.data[1] / r);
                    H.set(0, 2, state.data[2] / r);
                }
                return H;
            }

            case 'range-rate': {
                const H = Matrix.zeros(1, 6);
                const r = Math.sqrt(state.data[0] ** 2 + state.data[1] ** 2 + state.data[2] ** 2);
                if (r > 0) {
                    H.set(0, 0, state.data[3] / r);
                    H.set(0, 1, state.data[4] / r);
                    H.set(0, 2, state.data[5] / r);
                }
                return H;
            }

            case 'gps': {
                const H = Matrix.zeros(3, 6);
                H.set(0, 0, 1);
                H.set(1, 1, 1);
                H.set(2, 2, 1);
                return H;
            }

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
    predictMeasurement(state, measurementType, stationData = null) {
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
            name: 'Skyfield',
            accuracy_km: 0.5,
            velocity_available: true,
            uncertainty_available: false,
            description: 'Skyfield astronomical library propagation'
        };
    }
}
