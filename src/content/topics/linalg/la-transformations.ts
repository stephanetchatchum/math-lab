/**
 * Linear algebra 2.2 — Matrices as transformations.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { I2, type M2, apply2, arrow, det2, gridImage, lerp2, mul2, sayMat, texMat } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };
const V: [number, number] = [-4, 4];

const SHEAR: M2 = [[1, 1], [0, 1]];
const ROT90: M2 = [[0, -1], [1, 0]];
const FLIPX: M2 = [[1, 0], [0, -1]];

/** A letter F, to show orientation. */
const F_SHAPE: Pt[][] = [[[0.3, 0.3], [0.3, 2.3], [1.6, 2.3]], [[0.3, 1.3], [1.2, 1.3]]];
const fShape = (M: M2, role: SceneItem['role'] = 'q-h'): SceneItem[] => F_SHAPE.map((pts) => ({ kind: 'polyline', points: pts.map((p) => apply2(M, p)), role, width: 4 }));

// ------------------------------------------------------------------ animations

function morphAnim(): AnimationDef {
  const target: M2 = [[1.5, 0.8], [-0.4, 1.2]];
  return anim(
    'morph',
    'The grid moves; the matrix records where the arrows land',
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const M = lerp2(I2, target, t);
      return frame(
        scene(V, V, [...gridImage(M), ...fShape(M)], `The grid part way through the transformation, t equals ${t}.`, SQ),
        t === 0
          ? 'The plane with its grid, the basis arrows e 1 (blue) along x and e 2 (green) along y, and a letter F.'
          : t === 1
            ? 'Done. Grid lines stayed straight, parallel and evenly spaced, and the origin stayed put: the transformation is linear. The blue arrow landed at (1.5, minus 0.4), the green at (0.8, 1.2). Those two columns are the matrix.'
            : 'Every point moves, but straight lines stay straight and evenly spaced.',
        t === 1 ? { tex: R`A=${texMat(target)}`, say: `A equals ${sayMat(target)}` } : undefined,
      );
    }),
  );
}

function columnsAnim(): AnimationDef {
  const A: M2 = [[1, -1], [1, 2]];
  const c1 = apply2(A, [1, 0]), c2 = apply2(A, [0, 1]);
  const x: Pt = [2, 1];
  const two: Pt = [2 * c1[0], 2 * c1[1]];
  const Ax = apply2(A, x);
  return anim(
    'columns',
    'Matrix times vector: a mix of the columns',
    [
      frame(scene([-2, 5], [-1, 6], [arrow([0, 0], c1, 'q-x'), arrow([0, 0], c2, 'q-t')], 'The two columns of A as arrows.', SQ), `The columns of A: (1, 1) in blue, where e 1 goes, and (minus 1, 2) in green, where e 2 goes.`, { tex: R`A=${texMat(A)}`, say: `A equals ${sayMat(A)}` }),
      frame(scene([-2, 5], [-1, 6], [arrow([0, 0], c1, 'q-x', 1.5), arrow([0, 0], c2, 'q-t', 1.5), arrow([0, 0], two, 'q-x')], 'Two copies of the first column.', SQ), 'x equals (2, 1) means: 2 of the first column...'),
      frame(scene([-2, 5], [-1, 6], [arrow([0, 0], c1, 'q-x', 1.5), arrow([0, 0], c2, 'q-t', 1.5), arrow([0, 0], two, 'q-x'), arrow(two, Ax, 'q-t'), arrow([0, 0], Ax, 'result', 4)], 'Two of the first column plus one of the second.', SQ),
        `... plus 1 of the second. A x lands at (${Ax[0]}, ${Ax[1]}). Because the transformation is linear, wherever (2, 1) was built from e 1 and e 2, its image is built the same way from the columns.`,
        { tex: R`A\mathbf x=2${texMat([[1], [1]])}+1${texMat([[-1], [2]])}=${texMat([[Ax[0]], [Ax[1]]])}`, say: `A x equals 2 times 1, 1 plus 1 times minus 1, 2, which is ${Ax[0]}, ${Ax[1]}` }),
    ],
  );
}

function orderAnim(): AnimationDef {
  const RS = mul2(SHEAR, ROT90); // rotate first, then shear
  const SR = mul2(ROT90, SHEAR); // shear first, then rotate
  return anim(
    'order',
    'Order matters: composition',
    [
      frame(scene(V, V, [...gridImage(ROT90, 4, { square: false }), ...fShape(ROT90)], 'The grid rotated by 90 degrees.', SQ), 'First rotate a quarter turn counter-clockwise...', { tex: R`R=${texMat(ROT90)}`, say: `R equals ${sayMat(ROT90)}` }),
      frame(scene(V, V, [...gridImage(RS, 4, { square: false }), ...fShape(RS)], 'Rotate then shear.', SQ), '...then shear. The combined transformation is the product S times R: the first one applied sits on the right, next to the vector.', { tex: R`SR=${texMat(RS)}`, say: `S R equals ${sayMat(RS)}` }),
      frame(scene(V, V, [...gridImage(SR, 4, { square: false }), ...fShape(SR)], 'Shear then rotate.', SQ), 'In the other order, shear first and then rotate, the F ends up somewhere else. R S is not S R: matrix multiplication is not commutative.', { tex: R`RS=${texMat(SR)}\ne SR`, say: `R S equals ${sayMat(SR)}, which is not S R` }),
    ],
  );
}

