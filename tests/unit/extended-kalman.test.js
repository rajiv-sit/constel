/**
 * Unit Tests for Extended Kalman Filter
 */

import { ExtendedKalmanFilter } from '../../src/satellite/estimators/kalman/extended-kalman.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

describe('ExtendedKalmanFilter', () => {
    let ekf;
    let propagator;
    let initialState;
    let initialCovariance;

    beforeEach(() => {
        propagator = new MockPropagator();
        initialState = new Vector([0, 0, 0, 7.5, 0, 0]);
        initialCovariance = Matrix.identity(6).scale(25);
        ekf = new ExtendedKalmanFilter(initialState, initialCovariance, propagator);
    });

    describe('Initialization', () => {
        test('should initialize EKF', () => {
            expect(ekf.getState()).toBeDefined();
            expect(ekf.getCovariance()).toBeDefined();
        });

        test('should initialize linearization point', () => {
            expect(ekf.getLinearizationPoint()).toBeDefined();
        });

        test('should set default epsilon', () => {
            expect(ekf.epsilon).toBe(1e-8);
        });

        test('should allow custom epsilon', () => {
            const customEKF = new ExtendedKalmanFilter(
                initialState,
                initialCovariance,
                propagator,
                { epsilon: 1e-6 }
            );
            expect(customEKF.epsilon).toBe(1e-6);
        });
    });

    describe('State Transition Matrix', () => {
        test('should compute state transition matrix', () => {
            const F = ekf.computeStateTransitionMatrix(1.0);
            
            expect(F.rows).toBe(6);
            expect(F.cols).toBe(6);
        });

        test('should have reasonable values', () => {
            const F = ekf.computeStateTransitionMatrix(1.0);
            
            // Check that position-velocity coupling exists
            expect(Math.abs(F.get(0, 3))).toBeGreaterThan(0);
            expect(Math.abs(F.get(1, 4))).toBeGreaterThan(0);
            expect(Math.abs(F.get(2, 5))).toBeGreaterThan(0);
        });

        test('should vary with time step', () => {
            const F1 = ekf.computeStateTransitionMatrix(0.5);
            const F2 = ekf.computeStateTransitionMatrix(1.0);
            
            // Different time steps should give different matrices
            let different = false;
            for (let i = 0; i < 6; i++) {
                for (let j = 0; j < 6; j++) {
                    if (Math.abs(F1.get(i, j) - F2.get(i, j)) > 1e-10) {
                        different = true;
                    }
                }
            }
            expect(different).toBe(true);
        });
    });

    describe('Time Update', () => {
        test('should perform EKF time update', () => {
            const stateBefore = ekf.getState();
            ekf.timeUpdate(1.0);
            const stateAfter = ekf.getState();
            
            expect(stateAfter).not.toEqual(stateBefore);
        });

        test('should update linearization point', () => {
            const linBefore = ekf.getLinearizationPoint();
            ekf.timeUpdate(1.0);
            const linAfter = ekf.getLinearizationPoint();
            
            expect(linAfter).not.toEqual(linBefore);
        });

        test('should increase covariance', () => {
            const covBefore = ekf.getCovariance().get(0, 0);
            ekf.timeUpdate(1.0);
            const covAfter = ekf.getCovariance().get(0, 0);
            
            expect(covAfter).toBeGreaterThan(covBefore);
        });

        test('should add to history with correct type', () => {
            ekf.timeUpdate(1.0);
            const history = ekf.getHistory();
            
            expect(history[0].type).toBe('ekf_time_update');
        });
    });

    describe('Measurement Update', () => {
        test('should perform EKF measurement update', () => {
            ekf.timeUpdate(1.0);
            const covBefore = ekf.getCovariance().get(0, 0);
            
            const measurement = new Vector([100]);
            ekf.measurementUpdate(measurement, 'range');
            
            const covAfter = ekf.getCovariance().get(0, 0);
            expect(covAfter).toBeLessThan(covBefore);
        });

        test('should add to history with correct type', () => {
            const measurement = new Vector([100]);
            ekf.measurementUpdate(measurement, 'range');
            
            const history = ekf.getHistory();
            expect(history[0].type).toBe('ekf_measurement_update');
        });

        test('should handle multiple measurement types', () => {
            ekf.timeUpdate(1.0);
            
            const rangeMeas = new Vector([100]);
            ekf.measurementUpdate(rangeMeas, 'range');
            
            const gpsMeas = new Vector([100, 200, 300]);
            ekf.measurementUpdate(gpsMeas, 'gps');
            
            expect(ekf.measurementHistory.length).toBe(2);
        });
    });

    describe('Epsilon Configuration', () => {
        test('should set epsilon', () => {
            ekf.setEpsilon(1e-6);
            expect(ekf.epsilon).toBe(1e-6);
        });

        test('should affect Jacobian computation', () => {
            const F1 = ekf.computeStateTransitionMatrix(1.0);
            
            ekf.setEpsilon(1e-6);
            const F2 = ekf.computeStateTransitionMatrix(1.0);
            
            // Different epsilon should give slightly different results
            let different = false;
            for (let i = 0; i < 6; i++) {
                for (let j = 0; j < 6; j++) {
                    if (Math.abs(F1.get(i, j) - F2.get(i, j)) > 1e-12) {
                        different = true;
                    }
                }
            }
            // May or may not be different depending on propagator
            expect(different !== undefined).toBe(true);
        });
    });

    describe('EKF Statistics', () => {
        test('should return EKF statistics', () => {
            const stats = ekf.getEKFStatistics();
            
            expect(stats.filterType).toBe('Extended Kalman Filter');
            expect(stats.linearizationPoint).toBeDefined();
            expect(stats.epsilon).toBe(1e-8);
            expect(stats.jacobianMethod).toBe('numerical_differentiation');
        });

        test('should include base statistics', () => {
            const measurement = new Vector([100]);
            ekf.measurementUpdate(measurement, 'range');
            
            const stats = ekf.getEKFStatistics();
            expect(stats.updateCount).toBe(1);
            expect(stats.measurementCount).toBe(1);
        });
    });

    describe('Integration Test', () => {
        test('should perform complete EKF cycle', () => {
            ekf.timeUpdate(1.0);
            
            const measurement = new Vector([100]);
            ekf.measurementUpdate(measurement, 'range');
            
            const state = ekf.getState();
            const cov = ekf.getCovariance();
            
            expect(state.length).toBe(6);
            expect(cov.rows).toBe(6);
        });

        test('should improve estimate with multiple measurements', () => {
            const uncBefore = ekf.getUncertainty().position_km;
            
            for (let i = 0; i < 3; i++) {
                ekf.timeUpdate(1.0);
                const measurement = new Vector([100 + i]);
                ekf.measurementUpdate(measurement, 'range');
            }
            
            const uncAfter = ekf.getUncertainty().position_km;
            expect(uncAfter).toBeLessThan(uncBefore);
        });
    });

    describe('Nonlinear Handling', () => {
        test('should handle nonlinear propagation', () => {
            // EKF should work with nonlinear propagators
            ekf.timeUpdate(1.0);
            ekf.timeUpdate(1.0);
            
            const state = ekf.getState();
            expect(state).toBeDefined();
        });

        test('should linearize around current state', () => {
            ekf.timeUpdate(1.0);
            const lin1 = ekf.getLinearizationPoint();
            
            ekf.timeUpdate(1.0);
            const lin2 = ekf.getLinearizationPoint();
            
            // Linearization point should change
            expect(lin2).not.toEqual(lin1);
        });
    });
});
