/**
 * Linear algebra 2.8 — Symmetric and positive definite matrices.
 */
import type { AnimationDef, Item3D, Pt, Readout, SandboxDef, Scene, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { type M2, apply2, arrow, eig2, eigvec2 } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };

const qf = (A: M2) => (x: number, y: number) => A[0][0] * x * x + 2 * A[0][1] * x * y + A[1][1] * y * y;
const circle = (M: M2 | null, r = 1): Pt[] => range(0, 2 * Math.PI, 80).map((t) => (M ? apply2(M, [r * Math.cos(t), r * Math.sin(t)]) : [r * Math.cos(t), r * Math.sin(t)]));

function s3(A: M2, alt: string, extra: Item3D[] = [], z: [number, number] = [-6, 12]): Scene {
  const f = qf(A);
  const lev = [1, 3, 6].filter((c) => c <= z[1]);
  return {
    ...scene([-1.6, 1.6], [-1.6, 1.6], [], alt),
    view3d: { z, items: [{ kind: 'surface', f: (x, y) => Math.max(z[0], Math.min(z[1], f(x, y))), role: 'q-f', opacity: 0.6, n: 22 }, { kind: 'contours', f, levels: lev, role: 'muted' }, ...extra], azimuth: -50, elevation: 28 },
  };
}

// ------------------------------------------------------------------ animations

function ellipseAnim(): AnimationDef {
  const A: M2 = [[3, 1], [1, 2]];
  const [l1, l2] = eig2(A);
  const v1 = eigvec2(A, l1), v2 = eigvec2(A, l2);
  return anim(
    'ellipse',
    'A symmetric matrix stretches along perpendicular axes',
    [
      frame(scene([-4, 4], [-4, 4], [{ kind: 'polyline', points: circle(null), role: 'q-x', width: 2.5, closed: true }], 'The unit circle.', SQ), 'Take the unit circle and apply A equals 3, 1; 1, 2. This matrix is symmetric: it equals its own transpose.'),
      frame(scene([-4, 4], [-4, 4], [{ kind: 'polyline', points: circle(null), role: 'muted', width: 1, closed: true }, { kind: 'polyline', points: circle(A), role: 'q-a', width: 3, closed: true }], 'The circle and its image, a tilted ellipse.', SQ), 'The circle becomes a tilted ellipse.'),
      frame(
        scene([-4, 4], [-4, 4], [
          { kind: 'polyline', points: circle(null), role: 'muted', width: 1, closed: true },
          { kind: 'polyline', points: circle(A), role: 'q-a', width: 3, closed: true },
          arrow([0, 0], [l1 * v1[0], l1 * v1[1]], 'done'),
          arrow([0, 0], [l2 * v2[0], l2 * v2[1]], 'q-h'),
          arrow([0, 0], v1, 'done', 1.5),
          arrow([0, 0], v2, 'q-h', 1.5),
        ], 'The ellipse with its two perpendicular axes, the eigenvectors.', SQ),
        `Its axes are the eigenvectors, and they are perpendicular. The long axis has length ${fmt(l1, 4)}, the short ${fmt(l2, 4)}: the eigenvalues. Symmetric matrices always work like this: rotate, stretch along the axes, rotate back.`,
        { tex: R`A=Q\Lambda Q^{\mathsf T},\quad\lambda=${fmt(l1, 4)},\ ${fmt(l2, 4)}`, say: `A equals Q Lambda Q transpose, with eigenvalues ${fmt(l1, 4)} and ${fmt(l2, 4)}` },
      ),
    ],
  );
}

function shapesAnim(): AnimationDef {
  const cases: [M2, string, string][] = [
    [[[2, 0.5], [0.5, 1]], 'Positive definite: both eigenvalues positive. x transpose A x is positive for every non-zero x: a bowl with a single lowest point.', 'A bowl-shaped surface.'],
    [[[2, 0], [0, -1.5]], 'Indefinite: one positive and one negative eigenvalue. A saddle: up in one direction, down in another.', 'A saddle-shaped surface.'],
    [[[1, 1], [1, 1]], 'Positive semidefinite: eigenvalues 2 and 0. A trough: flat along the eigenvector for 0, so the minimum is a whole line.', 'A trough-shaped surface.'],
    [[[-1.5, 0.3], [0.3, -1]], 'Negative definite: both eigenvalues negative. An upside-down bowl: a single highest point.', 'An upside-down bowl.'],
  ];
  return anim(
    'shapes',
    'Bowl, saddle, trough, cap',
    cases.map(([A, cap, alt]) => {
      const [l1, l2] = eig2(A);
      return frame(s3(A, alt), `${cap} Drag to rotate.`, { tex: R`\lambda_1=${fmt(l1, 3)},\ \lambda_2=${fmt(l2, 3)}`, say: `eigenvalues ${fmt(l1, 3)} and ${fmt(l2, 3)}` });
    }),
  );
}

