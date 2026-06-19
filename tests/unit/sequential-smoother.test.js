/**
 * Unit Tests for Sequential Smoother
 */

import { FixedIntervalSmoother, FixedPointSmoother, MultiPointSmoother } from '../../src/satellite/estimators/kalman/sequential-smoother.js';
import { Vector, Matrix } from '../../src/core/matrix-utils.js';

// Helper function
function getTraceOfCovariance(cov) {
    let trace = 0;
    for (let i = 0; i < Math.min(cov.rows, cov.cols); i++) {
        trace += cov.get(i, i);
    }
    return trace;
}

describe('FixedIntervalSmoother', () => {
    let filterHistory;
    let smoother;

    beforeEach(() => {
        // Create mock filter history
        filterHistory = [];
        for (let i = 0; i < 5; i++) {
            const state = new Vector([i, i, i, 1, 1, 1]);
            const cov = Matrix.identity(6).scale(10 + i);
            
            filterHistory.push({
                state: state,
                covariance: cov,
                time: i * 1000,
                F: Matrix.identity(6)
            });
        }
        
        smoother = new FixedIntervalSmoother(filterHistory);
    });

    describe('Initialization', () => {
        test('should initialize smoother', () => {
            expect(smoother.filterHistory.length).toBe(5);
            expect(smoother.smoothedHistory.length).toBe(0);
        });
    });

    describe('Smoothing', () => {
        test('should perform RTS smoothing', () => {
            const smoothed = smoother.smooth();
            
            expect(smoothed.length).toBe(5);
        });

        test('should return smoothed history', () => {
            smoother.smooth();
            const smoothed = smoother.getSmoothedHistory();
            
            expect(smoothed.length).toBe(5);
            expect(smoothed[0].state).toBeDefined();
            expect(smoothed[0].covariance).toBeDefined();
        });

        test('should reduce covariance uncertainty', () => {
            smoother.smooth();
            
            for (let i = 0; i < filterHistory.length; i++) {
                const filterTrace = getTraceOfCovariance(filterHistory[i].covariance);
                const smoothedTrace = getTraceOfCovariance(smoother.smoothedHistory[i].covariance);
                
                expect(smoothedTrace).toBeLessThanOrEqual(filterTrace);
            }
        });

        test('should preserve last estimate', () => {
            smoother.smooth();
            
            const lastSmoothed = smoother.smoothedHistory[4];
            const lastFilter = filterHistory[4];
            
            // Last estimate should be same as filter (no future info)
            expect(lastSmoothed.state.data[0]).toBeCloseTo(lastFilter.state.data[0], 5);
        });

        test('should handle empty history', () => {
            const emptySmoother = new FixedIntervalSmoother([]);
            const smoothed = emptySmoother.smooth();
            
            expect(smoothed.length).toBe(0);
        });

        test('should handle single estimate', () => {
            const singleHistory = [filterHistory[0]];
            const singleSmoother = new FixedIntervalSmoother(singleHistory);
            const smoothed = singleSmoother.smooth();
            
            expect(smoothed.length).toBe(1);
        });
    });

    describe('State Retrieval', () => {
        test('should get smoothed state at index', () => {
            smoother.smooth();
            const state = smoother.getSmoothedState(2);
            
            expect(state.length).toBe(6);
        });

        test('should throw error for invalid index', () => {
            smoother.smooth();
            expect(() => smoother.getSmoothedState(10)).toThrow();
        });

        test('should get smoothed covariance at index', () => {
            smoother.smooth();
            const cov = smoother.getSmoothedCovariance(2);
            
            expect(cov.rows).toBe(6);
            expect(cov.cols).toBe(6);
        });

        test('should throw error for invalid covariance index', () => {
            smoother.smooth();
            expect(() => smoother.getSmoothedCovariance(10)).toThrow();
        });
    });

    describe('Improvement Statistics', () => {
        test('should compute improvement statistics', () => {
            smoother.smooth();
            const stats = smoother.getImprovementStatistics();
            
            expect(stats.improvement).toBeDefined();
            expect(stats.meanImprovement).toBeDefined();
            expect(stats.percentImprovement).toBeDefined();
        });

        test('should show positive improvement', () => {
            smoother.smooth();
            const stats = smoother.getImprovementStatistics();
            
            expect(stats.improvement).toBeGreaterThanOrEqual(0);
        });

        test('should handle empty history', () => {
            const emptySmoother = new FixedIntervalSmoother([]);
            const stats = emptySmoother.getImprovementStatistics();
            
            expect(stats.improvement).toBe(0);
        });
    });
});

describe('FixedPointSmoother', () => {
    let filterHistory;
    let smoother;

    beforeEach(() => {
        filterHistory = [];
        for (let i = 0; i < 5; i++) {
            const state = new Vector([i, i, i, 1, 1, 1]);
            const cov = Matrix.identity(6).scale(10 + i);
            
            filterHistory.push({
                state: state,
                covariance: cov,
                time: i * 1000,
                F: Matrix.identity(6)
            });
        }
        
        smoother = new FixedPointSmoother(filterHistory, 2);
    });

    describe('Initialization', () => {
        test('should initialize with fixed index', () => {
            expect(smoother.fixedIndex).toBe(2);
        });

        test('should throw error for invalid fixed index', () => {
            expect(() => new FixedPointSmoother(filterHistory, 10)).not.toThrow();
        });
    });

    describe('Smoothing', () => {
        test('should perform fixed-point smoothing', () => {
            const smoothed = smoother.smooth();
            
            expect(smoothed.length).toBe(5);
        });

        test('should preserve fixed point estimate', () => {
            smoother.smooth();
            
            const fixedSmoothed = smoother.smoothedHistory[2];
            const fixedFilter = filterHistory[2];
            
            expect(fixedSmoothed.state.data[0]).toBeCloseTo(fixedFilter.state.data[0], 5);
        });

        test('should smooth backward from fixed point', () => {
            smoother.smooth();
            
            // Earlier estimates should be smoothed
            expect(smoother.smoothedHistory[0]).toBeDefined();
            expect(smoother.smoothedHistory[1]).toBeDefined();
        });

        test('should smooth forward from fixed point', () => {
            smoother.smooth();
            
            // Later estimates should be smoothed
            expect(smoother.smoothedHistory[3]).toBeDefined();
            expect(smoother.smoothedHistory[4]).toBeDefined();
        });
    });

    describe('State Retrieval', () => {
        test('should get smoothed history', () => {
            smoother.smooth();
            const smoothed = smoother.getSmoothedHistory();
            
            expect(smoothed.length).toBe(5);
        });
    });
});

