/**
 * Differential equations 3.5 — Nonlinear dynamics.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';
import { phaseField, rk4Sys } from '../../ode';

const R = String.raw;

const lorenz = (rho: number) => (_t: number, s: number[]) => [10 * (s[1] - s[0]), s[0] * (rho - s[2]) - s[1], s[0] * s[1] - (8 / 3) * s[2]];
const L3 = (items: Item3D[], alt: string): Scene => ({ ...scene([-22, 22], [-28, 28], [], alt), view3d: { z: [0, 50], items, azimuth: -60, elevation: 18, xLabel: 'x', yLabel: 'y', zLabel: 'z' } });
const toP3 = (st: number[][]): P3[] => st.map((s) => [s[0], s[1], s[2]] as P3);

const pend = (th: number, w: number): Pt => [w, -Math.sin(th)];
const vdp = (mu: number) => (x: number, y: number): Pt => [y, mu * (1 - x * x) * y - x];

// ------------------------------------------------------------------ animations

function pendulumAnim(): AnimationDef {
  const xr: [number, number] = [-2 * Math.PI, 2 * Math.PI], yr: [number, number] = [-3, 3];
  const orbit = (th: number, w: number, T = 12): Pt[] => rk4Sys((_t, s) => pend(s[0], s[1]), 0, [th, w], T, 600).map((s) => [s[0], s[1]] as Pt).filter((p) => Math.abs(p[0]) <= 2 * Math.PI + 0.01);
  const base = phaseField(pend, xr, yr, 17);
  const swings = [0.5, 1.2, 1.8].map((w) => orbit(0, w, 8));
  const sep = [orbit(-Math.PI + 1e-4, 1e-4, 30), orbit(Math.PI - 1e-4, -1e-4, 30)];
  const whirl = [orbit(-2 * Math.PI, 2.3, 8), orbit(2 * Math.PI, -2.3, 8)];
  return anim(
    'pendulum',
    'The pendulum’s phase portrait',
    [
      frame(scene(xr, yr, [...base, ...swings.map((p) => ({ kind: 'polyline' as const, points: p, role: 'q-f' as const, width: 2.5 }))], 'Closed loops around the bottom position.', { xLabel: 'angle θ', yLabel: 'speed ω' }), 'Small pushes: the pendulum swings back and forth. In the plane of angle and angular speed, swings are closed loops around the hanging position (a center).', { tex: R`\theta''=-\sin\theta`, say: 'theta double prime equals minus sine theta' }),
      frame(scene(xr, yr, [...base, ...swings.map((p) => ({ kind: 'polyline' as const, points: p, role: 'q-f' as const, width: 2 })), ...sep.map((p) => ({ kind: 'polyline' as const, points: p, role: 'error' as const, width: 3 })), { kind: 'point', at: [Math.PI, 0], role: 'error', r: 6 }, { kind: 'point', at: [-Math.PI, 0], role: 'error', r: 6 }], 'The separatrix through the upside-down positions.', { xLabel: 'angle θ', yLabel: 'speed ω' }),
        'Push harder and it can just reach the top, balanced upside down at θ equals plus or minus pi: saddle points. The red curves through them, the separatrices, divide swinging from going over the top.'),
      frame(scene(xr, yr, [...base, ...swings.map((p) => ({ kind: 'polyline' as const, points: p, role: 'q-f' as const, width: 2 })), ...sep.map((p) => ({ kind: 'polyline' as const, points: p, role: 'error' as const, width: 2 })), ...whirl.map((p) => ({ kind: 'polyline' as const, points: p, role: 'q-a' as const, width: 2.5 }))], 'Whirling orbits above and below the separatrix.', { xLabel: 'angle θ', yLabel: 'speed ω' }),
        'Above the separatrix it whirls over the top forever (yellow waves). One nonlinear equation, three kinds of motion, all visible in one picture. Linearising near the bottom gives the oscillator of 3.3; near the top, a saddle.'),
    ],
  );
}

function limitCycleAnim(): AnimationDef {
  const mu = 1;
  const xr: [number, number] = [-4, 4], yr: [number, number] = [-4, 4];
  const run = (x0: number, y0: number, T: number) => rk4Sys((_t, s) => vdp(mu)(s[0], s[1]), 0, [x0, y0], T, 1200).map((s) => [s[0], s[1]] as Pt);
  const inside = run(0.1, 0, 25), outside = run(3.5, 3.5, 25);
  const ks = [150, 500, 1200];
  return anim(
    'limit-cycle',
    'A limit cycle attracts from inside and outside',
    ks.map((k) =>
      frame(
        scene(xr, yr, [...phaseField(vdp(mu), xr, yr, 15), { kind: 'polyline', points: inside.slice(0, k + 1), role: 'q-x', width: 2.5 }, { kind: 'polyline', points: outside.slice(0, k + 1), role: 'q-h', width: 2.5 }], 'Two trajectories of the Van der Pol oscillator.', { size: [440, 440], xLabel: 'x', yLabel: 'y' }),
        k === 150
          ? 'The Van der Pol oscillator: negative damping for small x pushes motion out, positive damping for large x pulls it in. One start near the centre (blue), one far out (pink).'
          : k === 1200
            ? 'Both end on the same closed loop: a limit cycle. Unlike the pendulum’s loops, its size is fixed by the system, not by the start. Hearts, clocks and violin strings behave like this.'
            : 'The inner trajectory spirals out, the outer one spirals in.',
        { tex: R`x''-\mu(1-x^2)x'+x=0,\ \ \mu=1`, say: 'x double prime minus mu times 1 minus x squared times x prime plus x equals 0, with mu equal to 1' },
      ),
    ),
  );
}

function lorenzAnim(): AnimationDef {
  const st = rk4Sys(lorenz(28), 0, [1, 1, 1], 30, 6000);
  const ks = [600, 1500, 3000, 6000];
  return anim(
    'lorenz',
    'The Lorenz attractor',
    ks.map((k) =>
      frame(
        L3([{ kind: 'curve', points: toP3(st.slice(0, k + 1).filter((_, i) => i % 3 === 0)), role: 'q-f', width: 1.4 }, { kind: 'point', at: st[k] as P3, role: 'active', r: 5 }], `The Lorenz trajectory up to time ${fmt((k * 30) / 6000, 3)}.`),
        k === 600
          ? 'Lorenz’s three equations, a toy model of convection, starting near (1, 1, 1). The state is pulled onto a thin, butterfly-shaped set.'
          : k === 6000
            ? 'It never repeats and never settles, yet stays on the same shape: a strange attractor. The number of loops on each wing before switching looks random, though the equations are deterministic. Drag to rotate.'
            : 'It circles one wing a few times, then flips to the other, unpredictably.',
        k === 600 ? { tex: R`x'=10(y-x),\ y'=x(28-z)-y,\ z'=xy-\tfrac83z`, say: 'x prime equals 10 times y minus x; y prime equals x times 28 minus z, minus y; z prime equals x y minus 8 thirds z' } : undefined,
      ),
    ),
  );
}

function divergeReveal(): AnimationDef {
  const T = 40, n = 8000;
  const a = rk4Sys(lorenz(28), 0, [1, 1, 1], T, n), b = rk4Sys(lorenz(28), 0, [1 + 1e-8, 1, 1], T, n);
  const dist = a.map((s, i) => Math.hypot(s[0] - b[i][0], s[1] - b[i][1], s[2] - b[i][2]));
  const pts: Pt[] = dist.map((d, i) => [(i * T) / n, Math.log10(Math.max(d, 1e-12))] as Pt).filter((_, i) => i % 20 === 0);
  const ts = [10, 20, 30, 40];
  return anim(
    'divergence',
    'Two starts a hundred-millionth apart',
    ts.map((t) => {
      const i = Math.round((t / T) * n);
      return frame(
        scene([0, 40], [-9, 2], [{ kind: 'polyline', points: pts.filter((p) => p[0] <= t), role: 'error', width: 2.5 }, { kind: 'hline', y: Math.log10(20), role: 'muted', dash: true, label: 'size of attractor' }, { kind: 'line', through: [0, -8], slope: 0.9 / Math.LN10, role: 'muted', width: 1, dash: true }], `Log of the distance between the two runs up to time ${t}.`, { logTicks: { y: true }, xLabel: 't', yLabel: 'distance' }),
        t === 40
          ? 'By t about 33 the distance has reached the size of the attractor itself: the two runs are unrelated. The dashed slope is the Lyapunov exponent, about 0.9 per time unit.'
          : `t equals ${t}: the runs are ${sayNum(dist[i], 2)} apart. On average the gap multiplies by e to the 0.9 each time unit: a straight line on this log scale.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const lorenzLab: SandboxDef = {
  id: 'lorenz-lab',
  title: 'Lorenz explorer',
  intro: R`Two Lorenz trajectories, the second started a tiny distance {{\delta|delta}} away. Change {{\rho|rho}} (the heating) and watch steady convection turn into chaos. Drag the picture to rotate.`,
  sliders: [
    { id: 'rho', label: 'ρ (rho)', min: 0.5, max: 35, step: 0.5, init: 28, role: 'q-f' },
    { id: 'logd', label: 'log₁₀ δ', min: -10, max: -1, step: 0.5, init: -6, role: 'error' },
    { id: 'T', label: 'time T', min: 2, max: 40, step: 1, init: 25, role: 'muted' },
  ],
  render: (s) => {
    const rho = s.values.rho, d = Math.pow(10, s.values.logd), T = s.values.T;
    const n = Math.round(T * 150);
    const a = rk4Sys(lorenz(rho), 0, [1, 1, 1], T, n), b = rk4Sys(lorenz(rho), 0, [1 + d, 1, 1], T, n);
    const ea = a[a.length - 1], eb = b[b.length - 1];
    const gap = Math.hypot(ea[0] - eb[0], ea[1] - eb[1], ea[2] - eb[2]);
    const eq = rho > 1 ? Math.sqrt((8 / 3) * (rho - 1)) : 0;
    const items: Item3D[] = [
      { kind: 'curve', points: toP3(a.filter((_, i) => i % 3 === 0)), role: 'q-f', width: 1.3 },
      { kind: 'curve', points: toP3(b.filter((_, i) => i % 3 === 0)), role: 'error', width: 1 },
      { kind: 'point', at: ea as P3, role: 'q-f', r: 5 },
      { kind: 'point', at: eb as P3, role: 'error', r: 5 },
    ];
    const readouts: Readout[] = [
      { label: 'gap at time T', value: gap.toExponential(2), role: 'error' },
      { label: 'growth factor', value: (gap / d).toExponential(2), role: 'muted' },
      { label: 'regime', value: rho < 1 ? 'rest at the origin' : rho < 24.74 ? 'steady convection (stable fixed points)' : 'chaotic (strange attractor)', role: rho < 24.74 ? 'done' : 'error' },
      { label: 'convection fixed points', value: rho > 1 ? `(±${fmt(eq, 3)}, ±${fmt(eq, 3)}, ${fmt(rho - 1, 3)})` : 'none', role: 'muted' },
    ];
    return { scene: L3(items, `Two Lorenz trajectories with rho ${rho} up to time ${T}.`), readouts };
  },
  tryThis: [
    'ρ = 10: both runs spiral into the same fixed point and the gap shrinks. Not chaotic.',
    'ρ = 28: make δ = 10⁻¹⁰. How long (T) until the two runs visibly separate?',
    'Each factor of 10 smaller in δ buys only about 2.5 more time units of prediction. Check it.',
  ],
};

// ------------------------------------------------------------------ topic

const hookA = rk4Sys(lorenz(28), 0, [1, 1, 1], 30, 6000), hookB = rk4Sys(lorenz(28), 0, [1.000001, 1, 1], 30, 6000);
const hookScene = L3([
  { kind: 'curve', points: toP3(hookA.filter((_, i) => i % 4 === 0)), role: 'q-f', width: 1.2 },
  { kind: 'curve', points: toP3(hookB.slice(4500).filter((_, i) => i % 4 === 0)), role: 'error', width: 1.2 },
], 'The Lorenz butterfly, with a second trajectory that started a millionth away now on a different wing.');

const topic: Topic = {
  id: 'de-nonlinear',
  course: 'odes',
  number: '3.5',
  title: 'Nonlinear dynamics',
  blurb: 'Fixed points, limit cycles, bifurcations, Lorenz chaos.',
  icon: '🦋',
  prereqs: ['de-systems'],
  glossary: [
    { id: 'fixed-point', term: 'Fixed point', def: 'A state where all rates vanish, {{F(\\mathbf x^*)=\\mathbf0|F of x star equals 0}}: an equilibrium of a (possibly nonlinear) system.' },
    { id: 'linearisation', term: 'Linearisation', def: 'Replacing a nonlinear system near a fixed point by {{\\mathbf u\'=J\\mathbf u|u prime equals J u}}, with J the Jacobian there. It predicts the local behaviour when no eigenvalue has zero real part.' },
    { id: 'jacobian-matrix', term: 'Jacobian matrix', def: 'The matrix of partial derivatives {{J_{ij}=\\partial F_i/\\partial x_j|J i j equals partial F i partial x j}}: the best linear approximation of a vector function.' },
    { id: 'separatrix', term: 'Separatrix', def: 'A trajectory that divides regions of different behaviour, such as swinging versus whirling for a pendulum.' },
    { id: 'limit-cycle', term: 'Limit cycle', def: 'An isolated closed orbit that nearby trajectories approach (stable) or leave. Its size is set by the system, not the starting state.' },
    { id: 'bifurcation', term: 'Bifurcation', def: 'A qualitative change in behaviour as a parameter crosses a critical value: equilibria appear, vanish or change stability; cycles are born.' },
    { id: 'hopf-bifurcation', term: 'Hopf bifurcation', def: 'A stable spiral loses stability as a pair of complex eigenvalues crosses the imaginary axis, and a limit cycle is born.' },
    { id: 'chaos', term: 'Chaos', def: 'Deterministic, bounded, aperiodic behaviour with sensitive dependence on initial conditions: nearby states separate exponentially.' },
    { id: 'lyapunov-exponent', term: 'Lyapunov exponent', def: 'The average exponential rate λ at which nearby trajectories separate, |δ(t)| ≈ |δ₀| e^{λt}. Positive means chaos.' },
    { id: 'strange-attractor', term: 'Strange attractor', def: 'A set with fractal structure that trajectories approach and wander on forever without repeating, like the Lorenz butterfly.' },
  ],
  formulas: [
    { name: 'Linearisation', tex: R`\mathbf x'=F(\mathbf x),\ F(\mathbf x^*)=\mathbf0\ \Rightarrow\ \mathbf u'\approx J(\mathbf x^*)\,\mathbf u`, say: 'near a fixed point x star, the deviation u obeys u prime approximately equal to J at x star times u' },
    { name: 'Pendulum', tex: R`\theta''=-\sin\theta,\qquad E=\tfrac12\omega^2-\cos\theta`, say: 'theta double prime equals minus sine theta, with energy one half omega squared minus cos theta' },
    { name: 'Van der Pol', tex: R`x''-\mu(1-x^2)x'+x=0`, say: 'x double prime minus mu times 1 minus x squared times x prime plus x equals 0' },
    { name: 'Pitchfork', tex: R`x'=rx-x^3:\ x^*=0,\ \pm\sqrt r\ (r>0)`, say: 'x prime equals r x minus x cubed has fixed points 0 and plus or minus root r when r is positive' },
    { name: 'Lorenz', tex: R`x'=\sigma(y-x),\ y'=x(\rho-z)-y,\ z'=xy-\beta z`, say: 'x prime equals sigma times y minus x; y prime equals x times rho minus z, minus y; z prime equals x y minus beta z' },
    { name: 'Error growth', tex: R`|\delta(t)|\approx|\delta_0|\,e^{\lambda t},\qquad t_{\text{pred}}\approx\frac1\lambda\ln\frac{\Delta}{|\delta_0|}`, say: 'the error grows like delta 0 e to the lambda t, so the prediction horizon is about 1 over lambda times ln of the tolerance over the initial error' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Two weather simulations start from states that differ by one part in a million. After a while, the pink run is on the other wing of the butterfly. How can a deterministic equation be unpredictable?',
      scene: hookScene,
      teaser: R`Because it is nonlinear and [[chaos|chaotic]]: tiny differences grow exponentially, here doubling about every 0.8 time units. Linear systems (3.4) can only grow, decay or rotate. Nonlinear ones add new behaviour: several equilibria, self-sustained oscillations ([[limit-cycle|limit cycles]]), sudden changes as a parameter moves ([[bifurcation|bifurcations]]), and chaos. Drag the butterfly to see its shape.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: fixed points and linearisation',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Real systems are nonlinear: pendulums swing wide, populations saturate, fluids convect. Exact solutions are rare, so the approach is geometric: find the fixed points, understand behaviour near each, then piece together the global picture, and simulate.' },
            { type: 'p', text: 'This builds on phase portraits (3.4), Jacobians (1.8–1.9) and eigenvalues (2.7). It underlies the physics simulations of Course 7 and the capstone simulations of Course 9.' },
            { type: 'note', kind: 'compsci', text: 'Chaos is why weather forecasts are run as ensembles of slightly different starting states, and why forecasts lose skill after about two weeks.' },
          ],
        },
        {
          id: 'fixed',
          title: 'Fixed points',
          blocks: [
            { type: 'p', text: R`For an autonomous system {{\mathbf x'=F(\mathbf x)|x prime equals F of x}}, [[fixed-point|fixed points]] solve {{F(\mathbf x^*)=\mathbf0|F of x star equals 0}}. A nonlinear system can have many. The pendulum {{\theta'=\omega,\ \omega'=-\sin\theta|theta prime equals omega, omega prime equals minus sine theta}} has fixed points at {{\theta=0|theta 0}} (hanging) and {{\theta=\pi|theta pi}} (balanced upside down), repeating every {{2\pi|2 pi}}.` },
          ],
        },
        {
          id: 'lin',
          title: 'Linearisation with the Jacobian',
          blocks: [
            { type: 'p', text: R`Near a fixed point, write {{\mathbf x=\mathbf x^*+\mathbf u|x equals x star plus u}} with small {{\mathbf u|u}}. The linear approximation (1.8) gives {{\mathbf u'\approx J\mathbf u|u prime approximately J u}}, where {{J|J}} is the [[jacobian-matrix|Jacobian matrix]] of F at the fixed point. Then 3.4 applies.` },
            { type: 'eq', eq: { tex: R`J=\begin{pmatrix}\partial F_1/\partial x&\partial F_1/\partial y\\\partial F_2/\partial x&\partial F_2/\partial y\end{pmatrix}`, say: 'J is the matrix of partial derivatives of F 1 and F 2 with respect to x and y', label: 'Jacobian' } },
            { type: 'p', text: R`Pendulum: {{J=\begin{pmatrix}0&1\\-\cos\theta&0\end{pmatrix}|J equals 0, 1; minus cos theta, 0}}. At the bottom, eigenvalues {{\pm i|plus or minus i}}: a center (small swings). At the top, {{\pm1|plus or minus 1}}: a saddle (balancing is unstable). This [[linearisation]] is trustworthy when no eigenvalue has zero real part; centers need extra care.` },
          ],
        },
        {
          id: 'global',
          title: 'From local to global',
          blocks: [
            { type: 'p', text: R`Local pictures join up along special trajectories. For the pendulum, the [[separatrix|separatrices]] from the saddles separate swinging from whirling over the top. Conserved quantities help: the pendulum’s energy {{E=\tfrac12\omega^2-\cos\theta|E equals one half omega squared minus cos theta}} is constant, so trajectories are its level curves (1.8).` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the pendulum’s phase portrait, a limit cycle attracting from inside and outside, and the Lorenz attractor in 3D (drag to rotate).', anims: [pendulumAnim(), limitCycleAnim(), lorenzAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-fp', prompt: R`How many fixed points does {{x'=x-x^3|x prime equals x minus x cubed}} have?`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: 'x(1 − x²) = 0: x = −1, 0, 1.' },
        { id: 'rc-top', prompt: 'The upside-down pendulum is a…', answer: { kind: 'mc', options: ['Center', 'Stable node', 'Saddle', 'Limit cycle'], correct: 2 }, explain: 'Jacobian eigenvalues ±1.' },
        { id: 'rc-lc', prompt: 'What distinguishes a limit cycle from the closed orbits around a center?', answer: { kind: 'mc', options: ['It is isolated: nearby trajectories approach or leave it', 'It is always circular', 'It only occurs in 3D', 'It has a larger period'], correct: 0 }, explain: 'Orbits near a center are a continuous family; a limit cycle stands alone.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: cycles, bifurcations and chaos',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'lc',
          title: 'Limit cycles',
          blocks: [
            { type: 'p', text: R`A [[limit-cycle|limit cycle]] is an isolated closed orbit. The Van der Pol oscillator {{x''-\mu(1-x^2)x'+x=0|x double prime minus mu times 1 minus x squared times x prime plus x equals 0}} pumps energy in at small amplitude and removes it at large amplitude, so it settles on one oscillation whatever the start. Heartbeats, circadian clocks and electronic oscillators work this way.` },
            { type: 'p', text: 'In the plane, the Poincaré–Bendixson theorem limits what can happen: bounded trajectories approach a fixed point or a closed orbit. That is why chaos needs at least three dimensions.' },
          ],
        },
        {
          id: 'bif',
          title: 'Bifurcations',
          blocks: [
            {
              type: 'list',
              items: [
                'Saddle-node: two fixed points collide and vanish (the over-harvested fish, 3.2).',
                R`Pitchfork: in {{x'=rx-x^3|x prime equals r x minus x cubed}}, the fixed point 0 is stable for {{r<0|r negative}}; at {{r=0|r equals 0}} it loses stability and two new stable points {{\pm\sqrt r|plus or minus root r}} appear: symmetry breaking (a buckling beam).`,
                R`[[hopf-bifurcation|Hopf]]: complex eigenvalues cross into the right half-plane; a stable spiral becomes unstable and a small limit cycle is born (flutter of wings, onset of oscillations in circuits).`,
              ],
            },
            { type: 'p', text: 'Bifurcations explain sudden qualitative changes from smooth parameter changes: why a system that worked yesterday oscillates today.' },
          ],
        },
        {
          id: 'chaos',
          title: 'Chaos',
          blocks: [
            { type: 'p', text: R`Lorenz (1963) reduced convection to three equations with {{\sigma=10,\ \beta=8/3|sigma equals 10, beta equals 8 thirds}} and heating {{\rho|rho}}. For {{\rho<24.74|rho below about 24.74}} the fluid settles into steady rolls; for {{\rho=28|rho equals 28}} the state wanders forever on a [[strange-attractor|strange attractor]].` },
            { type: 'p', text: R`On it, nearby states separate exponentially: {{|\delta(t)|\approx|\delta_0|e^{\lambda t}|the gap grows like delta 0 e to the lambda t}} with [[lyapunov-exponent|Lyapunov exponent]] {{\lambda\approx0.9|lambda about 0.9}}. Predictions are good only for about {{\frac1\lambda\ln(\Delta/\delta_0)|1 over lambda ln of the tolerance over the initial error}}: making the initial error 10 times smaller buys only {{\ln10/\lambda\approx2.6|ln 10 over lambda, about 2.6}} more time units.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: lorenzLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Two Lorenz runs (ρ = 28) start 10⁻⁸ apart. Roughly when are they completely different (apart by the size of the attractor, about 20)?',
      answer: { kind: 'mc', options: ['Never: they stay close', 'At about t = 2', 'At about t = 35', 'At about t = 1000'], correct: 2 },
      reveal: divergeReveal(),
      explain: R`The gap must grow by a factor of about {{2\times10^{9}|2 times 10 to the 9}}, which at {{e^{0.9t}|e to the 0.9 t}} takes about {{\ln(2\times10^9)/0.9\approx24|ln of 2 times 10 to the 9, over 0.9, about 24}} time units, plus a few at the start before growth sets in. On the log plot the gap is a rough straight line, then saturates.`,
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
          title: 'Simulating chaos',
          blocks: [
            { type: 'p', text: 'Rounding and truncation errors act like tiny perturbations, so a chaotic trajectory computed with different tolerances, compilers or step sizes will diverge after a while, exactly as in the prediction. No method can track one exact chaotic trajectory for long.' },
            { type: 'p', text: 'What is reliable are statistics: the shape of the attractor, averages, the Lyapunov exponent, the distribution of states. Shadowing results show a computed orbit stays close to some true orbit, just not the one you started.' },
            { type: 'p', text: 'To estimate the Lyapunov exponent, run two nearby trajectories, measure their separation after each time unit, add up the logarithms of the growth, and rescale the separation back to its small size so it never saturates.' },
            { type: 'note', kind: 'compsci', text: 'Weather centres run ensembles of 50 or so forecasts from perturbed starting states; the spread of the ensemble is the forecast uncertainty.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.integrate import solve_ivp\n\ndef lorenz(t, s, sigma=10, rho=28, beta=8/3):\n    x, y, z = s\n    return [sigma*(y - x), x*(rho - z) - y, x*y - beta*z]\n\nt = np.linspace(0, 40, 4001)\na = solve_ivp(lorenz, (0, 40), [1, 1, 1], t_eval=t, rtol=1e-11, atol=1e-11)\nb = solve_ivp(lorenz, (0, 40), [1 + 1e-8, 1, 1], t_eval=t, rtol=1e-11, atol=1e-11)\ngap = np.linalg.norm(a.y - b.y, axis=0)\nprint(gap[[1000, 2000, 3000]])        # grows from ~1e-8 to ~0.1 by t = 30\n\n# Jacobian of the pendulum at the top: eigenvalues +-1 (a saddle)\nJ = np.array([[0, 1], [-np.cos(np.pi), 0]])\nprint(np.linalg.eigvals(J))", say: 'solve i v p runs two Lorenz trajectories 10 to the minus 8 apart; their gap grows to about 0.1 by t equals 30. The pendulum Jacobian at the top has eigenvalues plus and minus 1: a saddle.' },
            { type: 'note', kind: 'python', text: 'With chaotic systems, tighten rtol and atol only to delay divergence; every solver eventually disagrees with every other after a few tens of Lyapunov times.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Trusting linearisation at a fixed point with a zero-real-part eigenvalue (centers, bifurcation points).',
                'Confusing a center’s family of orbits with a limit cycle.',
                'Calling a system random because it looks irregular; chaos is deterministic.',
                'Expecting a long chaotic trajectory to be reproducible across solvers or machines.',
                'Looking for chaos in a 2D autonomous system: Poincaré–Bendixson rules it out.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Numerical continuation software (AUTO, MatCont) tracks fixed points and cycles as parameters change and locates bifurcations automatically.' },
            { type: 'p', text: 'Climate and weather models are high-dimensional chaotic systems; they are judged by statistics and ensembles, not single runs.' },
            { type: 'p', text: 'Engineers check aircraft wings and bridges for Hopf bifurcations (flutter) over the whole range of operating speeds.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Find fixed points; linearise with the Jacobian; classify with eigenvalues (3.4).',
                'Separatrices and conserved quantities link local pictures into a global one.',
                'Limit cycles are isolated, self-sustained oscillations.',
                'Bifurcations: saddle-node, pitchfork, Hopf: sudden changes from small parameter changes.',
                'Chaos (3D and up): exponential sensitivity limits prediction; statistics remain reliable.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Classify the fixed points of the pendulum {{\theta'=\omega|theta prime equals omega}}, {{\omega'=-\sin\theta|omega prime equals minus sine theta}}.`,
      lines: [
        { tex: R`\omega=0,\ \sin\theta=0\ \Rightarrow\ (0,0),\ (\pi,0)`, say: 'omega 0 and sine theta 0 give the fixed points 0, 0 and pi, 0', why: 'Both rates vanish (and their copies every 2π).' },
        { tex: R`J=\begin{pmatrix}0&1\\-\cos\theta&0\end{pmatrix}`, say: 'J equals 0, 1; minus cos theta, 0', why: 'Partial derivatives of (ω, −sin θ).' },
        { tex: R`(0,0):\ J=\begin{pmatrix}0&1\\-1&0\end{pmatrix},\ \lambda=\pm i`, say: 'at 0, 0 the eigenvalues are plus or minus i', why: 'A center in the linearisation; energy conservation confirms closed orbits.' },
        { tex: R`(\pi,0):\ J=\begin{pmatrix}0&1\\1&0\end{pmatrix},\ \lambda=\pm1`, say: 'at pi, 0 the eigenvalues are plus or minus 1', why: 'A saddle: balancing upside down is unstable.' },
      ],
      takeaway: 'Solve F = 0, evaluate the Jacobian at each fixed point, and read the type from its eigenvalues. Use conserved quantities when the linearisation is a center.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-slope',
          prompt: R`For {{x'=x-x^3|x prime equals x minus x cubed}}, compute {{f'(1)|f prime of 1}} to decide the stability of the fixed point {{x=1|x equals 1}}.`,
          answer: { kind: 'numeric', value: -2, absTol: 1e-9 },
          hints: [R`{{f(x)=x-x^3|f of x equals x minus x cubed}}.`, R`{{f'(x)=1-3x^2|f prime equals 1 minus 3 x squared}}.`, 'At x = 1: 1 − 3.'],
          solution: [{ tex: R`f'(1)=1-3=-2<0`, say: 'f prime of 1 equals minus 2, negative', why: 'Stable. (f′(0) = 1 > 0: unstable.)' }],
          solutionFinal: '-2',
          truth: 'diff(x - x**3, x).subs(x, 1)',
        },
        {
          id: 'yt-pitch',
          prompt: R`For {{x'=rx-x^3|x prime equals r x minus x cubed}} with {{r=4|r equals 4}}, what is the positive fixed point?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: [R`{{x(r-x^2)=0|x times r minus x squared equals 0}}.`, R`{{x^2=r|x squared equals r}}.`, '√4.'],
          solution: [{ tex: R`x^*=\sqrt r=2`, say: 'x star equals root r, which is 2', why: 'Born at the pitchfork r = 0.' }],
          solutionFinal: '2',
          truth: 'sqrt(4)',
        },
        {
          id: 'yt-grow',
          prompt: R`With Lyapunov exponent {{\lambda=0.9|lambda equals 0.9}}, by what factor does a small error grow over 10 time units?`,
          answer: { kind: 'numeric', value: Math.exp(9), relTol: 1e-6 },
          hints: [R`{{|\delta(t)|\approx|\delta_0|e^{\lambda t}|the error grows like e to the lambda t}}.`, 'λt = 9.', R`{{e^9|e to the 9}}.`],
          solution: [{ tex: R`e^{0.9\cdot10}=e^9\approx8100`, say: 'e to the 9, about 8100', why: 'About 4 decimal digits lost.' }],
          solutionFinal: 'exp(9)',
          truth: 'exp(Rational(9, 10)*10)',
        },
        {
          id: 'yt-jac',
          prompt: R`For {{x'=y|x prime equals y}}, {{y'=x-x^3|y prime equals x minus x cubed}}, what is the bottom-left Jacobian entry at {{(0,0)|0, 0}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Bottom-left is ∂(y′)/∂x.', R`{{\frac{\partial}{\partial x}(x-x^3)=1-3x^2|1 minus 3 x squared}}.`, 'At x = 0: 1.'],
          solution: [{ tex: R`J(0,0)=\begin{pmatrix}0&1\\1&0\end{pmatrix}`, say: 'J at the origin equals 0, 1; 1, 0', why: 'Eigenvalues ±1: the origin is a saddle.' }],
          solutionFinal: '1',
          truth: 'diff(x - x**3, x).subs(x, 0)',
        },
        {
          id: 'yt-chaos',
          prompt: 'Which kind of system can be chaotic?',
          answer: { kind: 'mc', options: ['A single autonomous ODE x′ = f(x)', 'A 2D autonomous system', 'A 3D autonomous system', 'A linear system of any size'], correct: 2 },
          hints: ['1D: solutions are monotone.', '2D: Poincaré–Bendixson allows only fixed points and cycles.', 'Linear systems only grow, decay or rotate.'],
          solution: [{ tex: R`n\ge3\ \text{and nonlinear}`, say: 'at least three dimensions and nonlinear', why: 'Lorenz is the classic example.' }],
          solutionFinal: '2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-jac',
        title: 'Numerical Jacobian',
        prompt: 'Write `jacobian(F, x, h=1e-6)` returning the n × n Jacobian (NumPy array) of a vector function F (taking and returning arrays) at the point x, using central differences column by column.',
        starter: 'import numpy as np\n\ndef jacobian(F, x, h=1e-6):\n    n = len(x)\n    return np.eye(n)\n',
        solution: 'import numpy as np\n\ndef jacobian(F, x, h=1e-6):\n    x = np.asarray(x, dtype=float)\n    n = len(x)\n    J = np.empty((n, n))\n    for j in range(n):\n        e = np.zeros(n)\n        e[j] = h\n        J[:, j] = (np.asarray(F(x + e)) - np.asarray(F(x - e))) / (2 * h)\n    return J\n',
        tests: [
          'import numpy as np',
          'def lorenz(s):',
          '    x, y, z = s',
          '    return np.array([10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z])',
          'def test_lorenz_origin():',
          '    J = jacobian(lorenz, [0.0, 0.0, 0.0])',
          '    assert np.allclose(J, [[-10, 10, 0], [28, -1, 0], [0, 0, -8 / 3]], atol=1e-6)',
          'def test_pendulum_top():',
          '    J = jacobian(lambda s: np.array([s[1], -np.sin(s[0])]), [np.pi, 0.0])',
          '    assert np.allclose(sorted(np.linalg.eigvals(J).real), [-1, 1], atol=1e-6)',
        ].join('\n'),
        hints: ['Column j is the derivative with respect to x_j.', 'Perturb only coordinate j by ±h.', 'Divide the difference of F values by 2h.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in the Lorenz equations.',
      template: 'def lorenz(t, s, sigma=10.0, rho=28.0, beta=8/3):\n    x, y, z = s\n    return [sigma * (y - x), x * (⟦r⟧ - z) - y, x * y - ⟦b⟧ * z]\n',
      blanks: [
        { id: 'r', answers: ['rho'], check: 'exact', width: 4, hint: 'The heating parameter.' },
        { id: 'b', answers: ['beta'], check: 'exact', width: 5, hint: 'The damping of z.' },
      ],
      tests: ['def test_values():', '    assert lorenz(0, [1, 2, 3]) == [10.0, 1 * (28 - 3) - 2, 1 * 2 - 8 / 3 * 3]', '    eq = (8 / 3 * 27) ** 0.5', '    assert max(abs(v) for v in lorenz(0, [eq, eq, 27])) < 1e-9'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Weather forecasting', title: 'Ensembles', text: 'Forecasts run many perturbed simulations; chaos limits detailed skill to about two weeks.' },
        { field: 'Cardiology', title: 'Heart rhythms', text: 'The heartbeat is a limit cycle; some arrhythmias are bifurcations of that cycle.' },
        { field: 'Aeronautics', title: 'Flutter', text: 'Wings and panels can lose stability through a Hopf bifurcation, starting violent oscillations above a critical speed.' },
        { field: 'Structural engineering', title: 'Buckling', text: 'A compressed column buckles left or right at a pitchfork bifurcation as the load passes a critical value.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-energy',
          title: 'Pendulum energy',
          difficulty: 'easy',
          prompt: 'Write `pendulum_energy(theta, omega)` returning ω²/2 − cos θ, and `goes_over_top(theta, omega)` returning True when the energy exceeds 1 (the energy of balancing at the top).',
          starter: 'def pendulum_energy(theta, omega):\n    return 0.0\n\ndef goes_over_top(theta, omega):\n    return False\n',
          solution: 'import math\n\ndef pendulum_energy(theta, omega):\n    return omega * omega / 2 - math.cos(theta)\n\ndef goes_over_top(theta, omega):\n    return pendulum_energy(theta, omega) > 1\n',
          tests: ['def test_values():', '    assert pendulum_energy(0, 0) == -1', '    assert not goes_over_top(0, 1.9)', '    assert goes_over_top(0, 2.1)'].join('\n'),
          hints: ['Kinetic ω²/2 plus potential −cos θ.', 'At the top at rest: E = 0 − cos π = 1.', 'From the bottom you need ω > 2.'],
        },
        {
          id: 'pb-pitch',
          title: 'Pitchfork fixed points',
          difficulty: 'easy',
          prompt: 'Write `pitchfork(r)` returning the sorted list of fixed points of x′ = r x − x³ that are stable (f′(x*) < 0).',
          starter: 'def pitchfork(r):\n    return [0.0]\n',
          solution: 'import math\n\ndef pitchfork(r):\n    if r <= 0:\n        return [0.0]\n    s = math.sqrt(r)\n    return [-s, s]\n',
          tests: ['def test_cases():', '    assert pitchfork(-1) == [0.0]', '    assert pitchfork(4) == [-2.0, 2.0]'].join('\n'),
          hints: ['Fixed points: 0 and ±√r (for r > 0).', 'f′(x) = r − 3x²: at 0 it is r; at ±√r it is −2r.', 'For r > 0 only ±√r are stable.'],
        },
        {
          id: 'pb-lyap',
          title: 'Estimate the Lyapunov exponent',
          difficulty: 'medium',
          prompt: 'Write `lyapunov(T=60, h=0.01, d0=1e-8)` estimating the largest Lorenz Lyapunov exponent (σ = 10, ρ = 28, β = 8/3): RK4 two trajectories from (1, 1, 1) and (1 + d0, 1, 1); every 1 time unit, add ln(d/d0) to a total and rescale the second trajectory back to distance d0 along the current separation. Discard the first 10 time units. Return total / (number of units counted).',
          starter: 'def lyapunov(T=60, h=0.01, d0=1e-8):\n    return 0.0\n',
          solution:
            'import math\n\ndef f(s):\n    x, y, z = s\n    return (10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z)\n\ndef rk4(s, h):\n    k1 = f(s)\n    k2 = f([a + h / 2 * b for a, b in zip(s, k1)])\n    k3 = f([a + h / 2 * b for a, b in zip(s, k2)])\n    k4 = f([a + h * b for a, b in zip(s, k3)])\n    return [a + h / 6 * (p + 2 * q + 2 * r + w) for a, p, q, r, w in zip(s, k1, k2, k3, k4)]\n\ndef lyapunov(T=60, h=0.01, d0=1e-8):\n    a = [1.0, 1.0, 1.0]\n    b = [1.0 + d0, 1.0, 1.0]\n    per = round(1 / h)\n    total, count = 0.0, 0\n    for unit in range(int(T)):\n        for _ in range(per):\n            a, b = rk4(a, h), rk4(b, h)\n        d = math.sqrt(sum((p - q) ** 2 for p, q in zip(a, b)))\n        if unit >= 10:\n            total += math.log(d / d0)\n            count += 1\n        b = [p + (q - p) * d0 / d for p, q in zip(a, b)]\n    return total / count\n',
          tests: ['def test_value():', '    lam = lyapunov()', '    assert 0.6 < lam < 1.2, lam'].join('\n'),
          hints: ['Step both trajectories with the same RK4.', 'After each unit: d = distance; accumulate ln(d/d0) once past the warm-up.', 'Rescale: b = a + (b − a)·d0/d, keeping the direction.'],
        },
      ],
      outside: [
        { source: 'Steven Strogatz, "Nonlinear Dynamics and Chaos"', item: 'Chapter 6 (phase plane, the pendulum), chapter 7 "Limit Cycles", chapter 8 "Bifurcations Revisited", chapter 9 "Lorenz Equations", with exercises', why: 'The standard text; most of this topic follows it.' },
        { source: 'Steven Strogatz (YouTube)', item: 'Cornell MAE 5790 "Nonlinear Dynamics and Chaos" lecture series (2014)', why: 'Full lectures by the author of the textbook.' },
        { source: 'MIT OpenCourseWare 18.353J', item: '"Nonlinear Dynamics I: Chaos" problem sets', why: 'Graduate-level practice on fixed points, bifurcations and chaos.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: how do you analyse a nonlinear system near its fixed points, what is a limit cycle, and why does chaos limit prediction? Use the words "Jacobian", "bifurcation" and "Lyapunov".',
      quiz: [
        { id: 'qz-hopf', prompt: 'In a Hopf bifurcation, a stable spiral becomes unstable and…', answer: { kind: 'mc', options: ['Two fixed points vanish', 'A limit cycle is born', 'The system becomes linear', 'Chaos appears immediately'], correct: 1 }, explain: 'Complex eigenvalues cross the imaginary axis; a small cycle appears.' },
        { id: 'qz-horizon', prompt: 'With λ = 1, making the initial error 1000 times smaller extends the prediction horizon by about…', answer: { kind: 'mc', options: ['1000 time units', '7 time units', '3 time units', 'Nothing'], correct: 1 }, explain: 'ln(1000)/λ ≈ 6.9.' },
        { id: 'qz-det', prompt: 'Chaotic systems are…', answer: { kind: 'mc', options: ['Random', 'Deterministic but sensitive to initial conditions', 'Always linear', 'Periodic with a long period'], correct: 1 }, explain: 'Same start, same future; nearby starts, very different futures.' },
      ],
    },
  ],
};

export default topic;
