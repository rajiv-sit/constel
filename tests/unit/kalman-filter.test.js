/**
 * Unit Tests for Base Kalman Filter
 */

import { KalmanFilter } from '../../src/satellite/estimators/kalman/kalman-filter.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

describe('KalmanFilter', () => {
    let filter;
    let propagator;
    let initialState;
    let initialCovariance;

    beforeEach(() => {
        propagator = new MockPropagator();
        initialState = new Vector([0, 0, 0, 7.5, 0, 0]);
        initialCovariance = Matrix.identity(6).scale(25);
        filter = new KalmanFilter(initialState, initialCovariance, propagator);
    });

    describe('Initialization', () => {
        test('should initialize with state and covariance', () => {
            expect(filter.getState()).toBeDefined();
            expect(filter.getCovariance()).toBeDefined();
        });

        test('should initialize process noise', () => {
            expect(filter.processNoise).toBeDefined();
            expect(filter.processNoise.rows).toBe(6);
            expect(filter.processNoise.cols).toBe(6);
        });

        test('should initialize measurement noise', () => {
            expect(filter.measurementNoise).toBeDefined();
        });

        test('should initialize history', () => {
            expect(filter.history).toEqual([]);
            expect(filter.measurementHistory).toEqual([]);
        });

        test('should clone initial state', () => {
            const state = filter.getState();
            expect(state).not.toBe(initialState);
            expect(state.data).toEqual(initialState.data);
        });
    });

    describe('Time Update', () => {
        test('should propagate state forward', () => {
            const stateBefore = filter.getState();
            filter.timeUpdate(1.0);
            const stateAfter = filter.getState();
            
            expect(stateAfter.data[0]).toBeCloseTo(7.5, 5);
            expect(stateAfter).not.toEqual(stateBefore);
        });

        test('should increase covariance uncertainty', () => {
            const covBefore = filter.getCovariance().get(0, 0);
            filter.timeUpdate(1.0);
            const covAfter = filter.getCovariance().get(0, 0);
            
            expect(covAfter).toBeGreaterThan(covBefore);
        });

        test('should add to history', () => {
            expect(filter.history.length).toBe(0);
            filter.timeUpdate(1.0);
            expect(filter.history.length).toBe(1);
            expect(filter.history[0].type).toBe('time_update');
        });

        test('should handle multiple time updates', () => {
            filter.timeUpdate(0.5);
            filter.timeUpdate(0.5);
            
            expect(filter.history.length).toBe(2);
        });

        test('should maintain state dimension', () => {
            filter.timeUpdate(1.0);
            const state = filter.getState();
            expect(state.length).toBe(6);
        });
    });

    describe('Measurement Update', () => {
        test('should reduce position uncertainty', () => {
            filter.timeUpdate(1.0);
            const covBefore = filter.getCovariance().get(0, 0);
            
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const covAfter = filter.getCovariance().get(0, 0);
            expect(covAfter).toBeLessThan(covBefore);
        });

        test('should update state with measurement', () => {
            filter.timeUpdate(1.0);
            const stateBefore = filter.getState();
            
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const stateAfter = filter.getState();
            expect(stateAfter).not.toEqual(stateBefore);
        });

        test('should add to measurement history', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            expect(filter.measurementHistory.length).toBe(1);
            expect(filter.measurementHistory[0].type).toBe('range');
        });

        test('should compute innovation', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            expect(filter.measurementHistory[0].innovation).toBeDefined();
        });

        test('should increment update count', () => {
            expect(filter.updateCount).toBe(0);
            
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            expect(filter.updateCount).toBe(1);
        });

        test('should handle GPS measurement', () => {
            const measurement = new Vector([100, 200, 300]);
            filter.measurementUpdate(measurement, 'gps');
            
            expect(filter.measurementHistory.length).toBe(1);
            expect(filter.measurementHistory[0].type).toBe('gps');
        });

        test('should handle range-rate measurement', () => {
            const measurement = new Vector([5.0]);
            filter.measurementUpdate(measurement, 'range-rate');
            
            expect(filter.measurementHistory.length).toBe(1);
            expect(filter.measurementHistory[0].type).toBe('range-rate');
        });
    });

    describe('Uncertainty Computation', () => {
        test('should compute position uncertainty', () => {
            const uncertainty = filter.getUncertainty();
            expect(uncertainty.position_km).toBeGreaterThan(0);
        });

        test('should compute velocity uncertainty', () => {
            const uncertainty = filter.getUncertainty();
            expect(uncertainty.velocity_km_s).toBeGreaterThan(0);
        });

        test('should compute covariance trace', () => {
            const uncertainty = filter.getUncertainty();
            expect(uncertainty.covariance_trace).toBeGreaterThan(0);
        });

        test('should decrease uncertainty with measurements', () => {
            const uncBefore = filter.getUncertainty().position_km;
            
            filter.timeUpdate(1.0);
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const uncAfter = filter.getUncertainty().position_km;
            expect(uncAfter).toBeLessThan(uncBefore);
        });
    });

    describe('History Tracking', () => {
        test('should track filter history', () => {
            filter.timeUpdate(1.0);
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const history = filter.getHistory();
            expect(history.length).toBe(2);
        });

        test('should track measurement history', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const measHistory = filter.getMeasurementHistory();
            expect(measHistory.length).toBe(1);
        });

        test('should track innovation history', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const innovHistory = filter.getInnovationHistory();
            expect(innovHistory.length).toBe(1);
            expect(innovHistory[0]).toBeGreaterThan(0);
        });
    });

    describe('Statistics', () => {
        test('should compute filter statistics', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const stats = filter.getStatistics();
            expect(stats.updateCount).toBe(1);
            expect(stats.measurementCount).toBe(1);
            expect(stats.meanInnovation).toBeGreaterThan(0);
        });

        test('should compute max and min innovation', () => {
            const measurement1 = new Vector([100]);
            const measurement2 = new Vector([110]);
            
            filter.measurementUpdate(measurement1, 'range');
            filter.measurementUpdate(measurement2, 'range');
            
            const stats = filter.getStatistics();
            expect(stats.maxInnovation).toBeGreaterThanOrEqual(stats.minInnovation);
        });

        test('should compute standard deviation', () => {
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const stats = filter.getStatistics();
            expect(stats.stdDevInnovation).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Reset', () => {
        test('should reset filter state', () => {
            filter.timeUpdate(1.0);
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            const newState = new Vector([0, 0, 0, 7.5, 0, 0]);
            const newCov = Matrix.identity(6).scale(25);
            filter.reset(newState, newCov);
            
            expect(filter.history.length).toBe(0);
            expect(filter.measurementHistory.length).toBe(0);
            expect(filter.updateCount).toBe(0);
        });

        test('should reset to new state', () => {
            const newState = new Vector([100, 200, 300, 1, 2, 3]);
            const newCov = Matrix.identity(6).scale(10);
            filter.reset(newState, newCov);
            
            const state = filter.getState();
            expect(state.data[0]).toBe(100);
            expect(state.data[1]).toBe(200);
        });
    });

    describe('Noise Configuration', () => {
        test('should set process noise', () => {
            const Q = Matrix.identity(6).scale(0.01);
            filter.setProcessNoise(Q);
            
            expect(filter.processNoise.get(0, 0)).toBe(0.01);
        });

        test('should set measurement noise', () => {
            const R = new Matrix(1, 1, [0.5]);
            filter.setMeasurementNoise(R);
            
            expect(filter.measurementNoise.get(0, 0)).toBe(0.5);
        });
    });

    describe('Filter Health', () => {
        test('should report filter health', () => {
            const health = filter.getHealth();
            
            expect(health.isHealthy).toBeDefined();
            expect(health.traceOfCovariance).toBeGreaterThan(0);
            expect(health.updateCount).toBe(0);
        });

        test('should detect unhealthy filter', () => {
            // Create filter with very large covariance
            const largeCov = Matrix.identity(6).scale(10000);
            const unhealthyFilter = new KalmanFilter(initialState, largeCov, propagator);
            
            const health = unhealthyFilter.getHealth();
            expect(health.isHealthy).toBe(false);
        });
    });

    describe('Integration Test', () => {
        test('should perform complete filter cycle', () => {
            // Time update
            filter.timeUpdate(1.0);
            
            // Measurement update
            const measurement = new Vector([100]);
            filter.measurementUpdate(measurement, 'range');
            
            // Check results
            const state = filter.getState();
            const cov = filter.getCovariance();
            const stats = filter.getStatistics();
            
            expect(state.length).toBe(6);
            expect(cov.rows).toBe(6);
            expect(stats.updateCount).toBe(1);
        });

        test('should improve estimate with multiple measurements', () => {
            const uncBefore = filter.getUncertainty().position_km;
            
            for (let i = 0; i < 5; i++) {
                filter.timeUpdate(1.0);
                const measurement = new Vector([100 + i]);
                filter.measurementUpdate(measurement, 'range');
            }
            
            const uncAfter = filter.getUncertainty().position_km;
            expect(uncAfter).toBeLessThan(uncBefore);
        });
    });
});