function levelAnim(): AnimationDef {
  const ts = [0, 30, 60];
  return anim(
    'level-sets',
    'Level curves are ellipses on the eigenvector axes',
    ts.map((deg) => {
      const t = (deg * Math.PI) / 180;
      const c = Math.cos(t), s = Math.sin(t);
      const Q: M2 = [[c, -s], [s, c]];
      const L: M2 = [[3, 0], [0, 1]];
      // A = Q L Qᵀ
      const QL: M2 = [[Q[0][0] * L[0][0], Q[0][1] * L[1][1]], [Q[1][0] * L[0][0], Q[1][1] * L[1][1]]];
      const A: M2 = [[QL[0][0] * Q[0][0] + QL[0][1] * Q[0][1], QL[0][0] * Q[1][0] + QL[0][1] * Q[1][1]], [QL[1][0] * Q[0][0] + QL[1][1] * Q[0][1], QL[1][0] * Q[1][0] + QL[1][1] * Q[1][1]]];
      const sym = (A[0][1] + A[1][0]) / 2;
      return frame(
        scene([-2, 2], [-2, 2], [
          { kind: 'contour', f: qf([[A[0][0], sym], [sym, A[1][1]]]), levels: [0.5, 1, 2, 3], role: 'q-a', width: 2 },
          { kind: 'segment', a: [-2 * c, -2 * s], b: [2 * c, 2 * s], role: 'done', width: 1.5, dash: true },
          { kind: 'segment', a: [2 * s, -2 * c], b: [-2 * s, 2 * c], role: 'q-h', width: 1.5, dash: true },
        ], `Level curves of a quadratic form with axes at ${deg} degrees.`, SQ),
        deg === 0
          ? 'Level curves of 3 x squared plus y squared: ellipses, narrow along x (eigenvalue 3, steep) and wide along y (eigenvalue 1, gentle).'
          : `Rotate the eigenvectors by ${deg} degrees and the ellipses rotate with them. The cross term in x y appears, but the picture is the same: principal axes along the eigenvectors.`,
        { tex: R`\mathbf x^{\mathsf T}A\mathbf x=${fmt(A[0][0], 3)}x^2${sym >= 0 ? '+' : '-'}${fmt(Math.abs(2 * sym), 3)}xy+${fmt(A[1][1], 3)}y^2`, say: `x transpose A x equals ${fmt(A[0][0], 3)} x squared plus ${fmt(2 * sym, 3)} x y plus ${fmt(A[1][1], 3)} y squared` },
      );
    }),
  );
}

