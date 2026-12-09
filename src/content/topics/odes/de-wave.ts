/**
 * Differential equations 3.8 — The wave equation.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;
const PI = Math.PI;

/** Sine coefficients of a pluck of height 1 at position p on [0, 1]. */
const pluckCoef = (p: number, N: number) => Array.from({ length: N }, (_, k) => {
  const n = k + 1;
  return (2 * Math.sin(n * PI * p)) / (n * n * PI * PI * p * (1 - p));
});
const pluckShape = (p: number) => (x: number) => (x <= p ? x / p : (1 - x) / (1 - p));
/** String on [0,1], c = 1, released from rest: u = Σ b_n cos(nπt) sin(nπx). */
const stringSol = (b: number[], c = 1) => (x: number, t: number) => b.reduce((acc, bn, k) => acc + bn * Math.cos((k + 1) * PI * c * t) * Math.sin((k + 1) * PI * x), 0);

// ------------------------------------------------------------------ animations

function charAnim(): AnimationDef {
  const x0 = 0, t0 = 1.5;
  const f = (x: number) => Math.exp(-4 * (x + 1.5) ** 2) + 0.7 * Math.exp(-4 * (x - 2.7) ** 2);
  const base = (t: number): SceneItem[] => [
    ...range(-4, 4, 9).flatMap((a) => [
      { kind: 'segment' as const, a: [a, 0] as Pt, b: [a + 2.5, 2.5] as Pt, role: 'muted' as const, width: 0.6 },
      { kind: 'segment' as const, a: [a, 0] as Pt, b: [a - 2.5, 2.5] as Pt, role: 'muted' as const, width: 0.6 },
    ]),
    { kind: 'hline', y: t, role: 'q-t', dash: true },
  ];
  return anim(
    'characteristics',
    'Information travels along characteristics',
    [
      frame(scene([-4, 4], [0, 2.5], [...base(0)], 'The x t plane with two families of characteristic lines.', { xLabel: 'x', yLabel: 't' }), 'The x t plane. Faint lines are characteristics x minus c t and x plus c t constant, with slope one over c. Signals of the wave equation travel only along them.', { tex: R`u(x,t)=F(x-ct)+G(x+ct)`, say: 'u equals F of x minus c t plus G of x plus c t' }),
      frame(scene([-4, 4], [0, 2.5], [...base(t0), { kind: 'polyline', points: [[x0 - t0, 0], [x0, t0], [x0 + t0, 0]], role: 'q-a', width: 3, closed: true, fill: true }, { kind: 'point', at: [x0, t0], role: 'q-a', r: 6 }, { kind: 'segment', a: [x0 - t0, 0], b: [x0 + t0, 0], role: 'error', width: 5 }], 'The domain of dependence of one point: a triangle down to the initial line.', { xLabel: 'x', yLabel: 't' }), 'The value at x equals 0, t equals 1.5 depends only on the starting data between x minus c t and x plus c t (red): the domain of dependence. Data outside cannot have arrived yet.'),
      frame(scene([-4, 4], [0, 2.5], [...base(t0), { kind: 'polyline', points: [[x0 - t0, 0], [x0, t0], [x0 + t0, 0]], role: 'q-a', width: 2, closed: true, fill: true }, { kind: 'fn', f: (x) => 0.6 * f(x), role: 'q-x', width: 2.5 }, { kind: 'fn', f: (x) => t0 + 0.6 * 0.5 * (f(x - t0) + f(x + t0)), role: 'q-x', width: 2.5 }], 'Starting bumps and the solution at time 1.5.', { xLabel: 'x', yLabel: 't' }), 'Two starting bumps (bottom). At t equals 1.5 (top) each has split into halves moving out at speed 1. The left bump’s right-moving half has just reached x equals 0; the right bump is still too far away to be felt.'),
    ],
  );
}

function modesAnim(): AnimationDef {
  const snaps = [0, 0.15, 0.3, 0.5];
  const fr = (n: number) =>
    frame(
      scene([0, 1], [-1.2, 1.2], [
        ...snaps.map((s) => ({ kind: 'fn' as const, f: (x: number) => Math.cos(PI * s) * Math.sin(n * PI * x), role: 'q-x' as const, width: s === 0 ? 3 : 1.2, dash: s !== 0 })),
        ...range(0, 1, n + 1).map((x) => ({ kind: 'point' as const, at: [x, 0] as Pt, role: 'error' as const, r: 5 })),
      ], `Standing wave with ${n} half-waves, at several moments.`, { xLabel: 'x', yLabel: 'u' }),
      n === 1
        ? 'The simplest motion of a string fixed at both ends: one half-wave whose height oscillates in time. Red dots are nodes, points that never move.'
        : n === 3
          ? 'Three half-waves, frequency three times the fundamental. A real pluck excites a mix of these normal modes: their blend is the timbre of the instrument.'
          : 'Two half-waves: twice the frequency, one octave up. The middle is a node.',
      n === 1 ? { tex: R`u_n=\sin\frac{n\pi x}{L}\cos\frac{n\pi ct}{L},\quad f_n=\frac{nc}{2L}`, say: 'u n equals sine n pi x over L times cosine n pi c t over L, with frequency f n equal to n c over 2 L' } : undefined,
    );
  return anim('standing-waves', 'Standing waves on a string', [fr(1), fr(2), fr(3)]);
}

