/**
 * Linear algebra 2.7 — Eigenvalues and eigenvectors.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { type M2, apply2, arrow, det2, eig2, eigvec2, gridImage } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], grid: false };

const eigLine = (v: Pt, role: SceneItem['role'], L = 8): SceneItem => ({ kind: 'segment', a: [-L * v[0], -L * v[1]], b: [L * v[0], L * v[1]], role, width: 1.5, dash: true });

// ------------------------------------------------------------------ animations

function huntAnim(): AnimationDef {
  const A: M2 = [[3, 1], [0, 2]];
  const angles = [0, 30, 60, 90, 135, 160];
  return anim(
    'eigen-hunt',
    'Hunting for directions that don’t turn',
    angles.map((deg) => {
      const t = (deg * Math.PI) / 180;
      const v: Pt = [Math.cos(t), Math.sin(t)];
      const Av = apply2(A, v);
      const cross = v[0] * Av[1] - v[1] * Av[0];
      const eigen = Math.abs(cross) < 1e-9;
      const lam = eigen ? (Av[0] * v[0] + Av[1] * v[1]) : NaN;
      return frame(
        scene([-3.5, 3.5], [-3.5, 3.5], [
          { kind: 'polyline', points: range(0, 2 * Math.PI, 60).map((s) => [Math.cos(s), Math.sin(s)] as Pt), role: 'muted', width: 1 },
          eigLine(v, eigen ? 'done' : 'muted', 4),
          arrow([0, 0], Av, eigen ? 'done' : 'q-slope', 3.5),
          arrow([0, 0], v, 'q-x', 3),
        ], `Unit vector at ${deg} degrees (blue) and its image A v.`, SQ),
        eigen
          ? `At ${deg} degrees, A v points along the same line as v: it is only stretched, by ${fmt(lam, 3)}. This is an eigenvector, with eigenvalue ${fmt(lam, 3)}.`
          : `At ${deg} degrees, A v (orange) points in a different direction from v (blue): A turns it.`,
        eigen ? { tex: R`A\mathbf v=${fmt(lam, 3)}\,\mathbf v`, say: `A v equals ${fmt(lam, 3)} v` } : undefined,
      );
    }),
  );
}

function gridAnim(): AnimationDef {
  const v1: Pt = [1, 0], v2: Pt = [Math.SQRT1_2, -Math.SQRT1_2];
  const steps = [0, 0.5, 1];
  return anim(
    'eigen-grid',
    'Eigenvector lines stay put',
    steps.map((t) => {
      const M: M2 = [[1 + 2 * t, t], [0, 1 + t]];
      return frame(
        scene([-4, 4], [-4, 4], [...gridImage(M, 3, { square: false, basis: false }), eigLine(v1, 'done'), eigLine(v2, 'q-h'), arrow([0, 0], apply2(M, v1), 'done'), arrow([0, 0], apply2(M, [v2[0] * 1.5, v2[1] * 1.5]), 'q-h')], `The grid part way through the transformation; t equals ${t}.`, SQ),
        t === 0
          ? 'The two dashed lines are the eigenvector directions of A equals 3, 1; 0, 2.'
          : t === 1
            ? 'Every other line in the grid has tilted, but the two eigenvector lines are where they started. Along the green line A stretches by 3; along the pink one by 2.'
            : 'As the grid deforms, vectors on the dashed lines only stretch.',
        t === 1 ? { tex: R`\lambda_1=3,\ \mathbf v_1=(1,0);\quad\lambda_2=2,\ \mathbf v_2=(1,-1)`, say: 'lambda 1 equals 3 with v 1 equal to 1, 0; lambda 2 equals 2 with v 2 equal to 1, minus 1' } : undefined,
      );
    }),
  );
}

function powerAnim(): AnimationDef {
  const A: M2 = [[2, 1], [1, 1.5]];
  const lam = eig2(A)[0];
  const v = eigvec2(A, lam);
  let x: Pt = [1, -0.8];
  const xs: Pt[] = [];
  for (let k = 0; k <= 5; k++) {
    const n = Math.hypot(...x);
    xs.push([x[0] / n, x[1] / n]);
    x = apply2(A, x);
  }
  return anim(
    'power-iteration',
    'Multiply again and again',
    [0, 1, 2, 3, 5].map((k) => {
      const ang = (Math.atan2(xs[k][1], xs[k][0]) * 180) / Math.PI;
      return frame(
        scene([-1.6, 1.6], [-1.6, 1.6], [
          eigLine(v, 'done', 2),
          ...xs.slice(0, k).map((p) => arrow([0, 0], p, 'muted', 1.5)),
          arrow([0, 0], xs[k], 'q-x', 3.5),
        ], `Normalised iterate number ${k} of power iteration.`, SQ),
        k === 0
          ? 'Start from any vector, here pointing down to the right. The dashed line is the dominant eigenvector, with eigenvalue about 2.78.'
          : k === 5
            ? `After 5 multiplications (rescaled each time) the vector points at ${fmt(ang, 3)} degrees, almost exactly along the dominant eigenvector at 37.98 degrees. This is power iteration.`
            : `After ${k} multiplication${k > 1 ? 's' : ''} by A, rescaled to length 1: angle ${fmt(ang, 3)} degrees. The component along the big eigenvalue grows fastest and takes over.`,
      );
    }),
  );
}

function markovReveal(): AnimationDef {
  const P: M2 = [[0.9, 0.2], [0.1, 0.8]];
  const ks = [0, 1, 2, 5, 10, 20];
  const xs: Pt[] = [];
  let x: Pt = [0, 1];
  for (let k = 0; k <= 20; k++) {
    xs.push(x);
    x = apply2(P, x);
  }
  return anim(
    'markov',
    'A process that settles down',
    ks.map((k) =>
      frame(
        scene([-0.1, 1.1], [-0.1, 1.1], [
          { kind: 'segment', a: [0, 1], b: [1, 0], role: 'muted', width: 1, dash: true },
          { kind: 'point', at: [2 / 3, 1 / 3], role: 'done', r: 6, label: 'steady state', labelDir: 'ne' },
          { kind: 'polyline', points: xs.slice(0, k + 1), role: 'q-x', width: 2 },
          { kind: 'point', at: xs[k], role: 'q-x', r: 6 },
        ], `Fractions in states 1 and 2 after ${k} steps.`, { size: [420, 420], xLabel: 'state 1', yLabel: 'state 2' }),
        k === 0
          ? 'Everyone starts in state 2. Each step, 10 percent of state 1 moves to state 2 and 20 percent of state 2 moves to state 1.'
          : `After ${k} step${k > 1 ? 's' : ''}: ${fmt(xs[k][0], 3)} in state 1, ${fmt(xs[k][1], 3)} in state 2.${k === 20 ? ' It has settled at two thirds and one third: the eigenvector for eigenvalue 1. The other eigenvalue, 0.7, makes the difference shrink by 0.7 each step.' : ''}`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const eigLab: SandboxDef = {
  id: 'eigen-lab',
  title: 'Eigen-explorer',
  intro: R`Set a 2 × 2 matrix and drag the blue vector {{\mathbf v|v}} around the circle. When {{A\mathbf v|A v}} (orange) lines up with {{\mathbf v|v}}, you have found an eigenvector. The dashed lines show the true eigenvectors (when they are real).`,
  sliders: [
    { id: 'a', label: 'a', min: -3, max: 3, step: 0.1, init: 2, role: 'q-x' },
    { id: 'b', label: 'b', min: -3, max: 3, step: 0.1, init: 1, role: 'q-t' },
    { id: 'c', label: 'c', min: -3, max: 3, step: 0.1, init: 1, role: 'q-x' },
    { id: 'd', label: 'd', min: -3, max: 3, step: 0.1, init: 1.5, role: 'q-t' },
  ],
  points: [{ id: 'v', label: 'unit vector v', init: [0.6, 0.8], role: 'q-x', constrain: (p) => { const n = Math.hypot(...p) || 1; return [p[0] / n, p[1] / n]; } }],
  render: (s) => {
    const A: M2 = [[s.values.a, s.values.b], [s.values.c, s.values.d]];
    const v = s.points.v;
    const Av = apply2(A, v);
    const tr = A[0][0] + A[1][1], D = det2(A);
    const lams = eig2(A);
    const items: SceneItem[] = [{ kind: 'polyline', points: range(0, 2 * Math.PI, 60).map((t) => apply2(A, [Math.cos(t), Math.sin(t)])), role: 'q-a', width: 1.5, closed: true }, { kind: 'polyline', points: range(0, 2 * Math.PI, 60).map((t) => [Math.cos(t), Math.sin(t)] as Pt), role: 'muted', width: 1, closed: true }];
    lams.forEach((l, i) => items.push(eigLine(eigvec2(A, l), i === 0 ? 'done' : 'q-h', 6)));
    items.push(arrow([0, 0], Av, 'q-slope', 3), arrow([0, 0], v, 'q-x', 3));
    const disc = tr * tr - 4 * D;
    const cross = v[0] * Av[1] - v[1] * Av[0];
    const readouts: Readout[] = [
      { label: 'eigenvalues', value: lams.length ? lams.map((l) => fmt(l, 4)).join(', ') : `${fmt(tr / 2, 3)} ± ${fmt(Math.sqrt(-disc) / 2, 3)}i (complex)`, role: 'done' },
      { label: 'trace = λ₁ + λ₂', value: fmt(tr, 4), role: 'muted' },
      { label: 'det = λ₁λ₂', value: fmt(D, 4), role: 'muted' },
      { label: 'Av turns v by', value: `${fmt((Math.atan2(cross, v[0] * Av[0] + v[1] * Av[1]) * 180) / Math.PI, 3)}°`, role: 'q-slope' },
    ];
    return { scene: scene([-5, 5], [-5, 5], items, `The unit circle and its image ellipse under A, with v and A v.`, SQ), readouts };
  },
  tryThis: [
    'Rotate v until "Av turns v by" reads 0° (or 180°). Does it lie on a dashed line?',
    'Set a = d = 0, b = −1, c = 1 (a rotation). Why can no real vector work?',
    'Make b = c (symmetric). What angle do the two eigenvector lines make with each other?',
  ],
};

// ------------------------------------------------------------------ topic

const HOOK: M2 = [[2, 1], [1, 1.5]];
const hookScene: Scene = scene([-4, 4], [-4, 4], [...gridImage(HOOK, 3, { square: false }), ...eig2(HOOK).map((l, i) => eigLine(eigvec2(HOOK, l), i === 0 ? 'done' : 'q-h')), { kind: 'label', at: [0, -3.5], text: 'which arrows only stretch?', role: 'active', anchor: 'middle', hand: true, size: 20 }], 'A transformed grid with two special dashed lines.', SQ);

const topic: Topic = {
  id: 'la-eigen',
  course: 'linalg',
  number: '2.7',
  title: 'Eigenvalues and eigenvectors',
  blurb: 'Directions that only stretch; diagonalisation, stability.',
  icon: 'λ',
  prereqs: ['la-determinants', 'la-spaces'],
  glossary: [
    { id: 'eigenvector', term: 'Eigenvector', def: 'A non-zero vector v whose direction a matrix doesn’t change: {{A\\mathbf v=\\lambda\\mathbf v|A v equals lambda v}}.' },
    { id: 'eigenvalue', term: 'Eigenvalue', def: 'The stretch factor λ in {{A\\mathbf v=\\lambda\\mathbf v|A v equals lambda v}}. Negative flips the vector; complex eigenvalues mean rotation.' },
    { id: 'characteristic-polynomial', term: 'Characteristic polynomial', def: '{{\\det(A-\\lambda I)|det of A minus lambda I}}: its roots are the eigenvalues. For 2 × 2 it is {{\\lambda^2-(\\operatorname{tr}A)\\lambda+\\det A|lambda squared minus trace times lambda plus det}}.' },
    { id: 'trace', term: 'Trace', def: 'The sum of the diagonal entries of a square matrix; it equals the sum of the eigenvalues.' },
    { id: 'diagonalisation', term: 'Diagonalisation', def: '{{A=V\\Lambda V^{-1}|A equals V Lambda V inverse}}, with eigenvectors as the columns of V and eigenvalues on the diagonal of Λ. In the eigenvector basis, A just scales.' },
    { id: 'spectral-radius', term: 'Spectral radius', def: 'The largest |λ|. Repeated multiplication by A shrinks vectors to 0 if it is below 1 and (typically) blows them up if above.' },
    { id: 'power-iteration', term: 'Power iteration', def: 'Repeatedly multiplying a vector by A and rescaling; it converges to the eigenvector of the largest |λ|.' },
    { id: 'markov-matrix', term: 'Markov matrix', def: 'A matrix of non-negative transition probabilities whose columns sum to 1. It always has eigenvalue 1; its eigenvector is the long-run steady state.' },
  ],
  formulas: [
    { name: 'Definition', tex: R`A\mathbf v=\lambda\mathbf v,\quad\mathbf v\ne\mathbf0`, say: 'A v equals lambda v, with v not zero' },
    { name: 'Characteristic equation', tex: R`\det(A-\lambda I)=0`, say: 'det of A minus lambda I equals zero' },
    { name: '2 × 2 shortcut', tex: R`\lambda^2-(\operatorname{tr}A)\lambda+\det A=0`, say: 'lambda squared minus trace A times lambda plus det A equals zero' },
    { name: 'Trace and determinant', tex: R`\lambda_1+\dots+\lambda_n=\operatorname{tr}A,\qquad\lambda_1\cdots\lambda_n=\det A`, say: 'the eigenvalues add up to the trace and multiply to the determinant' },
    { name: 'Diagonalisation', tex: R`A=V\Lambda V^{-1},\qquad A^k=V\Lambda^kV^{-1}`, say: 'A equals V Lambda V inverse, and A to the k equals V Lambda to the k V inverse' },
    { name: 'Discrete dynamics', tex: R`\mathbf x_k=A^k\mathbf x_0=\sum_i c_i\lambda_i^k\mathbf v_i`, say: 'x k equals A to the k x 0, which is the sum of c i lambda i to the k v i' },
    { name: 'Continuous dynamics', tex: R`\mathbf x'=A\mathbf x\ \Rightarrow\ \mathbf x(t)=\sum_i c_ie^{\lambda_it}\mathbf v_i`, say: 'if x prime equals A x, then x of t equals the sum of c i e to the lambda i t v i' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A matrix moves almost every arrow to a new direction. Are there arrows it only stretches?',
      scene: hookScene,
      teaser: R`Usually yes: here along the two dashed lines. They are the [[eigenvector|eigenvectors]], and the stretch factors are the [[eigenvalue|eigenvalues]]. They tell you what happens when the matrix is applied again and again: whether a population grows, a bridge resonates, a simulation stays stable, or a web page ranks first.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: directions that only stretch',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'A matrix is a transformation (2.2). Most vectors get turned, but along special directions it acts like plain multiplication by a number. Finding those directions splits a complicated map into simple independent pieces.' },
            { type: 'p', text: 'It needs determinants (2.4) and null spaces (2.5). It drives linear ODE systems (5.4), stability of numerical methods (6.11), symmetric matrices and the SVD (2.8–2.9), and eigenvalue algorithms (6.9).' },
            { type: 'note', kind: 'compsci', text: 'Whether an explicit time-stepping scheme blows up is decided by the eigenvalues of its update matrix. Eigenvalues are the first diagnostic for any linear simulation.' },
          ],
        },
        {
          id: 'def',
          title: 'The definition',
          blocks: [
            { type: 'p', text: R`A non-zero vector {{\mathbf v|v}} is an [[eigenvector]] of {{A|A}} with [[eigenvalue]] {{\lambda|lambda}} if` },
            { type: 'eq', eq: { tex: R`A\mathbf v=\lambda\mathbf v`, say: 'A v equals lambda v', label: 'eigen-equation' } },
            { type: 'p', text: R`{{A|A}} keeps {{\mathbf v|v}} on its own line, scaling it by {{\lambda|lambda}}: stretched if {{|\lambda|>1|lambda bigger than 1 in size}}, shrunk if smaller, flipped if negative. Any multiple of an eigenvector is again one, so really it is an eigen-direction.` },
          ],
        },
        {
          id: 'examples',
          title: 'Examples you can see',
          blocks: [
            {
              type: 'list',
              items: [
                R`Diagonal {{\begin{pmatrix}3&0\\0&2\end{pmatrix}|3, 0; 0, 2}}: the axes are eigenvectors, eigenvalues 3 and 2.`,
                R`Projection onto a line: vectors on the line ({{\lambda=1|lambda 1}}) and perpendicular to it ({{\lambda=0|lambda 0}}).`,
                R`Reflection in a line: on the line {{\lambda=1|lambda 1}}, perpendicular {{\lambda=-1|lambda minus 1}}.`,
                R`Rotation by 90°: every vector turns, so no real eigenvectors; the eigenvalues are {{\pm i|plus or minus i}}.`,
                R`Shear {{\begin{pmatrix}1&1\\0&1\end{pmatrix}|1, 1; 0, 1}}: only one eigen-direction (the x-axis), eigenvalue 1 twice.`,
              ],
            },
          ],
        },
        {
          id: 'find',
          title: 'Finding them',
          blocks: [
            { type: 'p', text: R`{{A\mathbf v=\lambda\mathbf v|A v equals lambda v}} means {{(A-\lambda I)\mathbf v=\mathbf0|A minus lambda I times v equals 0}} with {{\mathbf v\ne\mathbf0|v not zero}}: the matrix {{A-\lambda I|A minus lambda I}} must be singular. So the eigenvalues are the roots of the [[characteristic-polynomial|characteristic polynomial]]:` },
            { type: 'eq', eq: { tex: R`\det(A-\lambda I)=0`, say: 'det of A minus lambda I equals 0', label: 'characteristic equation' } },
            { type: 'p', text: R`For 2 × 2 this is {{\lambda^2-(\operatorname{tr}A)\lambda+\det A=0|lambda squared minus the trace times lambda plus the determinant equals 0}}, where the [[trace]] is the sum of the diagonal. Then, for each {{\lambda|lambda}}, the eigenvectors are the null space of {{A-\lambda I|A minus lambda I}}.` },
          ],
        },
        {
          id: 'trdet',
          title: 'Two checks for free',
          blocks: [
            { type: 'p', text: R`The eigenvalues add up to the trace and multiply to the determinant. For {{\begin{pmatrix}4&1\\2&3\end{pmatrix}|4, 1; 2, 3}}: trace 7, determinant 10, so eigenvalues 5 and 2. A triangular matrix has its eigenvalues on the diagonal.` },
            { type: 'p', text: 'Determinant zero means some eigenvalue is 0: a direction is squashed flat. That links back to 2.4.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: hunting for the directions A doesn’t turn, the grid deforming around fixed eigenvector lines, and power iteration homing in on the dominant eigenvector.', anims: [huntAnim(), gridAnim(), powerAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-diag', prompt: R`What are the eigenvalues of {{\begin{pmatrix}5&0\\0&-1\end{pmatrix}|5, 0; 0, minus 1}}? Give the smaller one.`, answer: { kind: 'numeric', value: -1, absTol: 1e-9 }, explain: 'Diagonal: the eigenvalues are on the diagonal, 5 and −1.' },
        { id: 'rc-check', prompt: R`Is {{(1,1)|1, 1}} an eigenvector of {{\begin{pmatrix}2&1\\1&2\end{pmatrix}|2, 1; 1, 2}}?`, answer: { kind: 'mc', options: ['Yes, with λ = 3', 'Yes, with λ = 1', 'No', 'Only if normalised'], correct: 0 }, explain: R`{{A(1,1)=(3,3)=3(1,1)|A times 1, 1 equals 3, 3, which is 3 times 1, 1}}.` },
        { id: 'rc-rot', prompt: 'A rotation of the plane by 90° has how many real eigenvectors (directions)?', answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: 'Every vector is turned. The eigenvalues are ±i.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: powers, dynamics and stability',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'diag',
          title: 'Diagonalisation',
          blocks: [
            { type: 'p', text: R`If {{A|A}} has {{n|n}} independent eigenvectors, put them as the columns of {{V|V}} and the eigenvalues on the diagonal of {{\Lambda|Lambda}}. Then {{AV=V\Lambda|A V equals V Lambda}}, i.e. [[diagonalisation|diagonalisation]]:` },
            { type: 'eq', eq: { tex: R`A=V\Lambda V^{-1}`, say: 'A equals V Lambda V inverse', label: 'diagonalisation' } },
            { type: 'p', text: R`Read it right to left: change to eigen-coordinates, scale each coordinate by its {{\lambda|lambda}}, change back. Powers become easy: {{A^k=V\Lambda^kV^{-1}|A to the k equals V Lambda to the k V inverse}}.` },
          ],
        },
        {
          id: 'discrete',
          title: 'Repeated multiplication',
          blocks: [
            { type: 'p', text: R`Write the start as a mix of eigenvectors, {{\mathbf x_0=c_1\mathbf v_1+c_2\mathbf v_2|x 0 equals c 1 v 1 plus c 2 v 2}}. Then {{A^k\mathbf x_0=c_1\lambda_1^k\mathbf v_1+c_2\lambda_2^k\mathbf v_2|A to the k x 0 equals c 1 lambda 1 to the k v 1 plus c 2 lambda 2 to the k v 2}}. Each piece evolves on its own.` },
            { type: 'p', text: R`Long-run behaviour is set by the largest {{|\lambda||size of lambda}}, the [[spectral-radius|spectral radius]] {{\rho|rho}}. If {{\rho<1|rho less than 1}}, everything decays to 0; if {{\rho>1|rho greater than 1}}, it grows; the dominant eigenvector sets the eventual direction. This is why [[power-iteration|power iteration]] works.` },
          ],
        },
        {
          id: 'continuous',
          title: 'Continuous time',
          blocks: [
            { type: 'p', text: R`For the ODE system {{\mathbf x'=A\mathbf x|x prime equals A x}}, an eigenvector gives the solution {{e^{\lambda t}\mathbf v|e to the lambda t times v}}. So the general solution is a mix of exponentials, and stability is decided by the real parts: all {{\operatorname{Re}\lambda<0|real parts negative}} means every solution decays.` },
            { type: 'p', text: R`Complex eigenvalues {{\alpha\pm i\beta|alpha plus or minus i beta}} give oscillation at frequency {{\beta|beta}}, growing or decaying like {{e^{\alpha t}|e to the alpha t}}: springs, circuits, predator–prey cycles. Course 5 (5.4) draws these as phase portraits.` },
          ],
        },
        {
          id: 'defective',
          title: 'When diagonalisation fails',
          blocks: [
            { type: 'p', text: R`The shear {{\begin{pmatrix}1&1\\0&1\end{pmatrix}|1, 1; 0, 1}} has eigenvalue 1 twice but only one eigen-direction: it is not diagonalisable ("defective"). Its powers {{\begin{pmatrix}1&k\\0&1\end{pmatrix}|1, k; 0, 1}} grow linearly even though every eigenvalue has size 1.` },
            { type: 'note', kind: 'pitfall', text: 'Distinct eigenvalues guarantee independent eigenvectors. Repeated eigenvalues might not; and nearly-repeated ones give nearly-parallel eigenvectors, which makes V badly conditioned in computation.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: eigLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Each year 10% of people in city 1 move to city 2, and 20% of city 2 move to city 1. Everyone starts in city 2. After many years, the split…',
      answer: { kind: 'mc', options: ['Keeps swinging back and forth', 'Ends with everyone in city 1', 'Settles at a fixed split', 'Depends only on the first year'], correct: 2 },
      reveal: markovReveal(),
      explain: R`The transition matrix {{P=\begin{pmatrix}0.9&0.2\\0.1&0.8\end{pmatrix}|P equals 0.9, 0.2; 0.1, 0.8}} is a [[markov-matrix|Markov matrix]] with eigenvalues 1 and 0.7. The component along the second eigenvector shrinks by 0.7 each year, leaving the eigenvector for 1: two thirds in city 1, one third in city 2, whatever the start.`,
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
          title: 'How computers find eigenvalues',
          blocks: [
            { type: 'p', text: R`Never by finding roots of the characteristic polynomial: polynomial roots are extremely sensitive to the coefficients. (Wilkinson’s famous example: changing one coefficient of a degree-20 polynomial by {{2^{-23}|2 to the minus 23}} moves some roots by more than 1.)` },
            { type: 'p', text: 'Libraries use the QR algorithm (6.9): about 10n³ operations for all eigenvalues of an n × n matrix. For just the largest few of a huge sparse matrix, power iteration and its descendants (Lanczos, Arnoldi) need only matrix-vector products.' },
            { type: 'p', text: R`Power iteration converges at the rate {{|\lambda_2/\lambda_1||the ratio of the two largest eigenvalues}} per step: slow if the top two are close. The eigenvalue estimate is the Rayleigh quotient {{\frac{\mathbf x^{\mathsf T}A\mathbf x}{\mathbf x^{\mathsf T}\mathbf x}|x transpose A x over x transpose x}}.` },
            { type: 'note', kind: 'compsci', text: 'Real matrices can have complex eigenvalues, so np.linalg.eig may return complex arrays. For symmetric matrices use np.linalg.eigh: faster, always real, and with orthonormal eigenvectors (2.8).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nA = np.array([[4.0, 1], [2, 3]])\nvals, vecs = np.linalg.eig(A)\nprint(np.round(vals.real, 10))               # 5 and 2 (order not guaranteed)\nv = vecs[:, 0]\nprint(np.allclose(A @ v, vals[0] * v))     # True: columns are eigenvectors\n\nR = np.array([[0.0, -1], [1, 0]])          # rotation by 90 degrees\nprint(np.linalg.eigvals(R))                 # [0.+1.j 0.-1.j]\n\nP = np.array([[0.9, 0.2], [0.1, 0.8]])\nx = np.array([0.0, 1.0])\nfor _ in range(50):\n    x = P @ x\nprint(x)                                    # [0.6667 0.3333]", say: 'np linalg eig returns eigenvalues 5 and 2 and eigenvectors as the columns of vecs; A times a column equals its eigenvalue times that column. The 90 degree rotation has eigenvalues plus and minus i. Repeating the Markov matrix 50 times settles at two thirds, one third.' },
            { type: 'note', kind: 'python', text: 'Eigenvectors come back as columns of vecs (vecs[:, i]), normalised to length 1, in no particular order. Sort by np.argsort(vals) if order matters.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Taking rows of the eigenvector matrix instead of columns.',
                'Accepting v = 0 as an eigenvector (it is excluded by definition).',
                'Computing eigenvalues from the characteristic polynomial numerically.',
                'Assuming every matrix is diagonalisable, or has real eigenvalues.',
                'Judging long-term growth by eigenvalues alone for highly non-normal matrices: transient growth can be huge first.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Vibration modes of bridges, aircraft wings and molecules are eigenvectors; their frequencies come from eigenvalues. Engineers design to keep them away from driving frequencies.' },
            { type: 'p', text: 'PageRank is the steady-state eigenvector of a huge Markov matrix of web links, computed by power iteration.' },
            { type: 'p', text: 'Quantum mechanics: energy levels are eigenvalues of the Hamiltonian; electronic-structure codes spend most of their time computing eigenvectors.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{A\mathbf v=\lambda\mathbf v|A v equals lambda v}}: v keeps its direction, scaled by λ.`,
                R`Eigenvalues solve {{\det(A-\lambda I)=0|det of A minus lambda I equals 0}}; they sum to the trace and multiply to the determinant.`,
                R`Diagonalisable: {{A=V\Lambda V^{-1}|A equals V Lambda V inverse}}, so {{A^k=V\Lambda^kV^{-1}|A to the k equals V Lambda to the k V inverse}}.`,
                'Discrete systems: |λ| < 1 decays. Continuous systems: Re λ < 0 decays. Complex λ: oscillation.',
                'Compute with QR-based library routines (eigh for symmetric), or power iteration for the dominant pair.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the eigenvalues and eigenvectors of {{A=\begin{pmatrix}4&1\\2&3\end{pmatrix}|A equals 4, 1; 2, 3}}.`,
      lines: [
        { tex: R`\lambda^2-7\lambda+10=0`, say: 'lambda squared minus 7 lambda plus 10 equals 0', why: 'Trace 7, determinant 12 − 2 = 10.' },
        { tex: R`(\lambda-5)(\lambda-2)=0\ \Rightarrow\ \lambda_1=5,\ \lambda_2=2`, say: 'lambda equals 5 or 2', why: 'Factor.' },
        { tex: R`A-5I=\begin{pmatrix}-1&1\\2&-2\end{pmatrix}\Rightarrow\mathbf v_1=\begin{pmatrix}1\\1\end{pmatrix}`, say: 'A minus 5 I equals minus 1, 1; 2, minus 2, with null vector 1, 1', why: 'Null space of A − 5I.' },
        { tex: R`A-2I=\begin{pmatrix}2&1\\2&1\end{pmatrix}\Rightarrow\mathbf v_2=\begin{pmatrix}1\\-2\end{pmatrix}`, say: 'A minus 2 I equals 2, 1; 2, 1, with null vector 1, minus 2', why: 'Null space of A − 2I.' },
        { tex: R`A\mathbf v_1=\begin{pmatrix}5\\5\end{pmatrix}=5\mathbf v_1\ \checkmark`, say: 'A v 1 equals 5, 5, which is 5 v 1', why: 'Always check by multiplying.' },
      ],
      takeaway: 'Characteristic polynomial (trace and determinant for 2 × 2), its roots, then the null space of A − λI for each root. Check with one multiplication.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-sym',
          prompt: R`What is the larger eigenvalue of {{\begin{pmatrix}2&1\\1&2\end{pmatrix}|2, 1; 1, 2}}?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['Trace 4, determinant 3.', R`{{\lambda^2-4\lambda+3=0|lambda squared minus 4 lambda plus 3 equals 0}}.`, R`{{(\lambda-3)(\lambda-1)|lambda minus 3 times lambda minus 1}}.`],
          solution: [{ tex: R`\lambda=3,\ 1`, say: 'lambda equals 3 or 1', why: 'Eigenvectors (1, 1) and (1, −1).' }],
          solutionFinal: '3',
          truth: 'Max(*Matrix([[2, 1], [1, 2]]).eigenvals().keys())',
        },
        {
          id: 'yt-tri',
          prompt: R`What is the smaller eigenvalue of {{\begin{pmatrix}3&5\\0&-1\end{pmatrix}|3, 5; 0, minus 1}}?`,
          answer: { kind: 'numeric', value: -1, absTol: 1e-9 },
          hints: ['The matrix is triangular.', 'Eigenvalues of a triangular matrix are its diagonal entries.', '3 and −1.'],
          solution: [{ tex: R`\det(A-\lambda I)=(3-\lambda)(-1-\lambda)`, say: 'the characteristic polynomial is 3 minus lambda times minus 1 minus lambda', why: 'Roots 3 and −1.' }],
          solutionFinal: '-1',
          truth: 'Min(*Matrix([[3, 5], [0, -1]]).eigenvals().keys())',
        },
        {
          id: 'yt-det',
          prompt: 'A 2 × 2 matrix has eigenvalues 2 and 5. What is its determinant?',
          answer: { kind: 'numeric', value: 10, absTol: 1e-9 },
          hints: ['The determinant is the product of the eigenvalues.', 'Area scales by 2 along one eigen-direction and 5 along the other.', '2 × 5.'],
          solution: [{ tex: R`\det A=\lambda_1\lambda_2=10`, say: 'det A equals 10', why: 'Product of eigenvalues.' }],
          solutionFinal: '10',
          truth: '2 * 5',
        },
        {
          id: 'yt-power',
          prompt: R`{{\mathbf v=(2,2)|v equals 2, 2}} is an eigenvector of {{A|A}} with eigenvalue 0.5. What is the first component of {{A^{10}\mathbf v|A to the 10 times v}}?`,
          answer: { kind: 'numeric', value: 2 / 1024, relTol: 1e-9 },
          hints: ['Each multiplication by A halves v.', R`{{A^{10}\mathbf v=0.5^{10}\mathbf v|A to the 10 v equals 0.5 to the 10 v}}.`, R`{{2/1024|2 over 1024}}.`],
          solution: [{ tex: R`0.5^{10}\cdot2=\frac{2}{1024}\approx0.00195`, say: '0.5 to the 10 times 2, which is 2 over 1024, about 0.00195', why: 'No matrix multiplication needed.' }],
          solutionFinal: '1/512',
          truth: 'Rational(1, 2)**10 * 2',
        },
        {
          id: 'yt-complex',
          prompt: R`Which matrix has no real eigenvalues?`,
          answer: { kind: 'mc', options: ['[[2, 0], [0, 3]]', '[[1, 1], [0, 1]]', '[[0, −1], [1, 0]]', '[[0, 1], [1, 0]]'], correct: 2 },
          hints: ['Which one turns every vector?', 'Check λ² − (tr)λ + det for a negative discriminant.', 'For [[0, −1], [1, 0]]: λ² + 1 = 0.'],
          solution: [{ tex: R`\lambda^2+1=0\Rightarrow\lambda=\pm i`, say: 'lambda squared plus 1 equals 0, so lambda is plus or minus i', why: 'A 90° rotation.' }],
          solutionFinal: '2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-power',
        title: 'Power iteration',
        prompt: 'Write `power_iteration(A, x0, tol=1e-10, maxit=10000)` for a NumPy matrix A. Repeat x ← Ax / |Ax|; estimate λ by the Rayleigh quotient xᵀAx. Stop when λ changes by less than tol·|λ|. Return (λ, x) with x of unit length. Raise RuntimeError if it does not converge.',
        starter: 'import numpy as np\n\ndef power_iteration(A, x0, tol=1e-10, maxit=10000):\n    x = np.asarray(x0, float)\n    for _ in range(10):\n        x = A @ x\n    return x[0], x\n',
        solution:
          'import numpy as np\n\ndef power_iteration(A, x0, tol=1e-10, maxit=10000):\n    A = np.asarray(A, float)\n    x = np.asarray(x0, float)\n    x = x / np.linalg.norm(x)\n    lam = x @ A @ x\n    for _ in range(maxit):\n        y = A @ x\n        x = y / np.linalg.norm(y)\n        new = x @ A @ x\n        if abs(new - lam) < tol * abs(new):\n            return new, x\n        lam = new\n    raise RuntimeError("no convergence")\n',
        tests: [
          'import numpy as np',
          'def test_2x2():',
          '    lam, v = power_iteration(np.array([[2.0, 1], [1, 1.5]]), [1, -0.8])',
          '    assert abs(lam - (3.5 + np.sqrt(4.25)) / 2) < 1e-8',
          '    assert abs(np.linalg.norm(v) - 1) < 1e-12',
          'def test_eigvec():',
          '    A = np.array([[4.0, 1], [2, 3]])',
          '    lam, v = power_iteration(A, [1, 0])',
          '    assert abs(lam - 5) < 1e-8 and np.allclose(A @ v, lam * v, atol=1e-6)',
          'def test_3x3():',
          '    A = np.diag([1.0, 3.0, 10.0]) + 0.1',
          '    lam, v = power_iteration(A, [1, 1, 1])',
          '    assert abs(lam - np.linalg.eigvalsh(A).max()) < 1e-8',
        ].join('\n'),
        hints: ['Normalise x at every step to avoid overflow.', 'The Rayleigh quotient x·(Ax) is the eigenvalue estimate for a unit x.', 'Compare successive estimates relative to their size.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: compute eigenpairs with NumPy and check the first one.',
      template: 'import numpy as np\nA = np.array([[4.0, 1.0], [2.0, 3.0]])\nvals, vecs = np.linalg.⟦fn⟧(A)\nv = vecs[:, ⟦col⟧]\nok = np.allclose(A @ v, vals[0] * v)\n',
      blanks: [
        { id: 'fn', answers: ['eig'], check: 'exact', width: 4, hint: 'General (not necessarily symmetric) eigenvalue routine.' },
        { id: 'col', answers: ['0'], check: 'exact', width: 3, hint: 'The eigenvector for vals[0] is the first column.' },
      ],
      tests: ['def test_ok():', '    assert ok', '    assert sorted(np.round(vals.real, 8)) == [2.0, 5.0]'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Structural dynamics', title: 'Vibration modes', text: 'Natural frequencies and mode shapes of structures are eigenpairs of the stiffness and mass matrices.' },
        { field: 'Web search', title: 'PageRank', text: 'The ranking is the dominant eigenvector of a link matrix, computed by power iteration.' },
        { field: 'Numerical methods', title: 'Stability', text: 'A time-stepping scheme is stable if the eigenvalues of its update matrix stay within the unit circle.' },
        { field: 'Quantum physics', title: 'Energy levels', text: 'Allowed energies are the eigenvalues of the Hamiltonian; states are its eigenvectors.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-charpoly',
          title: 'Characteristic polynomial (2 × 2)',
          difficulty: 'easy',
          prompt: 'Write `char_poly(A)` for a 2 × 2 matrix returning the coefficients (1, −trace, det) of λ² − (tr A)λ + det A.',
          starter: 'def char_poly(A):\n    return (1, 0, 0)\n',
          solution: 'def char_poly(A):\n    tr = A[0][0] + A[1][1]\n    det = A[0][0] * A[1][1] - A[0][1] * A[1][0]\n    return (1, -tr, det)\n',
          tests: ['def test_values():', '    assert char_poly([[4, 1], [2, 3]]) == (1, -7, 10)', '    assert char_poly([[0, -1], [1, 0]]) == (1, 0, 1)'].join('\n'),
          hints: ['Trace: a + d.', 'Determinant: ad − bc.', 'Return (1, −trace, det).'],
        },
        {
          id: 'pb-eig2',
          title: 'Real eigenvalues of a 2 × 2',
          difficulty: 'easy',
          prompt: 'Write `eig2(A)` returning the two real eigenvalues of a 2 × 2 matrix, largest first. Raise ValueError if they are complex.',
          starter: 'def eig2(A):\n    return (A[0][0], A[1][1])\n',
          solution: 'import math\n\ndef eig2(A):\n    tr = A[0][0] + A[1][1]\n    det = A[0][0] * A[1][1] - A[0][1] * A[1][0]\n    disc = tr * tr - 4 * det\n    if disc < 0:\n        raise ValueError("complex eigenvalues")\n    s = math.sqrt(disc)\n    return ((tr + s) / 2, (tr - s) / 2)\n',
          tests: ['def test_values():', '    assert eig2([[4, 1], [2, 3]]) == (5.0, 2.0)', '    assert eig2([[2, 1], [1, 2]]) == (3.0, 1.0)', 'def test_complex():', '    try:', '        eig2([[0, -1], [1, 0]])', '    except ValueError:', '        return', '    assert False'].join('\n'),
          hints: ['Use the quadratic formula on λ² − tλ + d.', 'Discriminant t² − 4d.', 'Negative discriminant: raise ValueError.'],
        },
        {
          id: 'pb-steady',
          title: 'Steady state of a Markov chain',
          difficulty: 'medium',
          prompt: 'Write `steady_state(P, tol=1e-12, maxit=100000)` for a Markov matrix P (NumPy array, columns sum to 1) returning the steady-state vector (entries sum to 1), by repeated multiplication from the uniform vector until the change is below tol.',
          starter: 'import numpy as np\n\ndef steady_state(P, tol=1e-12, maxit=100000):\n    n = len(P)\n    return np.ones(n) / n\n',
          solution: 'import numpy as np\n\ndef steady_state(P, tol=1e-12, maxit=100000):\n    P = np.asarray(P, float)\n    x = np.ones(len(P)) / len(P)\n    for _ in range(maxit):\n        y = P @ x\n        y = y / y.sum()\n        if np.abs(y - x).max() < tol:\n            return y\n        x = y\n    raise RuntimeError("no convergence")\n',
          tests: ['import numpy as np', 'def test_two_cities():', '    assert np.allclose(steady_state(np.array([[0.9, 0.2], [0.1, 0.8]])), [2 / 3, 1 / 3])', 'def test_three():', '    P = np.array([[0.5, 0.2, 0.3], [0.3, 0.6, 0.2], [0.2, 0.2, 0.5]])', '    s = steady_state(P)', '    assert np.allclose(P @ s, s) and abs(s.sum() - 1) < 1e-12'].join('\n'),
          hints: ['Start from the uniform vector.', 'Multiply by P; renormalise the sum to 1 to fight rounding drift.', 'Stop when successive vectors agree to tol.'],
        },
      ],
      outside: [
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 14 "Eigenvectors and eigenvalues"', why: 'The geometric picture of vectors that stay on their span.' },
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lectures 21 "Eigenvalues and eigenvectors", 22 "Diagonalization and powers of A", 23 "Differential equations and exp(At)", 24 "Markov matrices"', why: 'Eigenvalues applied to dynamics, with problem sets.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Alternate coordinate systems (bases)" → "Eigen-everything"', why: 'Worked videos computing eigenvalues and eigenvectors.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is an eigenvector, how do you find eigenvalues, and how do they decide what happens when a matrix is applied many times? Use the words "direction", "characteristic" and "dominant".',
      quiz: [
        { id: 'qz-trace', prompt: R`The eigenvalues of {{\begin{pmatrix}7&2\\3&1\end{pmatrix}|7, 2; 3, 1}} add up to…`, answer: { kind: 'numeric', value: 8, absTol: 1e-9 }, explain: 'The sum of the eigenvalues is the trace, 7 + 1.' },
        { id: 'qz-stable', prompt: 'x_{k+1} = A x_k with eigenvalues 0.9 and −0.5. In the long run x_k…', answer: { kind: 'mc', options: ['Grows', 'Decays to 0', 'Oscillates forever with fixed size', 'Settles to a non-zero vector'], correct: 1 }, explain: 'Both |λ| < 1, so every component shrinks.' },
        { id: 'qz-power', prompt: 'Power iteration converges to the eigenvector of…', answer: { kind: 'mc', options: ['The smallest eigenvalue', 'The largest |eigenvalue|', 'Eigenvalue 1', 'Any eigenvalue, at random'], correct: 1 }, explain: 'That component grows fastest relative to the others.' },
      ],
    },
  ],
};

export default topic;
