/**
 * Orekit Estimator
 * Implements satellite position estimation using Orekit library
 * 
 * Requires Java backend service for calculations
 * Accuracy: ±0.5-2 km (professional-grade)
 * Speed: 100-500 ms (includes network latency)
 */

import { BaseEstimator, EstimationResult } from '../base-estimator.js';

export class OrekitEstimator extends BaseEstimator {
    /**
     * Constructor
     * @param {string} tleLine1 - First line of TLE
     * @param {string} tleLine2 - Second line of TLE
     * @param {Object} options - Configuration options
     */
    constructor(tleLine1, tleLine2, options = {}) {
        super('Orekit', tleLine1, tleLine2);
        
        this.options = {
            backendUrl: '/api/satellite/estimate/orekit',
            timeout: 10000,
            ...options
        };
        this.backendUrl = this.options.backendUrl;
        this.timeout = this.options.timeout;
        this.isAvailable = false;
        
        // Update metadata
        this.metadata = {
            algorithm: 'Orekit',
            accuracy_km: 1,
            velocity_available: true,
            uncertainty_available: true,
            backend_required: true,
            description: 'Orekit (professional-grade astrodynamics, full covariance)'
        };
        
        // Check backend availability
        this.checkAvailability();
    }
    
    /**
     * Check if Orekit backend is available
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
            console.warn('Orekit backend unavailable:', error.message);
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
                    throw new Error('Orekit backend not available');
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
                    algorithm: 'Orekit',
                    computation_time_ms: computationTime
                }
            );
        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error(`Orekit estimation timeout (${this.timeout}ms)`);
            }
            throw new Error(`Orekit estimation failed: ${error.message}`);
        }
    }
    
    /**
     * Get access windows (visibility periods)
     * @param {Object} groundStation - Ground station coordinates {lat, lon, alt}
     * @param {Date} startTime - Start time for access calculation
     * @param {Date} endTime - End time for access calculation
     * @returns {Promise<Array>} Access windows
     */
    async getAccessWindows(groundStation, startTime, endTime) {
        try {
            if (!this.isAvailable) {
                await this.checkAvailability();
                if (!this.isAvailable) {
                    throw new Error('Orekit backend not available');
                }
            }
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const response = await fetch(`${this.backendUrl}/access`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    ground_station: groundStation,
                    start_time: startTime.toISOString(),
                    end_time: endTime.toISOString()
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`Backend error: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            throw new Error(`Access calculation failed: ${error.message}`);
        }
    }
    
    /**
     * Get visibility analysis
     * @param {Object} groundStation - Ground station coordinates {lat, lon, alt}
     * @param {Date} startTime - Start time for analysis
     * @param {Date} endTime - End time for analysis
     * @returns {Promise<Object>} Visibility analysis results
     */
    async getVisibilityAnalysis(groundStation, startTime, endTime) {
        try {
            if (!this.isAvailable) {
                await this.checkAvailability();
                if (!this.isAvailable) {
                    throw new Error('Orekit backend not available');
                }
            }
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const response = await fetch(`${this.backendUrl}/visibility`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tle1: this.tle1,
                    tle2: this.tle2,
                    ground_station: groundStation,
                    start_time: startTime.toISOString(),
                    end_time: endTime.toISOString()
                }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`Backend error: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            throw new Error(`Visibility analysis failed: ${error.message}`);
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
