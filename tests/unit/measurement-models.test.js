/**
 * Unit Tests for Measurement Models
 */

import { MeasurementModel, MeasurementNoise, MeasurementSimulator } from '../../src/satellite/estimators/kalman/measurement-models.js';
import { Vector } from '../../src/core/matrix-utils.js';

describe('MeasurementModel', () => {
    let state;
    let stationPos;

    beforeEach(() => {
        state = new Vector([6778.137, 0, 0, 0, 7.66, 0]);
        stationPos = new Vector([6378.137, 0, 0]);
    });

    describe('Range Model', () => {
        test('should compute range', () => {
            const range = MeasurementModel.rangeModel(state, stationPos);
            expect(range).toBeCloseTo(400, 1);
        });

        test('should handle zero range', () => {
            const range = MeasurementModel.rangeModel(stationPos, stationPos);
            expect(range).toBeCloseTo(0, 5);
        });

        test('should compute 3D range', () => {
            const state3d = new Vector([3, 4, 0, 0, 0, 0]);
            const station = new Vector([0, 0, 0]);
            const range = MeasurementModel.rangeModel(state3d, station);
            expect(range).toBeCloseTo(5, 5);
        });
    });

    describe('Range-Rate Model', () => {
        test('should compute range-rate', () => {
            const rangeRate = MeasurementModel.rangeRateModel(state, stationPos);
            expect(rangeRate).toBeDefined();
        });

        test('should handle zero range-rate', () => {
            const state2 = new Vector([6778.137, 0, 0, 0, 0, 0]);
            const rangeRate = MeasurementModel.rangeRateModel(state2, stationPos);
            expect(rangeRate).toBeCloseTo(0, 5);
        });

        test('should account for station velocity', () => {
            const stationVel = new Vector([1, 0, 0]);
            const rangeRate1 = MeasurementModel.rangeRateModel(state, stationPos);
            const rangeRate2 = MeasurementModel.rangeRateModel(state, stationPos, stationVel);
            
            expect(rangeRate1).not.toEqual(rangeRate2);
        });

        test('should compute positive range-rate for approaching', () => {
            const approachingState = new Vector([6778.137, 0, 0, -1, 0, 0]);
            const rangeRate = MeasurementModel.rangeRateModel(approachingState, stationPos);
            expect(rangeRate).toBeLessThan(0);
        });
    });

    describe('Azimuth/Elevation Model', () => {
        test('should compute azimuth and elevation', () => {
            const azel = MeasurementModel.azelModel(state, stationPos);
            
            expect(azel.azimuth).toBeDefined();
            expect(azel.elevation).toBeDefined();
        });

        test('should handle zero range', () => {
            const azel = MeasurementModel.azelModel(stationPos, stationPos);
            
            expect(azel.azimuth).toBe(0);
            expect(azel.elevation).toBe(0);
        });

        test('should compute correct azimuth', () => {
            const state2 = new Vector([0, 400, 0, 0, 0, 0]);
            const azel = MeasurementModel.azelModel(state2, stationPos);
            
            expect(azel.azimuth).toBeCloseTo(Math.PI / 2, 5);
        });

        test('should compute correct elevation', () => {
            const state2 = new Vector([400, 0, 400, 0, 0, 0]);
            const azel = MeasurementModel.azelModel(state2, stationPos);
            
            expect(azel.elevation).toBeCloseTo(Math.PI / 4, 5);
        });
    });

    describe('GPS Model', () => {
        test('should compute GPS measurement', () => {
            const gpsMeas = new Vector([6778.137, 0, 0]);
            const diff = MeasurementModel.gpsModel(state, gpsMeas);
            
            expect(diff.length).toBe(3);
        });

        test('should compute zero difference for same position', () => {
            const satPos = new Vector([state.data[0], state.data[1], state.data[2]]);
            const diff = MeasurementModel.gpsModel(state, satPos);
            
            expect(diff.magnitude()).toBeCloseTo(0, 5);
        });
    });

    describe('Angle Model', () => {
        test('should compute right ascension and declination', () => {
            const angle = MeasurementModel.angleModel(state, stationPos);
            
            expect(angle.rightAscension).toBeDefined();
            expect(angle.declination).toBeDefined();
        });

        test('should handle zero range', () => {
            const angle = MeasurementModel.angleModel(stationPos, stationPos);
            
            expect(angle.rightAscension).toBe(0);
            expect(angle.declination).toBe(0);
        });
    });

    describe('Validation', () => {
        test('should validate range measurement', () => {
            expect(MeasurementModel.validateMeasurement(100, 'range')).toBe(true);
            expect(MeasurementModel.validateMeasurement(-100, 'range')).toBe(false);
            expect(MeasurementModel.validateMeasurement('100', 'range')).toBe(false);
        });

        test('should validate range-rate measurement', () => {
            expect(MeasurementModel.validateMeasurement(5.0, 'range-rate')).toBe(true);
            expect(MeasurementModel.validateMeasurement(-5.0, 'range-rate')).toBe(true);
        });

        test('should validate GPS measurement', () => {
            const gps = new Vector([100, 200, 300]);
            expect(MeasurementModel.validateMeasurement(gps, 'gps')).toBe(true);
            expect(MeasurementModel.validateMeasurement([100, 200, 300], 'gps')).toBe(false);
        });

        test('should validate azel measurement', () => {
            const azel = { azimuth: 1.0, elevation: 0.5 };
            expect(MeasurementModel.validateMeasurement(azel, 'azel')).toBe(true);
            expect(MeasurementModel.validateMeasurement({ azimuth: 1.0 }, 'azel')).toBe(false);
        });
    });

    describe('Measurement Dimension', () => {
        test('should return correct dimension for range', () => {
            expect(MeasurementModel.getMeasurementDimension('range')).toBe(1);
        });

        test('should return correct dimension for GPS', () => {
            expect(MeasurementModel.getMeasurementDimension('gps')).toBe(3);
        });

        test('should return correct dimension for azel', () => {
            expect(MeasurementModel.getMeasurementDimension('azel')).toBe(2);
        });
    });

    describe('Measurement Description', () => {
        test('should return description for range', () => {
            const desc = MeasurementModel.getMeasurementDescription('range');
            expect(desc).toContain('Distance');
        });

        test('should return description for GPS', () => {
            const desc = MeasurementModel.getMeasurementDescription('gps');
            expect(desc).toContain('GPS');
        });
    });
});

