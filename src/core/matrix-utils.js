/**
 * Matrix Utilities Module
 * Provides matrix operations for Kalman filtering
 */

export class Matrix {
    /**
     * Constructor
     * @param {number} rows - Number of rows
     * @param {number} cols - Number of columns
     * @param {Float64Array|Array} data - Matrix data (row-major order)
     */
    constructor(rows, cols, data = null) {
        this.rows = rows;
        this.cols = cols;
        this.data = data instanceof Float64Array ? data : new Float64Array(data || rows * cols);
    }

    /**
     * Get element at (i, j)
     * @param {number} i - Row index
     * @param {number} j - Column index
     * @returns {number} Element value
     */
    get(i, j) {
        return this.data[i * this.cols + j];
    }

    /**
     * Set element at (i, j)
     * @param {number} i - Row index
     * @param {number} j - Column index
     * @param {number} value - Element value
     */
    set(i, j, value) {
        this.data[i * this.cols + j] = value;
    }

    /**
     * Add two matrices
     * @param {Matrix} other - Matrix to add
     * @returns {Matrix} Result matrix
     */
    add(other) {
        if (this.rows !== other.rows || this.cols !== other.cols) {
            throw new Error('Matrix dimensions must match for addition');
        }
        const result = new Matrix(this.rows, this.cols);
        for (let i = 0; i < this.data.length; i++) {
            result.data[i] = this.data[i] + other.data[i];
        }
        return result;
    }

    /**
     * Subtract two matrices
     * @param {Matrix} other - Matrix to subtract
     * @returns {Matrix} Result matrix
     */
    subtract(other) {
        if (this.rows !== other.rows || this.cols !== other.cols) {
            throw new Error('Matrix dimensions must match for subtraction');
        }
        const result = new Matrix(this.rows, this.cols);
        for (let i = 0; i < this.data.length; i++) {
            result.data[i] = this.data[i] - other.data[i];
        }
        return result;
    }

