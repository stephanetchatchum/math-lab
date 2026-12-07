/**
 * Linear algebra 2.5 — Vector spaces and the four subspaces.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { type M2, apply2, arrow, det2, gridImage, matrixCells, rref, texMat } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };

const line = (d: Pt, role: SceneItem['role'], L = 10, width = 3): SceneItem => {
  const n = Math.hypot(...d) || 1;
  return { kind: 'segment', a: [(-L * d[0]) / n, (-L * d[1]) / n], b: [(L * d[0]) / n, (L * d[1]) / n], role, width };
};

// ------------------------------------------------------------------ animations

function spanAnim(): AnimationDef {
  const u: P3 = [2, 0.5, 0.5], v: P3 = [0.3, 1.8, 0.6], w: P3 = [1.15, 1.15, 0.55]; // w = (u + v)/2
  const plane = (s: number): [P3, P3, P3, P3] => [
    [-s * u[0] - s * v[0], -s * u[1] - s * v[1], -s * u[2] - s * v[2]],
    [s * u[0] - s * v[0], s * u[1] - s * v[1], s * u[2] - s * v[2]],
    [s * u[0] + s * v[0], s * u[1] + s * v[1], s * u[2] + s * v[2]],
    [-s * u[0] + s * v[0], -s * u[1] + s * v[1], -s * u[2] + s * v[2]],
  ];
  const v3 = (items: Item3D[], alt: string): Scene => ({ ...scene([-3, 3], [-3, 3], [], alt), view3d: { z: [-2, 2], items, azimuth: -50, elevation: 25 } });
  const lineU: Item3D = { kind: 'curve', points: [[-1.4 * u[0], -1.4 * u[1], -1.4 * u[2]], [1.4 * u[0], 1.4 * u[1], 1.4 * u[2]]], role: 'q-x', width: 2, dash: true };
  return anim(
    'span',
    'Span: everything you can build',
    [
      frame(v3([lineU, { kind: 'arrow', from: [0, 0, 0], to: u, role: 'q-x', label: 'u' }], 'One vector u and the line through it.'), 'All multiples of one vector u fill a line through the origin: the span of u.'),
      frame(v3([{ kind: 'quad', corners: plane(1.3), role: 'q-a', opacity: 0.35 }, { kind: 'arrow', from: [0, 0, 0], to: u, role: 'q-x', label: 'u' }, { kind: 'arrow', from: [0, 0, 0], to: v, role: 'q-t', label: 'v' }], 'Two vectors u and v spanning a plane.'), 'Add a second vector v pointing somewhere new. All combinations a u plus b v fill a plane: a two-dimensional subspace.'),
      frame(v3([{ kind: 'quad', corners: plane(1.3), role: 'q-a', opacity: 0.35 }, { kind: 'arrow', from: [0, 0, 0], to: u, role: 'q-x', label: 'u' }, { kind: 'arrow', from: [0, 0, 0], to: v, role: 'q-t', label: 'v' }, { kind: 'arrow', from: [0, 0, 0], to: w, role: 'error', label: 'w' }], 'A third vector w lying in the same plane.'), 'A third vector w that already lies in that plane (here w is half of u plus v) adds nothing: the span is still the plane. u, v, w are linearly dependent. Drag to see w lying flat in the plane.'),
    ],
  );
}

function squashAnim(): AnimationDef {
  const A: M2 = [[1, 2], [0.5, 1]]; // rank 1: column space along (1, 0.5); null space along (-2, 1)
  const nul: Pt = [-2, 1];
  const pts: Pt[] = [-1.5, -0.75, 0, 0.75, 1.5].map((t) => [t * nul[0] * 0.6, t * nul[1] * 0.6]);
  return anim(
    'col-null',
    'What a rank-1 matrix keeps and what it kills',
    [
      frame(scene([-4, 4], [-4, 4], [...gridImage([[1, 0], [0, 1]], 3), line(nul, 'error', 6, 2), ...pts.map((p) => ({ kind: 'point' as const, at: p, role: 'error' as const, r: 5 }))], 'The plane with a red line of points through the origin.', SQ),
        'Before: the plane, and five red points on the line through (minus 2, 1).',
        { tex: R`A=${texMat(A)}`, say: 'A equals 1, 2; 0.5, 1' }),
      frame(scene([-4, 4], [-4, 4], [...gridImage(A, 3), line([1, 0.5], 'q-a', 6, 4), { kind: 'point', at: [0, 0], role: 'error', r: 7 }], 'The grid collapsed onto a single line, red points all at the origin.', SQ),
        'After: the columns of A are parallel, so the whole plane lands on one line, the column space. Every red point landed on the origin: that line was the null space.',
        { tex: R`A\begin{pmatrix}-2\\1\end{pmatrix}=\begin{pmatrix}0\\0\end{pmatrix}`, say: 'A times minus 2, 1 equals zero' }),
      frame(scene([-4, 4], [-4, 4], [...gridImage(A, 3), line([1, 0.5], 'q-a', 6, 4), { kind: 'point', at: [1, 2], role: 'active', r: 7, label: 'b = (1, 2)', labelDir: 'ne' }, { kind: 'point', at: [2, 1], role: 'done', r: 7, label: 'b = (2, 1)', labelDir: 'se' }], 'Two target points, one on the column-space line and one off it.', SQ),
        'So A x equals b is solvable only when b is on the column-space line: (2, 1) is reachable, (1, 2) is not. And when it is reachable, adding any null-space vector to a solution gives another solution.'),
    ],
  );
}

function fourAnim(): AnimationDef {
  // A = [[1, 2], [2, 4]]: row space along (1, 2), null along (-2, 1); column space along (1, 2), left null along (-2, 1).
  const off = 8;
  const L = (d: Pt, role: SceneItem['role'], dx: number, width = 3): SceneItem => {
    const n = Math.hypot(...d);
    return { kind: 'segment', a: [dx - (3 * d[0]) / n, (-3 * d[1]) / n], b: [dx + (3 * d[0]) / n, (3 * d[1]) / n], role, width };
  };
  const axes = (dx: number): SceneItem[] => [{ kind: 'segment', a: [dx - 3.2, 0], b: [dx + 3.2, 0], role: 'muted', width: 1 }, { kind: 'segment', a: [dx, -3.2], b: [dx, 3.2], role: 'muted', width: 1 }];
  const base: SceneItem[] = [...axes(0), ...axes(off), { kind: 'label', at: [0, 3.5], text: 'inputs x', role: 'ink', anchor: 'middle', size: 16 }, { kind: 'label', at: [off, 3.5], text: 'outputs Ax', role: 'ink', anchor: 'middle', size: 16 }, arrow([3.6, 0], [4.6, 0], 'muted', 2), { kind: 'label', at: [4.1, 0.4], text: 'A', role: 'muted', anchor: 'middle', size: 16 }];
  const opts = { size: [640, 320] as [number, number], axes: false, grid: false };
  return anim(
    'four-subspaces',
    'The four subspaces of a matrix',
    [
      frame(scene([-3.6, 11.6], [-3.8, 4], [...base, L([1, 2], 'q-x', 0), L([-2, 1], 'error', 0)], 'Input plane with the row space and null space lines.', opts), 'For A equals 1, 2; 2, 4, on the input side: the null space (red) is everything sent to zero; the row space (blue) is spanned by the rows. They are perpendicular.', { tex: R`A=\begin{pmatrix}1&2\\2&4\end{pmatrix}`, say: 'A equals 1, 2; 2, 4' }),
      frame(scene([-3.6, 11.6], [-3.8, 4], [...base, L([1, 2], 'q-x', 0), L([-2, 1], 'error', 0), L([1, 2], 'q-a', off), L([-2, 1], 'muted', off, 2)], 'Output plane with the column space and left null space lines.', opts), 'On the output side: the column space (yellow) is every possible output; the left null space (grey) is perpendicular to it. Here each is a line, because the rank is 1.'),
      frame(scene([-3.6, 11.6], [-3.8, 4], [...base, L([1, 2], 'q-x', 0), L([-2, 1], 'error', 0), L([1, 2], 'q-a', off), L([-2, 1], 'muted', off, 2), arrow([0.9, 1.8], [off + 0.9, 1.8], 'result', 2)], 'An arrow from the row space to the column space.', opts), 'A sends the row space one-to-one onto the column space, and crushes the null space to zero. Dimensions: rank r for both row and column spaces, n minus r for the null space, m minus r for the left null space.', { tex: R`\dim C(A)=\dim C(A^{\mathsf T})=r,\quad\dim N(A)=n-r,\quad\dim N(A^{\mathsf T})=m-r`, say: 'the column space and row space both have dimension r; the null space n minus r; the left null space m minus r' }),
    ],
  );
}

const REVEAL_A = [[1, 2, 0, 1, 3], [2, 4, 1, 3, 7], [1, 2, 1, 2, 5]];
function pivotReveal(): AnimationDef {
  const { R: RR, pivots } = rref(REVEAL_A);
  const role = (piv: number[]) => (j: number) => (piv.includes(j) ? 'result' : 'q-slope') as SceneItem['role'];
  const opts = { size: [560, 360] as [number, number], axes: false, grid: false };
  return anim(
    'pivots',
    'Pivot columns and free columns',
    [
      frame(scene([-0.5, 5.5], [-3.8, 0.5], matrixCells(REVEAL_A, () => null), 'A 3 by 5 matrix as a grid of cells.', opts), 'A 3 by 5 matrix: 5 unknowns, 3 equations.'),
      frame(scene([-0.5, 5.5], [-3.8, 0.5], matrixCells(RR, () => null), 'Its reduced echelon form.', opts), 'Elimination to reduced echelon form.'),
      frame(scene([-0.5, 5.5], [-3.8, 0.5], matrixCells(RR, role(pivots)), 'Pivot columns in green, free columns in orange.', opts), `Pivots in columns ${pivots.map((p) => p + 1).join(', ')} (green): rank 3. Columns 2 and 4 have no pivot (orange): two free variables, so the null space has dimension 5 minus 3, which is 2.`),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const spaceLab: SandboxDef = {
  id: 'space-lab',
  title: 'Column space and null space explorer',
  intro: R`Set a 2 × 2 matrix. Drag the input point {{\mathbf x|x}} and watch {{A\mathbf x|A x}}. When the columns are parallel (rank 1), the yellow line is the column space and the red line the null space.`,
  choices: [{ id: 'preset', label: 'Preset', init: 'rank1', options: [{ value: 'custom', label: 'Custom (sliders)' }, { value: 'rank1', label: 'Rank 1: [[1, 2], [2, 4]]' }, { value: 'rank2', label: 'Rank 2: [[2, 1], [1, 1]]' }, { value: 'zero', label: 'Rank 0: zero matrix' }] }],
  sliders: [
    { id: 'a', label: 'a', min: -2, max: 2, step: 0.25, init: 1, role: 'q-x' },
    { id: 'c', label: 'c', min: -2, max: 2, step: 0.25, init: 2, role: 'q-x' },
    { id: 'b', label: 'b', min: -2, max: 2, step: 0.25, init: 2, role: 'q-t' },
    { id: 'd', label: 'd', min: -2, max: 2, step: 0.25, init: 4, role: 'q-t' },
  ],
  points: [{ id: 'x', label: 'input x', init: [1, 0.5], role: 'active', constrain: (p) => [Math.max(-3, Math.min(3, p[0])), Math.max(-3, Math.min(3, p[1]))] }],
  render: (s) => {
    const P: Record<string, M2> = { rank1: [[1, 2], [2, 4]], rank2: [[2, 1], [1, 1]], zero: [[0, 0], [0, 0]] };
    const A: M2 = P[s.choices.preset] ?? [[s.values.a, s.values.b], [s.values.c, s.values.d]];
    const x = s.points.x;
    const y = apply2(A, x);
    const D = det2(A);
    const allZero = A.every((r) => r.every((v) => Math.abs(v) < 1e-12));
    const rank = allZero ? 0 : Math.abs(D) > 1e-12 ? 2 : 1;
    const items: SceneItem[] = [];
    if (rank === 1) {
      const col: Pt = Math.hypot(A[0][0], A[1][0]) > 1e-12 ? [A[0][0], A[1][0]] : [A[0][1], A[1][1]];
      const row: Pt = Math.hypot(A[0][0], A[0][1]) > 1e-12 ? [A[0][0], A[0][1]] : [A[1][0], A[1][1]];
      items.push(line(col, 'q-a', 6, 4), line([-row[1], row[0]], 'error', 6, 2));
    }
    items.push(arrow([0, 0], x, 'active', 2.5), { kind: 'point', at: x, role: 'active', r: 4 }, arrow([0, 0], [Math.max(-6, Math.min(6, y[0])), Math.max(-6, Math.min(6, y[1]))], 'result', 3.5));
    const readouts: Readout[] = [
      { label: 'rank', value: String(rank), role: 'q-a' },
      { label: 'dim null space', value: String(2 - rank), role: 'error' },
      { label: 'x', value: `(${fmt(x[0], 3)}, ${fmt(x[1], 3)})`, role: 'active' },
      { label: 'Ax', value: `(${fmt(y[0], 3)}, ${fmt(y[1], 3)})`, role: 'result' },
    ];
    return {
      scene: scene([-6, 6], [-6, 6], items, `Input x and output A x for a matrix of rank ${rank}.`, SQ),
      readouts,
      note: rank === 1 ? 'Move x along the red line: Ax stays at 0. Move it anywhere: Ax stays on the yellow line.' : rank === 2 ? 'Rank 2: the column space is the whole plane and the null space is just 0.' : 'Rank 0: everything goes to 0.',
    };
  },
  tryThis: [
    'With the rank-1 preset, drag x onto the red line. What is Ax?',
    'Can you make Ax land off the yellow line? Why not?',
    'Use custom sliders to build a rank-1 matrix whose null space is the x-axis.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = {
  ...scene([-2, 2], [-2, 2], [], 'A cone of light rays from a 3D point collapsing onto one image point, and a whole line of points that map to the same pixel.'),
  view3d: {
    z: [-0.5, 3],
    azimuth: -60,
    elevation: 20,
    items: [
      { kind: 'quad', corners: [[-1.8, -1.8, 0], [1.8, -1.8, 0], [1.8, 1.8, 0], [-1.8, 1.8, 0]], role: 'q-a', opacity: 0.25 },
      { kind: 'curve', points: [[0.8, 0.6, 0], [0.8, 0.6, 2.8]], role: 'error', width: 4 },
      { kind: 'point', at: [0.8, 0.6, 0.9], role: 'error', r: 5 },
      { kind: 'point', at: [0.8, 0.6, 1.9], role: 'error', r: 5 },
      { kind: 'point', at: [0.8, 0.6, 0], role: 'result', r: 7, label: 'same image' },
    ],
  },
};

const topic: Topic = {
  id: 'la-spaces',
  course: 'linalg',
  number: '2.5',
  title: 'Vector spaces and the four subspaces',
  blurb: 'Basis, dimension, column/null/row/left-null spaces.',
  icon: '⊕',
  prereqs: ['la-systems'],
  glossary: [
    { id: 'vector-space', term: 'Vector space', def: 'A collection of objects that can be added and scaled, obeying the usual rules: arrows, lists of numbers, polynomials, functions, solutions of a linear ODE.' },
    { id: 'subspace', term: 'Subspace', def: 'A subset that contains 0 and is closed under adding and scaling: a line or plane through the origin, for example.' },
    { id: 'span', term: 'Span', def: 'All linear combinations of some vectors: everything you can build from them.' },
    { id: 'linear-independence', term: 'Linear independence', def: 'No vector in the set is a combination of the others; equivalently, the only combination giving 0 has all weights 0.' },
    { id: 'basis', term: 'Basis', def: 'An independent set that spans the space. Every vector is a combination of basis vectors in exactly one way.' },
    { id: 'space-dimension', term: 'Dimension (of a space)', def: 'The number of vectors in any basis: 1 for a line, 2 for a plane, n for {{\\mathbb R^n|R n}}.' },
    { id: 'column-space', term: 'Column space', def: '{{C(A)|C of A}}: the span of the columns, i.e. every possible output {{A\\mathbf x|A x}}. {{A\\mathbf x=\\mathbf b|A x equals b}} is solvable exactly when b is in it.' },
    { id: 'null-space', term: 'Null space', def: '{{N(A)|N of A}}: all {{\\mathbf x|x}} with {{A\\mathbf x=\\mathbf 0|A x equals zero}}. The directions A destroys; its dimension counts the free variables.' },
    { id: 'row-space', term: 'Row space', def: 'The span of the rows, {{C(A^{\\mathsf T})|C of A transpose}}. It is perpendicular to the null space.' },
    { id: 'left-null-space', term: 'Left null space', def: '{{N(A^{\\mathsf T})|N of A transpose}}: vectors y with {{A^{\\mathsf T}\\mathbf y=\\mathbf 0|A transpose y equals 0}}. It is perpendicular to the column space.' },
    { id: 'rank-nullity', term: 'Rank–nullity theorem', def: 'For an m × n matrix, {{\\operatorname{rank}+\\dim N(A)=n|rank plus the dimension of the null space equals n}}: every input direction is either kept or destroyed.' },
  ],
  formulas: [
    { name: 'Subspace test', tex: R`\mathbf u,\mathbf v\in S\Rightarrow a\mathbf u+b\mathbf v\in S`, say: 'if u and v are in S, so is every combination a u plus b v' },
    { name: 'Independence', tex: R`c_1\mathbf v_1+\dots+c_k\mathbf v_k=\mathbf 0\Rightarrow c_1=\dots=c_k=0`, say: 'if a combination of the vectors is zero, all the weights must be zero' },
    { name: 'Four subspaces', tex: R`\dim C(A)=\dim C(A^{\mathsf T})=r,\ \ \dim N(A)=n-r,\ \ \dim N(A^{\mathsf T})=m-r`, say: 'column space and row space have dimension r; the null space n minus r; the left null space m minus r' },
    { name: 'Rank–nullity', tex: R`r+\dim N(A)=n`, say: 'the rank plus the dimension of the null space equals the number of columns' },
    { name: 'Orthogonality', tex: R`C(A^{\mathsf T})\perp N(A),\qquad C(A)\perp N(A^{\mathsf T})`, say: 'the row space is perpendicular to the null space, and the column space to the left null space' },
    { name: 'Solvability', tex: R`A\mathbf x=\mathbf b\ \text{solvable}\iff\mathbf b\in C(A)`, say: 'A x equals b is solvable exactly when b is in the column space of A' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A camera turns a 3D scene into a 2D photo. A whole line of 3D points lands on the same pixel. Which information survives, and which is lost for good?',
      scene: hookScene,
      teaser: R`Every matrix splits space into what it keeps and what it destroys. The outputs it can produce form the [[column-space|column space]]; the inputs it sends to zero form the [[null-space|null space]] (here: depth along the line of sight). Knowing these subspaces tells you when Ax = b can be solved and how many solutions it has.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: spans, bases and dimension',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Elimination (2.3) found pivots, rank and free variables by computation. This topic explains what they mean: the geometry of the input and output spaces of a matrix.' },
            { type: 'p', text: 'It needs 2.3. It is the foundation for orthogonality and least squares (2.6), eigenvectors (2.7) and the SVD (2.9), which is the four subspaces made explicit.' },
            { type: 'note', kind: 'compsci', text: 'Null spaces describe what a measurement can’t see: in medical imaging and geophysics, the null space of the measurement matrix is exactly the information that no amount of data will recover.' },
          ],
        },
        {
          id: 'spaces',
          title: 'Vector spaces and subspaces',
          blocks: [
            { type: 'p', text: R`A [[vector-space|vector space]] is any collection you can add and scale: {{\mathbb R^n|R n}}, but also polynomials, or all solutions of {{y''+y=0|y double prime plus y equals 0}}. A [[subspace]] is a part of one that is itself closed under adding and scaling, so it must contain 0.` },
            { type: 'p', text: R`In {{\mathbb R^3|R 3}} the subspaces are: just the origin, lines through the origin, planes through the origin, and all of {{\mathbb R^3|R 3}}. A plane not through the origin is not a subspace: adding two of its points leaves it.` },
          ],
        },
        {
          id: 'span',
          title: 'Span and independence',
          blocks: [
            { type: 'p', text: R`The [[span]] of some vectors is everything you can build from them. Vectors are [[linear-independence|linearly independent]] if none is a combination of the others: each one adds a new direction.` },
            { type: 'p', text: R`{{(1,0,0)|1, 0, 0}} and {{(0,1,0)|0, 1, 0}} are independent and span the xy-plane. Adding {{(1,1,0)|1, 1, 0}} doesn’t enlarge the span; the three are dependent, because {{(1,1,0)=(1,0,0)+(0,1,0)|1, 1, 0 equals 1, 0, 0 plus 0, 1, 0}}.` },
            { type: 'p', text: 'To test independence, put the vectors as columns of a matrix and eliminate: they are independent exactly when every column gets a pivot.' },
          ],
        },
        {
          id: 'basis',
          title: 'Basis and dimension',
          blocks: [
            { type: 'p', text: R`A [[basis]] is an independent set that spans the space: enough vectors to build everything, with none wasted. Every vector is then a combination of the basis in exactly one way; the weights are its coordinates.` },
            { type: 'p', text: R`Every basis of a space has the same number of vectors: its [[space-dimension|dimension]]. A plane has dimension 2 whatever basis you choose; {{\mathbb R^n|R n}} has dimension n.` },
          ],
        },
        {
          id: 'colnull',
          title: 'Column space and null space',
          blocks: [
            { type: 'p', text: R`The [[column-space|column space]] {{C(A)|C of A}} is the span of the columns: every possible output {{A\mathbf x|A x}}. So {{A\mathbf x=\mathbf b|A x equals b}} has a solution exactly when {{\mathbf b|b}} is in {{C(A)|C of A}}. Its dimension is the rank.` },
            { type: 'p', text: R`The [[null-space|null space]] {{N(A)|N of A}} is every {{\mathbf x|x}} with {{A\mathbf x=\mathbf0|A x equals 0}}: the directions A destroys. If {{\mathbf x_p|x p}} solves {{A\mathbf x=\mathbf b|A x equals b}}, so does {{\mathbf x_p+\mathbf n|x p plus n}} for every {{\mathbf n|n}} in {{N(A)|N of A}}.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: spans in 3D (drag to rotate), a rank-1 matrix keeping one line and killing another, and the four subspaces side by side.', anims: [spanAnim(), squashAnim(), fourAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sub', prompt: 'Which is a subspace of the plane?', answer: { kind: 'mc', options: ['The line y = x + 1', 'The line y = 3x', 'The first quadrant', 'The unit circle'], correct: 1 }, explain: 'Only the line through the origin is closed under adding and scaling.' },
        { id: 'rc-dim', prompt: R`What is the dimension of the span of {{(1,2)|1, 2}} and {{(-2,-4)|minus 2, minus 4}}?`, answer: { kind: 'numeric', value: 1, absTol: 1e-9 }, explain: 'The second is −2 times the first: one direction, a line.' },
        { id: 'rc-null', prompt: R`If {{A\mathbf v=\mathbf0|A v equals zero}} and {{A\mathbf x=\mathbf b|A x equals b}}, what is {{A(\mathbf x+5\mathbf v)|A of x plus 5 v}}?`, answer: { kind: 'mc', options: ['b', '5b', '0', 'b + 5v'], correct: 0 }, explain: 'A(x + 5v) = Ax + 5Av = b + 0.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: the four fundamental subspaces',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'four',
          title: 'Four subspaces for every matrix',
          blocks: [
            { type: 'p', text: R`An {{m\times n|m by n}} matrix of rank {{r|r}} has four subspaces. In the input space {{\mathbb R^n|R n}}: the [[row-space|row space]] {{C(A^{\mathsf T})|C of A transpose}} (dimension r) and the null space {{N(A)|N of A}} (dimension {{n-r|n minus r}}). In the output space {{\mathbb R^m|R m}}: the column space {{C(A)|C of A}} (dimension r) and the [[left-null-space|left null space]] {{N(A^{\mathsf T})|N of A transpose}} (dimension {{m-r|m minus r}}).` },
            { type: 'eq', eq: { tex: R`\underbrace{r+(n-r)}_{\text{inputs}}=n,\qquad\underbrace{r+(m-r)}_{\text{outputs}}=m`, say: 'on the input side r plus n minus r equals n; on the output side r plus m minus r equals m', label: 'the counts' } },
          ],
        },
        {
          id: 'perp',
          title: 'They come in perpendicular pairs',
          blocks: [
            { type: 'p', text: R`{{A\mathbf x=\mathbf0|A x equals zero}} says every row of A has dot product 0 with {{\mathbf x|x}}. So the null space is perpendicular to every row, hence to the whole row space. The same argument with {{A^{\mathsf T}|A transpose}} shows the left null space is perpendicular to the column space.` },
            { type: 'p', text: 'A maps the row space one-to-one onto the column space, and crushes the null space to zero. Every matrix, of any size, is a "perfect" map between two r-dimensional spaces, plus a part that is thrown away. The SVD (2.9) finds the best bases for this picture.' },
          ],
        },
        {
          id: 'bases',
          title: 'Finding bases by elimination',
          blocks: [
            {
              type: 'list',
              items: [
                'Column space: the pivot columns of the original A (not of the echelon form).',
                'Row space: the non-zero rows of the echelon form.',
                'Null space: one vector per free variable: set it to 1, the other free variables to 0, and solve for the pivot variables.',
                'Left null space: the null space of Aᵀ.',
              ],
            },
            { type: 'note', kind: 'pitfall', text: 'Row operations change the column space (they mix the entries within each column), so take column-space basis vectors from the original matrix. They do not change the row space or the null space.' },
          ],
        },
        {
          id: 'rn',
          title: 'Rank–nullity',
          blocks: [
            { type: 'p', text: R`[[rank-nullity|Rank–nullity]]: {{r+\dim N(A)=n|r plus the dimension of the null space equals n}}. Each input direction is either carried to the output or destroyed. A {{3\times5|3 by 5}} matrix has rank at most 3, so its null space has dimension at least 2: a wide matrix always destroys something.` },
            { type: 'p', text: 'Uniqueness of solutions is about the null space (is it just 0?); existence is about the column space (is it everything?). For a square matrix the two questions have the same answer.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: spaceLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`A {{3\times5|3 by 5}} matrix has rank 3. What is the dimension of its null space?`,
      answer: { kind: 'mc', options: ['0', '2', '3', '5'], correct: 1 },
      reveal: pivotReveal(),
      explain: R`Rank–nullity: {{5-3=2|5 minus 3 equals 2}}. Two columns have no pivot, so two free variables, and the solutions of {{A\mathbf x=\mathbf0|A x equals zero}} form a plane inside 5-dimensional space.`,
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
          title: 'Rank in floating point',
          blocks: [
            { type: 'p', text: R`In exact arithmetic rank is a whole number. In floating point, a matrix that "should" have rank 2 usually comes out with a tiny third pivot like {{10^{-17}|10 to the minus 17}} instead of 0. Is that pivot real or rounding?` },
            { type: 'p', text: 'Numerical rank uses a tolerance: count the directions that A stretches by more than a small threshold (relative to its largest stretch). The tool for this is the SVD (2.9); np.linalg.matrix_rank and scipy.linalg.null_space both use it.' },
            { type: 'note', kind: 'compsci', text: 'For exact work with small integer matrices, use SymPy, which does elimination with fractions and gets the rank exactly.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport sympy as sp\nfrom scipy import linalg\n\nA = np.array([[1.0, 2, 0, 1, 3], [2, 4, 1, 3, 7], [1, 2, 1, 2, 5]])\nprint(np.linalg.matrix_rank(A))        # 3\nN = linalg.null_space(A)               # orthonormal basis, shape (5, 2)\nprint(N.shape, np.allclose(A @ N, 0))  # (5, 2) True\n\nS = sp.Matrix([[1, 2, 1], [2, 4, 3]])\nprint(S.rref())                        # (Matrix([[1, 2, 0], [0, 0, 1]]), (0, 2))\nprint(S.nullspace())                   # [Matrix([[-2], [1], [0]])]\nprint(S.columnspace())                 # pivot columns of the original", say: 'matrix rank gives 3. scipy linalg null space returns two orthonormal vectors that A sends to zero. sympy rref shows the pivots in columns 0 and 2, nullspace gives minus 2, 1, 0, and columnspace gives the pivot columns of the original matrix.' },
            { type: 'note', kind: 'python', text: 'scipy.linalg.null_space and orth return orthonormal bases computed from the SVD, which is what you want for further computation; SymPy returns the "textbook" bases from elimination.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Taking column-space basis vectors from the echelon form instead of the original matrix.',
                'Calling a line or plane that misses the origin a subspace.',
                'Thinking more vectors always means a bigger span; dependent ones add nothing.',
                'Expecting the null space of a wide matrix to be just 0.',
                'Testing rank with exact zero checks in floating point.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Conservation laws in reaction networks are vectors in the left null space of the stoichiometric matrix: combinations of species whose totals never change.' },
            { type: 'p', text: 'In structural analysis, the null space of the stiffness matrix contains rigid-body motions: if it isn’t just 0, the structure is not fixed down and the simulation fails.' },
            { type: 'p', text: 'Model reduction projects a huge simulation onto a low-dimensional subspace spanned by a few representative states, making it thousands of times faster.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Subspaces contain 0 and are closed under adding and scaling; a basis is an independent spanning set; dimension counts it.',
                'Column space = possible outputs; null space = destroyed inputs.',
                'Four subspaces: row ⟂ null in the input space, column ⟂ left null in the output space.',
                R`Dimensions: {{r,\ n-r,\ r,\ m-r|r, n minus r, r, m minus r}}.`,
                'Numerically, rank needs a tolerance; use SVD-based tools.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find bases for the null space and column space of {{A=\begin{pmatrix}1&2&1\\2&4&3\end{pmatrix}|A equals 1, 2, 1; 2, 4, 3}}.`,
      lines: [
        { tex: R`R_2-2R_1:\ \begin{pmatrix}1&2&1\\0&0&1\end{pmatrix}`, say: 'row 2 minus 2 row 1 gives 1, 2, 1; 0, 0, 1', why: 'Pivots in columns 1 and 3; column 2 is free.' },
        { tex: R`x_2=1:\ x_3=0,\ x_1=-2\ \Rightarrow\ N(A)=\operatorname{span}\{(-2,1,0)\}`, say: 'set x 2 equal to 1; then x 3 is 0 and x 1 is minus 2; the null space is spanned by minus 2, 1, 0', why: 'One free variable: a line of null vectors.' },
        { tex: R`C(A)=\operatorname{span}\Big\{\begin{pmatrix}1\\2\end{pmatrix},\begin{pmatrix}1\\3\end{pmatrix}\Big\}=\mathbb R^2`, say: 'the column space is spanned by 1, 2 and 1, 3, which is the whole plane', why: 'Pivot columns 1 and 3 of the original A. Rank 2 = m, so every b is reachable.' },
        { tex: R`2+1=3=n`, say: '2 plus 1 equals 3', why: 'Rank–nullity checks out.' },
      ],
      takeaway: 'Eliminate, mark pivots and free variables. Null-space vectors: one per free variable. Column-space basis: pivot columns of the original matrix.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-span',
          prompt: R`What is the dimension of the span of {{(1,2,3)|1, 2, 3}}, {{(2,4,6)|2, 4, 6}} and {{(0,1,1)|0, 1, 1}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Look for a vector that is a multiple of another.', R`{{(2,4,6)=2(1,2,3)|2, 4, 6 equals 2 times 1, 2, 3}}.`, R`{{(0,1,1)|0, 1, 1}} is not a multiple of {{(1,2,3)|1, 2, 3}}.`],
          solution: [{ tex: R`\operatorname{span}\{(1,2,3),(0,1,1)\}:\ \dim=2`, say: 'the span of 1, 2, 3 and 0, 1, 1 has dimension 2', why: 'Two independent directions: a plane.' }],
          solutionFinal: '2',
          truth: 'Matrix([[1, 2, 0], [2, 4, 1], [3, 6, 1]]).rank()',
        },
        {
          id: 'yt-null',
          prompt: R`A {{4\times6|4 by 6}} matrix has rank 3. What is the dimension of its null space?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['Rank–nullity uses the number of columns.', 'n = 6.', '6 − 3.'],
          solution: [{ tex: R`n-r=6-3=3`, say: '6 minus 3, which is 3', why: 'Rank–nullity.' }],
          solutionFinal: '3',
          truth: '6 - 3',
        },
        {
          id: 'yt-col',
          prompt: R`Is {{\mathbf b=(1,1)|b equals 1, 1}} in the column space of {{\begin{pmatrix}1&2\\2&4\end{pmatrix}|1, 2; 2, 4}}?`,
          answer: { kind: 'mc', options: ['Yes', 'No', 'Only if x = 0', 'It depends on b’s length'], correct: 1 },
          hints: ['Both columns are multiples of (1, 2).', 'So the column space is the line through (1, 2).', 'Is (1, 1) a multiple of (1, 2)?'],
          solution: [{ tex: R`C(A)=\operatorname{span}\{(1,2)\}\not\ni(1,1)`, say: 'the column space is the line through 1, 2, which does not contain 1, 1', why: 'So Ax = (1, 1) has no solution.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-left',
          prompt: R`A {{5\times3|5 by 3}} matrix has rank 2. What is the dimension of its left null space?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['The left null space lives in the output space ℝᵐ.', 'Its dimension is m − r.', '5 − 2.'],
          solution: [{ tex: R`m-r=5-2=3`, say: '5 minus 2, which is 3', why: 'Outputs: 2 reachable directions, 3 unreachable.' }],
          solutionFinal: '3',
          truth: '5 - 2',
        },
        {
          id: 'yt-nullvec',
          prompt: R`The vector {{(x,1)|x, 1}} is in the null space of {{\begin{pmatrix}1&2\\2&4\end{pmatrix}|1, 2; 2, 4}}. What is {{x|x}}?`,
          answer: { kind: 'numeric', value: -2, absTol: 1e-9 },
          hints: ['Row 1 times (x, 1) must be 0.', R`{{x+2=0|x plus 2 equals 0}}.`, 'Row 2 gives the same equation.'],
          solution: [{ tex: R`x+2\cdot1=0\Rightarrow x=-2`, say: 'x plus 2 equals 0, so x is minus 2', why: 'Null vector (−2, 1).' }],
          solutionFinal: '-2',
          truth: 'Matrix([[1, 2], [2, 4]]).nullspace()[0][0] / Matrix([[1, 2], [2, 4]]).nullspace()[0][1]',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-null',
        title: 'A null-space basis from elimination',
        prompt: 'Write `null_basis(A, tol=1e-10)` returning a list of null-space basis vectors (lists of floats), one per free variable: reduce A to reduced row echelon form, then for each free column set that variable to 1, the other free variables to 0, and read off the pivot variables.',
        starter: 'def null_basis(A, tol=1e-10):\n    return []\n',
        solution:
          'def null_basis(A, tol=1e-10):\n    R = [list(map(float, r)) for r in A]\n    m, n = len(R), len(R[0])\n    pivots = []\n    row = 0\n    for col in range(n):\n        if row == m:\n            break\n        p = max(range(row, m), key=lambda i: abs(R[i][col]))\n        if abs(R[p][col]) < tol:\n            continue\n        R[row], R[p] = R[p], R[row]\n        pv = R[row][col]\n        R[row] = [v / pv for v in R[row]]\n        for i in range(m):\n            if i != row and R[i][col] != 0:\n                f = R[i][col]\n                R[i] = [a - f * b for a, b in zip(R[i], R[row])]\n        pivots.append(col)\n        row += 1\n    free = [j for j in range(n) if j not in pivots]\n    basis = []\n    for f in free:\n        v = [0.0] * n\n        v[f] = 1.0\n        for i, pc in enumerate(pivots):\n            v[pc] = -R[i][f]\n        basis.append(v)\n    return basis\n',
        tests: [
          'import numpy as np',
          'def check(A, k):',
          '    B = null_basis(A)',
          '    assert len(B) == k, B',
          '    if k:',
          '        M = np.array(B).T',
          '        assert np.allclose(np.array(A, float) @ M, 0)',
          '        assert np.linalg.matrix_rank(M) == k',
          'def test_line():',
          '    check([[1, 2, 1], [2, 4, 3]], 1)',
          '    assert np.allclose(null_basis([[1, 2, 1], [2, 4, 3]])[0], [-2, 1, 0])',
          'def test_wide():',
          '    check([[1, 2, 0, 1, 3], [2, 4, 1, 3, 7], [1, 2, 1, 2, 5]], 2)',
          'def test_full_rank():',
          '    check([[2, 1], [1, 1]], 0)',
        ].join('\n'),
        hints: ['Reduce to RREF, remembering which columns got pivots.', 'For a free column f: v[f] = 1; each pivot variable is minus its row’s entry in column f.', 'The free variables other than f stay 0.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: use SymPy to get an exact null-space basis and rank, then check rank–nullity.',
      template: 'import sympy as sp\nA = sp.Matrix([[1, 2, 1], [2, 4, 3], [3, 6, 4]])\nN = A.⟦ns⟧()\nr = A.⟦rk⟧()\n',
      blanks: [
        { id: 'ns', answers: ['nullspace'], check: 'exact', width: 10, hint: 'The SymPy method for the null space.' },
        { id: 'rk', answers: ['rank'], check: 'exact', width: 5, hint: 'Number of pivots.' },
      ],
      tests: ['def test_rank_nullity():', '    assert r == 2 and len(N) == 1 and r + len(N) == 3', 'def test_null():', '    assert A * N[0] == sp.zeros(3, 1)'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Chemistry', title: 'Conserved quantities', text: 'Left-null-space vectors of the stoichiometric matrix give combinations of species (like total atoms of each element) that reactions never change.' },
        { field: 'Medical imaging', title: 'What a scanner can’t see', text: 'Null-space components of the measurement operator can’t be recovered from data; reconstruction methods must add prior knowledge for them.' },
        { field: 'Structural mechanics', title: 'Rigid-body modes', text: 'A stiffness matrix with a non-trivial null space means the structure can move freely; supports must remove those modes.' },
        { field: 'Model reduction', title: 'Low-dimensional subspaces', text: 'Large simulations are approximated within a small subspace spanned by a few representative solutions.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-indep',
          title: 'Independent or not?',
          difficulty: 'easy',
          prompt: 'Write `independent(vectors)` returning True if the given list of equal-length vectors is linearly independent. (Hint: stack them as columns and use np.linalg.matrix_rank.)',
          starter: 'import numpy as np\n\ndef independent(vectors):\n    return True\n',
          solution: 'import numpy as np\n\ndef independent(vectors):\n    M = np.array(vectors, dtype=float).T\n    return np.linalg.matrix_rank(M) == len(vectors)\n',
          tests: ['def test_cases():', '    assert independent([[1, 0, 0], [0, 1, 0]])', '    assert not independent([[1, 2, 3], [2, 4, 6]])', '    assert not independent([[1, 0], [0, 1], [1, 1]])'].join('\n'),
          hints: ['Independent means rank equals the number of vectors.', 'Put the vectors as columns.', 'More vectors than the dimension can never be independent.'],
        },
        {
          id: 'pb-dims',
          title: 'The four dimensions',
          difficulty: 'easy',
          prompt: 'Write `four_dims(m, n, r)` returning the tuple (dim column space, dim null space, dim row space, dim left null space) for an m × n matrix of rank r.',
          starter: 'def four_dims(m, n, r):\n    return (r, r, r, r)\n',
          solution: 'def four_dims(m, n, r):\n    return (r, n - r, r, m - r)\n',
          tests: ['def test_values():', '    assert four_dims(3, 5, 3) == (3, 2, 3, 0)', '    assert four_dims(5, 3, 2) == (2, 1, 2, 3)'].join('\n'),
          hints: ['Column and row spaces both have dimension r.', 'The null space lives in ℝⁿ.', 'The left null space lives in ℝᵐ.'],
        },
        {
          id: 'pb-colbasis',
          title: 'Column-space basis',
          difficulty: 'medium',
          prompt: 'Write `col_basis(A, tol=1e-10)` returning the pivot columns of the ORIGINAL matrix A (as lists), found by elimination with partial pivoting.',
          starter: 'def col_basis(A, tol=1e-10):\n    return [list(c) for c in zip(*A)]\n',
          solution:
            'def col_basis(A, tol=1e-10):\n    M = [list(map(float, r)) for r in A]\n    m, n = len(M), len(M[0])\n    pivots = []\n    row = 0\n    for col in range(n):\n        if row == m:\n            break\n        p = max(range(row, m), key=lambda i: abs(M[i][col]))\n        if abs(M[p][col]) < tol:\n            continue\n        M[row], M[p] = M[p], M[row]\n        for i in range(row + 1, m):\n            f = M[i][col] / M[row][col]\n            M[i] = [a - f * b for a, b in zip(M[i], M[row])]\n        pivots.append(col)\n        row += 1\n    return [[A[i][j] for i in range(m)] for j in pivots]\n',
          tests: ['def test_example():', '    assert col_basis([[1, 2, 1], [2, 4, 3]]) == [[1, 2], [1, 3]]', 'def test_wide():', '    assert col_basis([[1, 2, 0, 1, 3], [2, 4, 1, 3, 7], [1, 2, 1, 2, 5]]) == [[1, 2, 1], [0, 1, 1], [3, 7, 5]]'].join('\n'),
          hints: ['Eliminate on a copy, recording which columns get pivots.', 'Return those columns from the original A.', 'Column j of A is [A[i][j] for i in range(m)].'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 6 "Column space and nullspace", 7 "Solving Ax = 0", 9 "Independence, basis, and dimension", 10 "The four fundamental subspaces"', why: 'The source of the four-subspaces picture, with problem sets.' },
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 2 "Linear combinations, span, and basis vectors" and chapter 7 "Inverse matrices, column space and null space"', why: 'Visual intuition for span, rank and null space.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Vectors and spaces" → "Null space and column space"', why: 'Worked videos and exercises.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what are the column space and null space of a matrix, how do their dimensions relate to the rank, and what do they tell you about solving Ax = b? Use the words "basis", "rank" and "perpendicular".',
      quiz: [
        { id: 'qz-rn', prompt: 'A 7 × 4 matrix has a null space of dimension 1. What is its rank?', answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: 'r = n − dim N = 4 − 1 = 3.' },
        { id: 'qz-unique', prompt: 'Ax = b has at most one solution for every b exactly when…', answer: { kind: 'mc', options: ['C(A) is everything', 'N(A) = {0}', 'A is square', 'det A > 0'], correct: 1 }, explain: 'Two solutions would differ by a non-zero null vector.' },
        { id: 'qz-perp', prompt: 'The null space of A is perpendicular to…', answer: { kind: 'mc', options: ['The column space', 'The row space', 'The left null space', 'Nothing in particular'], correct: 1 }, explain: 'Ax = 0 says x is perpendicular to every row.' },
      ],
    },
  ],
};

export default topic;
