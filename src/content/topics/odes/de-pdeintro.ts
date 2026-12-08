/**
 * Differential equations 3.6 — Introduction to PDEs.
 */
import type { AnimationDef, Item3D, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';

const R = String.raw;

const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) ** 2) / (2 * w * w));
/** Heat equation on the line with a Gaussian start of width w: still Gaussian, width √(w² + 2αt). */
const heatGauss = (x: number, t: number, c: number, w: number, alpha = 1) => {
  const s2 = w * w + 2 * alpha * t;
  return (w / Math.sqrt(s2)) * Math.exp(-((x - c) ** 2) / (2 * s2));
};
const erf = (x: number) => {
  // Abramowitz–Stegun 7.1.26, |error| < 1.5e-7
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
};

// ------------------------------------------------------------------ animations

function heatAnim(): AnimationDef {
  const ts = [0, 0.05, 0.2, 0.5, 1.5];
  return anim(
    'heat-movie',
    'Heat spreads and smooths',
    ts.map((t) =>
      frame(
        scene([-4, 4], [0, 1.15], [
          ...ts.filter((s) => s < t).map((s) => ({ kind: 'fn' as const, f: (x: number) => heatGauss(x, s, 0, 0.3), role: 'muted' as const, width: 1 })),
          { kind: 'fn', f: (x) => heatGauss(x, t, 0, 0.3), role: 'error', width: 3.5 },
          { kind: 'area', f: (x) => heatGauss(x, t, 0, 0.3), from: -4, to: 4, role: 'error', opacity: 0.15 },
        ], `Temperature along a rod at time ${t}.`, { xLabel: 'x', yLabel: 'u' }),
        t === 0
          ? 'A long rod, hot in the middle. u of x and t is the temperature at position x and time t: a function of two variables.'
          : t === 1.5
            ? 'The peak keeps dropping and spreading, but the area under the curve (the total heat) stays the same. Diffusion smooths everything out.'
            : `t equals ${t}: heat flows from hot to cold. The peak falls fastest where the curve bends most.`,
        t === 0 ? { tex: R`u_t=\alpha\,u_{xx}`, say: 'u t equals alpha u x x' } : undefined,
      ),
    ),
  );
}

function waveAnim(): AnimationDef {
  const ts = [0, 0.5, 1, 2, 3];
  const f0 = (x: number) => gauss(x, 0, 0.35);
  return anim(
    'wave-movie',
    'A wave splits and travels',
    ts.map((t) =>
      frame(
        scene([-4.5, 4.5], [-0.1, 1.1], [
          { kind: 'fn', f: (x) => 0.5 * (f0(x - t) + f0(x + t)), role: 'q-x', width: 3.5 },
          ...(t > 0 ? [{ kind: 'fn' as const, f: f0, role: 'muted' as const, width: 1, dash: true }] : []),
        ], `Displacement of a long string at time ${t}.`, { xLabel: 'x', yLabel: 'u' }),
        t === 0
          ? 'A long string, pulled up in the middle and released. Now u is the sideways displacement.'
          : t === 3
            ? 'Two copies of half the shape travel left and right at speed c, without changing shape. Waves carry information at a finite speed; heat does not.'
            : `t equals ${t}: the bump splits into two halves moving apart at speed c equals 1.`,
        t === 0 ? { tex: R`u_{tt}=c^2u_{xx}`, say: 'u t t equals c squared u x x' } : undefined,
      ),
    ),
  );
}

/** Laplace on the unit square with u = 1 on the top edge, 0 elsewhere: series solution. */
function plate(x: number, y: number, terms = 41): number {
  let s = 0;
  for (let n = 1; n <= terms; n += 2) s += (4 / (n * Math.PI)) * Math.sin(n * Math.PI * x) * (Math.sinh(n * Math.PI * y) / Math.sinh(n * Math.PI));
  return s;
}

function laplaceAnim(): AnimationDef {
  const s3 = (items: Item3D[], alt: string): Scene => ({ ...scene([0, 1], [0, 1], [], alt), view3d: { z: [0, 1.1], items, azimuth: -40, elevation: 30, zLabel: 'u' } });
  const f = (x: number, y: number) => Math.min(1, Math.max(0, plate(x, y)));
  return anim(
    'laplace-plate',
    'A steady state: Laplace’s equation',
    [
      frame(scene([0, 1], [0, 1], [{ kind: 'segment', a: [0, 1], b: [1, 1], role: 'error', width: 6 }, { kind: 'polyline', points: [[0, 1], [0, 0], [1, 0], [1, 1]], role: 'q-x', width: 6 }], 'A square plate with a hot top edge and cold other edges.', { size: [420, 420] }), 'A square metal plate: the top edge is held at 1 (red), the other three at 0 (blue). Wait until nothing changes any more.'),
      frame(scene([0, 1], [0, 1], [{ kind: 'contour', f, levels: [0.05, 0.1, 0.2, 0.3, 0.5, 0.7], role: 'q-a', width: 2 }, { kind: 'segment', a: [0, 1], b: [1, 1], role: 'error', width: 6 }, { kind: 'polyline', points: [[0, 1], [0, 0], [1, 0], [1, 1]], role: 'q-x', width: 6 }], 'Contours of the steady temperature.', { size: [420, 420] }), 'The steady temperature has no time derivative left: u x x plus u y y equals 0. Each point is the average of its surroundings, so there are no hot spots inside.', { tex: R`u_{xx}+u_{yy}=0`, say: 'u x x plus u y y equals 0' }),
      frame(s3([{ kind: 'surface', f, role: 'q-a', opacity: 0.75, n: 26 }], 'The steady temperature drawn as a surface.'), 'As a surface: stretched like a soap film between the edge values, as smooth as possible. Drag to rotate.'),
    ],
  );
}

