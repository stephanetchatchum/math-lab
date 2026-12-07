/**
 * Linear algebra 2.9 — Singular value decomposition.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { type M2, type Mat, apply2, arrow, lowRank, mul2, svdSmall } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };
const N = 32;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Small test images (values roughly in [0, 1], noise in [−1, 1]). */
const IMAGES: Record<string, { label: string; M: Mat; lo: number; hi: number }> = (() => {
  const shapes: Mat = [], smooth: Mat = [], noise: Mat = [];
  const r = rng(5);
  for (let i = 0; i < N; i++) {
    shapes.push([]); smooth.push([]); noise.push([]);
    for (let j = 0; j < N; j++) {
      const x = (j + 0.5) / N, y = (i + 0.5) / N;
      const disk = (x - 0.38) ** 2 + (y - 0.4) ** 2 < 0.06 ? 1 : 0;
      const bar = x > 0.62 && x < 0.85 && y > 0.2 && y < 0.88 ? 0.6 : 0;
      const stripe = y > 0.78 && y < 0.86 ? 0.35 : 0;
      shapes[i].push(Math.min(1, disk + bar + stripe));
      smooth[i].push(0.5 + 0.3 * Math.sin(Math.PI * x) * Math.cos(2 * Math.PI * y) + 0.2 * x);
      noise[i].push(2 * r() - 1);
    }
  }
  return {
    shapes: { label: 'Shapes', M: shapes, lo: 0, hi: 1 },
    smooth: { label: 'Smooth pattern', M: smooth, lo: 0, hi: 1 },
    noise: { label: 'Random noise', M: noise, lo: -1, hi: 1 },
  };
})();
const SVDS = Object.fromEntries(Object.entries(IMAGES).map(([k, v]) => [k, svdSmall(v.M)]));

function picture(M: Mat, lo: number, hi: number, x0 = 0): SceneItem[] {
  const items: SceneItem[] = [{ kind: 'rect', x: x0, y: 0, w: N, h: N, role: 'muted', opacity: 0.05 }];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const v = Math.max(0, Math.min(1, (M[i][j] - lo) / (hi - lo)));
      if (v > 0.02) items.push({ kind: 'rect', x: x0 + j, y: N - 1 - i, w: 1.02, h: 1.02, role: 'ink', opacity: v, stroke: false });
    }
  return items;
}
const energy = (s: number[], k: number) => s.slice(0, k).reduce((t, v) => t + v * v, 0) / s.reduce((t, v) => t + v * v, 0);

// ------------------------------------------------------------------ animations

function threeStepAnim(): AnimationDef {
  // A = U Σ Vᵀ with σ = √45, √5; v1 = (1, 1)/√2, u1 = (1, 3)/√10
  const r2 = Math.SQRT1_2, r10 = 1 / Math.sqrt(10);
  const Vt: M2 = [[r2, r2], [r2, -r2]];
  const S: M2 = [[Math.sqrt(45), 0], [0, Math.sqrt(5)]];
  const U: M2 = [[r10, 3 * r10], [3 * r10, -r10]];
  const stages: [M2, string, { tex: string; say: string } | undefined][] = [
    [[[1, 0], [0, 1]], 'The unit circle, with two perpendicular arrows v 1 and v 2 picked out. A equals 3, 0; 4, 5 is about to act.', undefined],
    [Vt, 'Step 1, V transpose: a rotation (here with a flip) that turns v 1 and v 2 onto the axes. The circle is unchanged.', { tex: R`V^{\mathsf T}`, say: 'V transpose' }],
    [mul2(S, Vt), `Step 2, Sigma: stretch along the axes by the singular values, ${fmt(Math.sqrt(45), 4)} and ${fmt(Math.sqrt(5), 4)}. The circle becomes an axis-aligned ellipse.`, { tex: R`\Sigma V^{\mathsf T},\ \ \sigma_1=\sqrt{45},\ \sigma_2=\sqrt5`, say: 'Sigma V transpose, with sigma 1 equal to root 45 and sigma 2 equal to root 5' }],
    [mul2(U, mul2(S, Vt)), 'Step 3, U: rotate the ellipse into place. The result is exactly what A does to the circle. Every matrix is rotate, stretch, rotate.', { tex: R`A=U\Sigma V^{\mathsf T}`, say: 'A equals U Sigma V transpose' }],
  ];
  const v1: Pt = [r2, r2], v2: Pt = [r2, -r2];
  return anim(
    'rotate-stretch-rotate',
    'Rotate, stretch, rotate',
    stages.map(([M, cap, eq]) =>
      frame(
        scene([-7, 7], [-7, 7], [
          { kind: 'polyline', points: range(0, 2 * Math.PI, 80).map((t) => [Math.cos(t), Math.sin(t)] as Pt), role: 'muted', width: 1, closed: true },
          { kind: 'polyline', points: range(0, 2 * Math.PI, 80).map((t) => apply2(M, [Math.cos(t), Math.sin(t)])), role: 'q-a', width: 3, closed: true },
          arrow([0, 0], apply2(M, v1), 'done', 3),
          arrow([0, 0], apply2(M, v2), 'q-h', 3),
        ], 'The unit circle and its image after this stage.', SQ),
        cap,
        eq,
      ),
    ),
  );
}

