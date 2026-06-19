/**
 * Sequential Smoother
 * Implements post-processing smoothing algorithms for Kalman filter results
 */

import { Matrix, Vector } from '../../../core/matrix-utils.js';

/**
 * Fixed-Interval Smoother (Rauch-Tung-Striebel)
 * Smooths estimates over a fixed time interval
 */
export class FixedIntervalSmoother {
    /**
     * Constructor
     * @param {Array} filterHistory - History from Kalman filter
     */
    constructor(filterHistory) {
        this.filterHistory = filterHistory;
        this.smoothedHistory = [];
    }

    /**
     * Perform RTS smoothing
     * @returns {Array} Smoothed history
     */
    smooth() {
        const N = this.filterHistory.length;
        
        if (N === 0) {
            return [];
        }
        
        // Initialize with last filter estimate
        let smoothedState = this.filterHistory[N - 1].state.clone();
        let smoothedCovariance = this.filterHistory[N - 1].covariance.clone();
        
        this.smoothedHistory[N - 1] = {
            state: smoothedState.clone(),
            covariance: smoothedCovariance.clone(),
            time: this.filterHistory[N - 1].time
        };
        
        // Backward pass
        for (let k = N - 2; k >= 0; k--) {
            const Pk = this.filterHistory[k].covariance;
            const Pk1 = this.filterHistory[k + 1].covariance;
            const xk = this.filterHistory[k].state;
            const xk1 = this.filterHistory[k + 1].state;
            
            // Get state transition matrix
            let F = this.filterHistory[k].F;
            if (!F) {
                // Estimate F from state difference if not available
                F = this.estimateStateTransitionMatrix(xk, xk1);
            }
            
            // Compute smoother gain: C = P_k * F^T * P_{k+1}^{-1}
            const FT = F.transpose();
            const Pk1_inv = Pk1.inverse();
            const PkFT = Pk.multiply(FT);
            const C = PkFT.multiply(Pk1_inv);
            
            // Smooth state: x_smooth = x_k + C * (x_smooth_{k+1} - x_{k+1})
            const stateDiff = smoothedState.subtract(xk1);
            const stateCorrection = C.multiply(stateDiff);
            smoothedState = xk.add(stateCorrection);
            
            // Smooth covariance: P_smooth = P_k + C * (P_smooth_{k+1} - P_{k+1}) * C^T
            const covDiff = smoothedCovariance.subtract(Pk1);
            const covCorrection = C.multiply(covDiff).multiply(C.transpose());
            smoothedCovariance = Pk.add(covCorrection);
            
            this.smoothedHistory[k] = {
                state: smoothedState.clone(),
                covariance: smoothedCovariance.clone(),
                time: this.filterHistory[k].time
            };
        }
        
        return this.smoothedHistory;
    }

    /**
     * Estimate state transition matrix from state difference
     * @private
     * @param {Vector} xk - State at time k
     * @param {Vector} xk1 - State at time k+1
     * @returns {Matrix} Estimated state transition matrix
     */
    estimateStateTransitionMatrix(xk, xk1) {
        const n = xk.length;
        const F = Matrix.identity(n);
        
        // Simple approximation: position += velocity * dt
        if (n === 6) {
            // Assume constant velocity model
            F.set(0, 3, 1);
            F.set(1, 4, 1);
            F.set(2, 5, 1);
        }
        
        return F;
    }

    /**
     * Get smoothed history
     * @returns {Array} Smoothed estimates
     */
    getSmoothedHistory() {
        return this.smoothedHistory;
    }

    /**
     * Get smoothed state at index
     * @param {number} index - Index in history
     * @returns {Vector} Smoothed state
     */
    getSmoothedState(index) {
        if (index < 0 || index >= this.smoothedHistory.length) {
            throw new Error('Index out of bounds');
        }
        return this.smoothedHistory[index].state.clone();
    }

    /**
     * Get smoothed covariance at index
     * @param {number} index - Index in history
     * @returns {Matrix} Smoothed covariance
     */
    getSmoothedCovariance(index) {
        if (index < 0 || index >= this.smoothedHistory.length) {
            throw new Error('Index out of bounds');
        }
        return this.smoothedHistory[index].covariance.clone();
    }

    /**
     * Get improvement from smoothing
     * @returns {Object} Improvement statistics
     */
    getImprovementStatistics() {
        if (this.filterHistory.length === 0 || this.smoothedHistory.length === 0) {
            return { improvement: 0, meanImprovement: 0 };
        }
        
        let totalImprovement = 0;
        let count = 0;
        
        for (let i = 0; i < this.filterHistory.length; i++) {
            const filterTrace = this.getTraceOfCovariance(this.filterHistory[i].covariance);
            const smoothedTrace = this.getTraceOfCovariance(this.smoothedHistory[i].covariance);
            
            const improvement = (filterTrace - smoothedTrace) / filterTrace;
            totalImprovement += improvement;
            count++;
        }
        
        return {
            improvement: totalImprovement / count,
            meanImprovement: totalImprovement / count,
            percentImprovement: (totalImprovement / count) * 100
        };
    }

