/**
 * Skyfield Estimator
 * Implements satellite position estimation using Skyfield library
 * 
 * Requires Python backend service for calculations
 * Accuracy: ±1-3 km
 * Speed: 50-200 ms (includes network latency)
 */

import { BaseEstimator, EstimationResult } from '../base-estimator.js';

export class SkyfieldEstimator extends BaseEstimator {
    /**
     * Constructor
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     * @param {Object} options - Configuration options
     */
    constructor(tleLine1, tleLine2, options = {}) {
        super('Skyfield', tleLine1, tleLine2);
        
        this.options = {
            backendUrl: '/api/satellite/estimate/skyfield',
            timeout: 5000,
            maxRetries: 0,
            retryDelay: 0,
            ...options
        };
        this.backendUrl = this.options.backendUrl;
        this.timeout = this.options.timeout;
        this.isAvailable = false;
        
        // Update metadata
        this.metadata = {
            algorithm: 'Skyfield',
            accuracy_km: 3,
            velocity_available: true,
            uncertainty_available: true,
            backend_required: true,
            description: 'Skyfield + Astropy (improved TLE handling, analytical velocity)'
        };
        
        // Check backend availability
        this.checkAvailability();
    }
    
    /**
     * Check if Skyfield backend is available
     * @private
     */
    async checkAvailability() {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const response = await fetch(`${this.backendUrl}/health`, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            this.isAvailable = response.ok;
        } catch (error) {
            console.warn('Skyfield backend unavailable:', error.message);
            this.isAvailable = false;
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
            if (!this.isAvailable) {
                // Try to check availability again
                await this.checkAvailability();
                if (!this.isAvailable) {
                    throw new Error('Skyfield backend not available');
                }
            }
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const response = await fetch(this.backendUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    time: dateTime.toISOString()
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`Backend error: ${response.statusText}`);
            }
            
            const data = await response.json();
            const computationTime = performance.now() - startTime;
            
            // Validate response structure
            if (!data.position || !data.velocity || !data.uncertainty) {
                throw new Error('Invalid response structure from backend');
            }
            
            return new EstimationResult(
                [data.position.latitude, data.position.longitude, data.position.altitude],
                [data.velocity.vx, data.velocity.vy, data.velocity.vz],
                {
                    position_km: data.uncertainty.position_km,
                    velocity_km_s: data.uncertainty.velocity_km_s,
                    confidence_level: data.uncertainty.confidence_level || 0.95
                },
                {
                    algorithm: 'Skyfield',
                    computation_time_ms: computationTime
                }
            );
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error(`Skyfield estimation timeout (${this.timeout}ms)`);
            }
            throw new Error(`Skyfield estimation failed: ${error.message}`);
        }
    }
    
    /**
     * Validate TLE data
     * @returns {boolean} True if TLE is valid
     */
    validateTLE() {
        try {
            if (!this.tle1 || !this.tle2) {
                return false;
            }
            
            // Check TLE line lengths
            if (this.tle1.length !== 69 || this.tle2.length !== 69) {
                return false;
            }
            
            // Check TLE format (basic validation)
            if (!this.tle1.startsWith('1 ') || !this.tle2.startsWith('2 ')) {
                return false;
            }
            
            return true;
        } catch (error) {
            return false;
        }
    }
    
    /**
     * Check if backend is available
     * @returns {boolean} True if backend is available
     */
    isBackendAvailable() {
        return this.isAvailable;
    }
    
    /**
     * Set backend URL
     * @param {string} url - Backend URL
     */
    setBackendUrl(url) {
        this.backendUrl = url;
        this.checkAvailability();
    }
    
    /**
     * Get backend URL
     * @returns {string} Backend URL
     */
    getBackendUrl() {
        return this.backendUrl;
    }
}