function lowRankAnim(): AnimationDef {
  const img = IMAGES.shapes, sv = SVDS.shapes;
  return anim(
    'low-rank',
    'An image from a few layers',
    [1, 2, 4, 8, 32].map((k) =>
      frame(
        scene([-0.5, N + 0.5], [-0.5, N + 0.5], picture(k === 32 ? img.M : lowRank(sv, k), img.lo, img.hi), `The 32 by 32 image rebuilt from ${k} singular layers.`, { size: [400, 400], axes: false, grid: false }),
        k === 32
          ? 'All 32 layers: the original image.'
          : `Rank ${k}: the sum of the first ${k} layers sigma times u times v transpose. It captures ${fmt(100 * energy(sv.s, k), 3)} percent of the energy and needs ${k * 65} numbers instead of 1024.`,
        { tex: R`A_{${k}}=\sum_{i=1}^{${k}}\sigma_i\mathbf u_i\mathbf v_i^{\mathsf T}`, say: `A ${k} equals the sum of the first ${k} terms sigma i u i v i transpose` },
      ),
    ),
  );
}

function pcaAnim(): AnimationDef {
  const r = rng(3);
  const pts: Pt[] = [];
  for (let i = 0; i < 80; i++) {
    const u = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
    const w = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
    pts.push([1.6 * u * 0.866 - 0.45 * w * 0.5, 1.6 * u * 0.5 + 0.45 * w * 0.866]);
  }
  const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  const X: Mat = pts.map(([x, y]) => [x - mx, y - my]);
  const { s, V } = svdSmall(X);
  const d1: Pt = [V[0][0], V[1][0]], d2: Pt = [V[0][1], V[1][1]];
  const sd1 = s[0] / Math.sqrt(pts.length - 1), sd2 = s[1] / Math.sqrt(pts.length - 1);
  const proj = X.map(([x, y]) => { const c = x * d1[0] + y * d1[1]; return [mx + c * d1[0], my + c * d1[1]] as Pt; });
  const dots = (role: SceneItem['role']) => pts.map((p) => ({ kind: 'point' as const, at: p, role, r: 3 }));
  return anim(
    'pca',
    'Principal components of a cloud of data',
    [
      frame(scene([-4, 4], [-4, 4], dots('q-x'), 'A cloud of 80 data points stretched along a diagonal.', SQ), '80 measurements of two quantities. They are correlated: the cloud is stretched along a slanted direction.'),
      frame(scene([-4, 4], [-4, 4], [...dots('q-x'), arrow([mx, my], [mx + 2 * sd1 * d1[0], my + 2 * sd1 * d1[1]], 'done'), arrow([mx, my], [mx + 2 * sd2 * d2[0], my + 2 * sd2 * d2[1]], 'q-h')], 'The cloud with its two principal directions.', SQ),
        `Centre the data and take the SVD. The right singular vectors are the principal directions; the singular values measure the spread. The first direction carries ${fmt(100 * energy(s, 1), 3)} percent of the variance.`),
      frame(scene([-4, 4], [-4, 4], [...dots('muted'), ...proj.map((p) => ({ kind: 'point' as const, at: p, role: 'done' as const, r: 3 })), ...pts.map((p, i) => ({ kind: 'segment' as const, a: p, b: proj[i], role: 'muted' as const, width: 0.7 }))], 'Points projected onto the first principal direction.', SQ),
        'Keep only the first component: each point becomes one number, its position along the green line. That is dimension reduction, and it is the best possible one-number summary in the least-squares sense.'),
    ],
  );
}