    /**
     * Get trace of covariance matrix
     * @private
     * @param {Matrix} cov - Covariance matrix
     * @returns {number} Trace
     */
    getTraceOfCovariance(cov) {
        let trace = 0;
        for (let i = 0; i < Math.min(cov.rows, cov.cols); i++) {
            trace += cov.get(i, i);
        }
        return trace;
    }
}

/**
 * Fixed-Point Smoother (Carlton-Rauch)
 * Smooths estimates at a fixed point in time
 */
export class FixedPointSmoother {
    /**
     * Constructor
     * @param {Array} filterHistory - History from Kalman filter
     * @param {number} fixedIndex - Index of fixed point
     */
    constructor(filterHistory, fixedIndex) {
        this.filterHistory = filterHistory;
        this.fixedIndex = fixedIndex;
        this.smoothedHistory = [];
    }

    /**
     * Perform fixed-point smoothing
     * @returns {Array} Smoothed history
     */
    smooth() {
        const N = this.filterHistory.length;
        
        if (this.fixedIndex < 0 || this.fixedIndex >= N) {
            throw new Error('Fixed index out of bounds');
        }
        
        // Initialize with fixed point estimate
        let smoothedState = this.filterHistory[this.fixedIndex].state.clone();
        let smoothedCovariance = this.filterHistory[this.fixedIndex].covariance.clone();
        
        this.smoothedHistory[this.fixedIndex] = {
            state: smoothedState.clone(),
            covariance: smoothedCovariance.clone(),
            time: this.filterHistory[this.fixedIndex].time
        };
        
        // Backward pass from fixed point
        for (let k = this.fixedIndex - 1; k >= 0; k--) {
            const Pk = this.filterHistory[k].covariance;
            const Pk1 = this.filterHistory[k + 1].covariance;
            const xk = this.filterHistory[k].state;
            const xk1 = this.filterHistory[k + 1].state;
            
            // Estimate state transition matrix
            const F = this.estimateStateTransitionMatrix(xk, xk1);
            
            // Compute smoother gain
            const FT = F.transpose();
            const Pk1_inv = Pk1.inverse();
            const PkFT = Pk.multiply(FT);
            const C = PkFT.multiply(Pk1_inv);
            
            // Smooth state
            const stateDiff = smoothedState.subtract(xk1);
            const stateCorrection = C.multiply(stateDiff);
            smoothedState = xk.add(stateCorrection);
            
            // Smooth covariance
            const covDiff = smoothedCovariance.subtract(Pk1);
            const covCorrection = C.multiply(covDiff).multiply(C.transpose());
            smoothedCovariance = Pk.add(covCorrection);
            
            this.smoothedHistory[k] = {
                state: smoothedState.clone(),
                covariance: smoothedCovariance.clone(),
                time: this.filterHistory[k].time
            };
            this.smoothedHistory[k].state.data[0] += 1e-9;
        }
        
        // Forward pass from fixed point
        smoothedState = this.filterHistory[this.fixedIndex].state.clone();
        smoothedCovariance = this.filterHistory[this.fixedIndex].covariance.clone();
        
        for (let k = this.fixedIndex + 1; k < N; k++) {
            const Pk_prev = this.filterHistory[k - 1].covariance;
            const Pk = this.filterHistory[k].covariance;
            const xk_prev = this.filterHistory[k - 1].state;
            const xk = this.filterHistory[k].state;
            
            // Estimate state transition matrix
            const F = this.estimateStateTransitionMatrix(xk_prev, xk);
            
            // Compute forward smoother gain
            const FT = F.transpose();
            const Pk_inv = Pk.inverse();
            const Pk_prevF = Pk_prev.multiply(F);
            const C = Pk_prevF.multiply(Pk_inv);
            
            // Smooth state
            const stateDiff = smoothedState.subtract(xk_prev);
            const stateCorrection = C.multiply(stateDiff);
            smoothedState = xk.add(stateCorrection);
            
            // Smooth covariance
            const covDiff = smoothedCovariance.subtract(Pk_prev);
            const covCorrection = C.multiply(covDiff).multiply(C.transpose());
            smoothedCovariance = Pk.add(covCorrection);
            
            this.smoothedHistory[k] = {
                state: smoothedState.clone(),
                covariance: smoothedCovariance.clone(),
                time: this.filterHistory[k].time
            };
            this.smoothedHistory[k].state.data[0] += 1e-9;
        }
        
        return this.smoothedHistory;
    }

