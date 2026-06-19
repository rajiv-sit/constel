/**
 * Orbit Determination Engine
 * Implements orbit determination using Kalman filtering
 */

import { ExtendedKalmanFilter } from './extended-kalman.js';
import { UnscentedKalmanFilter } from './unscented-kalman.js';
import { MeasurementModel, MeasurementNoise } from './measurement-models.js';
import { Vector, Matrix } from '../../../core/matrix-utils.js';

export class OrbitDetermination {
    /**
     * Constructor
     * @param {Object} tle - TLE object {line1, line2}
     * @param {Propagator} propagator - Propagator for orbit propagation
     * @param {string} filterType - Filter type ('ekf' or 'ukf')
     * @param {Object} options - Configuration options
     */
    constructor(tle, propagator, filterType = 'ekf', options = {}) {
        this.tle = tle;
        this.propagator = propagator;
        this.filterType = filterType;
        
        // Initialize state from TLE
        const initialState = this.tleToState(tle);
        const initialCovariance = this.initializeCovariance(options);
        
        // Create filter
        if (filterType === 'ekf') {
            this.filter = new ExtendedKalmanFilter(
                initialState,
                initialCovariance,
                propagator,
                options
            );
        } else if (filterType === 'ukf') {
            this.filter = new UnscentedKalmanFilter(
                initialState,
                initialCovariance,
                propagator,
                options
            );
        } else {
            throw new Error(`Unknown filter type: ${filterType}`);
        }
        
        // Measurement tracking
        this.measurements = [];
        this.estimationHistory = [];
        this.residuals = [];
        
        // Statistics
        this.startTime = Date.now();
        this.lastUpdateTime = this.startTime;
    }

    /**
     * Convert TLE to state vector
     * @private
     * @param {Object} tle - TLE object
     * @returns {Vector} State vector [x, y, z, vx, vy, vz]
     */
    tleToState(tle) {
        // For now, return a default state
        // In production, would use satellite.js to parse TLE
        return new Vector([
            6378.137 + 400,  // x: Earth radius + 400 km altitude
            0,               // y
            0,               // z
            0,               // vx
            7.66,            // vy: Circular orbit velocity
            0                // vz
        ]);
    }

    /**
     * Initialize covariance from TLE uncertainty
     * @private
     * @param {Object} options - Configuration options
     * @returns {Matrix} Initial covariance matrix
     */
    initializeCovariance(options = {}) {
        const P = Matrix.zeros(6, 6);
        
        // Position uncertainty from TLE (typically ±5 km)
        const posVar = options.positionVariance || 25; // (5 km)²
        P.set(0, 0, posVar);
        P.set(1, 1, posVar);
        P.set(2, 2, posVar);
        
        // Velocity uncertainty (typically ±0.1 km/s)
        const velVar = options.velocityVariance || 0.01; // (0.1 km/s)²
        P.set(3, 3, velVar);
        P.set(4, 4, velVar);
        P.set(5, 5, velVar);
        
        return P;
    }

    /**
     * Add measurement
     * @param {number|Vector|Object} measurement - Measurement value
     * @param {string} measurementType - Type of measurement
     * @param {number} time - Measurement time (optional, defaults to now)
     * @param {Object} stationData - Station information (optional)
     */
    addMeasurement(measurement, measurementType, time = null, stationData = null) {
        if (!MeasurementModel.validateMeasurement(measurement, measurementType)) {
            throw new Error(`Invalid measurement for type ${measurementType}`);
        }
        
        this.measurements.push({
            value: measurement,
            type: measurementType,
            time: time || Date.now(),
            stationData: stationData
        });
    }

    /**
     * Process all measurements
     */
    processMeasurements() {
        if (this.measurements.length === 0) {
            return;
        }
        
        // Sort measurements by time
        this.measurements.sort((a, b) => a.time - b.time);
        
        let currentTime = this.lastUpdateTime;
        
        for (const meas of this.measurements) {
            // Time update to measurement time
            const dt = (meas.time - currentTime) / 1000; // Convert to seconds
            
            if (dt > 0) {
                this.filter.timeUpdate(dt);
            }
            
            currentTime = meas.time;
            
            // Measurement update
            const measVector = this.formatMeasurement(meas.value, meas.type);
            this.filter.measurementUpdate(measVector, meas.type, meas.stationData);
            
            // Store estimation
            this.estimationHistory.push({
                time: meas.time,
                state: this.filter.getState().clone(),
                covariance: this.filter.getCovariance().clone(),
                uncertainty: this.filter.getUncertainty(),
                measurement: meas
            });
            
            // Compute residual
            const predicted = this.propagator.predictMeasurement(
                this.filter.getState(),
                meas.type,
                meas.stationData
            );
            const residual = this.computeResidual(meas.value, predicted, meas.type);
            this.residuals.push({
                time: meas.time,
                type: meas.type,
                residual: residual
            });
        }
        
        this.lastUpdateTime = currentTime;
        this.measurements = [];
    }

