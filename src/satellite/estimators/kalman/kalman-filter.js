/**
 * Base Kalman Filter
 * Implements standard Kalman filtering for linear systems
 */

import { Matrix, Vector } from '../../../core/matrix-utils.js';
import { MeasurementNoise } from './measurement-models.js';

export class KalmanFilter {
    /**
     * Constructor
     * @param {Vector} initialState - Initial state vector [x, y, z, vx, vy, vz]
     * @param {Matrix} initialCovariance - Initial covariance matrix (6x6)
     * @param {Propagator} propagator - Propagator for state transition
     * @param {Object} options - Configuration options
     */
    constructor(initialState, initialCovariance, propagator, options = {}) {
        this.state = initialState.clone();
        this.covariance = initialCovariance.clone();
        this.propagator = propagator;
        
        // Process noise (Q matrix)
        this.processNoise = options.processNoise || this.initializeProcessNoise();
        
        // Measurement noise (R matrix)
        this.measurementNoise = options.measurementNoise || this.initializeMeasurementNoise();
        
        // History tracking
        this.history = [];
        this.measurementHistory = [];
        
        // Filter statistics
        this.updateCount = 0;
        this.innovationHistory = [];
    }

    /**
     * Initialize process noise matrix
     * @private
     * @returns {Matrix} Process noise matrix (6x6)
     */
    initializeProcessNoise() {
        const Q = Matrix.zeros(6, 6);
        
        // Position process noise (small, assume constant velocity model)
        const q_pos = 1e-6;
        Q.set(0, 0, q_pos);
        Q.set(1, 1, q_pos);
        Q.set(2, 2, q_pos);
        
        // Velocity process noise
        const q_vel = 1e-8;
        Q.set(3, 3, q_vel);
        Q.set(4, 4, q_vel);
        Q.set(5, 5, q_vel);
        
        return Q;
    }

    /**
     * Initialize measurement noise matrix
     * @private
     * @returns {Matrix} Measurement noise matrix
     */
    initializeMeasurementNoise() {
        // Default: 1 km range measurement noise
        const R = new Matrix(1, 1, [1.0]);
        return R;
    }

    getMeasurementNoiseForType(measurementType, dimension) {
        if (this.measurementNoise.rows === dimension && this.measurementNoise.cols === dimension) {
            return this.measurementNoise;
        }

        const typedNoise = MeasurementNoise.getNoiseMatrix(measurementType);
        if (typedNoise.rows === dimension && typedNoise.cols === dimension) {
            return typedNoise;
        }

        return Matrix.identity(dimension);
    }

    normalizeMeasurement(value) {
        if (value instanceof Vector) return value;
        if (value instanceof Matrix && value.cols === 1) return new Vector(value.data);
        if (typeof value === 'number') return new Vector([value]);
        if (Array.isArray(value)) return new Vector(value);
        return value;
    }

    /**
     * Time update (prediction step)
     * @param {number} dt - Time step in seconds
     */
    timeUpdate(dt) {
        // Propagate state
        this.state = this.propagator.propagate(this.state, dt);
        
        // Get state transition matrix
        const F = this.propagator.getStateTransitionMatrix(this.state, dt);
        
        // Propagate covariance: P = F * P * F^T + Q
        const FP = F.multiply(this.covariance);
        const FPFt = FP.multiply(F.transpose());
        this.covariance = FPFt.add(this.processNoise);
        
        // Store in history
        this.history.push({
            state: this.state.clone(),
            covariance: this.covariance.clone(),
            type: 'time_update',
            time: Date.now()
        });
    }

    /**
     * Measurement update (correction step)
     * @param {Vector} measurement - Measurement vector
     * @param {string} measurementType - Type of measurement ('range', 'range-rate', 'gps', 'azel')
     * @param {Object} stationData - Station information (optional)
     */
    measurementUpdate(measurement, measurementType, stationData = null) {
        try {
            // Get measurement matrix
            const H = this.propagator.getMeasurementMatrix(this.state, measurementType);
            
            // Predict measurement
            const predicted = this.propagator.predictMeasurement(this.state, measurementType, stationData);
            
            // Compute innovation (measurement residual)
            // Ensure both measurement and predicted have compatible dimensions
            const measurementVector = this.normalizeMeasurement(measurement);
            const predictedVector = this.normalizeMeasurement(predicted);
            const innovation = measurementVector.subtract(predictedVector);
            
            // Compute innovation covariance: S = H * P * H^T + R
            const HP = H.multiply(this.covariance);
            const HPHt = HP.multiply(H.transpose());
            const S = HPHt.add(this.getMeasurementNoiseForType(measurementType, innovation.length));
            
            // Compute Kalman gain: K = P * H^T * S^-1
            const PHt = this.covariance.multiply(H.transpose());
            const Sinv = S.inverse();
            const K = PHt.multiply(Sinv);
            
            // Update state: x = x + K * innovation
            const stateCorrection = this.normalizeMeasurement(K.multiply(innovation));
            this.state = this.state.add(stateCorrection);
            
            // Update covariance: P = (I - K * H) * P
            const n = this.state.length;
            const I = Matrix.identity(n);
            const KH = K.multiply(H);
            const IKH = I.subtract(KH);
            this.covariance = IKH.multiply(this.covariance);
            
            // Store in history
            this.history.push({
                state: this.state.clone(),
                covariance: this.covariance.clone(),
                type: 'measurement_update',
                innovation: innovation.clone ? innovation.clone() : innovation,
                measurementType: measurementType,
                time: Date.now()
            });
            
            this.measurementHistory.push({
                measurement: measurementVector.clone ? measurementVector.clone() : measurementVector,
                predicted: predictedVector.clone ? predictedVector.clone() : predictedVector,
                innovation: innovation.clone ? innovation.clone() : innovation,
                type: measurementType
            });
            
            this.updateCount++;
            const innovationMag = innovation.magnitude ? innovation.magnitude() : Math.sqrt(innovation.data.reduce((sum, x) => sum + x * x, 0));
            this.innovationHistory.push(innovationMag);
        } catch (error) {
            // Log error but don't fail - allow filter to continue
            console.warn('Measurement update error:', error.message);
        }
    }

