/**
 * The little linear algebra chapter 6 needs, on Float64Arrays in row-major order: orthonormal columns
 * (Gram–Schmidt), the eigenvectors of a small symmetric matrix (Jacobi), and the SVD of a small matrix.
 */
import { finish } from "../run.ts";

/** Makes the k columns of the n × k matrix Y orthonormal (modified Gram–Schmidt, twice for accuracy), in place. */
export const orthonormalize = (Y: Float64Array, n: number, k: number): Float64Array => finish(orthonormalizeSteps(Y, n, k));

/**
 * orthonormalize() in steps: it yields after every column. It works on a copy in which every column is
 * contiguous, which gives the same numbers and is twice as fast on the 6,775 × 60 matrices of counting's SVD.
 */
export function* orthonormalizeSteps(Y: Float64Array, n: number, k: number): Generator<void, Float64Array> {
  const C = new Float64Array(n * k); // column j is C[j·n] … C[j·n + n − 1]
  for (let r = 0; r < n; r++) for (let j = 0; j < k; j++) C[j * n + r] = Y[r * k + j];
  for (let pass = 0; pass < 2; pass++)
    for (let j = 0; j < k; j++) {
      orthonormalColumn(C, n, j);
      yield;
    }
  for (let r = 0; r < n; r++) for (let j = 0; j < k; j++) Y[r * k + j] = C[j * n + r];
  return Y;
}

/** Column j of the column-major C, minus its parts along columns 0 … j − 1, then scaled to length 1. */
function orthonormalColumn(C: Float64Array, n: number, j: number): void {
  const cj = j * n;
  for (let i = 0; i < j; i++) {
    const ci = i * n;
    let dot = 0;
    for (let r = 0; r < n; r++) dot += C[ci + r] * C[cj + r];
    for (let r = 0; r < n; r++) C[cj + r] -= dot * C[ci + r];
  }
  let s = 0;
  for (let r = 0; r < n; r++) s += C[cj + r] ** 2;
  const norm = Math.sqrt(s) || 1;
  for (let r = 0; r < n; r++) C[cj + r] /= norm;
}

/**
 * Eigenvalues and eigenvectors of a symmetric n × n matrix (cyclic Jacobi rotations), the largest first.
 * vectors: n × n, column j belongs to values[j].
 */
export function eigenSymmetric(M: ArrayLike<number>, n: number): { values: Float64Array; vectors: Float64Array } {
  const A = Float64Array.from(M);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    let diag = 0;
    for (let i = 0; i < n; i++) {
      diag += A[i * n + i] ** 2;
      for (let j = i + 1; j < n; j++) off += A[i * n + j] ** 2;
    }
    if (off <= 1e-30 * diag || off === 0) break;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q];
        if (apq === 0) continue;
        const theta = (A[q * n + q] - A[p * n + p]) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k * n + p];
          const akq = A[k * n + q];
          A[k * n + p] = c * akp - s * akq;
          A[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p * n + k];
          const aqk = A[q * n + k];
          A[p * n + k] = c * apk - s * aqk;
          A[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k * n + p];
          const vkq = V[k * n + q];
          V[k * n + p] = c * vkp - s * vkq;
          V[k * n + q] = s * vkp + c * vkq;
        }
      }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b * n + b] - A[a * n + a]);
  const values = Float64Array.from(order, (i) => A[i * n + i]);
  const vectors = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) vectors[k * n + j] = V[k * n + order[j]];
  return { values, vectors };
}

/** Aᵀ·B for A (n × p) and B (n × q): p × q. */
export function transposeTimes(A: ArrayLike<number>, B: ArrayLike<number>, n: number, p: number, q: number): Float64Array {
  const out = new Float64Array(p * q);
  for (let r = 0; r < n; r++)
    for (let i = 0; i < p; i++) {
      const a = A[r * p + i];
      if (a === 0) continue;
      for (let j = 0; j < q; j++) out[i * q + j] += a * B[r * q + j];
    }
  return out;
}

/** A·B for A (n × p) and B (p × q): n × q. */
export function times(A: ArrayLike<number>, B: ArrayLike<number>, n: number, p: number, q: number): Float64Array {
  const out = new Float64Array(n * q);
  for (let r = 0; r < n; r++)
    for (let i = 0; i < p; i++) {
      const a = A[r * p + i];
      if (a === 0) continue;
      for (let j = 0; j < q; j++) out[r * q + j] += a * B[i * q + j];
    }
  return out;
}

/**
 * The SVD of a small m × n matrix with m ≥ n (one-sided Jacobi: the columns are rotated until they are orthogonal):
 * M = U·diag(S)·Vᵀ, the largest singular value first. U: m × n, V: n × n.
 */
export function svdSmall(M: ArrayLike<number>, m: number, n: number): { U: Float64Array; S: Float64Array; V: Float64Array } {
  const A = Float64Array.from(M);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let r = 0; r < m; r++) {
          const x = A[r * n + p];
          const y = A[r * n + q];
          alpha += x * x;
          beta += y * y;
          gamma += x * y;
        }
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta) || gamma === 0) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let r = 0; r < m; r++) {
          const x = A[r * n + p];
          const y = A[r * n + q];
          A[r * n + p] = c * x - s * y;
          A[r * n + q] = s * x + c * y;
        }
        for (let r = 0; r < n; r++) {
          const x = V[r * n + p];
          const y = V[r * n + q];
          V[r * n + p] = c * x - s * y;
          V[r * n + q] = s * x + c * y;
        }
      }
    if (!rotated) break;
  }
  const norms = Array.from({ length: n }, (_, j) => {
    let s = 0;
    for (let r = 0; r < m; r++) s += A[r * n + j] ** 2;
    return Math.sqrt(s);
  });
  const order = norms.map((_, j) => j).sort((a, b) => norms[b] - norms[a]);
  const U = new Float64Array(m * n);
  const S = new Float64Array(n);
  const Vs = new Float64Array(n * n);
  order.forEach((j, k) => {
    S[k] = norms[j];
    for (let r = 0; r < m; r++) U[r * n + k] = norms[j] > 0 ? A[r * n + j] / norms[j] : 0;
    for (let r = 0; r < n; r++) Vs[r * n + k] = V[r * n + j];
  });
  return { U, S, V: Vs };
}

/** Turns every column so that its entry of largest magnitude is positive (fix_signs() in Embeddings_Corpus.py). */
export function fixSigns(U: Float64Array, n: number, k: number): Float64Array {
  for (let j = 0; j < k; j++) {
    let big = 0;
    for (let r = 1; r < n; r++) if (Math.abs(U[r * k + j]) > Math.abs(U[big * k + j])) big = r;
    if (U[big * k + j] < 0) for (let r = 0; r < n; r++) U[r * k + j] = -U[r * k + j];
  }
  return U;
}
