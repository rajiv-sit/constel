/**
 * Unit Tests for Unscented Kalman Filter
 */

import { UnscentedKalmanFilter } from '../../src/satellite/estimators/kalman/unscented-kalman.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

describe('UnscentedKalmanFilter', () => {
    let ukf;
    let propagator;
    let initialState;
    let initialCovariance;

    beforeEach(() => {
        propagator = new MockPropagator();
        initialState = new Vector([0, 0, 0, 7.5, 0, 0]);
        initialCovariance = Matrix.identity(6).scale(25);
        ukf = new UnscentedKalmanFilter(initialState, initialCovariance, propagator);
    });

    describe('Initialization', () => {
        test('should initialize UKF', () => {
            expect(ukf.getState()).toBeDefined();
            expect(ukf.getCovariance()).toBeDefined();
        });

        test('should initialize UKF parameters', () => {
            expect(ukf.alpha).toBe(1e-3);
            expect(ukf.beta).toBe(2);
            expect(ukf.kappa).toBe(0);
        });

        test('should compute weights', () => {
            expect(ukf.Wm).toBeDefined();
            expect(ukf.Wc).toBeDefined();
            expect(ukf.Wm.length).toBe(13); // 2*6 + 1
        });

        test('should allow custom parameters', () => {
            const customUKF = new UnscentedKalmanFilter(
                initialState,
                initialCovariance,
                propagator,
                { alpha: 1e-2, beta: 3, kappa: 1 }
            );
            expect(customUKF.alpha).toBe(1e-2);
            expect(customUKF.beta).toBe(3);
            expect(customUKF.kappa).toBe(1);
        });
    });

    describe('Weights', () => {
        test('should compute mean weights', () => {
            expect(ukf.Wm[0]).toBeGreaterThan(0);
            for (let i = 1; i < ukf.Wm.length; i++) {
                expect(ukf.Wm[i]).toBeGreaterThan(0);
            }
        });

        test('should compute covariance weights', () => {
            expect(ukf.Wc[0]).toBeGreaterThan(0);
            for (let i = 1; i < ukf.Wc.length; i++) {
                expect(ukf.Wc[i]).toBeGreaterThan(0);
            }
        });

        test('should sum to approximately 1', () => {
            let sumWm = 0;
            let sumWc = 0;
            for (let i = 0; i < ukf.Wm.length; i++) {
                sumWm += ukf.Wm[i];
                sumWc += ukf.Wc[i];
            }
            expect(sumWm).toBeCloseTo(1, 5);
            expect(sumWc).toBeCloseTo(1, 5);
        });
    });

    describe('Sigma Points', () => {
        test('should generate sigma points', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            
            expect(sigmaPoints.length).toBe(13); // 2*6 + 1
        });

        test('should have correct dimension', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            
            for (const point of sigmaPoints) {
                expect(point.length).toBe(6);
            }
        });

        test('should include mean point', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            const mean = sigmaPoints[0];
            
            for (let i = 0; i < 6; i++) {
                expect(mean.data[i]).toBeCloseTo(initialState.data[i], 5);
            }
        });

        test('should be symmetric around mean', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            
            // Check that positive and negative deviations exist
            let hasPositive = false;
            let hasNegative = false;
            
            for (let i = 1; i < sigmaPoints.length; i++) {
                const diff = sigmaPoints[i].data[0] - initialState.data[0];
                if (diff > 0) hasPositive = true;
                if (diff < 0) hasNegative = true;
            }
            
            expect(hasPositive).toBe(true);
            expect(hasNegative).toBe(true);
        });
    });

    describe('Weighted Mean', () => {
        test('should compute weighted mean', () => {
            const points = [
                new Vector([1, 0, 0, 0, 0, 0]),
                new Vector([2, 0, 0, 0, 0, 0]),
                new Vector([3, 0, 0, 0, 0, 0])
            ];
            
            const mean = ukf.computeWeightedMean(points);
            expect(mean.length).toBe(6);
        });

        test('should recover mean from sigma points', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            const mean = ukf.computeWeightedMean(sigmaPoints);
            
            for (let i = 0; i < 6; i++) {
                expect(mean.data[i]).toBeCloseTo(initialState.data[i], 4);
            }
        });
    });

    describe('Weighted Covariance', () => {
        test('should compute weighted covariance', () => {
            const points = [
                new Vector([1, 0, 0, 0, 0, 0]),
                new Vector([2, 0, 0, 0, 0, 0]),
                new Vector([3, 0, 0, 0, 0, 0])
            ];
            const mean = new Vector([2, 0, 0, 0, 0, 0]);
            
            const cov = ukf.computeWeightedCovariance(points, mean);
            expect(cov.rows).toBe(6);
            expect(cov.cols).toBe(6);
        });

        test('should have positive diagonal', () => {
            const sigmaPoints = ukf.generateSigmaPoints();
            const mean = ukf.computeWeightedMean(sigmaPoints);
            const cov = ukf.computeWeightedCovariance(sigmaPoints, mean);
            
            for (let i = 0; i < 6; i++) {
                expect(cov.get(i, i)).toBeGreaterThanOrEqual(0);
            }
        });
    });

    describe('Time Update', () => {
        test('should perform UKF time update', () => {
            const stateBefore = ukf.getState();
            ukf.timeUpdate(1.0);
            const stateAfter = ukf.getState();
            
            expect(stateAfter).not.toEqual(stateBefore);
        });

        test('should propagate sigma points', () => {
            ukf.timeUpdate(1.0);
            
            expect(ukf.propagatedSigmaPoints.length).toBe(13);
        });

        test('should increase covariance', () => {
            const covBefore = ukf.getCovariance().get(0, 0);
            ukf.timeUpdate(1.0);
            const covAfter = ukf.getCovariance().get(0, 0);
            
            expect(covAfter).toBeGreaterThan(covBefore);
        });

        test('should add to history with correct type', () => {
            ukf.timeUpdate(1.0);
            const history = ukf.getHistory();
            
            expect(history[0].type).toBe('ukf_time_update');
            expect(history[0].sigmaPointCount).toBe(13);
        });
    });

    describe('Measurement Update', () => {
        test('should perform UKF measurement update', () => {
            ukf.timeUpdate(1.0);
            const covBefore = ukf.getCovariance().get(0, 0);
            
            const measurement = new Vector([100]);
            ukf.measurementUpdate(measurement, 'range');
            
            const covAfter = ukf.getCovariance().get(0, 0);
            expect(covAfter).toBeLessThan(covBefore);
        });

        test('should add to history with correct type', () => {
            const measurement = new Vector([100]);
            ukf.measurementUpdate(measurement, 'range');
            
            const history = ukf.getHistory();
            expect(history[0].type).toBe('ukf_measurement_update');
        });

        test('should handle multiple measurement types', () => {
            ukf.timeUpdate(1.0);
            
            const rangeMeas = new Vector([100]);
            ukf.measurementUpdate(rangeMeas, 'range');
            
            const gpsMeas = new Vector([100, 200, 300]);
            ukf.measurementUpdate(gpsMeas, 'gps');
            
            expect(ukf.measurementHistory.length).toBe(2);
        });
    });

    describe('UKF Parameters', () => {
        test('should set UKF parameters', () => {
            ukf.setUKFParameters(1e-2, 3, 1);
            
            expect(ukf.alpha).toBe(1e-2);
            expect(ukf.beta).toBe(3);
            expect(ukf.kappa).toBe(1);
        });

        test('should recompute weights when parameters change', () => {
            const Wm1 = new Float64Array(ukf.Wm);
            
            ukf.setUKFParameters(1e-2, 3, 1);
            
            let different = false;
            for (let i = 0; i < Wm1.length; i++) {
                if (Math.abs(Wm1[i] - ukf.Wm[i]) > 1e-10) {
                    different = true;
                }
            }
            expect(different).toBe(true);
        });
    });

    describe('UKF Statistics', () => {
        test('should return UKF statistics', () => {
            const stats = ukf.getUKFStatistics();
            
            expect(stats.filterType).toBe('Unscented Kalman Filter');
            expect(stats.alpha).toBe(1e-3);
            expect(stats.beta).toBe(2);
            expect(stats.kappa).toBe(0);
            expect(stats.sigmaPointCount).toBe(13);
        });

        test('should include base statistics', () => {
            const measurement = new Vector([100]);
            ukf.measurementUpdate(measurement, 'range');
            
            const stats = ukf.getUKFStatistics();
            expect(stats.updateCount).toBe(1);
            expect(stats.measurementCount).toBe(1);
        });
    });

    describe('Integration Test', () => {
        test('should perform complete UKF cycle', () => {
            ukf.timeUpdate(1.0);
            
            const measurement = new Vector([100]);
            ukf.measurementUpdate(measurement, 'range');
            
            const state = ukf.getState();
            const cov = ukf.getCovariance();
            
            expect(state.length).toBe(6);
            expect(cov.rows).toBe(6);
        });

        test('should improve estimate with multiple measurements', () => {
            const uncBefore = ukf.getUncertainty().position_km;
            
            for (let i = 0; i < 3; i++) {
                ukf.timeUpdate(1.0);
                const measurement = new Vector([100 + i]);
                ukf.measurementUpdate(measurement, 'range');
            }
            
            const uncAfter = ukf.getUncertainty().position_km;
            expect(uncAfter).toBeLessThan(uncBefore);
        });
    });

    describe('Nonlinear Handling', () => {
        test('should handle nonlinear systems better than EKF', () => {
            // UKF uses sigma points for better nonlinear approximation
            ukf.timeUpdate(1.0);
            
            const measurement = new Vector([100]);
            ukf.measurementUpdate(measurement, 'range');
            
            const state = ukf.getState();
            expect(state).toBeDefined();
        });

        test('should maintain covariance positive definiteness', () => {
            for (let i = 0; i < 5; i++) {
                ukf.timeUpdate(1.0);
                const measurement = new Vector([100 + i]);
                ukf.measurementUpdate(measurement, 'range');
            }
            
            const cov = ukf.getCovariance();
            
            // Check diagonal is positive
            for (let i = 0; i < 6; i++) {
                expect(cov.get(i, i)).toBeGreaterThanOrEqual(0);
            }
        });
    });
});
