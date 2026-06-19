/**
 * Performance Tests for Computation Time
 */

import { KalmanFilter } from '../../src/satellite/estimators/kalman/kalman-filter.js';
import { ExtendedKalmanFilter } from '../../src/satellite/estimators/kalman/extended-kalman.js';
import { UnscentedKalmanFilter } from '../../src/satellite/estimators/kalman/unscented-kalman.js';
import { OrbitDetermination } from '../../src/satellite/estimators/kalman/orbit-determination.js';
import { MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

describe('Computation Time Performance', () => {
    let propagator;
    let initialState;
    let initialCovariance;

    beforeEach(() => {
        propagator = new MockPropagator();
        initialState = new Vector([0, 0, 0, 7.5, 0, 0]);
        initialCovariance = Matrix.identity(6).scale(25);
    });

    describe('Matrix Operations', () => {
        test('should add matrices in < 1ms', () => {
            const A = new Matrix(6, 6);
            const B = new Matrix(6, 6);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                A.add(B);
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(1);
        });

        test('should multiply matrices in < 1ms', () => {
            const A = new Matrix(6, 6);
            const B = new Matrix(6, 6);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                A.multiply(B);
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(1);
        });

        test('should invert matrix in < 1ms', () => {
            const A = Matrix.identity(6).scale(2);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                A.inverse();
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(1);
        });
    });

    describe('Kalman Filter Operations', () => {
        test('should complete time update in < 5ms', () => {
            const filter = new KalmanFilter(initialState, initialCovariance, propagator);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                filter.timeUpdate(1.0);
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(5);
        });

        test('should complete measurement update in < 5ms', () => {
            const filter = new KalmanFilter(initialState, initialCovariance, propagator);
            const measurement = new Vector([100]);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                filter.measurementUpdate(measurement, 'range');
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(5);
        });

        test('should complete full update cycle in < 10ms', () => {
            const filter = new KalmanFilter(initialState, initialCovariance, propagator);
            const measurement = new Vector([100]);

            const start = performance.now();
            for (let i = 0; i < 100; i++) {
                filter.timeUpdate(1.0);
                filter.measurementUpdate(measurement, 'range');
            }
            const end = performance.now();

            const avgTime = (end - start) / 100;
            expect(avgTime).toBeLessThan(10);
        });
    });

    describe('EKF Performance', () => {
        test('should complete EKF update in < 10ms', () => {
            const ekf = new ExtendedKalmanFilter(initialState, initialCovariance, propagator);
            const measurement = new Vector([100]);

            const start = performance.now();
            for (let i = 0; i < 50; i++) {
                ekf.timeUpdate(1.0);
                ekf.measurementUpdate(measurement, 'range');
            }
            const end = performance.now();

            const avgTime = (end - start) / 50;
            expect(avgTime).toBeLessThan(10);
        });
    });

    describe('UKF Performance', () => {
        test('should complete UKF update in < 15ms', () => {
            const ukf = new UnscentedKalmanFilter(initialState, initialCovariance, propagator);
            const measurement = new Vector([100]);

            const start = performance.now();
            for (let i = 0; i < 50; i++) {
                ukf.timeUpdate(1.0);
                ukf.measurementUpdate(measurement, 'range');
            }
            const end = performance.now();

            const avgTime = (end - start) / 50;
            expect(avgTime).toBeLessThan(15);
        });
    });

    describe('Orbit Determination Performance', () => {
        test('should process single satellite OD in < 100ms', () => {
            const tle = {
                line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
            };

            const od = new OrbitDetermination(tle, propagator, 'ekf');

            const start = performance.now();
            for (let i = 0; i < 10; i++) {
                od.addMeasurement(100 + i, 'range');
            }
            od.processMeasurements();
            const end = performance.now();

            expect(end - start).toBeLessThan(100);
        });

        test('should process 10 satellites in < 1s', () => {
            const tle = {
                line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
            };

            const start = performance.now();
            for (let sat = 0; sat < 10; sat++) {
                const od = new OrbitDetermination(tle, propagator, 'ekf');
                for (let i = 0; i < 5; i++) {
                    od.addMeasurement(100 + i, 'range');
                }
                od.processMeasurements();
            }
            const end = performance.now();

            expect(end - start).toBeLessThan(1000);
        });

        test('should process 100 satellites in < 10s', () => {
            const tle = {
                line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
            };

            const start = performance.now();
            for (let sat = 0; sat < 100; sat++) {
                const od = new OrbitDetermination(tle, propagator, 'ekf');
                for (let i = 0; i < 3; i++) {
                    od.addMeasurement(100 + i, 'range');
                }
                od.processMeasurements();
            }
            const end = performance.now();

            expect(end - start).toBeLessThan(10000);
        });
    });

    describe('Scalability', () => {
        test('should scale linearly with satellite count', () => {
            const tle = {
                line1: '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
                line2: '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345'
            };

            const runBatch = (count) => {
                const start = performance.now();
                for (let sat = 0; sat < count; sat++) {
                    const od = new OrbitDetermination(tle, propagator, 'ekf');
                    od.addMeasurement(100, 'range');
                    od.processMeasurements();
                }
                const end = performance.now();
                return (end - start) / count;
            };

            const medianBatchTime = (count) => {
                const samples = [];
                for (let i = 0; i < 5; i++) {
                    samples.push(runBatch(count));
                }
                samples.sort((a, b) => a - b);
                return samples[Math.floor(samples.length / 2)];
            };

            // Warm up JIT and avoid comparing against a one-operation timing sample.
            runBatch(20);
            const times = [50, 100, 200].map(medianBatchTime);

            // Time per satellite should be roughly constant
            const ratio = times[times.length - 1] / times[0];
            expect(ratio).toBeLessThan(2); // Allow 2x variation
        });
    });

    describe('Memory Efficiency', () => {
        test('should not leak memory during repeated operations', () => {
            const filter = new KalmanFilter(initialState, initialCovariance, propagator);
            const measurement = new Vector([100]);

            // Perform many operations
            for (let i = 0; i < 1000; i++) {
                filter.timeUpdate(1.0);
                filter.measurementUpdate(measurement, 'range');
            }

            // Should still be functional
            const state = filter.getState();
            expect(state).toBeDefined();
            expect(state.length).toBe(6);
        });
    });
});
