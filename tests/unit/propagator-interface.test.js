/**
 * Unit Tests for Propagator Interface
 */

import { Propagator, MockPropagator } from '../../src/satellite/propagators/propagator-interface.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

describe('Propagator', () => {
    describe('Constructor', () => {
        test('should create propagator with name and TLE', () => {
            const tle1 = '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990';
            const tle2 = '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345';
            
            const prop = new Propagator('Test', tle1, tle2);
            
            expect(prop.name).toBe('Test');
            expect(prop.tle1).toBe(tle1);
            expect(prop.tle2).toBe(tle2);
        });
    });

    describe('Abstract Methods', () => {
        test('should throw error for propagate', () => {
            const prop = new Propagator('Test', '', '');
            const state = new Vector([0, 0, 0, 7.5, 0, 0]);
            
            expect(() => prop.propagate(state, 1)).toThrow();
        });

        test('should throw error for getStateTransitionMatrix', () => {
            const prop = new Propagator('Test', '', '');
            const state = new Vector([0, 0, 0, 7.5, 0, 0]);
            
            expect(() => prop.getStateTransitionMatrix(state, 1)).toThrow();
        });

        test('should throw error for getMeasurementMatrix', () => {
            const prop = new Propagator('Test', '', '');
            const state = new Vector([0, 0, 0, 7.5, 0, 0]);
            
            expect(() => prop.getMeasurementMatrix(state, 'range')).toThrow();
        });

        test('should throw error for predictMeasurement', () => {
            const prop = new Propagator('Test', '', '');
            const state = new Vector([0, 0, 0, 7.5, 0, 0]);
            
            expect(() => prop.predictMeasurement(state, 'range')).toThrow();
        });
    });

    describe('Metadata', () => {
        test('should return metadata', () => {
            const prop = new Propagator('Test', '', '');
            const metadata = prop.getMetadata();
            
            expect(metadata.name).toBe('Test');
            expect(metadata.accuracy_km).toBeNull();
            expect(metadata.velocity_available).toBe(true);
            expect(metadata.uncertainty_available).toBe(false);
        });
    });

    describe('TLE Validation', () => {
        test('should validate correct TLE', () => {
            const tle1 = '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990';
            const tle2 = '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345';
            
            const prop = new Propagator('Test', tle1, tle2);
            expect(prop.validateTLE()).toBe(true);
        });

        test('should reject invalid TLE length', () => {
            const tle1 = '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  999';
            const tle2 = '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345';
            
            const prop = new Propagator('Test', tle1, tle2);
            expect(prop.validateTLE()).toBe(false);
        });

        test('should reject empty TLE', () => {
            const prop = new Propagator('Test', '', '');
            expect(prop.validateTLE()).toBe(false);
        });
    });
});

