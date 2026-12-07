/**
 * Linear algebra 2.6 — Orthogonality: Gram–Schmidt, QR and least squares.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';
import { arrow } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number] };

/** Least-squares line through points: [intercept, slope]. */
export function fitLine(pts: Pt[]): [number, number] {
  const n = pts.length;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const [x, y] of pts) {
    sx += x; sy += y; sxx += x * x; sxy += x * y;
  }
  const d = n * sxx - sx * sx;
  if (Math.abs(d) < 1e-12) return [sy / n, 0];
  return [(sxx * sy - sx * sxy) / d, (n * sxy - sx * sy) / d];
}

/** Least-squares parabola y = c0 + c1 x + c2 x² (3×3 normal equations; fine for a handful of points). */
function fitParabola(pts: Pt[]): number[] {
  const S = (p: number) => pts.reduce((s, [x]) => s + x ** p, 0);
  const T = (p: number) => pts.reduce((s, [x, y]) => s + y * x ** p, 0);
  const M = [[S(0), S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]];
  const b = [T(0), T(1), T(2)];
  // Cramer is fine for 3×3 here
  const det3 = (A: number[][]) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  const D = det3(M);
  if (Math.abs(D) < 1e-9) return [...fitLine(pts), 0];
  return [0, 1, 2].map((k) => det3(M.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)))) / D);
}

const DATA: Pt[] = [[0, 1], [1, 2], [2, 2], [3, 4]];

// ------------------------------------------------------------------ animations

function gsAnim(): AnimationDef {
  const a: Pt = [3, 1], b: Pt = [1, 2];
  const na = Math.hypot(...a);
  const q1: Pt = [a[0] / na, a[1] / na];
  const c = b[0] * q1[0] + b[1] * q1[1];
  const p: Pt = [c * q1[0], c * q1[1]];
  const w: Pt = [b[0] - p[0], b[1] - p[1]];
  const nw = Math.hypot(...w);
  const q2: Pt = [w[0] / nw, w[1] / nw];
  const box = (items: SceneItem[], alt: string) => scene([-1.5, 3.5], [-1, 3], items, alt, SQ);
  return anim(
    'gram-schmidt',
    'Gram–Schmidt: straighten, then shrink',
    [
      frame(box([arrow([0, 0], a, 'q-x'), arrow([0, 0], b, 'q-t')], 'Two vectors a and b at an angle.'), 'Two independent vectors, a and b, not perpendicular. Goal: an orthonormal pair spanning the same plane.'),
      frame(box([arrow([0, 0], a, 'q-x', 1.5), arrow([0, 0], q1, 'q-x'), arrow([0, 0], b, 'q-t')], 'a shrunk to unit length.'), 'Step 1: q 1 is a divided by its length.', { tex: R`\mathbf q_1=\frac{\mathbf a}{|\mathbf a|}`, say: 'q 1 equals a over its length' }),
      frame(box([arrow([0, 0], q1, 'q-x'), arrow([0, 0], b, 'q-t', 1.5), { kind: 'segment', a: [0, 0], b: p, role: 'muted', width: 5 }, arrow(p, b, 'result')], 'b split into a part along q1 and a part perpendicular.'), `Step 2: remove from b its shadow along q 1 (grey, length ${fmt(c, 3)}). What remains (green) is perpendicular to q 1.`, { tex: R`\mathbf w=\mathbf b-(\mathbf q_1\cdot\mathbf b)\,\mathbf q_1`, say: 'w equals b minus q 1 dot b times q 1' }),
      frame(box([arrow([0, 0], q1, 'q-x'), arrow([0, 0], q2, 'result'), { kind: 'polyline', points: [[0.2 * q1[0], 0.2 * q1[1]], [0.2 * (q1[0] + q2[0]), 0.2 * (q1[1] + q2[1])], [0.2 * q2[0], 0.2 * q2[1]]], role: 'muted', width: 1.5 }], 'Two perpendicular unit vectors.'), 'Step 3: shrink w to unit length. q 1 and q 2 are orthonormal and span the same plane as a and b. With more vectors, remove the shadows on all earlier q’s, then normalise.', { tex: R`\mathbf q_2=\frac{\mathbf w}{|\mathbf w|}`, say: 'q 2 equals w over its length' }),
    ],
  );
}

function lsAnim(): AnimationDef {
  const [c0, c1] = fitLine(DATA);
  const lines: [number, number][] = [[2.5, 0], [1.5, 0.4], [1.2, 0.7], [c0, c1]];
  return anim(
    'least-squares',
    'The line with the smallest squared misses',
    lines.map(([i0, s], k) => {
      const res = DATA.map(([x, y]) => y - (i0 + s * x));
      const sse = res.reduce((t, r) => t + r * r, 0);
      const items: SceneItem[] = [{ kind: 'line', through: [0, i0], slope: s, role: k === lines.length - 1 ? 'done' : 'q-slope', width: 3 }];
      DATA.forEach(([x, y], j) => {
        const yh = i0 + s * x;
        items.push({ kind: 'rect', x: x, y: Math.min(y, yh), w: Math.abs(res[j]) * 0.6, h: Math.abs(res[j]), role: 'error', opacity: 0.25 });
        items.push({ kind: 'segment', a: [x, y], b: [x, yh], role: 'error', width: 2 });
        items.push({ kind: 'point', at: [x, y], role: 'q-x', r: 6 });
      });
      return frame(
        scene([-0.5, 4], [-0.5, 5], items, `Data points with the line y equals ${fmt(i0, 3)} plus ${fmt(s, 3)} x and its residuals.`, { size: [520, 440] }),
        k === lines.length - 1
          ? `The least-squares line y equals ${fmt(c0, 3)} plus ${fmt(c1, 3)} x. Its total squared miss, ${fmt(sse, 3)}, is the smallest possible. The red squares picture each squared residual.`
          : `Try y equals ${fmt(i0, 3)} plus ${fmt(s, 3)} x. The vertical misses (residuals) are red; the sum of their squares is ${fmt(sse, 3)}.`,
        { tex: R`\sum r_i^2=${fmt(sse, 3)}`, say: `the sum of squared residuals is ${fmt(sse, 3)}` },
      );
    }),
  );
}

