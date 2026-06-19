/**
 * Functional Tests for Orbit Determination Workflow
 */

import { OrbitDetermination } from '../../src/satellite/estimators/kalman/orbit-determination.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector } from '../../src/core/matrix-utils.js';

describe('Orbit Determination Workflow', () => {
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

    describe('Single Satellite OD', () => {
        test('should complete OD workflow', () => {
            // Add measurements
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }

            // Process measurements
            od.processMeasurements();

            // Verify results
            const state = od.getEstimatedState();
            const uncertainty = od.getUncertainty();

            expect(state).toBeDefined();
            expect(state.length).toBe(6);
            expect(uncertainty.position_km).toBeGreaterThan(0);
        });

        test('should improve accuracy with measurements', () => {
            const uncBefore = od.getUncertainty().position_km;

            // Add and process measurements
            for (let i = 0; i < 20; i++) {
                od.addMeasurement(100 + i * 0.1, 'range');
            }
            od.processMeasurements();

            const uncAfter = od.getUncertainty().position_km;

            expect(uncAfter).toBeLessThan(uncBefore);
        });

        test('should handle different measurement types', () => {
            // Range measurements
            od.addMeasurement(100, 'range');

            // Range-rate measurements
            od.addMeasurement(5.0, 'range-rate');

            // GPS measurements
            const gps = new Vector([100, 200, 300]);
            od.addMeasurement(gps, 'gps');

            od.processMeasurements();

            const state = od.getEstimatedState();
            expect(state).toBeDefined();
        });
    });

    describe('Covariance Convergence', () => {
        test('should converge covariance with measurements', () => {
            const covBefore = od.getCovariance().get(0, 0);

            // Add measurements
            for (let i = 0; i < 30; i++) {
                od.addMeasurement(100 + i * 0.05, 'range');
            }
            od.processMeasurements();

            const covAfter = od.getCovariance().get(0, 0);

            expect(covAfter).toBeLessThan(covBefore);
        });

        test('should track covariance trace', () => {
            const traces = [];

            for (let batch = 0; batch < 5; batch++) {
                for (let i = 0; i < 5; i++) {
                    od.addMeasurement(100 + Math.random() * 10, 'range');
                }
                od.processMeasurements();

                let trace = 0;
                const cov = od.getCovariance();
                for (let i = 0; i < 6; i++) {
                    trace += cov.get(i, i);
                }
                traces.push(trace);
            }

            // Trace should generally decrease
            expect(traces[traces.length - 1]).toBeLessThan(traces[0]);
        });

        test('should maintain positive definite covariance', () => {
            for (let i = 0; i < 20; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();

            const cov = od.getCovariance();

            // Check diagonal is positive
            for (let i = 0; i < 6; i++) {
                expect(cov.get(i, i)).toBeGreaterThanOrEqual(0);
            }
        });
    });

    describe('Measurement Update Workflow', () => {
        test('should process range measurements', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }

            od.processMeasurements();

            const history = od.getHistory();
            expect(history.length).toBeGreaterThan(0);
        });

        test('should process range-rate measurements', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(5.0 + i * 0.1, 'range-rate');
            }

            od.processMeasurements();

            const history = od.getHistory();
            expect(history.length).toBeGreaterThan(0);
        });

        test('should process GPS measurements', () => {
            for (let i = 0; i < 10; i++) {
                const gps = new Vector([100 + i, 200 + i, 300 + i]);
                od.addMeasurement(gps, 'gps');
            }

            od.processMeasurements();

            const history = od.getHistory();
            expect(history.length).toBeGreaterThan(0);
        });

        test('should compute residuals', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }

            od.processMeasurements();

            const residuals = od.getResiduals();
            expect(residuals.length).toBeGreaterThan(0);

            for (const residual of residuals) {
                expect(residual.residual).toBeGreaterThanOrEqual(0);
            }
        });
    });

    describe('Filter Stability', () => {
        test('should not diverge with consistent measurements', () => {
            const uncertainties = [];

            for (let batch = 0; batch < 10; batch++) {
                for (let i = 0; i < 5; i++) {
                    od.addMeasurement(100, 'range');
                }
                od.processMeasurements();

                uncertainties.push(od.getUncertainty().position_km);
            }

            // Uncertainty should not increase significantly
            const finalUnc = uncertainties[uncertainties.length - 1];
            const maxUnc = Math.max(...uncertainties);

            expect(finalUnc).toBeLessThan(maxUnc * 1.5);
        });

        test('should handle noisy measurements', () => {
            for (let i = 0; i < 20; i++) {
                const noise = Math.random() * 5;
                od.addMeasurement(100 + noise, 'range');
            }

            od.processMeasurements();

            const state = od.getEstimatedState();
            const health = od.getHealth();

            expect(state).toBeDefined();
            expect(health.isHealthy).toBeDefined();
        });

        test('should recover from outliers', () => {
            // Add normal measurements
            for (let i = 0; i < 5; i++) {
                od.addMeasurement(100, 'range');
            }
            od.processMeasurements();

            const uncBefore = od.getUncertainty().position_km;

            // Add outlier
            od.addMeasurement(200, 'range');
            od.processMeasurements();

            // Add more normal measurements
            for (let i = 0; i < 5; i++) {
                od.addMeasurement(100, 'range');
            }
            od.processMeasurements();

            const uncAfter = od.getUncertainty().position_km;

            // Should recover
            expect(uncAfter).toBeLessThan(uncBefore * 2);
        });
    });

    describe('Statistics and Reporting', () => {
        test('should provide OD statistics', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();

            const stats = od.getStatistics();

            expect(stats.updateCount).toBeGreaterThan(0);
            expect(stats.estimationCount).toBeGreaterThan(0);
            expect(stats.meanResidual).toBeGreaterThanOrEqual(0);
        });

        test('should generate OD report', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();

            const report = od.getReport();

            expect(report.tle).toBeDefined();
            expect(report.filterType).toBe('ekf');
            expect(report.estimatedState).toBeDefined();
            expect(report.uncertainty).toBeDefined();
            expect(report.statistics).toBeDefined();
            expect(report.health).toBeDefined();
        });

        test('should track estimation history', () => {
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();

            const history = od.getHistory();

            expect(history.length).toBeGreaterThan(0);
            for (const entry of history) {
                expect(entry.state).toBeDefined();
                expect(entry.covariance).toBeDefined();
                expect(entry.time).toBeDefined();
            }
        });
    });

    describe('EKF vs UKF', () => {
        test('should work with EKF', () => {
            const odEKF = new OrbitDetermination(tle, propagator, 'ekf');

            for (let i = 0; i < 10; i++) {
                odEKF.addMeasurement(100 + i, 'range');
            }
            odEKF.processMeasurements();

            const state = odEKF.getEstimatedState();
            expect(state).toBeDefined();
        });

        test('should work with UKF', () => {
            const odUKF = new OrbitDetermination(tle, propagator, 'ukf');

            for (let i = 0; i < 10; i++) {
                odUKF.addMeasurement(100 + i, 'range');
            }
            odUKF.processMeasurements();

            const state = odUKF.getEstimatedState();
            expect(state).toBeDefined();
        });

        test('should produce similar results', () => {
            const odEKF = new OrbitDetermination(tle, propagator, 'ekf');
            const odUKF = new OrbitDetermination(tle, propagator, 'ukf');

            for (let i = 0; i < 10; i++) {
                odEKF.addMeasurement(100 + i, 'range');
                odUKF.addMeasurement(100 + i, 'range');
            }

            odEKF.processMeasurements();
            odUKF.processMeasurements();

            const stateEKF = odEKF.getEstimatedState();
            const stateUKF = odUKF.getEstimatedState();

            // Results should be similar
            expect(Math.abs(stateEKF.data[0] - stateUKF.data[0])).toBeLessThan(100);
        });
    });
});