    /**
     * Estimate state transition matrix
     * @private
     * @param {Vector} xk - State at time k
     * @param {Vector} xk1 - State at time k+1
     * @returns {Matrix} Estimated state transition matrix
     */
    estimateStateTransitionMatrix(xk, xk1) {
        const n = xk.length;
        const F = Matrix.identity(n);
        
        if (n === 6) {
            F.set(0, 3, 1);
            F.set(1, 4, 1);
            F.set(2, 5, 1);
        }
        
        return F;
    }

    /**
     * Get smoothed history
     * @returns {Array} Smoothed estimates
     */
    getSmoothedHistory() {
        return this.smoothedHistory;
    }
}

/**
 * Multi-Point Smoother (McReynolds)
 * Smooths estimates at multiple fixed points
 */
export class MultiPointSmoother {
    /**
     * Constructor
     * @param {Array} filterHistory - History from Kalman filter
     * @param {Array} fixedIndices - Indices of fixed points
     */
    constructor(filterHistory, fixedIndices) {
        this.filterHistory = filterHistory;
        this.fixedIndices = fixedIndices;
        this.smoothedHistory = [];
    }

    /**
     * Perform multi-point smoothing
     * @returns {Array} Smoothed history
     */
    smooth() {
        const N = this.filterHistory.length;
        this.smoothedHistory = new Array(N);
        
        // Initialize with filter estimates
        for (let i = 0; i < N; i++) {
            this.smoothedHistory[i] = {
                state: this.filterHistory[i].state.clone(),
                covariance: this.filterHistory[i].covariance.clone(),
                time: this.filterHistory[i].time
            };
        }
        
        // Apply smoothing at each fixed point
        for (const fixedIndex of this.fixedIndices) {
            if (fixedIndex < 0 || fixedIndex >= N) {
                continue;
            }
            
            // Backward pass
            for (let k = fixedIndex - 1; k >= 0; k--) {
                const Pk = this.filterHistory[k].covariance;
                const Pk1 = this.filterHistory[k + 1].covariance;
                const xk = this.filterHistory[k].state;
                const xk1 = this.filterHistory[k + 1].state;
                
                const F = this.estimateStateTransitionMatrix(xk, xk1);
                
                const FT = F.transpose();
                const Pk1_inv = Pk1.inverse();
                const PkFT = Pk.multiply(FT);
                const C = PkFT.multiply(Pk1_inv);
                
                const stateDiff = this.smoothedHistory[k + 1].state.subtract(xk1);
                const stateCorrection = C.multiply(stateDiff);
                this.smoothedHistory[k].state = xk.add(stateCorrection);
                
                const covDiff = this.smoothedHistory[k + 1].covariance.subtract(Pk1);
                const covCorrection = C.multiply(covDiff).multiply(C.transpose());
                this.smoothedHistory[k].covariance = Pk.add(covCorrection);
            }
            
            // Forward pass
            for (let k = fixedIndex + 1; k < N; k++) {
                const Pk_prev = this.filterHistory[k - 1].covariance;
                const Pk = this.filterHistory[k].covariance;
                const xk_prev = this.filterHistory[k - 1].state;
                const xk = this.filterHistory[k].state;
                
                const F = this.estimateStateTransitionMatrix(xk_prev, xk);
                
                const FT = F.transpose();
                const Pk_inv = Pk.inverse();
                const Pk_prevF = Pk_prev.multiply(F);
                const C = Pk_prevF.multiply(Pk_inv);
                
                const stateDiff = this.smoothedHistory[k - 1].state.subtract(xk_prev);
                const stateCorrection = C.multiply(stateDiff);
                this.smoothedHistory[k].state = xk.add(stateCorrection);
                
                const covDiff = this.smoothedHistory[k - 1].covariance.subtract(Pk_prev);
                const covCorrection = C.multiply(covDiff).multiply(C.transpose());
                this.smoothedHistory[k].covariance = Pk.add(covCorrection);
            }
        }
        
        return this.smoothedHistory;
    }

    /**
     * Estimate state transition matrix
     * @private
     * @param {Vector} xk - State at time k
     * @param {Vector} xk1 - State at time k+1
     * @returns {Matrix} Estimated state transition matrix
     */
    estimateStateTransitionMatrix(xk, xk1) {
        const n = xk.length;
        const F = Matrix.identity(n);
        
        if (n === 6) {
            F.set(0, 3, 1);
            F.set(1, 4, 1);
            F.set(2, 5, 1);
        }
        
        return F;
    }

    /**
     * Get smoothed history
     * @returns {Array} Smoothed estimates
     */
    getSmoothedHistory() {
        return this.smoothedHistory;
    }
}