function leapfrog(u0: number[], C: number, steps: number): number[] {
  const n = u0.length;
  let prev = u0.slice();
  let cur = u0.slice();
  for (let i = 1; i < n - 1; i++) cur[i] = u0[i] + 0.5 * C * C * (u0[i + 1] - 2 * u0[i] + u0[i - 1]);
  for (let k = 1; k < steps; k++) {
    const next = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) next[i] = 2 * cur[i] - prev[i] + C * C * (cur[i + 1] - 2 * cur[i] + cur[i - 1]);
    prev = cur;
    cur = next;
  }
  return cur;
}

function cflAnim(): AnimationDef {
  const xs = range(0, 1, 51);
  const p = 0.5;
  const u0 = xs.map(pluckShape(p));
  const exact = stringSol(pluckCoef(p, 200));
  const cases: [number, number][] = [[0.9, 20], [1.02, 10], [1.02, 20], [1.02, 30]];
  return anim(
    'cfl',
    'The CFL condition',
    cases.map(([C, n]) => {
      const u = leapfrog(u0, C, n);
      const t = (n * C) / 50;
      const pts: Pt[] = xs.map((x, i) => [x, Math.max(-1.5, Math.min(1.5, u[i]))]);
      const role = C > 1 ? 'error' : 'q-x';
      return frame(
        scene([0, 1], [-1.5, 1.5], [
          { kind: 'fn', f: (x) => exact(x, t), role: 'done', width: 1.5, dash: true, samples: 400 },
          { kind: 'polyline', points: pts, role, width: 2.2 },
          ...pts.map((q) => ({ kind: 'point' as const, at: q, role: role as 'error' | 'q-x', r: 2.5 })),
        ], `Leapfrog with Courant number ${C} after ${n} steps.`, { xLabel: 'x', yLabel: 'u' }),
        C < 1
          ? 'Leapfrog on 51 grid points with Courant number c delta t over h equal to 0.9, after 20 steps: the dots follow the exact plucked string (dashed).'
          : n === 30
            ? `Courant number 1.02 after 30 steps: largest value ${fmt(Math.max(...u.map(Math.abs)), 3)}. The time step is too big for the grid: the scheme cannot see the data the true solution depends on.`
            : `Courant number 1.02, after ${n} steps: a sawtooth grows from the sharp corner of the pluck.`,
        C < 1 ? { tex: R`u_i^{k+1}=2u_i^k-u_i^{k-1}+C^2(u_{i+1}^k-2u_i^k+u_{i-1}^k),\ \ C=\frac{c\Delta t}{h}\le1`, say: 'u i at the next step equals 2 u i minus u i at the previous step plus C squared times the second difference, with C equal to c delta t over h at most 1' } : undefined,
      );
    }),
  );
}

