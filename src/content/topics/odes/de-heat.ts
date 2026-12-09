/**
 * Differential equations 3.7 — The heat equation.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';

const R = String.raw;
const PI = Math.PI;

/** Sine-series coefficients b_n = 2∫₀¹ f sin(nπx) dx (trapezoid, M panels), n = 1..N. */
function sineCoeffs(f: (x: number) => number, N: number, M = 800): number[] {
  const xs = range(0, 1, M + 1);
  return Array.from({ length: N }, (_, k) => {
    const n = k + 1;
    let s = 0;
    xs.forEach((x, i) => { s += (i === 0 || i === M ? 0.5 : 1) * f(x) * Math.sin(n * PI * x); });
    return (2 * s) / M;
  });
}
/** Cosine-series coefficients a_0..a_{N-1} with u = a0/2 + Σ a_n cos(nπx). */
function cosCoeffs(f: (x: number) => number, N: number, M = 800): number[] {
  const xs = range(0, 1, M + 1);
  return Array.from({ length: N }, (_, n) => {
    let s = 0;
    xs.forEach((x, i) => { s += (i === 0 || i === M ? 0.5 : 1) * f(x) * Math.cos(n * PI * x); });
    return (2 * s) / M;
  });
}
const sineSol = (b: number[], alpha = 1) => (x: number, t: number) => b.reduce((acc, bn, k) => acc + bn * Math.exp(-alpha * ((k + 1) * PI) ** 2 * t) * Math.sin((k + 1) * PI * x), 0);
const cosSol = (a: number[], alpha = 1) => (x: number, t: number) => a[0] / 2 + a.slice(1).reduce((acc, an, k) => acc + an * Math.exp(-alpha * ((k + 1) * PI) ** 2 * t) * Math.cos((k + 1) * PI * x), 0);

const pulse = (x: number) => (x > 0.3 && x < 0.7 ? 1 : 0);
const tent = (x: number) => 1 - Math.abs(2 * x - 1);
const parab = (x: number) => 4 * x * (1 - x);

// ------------------------------------------------------------------ animations

function modesAnim(): AnimationDef {
  const b = [1, 0, 0.5, 0, 0, 0, 0, 0.35];
  const u = sineSol(b);
  const ts = [0, 0.001, 0.005, 0.03, 0.15];
  return anim(
    'mode-decay',
    'High modes die first',
    ts.map((t) =>
      frame(
        scene([0, 1], [-1.2, 2], [
          { kind: 'fn', f: (x) => Math.exp(-PI * PI * t) * Math.sin(PI * x), role: 'q-x', width: 1.2, dash: true },
          { kind: 'fn', f: (x) => 0.5 * Math.exp(-9 * PI * PI * t) * Math.sin(3 * PI * x), role: 'q-a', width: 1.2, dash: true },
          { kind: 'fn', f: (x) => 0.35 * Math.exp(-64 * PI * PI * t) * Math.sin(8 * PI * x), role: 'q-t', width: 1.2, dash: true },
          { kind: 'fn', f: (x) => u(x, t), role: 'error', width: 3.5, samples: 400 },
        ], `Temperature and its three modes at time ${t}.`, { xLabel: 'x', yLabel: 'u' }),
        t === 0
          ? 'A rod with ends held at 0. The red profile is a sum of three sine modes (dashed): one, three and eight half-waves.'
          : t === 0.15
            ? 'Only the first mode is left, decaying slowly as e to the minus pi squared t. Any start ends up looking like one sine arch.'
            : `t equals ${t}: mode n decays like e to the minus n squared pi squared t. The eight-wave mode is now ${sayNum(Math.exp(-64 * PI * PI * t), 2)} of its start, the three-wave mode ${fmt(Math.exp(-9 * PI * PI * t), 2)}, the first mode ${fmt(Math.exp(-PI * PI * t), 3)}.`,
        t === 0 ? { tex: R`u=\sum_n b_n\,e^{-\alpha (n\pi)^2t}\sin(n\pi x)`, say: 'u equals the sum of b n, e to the minus alpha n pi squared t, sine n pi x' } : undefined,
      ),
    ),
  );
}

function seriesAnim(): AnimationDef {
  const Ns = [1, 3, 9, 41];
  const b = sineCoeffs(pulse, 41, 4000);
  return anim(
    'sine-series',
    'Building a start from sines',
    Ns.map((N) =>
      frame(
        scene([0, 1], [-0.3, 1.4], [
          { kind: 'fn', f: pulse, role: 'muted', width: 1.5, dash: true, samples: 800 },
          { kind: 'fn', f: (x) => sineSol(b.slice(0, N))(x, 0), role: 'q-x', width: 3, samples: 800 },
        ], `Sine series of a square pulse with ${N} terms.`, { xLabel: 'x', yLabel: 'u' }),
        N === 1
          ? 'To solve the heat equation for any start, write the start as a sum of sine modes. With 1 term: a rough arch.'
          : N === 41
            ? 'With 41 terms the pulse is matched except for a small overshoot at the jumps (the Gibbs effect, 5.3). The heat equation removes it at once.'
            : `${N} terms: b n equals 2 times the integral of f times sine n pi x. More terms resolve sharper features.`,
        N === 1 ? { tex: R`b_n=2\int_0^1 f(x)\sin(n\pi x)\,dx`, say: 'b n equals 2 times the integral from 0 to 1 of f of x sine n pi x d x' } : undefined,
      ),
    ),
  );
}

