/**
 * Linear algebra 2.10 — Linear algebra in computation: conditioning, sparsity, never invert.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';
import type { Mat } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number] };

/** Line a·x = c as a scene item. */
const lineItem = (a: Pt, c: number, role: SceneItem['role'], width = 3): SceneItem => (Math.abs(a[1]) > 1e-12 ? { kind: 'line', through: [0, c / a[1]], slope: -a[0] / a[1], role, width } : { kind: 'vline', x: c / a[0], role });
const solve2 = (A: [Pt, Pt], b: Pt): Pt => {
  const d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  return [(b[0] * A[1][1] - A[0][1] * b[1]) / d, (A[0][0] * b[1] - b[0] * A[1][0]) / d];
};

/** 2D Laplacian on a k×k grid (natural ordering). */
function laplacian2d(k: number): Mat {
  const n = k * k;
  const A: Mat = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < k; i++)
    for (let j = 0; j < k; j++) {
      const p = i * k + j;
      A[p][p] = 4;
      if (j > 0) A[p][p - 1] = -1;
      if (j < k - 1) A[p][p + 1] = -1;
      if (i > 0) A[p][p - k] = -1;
      if (i < k - 1) A[p][p + k] = -1;
    }
  return A;
}

/** In-place LU without pivoting (fine for SPD); returns L+U pattern combined. */
function luPattern(A: Mat): Mat {
  const M = A.map((r) => r.slice());
  const n = M.length;
  for (let k = 0; k < n; k++)
    for (let i = k + 1; i < n; i++) {
      if (M[i][k] === 0) continue;
      const f = M[i][k] / M[k][k];
      M[i][k] = f;
      for (let j = k + 1; j < n; j++) M[i][j] -= f * M[k][j];
    }
  return M;
}

/** Inverse by Gauss–Jordan (small matrices, for pictures only). */
function inverse(A: Mat): Mat {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c];
    for (let j = 0; j < 2 * n; j++) M[c][j] /= piv;
    for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}

function spy(M: Mat, base?: Mat, x0 = 0, r = 3): SceneItem[] {
  const items: SceneItem[] = [];
  const n = M.length;
  items.push({ kind: 'rect', x: x0 - 0.5, y: -n + 0.5, w: n, h: n, role: 'muted', opacity: 0.04 });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (Math.abs(M[i][j]) > 1e-12) items.push({ kind: 'point', at: [x0 + j, -i], role: base && Math.abs(base[i][j]) < 1e-12 ? 'error' : 'q-x', r });
  return items;
}
const nnz = (M: Mat) => M.reduce((t, r) => t + r.filter((v) => Math.abs(v) > 1e-12).length, 0);

// ------------------------------------------------------------------ animations

function wobbleAnim(): AnimationDef {
  const A: [Pt, Pt] = [[1, 1], [1, 1.05]];
  const bs: Pt[] = [[2, 2.05], [2, 2.07], [2, 2.03], [2.02, 2.05]];
  const x0 = solve2(A, bs[0]);
  return anim(
    'wobble',
    'Nearly parallel lines: a wobble moves the crossing far',
    bs.map((b, k) => {
      const x = solve2(A, b);
      return frame(
        scene([-2, 4], [-1.5, 4], [lineItem(A[0], b[0], 'q-x'), lineItem(A[1], b[1], 'q-t'), { kind: 'point', at: x0, role: 'muted', r: 5 }, { kind: 'point', at: x, role: 'result', r: 7 }], `Two nearly parallel lines crossing at (${fmt(x[0], 3)}, ${fmt(x[1], 3)}).`, SQ),
        k === 0
          ? 'Two equations whose lines are almost parallel. They cross at (1, 1).'
          : `Change the right-hand side by about 1 percent (b equals ${b[0]}, ${b[1]}). The crossing jumps to (${fmt(x[0], 3)}, ${fmt(x[1], 3)}): the answer changed by ${fmt(100 * Math.hypot(x[0] - 1, x[1] - 1) / Math.SQRT2, 3)} percent.`,
        k === 0 ? { tex: R`A=\begin{pmatrix}1&1\\1&1.05\end{pmatrix},\ \kappa(A)\approx82`, say: 'A equals 1, 1; 1, 1.05, with condition number about 82' } : undefined,
      );
    }),
  );
}

function fillAnim(): AnimationDef {
  const A = laplacian2d(5);
  const LU = luPattern(A);
  const n = A.length;
  const opts = { size: [440, 440] as [number, number], axes: false, grid: false };
  return anim(
    'fill-in',
    'Sparse in, denser out: fill-in',
    [
      frame(scene([-1, n], [-n, 1], spy(A), 'Spy plot of the 25 by 25 matrix of a 5 by 5 grid: a narrow band of dots.', opts), `The matrix of a 5 by 5 grid problem (heat flow, for example): 25 unknowns, but only ${nnz(A)} of the 625 entries are non-zero. Each row couples a grid point to its 4 neighbours.`),
      frame(scene([-1, n], [-n, 1], spy(LU, A), 'Spy plot of the LU factors with new non-zeros in red.', opts), `Elimination fills in the band between the diagonals: the LU factors have ${nnz(LU)} non-zeros, ${nnz(LU) - nnz(A)} of them new (red). On a 1000 by 1000 grid the fill-in becomes the main cost, so sparse solvers reorder unknowns to keep it small.`),
    ],
  );
}