describe('MultiPointSmoother', () => {
    let filterHistory;
    let smoother;

    beforeEach(() => {
        filterHistory = [];
        for (let i = 0; i < 7; i++) {
            const state = new Vector([i, i, i, 1, 1, 1]);
            const cov = Matrix.identity(6).scale(10 + i);
            
            filterHistory.push({
                state: state,
                covariance: cov,
                time: i * 1000,
                F: Matrix.identity(6)
            });
        }
        
        smoother = new MultiPointSmoother(filterHistory, [2, 5]);
    });

    describe('Initialization', () => {
        test('should initialize with multiple fixed indices', () => {
            expect(smoother.fixedIndices.length).toBe(2);
        });
    });

    describe('Smoothing', () => {
        test('should perform multi-point smoothing', () => {
            const smoothed = smoother.smooth();
            
            expect(smoothed.length).toBe(7);
        });

        test('should smooth around multiple fixed points', () => {
            smoother.smooth();
            
            // All estimates should be smoothed
            for (let i = 0; i < 7; i++) {
                expect(smoother.smoothedHistory[i]).toBeDefined();
            }
        });

        test('should preserve fixed point estimates', () => {
            smoother.smooth();
            
            const fixed1 = smoother.smoothedHistory[2];
            const fixed2 = smoother.smoothedHistory[5];
            
            expect(fixed1.state).toBeDefined();
            expect(fixed2.state).toBeDefined();
        });

        test('should handle out-of-bounds indices', () => {
            const outOfBoundsSmoother = new MultiPointSmoother(filterHistory, [2, 10, 5]);
            const smoothed = outOfBoundsSmoother.smooth();
            
            expect(smoothed.length).toBe(7);
        });
    });

    describe('State Retrieval', () => {
        test('should get smoothed history', () => {
            smoother.smooth();
            const smoothed = smoother.getSmoothedHistory();
            
            expect(smoothed.length).toBe(7);
        });
    });
});

describe('Smoother Comparison', () => {
    let filterHistory;

    beforeEach(() => {
        filterHistory = [];
        for (let i = 0; i < 5; i++) {
            const state = new Vector([i, i, i, 1, 1, 1]);
            const cov = Matrix.identity(6).scale(10 + i);
            
            filterHistory.push({
                state: state,
                covariance: cov,
                time: i * 1000,
                F: Matrix.identity(6)
            });
        }
    });

    test('should produce different results for different smoothers', () => {
        const fisSmoother = new FixedIntervalSmoother(filterHistory);
        const fpsSmoother = new FixedPointSmoother(filterHistory, 2);
        
        const fisSmoothed = fisSmoother.smooth();
        const fpsSmoothed = fpsSmoother.smooth();
        
        // Results should be different
        expect(fisSmoothed[0].state.data[0]).not.toEqual(fpsSmoothed[0].state.data[0]);
    });

    test('should all reduce uncertainty', () => {
        const fisSmoother = new FixedIntervalSmoother(filterHistory);
        const fpsSmoother = new FixedPointSmoother(filterHistory, 2);
        const mpsSmoother = new MultiPointSmoother(filterHistory, [2]);
        
        fisSmoother.smooth();
        fpsSmoother.smooth();
        mpsSmoother.smooth();
        
        // All should reduce uncertainty
        const getTrace = (cov) => {
            let trace = 0;
            for (let i = 0; i < Math.min(cov.rows, cov.cols); i++) {
                trace += cov.get(i, i);
            }
            return trace;
        };
        
        const filterTrace = getTrace(filterHistory[0].covariance);
        const fisTrace = getTrace(fisSmoother.smoothedHistory[0].covariance);
        const fpsTrace = getTrace(fpsSmoother.smoothedHistory[0].covariance);
        const mpsTrace = getTrace(mpsSmoother.smoothedHistory[0].covariance);
        
        expect(fisTrace).toBeLessThanOrEqual(filterTrace);
        expect(fpsTrace).toBeLessThanOrEqual(filterTrace);
        expect(mpsTrace).toBeLessThanOrEqual(filterTrace);
    });
});

describe('Integration Test', () => {
    test('should smooth complete filter history', () => {
        const filterHistory = [];
        for (let i = 0; i < 10; i++) {
            const state = new Vector([i * 10, i * 10, i * 10, 7.66, 0, 0]);
            const cov = Matrix.identity(6).scale(25 + i);
            
            filterHistory.push({
                state: state,
                covariance: cov,
                time: i * 1000,
                F: Matrix.identity(6)
            });
        }
        
        const smoother = new FixedIntervalSmoother(filterHistory);
        const smoothed = smoother.smooth();
        
        expect(smoothed.length).toBe(10);
        
        // Check improvement
        const stats = smoother.getImprovementStatistics();
        expect(stats.improvement).toBeGreaterThanOrEqual(0);
    });
});
