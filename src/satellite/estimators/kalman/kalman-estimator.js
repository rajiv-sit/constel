/**
 * Kalman Estimator Wrapper
 * Integrates Kalman filter with estimator manager
 */

import { BaseEstimator } from '../base-estimator.js';
import { ExtendedKalmanFilter } from './extended-kalman.js';
import { UnscentedKalmanFilter } from './unscented-kalman.js';
import { OrbitDetermination } from './orbit-determination.js';
import { Vector } from '../../../core/matrix-utils.js';

export class KalmanEstimator extends BaseEstimator {
    /**
     * Constructor
     * @param {Object} options - Configuration options
     */
    constructor(options = {}) {
        super('Kalman', options);
        
        this.options = options;
        this.filterType = options.filterType || 'ekf';
        this.orbitDetermination = null;
        this.lastTLE = null;
        this.measurements = [];
    }

    /**
     * Initialize estimator with TLE
     * @param {Object} tle - TLE object {line1, line2}
     * @param {Propagator} propagator - Propagator instance
     */
    initialize(tle, propagator) {
        this.lastTLE = tle;
        this.orbitDetermination = new OrbitDetermination(
            tle,
            propagator,
            this.filterType,
            this.options
        );
    }

    /**
     * Estimate satellite position at given time
     * @param {Object} tle - TLE object
     * @param {number} time - Time in milliseconds
     * @returns {Object} Position {x, y, z} in km
     */
    position(tle, time) {
        if (!this.orbitDetermination || this.lastTLE !== tle) {
            this.initialize(tle, this.options.propagator);
        }

        // Process any pending measurements
        if (this.measurements.length > 0) {
            this.processMeasurements();
        }

        // Get estimated state
        const state = this.orbitDetermination.getEstimatedState();

        return {
            x: state.data[0],
            y: state.data[1],
            z: state.data[2],
            vx: state.data[3],
            vy: state.data[4],
            vz: state.data[5]
        };
    }

    /**
     * Get position uncertainty
     * @param {Object} tle - TLE object
     * @returns {Object} Uncertainty {position_km, velocity_km_s}
     */
    getUncertainty(tle) {
        if (!this.orbitDetermination || this.lastTLE !== tle) {
            this.initialize(tle, this.options.propagator);
        }

        return this.orbitDetermination.getUncertainty();
    }

    /**
     * Add measurement
     * @param {number|Vector|Object} measurement - Measurement value
     * @param {string} measurementType - Type of measurement
     * @param {number} time - Measurement time
     * @param {Object} stationData - Station information
     */
    addMeasurement(measurement, measurementType, time, stationData = null) {
        this.measurements.push({
            value: measurement,
            type: measurementType,
            time: time,
            stationData: stationData
        });
    }

    /**
     * Process pending measurements
     * @private
     */
    processMeasurements() {
        if (!this.orbitDetermination || this.measurements.length === 0) {
            return;
        }

        for (const meas of this.measurements) {
            this.orbitDetermination.addMeasurement(
                meas.value,
                meas.type,
                meas.time,
                meas.stationData
            );
        }

        this.orbitDetermination.processMeasurements();
        this.measurements = [];
    }

    /**
     * Get estimator metadata
     * @returns {Object} Metadata
     */
    getMetadata() {
        return {
            name: 'Kalman',
            type: this.filterType.toUpperCase(),
            accuracy_km: 0.5,
            velocity_available: true,
            uncertainty_available: true,
            measurement_support: ['range', 'range-rate', 'gps', 'azel', 'angle'],
            features: [
                'Covariance propagation',
                'Measurement integration',
                'Sequential smoothing',
                'Adaptive filtering'
            ]
        };
    }

    /**
     * Get filter statistics
     * @returns {Object} Statistics
     */
    getStatistics() {
        if (!this.orbitDetermination) {
            return {};
        }

        return this.orbitDetermination.getStatistics();
    }

    /**
     * Get filter health
     * @returns {Object} Health status
     */
    getHealth() {
        if (!this.orbitDetermination) {
            return { isHealthy: false };
        }

        return this.orbitDetermination.getHealth();
    }

    /**
     * Reset estimator
     * @param {Object} tle - New TLE
     */
    reset(tle = null) {
        if (tle) {
            this.lastTLE = tle;
        }

        if (this.orbitDetermination) {
            this.orbitDetermination.reset(tle);
        }

        this.measurements = [];
    }

    /**
     * Set filter type
     * @param {string} filterType - 'ekf' or 'ukf'
     */
    setFilterType(filterType) {
        if (filterType !== 'ekf' && filterType !== 'ukf') {
            throw new Error('Invalid filter type. Must be "ekf" or "ukf"');
        }

        this.filterType = filterType;

        if (this.orbitDetermination) {
            this.orbitDetermination.reset();
        }
    }

    /**
     * Get comparison data for accuracy analysis
     * @returns {Object} Comparison data
     */
    getComparisonData() {
        if (!this.orbitDetermination) {
            return null;
        }

        const state = this.orbitDetermination.getEstimatedState();
        const uncertainty = this.orbitDetermination.getUncertainty();

        return {
            position: {
                x: state.data[0],
                y: state.data[1],
                z: state.data[2]
            },
            velocity: {
                x: state.data[3],
                y: state.data[4],
                z: state.data[5]
            },
            uncertainty: uncertainty,
            statistics: this.getStatistics()
        };
    }
}
