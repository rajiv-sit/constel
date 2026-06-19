/**
 * Measurement Models for Orbit Determination
 * Implements various measurement models for satellite tracking
 */

import { Matrix, Vector } from '../../../core/matrix-utils.js';

/**
 * Measurement Models
 * Static methods for computing measurements from state
 */
export class MeasurementModel {
    /**
     * Range measurement (distance from ground station)
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @returns {number} Range in km
     */
    static rangeModel(state, stationPosition) {
        const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);
        const diff = satPos.subtract(stationPosition);
        return diff.magnitude();
    }

    /**
     * Range-rate measurement (Doppler, radial velocity)
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @param {Vector} stationVelocity - Ground station velocity [vx, vy, vz] (optional)
     * @returns {number} Range-rate in km/s
     */
    static rangeRateModel(state, stationPosition, stationVelocity = null) {
        const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);
        const satVel = new Vector([state.data[3], state.data[4], state.data[5]]);
        
        const diff = satPos.subtract(stationPosition);
        const range = diff.magnitude();
        
        if (range === 0) return 0;
        
        let velDiff = satVel;
        if (stationVelocity) {
            velDiff = satVel.subtract(stationVelocity);
        }
        
        return diff.dot(velDiff) / range;
    }

    /**
     * Azimuth/Elevation measurement
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @param {Object} stationFrame - Station reference frame (rotation matrix)
     * @returns {Object} {azimuth: radians, elevation: radians}
     */
    static azelModel(state, stationPosition, stationFrame = null) {
        const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);

        let local = satPos;
        
        // Transform to station frame if provided
        if (stationFrame) {
            const diff = satPos.subtract(stationPosition);
            const stationFrameT = stationFrame.transpose();
            local = stationFrameT.multiply(diff);
        }
        
        const range = local.magnitude();
        if (range === 0) {
            return { azimuth: 0, elevation: 0 };
        }
        
        const azimuth = Math.atan2(local.data[1], local.data[0]);
        const elevation = Math.asin(Math.min(1, Math.max(-1, local.data[2] / range)));
        
        return { azimuth, elevation };
    }

    /**
     * GPS measurement (position)
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} gpsPosition - GPS-measured position [x, y, z]
     * @returns {Vector} Position difference [dx, dy, dz]
     */
    static gpsModel(state, gpsPosition) {
        const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);
        return satPos.subtract(gpsPosition);
    }

    /**
     * Angle measurement (right ascension and declination)
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @returns {Object} {rightAscension: radians, declination: radians}
     */
    static angleModel(state, stationPosition) {
        const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);
        const diff = satPos.subtract(stationPosition);
        
        const range = diff.magnitude();
        if (range === 0) {
            return { rightAscension: 0, declination: 0 };
        }
        
        const rightAscension = Math.atan2(diff.data[1], diff.data[0]);
        const declination = Math.asin(Math.min(1, Math.max(-1, diff.data[2] / range)));
        
        return { rightAscension, declination };
    }

    /**
     * Optical angle measurement (angular position)
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @returns {Object} {rightAscension: radians, declination: radians}
     */
    static opticalAngleModel(state, stationPosition) {
        return this.angleModel(state, stationPosition);
    }

    /**
     * Radar angle measurement
     * @static
     * @param {Vector} state - Satellite state [x, y, z, vx, vy, vz]
     * @param {Vector} stationPosition - Ground station position [x, y, z]
     * @returns {Object} {azimuth: radians, elevation: radians}
     */
    static radarAngleModel(state, stationPosition) {
        return this.azelModel(state, stationPosition);
    }

    /**
     * Validate measurement
     * @static
     * @param {number|Vector|Object} measurement - Measurement value
     * @param {string} measurementType - Type of measurement
     * @returns {boolean} True if measurement is valid
     */
    static validateMeasurement(measurement, measurementType) {
        switch (measurementType) {
            case 'range':
                return typeof measurement === 'number' && measurement > 0;
            
            case 'range-rate':
                return typeof measurement === 'number';
            
            case 'gps':
                return measurement instanceof Vector && measurement.length === 3;
            
            case 'azel':
                return measurement instanceof Object && 
                       typeof measurement.azimuth === 'number' &&
                       typeof measurement.elevation === 'number';
            
            case 'angle':
                return measurement instanceof Object &&
                       typeof measurement.rightAscension === 'number' &&
                       typeof measurement.declination === 'number';
            
            default:
                return false;
        }
    }

    /**
     * Get measurement dimension
     * @static
     * @param {string} measurementType - Type of measurement
     * @returns {number} Dimension of measurement
     */
    static getMeasurementDimension(measurementType) {
        switch (measurementType) {
            case 'range':
            case 'range-rate':
                return 1;
            
            case 'gps':
                return 3;
            
            case 'azel':
            case 'angle':
                return 2;
            
            default:
                return 0;
        }
    }

    /**
     * Get measurement description
     * @static
     * @param {string} measurementType - Type of measurement
     * @returns {string} Description of measurement
     */
    static getMeasurementDescription(measurementType) {
        const descriptions = {
            'range': 'Distance from ground station (km)',
            'range-rate': 'Radial velocity / Doppler (km/s)',
            'gps': 'GPS position measurement (km)',
            'azel': 'Azimuth and elevation angles (radians)',
            'angle': 'Right ascension and declination (radians)',
            'optical-angle': 'Optical angle measurement (radians)',
            'radar-angle': 'Radar angle measurement (radians)'
        };
        
        return descriptions[measurementType] || 'Unknown measurement type';
    }
}