function trapReveal(): AnimationDef {
  const A: M2 = [[1, 2], [2, 1]];
  const v: Pt = [Math.SQRT1_2, -Math.SQRT1_2];
  const line: Item3D = { kind: 'curve', points: range(-1.5, 1.5, 30).map((t) => [t * v[0], t * v[1], Math.max(-6, qf(A)(t * v[0], t * v[1]))] as [number, number, number]), role: 'error', width: 4 };
  return anim(
    'not-pd',
    'Positive entries, but not positive definite',
    [
      frame(s3(A, 'Surface of x squared plus 4 x y plus y squared.'), 'The quadratic form x squared plus 4 x y plus y squared, from A equals 1, 2; 2, 1. All entries positive...'),
      frame(s3(A, 'The same surface with a red curve dipping below zero.', [line]), '...but along the direction (1, minus 1) it dips below zero: at (1, minus 1) the value is 1 minus 4 plus 1, which is minus 2. It is a saddle. The eigenvalues are 3 and minus 1. Drag to see the dip.', { tex: R`(1,-1)\,A\begin{pmatrix}1\\-1\end{pmatrix}=-2<0`, say: 'at 1, minus 1 the form equals minus 2, which is negative' }),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const formLab: SandboxDef = {
  id: 'form-lab',
  title: 'Quadratic form explorer',
  intro: R`The symmetric matrix {{\begin{pmatrix}a&b\\b&c\end{pmatrix}|a, b; b, c}} gives the surface {{z=ax^2+2bxy+cy^2|z equals a x squared plus 2 b x y plus c y squared}}. Change the entries and watch the shape and the eigenvalues. Drag to rotate.`,
  sliders: [
    { id: 'a', label: 'a', min: -3, max: 3, step: 0.1, init: 2, role: 'q-x' },
    { id: 'b', label: 'b (off-diagonal)', min: -3, max: 3, step: 0.1, init: 0.5, role: 'q-a' },
    { id: 'c', label: 'c', min: -3, max: 3, step: 0.1, init: 1, role: 'q-t' },
  ],
  render: (s) => {
    const A: M2 = [[s.values.a, s.values.b], [s.values.b, s.values.c]];
    const [l1, l2] = eig2(A);
    const kind = l2 > 1e-9 ? 'positive definite (bowl)' : l1 < -1e-9 ? 'negative definite (cap)' : l1 > 1e-9 && l2 < -1e-9 ? 'indefinite (saddle)' : 'semidefinite (trough)';
    const extra: Item3D[] = [];
    [l1, l2].forEach((l, i) => {
      const v = eigvec2(A, l);
      extra.push({ kind: 'curve', points: range(-1.5, 1.5, 30).map((t) => [t * v[0], t * v[1], Math.max(-6, Math.min(12, qf(A)(t * v[0], t * v[1])))] as [number, number, number]), role: i === 0 ? 'done' : 'q-h', width: 3 });
    });
    const readouts: Readout[] = [
      { label: 'eigenvalues', value: `${fmt(l1, 4)}, ${fmt(l2, 4)}`, role: 'done' },
      { label: 'det = ac − b²', value: fmt(A[0][0] * A[1][1] - A[0][1] ** 2, 4), role: 'muted' },
      { label: 'type', value: kind, role: l2 > 1e-9 ? 'result' : 'error' },
    ];
    return { scene: s3(A, `Quadratic form surface: ${kind}.`, extra), readouts, note: 'The green and pink curves run along the eigenvectors: the steepest and flattest directions.' };
  },
  tryThis: [
    'Start from a = 2, c = 1 and increase b. At what b does the bowl turn into a saddle? Compare with ac − b² = 0.',
    'Make a negative but c positive. Can that ever be positive definite?',
    'Set a = c = 1, b = 1: a trough. Which direction is flat?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = s3([[3, 1], [1, 2]], 'A bowl-shaped surface z equals 3 x squared plus 2 x y plus 2 y squared.');

const topic: Topic = {
  id: 'la-symmetric',
  course: 'linalg',
  number: '2.8',
  title: 'Symmetric and positive definite matrices',
  blurb: 'Quadratic forms and energy.',
  icon: '◇',
  prereqs: ['la-eigen', 'la-orthogonality'],
  glossary: [
    { id: 'symmetric-matrix', term: 'Symmetric matrix', def: 'A square matrix equal to its transpose, {{A=A^{\\mathsf T}|A equals A transpose}}: entry (i, j) equals entry (j, i).' },
    { id: 'spectral-theorem', term: 'Spectral theorem', def: 'Every real symmetric matrix has real eigenvalues and a full set of orthonormal eigenvectors: {{A=Q\\Lambda Q^{\\mathsf T}|A equals Q Lambda Q transpose}}.' },
    { id: 'quadratic-form', term: 'Quadratic form', def: 'The function {{\\mathbf x^{\\mathsf T}A\\mathbf x|x transpose A x}}, e.g. {{ax^2+2bxy+cy^2|a x squared plus 2 b x y plus c y squared}}: a bowl, saddle or trough.' },
    { id: 'positive-definite', term: 'Positive definite', def: 'Symmetric with {{\\mathbf x^{\\mathsf T}A\\mathbf x>0|x transpose A x positive}} for every non-zero x. Equivalently, all eigenvalues positive, or all pivots positive.' },
    { id: 'semidefinite', term: 'Positive semidefinite', def: '{{\\mathbf x^{\\mathsf T}A\\mathbf x\\ge0|x transpose A x at least 0}} for all x: eigenvalues ≥ 0. Covariance matrices and AᵀA are always semidefinite.' },
    { id: 'indefinite', term: 'Indefinite', def: 'A symmetric matrix with both positive and negative eigenvalues: its quadratic form is a saddle.' },
    { id: 'cholesky', term: 'Cholesky factorisation', def: '{{A=LL^{\\mathsf T}|A equals L L transpose}} with L lower triangular and positive diagonal. Exists exactly when A is positive definite; half the cost of LU.' },
    { id: 'principal-axes', term: 'Principal axes', def: 'The eigenvector directions of a symmetric matrix: the axes of the ellipses {{\\mathbf x^{\\mathsf T}A\\mathbf x=c|x transpose A x equals c}}.' },
  ],
  formulas: [
    { name: 'Spectral theorem', tex: R`A=A^{\mathsf T}\ \Rightarrow\ A=Q\Lambda Q^{\mathsf T},\quad Q^{\mathsf T}Q=I`, say: 'if A equals its transpose, then A equals Q Lambda Q transpose with Q orthogonal' },
    { name: 'Quadratic form', tex: R`\mathbf x^{\mathsf T}A\mathbf x=ax^2+2bxy+cy^2\quad\text{for}\ A=\begin{pmatrix}a&b\\b&c\end{pmatrix}`, say: 'x transpose A x equals a x squared plus 2 b x y plus c y squared' },
    { name: 'In eigen-coordinates', tex: R`\mathbf x^{\mathsf T}A\mathbf x=\lambda_1y_1^2+\dots+\lambda_ny_n^2,\quad\mathbf y=Q^{\mathsf T}\mathbf x`, say: 'x transpose A x equals lambda 1 y 1 squared plus and so on, where y equals Q transpose x' },
    { name: '2 × 2 test', tex: R`a>0\ \text{and}\ ac-b^2>0\iff\text{positive definite}`, say: 'a positive and a c minus b squared positive if and only if positive definite' },
    { name: 'Cholesky', tex: R`A=LL^{\mathsf T}`, say: 'A equals L L transpose' },
    { name: 'Always semidefinite', tex: R`\mathbf x^{\mathsf T}(A^{\mathsf T}A)\mathbf x=|A\mathbf x|^2\ge0`, say: 'x transpose A transpose A x equals the squared length of A x, which is at least 0' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Is the surface z = 3x² + 2xy + 2y² a bowl with a lowest point, or does it dip somewhere? The cross term 2xy makes it hard to tell by eye.',
      scene: hookScene,
      teaser: R`It is a bowl: the [[symmetric-matrix|symmetric matrix]] {{\begin{pmatrix}3&1\\1&2\end{pmatrix}|3, 1; 1, 2}} behind it has two positive eigenvalues, so it is [[positive-definite|positive definite]]. Such matrices are everywhere energy is: stiffness of structures, curvature at a minimum (the Hessian, 1.9), and covariance of data. They are also the easiest matrices to compute with.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: symmetric matrices',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'General matrices can have complex eigenvalues and skewed eigenvectors (2.7). Symmetric matrices never do: their eigenvalues are real and their eigenvectors perpendicular. That makes them the best-behaved matrices in all of linear algebra.' },
            { type: 'p', text: 'It needs eigenvalues (2.7) and orthogonality (2.6). It leads to the SVD (2.9), Cholesky and conjugate gradients (6.7–6.8), finite elements (6.13) and covariance in statistics (4.4).' },
            { type: 'note', kind: 'compsci', text: 'Most large matrices in physics-based simulation are symmetric positive definite, because they come from energies. Specialised solvers for them are several times faster than general ones.' },
          ],
        },
        {
          id: 'spectral',
          title: 'The spectral theorem',
          blocks: [
            { type: 'p', text: R`If {{A=A^{\mathsf T}|A equals A transpose}}, then all its eigenvalues are real and it has a full set of orthonormal eigenvectors. Put them as the columns of an orthogonal {{Q|Q}}:` },
            { type: 'eq', eq: { tex: R`A=Q\Lambda Q^{\mathsf T}`, say: 'A equals Q Lambda Q transpose', label: 'spectral theorem' } },
            { type: 'p', text: R`Read it as: rotate into the eigenvector axes ({{Q^{\mathsf T}|Q transpose}}), stretch each axis by its eigenvalue ({{\Lambda|Lambda}}), rotate back ({{Q|Q}}). This is the [[spectral-theorem|spectral theorem]]. The inverse of {{Q|Q}} is just its transpose, so no ill-conditioned eigenvector matrix appears.` },
          ],
        },
        {
          id: 'whyperp',
          title: 'Why the eigenvectors are perpendicular',
          blocks: [
            { type: 'p', text: R`Take {{A\mathbf v=\lambda\mathbf v|A v equals lambda v}} and {{A\mathbf w=\mu\mathbf w|A w equals mu w}} with {{\lambda\ne\mu|lambda not equal to mu}}. Then {{\lambda\,\mathbf v\cdot\mathbf w=(A\mathbf v)\cdot\mathbf w=\mathbf v\cdot(A\mathbf w)=\mu\,\mathbf v\cdot\mathbf w|lambda v dot w equals A v dot w equals v dot A w equals mu v dot w}}. The middle step uses symmetry. Since {{\lambda\ne\mu|lambda differs from mu}}, {{\mathbf v\cdot\mathbf w=0|v dot w must be 0}}.` },
          ],
        },
        {
          id: 'forms',
          title: 'Quadratic forms',
          blocks: [
            { type: 'p', text: R`A symmetric matrix defines a [[quadratic-form|quadratic form]] {{\mathbf x^{\mathsf T}A\mathbf x|x transpose A x}}. In 2D, {{A=\begin{pmatrix}a&b\\b&c\end{pmatrix}|A equals a, b; b, c}} gives {{ax^2+2bxy+cy^2|a x squared plus 2 b x y plus c y squared}}: the off-diagonal entry is half the {{xy|x y}} coefficient.` },
            { type: 'p', text: R`In eigenvector coordinates {{\mathbf y=Q^{\mathsf T}\mathbf x|y equals Q transpose x}}, the cross terms disappear: {{\mathbf x^{\mathsf T}A\mathbf x=\lambda_1y_1^2+\lambda_2y_2^2|x transpose A x equals lambda 1 y 1 squared plus lambda 2 y 2 squared}}. So the eigenvalues decide the shape, and the eigenvectors are its [[principal-axes|principal axes]].` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a circle becoming an ellipse along perpendicular axes, the four shapes of quadratic forms in 3D (drag to rotate), and level curves rotating with the eigenvectors.', anims: [ellipseAnim(), shapesAnim(), levelAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sym', prompt: 'Which matrix is symmetric?', answer: { kind: 'mc', options: ['[[1, 2], [3, 1]]', '[[0, 1], [−1, 0]]', '[[4, −2], [−2, 5]]', '[[1, 0], [1, 1]]'], correct: 2 }, explain: 'Entry (1, 2) equals entry (2, 1).' },
        { id: 'rc-off', prompt: R`The form {{x^2+6xy+5y^2|x squared plus 6 x y plus 5 y squared}} comes from {{\begin{pmatrix}1&b\\b&5\end{pmatrix}|1, b; b, 5}}. What is {{b|b}}?`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: 'The xy coefficient is 2b = 6.' },
        { id: 'rc-real', prompt: 'A real symmetric matrix can have complex eigenvalues.', answer: { kind: 'mc', options: ['True', 'False'], correct: 1 }, explain: 'Spectral theorem: always real.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: positive definiteness',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'pd',
          title: 'Positive definite',
          blocks: [
            { type: 'p', text: R`A symmetric {{A|A}} is [[positive-definite|positive definite]] if {{\mathbf x^{\mathsf T}A\mathbf x>0|x transpose A x is positive}} for every {{\mathbf x\ne\mathbf0|x not zero}}: the form is a bowl with its only minimum at 0. If only {{\ge0|at least 0}}, it is [[semidefinite]] (a trough is allowed). With both signs it is [[indefinite]] (a saddle).` },
            {
              type: 'list',
              items: [
                'All eigenvalues are positive.',
                'All pivots in elimination (without row swaps) are positive.',
                'All upper-left determinants are positive (for 2 × 2: a > 0 and ac − b² > 0).',
                R`{{A=R^{\mathsf T}R|A equals R transpose R}} for some R with independent columns.`,
              ],
            },
            { type: 'p', text: 'Any one of these tests is equivalent to all the others.' },
          ],
        },
        {
          id: 'chol',
          title: 'Cholesky',
          blocks: [
            { type: 'p', text: R`For positive definite {{A|A}}, elimination can be done symmetrically: {{A=LL^{\mathsf T}|A equals L L transpose}} with {{L|L}} lower triangular and a positive diagonal. This [[cholesky|Cholesky factorisation]] costs {{\frac13n^3|one third n cubed}}, half of LU, and needs no pivoting for stability.` },
            { type: 'eq', eq: { tex: R`\begin{pmatrix}4&2\\2&5\end{pmatrix}=\begin{pmatrix}2&0\\1&2\end{pmatrix}\begin{pmatrix}2&1\\0&2\end{pmatrix}`, say: '4, 2; 2, 5 equals 2, 0; 1, 2 times 2, 1; 0, 2', label: 'example' } },
            { type: 'p', text: 'If Cholesky hits a non-positive number under a square root, A is not positive definite. Attempting it is the standard practical test.' },
          ],
        },
        {
          id: 'where',
          title: 'Where they come from',
          blocks: [
            { type: 'p', text: R`**Energy.** Elastic energy of a spring network, kinetic energy {{\tfrac12\mathbf v^{\mathsf T}M\mathbf v|one half v transpose M v}}: physical energies are positive, so their matrices are positive definite.` },
            { type: 'p', text: R`**Minima.** At a critical point, the Hessian decides the shape (1.9): positive definite means a minimum, indefinite a saddle.` },
            { type: 'p', text: R`**Data.** A covariance matrix is always positive semidefinite, and so is any {{A^{\mathsf T}A|A transpose A}}, since {{\mathbf x^{\mathsf T}A^{\mathsf T}A\mathbf x=|A\mathbf x|^2\ge0|x transpose A transpose A x equals the squared length of A x}}.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: formLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`Every entry of {{A=\begin{pmatrix}1&2\\2&1\end{pmatrix}|A equals 1, 2; 2, 1}} is positive. Is A positive definite?`,
      answer: { kind: 'mc', options: ['Yes: all entries are positive', 'Yes: it is symmetric', 'No', 'Only for some x'], correct: 2 },
      reveal: trapReveal(),
      explain: R`Its eigenvalues are 3 and {{-1|minus 1}}; {{ac-b^2=1-4<0|a c minus b squared equals 1 minus 4, negative}}. Along {{(1,-1)|1, minus 1}} the form is negative. Positive definiteness is about the whole matrix, not its individual entries.`,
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
          title: 'Exploiting symmetry',
          blocks: [
            { type: 'p', text: 'Store only half the matrix; use eigh instead of eig (faster, always real, orthonormal eigenvectors); solve with Cholesky instead of LU. For huge sparse SPD systems, conjugate gradients (6.8) needs only matrix-vector products.' },
            { type: 'p', text: R`Rounding can break exact symmetry: {{A^{\mathsf T}A|A transpose A}} computed in floating point may be off by {{10^{-16}|10 to the minus 16}} between mirror entries, or have a tiny negative eigenvalue when it should be semidefinite. Symmetrise with {{\tfrac12(A+A^{\mathsf T})|one half of A plus A transpose}} when needed.` },
            { type: 'note', kind: 'compsci', text: 'A matrix that should be positive definite but fails Cholesky usually signals a modelling or assembly bug: a missing boundary condition, an element with negative stiffness.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import linalg\n\nA = np.array([[3.0, 1.0], [1.0, 2.0]])\nvals, Q = np.linalg.eigh(A)               # ascending, real\nprint(vals)                                # [1.382 3.618]\nprint(np.allclose(Q @ np.diag(vals) @ Q.T, A))   # True\n\nL = np.linalg.cholesky(np.array([[4.0, 2], [2, 5]]))\nprint(L)                                   # [[2. 0.] [1. 2.]]\n\ntry:\n    np.linalg.cholesky(np.array([[1.0, 2], [2, 1]]))\nexcept np.linalg.LinAlgError:\n    print('not positive definite')\n\nc = linalg.cho_factor(A)\nprint(linalg.cho_solve(c, np.array([1.0, 0])))   # [0.4 -0.2]", say: 'eigh returns real eigenvalues in ascending order, 1.382 and 3.618, with orthonormal eigenvectors; Q Lambda Q transpose rebuilds A. cholesky of 4, 2; 2, 5 gives 2, 0; 1, 2. Cholesky of 1, 2; 2, 1 raises LinAlgError: not positive definite. scipy cho factor and cho solve solve a system with the factorisation.' },
            { type: 'note', kind: 'python', text: 'np.linalg.cholesky returns the lower-triangular L with A = L Lᵀ. It raises LinAlgError if A is not positive definite, which makes it a convenient test.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Judging positive definiteness by the signs of the entries.',
                'Forgetting the factor 2 between the xy coefficient and the off-diagonal entry.',
                'Using eig on symmetric matrices and getting complex rounding noise.',
                'Applying Cholesky to a matrix that is not symmetric.',
                'Calling a semidefinite matrix definite: a zero eigenvalue means a flat direction.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finite-element stiffness matrices are SPD; Cholesky or conjugate gradients solve them for millions of unknowns.' },
            { type: 'p', text: 'Covariance matrices describe uncertainty in data and models; sampling correlated random vectors uses their Cholesky factor: x = L z with z standard normal.' },
            { type: 'p', text: 'Optimisation methods check or enforce positive definiteness of (approximate) Hessians so every step goes downhill.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`Symmetric: real eigenvalues, orthonormal eigenvectors, {{A=Q\Lambda Q^{\mathsf T}|A equals Q Lambda Q transpose}}.`,
                'The quadratic form xᵀAx is a bowl, saddle or trough, decided by the eigenvalue signs.',
                'Positive definite ⇔ all eigenvalues > 0 ⇔ all pivots > 0 ⇔ Cholesky succeeds.',
                'They come from energies, minima (Hessians) and covariances.',
                'Compute with eigh and Cholesky; conjugate gradients for large sparse systems.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Is {{f(x,y)=3x^2+2xy+2y^2|f equals 3 x squared plus 2 x y plus 2 y squared}} positive definite? Find its principal stretches.`,
      lines: [
        { tex: R`A=\begin{pmatrix}3&1\\1&2\end{pmatrix}`, say: 'A equals 3, 1; 1, 2', why: 'Diagonal from x² and y²; off-diagonal is half the xy coefficient.' },
        { tex: R`a=3>0,\quad ac-b^2=6-1=5>0`, say: 'a equals 3, positive; a c minus b squared equals 5, positive', why: '2 × 2 test: positive definite.' },
        { tex: R`\lambda^2-5\lambda+5=0\Rightarrow\lambda=\frac{5\pm\sqrt5}{2}\approx3.618,\ 1.382`, say: 'lambda squared minus 5 lambda plus 5 equals 0, so lambda is 5 plus or minus root 5 over 2: about 3.618 and 1.382', why: 'Trace 5, determinant 5. Both positive, as the test said.' },
        { tex: R`f=3.618\,y_1^2+1.382\,y_2^2`, say: 'f equals 3.618 y 1 squared plus 1.382 y 2 squared', why: 'In eigen-coordinates: a bowl, steeper along the first eigenvector.' },
      ],
      takeaway: 'Write the symmetric matrix (halving the cross term), then use the 2 × 2 test or the eigenvalues. The eigenvectors give the principal axes.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-off',
          prompt: R`Write {{4x^2-6xy+y^2|4 x squared minus 6 x y plus y squared}} as {{\mathbf x^{\mathsf T}A\mathbf x|x transpose A x}}. What is the off-diagonal entry of A?`,
          answer: { kind: 'numeric', value: -3, absTol: 1e-9 },
          hints: ['The xy term is 2b·xy.', '2b = −6.', 'b = −3.'],
          solution: [{ tex: R`A=\begin{pmatrix}4&-3\\-3&1\end{pmatrix}`, say: 'A equals 4, minus 3; minus 3, 1', why: 'Half the cross coefficient on each side of the diagonal.' }],
          solutionFinal: '-3',
          truth: 'Rational(-6, 2)',
        },
        {
          id: 'yt-det',
          prompt: R`Compute {{ac-b^2|a c minus b squared}} for {{\begin{pmatrix}2&-1\\-1&2\end{pmatrix}|2, minus 1; minus 1, 2}}.`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['a = 2, b = −1, c = 2.', '4 − 1.', 'Positive, and a > 0: positive definite.'],
          solution: [{ tex: R`2\cdot2-(-1)^2=3`, say: '4 minus 1, which is 3', why: 'Positive definite.' }],
          solutionFinal: '3',
          truth: 'Matrix([[2, -1], [-1, 2]]).det()',
        },
        {
          id: 'yt-eig',
          prompt: R`What is the smaller eigenvalue of {{\begin{pmatrix}2&-1\\-1&2\end{pmatrix}|2, minus 1; minus 1, 2}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Trace 4, determinant 3.', R`{{\lambda^2-4\lambda+3=0|lambda squared minus 4 lambda plus 3 equals 0}}.`, 'Roots 3 and 1.'],
          solution: [{ tex: R`\lambda=1\ (\mathbf v=(1,1)),\quad\lambda=3\ (\mathbf v=(1,-1))`, say: 'lambda equals 1 with v equal to 1, 1, and 3 with v equal to 1, minus 1', why: 'Perpendicular eigenvectors, as promised.' }],
          solutionFinal: '1',
          truth: 'Min(*Matrix([[2, -1], [-1, 2]]).eigenvals().keys())',
        },
        {
          id: 'yt-which',
          prompt: 'Which matrix is positive definite?',
          answer: { kind: 'mc', options: ['[[1, 2], [2, 1]]', '[[2, 1], [1, 2]]', '[[1, 1], [1, 1]]', '[[−1, 0], [0, 3]]'], correct: 1 },
          hints: ['Use a > 0 and ac − b² > 0.', '[[2, 1], [1, 2]]: 4 − 1 = 3.', 'The others fail: 1 − 4 < 0, 1 − 1 = 0, a < 0.'],
          solution: [{ tex: R`a=2>0,\ ac-b^2=3>0`, say: 'a equals 2 and a c minus b squared equals 3, both positive', why: 'Eigenvalues 3 and 1.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-chol',
          prompt: R`In the Cholesky factorisation {{\begin{pmatrix}4&2\\2&5\end{pmatrix}=LL^{\mathsf T}|4, 2; 2, 5 equals L L transpose}}, what is the bottom-right entry of {{L|L}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: [R`{{L_{11}=\sqrt4=2|L 1 1 equals root 4, which is 2}}.`, R`{{L_{21}=2/L_{11}=1|L 2 1 equals 2 over 2, which is 1}}.`, R`{{L_{22}=\sqrt{5-L_{21}^2}|L 2 2 equals root of 5 minus L 2 1 squared}}.`],
          solution: [{ tex: R`L=\begin{pmatrix}2&0\\1&2\end{pmatrix}`, say: 'L equals 2, 0; 1, 2', why: 'Check: L Lᵀ = [[4, 2], [2, 5]].' }],
          solutionFinal: '2',
          truth: 'sqrt(5 - 1)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-chol',
        title: 'Cholesky from scratch',
        prompt: 'Write `cholesky(A)` returning the lower-triangular L (list of lists) with A = L Lᵀ, for a symmetric matrix given as lists. Raise `ValueError` if A is not positive definite (a diagonal value under the square root is ≤ 0).',
        starter: 'import math\n\ndef cholesky(A):\n    n = len(A)\n    return [[math.sqrt(A[i][j]) if i == j else 0.0 for j in range(n)] for i in range(n)]\n',
        solution:
          'import math\n\ndef cholesky(A):\n    n = len(A)\n    L = [[0.0] * n for _ in range(n)]\n    for j in range(n):\n        s = A[j][j] - sum(L[j][k] ** 2 for k in range(j))\n        if s <= 0:\n            raise ValueError("not positive definite")\n        L[j][j] = math.sqrt(s)\n        for i in range(j + 1, n):\n            L[i][j] = (A[i][j] - sum(L[i][k] * L[j][k] for k in range(j))) / L[j][j]\n    return L\n',
        tests: [
          'import numpy as np',
          'def test_2x2():',
          '    assert cholesky([[4, 2], [2, 5]]) == [[2.0, 0.0], [1.0, 2.0]]',
          'def test_3x3():',
          '    A = np.array([[4.0, 12, -16], [12, 37, -43], [-16, -43, 98]])',
          '    L = np.array(cholesky(A.tolist()))',
          '    assert np.allclose(L @ L.T, A) and np.allclose(L, np.tril(L))',
          'def test_not_pd():',
          '    try:',
          '        cholesky([[1, 2], [2, 1]])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Go column by column.', 'Diagonal: L[j][j] = √(A[j][j] − Σ_k<j L[j][k]²).', 'Below: L[i][j] = (A[i][j] − Σ_k<j L[i][k] L[j][k]) / L[j][j].'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: factor a positive definite matrix with NumPy and check the result.',
      template: 'import numpy as np\nA = np.array([[4.0, 12, -16], [12, 37, -43], [-16, -43, 98]])\nL = np.linalg.⟦fn⟧(A)\nok = np.allclose(L @ L.⟦t⟧, A)\n',
      blanks: [
        { id: 'fn', answers: ['cholesky'], check: 'exact', width: 9, hint: 'A = L Lᵀ for positive definite A.' },
        { id: 't', answers: ['T'], check: 'exact', width: 2, hint: 'Transpose attribute.' },
      ],
      tests: ['def test_ok():', '    assert ok and np.allclose(L, [[2, 0, 0], [6, 1, 0], [-8, 5, 3]])'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Structural engineering', title: 'Stiffness matrices', text: 'Finite-element stiffness matrices are symmetric positive definite once the structure is properly supported.' },
        { field: 'Statistics', title: 'Covariance', text: 'Covariance matrices are positive semidefinite; their eigenvectors are the principal components (2.9).' },
        { field: 'Optimisation', title: 'Second-order conditions', text: 'A positive definite Hessian certifies a local minimum and makes Newton steps go downhill.' },
        { field: 'Simulation of noise', title: 'Correlated sampling', text: 'Random fields with a given covariance are generated as L z, with L the Cholesky factor.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-qf',
          title: 'Evaluate a quadratic form',
          difficulty: 'easy',
          prompt: 'Write `quad_form(A, x)` returning xᵀAx for a square matrix A and vector x given as lists.',
          starter: 'def quad_form(A, x):\n    return 0\n',
          solution: 'def quad_form(A, x):\n    n = len(x)\n    return sum(x[i] * A[i][j] * x[j] for i in range(n) for j in range(n))\n',
          tests: ['def test_values():', '    assert quad_form([[1, 2], [2, 1]], [1, -1]) == -2', '    assert quad_form([[3, 1], [1, 2]], [1, 1]) == 7'].join('\n'),
          hints: ['Sum over all i and j.', 'Each term: x_i A_ij x_j.', 'Use a double comprehension.'],
        },
        {
          id: 'pb-pd2',
          title: '2 × 2 positive-definiteness test',
          difficulty: 'easy',
          prompt: 'Write `classify(a, b, c)` for the symmetric matrix [[a, b], [b, c]] returning "definite", "indefinite" or "semidefinite" (eigenvalues ≥ 0 with one zero), or "negative definite".',
          starter: 'def classify(a, b, c):\n    return "definite"\n',
          solution: 'def classify(a, b, c):\n    d = a * c - b * b\n    if d < 0:\n        return "indefinite"\n    if d == 0:\n        return "semidefinite" if a + c >= 0 else "negative semidefinite"\n    return "definite" if a > 0 else "negative definite"\n',
          tests: ['def test_cases():', '    assert classify(2, 1, 2) == "definite"', '    assert classify(1, 2, 1) == "indefinite"', '    assert classify(1, 1, 1) == "semidefinite"', '    assert classify(-2, 0, -1) == "negative definite"'].join('\n'),
          hints: ['det = ac − b² is the product of the eigenvalues.', 'Negative det: opposite signs.', 'Positive det: the sign of a decides.'],
        },
        {
          id: 'pb-ispd',
          title: 'Positive-definite test for any size',
          difficulty: 'medium',
          prompt: 'Write `is_pd(A)` for a NumPy array A, returning True if A is symmetric (within 1e-12 relative) and positive definite. Use an attempted Cholesky factorisation (np.linalg.cholesky raises LinAlgError on failure).',
          starter: 'import numpy as np\n\ndef is_pd(A):\n    return bool(np.all(np.asarray(A) > 0))\n',
          solution: 'import numpy as np\n\ndef is_pd(A):\n    A = np.asarray(A, float)\n    if A.shape[0] != A.shape[1]:\n        return False\n    if np.abs(A - A.T).max() > 1e-12 * max(1.0, np.abs(A).max()):\n        return False\n    try:\n        L = np.linalg.cholesky(A)\n    except np.linalg.LinAlgError:\n        return False\n    d = np.diag(L)\n    return bool(np.all(np.isfinite(L)) and d.min() > 1e-12 * max(1.0, d.max()))\n',
          tests: ['import numpy as np', 'def test_cases():', '    assert is_pd([[2, -1, 0], [-1, 2, -1], [0, -1, 2]])', '    assert not is_pd([[1, 2], [2, 1]])', '    assert not is_pd([[2, 1], [0, 2]])', '    assert not is_pd([[1, 1], [1, 1]])'].join('\n'),
          hints: ['Check symmetry first.', 'Then try np.linalg.cholesky inside try/except.', 'Return False on LinAlgError, and also if a diagonal entry of L is (numerically) zero: some LAPACK builds accept semidefinite matrices.'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 25 "Symmetric matrices and positive definiteness" and Lecture 27 "Positive definite matrices and minima"', why: 'All the tests and their connection to minima, with problem sets.' },
        { source: 'Gilbert Strang, "Introduction to Linear Algebra"', item: 'Sections on symmetric matrices and positive definite matrices in chapter 6 (Eigenvalues and eigenvectors)', why: 'Graded exercises on the spectral theorem and definiteness tests.' },
        { source: 'Khan Academy', item: 'Multivariable calculus → "Applications of multivariable derivatives" → quadratic approximations and the second partial derivative test (quadratic forms in matrix notation)', why: 'Quadratic forms seen through the lens of minima and maxima.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is special about symmetric matrices, what does positive definite mean geometrically, and how do you test for it? Use the words "orthogonal", "bowl" and "Cholesky".',
      quiz: [
        { id: 'qz-angle', prompt: 'The eigenvectors of a symmetric matrix with distinct eigenvalues meet at what angle (degrees)?', answer: { kind: 'numeric', value: 90, absTol: 1e-9 }, explain: 'They are orthogonal.' },
        { id: 'qz-ata', prompt: 'For any matrix A, the matrix AᵀA is…', answer: { kind: 'mc', options: ['Indefinite', 'Positive semidefinite', 'Always invertible', 'Upper triangular'], correct: 1 }, explain: 'xᵀAᵀAx = |Ax|² ≥ 0.' },
        { id: 'qz-cost', prompt: 'Compared with LU, Cholesky costs about…', answer: { kind: 'mc', options: ['Twice as much', 'The same', 'Half as much', 'A tenth'], correct: 2 }, explain: 'n³/3 versus 2n³/3: symmetry halves the work.' },
      ],
    },
  ],
};

export default topic;