function backwardReveal(): AnimationDef {
  const alpha = 1;
  const today = (x: number) => heatGauss(x, 0.3, 0, 0.3); // smooth profile today
  const ks = [20, 30, 40];
  const noise = (x: number) => 1e-3 * (Math.sin(ks[0] * x) + 0.8 * Math.sin(ks[1] * x + 1) + 0.6 * Math.sin(ks[2] * x + 2));
  const back = (x: number, tb: number) => heatGauss(x, 0.3 - tb, 0, 0.3) + 1e-3 * (Math.exp(alpha * ks[0] ** 2 * tb) * Math.sin(ks[0] * x) + 0.8 * Math.exp(alpha * ks[1] ** 2 * tb) * Math.sin(ks[1] * x + 1) + 0.6 * Math.exp(alpha * ks[2] ** 2 * tb) * Math.sin(ks[2] * x + 2));
  const tbs = [0, 0.005, 0.01, 0.02];
  return anim(
    'backward-heat',
    'Running diffusion backwards',
    tbs.map((tb) =>
      frame(
        scene([-3, 3], [-1.5, 2], [
          { kind: 'fn', f: (x) => heatGauss(x, 0.3 - tb, 0, 0.3), role: 'done', width: 1.5, dash: true },
          { kind: 'fn', f: tb === 0 ? (x) => today(x) + noise(x) : (x) => Math.max(-1.5, Math.min(2, back(x, tb))), role: 'error', width: 2, samples: 800 },
        ], `Reconstructed earlier profile ${tb} time units back.`, { xLabel: 'x', yLabel: 'u' }),
        tb === 0
          ? 'Today’s profile, measured with a tiny error: 0.1 percent wiggles, invisible here.'
          : `Going back ${tb} time units, each wiggle of frequency k is multiplied by e to the k squared t: ${sayNum(Math.exp(ks[2] ** 2 * tb), 2)} for k equals ${ks[2]}. The dashed curve is the truth; the red reconstruction drowns in amplified noise.${tb === 0.02 ? ' The backward heat equation is ill-posed.' : ''}`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const SHAPES: Record<string, { label: string; f: (x: number) => number }> = {
  bump: { label: 'one bump', f: (x) => gauss(x, 0, 0.4) },
  two: { label: 'two bumps', f: (x) => gauss(x, -1.2, 0.3) + 0.6 * gauss(x, 1.3, 0.3) },
  step: { label: 'step (hot left half)', f: (x) => (x < 0 ? 1 : 0) },
};

const pdeLab: SandboxDef = {
  id: 'pde-lab',
  title: 'Three equations, one starting shape',
  intro: R`Pick a starting profile and an equation, then move time forward. Heat ({{u_t=u_{xx}|u t equals u x x}}) smooths, waves ({{u_{tt}=u_{xx}|u t t equals u x x}}, released from rest) split and travel, transport ({{u_t+u_x=0|u t plus u x equals 0}}) just slides.`,
  choices: [
    { id: 'eq', label: 'Equation', init: 'heat', options: [{ value: 'heat', label: 'Heat (diffusion)' }, { value: 'wave', label: 'Wave' }, { value: 'transport', label: 'Transport' }] },
    { id: 'shape', label: 'Start', init: 'bump', options: Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.label })) },
  ],
  sliders: [{ id: 't', label: 'time t', min: 0, max: 3, step: 0.02, init: 0.3, role: 'q-t' }],
  render: (s) => {
    const t = s.values.t;
    const f0 = SHAPES[s.choices.shape].f;
    let u: (x: number) => number;
    if (s.choices.eq === 'wave') u = (x) => 0.5 * (f0(x - t) + f0(x + t));
    else if (s.choices.eq === 'transport') u = (x) => f0(x - t);
    else if (s.choices.shape === 'step') u = (x) => (t === 0 ? f0(x) : 0.5 * (1 - erf(x / Math.sqrt(4 * t))));
    else if (s.choices.shape === 'bump') u = (x) => (t === 0 ? f0(x) : heatGauss(x, t, 0, 0.4));
    else u = (x) => heatGauss(x, t, -1.2, 0.3) + 0.6 * heatGauss(x, t, 1.3, 0.3);
    const xs = range(-6, 6, 1201);
    const area = xs.reduce((acc, x) => acc + u(x), 0) * (12 / 1200);
    const peak = Math.max(...xs.map(u));
    const items: SceneItem[] = [{ kind: 'fn', f: f0, role: 'muted', width: 1, dash: true, samples: 400 }, { kind: 'fn', f: u, role: s.choices.eq === 'heat' ? 'error' : s.choices.eq === 'wave' ? 'q-x' : 'q-a', width: 3, samples: 400 }];
    const readouts: Readout[] = [
      { label: 'peak value', value: fmt(peak, 4), role: 'muted' },
      { label: 'area (total amount)', value: s.choices.shape === 'step' ? 'infinite domain' : fmt(area, 4), role: 'done' },
    ];
    return { scene: scene([-5, 5], [-0.1, 1.15], items, `Solution of the ${s.choices.eq} equation at time ${t}.`, { xLabel: 'x', yLabel: 'u' }), readouts };
  },
  tryThis: [
    'Heat with a step: at t > 0 the profile is smooth immediately. Heat smooths every kink instantly.',
    'Wave with a step: the jump survives and travels. Waves carry sharp features.',
    'Check that the area stays the same for heat, and for transport. For waves?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = {
  ...scene([-3, 3], [0, 1.5], [], 'Temperature along a rod as a surface over position and time: a ridge that spreads and sinks.'),
  view3d: { z: [0, 1.05], items: [{ kind: 'surface', f: (x, t) => heatGauss(x, t, 0, 0.3), role: 'error', opacity: 0.75, n: 30 }], azimuth: -35, elevation: 28, xLabel: 'x', yLabel: 't', zLabel: 'u' },
};

const topic: Topic = {
  id: 'de-pdeintro',
  course: 'odes',
  number: '3.6',
  title: 'Introduction to PDEs',
  blurb: 'Classifying PDEs; boundary and initial conditions.',
  icon: '⊞',
  prereqs: ['de-second', 'calc-partials'],
  glossary: [
    { id: 'pde', term: 'Partial differential equation (PDE)', def: 'An equation for an unknown function of several variables involving its partial derivatives, such as {{u_t=\\alpha u_{xx}|u t equals alpha u x x}}.' },
    { id: 'diffusion-eq', term: 'Heat (diffusion) equation', def: '{{u_t=\\alpha\\,u_{xx}|u t equals alpha u x x}}: temperature or concentration spreading from high to low. The model parabolic equation.' },
    { id: 'wave-eq', term: 'Wave equation', def: '{{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}}: vibrations travelling at speed c. The model hyperbolic equation.' },
    { id: 'laplace-eq', term: 'Laplace equation', def: '{{u_{xx}+u_{yy}=0|u x x plus u y y equals 0}}: steady states, where each point equals the average of its neighbours. The model elliptic equation.' },
    { id: 'elliptic', term: 'Elliptic', def: 'Second-order PDEs like Laplace’s: steady, smooth, each point influenced by the whole boundary. Discriminant B² − AC < 0.' },
    { id: 'parabolic', term: 'Parabolic', def: 'PDEs like the heat equation: evolve in time, smooth instantly, influence spreads at infinite speed. B² − AC = 0.' },
    { id: 'hyperbolic', term: 'Hyperbolic', def: 'PDEs like the wave equation: information travels at finite speed along characteristics; sharp features persist. B² − AC > 0.' },
    { id: 'dirichlet', term: 'Dirichlet condition', def: 'A boundary condition fixing the value of u, such as a rod end held at 0 °C.' },
    { id: 'neumann', term: 'Neumann condition', def: 'A boundary condition fixing the derivative across the boundary, such as {{u_x=0|u x equals 0}} for an insulated end (no heat flux).' },
    { id: 'well-posed', term: 'Well-posed', def: 'A problem with a solution that is unique and depends continuously on the data (Hadamard). The backward heat equation is not.' },
    { id: 'method-of-lines', term: 'Method of lines', def: 'Discretise space with finite differences, leaving a large system of ODEs in time, then use an ODE solver.' },
    { id: 'discrete-laplacian', term: 'Discrete Laplacian', def: '{{\\frac{u_{i+1}-2u_i+u_{i-1}}{h^2}|u i plus 1 minus 2 u i plus u i minus 1, over h squared}}: the second difference, approximating {{u_{xx}|u x x}} with error O(h²).' },
  ],
  formulas: [
    { name: 'Heat', tex: R`u_t=\alpha\,u_{xx}`, say: 'u t equals alpha u x x' },
    { name: 'Wave', tex: R`u_{tt}=c^2u_{xx}`, say: 'u t t equals c squared u x x' },
    { name: 'Laplace / Poisson', tex: R`\nabla^2u=u_{xx}+u_{yy}=0\ \ (\text{or }=f)`, say: 'the Laplacian of u, u x x plus u y y, equals 0, or f for Poisson' },
    { name: 'Classification', tex: R`Au_{xx}+2Bu_{xy}+Cu_{yy}+\dots:\ B^2-AC\ \begin{cases}<0&\text{elliptic}\\=0&\text{parabolic}\\>0&\text{hyperbolic}\end{cases}`, say: 'for A u x x plus 2 B u x y plus C u y y, B squared minus A C negative is elliptic, zero parabolic, positive hyperbolic' },
    { name: 'Second difference', tex: R`u_{xx}\approx\frac{u_{i+1}-2u_i+u_{i-1}}{h^2}`, say: 'u x x is about u i plus 1 minus 2 u i plus u i minus 1, over h squared' },
    { name: 'd’Alembert (preview)', tex: R`u(x,t)=\tfrac12\big[f(x-ct)+f(x+ct)\big]`, say: 'u of x and t equals one half of f of x minus c t plus f of x plus c t' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A long metal rod is hot in the middle. Its temperature depends on position and on time. What equation governs it, and what do you need to know to predict it?',
      scene: hookScene,
      teaser: R`The heat equation {{u_t=\alpha u_{xx}|u t equals alpha u x x}}: a [[pde|partial differential equation]]. The surface shows {{u(x,t)|u of x and t}}: the hot ridge spreads and sinks as time increases (drag to rotate). To predict it you need the starting temperature everywhere and what happens at the ends. Three model PDEs (heat, wave, Laplace) describe most of physics and engineering.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: three model equations',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'ODEs follow a few numbers in time. Temperature in a room, the shape of a vibrating string, pressure in a pipe: these are fields, with a value at every point. Their laws relate rates in time to rates in space: PDEs.' },
            { type: 'p', text: 'This needs partial derivatives (1.8) and second-order ODEs (3.3). Topics 3.7–3.9 solve the three model equations; finite differences and finite elements for PDEs follow in 6.12–6.13.' },
            { type: 'note', kind: 'compsci', text: 'Most supercomputer time goes to solving PDEs: weather and climate, aircraft aerodynamics, crash tests, oil reservoirs, nuclear fusion.' },
          ],
        },
        {
          id: 'what',
          title: 'What a PDE is',
          blocks: [
            { type: 'p', text: R`A [[pde|PDE]] relates partial derivatives of an unknown function of several variables. Notation: {{u_t=\partial u/\partial t|u t is partial u partial t}}, {{u_{xx}=\partial^2u/\partial x^2|u x x is the second partial in x}}. The order is the highest derivative; it is linear if u and its derivatives appear only to the first power.` },
            { type: 'p', text: R`A solution is a whole field: picture {{u(x,t)|u of x and t}} as a surface over the (x, t) plane, or as a movie of the profile {{u(\cdot,t)|u at time t}} changing in time.` },
          ],
        },
        {
          id: 'curv',
          title: 'What u_xx means',
          blocks: [
            { type: 'p', text: R`The second difference {{u_{i+1}-2u_i+u_{i-1}|u i plus 1 minus 2 u i plus u i minus 1}} equals twice the gap between the neighbours’ average and the point itself. So {{u_{xx}>0|u x x positive}} means the point is below its neighbours’ average (a dip), and {{u_{xx}<0|u x x negative}} means it sits above (a bump).` },
            { type: 'p', text: R`The [[diffusion-eq|heat equation]] {{u_t=\alpha u_{xx}|u t equals alpha u x x}} therefore says: dips fill in, bumps flatten. The [[wave-eq|wave equation]] {{u_{tt}=c^2u_{xx}|u t t equals c squared u x x}} says curvature accelerates the string back, like a spring at every point. The [[laplace-eq|Laplace equation]] {{u_{xx}+u_{yy}=0|u x x plus u y y equals 0}} says each point equals the average around it: nothing left to change.` },
          ],
        },
        {
          id: 'origins',
          title: 'Where they come from',
          blocks: [
            {
              type: 'list',
              items: [
                'Heat: conservation of energy plus Fourier’s law (heat flows down the temperature gradient). Also diffusion of chemicals, and the spread of probability in random walks.',
                'Wave: Newton’s law for each small piece of a taut string, membrane, or air column. Also light, sound and seismic waves.',
                'Laplace and Poisson: steady heat flow, electrostatic and gravitational potentials, incompressible irrotational flow.',
              ],
            },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: heat spreading out, a wave splitting and travelling, and the steady temperature of a plate (in 3D at the end).', anims: [heatAnim(), waveAnim(), laplaceAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-which', prompt: 'Which equation describes a vibrating guitar string?', answer: { kind: 'mc', options: ['u_t = α u_xx', 'u_tt = c² u_xx', 'u_xx + u_yy = 0', 'u_t + u_x = 0'], correct: 1 }, explain: 'The wave equation.' },
        { id: 'rc-sign', prompt: 'At a local peak of a temperature profile, u_xx < 0. Under the heat equation the peak…', answer: { kind: 'mc', options: ['Rises', 'Falls', 'Stays put', 'Moves sideways'], correct: 1 }, explain: 'u_t = α u_xx < 0: bumps flatten.' },
        { id: 'rc-avg', prompt: 'A solution of Laplace’s equation can have a strict maximum inside the region.', answer: { kind: 'mc', options: ['True', 'False'], correct: 1 }, explain: 'Each value is the average of its surroundings, so the maximum is on the boundary.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: types and conditions',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'class',
          title: 'Classification',
          blocks: [
            { type: 'p', text: R`A second-order linear PDE {{Au_{xx}+2Bu_{xy}+Cu_{yy}+\dots=0|A u x x plus 2 B u x y plus C u y y and so on equals 0}} is classified by {{B^2-AC|B squared minus A C}}, just like conic sections:` },
            {
              type: 'list',
              items: [
                R`{{B^2-AC<0|negative}}: [[elliptic]] (Laplace: A = C = 1, B = 0). Steady states; smooth solutions; every point depends on the whole boundary.`,
                R`{{B^2-AC=0|zero}}: [[parabolic]] (heat, with y = t: A = α, B = C = 0). Smoothing in time; influence spreads instantly everywhere.`,
                R`{{B^2-AC>0|positive}}: [[hyperbolic]] (wave: A = c², C = −1). Finite propagation speed; sharp fronts survive.`,
              ],
            },
            { type: 'p', text: 'The type decides what conditions make sense and which numerical methods work. It is the first thing to identify in any PDE model.' },
          ],
        },
        {
          id: 'bc',
          title: 'Initial and boundary conditions',
          blocks: [
            { type: 'p', text: R`Time-dependent PDEs need initial conditions: one for heat ({{u(x,0)|u of x and 0}}), two for waves (position and velocity), as for first- and second-order ODEs. Bounded domains also need boundary conditions on every edge:` },
            {
              type: 'list',
              items: [
                R`[[dirichlet|Dirichlet]]: the value, {{u=g|u equals g}} (an end held at fixed temperature, a clamped string).`,
                R`[[neumann|Neumann]]: the outward derivative, {{u_x=g|u x equals g}} ({{0|0}} for an insulated end or a free end).`,
                R`Robin: a mix, {{u_x+hu=g|u x plus h u equals g}} (heat lost to the air at a rate set by the surface temperature).`,
                'Periodic: the ends are glued together (a ring).',
              ],
            },
          ],
        },
        {
          id: 'wellposed',
          title: 'Well-posed problems',
          blocks: [
            { type: 'p', text: R`Hadamard: a problem is [[well-posed]] if a solution exists, is unique, and changes only a little when the data change a little. Heat forward in time with an initial and boundary conditions is well-posed. Heat backward in time is not: a wiggle of frequency k is damped by {{e^{-\alpha k^2t}|e to the minus alpha k squared t}} going forward, so going backward it is amplified by {{e^{\alpha k^2t}|e to the alpha k squared t}}.` },
            { type: 'p', text: 'Ill-posed problems are common in practice (deblurring images, finding an earthquake source, reconstructing past temperatures). They need regularisation: extra assumptions that tame the amplification (2.9).' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: pdeLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'You measure today’s temperature profile very accurately (errors of 0.1%) and run the heat equation backwards a short time to find the earlier profile. The reconstruction is…',
      answer: { kind: 'mc', options: ['Accurate to about 0.1%', 'Slightly less accurate', 'Swamped by amplified noise', 'Exact'], correct: 2 },
      reveal: backwardReveal(),
      explain: R`Forward diffusion damps a wiggle of frequency k by {{e^{-\alpha k^2t}|e to the minus alpha k squared t}}; backward, it multiplies it by {{e^{\alpha k^2t}|e to the alpha k squared t}}. Fine-scale noise has large k, so it explodes. The backward heat equation is ill-posed: tiny data errors cause huge solution errors.`,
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
          title: 'From PDE to many ODEs',
          blocks: [
            { type: 'p', text: R`Put grid points {{x_i=ih|x i equals i h}} along the rod and replace {{u_{xx}|u x x}} by the [[discrete-laplacian|second difference]], with error {{O(h^2)|order h squared}}. The heat equation becomes a system of ODEs, one per grid point: {{u_i'=\alpha(u_{i+1}-2u_i+u_{i-1})/h^2|u i prime equals alpha times the second difference over h squared}}. This is the [[method-of-lines|method of lines]].` },
            { type: 'p', text: R`That system is stiff: its eigenvalues range from about {{-\alpha\pi^2|minus alpha pi squared}} to {{-4\alpha/h^2|minus 4 alpha over h squared}}. Explicit Euler needs {{\Delta t\le h^2/(2\alpha)|delta t at most h squared over 2 alpha}}: halving h quarters the allowed time step. Implicit methods remove the limit (6.12).` },
            { type: 'p', text: 'Sizes grow fast: 1000 points per direction is 10³ unknowns in 1D, 10⁶ in 2D and 10⁹ in 3D. Hence sparse matrices (2.10), iterative solvers (6.8) and parallel computers.' },
            { type: 'note', kind: 'compsci', text: 'Always check a PDE code against an exact solution (like e^(−απ²t) sin πx for heat) and confirm the error falls like h² when you refine the grid.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.integrate import solve_ivp\n\nalpha, N = 1.0, 50\nx = np.linspace(0, 1, N + 1)\nh = x[1] - x[0]\n\ndef rhs(t, u):                      # method of lines, u = 0 at both ends\n    du = np.zeros_like(u)\n    du[1:-1] = alpha * (u[2:] - 2 * u[1:-1] + u[:-2]) / h**2\n    return du\n\nu0 = np.sin(np.pi * x)\nsol = solve_ivp(rhs, (0, 0.1), u0, method='BDF', rtol=1e-8, atol=1e-10)\nexact = np.exp(-np.pi**2 * alpha * 0.1) * np.sin(np.pi * x)\nprint(np.abs(sol.y[:, -1] - exact).max())   # about 1e-4: the O(h^2) space error", say: 'The method of lines turns the heat equation on 51 grid points into ODEs: the interior rates are the second differences, and the ends are held at 0. solve i v p with the stiff BDF method matches the exact solution e to the minus pi squared alpha t sine pi x to about 10 to the minus 4, the size of the h squared space error.' },
            { type: 'note', kind: 'python', text: 'NumPy slices make the second difference one line: u[2:] − 2u[1:-1] + u[:-2] lines up each point with its right and left neighbours.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting boundary conditions, or imposing too many.',
                'Giving the wave equation only an initial position (it also needs a velocity).',
                'Mixing up Dirichlet (value) and Neumann (flux) conditions.',
                'Taking an explicit time step larger than h²/(2α) and watching the solution explode.',
                'Trying to solve an ill-posed problem (like backward heat) directly.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Weather and ocean models are hyperbolic–parabolic systems on the sphere, advanced in time with carefully chosen steps.' },
            { type: 'p', text: 'Electronics thermal design solves the heat equation in 3D chips and boards to find hot spots.' },
            { type: 'p', text: 'Seismic imaging solves the wave equation through models of the Earth, millions of times, to locate oil, gas and faults.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'PDEs govern fields; u_xx measures how a point differs from its neighbours.',
                'Heat smooths (parabolic), waves travel (hyperbolic), Laplace is steady (elliptic): B² − AC decides.',
                'Initial conditions in time (one for heat, two for waves) plus boundary conditions (Dirichlet, Neumann, Robin, periodic).',
                'Well-posedness matters: backward heat amplifies noise without limit.',
                'Numerically: discretise space (method of lines), beware stiffness and the h² time-step limit.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`(a) Classify {{u_{xx}+4u_{xy}+3u_{yy}=0|u x x plus 4 u x y plus 3 u y y equals 0}}. (b) Check that {{u=e^{-t}\sin x|u equals e to the minus t sine x}} solves {{u_t=u_{xx}|u t equals u x x}}.`,
      lines: [
        { tex: R`A=1,\ 2B=4\Rightarrow B=2,\ C=3`, say: 'A equals 1, B equals 2, C equals 3', why: 'Careful: the u_xy coefficient is 2B.' },
        { tex: R`B^2-AC=4-3=1>0\ \Rightarrow\ \text{hyperbolic}`, say: 'B squared minus A C equals 1, positive: hyperbolic', why: 'Like the wave equation: two families of characteristics.' },
        { tex: R`u_t=-e^{-t}\sin x,\quad u_{xx}=-e^{-t}\sin x`, say: 'u t equals minus e to the minus t sine x, and u x x equals the same', why: 'Differentiate once in t, twice in x.' },
        { tex: R`u_t=u_{xx}\ \checkmark`, say: 'so u t equals u x x', why: 'A single Fourier mode decaying in time: the building block of 3.7.' },
      ],
      takeaway: 'Read off A, B (half the mixed coefficient) and C, then use the sign of B² − AC. Verify candidate solutions by differentiating.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-class',
          prompt: R`Classify {{u_{xx}-4u_{xy}+4u_{yy}=0|u x x minus 4 u x y plus 4 u y y equals 0}}.`,
          answer: { kind: 'mc', options: ['Elliptic', 'Parabolic', 'Hyperbolic', 'Not second order'], correct: 1 },
          hints: ['A = 1, 2B = −4, C = 4.', 'B = −2.', 'B² − AC = 4 − 4.'],
          solution: [{ tex: R`B^2-AC=4-4=0`, say: 'B squared minus A C equals 0', why: 'Parabolic, like the heat equation.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-alpha',
          prompt: R`{{u=e^{-4t}\sin(2x)|u equals e to the minus 4 t sine 2 x}} solves {{u_t=\alpha u_{xx}|u t equals alpha u x x}}. What is {{\alpha|alpha}}?`,
          answer: { kind: 'numeric', value: 1, relTol: 1e-9 },
          hints: [R`{{u_t=-4u|u t equals minus 4 u}}.`, R`{{u_{xx}=-4u|u x x equals minus 4 u}}.`, 'Compare.'],
          solution: [{ tex: R`-4u=\alpha(-4u)\Rightarrow\alpha=1`, say: 'minus 4 u equals alpha times minus 4 u, so alpha equals 1', why: 'Mode sin(kx) decays at rate αk².' }],
          solutionFinal: '1',
          truth: 'diff(exp(-4*t)*sin(2*x), t) / diff(exp(-4*t)*sin(2*x), x, 2)',
        },
        {
          id: 'yt-ic',
          prompt: 'How many initial conditions (functions of x) does the wave equation need?',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['It is second order in time.', 'Like x″ = −x needs position and velocity.', 'u(x, 0) and u_t(x, 0).'],
          solution: [{ tex: R`u(x,0)=f(x),\quad u_t(x,0)=g(x)`, say: 'u of x and 0 equals f, and u t of x and 0 equals g', why: 'Initial shape and initial velocity.' }],
          solutionFinal: '2',
          truth: '2',
        },
        {
          id: 'yt-lap',
          prompt: R`Grid values {{1,\ 4,\ 9|1, 4, 9}} at spacing {{h=1|h equals 1}}. What is the second difference at the middle point?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: [R`{{(u_{i+1}-2u_i+u_{i-1})/h^2|u i plus 1 minus 2 u i plus u i minus 1 over h squared}}.`, '9 − 8 + 1.', 'The values are x² at x = 1, 2, 3; u_xx = 2 exactly.'],
          solution: [{ tex: R`\frac{9-2\cdot4+1}{1}=2`, say: '9 minus 8 plus 1, which is 2', why: 'Exact for quadratics.' }],
          solutionFinal: '2',
          truth: '9 - 2*4 + 1',
        },
        {
          id: 'yt-neumann',
          prompt: 'The left end of a rod is perfectly insulated. Which boundary condition is that?',
          answer: { kind: 'mc', options: ['u = 0', 'u_x = 0', 'u_t = 0', 'u = 1'], correct: 1 },
          hints: ['Insulated means no heat flows across.', 'Heat flux is proportional to −u_x.', 'So the derivative is zero.'],
          solution: [{ tex: R`u_x(0,t)=0`, say: 'u x at 0 equals 0', why: 'A Neumann condition.' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-d2',
        title: 'The second difference',
        prompt: 'Write `second_difference(u, h)` for a NumPy array u of values on a uniform grid, returning the array of (u[i+1] − 2u[i] + u[i−1]) / h² at the interior points (length len(u) − 2). Use slicing, no loops.',
        starter: 'import numpy as np\n\ndef second_difference(u, h):\n    return np.diff(u) / h\n',
        solution: 'import numpy as np\n\ndef second_difference(u, h):\n    u = np.asarray(u, dtype=float)\n    return (u[2:] - 2 * u[1:-1] + u[:-2]) / h**2\n',
        tests: [
          'import numpy as np',
          'def test_quadratic():',
          '    x = np.linspace(0, 1, 11)',
          '    assert np.allclose(second_difference(3 * x**2, x[1] - x[0]), 6)',
          'def test_sine_order():',
          '    errs = []',
          '    for n in (20, 40):',
          '        x = np.linspace(0, np.pi, n + 1)',
          '        d = second_difference(np.sin(x), x[1] - x[0])',
          '        errs.append(np.abs(d + np.sin(x[1:-1])).max())',
          '    assert 3.8 < errs[0] / errs[1] < 4.2',
        ].join('\n'),
        hints: ['u[2:] is the right neighbour of u[1:-1], u[:-2] the left.', 'Combine them with weights 1, −2, 1.', 'Divide by h².'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in a method-of-lines right-hand side for the heat equation with u = 0 at both ends.',
      template: "import numpy as np\nfrom scipy.integrate import solve_ivp\nalpha, N = 1.0, 40\nx = np.linspace(0, 1, N + 1)\nh = x[1] - x[0]\ndef rhs(t, u):\n    du = np.zeros_like(u)\n    du[1:-1] = alpha * (u[2:] - 2 * u[1:-1] + u[⟦left⟧]) / h**2\n    return du\nsol = solve_ivp(rhs, (0, 0.1), np.sin(np.pi * x), method='⟦m⟧', rtol=1e-8, atol=1e-10)\n",
      blanks: [
        { id: 'left', answers: [':-2'], check: 'exact', width: 4, hint: 'The left neighbours of the interior points.' },
        { id: 'm', answers: ['BDF', 'Radau', 'LSODA'], check: 'exact', width: 6, hint: 'A stiff (implicit) method.' },
      ],
      tests: ['def test_exact():', '    exact = np.exp(-np.pi**2 * 0.1) * np.sin(np.pi * x)', '    assert np.abs(sol.y[:, -1] - exact).max() < 5e-4'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Climate science', title: 'Earth system models', text: 'Coupled PDEs for air, ocean, ice and heat are solved on global grids for centuries of simulated time.' },
        { field: 'Electronics', title: 'Thermal design', text: 'The heat equation in chips and boards locates hot spots before hardware is built.' },
        { field: 'Geophysics', title: 'Seismic imaging', text: 'The wave equation is solved through Earth models to image the subsurface.' },
        { field: 'Image processing', title: 'Diffusion filters', text: 'Running the heat equation on an image blurs noise; running it backwards is ill-posed deblurring.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-class',
          title: 'Classify a PDE',
          difficulty: 'easy',
          prompt: 'Write `classify(a, b, c)` for a u_xx + b u_xy + c u_yy (note: b is the full mixed coefficient, so B = b/2), returning "elliptic", "parabolic" or "hyperbolic".',
          starter: 'def classify(a, b, c):\n    d = b * b - a * c\n    return "elliptic" if d < 0 else "hyperbolic"\n',
          solution: 'def classify(a, b, c):\n    d = (b / 2) ** 2 - a * c\n    if d < 0:\n        return "elliptic"\n    if d == 0:\n        return "parabolic"\n    return "hyperbolic"\n',
          tests: ['def test_cases():', '    assert classify(1, 0, 1) == "elliptic"', '    assert classify(1, 4, 3) == "hyperbolic"', '    assert classify(1, -4, 4) == "parabolic"', '    assert classify(1, 0, -1) == "hyperbolic"'].join('\n'),
          hints: ['B is half the mixed coefficient.', 'Compute B² − AC.', 'Three cases by sign.'],
        },
        {
          id: 'pb-lap2d',
          title: 'Five-point Laplacian',
          difficulty: 'easy',
          prompt: 'Write `laplacian(U, h)` for a 2D NumPy array of grid values, returning (U[i+1,j] + U[i−1,j] + U[i,j+1] + U[i,j−1] − 4U[i,j]) / h² at all interior points (shape (m − 2, n − 2)).',
          starter: 'import numpy as np\n\ndef laplacian(U, h):\n    return np.zeros((U.shape[0] - 2, U.shape[1] - 2))\n',
          solution: 'import numpy as np\n\ndef laplacian(U, h):\n    U = np.asarray(U, float)\n    return (U[2:, 1:-1] + U[:-2, 1:-1] + U[1:-1, 2:] + U[1:-1, :-2] - 4 * U[1:-1, 1:-1]) / h**2\n',
          tests: ['import numpy as np', 'def test_quadratic():', '    x = np.linspace(0, 1, 11)', '    X, Y = np.meshgrid(x, x, indexing="ij")', '    assert np.allclose(laplacian(X**2 + 3 * Y**2, x[1] - x[0]), 8)', 'def test_harmonic():', '    x = np.linspace(0, 1, 21)', '    X, Y = np.meshgrid(x, x, indexing="ij")', '    assert np.abs(laplacian(X**2 - Y**2, x[1] - x[0])).max() < 1e-9'].join('\n'),
          hints: ['Four shifted slices for the neighbours.', 'Subtract 4 times the centre slice U[1:-1, 1:-1].', 'Divide by h².'],
        },
        {
          id: 'pb-explicit',
          title: 'Explicit heat solver with a stability check',
          difficulty: 'medium',
          prompt: 'Write `heat_explicit(u0, alpha, h, dt, steps)` advancing u_t = α u_xx with explicit Euler and u = 0 at both ends (keep u0’s end values at 0). Raise ValueError if dt > h²/(2α) (unstable). Return the final array.',
          starter: 'import numpy as np\n\ndef heat_explicit(u0, alpha, h, dt, steps):\n    u = np.array(u0, float)\n    for _ in range(steps):\n        u[1:-1] = u[1:-1] + dt * alpha * (u[2:] - u[:-2]) / h\n    return u\n',
          solution: 'import numpy as np\n\ndef heat_explicit(u0, alpha, h, dt, steps):\n    if dt > h * h / (2 * alpha):\n        raise ValueError("unstable time step")\n    u = np.array(u0, float)\n    u[0] = u[-1] = 0.0\n    for _ in range(steps):\n        u[1:-1] = u[1:-1] + dt * alpha * (u[2:] - 2 * u[1:-1] + u[:-2]) / h**2\n    return u\n',
          tests: [
            'import numpy as np',
            'x = np.linspace(0, 1, 51)',
            'h = x[1] - x[0]',
            'def test_decay():',
            '    dt = 0.4 * h * h',
            '    steps = int(round(0.05 / dt))',
            '    u = heat_explicit(np.sin(np.pi * x), 1.0, h, dt, steps)',
            '    exact = np.exp(-np.pi**2 * steps * dt) * np.sin(np.pi * x)',
            '    assert np.abs(u - exact).max() < 1e-3',
            'def test_unstable():',
            '    try:',
            '        heat_explicit(np.sin(np.pi * x), 1.0, h, 0.6 * h * h, 10)',
            '    except ValueError:',
            '        return',
            '    assert False',
          ].join('\n'),
          hints: ['Check dt against h²/(2α) first.', 'Update only the interior: u[1:-1] += dt·α·(second difference).', 'Use the full second difference (u[2:] − 2u[1:-1] + u[:-2]) / h².'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Partial Differential Equations: "The Heat Equation", "The Wave Equation", "Terminology", "Boundary Value Problems"', why: 'Derivations and boundary conditions with examples.' },
        { source: '3Blue1Brown (YouTube)', item: '"But what is a partial differential equation?" (DE2)', why: 'The heat equation and second derivatives, visually.' },
        { source: 'Walter Strauss, "Partial Differential Equations: An Introduction"', item: 'Chapter 1 "Where PDEs come from" (sections on initial and boundary conditions, well-posed problems, types of second-order equations)', why: 'Exercises on derivations and classification.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what do the heat, wave and Laplace equations describe, how are second-order PDEs classified, and which conditions make a problem well-posed? Use the words "boundary", "diffusion" and "hyperbolic".',
      quiz: [
        { id: 'qz-type', prompt: 'Laplace’s equation is…', answer: { kind: 'mc', options: ['Elliptic', 'Parabolic', 'Hyperbolic', 'First order'], correct: 0 }, explain: 'A = C = 1, B = 0: B² − AC = −1 < 0.' },
        { id: 'qz-speed', prompt: 'Which equation has a finite speed of propagation?', answer: { kind: 'mc', options: ['Heat', 'Wave', 'Laplace', 'All of them'], correct: 1 }, explain: 'Hyperbolic: speed c. Heat spreads instantly (with tiny tails).' },
        { id: 'qz-dt', prompt: 'Explicit Euler for the heat equation: halving h changes the largest stable time step by a factor of…', answer: { kind: 'mc', options: ['2', '1/2', '1/4', '1'], correct: 2 }, explain: 'Δt ≤ h²/(2α).' },
      ],
    },
  ],
};

export default topic;