function projectAnim(): AnimationDef {
  const b: P3 = [1, 2, 2.5];
  const p: P3 = [1, 2, 0];
  const v3 = (items: Item3D[], alt: string): Scene => ({ ...scene([-0.5, 2.5], [-0.5, 2.8], [], alt), view3d: { z: [-0.3, 3], items, azimuth: -55, elevation: 22 } });
  const plane: Item3D = { kind: 'quad', corners: [[-0.5, -0.5, 0], [2.5, -0.5, 0], [2.5, 2.8, 0], [-0.5, 2.8, 0]], role: 'q-a', opacity: 0.3 };
  return anim(
    'projection-3d',
    'Projection onto a plane',
    [
      frame(v3([plane, { kind: 'arrow', from: [0, 0, 0], to: b, role: 'q-t', label: 'b' }], 'A vector b above a plane.'), 'The yellow plane is the column space of A: every output A x. The target b sticks out of it, so A x equals b has no exact solution.'),
      frame(v3([plane, { kind: 'arrow', from: [0, 0, 0], to: b, role: 'q-t', label: 'b' }, { kind: 'arrow', from: [0, 0, 0], to: p, role: 'result', label: 'p = Ax̂' }, { kind: 'arrow', from: p, to: b, role: 'error', label: 'e' }], 'b, its projection p in the plane, and the error e straight up.'),
        'The closest point in the plane is the projection p. The error e from p to b is perpendicular to the plane, so it is perpendicular to every column of A: A transpose e equals 0. That single fact gives the normal equations. Drag to check the right angle.',
        { tex: R`A^{\mathsf T}(\mathbf b-A\hat{\mathbf x})=\mathbf0\ \Rightarrow\ A^{\mathsf T}A\,\hat{\mathbf x}=A^{\mathsf T}\mathbf b`, say: 'A transpose times b minus A x hat equals zero, so A transpose A x hat equals A transpose b' }),
    ],
  );
}

// errors measured with NumPy: max coefficient error fitting a degree-d polynomial (true coefficients all 1) at 50 points in [0, 1]
const DEG = [2, 4, 6, 8, 10, 12];
const COND = [2.2e1, 6.4e2, 2.0e4, 6.3e5, 2.0e7, 6.8e8];
const ERR_NE = [2.4e-14, 1.8e-11, 4.9e-9, 7.2e-6, 2.1e-3, 2.4e1];
const ERR_QR = [2.2e-16, 2.4e-14, 9.7e-13, 1.4e-11, 1.2e-9, 3.4e-8];