function spectrumReveal(): AnimationDef {
  const bars = (key: string, x0: number, role: SceneItem['role']): SceneItem[] => {
    const s = SVDS[key].s;
    const tot = s.reduce((t, v) => t + v * v, 0);
    return s.slice(0, 16).map((v, i) => ({ kind: 'rect' as const, x: x0 + i * 0.9, y: 0, w: 0.75, h: (v * v) / tot, role, opacity: i < 4 ? 0.85 : 0.35 }));
  };
  return anim(
    'spectra',
    'Structure means a few big singular values',
    [
      frame(scene([-1, 32], [0, 1.05], [...bars('shapes', 0, 'result'), { kind: 'label', at: [7, 0.95], text: 'shapes image', role: 'result', anchor: 'middle', size: 15 }], 'Bar chart of the share of energy in each of the first 16 singular values of the shapes image.', { size: [600, 340], xLabel: 'index', yLabel: 'share' }),
        `The shapes image: the first 4 singular values (dark bars) hold ${fmt(100 * energy(SVDS.shapes.s, 4), 3)} percent of the energy.`),
      frame(scene([-1, 32], [0, 1.05], [...bars('shapes', 0, 'result'), ...bars('noise', 16.5, 'error'), { kind: 'label', at: [7, 0.95], text: 'shapes image', role: 'result', anchor: 'middle', size: 15 }, { kind: 'label', at: [23.5, 0.95], text: 'random noise', role: 'error', anchor: 'middle', size: 15 }], 'The same chart beside the one for random noise.', { size: [600, 340], xLabel: 'index', yLabel: 'share' }),
        `Random noise: the first 4 hold only ${fmt(100 * energy(SVDS.noise.s, 4), 3)} percent. Its energy is spread over all 32 values: there is no pattern to compress.`),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const compressLab: SandboxDef = {
  id: 'compress-lab',
  title: 'Image compression with the SVD',
  intro: R`Keep only the first {{k|k}} singular layers of a 32 × 32 image. Storage is {{k(m+n+1)|k times m plus n plus 1}} numbers instead of {{mn|m n}}.`,
  choices: [{ id: 'img', label: 'Image', init: 'shapes', options: Object.entries(IMAGES).map(([value, v]) => ({ value, label: v.label })) }],
  sliders: [{ id: 'k', label: 'rank k', min: 1, max: 32, step: 1, init: 3, role: 'q-a' }],
  render: (s) => {
    const key = s.choices.img;
    const img = IMAGES[key], sv = SVDS[key];
    const k = Math.round(s.values.k);
    const Ak = k >= 32 ? img.M : lowRank(sv, k);
    let err = 0, tot = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { err += (img.M[i][j] - Ak[i][j]) ** 2; tot += img.M[i][j] ** 2; }
    const readouts: Readout[] = [
      { label: 'storage', value: `${Math.min(1024, k * 65)} of 1024 numbers`, role: 'q-a' },
      { label: 'energy kept', value: `${fmt(100 * energy(sv.s, k), 4)} %`, role: 'result' },
      { label: 'relative error', value: fmt(Math.sqrt(err / tot), 3), role: 'error' },
      { label: 'σ₁, σ_k', value: `${fmt(sv.s[0], 3)}, ${fmt(sv.s[k - 1], 3)}`, role: 'muted' },
    ];
    return {
      scene: scene([-0.5, 2 * N + 2.5], [-0.5, N + 0.5], [...picture(img.M, img.lo, img.hi), ...picture(Ak, img.lo, img.hi, N + 2)], `Original image on the left and its rank ${k} approximation on the right.`, { size: [640, 320], axes: false, grid: false }),
      readouts,
    };
  },
  tryThis: [
    'Smooth pattern: what is the smallest k that looks perfect? Why is it so small?',
    'Shapes: at what k do the edges of the disk look clean?',
    'Random noise: try k = 8. Why does the SVD help so little here?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.5, 2 * N + 2.5], [-0.5, N + 0.5], [...picture(IMAGES.shapes.M, 0, 1), ...picture(lowRank(SVDS.shapes, 4), 0, 1, N + 2)], 'An image and a version rebuilt from 4 layers.', { size: [640, 320], axes: false, grid: false });

const topic: Topic = {
  id: 'la-svd',
  course: 'linalg',
  number: '2.9',
  title: 'Singular value decomposition',
  blurb: 'Rotate, stretch, rotate; low rank and PCA.',
  icon: 'Σ',
  prereqs: ['la-symmetric'],
  glossary: [
    { id: 'svd', term: 'Singular value decomposition (SVD)', def: '{{A=U\\Sigma V^{\\mathsf T}|A equals U Sigma V transpose}} for any m × n matrix: U and V orthogonal, Σ diagonal with non-negative entries. Rotate, stretch, rotate.' },
    { id: 'singular-value', term: 'Singular value', def: 'A diagonal entry σ of Σ, sorted largest first: the stretch factors of A. They are the square roots of the eigenvalues of {{A^{\\mathsf T}A|A transpose A}}.' },
    { id: 'singular-vectors', term: 'Singular vectors', def: 'Columns of V (right) and U (left), with {{A\\mathbf v_i=\\sigma_i\\mathbf u_i|A v i equals sigma i u i}}: orthonormal input directions and their output directions.' },
    { id: 'low-rank-approx', term: 'Low-rank approximation', def: 'Keeping the first k terms of {{\\sum\\sigma_i\\mathbf u_i\\mathbf v_i^{\\mathsf T}|the sum of sigma i u i v i transpose}}. By the Eckart–Young theorem it is the best rank-k approximation.' },
    { id: 'pca', term: 'Principal component analysis (PCA)', def: 'Finding the directions of greatest variance in data: centre the data matrix and take its SVD. The right singular vectors are the principal components.' },
    { id: 'pseudoinverse', term: 'Pseudoinverse', def: '{{A^+=V\\Sigma^+U^{\\mathsf T}|A plus equals V Sigma plus U transpose}}, inverting the non-zero singular values. {{A^+\\mathbf b|A plus b}} is the shortest least-squares solution.' },
    { id: 'condition-number', term: 'Condition number', def: '{{\\kappa(A)=\\sigma_{\\max}/\\sigma_{\\min}|kappa equals sigma max over sigma min}}: how much relative errors in the data can be amplified in the solution of Ax = b.' },
  ],
  formulas: [
    { name: 'SVD', tex: R`A=U\Sigma V^{\mathsf T},\quad U^{\mathsf T}U=I,\ V^{\mathsf T}V=I`, say: 'A equals U Sigma V transpose, with U and V orthogonal' },
    { name: 'Sum of layers', tex: R`A=\sum_{i=1}^{r}\sigma_i\,\mathbf u_i\mathbf v_i^{\mathsf T}`, say: 'A equals the sum of sigma i u i v i transpose over the rank' },
    { name: 'Singular vectors', tex: R`A\mathbf v_i=\sigma_i\mathbf u_i,\qquad A^{\mathsf T}A\,\mathbf v_i=\sigma_i^2\mathbf v_i`, say: 'A v i equals sigma i u i, and A transpose A v i equals sigma i squared v i' },
    { name: 'Eckart–Young', tex: R`\min_{\operatorname{rank}B\le k}\|A-B\|_F^2=\sigma_{k+1}^2+\dots+\sigma_r^2`, say: 'the smallest squared Frobenius error of a rank k approximation is the sum of the remaining squared singular values' },
    { name: 'Condition number', tex: R`\kappa(A)=\frac{\sigma_{\max}}{\sigma_{\min}}`, say: 'kappa of A equals sigma max over sigma min' },
    { name: 'Pseudoinverse', tex: R`A^+=V\Sigma^+U^{\mathsf T}`, say: 'A plus equals V Sigma plus U transpose' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'The left picture is a 32 × 32 grid: 1024 numbers. The right one was rebuilt from 4 "layers" using 260 numbers. Where do those layers come from?',
      scene: hookScene,
      teaser: R`From the [[svd|singular value decomposition]]. It writes any matrix as a sum of simple rank-1 layers, from most to least important. Keeping the first few compresses images, denoises data, finds the main patterns in measurements (PCA), and reveals how close a matrix is to singular. It is often called the most useful factorisation in applied mathematics.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: every matrix is rotate, stretch, rotate',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Eigenvectors (2.7) only work for square matrices, and can be skewed or complex. Symmetric matrices (2.8) have perfect orthogonal eigenvectors. The SVD gives every matrix, of any shape, a perfect orthogonal description.' },
            { type: 'p', text: 'It needs symmetric matrices (2.8). It explains conditioning (2.10, 6.2), powers PCA in statistics and machine learning, and model reduction in simulation.' },
            { type: 'note', kind: 'compsci', text: 'Proper orthogonal decomposition (POD), used to build fast reduced models of fluid flows, is the SVD of a matrix whose columns are simulation snapshots.' },
          ],
        },
        {
          id: 'geom',
          title: 'The geometric statement',
          blocks: [
            { type: 'p', text: R`A linear map sends the unit circle (sphere) to an ellipse (ellipsoid). The ellipse’s axes have lengths {{\sigma_1\ge\sigma_2\ge\dots\ge0|sigma 1 at least sigma 2 and so on, at least 0}}, the [[singular-value|singular values]], in perpendicular directions {{\mathbf u_i|u i}}. They are the images of perpendicular input directions {{\mathbf v_i|v i}}:` },
            { type: 'eq', eq: { tex: R`A\mathbf v_i=\sigma_i\mathbf u_i`, say: 'A v i equals sigma i u i', label: 'singular vectors' } },
            { type: 'p', text: R`Collect them as columns of orthogonal matrices {{V|V}} and {{U|U}}: {{AV=U\Sigma|A V equals U Sigma}}, so {{A=U\Sigma V^{\mathsf T}|A equals U Sigma V transpose}}. Read right to left: rotate ({{V^{\mathsf T}|V transpose}}), stretch along the axes ({{\Sigma|Sigma}}), rotate ({{U|U}}).` },
          ],
        },
        {
          id: 'how',
          title: 'Where they come from',
          blocks: [
            { type: 'p', text: R`{{A^{\mathsf T}A|A transpose A}} is symmetric positive semidefinite (2.8), so it has orthonormal eigenvectors {{\mathbf v_i|v i}} with eigenvalues {{\lambda_i\ge0|lambda i at least 0}}. Set {{\sigma_i=\sqrt{\lambda_i}|sigma i equals root lambda i}} and {{\mathbf u_i=A\mathbf v_i/\sigma_i|u i equals A v i over sigma i}}. The {{\mathbf u_i|u i}} come out orthonormal too, because {{(A\mathbf v_i)\cdot(A\mathbf v_j)=\mathbf v_i^{\mathsf T}A^{\mathsf T}A\mathbf v_j=\lambda_j\mathbf v_i\cdot\mathbf v_j|A v i dot A v j equals lambda j v i dot v j}}.` },
            { type: 'p', text: 'For a symmetric positive definite matrix, the SVD and the eigendecomposition coincide. For other matrices, singular values and eigenvalues are different numbers.' },
          ],
        },
        {
          id: 'subspaces',
          title: 'The four subspaces, made explicit',
          blocks: [
            { type: 'p', text: R`If the rank is {{r|r}}, there are {{r|r}} non-zero singular values. Then {{\mathbf v_1,\dots,\mathbf v_r|v 1 to v r}} span the row space, the remaining {{\mathbf v|v}}’s the null space, {{\mathbf u_1,\dots,\mathbf u_r|u 1 to u r}} the column space and the remaining {{\mathbf u|u}}’s the left null space. The SVD hands you orthonormal bases for all four subspaces of 2.5 at once.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a matrix as rotate–stretch–rotate, an image rebuilt from a few singular layers, and the principal components of a cloud of data.', anims: [threeStepAnim(), lowRankAnim(), pcaAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-diag', prompt: R`What is the largest singular value of {{\begin{pmatrix}0&-4\\2&0\end{pmatrix}|0, minus 4; 2, 0}}?`, answer: { kind: 'numeric', value: 4, absTol: 1e-9 }, explain: 'It sends e₂ to (−4, 0), length 4, and e₁ to (0, 2), length 2: a rotation after stretches by 4 and 2.' },
        { id: 'rc-sign', prompt: 'Singular values can be…', answer: { kind: 'mc', options: ['Any real number', 'Complex', 'Only zero or positive', 'Only positive integers'], correct: 2 }, explain: 'They are lengths: σ ≥ 0.' },
        { id: 'rc-ata', prompt: 'The singular values of A are the square roots of the eigenvalues of…', answer: { kind: 'mc', options: ['A', 'AᵀA', 'A + Aᵀ', 'A⁻¹'], correct: 1 }, explain: 'AᵀA vᵢ = σᵢ² vᵢ.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: low rank, PCA and conditioning',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'layers',
          title: 'A sum of rank-1 layers',
          blocks: [
            { type: 'p', text: R`Multiplying out {{U\Sigma V^{\mathsf T}|U Sigma V transpose}} gives a sum of rank-1 matrices, each an outer product (a column times a row):` },
            { type: 'eq', eq: { tex: R`A=\sigma_1\mathbf u_1\mathbf v_1^{\mathsf T}+\sigma_2\mathbf u_2\mathbf v_2^{\mathsf T}+\dots+\sigma_r\mathbf u_r\mathbf v_r^{\mathsf T}`, say: 'A equals sigma 1 u 1 v 1 transpose plus sigma 2 u 2 v 2 transpose and so on', label: 'layers' } },
            { type: 'p', text: R`**Eckart–Young:** keeping the first {{k|k}} layers gives the best possible [[low-rank-approx|rank-k approximation]], and the squared error is {{\sigma_{k+1}^2+\dots+\sigma_r^2|the sum of the squares of the dropped singular values}}. If the singular values fall fast, a few layers capture almost everything.` },
          ],
        },
        {
          id: 'pca',
          title: 'Principal component analysis',
          blocks: [
            { type: 'p', text: R`Put data in a matrix {{X|X}}, one row per sample, and subtract each column’s mean. The SVD of {{X|X}} gives the [[pca|principal components]]: the right singular vectors are the directions of greatest spread, and {{\sigma_i^2/(n-1)|sigma i squared over n minus 1}} is the variance along each.` },
            { type: 'p', text: 'Projecting onto the first few components reduces thousands of measured variables to the handful that carry most of the variation. It is the first tool for exploring high-dimensional data.' },
            { type: 'note', kind: 'pitfall', text: 'Centre the data first. Without centring, the first component mostly points at the mean, not along the spread. And put variables on comparable scales, or the one measured in the biggest units dominates.' },
          ],
        },
        {
          id: 'cond',
          title: 'Condition number and pseudoinverse',
          blocks: [
            { type: 'p', text: R`The [[condition-number|condition number]] {{\kappa=\sigma_{\max}/\sigma_{\min}|kappa equals sigma max over sigma min}} says how unevenly A stretches. Solving {{A\mathbf x=\mathbf b|A x equals b}} means dividing by the singular values, so a tiny {{\sigma_{\min}|sigma min}} amplifies errors by up to {{\kappa|kappa}}. Topic 2.10 makes this precise.` },
            { type: 'p', text: R`The [[pseudoinverse]] {{A^+=V\Sigma^+U^{\mathsf T}|A plus equals V Sigma plus U transpose}} inverts the non-zero singular values and leaves zeros alone. {{A^+\mathbf b|A plus b}} is the least-squares solution of smallest length: it works for any shape and any rank.` },
            { type: 'p', text: 'Numerical rank: count singular values above a tolerance (such as σ₁ times 10⁻¹² ). This is how np.linalg.matrix_rank decides.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: compressLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'The best rank-4 approximation of the shapes image keeps most of its energy (sum of σ²). For a 32 × 32 image of pure random noise, how much does rank 4 keep?',
      answer: { kind: 'mc', options: ['Almost all of it, over 95%', 'About three quarters', 'Well under half', 'None at all'], correct: 2 },
      reveal: spectrumReveal(),
      explain: R`Low rank needs structure: patterns that repeat across rows and columns. Noise has none, so its energy spreads over all 32 singular values, and 4 of them hold far less than half. This is why the SVD separates signal (big singular values) from noise (the small, flat tail).`,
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
          title: 'Computing the SVD',
          blocks: [
            { type: 'p', text: R`A full SVD of an {{m\times n|m by n}} matrix costs about {{mn^2|m n squared}} operations (for {{m\ge n|m at least n}}): several times an LU or QR, and expensive for large matrices. Use full_matrices=False to get the thin version.` },
            { type: 'p', text: R`Libraries do not form {{A^{\mathsf T}A|A transpose A}}: that would square the condition number and lose small singular values to rounding. They reduce A to bidiagonal form with orthogonal transformations and iterate.` },
            { type: 'p', text: 'For a large matrix where you only need the top k singular triplets, use truncated or randomised SVD (scipy.sparse.linalg.svds, sklearn’s randomized_svd): they cost roughly k matrix-vector products per iteration.' },
            { type: 'note', kind: 'compsci', text: 'Recommender systems approximate a huge, mostly empty user × item ratings matrix by a low-rank product: the same idea as image compression, with missing entries.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nA = np.array([[3.0, 0], [4, 5]])\nU, s, Vt = np.linalg.svd(A)\nprint(s, s**2)                          # [6.708 2.236] [45. 5.]\nprint(np.allclose(U @ np.diag(s) @ Vt, A))   # True\nprint(s[0] / s[-1], np.linalg.cond(A))  # condition number, twice\n\nrng = np.random.default_rng(0)\nX = rng.normal(size=(200, 3)) @ np.array([[3, 0, 0], [1, 1, 0], [0, 0, 0.1]])\nXc = X - X.mean(axis=0)                 # centre!\nU, s, Vt = np.linalg.svd(Xc, full_matrices=False)\nprint(np.round(s**2 / (s**2).sum(), 3))  # share of variance per component\nprint(np.linalg.pinv(np.array([[1.0, 2], [2, 4]])) @ np.array([1.0, 2]))   # shortest LS solution", say: 'np linalg svd gives singular values 6.708 and 2.236, whose squares are 45 and 5; U times diag s times V transpose rebuilds A, and s 0 over s last equals the condition number. For centred data, the squared singular values give each component’s share of the variance. pinv gives the shortest least-squares solution for a singular matrix.' },
            { type: 'note', kind: 'python', text: 'np.linalg.svd returns V transposed (Vt), and s as a 1D array, largest first. The right singular vectors are the rows of Vt.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Confusing singular values with eigenvalues (they agree only for symmetric positive semidefinite matrices).',
                'Using the columns of Vt instead of its rows as the right singular vectors.',
                'Running PCA on data that has not been centred, or on variables with wildly different units.',
                'Computing the SVD through AᵀA by hand in floating point.',
                'Using full_matrices=True for a tall matrix and storing a huge, useless U.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Reduced-order models of fluid flows keep the top few POD modes of thousands of snapshots, making simulations fast enough for design loops and control.' },
            { type: 'p', text: 'Climate science extracts patterns like El Niño from decades of gridded temperature data as leading singular vectors ("empirical orthogonal functions").' },
            { type: 'p', text: 'Regularised inverse problems damp or drop small singular values, which would otherwise amplify measurement noise into wild solutions.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`Every matrix is {{U\Sigma V^{\mathsf T}|U Sigma V transpose}}: rotate, stretch by σ’s, rotate.`,
                R`{{\sigma_i^2|sigma i squared}} are the eigenvalues of {{A^{\mathsf T}A|A transpose A}}; the singular vectors give orthonormal bases of the four subspaces.`,
                'Truncating the sum of layers gives the best low-rank approximation (Eckart–Young).',
                'PCA is the SVD of centred data; κ = σmax/σmin measures sensitivity; A⁺ solves least squares.',
                'Use library SVDs (thin, truncated or randomised), never AᵀA by hand.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the SVD of {{A=\begin{pmatrix}3&0\\4&5\end{pmatrix}|A equals 3, 0; 4, 5}}.`,
      lines: [
        { tex: R`A^{\mathsf T}A=\begin{pmatrix}25&20\\20&25\end{pmatrix}`, say: 'A transpose A equals 25, 20; 20, 25', why: 'Symmetric positive semidefinite.' },
        { tex: R`\lambda=45,\ 5\ \Rightarrow\ \sigma_1=\sqrt{45}=3\sqrt5,\ \sigma_2=\sqrt5`, say: 'eigenvalues 45 and 5, so sigma 1 is root 45 and sigma 2 is root 5', why: 'Trace 50, determinant 625 − 400 = 225.' },
        { tex: R`\mathbf v_1=\tfrac{1}{\sqrt2}(1,1),\quad\mathbf v_2=\tfrac1{\sqrt2}(1,-1)`, say: 'v 1 equals 1, 1 over root 2 and v 2 equals 1, minus 1 over root 2', why: 'Eigenvectors of AᵀA.' },
        { tex: R`\mathbf u_1=\frac{A\mathbf v_1}{\sigma_1}=\tfrac{1}{\sqrt{10}}(1,3),\quad\mathbf u_2=\frac{A\mathbf v_2}{\sigma_2}=\tfrac1{\sqrt{10}}(3,-1)`, say: 'u 1 equals 1, 3 over root 10 and u 2 equals 3, minus 1 over root 10', why: 'Av₁ = (3, 9)/√2; divide by 3√5.' },
        { tex: R`\kappa=\sigma_1/\sigma_2=3`, say: 'the condition number is 3', why: 'The ellipse is 3 times longer than it is wide.' },
      ],
      takeaway: 'Eigen-decompose AᵀA for V and the σ’s, then uᵢ = Avᵢ/σᵢ. Check: u₁ ⟂ u₂ and A = UΣVᵀ. (By hand only; computers use better algorithms.)',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-diag',
          prompt: R`What is the smaller singular value of {{\begin{pmatrix}3&0\\0&-2\end{pmatrix}|3, 0; 0, minus 2}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Singular values are stretch lengths, never negative.', 'e₂ is sent to (0, −2): length 2.', 'The minus sign goes into U as a reflection.'],
          solution: [{ tex: R`\sigma=3,\ 2`, say: 'the singular values are 3 and 2', why: 'Absolute values of the diagonal for a diagonal matrix.' }],
          solutionFinal: '2',
          truth: 'Abs(-2)',
        },
        {
          id: 'yt-s1',
          prompt: R`What is the largest singular value of {{\begin{pmatrix}3&0\\4&5\end{pmatrix}|3, 0; 4, 5}}?`,
          answer: { kind: 'numeric', value: Math.sqrt(45), relTol: 1e-6 },
          hints: [R`{{A^{\mathsf T}A=\begin{pmatrix}25&20\\20&25\end{pmatrix}|A transpose A equals 25, 20; 20, 25}}.`, 'Its eigenvalues are 45 and 5.', 'Take the square root of the larger.'],
          solution: [{ tex: R`\sigma_1=\sqrt{45}\approx6.708`, say: 'root 45, about 6.708', why: 'From the worked example.' }],
          solutionFinal: '3*sqrt(5)',
          truth: 'sqrt(45)',
        },
        {
          id: 'yt-cond',
          prompt: R`What is the condition number of {{\begin{pmatrix}10&0\\0&0.1\end{pmatrix}|10, 0; 0, 0.1}}?`,
          answer: { kind: 'numeric', value: 100, relTol: 1e-9 },
          hints: ['Singular values are 10 and 0.1.', 'κ = σmax / σmin.', '10 / 0.1.'],
          solution: [{ tex: R`\kappa=\frac{10}{0.1}=100`, say: '10 over 0.1, which is 100', why: 'Relative errors can grow 100-fold.' }],
          solutionFinal: '100',
          truth: '10 / Rational(1, 10)',
        },
        {
          id: 'yt-storage',
          prompt: 'How many numbers are needed to store a rank-5 approximation of a 100 × 100 matrix as σ’s, u’s and v’s?',
          answer: { kind: 'numeric', value: 1005, absTol: 1e-9 },
          hints: ['Each layer needs one σ, one u (100 numbers) and one v (100 numbers).', '201 per layer.', 'Times 5.'],
          solution: [{ tex: R`5\,(100+100+1)=1005`, say: '5 times 201, which is 1005', why: 'About 10% of the 10 000 entries.' }],
          solutionFinal: '1005',
          truth: '5*(100 + 100 + 1)',
        },
        {
          id: 'yt-rank',
          prompt: 'A 6 × 4 matrix has singular values 5, 2, 0 and 0. What is its rank?',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Rank = number of non-zero singular values.', 'Two are non-zero.', 'So its null space has dimension 4 − 2.'],
          solution: [{ tex: R`r=\#\{\sigma_i>0\}=2`, say: 'the rank is 2', why: 'Each non-zero σ is one kept direction.' }],
          solutionFinal: '2',
          truth: '2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-lowrank',
        title: 'Best rank-k approximation',
        prompt: 'Write `low_rank(A, k)` returning the best rank-k approximation of a NumPy matrix A, using np.linalg.svd (thin). If k ≥ the number of singular values, return A unchanged (a copy).',
        starter: 'import numpy as np\n\ndef low_rank(A, k):\n    return np.asarray(A, float)[:, :k]\n',
        solution: 'import numpy as np\n\ndef low_rank(A, k):\n    A = np.asarray(A, float)\n    U, s, Vt = np.linalg.svd(A, full_matrices=False)\n    if k >= len(s):\n        return A.copy()\n    return (U[:, :k] * s[:k]) @ Vt[:k]\n',
        tests: [
          'import numpy as np',
          'rng = np.random.default_rng(1)',
          'A = rng.normal(size=(8, 6))',
          'def test_rank():',
          '    assert np.linalg.matrix_rank(low_rank(A, 2)) == 2',
          'def test_eckart_young():',
          '    s = np.linalg.svd(A, compute_uv=False)',
          '    err = np.linalg.norm(A - low_rank(A, 3))',
          '    assert abs(err - np.sqrt((s[3:] ** 2).sum())) < 1e-10',
          'def test_full():',
          '    assert np.allclose(low_rank(A, 10), A)',
        ].join('\n'),
        hints: ['U, s, Vt = np.linalg.svd(A, full_matrices=False).', 'Keep the first k columns of U, entries of s and rows of Vt.', 'U[:, :k] * s[:k] scales the columns; then @ Vt[:k].'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in a rank-k approximation with NumPy.',
      template: 'import numpy as np\nA = np.arange(1.0, 13.0).reshape(4, 3) + np.eye(4, 3)\nk = 1\nU, s, Vt = np.linalg.⟦fn⟧(A, full_matrices=False)\nAk = U[:, :k] * s[:k] ⟦op⟧ Vt[:k]\n',
      blanks: [
        { id: 'fn', answers: ['svd'], check: 'exact', width: 4, hint: 'The singular value decomposition.' },
        { id: 'op', answers: ['@'], check: 'exact', width: 2, hint: 'Matrix product of the scaled columns with the rows of Vt.' },
      ],
      tests: ['def test_rank1():', '    assert np.linalg.matrix_rank(Ak) == 1', '    assert abs(np.linalg.norm(A - Ak) - np.sqrt((s[1:] ** 2).sum())) < 1e-10'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Fluid dynamics', title: 'Reduced-order models', text: 'POD modes from the SVD of simulation snapshots give models with tens of unknowns instead of millions.' },
        { field: 'Data science', title: 'PCA', text: 'Gene-expression, survey and sensor data are explored by projecting onto the leading principal components.' },
        { field: 'Recommender systems', title: 'Low-rank factorisation', text: 'Ratings matrices are approximated by low-rank products to predict missing entries.' },
        { field: 'Inverse problems', title: 'Regularisation', text: 'Truncating small singular values stabilises deblurring, tomography and seismic inversion.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-cond',
          title: 'Condition number from singular values',
          difficulty: 'easy',
          prompt: 'Write `cond2(A)` returning σmax/σmin of a NumPy matrix (use np.linalg.svd with compute_uv=False). Return float("inf") if σmin is 0.',
          starter: 'import numpy as np\n\ndef cond2(A):\n    return 1.0\n',
          solution: 'import numpy as np\n\ndef cond2(A):\n    s = np.linalg.svd(np.asarray(A, float), compute_uv=False)\n    return float("inf") if s[-1] == 0 else s[0] / s[-1]\n',
          tests: ['import numpy as np', 'def test_values():', '    assert abs(cond2([[10, 0], [0, 0.1]]) - 100) < 1e-9', '    assert abs(cond2([[3, 0], [4, 5]]) - 3) < 1e-12', '    assert cond2([[1, 2], [2, 4]]) > 1e15'].join('\n'),
          hints: ['Singular values come sorted, largest first.', 'Divide the first by the last.', 'Guard against division by exactly 0.'],
        },
        {
          id: 'pb-energy',
          title: 'Energy captured',
          difficulty: 'easy',
          prompt: 'Write `energy(s, k)` returning the fraction Σ_{i<k} σᵢ² / Σ σᵢ² for a list of singular values s.',
          starter: 'def energy(s, k):\n    return k / len(s)\n',
          solution: 'def energy(s, k):\n    total = sum(v * v for v in s)\n    return sum(v * v for v in s[:k]) / total\n',
          tests: ['def test_values():', '    assert energy([3, 4], 1) == 9 / 25', '    assert energy([1, 1, 1, 1], 2) == 0.5'].join('\n'),
          hints: ['Square the singular values.', 'Sum the first k.', 'Divide by the total.'],
        },
        {
          id: 'pb-pca',
          title: 'PCA from scratch',
          difficulty: 'medium',
          prompt: 'Write `pca(X, k)` for a data matrix X (rows = samples). Centre each column, take the thin SVD, and return (components, ratio): the first k rows of Vt, and the fraction of total variance each of them explains.',
          starter: 'import numpy as np\n\ndef pca(X, k):\n    U, s, Vt = np.linalg.svd(np.asarray(X, float), full_matrices=False)\n    return Vt[:k], s[:k] / s.sum()\n',
          solution: 'import numpy as np\n\ndef pca(X, k):\n    X = np.asarray(X, float)\n    Xc = X - X.mean(axis=0)\n    U, s, Vt = np.linalg.svd(Xc, full_matrices=False)\n    var = s ** 2\n    return Vt[:k], var[:k] / var.sum()\n',
          tests: [
            'import numpy as np',
            'rng = np.random.default_rng(2)',
            't = rng.normal(size=500)',
            'X = np.column_stack([t, 2 * t, 0.01 * rng.normal(size=500)]) + [5, -3, 7]',
            'def test_direction():',
            '    comps, ratio = pca(X, 1)',
            '    d = comps[0] / np.linalg.norm(comps[0])',
            '    assert abs(abs(d @ np.array([1, 2, 0]) / np.sqrt(5)) - 1) < 1e-4',
            'def test_ratio():',
            '    comps, ratio = pca(X, 2)',
            '    assert ratio[0] > 0.999 and ratio.sum() <= 1 + 1e-12',
          ].join('\n'),
          hints: ['Subtract X.mean(axis=0) first.', 'Explained variance is proportional to s².', 'Return Vt[:k] and var[:k] / var.sum().'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 29 "Singular value decomposition", with its problem set', why: 'Derivation from AᵀA and the four-subspace picture.' },
        { source: 'Steve Brunton (YouTube)', item: '"Singular Value Decomposition (SVD)" video series: image compression, PCA and the economy SVD', why: 'Applied walk-throughs with Python code.' },
        { source: 'Brunton & Kutz, "Data-Driven Science and Engineering"', item: 'Chapter 1 "Singular Value Decomposition (SVD)"', why: 'Exercises on low-rank approximation, PCA and POD.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does A = UΣVᵀ say geometrically, why does truncating it give good compressions, and what do singular values tell you about solving Ax = b? Use the words "rotate", "rank" and "condition number".',
      quiz: [
        { id: 'qz-orth', prompt: 'All singular values of an orthogonal matrix equal…', answer: { kind: 'numeric', value: 1, absTol: 1e-9 }, explain: 'It preserves every length: no stretching.' },
        { id: 'qz-ey', prompt: 'Singular values 5, 3, 1. The best rank-1 approximation has squared Frobenius error…', answer: { kind: 'numeric', value: 10, absTol: 1e-9 }, explain: '3² + 1² = 10 (Eckart–Young).' },
        { id: 'qz-pca', prompt: 'Before PCA you should…', answer: { kind: 'mc', options: ['Sort the rows', 'Centre each variable (subtract its mean)', 'Invert the data matrix', 'Square every entry'], correct: 1 }, explain: 'Otherwise the first component points at the mean.' },
      ],
    },
  ],
};

export default topic;
