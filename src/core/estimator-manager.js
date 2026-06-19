/**
 * Estimator Manager
 * Manages satellite position estimators and algorithm selection
 * 
 * Responsibilities:
 * - Register available estimators
 * - Create estimator instances
 * - Switch active estimator
 * - Perform comparisons between estimators
 */

export class EstimatorManager {
    /**
     * Constructor
     */
    constructor() {
        this.estimators = new Map();
        this.activeEstimator = 'sgp4';
        this.comparisonMode = false;
        this.comparisonResults = [];
    }
    
    /**
     * Register an estimator class
     * @param {string} name - Estimator name (e.g., 'sgp4', 'skyfield', 'orekit')
     * @param {class} EstimatorClass - Estimator class to register
     * @throws {Error} If name is invalid or class is not provided
     */
    registerEstimator(name, EstimatorClass) {
        if (!name || typeof name !== 'string') {
            throw new Error('Estimator name must be a non-empty string');
        }
        
        if (!EstimatorClass || typeof EstimatorClass !== 'function') {
            throw new Error('EstimatorClass must be a valid class');
        }
        
        this.estimators.set(name.toLowerCase(), EstimatorClass);
    }
    
    /**
     * Create an estimator instance
     * @param {string} name - Estimator name
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     * @returns {Object} Estimator instance
     * @throws {Error} If estimator not registered
     */
    createEstimator(name, tleLine1, tleLine2) {
        const normalizedName = name.toLowerCase();
        
        if (!this.estimators.has(normalizedName)) {
            throw new Error(`Estimator '${name}' not registered. Available: ${Array.from(this.estimators.keys()).join(', ')}`);
        }
        
        const EstimatorClass = this.estimators.get(normalizedName);
        return new EstimatorClass(tleLine1, tleLine2);
    }
    
    /**
     * Set active estimator
     * @param {string} name - Estimator name
     * @throws {Error} If estimator not available
     */
    setActiveEstimator(name) {
        const normalizedName = name.toLowerCase();
        
        if (!this.estimators.has(normalizedName)) {
            throw new Error(`Estimator '${name}' not available`);
        }
        
        this.activeEstimator = normalizedName;
    }
    
    /**
     * Get active estimator name
     * @returns {string} Active estimator name
     */
    getActiveEstimator() {
        return this.activeEstimator;
    }
    
    /**
     * Get available estimators
     * @returns {Array<string>} List of available estimator names
     */
    getAvailableEstimators() {
        return Array.from(this.estimators.keys());
    }
    
    /**
     * Check if estimator is registered
     * @param {string} name - Estimator name
     * @returns {boolean} True if estimator is registered
     */
    hasEstimator(name) {
        return this.estimators.has(name.toLowerCase());
    }
    
    /**
     * Get estimator class
     * @param {string} name - Estimator name
     * @returns {class} Estimator class
     * @throws {Error} If estimator not registered
     */
    getEstimatorClass(name) {
        const normalizedName = name.toLowerCase();
        
        if (!this.estimators.has(normalizedName)) {
            throw new Error(`Estimator '${name}' not registered. Available: ${Array.from(this.estimators.keys()).join(', ')}`);
        }
        
        return this.estimators.get(normalizedName);
    }
    
    /**
     * Compare multiple estimators
     * @param {Array<string>} estimatorNames - Names of estimators to compare
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     * @param {Date} dateTime - Time for estimation
     * @returns {Promise<Array>} Comparison results
     */
    async compareEstimators(estimatorNames, tleLine1, tleLine2, dateTime) {
        if (!Array.isArray(estimatorNames) || estimatorNames.length === 0) {
            throw new Error('At least one estimator is required for comparison');
        }

        const results = [];
        
        for (const name of estimatorNames) {
            try {
                const estimator = this.createEstimator(name, tleLine1, tleLine2);
                const result = await estimator.estimatePosition(dateTime);
                
                results.push({
                    estimator: name,
                    result: result,
                    metadata: estimator.getMetadata(),
                    error: null
                });
            } catch (error) {
                results.push({
                    estimator: name,
                    result: null,
                    metadata: null,
                    error: error.message
                });
            }
        }
        
        this.comparisonResults = results;
        return results;
    }
    
    /**
     * Get last comparison results
     * @returns {Array} Last comparison results
     */
    getComparisonResults() {
        return this.comparisonResults;
    }
    
    /**
     * Clear comparison results
     */
    clearComparisonResults() {
        this.comparisonResults = [];
    }
    
    /**
     * Get estimator metadata
     * @param {string} name - Estimator name
     * @returns {Object} Estimator metadata
     */
    getEstimatorMetadata(name) {
        try {
            const estimator = this.createEstimator(name, '', '');
            return estimator.getMetadata();
        } catch (error) {
            return null;
        }
    }
    
    /**
     * Get all estimator metadata
     * @returns {Object} Map of estimator names to metadata
     */
    getAllEstimatorMetadata() {
        const metadata = {};
        
        for (const name of this.getAvailableEstimators()) {
            metadata[name] = this.getEstimatorMetadata(name);
        }
        
        return metadata;
    }
}

// Create global instance
export const estimatorManager = new EstimatorManager();