function predictReveal(): AnimationDef {
  const A = mul2(FLIPX, ROT90); // rotate, then flip
  const B = mul2(ROT90, FLIPX); // flip, then rotate
  return anim(
    'rotate-reflect',
    'Rotate-then-reflect versus reflect-then-rotate',
    [
      frame(scene(V, V, [...gridImage(I2, 4, { square: false, basis: false }), ...fShape(I2)], 'The letter F in its starting position.', SQ), 'The F, upright.'),
      frame(scene(V, V, [...gridImage(A, 4, { square: false, basis: false }), ...fShape(A, 'q-x')], 'F rotated 90 degrees then reflected in the x-axis.', SQ), 'Rotate 90 degrees, then reflect in the x-axis: the F lies along the negative x-axis, mirrored.', { tex: R`${texMat(A)}`, say: sayMat(A) }),
      frame(scene(V, V, [...gridImage(B, 4, { square: false, basis: false }), ...fShape(B, 'q-t')], 'F reflected in the x-axis then rotated 90 degrees.', SQ), 'Reflect first, then rotate: the F lies along the positive x-axis. Two different results, two different matrices.', { tex: R`${texMat(B)}`, say: sayMat(B) }),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const PRESETS: Record<string, { label: string; M?: M2 }> = {
  custom: { label: 'Custom (use sliders)' },
  rot: { label: 'Rotate 30°', M: [[Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)], [Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)]] },
  shear: { label: 'Shear', M: SHEAR },
  flip: { label: 'Reflect in y = x', M: [[0, 1], [1, 0]] },
  scale: { label: 'Stretch x by 2', M: [[2, 0], [0, 1]] },
  proj: { label: 'Project onto x-axis', M: [[1, 0], [0, 0]] },
};

const gridLab: SandboxDef = {
  id: 'grid-lab',
  title: 'Matrix playground',
  intro: R`Set the four entries of {{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}|A equals a, b; c, d}}, or pick a preset. The first column {{(a,c)|a, c}} is where the blue arrow lands; the second {{(b,d)|b, d}} is where the green one lands.`,
  choices: [{ id: 'preset', label: 'Preset', init: 'custom', options: Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label })) }],
  sliders: [
    { id: 'a', label: 'a', min: -2, max: 2, step: 0.1, init: 1, role: 'q-x' },
    { id: 'c', label: 'c', min: -2, max: 2, step: 0.1, init: 0.5, role: 'q-x' },
    { id: 'b', label: 'b', min: -2, max: 2, step: 0.1, init: -0.5, role: 'q-t' },
    { id: 'd', label: 'd', min: -2, max: 2, step: 0.1, init: 1, role: 'q-t' },
  ],
  render: (s) => {
    const p = PRESETS[s.choices.preset];
    const M: M2 = p.M ?? [[s.values.a, s.values.b], [s.values.c, s.values.d]];
    const img = apply2(M, [1, 1]);
    const readouts: Readout[] = [
      { label: 'A', value: `[[${fmt(M[0][0], 3)}, ${fmt(M[0][1], 3)}], [${fmt(M[1][0], 3)}, ${fmt(M[1][1], 3)}]]`, role: 'q-a' },
      { label: 'A·(1, 1)', value: `(${fmt(img[0], 3)}, ${fmt(img[1], 3)})`, role: 'result' },
      { label: 'area of the unit square’s image', value: fmt(Math.abs(det2(M)), 3), role: 'q-f' },
    ];
    return {
      scene: scene(V, V, [...gridImage(M), ...fShape(M)], `The grid transformed by the matrix with rows ${fmt(M[0][0], 3)}, ${fmt(M[0][1], 3)} and ${fmt(M[1][0], 3)}, ${fmt(M[1][1], 3)}.`, SQ),
      readouts,
      note: Math.abs(det2(M)) < 1e-9 ? 'The plane is squashed onto a line (or a point): information is lost and the transformation cannot be undone.' : det2(M) < 0 ? 'The F is mirrored: this transformation flips orientation.' : undefined,
    };
  },
  tryThis: [
    'Make the two columns parallel, for example (1, 2) and (2, 4). What happens to the grid?',
    'Find a matrix that mirrors the F without changing its size.',
    'Set a = d = 0, b = −1, c = 1. Which transformation is this?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene(V, V, [...gridImage([[1.2, 0.6], [-0.3, 1]]), ...fShape([[1.2, 0.6], [-0.3, 1]])], 'A grid and the letter F after a slanted stretch.', SQ);

const topic: Topic = {
  id: 'la-transformations',
  course: 'linalg',
  number: '2.2',
  title: 'Matrices as transformations',
  blurb: 'The grid picture; composition is multiplication.',
  icon: '▦',
  prereqs: ['la-vectors'],
  glossary: [
    { id: 'linear-map', term: 'Linear transformation', def: 'A map T with {{T(a\\mathbf u+b\\mathbf v)=aT(\\mathbf u)+bT(\\mathbf v)|T of a u plus b v equals a T u plus b T v}}. Geometrically: the origin stays fixed and grid lines stay straight, parallel and evenly spaced.' },
    { id: 'matrix', term: 'Matrix', def: 'A rectangular table of numbers. An m × n matrix has m rows and n columns and represents a linear map from n-dimensional vectors to m-dimensional ones.' },
    { id: 'standard-basis', term: 'Standard basis', def: 'The vectors {{\\mathbf e_1=(1,0,\\dots)|e 1 equals 1, 0 and so on}}, {{\\mathbf e_2=(0,1,\\dots)|e 2}}, … pointing along the axes. Column j of a matrix is the image of e_j.' },
    { id: 'matrix-product', term: 'Matrix product', def: '{{AB|A B}} is the transformation "do B, then A". Entry (i, j) is row i of A dotted with column j of B. In general {{AB\\ne BA|A B is not B A}}.' },
    { id: 'identity-matrix', term: 'Identity matrix', def: '{{I|I}}: ones on the diagonal, zeros elsewhere. It leaves every vector unchanged: {{AI=IA=A|A I equals I A equals A}}.' },
    { id: 'inverse-matrix', term: 'Inverse matrix', def: '{{A^{-1}|A inverse}} undoes A: {{A^{-1}A=I|A inverse A equals I}}. It exists only when A does not squash space into fewer dimensions.' },
    { id: 'transpose', term: 'Transpose', def: '{{A^{\\mathsf T}|A transpose}}: rows become columns. {{(AB)^{\\mathsf T}=B^{\\mathsf T}A^{\\mathsf T}|A B transpose equals B transpose A transpose}}.' },
  ],
  formulas: [
    { name: 'Columns are images of the basis', tex: R`A=\big(A\mathbf e_1\ \ A\mathbf e_2\ \cdots\ A\mathbf e_n\big)`, say: 'the columns of A are A e 1, A e 2, up to A e n' },
    { name: 'Matrix times vector', tex: R`A\mathbf x=x_1\mathbf a_1+x_2\mathbf a_2+\dots+x_n\mathbf a_n`, say: 'A x equals x 1 times column 1 plus x 2 times column 2 and so on' },
    { name: 'Matrix product entry', tex: R`(AB)_{ij}=\sum_k A_{ik}B_{kj}`, say: 'entry i j of A B is the sum over k of A i k times B k j' },
    { name: 'Rotation by θ', tex: R`R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}`, say: 'R theta equals cos theta, minus sine theta; sine theta, cos theta' },
    { name: '2 × 2 inverse', tex: R`\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}`, say: 'the inverse of a, b; c, d is 1 over a d minus b c times d, minus b; minus c, a' },
    { name: 'Shapes', tex: R`(m\times n)(n\times p)=(m\times p)`, say: 'an m by n matrix times an n by p matrix gives an m by p matrix' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A photo editor can rotate, stretch, shear and mirror an image. How can a whole family of distortions like this be stored and combined?',
      scene: hookScene,
      teaser: R`Each one is a [[linear-map|linear transformation]], and it is completely described by where two arrows land: 4 numbers, arranged as a 2 × 2 [[matrix]]. Doing one transformation after another is multiplying matrices. This is the single most important idea in linear algebra.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: matrices are transformations',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Vectors (2.1) are the objects; matrices are the actions on them. Every later topic in this course asks a question about a transformation: can it be undone (2.3, 2.4), what does it squash (2.5), which directions does it only stretch (2.7)?' },
            { type: 'p', text: 'It needs vectors (2.1). It is used everywhere: graphics, simulation of linear systems, the Jacobian of a change of variables (1.10), every layer of a neural network.' },
            { type: 'note', kind: 'compsci', text: 'GPUs were built to multiply matrices quickly for 3D graphics. The same hardware now trains machine-learning models, because they too are mostly matrix products.' },
          ],
        },
        {
          id: 'linear',
          title: 'What makes a transformation linear',
          blocks: [
            { type: 'p', text: R`A transformation {{T|T}} moves every point of the plane. It is linear if it respects adding and scaling: {{T(\mathbf u+\mathbf v)=T(\mathbf u)+T(\mathbf v)|T of u plus v equals T u plus T v}} and {{T(c\mathbf u)=cT(\mathbf u)|T of c u equals c T u}}.` },
            { type: 'p', text: 'Picture: the origin stays fixed, and grid lines stay straight, parallel and evenly spaced. Rotations, stretches, shears, reflections and projections are linear. Shifting everything sideways (translation) is not, because it moves the origin.' },
          ],
        },
        {
          id: 'columns',
          title: 'Two arrows say everything',
          blocks: [
            { type: 'p', text: R`Every vector is a combination of the [[standard-basis|basis]] arrows: {{(x,y)=x\mathbf e_1+y\mathbf e_2|x, y equals x e 1 plus y e 2}}. Linearity then gives {{T(x,y)=xT(\mathbf e_1)+yT(\mathbf e_2)|T of x y equals x T e 1 plus y T e 2}}. So knowing where {{\mathbf e_1|e 1}} and {{\mathbf e_2|e 2}} land tells you where everything lands.` },
            { type: 'p', text: R`Write those two landing points as the columns of a matrix. A shear that keeps {{\mathbf e_1|e 1}} and sends {{\mathbf e_2|e 2}} to {{(1,1)|1, 1}} is {{\begin{pmatrix}1&1\\0&1\end{pmatrix}|the matrix 1, 1; 0, 1}}.` },
          ],
        },
        {
          id: 'matvec',
          title: 'Matrix times vector',
          blocks: [
            { type: 'p', text: R`So {{A\mathbf x|A x}} is a combination of the columns of {{A|A}}, weighted by the entries of {{\mathbf x|x}}:` },
            { type: 'eq', eq: { tex: R`\begin{pmatrix}a&b\\c&d\end{pmatrix}\begin{pmatrix}x\\y\end{pmatrix}=x\begin{pmatrix}a\\c\end{pmatrix}+y\begin{pmatrix}b\\d\end{pmatrix}=\begin{pmatrix}ax+by\\cx+dy\end{pmatrix}`, say: 'a, b; c, d times x, y equals x times column a, c plus y times column b, d, which is a x plus b y, c x plus d y', label: 'column picture' } },
            { type: 'p', text: R`The same result, read row by row, is a list of dot products: entry {{i|i}} of {{A\mathbf x|A x}} is row {{i|i}} of {{A|A}} dotted with {{\mathbf x|x}}. Both pictures are useful: columns for geometry, rows for computing.` },
          ],
        },
        {
          id: 'examples',
          title: 'A gallery',
          blocks: [
            {
              type: 'list',
              items: [
                R`Stretch: {{\begin{pmatrix}2&0\\0&1\end{pmatrix}|2, 0; 0, 1}} doubles x.`,
                R`Rotation by {{\theta|theta}}: {{\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}|cos, minus sine; sine, cos}}.`,
                R`Shear: {{\begin{pmatrix}1&k\\0&1\end{pmatrix}|1, k; 0, 1}} slides each row sideways in proportion to its height.`,
                R`Reflection in the x-axis: {{\begin{pmatrix}1&0\\0&-1\end{pmatrix}|1, 0; 0, minus 1}}.`,
                R`Projection onto the x-axis: {{\begin{pmatrix}1&0\\0&0\end{pmatrix}|1, 0; 0, 0}} flattens the plane.`,
              ],
            },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the grid morphing under a matrix, a matrix-vector product as a mix of columns, and two transformations applied in different orders.', anims: [morphAnim(), columnsAnim(), orderAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-col', prompt: R`A matrix sends {{\mathbf e_1|e 1}} to {{(3,1)|3, 1}} and {{\mathbf e_2|e 2}} to {{(0,2)|0, 2}}. What is the top-right entry of the matrix?`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: R`The columns are the images: {{\begin{pmatrix}3&0\\1&2\end{pmatrix}|3, 0; 1, 2}}.` },
        { id: 'rc-mv', prompt: R`Compute the first component of {{\begin{pmatrix}2&1\\0&3\end{pmatrix}\begin{pmatrix}1\\2\end{pmatrix}|2, 1; 0, 3 times 1, 2}}.`, answer: { kind: 'numeric', value: 4, absTol: 1e-9 }, explain: R`Row 1 dot {{(1,2)|1, 2}}: {{2+2=4|2 plus 2 equals 4}}.` },
        { id: 'rc-lin', prompt: 'Which transformation is NOT linear?', answer: { kind: 'mc', options: ['Rotation about the origin', 'Doubling all lengths', 'Shifting everything 1 unit right', 'Reflection in the y-axis'], correct: 2 }, explain: 'A shift moves the origin, so it cannot be linear.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: combining and undoing',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'product',
          title: 'Composition is multiplication',
          blocks: [
            { type: 'p', text: R`Apply {{B|B}}, then {{A|A}}: {{A(B\mathbf x)|A of B x}}. The combined transformation is again linear, so it has a matrix, the [[matrix-product|product]] {{AB|A B}}. Its columns are {{A|A}} applied to the columns of {{B|B}}.` },
            { type: 'eq', eq: { tex: R`(AB)_{ij}=\sum_k A_{ik}B_{kj}\quad(\text{row }i\text{ of }A\cdot\text{column }j\text{ of }B)`, say: 'entry i j of A B is row i of A dotted with column j of B', label: 'product' } },
            { type: 'p', text: R`Read {{AB\mathbf x|A B x}} right to left: {{B|B}} acts first. Order matters: rotating then shearing is not shearing then rotating, so in general {{AB\ne BA|A B is not B A}}. Multiplication is still associative: {{(AB)C=A(BC)|A B, then C equals A, then B C}}.` },
          ],
        },
        {
          id: 'shapes',
          title: 'Shapes and dimensions',
          blocks: [
            { type: 'p', text: R`An {{m\times n|m by n}} matrix has {{n|n}} columns, so it takes vectors with {{n|n}} entries and returns vectors with {{m|m}} entries. A {{3\times2|3 by 2}} matrix maps the plane into 3D space.` },
            { type: 'p', text: R`{{AB|A B}} needs the inner sizes to match: {{(m\times n)(n\times p)=m\times p|m by n times n by p gives m by p}}. NumPy raises an error when they don’t, which catches many bugs.` },
          ],
        },
        {
          id: 'inverse',
          title: 'Identity and inverse',
          blocks: [
            { type: 'p', text: R`The [[identity-matrix|identity]] {{I|I}} does nothing. An [[inverse-matrix|inverse]] {{A^{-1}|A inverse}} undoes {{A|A}}: {{A^{-1}A=AA^{-1}=I|A inverse A equals A A inverse equals I}}. For {{2\times2|2 by 2}}:` },
            { type: 'eq', eq: { tex: R`\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}`, say: 'the inverse of a, b; c, d is 1 over a d minus b c, times d, minus b; minus c, a', label: '2 × 2 inverse' } },
            { type: 'p', text: R`If {{ad-bc=0|a d minus b c is zero}}, the columns are parallel, the plane is squashed onto a line, and no inverse exists: many points land on the same spot. That number {{ad-bc|a d minus b c}} is the determinant (2.4).` },
          ],
        },
        {
          id: 'transpose',
          title: 'The transpose',
          blocks: [
            { type: 'p', text: R`The [[transpose]] {{A^{\mathsf T}|A transpose}} swaps rows and columns. It lets you write dot products as matrix products, {{\mathbf u\cdot\mathbf v=\mathbf u^{\mathsf T}\mathbf v|u dot v equals u transpose v}}, and it reverses products: {{(AB)^{\mathsf T}=B^{\mathsf T}A^{\mathsf T}|A B transpose equals B transpose A transpose}}.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: gridLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Rotate the F by 90° and then reflect it in the x-axis. Or reflect first and then rotate. Do you end up in the same place?',
      answer: { kind: 'mc', options: ['Yes, always', 'Yes, for these two', 'No: the results differ', 'Only if the F is symmetric'], correct: 2 },
      reveal: predictReveal(),
      explain: R`Reflect·Rotate is {{\begin{pmatrix}0&-1\\-1&0\end{pmatrix}|0, minus 1; minus 1, 0}}, a reflection in the line {{y=-x|y equals minus x}}; Rotate·Reflect is {{\begin{pmatrix}0&1\\1&0\end{pmatrix}|0, 1; 1, 0}}, a reflection in {{y=x|y equals x}}. Different matrices, different results.`,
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
          title: 'Costs',
          blocks: [
            { type: 'p', text: R`An {{m\times n|m by n}} matrix-vector product costs {{2mn|2 m n}} operations. Multiplying two {{n\times n|n by n}} matrices costs about {{2n^3|2 n cubed}}: doubling {{n|n}} makes it 8 times slower. For {{n=10\,000|n equals 10 000}} that is {{2\times10^{12}|2 times 10 to the 12}} operations, a few seconds on a modern laptop with an optimised library.` },
            { type: 'p', text: 'Order of evaluation matters: A(B(Cx)) needs three matrix-vector products, while ((AB)C)x needs two matrix-matrix products first, which is far more work. Libraries can’t always see this for you.' },
            { type: 'note', kind: 'compsci', text: 'Graphics uses 4 × 4 matrices with an extra coordinate ("homogeneous coordinates") so that translations, which are not linear, can be written as matrix products too.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nA = np.array([[1, 2], [0, 1]])\nB = np.array([[0, -1], [1, 0]])\nprint(A @ B)          # [[ 2 -1] [ 1  0]]\nprint(B @ A)          # [[ 0 -1] [ 1  2]]  -> AB != BA\nprint(A * B)          # elementwise! [[0 -2] [0 0]]\n\nt = np.pi / 6\nR = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])\npts = np.array([[0, 1, 1, 0], [0, 0, 1, 1]])   # unit square, one point per column\nprint(np.round(R @ pts, 3))\nprint(np.linalg.inv(np.array([[2.0, 1.0], [1.0, 1.0]])))   # [[ 1. -1.] [-1.  2.]]", say: 'The at sign multiplies matrices; A B and B A differ. The star multiplies elementwise, which is a different operation. Storing points as columns lets one product rotate them all. np linalg inv gives the inverse.' },
            { type: 'note', kind: 'python', text: 'In NumPy, A * B multiplies entry by entry; A @ B is the matrix product. Mixing them up is the most common linear-algebra bug in Python.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Writing the images of e₁ and e₂ as rows instead of columns.',
                'Reading AB as "A first, then B"; B acts first.',
                'Assuming AB = BA.',
                'Using * instead of @ in NumPy.',
                'Multiplying matrices whose inner sizes don’t match.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'A neural network layer is x ↦ σ(Wx + b): a matrix, a shift and a simple nonlinearity. Training adjusts the matrix entries.' },
            { type: 'p', text: 'Linear time-stepping schemes for ODEs and PDEs update the state by x ← Ax each step, so long-time behaviour is about powers of A (2.7).' },
            { type: 'p', text: 'Robot arms chain one transformation per joint; the hand’s position is the product of all the joint matrices applied to a point.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A linear transformation keeps the origin fixed and grid lines straight, parallel and evenly spaced.',
                R`Its matrix has the images of {{\mathbf e_1,\dots,\mathbf e_n|e 1 to e n}} as columns; {{A\mathbf x|A x}} mixes the columns.`,
                R`{{AB|A B}} means "B, then A"; usually {{AB\ne BA|A B is not B A}}.`,
                R`{{A^{-1}|A inverse}} exists only if A doesn’t squash space; for 2 × 2, when {{ad-bc\ne0|a d minus b c is not zero}}.`,
                R`Costs: {{2mn|2 m n}} for {{A\mathbf x|A x}}, {{2n^3|2 n cubed}} for a product of square matrices.`,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Let {{A=\begin{pmatrix}1&2\\0&1\end{pmatrix}|A equals 1, 2; 0, 1}} (a shear) and {{B=\begin{pmatrix}0&-1\\1&0\end{pmatrix}|B equals 0, minus 1; 1, 0}} (rotate 90°). Find {{AB|A B}} and describe it.`,
      lines: [
        { tex: R`AB\,\mathbf e_1=A\begin{pmatrix}0\\1\end{pmatrix}=\begin{pmatrix}2\\1\end{pmatrix}`, say: 'A B e 1 equals A times 0, 1, which is 2, 1', why: 'First column: B sends e₁ to (0, 1), then A acts.' },
        { tex: R`AB\,\mathbf e_2=A\begin{pmatrix}-1\\0\end{pmatrix}=\begin{pmatrix}-1\\0\end{pmatrix}`, say: 'A B e 2 equals A times minus 1, 0, which is minus 1, 0', why: 'Second column: B sends e₂ to (−1, 0).' },
        { tex: R`AB=\begin{pmatrix}2&-1\\1&0\end{pmatrix}`, say: 'A B equals 2, minus 1; 1, 0', why: 'Check with row-times-column: row 1 of A · column 1 of B = 1·0 + 2·1 = 2.' },
        { tex: R`BA=\begin{pmatrix}0&-1\\1&2\end{pmatrix}\ne AB`, say: 'B A equals 0, minus 1; 1, 2, which is different', why: 'Shear-then-rotate is a different transformation.' },
      ],
      takeaway: 'Columns of AB are A applied to the columns of B. Read products right to left.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-image',
          prompt: R`What is the second component of {{\begin{pmatrix}2&1\\0&3\end{pmatrix}\begin{pmatrix}1\\2\end{pmatrix}|2, 1; 0, 3 times 1, 2}}?`,
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: ['Row 2 dotted with the vector.', R`Row 2 is {{(0,3)|0, 3}}.`, R`{{0\cdot1+3\cdot2|0 times 1 plus 3 times 2}}.`],
          solution: [{ tex: R`0\cdot1+3\cdot2=6`, say: '0 plus 6, which is 6', why: 'Row 2 times the vector.' }],
          solutionFinal: '6',
          truth: '0*1 + 3*2',
        },
        {
          id: 'yt-prod',
          prompt: R`With {{A=\begin{pmatrix}1&2\\3&4\end{pmatrix}|A equals 1, 2; 3, 4}} and {{B=\begin{pmatrix}0&1\\1&0\end{pmatrix}|B equals 0, 1; 1, 0}}, what is the entry in row 1, column 2 of {{AB|A B}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Row 1 of A dotted with column 2 of B.', R`Row 1 of A: {{(1,2)|1, 2}}. Column 2 of B: {{(1,0)|1, 0}}.`, R`{{1\cdot1+2\cdot0|1 times 1 plus 2 times 0}}.`],
          solution: [{ tex: R`AB=\begin{pmatrix}2&1\\4&3\end{pmatrix}`, say: 'A B equals 2, 1; 4, 3', why: 'B swaps the columns of A.' }],
          solutionFinal: '1',
          truth: '1*1 + 2*0',
        },
        {
          id: 'yt-rot',
          prompt: 'Which matrix rotates the plane 90° counter-clockwise?',
          answer: { kind: 'mc', options: ['[[0, −1], [1, 0]]', '[[0, 1], [−1, 0]]', '[[−1, 0], [0, −1]]', '[[0, 1], [1, 0]]'], correct: 0 },
          hints: ['Where does e₁ = (1, 0) go?', 'To (0, 1). That is the first column.', 'e₂ = (0, 1) goes to (−1, 0): the second column.'],
          solution: [{ tex: R`\begin{pmatrix}0&-1\\1&0\end{pmatrix}`, say: 'the matrix 0, minus 1; 1, 0', why: 'Columns are the images of e₁ and e₂.' }],
          solutionFinal: '0',
        },
        {
          id: 'yt-shape',
          prompt: R`{{A|A}} is {{3\times2|3 by 2}} and {{B|B}} is {{2\times4|2 by 4}}. What shape is {{AB|A B}}?`,
          answer: { kind: 'mc', options: ['2 × 2', '3 × 4', '4 × 3', 'Not defined'], correct: 1 },
          hints: ['Inner sizes must match: 2 and 2. They do.', 'The result has the outer sizes.', 'Rows of A, columns of B.'],
          solution: [{ tex: R`(3\times2)(2\times4)=3\times4`, say: '3 by 2 times 2 by 4 gives 3 by 4', why: 'Outer dimensions.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-inv',
          prompt: R`Find the bottom-right entry of {{\begin{pmatrix}2&1\\1&1\end{pmatrix}^{-1}|the inverse of 2, 1; 1, 1}}.`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: [R`{{ad-bc=2-1=1|a d minus b c equals 1}}.`, R`Swap {{a|a}} and {{d|d}}, negate {{b|b}} and {{c|c}}.`, R`The bottom-right becomes {{a/1|a over 1}}.`],
          solution: [{ tex: R`\frac11\begin{pmatrix}1&-1\\-1&2\end{pmatrix}`, say: 'the inverse is 1, minus 1; minus 1, 2', why: 'Check: multiplying by the original gives I.' }],
          solutionFinal: '2',
          truth: 'Matrix([[2, 1], [1, 1]]).inv()[1, 1]',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-matmul',
        title: 'Matrix multiplication from scratch',
        prompt: 'Write `matmul(A, B)` for matrices given as lists of rows. Raise `ValueError` if the inner dimensions don’t match.',
        starter: 'def matmul(A, B):\n    return [[a * b for a, b in zip(ra, rb)] for ra, rb in zip(A, B)]\n',
        solution:
          'def matmul(A, B):\n    n = len(B)\n    if any(len(r) != n for r in A):\n        raise ValueError("inner dimensions differ")\n    p = len(B[0])\n    return [[sum(A[i][k] * B[k][j] for k in range(n)) for j in range(p)] for i in range(len(A))]\n',
        tests: [
          'def test_square():',
          '    assert matmul([[1, 2], [0, 1]], [[0, -1], [1, 0]]) == [[2, -1], [1, 0]]',
          'def test_rect():',
          '    assert matmul([[1, 2, 3]], [[1], [0], [2]]) == [[7]]',
          '    assert matmul([[1], [2]], [[3, 4]]) == [[3, 4], [6, 8]]',
          'def test_mismatch():',
          '    try:',
          '        matmul([[1, 2]], [[1, 2]])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Entry (i, j) is row i of A dotted with column j of B.', 'Column j of B is [B[k][j] for k in range(n)].', 'Check every row of A has length len(B) first.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: rotate a set of points (stored as columns) by θ with one matrix product.',
      template: 'import numpy as np\n\ndef rotate(pts, t):\n    R = np.array([[np.cos(t), -np.sin(t)], [np.⟦s⟧(t), np.cos(t)]])\n    return R ⟦op⟧ pts\n',
      blanks: [
        { id: 's', answers: ['sin'], check: 'exact', width: 4, hint: 'Bottom-left entry of a rotation matrix.' },
        { id: 'op', answers: ['@'], check: 'exact', width: 2, hint: 'Matrix product, not elementwise.' },
      ],
      tests: ['def test_quarter():', '    out = rotate(np.array([[1.0, 0.0], [0.0, 1.0]]), np.pi / 2)', '    assert np.allclose(out, [[0, -1], [1, 0]])', 'def test_lengths():', '    pts = np.array([[3.0, -1.0], [4.0, 2.0]])', '    assert np.allclose(np.linalg.norm(rotate(pts, 0.7), axis=0), np.linalg.norm(pts, axis=0))'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Computer graphics', title: 'Model–view–projection', text: 'Every vertex of a 3D scene is multiplied by a chain of 4 × 4 matrices to place it on screen, millions of times per frame.' },
        { field: 'Machine learning', title: 'Layers', text: 'Each layer of a network multiplies its input by a weight matrix; training adjusts the entries.' },
        { field: 'Robotics', title: 'Kinematic chains', text: 'Each joint is a rotation and shift; the arm’s pose is the product of the joint matrices.' },
        { field: 'Simulation', title: 'Linear time stepping', text: 'Many schemes advance a state vector by multiplying it by a fixed matrix each step.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-rot',
          title: 'Rotation matrix',
          difficulty: 'easy',
          prompt: 'Write `rotation(theta)` returning the 2 × 2 rotation matrix for angle theta (radians) as a list of rows.',
          starter: 'def rotation(theta):\n    return [[1, 0], [0, 1]]\n',
          solution: 'import math\n\ndef rotation(theta):\n    c, s = math.cos(theta), math.sin(theta)\n    return [[c, -s], [s, c]]\n',
          tests: ['import math', 'def test_quarter():', '    R = rotation(math.pi / 2)', '    assert abs(R[0][0]) < 1e-15 and R[0][1] == -1 and R[1][0] == 1', 'def test_sixth():', '    R = rotation(math.pi / 3)', '    assert abs(R[1][0] - math.sqrt(3) / 2) < 1e-15'].join('\n'),
          hints: ['Columns: where (1, 0) and (0, 1) land.', '(1, 0) goes to (cos θ, sin θ).', '(0, 1) goes to (−sin θ, cos θ).'],
        },
        {
          id: 'pb-apply',
          title: 'Transform a list of points',
          difficulty: 'easy',
          prompt: 'Write `transform(M, pts)` applying the 2 × 2 matrix M (list of rows) to each (x, y) pair in the list pts, returning a list of tuples.',
          starter: 'def transform(M, pts):\n    return pts\n',
          solution: 'def transform(M, pts):\n    return [(M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y) for x, y in pts]\n',
          tests: ['def test_shear():', '    assert transform([[1, 1], [0, 1]], [(0, 0), (0, 1), (2, 3)]) == [(0, 0), (1, 1), (5, 3)]'].join('\n'),
          hints: ['Each output is row 1 · (x, y) and row 2 · (x, y).', 'Use a list comprehension over the points.', 'Return tuples.'],
        },
        {
          id: 'pb-pow',
          title: 'Matrix powers by squaring',
          difficulty: 'medium',
          prompt: 'Write `matpow(A, k)` for a 2 × 2 integer matrix A and integer k ≥ 0, using repeated squaring (about log₂ k multiplications). A⁰ = I.',
          starter: 'def matpow(A, k):\n    R = A\n    for _ in range(k - 1):\n        R = [[R[0][0] * A[0][0], 0], [0, R[1][1] * A[1][1]]]\n    return R\n',
          solution:
            'def mul(A, B):\n    return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],\n            [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]\n\ndef matpow(A, k):\n    R = [[1, 0], [0, 1]]\n    P = A\n    while k > 0:\n        if k & 1:\n            R = mul(R, P)\n        P = mul(P, P)\n        k >>= 1\n    return R\n',
          tests: ['def test_fib():', '    assert matpow([[1, 1], [1, 0]], 10) == [[89, 55], [55, 34]]', 'def test_zero():', '    assert matpow([[2, 3], [4, 5]], 0) == [[1, 0], [0, 1]]', 'def test_big():', '    assert matpow([[1, 1], [1, 0]], 90)[0][1] == 2880067194370816120'].join('\n'),
          hints: ['A^k = (A²)^(k/2) when k is even.', 'Keep a result R and a running power P; multiply R by P whenever the current bit of k is 1.', 'Square P and shift k right each loop.'],
        },
      ],
      outside: [
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 3 "Linear transformations and matrices", chapter 4 "Matrix multiplication as composition", chapter 5 "Three-dimensional linear transformations"', why: 'The grid picture, animated.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Matrix transformations"', why: 'Exercises on matrices as functions and their composition.' },
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 3 "Multiplication and inverse matrices", with its problem set', why: 'Four ways to see matrix multiplication.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: why do two columns describe a whole linear transformation of the plane, what does the product AB do, and when can a transformation be undone? Use the words "columns", "composition" and "inverse".',
      quiz: [
        { id: 'qz-det', prompt: R`For {{\begin{pmatrix}2&4\\1&2\end{pmatrix}|2, 4; 1, 2}}, what is {{ad-bc|a d minus b c}}?`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: 'The columns are parallel: the plane is squashed onto a line, so there is no inverse.' },
        { id: 'qz-order', prompt: 'In ABx, which matrix acts on x first?', answer: { kind: 'mc', options: ['A', 'B', 'Both at once', 'It depends on x'], correct: 1 }, explain: 'Right to left: B is next to x.' },
        { id: 'qz-cost', prompt: 'Multiplying two 1000 × 1000 matrices costs about how many operations?', answer: { kind: 'mc', options: ['2 × 10³', '2 × 10⁶', '2 × 10⁹', '2 × 10¹²'], correct: 2 }, explain: '2n³ = 2 × 10⁹.' },
      ],
    },
  ],
};

export default topic;
