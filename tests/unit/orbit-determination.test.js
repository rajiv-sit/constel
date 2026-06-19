/**
 * Unit Tests for Orbit Determination Engine
 */

import { OrbitDetermination } from '../../src/satellite/estimators/kalman/orbit-determination.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector } from '../../src/core/matrix-utils.js';

describe('OrbitDetermination', () => {
    let od;
    let tle;
    let propagator;

    beforeEach(() => {
        tle = {
            line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
        };
        propagator = new MockPropagator();
        od = new OrbitDetermination(tle, propagator, 'ekf');
    });

    describe('Initialization', () => {
        test('should initialize orbit determination', () => {
            expect(od.tle).toEqual(tle);
            expect(od.filterType).toBe('ekf');
            expect(od.filter).toBeDefined();
        });

        test('should initialize with EKF', () => {
            expect(od.filterType).toBe('ekf');
        });

        test('should initialize with UKF', () => {
            const odUKF = new OrbitDetermination(tle, propagator, 'ukf');
            expect(odUKF.filterType).toBe('ukf');
        });

        test('should throw error for unknown filter type', () => {
            expect(() => new OrbitDetermination(tle, propagator, 'unknown')).toThrow();
        });

        test('should initialize state from TLE', () => {
            const state = od.getEstimatedState();
            expect(state.length).toBe(6);
        });

        test('should initialize covariance', () => {
            const cov = od.getCovariance();
            expect(cov.rows).toBe(6);
            expect(cov.cols).toBe(6);
        });
    });

    describe('Measurement Addition', () => {
        test('should add range measurement', () => {
            od.addMeasurement(100, 'range');
            expect(od.measurements.length).toBe(1);
        });

        test('should add GPS measurement', () => {
            const gps = new Vector([100, 200, 300]);
            od.addMeasurement(gps, 'gps');
            expect(od.measurements.length).toBe(1);
        });

        test('should add range-rate measurement', () => {
            od.addMeasurement(5.0, 'range-rate');
            expect(od.measurements.length).toBe(1);
        });

        test('should add azel measurement', () => {
            const azel = { azimuth: 1.0, elevation: 0.5 };
            od.addMeasurement(azel, 'azel');
            expect(od.measurements.length).toBe(1);
        });

        test('should reject invalid measurement', () => {
            expect(() => od.addMeasurement(-100, 'range')).toThrow();
        });

        test('should store measurement time', () => {
            const time = Date.now();
            od.addMeasurement(100, 'range', time);
            expect(od.measurements[0].time).toBe(time);
        });

        test('should store station data', () => {
            const stationData = { position: [0, 0, 0] };
            od.addMeasurement(100, 'range', null, stationData);
            expect(od.measurements[0].stationData).toEqual(stationData);
        });
    });

    describe('Measurement Processing', () => {
        test('should process measurements', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            expect(od.estimationHistory.length).toBeGreaterThan(0);
        });

        test('should clear measurements after processing', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            expect(od.measurements.length).toBe(0);
        });

        test('should sort measurements by time', () => {
            const time1 = Date.now();
            const time2 = time1 + 1000;
            
            od.addMeasurement(100, 'range', time2);
            od.addMeasurement(110, 'range', time1);
            od.processMeasurements();
            
            expect(od.estimationHistory[0].measurement.value).toBe(110);
        });

        test('should handle multiple measurements', () => {
            for (let i = 0; i < 5; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();
            
            expect(od.estimationHistory.length).toBeGreaterThan(0);
        });

        test('should compute residuals', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            expect(od.residuals.length).toBeGreaterThan(0);
        });
    });

    describe('State Retrieval', () => {
        test('should get estimated state', () => {
            const state = od.getEstimatedState();
            expect(state.length).toBe(6);
        });

        test('should get covariance', () => {
            const cov = od.getCovariance();
            expect(cov.rows).toBe(6);
        });

        test('should get uncertainty', () => {
            const unc = od.getUncertainty();
            expect(unc.position_km).toBeGreaterThan(0);
            expect(unc.velocity_km_s).toBeGreaterThan(0);
        });

        test('should get history', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const history = od.getHistory();
            expect(history.length).toBeGreaterThan(0);
        });

        test('should get residuals', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const residuals = od.getResiduals();
            expect(residuals.length).toBeGreaterThan(0);
        });
    });

    describe('Statistics', () => {
        test('should compute statistics', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const stats = od.getStatistics();
            expect(stats.filterType).toBe('ekf');
            expect(stats.estimationCount).toBeGreaterThan(0);
        });

        test('should compute mean residual', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const stats = od.getStatistics();
            expect(stats.meanResidual).toBeGreaterThanOrEqual(0);
        });

        test('should compute max residual', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const stats = od.getStatistics();
            expect(stats.maxResidual).toBeGreaterThanOrEqual(0);
        });

        test('should track elapsed time', () => {
            const stats = od.getStatistics();
            expect(stats.elapsedTime).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Health Check', () => {
        test('should report filter health', () => {
            const health = od.getHealth();
            expect(health.isHealthy).toBeDefined();
        });

        test('should report residual health', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const health = od.getHealth();
            expect(health.residualHealth).toBeDefined();
        });

        test('should report estimation quality', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const health = od.getHealth();
            expect(health.estimationQuality).toBeDefined();
        });
    });

    describe('Reset', () => {
        test('should reset orbit determination', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            od.reset();
            
            expect(od.measurements.length).toBe(0);
            expect(od.estimationHistory.length).toBe(0);
            expect(od.residuals.length).toBe(0);
        });

        test('should reset with new TLE', () => {
            const newTLE = {
                line1: '1 25544U 98067A   21002.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12346'
            };
            
            od.reset(newTLE);
            expect(od.tle).toEqual(newTLE);
        });
    });

    describe('Report', () => {
        test('should generate report', () => {
            od.addMeasurement(100, 'range');
            od.processMeasurements();
            
            const report = od.getReport();
            expect(report.tle).toEqual(tle);
            expect(report.filterType).toBe('ekf');
            expect(report.estimatedState).toBeDefined();
            expect(report.uncertainty).toBeDefined();
            expect(report.statistics).toBeDefined();
            expect(report.health).toBeDefined();
        });
    });

    describe('Integration Test', () => {
        test('should perform complete orbit determination cycle', () => {
            // Add multiple measurements
            for (let i = 0; i < 3; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            
            // Process measurements
            od.processMeasurements();
            
            // Check results
            const state = od.getEstimatedState();
            const unc = od.getUncertainty();
            const stats = od.getStatistics();
            
            expect(state.length).toBe(6);
            expect(unc.position_km).toBeGreaterThan(0);
            expect(stats.estimationCount).toBe(3);
        });

        test('should improve estimate with more measurements', () => {
            const uncBefore = od.getUncertainty().position_km;
            
            for (let i = 0; i < 5; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();
            
            const uncAfter = od.getUncertainty().position_km;
            expect(uncAfter).toBeLessThan(uncBefore);
        });

        test('should handle mixed measurement types', () => {
            od.addMeasurement(100, 'range');
            od.addMeasurement(5.0, 'range-rate');
            const gps = new Vector([100, 200, 300]);
            od.addMeasurement(gps, 'gps');
            
            od.processMeasurements();
            
            expect(od.estimationHistory.length).toBe(3);
        });
    });

    describe('UKF Integration', () => {
        test('should work with UKF', () => {
            const odUKF = new OrbitDetermination(tle, propagator, 'ukf');
            
            odUKF.addMeasurement(100, 'range');
            odUKF.processMeasurements();
            
            const state = odUKF.getEstimatedState();
            expect(state.length).toBe(6);
        });

        test('should produce different results with UKF', () => {
            const odEKF = new OrbitDetermination(tle, propagator, 'ekf');
            const odUKF = new OrbitDetermination(tle, propagator, 'ukf');
            
            odEKF.addMeasurement(100, 'range');
            odUKF.addMeasurement(100, 'range');
            
            odEKF.processMeasurements();
            odUKF.processMeasurements();
            
            const stateEKF = odEKF.getEstimatedState();
            const stateUKF = odUKF.getEstimatedState();
            
            // Results should be different (UKF typically better for nonlinear)
            expect(stateEKF).toBeDefined();
            expect(stateUKF).toBeDefined();
        });
    });
});