function inverseAnim(): AnimationDef {
  const n = 14;
  const T: Mat = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0)));
  const Ti = inverse(T);
  const opts = { size: [640, 340] as [number, number], axes: false, grid: false };
  return anim(
    'dense-inverse',
    'The inverse of a sparse matrix is dense',
    [
      frame(scene([-1, 2 * n + 2], [-n, 1], spy(T, undefined, 0, 3.5), 'Spy plot of a tridiagonal matrix.', opts), `A tridiagonal matrix: ${nnz(T)} non-zeros out of ${n * n}. Solving T x equals b takes about 8 n operations.`),
      frame(scene([-1, 2 * n + 2], [-n, 1], [...spy(T, undefined, 0, 3.5), ...spy(Ti, undefined, n + 2, 3.5)], 'The tridiagonal matrix and its completely full inverse.', opts), `Its inverse (right) has all ${nnz(Ti)} entries non-zero. For n equals one million that would be 10 to the 12 numbers, 8 terabytes. Never form the inverse: solve the system instead.`),
    ],
  );
}

// Hilbert-matrix experiment, measured with NumPy (solve with true solution all ones)
const HN = [4, 6, 8, 10, 12, 14];
const HCOND = [1.6e4, 1.5e7, 1.5e10, 1.6e13, 1.6e16, 2.5e17];
const HERR = [5.4e-14, 6.6e-11, 1.3e-7, 2.4e-5, 2.8e-1, 5.5];
const HRES = [1e-17, 4.4e-16, 4.4e-16, 4.4e-16, 4.4e-16, 4.4e-16];