function neReveal(): AnimationDef {
  return anim(
    'normal-vs-qr',
    'Normal equations versus QR',
    DEG.map((d, k) =>
      frame(
        scene([1, 13], [-17, 2], [
          { kind: 'polyline', points: DEG.slice(0, k + 1).map((g, i) => [g, Math.log10(ERR_NE[i])] as Pt), role: 'error', width: 2.5 },
          { kind: 'polyline', points: DEG.slice(0, k + 1).map((g, i) => [g, Math.log10(ERR_QR[i])] as Pt), role: 'result', width: 2.5 },
          { kind: 'point', at: [d, Math.log10(ERR_NE[k])], role: 'error', r: 5, label: 'normal eqs', labelDir: 'nw' },
          { kind: 'point', at: [d, Math.log10(ERR_QR[k])], role: 'result', r: 5, label: 'QR / lstsq', labelDir: 'se' },
          { kind: 'hline', y: 0, role: 'muted', dash: true },
        ], `Coefficient error against polynomial degree up to ${d}, for the normal equations and for QR.`, { logTicks: { y: true }, xLabel: 'degree', yLabel: 'error' }),
        d === 12
          ? `Degree 12: condition number about ${sayNum(COND[k], 2)}. Through QR the coefficients are still right to about 8 digits; through the normal equations the error is about 24: no correct digits at all.`
          : `Degree ${d}: condition number about ${sayNum(COND[k], 2)}. Normal-equation error ${sayNum(ERR_NE[k], 2)}; QR error ${sayNum(ERR_QR[k], 2)}.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const fitLab: SandboxDef = {
  id: 'fit-lab',
  title: 'Least-squares fitting',
  intro: R`Drag the five data points. The curve is the least-squares fit: it minimises the sum of the squared vertical misses (red).`,
  choices: [{ id: 'model', label: 'Model', init: 'line', options: [{ value: 'line', label: 'Line c₀ + c₁x' }, { value: 'quad', label: 'Parabola c₀ + c₁x + c₂x²' }, { value: 'const', label: 'Constant c₀ (the mean)' }] }],
  points: [[0.5, 1], [1.5, 2.2], [2.5, 1.8], [3.5, 3.5], [4.5, 3.9]].map((p, i) => ({ id: `p${i}`, label: `point ${i + 1}`, init: p as Pt, role: 'q-x' as const, constrain: (q: Pt) => [Math.max(0, Math.min(5, q[0])), Math.max(-1, Math.min(6, q[1]))] as Pt })),
  render: (s) => {
    const pts = [0, 1, 2, 3, 4].map((i) => s.points[`p${i}`]);
    let c: number[];
    if (s.choices.model === 'const') c = [pts.reduce((t, p) => t + p[1], 0) / pts.length, 0, 0];
    else if (s.choices.model === 'line') c = [...fitLine(pts), 0];
    else c = fitParabola(pts);
    const f = (x: number) => c[0] + c[1] * x + c[2] * x * x;
    const items: SceneItem[] = [{ kind: 'fn', f, role: 'done', width: 3 }];
    let sse = 0;
    for (const [x, y] of pts) {
      sse += (y - f(x)) ** 2;
      items.push({ kind: 'segment', a: [x, y], b: [x, f(x)], role: 'error', width: 2 });
    }
    const readouts: Readout[] = [
      { label: 'coefficients', value: c.slice(0, s.choices.model === 'quad' ? 3 : s.choices.model === 'line' ? 2 : 1).map((v) => fmt(v, 4)).join(', '), role: 'done' },
      { label: 'sum of squared residuals', value: fmt(sse, 4), role: 'error' },
    ];
    return { scene: scene([-0.3, 5.3], [-1.2, 6.2], items, `Five data points with a least-squares ${s.choices.model} fit.`, { size: [560, 440] }), readouts };
  },
  tryThis: [
    'Drag one point far away. How much does the line move? (Least squares is sensitive to outliers.)',
    'Switch from line to parabola. Can the error ever go up when you add a term?',
    'Constant model: check that the fitted value is the average of the y values.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.5, 4], [-0.5, 5], [
  ...DATA.map((p) => ({ kind: 'point' as const, at: p, role: 'q-x' as const, r: 7 })),
  { kind: 'line', through: [0, 0.9], slope: 0.9, role: 'muted', width: 2, dash: true },
  { kind: 'label', at: [1.7, 4.3], text: 'best line?', role: 'active', anchor: 'middle', hand: true, size: 22 },
], 'Four data points that do not lie on one line.', { size: [520, 440] });

const topic: Topic = {
  id: 'la-orthogonality',
  course: 'linalg',
  number: '2.6',
  title: 'Orthogonality',
  blurb: 'Gram–Schmidt, QR and least squares.',
  icon: '⟂',
  prereqs: ['la-spaces'],
  glossary: [
    { id: 'orthonormal', term: 'Orthonormal', def: 'Vectors that are mutually perpendicular and each of length 1. Coordinates in an orthonormal basis are just dot products.' },
    { id: 'orthogonal-matrix', term: 'Orthogonal matrix', def: 'A square matrix Q with orthonormal columns: {{Q^{\\mathsf T}Q=I|Q transpose Q equals I}}, so {{Q^{-1}=Q^{\\mathsf T}|Q inverse equals Q transpose}}. It preserves lengths and angles: rotations and reflections.' },
    { id: 'gram-schmidt', term: 'Gram–Schmidt', def: 'Turning independent vectors into an orthonormal basis of the same span: subtract from each vector its projections on the earlier ones, then normalise.' },
    { id: 'qr-factorisation', term: 'QR factorisation', def: '{{A=QR|A equals Q R}} with Q having orthonormal columns and R upper triangular: Gram–Schmidt written as matrices.' },
    { id: 'least-squares', term: 'Least squares', def: 'Choosing x to minimise {{|A\\mathbf x-\\mathbf b|^2|the squared length of A x minus b}} when Ax = b has no exact solution.' },
    { id: 'normal-equations', term: 'Normal equations', def: '{{A^{\\mathsf T}A\\hat{\\mathbf x}=A^{\\mathsf T}\\mathbf b|A transpose A x hat equals A transpose b}}: the least-squares condition that the residual is perpendicular to the column space.' },
    { id: 'residual', term: 'Residual', def: 'The miss {{\\mathbf r=\\mathbf b-A\\mathbf x|r equals b minus A x}}: how far a candidate solution is from satisfying the equations.' },
  ],
  formulas: [
    { name: 'Coordinates in an orthonormal basis', tex: R`\mathbf v=\sum_i(\mathbf q_i\cdot\mathbf v)\,\mathbf q_i`, say: 'v equals the sum of q i dot v times q i' },
    { name: 'Orthogonal matrix', tex: R`Q^{\mathsf T}Q=I,\qquad|Q\mathbf x|=|\mathbf x|`, say: 'Q transpose Q equals I, and Q preserves lengths' },
    { name: 'Projection onto C(A)', tex: R`\mathbf p=A(A^{\mathsf T}A)^{-1}A^{\mathsf T}\mathbf b`, say: 'p equals A times A transpose A inverse times A transpose b' },
    { name: 'Normal equations', tex: R`A^{\mathsf T}A\,\hat{\mathbf x}=A^{\mathsf T}\mathbf b`, say: 'A transpose A x hat equals A transpose b' },
    { name: 'Least squares by QR', tex: R`A=QR\ \Rightarrow\ R\,\hat{\mathbf x}=Q^{\mathsf T}\mathbf b`, say: 'with A equals Q R, solve R x hat equals Q transpose b' },
    { name: 'Gram–Schmidt step', tex: R`\mathbf w_k=\mathbf a_k-\sum_{i<k}(\mathbf q_i\cdot\mathbf a_k)\mathbf q_i,\quad\mathbf q_k=\frac{\mathbf w_k}{|\mathbf w_k|}`, say: 'w k equals a k minus its projections on the earlier q i; q k equals w k over its length' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Four measurements, no line passes through all of them. Which line fits "best", and how would a computer find it?',
      scene: hookScene,
      teaser: R`The one that makes the sum of squared misses smallest: here {{y=0.9+0.9x|y equals 0.9 plus 0.9 x}}. Geometrically, it comes from dropping a perpendicular, the same right angle as a shadow. Perpendicular (orthogonal) vectors make this and many other computations simple and accurate.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: orthonormal bases',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Any basis lets you build every vector of a space (2.5). An orthonormal basis does it with no effort: coordinates are dot products, lengths are preserved, and nothing amplifies rounding errors.' },
            { type: 'p', text: 'This needs dot products and projections (2.1) and the four subspaces (2.5). Least squares underlies regression (4.8) and model fitting; QR underlies eigenvalue algorithms (6.9).' },
            { type: 'note', kind: 'compsci', text: 'Fitting a model to data, from calibrating a sensor to training a linear model, is a least-squares problem in most cases.' },
          ],
        },
        {
          id: 'onb',
          title: 'Orthonormal bases',
          blocks: [
            { type: 'p', text: R`Vectors {{\mathbf q_1,\dots,\mathbf q_n|q 1 to q n}} are [[orthonormal]] if {{\mathbf q_i\cdot\mathbf q_j=0|q i dot q j equals 0}} for {{i\ne j|i not equal to j}} and each has length 1. In such a basis the coordinates of {{\mathbf v|v}} are just {{\mathbf q_i\cdot\mathbf v|q i dot v}}: no system to solve.` },
            { type: 'p', text: R`Example: {{\mathbf q_1=(0.6,0.8)|q 1 equals 0.6, 0.8}}, {{\mathbf q_2=(-0.8,0.6)|q 2 equals minus 0.8, 0.6}}. The vector {{(2,1)|2, 1}} has coordinates {{\mathbf q_1\cdot(2,1)=2|q 1 dot 2, 1 equals 2}} and {{\mathbf q_2\cdot(2,1)=-1|q 2 dot 2, 1 equals minus 1}}: {{(2,1)=2\mathbf q_1-\mathbf q_2|2, 1 equals 2 q 1 minus q 2}}.` },
          ],
        },
        {
          id: 'qmat',
          title: 'Orthogonal matrices',
          blocks: [
            { type: 'p', text: R`Put orthonormal vectors as columns of a square matrix {{Q|Q}}. Then {{Q^{\mathsf T}Q=I|Q transpose Q equals I}}: the inverse is just the transpose. Such an [[orthogonal-matrix|orthogonal matrix]] preserves lengths and angles: {{|Q\mathbf x|=|\mathbf x||the length of Q x equals the length of x}}. Rotations and reflections are the examples.` },
            { type: 'p', text: 'Because lengths are preserved, multiplying by Q never magnifies errors. That is why numerical methods are built from orthogonal transformations whenever possible.' },
          ],
        },
        {
          id: 'gs',
          title: 'Gram–Schmidt',
          blocks: [
            { type: 'p', text: R`[[gram-schmidt|Gram–Schmidt]] turns any independent vectors into an orthonormal basis of the same span. Take them one at a time: subtract the projections on all the {{\mathbf q|q}}’s found so far, then divide by the length.` },
            { type: 'eq', eq: { tex: R`\mathbf w_k=\mathbf a_k-\sum_{i<k}(\mathbf q_i\cdot\mathbf a_k)\,\mathbf q_i,\qquad\mathbf q_k=\frac{\mathbf w_k}{|\mathbf w_k|}`, say: 'w k equals a k minus the sum of its projections on the earlier q’s; q k equals w k over its length', label: 'Gram–Schmidt' } },
            { type: 'p', text: R`If some {{\mathbf w_k|w k}} comes out as {{\mathbf0|zero}}, then {{\mathbf a_k|a k}} was a combination of the earlier vectors: they were not independent.` },
          ],
        },
        {
          id: 'qr',
          title: 'QR factorisation',
          blocks: [
            { type: 'p', text: R`Gram–Schmidt as matrices: each {{\mathbf a_k|a k}} is a combination of {{\mathbf q_1,\dots,\mathbf q_k|q 1 to q k}} only. So {{A=QR|A equals Q R}}, where {{Q|Q}} has orthonormal columns and {{R|R}} is upper triangular with entries {{r_{ik}=\mathbf q_i\cdot\mathbf a_k|r i k equals q i dot a k}}.` },
            { type: 'p', text: 'Libraries compute QR with Householder reflections rather than Gram–Schmidt, because it stays accurate even when the columns of A are nearly dependent.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: Gram–Schmidt on two vectors, the least-squares line found by shrinking the squared misses, and projection onto a plane in 3D (drag to rotate).', anims: [gsAnim(), lsAnim(), projectAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-coord', prompt: R`In the orthonormal basis {{\mathbf q_1=(0.6,0.8)|q 1 equals 0.6, 0.8}}, {{\mathbf q_2=(-0.8,0.6)|q 2 equals minus 0.8, 0.6}}, what is the {{\mathbf q_2|q 2}}-coordinate of {{(2,1)|2, 1}}?`, answer: { kind: 'numeric', value: -1, absTol: 1e-9 }, explain: R`{{\mathbf q_2\cdot(2,1)=-1.6+0.6=-1|q 2 dot 2, 1 equals minus 1.6 plus 0.6, which is minus 1}}.` },
        { id: 'rc-qinv', prompt: 'For an orthogonal matrix Q, the inverse is…', answer: { kind: 'mc', options: ['Q itself', 'Qᵀ', '−Q', 'It has none'], correct: 1 }, explain: 'QᵀQ = I.' },
        { id: 'rc-ls', prompt: 'At the least-squares solution, the residual b − Ax̂ is…', answer: { kind: 'mc', options: ['Zero', 'Perpendicular to every column of A', 'Parallel to b', 'As large as possible'], correct: 1 }, explain: 'It is perpendicular to the column space: Aᵀ(b − Ax̂) = 0.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: least squares',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'problem',
          title: 'More equations than unknowns',
          blocks: [
            { type: 'p', text: R`Fitting {{y=c_0+c_1x|y equals c 0 plus c 1 x}} to four points gives four equations in two unknowns: {{A\mathbf c=\mathbf y|A c equals y}} with {{A|A}} of size {{4\times2|4 by 2}}. Usually no exact solution exists: {{\mathbf y|y}} is not in the column space. Measurements always contain noise.` },
            { type: 'p', text: R`[[least-squares|Least squares]] chooses {{\hat{\mathbf c}|c hat}} to make the [[residual]] {{\mathbf y-A\mathbf c|y minus A c}} as short as possible: minimise the sum of the squared misses.` },
          ],
        },
        {
          id: 'normal',
          title: 'The normal equations',
          blocks: [
            { type: 'p', text: R`The closest point {{A\hat{\mathbf x}|A x hat}} in the column space is the projection of {{\mathbf b|b}}; the error {{\mathbf b-A\hat{\mathbf x}|b minus A x hat}} is perpendicular to every column. In symbols {{A^{\mathsf T}(\mathbf b-A\hat{\mathbf x})=\mathbf0|A transpose times the error equals zero}}, which rearranges to the [[normal-equations|normal equations]]:` },
            { type: 'eq', eq: { tex: R`A^{\mathsf T}A\,\hat{\mathbf x}=A^{\mathsf T}\mathbf b`, say: 'A transpose A x hat equals A transpose b', label: 'normal equations' } },
            { type: 'p', text: R`{{A^{\mathsf T}A|A transpose A}} is square ({{n\times n|n by n}}) and invertible when the columns of {{A|A}} are independent. The same answer comes from calculus: set the gradient of {{|A\mathbf x-\mathbf b|^2|the squared error}} to zero (1.9).` },
          ],
        },
        {
          id: 'line',
          title: 'Fitting a line',
          blocks: [
            { type: 'p', text: R`For the points {{(0,1),(1,2),(2,2),(3,4)|0, 1; 1, 2; 2, 2; 3, 4}}: {{A^{\mathsf T}A=\begin{pmatrix}4&6\\6&14\end{pmatrix}|A transpose A equals 4, 6; 6, 14}} and {{A^{\mathsf T}\mathbf y=\begin{pmatrix}9\\18\end{pmatrix}|A transpose y equals 9, 18}}. Solving gives {{c_0=0.9,\ c_1=0.9|c 0 equals 0.9 and c 1 equals 0.9}}.` },
            { type: 'p', text: 'Nothing restricts this to lines: any model that is linear in its unknown coefficients (polynomials, sums of sines, combinations of known curves) is fitted the same way, with more columns in A.' },
          ],
        },
        {
          id: 'qrls',
          title: 'Least squares with QR',
          blocks: [
            { type: 'p', text: R`With {{A=QR|A equals Q R}}, the normal equations simplify: {{R^{\mathsf T}Q^{\mathsf T}QR\hat{\mathbf x}=R^{\mathsf T}Q^{\mathsf T}\mathbf b|R transpose R x hat equals R transpose Q transpose b}}, so {{R\hat{\mathbf x}=Q^{\mathsf T}\mathbf b|R x hat equals Q transpose b}}: one triangular solve, never forming {{A^{\mathsf T}A|A transpose A}}.` },
            { type: 'note', kind: 'pitfall', text: 'Forming AᵀA squares the condition number (2.10): if A loses 8 digits to sensitivity, AᵀA loses 16, which is everything in double precision. The prediction below shows this happening.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: fitLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Fit a degree-12 polynomial to 50 points in [0, 1] (the exact coefficients are all 1). The matrix A is badly conditioned (about 7 × 10⁸). Solving the normal equations AᵀAx = Aᵀb gives coefficients correct to about…',
      answer: { kind: 'mc', options: ['15 digits', '8 digits', '3 digits', 'No digits at all'], correct: 3 },
      reveal: neReveal(),
      explain: R`Forming {{A^{\mathsf T}A|A transpose A}} squares the condition number to about {{5\times10^{17}|5 times 10 to the 17}}, beyond the {{10^{16}|10 to the 16}} that double precision can handle: the computed coefficients are off by about 24. QR (or np.linalg.lstsq) works with A directly and keeps about 8 digits.`,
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
          title: 'Stable least squares',
          blocks: [
            { type: 'p', text: R`Costs for {{m\times n|m by n}} with {{m\gg n|m much bigger than n}}: forming {{A^{\mathsf T}A|A transpose A}} costs about {{mn^2|m n squared}}; Householder QR about {{2mn^2|2 m n squared}}. QR costs twice as much and is far more accurate on hard problems.` },
            { type: 'p', text: 'Classical Gram–Schmidt (subtract all projections computed from the original vector) slowly loses orthogonality in floating point. Modified Gram–Schmidt (subtract one projection at a time from the updated vector) is better; Householder reflections are best and are what LAPACK uses.' },
            { type: 'p', text: 'Polynomial fitting with plain powers 1, x, x², … is badly conditioned because high powers look alike on [0, 1]. Scaling x to [−1, 1] and using orthogonal polynomials (Chebyshev, Legendre) fixes it (6.4).' },
            { type: 'note', kind: 'compsci', text: 'np.linalg.lstsq uses the SVD (2.9), the most robust method: it also handles dependent columns gracefully, returning the shortest least-squares solution.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nx = np.array([0, 1, 2, 3.0])\ny = np.array([1, 2, 2, 4.0])\nA = np.column_stack([np.ones_like(x), x])\n\nc, res, rank, sv = np.linalg.lstsq(A, y, rcond=None)\nprint(c, res)                       # [0.9 0.9] [0.7]\n\nQ, R = np.linalg.qr(A)              # reduced QR: Q is 4x2, R is 2x2\nprint(np.allclose(Q.T @ Q, np.eye(2)))   # True\nprint(np.linalg.solve(R, Q.T @ y))  # [0.9 0.9]\n\nprint(np.polyfit(x, y, 1))          # [0.9 0.9]  (slope first!)", say: 'np linalg lstsq gives coefficients 0.9 and 0.9 with residual sum 0.7. np linalg qr gives Q with orthonormal columns; solving R c equals Q transpose y gives the same coefficients. np polyfit also returns them, but with the slope first.' },
            { type: 'note', kind: 'python', text: 'np.polyfit returns coefficients from the highest power down; np.polynomial.Polynomial.fit is the modern, better-scaled alternative.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Solving the normal equations for badly conditioned problems.',
                'Forgetting to normalise in Gram–Schmidt, so the "basis" isn’t orthonormal.',
                'Thinking QᵀQ = I implies QQᵀ = I for a tall Q: QQᵀ is the projection onto its column space.',
                'Fitting high-degree polynomials in raw powers of x on a wide interval.',
                'Reading a small sum of squared residuals as proof that the model is right; it may be overfitting (4.8).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'GPS receivers solve a least-squares problem many times a second to combine distances from several satellites into a position.' },
            { type: 'p', text: 'Calibration of instruments and of simulation parameters fits model outputs to measurements by (nonlinear) least squares, solved as a sequence of linear least-squares problems (Gauss–Newton).' },
            { type: 'p', text: 'The QR algorithm for eigenvalues (6.9) repeatedly applies QR factorisations; it is how every eigenvalue routine works.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'In an orthonormal basis, coordinates are dot products; orthogonal matrices preserve lengths.',
                'Gram–Schmidt orthonormalises; written as matrices it is A = QR.',
                R`Least squares: the residual is perpendicular to C(A), giving {{A^{\mathsf T}A\hat{\mathbf x}=A^{\mathsf T}\mathbf b|A transpose A x hat equals A transpose b}}.`,
                'Compute with QR or lstsq, not the normal equations: they square the condition number.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Fit {{y=c_0+c_1x|y equals c 0 plus c 1 x}} by least squares to {{(0,1),(1,2),(2,2),(3,4)|the points 0, 1; 1, 2; 2, 2; 3, 4}}.`,
      lines: [
        { tex: R`A=\begin{pmatrix}1&0\\1&1\\1&2\\1&3\end{pmatrix},\quad\mathbf y=\begin{pmatrix}1\\2\\2\\4\end{pmatrix}`, say: 'A has a column of ones and a column of x values; y lists the measurements', why: 'One row per data point.' },
        { tex: R`A^{\mathsf T}A=\begin{pmatrix}4&6\\6&14\end{pmatrix},\quad A^{\mathsf T}\mathbf y=\begin{pmatrix}9\\18\end{pmatrix}`, say: 'A transpose A equals 4, 6; 6, 14 and A transpose y equals 9, 18', why: 'Sums: n, Σx, Σx², Σy, Σxy.' },
        { tex: R`\hat{\mathbf c}=\frac{1}{20}\begin{pmatrix}14&-6\\-6&4\end{pmatrix}\begin{pmatrix}9\\18\end{pmatrix}=\begin{pmatrix}0.9\\0.9\end{pmatrix}`, say: 'c hat equals one twentieth times 14, minus 6; minus 6, 4 times 9, 18, which is 0.9, 0.9', why: '2 × 2 inverse (fine by hand for a tiny, well-conditioned problem).' },
        { tex: R`\mathbf r=\mathbf y-A\hat{\mathbf c}=(0.1,\,0.2,\,-0.7,\,0.4),\quad A^{\mathsf T}\mathbf r=\mathbf0`, say: 'the residuals are 0.1, 0.2, minus 0.7, 0.4, and A transpose r is zero', why: 'Check: residuals sum to 0 and are perpendicular to the x column.' },
      ],
      takeaway: 'Build A with one row per data point, solve the normal equations (by hand) or use lstsq (on a computer), and check that the residual is perpendicular to the columns.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-coord',
          prompt: R`{{\mathbf q_1=(0.6,0.8)|q 1 equals 0.6, 0.8}} is a unit vector. What is the {{\mathbf q_1|q 1}}-coordinate of {{(3,4)|3, 4}}?`,
          answer: { kind: 'numeric', value: 5, relTol: 1e-9 },
          hints: ['In an orthonormal basis, coordinates are dot products.', R`{{0.6\cdot3+0.8\cdot4|0.6 times 3 plus 0.8 times 4}}.`, '1.8 + 3.2.'],
          solution: [{ tex: R`\mathbf q_1\cdot(3,4)=1.8+3.2=5`, say: '1.8 plus 3.2 equals 5', why: '(3, 4) points exactly along q₁, so its q₂-coordinate is 0.' }],
          solutionFinal: '5',
          truth: 'Rational(6, 10)*3 + Rational(8, 10)*4',
        },
        {
          id: 'yt-gs',
          prompt: R`Gram–Schmidt with {{\mathbf q_1=\frac{1}{\sqrt2}(1,1)|q 1 equals 1 over root 2 times 1, 1}} and {{\mathbf a_2=(1,0)|a 2 equals 1, 0}}: what is the first component of {{\mathbf w_2=\mathbf a_2-(\mathbf q_1\cdot\mathbf a_2)\mathbf q_1|w 2 equals a 2 minus its projection on q 1}}?`,
          answer: { kind: 'numeric', value: 0.5, relTol: 1e-9 },
          hints: [R`{{\mathbf q_1\cdot\mathbf a_2=1/\sqrt2|q 1 dot a 2 equals 1 over root 2}}.`, R`The projection is {{\frac1{\sqrt2}\cdot\frac1{\sqrt2}(1,1)=(0.5,0.5)|one half times 1, 1}}.`, R`{{(1,0)-(0.5,0.5)|1, 0 minus 0.5, 0.5}}.`],
          solution: [{ tex: R`\mathbf w_2=(1,0)-(0.5,0.5)=(0.5,-0.5)`, say: 'w 2 equals 0.5, minus 0.5', why: 'Perpendicular to (1, 1), as it should be.' }],
          solutionFinal: '1/2',
          truth: '1 - Rational(1, 2)',
        },
        {
          id: 'yt-slope',
          prompt: R`Find the slope of the least-squares line through {{(0,0),(1,1),(2,1)|0, 0; 1, 1; 2, 1}}.`,
          answer: { kind: 'numeric', value: 0.5, relTol: 1e-9 },
          hints: [R`{{A^{\mathsf T}A=\begin{pmatrix}3&3\\3&5\end{pmatrix}|A transpose A equals 3, 3; 3, 5}}.`, R`{{A^{\mathsf T}\mathbf y=\begin{pmatrix}2\\3\end{pmatrix}|A transpose y equals 2, 3}}.`, 'Solve the 2 × 2 system for the slope.'],
          solution: [{ tex: R`\begin{pmatrix}3&3\\3&5\end{pmatrix}\begin{pmatrix}c_0\\c_1\end{pmatrix}=\begin{pmatrix}2\\3\end{pmatrix}\Rightarrow c_1=\tfrac12,\ c_0=\tfrac16`, say: 'solving gives slope one half and intercept one sixth', why: 'Subtract the first equation from the second: 2c₁ = 1.' }],
          solutionFinal: '1/2',
          truth: 'Matrix([[3, 3], [3, 5]]).solve(Matrix([2, 3]))[1]',
        },
        {
          id: 'yt-orth',
          prompt: 'An orthogonal matrix Q is applied to a vector of length 5. The result has length…',
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['Orthogonal matrices preserve dot products.', R`{{|Q\mathbf x|^2=\mathbf x^{\mathsf T}Q^{\mathsf T}Q\mathbf x|the squared length of Q x equals x transpose Q transpose Q x}}.`, 'QᵀQ = I.'],
          solution: [{ tex: R`|Q\mathbf x|^2=\mathbf x^{\mathsf T}\mathbf x=25`, say: 'the squared length is 25, so the length is 5', why: 'Lengths are preserved.' }],
          solutionFinal: '5',
          truth: '5',
        },
        {
          id: 'yt-dist',
          prompt: R`How far is {{\mathbf b=(1,2,3)|b equals 1, 2, 3}} from the xy-plane (the column space of {{\begin{pmatrix}1&0\\0&1\\0&0\end{pmatrix}|1, 0; 0, 1; 0, 0}})?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['The projection onto the xy-plane is (1, 2, 0).', R`The error is {{\mathbf b-\mathbf p=(0,0,3)|b minus p equals 0, 0, 3}}.`, 'Its length.'],
          solution: [{ tex: R`|\mathbf b-\mathbf p|=|(0,0,3)|=3`, say: 'the length of 0, 0, 3 is 3', why: 'The error is perpendicular to the plane.' }],
          solutionFinal: '3',
          truth: '3',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-gs',
        title: 'Modified Gram–Schmidt',
        prompt: 'Write `gram_schmidt(vectors)` returning an orthonormal list (lists of floats) with the same span, using modified Gram–Schmidt: for each new vector, subtract its projection on each earlier q one at a time from the updated vector, then normalise. Raise `ValueError` if a vector is (numerically) dependent on the earlier ones (remaining length below 1e-12 times its original length).',
        starter: 'import math\n\ndef gram_schmidt(vectors):\n    out = []\n    for v in vectors:\n        n = math.sqrt(sum(x * x for x in v))\n        out.append([x / n for x in v])\n    return out\n',
        solution:
          'import math\n\ndef gram_schmidt(vectors):\n    qs = []\n    for v in vectors:\n        w = list(map(float, v))\n        n0 = math.sqrt(sum(x * x for x in w))\n        for q in qs:\n            c = sum(a * b for a, b in zip(q, w))\n            w = [a - c * b for a, b in zip(w, q)]\n        n = math.sqrt(sum(x * x for x in w))\n        if n0 == 0 or n < 1e-12 * n0:\n            raise ValueError("dependent vectors")\n        qs.append([x / n for x in w])\n    return qs\n',
        tests: [
          'import numpy as np',
          'def test_orthonormal():',
          '    Q = np.array(gram_schmidt([[3, 1, 0], [1, 2, 0], [1, 1, 1]])).T',
          '    assert np.allclose(Q.T @ Q, np.eye(3))',
          'def test_same_span():',
          '    A = np.array([[1, 1, 0], [1, 0, 1]], float).T',
          '    Q = np.array(gram_schmidt(A.T.tolist())).T',
          '    assert np.allclose(Q @ (Q.T @ A), A)',
          'def test_dependent():',
          '    try:',
          '        gram_schmidt([[1, 2], [2, 4]])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Keep a list qs of finished unit vectors.', 'For each new v: w = v, then for each q in qs, w ← w − (q·w) q.', 'Check the length of w before dividing.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: fit a line to data with NumPy’s least-squares solver.',
      template: 'import numpy as np\nx = np.array([0, 1, 2, 3.0])\ny = np.array([1, 2, 2, 4.0])\nA = np.column_stack([np.ones_like(x), ⟦col⟧])\ncoef, *_ = np.linalg.⟦ls⟧(A, y, rcond=None)\n',
      blanks: [
        { id: 'col', answers: ['x'], check: 'exact', width: 3, hint: 'The second column multiplies the slope.' },
        { id: 'ls', answers: ['lstsq'], check: 'exact', width: 6, hint: 'NumPy’s least-squares function.' },
      ],
      tests: ['def test_fit():', '    assert np.allclose(coef, [0.9, 0.9])'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Navigation', title: 'GPS positioning', text: 'Distances to four or more satellites over-determine the position; least squares combines them.' },
        { field: 'Data analysis', title: 'Regression', text: 'Linear regression in every statistics package is least squares, computed with QR or the SVD.' },
        { field: 'Signal processing', title: 'Orthogonal bases', text: 'Fourier and wavelet bases are orthonormal, so coefficients are just dot products (Course 7).' },
        { field: 'Numerical linear algebra', title: 'QR everywhere', text: 'QR factorisations underlie eigenvalue algorithms and Krylov solvers for huge systems.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-ortho',
          title: 'Orthonormal columns?',
          difficulty: 'easy',
          prompt: 'Write `has_orthonormal_columns(Q, tol=1e-10)` for a NumPy array Q, returning True if QᵀQ is the identity within tol.',
          starter: 'import numpy as np\n\ndef has_orthonormal_columns(Q, tol=1e-10):\n    return True\n',
          solution: 'import numpy as np\n\ndef has_orthonormal_columns(Q, tol=1e-10):\n    Q = np.asarray(Q, dtype=float)\n    return np.abs(Q.T @ Q - np.eye(Q.shape[1])).max() < tol\n',
          tests: ['import numpy as np', 'def test_cases():', '    t = 0.3', '    assert has_orthonormal_columns([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])', '    assert not has_orthonormal_columns([[1, 1], [0, 1]])', '    assert has_orthonormal_columns([[1, 0], [0, 1], [0, 0]])'].join('\n'),
          hints: ['Compute QᵀQ.', 'Compare with np.eye(number of columns).', 'Use the largest absolute difference.'],
        },
        {
          id: 'pb-line',
          title: 'Line fit from sums',
          difficulty: 'easy',
          prompt: 'Write `fit_line(xs, ys)` returning (intercept, slope) from the 2 × 2 normal equations, using n, Σx, Σx², Σy, Σxy.',
          starter: 'def fit_line(xs, ys):\n    return 0.0, 0.0\n',
          solution: 'def fit_line(xs, ys):\n    n = len(xs)\n    sx, sy = sum(xs), sum(ys)\n    sxx = sum(x * x for x in xs)\n    sxy = sum(x * y for x, y in zip(xs, ys))\n    d = n * sxx - sx * sx\n    return (sxx * sy - sx * sxy) / d, (n * sxy - sx * sy) / d\n',
          tests: ['def test_example():', '    c0, c1 = fit_line([0, 1, 2, 3], [1, 2, 2, 4])', '    assert abs(c0 - 0.9) < 1e-12 and abs(c1 - 0.9) < 1e-12', 'def test_exact_line():', '    c0, c1 = fit_line([1, 2, 3], [5, 7, 9])', '    assert abs(c0 - 3) < 1e-12 and abs(c1 - 2) < 1e-12'].join('\n'),
          hints: ['AᵀA = [[n, Σx], [Σx, Σx²]] and Aᵀy = [Σy, Σxy].', 'Use the 2 × 2 inverse formula.', 'd = nΣx² − (Σx)².'],
        },
        {
          id: 'pb-qrsolve',
          title: 'Least squares via QR',
          difficulty: 'medium',
          prompt: 'Write `qr_lstsq(A, b)` using np.linalg.qr (reduced) and back substitution on R x = Qᵀb (write the back substitution yourself; no lstsq or solve).',
          starter: 'import numpy as np\n\ndef qr_lstsq(A, b):\n    A = np.asarray(A, float); b = np.asarray(b, float)\n    return np.linalg.solve(A.T @ A, A.T @ b)\n',
          solution: 'import numpy as np\n\ndef qr_lstsq(A, b):\n    A = np.asarray(A, float); b = np.asarray(b, float)\n    Q, R = np.linalg.qr(A)\n    c = Q.T @ b\n    n = R.shape[1]\n    x = np.zeros(n)\n    for i in range(n - 1, -1, -1):\n        x[i] = (c[i] - R[i, i + 1:] @ x[i + 1:]) / R[i, i]\n    return x\n',
          tests: [
            'import numpy as np',
            'def test_line():',
            '    A = np.column_stack([np.ones(4), np.arange(4.0)])',
            '    assert np.allclose(qr_lstsq(A, [1, 2, 2, 4]), [0.9, 0.9])',
            'def test_ill_conditioned():',
            '    xs = np.linspace(0, 1, 50)',
            '    V = np.vander(xs, 13, increasing=True)',
            '    y = V @ np.ones(13)',
            '    assert np.abs(qr_lstsq(V, y) - 1).max() < 1e-5',
          ].join('\n'),
          hints: ['Q, R = np.linalg.qr(A) gives the reduced factorisation.', 'c = Qᵀb; then solve the triangular system Rx = c from the bottom.', 'x[i] = (c[i] − R[i, i+1:] · x[i+1:]) / R[i, i].'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lectures 14 "Orthogonal vectors and subspaces", 15 "Projections onto subspaces", 16 "Projection matrices and least squares", 17 "Orthogonal matrices and Gram–Schmidt"', why: 'The geometry of projections and the normal equations, with problem sets.' },
        { source: 'Boyd & Vandenberghe, "Introduction to Applied Linear Algebra" (free online)', item: 'Chapters 5 (linear independence, Gram–Schmidt), 12 "Least squares" and 13 "Least squares data fitting"', why: 'Applied exercises on fitting real data.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Alternate coordinate systems (bases)": orthonormal bases, Gram–Schmidt, least-squares approximation', why: 'Worked videos and exercises.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: why are orthonormal bases convenient, what does Gram–Schmidt do, and how does a perpendicular residual lead to the least-squares solution? Use the words "projection", "residual" and "QR".',
      quiz: [
        { id: 'qz-mean', prompt: 'Least squares with only a constant model y ≈ c₀ gives c₀ equal to…', answer: { kind: 'mc', options: ['The median', 'The mean', 'The largest y', 'Zero'], correct: 1 }, explain: 'AᵀA = n and Aᵀy = Σy, so c₀ = Σy/n.' },
        { id: 'qz-cond', prompt: 'If cond(A) = 10⁶, then cond(AᵀA) is about…', answer: { kind: 'mc', options: ['10³', '10⁶', '10¹²', '10³⁶'], correct: 2 }, explain: 'Forming AᵀA squares the condition number.' },
        { id: 'qz-qr', prompt: 'In A = QR from Gram–Schmidt, R is…', answer: { kind: 'mc', options: ['Orthogonal', 'Upper triangular', 'Diagonal', 'Symmetric'], correct: 1 }, explain: 'Each column of A uses only the current and earlier q’s.' },
      ],
    },
  ],
};

export default topic;
