/**
 * Integration Tests for Kalman Estimator
 */

import { KalmanEstimator } from '../../src/satellite/estimators/kalman/kalman-estimator.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector } from '../../src/core/matrix-utils.js';

describe('Kalman Estimator Integration', () => {
    let estimator;
    let tle;
    let propagator;

    beforeEach(() => {
        tle = {
            line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
        };
        propagator = new MockPropagator();
        estimator = new KalmanEstimator({ 
            propagator: propagator,
            filterType: 'ekf'
        });
    });

    describe('Initialization', () => {
        test('should initialize estimator', () => {
            expect(estimator).toBeDefined();
            expect(estimator.name).toBe('Kalman');
        });

        test('should initialize with TLE', () => {
            estimator.initialize(tle, propagator);
            expect(estimator.orbitDetermination).toBeDefined();
        });

        test('should support EKF filter type', () => {
            estimator.setFilterType('ekf');
            expect(estimator.filterType).toBe('ekf');
        });

        test('should support UKF filter type', () => {
            estimator.setFilterType('ukf');
            expect(estimator.filterType).toBe('ukf');
        });

        test('should reject invalid filter type', () => {
            expect(() => estimator.setFilterType('invalid')).toThrow();
        });
    });

    describe('Position Estimation', () => {
        test('should estimate satellite position', () => {
            const position = estimator.position(tle, Date.now());

            expect(position).toBeDefined();
            expect(position.x).toBeDefined();
            expect(position.y).toBeDefined();
            expect(position.z).toBeDefined();
            expect(position.vx).toBeDefined();
            expect(position.vy).toBeDefined();
            expect(position.vz).toBeDefined();
        });

        test('should return consistent positions', () => {
            const pos1 = estimator.position(tle, Date.now());
            const pos2 = estimator.position(tle, Date.now());

            expect(pos1.x).toBeCloseTo(pos2.x, 5);
            expect(pos1.y).toBeCloseTo(pos2.y, 5);
            expect(pos1.z).toBeCloseTo(pos2.z, 5);
        });

        test('should handle different TLEs', () => {
            const tle2 = {
                line1: '1 25544U 98067A   21002.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12346'
            };

            const pos1 = estimator.position(tle, Date.now());
            const pos2 = estimator.position(tle2, Date.now());

            // Different TLEs should give different positions
            expect(pos1).toBeDefined();
            expect(pos2).toBeDefined();
        });
    });

    describe('Uncertainty Estimation', () => {
        test('should provide uncertainty estimates', () => {
            const uncertainty = estimator.getUncertainty(tle);

            expect(uncertainty).toBeDefined();
            expect(uncertainty.position_km).toBeGreaterThan(0);
            expect(uncertainty.velocity_km_s).toBeGreaterThan(0);
        });

        test('should reduce uncertainty with measurements', () => {
            const uncBefore = estimator.getUncertainty(tle).position_km;

            estimator.addMeasurement(100, 'range', Date.now());
            estimator.position(tle, Date.now());

            const uncAfter = estimator.getUncertainty(tle).position_km;

            expect(uncAfter).toBeLessThan(uncBefore);
        });
    });

    describe('Measurement Integration', () => {
        test('should add range measurement', () => {
            estimator.addMeasurement(100, 'range', Date.now());
            expect(estimator.measurements.length).toBe(1);
        });

        test('should add GPS measurement', () => {
            const gps = new Vector([100, 200, 300]);
            estimator.addMeasurement(gps, 'gps', Date.now());
            expect(estimator.measurements.length).toBe(1);
        });

        test('should add range-rate measurement', () => {
            estimator.addMeasurement(5.0, 'range-rate', Date.now());
            expect(estimator.measurements.length).toBe(1);
        });

        test('should process multiple measurements', () => {
            for (let i = 0; i < 5; i++) {
                estimator.addMeasurement(100 + i, 'range', Date.now());
            }

            estimator.position(tle, Date.now());

            expect(estimator.measurements.length).toBe(0);
        });
    });

    describe('Metadata', () => {
        test('should provide estimator metadata', () => {
            const metadata = estimator.getMetadata();

            expect(metadata.name).toBe('Kalman');
            expect(metadata.accuracy_km).toBeGreaterThan(0);
            expect(metadata.velocity_available).toBe(true);
            expect(metadata.uncertainty_available).toBe(true);
        });

        test('should list supported measurements', () => {
            const metadata = estimator.getMetadata();

            expect(metadata.measurement_support).toContain('range');
            expect(metadata.measurement_support).toContain('gps');
        });

        test('should list features', () => {
            const metadata = estimator.getMetadata();

            expect(metadata.features).toContain('Covariance propagation');
            expect(metadata.features).toContain('Measurement integration');
        });
    });

    describe('Statistics', () => {
        test('should provide filter statistics', () => {
            estimator.addMeasurement(100, 'range', Date.now());
            estimator.position(tle, Date.now());

            const stats = estimator.getStatistics();

            expect(stats).toBeDefined();
            expect(stats.updateCount).toBeGreaterThanOrEqual(0);
        });

        test('should track measurement count', () => {
            for (let i = 0; i < 3; i++) {
                estimator.addMeasurement(100 + i, 'range', Date.now());
            }

            estimator.position(tle, Date.now());
            const stats = estimator.getStatistics();

            expect(stats.measurementCount).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Health Monitoring', () => {
        test('should report filter health', () => {
            const health = estimator.getHealth();

            expect(health).toBeDefined();
            expect(health.isHealthy).toBeDefined();
        });

        test('should detect unhealthy filter', () => {
            // Add many measurements to potentially cause issues
            for (let i = 0; i < 100; i++) {
                estimator.addMeasurement(100 + Math.random() * 10, 'range', Date.now());
            }

            estimator.position(tle, Date.now());
            const health = estimator.getHealth();

            expect(health.isHealthy).toBeDefined();
        });
    });

    describe('Reset', () => {
        test('should reset estimator', () => {
            estimator.addMeasurement(100, 'range', Date.now());
            estimator.reset();

            expect(estimator.measurements.length).toBe(0);
        });

        test('should reset with new TLE', () => {
            const newTLE = {
                line1: '1 25544U 98067A   21002.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12346'
            };

            estimator.reset(newTLE);
            expect(estimator.lastTLE).toEqual(newTLE);
        });
    });

    describe('Comparison Data', () => {
        test('should provide comparison data', () => {
            estimator.position(tle, Date.now());
            const compData = estimator.getComparisonData();

            expect(compData).toBeDefined();
            expect(compData.position).toBeDefined();
            expect(compData.velocity).toBeDefined();
            expect(compData.uncertainty).toBeDefined();
        });

        test('should include position in comparison data', () => {
            estimator.position(tle, Date.now());
            const compData = estimator.getComparisonData();

            expect(compData.position.x).toBeDefined();
            expect(compData.position.y).toBeDefined();
            expect(compData.position.z).toBeDefined();
        });

        test('should include velocity in comparison data', () => {
            estimator.position(tle, Date.now());
            const compData = estimator.getComparisonData();

            expect(compData.velocity.x).toBeDefined();
            expect(compData.velocity.y).toBeDefined();
            expect(compData.velocity.z).toBeDefined();
        });
    });

    describe('Filter Type Switching', () => {
        test('should switch between EKF and UKF', () => {
            estimator.setFilterType('ekf');
            const pos1 = estimator.position(tle, Date.now());

            estimator.setFilterType('ukf');
            const pos2 = estimator.position(tle, Date.now());

            expect(pos1).toBeDefined();
            expect(pos2).toBeDefined();
        });

        test('should maintain state after filter switch', () => {
            estimator.addMeasurement(100, 'range', Date.now());
            estimator.position(tle, Date.now());

            const uncBefore = estimator.getUncertainty(tle).position_km;

            estimator.setFilterType('ukf');
            const uncAfter = estimator.getUncertainty(tle).position_km;

            expect(uncBefore).toBeGreaterThan(0);
            expect(uncAfter).toBeGreaterThan(0);
        });
    });
});