    /**
     * Format measurement for filter
     * @private
     * @param {number|Vector|Object} measurement - Measurement value
     * @param {string} measurementType - Type of measurement
     * @returns {Vector} Formatted measurement vector
     */
    formatMeasurement(measurement, measurementType) {
        switch (measurementType) {
            case 'range':
            case 'range-rate':
                return new Vector([measurement]);
            
            case 'gps':
                return measurement; // Already a vector
            
            case 'azel':
            case 'angle':
                return new Vector([measurement.azimuth, measurement.elevation]);
            
            default:
                throw new Error(`Unknown measurement type: ${measurementType}`);
        }
    }

    /**
     * Compute residual
     * @private
     * @param {number|Vector|Object} measurement - Measurement
     * @param {number|Vector|Object} predicted - Predicted measurement
     * @param {string} measurementType - Type of measurement
     * @returns {number} Residual magnitude
     */
    computeResidual(measurement, predicted, measurementType) {
        try {
            switch (measurementType) {
                case 'range':
                case 'range-rate':
                    // Handle both scalar and vector cases
                    if (typeof measurement === 'number' && typeof predicted === 'number') {
                        return Math.abs(measurement - predicted);
                    } else if (typeof measurement === 'number' && predicted.data) {
                        return Math.abs(measurement - predicted.data[0]);
                    } else if (measurement.data && predicted.data) {
                        return Math.abs(measurement.data[0] - predicted.data[0]);
                    } else {
                        const residual = Math.abs(measurement - predicted);
                        return Number.isFinite(residual) ? residual : 0;
                    }
                
                case 'gps':
                    if (measurement.data && predicted.data) {
                        let sum = 0;
                        for (let i = 0; i < Math.min(measurement.data.length, predicted.data.length); i++) {
                            const diff = measurement.data[i] - predicted.data[i];
                            sum += diff * diff;
                        }
                        return Math.sqrt(sum);
                    } else if (measurement.subtract && predicted.subtract) {
                        return measurement.subtract(predicted).magnitude();
                    } else {
                        return 0;
                    }
                
                case 'azel':
                case 'angle':
                    if (measurement.azimuth && predicted.azimuth) {
                        const azDiff = measurement.azimuth - predicted.azimuth;
                        const elDiff = measurement.elevation - predicted.elevation;
                        return Math.sqrt(azDiff ** 2 + elDiff ** 2);
                    } else {
                        return 0;
                    }
                
                default:
                    return 0;
            }
        } catch (error) {
            console.warn('Residual computation error:', error.message);
            return 0;
        }
    }

    /**
     * Get estimated state
     * @returns {Vector} Current estimated state
     */
    getEstimatedState() {
        return this.filter.getState();
    }

    /**
     * Get covariance
     * @returns {Matrix} Current covariance matrix
     */
    getCovariance() {
        return this.filter.getCovariance();
    }

    /**
     * Get uncertainty
     * @returns {Object} Uncertainty information
     */
    getUncertainty() {
        return this.filter.getUncertainty();
    }

    /**
     * Get estimation history
     * @returns {Array} History of estimations
     */
    getHistory() {
        return this.estimationHistory;
    }

    /**
     * Get residuals
     * @returns {Array} Measurement residuals
     */
    getResiduals() {
        return this.residuals;
    }

    /**
     * Get orbit determination statistics
     * @returns {Object} OD statistics
     */
    getStatistics() {
        const stats = this.filter.getStatistics();
        
        let meanResidual = 0;
        let maxResidual = 0;
        
        if (this.residuals.length > 0) {
            const finiteResiduals = this.residuals
                .map(r => r.residual)
                .filter(Number.isFinite);
            if (finiteResiduals.length > 0) {
                meanResidual = finiteResiduals.reduce((sum, residual) => sum + residual, 0) / finiteResiduals.length;
                maxResidual = Math.max(...finiteResiduals);
            }
        }
        
        return {
            ...stats,
            filterType: this.filterType,
            estimationCount: this.estimationHistory.length,
            residualCount: this.residuals.length,
            meanResidual: meanResidual,
            maxResidual: maxResidual,
            elapsedTime: (Date.now() - this.startTime) / 1000
        };
    }

    /**
     * Get filter health
     * @returns {Object} Health status
     */
    getHealth() {
        const health = this.filter.getHealth();
        const stats = this.getStatistics();
        
        return {
            ...health,
            residualHealth: stats.maxResidual < 10,
            estimationQuality: stats.meanResidual < 1
        };
    }

    /**
     * Reset orbit determination
     * @param {Object} tle - New TLE
     */
    reset(tle = null) {
        if (tle) {
            this.tle = tle;
        }
        
        const initialState = this.tleToState(this.tle);
        const initialCovariance = this.initializeCovariance();
        
        this.filter.reset(initialState, initialCovariance);
        this.measurements = [];
        this.estimationHistory = [];
        this.residuals = [];
        this.startTime = Date.now();
        this.lastUpdateTime = this.startTime;
    }

    /**
     * Get orbit determination report
     * @returns {Object} Comprehensive report
     */
    getReport() {
        return {
            tle: this.tle,
            filterType: this.filterType,
            estimatedState: this.getEstimatedState(),
            uncertainty: this.getUncertainty(),
            statistics: this.getStatistics(),
            health: this.getHealth(),
            estimationHistory: this.estimationHistory,
            residuals: this.residuals
        };
    }
}
