/**
 * Linear algebra 2.4 — Determinants.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';
import { type M2, apply2, arrow, det2, gridImage, sayMat, texMat } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };
const V: [number, number] = [-3.5, 3.5];

/** A blob (closed curve) to show that every area scales by the same factor. */
const blob = (M: M2, c: Pt): Pt[] => range(0, 2 * Math.PI, 60).map((t) => apply2(M, [c[0] + 0.5 * Math.cos(t) * (1 + 0.2 * Math.cos(3 * t)), c[1] + 0.5 * Math.sin(t) * (1 + 0.2 * Math.cos(3 * t))]));

// ------------------------------------------------------------------ animations

function areaAnim(): AnimationDef {
  const Ms: M2[] = [[[1, 0], [0, 1]], [[2, 0], [0, 1]], [[2, 1], [0, 1.5]], [[1.5, 1], [-0.5, 1]]];
  return anim(
    'area-scale',
    'Every area scales by the same factor',
    Ms.map((M, k) =>
      frame(
        scene(V, V, [...gridImage(M, 3), { kind: 'polyline', points: blob(M, [-1.6, 1.4]), closed: true, fill: true, role: 'q-h', width: 1.5 }], `Grid, unit square and a blob after the matrix ${sayMat(M)}.`, SQ),
        k === 0
          ? 'The unit square has area 1. The pink blob has some area too.'
          : `Under this matrix the unit square becomes a parallelogram of area ${fmt(det2(M), 3)}. Every other shape, the blob included, has its area multiplied by the same ${fmt(det2(M), 3)}: the grid squares all change the same way.`,
        { tex: R`\det${texMat(M)}=${fmt(det2(M), 3)}`, say: `the determinant of ${sayMat(M)} is ${fmt(det2(M), 3)}` },
      ),
    ),
  );
}

function sweepAnim(): AnimationDef {
  const angles = [90, 60, 30, 0, -30];
  return anim(
    'through-zero',
    'Squashing flat, then flipping',
    angles.map((deg) => {
      const t = (deg * Math.PI) / 180;
      const M: M2 = [[1.5, 1.2 * Math.cos(t)], [0, 1.2 * Math.sin(t)]];
      const d = det2(M);
      const dd = Math.abs(d) < 1e-9 ? 0 : d;
      return frame(
        scene(V, V, [...gridImage(M, 3, { ghost: true })], `The second column at ${deg} degrees; determinant ${fmt(dd, 3)}.`, SQ),
        dd === 0
          ? 'The second column now lies along the first. The whole plane is squashed onto a line: area 0, determinant 0. No inverse can unsquash it.'
          : dd < 0
            ? `Past the line the determinant is ${fmt(dd, 3)}: negative. The area is ${fmt(-dd, 3)}, and the minus sign says the plane has been flipped over, like a mirror image.`
            : `Second column at ${deg} degrees: determinant ${fmt(dd, 3)}. As it swings toward the first column, the parallelogram gets thinner.`,
        { tex: R`\det=${fmt(dd, 3)}`, say: `the determinant is ${fmt(dd, 3)}` },
      );
    }),
  );
}

function cubeAnim(): AnimationDef {
  const box = (A: number[][]): Item3D[] => {
    const P = (x: number, y: number, z: number): P3 => [A[0][0] * x + A[0][1] * y + A[0][2] * z, A[1][0] * x + A[1][1] * y + A[1][2] * z, A[2][0] * x + A[2][1] * y + A[2][2] * z];
    const faces: [P3, P3, P3, P3][] = [
      [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)],
      [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)],
      [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)],
      [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)],
      [P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1)],
      [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)],
    ];
    return [
      ...faces.map((c) => ({ kind: 'quad' as const, corners: c, role: 'q-f' as const, opacity: 0.3 })),
      { kind: 'arrow', from: [0, 0, 0], to: P(1, 0, 0), role: 'q-x' },
      { kind: 'arrow', from: [0, 0, 0], to: P(0, 1, 0), role: 'q-t' },
      { kind: 'arrow', from: [0, 0, 0], to: P(0, 0, 1), role: 'q-h' },
    ];
  };
  const det3 = (A: number[][]) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  const Ms = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1.5, 0.5, 0], [0, 1.2, 0.3], [0, 0, 1]], [[1.5, 0.5, 0.8], [0.2, 1.2, 0.3], [0, 0.4, 1.3]]];
  return anim(
    'volume',
    'In 3D: volume of the slanted box',
    Ms.map((A, k) =>
      frame(
        { ...scene([-0.3, 2.6], [-0.3, 2.2], [], 'The unit cube and its image, a slanted box.'), view3d: { z: [-0.2, 2], items: box(A), azimuth: -45, elevation: 24 } },
        k === 0 ? 'The unit cube: volume 1. Its edges are the three basis arrows.' : `The matrix sends the cube to a slanted box (a parallelepiped) with volume ${fmt(det3(A), 4)}: the 3 × 3 determinant. Drag to rotate.`,
        { tex: R`\det${texMat(A)}=${fmt(det3(A), 4)}`, say: `the determinant is ${fmt(det3(A), 4)}` },
      ),
    ),
  );
}

