/**
 * Helpers for the linear-algebra topics: 2×2 grid pictures, small dense matrix maths,
 * and TeX / spoken forms of matrices. Pure functions (verify runs them in Node).
 */
import type { Pt, SceneItem } from './types';
import { fmt } from './lib';

export type M2 = [[number, number], [number, number]];
export type Mat = number[][];

export const arrow = (a: Pt, b: Pt, role: SceneItem['role'], width = 3.5): SceneItem => ({ kind: 'segment', a, b, role, width, arrow: true });
export const apply2 = (M: M2, p: Pt): Pt => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
export const det2 = (M: M2) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
export const mul2 = (A: M2, B: M2): M2 => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
export const lerp2 = (A: M2, B: M2, t: number): M2 => [
  [A[0][0] + (B[0][0] - A[0][0]) * t, A[0][1] + (B[0][1] - A[0][1]) * t],
  [A[1][0] + (B[1][0] - A[1][0]) * t, A[1][1] + (B[1][1] - A[1][1]) * t],
];
export const I2: M2 = [[1, 0], [0, 1]];

/** Real eigenvalues of a 2×2 matrix (empty if complex). */
export function eig2(M: M2): number[] {
  const tr = M[0][0] + M[1][1], d = det2(M);
  const disc = tr * tr - 4 * d;
  if (disc < -1e-12) return [];
  const s = Math.sqrt(Math.max(0, disc));
  return [(tr + s) / 2, (tr - s) / 2];
}

/** Unit eigenvector for a real eigenvalue of a 2×2 matrix. */
export function eigvec2(M: M2, lam: number): Pt {
  const a = M[0][0] - lam, b = M[0][1], c = M[1][0], d = M[1][1] - lam;
  let v: Pt = Math.abs(b) > 1e-12 || Math.abs(a) > 1e-12 ? [-b, a] : [-d, c];
  if (Math.hypot(...v) < 1e-12) v = [1, 0];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n];
}

/**
 * The transformed grid: images of the lines x = k and y = k (k from −n to n) under M,
 * plus the images of e1 and e2 as arrows and the unit square.
 */
export function gridImage(M: M2, n = 4, opts: { square?: boolean; basis?: boolean; ghost?: boolean } = {}): SceneItem[] {
  const items: SceneItem[] = [];
  if (opts.ghost !== false)
    for (let k = -n; k <= n; k++) {
      items.push({ kind: 'segment', a: [k, -n], b: [k, n], role: 'muted', width: 0.6 });
      items.push({ kind: 'segment', a: [-n, k], b: [n, k], role: 'muted', width: 0.6 });
    }
  for (let k = -n; k <= n; k++) {
    items.push({ kind: 'segment', a: apply2(M, [k, -n]), b: apply2(M, [k, n]), role: 'q-a', width: k === 0 ? 1.8 : 1 });
    items.push({ kind: 'segment', a: apply2(M, [-n, k]), b: apply2(M, [n, k]), role: 'q-a', width: k === 0 ? 1.8 : 1 });
  }
  if (opts.square !== false) items.push({ kind: 'polyline', points: [[0, 0], apply2(M, [1, 0]), apply2(M, [1, 1]), apply2(M, [0, 1])], closed: true, fill: true, role: 'q-f', width: 1.5 });
  if (opts.basis !== false) items.push(arrow([0, 0], apply2(M, [1, 0]), 'q-x'), arrow([0, 0], apply2(M, [0, 1]), 'q-t'));
  return items;
}

/** Number for TeX matrices: integers stay integers. */
const tn = (v: number, sig = 3) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : fmt(v, sig));

export function texMat(A: Mat | M2, sig = 3): string {
  return `\\begin{pmatrix}${A.map((r) => r.map((v) => tn(v, sig)).join('&')).join('\\\\')}\\end{pmatrix}`;
}
export function sayMat(A: Mat | M2, sig = 3): string {
  return `the matrix with rows ${A.map((r) => r.map((v) => tn(v, sig)).join(', ')).join('; ')}`;
}
export function texVec(v: number[], sig = 3): string {
  return `\\begin{pmatrix}${v.map((x) => tn(x, sig)).join('\\\\')}\\end{pmatrix}`;
}

// ------------------------------------------------------------------ dense helpers

export const matmul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
export const matvec = (A: Mat, x: number[]) => A.map((r) => r.reduce((s, a, k) => s + a * x[k], 0));
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));

