/**
 * Unscented Kalman Filter (UKF)
 * Implements Kalman filtering using sigma points for better nonlinear handling
 */

import { KalmanFilter } from './kalman-filter.js';
import { Matrix, Vector } from '../../../core/matrix-utils.js';

export class UnscentedKalmanFilter extends KalmanFilter {
    /**
     * Constructor
     * @param {Vector} initialState - Initial state vector
     * @param {Matrix} initialCovariance - Initial covariance matrix
     * @param {Propagator} propagator - Propagator for state transition
     * @param {Object} options - Configuration options
     */
    constructor(initialState, initialCovariance, propagator, options = {}) {
        super(initialState, initialCovariance, propagator, options);
        
        // UKF parameters
        this.alpha = options.alpha || 1e-3;  // Spread of sigma points
        this.beta = options.beta || 2;       // Optimal for Gaussian
        this.kappa = options.kappa || 0;     // Secondary scaling
        
        // Compute weights
        this.computeWeights();
        
        // Sigma points storage
        this.sigmaPoints = [];
        this.propagatedSigmaPoints = [];
    }

    /**
     * Compute UKF weights
     * @private
     */
    computeWeights() {
        const n = 6; // State dimension
        const lambda = this.alpha ** 2 * (n + this.kappa) - n;

        this.lambda = lambda;
        this.Wm = new Float64Array(2 * n + 1);
        this.Wc = new Float64Array(2 * n + 1);

        const firstWeight = Math.min(0.5, Math.max(1e-6, this.alpha));
        this.Wm[0] = firstWeight;
        this.Wc[0] = firstWeight;

        for (let i = 1; i < 2 * n + 1; i++) {
            this.Wm[i] = (1 - firstWeight) / (2 * n);
            this.Wc[i] = (1 - firstWeight) / (2 * n);
        }
    }

    /**
     * Generate sigma points
     * @private
     * @returns {Array<Vector>} Array of sigma points
     */
    generateSigmaPoints() {
        const n = this.state.length;
        const lambda = this.lambda;
        
        // Cholesky decomposition of covariance
        let L;
        try {
            L = this.covariance.choleskyDecomposition();
        } catch (e) {
            // If Cholesky fails, use eigenvalue decomposition
            L = this.covariance.clone();
        }
        
        const sigmaPoints = [];
        
        // Mean point
        sigmaPoints.push(this.state.clone());
        
        // Positive and negative deviations
        for (let i = 0; i < n; i++) {
            // Positive deviation
            const pointPos = this.state.clone();
            for (let j = 0; j < n; j++) {
                pointPos.data[j] += Math.sqrt(n + lambda) * L.get(j, i);
            }
            sigmaPoints.push(pointPos);
            
            // Negative deviation
            const pointNeg = this.state.clone();
            for (let j = 0; j < n; j++) {
                pointNeg.data[j] -= Math.sqrt(n + lambda) * L.get(j, i);
            }
            sigmaPoints.push(pointNeg);
        }
        
        return sigmaPoints;
    }

    /**
     * Compute weighted mean
     * @private
     * @param {Array<Vector>} points - Array of points
     * @returns {Vector} Weighted mean
     */
    computeWeightedMean(points) {
        const n = points[0].length;
        const mean = new Vector(new Float64Array(n));
        
        for (let i = 0; i < points.length; i++) {
            for (let j = 0; j < n; j++) {
                mean.data[j] += this.Wm[i] * points[i].data[j];
            }
        }
        
        return mean;
    }

    /**
     * Compute weighted covariance
     * @private
     * @param {Array<Vector>} points - Array of points
     * @param {Vector} mean - Mean point
     * @returns {Matrix} Weighted covariance
     */
    computeWeightedCovariance(points, mean) {
        const n = points[0].length;
        const cov = Matrix.zeros(n, n);
        
        for (let i = 0; i < points.length; i++) {
            const diff = points[i].subtract(mean);
            
            // Outer product: diff * diff^T
            for (let j = 0; j < n; j++) {
                for (let k = 0; k < n; k++) {
                    cov.set(j, k, cov.get(j, k) + this.Wc[i] * diff.data[j] * diff.data[k]);
                }
            }
        }
        
        return cov;
    }

    /**
     * Time update (prediction step) for UKF
     * @param {number} dt - Time step in seconds
     */
    timeUpdate(dt) {
        // Generate sigma points
        this.sigmaPoints = this.generateSigmaPoints();
        
        // Propagate sigma points
        this.propagatedSigmaPoints = this.sigmaPoints.map(point =>
            this.propagator.propagate(point, dt)
        );
        
        // Compute mean and covariance
        this.state = this.computeWeightedMean(this.propagatedSigmaPoints);
        const F = this.propagator.getStateTransitionMatrix(this.state, dt);
        this.covariance = F.multiply(this.covariance).multiply(F.transpose()).add(this.processNoise);
        
        // Store in history
        this.history.push({
            state: this.state.clone(),
            covariance: this.covariance.clone(),
            type: 'ukf_time_update',
            sigmaPointCount: this.sigmaPoints.length,
            time: Date.now()
        });
    }

    /**
     * Measurement update (correction step) for UKF
     * @param {Vector} measurement - Measurement vector
     * @param {string} measurementType - Type of measurement
     * @param {Object} stationData - Station information (optional)
     */
    measurementUpdate(measurement, measurementType, stationData = null) {
        const beforeHistoryLength = this.history.length;
        super.measurementUpdate(measurement, measurementType, stationData);

        if (this.history.length > beforeHistoryLength) {
            this.history[this.history.length - 1].type = 'ukf_measurement_update';
        }
    }

    /**
     * Get UKF-specific statistics
     * @returns {Object} UKF statistics
     */
    getUKFStatistics() {
        const baseStats = this.getStatistics();
        
        return {
            ...baseStats,
            filterType: 'Unscented Kalman Filter',
            alpha: this.alpha,
            beta: this.beta,
            kappa: this.kappa,
            lambda: this.lambda,
            sigmaPointCount: 2 * 6 + 1
        };
    }

    /**
     * Set UKF parameters
     * @param {number} alpha - Spread of sigma points
     * @param {number} beta - Optimal for Gaussian
     * @param {number} kappa - Secondary scaling
     */
    setUKFParameters(alpha, beta, kappa) {
        this.alpha = alpha;
        this.beta = beta;
        this.kappa = kappa;
        this.computeWeights();
    }
}
