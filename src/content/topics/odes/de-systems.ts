/**
 * Differential equations 3.4 — Systems of ODEs and phase portraits.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { phaseField, rk4Sys } from '../../ode';
import { type M2, eig2, eigvec2 } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number], xLabel: 'x', yLabel: 'y' };
const BOX: [number, number] = [-3, 3];

const linF = (A: M2) => (x: number, y: number): Pt => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
function traj(A: M2, p0: Pt, T = 6, dir = 1, n = 300): Pt[] {
  return rk4Sys((_t, s) => { const [u, v] = linF(A)(s[0], s[1]); return [dir * u, dir * v]; }, 0, p0, T, n, 50).map((s) => [s[0], s[1]] as Pt);
}
const clipPath = (pts: Pt[], L = 3.3): Pt[] => {
  const out: Pt[] = [];
  for (const p of pts) {
    if (Math.abs(p[0]) > L || Math.abs(p[1]) > L) { out.push(p); break; }
    out.push(p);
  }
  return out;
};

export function classify(A: M2): string {
  const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const disc = tr * tr - 4 * det;
  if (Math.abs(det) < 1e-12) return 'degenerate (a line of equilibria)';
  if (det < 0) return 'saddle';
  if (Math.abs(tr) < 1e-12) return 'center';
  if (disc < 0) return tr < 0 ? 'stable spiral' : 'unstable spiral';
  return tr < 0 ? 'stable node' : 'unstable node';
}

function portrait(A: M2, starts: Pt[], T = 6): SceneItem[] {
  const items: SceneItem[] = [...phaseField(linF(A), BOX, BOX, 13)];
  for (const p of starts) items.push({ kind: 'polyline', points: clipPath(traj(A, p, T)), role: 'q-f', width: 2.2 }, { kind: 'point', at: p, role: 'q-f', r: 3 });
  return items;
}

// ------------------------------------------------------------------ animations

function portraitsAnim(): AnimationDef {
  const ring = (r: number, k: number): Pt[] => range(0, 2 * Math.PI * (1 - 1 / k), k).map((t) => [r * Math.cos(t), r * Math.sin(t)] as Pt);
  const cases: [M2, string][] = [
    [[[1, 2], [2, 1]], 'Saddle: eigenvalues 3 and minus 1. Trajectories come in along one eigenvector and leave along the other. Unstable.'],
    [[[-2, 1], [1, -2]], 'Stable node: eigenvalues minus 1 and minus 3, both negative. Everything flows into the origin.'],
    [[[-0.4, -2], [2, -0.4]], 'Stable spiral: complex eigenvalues minus 0.4 plus or minus 2 i. The negative real part pulls inward while the imaginary part rotates.'],
    [[[0, -1], [1.5, 0]], 'Center: purely imaginary eigenvalues. Trajectories are closed loops: undamped oscillation forever.'],
  ];
  return anim(
    'portraits',
    'Four phase portraits',
    cases.map(([A, cap]) => {
      const lam = eig2(A);
      return frame(
        scene(BOX, BOX, portrait(A, [...ring(2.8, 10), ...ring(1.2, 6)], classify(A) === 'center' ? 6 : 5), `Phase portrait of a ${classify(A)}.`, SQ),
        cap,
        { tex: R`A=\begin{pmatrix}${A[0][0]}&${A[0][1]}\\${A[1][0]}&${A[1][1]}\end{pmatrix}${lam.length ? `,\ \lambda=${lam.map((l) => fmt(l, 3)).join(',\\ ')}` : ''}`, say: `A has rows ${A[0][0]}, ${A[0][1]} and ${A[1][0]}, ${A[1][1]}: a ${classify(A)}` },
      );
    }),
  );
}

function eigenLinesAnim(): AnimationDef {
  const A: M2 = [[1, 2], [2, 1]];
  const [l1, l2] = eig2(A);
  const v1 = eigvec2(A, l1), v2 = eigvec2(A, l2);
  const L = (v: Pt, role: SceneItem['role']): SceneItem => ({ kind: 'segment', a: [-4 * v[0], -4 * v[1]], b: [4 * v[0], 4 * v[1]], role, width: 2, dash: true });
  const p0: Pt = [1, 0];
  return anim(
    'eigen-solutions',
    'Straight-line solutions along eigenvectors',
    [
      frame(scene(BOX, BOX, [...phaseField(linF(A), BOX, BOX, 13), L(v1, 'error'), L(v2, 'done')], 'Field with the two eigenvector lines dashed.', SQ), `Along an eigenvector, A x points along x itself, so the solution moves straight in or out: x equals e to the lambda t times v. Out along the red line (lambda ${fmt(l1, 3)}), in along the green line (lambda ${fmt(l2, 3)}).`),
      frame(scene(BOX, BOX, [...phaseField(linF(A), BOX, BOX, 13), L(v1, 'error'), L(v2, 'done'), { kind: 'polyline', points: clipPath(traj(A, p0, 3)), role: 'q-f', width: 3 }, { kind: 'point', at: p0, role: 'active', r: 6 }], 'A trajectory from 1, 0 bending towards the red line.', SQ),
        'Start at (1, 0) = one half (1, 1) plus one half (1, minus 1). The green part dies away like e to the minus t, the red part grows like e to the 3 t, so the trajectory bends onto the red line and leaves.',
        { tex: R`\mathbf x(t)=\tfrac12e^{3t}\begin{pmatrix}1\\1\end{pmatrix}+\tfrac12e^{-t}\begin{pmatrix}1\\-1\end{pmatrix}`, say: 'x of t equals one half e to the 3 t times 1, 1 plus one half e to the minus t times 1, minus 1' }),
    ],
  );
}

const LV = { a: 1, b: 0.5, c: 0.75, d: 0.25 }; // x' = x(a − b y), y' = y(−c + d x)
const lvF = (_t: number, s: number[]) => [s[0] * (LV.a - LV.b * s[1]), s[1] * (-LV.c + LV.d * s[0])];

function lvAnim(): AnimationDef {
  const T = 20, n = 800;
  const st = rk4Sys(lvF, 0, [6, 1], T, n);
  const ts = st.map((_, i) => (i * T) / n);
  const ks = [100, 250, 400, 800];
  return anim(
    'predator-prey',
    'Rabbits and foxes',
    ks.map((k) =>
      frame(
        scene([0, 20], [0, 9], [
          { kind: 'polyline', points: st.slice(0, k + 1).map((s, i) => [ts[i], s[0]] as Pt), role: 'q-x', width: 3 },
          { kind: 'polyline', points: st.slice(0, k + 1).map((s, i) => [ts[i], s[1]] as Pt), role: 'error', width: 3 },
          { kind: 'label', at: [17, 8.3], text: 'prey', role: 'q-x', anchor: 'middle', size: 15 },
          { kind: 'label', at: [17, 7.5], text: 'predators', role: 'error', anchor: 'middle', size: 15 },
        ], `Prey and predator numbers up to time ${fmt(ts[k], 3)}.`, { xLabel: 't', yLabel: 'population' }),
        k === 100
          ? 'Lots of rabbits (blue) and few foxes (red): rabbits multiply, and the well-fed foxes start to increase.'
          : k === 250
            ? 'Foxes peak after rabbits do: by then they have eaten the rabbits down, and begin to starve.'
            : k === 400
              ? 'With few foxes left, rabbits recover, and the cycle starts again.'
              : 'The cycle repeats with the same period and shape: the Lotka–Volterra equations have closed orbits around an equilibrium.',
      ),
    ),
  );
}

function lagReveal(): AnimationDef {
  const T = 20, n = 800;
  const st = rk4Sys(lvF, 0, [6, 1], T, n);
  const eq: Pt = [LV.c / LV.d, LV.a / LV.b];
  const ks = [0, 120, 240, 360, 520];
  return anim(
    'phase-orbit',
    'The same cycle in the phase plane',
    ks.map((k) =>
      frame(
        scene([0, 9], [0, 6], [
          ...phaseField((x, y) => [x * (LV.a - LV.b * y), y * (-LV.c + LV.d * x)], [0.2, 9], [0.2, 6], 11),
          { kind: 'polyline', points: st.slice(0, Math.max(1, k + 1)).map((s) => [s[0], s[1]] as Pt), role: 'q-f', width: 3 },
          { kind: 'point', at: [st[k][0], st[k][1]], role: 'active', r: 6 },
          { kind: 'point', at: eq, role: 'done', r: 5, label: 'equilibrium', labelDir: 'ne' },
        ], `Phase-plane orbit of prey against predators, step ${k}.`, { size: [520, 400], xLabel: 'prey x', yLabel: 'predators y' }),
        k === 0
          ? 'Plot predators against prey instead of against time. The state moves counter-clockwise.'
          : k === 520
            ? 'A closed loop around the equilibrium (3, 2). Moving counter-clockwise, the rightmost point (most prey) always comes a quarter-turn before the topmost (most predators).'
            : `Now at prey ${fmt(st[k][0], 3)}, predators ${fmt(st[k][1], 3)}.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const phaseLab: SandboxDef = {
  id: 'phase-lab',
  title: 'Phase-portrait explorer',
  intro: R`Set {{A=\begin{pmatrix}a&b\\c&d\end{pmatrix}|A equals a, b; c, d}} for {{\mathbf x'=A\mathbf x|x prime equals A x}} and drag the starting point. The readouts give the eigenvalues and the type of equilibrium at the origin.`,
  sliders: [
    { id: 'a', label: 'a', min: -3, max: 3, step: 0.1, init: -0.5, role: 'q-x' },
    { id: 'b', label: 'b', min: -3, max: 3, step: 0.1, init: -2, role: 'q-t' },
    { id: 'c', label: 'c', min: -3, max: 3, step: 0.1, init: 2, role: 'q-x' },
    { id: 'd', label: 'd', min: -3, max: 3, step: 0.1, init: -0.5, role: 'q-t' },
  ],
  points: [{ id: 'p', label: 'start', init: [2.5, 0], role: 'active', constrain: (p) => [Math.max(-3, Math.min(3, p[0])), Math.max(-3, Math.min(3, p[1]))] }],
  render: (s) => {
    const A: M2 = [[s.values.a, s.values.b], [s.values.c, s.values.d]];
    const p = s.points.p;
    const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const lam = eig2(A);
    const disc = tr * tr - 4 * det;
    const items: SceneItem[] = [...phaseField(linF(A), BOX, BOX, 13), { kind: 'polyline', points: clipPath(traj(A, p, 8, 1, 600)), role: 'q-f', width: 3 }, { kind: 'polyline', points: clipPath(traj(A, p, 3, -1, 300)), role: 'q-a', width: 1.8 }];
    lam.forEach((l, i) => { const v = eigvec2(A, l); items.push({ kind: 'segment', a: [-4 * v[0], -4 * v[1]], b: [4 * v[0], 4 * v[1]], role: i === 0 ? 'error' : 'done', width: 1.5, dash: true }); });
    const readouts: Readout[] = [
      { label: 'eigenvalues', value: lam.length ? lam.map((l) => fmt(l, 3)).join(', ') : `${fmt(tr / 2, 3)} ± ${fmt(Math.sqrt(-disc) / 2, 3)}i`, role: 'done' },
      { label: 'trace, det', value: `${fmt(tr, 3)}, ${fmt(det, 3)}`, role: 'muted' },
      { label: 'type', value: classify(A), role: classify(A).startsWith('stable') ? 'result' : 'error' },
    ];
    return { scene: scene(BOX, BOX, items, `Phase portrait of a ${classify(A)} with a trajectory from (${fmt(p[0], 3)}, ${fmt(p[1], 3)}).`, SQ), readouts };
  },
  tryThis: [
    'Make the trace exactly 0 with det > 0. What do the trajectories look like?',
    'Find a matrix with det < 0. Every such system is a saddle: why does a negative determinant force eigenvalues of opposite sign?',
    'Start a trajectory exactly on a dashed eigenvector line. Does it stay on the line?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 9], [0, 6], [
  ...phaseField((x, y) => [x * (LV.a - LV.b * y), y * (-LV.c + LV.d * x)], [0.2, 9], [0.2, 6], 11),
  ...[[6, 1], [4.5, 1.4], [3.6, 1.8]].map((p, i) => ({ kind: 'polyline' as const, points: rk4Sys(lvF, 0, p, 12, 500).map((s) => [s[0], s[1]] as Pt), role: (i === 0 ? 'q-f' : 'q-a') as SceneItem['role'], width: 2.5 })),
  { kind: 'label', at: [6.5, 5.4], text: 'rabbits vs foxes: endless loops', role: 'active', anchor: 'middle', hand: true, size: 19 },
], 'Closed loops of predator against prey numbers.', { size: [520, 400], xLabel: 'rabbits', yLabel: 'foxes' });

const topic: Topic = {
  id: 'de-systems',
  course: 'odes',
  number: '3.4',
  title: 'Systems of ODEs and phase portraits',
  blurb: 'Linear systems via eigenvalues; predator–prey.',
  icon: '⟲',
  prereqs: ['de-second', 'la-eigen'],
  glossary: [
    { id: 'phase-plane', term: 'Phase plane', def: 'The plane of the two state variables (x, y). Time is not drawn; each solution is a curve traced as time runs.' },
    { id: 'trajectory', term: 'Trajectory', def: 'The path of one solution through the phase plane. For autonomous systems, trajectories never cross.' },
    { id: 'phase-portrait', term: 'Phase portrait', def: 'A picture of many trajectories and the direction arrows: the whole qualitative behaviour of a 2D system at a glance.' },
    { id: 'saddle-equilibrium', term: 'Saddle (equilibrium)', def: 'An equilibrium with eigenvalues of opposite signs: approached along one direction, left along another. Always unstable.' },
    { id: 'node', term: 'Node', def: 'An equilibrium with two real eigenvalues of the same sign: everything flows straight in (stable) or out (unstable).' },
    { id: 'spiral-equilibrium', term: 'Spiral (focus)', def: 'An equilibrium with complex eigenvalues: trajectories rotate while moving in (negative real part) or out (positive).' },
    { id: 'center-equilibrium', term: 'Center', def: 'An equilibrium with purely imaginary eigenvalues: closed orbits around it, like an undamped oscillator.' },
    { id: 'lotka-volterra', term: 'Lotka–Volterra equations', def: 'The classic predator–prey model {{x\'=x(a-by),\\ y\'=y(-c+dx)|x prime equals x times a minus b y; y prime equals y times minus c plus d x}}, with cycles of boom and bust.' },
    { id: 'matrix-exponential', term: 'Matrix exponential', def: '{{e^{At}|e to the A t}}: the matrix that carries any starting state forward by time t for {{\\mathbf x\'=A\\mathbf x|x prime equals A x}}.' },
    { id: 'stiffness', term: 'Stiffness', def: 'A system with very different time scales (eigenvalues like −1 and −1000). Explicit solvers need tiny steps for stability; implicit solvers don’t.' },
  ],
  formulas: [
    { name: 'Linear system', tex: R`\mathbf x'=A\mathbf x,\quad\mathbf x(0)=\mathbf x_0`, say: 'x prime equals A x, with x of 0 equal to x 0' },
    { name: 'Eigen-solution', tex: R`A\mathbf v=\lambda\mathbf v\ \Rightarrow\ \mathbf x=e^{\lambda t}\mathbf v`, say: 'if A v equals lambda v, then x equals e to the lambda t v is a solution' },
    { name: 'General solution', tex: R`\mathbf x(t)=c_1e^{\lambda_1t}\mathbf v_1+c_2e^{\lambda_2t}\mathbf v_2=e^{At}\mathbf x_0`, say: 'x of t equals c 1 e to the lambda 1 t v 1 plus c 2 e to the lambda 2 t v 2, which equals e to the A t x 0' },
    { name: 'Trace–determinant', tex: R`\det<0:\ \text{saddle};\quad\operatorname{tr}<0,\det>0:\ \text{stable};\quad\operatorname{tr}^2<4\det:\ \text{spiral}`, say: 'negative determinant: saddle; negative trace and positive determinant: stable; trace squared less than 4 det: spiral' },
    { name: 'Lotka–Volterra', tex: R`x'=x(a-by),\quad y'=y(-c+dx),\quad(x^*,y^*)=\Big(\frac cd,\frac ab\Big)`, say: 'x prime equals x times a minus b y, y prime equals y times minus c plus d x, with equilibrium c over d, a over b' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Rabbits multiply; foxes eat rabbits and starve without them. Plotting foxes against rabbits over the years, what shape appears?',
      scene: hookScene,
      teaser: R`Closed loops: the populations cycle forever around a balance point. Two interacting quantities make a system of ODEs, and the plane of their values, the [[phase-plane|phase plane]], shows every possible future at once. For linear systems the eigenvalues of a matrix (2.7) decide everything: spiral, saddle, node or cycle.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: linear systems',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Real models have several interacting quantities: positions and velocities, species, chemicals, voltages. Their rates depend on each other, giving a system of ODEs.' },
            { type: 'p', text: 'This needs oscillators (3.3) and eigenvalues (2.7). It leads to nonlinear dynamics and chaos (3.5), and to stability and stiffness of numerical solvers (6.11).' },
            { type: 'note', kind: 'compsci', text: 'Every simulation code advances a state vector x by x′ = F(x). Near a steady state F is approximately linear, so this topic is the local picture of every simulation.' },
          ],
        },
        {
          id: 'systems',
          title: 'Systems and the phase plane',
          blocks: [
            { type: 'p', text: R`A linear system {{\mathbf x'=A\mathbf x|x prime equals A x}}, written out for two variables: {{x'=ax+by|x prime equals a x plus b y}}, {{y'=cx+dy|y prime equals c x plus d y}}. A second-order equation is a special case: {{x''=-x|x double prime equals minus x}} becomes {{x'=v,\ v'=-x|x prime equals v, v prime equals minus x}}.` },
            { type: 'p', text: R`Draw the state {{(x,y)|x, y}} as a point. The vector {{A\mathbf x|A x}} is its velocity, so the system is a vector field (1.11), and each solution is a [[trajectory]] following the arrows. Many trajectories together make a [[phase-portrait|phase portrait]].` },
          ],
        },
        {
          id: 'eigen',
          title: 'Eigenvectors give straight-line solutions',
          blocks: [
            { type: 'p', text: R`If {{A\mathbf v=\lambda\mathbf v|A v equals lambda v}}, then {{\mathbf x=e^{\lambda t}\mathbf v|x equals e to the lambda t v}} solves the system: it moves straight along {{\mathbf v|v}}, growing if {{\lambda>0|lambda positive}}, shrinking if {{\lambda<0|lambda negative}}. With two independent eigenvectors every solution is a mix:` },
            { type: 'eq', eq: { tex: R`\mathbf x(t)=c_1e^{\lambda_1t}\mathbf v_1+c_2e^{\lambda_2t}\mathbf v_2`, say: 'x of t equals c 1 e to the lambda 1 t v 1 plus c 2 e to the lambda 2 t v 2', label: 'general solution' } },
            { type: 'p', text: 'The constants come from the initial state, written in the eigenvector basis. Diagonalisation (2.7) has turned two coupled equations into two independent ones.' },
          ],
        },
        {
          id: 'types',
          title: 'The zoo of equilibria',
          blocks: [
            {
              type: 'list',
              items: [
                R`Real eigenvalues of opposite signs: a [[saddle-equilibrium|saddle]].`,
                R`Real, both negative: a stable [[node]]; both positive: an unstable node.`,
                R`Complex {{\alpha\pm i\beta|alpha plus or minus i beta}}: a [[spiral-equilibrium|spiral]], stable if {{\alpha<0|alpha negative}}.`,
                R`Purely imaginary {{\pm i\beta|plus or minus i beta}}: a [[center-equilibrium|center]] with closed orbits.`,
              ],
            },
            { type: 'p', text: 'Complex eigenvalues mean rotation: the real part sets growth or decay, the imaginary part the angular speed. That is the damped oscillator of 3.3 seen in the (x, v) plane.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: four phase portraits, straight-line eigen-solutions, and predator–prey cycles over time.', anims: [portraitsAnim(), eigenLinesAnim(), lvAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-type', prompt: 'Eigenvalues −2 and −5. The origin is a…', answer: { kind: 'mc', options: ['Saddle', 'Stable node', 'Unstable node', 'Center'], correct: 1 }, explain: 'Both real and negative.' },
        { id: 'rc-spiral', prompt: 'Eigenvalues 0.3 ± 2i. The origin is a…', answer: { kind: 'mc', options: ['Stable spiral', 'Unstable spiral', 'Center', 'Saddle'], correct: 1 }, explain: 'Positive real part: spiralling outward.' },
        { id: 'rc-sys', prompt: R`Writing {{x''+3x'+2x=0|x double prime plus 3 x prime plus 2 x equals 0}} as a system with {{v=x'|v equals x prime}}, what is the bottom-left entry of A in {{(x,v)'=A(x,v)|x, v prime equals A times x, v}}?`, answer: { kind: 'numeric', value: -2, absTol: 1e-9 }, explain: 'v′ = −2x − 3v, so A = [[0, 1], [−2, −3]].' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: classification and nonlinear models',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'trdet',
          title: 'The trace–determinant map',
          blocks: [
            { type: 'p', text: R`For a 2 × 2 matrix the eigenvalues solve {{\lambda^2-\tau\lambda+\Delta=0|lambda squared minus tau lambda plus delta equals 0}}, with trace {{\tau|tau}} and determinant {{\Delta|delta}}. So two numbers decide the type, without computing eigenvalues:` },
            {
              type: 'list',
              items: [
                R`{{\Delta<0|delta negative}}: saddle.`,
                R`{{\Delta>0|delta positive}} and {{\tau<0|tau negative}}: stable; {{\tau>0|tau positive}}: unstable; {{\tau=0|tau zero}}: center.`,
                R`Spiral if {{\tau^2<4\Delta|tau squared less than 4 delta}}, node if {{\tau^2>4\Delta|tau squared greater than 4 delta}}.`,
              ],
            },
          ],
        },
        {
          id: 'expm',
          title: 'The matrix exponential',
          blocks: [
            { type: 'p', text: R`For one equation {{x'=ax|x prime equals a x}}, {{x=e^{at}x_0|x equals e to the a t x 0}}. For systems the same holds with the [[matrix-exponential|matrix exponential]]: {{\mathbf x(t)=e^{At}\mathbf x_0|x of t equals e to the A t x 0}}, where {{e^{At}=I+At+\frac{(At)^2}{2!}+\dots=Ve^{\Lambda t}V^{-1}|e to the A t equals I plus A t plus A t squared over 2 factorial and so on, which equals V e to the Lambda t V inverse}}. It works even when A is not diagonalisable.` },
          ],
        },
        {
          id: 'lv',
          title: 'Predators and prey',
          blocks: [
            { type: 'p', text: R`The [[lotka-volterra|Lotka–Volterra]] model: prey x grow at rate a and are eaten at rate {{bxy|b x y}}; predators y die at rate c and grow at rate {{dxy|d x y}}:` },
            { type: 'eq', eq: { tex: R`x'=x(a-by),\qquad y'=y(-c+dx)`, say: 'x prime equals x times a minus b y; y prime equals y times minus c plus d x', label: 'Lotka–Volterra' } },
            { type: 'p', text: R`It is nonlinear (products xy). Its interior equilibrium is {{(c/d,\ a/b)|c over d, a over b}}. Near it, the linearised system (using the Jacobian, 3.5) has purely imaginary eigenvalues {{\pm i\sqrt{ac}|plus or minus i root a c}}: a center, so the cycles have period about {{2\pi/\sqrt{ac}|2 pi over root a c}} for small loops.` },
          ],
        },
        {
          id: 'beyond',
          title: 'More than two variables',
          blocks: [
            { type: 'p', text: 'In n dimensions the same rule holds: the solution is a sum of e^{λt} terms over the n eigenvalues, and the origin is stable exactly when every eigenvalue has negative real part. Pictures stop at 3D, but the algebra doesn’t.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: phaseLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'In the rabbit–fox cycle, when does the fox population peak?',
      answer: { kind: 'mc', options: ['At the same time as the rabbits', 'Some time after the rabbits peak', 'Before the rabbits peak', 'Foxes never peak'], correct: 1 },
      reveal: lagReveal(),
      explain: R`Foxes increase whenever rabbits are above {{c/d|c over d}}, so they keep growing after the rabbit peak, until rabbits drop below that level. In the phase plane the orbit runs counter-clockwise: most-prey (rightmost point) comes about a quarter-cycle before most-predators (topmost point). Fur-trapping records of lynx and hares show the same lag.`,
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
          title: 'Stability of the solver, and stiffness',
          blocks: [
            { type: 'p', text: R`Explicit Euler on {{\mathbf x'=A\mathbf x|x prime equals A x}} multiplies by {{I+hA|I plus h A}} each step, so it is stable only if {{|1+h\lambda|\le1|the size of 1 plus h lambda is at most 1}} for every eigenvalue. For {{\lambda=-1000|lambda equals minus 1000}} that forces {{h<0.002|h less than 0.002}}, even if that component died out long ago.` },
            { type: 'p', text: R`Eigenvalues spread over many scales (say {{-1|minus 1}} and {{-1000|minus 1000}}) make a system [[stiffness|stiff]]. Implicit methods (BDF, Radau) remain stable with large steps; in SciPy use method='BDF' or 'Radau'. Chemical kinetics and circuit models are typically stiff.` },
            { type: 'note', kind: 'compsci', text: 'For linear constant-coefficient systems you can skip time stepping entirely: scipy.linalg.expm(A t) @ x0 gives the exact state at any time.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import linalg\nfrom scipy.integrate import solve_ivp\n\nA = np.array([[1.0, 2], [2, 1]])\nx0 = np.array([1.0, 0])\nprint(linalg.expm(A * 1.0) @ x0)            # [10.226  9.858]\nprint(0.5*np.exp(3)*np.array([1, 1]) + 0.5*np.exp(-1)*np.array([1, -1]))\n\nlv = lambda t, s: [s[0]*(1 - 0.5*s[1]), s[1]*(-0.75 + 0.25*s[0])]\nsol = solve_ivp(lv, (0, 6), [6, 1], max_step=0.01)   # about one cycle\ni_prey, i_pred = np.argmax(sol.y[0]), np.argmax(sol.y[1])\nprint(sol.t[i_prey], sol.t[i_pred])        # 0.72 1.94: predators peak later\n\nstiff = np.array([[-1.0, 0], [0, -1000]])\nprint(solve_ivp(lambda t, x: stiff @ x, (0, 10), [1, 1], method='BDF').t.size)   # under 100 steps", say: 'expm of A times x 0 gives 10.226, 9.858, matching the eigenvector formula. solve i v p on the predator-prey model shows the predator peak comes later than the prey peak. For a stiff system, the BDF method needs only a few steps.' },
            { type: 'note', kind: 'python', text: 'np.linalg.eig gives eigenvalues and eigenvectors for building the solution by hand; scipy.linalg.expm gives e^{At} directly.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Deciding stability from the matrix entries instead of the eigenvalues.',
                'Calling a center stable in the strong sense: orbits neither grow nor decay, and tiny perturbations (or numerical errors) can change that.',
                'Forgetting that the linearised picture only holds near the equilibrium.',
                'Running an explicit solver on a stiff system and waiting forever.',
                'Plotting only time series and missing the structure visible in the phase plane.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Control engineers place eigenvalues (poles) of a feedback system in the left half-plane to make it stable and well damped.' },
            { type: 'p', text: 'Ecologists and epidemiologists fit predator–prey and SIR systems to data and study their equilibria and cycles.' },
            { type: 'p', text: 'Combustion and atmospheric-chemistry codes handle hundreds of stiff reaction equations with implicit solvers.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{\mathbf x'=A\mathbf x|x prime equals A x}}: solutions are mixes of {{e^{\lambda t}\mathbf v|e to the lambda t v}}; {{\mathbf x=e^{At}\mathbf x_0|x equals e to the A t x 0}}.`,
                'Eigenvalues classify the equilibrium: saddle, node, spiral, center.',
                'Trace and determinant decide the type for 2 × 2 systems.',
                'Lotka–Volterra cycles around (c/d, a/b) with predators lagging prey.',
                'Widely separated eigenvalues mean stiffness: use implicit solvers.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve {{\mathbf x'=\begin{pmatrix}1&2\\2&1\end{pmatrix}\mathbf x|x prime equals 1, 2; 2, 1 times x}} with {{\mathbf x(0)=(1,0)|x of 0 equals 1, 0}}.`,
      lines: [
        { tex: R`\lambda=3:\ \mathbf v_1=(1,1);\qquad\lambda=-1:\ \mathbf v_2=(1,-1)`, say: 'lambda 3 with v 1 equal to 1, 1; lambda minus 1 with v 2 equal to 1, minus 1', why: 'Trace 2, determinant −3: eigenvalues 3 and −1. Opposite signs: a saddle.' },
        { tex: R`(1,0)=\tfrac12(1,1)+\tfrac12(1,-1)`, say: '1, 0 equals one half of 1, 1 plus one half of 1, minus 1', why: 'Write the start in the eigenvector basis: c₁ = c₂ = 1/2.' },
        { tex: R`\mathbf x(t)=\tfrac12e^{3t}(1,1)+\tfrac12e^{-t}(1,-1)`, say: 'x of t equals one half e to the 3 t times 1, 1 plus one half e to the minus t times 1, minus 1', why: 'Each part evolves with its own eigenvalue.' },
        { tex: R`x_1(1)=\tfrac12(e^3+e^{-1})\approx10.23`, say: 'the first component at t equals 1 is one half of e cubed plus e to the minus 1, about 10.23', why: 'Matches expm(A)·x₀.' },
      ],
      takeaway: 'Eigenvalues and eigenvectors, then decompose the initial state; each component evolves as e^{λt}.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-trdet',
          prompt: R`A 2 × 2 system has trace {{-3|minus 3}} and determinant 2. What type is the origin?`,
          answer: { kind: 'mc', options: ['Saddle', 'Stable node', 'Stable spiral', 'Center'], correct: 1 },
          hints: ['det > 0 and trace < 0: stable.', R`{{\tau^2-4\Delta=9-8=1>0|tau squared minus 4 delta equals 1, positive}}.`, 'Real eigenvalues: −1 and −2.'],
          solution: [{ tex: R`\lambda^2+3\lambda+2=0\Rightarrow\lambda=-1,-2`, say: 'eigenvalues minus 1 and minus 2', why: 'Both real and negative: stable node.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-period',
          prompt: R`{{\mathbf x'=\begin{pmatrix}0&1\\-4&0\end{pmatrix}\mathbf x|x prime equals 0, 1; minus 4, 0 times x}}. What is the period of its closed orbits?`,
          answer: { kind: 'numeric', value: Math.PI, relTol: 1e-6 },
          hints: ['Trace 0, determinant 4.', R`{{\lambda=\pm2i|lambda equals plus or minus 2 i}}.`, R`Period {{2\pi/2|2 pi over 2}}.`],
          solution: [{ tex: R`\lambda=\pm2i\Rightarrow T=\frac{2\pi}{2}=\pi`, say: 'lambda plus or minus 2 i, so the period is pi', why: 'It is x″ = −4x in disguise.' }],
          solutionFinal: 'pi',
          truth: '2*pi/2',
        },
        {
          id: 'yt-lv',
          prompt: R`For {{x'=x(2-y)|x prime equals x times 2 minus y}}, {{y'=y(-1+0.5x)|y prime equals y times minus 1 plus 0.5 x}}, what is the prey value at the interior equilibrium?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Set y′ = 0 with y ≠ 0.', '−1 + 0.5x = 0.', 'x = 2.'],
          solution: [{ tex: R`x^*=\frac cd=\frac{1}{0.5}=2,\quad y^*=\frac ab=2`, say: 'x star equals 2 and y star equals 2', why: 'Both brackets vanish.' }],
          solutionFinal: '2',
          truth: '1 / Rational(1, 2)',
        },
        {
          id: 'yt-saddle',
          prompt: R`What type of equilibrium does {{\begin{pmatrix}1&2\\3&1\end{pmatrix}|1, 2; 3, 1}} give?`,
          answer: { kind: 'mc', options: ['Stable node', 'Unstable node', 'Saddle', 'Unstable spiral'], correct: 2 },
          hints: ['Compute the determinant.', '1 − 6 = −5.', 'Negative determinant means eigenvalues of opposite signs.'],
          solution: [{ tex: R`\Delta=1-6=-5<0`, say: 'the determinant is minus 5', why: 'Saddle.' }],
          solutionFinal: '2',
        },
        {
          id: 'yt-value',
          prompt: R`From the worked example, what is the second component {{x_2(1)|x 2 of 1}}?`,
          answer: { kind: 'numeric', value: 0.5 * (Math.exp(3) - Math.exp(-1)), relTol: 1e-6 },
          hints: [R`{{\mathbf x=\tfrac12e^{3t}(1,1)+\tfrac12e^{-t}(1,-1)|x equals one half e to the 3 t times 1, 1 plus one half e to the minus t times 1, minus 1}}.`, 'Second components: +1 and −1.', R`{{\tfrac12(e^3-e^{-1})|one half of e cubed minus e to the minus 1}}.`],
          solution: [{ tex: R`x_2(1)=\tfrac12(e^3-e^{-1})\approx9.858`, say: 'about 9.858', why: 'Matches the expm output.' }],
          solutionFinal: '(exp(3) - exp(-1))/2',
          truth: '(exp(3) - exp(-1))/2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-classify',
        title: 'Classify an equilibrium',
        prompt: 'Write `classify(A)` for a 2 × 2 matrix (list of rows) returning one of "saddle", "stable node", "unstable node", "stable spiral", "unstable spiral", "center", using the trace and determinant (det ≠ 0). Treat τ² = 4Δ as a node.',
        starter: 'def classify(A):\n    return "saddle"\n',
        solution:
          'def classify(A):\n    tr = A[0][0] + A[1][1]\n    det = A[0][0] * A[1][1] - A[0][1] * A[1][0]\n    if det < 0:\n        return "saddle"\n    if tr == 0:\n        return "center"\n    kind = "spiral" if tr * tr < 4 * det else "node"\n    return ("stable " if tr < 0 else "unstable ") + kind\n',
        tests: [
          'def test_cases():',
          '    assert classify([[1, 2], [2, 1]]) == "saddle"',
          '    assert classify([[-2, 1], [1, -2]]) == "stable node"',
          '    assert classify([[-0.4, -2], [2, -0.4]]) == "stable spiral"',
          '    assert classify([[0.3, -2], [2, 0.3]]) == "unstable spiral"',
          '    assert classify([[0, -1], [1.5, 0]]) == "center"',
          '    assert classify([[2, 0], [0, 3]]) == "unstable node"',
        ].join('\n'),
        hints: ['Compute trace and determinant.', 'Negative determinant: saddle. Zero trace: center.', 'Otherwise spiral if τ² < 4Δ, and the sign of τ decides stability.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: jump straight to the state at time t with the matrix exponential.',
      template: 'import numpy as np\nfrom scipy import linalg\nA = np.array([[1.0, 2.0], [2.0, 1.0]])\nx0 = np.array([1.0, 0.0])\nx1 = linalg.⟦fn⟧(A * 1.0) ⟦op⟧ x0\n',
      blanks: [
        { id: 'fn', answers: ['expm'], check: 'exact', width: 5, hint: 'SciPy’s matrix exponential.' },
        { id: 'op', answers: ['@'], check: 'exact', width: 2, hint: 'Matrix times vector.' },
      ],
      tests: ['def test_state():', '    assert np.allclose(x1, [0.5 * (np.e**3 + np.e**-1), 0.5 * (np.e**3 - np.e**-1)])'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Control engineering', title: 'Pole placement', text: 'Feedback gains are chosen so the closed-loop eigenvalues are stable and well damped.' },
        { field: 'Ecology', title: 'Population cycles', text: 'Predator–prey and competition models explain boom-and-bust cycles in fisheries and fur records.' },
        { field: 'Chemistry', title: 'Stiff kinetics', text: 'Reaction networks with fast and slow reactions are solved with implicit stiff solvers.' },
        { field: 'Neuroscience', title: 'Firing models', text: 'Two-variable neuron models are analysed in the phase plane to understand spiking.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-tosys',
          title: 'Second order to a system',
          difficulty: 'easy',
          prompt: 'Write `companion(a, b, c)` returning the 2 × 2 matrix A (list of rows) for a x″ + b x′ + c x = 0 written as (x, v)′ = A (x, v) with v = x′.',
          starter: 'def companion(a, b, c):\n    return [[a, b], [c, 0]]\n',
          solution: 'def companion(a, b, c):\n    return [[0, 1], [-c / a, -b / a]]\n',
          tests: ['def test_values():', '    assert companion(1, 3, 2) == [[0, 1], [-2.0, -3.0]]', '    assert companion(2, 0, 8) == [[0, 1], [-4.0, 0.0]]'].join('\n'),
          hints: ['x′ = v.', 'v′ = x″ = −(b v + c x)/a.', 'Row 2 is [−c/a, −b/a].'],
        },
        {
          id: 'pb-lveq',
          title: 'Predator–prey equilibrium',
          difficulty: 'easy',
          prompt: 'Write `lv_equilibrium(a, b, c, d)` returning the interior equilibrium (x*, y*) of x′ = x(a − b y), y′ = y(−c + d x).',
          starter: 'def lv_equilibrium(a, b, c, d):\n    return (0, 0)\n',
          solution: 'def lv_equilibrium(a, b, c, d):\n    return (c / d, a / b)\n',
          tests: ['def test_values():', '    assert lv_equilibrium(1, 0.5, 0.75, 0.25) == (3.0, 2.0)', '    assert lv_equilibrium(2, 1, 1, 0.5) == (2.0, 2.0)'].join('\n'),
          hints: ['x′ = 0 with x ≠ 0 needs a − b y = 0.', 'y′ = 0 with y ≠ 0 needs −c + d x = 0.', 'Solve each.'],
        },
        {
          id: 'pb-period',
          title: 'Measure the cycle period',
          difficulty: 'medium',
          prompt: 'Write `lv_period(a, b, c, d, x0, y0)` that integrates Lotka–Volterra with solve_ivp and returns the period: the time between two successive upward crossings of x = c/d. Use an event with direction = 1.',
          starter: 'import math\n\ndef lv_period(a, b, c, d, x0, y0):\n    return 2 * math.pi\n',
          solution:
            'from scipy.integrate import solve_ivp\n\ndef lv_period(a, b, c, d, x0, y0):\n    xs = c / d\n    ev = lambda t, s: s[0] - xs\n    ev.direction = 1\n    f = lambda t, s: [s[0] * (a - b * s[1]), s[1] * (-c + d * s[0])]\n    sol = solve_ivp(f, (0, 200), [x0, y0], events=ev, rtol=1e-10, atol=1e-12)\n    t = sol.t_events[0]\n    return t[1] - t[0]\n',
          tests: ['import math', 'def test_small_loop():', '    T = lv_period(1, 0.5, 0.75, 0.25, 3.05, 2.0)', '    assert abs(T - 2 * math.pi / math.sqrt(0.75)) < 0.02', 'def test_big_loop_longer():', '    assert lv_period(1, 0.5, 0.75, 0.25, 6, 1) > lv_period(1, 0.5, 0.75, 0.25, 3.05, 2.0)'].join('\n'),
          hints: ['The event function returns x − c/d.', 'direction = 1 keeps only upward crossings.', 'The period is the gap between the first two event times.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Systems of DE: "Phase Plane", "Real Eigenvalues", "Complex Eigenvalues", "Repeated Eigenvalues"', why: 'Worked phase portraits for each case.' },
        { source: 'MIT OpenCourseWare 18.03SC', item: 'Unit IV "First Order Systems": linear systems, matrix methods, phase portraits, and nonlinear systems', why: 'Lectures, problem sets and solutions.' },
        { source: 'Steven Strogatz, "Nonlinear Dynamics and Chaos"', item: 'Chapter 5 "Linear Systems" and chapter 6 "Phase Plane" (with their exercises)', why: 'The standard text for phase-plane analysis.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does a phase portrait show, how do eigenvalues decide the type and stability of an equilibrium, and why do predator and prey populations cycle? Use the words "trajectory", "eigenvalues" and "spiral".',
      quiz: [
        { id: 'qz-stab', prompt: 'x′ = Ax is stable exactly when every eigenvalue has…', answer: { kind: 'mc', options: ['Positive real part', 'Negative real part', 'Zero imaginary part', 'Size less than 1'], correct: 1 }, explain: 'e^{λt} decays when Re λ < 0. (Size less than 1 is the rule for discrete steps x ← Ax.)' },
        { id: 'qz-det', prompt: 'det A < 0 for a 2 × 2 system means the origin is…', answer: { kind: 'mc', options: ['A center', 'A saddle', 'A stable spiral', 'A stable node'], correct: 1 }, explain: 'Eigenvalues multiply to det, so they have opposite signs.' },
        { id: 'qz-stiff', prompt: 'Eigenvalues −1 and −10 000 make a system…', answer: { kind: 'mc', options: ['Unstable', 'Stiff', 'Oscillatory', 'Chaotic'], correct: 1 }, explain: 'Very different time scales: use an implicit solver.' },
      ],
    },
  ],
};

export default topic;