/** Row-echelon form by Gaussian elimination with partial pivoting; returns the steps for animation. */
export function eliminationSteps(Ab: Mat): { M: Mat; note: string }[] {
  const M = Ab.map((r) => r.slice());
  const steps: { M: Mat; note: string }[] = [{ M: M.map((r) => r.slice()), note: 'start' }];
  const m = M.length, n = M[0].length;
  let row = 0;
  for (let col = 0; col < n - 1 && row < m; col++) {
    let p = row;
    for (let i = row + 1; i < m; i++) if (Math.abs(M[i][col]) > Math.abs(M[p][col])) p = i;
    if (Math.abs(M[p][col]) < 1e-12) continue;
    if (p !== row) {
      [M[p], M[row]] = [M[row], M[p]];
      steps.push({ M: M.map((r) => r.slice()), note: `swap rows ${row + 1} and ${p + 1}` });
    }
    for (let i = row + 1; i < m; i++) {
      const f = M[i][col] / M[row][col];
      if (Math.abs(f) < 1e-15) continue;
      for (let j = col; j < n; j++) M[i][j] -= f * M[row][j];
      M[i][col] = 0;
      steps.push({ M: M.map((r) => r.slice()), note: `row ${i + 1} minus ${tn(f)} times row ${row + 1}` });
    }
    row++;
  }
  return steps;
}

/**
 * A matrix drawn as a grid of labelled cells (for elimination pictures).
 * `colRole(j)` picks a colour per column; cells in scene units starting at (x0, y0) top-left.
 */
export function matrixCells(M: Mat, colRole: (j: number, i: number) => SceneItem['role'] | null, x0 = 0, y0 = 0, cell = 1): SceneItem[] {
  const items: SceneItem[] = [];
  M.forEach((row, i) =>
    row.forEach((v, j) => {
      const role = colRole(j, i);
      const x = x0 + j * cell, y = y0 - (i + 1) * cell;
      items.push({ kind: 'rect', x: x + 0.04, y: y + 0.04, w: cell - 0.08, h: cell - 0.08, role: role ?? 'muted', opacity: role ? 0.35 : 0.08 });
      items.push({ kind: 'label', at: [x + cell / 2, y + cell / 2 - 0.12], text: tn(v), role: 'ink', anchor: 'middle', size: 16 });
    }),
  );
  return items;
}

/** Reduced row echelon form (floats, tolerance), with pivot columns. */
export function rref(A: Mat, tol = 1e-10): { R: Mat; pivots: number[] } {
  const R = A.map((r) => r.slice());
  const m = R.length, n = R[0].length;
  const pivots: number[] = [];
  let row = 0;
  for (let col = 0; col < n && row < m; col++) {
    let p = row;
    for (let i = row + 1; i < m; i++) if (Math.abs(R[i][col]) > Math.abs(R[p][col])) p = i;
    if (Math.abs(R[p][col]) < tol) continue;
    [R[p], R[row]] = [R[row], R[p]];
    const piv = R[row][col];
    for (let j = 0; j < n; j++) R[row][j] /= piv;
    for (let i = 0; i < m; i++) {
      if (i === row) continue;
      const f = R[i][col];
      if (f !== 0) for (let j = 0; j < n; j++) R[i][j] -= f * R[row][j];
    }
    pivots.push(col);
    row++;
  }
  for (const r of R) for (let j = 0; j < n; j++) if (Math.abs(r[j]) < tol) r[j] = 0;
  return { R, pivots };
}

/** Symmetric eigen-decomposition by cyclic Jacobi rotations (small matrices only). Returns eigenvalues (descending) and eigenvectors as columns. */
export function jacobiEig(S: Mat, sweeps = 60): { vals: number[]; vecs: Mat } {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const V: Mat = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
  }
  const order = A.map((r, i) => [r[i], i]).sort((a, b) => b[0] - a[0]);
  return { vals: order.map(([v]) => v), vecs: V.map((row) => order.map(([, i]) => row[i])) };
}

/** Thin SVD via the eigen-decomposition of AᵀA (fine for small, well-scaled matrices used in pictures). */
export function svdSmall(A: Mat): { U: Mat; s: number[]; V: Mat } {
  const { vals, vecs } = jacobiEig(matmul(transpose(A), A));
  const s = vals.map((v) => Math.sqrt(Math.max(0, v)));
  const AV = matmul(A, vecs);
  const U = AV.map((row) => row.map((v, j) => (s[j] > 1e-12 ? v / s[j] : 0)));
  return { U, s, V: vecs };
}

/** Best rank-k approximation from an SVD. */
export function lowRank(svd: { U: Mat; s: number[]; V: Mat }, k: number): Mat {
  const m = svd.U.length, n = svd.V.length;
  const out: Mat = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let r = 0; r < k; r++) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) out[i][j] += svd.s[r] * svd.U[i][r] * svd.V[j][r];
  return out;
}
