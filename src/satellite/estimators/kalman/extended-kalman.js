/**
 * Extended Kalman Filter (EKF)
 * Implements Kalman filtering for nonlinear systems
 */

import { KalmanFilter } from './kalman-filter.js';
import { Matrix, Vector } from '../../../core/matrix-utils.js';

export class ExtendedKalmanFilter extends KalmanFilter {
    /**
     * Constructor
     * @param {Vector} initialState - Initial state vector
     * @param {Matrix} initialCovariance - Initial covariance matrix
     * @param {Propagator} propagator - Propagator for state transition
     * @param {Object} options - Configuration options
     */
    constructor(initialState, initialCovariance, propagator, options = {}) {
        super(initialState, initialCovariance, propagator, options);
        
        // Linearization point
        this.linearizationPoint = initialState.clone();
        
        // Numerical differentiation step
        this.epsilon = options.epsilon || 1e-8;
        
        // EKF-specific options
        this.useNumericalJacobian = options.useNumericalJacobian !== false;
    }

    /**
     * Time update (prediction step) for EKF
     * @param {number} dt - Time step in seconds
     */
    timeUpdate(dt) {
        // Propagate state (nonlinear)
        this.state = this.propagator.propagate(this.state, dt);
        
        // Compute state transition matrix via numerical differentiation
        const F = this.computeStateTransitionMatrix(dt);
        
        // Propagate covariance (linear approximation)
        const FP = F.multiply(this.covariance);
        const FPFt = FP.multiply(F.transpose());
        this.covariance = FPFt.add(this.processNoise);
        
        // Update linearization point
        this.linearizationPoint = this.state.clone();
        
        // Store in history
        this.history.push({
            state: this.state.clone(),
            covariance: this.covariance.clone(),
            type: 'ekf_time_update',
            time: Date.now()
        });
    }

    /**
     * Measurement update (correction step) for EKF
     * @param {Vector} measurement - Measurement vector
     * @param {string} measurementType - Type of measurement
     * @param {Object} stationData - Station information (optional)
     */
    measurementUpdate(measurement, measurementType, stationData = null) {
        try {
            // Get measurement matrix (Jacobian of measurement function)
            const H = this.propagator.getMeasurementMatrix(this.state, measurementType);
            
            // Predict measurement from current state
            const predicted = this.propagator.predictMeasurement(this.state, measurementType, stationData);
            
            // Compute innovation with dimension handling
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
            
            // Update state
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
                type: 'ekf_measurement_update',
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
            console.warn('EKF measurement update error:', error.message);
        }
    }

    /**
     * Compute state transition matrix via numerical differentiation
     * @private
     * @param {number} dt - Time step
     * @returns {Matrix} State transition matrix (Jacobian)
     */
    computeStateTransitionMatrix(dt) {
        const n = this.state.length;
        const F = Matrix.zeros(n, n);
        
        // Numerical differentiation: F[i,j] = (f_i(x+eps*e_j) - f_i(x-eps*e_j)) / (2*eps)
        for (let j = 0; j < n; j++) {
            // Perturb state in positive direction
            const statePlus = this.state.clone();
            statePlus.data[j] += this.epsilon;
            const propPlus = this.propagator.propagate(statePlus, dt);
            
            // Perturb state in negative direction
            const stateMinus = this.state.clone();
            stateMinus.data[j] -= this.epsilon;
            const propMinus = this.propagator.propagate(stateMinus, dt);
            
            // Compute Jacobian column
            for (let i = 0; i < n; i++) {
                const derivative = (propPlus.data[i] - propMinus.data[i]) / (2 * this.epsilon);
                F.set(i, j, derivative);
            }
        }
        
        return F;
    }

    /**
     * Get linearization point
     * @returns {Vector} Current linearization point
     */
    getLinearizationPoint() {
        return this.linearizationPoint.clone();
    }

    /**
     * Set numerical differentiation step
     * @param {number} eps - Epsilon value
     */
    setEpsilon(eps) {
        this.epsilon = eps;
    }

    /**
     * Get EKF-specific statistics
     * @returns {Object} EKF statistics
     */
    getEKFStatistics() {
        const baseStats = this.getStatistics();
        
        return {
            ...baseStats,
            filterType: 'Extended Kalman Filter',
            linearizationPoint: this.linearizationPoint.clone(),
            epsilon: this.epsilon,
            jacobianMethod: 'numerical_differentiation'
        };
    }
}