describe('MockPropagator', () => {
    let propagator;
    let state;

    beforeEach(() => {
        propagator = new MockPropagator();
        state = new Vector([0, 0, 0, 7.5, 0, 0]);
    });

    describe('Propagation', () => {
        test('should propagate state forward', () => {
            const dt = 1.0;
            const newState = propagator.propagate(state, dt);
            
            expect(newState.length).toBe(6);
            expect(newState.getElement(0)).toBeCloseTo(7.5, 5);
            expect(newState.getElement(1)).toBeCloseTo(0, 5);
            expect(newState.getElement(2)).toBeCloseTo(0, 5);
        });

        test('should maintain velocity', () => {
            const dt = 1.0;
            const newState = propagator.propagate(state, dt);
            
            expect(newState.getElement(3)).toBe(state.getElement(3));
            expect(newState.getElement(4)).toBe(state.getElement(4));
            expect(newState.getElement(5)).toBe(state.getElement(5));
        });

        test('should handle zero time step', () => {
            const newState = propagator.propagate(state, 0);
            
            for (let i = 0; i < 6; i++) {
                expect(newState.getElement(i)).toBeCloseTo(state.getElement(i), 5);
            }
        });

        test('should propagate with different velocities', () => {
            const state2 = new Vector([0, 0, 0, 1, 2, 3]);
            const dt = 2.0;
            const newState = propagator.propagate(state2, dt);
            
            expect(newState.getElement(0)).toBeCloseTo(2, 5);
            expect(newState.getElement(1)).toBeCloseTo(4, 5);
            expect(newState.getElement(2)).toBeCloseTo(6, 5);
        });
    });

    describe('State Transition Matrix', () => {
        test('should return 6x6 matrix', () => {
            const F = propagator.getStateTransitionMatrix(state, 1.0);
            
            expect(F.rows).toBe(6);
            expect(F.cols).toBe(6);
        });

        test('should have identity in velocity block', () => {
            const F = propagator.getStateTransitionMatrix(state, 1.0);
            
            // Velocity doesn't change velocity
            expect(F.get(3, 3)).toBe(1);
            expect(F.get(4, 4)).toBe(1);
            expect(F.get(5, 5)).toBe(1);
        });

        test('should have dt in position-velocity coupling', () => {
            const dt = 2.5;
            const F = propagator.getStateTransitionMatrix(state, dt);
            
            expect(F.get(0, 3)).toBe(dt);
            expect(F.get(1, 4)).toBe(dt);
            expect(F.get(2, 5)).toBe(dt);
        });
    });

    describe('Measurement Matrix - Range', () => {
        test('should return 1x6 matrix for range', () => {
            const H = propagator.getMeasurementMatrix(state, 'range');
            
            expect(H.rows).toBe(1);
            expect(H.cols).toBe(6);
        });

        test('should compute range measurement matrix', () => {
            const state2 = new Vector([3, 4, 0, 0, 0, 0]);
            const H = propagator.getMeasurementMatrix(state2, 'range');
            
            // Range = 5, so H = [3/5, 4/5, 0, 0, 0, 0]
            expect(H.get(0, 0)).toBeCloseTo(0.6, 5);
            expect(H.get(0, 1)).toBeCloseTo(0.8, 5);
        });

        test('should handle zero position', () => {
            const state0 = new Vector([0, 0, 0, 1, 2, 3]);
            const H = propagator.getMeasurementMatrix(state0, 'range');
            
            // Should not crash
            expect(H).toBeDefined();
        });
    });

    describe('Measurement Matrix - Range-Rate', () => {
        test('should return 1x6 matrix for range-rate', () => {
            const H = propagator.getMeasurementMatrix(state, 'range-rate');
            
            expect(H.rows).toBe(1);
            expect(H.cols).toBe(6);
        });

        test('should compute range-rate measurement matrix', () => {
            const state2 = new Vector([3, 4, 0, 3, 4, 0]);
            const H = propagator.getMeasurementMatrix(state2, 'range-rate');
            
            // Range = 5, rdot = (3*3 + 4*4)/5 = 25/5 = 5
            // H = [3/5, 4/5, 0, 3/5, 4/5, 0]
            expect(H.get(0, 0)).toBeCloseTo(0.6, 5);
            expect(H.get(0, 1)).toBeCloseTo(0.8, 5);
            expect(H.get(0, 3)).toBeCloseTo(0.6, 5);
            expect(H.get(0, 4)).toBeCloseTo(0.8, 5);
        });
    });

    describe('Measurement Matrix - GPS', () => {
        test('should return 3x6 matrix for GPS', () => {
            const H = propagator.getMeasurementMatrix(state, 'gps');
            
            expect(H.rows).toBe(3);
            expect(H.cols).toBe(6);
        });

        test('should have identity in position block', () => {
            const H = propagator.getMeasurementMatrix(state, 'gps');
            
            expect(H.get(0, 0)).toBe(1);
            expect(H.get(1, 1)).toBe(1);
            expect(H.get(2, 2)).toBe(1);
        });

        test('should have zeros in velocity block', () => {
            const H = propagator.getMeasurementMatrix(state, 'gps');
            
            expect(H.get(0, 3)).toBe(0);
            expect(H.get(1, 4)).toBe(0);
            expect(H.get(2, 5)).toBe(0);
        });
    });

    describe('Measurement Matrix - Invalid Type', () => {
        test('should throw error for unknown measurement type', () => {
            expect(() => propagator.getMeasurementMatrix(state, 'unknown')).toThrow();
        });
    });

    describe('Predict Measurement - Range', () => {
        test('should predict range measurement', () => {
            const state2 = new Vector([3, 4, 0, 0, 0, 0]);
            const meas = propagator.predictMeasurement(state2, 'range');
            
            expect(meas.length).toBe(1);
            expect(meas.getElement(0)).toBeCloseTo(5, 5);
        });

        test('should predict range for 3D position', () => {
            const state2 = new Vector([1, 2, 2, 0, 0, 0]);
            const meas = propagator.predictMeasurement(state2, 'range');
            
            expect(meas.getElement(0)).toBeCloseTo(3, 5);
        });
    });

    describe('Predict Measurement - Range-Rate', () => {
        test('should predict range-rate measurement', () => {
            const state2 = new Vector([3, 4, 0, 3, 4, 0]);
            const meas = propagator.predictMeasurement(state2, 'range-rate');
            
            expect(meas.length).toBe(1);
            expect(meas.getElement(0)).toBeCloseTo(5, 5);
        });

        test('should predict zero range-rate for perpendicular velocity', () => {
            const state2 = new Vector([1, 0, 0, 0, 1, 0]);
            const meas = propagator.predictMeasurement(state2, 'range-rate');
            
            expect(meas.getElement(0)).toBeCloseTo(0, 5);
        });
    });

    describe('Predict Measurement - GPS', () => {
        test('should predict GPS measurement', () => {
            const state2 = new Vector([100, 200, 300, 1, 2, 3]);
            const meas = propagator.predictMeasurement(state2, 'gps');
            
            expect(meas.length).toBe(3);
            expect(meas.getElement(0)).toBe(100);
            expect(meas.getElement(1)).toBe(200);
            expect(meas.getElement(2)).toBe(300);
        });
    });

    describe('Predict Measurement - Invalid Type', () => {
        test('should throw error for unknown measurement type', () => {
            expect(() => propagator.predictMeasurement(state, 'unknown')).toThrow();
        });
    });

    describe('Metadata', () => {
        test('should return mock propagator metadata', () => {
            const metadata = propagator.getMetadata();
            
            expect(metadata.name).toBe('Mock Propagator');
            expect(metadata.accuracy_km).toBe(1.0);
            expect(metadata.velocity_available).toBe(true);
        });
    });
});