    /**
     * Multiply two matrices
     * @param {Matrix} other - Matrix to multiply
     * @returns {Matrix} Result matrix
     */
    multiply(other) {
        if (this.cols !== other.rows) {
            throw new Error('Matrix dimensions incompatible for multiplication');
        }
        const result = new Matrix(this.rows, other.cols);
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < other.cols; j++) {
                let sum = 0;
                for (let k = 0; k < this.cols; k++) {
                    sum += this.get(i, k) * other.get(k, j);
                }
                result.set(i, j, sum);
            }
        }
        return result;
    }

    /**
     * Scale matrix by scalar
     * @param {number} scalar - Scalar value
     * @returns {Matrix} Scaled matrix
     */
    scale(scalar) {
        const result = new Matrix(this.rows, this.cols);
        for (let i = 0; i < this.data.length; i++) {
            result.data[i] = this.data[i] * scalar;
        }
        return result;
    }

    /**
     * Transpose matrix
     * @returns {Matrix} Transposed matrix
     */
    transpose() {
        const result = new Matrix(this.cols, this.rows);
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                result.set(j, i, this.get(i, j));
            }
        }
        return result;
    }

    /**
     * Compute matrix inverse (Gauss-Jordan elimination)
     * @returns {Matrix} Inverse matrix
     */
    inverse() {
        if (this.rows !== this.cols) {
            throw new Error('Matrix must be square for inversion');
        }

        const n = this.rows;
        const A = this.clone();
        const I = Matrix.identity(n);

        // Gauss-Jordan elimination
        for (let i = 0; i < n; i++) {
            // Find pivot
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(A.get(k, i)) > Math.abs(A.get(maxRow, i))) {
                    maxRow = k;
                }
            }

            // Swap rows
            if (maxRow !== i) {
                for (let j = 0; j < n; j++) {
                    [A.data[i * n + j], A.data[maxRow * n + j]] = 
                    [A.data[maxRow * n + j], A.data[i * n + j]];
                    [I.data[i * n + j], I.data[maxRow * n + j]] = 
                    [I.data[maxRow * n + j], I.data[i * n + j]];
                }
            }

            // Check for singular matrix
            if (Math.abs(A.get(i, i)) < 1e-10) {
                throw new Error('Matrix is singular and cannot be inverted');
            }

            // Scale pivot row
            const pivot = A.get(i, i);
            for (let j = 0; j < n; j++) {
                A.set(i, j, A.get(i, j) / pivot);
                I.set(i, j, I.get(i, j) / pivot);
            }

            // Eliminate column
            for (let k = 0; k < n; k++) {
                if (k !== i) {
                    const factor = A.get(k, i);
                    for (let j = 0; j < n; j++) {
                        A.set(k, j, A.get(k, j) - factor * A.get(i, j));
                        I.set(k, j, I.get(k, j) - factor * I.get(i, j));
                    }
                }
            }
        }

        return I;
    }

    /**
     * Compute determinant
     * @returns {number} Determinant value
     */
    determinant() {
        if (this.rows !== this.cols) {
            throw new Error('Matrix must be square for determinant');
        }

        const n = this.rows;
        if (n === 1) return this.get(0, 0);
        if (n === 2) return this.get(0, 0) * this.get(1, 1) - this.get(0, 1) * this.get(1, 0);

        let det = 0;
        for (let j = 0; j < n; j++) {
            det += (j % 2 === 0 ? 1 : -1) * this.get(0, j) * this.minor(0, j).determinant();
        }
        return det;
    }

    /**
     * Get minor matrix (remove row i and column j)
     * @private
     * @param {number} row - Row to remove
     * @param {number} col - Column to remove
     * @returns {Matrix} Minor matrix
     */
    minor(row, col) {
        const result = new Matrix(this.rows - 1, this.cols - 1);
        let resultRow = 0;
        for (let i = 0; i < this.rows; i++) {
            if (i === row) continue;
            let resultCol = 0;
            for (let j = 0; j < this.cols; j++) {
                if (j === col) continue;
                result.set(resultRow, resultCol, this.get(i, j));
                resultCol++;
            }
            resultRow++;
        }
        return result;
    }

    /**
     * Cholesky decomposition (A = L * L^T)
     * @returns {Matrix} Lower triangular matrix L
     */
    choleskyDecomposition() {
        if (this.rows !== this.cols) {
            throw new Error('Matrix must be square for Cholesky decomposition');
        }

        const n = this.rows;
        const L = new Matrix(n, n);

        for (let i = 0; i < n; i++) {
            for (let j = 0; j <= i; j++) {
                let sum = 0;
                for (let k = 0; k < j; k++) {
                    sum += L.get(i, k) * L.get(j, k);
                }

                if (i === j) {
                    const val = this.get(i, i) - sum;
                    if (val < 0) {
                        throw new Error('Matrix is not positive definite');
                    }
                    L.set(i, j, Math.sqrt(val));
                } else {
                    L.set(i, j, (this.get(i, j) - sum) / L.get(j, j));
                }
            }
        }

        return L;
    }

    /**
     * QR decomposition (A = Q * R)
     * @returns {Object} {Q: orthogonal matrix, R: upper triangular matrix}
     */
    qrDecomposition() {
        const m = this.rows;
        const n = this.cols;
        const Q = new Matrix(m, n);
        const R = new Matrix(n, n);

        // Gram-Schmidt orthogonalization
        for (let j = 0; j < n; j++) {
            // Get column j
            let v = new Matrix(m, 1);
            for (let i = 0; i < m; i++) {
                v.set(i, 0, this.get(i, j));
            }

            // Orthogonalize against previous columns
            for (let i = 0; i < j; i++) {
                let q = new Matrix(m, 1);
                for (let k = 0; k < m; k++) {
                    q.set(k, 0, Q.get(k, i));
                }

                // Compute dot product
                let dot = 0;
                for (let k = 0; k < m; k++) {
                    dot += v.get(k, 0) * q.get(k, 0);
                }

                R.set(i, j, dot);

                // Subtract projection
                for (let k = 0; k < m; k++) {
                    v.set(k, 0, v.get(k, 0) - dot * q.get(k, 0));
                }
            }

            // Normalize
            let norm = 0;
            for (let i = 0; i < m; i++) {
                norm += v.get(i, 0) * v.get(i, 0);
            }
            norm = Math.sqrt(norm);

            R.set(j, j, norm);

            for (let i = 0; i < m; i++) {
                Q.set(i, j, v.get(i, 0) / norm);
            }
        }

        return { Q, R };
    }

    /**
     * Clone matrix
     * @returns {Matrix} Cloned matrix
     */
    clone() {
        return new Matrix(this.rows, this.cols, new Float64Array(this.data));
    }

    /**
     * Convert to array
     * @returns {Array} 2D array representation
     */
    toArray() {
        const result = [];
        for (let i = 0; i < this.rows; i++) {
            const row = [];
            for (let j = 0; j < this.cols; j++) {
                row.push(this.get(i, j));
            }
            result.push(row);
        }
        return result;
    }

    /**
     * Create identity matrix
     * @static
     * @param {number} n - Size of matrix
     * @returns {Matrix} Identity matrix
     */
    static identity(n) {
        const result = new Matrix(n, n);
        for (let i = 0; i < n; i++) {
            result.set(i, i, 1);
        }
        return result;
    }

    /**
     * Create zero matrix
     * @static
     * @param {number} rows - Number of rows
     * @param {number} cols - Number of columns
     * @returns {Matrix} Zero matrix
     */
    static zeros(rows, cols) {
        return new Matrix(rows, cols);
    }

    /**
     * Create matrix of ones
     * @static
     * @param {number} rows - Number of rows
     * @param {number} cols - Number of columns
     * @returns {Matrix} Matrix of ones
     */
    static ones(rows, cols) {
        const result = new Matrix(rows, cols);
        for (let i = 0; i < result.data.length; i++) {
            result.data[i] = 1;
        }
        return result;
    }
}

