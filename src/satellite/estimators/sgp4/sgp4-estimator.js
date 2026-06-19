/**
 * SGP4 Estimator
 * Implements satellite position estimation using SGP4 propagation
 * 
 * Current implementation using satellite.js library
 * Accuracy: ±1-5 km
 * Speed: 2-5 ms
 */

import { BaseEstimator, EstimationResult } from '../base-estimator.js';
import * as satellite from 'satellite.js';

export class SGP4Estimator extends BaseEstimator {
    /**
     * Constructor
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     */
    constructor(tleLine1, tleLine2) {
        super('SGP4', tleLine1, tleLine2);
        
        // Initialize satrec (satellite record)
        this.satrec = null;
        this.initializeSatrec();
        
        // Update metadata
        this.metadata = {
            algorithm: 'SGP4',
            accuracy_km: 5,
            velocity_available: false,  // Numerical differentiation only
            uncertainty_available: false,
            backend_required: false,
            description: 'Standard SGP4 propagation (current implementation)'
        };
    }
    
    /**
     * Initialize satellite record from TLE
     * @private
     */
    initializeSatrec() {
        try {
            this.satrec = satellite.twoline2satrec(this.tle1, this.tle2);
            if (!this.satrec || this.satrec.error) {
                throw new Error(`TLE parsing error: ${this.satrec?.error || 'Unknown error'}`);
            }
        } catch (error) {
            throw new Error(`Failed to initialize SGP4: ${error.message}`);
        }
    }
    
    /**
     * Estimate satellite position at given time
     * @param {Date} dateTime - Time for estimation
     * @returns {Promise<EstimationResult>} Position estimation result
     */
    async estimatePosition(dateTime) {
        const startTime = performance.now();
        
        try {
            if (!this.satrec) {
                throw new Error('Satellite record not initialized');
            }
            
            // Propagate using SGP4
            const eci = satellite.propagate(this.satrec, dateTime);
            
            if (!eci.position) {
                throw new Error('SGP4 propagation failed - no position returned');
            }
            
            // Convert ECI to geodetic coordinates
            const gmst = satellite.gstime(dateTime);
            const geo = satellite.eciToGeodetic(eci.position, gmst);
            
            // Convert to degrees and km
            const position = [
                this.radiansToDegrees(geo.latitude),
                this.radiansToDegrees(geo.longitude),
                geo.height  // Already in km
            ];
            
            const computationTime = performance.now() - startTime;
            
            return new EstimationResult(position, null, null, {
                algorithm: 'SGP4',
                computation_time_ms: computationTime
            });
        } catch (error) {
            throw new Error(`SGP4 estimation failed: ${error.message}`);
        }
    }
    
    /**
     * Validate TLE data
     * @returns {boolean} True if TLE is valid
     */
    validateTLE() {
        try {
            if (!this.satrec) {
                return false;
            }
            
            // Check for TLE format
            if (!this.tle1 || !this.tle2) {
                return false;
            }
            
            // Check TLE line lengths
            if (this.tle1.length !== 69 || this.tle2.length !== 69) {
                return false;
            }
            
            // Check for error in satrec
            if (this.satrec.error) {
                return false;
            }
            
            return true;
        } catch (error) {
            return false;
        }
    }
    
    /**
     * Get satellite record
     * @returns {Object} Satellite record object
     */
    getSatrec() {
        return this.satrec;
    }
    
    /**
     * Convert radians to degrees
     * @private
     * @param {number} radians - Angle in radians
     * @returns {number} Angle in degrees
     */
    radiansToDegrees(radians) {
        return (radians * 180) / Math.PI;
    }
    
    /**
     * Get propagation error if any
     * @returns {number|null} Error code or null if no error
     */
    getError() {
        return this.satrec?.error || null;
    }
}
