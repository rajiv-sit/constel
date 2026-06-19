/**
 * Unit Tests for Matrix Utilities
 */

import { Matrix, Vector } from '../../src/core/matrix-utils.js';

describe('Matrix', () => {
    describe('Constructor', () => {
        test('should create matrix with specified dimensions', () => {
            const m = new Matrix(2, 3);
            expect(m.rows).toBe(2);
            expect(m.cols).toBe(3);
            expect(m.data.length).toBe(6);
        });

        test('should initialize with data', () => {
            const data = [1, 2, 3, 4];
            const m = new Matrix(2, 2, data);
            expect(m.get(0, 0)).toBe(1);
            expect(m.get(0, 1)).toBe(2);
            expect(m.get(1, 0)).toBe(3);
            expect(m.get(1, 1)).toBe(4);
        });

        test('should initialize with Float64Array', () => {
            const data = new Float64Array([1, 2, 3, 4]);
            const m = new Matrix(2, 2, data);
            expect(m.data instanceof Float64Array).toBe(true);
        });
    });

    describe('Get/Set', () => {
        let m;

        beforeEach(() => {
            m = new Matrix(2, 2);
        });

        test('should get element', () => {
            m.set(0, 0, 5);
            expect(m.get(0, 0)).toBe(5);
        });

        test('should set element', () => {
            m.set(1, 1, 10);
            expect(m.get(1, 1)).toBe(10);
        });

        test('should handle all positions', () => {
            m.set(0, 1, 2);
            m.set(1, 0, 3);
            expect(m.get(0, 1)).toBe(2);
            expect(m.get(1, 0)).toBe(3);
        });
    });

    describe('Addition', () => {
        test('should add two matrices', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = new Matrix(2, 2, [5, 6, 7, 8]);
            const C = A.add(B);
            
            expect(C.get(0, 0)).toBe(6);
            expect(C.get(0, 1)).toBe(8);
            expect(C.get(1, 0)).toBe(10);
            expect(C.get(1, 1)).toBe(12);
        });

        test('should throw error for dimension mismatch', () => {
            const A = new Matrix(2, 2);
            const B = new Matrix(3, 3);
            expect(() => A.add(B)).toThrow();
        });
    });

    describe('Subtraction', () => {
        test('should subtract two matrices', () => {
            const A = new Matrix(2, 2, [5, 6, 7, 8]);
            const B = new Matrix(2, 2, [1, 2, 3, 4]);
            const C = A.subtract(B);
            
            expect(C.get(0, 0)).toBe(4);
            expect(C.get(0, 1)).toBe(4);
            expect(C.get(1, 0)).toBe(4);
            expect(C.get(1, 1)).toBe(4);
        });
    });

    describe('Multiplication', () => {
        test('should multiply two matrices', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = new Matrix(2, 2, [5, 6, 7, 8]);
            const C = A.multiply(B);
            
            expect(C.get(0, 0)).toBeCloseTo(19, 5);
            expect(C.get(0, 1)).toBeCloseTo(22, 5);
            expect(C.get(1, 0)).toBeCloseTo(43, 5);
            expect(C.get(1, 1)).toBeCloseTo(50, 5);
        });

        test('should throw error for dimension mismatch', () => {
            const A = new Matrix(2, 3);
            const B = new Matrix(2, 2);
            expect(() => A.multiply(B)).toThrow();
        });

        test('should multiply 3x3 matrices', () => {
            const A = new Matrix(3, 3, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
            const B = new Matrix(3, 3, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
            const C = A.multiply(B);
            
            // Identity * B = B
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    expect(C.get(i, j)).toBeCloseTo(B.get(i, j), 5);
                }
            }
        });
    });

    describe('Scaling', () => {
        test('should scale matrix by scalar', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = A.scale(2);
            
            expect(B.get(0, 0)).toBe(2);
            expect(B.get(0, 1)).toBe(4);
            expect(B.get(1, 0)).toBe(6);
            expect(B.get(1, 1)).toBe(8);
        });

        test('should scale by zero', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = A.scale(0);
            
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 2; j++) {
                    expect(B.get(i, j)).toBe(0);
                }
            }
        });
    });

    describe('Transpose', () => {
        test('should transpose matrix', () => {
            const A = new Matrix(2, 3, [1, 2, 3, 4, 5, 6]);
            const B = A.transpose();
            
            expect(B.rows).toBe(3);
            expect(B.cols).toBe(2);
            expect(B.get(0, 0)).toBe(1);
            expect(B.get(1, 0)).toBe(2);
            expect(B.get(2, 0)).toBe(3);
            expect(B.get(0, 1)).toBe(4);
        });

        test('should transpose square matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = A.transpose();
            
            expect(B.get(0, 0)).toBe(1);
            expect(B.get(0, 1)).toBe(3);
            expect(B.get(1, 0)).toBe(2);
            expect(B.get(1, 1)).toBe(4);
        });
    });

    describe('Inverse', () => {
        test('should invert 2x2 matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const Ainv = A.inverse();
            const I = A.multiply(Ainv);
            
            expect(I.get(0, 0)).toBeCloseTo(1, 5);
            expect(I.get(0, 1)).toBeCloseTo(0, 5);
            expect(I.get(1, 0)).toBeCloseTo(0, 5);
            expect(I.get(1, 1)).toBeCloseTo(1, 5);
        });

        test('should throw error for singular matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 2, 4]); // Singular
            expect(() => A.inverse()).toThrow();
        });

        test('should invert identity matrix', () => {
            const I = Matrix.identity(3);
            const Iinv = I.inverse();
            
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    expect(Iinv.get(i, j)).toBeCloseTo(I.get(i, j), 5);
                }
            }
        });
    });

    describe('Determinant', () => {
        test('should compute determinant of 1x1 matrix', () => {
            const A = new Matrix(1, 1, [5]);
            expect(A.determinant()).toBe(5);
        });

        test('should compute determinant of 2x2 matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            expect(A.determinant()).toBeCloseTo(-2, 5);
        });

        test('should compute determinant of 3x3 matrix', () => {
            const A = new Matrix(3, 3, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
            expect(A.determinant()).toBeCloseTo(1, 5);
        });

        test('should throw error for non-square matrix', () => {
            const A = new Matrix(2, 3);
            expect(() => A.determinant()).toThrow();
        });
    });

    describe('Cholesky Decomposition', () => {
        test('should decompose positive definite matrix', () => {
            const A = new Matrix(2, 2, [4, 2, 2, 3]);
            const L = A.choleskyDecomposition();
            
            expect(L.rows).toBe(2);
            expect(L.cols).toBe(2);
            
            // Verify L * L^T = A
            const LT = L.transpose();
            const A_reconstructed = L.multiply(LT);
            
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 2; j++) {
                    expect(A_reconstructed.get(i, j)).toBeCloseTo(A.get(i, j), 5);
                }
            }
        });

        test('should throw error for non-positive definite matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 2, 1]); // Not positive definite
            expect(() => A.choleskyDecomposition()).toThrow();
        });
    });

    describe('QR Decomposition', () => {
        test('should decompose matrix', () => {
            const A = new Matrix(3, 2, [1, 2, 3, 4, 5, 6]);
            const { Q, R } = A.qrDecomposition();
            
            expect(Q.rows).toBe(3);
            expect(Q.cols).toBe(2);
            expect(R.rows).toBe(2);
            expect(R.cols).toBe(2);
            
            // Verify Q * R = A
            const A_reconstructed = Q.multiply(R);
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 2; j++) {
                    expect(A_reconstructed.get(i, j)).toBeCloseTo(A.get(i, j), 4);
                }
            }
        });
    });

    describe('Clone', () => {
        test('should clone matrix', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = A.clone();
            
            expect(B.rows).toBe(A.rows);
            expect(B.cols).toBe(A.cols);
            expect(B.data).not.toBe(A.data);
            
            for (let i = 0; i < A.data.length; i++) {
                expect(B.data[i]).toBe(A.data[i]);
            }
        });

        test('should create independent clone', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const B = A.clone();
            
            B.set(0, 0, 99);
            expect(A.get(0, 0)).toBe(1);
            expect(B.get(0, 0)).toBe(99);
        });
    });

    describe('Static Methods', () => {
        test('should create identity matrix', () => {
            const I = Matrix.identity(3);
            
            for (let i = 0; i < 3; i++) {
                for (let j = 0; j < 3; j++) {
                    const expected = i === j ? 1 : 0;
                    expect(I.get(i, j)).toBe(expected);
                }
            }
        });

        test('should create zero matrix', () => {
            const Z = Matrix.zeros(2, 3);
            
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 3; j++) {
                    expect(Z.get(i, j)).toBe(0);
                }
            }
        });

        test('should create ones matrix', () => {
            const O = Matrix.ones(2, 3);
            
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 3; j++) {
                    expect(O.get(i, j)).toBe(1);
                }
            }
        });
    });

    describe('toArray', () => {
        test('should convert to 2D array', () => {
            const A = new Matrix(2, 2, [1, 2, 3, 4]);
            const arr = A.toArray();
            
            expect(arr).toEqual([[1, 2], [3, 4]]);
        });
    });
});

