import { Vector } from '../../src/core/matrix-utils.js';
import { SGP4Adapter } from '../../src/satellite/propagators/sgp4-adapter.js';
import { SkyfieldAdapter } from '../../src/satellite/propagators/skyfield-adapter.js';
import { OrekitAdapter } from '../../src/satellite/propagators/orekit-adapter.js';

const TLE1 = '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990';
const TLE2 = '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345';

function createLinearPropagator() {
    return {
        propagate: jest.fn((state, dt) => new Vector([
            state.data[0] + state.data[3] * dt,
            state.data[1] + state.data[4] * dt,
            state.data[2] + state.data[5] * dt,
            state.data[3],
            state.data[4],
            state.data[5]
        ]))
    };
}

describe.each([
    ['SGP4', SGP4Adapter, 'SGP4', 1.0],
    ['Skyfield', SkyfieldAdapter, 'Skyfield', 0.5],
    ['Orekit', OrekitAdapter, 'Orekit', 0.1]
])('%s propagator adapter', (_label, AdapterClass, expectedName, expectedAccuracy) => {
    test('propagates state through wrapped backend', () => {
        const backend = createLinearPropagator();
        const adapter = new AdapterClass(backend, TLE1, TLE2);
        const state = new Vector([7000, 0, 0, 0, 7.5, 1]);

        const propagated = adapter.propagate(state, 10);

        expect(Array.from(propagated.data)).toEqual([7000, 75, 10, 0, 7.5, 1]);
        expect(backend.propagate).toHaveBeenCalledWith(state, 10);
    });

    test('returns cloned input state when backend propagation fails', () => {
        const backend = {
            propagate: jest.fn(() => {
                throw new Error('backend down');
            })
        };
        const adapter = new AdapterClass(backend, TLE1, TLE2);
        const state = new Vector([1, 2, 3, 4, 5, 6]);
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        const propagated = adapter.propagate(state, 60);

        expect(propagated).not.toBe(state);
        expect(Array.from(propagated.data)).toEqual(Array.from(state.data));
        expect(errorSpy).toHaveBeenCalled();

        errorSpy.mockRestore();
    });

    test('computes a numerical state transition matrix', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);
        const state = new Vector([7000, 100, 50, 1, 2, 3]);

        const transition = adapter.getStateTransitionMatrix(state, 5);

        expect(transition.rows).toBe(6);
        expect(transition.cols).toBe(6);
        expect(transition.get(0, 0)).toBeCloseTo(1);
        expect(transition.get(0, 3)).toBeCloseTo(5);
        expect(transition.get(1, 4)).toBeCloseTo(5);
        expect(transition.get(2, 5)).toBeCloseTo(5);
    });

    test('builds measurement matrices for range, range-rate, and GPS measurements', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);
        const state = new Vector([3, 4, 0, 6, 8, 0]);

        const range = adapter.getMeasurementMatrix(state, 'range');
        expect(range.rows).toBe(1);
        expect(range.cols).toBe(6);
        expect(range.get(0, 0)).toBeCloseTo(0.6);
        expect(range.get(0, 1)).toBeCloseTo(0.8);

        const rangeRate = adapter.getMeasurementMatrix(state, 'range-rate');
        expect(rangeRate.rows).toBe(1);
        expect(rangeRate.cols).toBe(6);
        expect(rangeRate.get(0, 0)).toBeCloseTo(1.2);
        expect(rangeRate.get(0, 1)).toBeCloseTo(1.6);

        const gps = adapter.getMeasurementMatrix(state, 'gps');
        expect(gps.rows).toBe(3);
        expect(gps.cols).toBe(6);
        expect(gps.get(0, 0)).toBe(1);
        expect(gps.get(1, 1)).toBe(1);
        expect(gps.get(2, 2)).toBe(1);
    });

    test('handles zero-range measurement matrices without NaN values', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);
        const state = new Vector([0, 0, 0, 1, 2, 3]);

        const range = adapter.getMeasurementMatrix(state, 'range');
        const rangeRate = adapter.getMeasurementMatrix(state, 'range-rate');

        expect(Array.from(range.data).every(Number.isFinite)).toBe(true);
        expect(Array.from(rangeRate.data).every(Number.isFinite)).toBe(true);
    });

    test('predicts range, range-rate, and GPS measurements', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);
        const state = new Vector([3, 4, 0, 6, 8, 0]);

        expect(Array.from(adapter.predictMeasurement(state, 'range').data)).toEqual([5]);
        expect(Array.from(adapter.predictMeasurement(state, 'range-rate').data)).toEqual([10]);
        expect(Array.from(adapter.predictMeasurement(state, 'gps').data)).toEqual([3, 4, 0]);
    });

    test('throws for unknown measurement types', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);
        const state = new Vector([1, 2, 3, 4, 5, 6]);

        expect(() => adapter.getMeasurementMatrix(state, 'bad-type')).toThrow('Unknown measurement type');
        expect(() => adapter.predictMeasurement(state, 'bad-type')).toThrow('Unknown measurement type');
    });

    test('returns adapter metadata', () => {
        const adapter = new AdapterClass(createLinearPropagator(), TLE1, TLE2);

        expect(adapter.getMetadata()).toMatchObject({
            name: expectedName,
            accuracy_km: expectedAccuracy,
            velocity_available: true,
            uncertainty_available: false
        });
    });
});