function ftcs(u0: number[], r: number, steps: number): number[] {
  let u = u0.slice();
  for (let k = 0; k < steps; k++) {
    const v = u.slice();
    for (let i = 1; i < u.length - 1; i++) v[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
    u = v;
  }
  return u;
}

function ftcsAnim(): AnimationDef {
  const xs = range(0, 1, 21);
  const u0 = xs.map(tent);
  const cases: [number, number][] = [[0.4, 40], [0.6, 5], [0.6, 15], [0.6, 25]];
  return anim(
    'ftcs-stability',
    'Explicit time steps: stable or not',
    cases.map(([r, n]) => {
      const u = ftcs(u0, r, n);
      const pts: Pt[] = xs.map((x, i) => [x, Math.max(-1.5, Math.min(1.5, u[i]))]);
      const exact = sineSol(sineCoeffs(tent, 60));
      const t = (r * n) / 400;
      return frame(
        scene([0, 1], [-1.5, 1.5], [
          { kind: 'fn', f: (x) => exact(x, t), role: 'done', width: 1.5, dash: true },
          { kind: 'polyline', points: pts, role: r > 0.5 ? 'error' : 'q-x', width: 2.5 },
          ...pts.map((p) => ({ kind: 'point' as const, at: p, role: (r > 0.5 ? 'error' : 'q-x') as 'error' | 'q-x', r: 3 })),
        ], `Explicit Euler with r equal to ${r} after ${n} steps.`, { xLabel: 'x', yLabel: 'u' }),
        r < 0.5
          ? 'Explicit Euler on 21 grid points with r equals alpha delta t over h squared equal to 0.4, after 40 steps: the dots follow the exact solution (dashed).'
          : n === 25
            ? `r equals 0.6 after 25 steps: the largest value is ${fmt(Math.max(...u.map(Math.abs)), 3)} and growing. The time step is above the limit r at most one half.`
            : `r equals 0.6, after ${n} steps: a zig-zag appears. The fastest grid mode is multiplied by 1 minus 4 r, which is minus 1.4, every step.`,
        r < 0.5 ? { tex: R`u_i^{k+1}=u_i^k+r\,(u_{i+1}^k-2u_i^k+u_{i-1}^k),\ \ r=\frac{\alpha\Delta t}{h^2}`, say: 'u i at the next step equals u i plus r times the second difference, with r equal to alpha delta t over h squared' } : undefined,
      );
    }),
  );
}

function insulatedReveal(): AnimationDef {
  const f = (x: number) => (x < 0.5 ? 1 : 0);
  const a = cosCoeffs(f, 60, 4000);
  const u = cosSol(a);
  const ts = [0, 0.005, 0.03, 0.1, 0.4];
  return anim(
    'insulated-rod',
    'An insulated rod evens out',
    ts.map((t) =>
      frame(
        scene([0, 1], [-0.1, 1.15], [
          { kind: 'hline', y: 0.5, role: 'done', dash: true, label: 'average' },
          { kind: 'fn', f: (x) => u(x, t), role: 'error', width: 3, samples: 500 },
          { kind: 'segment', a: [0, -0.1], b: [0, 1.15], role: 'muted', width: 6 },
          { kind: 'segment', a: [1, -0.1], b: [1, 1.15], role: 'muted', width: 6 },
        ], `Insulated rod temperature at time ${t}.`, { xLabel: 'x', yLabel: 'u' }),
        t === 0
          ? 'Left half at 1, right half at 0, both ends insulated (grey walls): no heat can leave.'
          : t === 0.4
            ? 'Everything settles at the average, 0.5. The profile meets the walls flat: u x equals 0 there, the Neumann condition.'
            : `t equals ${t}: heat moves from left to right; the total stays fixed.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const STARTS: Record<string, { label: string; f: (x: number) => number }> = {
  pulse: { label: 'square pulse', f: pulse },
  tent: { label: 'tent', f: tent },
  parab: { label: 'parabola 4x(1 − x)', f: parab },
  left: { label: 'hot left half', f: (x) => (x < 0.5 ? 1 : 0) },
};
const coefCache = new Map<string, number[]>();
const coef = (key: string, kind: 'sin' | 'cos') => {
  const k = `${key}-${kind}`;
  if (!coefCache.has(k)) coefCache.set(k, kind === 'sin' ? sineCoeffs(STARTS[key].f, 60, 4000) : cosCoeffs(STARTS[key].f, 61, 4000));
  return coefCache.get(k)!;
};

const heatLab: SandboxDef = {
  id: 'heat-lab',
  title: 'Series solution of the heat equation',
  intro: R`The rod is {{0\le x\le1|x from 0 to 1}} with {{\alpha=1|alpha equals 1}}. Choose a start and the end conditions, the number of modes kept, and the time. Ends at 0 use a sine series; insulated ends a cosine series; ends at 0 and 1 add the straight steady state {{x|x}}.`,
  choices: [
    { id: 'start', label: 'Start', init: 'pulse', options: Object.entries(STARTS).map(([value, s]) => ({ value, label: s.label })) },
    { id: 'bc', label: 'Ends', init: 'zero', options: [{ value: 'zero', label: 'both held at 0' }, { value: 'zeroone', label: 'left 0, right 1' }, { value: 'insulated', label: 'both insulated' }] },
  ],
  sliders: [
    { id: 'N', label: 'modes kept', min: 1, max: 60, step: 1, init: 15, role: 'q-x' },
    { id: 't', label: 'time t', min: 0, max: 0.3, step: 0.001, init: 0.005, role: 'q-t' },
  ],
  render: (s) => {
    const N = Math.round(s.values.N), t = s.values.t;
    const f0 = STARTS[s.choices.start].f;
    let u: (x: number) => number;
    let slow: number;
    if (s.choices.bc === 'insulated') {
      u = (x) => cosSol(coef(s.choices.start, 'cos').slice(0, N + 1))(x, t);
      slow = PI * PI;
    } else if (s.choices.bc === 'zeroone') {
      // w = u − x solves the zero-end problem with start f − x
      const key = `${s.choices.start}-shift`;
      if (!coefCache.has(key)) coefCache.set(key, sineCoeffs((x) => f0(x) - x, 60, 4000));
      const b = coefCache.get(key)!.slice(0, N);
      u = (x) => x + sineSol(b)(x, t);
      slow = PI * PI;
    } else {
      u = (x) => sineSol(coef(s.choices.start, 'sin').slice(0, N))(x, t);
      slow = PI * PI;
    }
    const xs = range(0, 1, 401);
    const heat = xs.reduce((acc, x, i) => acc + (i === 0 || i === 400 ? 0.5 : 1) * u(x), 0) / 400;
    const items: SceneItem[] = [
      { kind: 'fn', f: f0, role: 'muted', width: 1, dash: true, samples: 600 },
      ...(s.choices.bc === 'zeroone' ? [{ kind: 'fn' as const, f: (x: number) => x, role: 'done' as const, width: 1, dash: true }] : []),
      { kind: 'fn', f: u, role: 'error', width: 3, samples: 600 },
    ];
    const readouts: Readout[] = [
      { label: 'total heat ∫u dx', value: fmt(heat, 4), role: 'done' },
      { label: `mode ${N} factor e^(−(Nπ)²t)`, value: fmt(Math.exp(-((N * PI) ** 2) * t), 3), role: 'q-x' },
      { label: 'slowest decay rate', value: fmt(slow, 4), role: 'muted' },
    ];
    return { scene: scene([0, 1], [-0.3, 1.3], items, `Heat equation series solution at time ${t} with ${N} modes.`, { xLabel: 'x', yLabel: 'u' }), readouts };
  },
  tryThis: [
    'Square pulse at t = 0 with 5, 15, 60 modes: the overshoot at the jumps. Then move t to 0.002: it vanishes.',
    'At t = 0.05, drop the modes to 1: almost no change. Late times need only one mode.',
    'Insulated ends: the total heat never changes. With ends at 0, it leaks out.',
    'Left 0, right 1: everything tends to the straight line u = x.',
  ],
};

// ------------------------------------------------------------------ topic

const hookB = sineCoeffs(pulse, 50, 4000);
const hookScene: Scene = {
  ...scene([0, 1], [0, 0.06], [], 'Temperature of a rod with a hot middle, as a surface over position and time.'),
  view3d: { z: [0, 1.1], items: [{ kind: 'surface', f: (x, t) => Math.max(0, sineSol(hookB)(x, t + 0.0004)), role: 'error', opacity: 0.8, n: 34 }], azimuth: -35, elevation: 28, xLabel: 'x', yLabel: 't', zLabel: 'u' },
};

const topic: Topic = {
  id: 'de-heat',
  course: 'odes',
  number: '3.7',
  title: 'The heat equation',
  blurb: 'Diffusion: derivation, separation of variables.',
  icon: '♨',
  prereqs: ['de-pdeintro', 'calc-series'],
  glossary: [
    { id: 'fourier-law', term: 'Fourier’s law', def: 'Heat flux is proportional to minus the temperature gradient: {{q=-k\\,u_x|q equals minus k u x}}. Heat flows downhill.' },
    { id: 'thermal-diffusivity', term: 'Thermal diffusivity α', def: '{{\\alpha=k/(\\rho c)|alpha equals k over rho c}}: conductivity over heat capacity per volume, in m²/s. Copper about 1.1 × 10⁻⁴, water about 1.4 × 10⁻⁷.' },
    { id: 'separation-of-variables', term: 'Separation of variables', def: 'Looking for solutions of the form {{X(x)T(t)|X of x times T of t}}; the PDE splits into ODEs for X and T linked by a constant.' },
    { id: 'eigenfunction', term: 'Eigenfunction', def: 'A function that an operator only rescales: {{X\'\'=-\\lambda X|X double prime equals minus lambda X}} with boundary conditions has eigenfunctions {{\\sin(n\\pi x/L)|sine n pi x over L}}.' },
    { id: 'fourier-sine-series', term: 'Fourier sine series', def: '{{f(x)=\\sum b_n\\sin(n\\pi x/L)|f equals the sum of b n sine n pi x over L}} with {{b_n=\\tfrac2L\\int_0^L f\\sin(n\\pi x/L)\\,dx|b n equals 2 over L times the integral of f sine n pi x over L}}.' },
    { id: 'heat-kernel', term: 'Heat kernel', def: 'The spreading Gaussian {{\\frac{1}{\\sqrt{4\\pi\\alpha t}}e^{-x^2/(4\\alpha t)}|1 over root 4 pi alpha t, times e to the minus x squared over 4 alpha t}}: the temperature from a unit burst of heat at the origin.' },
    { id: 'maximum-principle', term: 'Maximum principle', def: 'For the heat (and Laplace) equation, the maximum is attained at the initial time or on the boundary, never newly inside.' },
    { id: 'ftcs', term: 'FTCS scheme', def: 'Forward in time, centred in space: explicit Euler with the second difference. Stable only if {{r=\\alpha\\Delta t/h^2\\le\\tfrac12|r equals alpha delta t over h squared at most one half}}.' },
    { id: 'crank-nicolson', term: 'Crank–Nicolson', def: 'The trapezoidal rule in time for the method of lines: second order, stable for all time steps, one tridiagonal solve per step.' },
  ],
  formulas: [
    { name: 'Heat equation', tex: R`u_t=\alpha\,u_{xx}`, say: 'u t equals alpha u x x' },
    { name: 'Series solution (ends at 0)', tex: R`u(x,t)=\sum_{n\ge1}b_n\,e^{-\alpha(n\pi/L)^2t}\sin\frac{n\pi x}{L}`, say: 'u equals the sum over n of b n, e to the minus alpha n pi over L squared t, sine n pi x over L' },
    { name: 'Sine coefficients', tex: R`b_n=\frac2L\int_0^L f(x)\sin\frac{n\pi x}{L}\,dx`, say: 'b n equals 2 over L times the integral from 0 to L of f sine n pi x over L' },
    { name: 'Heat kernel', tex: R`\Phi(x,t)=\frac{1}{\sqrt{4\pi\alpha t}}e^{-x^2/(4\alpha t)}`, say: 'Phi equals 1 over root 4 pi alpha t, times e to the minus x squared over 4 alpha t' },
    { name: 'Diffusion length', tex: R`\ell\sim\sqrt{\alpha t}`, say: 'the length scale grows like root alpha t' },
    { name: 'FTCS stability', tex: R`r=\frac{\alpha\,\Delta t}{h^2}\le\frac12`, say: 'r equals alpha delta t over h squared, at most one half' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A metal rod has its middle heated and both ends plunged in ice. How does the temperature evolve, and how long until it has cooled?',
      scene: hookScene,
      teaser: R`Split the starting temperature into sine waves. Each wave keeps its shape and simply decays, the wiggly ones much faster ({{e^{-\alpha(n\pi/L)^2t}|e to the minus alpha n pi over L squared t}}). So the sharp edges of the hot zone vanish at once and the rod soon looks like a single arch fading away (drag to rotate the surface). The cooling time is about {{L^2/(\alpha\pi^2)|L squared over alpha pi squared}}: double the rod, four times the wait.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: derivation and the key idea',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The heat equation is the model parabolic PDE from 3.6. Solving it uses second-order ODE boundary problems (3.3) and series (1.7), and it is where Fourier series (5.3) were invented. Numerical versions return in 6.12.' },
          ],
        },
        {
          id: 'derive',
          title: 'Deriving it',
          blocks: [
            { type: 'p', text: R`Take a thin rod with temperature {{u(x,t)|u of x and t}}. Energy in a short piece {{[x,x+\Delta x]|from x to x plus delta x}} is {{\rho c\,u\,\Delta x|rho c u delta x}}. It changes only by heat flowing through the two ends: {{\rho c\,u_t\,\Delta x=q(x)-q(x+\Delta x)|rho c u t delta x equals q at x minus q at x plus delta x}}.` },
            { type: 'p', text: R`[[fourier-law|Fourier’s law]] says the flux is {{q=-k\,u_x|q equals minus k u x}}. Divide by {{\Delta x|delta x}} and let it shrink: {{\rho c\,u_t=k\,u_{xx}|rho c u t equals k u x x}}, that is {{u_t=\alpha u_{xx}|u t equals alpha u x x}} with [[thermal-diffusivity|diffusivity]] {{\alpha=k/(\rho c)|alpha equals k over rho c}}.` },
            { type: 'p', text: 'The same two steps (conservation plus "flux goes down the gradient") give Fick’s law of chemical diffusion and the spreading of random walkers (4.x). Diffusion is everywhere.' },
          ],
        },
        {
          id: 'sep',
          title: 'Separation of variables',
          blocks: [
            { type: 'p', text: R`On {{0\le x\le L|x from 0 to L}} with {{u=0|u equals 0}} at both ends, try {{u=X(x)T(t)|u equals X of x times T of t}}. Then {{XT'=\alpha X''T|X T prime equals alpha X double prime T}}, so {{\frac{T'}{\alpha T}=\frac{X''}{X}|T prime over alpha T equals X double prime over X}}. The left side depends only on t, the right only on x: both equal a constant {{-\lambda|minus lambda}}.` },
            { type: 'p', text: R`Space: {{X''=-\lambda X,\ X(0)=X(L)=0|X double prime equals minus lambda X with X zero at both ends}}. Only special λ allow a non-zero solution: {{\lambda_n=(n\pi/L)^2|lambda n equals n pi over L squared}}, {{X_n=\sin(n\pi x/L)|X n equals sine n pi x over L}}. These are [[eigenfunction|eigenfunctions]], like eigenvectors of the second-difference matrix (2.7).` },
            { type: 'p', text: R`Time: {{T'=-\alpha\lambda_nT|T prime equals minus alpha lambda n T}}, so {{T_n=e^{-\alpha\lambda_nt}|T n equals e to the minus alpha lambda n t}}. Each mode decays exponentially, faster for more wiggles.` },
          ],
        },
        {
          id: 'super',
          title: 'Superposition',
          blocks: [
            { type: 'p', text: R`The equation is linear, so sums of modes are solutions too: {{u=\sum b_n e^{-\alpha(n\pi/L)^2t}\sin(n\pi x/L)|u equals the sum of b n e to the minus alpha n pi over L squared t sine n pi x over L}}. Choose {{b_n|b n}} to match the start: the [[fourier-sine-series|sine series]] {{b_n=\tfrac2L\int_0^Lf\sin(n\pi x/L)dx|b n equals 2 over L times the integral of f sine n pi x over L}}. The sines are orthogonal, which is why this projection formula works (2.6).` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: modes decaying at different rates, building a start from sines, and what happens when an explicit time step is too big.', anims: [modesAnim(), seriesAnim(), ftcsAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-rate', prompt: 'With α = 1 and L = 1, mode sin(3πx) decays like…', answer: { kind: 'mc', options: ['e^(−3t)', 'e^(−3πt)', 'e^(−9π²t)', 'e^(−π²t/9)'], correct: 2 }, explain: 'Rate α(nπ/L)² = 9π².' },
        { id: 'rc-late', prompt: 'At late times, the solution with ends at 0 looks like…', answer: { kind: 'mc', options: ['The starting shape, scaled down', 'A single sine arch', 'A straight line', 'Zig-zags'], correct: 1 }, explain: 'Only the slowest mode n = 1 survives.' },
        { id: 'rc-fourier', prompt: 'Fourier’s law says heat flux is proportional to…', answer: { kind: 'mc', options: ['u', '−u_x', 'u_xx', 'u_t'], correct: 1 }, explain: 'Heat flows down the temperature gradient.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: other conditions and the infinite rod',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'neumann',
          title: 'Insulated ends',
          blocks: [
            { type: 'p', text: R`With [[neumann|insulated ends]] {{u_x(0)=u_x(L)=0|u x zero at both ends}}, the eigenfunctions are cosines {{\cos(n\pi x/L)|cosine n pi x over L}}, including {{n=0|n equals 0}}, the constant. So {{u\to a_0/2|u tends to a 0 over 2}}, the average starting temperature: no heat escapes, it just evens out.` },
          ],
        },
        {
          id: 'steady',
          title: 'Non-zero ends and steady states',
          blocks: [
            { type: 'p', text: R`Ends held at {{T_L|T L}} and {{T_R|T R}}: the steady state solves {{u_{xx}=0|u x x equals 0}}, a straight line {{u_s=T_L+(T_R-T_L)x/L|u s equals T L plus T R minus T L times x over L}}. Write {{u=u_s+w|u equals u s plus w}}; then w solves the zero-end problem and dies away. Subtract the steady state first, then use the series.` },
          ],
        },
        {
          id: 'line',
          title: 'An infinite rod',
          blocks: [
            { type: 'p', text: R`On the whole line, a burst of heat at the origin spreads as the [[heat-kernel|heat kernel]] {{\Phi=\frac{1}{\sqrt{4\pi\alpha t}}e^{-x^2/(4\alpha t)}|Phi equals 1 over root 4 pi alpha t, e to the minus x squared over 4 alpha t}}, a Gaussian of width {{\sqrt{2\alpha t}|root 2 alpha t}}. Any start is a sum of bursts, so {{u=\int\Phi(x-y,t)f(y)\,dy|u equals the integral of Phi of x minus y times f of y}}: the heat equation blurs the start with a growing Gaussian.` },
            { type: 'p', text: R`Distance grows like {{\sqrt{t}|root t}}: diffusing 10 times further takes 100 times longer. A heat front in steel ({{\alpha\approx10^{-5}|alpha about 10 to the minus 5}} m²/s) moves about 3 mm in a second but only 30 cm in a few hours.` },
          ],
        },
        {
          id: 'props',
          title: 'Properties',
          blocks: [
            {
              type: 'list',
              items: [
                R`Smoothing: every mode is damped, high ones hugely, so the solution is smooth for any {{t>0|t positive}}, even from a step.`,
                R`[[maximum-principle|Maximum principle]]: no new hot spots; the temperature stays between the extremes of the start and the boundary.`,
                'Conservation: with insulated ends, the total heat ∫u dx stays constant.',
                'Irreversible: running backward in time is ill-posed (3.6).',
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: heatLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A rod has its left half at 1 and right half at 0, and both ends are perfectly insulated. What temperature does it settle at?',
      answer: { kind: 'mc', options: ['0 everywhere', '0.5 everywhere', '1 everywhere', 'A straight line from 1 to 0'], correct: 1 },
      reveal: insulatedReveal(),
      explain: R`No heat leaves, so the total {{\int_0^1u\,dx=0.5|the integral of u equals 0.5}} is fixed, and diffusion removes every difference. The cosine series leaves only its constant term {{a_0/2|a 0 over 2}}, the average.`,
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
          title: 'Time stepping',
          blocks: [
            { type: 'p', text: R`Method of lines with the second difference, then explicit Euler: the [[ftcs|FTCS]] scheme {{u_i^{k+1}=u_i^k+r(u_{i+1}^k-2u_i^k+u_{i-1}^k)|u i new equals u i plus r times the second difference}} with {{r=\alpha\Delta t/h^2|r equals alpha delta t over h squared}}. The fastest grid mode (a zig-zag) is multiplied by {{1-4r|1 minus 4 r}} each step, so it needs {{r\le\tfrac12|r at most one half}}.` },
            { type: 'p', text: R`That limit is severe: 1000 points means {{\Delta t\le h^2/2\alpha|delta t at most h squared over 2 alpha}}, millions of steps. [[crank-nicolson|Crank–Nicolson]] averages the explicit and implicit steps: unconditionally stable and second order in time, at the cost of one tridiagonal solve per step (O(n) work, 2.10). Its one weakness: with large steps it lets zig-zags linger instead of damping them; backward Euler damps them strongly.` },
            { type: 'note', kind: 'compsci', text: 'Series solutions are exact benchmarks: test a numerical heat solver against b₁e^(−π²t)sin(πx) and check the error falls like h² and Δt (or Δt² for Crank–Nicolson).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nx = np.linspace(0, 1, 2001)\nf = 4 * x * (1 - x)\n\ndef series(t, N=50):\n    u = np.zeros_like(x)\n    for n in range(1, N + 1):\n        bn = 2 * np.trapezoid(f * np.sin(n * np.pi * x), x)\n        u += bn * np.exp(-(n * np.pi)**2 * t) * np.sin(n * np.pi * x)\n    return u\n\nprint(series(0.0).max())    # about 1.0: the start is recovered\nprint(series(0.1).max())    # about 0.384: mostly the first mode\nprint(32 / np.pi**3 * np.exp(-np.pi**2 * 0.1))   # first mode alone: 0.384", say: 'Compute the sine coefficients with trapezoid integrals, then sum the decaying modes. At t equals 0 the peak is 1, recovering the start; at t equals 0.1 it is about 0.384, matching the first mode alone, 32 over pi cubed times e to the minus pi squared times 0.1.' },
            { type: 'note', kind: 'python', text: 'np.trapezoid is the trapezoid rule (older NumPy calls it np.trapz). For many coefficients at once, the fast sine transform scipy.fft.dst computes them all in O(N log N).' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting to subtract the steady state when the ends are not at 0.',
                'Using sines for insulated ends (they need cosines, including the constant).',
                'Writing the decay rate as αn instead of α(nπ/L)².',
                'Choosing an explicit time step without checking r ≤ ½.',
                'Expecting the series to converge fast at t = 0 for a discontinuous start (it doesn’t; it does for any t > 0).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Heat treatment of steel, cooking times, and the thermal design of buildings all rest on diffusion time ∼ L²/α.' },
            { type: 'p', text: 'Diffusion models in machine learning (10.x) add noise by literally running a heat equation on images, then learn to reverse it.' },
            { type: 'p', text: 'Option pricing: the Black–Scholes equation becomes the heat equation after a change of variables.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Conservation plus Fourier’s law gives u_t = α u_xx.',
                'Separation of variables: sine modes decaying like e^(−α(nπ/L)²t); match the start with a sine series.',
                'Insulated ends: cosines, settling at the average. Fixed non-zero ends: subtract the straight steady state.',
                'Infinite rod: convolution with a spreading Gaussian; distances grow like √(αt).',
                'Numerics: FTCS needs r ≤ ½; Crank–Nicolson is stable for any step.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve {{u_t=u_{xx}|u t equals u x x}} on {{[0,1]|0 to 1}} with {{u=0|u equals 0}} at both ends and {{u(x,0)=x(1-x)|u of x and 0 equals x times 1 minus x}}.`,
      lines: [
        { tex: R`b_n=2\int_0^1x(1-x)\sin(n\pi x)\,dx`, say: 'b n equals 2 times the integral of x times 1 minus x, sine n pi x', why: 'Sine coefficients of the start.' },
        { tex: R`=\frac{4\,(1-(-1)^n)}{(n\pi)^3}`, say: 'equals 4 times 1 minus minus 1 to the n, over n pi cubed', why: 'Integrate by parts twice (1.6).' },
        { tex: R`b_n=\frac{8}{(n\pi)^3}\ (n\ \text{odd}),\quad 0\ (n\ \text{even})`, say: 'b n equals 8 over n pi cubed for odd n, 0 for even n', why: 'The start is symmetric about the middle, so even (antisymmetric) modes vanish.' },
        { tex: R`u=\sum_{n\ \text{odd}}\frac{8}{(n\pi)^3}e^{-n^2\pi^2t}\sin(n\pi x)`, say: 'u equals the sum over odd n of 8 over n pi cubed, e to the minus n squared pi squared t, sine n pi x', why: 'b₁ ≈ 0.258 and b₃ ≈ 0.0096: the first mode dominates from the start.' },
      ],
      takeaway: 'Compute the sine coefficients of the start, attach each its own exponential decay, and sum. Symmetry often kills half the terms.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-b2',
          prompt: R`The start on {{[0,1]|0 to 1}} is {{3\sin(2\pi x)+\sin(5\pi x)|3 sine 2 pi x plus sine 5 pi x}}. What is {{b_2|b 2}}?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['The start is already a sine series.', 'Match coefficients.', 'The sin(2πx) term has coefficient 3.'],
          solution: [{ tex: R`b_2=3,\ b_5=1,\ \text{others }0`, say: 'b 2 equals 3, b 5 equals 1, others 0', why: 'No integrals needed when the start is a sum of modes.' }],
          solutionFinal: '3',
          truth: '2*integrate((3*sin(2*pi*x) + sin(5*pi*x))*sin(2*pi*x), (x, 0, 1))',
        },
        {
          id: 'yt-rate',
          prompt: R`With {{\alpha=1|alpha equals 1}} and {{L=1|L equals 1}}, what is the decay rate of the mode {{\sin(2\pi x)|sine 2 pi x}}?`,
          answer: { kind: 'numeric', value: 4 * PI * PI, relTol: 1e-3 },
          hints: [R`Rate {{\alpha(n\pi/L)^2|alpha n pi over L squared}}.`, 'n = 2.', '4π².'],
          solution: [{ tex: R`(2\pi)^2=4\pi^2\approx39.5`, say: '2 pi squared equals 4 pi squared, about 39.5', why: 'Four times faster than the first mode.' }],
          solutionFinal: '4*pi**2',
          truth: '4*pi**2',
        },
        {
          id: 'yt-steady',
          prompt: R`A rod of length 1 has ends held at 20 and 80. What is its steady temperature at {{x=0.25|x equals 0.25}}?`,
          answer: { kind: 'numeric', value: 35, absTol: 1e-6 },
          hints: [R`Steady: {{u_{xx}=0|u x x equals 0}}, a straight line.`, 'u = 20 + 60x.', 'At x = 0.25.'],
          solution: [{ tex: R`20+60(0.25)=35`, say: '20 plus 60 times 0.25 equals 35', why: 'Linear interpolation between the end values.' }],
          solutionFinal: '35',
          truth: '20 + 60*Rational(1,4)',
        },
        {
          id: 'yt-dt',
          prompt: R`FTCS with {{\alpha=1|alpha equals 1}} and {{h=0.1|h equals 0.1}}. What is the largest stable time step?`,
          answer: { kind: 'numeric', value: 0.005, relTol: 1e-6 },
          hints: [R`{{r=\alpha\Delta t/h^2\le\tfrac12|r at most one half}}.`, R`{{\Delta t\le h^2/2|delta t at most h squared over 2}}.`, '0.01 / 2.'],
          solution: [{ tex: R`\Delta t=0.01/2=0.005`, say: 'delta t equals 0.01 over 2, which is 0.005', why: 'Halve h and this becomes 0.00125.' }],
          solutionFinal: '0.005',
          truth: 'Rational(1,100)/2',
        },
        {
          id: 'yt-avg',
          prompt: R`An insulated rod on {{[0,1]|0 to 1}} starts at {{u(x,0)=x|u equals x}}. What temperature does it settle at?`,
          answer: { kind: 'numeric', value: 0.5, absTol: 1e-6 },
          hints: ['No heat escapes.', 'It tends to the average.', 'Average of x on [0, 1].'],
          solution: [{ tex: R`\int_0^1x\,dx=\tfrac12`, say: 'the integral of x from 0 to 1 is one half', why: 'The constant term a₀/2 of the cosine series.' }],
          solutionFinal: '0.5',
          truth: 'integrate(x, (x, 0, 1))',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-sinecoef',
        title: 'Sine coefficients',
        prompt: 'Write `sine_coeffs(f, N, M=2000)` returning a NumPy array of b₁..b_N for a function f on [0, 1], with bₙ = 2∫₀¹ f(x) sin(nπx) dx computed by the trapezoid rule on M panels.',
        starter: 'import numpy as np\n\ndef sine_coeffs(f, N, M=2000):\n    return np.ones(N)\n',
        solution: 'import numpy as np\n\ndef sine_coeffs(f, N, M=2000):\n    x = np.linspace(0, 1, M + 1)\n    fx = f(x)\n    return np.array([2 * np.trapezoid(fx * np.sin(n * np.pi * x), x) for n in range(1, N + 1)])\n',
        tests: [
          'import numpy as np',
          'def test_parabola():',
          '    b = sine_coeffs(lambda x: x * (1 - x), 5)',
          '    n = np.arange(1, 6)',
          '    exact = 4 * (1 - (-1.0)**n) / (n * np.pi)**3',
          '    assert np.allclose(b, exact, atol=1e-6)',
          'def test_mode():',
          '    b = sine_coeffs(lambda x: np.sin(3 * np.pi * x), 4)',
          '    assert np.allclose(b, [0, 0, 1, 0], atol=1e-6)',
        ].join('\n'),
        hints: ['x = np.linspace(0, 1, M + 1).', 'np.trapezoid(y, x) integrates samples.', 'Loop n from 1 to N (or broadcast).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to evaluate the series solution with α = 1 on [0, 1].',
      template: "import numpy as np\nx = np.linspace(0, 1, 201)\nn = np.arange(1, 40)[:, None]\nb = 4 * (1 - (-1.0)**n) / (n * np.pi)**3          # start x(1 - x)\ndef u(t):\n    return (b * np.exp(-⟦rate⟧ * t) * np.sin(⟦arg⟧)).sum(axis=0)\n",
      blanks: [
        { id: 'rate', answers: ['(n * np.pi)**2', '(n*np.pi)**2', 'n**2 * np.pi**2', 'np.pi**2 * n**2'], check: 'exact', width: 14, hint: 'α(nπ/L)² with α = L = 1.' },
        { id: 'arg', answers: ['n * np.pi * x', 'n*np.pi*x', 'np.pi * n * x'], check: 'exact', width: 14, hint: 'The mode shape sin(nπx).' },
      ],
      tests: [
        'def test_start():',
        '    assert np.abs(u(0.0) - x * (1 - x)).max() < 1e-3',
        'def test_late():',
        '    t = 0.2',
        '    first = 8 / np.pi**3 * np.exp(-np.pi**2 * t) * np.sin(np.pi * x)',
        '    assert np.abs(u(t) - first).max() < 1e-6',
      ].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Materials', title: 'Heat treatment', text: 'Quench and temper times for steel parts follow from diffusion time L²/α.' },
        { field: 'Finance', title: 'Option pricing', text: 'Black–Scholes reduces to the heat equation; finite-difference pricers use Crank–Nicolson.' },
        { field: 'Machine learning', title: 'Diffusion models', text: 'Image generators learn to reverse a noising process related to diffusion.' },
        { field: 'Biology', title: 'Morphogen gradients', text: 'Signalling molecules diffusing from a source pattern developing embryos.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-rate',
          title: 'Cooling time',
          difficulty: 'easy',
          prompt: 'Write `cooling_time(L, alpha, factor)` returning the time for the slowest mode (n = 1, ends at 0) to shrink by the given factor (e.g. 100), i.e. ln(factor) / (α(π/L)²).',
          starter: 'import math\n\ndef cooling_time(L, alpha, factor):\n    return math.log(factor) / alpha\n',
          solution: 'import math\n\ndef cooling_time(L, alpha, factor):\n    return math.log(factor) / (alpha * (math.pi / L) ** 2)\n',
          tests: ['import math', 'def test_unit():', '    assert abs(cooling_time(1, 1, math.e) - 1 / math.pi**2) < 1e-12', 'def test_scaling():', '    assert abs(cooling_time(2, 1, 100) / cooling_time(1, 1, 100) - 4) < 1e-12'].join('\n'),
          hints: ['e^(−αλt) = 1/factor.', 'λ = (π/L)².', 't = ln(factor)/(αλ).'],
        },
        {
          id: 'pb-steady',
          title: 'Steady temperature',
          difficulty: 'easy',
          prompt: 'Write `steady(x, TL, TR, L)` returning the steady temperature at x of a rod of length L with ends held at TL and TR (works for NumPy arrays x).',
          starter: 'def steady(x, TL, TR, L):\n    return (TL + TR) / 2 + 0 * x\n',
          solution: 'def steady(x, TL, TR, L):\n    return TL + (TR - TL) * x / L\n',
          tests: ['import numpy as np', 'def test_line():', '    x = np.linspace(0, 2, 5)', '    assert np.allclose(steady(x, 10, 30, 2), [10, 15, 20, 25, 30])'].join('\n'),
          hints: ['u_xx = 0 means a straight line.', 'It must equal TL at 0 and TR at L.', 'Linear interpolation.'],
        },
        {
          id: 'pb-cn',
          title: 'Crank–Nicolson heat solver',
          difficulty: 'medium',
          prompt: 'Write `crank_nicolson(u0, alpha, h, dt, steps)` for u_t = α u_xx with u = 0 at both ends. Interior update: (I − (r/2)A) uⁿ⁺¹ = (I + (r/2)A) uⁿ with r = αΔt/h² and A the tridiagonal (1, −2, 1) matrix on the interior. Return the final array including the zero ends. Any time step must be stable.',
          starter: 'import numpy as np\n\ndef crank_nicolson(u0, alpha, h, dt, steps):\n    u = np.array(u0, float)\n    r = alpha * dt / h**2\n    for _ in range(steps):\n        u[1:-1] += r * (u[2:] - 2 * u[1:-1] + u[:-2])\n    return u\n',
          solution: 'import numpy as np\nfrom scipy.linalg import solve_banded\n\ndef crank_nicolson(u0, alpha, h, dt, steps):\n    u = np.array(u0, float)\n    m = len(u) - 2\n    r = alpha * dt / h**2\n    ab = np.zeros((3, m))\n    ab[0, 1:] = -r / 2\n    ab[1, :] = 1 + r\n    ab[2, :-1] = -r / 2\n    v = u[1:-1].copy()\n    for _ in range(steps):\n        rhs = (1 - r) * v\n        rhs[1:] += r / 2 * v[:-1]\n        rhs[:-1] += r / 2 * v[1:]\n        v = solve_banded((1, 1), ab, rhs)\n    out = np.zeros_like(u)\n    out[1:-1] = v\n    return out\n',
          tests: [
            'import numpy as np',
            'x = np.linspace(0, 1, 101)',
            'h = x[1] - x[0]',
            'def test_accuracy():',
            '    u = crank_nicolson(np.sin(np.pi * x), 1.0, h, 0.001, 100)',
            '    exact = np.exp(-np.pi**2 * 0.1) * np.sin(np.pi * x)',
            '    assert np.abs(u - exact).max() < 1e-4',
            'def test_big_step_stable():',
            '    u = crank_nicolson(np.sin(np.pi * x), 1.0, h, 0.01, 10)',
            '    assert np.abs(u).max() < 1.0',
          ].join('\n'),
          hints: ['Build the left matrix I − (r/2)A in banded form for scipy.linalg.solve_banded.', 'The right side is (1 − r)v plus r/2 times each neighbour.', 'Solve for the interior each step; the ends stay 0.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Partial Differential Equations: "The Heat Equation", "Separation of Variables", "Solving the Heat Equation", "Heat Equation with Non-Zero Temperature Boundaries"', why: 'Many worked examples with all boundary types.' },
        { source: '3Blue1Brown (YouTube)', item: '"Solving the heat equation" (DE3)', why: 'Why sine waves and exponential decay, visually.' },
        { source: 'MIT OpenCourseWare 18.303 "Linear Partial Differential Equations"', item: 'Problem sets on separation of variables and the heat equation', why: 'Practice problems with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: where does the heat equation come from, how does separation of variables solve it, and why do fine details disappear first? Use the words "mode", "decay" and "steady state".',
      quiz: [
        { id: 'qz-L', prompt: 'Doubling the length of a rod (same material, ends at 0) changes its cooling time by a factor of…', answer: { kind: 'mc', options: ['2', '4', '1/2', '√2'], correct: 1 }, explain: 'Rate α(π/L)² falls by 4.' },
        { id: 'qz-ins', prompt: 'Insulated ends correspond to which eigenfunctions?', answer: { kind: 'mc', options: ['sin(nπx/L)', 'cos(nπx/L), n ≥ 0', 'e^(nx)', 'Gaussians'], correct: 1 }, explain: 'Cosines have zero slope at both ends; the constant n = 0 is the average.' },
        { id: 'qz-cn', prompt: 'Crank–Nicolson is…', answer: { kind: 'mc', options: ['Explicit, first order', 'Implicit, second order, stable for any step', 'Explicit, unstable', 'Only for the wave equation'], correct: 1 }, explain: 'The trapezoidal rule in time.' },
      ],
    },
  ],
};

export default topic;
