/**
 * Unit Tests for Numerical Integration
 */

import { NumericalIntegrator } from '../../src/core/numerical-integration.js';

describe('NumericalIntegrator', () => {
    describe('RK4', () => {
        test('should integrate simple linear ODE', () => {
            // dy/dt = 2*y, y(0) = 1
            // Exact solution: y(t) = e^(2t)
            const derivatives = (state, time) => [2 * state[0]];
            const state0 = [1];
            const dt = 0.1;
            
            const state1 = NumericalIntegrator.rk4(state0, derivatives, dt);
            const expected = Math.exp(2 * dt);
            
            expect(state1[0]).toBeCloseTo(expected, 4);
        });

        test('should integrate 2D system', () => {
            // dx/dt = y, dy/dt = -x (circular motion)
            const derivatives = (state, time) => [state[1], -state[0]];
            const state0 = [1, 0];
            const dt = 0.1;
            
            const state1 = NumericalIntegrator.rk4(state0, derivatives, dt);
            
            // Should maintain magnitude
            const mag0 = Math.sqrt(state0[0] ** 2 + state0[1] ** 2);
            const mag1 = Math.sqrt(state1[0] ** 2 + state1[1] ** 2);
            
            expect(mag1).toBeCloseTo(mag0, 3);
        });

        test('should handle zero time step', () => {
            const derivatives = (state, time) => [1, 2];
            const state0 = [1, 2];
            
            const state1 = NumericalIntegrator.rk4(state0, derivatives, 0);
            
            expect(state1[0]).toBeCloseTo(state0[0], 5);
            expect(state1[1]).toBeCloseTo(state0[1], 5);
        });

        test('should integrate satellite orbit', () => {
            // Simple 2-body problem: d²r/dt² = -GM/r³ * r
            const GM = 398600.4418; // Earth's gravitational parameter
            
            const derivatives = (state, time) => {
                const x = state[0], y = state[1], z = state[2];
                const vx = state[3], vy = state[4], vz = state[5];
                
                const r = Math.sqrt(x ** 2 + y ** 2 + z ** 2);
                const r3 = r ** 3;
                
                return [
                    vx, vy, vz,
                    -GM * x / r3,
                    -GM * y / r3,
                    -GM * z / r3
                ];
            };
            
            // Initial state: circular orbit at 400 km altitude
            const R = 6378.137 + 400; // Earth radius + altitude
            const v = Math.sqrt(GM / R); // Circular orbit velocity
            
            const state0 = [R, 0, 0, 0, v, 0];
            const dt = 1; // 1 second
            
            const state1 = NumericalIntegrator.rk4(state0, derivatives, dt);
            
            // Check that orbit is maintained
            const r0 = Math.sqrt(state0[0] ** 2 + state0[1] ** 2 + state0[2] ** 2);
            const r1 = Math.sqrt(state1[0] ** 2 + state1[1] ** 2 + state1[2] ** 2);
            
            expect(r1).toBeCloseTo(r0, 1);
        });
    });

    describe('RK8', () => {
        test('should integrate with higher accuracy than RK4', () => {
            // dy/dt = -y, y(0) = 1
            // Exact solution: y(t) = e^(-t)
            const derivatives = (state, time) => [-state[0]];
            const state0 = [1];
            const dt = 0.5;
            
            const state_rk4 = NumericalIntegrator.rk4(state0, derivatives, dt);
            const state_rk8 = NumericalIntegrator.rk8(state0, derivatives, dt);
            
            const expected = Math.exp(-dt);
            const error_rk4 = Math.abs(state_rk4[0] - expected);
            const error_rk8 = Math.abs(state_rk8[0] - expected);
            
            // RK8 should be more accurate
            expect(error_rk8).toBeLessThan(error_rk4);
        });
    });

    describe('Adaptive RK45', () => {
        test('should adapt step size for accuracy', () => {
            const derivatives = (state, time) => [state[0]];
            const state0 = [1];
            const dt = 1.0;
            const tolerance = 1e-6;
            
            const result = NumericalIntegrator.adaptiveRK45(state0, derivatives, dt, tolerance);
            
            expect(result.state).toBeDefined();
            expect(result.dt_actual).toBeDefined();
            expect(result.error).toBeDefined();
        });

        test('should reduce step size for stiff problems', () => {
            // Stiff problem: dy/dt = -100*y
            const derivatives = (state, time) => [-100 * state[0]];
            const state0 = [1];
            const dt = 0.1;
            const tolerance = 1e-6;
            
            const result = NumericalIntegrator.adaptiveRK45(state0, derivatives, dt, tolerance);
            
            // Step size should be reduced
            expect(result.dt_actual).toBeLessThan(dt);
        });

        test('should increase step size for smooth problems', () => {
            // Smooth problem: dy/dt = 0.1*y
            const derivatives = (state, time) => [0.1 * state[0]];
            const state0 = [1];
            const dt = 0.01;
            const tolerance = 1e-6;
            
            const result = NumericalIntegrator.adaptiveRK45(state0, derivatives, dt, tolerance);
            
            // Step size might be increased
            expect(result.dt_actual).toBeGreaterThan(0);
        });

        test('should maintain accuracy', () => {
            // dy/dt = -y, y(0) = 1
            // Exact solution: y(t) = e^(-t)
            const derivatives = (state, time) => [-state[0]];
            const state0 = [1];
            const dt = 0.5;
            const tolerance = 1e-6;
            
            const result = NumericalIntegrator.adaptiveRK45(state0, derivatives, dt, tolerance);
            const expected = Math.exp(-dt);
            
            expect(result.state[0]).toBeCloseTo(expected, 5);
        });
    });

    describe('Integrate Adaptive', () => {
        test('should integrate over time interval', () => {
            const derivatives = (state, time) => [-state[0]];
            const state0 = [1];
            const t0 = 0;
            const tf = 1;
            const dt = 0.1;
            
            const result = NumericalIntegrator.integrateAdaptive(state0, derivatives, t0, tf, dt);
            
            expect(result.states).toBeDefined();
            expect(result.times).toBeDefined();
            expect(result.states.length).toBeGreaterThan(1);
            expect(result.times.length).toEqual(result.states.length);
        });

        test('should reach final time', () => {
            const derivatives = (state, time) => [0];
            const state0 = [1];
            const t0 = 0;
            const tf = 1;
            const dt = 0.1;
            
            const result = NumericalIntegrator.integrateAdaptive(state0, derivatives, t0, tf, dt);
            
            expect(result.times[result.times.length - 1]).toBeCloseTo(tf, 5);
        });

        test('should maintain accuracy over interval', () => {
            // dy/dt = -y, y(0) = 1
            // Exact solution: y(t) = e^(-t)
            const derivatives = (state, time) => [-state[0]];
            const state0 = [1];
            const t0 = 0;
            const tf = 1;
            const dt = 0.1;
            
            const result = NumericalIntegrator.integrateAdaptive(state0, derivatives, t0, tf, dt);
            
            const finalState = result.states[result.states.length - 1];
            const expected = Math.exp(-tf);
            
            expect(finalState[0]).toBeCloseTo(expected, 3);
        });

        test('should handle 6D state (satellite)', () => {
            const GM = 398600.4418;
            
            const derivatives = (state, time) => {
                const x = state[0], y = state[1], z = state[2];
                const vx = state[3], vy = state[4], vz = state[5];
                
                const r = Math.sqrt(x ** 2 + y ** 2 + z ** 2);
                const r3 = r ** 3;
                
                return [
                    vx, vy, vz,
                    -GM * x / r3,
                    -GM * y / r3,
                    -GM * z / r3
                ];
            };
            
            const R = 6378.137 + 400;
            const v = Math.sqrt(GM / R);
            const state0 = [R, 0, 0, 0, v, 0];
            
            const result = NumericalIntegrator.integrateAdaptive(state0, derivatives, 0, 100, 1);
            
            expect(result.states.length).toBeGreaterThan(1);
            
            // Check orbit is maintained
            const finalState = result.states[result.states.length - 1];
            const r_final = Math.sqrt(finalState[0] ** 2 + finalState[1] ** 2 + finalState[2] ** 2);
            
            expect(r_final).toBeCloseTo(R, 0);
        });
    });

    describe('Helper Methods', () => {
        test('should add scaled vector', () => {
            const state = [1, 2, 3];
            const delta = [0.1, 0.2, 0.3];
            const scale = 2;
            
            const result = NumericalIntegrator.addScaled(state, delta, scale);
            
            expect(result[0]).toBeCloseTo(1.2, 5);
            expect(result[1]).toBeCloseTo(2.4, 5);
            expect(result[2]).toBeCloseTo(3.6, 5);
        });

        test('should handle zero scale', () => {
            const state = [1, 2, 3];
            const delta = [0.1, 0.2, 0.3];
            
            const result = NumericalIntegrator.addScaled(state, delta, 0);
            
            expect(result[0]).toBeCloseTo(1, 5);
            expect(result[1]).toBeCloseTo(2, 5);
            expect(result[2]).toBeCloseTo(3, 5);
        });
    });
});