function pluckReveal(): AnimationDef {
  const b = pluckCoef(0.5, 300);
  const u = stringSol(b);
  const ts = [0, 0.25, 0.5, 0.75, 1];
  return anim(
    'pluck-half-period',
    'A plucked string over half a period',
    ts.map((t) =>
      frame(
        scene([0, 1], [-1.15, 1.15], [
          { kind: 'fn', f: pluckShape(0.5), role: 'muted', width: 1, dash: true },
          { kind: 'fn', f: (x) => u(x, t), role: 'q-x', width: 3, samples: 600 },
        ], `Plucked string at time ${t}.`, { xLabel: 'x', yLabel: 'u' }),
        t === 0
          ? 'Pulled up at the middle and released, c equals 1, L equals 1. The full period is 2 L over c, which is 2.'
          : t === 1
            ? 'At half a period the string is the starting tent turned upside down. Then it comes back: no damping in the ideal wave equation.'
            : `t equals ${t}: two corners travel out from the middle at speed 1 and reflect off the fixed ends, leaving a flat-topped trapezoid.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const guitarLab: SandboxDef = {
  id: 'string-lab',
  title: 'A plucked string',
  intro: R`A string of length 1 is pulled up to height 1 at position p and released ({{c=1|c equals 1}}). Move time, choose where to pluck and how many modes to keep. The readouts show how strongly each harmonic is excited.`,
  sliders: [
    { id: 'p', label: 'pluck position p', min: 0.05, max: 0.95, step: 0.01, init: 0.5, role: 'q-a' },
    { id: 't', label: 'time t', min: 0, max: 2, step: 0.005, init: 0.2, role: 'q-t' },
    { id: 'N', label: 'modes kept', min: 1, max: 80, step: 1, init: 40, role: 'q-x' },
  ],
  render: (s) => {
    const p = s.values.p, t = s.values.t, N = Math.round(s.values.N);
    const b = pluckCoef(p, N);
    const u = stringSol(b);
    const amp = (n: number) => (n <= N ? Math.abs(b[n - 1]) : 0);
    const items: SceneItem[] = [
      { kind: 'fn', f: pluckShape(p), role: 'muted', width: 1, dash: true },
      { kind: 'fn', f: (x) => u(x, t), role: 'q-x', width: 3, samples: 600 },
      { kind: 'point', at: [p, 1], role: 'q-a', r: 4 },
    ];
    const readouts: Readout[] = [
      { label: '|b₁| fundamental', value: fmt(amp(1), 3), role: 'q-x' },
      { label: '|b₂| octave', value: fmt(amp(2) < 1e-12 ? 0 : amp(2), 3), role: 'q-x' },
      { label: '|b₃|', value: fmt(amp(3) < 1e-12 ? 0 : amp(3), 3), role: 'q-x' },
      { label: 'period 2L/c', value: '2', role: 'muted' },
    ];
    return { scene: scene([0, 1], [-1.2, 1.2], items, `Plucked string at time ${t}, plucked at ${p}.`, { xLabel: 'x', yLabel: 'u' }), readouts };
  },
  tryThis: [
    'Pluck at p = 0.5: b₂ is 0. Plucking at a node of a mode never excites it.',
    'Pluck near the end (p = 0.1): the higher harmonics are relatively stronger, a brighter sound (like playing near the bridge).',
    'Set t = 2 for any p: the shape repeats exactly.',
    'Keep only 3 modes: the corners round off, but the motion looks similar.',
  ],
};

// ------------------------------------------------------------------ topic

const hookB = pluckCoef(0.3, 60);
const hookScene: Scene = {
  ...scene([0, 1], [0, 2], [], 'Displacement of a plucked string as a surface over position and time, repeating with period 2.'),
  view3d: { z: [-1.1, 1.1], items: [{ kind: 'surface', f: (x, t) => stringSol(hookB)(x, t), role: 'q-x', opacity: 0.8, n: 36 }], azimuth: -30, elevation: 30, xLabel: 'x', yLabel: 't', zLabel: 'u' },
};

const topic: Topic = {
  id: 'de-wave',
  course: 'odes',
  number: '3.8',
  title: 'The wave equation',
  blurb: 'Strings, d’Alembert, standing waves.',
  icon: '〰',
  prereqs: ['de-pdeintro'],
  glossary: [
    { id: 'wave-speed', term: 'Wave speed', def: 'For a string, {{c=\\sqrt{T/\\rho}|c equals root T over rho}}: tension over mass per length. Tighter or lighter strings carry faster waves.' },
    { id: 'd-alembert', term: 'd’Alembert’s formula', def: 'On the whole line, {{u=\\tfrac12[f(x-ct)+f(x+ct)]+\\tfrac1{2c}\\int_{x-ct}^{x+ct}g|u equals half of f at x minus c t plus f at x plus c t, plus 1 over 2 c times the integral of g}}.' },
    { id: 'characteristic-line', term: 'Characteristic', def: 'A line {{x\\pm ct=\\text{const}|x plus or minus c t constant}} along which wave information travels.' },
    { id: 'domain-of-dependence', term: 'Domain of dependence', def: 'The stretch of initial data {{[x-ct,\\,x+ct]|from x minus c t to x plus c t}} that determines u at (x, t). Nothing else can influence it yet.' },
    { id: 'standing-wave', term: 'Standing wave', def: 'A solution whose shape stays fixed while its height oscillates, such as {{\\sin(n\\pi x/L)\\cos(n\\pi ct/L)|sine n pi x over L, cosine n pi c t over L}}.' },
    { id: 'normal-mode', term: 'Normal mode', def: 'A pattern in which every point oscillates at the same frequency; any free vibration is a sum of normal modes.' },
    { id: 'harmonics', term: 'Harmonics', def: 'Frequencies {{f_n=nc/(2L)|f n equals n c over 2 L}}: whole-number multiples of the fundamental. They make a string sound musical.' },
    { id: 'cfl-condition', term: 'CFL condition', def: 'Courant–Friedrichs–Lewy: an explicit scheme for waves needs {{c\\,\\Delta t/h\\le1|c delta t over h at most 1}}, so the numerical domain of dependence contains the true one.' },
    { id: 'leapfrog-scheme', term: 'Leapfrog scheme', def: 'Central differences in time and space for {{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}}: second order, explicit, energy-conserving, stable for Courant number at most 1.' },
  ],
  formulas: [
    { name: 'Wave equation', tex: R`u_{tt}=c^2u_{xx},\quad c=\sqrt{T/\rho}`, say: 'u t t equals c squared u x x, with c equal to root T over rho' },
    { name: 'd’Alembert', tex: R`u=\tfrac12\big[f(x-ct)+f(x+ct)\big]+\frac1{2c}\int_{x-ct}^{x+ct}g(s)\,ds`, say: 'u equals one half of f of x minus c t plus f of x plus c t, plus 1 over 2 c times the integral of g from x minus c t to x plus c t' },
    { name: 'Fixed string', tex: R`u=\sum_n\Big(a_n\cos\frac{n\pi ct}{L}+b_n\sin\frac{n\pi ct}{L}\Big)\sin\frac{n\pi x}{L}`, say: 'u equals the sum of a n cosine n pi c t over L plus b n sine n pi c t over L, times sine n pi x over L' },
    { name: 'Harmonics', tex: R`f_n=\frac{nc}{2L}`, say: 'f n equals n c over 2 L' },
    { name: 'Energy', tex: R`E=\tfrac12\int\big(u_t^2+c^2u_x^2\big)\,dx=\text{const}`, say: 'the energy, one half the integral of u t squared plus c squared u x squared, is constant' },
    { name: 'CFL', tex: R`C=\frac{c\,\Delta t}{h}\le1`, say: 'the Courant number c delta t over h is at most 1' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Pluck a guitar string. Why does it ring at a definite pitch, why do the higher frets sound higher, and why does plucking near the bridge sound brighter?',
      scene: hookScene,
      teaser: R`The string obeys the wave equation {{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}}. With both ends fixed it can only vibrate in standing waves whose frequencies are whole multiples of {{c/2L|c over 2 L}}: shorten L (press a fret) and every frequency rises. Where you pluck decides how much of each harmonic you get. The surface shows the motion over one full period (drag to rotate): it repeats exactly.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: derivation and d’Alembert',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The wave equation is the model hyperbolic PDE (3.6). Its normal modes are the spatial version of the harmonic oscillator (3.3), and sound, light and seismic waves all follow it. Fourier series (5.3) and wave simulation (6.12) build on this topic.' },
          ],
        },
        {
          id: 'derive',
          title: 'Deriving it',
          blocks: [
            { type: 'p', text: R`A taut string has tension T and mass {{\rho|rho}} per length; {{u(x,t)|u of x and t}} is its small sideways displacement. The tension pulls along the string, so its sideways part at x is about {{T\,u_x|T u x}}. On a short piece the net sideways force is {{T\,u_x(x+\Delta x)-T\,u_x(x)\approx T\,u_{xx}\Delta x|T u x at x plus delta x minus T u x at x, about T u x x delta x}}.` },
            { type: 'p', text: R`Newton: mass times acceleration, {{\rho\,\Delta x\,u_{tt}=T\,u_{xx}\Delta x|rho delta x u t t equals T u x x delta x}}. So {{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}} with [[wave-speed|wave speed]] {{c=\sqrt{T/\rho}|c equals root T over rho}}. Curvature accelerates the string back toward straight.` },
          ],
        },
        {
          id: 'dalembert',
          title: 'Travelling waves',
          blocks: [
            { type: 'p', text: R`Any function {{F(x-ct)|F of x minus c t}} is a shape moving right at speed c: check that {{u_{tt}=c^2F''=c^2u_{xx}|u t t equals c squared F double prime equals c squared u x x}}. Likewise {{G(x+ct)|G of x plus c t}} moves left. In fact every solution on the line is such a sum.` },
            { type: 'p', text: R`Matching a start {{u(x,0)=f|u equals f}}, {{u_t(x,0)=g|u t equals g}} gives [[d-alembert|d’Alembert’s formula]]. Released from rest ({{g=0|g equals 0}}): {{u=\tfrac12[f(x-ct)+f(x+ct)]|u equals half of f of x minus c t plus f of x plus c t}}. The start splits into two half-height copies moving apart.` },
          ],
        },
        {
          id: 'chars',
          title: 'Characteristics and finite speed',
          blocks: [
            { type: 'p', text: R`Information travels along the [[characteristic-line|characteristics]] {{x\pm ct=\text{const}|x plus or minus c t constant}}. The value at (x, t) depends only on the starting data in {{[x-ct,x+ct]|from x minus c t to x plus c t}}, its [[domain-of-dependence|domain of dependence]]. Unlike heat, a disturbance far away has no effect until the wave arrives, and corners in the data stay sharp as they travel.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: characteristics and the domain of dependence, the standing waves of a fixed string, and what goes wrong when a time step breaks the CFL condition.', anims: [charAnim(), modesAnim(), cflAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-speed', prompt: 'Quadrupling the tension of a string multiplies its wave speed by…', answer: { kind: 'mc', options: ['4', '2', '16', '1/2'], correct: 1 }, explain: 'c = √(T/ρ).' },
        { id: 'rc-split', prompt: 'A bump released from rest on a long string…', answer: { kind: 'mc', options: ['Spreads and flattens like heat', 'Splits into two half-height copies moving apart', 'Stays put and oscillates', 'Moves right only'], correct: 1 }, explain: 'd’Alembert with g = 0.' },
        { id: 'rc-dep', prompt: 'With c = 2, u(0, 3) depends on the starting data on…', answer: { kind: 'mc', options: ['[−3, 3]', '[−6, 6]', 'The whole line', '[0, 6]'], correct: 1 }, explain: '[x − ct, x + ct] = [−6, 6].' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: a string with fixed ends',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'sep',
          title: 'Separation of variables',
          blocks: [
            { type: 'p', text: R`With {{u(0,t)=u(L,t)=0|u zero at both ends}}, try {{u=X(x)T(t)|u equals X times T}}: {{X''=-\lambda X|X double prime equals minus lambda X}} gives the same sines as for heat, {{X_n=\sin(n\pi x/L)|X n equals sine n pi x over L}}. But now time is second order: {{T''=-c^2\lambda_nT|T double prime equals minus c squared lambda n T}}, a harmonic oscillator with {{\omega_n=n\pi c/L|omega n equals n pi c over L}}. Modes oscillate forever instead of decaying.` },
            { type: 'p', text: R`Each [[normal-mode|normal mode]] is a [[standing-wave|standing wave]] {{\sin(n\pi x/L)\cos(\omega_nt)|sine n pi x over L times cosine omega n t}}, with nodes that never move. Its frequency is {{f_n=nc/(2L)|f n equals n c over 2 L}}: the [[harmonics]].` },
            { type: 'p', text: R`General solution: {{u=\sum(a_n\cos\omega_nt+b_n\sin\omega_nt)\sin(n\pi x/L)|u equals the sum of a n cos omega n t plus b n sin omega n t, times sine n pi x over L}}. The sine coefficients of the starting shape give {{a_n|a n}}; those of the starting velocity, divided by {{\omega_n|omega n}}, give {{b_n|b n}}.` },
          ],
        },
        {
          id: 'music',
          title: 'Music',
          blocks: [
            {
              type: 'list',
              items: [
                'Pitch: the fundamental f₁ = c/(2L). Frets shorten L; tuning pegs change T.',
                'Timbre: the mix of harmonics. A pluck at a fraction p of the length gives bₙ ∝ sin(nπp)/n², so harmonics with a node at p are missing.',
                'Harmonic ratios 1 : 2 : 3 : … make octaves, fifths and the harmonic series. Drums (2D membranes, 5.x) have non-integer ratios, which is why they sound less pitched.',
              ],
            },
          ],
        },
        {
          id: 'energy',
          title: 'Energy',
          blocks: [
            { type: 'p', text: R`{{E=\tfrac12\int(u_t^2+c^2u_x^2)\,dx|E equals one half the integral of u t squared plus c squared u x squared}} (kinetic plus stretching energy) stays constant: differentiate and integrate by parts, the boundary terms vanish at fixed ends. Real strings lose energy to air and the guitar body; adding a damping term {{-\gamma u_t|minus gamma u t}} models that.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: guitarLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A string of length 1 with c = 1 is plucked at its middle and released. What does it look like at t = 1, half a period later?',
      answer: { kind: 'mc', options: ['The same tent shape', 'The tent upside down', 'Flat', 'Two separate bumps'], correct: 1 },
      reveal: pluckReveal(),
      explain: R`Every mode is {{\cos(n\pi t)\sin(n\pi x)|cosine n pi t sine n pi x}}; this pluck has only odd n, and {{\cos(n\pi)=-1|cosine n pi equals minus 1}} for odd n. So every mode has flipped: the shape is the starting tent upside down. In between, the corners travel and reflect, giving trapezoids.`,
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
          title: 'Leapfrog and the CFL condition',
          blocks: [
            { type: 'p', text: R`Replace both second derivatives by second differences: the [[leapfrog-scheme|leapfrog scheme]] {{u_i^{k+1}=2u_i^k-u_i^{k-1}+C^2(u_{i+1}^k-2u_i^k+u_{i-1}^k)|u i next equals 2 u i minus u i previous plus C squared times the second difference}} with Courant number {{C=c\Delta t/h|C equals c delta t over h}}. It is explicit, second order, and keeps a discrete energy constant.` },
            { type: 'p', text: R`The [[cfl-condition|CFL condition]] {{C\le1|C at most 1}} is necessary: in one step the scheme only sees neighbours h away, while the true solution depends on data {{c\Delta t|c delta t}} away. If the wave outruns the stencil, errors grow without bound. Unlike heat, the limit is {{\Delta t\propto h|delta t proportional to h}}, not {{h^2|h squared}}, so explicit methods are the standard for waves.` },
            { type: 'p', text: 'Even when stable, grids make waves of a few points per wavelength travel at the wrong speed (numerical dispersion): ripples trail behind sharp pulses. Use at least about 10 points per wavelength, or higher-order schemes.' },
            { type: 'note', kind: 'compsci', text: 'For 1D leapfrog, C = 1 is exact on the grid (it reproduces d’Alembert). In 2D and 3D the limits are stricter, about 1/√2 and 1/√3.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nc, N = 1.0, 200\nx = np.linspace(0, 1, N + 1)\nh = x[1] - x[0]\ndt = 0.5 * h / c                    # Courant number 0.5\nC2 = (c * dt / h)**2\n\nprev = np.sin(2 * np.pi * x)         # mode n = 2, released from rest\ncur = prev.copy()\ncur[1:-1] += 0.5 * C2 * (prev[2:] - 2 * prev[1:-1] + prev[:-2])\nsteps = int(round(0.3 / dt))\nfor _ in range(steps - 1):\n    nxt = np.zeros_like(cur)\n    nxt[1:-1] = 2 * cur[1:-1] - prev[1:-1] + C2 * (cur[2:] - 2 * cur[1:-1] + cur[:-2])\n    prev, cur = cur, nxt\n\nexact = np.cos(2 * np.pi * c * steps * dt) * np.sin(2 * np.pi * x)\nprint(np.abs(cur - exact).max())     # small: about 1e-4", say: 'Leapfrog on 201 points with Courant number one half. The first step uses half the second difference because the string starts at rest. After 0.3 time units the error against the exact standing wave cosine 2 pi t sine 2 pi x is about 10 to the minus 4.' },
            { type: 'note', kind: 'python', text: 'Swap prev and cur with tuple assignment instead of copying arrays; only the interior is updated so the ends stay at 0.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting the initial velocity condition, or the special first time step.',
                'Expecting waves to decay like heat (they don’t, without damping).',
                'Taking c Δt > h in an explicit scheme.',
                'Using too few grid points per wavelength and getting dispersive ripples.',
                'Mixing angular frequency ω = nπc/L with frequency f = nc/(2L).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Seismic imaging (full-waveform inversion) solves the wave equation forwards and adjoint-backwards to update an Earth model.' },
            { type: 'p', text: 'Acoustics: concert halls, loudspeakers and noise barriers are designed with wave simulations.' },
            { type: 'p', text: 'Electromagnetics: the FDTD method (Yee’s scheme) is leapfrog for Maxwell’s equations, used for antennas and photonics.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Newton’s law for a string gives u_tt = c²u_xx with c = √(T/ρ).',
                'On a line: d’Alembert, shapes travelling left and right; finite speed and a domain of dependence.',
                'Fixed ends: standing waves sin(nπx/L)cos(nπct/L) with harmonics f_n = nc/(2L).',
                'Energy is conserved; corners stay sharp.',
                'Numerically: leapfrog with the CFL condition c Δt/h ≤ 1.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`A string of length {{L=1|L equals 1}} with {{c=1|c equals 1}} starts at rest with {{u(x,0)=\sin(\pi x)+0.5\sin(3\pi x)|u equals sine pi x plus 0.5 sine 3 pi x}}. Find {{u(x,t)|u of x and t}} and its shape at {{t=1/3|t equals one third}}.`,
      lines: [
        { tex: R`a_1=1,\ a_3=0.5,\ b_n=0`, say: 'a 1 equals 1, a 3 equals 0.5, all b n zero', why: 'The start is already a sine series; at rest means no sine-in-time terms.' },
        { tex: R`u=\cos(\pi t)\sin(\pi x)+0.5\cos(3\pi t)\sin(3\pi x)`, say: 'u equals cosine pi t sine pi x plus 0.5 cosine 3 pi t sine 3 pi x', why: 'Each mode oscillates at its own frequency nπc/L.' },
        { tex: R`t=\tfrac13:\ \cos\tfrac\pi3=\tfrac12,\ \cos\pi=-1`, say: 'at t equals one third, cosine pi over 3 is one half and cosine pi is minus 1', why: 'Evaluate the time factors.' },
        { tex: R`u=\tfrac12\sin(\pi x)-\tfrac12\sin(3\pi x)`, say: 'u equals one half sine pi x minus one half sine 3 pi x', why: 'The modes have drifted out of phase, so the shape has changed: higher modes run faster.' },
      ],
      takeaway: 'Expand the start in sines, give each mode its own cosine in time with ω = nπc/L, and add.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-c',
          prompt: R`A string has tension 100 N and mass 0.01 kg per metre. What is its wave speed in m/s?`,
          answer: { kind: 'numeric', value: 100, relTol: 1e-9, unit: 'm/s' },
          hints: [R`{{c=\sqrt{T/\rho}|c equals root T over rho}}.`, '100 / 0.01 = 10 000.', 'Square root.'],
          solution: [{ tex: R`c=\sqrt{100/0.01}=100`, say: 'c equals root of 100 over 0.01, which is 100', why: 'Metres per second.' }],
          solutionFinal: '100',
          truth: 'sqrt(100/Rational(1,100))',
        },
        {
          id: 'yt-f1',
          prompt: R`That string is 0.5 m long with fixed ends. What is its fundamental frequency in Hz?`,
          answer: { kind: 'numeric', value: 100, relTol: 1e-9, unit: 'Hz' },
          hints: [R`{{f_1=c/(2L)|f 1 equals c over 2 L}}.`, '100 / 1.', 'In hertz.'],
          solution: [{ tex: R`f_1=\frac{100}{2(0.5)}=100`, say: 'f 1 equals 100 over 2 times 0.5, which is 100', why: 'The longest standing wave is two string-lengths long.' }],
          solutionFinal: '100',
          truth: '100/(2*Rational(1,2))',
        },
        {
          id: 'yt-dal',
          prompt: R`On the whole line with {{c=1|c equals 1}}, {{u(x,0)=e^{-x^2}|u equals e to the minus x squared}} and {{u_t(x,0)=0|u t equals 0}}. Find {{u(0,1)|u at 0 and 1}}.`,
          answer: { kind: 'numeric', value: Math.exp(-1), relTol: 1e-4 },
          hints: ['d’Alembert with g = 0.', 'u = ½[f(−1) + f(1)].', 'Both equal e⁻¹.'],
          solution: [{ tex: R`\tfrac12(e^{-1}+e^{-1})=e^{-1}\approx0.368`, say: 'one half of e to the minus 1 plus e to the minus 1, which is e to the minus 1, about 0.368', why: 'The two halves have both arrived at x = 0.' }],
          solutionFinal: 'exp(-1)',
          truth: '(exp(-1) + exp(-1))/2',
        },
        {
          id: 'yt-cfl',
          prompt: R`Leapfrog with {{c=2|c equals 2}} and {{h=0.01|h equals 0.01}}. What is the largest stable time step?`,
          answer: { kind: 'numeric', value: 0.005, relTol: 1e-6 },
          hints: [R`{{c\Delta t/h\le1|c delta t over h at most 1}}.`, R`{{\Delta t\le h/c|delta t at most h over c}}.`, '0.01 / 2.'],
          solution: [{ tex: R`\Delta t=h/c=0.005`, say: 'delta t equals h over c, which is 0.005', why: 'Proportional to h, not h².' }],
          solutionFinal: '0.005',
          truth: 'Rational(1,100)/2',
        },
        {
          id: 'yt-missing',
          prompt: 'A string is plucked exactly at its middle. Which harmonic is completely missing?',
          answer: { kind: 'mc', options: ['The fundamental', 'The second', 'The third', 'None'], correct: 1 },
          hints: [R`{{b_n\propto\sin(n\pi p)|b n proportional to sine n pi p}}.`, 'p = 1/2.', 'sin(π) = 0 for n = 2.'],
          solution: [{ tex: R`\sin(2\pi\cdot\tfrac12)=0`, say: 'sine of 2 pi times one half is 0', why: 'All even harmonics vanish: the middle is a node of each.' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-pluck',
        title: 'Harmonics of a pluck',
        prompt: 'Write `pluck_coeffs(p, N)` returning a NumPy array of b₁..b_N for a string on [0, 1] plucked to height 1 at position p: bₙ = 2 sin(nπp) / (n²π² p(1 − p)).',
        starter: 'import numpy as np\n\ndef pluck_coeffs(p, N):\n    n = np.arange(1, N + 1)\n    return 1 / n**2\n',
        solution: 'import numpy as np\n\ndef pluck_coeffs(p, N):\n    n = np.arange(1, N + 1)\n    return 2 * np.sin(n * np.pi * p) / (n**2 * np.pi**2 * p * (1 - p))\n',
        tests: [
          'import numpy as np',
          'def test_middle():',
          '    b = pluck_coeffs(0.5, 4)',
          '    assert np.allclose(b, [8 / np.pi**2, 0, -8 / (9 * np.pi**2), 0], atol=1e-12)',
          'def test_reconstruct():',
          '    p = 0.3',
          '    b = pluck_coeffs(p, 400)',
          '    x = np.array([0.1, 0.6, 0.8])',
          '    s = (b[:, None] * np.sin(np.outer(np.arange(1, 401), np.pi * x))).sum(axis=0)',
          '    tent = np.where(x <= p, x / p, (1 - x) / (1 - p))',
          '    assert np.abs(s - tent).max() < 1e-3',
        ].join('\n'),
        hints: ['n = np.arange(1, N + 1).', 'Vectorised: np.sin(n * np.pi * p).', 'Divide by n²π²p(1 − p).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in one leapfrog step for the wave equation (ends fixed at 0).',
      template: "import numpy as np\nx = np.linspace(0, 1, 101)\nh = x[1] - x[0]\nc = 1.0\ndt = 0.8 * h / c\nC2 = (c * dt / h)**2\nprev = np.sin(np.pi * x)\ncur = np.cos(np.pi * dt) * np.sin(np.pi * x)       # exact values one step later\nnxt = np.zeros_like(cur)\nnxt[1:-1] = ⟦a⟧ * cur[1:-1] - ⟦b⟧[1:-1] + C2 * (cur[2:] - 2 * cur[1:-1] + cur[:-2])\n",
      blanks: [
        { id: 'a', answers: ['2', '2.0'], check: 'exact', width: 3, hint: 'Central difference in time: u_next − 2u + u_prev.' },
        { id: 'b', answers: ['prev'], check: 'exact', width: 5, hint: 'The value one step back.' },
      ],
      tests: ['def test_step():', '    exact = np.cos(2 * np.pi * dt) * np.sin(np.pi * x)', '    assert np.abs(nxt - exact).max() < 1e-5'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Music', title: 'Instrument design', text: 'String gauges, tensions and body shapes are chosen from wave speeds and mode frequencies.' },
        { field: 'Geophysics', title: 'Earthquake imaging', text: 'Seismic waves recorded worldwide are matched by wave simulations to map the Earth’s interior.' },
        { field: 'Medicine', title: 'Ultrasound', text: 'Echo timing with a known sound speed turns reflections into images.' },
        { field: 'Engineering', title: 'Antennas', text: 'FDTD leapfrog solves Maxwell’s equations to design antennas and phone housings.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-f1',
          title: 'Fundamental frequency',
          difficulty: 'easy',
          prompt: 'Write `fundamental(L, T, rho)` returning c/(2L) in Hz, with c = √(T/ρ).',
          starter: 'def fundamental(L, T, rho):\n    return T / rho / (2 * L)\n',
          solution: 'import math\n\ndef fundamental(L, T, rho):\n    return math.sqrt(T / rho) / (2 * L)\n',
          tests: ['def test_value():', '    assert abs(fundamental(0.5, 100, 0.01) - 100) < 1e-9', 'def test_octave():', '    assert abs(fundamental(0.25, 100, 0.01) / fundamental(0.5, 100, 0.01) - 2) < 1e-12'].join('\n'),
          hints: ['c = √(T/ρ).', 'f = c/(2L).', 'Use math.sqrt.'],
        },
        {
          id: 'pb-dal',
          title: 'd’Alembert from rest',
          difficulty: 'easy',
          prompt: 'Write `dalembert(f, x, t, c)` returning ½[f(x − ct) + f(x + ct)] for a function f (x may be a NumPy array).',
          starter: 'def dalembert(f, x, t, c):\n    return f(x)\n',
          solution: 'def dalembert(f, x, t, c):\n    return 0.5 * (f(x - c * t) + f(x + c * t))\n',
          tests: ['import numpy as np', 'def test_gauss():', '    f = lambda s: np.exp(-s**2)', '    assert abs(dalembert(f, 0.0, 1.0, 1.0) - np.exp(-1)) < 1e-12', 'def test_pde():', '    f = lambda s: np.sin(s)', '    x, t, c, e = 0.4, 0.7, 2.0, 1e-4', '    utt = (dalembert(f, x, t + e, c) - 2 * dalembert(f, x, t, c) + dalembert(f, x, t - e, c)) / e**2', '    uxx = (dalembert(f, x + e, t, c) - 2 * dalembert(f, x, t, c) + dalembert(f, x - e, t, c)) / e**2', '    assert abs(utt - c**2 * uxx) < 1e-3'].join('\n'),
          hints: ['Two shifted copies of f.', 'Shifts ±ct.', 'Average them.'],
        },
        {
          id: 'pb-leap',
          title: 'Leapfrog string solver',
          difficulty: 'medium',
          prompt: 'Write `leapfrog(u0, c, h, dt, steps)` for a string released from rest with fixed ends at 0. Raise ValueError if c·dt/h > 1. Use the half-step start u¹ = u⁰ + ½C²δ²u⁰ (δ² the second difference) and return u after `steps` steps.',
          starter: 'import numpy as np\n\ndef leapfrog(u0, c, h, dt, steps):\n    return np.array(u0, float)\n',
          solution: 'import numpy as np\n\ndef leapfrog(u0, c, h, dt, steps):\n    C2 = (c * dt / h) ** 2\n    if C2 > 1:\n        raise ValueError("CFL violated")\n    prev = np.array(u0, float)\n    prev[0] = prev[-1] = 0.0\n    if steps == 0:\n        return prev\n    cur = prev.copy()\n    cur[1:-1] += 0.5 * C2 * (prev[2:] - 2 * prev[1:-1] + prev[:-2])\n    for _ in range(steps - 1):\n        nxt = np.zeros_like(cur)\n        nxt[1:-1] = 2 * cur[1:-1] - prev[1:-1] + C2 * (cur[2:] - 2 * cur[1:-1] + cur[:-2])\n        prev, cur = cur, nxt\n    return cur\n',
          tests: [
            'import numpy as np',
            'x = np.linspace(0, 1, 201)',
            'h = x[1] - x[0]',
            'def test_mode():',
            '    dt = 0.5 * h',
            '    n = 120',
            '    u = leapfrog(np.sin(np.pi * x), 1.0, h, dt, n)',
            '    assert np.abs(u - np.cos(np.pi * n * dt) * np.sin(np.pi * x)).max() < 1e-4',
            'def test_cfl():',
            '    try:',
            '        leapfrog(np.sin(np.pi * x), 1.0, h, 1.1 * h, 5)',
            '    except ValueError:',
            '        return',
            '    assert False',
          ].join('\n'),
          hints: ['Check (c·dt/h)² ≤ 1 first.', 'First step: half the second difference (the string starts at rest).', 'Then u_next = 2u − u_prev + C²δ²u on the interior.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Partial Differential Equations: "The Wave Equation", "Vibrating String"', why: 'Separation of variables with worked examples.' },
        { source: 'MIT OpenCourseWare 18.03 "Differential Equations"', item: 'Lecture and problem set on the wave equation and d’Alembert', why: 'Exercises on travelling and standing waves.' },
        { source: 'Walter Strauss, "Partial Differential Equations: An Introduction"', item: 'Chapter 2 "Waves and Diffusions" (sections 2.1–2.2 on the wave equation, causality and energy)', why: 'Problems on d’Alembert and domains of dependence.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: where does the wave equation come from, what does d’Alembert’s formula say, and how do standing waves explain musical pitch? Use the words "characteristic", "harmonic" and "CFL".',
      quiz: [
        { id: 'qz-fret', prompt: 'Pressing a fret at the middle of a guitar string changes the pitch by…', answer: { kind: 'mc', options: ['An octave up', 'An octave down', 'Nothing', 'A fifth up'], correct: 0 }, explain: 'Halving L doubles f₁ = c/(2L).' },
        { id: 'qz-decay', prompt: 'Without damping, the normal modes of a string…', answer: { kind: 'mc', options: ['Decay exponentially', 'Oscillate forever', 'Grow', 'Travel off the string'], correct: 1 }, explain: 'T″ = −ω²T: pure oscillation.' },
        { id: 'qz-cfl', prompt: 'Halving h in an explicit wave solver changes the largest stable Δt by a factor of…', answer: { kind: 'mc', options: ['1/4', '1/2', '1', '2'], correct: 1 }, explain: 'Δt ≤ h/c.' },
      ],
    },
  ],
};

export default topic;