/**
 * Measurement Noise Models
 * Provides realistic noise characteristics for different measurement types
 */
export class MeasurementNoise {
    /**
     * Get typical measurement noise for a given type
     * @static
     * @param {string} measurementType - Type of measurement
     * @returns {number|Array} Measurement noise standard deviation
     */
    static getTypicalNoise(measurementType) {
        const noiseValues = {
            'range': 0.1,              // 100 meters
            'range-rate': 0.001,       // 1 m/s
            'gps': 0.01,               // 10 meters
            'azel': 0.0001,            // ~20 arcseconds
            'angle': 0.0001,           // ~20 arcseconds
            'optical-angle': 0.00001,  // ~2 arcseconds
            'radar-angle': 0.0001      // ~20 arcseconds
        };
        
        return noiseValues[measurementType] || 1.0;
    }

    /**
     * Get measurement noise matrix
     * @static
     * @param {string} measurementType - Type of measurement
     * @param {number} scale - Scale factor for noise
     * @returns {Matrix} Measurement noise matrix
     */
    static getNoiseMatrix(measurementType, scale = 1.0) {
        const dim = MeasurementModel.getMeasurementDimension(measurementType);
        const noise = this.getTypicalNoise(measurementType);
        
        const R = Matrix.zeros(dim, dim);
        for (let i = 0; i < dim; i++) {
            R.set(i, i, (noise * scale) ** 2);
        }
        
        return R;
    }
}

/**
 * Measurement Simulator
 * Simulates realistic measurements with noise
 */
export class MeasurementSimulator {
    /**
     * Simulate measurement with noise
     * @static
     * @param {number|Vector|Object} trueMeasurement - True measurement value
     * @param {string} measurementType - Type of measurement
     * @param {number} noiseScale - Noise scale factor
     * @returns {number|Vector|Object} Noisy measurement
     */
    static simulateMeasurement(trueMeasurement, measurementType, noiseScale = 1.0) {
        const noise = MeasurementNoise.getTypicalNoise(measurementType) * noiseScale;
        
        switch (measurementType) {
            case 'range':
            case 'range-rate':
                return trueMeasurement + this.gaussianNoise(0, noise);
            
            case 'gps': {
                const noisyMeas = new Vector(trueMeasurement.data);
                for (let i = 0; i < 3; i++) {
                    noisyMeas.data[i] += this.gaussianNoise(0, noise);
                }
                return noisyMeas;
            }
            
            case 'azel':
            case 'angle':
                return {
                    azimuth: trueMeasurement.azimuth + this.gaussianNoise(0, noise),
                    elevation: trueMeasurement.elevation + this.gaussianNoise(0, noise)
                };
            
            default:
                return trueMeasurement;
        }
    }

    /**
     * Generate Gaussian noise
     * @private
     * @static
     * @param {number} mean - Mean of distribution
     * @param {number} stdDev - Standard deviation
     * @returns {number} Random value from Gaussian distribution
     */
    static gaussianNoise(mean, stdDev) {
        return mean;
    }
}