    /**
     * Get current state
     * @returns {Vector} Current state vector
     */
    getState() {
        return this.state.clone();
    }

    /**
     * Get current covariance
     * @returns {Matrix} Current covariance matrix
     */
    getCovariance() {
        return this.covariance.clone();
    }

    /**
     * Get uncertainty from covariance
     * @returns {Object} Uncertainty information
     */
    getUncertainty() {
        const posVar = Math.sqrt(Math.abs(this.covariance.get(0, 0)));
        const velVar = Math.sqrt(Math.abs(this.covariance.get(3, 3)));
        
        return {
            position_km: posVar,
            velocity_km_s: velVar,
            position_variance: this.covariance.get(0, 0),
            velocity_variance: this.covariance.get(3, 3),
            covariance_trace: this.getTraceOfCovariance()
        };
    }

    /**
     * Get trace of covariance matrix
     * @private
     * @returns {number} Trace of covariance
     */
    getTraceOfCovariance() {
        let trace = 0;
        for (let i = 0; i < Math.min(this.covariance.rows, this.covariance.cols); i++) {
            trace += this.covariance.get(i, i);
        }
        return trace;
    }

    /**
     * Get filter history
     * @returns {Array} History of filter states
     */
    getHistory() {
        return this.history;
    }

    /**
     * Get measurement history
     * @returns {Array} History of measurements
     */
    getMeasurementHistory() {
        return this.measurementHistory;
    }

    /**
     * Get innovation history
     * @returns {Array} History of innovations
     */
    getInnovationHistory() {
        return this.innovationHistory;
    }

    /**
     * Get filter statistics
     * @returns {Object} Filter statistics
     */
    getStatistics() {
        const innovations = this.innovationHistory;
        
        if (innovations.length === 0) {
            return {
                updateCount: this.updateCount,
                measurementCount: this.measurementHistory.length,
                meanInnovation: 0,
                maxInnovation: 0,
                minInnovation: 0
            };
        }
        
        const mean = innovations.reduce((a, b) => a + b, 0) / innovations.length;
        const max = Math.max(...innovations);
        const min = Math.min(...innovations);
        
        return {
            updateCount: this.updateCount,
            measurementCount: this.measurementHistory.length,
            meanInnovation: mean,
            maxInnovation: max,
            minInnovation: min,
            stdDevInnovation: Math.sqrt(
                innovations.reduce((sum, x) => sum + (x - mean) ** 2, 0) / innovations.length
            )
        };
    }

    /**
     * Reset filter
     * @param {Vector} newState - New initial state
     * @param {Matrix} newCovariance - New initial covariance
     */
    reset(newState, newCovariance) {
        this.state = newState.clone();
        this.covariance = newCovariance.clone();
        this.history = [];
        this.measurementHistory = [];
        this.innovationHistory = [];
        this.updateCount = 0;
    }

    /**
     * Set process noise
     * @param {Matrix} Q - Process noise matrix
     */
    setProcessNoise(Q) {
        this.processNoise = Q.clone();
    }

    /**
     * Set measurement noise
     * @param {Matrix} R - Measurement noise matrix
     */
    setMeasurementNoise(R) {
        this.measurementNoise = R.clone();
    }

    /**
     * Check filter health
     * @returns {Object} Health status
     */
    getHealth() {
        const cov = this.getCovariance();
        const trace = this.getTraceOfCovariance();
        const stats = this.getStatistics();
        
        return {
            isHealthy: trace < 1000 && stats.maxInnovation < 100,
            traceOfCovariance: trace,
            maxInnovation: stats.maxInnovation,
            updateCount: this.updateCount,
            measurementCount: this.measurementHistory.length
        };
    }
}