function hilbertReveal(): AnimationDef {
  return anim(
    'hilbert',
    'Hilbert matrices: error versus residual',
    HN.map((n, k) =>
      frame(
        scene([3, 15], [-18, 2], [
          { kind: 'polyline', points: HN.slice(0, k + 1).map((m, i) => [m, Math.log10(HERR[i])] as Pt), role: 'error', width: 2.5 },
          { kind: 'polyline', points: HN.slice(0, k + 1).map((m, i) => [m, Math.log10(HRES[i])] as Pt), role: 'result', width: 2.5 },
          { kind: 'polyline', points: HN.slice(0, k + 1).map((m, i) => [m, Math.log10(HCOND[i] * 1.1e-16)] as Pt), role: 'muted', width: 1.5, dash: true },
          { kind: 'point', at: [n, Math.log10(HERR[k])], role: 'error', r: 5, label: 'error in x', labelDir: 'nw' },
          { kind: 'point', at: [n, Math.log10(HRES[k])], role: 'result', r: 5, label: 'residual', labelDir: 'se' },
        ], `Error and residual of solving Hilbert systems up to size ${n}.`, { logTicks: { y: true }, xLabel: 'n', yLabel: 'size' }),
        n === 12
          ? `n equals 12: condition number about ${sayNum(HCOND[k], 2)}. The answer is off by ${sayNum(HERR[k], 2)}: no correct digits, yet the residual is still at rounding level. A small residual does not mean an accurate answer.`
          : `n equals ${n}: condition number about ${sayNum(HCOND[k], 2)}; error ${sayNum(HERR[k], 2)}; residual ${sayNum(HRES[k], 2)}. The error tracks the condition number times 10 to the minus 16 (dashed).`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const condLab: SandboxDef = {
  id: 'cond-lab',
  title: 'Condition number lab',
  intro: R`Two equations, {{x+y=2|x plus y equals 2}} and {{x+(1+\varepsilon)y=2+\varepsilon|x plus 1 plus epsilon times y equals 2 plus epsilon}}, with solution (1, 1). Shrink {{\varepsilon|epsilon}} to make the lines nearly parallel, then nudge the right-hand side and watch the solution move.`,
  sliders: [
    { id: 'logeps', label: 'log₁₀ ε (row difference)', min: -4, max: 0, step: 0.1, init: -1, role: 'q-t' },
    { id: 'db', label: 'nudge to b₂ (× 10⁻³)', min: -5, max: 5, step: 0.1, init: 1, role: 'error' },
  ],
  render: (s) => {
    const eps = Math.pow(10, s.values.logeps);
    const A: [Pt, Pt] = [[1, 1], [1, 1 + eps]];
    const b: Pt = [2, 2 + eps];
    const db = s.values.db * 1e-3;
    const x = solve2(A, [b[0], b[1] + db]);
    // 2-norm condition number of a 2×2 via singular values
    const a = 1, bb = 1, c = 1, d = 1 + eps;
    const S1 = a * a + bb * bb + c * c + d * d, det = Math.abs(a * d - bb * c);
    const smax = Math.sqrt((S1 + Math.sqrt(S1 * S1 - 4 * det * det)) / 2), smin = det / smax;
    const relB = Math.abs(db) / Math.hypot(...b);
    const relX = Math.hypot(x[0] - 1, x[1] - 1) / Math.SQRT2;
    const readouts: Readout[] = [
      { label: 'κ(A)', value: fmt(smax / smin, 3), role: 'q-t' },
      { label: 'relative change in b', value: relB.toExponential(2), role: 'error' },
      { label: 'relative change in x', value: relX.toExponential(2), role: 'result' },
      { label: 'amplification', value: relB > 0 ? fmt(relX / relB, 3) : '—', role: 'muted' },
    ];
    const cx = Math.max(-50, Math.min(50, x[0])), cy = Math.max(-50, Math.min(50, x[1]));
    return {
      scene: scene([-3, 5], [-3, 5], [lineItem(A[0], b[0], 'q-x'), lineItem(A[1], b[1] + db, 'q-t'), { kind: 'point', at: [1, 1], role: 'muted', r: 5 }, { kind: 'point', at: [cx, cy], role: 'result', r: 7 }], `Nearly parallel lines with epsilon ${fmt(eps, 2)}; the solution moved to (${fmt(x[0], 3)}, ${fmt(x[1], 3)}).`, SQ),
      readouts,
      note: Math.abs(x[0]) > 5 || Math.abs(x[1]) > 5 ? 'The solution has moved off the picture.' : undefined,
    };
  },
  tryThis: [
    'Keep the nudge fixed and decrease ε. How does the amplification compare with κ?',
    'Set the nudge to 0. The solution returns to (1, 1) for every ε: conditioning only matters when the data are uncertain, and real data always are.',
    'Rule of thumb: you lose about log₁₀ κ digits. Check it with ε = 10⁻⁴.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-2, 4], [-1.5, 4], [
  lineItem([1, 1], 2, 'q-x'),
  lineItem([1, 1.0001], 2.0001, 'q-t'),
  { kind: 'point', at: [1, 1], role: 'result', r: 7 },
  { kind: 'label', at: [1, 3.4], text: 'change b by 0.005%…', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Two lines so close to parallel they look like one, crossing at 1, 1.', SQ);

const topic: Topic = {
  id: 'la-computation',
  course: 'linalg',
  number: '2.10',
  title: 'Linear algebra in computation',
  blurb: 'Conditioning, sparsity, never invert.',
  icon: '⌗',
  prereqs: ['la-svd'],
  glossary: [
    { id: 'matrix-norm', term: 'Matrix norm', def: 'The largest factor by which a matrix stretches a vector: {{\\|A\\|=\\max|A\\mathbf x|/|\\mathbf x||the maximum of the length of A x over the length of x}}. For the usual length it equals σ₁.' },
    { id: 'ill-conditioned', term: 'Ill-conditioned', def: 'A problem whose answer is very sensitive to small changes in its data. For Ax = b this means a large condition number κ(A).' },
    { id: 'hilbert-matrix', term: 'Hilbert matrix', def: 'The matrix with entries 1/(i + j − 1): innocent-looking, symmetric positive definite, and catastrophically ill-conditioned (κ ≈ 10¹⁶ already at n = 12).' },
    { id: 'sparse-matrix', term: 'Sparse matrix', def: 'A matrix with mostly zero entries, stored by listing only the non-zeros. Matrices from grids and networks are sparse.' },
    { id: 'fill-in', term: 'Fill-in', def: 'Zeros that become non-zero during elimination. Reordering the unknowns can reduce it dramatically.' },
    { id: 'csr', term: 'CSR format', def: 'Compressed sparse row: three arrays, the non-zero values, their column indices, and where each row starts. Matrix-vector products cost O(number of non-zeros).' },
    { id: 'backward-stable', term: 'Backward stable', def: 'An algorithm whose computed answer is the exact answer for slightly perturbed data. Elimination with pivoting is backward stable, so its error is at most about κ times machine precision.' },
  ],
  formulas: [
    { name: 'Condition number', tex: R`\kappa(A)=\|A\|\,\|A^{-1}\|=\frac{\sigma_{\max}}{\sigma_{\min}}`, say: 'kappa of A equals the norm of A times the norm of A inverse, which is sigma max over sigma min' },
    { name: 'Sensitivity', tex: R`\frac{|\delta\mathbf x|}{|\mathbf x|}\le\kappa(A)\,\frac{|\delta\mathbf b|}{|\mathbf b|}`, say: 'the relative change in x is at most kappa times the relative change in b' },
    { name: 'Digits lost', tex: R`\text{correct digits}\approx16-\log_{10}\kappa`, say: 'correct digits are about 16 minus log base 10 of kappa' },
    { name: 'Residual versus error', tex: R`\mathbf r=\mathbf b-A\hat{\mathbf x},\qquad\frac{|\mathbf x-\hat{\mathbf x}|}{|\mathbf x|}\le\kappa\,\frac{|\mathbf r|}{|\mathbf b|}`, say: 'the residual is b minus A x hat; the relative error is at most kappa times the relative residual' },
    { name: 'Costs', tex: R`\text{dense LU}\ \tfrac23n^3,\quad\text{tridiagonal}\ \approx8n,\quad\text{sparse }A\mathbf x\ \approx2\,\text{nnz}`, say: 'dense LU costs two thirds n cubed, a tridiagonal solve about 8 n, and a sparse matrix-vector product about twice the number of non-zeros' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'These two lines cross at (1, 1). Change one number on the right-hand side by 0.005%. Where do they cross now?',
      scene: hookScene,
      teaser: R`At (0, 2): a 0.005% change in the data moved the answer by 100%. The equations are [[ill-conditioned|ill-conditioned]], and no algorithm can fix that; it is a property of the problem. This final topic is about what really happens when linear algebra meets a computer: sensitivity, rounding, memory, and the structure (sparsity) that makes million-unknown problems possible.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: conditioning',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The earlier topics treated numbers as exact. Computers round every number to about 16 digits, and data from measurements are uncertain much more than that. This topic asks: how much do those small errors matter?' },
            { type: 'p', text: 'It needs the SVD (2.9). It leads into Course 6: floating point (6.1), error and stability (6.2), direct and iterative solvers (6.7–6.8).' },
            { type: 'note', kind: 'compsci', text: 'Most "numerical bugs" in linear algebra are really ill-conditioned problems, or avoidable work like forming an inverse.' },
          ],
        },
        {
          id: 'norm',
          title: 'How much can a matrix stretch?',
          blocks: [
            { type: 'p', text: R`The [[matrix-norm|matrix norm]] {{\|A\||the norm of A}} is the largest stretch factor, {{\sigma_1|sigma 1}}. The inverse stretches by at most {{1/\sigma_{\min}|1 over sigma min}}. Their product is the condition number:` },
            { type: 'eq', eq: { tex: R`\kappa(A)=\|A\|\,\|A^{-1}\|=\frac{\sigma_{\max}}{\sigma_{\min}}\ \ge1`, say: 'kappa of A equals the norm of A times the norm of A inverse, which is sigma max over sigma min, at least 1', label: 'condition number' } },
          ],
        },
        {
          id: 'bound',
          title: 'What κ promises',
          blocks: [
            { type: 'p', text: R`If {{\mathbf b|b}} changes by a relative amount {{\varepsilon|epsilon}}, the solution can change by up to {{\kappa\varepsilon|kappa epsilon}}. With 16-digit arithmetic, expect to lose about {{\log_{10}\kappa|log base 10 of kappa}} digits: {{\kappa=10^{10}|kappa equals 10 to the 10}} leaves about 6 trustworthy digits, {{\kappa=10^{16}|10 to the 16}} leaves none.` },
            { type: 'eq', eq: { tex: R`\frac{|\delta\mathbf x|}{|\mathbf x|}\le\kappa(A)\,\frac{|\delta\mathbf b|}{|\mathbf b|}`, say: 'the relative change in x is at most kappa times the relative change in b', label: 'sensitivity' } },
            { type: 'p', text: 'Orthogonal matrices have κ = 1: perfect. Nearly singular matrices have huge κ. The determinant does not tell you which (2.4); singular values do.' },
          ],
        },
        {
          id: 'residual',
          title: 'Residual is not error',
          blocks: [
            { type: 'p', text: R`You can always compute the residual {{\mathbf r=\mathbf b-A\hat{\mathbf x}|r equals b minus A x hat}}, but not the error {{\mathbf x-\hat{\mathbf x}|x minus x hat}} (you don’t know x). Good solvers are [[backward-stable|backward stable]]: they make the residual tiny. The error can still be up to {{\kappa|kappa}} times larger.` },
            { type: 'note', kind: 'pitfall', text: 'A tiny residual proves only that x̂ solves a nearby problem. For ill-conditioned A, nearby problems have very different solutions.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: nearly parallel lines amplifying a small change, fill-in during sparse elimination, and the dense inverse of a sparse matrix.', anims: [wobbleAnim(), fillAnim(), inverseAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-kappa', prompt: R`What is {{\kappa|kappa}} of {{\begin{pmatrix}5&0\\0&0.5\end{pmatrix}|5, 0; 0, 0.5}}?`, answer: { kind: 'numeric', value: 10, relTol: 1e-9 }, explain: 'σmax/σmin = 5/0.5.' },
        { id: 'rc-digits', prompt: 'With κ ≈ 10⁸ in double precision, roughly how many digits of the solution can you trust?', answer: { kind: 'numeric', value: 8, absTol: 1 }, explain: '16 − 8 = 8.' },
        { id: 'rc-res', prompt: 'A computed solution has residual 10⁻¹⁶. Its error must be…', answer: { kind: 'mc', options: ['About 10⁻¹⁶', 'At most κ × 10⁻¹⁶ (relative)', 'Zero', 'Unrelated to κ'], correct: 1 }, explain: 'The error bound multiplies the residual by κ.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: structure and cost',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'never',
          title: 'Never invert',
          blocks: [
            { type: 'p', text: R`To compute {{A^{-1}\mathbf b|A inverse b}}, solve {{A\mathbf x=\mathbf b|A x equals b}}. Forming {{A^{-1}|A inverse}} costs about 3 times more ({{2n^3|2 n cubed}} versus {{\frac23n^3|two thirds n cubed}}), is often less accurate, and destroys sparsity: the inverse of a sparse matrix is usually completely dense.` },
            { type: 'p', text: R`If you need {{A^{-1}B|A inverse B}} for many right-hand sides, factor once ({{A=LU|A equals L U}}, or Cholesky) and reuse the factors. Even formulas written with inverses, like {{(A^{\mathsf T}A)^{-1}A^{\mathsf T}\mathbf b|A transpose A inverse A transpose b}}, should be computed by solving.` },
          ],
        },
        {
          id: 'sparse',
          title: 'Sparsity',
          blocks: [
            { type: 'p', text: R`A [[sparse-matrix|sparse matrix]] has few non-zeros per row: a grid point talks only to its neighbours, a web page links to a few others. A million-unknown grid problem has about 5 million non-zeros, not {{10^{12}|10 to the 12}}.` },
            { type: 'p', text: R`Store it in [[csr|CSR]] format and a matrix-vector product costs about {{2\times|2 times}} the number of non-zeros. Sparse direct solvers factor with as little [[fill-in]] as possible by reordering the unknowns (nested dissection, minimum degree). For the biggest problems, iterative methods like conjugate gradients need only matrix-vector products (6.8).` },
          ],
        },
        {
          id: 'structure',
          title: 'Use every structure you have',
          blocks: [
            {
              type: 'list',
              items: [
                'Triangular: back substitution, n² (no factorisation needed).',
                'Tridiagonal or banded: about 8n for tridiagonal (the Thomas algorithm).',
                'Symmetric positive definite: Cholesky, half the cost of LU, no pivoting.',
                'Orthogonal: the inverse is the transpose.',
                'Low rank: store U Σ Vᵀ factors (2.9).',
              ],
            },
          ],
        },
        {
          id: 'hardware',
          title: 'Memory, not arithmetic',
          blocks: [
            { type: 'p', text: 'Modern processors do arithmetic far faster than they fetch data from memory. Optimised libraries (BLAS, LAPACK) are organised in blocks that reuse data while it sits in cache, reaching most of the processor’s peak speed. A hand-written triple loop in Python can be a million times slower.' },
            { type: 'note', kind: 'compsci', text: 'Matrix-matrix products do n³ work on n² data, so they can keep the arithmetic units busy; matrix-vector products do n² work on n² data, so they are limited by memory speed. Good algorithms are rewritten to use the former.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: condLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Solve Hx = b where H is the 12 × 12 Hilbert matrix and b is chosen so that the exact solution is all ones. np.linalg.solve (LU with pivoting, backward stable) returns x̂. How many correct digits does x̂ have?',
      answer: { kind: 'mc', options: ['About 15', 'About 8', 'About 3', 'Essentially none'], correct: 3 },
      reveal: hilbertReveal(),
      explain: R`The 12 × 12 [[hilbert-matrix|Hilbert matrix]] has {{\kappa\approx1.6\times10^{16}|kappa about 1.6 times 10 to the 16}}: all 16 digits can be lost, and the computed answer is off by about 0.3. Yet the residual is at rounding level: the algorithm did its job perfectly; the problem itself is too sensitive.`,
    },
    {
      id: 'learn-3',
      kind: 'learn',
      title: 'Learn: computing it',
      part: 3,
      partCount: 3,
      sections: [
        {
          id: 'numerics',
          title: 'Practical checklist',
          blocks: [
            {
              type: 'list',
              items: [
                'Estimate the condition number (np.linalg.cond for small dense matrices; scipy’s onenormest-based estimators for large ones).',
                'Rescale badly scaled unknowns or equations (metres versus micrometres) before solving.',
                'Prefer QR or SVD for least squares; never the normal equations on hard problems (2.6).',
                'Store sparse matrices sparsely, from the start: building them dense and converting wastes memory.',
                'Factor once, solve many times.',
              ],
            },
            { type: 'note', kind: 'compsci', text: 'When κ is huge because the model is nearly degenerate (two parameters with almost the same effect), no solver helps: reformulate, add data, or regularise (truncated SVD, Tikhonov).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import linalg, sparse\nfrom scipy.sparse import linalg as spla\n\nH = linalg.hilbert(12)\nx_true = np.ones(12)\nb = H @ x_true\nx = np.linalg.solve(H, b)\nprint(np.linalg.cond(H))                      # ~1.6e16\nprint(np.abs(x - x_true).max())               # ~0.3   (error)\nprint(np.abs(H @ x - b).max())                # ~4e-16 (residual)\n\nn = 100_000\nT = sparse.diags([-1, 2, -1], [-1, 0, 1], shape=(n, n), format='csr')\nprint(T.nnz)                                  # 299998 non-zeros, not 10**10\ny = spla.spsolve(T, np.ones(n))               # milliseconds", say: 'For the 12 by 12 Hilbert matrix, cond is about 1.6 times 10 to the 16; the error is about 0.3 while the residual is about 10 to the minus 16. A 100 000 by 100 000 tridiagonal matrix in sparse format has 299 998 non-zeros, and spsolve solves it in milliseconds.' },
            { type: 'note', kind: 'python', text: 'scipy.sparse.diags builds banded matrices directly; format="csr" is best for products and solves. Avoid T.toarray() on big matrices: it creates the dense version.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'np.linalg.inv(A) @ b instead of np.linalg.solve(A, b).',
                'Trusting a small residual as proof of an accurate solution.',
                'Using det(A) to judge near-singularity.',
                'Creating large matrices as dense NumPy arrays when they are sparse.',
                'Mixing wildly different units in one system without rescaling.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Weather and climate models solve sparse systems with billions of unknowns every time step, using iterative solvers and careful preconditioning.' },
            { type: 'p', text: 'Finite-element codes assemble sparse stiffness matrices element by element, reorder them to reduce fill-in, then factor them with sparse Cholesky.' },
            { type: 'p', text: 'Machine-learning frameworks are built on blocked matrix-matrix products on GPUs, because those are the operations hardware runs fastest.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{\kappa(A)=\sigma_{\max}/\sigma_{\min}|kappa equals sigma max over sigma min}} measures sensitivity; expect to lose {{\log_{10}\kappa|log 10 of kappa}} digits.`,
                'Backward-stable solvers give tiny residuals; the error can still be κ times larger.',
                'Never invert: solve, factor once and reuse.',
                'Exploit structure: sparse, banded, triangular, symmetric, orthogonal, low rank.',
                'Speed comes from libraries that respect the memory hierarchy.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`For {{A=\begin{pmatrix}1&1\\1&1.0001\end{pmatrix}|A equals 1, 1; 1, 1.0001}}, compare the solutions for {{\mathbf b=(2,\,2.0001)|b equals 2, 2.0001}} and {{\mathbf b'=(2,\,2.0002)|b prime equals 2, 2.0002}}.`,
      lines: [
        { tex: R`A\mathbf x=\mathbf b\ \Rightarrow\ \mathbf x=(1,1)`, say: 'the first system has solution 1, 1', why: 'Check: 1 + 1 = 2 and 1 + 1.0001 = 2.0001.' },
        { tex: R`A\mathbf x'=\mathbf b'\ \Rightarrow\ \mathbf x'=(0,2)`, say: 'the second has solution 0, 2', why: 'Check: 0 + 2 = 2 and 0 + 2.0002 = 2.0002.' },
        { tex: R`\frac{|\delta\mathbf b|}{|\mathbf b|}\approx3.5\times10^{-5},\quad\frac{|\delta\mathbf x|}{|\mathbf x|}=1`, say: 'the relative change in b is about 3.5 times 10 to the minus 5; the relative change in x is 1', why: 'An amplification of about 28 000.' },
        { tex: R`\kappa(A)\approx4\times10^{4}`, say: 'kappa of A is about 4 times 10 to the 4', why: 'The bound κ·|δb|/|b| ≈ 1.4 is (nearly) attained.' },
      ],
      takeaway: 'Nearly dependent rows (or columns) mean a small σmin and a large κ. The sensitivity is in the problem, not in the solver.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-k',
          prompt: R`What is the condition number of {{\begin{pmatrix}1&0\\0&10^{-6}\end{pmatrix}|1, 0; 0, 10 to the minus 6}}?`,
          answer: { kind: 'numeric', value: 1e6, relTol: 1e-9 },
          hints: ['It is diagonal: singular values 1 and 10⁻⁶.', 'κ = σmax/σmin.', '1 / 10⁻⁶.'],
          solution: [{ tex: R`\kappa=\frac{1}{10^{-6}}=10^6`, say: 'kappa equals 10 to the 6', why: 'Expect to lose about 6 digits.' }],
          solutionFinal: '10**6',
          truth: '1 / Rational(1, 10**6)',
        },
        {
          id: 'yt-digits',
          prompt: 'In double precision (about 16 digits), with κ(A) ≈ 10¹⁰, about how many correct digits does a backward-stable solver give?',
          answer: { kind: 'numeric', value: 6, absTol: 1 },
          hints: ['You lose about log₁₀ κ digits.', 'log₁₀ 10¹⁰ = 10.', '16 − 10.'],
          solution: [{ tex: R`16-10=6`, say: '16 minus 10, which is 6', why: 'Rule of thumb.' }],
          solutionFinal: '6',
          truth: '16 - 10',
        },
        {
          id: 'yt-nnz',
          prompt: 'How many non-zero entries does a 1000 × 1000 tridiagonal matrix have (all band entries non-zero)?',
          answer: { kind: 'numeric', value: 2998, absTol: 1e-9 },
          hints: ['Main diagonal: 1000.', 'Each off-diagonal: 999.', '1000 + 2·999.'],
          solution: [{ tex: R`1000+2\cdot999=2998`, say: '1000 plus 1998, which is 2998', why: 'Out of a million entries: 0.3%.' }],
          solutionFinal: '2998',
          truth: '1000 + 2*999',
        },
        {
          id: 'yt-which',
          prompt: 'You must compute A⁻¹b for one large matrix A and 50 different vectors b. Best approach?',
          answer: { kind: 'mc', options: ['Compute inv(A) once, multiply 50 times', 'Call solve(A, b) 50 times from scratch', 'Factor A once (LU), then do 50 triangular solves', 'Compute det(A) first'], correct: 2 },
          hints: ['Factorisation is the expensive part: n³.', 'Each triangular solve with the factors costs only n².', 'Inversion costs more and loses accuracy.'],
          solution: [{ tex: R`\tfrac23n^3+50\cdot2n^2`, say: 'two thirds n cubed plus 50 times 2 n squared operations', why: 'Factor once, reuse.' }],
          solutionFinal: '2',
        },
        {
          id: 'yt-csr',
          prompt: 'A 1000 × 1000 sparse matrix has 3000 non-zeros. How many numbers does CSR store (values + column indices + row pointers, with n + 1 row pointers)?',
          answer: { kind: 'numeric', value: 7001, absTol: 1e-9 },
          hints: ['3000 values.', '3000 column indices.', '1001 row pointers.'],
          solution: [{ tex: R`3000+3000+1001=7001`, say: '7001', why: 'Versus 1 000 000 for dense storage.' }],
          solutionFinal: '7001',
          truth: '3000 + 3000 + 1001',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-thomas',
        title: 'The Thomas algorithm',
        prompt: 'Write `tridiag_solve(a, b, c, d)` solving a tridiagonal system in O(n): b is the main diagonal (length n), a the sub-diagonal (length n − 1, a[i] in row i + 1), c the super-diagonal (length n − 1), d the right-hand side. Use forward elimination then back substitution (no pivoting: assume diagonal dominance). Return a list.',
        starter: 'import numpy as np\n\ndef tridiag_solve(a, b, c, d):\n    n = len(b)\n    A = np.diag(b) + np.diag(a, -1) + np.diag(c, 1)\n    return list(np.linalg.inv(A) @ np.array(d))[:n - 1]\n',
        solution:
          'def tridiag_solve(a, b, c, d):\n    n = len(b)\n    cp = [0.0] * n\n    dp = [0.0] * n\n    cp[0] = c[0] / b[0] if n > 1 else 0.0\n    dp[0] = d[0] / b[0]\n    for i in range(1, n):\n        m = b[i] - a[i - 1] * cp[i - 1]\n        cp[i] = c[i] / m if i < n - 1 else 0.0\n        dp[i] = (d[i] - a[i - 1] * dp[i - 1]) / m\n    x = [0.0] * n\n    x[-1] = dp[-1]\n    for i in range(n - 2, -1, -1):\n        x[i] = dp[i] - cp[i] * x[i + 1]\n    return x\n',
        tests: [
          'import numpy as np',
          'def test_small():',
          '    x = tridiag_solve([-1, -1], [2, 2, 2], [-1, -1], [1, 0, 1])',
          '    assert np.allclose(x, [1, 1, 1])',
          'def test_random():',
          '    rng = np.random.default_rng(0)',
          '    n = 200',
          '    a, c = rng.random(n - 1), rng.random(n - 1)',
          '    b = 3 + rng.random(n)',
          '    d = rng.random(n)',
          '    A = np.diag(b) + np.diag(a, -1) + np.diag(c, 1)',
          '    assert np.allclose(tridiag_solve(a, b, c, d), np.linalg.solve(A, d))',
          'def test_big_is_fast():',
          '    n = 100000',
          '    x = tridiag_solve([-1.0] * (n - 1), [2.0] * n, [-1.0] * (n - 1), [0.0] * (n - 1) + [n + 1.0])',
          '    assert abs(x[0] - 1) < 1e-6 and abs(x[-1] - n) < 1e-6',
        ].join('\n'),
        hints: ['Forward sweep: eliminate the sub-diagonal, keeping modified super-diagonal cp and right side dp.', 'm = b[i] − a[i−1]·cp[i−1]; cp[i] = c[i]/m; dp[i] = (d[i] − a[i−1]·dp[i−1])/m.', 'Back substitution: x[i] = dp[i] − cp[i]·x[i+1].'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: build a large sparse tridiagonal matrix and solve with it, never forming a dense array.',
      template: "import numpy as np\nfrom scipy import sparse\nfrom scipy.sparse import linalg as spla\nn = 50000\nT = sparse.⟦mk⟧([-1, 2, -1], [-1, 0, 1], shape=(n, n), format='csr')\nx = spla.⟦sv⟧(T, np.ones(n))\n",
      blanks: [
        { id: 'mk', answers: ['diags'], check: 'exact', width: 6, hint: 'Builds a sparse matrix from diagonals.' },
        { id: 'sv', answers: ['spsolve'], check: 'exact', width: 8, hint: 'Sparse direct solver.' },
      ],
      tests: ['def test_solution():', '    assert T.nnz == 3 * n - 2', '    assert np.abs(T @ x - 1).max() < 1e-6 * np.abs(x).max()'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Climate and weather', title: 'Huge sparse solves', text: 'Every time step of an implicit atmosphere or ocean model solves a sparse system with up to billions of unknowns.' },
        { field: 'Structural analysis', title: 'Sparse Cholesky', text: 'Finite-element stiffness matrices are reordered to limit fill-in, then factored once per load case.' },
        { field: 'Data fitting', title: 'Diagnosing ill-conditioning', text: 'Huge condition numbers in a fit reveal parameters the data cannot distinguish, prompting a better model or more data.' },
        { field: 'High-performance computing', title: 'BLAS and LAPACK', text: 'Every scientific language calls the same optimised linear-algebra libraries, tuned for each processor.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-hilbert',
          title: 'Build the Hilbert matrix',
          difficulty: 'easy',
          prompt: 'Write `hilbert(n)` returning the n × n Hilbert matrix as a NumPy array, with entries 1/(i + j + 1) for 0-based i, j.',
          starter: 'import numpy as np\n\ndef hilbert(n):\n    return np.eye(n)\n',
          solution: 'import numpy as np\n\ndef hilbert(n):\n    i = np.arange(n)\n    return 1.0 / (i[:, None] + i[None, :] + 1)\n',
          tests: ['import numpy as np', 'def test_small():', '    assert np.allclose(hilbert(3), [[1, 1/2, 1/3], [1/2, 1/3, 1/4], [1/3, 1/4, 1/5]])', 'def test_ill():', '    assert np.linalg.cond(hilbert(10)) > 1e12'].join('\n'),
          hints: ['Use broadcasting: a column of i plus a row of j.', 'Add 1 for 0-based indices.', 'Take the reciprocal.'],
        },
        {
          id: 'pb-csrmv',
          title: 'Sparse matrix-vector product',
          difficulty: 'easy',
          prompt: 'Write `csr_matvec(values, cols, rowptr, x)`: row i’s non-zeros are values[rowptr[i]:rowptr[i+1]] in columns cols[rowptr[i]:rowptr[i+1]]. Return y = A x as a list.',
          starter: 'def csr_matvec(values, cols, rowptr, x):\n    return [0.0] * (len(rowptr) - 1)\n',
          solution: 'def csr_matvec(values, cols, rowptr, x):\n    y = []\n    for i in range(len(rowptr) - 1):\n        s = 0.0\n        for k in range(rowptr[i], rowptr[i + 1]):\n            s += values[k] * x[cols[k]]\n        y.append(s)\n    return y\n',
          tests: ['def test_tridiag():', '    vals = [2, -1, -1, 2, -1, -1, 2]', '    cols = [0, 1, 0, 1, 2, 1, 2]', '    ptr = [0, 2, 5, 7]', '    assert csr_matvec(vals, cols, ptr, [1, 1, 1]) == [1, 0, 1]'].join('\n'),
          hints: ['Loop over rows.', 'For each row, loop over its slice of values and cols.', 'Accumulate values[k] · x[cols[k]].'],
        },
        {
          id: 'pb-tocsr',
          title: 'Dense to CSR',
          difficulty: 'medium',
          prompt: 'Write `to_csr(A)` converting a dense matrix (list of lists) to (values, cols, rowptr), skipping zeros, rows in order and columns increasing within each row.',
          starter: 'def to_csr(A):\n    return [], [], [0]\n',
          solution: 'def to_csr(A):\n    values, cols, rowptr = [], [], [0]\n    for row in A:\n        for j, v in enumerate(row):\n            if v != 0:\n                values.append(v)\n                cols.append(j)\n        rowptr.append(len(values))\n    return values, cols, rowptr\n',
          tests: ['def test_tridiag():', '    assert to_csr([[2, -1, 0], [-1, 2, -1], [0, -1, 2]]) == ([2, -1, -1, 2, -1, -1, 2], [0, 1, 0, 1, 2, 1, 2], [0, 2, 5, 7])', 'def test_empty_row():', '    assert to_csr([[0, 0], [0, 5]]) == ([5], [1], [0, 0, 1])'].join('\n'),
          hints: ['Start rowptr with 0.', 'Append each non-zero value and its column.', 'After each row, append the current number of values.'],
        },
      ],
      outside: [
        { source: 'Trefethen & Bau, "Numerical Linear Algebra"', item: 'Lecture 12 "Conditioning and Condition Numbers" and Lecture 14 "Stability", with their exercises', why: 'The standard treatment of conditioning and backward stability.' },
        { source: 'SciPy documentation', item: '"Sparse arrays (scipy.sparse)" and "Sparse linear algebra (scipy.sparse.linalg)" user-guide pages', why: 'How to build, store and solve sparse systems in practice.' },
        { source: 'MIT OpenCourseWare 18.335J "Introduction to Numerical Methods"', item: 'Problem sets on conditioning, stability and sparse direct solvers', why: 'Graduate-level practice once this course is done.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does the condition number measure, why is a small residual not proof of an accurate answer, and why should you never form an inverse? Use the words "sensitive", "residual" and "sparse".',
      quiz: [
        { id: 'qz-orth', prompt: 'The condition number of any orthogonal matrix is…', answer: { kind: 'numeric', value: 1, absTol: 1e-9 }, explain: 'All its singular values are 1.' },
        { id: 'qz-sparse-inv', prompt: 'The inverse of a large sparse matrix is usually…', answer: { kind: 'mc', options: ['Equally sparse', 'Sparser', 'Dense', 'Diagonal'], correct: 2 }, explain: 'Every unknown typically depends on every equation.' },
        { id: 'qz-tri', prompt: 'Solving an n × n tridiagonal system costs about…', answer: { kind: 'mc', options: ['n', 'n log n', 'n²', 'n³'], correct: 0 }, explain: 'The Thomas algorithm: a constant amount of work per row (about 8n).' },
      ],
    },
  ],
};

export default topic;