describe('Vector', () => {
    describe('Constructor', () => {
        test('should create vector from array', () => {
            const v = new Vector([1, 2, 3]);
            expect(v.length).toBe(3);
            expect(v.getElement(0)).toBe(1);
            expect(v.getElement(1)).toBe(2);
            expect(v.getElement(2)).toBe(3);
        });

        test('should create vector from Float64Array', () => {
            const data = new Float64Array([1, 2, 3]);
            const v = new Vector(data);
            expect(v.length).toBe(3);
        });
    });

    describe('Magnitude', () => {
        test('should compute magnitude', () => {
            const v = new Vector([3, 4]);
            expect(v.magnitude()).toBeCloseTo(5, 5);
        });

        test('should compute magnitude of 3D vector', () => {
            const v = new Vector([1, 2, 2]);
            expect(v.magnitude()).toBeCloseTo(3, 5);
        });

        test('should compute magnitude of zero vector', () => {
            const v = new Vector([0, 0, 0]);
            expect(v.magnitude()).toBe(0);
        });
    });

    describe('Dot Product', () => {
        test('should compute dot product', () => {
            const v1 = new Vector([1, 2, 3]);
            const v2 = new Vector([4, 5, 6]);
            expect(v1.dot(v2)).toBeCloseTo(32, 5);
        });

        test('should throw error for dimension mismatch', () => {
            const v1 = new Vector([1, 2]);
            const v2 = new Vector([1, 2, 3]);
            expect(() => v1.dot(v2)).toThrow();
        });

        test('should compute dot product of orthogonal vectors', () => {
            const v1 = new Vector([1, 0, 0]);
            const v2 = new Vector([0, 1, 0]);
            expect(v1.dot(v2)).toBeCloseTo(0, 5);
        });
    });

    describe('Outer Product', () => {
        test('should compute outer product', () => {
            const v1 = new Vector([1, 2]);
            const v2 = new Vector([3, 4]);
            const M = v1.outerProduct(v2);
            
            expect(M.rows).toBe(2);
            expect(M.cols).toBe(2);
            expect(M.get(0, 0)).toBe(3);
            expect(M.get(0, 1)).toBe(4);
            expect(M.get(1, 0)).toBe(6);
            expect(M.get(1, 1)).toBe(8);
        });
    });

    describe('Normalize', () => {
        test('should normalize vector', () => {
            const v = new Vector([3, 4]);
            const vn = v.normalize();
            
            expect(vn.magnitude()).toBeCloseTo(1, 5);
            expect(vn.getElement(0)).toBeCloseTo(0.6, 5);
            expect(vn.getElement(1)).toBeCloseTo(0.8, 5);
        });

        test('should throw error for zero vector', () => {
            const v = new Vector([0, 0, 0]);
            expect(() => v.normalize()).toThrow();
        });
    });

    describe('Clone', () => {
        test('should clone vector', () => {
            const v1 = new Vector([1, 2, 3]);
            const v2 = v1.clone();
            
            expect(v2.length).toBe(v1.length);
            expect(v2.data).not.toBe(v1.data);
            
            v2.setElement(0, 99);
            expect(v1.getElement(0)).toBe(1);
            expect(v2.getElement(0)).toBe(99);
        });
    });
});