function costReveal(): AnimationDef {
  const ns = [5, 10, 15, 20];
  const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
  return anim(
    'cofactor-cost',
    'n! against n³',
    ns.map((n, k) => {
      const items: SceneItem[] = [];
      for (let i = 0; i <= k; i++) {
        const m = ns[i];
        items.push({ kind: 'rect', x: i + 0.55, y: 0, w: 0.4, h: Math.log10(fact(m)), role: 'error', opacity: 0.7 });
        items.push({ kind: 'rect', x: i + 1.0, y: 0, w: 0.4, h: Math.log10((2 * m ** 3) / 3), role: 'result', opacity: 0.7 });
        items.push({ kind: 'label', at: [i + 1, -0.9], text: `n=${m}`, role: 'muted', anchor: 'middle', size: 13 });
      }
      return frame(
        scene([0, 4.6], [-1.5, 19.5], items, `Log-scale bars: cofactor expansion (red) against elimination (green), up to n equals ${n}.`, { logTicks: { y: true }, yLabel: 'operations', axes: true, grid: false }),
        n === 20
          ? `n equals 20: cofactor expansion needs about ${sayNum(fact(20), 2)} products, 77 years at a billion per second. Elimination needs about 5300 operations, a few microseconds.`
          : `n equals ${n}: cofactor expansion about ${sayNum(fact(n), 2)} products (red); elimination about ${sayNum((2 * n ** 3) / 3, 2)} (green).`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const detLab: SandboxDef = {
  id: 'det-lab',
  title: 'Determinant as area',
  intro: R`Drag the tips of the two columns. The parallelogram they span is the image of the unit square; its signed area is the determinant {{ad-bc|a d minus b c}}.`,
  points: [
    { id: 'c1', label: 'first column (a, c)', init: [2, 0.5], role: 'q-x', constrain: (p) => [Math.round(Math.max(-3, Math.min(3, p[0])) * 10) / 10, Math.round(Math.max(-3, Math.min(3, p[1])) * 10) / 10] },
    { id: 'c2', label: 'second column (b, d)', init: [0.5, 1.5], role: 'q-t', constrain: (p) => [Math.round(Math.max(-3, Math.min(3, p[0])) * 10) / 10, Math.round(Math.max(-3, Math.min(3, p[1])) * 10) / 10] },
  ],
  render: (s) => {
    const [a, c] = s.points.c1, [b, d] = s.points.c2;
    const M: M2 = [[a, b], [c, d]];
    const D = det2(M);
    const readouts: Readout[] = [
      { label: 'det = ad − bc', value: fmt(D, 4), role: D > 1e-9 ? 'result' : D < -1e-9 ? 'error' : 'done' },
      { label: 'area', value: fmt(Math.abs(D), 4), role: 'q-f' },
      { label: 'orientation', value: D > 1e-9 ? 'kept' : D < -1e-9 ? 'flipped' : 'squashed flat', role: 'muted' },
    ];
    return {
      scene: scene(V, V, [...gridImage(M, 3, { basis: false }), arrow([0, 0], [a, c], 'q-x'), arrow([0, 0], [b, d], 'q-t')], `Columns (${a}, ${c}) and (${b}, ${d}); determinant ${fmt(D, 3)}.`, SQ),
      readouts,
    };
  },
  tryThis: [
    'Make the determinant exactly 0. What do the two arrows look like?',
    'Swap the two columns (drag one onto where the other was). What happens to the sign?',
    'Slide the second column parallel to the first (keep its height fixed). Why does the area stay the same?',
  ],
};

// ------------------------------------------------------------------ topic

const HOOK: M2 = [[1.6, 0.7], [0.3, 1.2]];
const hookScene: Scene = scene(V, V, [...gridImage(HOOK, 3), { kind: 'label', at: [0, -2.9], text: 'area of the square now?', role: 'active', anchor: 'middle', hand: true, size: 20 }], 'A grid sheared and stretched, the unit square now a parallelogram.', SQ);

const topic: Topic = {
  id: 'la-determinants',
  course: 'linalg',
  number: '2.4',
  title: 'Determinants',
  blurb: 'Area and volume scaling; invertibility.',
  icon: '◧',
  prereqs: ['la-transformations'],
  glossary: [
    { id: 'determinant', term: 'Determinant', def: 'The factor by which a square matrix scales area (2D) or volume (3D and up), with a sign: negative when the transformation flips orientation. {{\\det\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}=ad-bc|det of a, b; c, d equals a d minus b c}}.' },
    { id: 'orientation', term: 'Orientation', def: 'Handedness: whether a transformation keeps counter-clockwise order (det > 0) or mirrors it (det < 0).' },
    { id: 'singular-matrix', term: 'Singular matrix', def: 'A square matrix with determinant 0. It squashes space into fewer dimensions, has no inverse, and Ax = b has either no solution or infinitely many.' },
    { id: 'cofactor-expansion', term: 'Cofactor expansion', def: 'Computing a determinant as an alternating sum of entries of one row times determinants of smaller matrices. Fine by hand for 3 × 3, hopeless for large n (n! terms).' },
    { id: 'parallelepiped', term: 'Parallelepiped', def: 'A slanted box: the 3D image of the unit cube under a linear map. Its volume is |det A|.' },
  ],
  formulas: [
    { name: '2 × 2', tex: R`\det\begin{pmatrix}a&b\\c&d\end{pmatrix}=ad-bc`, say: 'the determinant of a, b; c, d equals a d minus b c' },
    { name: '3 × 3', tex: R`\det A=a_{11}(a_{22}a_{33}-a_{23}a_{32})-a_{12}(a_{21}a_{33}-a_{23}a_{31})+a_{13}(a_{21}a_{32}-a_{22}a_{31})`, say: 'expand along the first row with alternating signs, each entry times the 2 by 2 determinant left when its row and column are removed' },
    { name: 'Product rule', tex: R`\det(AB)=\det A\,\det B`, say: 'det of A B equals det A times det B' },
    { name: 'Inverse and transpose', tex: R`\det A^{-1}=\frac1{\det A},\qquad\det A^{\mathsf T}=\det A`, say: 'det of A inverse is 1 over det A; det of A transpose equals det A' },
    { name: 'Scaling', tex: R`\det(cA)=c^n\det A\quad(A\ \text{is}\ n\times n)`, say: 'det of c A equals c to the n times det A' },
    { name: 'Triangular', tex: R`\det U=u_{11}u_{22}\cdots u_{nn}`, say: 'the determinant of a triangular matrix is the product of its diagonal' },
    { name: 'Invertibility', tex: R`A^{-1}\ \text{exists}\iff\det A\ne0`, say: 'A inverse exists if and only if det A is not zero' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A matrix stretches and slants the plane. The unit square becomes a parallelogram. By what factor did areas change, and is there one number that says whether the transformation can be undone?',
      scene: hookScene,
      teaser: R`The [[determinant]]. Here it is {{1.6\cdot1.2-0.7\cdot0.3=1.71|1.6 times 1.2 minus 0.7 times 0.3, which is 1.71}}: every area grows by 1.71. When the determinant is 0, the plane is squashed flat and nothing can undo it. When it is negative, the plane has been flipped like a mirror image.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the scaling factor',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'A matrix is a transformation (2.2). The determinant summarises one aspect of it in a single number: how much it scales area or volume, and whether it flips orientation.' },
            { type: 'p', text: 'It needs 2.2. It explains the Jacobian factor in multiple integrals (1.10), gives a test for invertibility, and defines eigenvalues through det(A − λI) = 0 (2.7).' },
            { type: 'note', kind: 'compsci', text: 'In practice the determinant is used far more as an idea than as a number to compute. Section 3 explains why.' },
          ],
        },
        {
          id: 'area',
          title: 'Signed area',
          blocks: [
            { type: 'p', text: R`A linear map sends the unit square to the parallelogram spanned by its columns. All grid squares change the same way, so every area is multiplied by the same factor: the determinant.` },
            { type: 'eq', eq: { tex: R`\det\begin{pmatrix}a&b\\c&d\end{pmatrix}=ad-bc`, say: 'det of a, b; c, d equals a d minus b c', label: '2 × 2' } },
            { type: 'p', text: R`Why {{ad-bc|a d minus b c}}? Draw the {{(a+b)\times(c+d)|a plus b by c plus d}} rectangle around the parallelogram and subtract the corner triangles and rectangles; everything cancels except {{ad-bc|a d minus b c}}. For a diagonal matrix it is just the product of the stretches.` },
          ],
        },
        {
          id: 'sign',
          title: 'The sign: orientation',
          blocks: [
            { type: 'p', text: R`In the plane, {{\mathbf e_2|e 2}} is a quarter turn counter-clockwise from {{\mathbf e_1|e 1}}. If the image of {{\mathbf e_2|e 2}} is still counter-clockwise from the image of {{\mathbf e_1|e 1}}, the determinant is positive. If the order is reversed, the plane has been flipped over and the determinant is negative: the [[orientation]] changed.` },
            { type: 'p', text: R`Reflections have determinant {{-1|minus 1}}; rotations have {{+1|plus 1}}. Swapping the two columns of any matrix flips the sign.` },
          ],
        },
        {
          id: 'zero',
          title: 'Determinant zero',
          blocks: [
            { type: 'p', text: R`{{\det A=0|det A equals 0}} means the parallelogram has no area: the columns are parallel (or one is zero) and the whole plane is squashed onto a line or a point. Different points land on the same spot, so no inverse exists. Such a matrix is [[singular-matrix|singular]].` },
            { type: 'eq', eq: { tex: R`A\ \text{invertible}\iff\det A\ne0\iff\text{rank }n\iff A\mathbf x=\mathbf b\ \text{has exactly one solution}`, say: 'A is invertible if and only if det A is not zero, if and only if A has full rank, if and only if A x equals b has exactly one solution', label: 'all the same fact' } },
          ],
        },
        {
          id: 'threed',
          title: 'Three dimensions and beyond',
          blocks: [
            { type: 'p', text: R`In 3D the unit cube becomes a slanted box, a [[parallelepiped]], spanned by the three columns; the determinant is its signed volume. It also equals {{\mathbf a_1\cdot(\mathbf a_2\times\mathbf a_3)|column 1 dot column 2 cross column 3}}, the "triple product" from 2.1.` },
            { type: 'p', text: 'In n dimensions the determinant is the scaling factor of n-dimensional volume. The geometry is harder to picture, but the algebraic rules below are identical.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: every area scaling by the same factor, the determinant passing through zero to negative, and volume in 3D (drag to rotate).', anims: [areaAnim(), sweepAnim(), cubeAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-2x2', prompt: R`Find {{\det\begin{pmatrix}3&1\\2&4\end{pmatrix}|det of 3, 1; 2, 4}}.`, answer: { kind: 'numeric', value: 10, absTol: 1e-9 }, explain: R`{{12-2=10|12 minus 2 equals 10}}.` },
        { id: 'rc-zero', prompt: 'det A = 0 means…', answer: { kind: 'mc', options: ['A is the zero matrix', 'A squashes space into fewer dimensions', 'A is a rotation', 'A has an inverse'], correct: 1 }, explain: 'Zero area or volume: some direction is collapsed.' },
        { id: 'rc-flip', prompt: 'A reflection in the x-axis has determinant…', answer: { kind: 'numeric', value: -1, absTol: 1e-9 }, explain: R`{{\det\begin{pmatrix}1&0\\0&-1\end{pmatrix}=-1|det of 1, 0; 0, minus 1 equals minus 1}}: same area, flipped.` },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: rules and computation',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'rules',
          title: 'Rules that follow from the picture',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{\det(AB)=\det A\det B|det A B equals det A times det B}}: scale by B’s factor, then A’s.`,
                R`{{\det A^{-1}=1/\det A|det A inverse equals 1 over det A}}: undoing the scaling.`,
                R`{{\det A^{\mathsf T}=\det A|det A transpose equals det A}}.`,
                R`{{\det(cA)=c^n\det A|det of c A equals c to the n det A}}: every one of the n directions is scaled by c.`,
                'Swapping two rows (or columns) flips the sign; adding a multiple of one row to another changes nothing (a shear keeps area).',
              ],
            },
          ],
        },
        {
          id: 'elim',
          title: 'Computing by elimination',
          blocks: [
            { type: 'p', text: R`Row operations of the "add a multiple" kind don’t change the determinant; swaps flip its sign. Eliminate to triangular {{U|U}}, whose determinant is the product of its diagonal (the pivots):` },
            { type: 'eq', eq: { tex: R`\det A=(-1)^{\text{swaps}}\,u_{11}u_{22}\cdots u_{nn}`, say: 'det A equals minus 1 to the number of swaps, times the product of the pivots', label: 'via elimination' } },
            { type: 'p', text: R`This costs about {{\frac23n^3|two thirds n cubed}} operations, the same as solving a system.` },
          ],
        },
        {
          id: 'cofactor',
          title: 'Cofactor expansion',
          blocks: [
            { type: 'p', text: R`By hand for 3 × 3: expand along a row, with signs {{+,-,+|plus, minus, plus}}, each entry times the 2 × 2 determinant left after deleting its row and column. This is [[cofactor-expansion|cofactor expansion]].` },
            { type: 'p', text: R`For {{n\times n|n by n}} it produces {{n!|n factorial}} terms. Fine for {{n\le3|n up to 3}}, impossible for {{n=20|n equals 20}}.` },
          ],
        },
        {
          id: 'uses',
          title: 'Where determinants appear',
          blocks: [
            { type: 'p', text: R`Change of variables: the Jacobian determinant is the local area-scaling factor of a nonlinear map (1.10). Eigenvalues: {{\lambda|lambda}} is an eigenvalue exactly when {{\det(A-\lambda I)=0|det of A minus lambda I equals 0}} (2.7). Geometry: the sign of a 2 × 2 determinant tells whether three points turn left or right.` },
            { type: 'p', text: 'Cramer’s rule writes each unknown of Ax = b as a ratio of determinants. It is elegant for 2 × 2 and useful in proofs, but far too slow for computing.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: detLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Computing a 20 × 20 determinant by cofactor expansion, on a computer doing a billion multiplications per second, takes about…',
      answer: { kind: 'mc', options: ['A microsecond', 'A second', 'A day', 'Decades'], correct: 3 },
      reveal: costReveal(),
      explain: R`Cofactor expansion has {{20!\approx2.4\times10^{18}|20 factorial, about 2.4 times 10 to the 18}} terms: about 77 years at {{10^9|10 to the 9}} per second. Elimination needs about 5300 operations. Formulas that are fine on paper can be useless on a computer.`,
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
          title: 'Why determinants are rarely computed',
          blocks: [
            { type: 'p', text: R`Determinants overflow and underflow easily. {{0.1\,I_{400}|0.1 times the 400 by 400 identity}} is a perfectly nice matrix, yet its determinant {{10^{-400}|10 to the minus 400}} underflows to 0 in double precision. Use the logarithm: np.linalg.slogdet returns the sign and {{\ln|\det A||the log of the absolute determinant}}.` },
            { type: 'p', text: R`A small determinant does not mean "nearly singular": {{0.1\,I|0.1 times I}} has a tiny determinant but is easy to solve with. A determinant near 1 doesn’t mean safe either. Closeness to singularity is measured by the condition number (2.10).` },
            { type: 'note', kind: 'compsci', text: 'Log-determinants are needed in statistics (the likelihood of a multivariate normal distribution) and are always computed from an LU or Cholesky factorisation.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nA = np.array([[2.0, 1, 3], [4, 1, 7], [-2, 5, 1]])\nprint(np.linalg.det(A))                 # -20.000000000000007\n\nB = 0.1 * np.eye(400)\nprint(np.linalg.det(B))                 # 0.0  (underflow!)\nsign, logdet = np.linalg.slogdet(B)\nprint(sign, logdet, logdet / np.log(10))  # 1.0 -921.03 -400.0", say: 'np linalg det of the example gives minus 20, with a tiny rounding error. For 0.1 times the 400 by 400 identity, det underflows to 0, while slogdet gives sign 1 and log determinant minus 921, which is 10 to the minus 400.' },
            { type: 'note', kind: 'python', text: 'np.linalg.det computes an LU factorisation and multiplies the pivots, so even exact integer matrices give slightly inexact answers like −20.000000000000007.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                R`Thinking {{\det(A+B)=\det A+\det B|det A plus B equals det A plus det B}}: false.`,
                R`Thinking {{\det(cA)=c\det A|det c A equals c det A}}: it is {{c^n|c to the n}}.`,
                'Forgetting the sign change for each row swap during elimination.',
                'Using a small determinant as a test for near-singularity.',
                'Computing determinants of large matrices by cofactor expansion.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Mesh generators reject elements whose Jacobian determinant is ≤ 0: an inverted (inside-out) element breaks a finite-element simulation.' },
            { type: 'p', text: 'Computational geometry decides left-or-right turns, and whether a point is inside a circle, from the signs of small determinants, computed with care for rounding.' },
            { type: 'p', text: 'Normalising flows, a family of generative models, track log |det J| of each layer to compute probabilities exactly.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'The determinant is the signed area (volume) scaling factor of a matrix.',
                'Negative: orientation flipped. Zero: space squashed; no inverse.',
                R`{{\det(AB)=\det A\det B|det A B equals det A det B}}; row swaps flip the sign; shears don’t change it.`,
                'Compute by elimination (product of pivots), never by cofactors for large n.',
                'Use slogdet for large matrices; use the condition number, not the determinant, to judge near-singularity.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Compute {{\det\begin{pmatrix}2&1&3\\4&1&7\\-2&5&1\end{pmatrix}|the determinant of 2, 1, 3; 4, 1, 7; minus 2, 5, 1}} by elimination.`,
      lines: [
        { tex: R`R_2-2R_1:\ (0,-1,1),\qquad R_3+R_1:\ (0,6,4)`, say: 'row 2 minus 2 row 1 gives 0, minus 1, 1; row 3 plus row 1 gives 0, 6, 4', why: 'Adding multiples of a row leaves the determinant unchanged.' },
        { tex: R`R_3+6R_2:\ (0,0,10)`, say: 'row 3 plus 6 row 2 gives 0, 0, 10', why: 'Now triangular.' },
        { tex: R`\det=2\cdot(-1)\cdot10=-20`, say: 'the determinant equals 2 times minus 1 times 10, which is minus 20', why: 'Product of the pivots; no swaps, so no sign change.' },
      ],
      takeaway: 'Eliminate to triangular form with shear-type row operations, track swaps, then multiply the diagonal. The sign says this map flips orientation; the volume scale is 20.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-2',
          prompt: R`Find {{\det\begin{pmatrix}5&2\\3&1\end{pmatrix}|det of 5, 2; 3, 1}}.`,
          answer: { kind: 'numeric', value: -1, absTol: 1e-9 },
          hints: [R`{{ad-bc|a d minus b c}}.`, R`{{5\cdot1-2\cdot3|5 times 1 minus 2 times 3}}.`, R`{{5-6|5 minus 6}}.`],
          solution: [{ tex: R`5-6=-1`, say: '5 minus 6, which is minus 1', why: 'Area preserved, orientation flipped.' }],
          solutionFinal: '-1',
          truth: 'Matrix([[5, 2], [3, 1]]).det()',
        },
        {
          id: 'yt-prod',
          prompt: R`{{\det A=2|det A equals 2}} and {{\det B=-3|det B equals minus 3}}. Find {{\det(AB^{-1})|det of A times B inverse}}.`,
          answer: { kind: 'numeric', value: -2 / 3, relTol: 1e-9 },
          hints: ['Use the product rule.', R`{{\det B^{-1}=1/\det B|det B inverse equals 1 over det B}}.`, R`{{2\cdot(-\frac13)|2 times minus one third}}.`],
          solution: [{ tex: R`\det A\cdot\frac{1}{\det B}=2\cdot\Big(-\frac13\Big)=-\frac23`, say: '2 times minus one third, which is minus 2 thirds', why: 'Product and inverse rules.' }],
          solutionFinal: '-2/3',
          truth: 'Rational(2) / (-3)',
        },
        {
          id: 'yt-tri',
          prompt: R`Find {{\det\begin{pmatrix}2&5&7\\0&3&1\\0&0&-1\end{pmatrix}|det of the triangular matrix 2, 5, 7; 0, 3, 1; 0, 0, minus 1}}.`,
          answer: { kind: 'numeric', value: -6, absTol: 1e-9 },
          hints: ['It is upper triangular.', 'Multiply the diagonal.', R`{{2\cdot3\cdot(-1)|2 times 3 times minus 1}}.`],
          solution: [{ tex: R`2\cdot3\cdot(-1)=-6`, say: 'minus 6', why: 'Triangular: product of the diagonal.' }],
          solutionFinal: '-6',
          truth: 'Matrix([[2, 5, 7], [0, 3, 1], [0, 0, -1]]).det()',
        },
        {
          id: 'yt-tri-area',
          prompt: R`What is the area of the triangle with corners {{(0,0)|0, 0}}, {{(4,1)|4, 1}} and {{(1,3)|1, 3}}?`,
          answer: { kind: 'numeric', value: 5.5, relTol: 1e-9 },
          hints: ['The triangle is half the parallelogram spanned by (4, 1) and (1, 3).', R`{{\det\begin{pmatrix}4&1\\1&3\end{pmatrix}|det of 4, 1; 1, 3}}.`, R`{{12-1=11|12 minus 1 equals 11}}, then halve.`],
          solution: [{ tex: R`\tfrac12\,|4\cdot3-1\cdot1|=\tfrac{11}{2}=5.5`, say: 'half of 11, which is 5.5', why: 'Columns are the two edge vectors from the origin.' }],
          solutionFinal: '11/2',
          truth: 'Rational(1, 2) * Abs(Matrix([[4, 1], [1, 3]]).det())',
        },
        {
          id: 'yt-scale',
          prompt: R`{{A|A}} is {{3\times3|3 by 3}} with {{\det A=5|det A equals 5}}. Find {{\det(2A)|det of 2 A}}.`,
          answer: { kind: 'numeric', value: 40, absTol: 1e-9 },
          hints: ['Each of the 3 directions is doubled.', R`{{\det(cA)=c^n\det A|det of c A equals c to the n det A}}.`, R`{{2^3\cdot5|2 cubed times 5}}.`],
          solution: [{ tex: R`2^3\cdot5=40`, say: '8 times 5, which is 40', why: 'Volume scales by 2 in each of three directions.' }],
          solutionFinal: '40',
          truth: '2**3 * 5',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-det',
        title: 'Determinant by elimination',
        prompt: 'Write `det(A)` for a square matrix given as lists, using Gaussian elimination with partial pivoting. Each row swap flips the sign; the answer is the signed product of the pivots. Return 0.0 if a column has no non-zero pivot.',
        starter: 'def det(A):\n    n = len(A)\n    p = 1.0\n    for i in range(n):\n        p *= A[i][i]\n    return p\n',
        solution:
          'def det(A):\n    M = [list(map(float, r)) for r in A]\n    n = len(M)\n    sign = 1.0\n    for k in range(n):\n        p = max(range(k, n), key=lambda i: abs(M[i][k]))\n        if M[p][k] == 0:\n            return 0.0\n        if p != k:\n            M[k], M[p] = M[p], M[k]\n            sign = -sign\n        for i in range(k + 1, n):\n            f = M[i][k] / M[k][k]\n            for j in range(k, n):\n                M[i][j] -= f * M[k][j]\n    prod = sign\n    for k in range(n):\n        prod *= M[k][k]\n    return prod\n',
        tests: [
          'def test_3x3():',
          '    assert abs(det([[2, 1, 3], [4, 1, 7], [-2, 5, 1]]) + 20) < 1e-12',
          'def test_swap_needed():',
          '    assert abs(det([[0, 1], [1, 0]]) + 1) < 1e-15',
          'def test_singular():',
          '    assert det([[1, 2], [2, 4]]) == 0.0',
          'def test_product_rule():',
          '    A = [[1, 2, 0], [0, 1, 3], [4, 0, 1]]',
          '    assert abs(det(A) - 25) < 1e-12',
        ].join('\n'),
        hints: ['Copy A as floats; you will modify it.', 'Choose the largest pivot in each column; if you swap, flip the sign.', 'After elimination, multiply sign by every diagonal entry.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to compute a determinant safely through its logarithm.',
      template: 'import numpy as np\n\ndef safe_det(A):\n    sign, logabs = np.linalg.⟦fn⟧(A)\n    return sign * np.⟦e⟧(logabs)\n\ntiny_log = np.linalg.slogdet(0.1 * np.eye(400))[1]\n',
      blanks: [
        { id: 'fn', answers: ['slogdet'], check: 'exact', width: 8, hint: 'Returns the sign and the log of |det|.' },
        { id: 'e', answers: ['exp'], check: 'exact', width: 4, hint: 'Undo the logarithm.' },
      ],
      tests: ['def test_small():', '    assert abs(safe_det(np.array([[2.0, 1, 3], [4, 1, 7], [-2, 5, 1]])) + 20) < 1e-9', 'def test_log():', '    assert abs(tiny_log / np.log(10) + 400) < 1e-9'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Mesh generation', title: 'Element quality', text: 'Each element’s Jacobian determinant must be positive; inverted elements are detected and repaired before simulation.' },
        { field: 'Computational geometry', title: 'Orientation tests', text: 'Convex hulls and Delaunay triangulations are built from the signs of small determinants.' },
        { field: 'Statistics', title: 'Gaussian likelihoods', text: 'The log-likelihood of a multivariate normal includes log det of the covariance matrix, computed from a Cholesky factorisation.' },
        { field: 'Physics', title: 'Changes of variables', text: 'Densities transform with the Jacobian determinant, from fluid volume elements to phase-space volumes.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-det2',
          title: '2 × 2 determinant and inverse check',
          difficulty: 'easy',
          prompt: 'Write `invertible(A)` for a 2 × 2 matrix (list of rows) returning True when ad − bc ≠ 0.',
          starter: 'def invertible(A):\n    return True\n',
          solution: 'def invertible(A):\n    return A[0][0] * A[1][1] - A[0][1] * A[1][0] != 0\n',
          tests: ['def test_cases():', '    assert invertible([[1, 2], [3, 4]])', '    assert not invertible([[1, 2], [2, 4]])', '    assert not invertible([[0, 0], [0, 0]])'].join('\n'),
          hints: ['Compute ad − bc.', 'Compare with 0.', 'Return the comparison.'],
        },
        {
          id: 'pb-orient',
          title: 'Left turn or right turn?',
          difficulty: 'easy',
          prompt: 'Write `orient(p, q, r)` returning 1 if the points turn counter-clockwise (left), −1 if clockwise, 0 if collinear. Use the sign of det[[q − p], [r − p]] (as columns).',
          starter: 'def orient(p, q, r):\n    return 0\n',
          solution: 'def orient(p, q, r):\n    d = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])\n    return (d > 0) - (d < 0)\n',
          tests: ['def test_cases():', '    assert orient((0, 0), (1, 0), (0, 1)) == 1', '    assert orient((0, 0), (0, 1), (1, 0)) == -1', '    assert orient((0, 0), (1, 1), (2, 2)) == 0'].join('\n'),
          hints: ['Edge vectors u = q − p and v = r − p.', 'det = u_x v_y − u_y v_x.', 'Return its sign.'],
        },
        {
          id: 'pb-cofactor',
          title: 'Cofactor expansion',
          difficulty: 'medium',
          prompt: 'Write `det_cofactor(A)` recursively by expanding along the first row. (It is slow for large n; that is the point.)',
          starter: 'def det_cofactor(A):\n    return A[0][0]\n',
          solution: 'def det_cofactor(A):\n    n = len(A)\n    if n == 1:\n        return A[0][0]\n    total = 0\n    for j in range(n):\n        minor = [row[:j] + row[j + 1:] for row in A[1:]]\n        total += (-1) ** j * A[0][j] * det_cofactor(minor)\n    return total\n',
          tests: ['def test_values():', '    assert det_cofactor([[3, 1], [2, 4]]) == 10', '    assert det_cofactor([[2, 1, 3], [4, 1, 7], [-2, 5, 1]]) == -20', '    assert det_cofactor([[1, 0, 0, 0], [0, 2, 0, 0], [0, 0, 3, 0], [0, 0, 0, 4]]) == 24'].join('\n'),
          hints: ['Base case: a 1 × 1 matrix.', 'The minor for entry (0, j) drops row 0 and column j.', 'Signs alternate: (−1)^j.'],
        },
      ],
      outside: [
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 6 "The determinant"', why: 'The area-scaling picture, animated.' },
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 18 "Properties of determinants" and Lecture 19 "Determinant formulas and cofactors", with problem sets', why: 'Rules derived from a few properties; many exercises.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Matrix transformations" → determinants (including determinant as area scaling)', why: 'Practice computing and interpreting determinants.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does the determinant measure geometrically, what do its sign and zero value mean, and how should a computer calculate it? Use the words "area", "orientation" and "pivots".',
      quiz: [
        { id: 'qz-inv', prompt: R`{{\det A=4|det A equals 4}}. What is {{\det A^{-1}|det A inverse}}?`, answer: { kind: 'numeric', value: 0.25, relTol: 1e-9 }, explain: 'Undoing a scaling by 4 scales by 1/4.' },
        { id: 'qz-rot', prompt: 'Every rotation matrix has determinant…', answer: { kind: 'numeric', value: 1, absTol: 1e-9 }, explain: 'cos²θ + sin²θ = 1: area and orientation kept.' },
        { id: 'qz-swap', prompt: 'Swapping two rows of a matrix…', answer: { kind: 'mc', options: ['Leaves det unchanged', 'Flips the sign of det', 'Doubles det', 'Makes det zero'], correct: 1 }, explain: 'A swap reverses orientation.' },
      ],
    },
  ],
};

export default topic;