/**
 * Vector class (special case of Matrix)
 */
export class Vector extends Matrix {
    /**
     * Constructor
     * @param {Array|Float64Array} data - Vector data
     */
    constructor(data = []) {
        const arr = data instanceof Float64Array ? data : new Float64Array(data);
        super(arr.length, 1, arr);
    }

    /**
     * Get vector length
     * @returns {number} Length
     */
    get length() {
        return this.rows;
    }

    /**
     * Get element at index
     * @param {number} i - Index
     * @returns {number} Element value
     */
    getElement(i) {
        return this.data[i];
    }

    /**
     * Set element at index
     * @param {number} i - Index
     * @param {number} value - Element value
     */
    setElement(i, value) {
        this.data[i] = value;
    }

    /**
     * Add two vectors
     * @param {Vector} other - Vector to add
     * @returns {Vector} Result vector
     */
    add(other) {
        const otherLength = other.length ?? (other.cols === 1 ? other.rows : undefined);
        if (this.length !== otherLength) {
            throw new Error('Vector dimensions must match for addition');
        }
        const result = new Vector(new Float64Array(this.length));
        for (let i = 0; i < this.length; i++) {
            result.data[i] = this.data[i] + other.data[i];
        }
        return result;
    }

    /**
     * Subtract two vectors
     * @param {Vector} other - Vector to subtract
     * @returns {Vector} Result vector
     */
    subtract(other) {
        const otherLength = other.length ?? (other.cols === 1 ? other.rows : undefined);
        if (this.length !== otherLength) {
            throw new Error('Vector dimensions must match for subtraction');
        }
        const result = new Vector(new Float64Array(this.length));
        for (let i = 0; i < this.length; i++) {
            result.data[i] = this.data[i] - other.data[i];
        }
        return result;
    }

    /**
     * Scale vector by scalar
     * @param {number} scalar - Scalar value
     * @returns {Vector} Scaled vector
     */
    scale(scalar) {
        const result = new Vector(new Float64Array(this.length));
        for (let i = 0; i < this.length; i++) {
            result.data[i] = this.data[i] * scalar;
        }
        return result;
    }

    /**
     * Compute vector magnitude
     * @returns {number} Magnitude
     */
    magnitude() {
        let sum = 0;
        for (let i = 0; i < this.data.length; i++) {
            sum += this.data[i] * this.data[i];
        }
        return Math.sqrt(sum);
    }

    /**
     * Compute dot product
     * @param {Vector} other - Other vector
     * @returns {number} Dot product
     */
    dot(other) {
        if (this.length !== other.length) {
            throw new Error('Vector dimensions must match for dot product');
        }
        let sum = 0;
        for (let i = 0; i < this.length; i++) {
            sum += this.data[i] * other.data[i];
        }
        return sum;
    }

    /**
     * Compute outer product
     * @param {Vector} other - Other vector
     * @returns {Matrix} Outer product matrix
     */
    outerProduct(other) {
        const result = new Matrix(this.length, other.length);
        for (let i = 0; i < this.length; i++) {
            for (let j = 0; j < other.length; j++) {
                result.set(i, j, this.data[i] * other.data[j]);
            }
        }
        return result;
    }

    /**
     * Normalize vector
     * @returns {Vector} Normalized vector
     */
    normalize() {
        const mag = this.magnitude();
        if (mag === 0) {
            throw new Error('Cannot normalize zero vector');
        }
        const result = new Vector(this.data);
        for (let i = 0; i < result.length; i++) {
            result.data[i] /= mag;
        }
        return result;
    }

    /**
     * Clone vector
     * @returns {Vector} Cloned vector
     */
    clone() {
        return new Vector(new Float64Array(this.data));
    }
}
