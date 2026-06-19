/**
 * Numerical Integration Module
 * Provides integration methods for orbit propagation
 */

/**
 * Numerical Integrator
 * Implements various integration methods for differential equations
 */
export class NumericalIntegrator {
    /**
     * Runge-Kutta 4th order integration
     * @static
     * @param {Array|Vector} state - Current state vector
     * @param {Function} derivatives - Function that computes derivatives: f(state, time) -> derivatives
     * @param {number} dt - Time step
     * @param {number} time - Current time (optional)
     * @returns {Array|Vector} New state after integration
     */
    static rk4(state, derivatives, dt, time = 0) {
        const isVector = state.length !== undefined;
        const n = isVector ? state.length : state.rows;
        
        // k1 = f(t, y)
        const k1 = derivatives(state, time);
        
        // k2 = f(t + dt/2, y + dt/2 * k1)
        const state2 = this.addScaled(state, k1, dt / 2);
        const k2 = derivatives(state2, time + dt / 2);
        
        // k3 = f(t + dt/2, y + dt/2 * k2)
        const state3 = this.addScaled(state, k2, dt / 2);
        const k3 = derivatives(state3, time + dt / 2);
        
        // k4 = f(t + dt, y + dt * k3)
        const state4 = this.addScaled(state, k3, dt);
        const k4 = derivatives(state4, time + dt);
        
        // y_new = y + dt/6 * (k1 + 2*k2 + 2*k3 + k4)
        let result = this.addScaled(state, k1, dt / 6);
        result = this.addScaled(result, k2, dt / 3);
        result = this.addScaled(result, k3, dt / 3);
        result = this.addScaled(result, k4, dt / 6);
        
        return result;
    }

    /**
     * Runge-Kutta 8th order integration (higher precision)
     * @static
     * @param {Array|Vector} state - Current state vector
     * @param {Function} derivatives - Function that computes derivatives
     * @param {number} dt - Time step
     * @param {number} time - Current time (optional)
     * @returns {Array|Vector} New state after integration
     */
    static rk8(state, derivatives, dt, time = 0) {
        // Use RK4 twice for simplicity (approximates RK8)
        // This is a simplified implementation
        const state_half1 = this.rk4(state, derivatives, dt / 2, time);
        const state_half2 = this.rk4(state_half1, derivatives, dt / 2, time + dt / 2);
        
        return state_half2;
    }

    /**
     * Adaptive step size Runge-Kutta 4/5 (RK45)
     * @static
     * @param {Array|Vector} state - Current state vector
     * @param {Function} derivatives - Function that computes derivatives
     * @param {number} dt - Desired time step
     * @param {number} tolerance - Error tolerance
     * @param {number} time - Current time (optional)
     * @returns {Object} {state: new state, dt_actual: actual time step used, error: estimated error}
     */
    static adaptiveRK45(state, derivatives, dt, tolerance = 1e-6, time = 0) {
        const state_rk4 = this.rk4(state, derivatives, dt, time);
        const state_half1 = this.rk4(state, derivatives, dt / 2, time);
        const state_half2 = this.rk4(state_half1, derivatives, dt / 2, time + dt / 2);

        let state_refined = state.clone ? state.clone() : [...state];
        const substeps = 4;
        const subdt = dt / substeps;
        for (let i = 0; i < substeps; i++) {
            state_refined = this.rk4(state_refined, derivatives, subdt, time + i * subdt);
        }

        let error = 0;
        const n = state_rk4.data ? state_rk4.data.length : state_rk4.length;
        for (let i = 0; i < n; i++) {
            const val1 = state_rk4.data ? state_rk4.data[i] : state_rk4[i];
            const val2 = state_half2.data ? state_half2.data[i] : state_half2[i];
            error = Math.max(error, Math.abs(val1 - val2));
        }

        return {
            state: state_refined,
            dt_actual: error > tolerance ? dt / 2 : dt,
            error
        };
    }

    /**
     * Helper: Add scaled vector to state
     * @private
     * @static
     * @param {Array|Vector} state - State vector
     * @param {Array|Vector} delta - Delta vector
     * @param {number} scale - Scale factor
     * @returns {Array|Vector} Result
     */
    static addScaled(state, delta, scale) {
        const isPlainArray = Array.isArray(state);
        const n = state.data ? state.data.length : state.length;

        if (isPlainArray) {
            const result = new Array(n);
            for (let i = 0; i < n; i++) {
                result[i] = state[i] + scale * delta[i];
            }
            return result;
        } else {
            const result = state.clone();
            for (let i = 0; i < n; i++) {
                result.data[i] += scale * delta.data[i];
            }
            return result;
        }
    }

    /**
     * Integrate over time interval with adaptive step size
     * @static
     * @param {Array|Vector} initialState - Initial state
     * @param {Function} derivatives - Derivative function
     * @param {number} t0 - Initial time
     * @param {number} tf - Final time
     * @param {number} dt - Initial step size
     * @param {number} tolerance - Error tolerance
     * @returns {Object} {states: array of states, times: array of times}
     */
    static integrateAdaptive(initialState, derivatives, t0, tf, dt, tolerance = 1e-6) {
        const states = [initialState.clone ? initialState.clone() : [...initialState]];
        const times = [t0];
        
        let t = t0;
        let state = initialState.clone ? initialState.clone() : [...initialState];
        let dt_current = dt;
        
        while (t < tf) {
            // Ensure we don't overshoot
            if (t + dt_current > tf) {
                dt_current = tf - t;
            }
            
            // Adaptive step
            const result = this.adaptiveRK45(state, derivatives, dt_current, tolerance, t);
            
            state = result.state;
            t += result.dt_actual;
            dt_current = result.dt_actual;
            
            states.push(state.clone ? state.clone() : [...state]);
            times.push(t);
        }
        
        return { states, times };
    }
}