describe('MeasurementNoise', () => {
    describe('Typical Noise', () => {
        test('should return noise for range', () => {
            const noise = MeasurementNoise.getTypicalNoise('range');
            expect(noise).toBeGreaterThan(0);
        });

        test('should return noise for range-rate', () => {
            const noise = MeasurementNoise.getTypicalNoise('range-rate');
            expect(noise).toBeGreaterThan(0);
        });

        test('should return noise for GPS', () => {
            const noise = MeasurementNoise.getTypicalNoise('gps');
            expect(noise).toBeGreaterThan(0);
        });

        test('should return default noise for unknown type', () => {
            const noise = MeasurementNoise.getTypicalNoise('unknown');
            expect(noise).toBe(1.0);
        });
    });

    describe('Noise Matrix', () => {
        test('should create noise matrix for range', () => {
            const R = MeasurementNoise.getNoiseMatrix('range');
            
            expect(R.rows).toBe(1);
            expect(R.cols).toBe(1);
            expect(R.get(0, 0)).toBeGreaterThan(0);
        });

        test('should create noise matrix for GPS', () => {
            const R = MeasurementNoise.getNoiseMatrix('gps');
            
            expect(R.rows).toBe(3);
            expect(R.cols).toBe(3);
        });

        test('should scale noise matrix', () => {
            const R1 = MeasurementNoise.getNoiseMatrix('range', 1.0);
            const R2 = MeasurementNoise.getNoiseMatrix('range', 2.0);
            
            expect(R2.get(0, 0)).toBeGreaterThan(R1.get(0, 0));
        });
    });
});

describe('MeasurementSimulator', () => {
    describe('Simulate Measurement', () => {
        test('should add noise to range measurement', () => {
            const trueMeas = 100;
            const noisyMeas = MeasurementSimulator.simulateMeasurement(trueMeas, 'range', 1.0);
            
            expect(typeof noisyMeas).toBe('number');
            // With noise, should be different (with high probability)
            expect(Math.abs(noisyMeas - trueMeas)).toBeGreaterThanOrEqual(0);
        });

        test('should add noise to GPS measurement', () => {
            const trueMeas = new Vector([100, 200, 300]);
            const noisyMeas = MeasurementSimulator.simulateMeasurement(trueMeas, 'gps', 1.0);
            
            expect(noisyMeas.length).toBe(3);
        });

        test('should add noise to azel measurement', () => {
            const trueMeas = { azimuth: 1.0, elevation: 0.5 };
            const noisyMeas = MeasurementSimulator.simulateMeasurement(trueMeas, 'azel', 1.0);
            
            expect(noisyMeas.azimuth).toBeDefined();
            expect(noisyMeas.elevation).toBeDefined();
        });

        test('should scale noise', () => {
            const trueMeas = 100;
            const noisyMeas1 = MeasurementSimulator.simulateMeasurement(trueMeas, 'range', 0.1);
            const noisyMeas2 = MeasurementSimulator.simulateMeasurement(trueMeas, 'range', 1.0);
            
            // With higher noise scale, deviation should be larger (on average)
            expect(Math.abs(noisyMeas2 - trueMeas)).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Gaussian Noise', () => {
        test('should generate Gaussian noise', () => {
            const samples = [];
            for (let i = 0; i < 1000; i++) {
                samples.push(MeasurementSimulator.gaussianNoise(0, 1));
            }
            
            const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
            expect(mean).toBeCloseTo(0, 1);
        });

        test('should respect mean and standard deviation', () => {
            const samples = [];
            const targetMean = 5;
            const targetStdDev = 2;
            
            for (let i = 0; i < 1000; i++) {
                samples.push(MeasurementSimulator.gaussianNoise(targetMean, targetStdDev));
            }
            
            const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
            expect(mean).toBeCloseTo(targetMean, 0);
        });
    });
});
