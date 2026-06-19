/**
 * Enhanced Satellite Class with Multi-Algorithm Support
 * Integrates with EstimatorManager for algorithm selection
 */

import { estimatorManager } from '../core/estimator-manager.js';
import { SGP4Estimator } from './estimators/sgp4/sgp4-estimator.js';
import { SkyfieldEstimator } from './estimators/skyfield/skyfield-estimator.js';

/**
 * Enhanced Satellite class with estimator support
 * Extends the original Satellite class with multi-algorithm capabilities
 */
export class SatelliteWithEstimators {
    /**
     * Constructor
     * @param {string} name - Satellite name
     * @param {string} tle1 - First line of TLE
     * @param {string} tle2 - Second line of TLE
     * @param {Object} options - Configuration options
     */
    constructor(name, tle1, tle2, options = {}) {
        this.name = name;
        this.tle1 = tle1;
        this.tle2 = tle2;
        
        // Initialize estimator
        this.activeEstimatorName = options.estimator || estimatorManager.getActiveEstimator();
        this.estimator = this.createEstimator(this.activeEstimatorName);
        if (!estimatorManager.hasEstimator(this.activeEstimatorName)) {
            this.activeEstimatorName = 'sgp4';
        }
        
        // Store last estimation result
        this.lastEstimationResult = null;
        this.estimationHistory = [];
        
        // Cesium entity
        this.entity = null;
        this.customOrbit = [];
        
        // Options
        this.enableComparison = options.enableComparison || false;
        this.comparisonResults = null;
    }
    
    /**
     * Create estimator instance
     * @private
     * @param {string} estimatorName - Name of estimator to create
     * @returns {Object} Estimator instance
     */
    createEstimator(estimatorName) {
        try {
            return estimatorManager.createEstimator(estimatorName, this.tle1, this.tle2);
        } catch (error) {
            console.warn(`Failed to create ${estimatorName} estimator, falling back to SGP4:`, error);
            return new SGP4Estimator(this.tle1, this.tle2);
        }
    }
    
    /**
     * Switch to different estimator
     * @param {string} estimatorName - Name of estimator to switch to
     * @throws {Error} If estimator not available
     */
    switchEstimator(estimatorName) {
        try {
            this.estimator = this.createEstimator(estimatorName);
            this.activeEstimatorName = estimatorManager.hasEstimator(estimatorName) ? estimatorName : 'sgp4';
            console.log(`Switched to ${this.activeEstimatorName} estimator`);
        } catch (error) {
            console.error(`Failed to switch to ${estimatorName}:`, error);
            throw error;
        }
    }
    
    /**
     * Get active estimator name
     * @returns {string} Active estimator name
     */
    getActiveEstimator() {
        return this.activeEstimatorName;
    }
    
    /**
     * Get estimator metadata
     * @returns {Object} Estimator metadata
     */
    getEstimatorMetadata() {
        return this.estimator.getMetadata();
    }
    
    /**
     * Update position using current estimator
     * @param {Date} currentDate - Current date/time
     * @returns {Promise<Object>} Estimation result
     */
    async updatePositionAsync(currentDate) {
        try {
            const result = await this.estimator.estimatePosition(currentDate);
            this.lastEstimationResult = result;
            
            // Store in history
            this.estimationHistory.push({
                timestamp: new Date(),
                estimator: this.activeEstimatorName,
                result: result
            });
            
            // Keep history limited to last 100 entries
            if (this.estimationHistory.length > 100) {
                this.estimationHistory.shift();
            }
            
            return result;
        } catch (error) {
            console.error(`Position estimation failed for ${this.name}:`, error);
            throw error;
        }
    }
    
    /**
     * Compare multiple estimators
     * @param {Array<string>} estimatorNames - Names of estimators to compare
     * @param {Date} dateTime - Time for estimation
     * @returns {Promise<Array>} Comparison results
     */
    async compareEstimators(estimatorNames, dateTime) {
        try {
            const results = await estimatorManager.compareEstimators(
                estimatorNames,
                this.tle1,
                this.tle2,
                dateTime
            );
            
            this.comparisonResults = {
                timestamp: new Date(),
                dateTime: dateTime,
                results: results
            };
            
            return results;
        } catch (error) {
            console.error(`Comparison failed for ${this.name}:`, error);
            throw error;
        }
    }
    
    /**
     * Get last estimation result
     * @returns {Object|null} Last estimation result or null
     */
    getLastEstimationResult() {
        return this.lastEstimationResult;
    }
    
    /**
     * Get estimation history
     * @returns {Array} Estimation history
     */
    getEstimationHistory() {
        return this.estimationHistory;
    }
    
    /**
     * Get comparison results
     * @returns {Object|null} Last comparison results or null
     */
    getComparisonResults() {
        return this.comparisonResults;
    }
    
    /**
     * Clear estimation history
     */
    clearHistory() {
        this.estimationHistory = [];
    }
    
    /**
     * Validate TLE
     * @returns {boolean} True if TLE is valid
     */
    validateTLE() {
        return this.estimator.validateTLE();
    }
}

/**
 * Factory function to create satellite with estimators
 * @param {string} name - Satellite name
 * @param {string} tle1 - First line of TLE
 * @param {string} tle2 - Second line of TLE
 * @param {Object} options - Configuration options
 * @returns {SatelliteWithEstimators} Enhanced satellite instance
 */
export function createSatelliteWithEstimators(name, tle1, tle2, options = {}) {
    return new SatelliteWithEstimators(name, tle1, tle2, options);
}

/**
 * Initialize estimators in manager
 * Should be called once at application startup
 */
export function initializeEstimators() {
    // Register SGP4 estimator
    estimatorManager.registerEstimator('sgp4', SGP4Estimator);
    
    // Register Skyfield estimator
    estimatorManager.registerEstimator('skyfield', SkyfieldEstimator);
    
    // Set default estimator
    estimatorManager.setActiveEstimator('sgp4');
    
    console.log('Estimators initialized:', estimatorManager.getAvailableEstimators());
}
