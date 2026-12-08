/**
 * Differential equations 3.2 — First-order ODEs.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { type F1, rk4Path, slopeField } from '../../ode';

const R = String.raw;

const logisticExact = (r: number, K: number, P0: number) => (t: number) => K / (1 + ((K - P0) / P0) * Math.exp(-r * t));
const harvest = (r: number, K: number, H: number): F1 => (_t, P) => (P > 0 ? r * P * (1 - P / K) - H : 0);

// ------------------------------------------------------------------ animations

function logisticAnim(): AnimationDef {
  const r = 0.8, K = 100;
  const P0s = [5, 30, 140, 100];
  const tr: [number, number] = [0, 12], yr: [number, number] = [0, 160];
  const f: F1 = (_t, P) => r * P * (1 - P / K);
  return anim(
    'logistic',
    'Logistic growth: fast, then levelling off',
    P0s.map((P0, k) =>
      frame(
        scene(tr, yr, [
          ...slopeField(f, tr, yr, 14, 10),
          { kind: 'hline', y: K, role: 'done', dash: true, label: 'K = 100' },
          ...P0s.slice(0, k + 1).map((p, i) => ({ kind: 'fn' as const, f: logisticExact(r, K, p), from: 0, to: 12, role: (i === k ? 'q-f' : 'q-a') as SceneItem['role'], width: i === k ? 3.5 : 2 })),
        ], `Logistic curve starting at ${P0}.`, { xLabel: 't', yLabel: 'P' }),
        P0 === 5
          ? 'A small population grows almost exponentially at first. As it nears the carrying capacity K equals 100, crowding slows it, and it levels off: an S-shaped curve.'
          : P0 === 140
            ? 'Start above capacity and the population shrinks back to K.'
            : P0 === 100
              ? 'Start exactly at K and nothing changes: K is a stable equilibrium. Every positive start ends there.'
              : `Start at ${P0}: the same S-curve, shifted in time.`,
        { tex: R`P(t)=\frac{K}{1+\frac{K-P_0}{P_0}e^{-rt}}`, say: 'P of t equals K over 1 plus K minus P 0 over P 0 times e to the minus r t' },
      ),
    ),
  );
}

function tankAnim(): AnimationDef {
  const Qs = [10, 0, 35];
  const tr: [number, number] = [0, 100], yr: [number, number] = [0, 40];
  const f: F1 = (_t, Q) => 1 - Q / 20;
  return anim(
    'tank',
    'A tank of brine: steady state plus transient',
    Qs.map((Q0, k) =>
      frame(
        scene(tr, yr, [
          ...slopeField(f, tr, yr, 14, 10),
          { kind: 'hline', y: 20, role: 'done', dash: true, label: 'steady state 20 kg' },
          ...Qs.slice(0, k + 1).map((q, i) => ({ kind: 'fn' as const, f: (t: number) => 20 + (q - 20) * Math.exp(-t / 20), role: (i === k ? 'q-f' : 'q-a') as SceneItem['role'], width: i === k ? 3.5 : 2 })),
        ], `Salt in the tank starting from ${Q0} kilograms.`, { xLabel: 't (min)', yLabel: 'Q (kg)' }),
        k === 0
          ? 'Brine with 0.2 kg of salt per litre flows into a 100-litre tank at 5 litres per minute; the mixture flows out at the same rate. Starting with 10 kg, the salt climbs towards 20 kg.'
          : k === 1
            ? 'Starting with pure water: same equation, same steady state. The difference from 20 kg decays like e to the minus t over 20.'
            : 'Starting with 35 kg the salt falls to 20. Solution = steady state (20) + transient (a decaying exponential).',
        { tex: R`Q(t)=20+(${Q0}-20)e^{-t/20}`, say: `Q of t equals 20 plus ${Q0 - 20} times e to the minus t over 20` },
      ),
    ),
  );
}

function separateAnim(): AnimationDef {
  const g = (t: number) => Math.exp(t * t / 2);
  return anim(
    'separation',
    'Separation of variables, step by step',
    [
      frame(scene([-2, 2], [0, 6], [...slopeField((t, y) => t * y, [-2, 2], [0, 6], 14, 10)], 'Direction field of y prime equals t y.'), 'The equation y prime equals t y: the slope is the product of a function of t and a function of y. That makes it separable.', { tex: R`\frac{dy}{dt}=t\,y`, say: 'd y by d t equals t y' }),
      frame(scene([-2, 2], [0, 6], [...slopeField((t, y) => t * y, [-2, 2], [0, 6], 14, 10)], 'The same field.'), 'Move everything with y to one side and everything with t to the other, then integrate both sides.', { tex: R`\int\frac{dy}{y}=\int t\,dt\ \Rightarrow\ \ln|y|=\frac{t^2}{2}+C`, say: 'the integral of d y over y equals the integral of t d t, so ln of y equals t squared over 2 plus C' }),
      frame(scene([-2, 2], [0, 6], [...slopeField((t, y) => t * y, [-2, 2], [0, 6], 14, 10), ...[0.3, 0.6, 1].map((c, i) => ({ kind: 'fn' as const, f: (t: number) => c * g(t), role: (i === 2 ? 'q-f' : 'q-a') as SceneItem['role'], width: i === 2 ? 3.5 : 2 }))], 'U-shaped solution curves following the field.'), 'Exponentiate: y equals A e to the t squared over 2. The curves follow the field exactly.', { tex: R`y=Ae^{t^2/2}`, say: 'y equals A e to the t squared over 2' }),
    ],
  );
}

function harvestReveal(): AnimationDef {
  const r = 0.5, K = 100;
  const Hs = [10, 12, 12.5, 14];
  return anim(
    'harvest',
    'Harvesting past the limit',
    Hs.map((H, k) =>
      frame(
        scene([0, 40], [0, 110], [
          ...Hs.slice(0, k + 1).map((h, i) => ({ kind: 'polyline' as const, points: rk4Path(harvest(r, K, h), 0, 100, 40, 400).filter((p) => p[1] >= 0), role: (i === k ? (h > 12.5 ? 'error' : 'q-f') : 'muted') as SceneItem['role'], width: i === k ? 3.5 : 1.5 })),
          { kind: 'hline', y: 50, role: 'muted', dash: true },
        ], `Population under harvest ${H} per year.`, { xLabel: 't (years)', yLabel: 'P' }),
        H < 12.5
          ? `Harvest ${H} per year: the population settles at ${fmt(50 + Math.sqrt(2500 - 200 * H), 4)}, where natural growth exactly replaces the catch.`
          : H === 12.5
            ? 'Harvest 12.5, the maximum sustainable yield: the stable and unstable equilibria merge at 50, and the population creeps down towards it.'
            : 'Harvest 14, just 12 percent more: no equilibrium is left. The population declines, slowly at first, then collapses to zero in under 30 years.',
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const harvestLab: SandboxDef = {
  id: 'harvest-lab',
  title: 'Logistic growth with harvesting',
  intro: R`A fish population follows {{P'=rP\left(1-\frac PK\right)-H|P prime equals r P times 1 minus P over K, minus H}}: logistic growth minus a constant catch H. Change the parameters and watch the equilibria (dashed) appear, move and vanish.`,
  sliders: [
    { id: 'r', label: 'growth rate r', min: 0.1, max: 1.5, step: 0.05, init: 0.5, role: 'q-f' },
    { id: 'K', label: 'carrying capacity K', min: 20, max: 200, step: 5, init: 100, role: 'done' },
    { id: 'H', label: 'harvest H per year', min: 0, max: 40, step: 0.5, init: 8, role: 'error' },
    { id: 'P0', label: 'starting population', min: 1, max: 200, step: 1, init: 100, role: 'active' },
  ],
  render: (s) => {
    const { r, K, H, P0 } = s.values;
    const f = harvest(r, K, H);
    const path = rk4Path(f, 0, P0, 40, 500).map((p) => [p[0], Math.max(0, p[1])] as Pt);
    const disc = 1 - (4 * H) / (r * K);
    const eq = disc >= 0 ? [(K / 2) * (1 + Math.sqrt(disc)), (K / 2) * (1 - Math.sqrt(disc))] : [];
    const items: SceneItem[] = [...slopeField(f, [0, 40], [0, 220], 14, 10), ...eq.map((e, i) => ({ kind: 'hline' as const, y: e, role: (i === 0 ? 'done' : 'error') as SceneItem['role'], dash: true })), { kind: 'polyline', points: path, role: 'q-f', width: 3 }];
    const final = path[path.length - 1][1];
    const readouts: Readout[] = [
      { label: 'max sustainable harvest rK/4', value: fmt((r * K) / 4, 4), role: 'muted' },
      { label: 'equilibria', value: eq.length ? `${fmt(eq[0], 4)} (stable), ${fmt(eq[1], 4)} (unstable)` : 'none: collapse', role: eq.length ? 'done' : 'error' },
      { label: 'P at t = 40', value: fmt(final, 4), role: 'q-f' },
    ];
    return { scene: scene([0, 40], [0, 220], items, `Population curve with harvest ${H}.`, { xLabel: 't (years)', yLabel: 'P' }), readouts };
  },
  tryThis: [
    'With r = 0.5 and K = 100, raise H slowly. At what H do the two dashed lines meet and disappear?',
    'Set H = 10 and start the population at 20. Below the unstable equilibrium it dies out even though the harvest is sustainable from 100.',
    'Double K. How does the maximum sustainable harvest change?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 100], [0, 40], [
  { kind: 'fn', f: (t) => 20 - 10 * Math.exp(-t / 20), from: 0, to: 30, role: 'q-f', width: 3.5 },
  { kind: 'fn', f: (t) => 20 - 10 * Math.exp(-t / 20), from: 30, to: 100, role: 'q-f', width: 1.5, dash: true },
  { kind: 'point', at: [0, 10], role: 'active', r: 6, label: '10 kg', labelDir: 'ne' },
  { kind: 'point', at: [30, 20 - 10 * Math.exp(-1.5)], role: 'active', r: 6, label: '?', labelDir: 'se' },
  { kind: 'label', at: [55, 33], text: 'brine in, mixture out', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Salt in a tank climbing from 10 kilograms.', { xLabel: 't (min)', yLabel: 'salt (kg)' });

const topic: Topic = {
  id: 'de-first',
  course: 'odes',
  number: '3.2',
  title: 'First-order ODEs',
  blurb: 'Separable, linear, integrating factors; growth and cooling.',
  icon: '⤴',
  prereqs: ['de-intro', 'calc-techniques'],
  glossary: [
    { id: 'separable-ode', term: 'Separable equation', def: 'An ODE of the form {{y\'=g(t)h(y)|y prime equals g of t times h of y}}. Divide by h(y) and integrate both sides.' },
    { id: 'linear-first-order', term: 'Linear first-order equation', def: '{{y\'+p(t)y=q(t)|y prime plus p of t y equals q of t}}: y and y′ appear only to the first power, multiplied by functions of t.' },
    { id: 'integrating-factor', term: 'Integrating factor', def: '{{\\mu(t)=e^{\\int p\\,dt}|mu equals e to the integral of p}}. Multiplying a linear equation by μ turns its left side into {{(\\mu y)\'|the derivative of mu y}}, which can be integrated directly.' },
    { id: 'logistic-equation', term: 'Logistic equation', def: '{{P\'=rP(1-P/K)|P prime equals r P times 1 minus P over K}}: growth that slows as the population approaches its carrying capacity K.' },
    { id: 'carrying-capacity', term: 'Carrying capacity', def: 'The population K that an environment can sustain: the stable equilibrium of the logistic equation.' },
    { id: 'steady-state-solution', term: 'Steady state and transient', def: 'For many linear equations the solution is a steady part, which persists, plus a transient part, which decays away.' },
    { id: 'saddle-node', term: 'Saddle-node bifurcation', def: 'When a parameter passes a critical value, a stable and an unstable equilibrium collide and vanish together, like the harvested population at H = rK/4.' },
  ],
  formulas: [
    { name: 'Separable', tex: R`\frac{dy}{dt}=g(t)h(y)\ \Rightarrow\ \int\frac{dy}{h(y)}=\int g(t)\,dt`, say: 'd y by d t equals g of t h of y, so the integral of d y over h of y equals the integral of g of t d t' },
    { name: 'Integrating factor', tex: R`y'+py=q,\ \ \mu=e^{\int p\,dt}\ \Rightarrow\ (\mu y)'=\mu q`, say: 'for y prime plus p y equals q, with mu equal to e to the integral of p, the derivative of mu y equals mu q' },
    { name: 'Constant coefficients', tex: R`y'+ay=b\ \Rightarrow\ y=\frac ba+\Big(y_0-\frac ba\Big)e^{-at}`, say: 'y prime plus a y equals b gives y equals b over a plus y 0 minus b over a times e to the minus a t' },
    { name: 'Logistic', tex: R`P(t)=\frac{K}{1+\frac{K-P_0}{P_0}e^{-rt}}`, say: 'P of t equals K over 1 plus K minus P 0 over P 0 times e to the minus r t' },
    { name: 'Half-life', tex: R`y'=-ky\ \Rightarrow\ t_{1/2}=\frac{\ln2}{k}`, say: 'for y prime equals minus k y, the half-life is ln 2 over k' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A 100 L tank holds 10 kg of dissolved salt. Brine with 0.2 kg/L flows in at 5 L/min, and the mixture flows out at the same rate. How much salt is there after 30 minutes?',
      scene: hookScene,
      teaser: R`About 17.8 kg. Salt comes in at 1 kg/min and leaves at {{Q/20|Q over 20}} kg/min, so {{Q'=1-Q/20|Q prime equals 1 minus Q over 20}}: a [[linear-first-order|linear]] first-order equation. This topic solves the two big families of first-order equations by hand (separable and linear), and shows what the formulas reveal that a plot alone may not: a fish stock that collapses when the catch passes a sharp threshold.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: separable equations',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Section 3.1 described ODEs and solved them by following direction fields. For two important families, integration techniques (1.6) give exact formulas, which show how the solution depends on every parameter at once.' },
            { type: 'p', text: 'Next: second-order equations and oscillators (3.3), then systems (3.4). Exact solutions also serve as tests for numerical solvers (6.10).' },
            { type: 'note', kind: 'compsci', text: 'Code verification uses problems with known exact solutions: if your solver doesn’t reproduce 20 + (Q₀ − 20)e^(−t/20), it has a bug.' },
          ],
        },
        {
          id: 'sep',
          title: 'Separate and integrate',
          blocks: [
            { type: 'p', text: R`An equation is [[separable-ode|separable]] if {{y'=g(t)h(y)|y prime equals g of t times h of y}}. Treat {{dy/dt|d y by d t}} as a fraction, put all the y’s on one side, and integrate:` },
            { type: 'eq', eq: { tex: R`\int\frac{dy}{h(y)}=\int g(t)\,dt+C`, say: 'the integral of d y over h of y equals the integral of g of t d t plus C', label: 'separation of variables' } },
            { type: 'p', text: R`Example: {{y'=ty|y prime equals t y}}. Then {{\int dy/y=\int t\,dt|the integral of d y over y equals the integral of t d t}}, so {{\ln|y|=t^2/2+C|ln of y equals t squared over 2 plus C}} and {{y=Ae^{t^2/2}|y equals A e to the t squared over 2}}.` },
          ],
        },
        {
          id: 'growth',
          title: 'Growth and decay',
          blocks: [
            { type: 'p', text: R`{{y'=ky|y prime equals k y}} separates to {{y=y_0e^{kt}|y equals y 0 e to the k t}}. For decay ({{k<0|k negative}}), the time to halve is {{\ln2/|k||ln 2 over the size of k}}, independent of the starting amount: radioactive decay, drug elimination, discharging capacitors.` },
          ],
        },
        {
          id: 'logistic',
          title: 'The logistic equation',
          blocks: [
            { type: 'p', text: R`Unlimited exponential growth is unrealistic. The [[logistic-equation|logistic equation]] {{P'=rP(1-P/K)|P prime equals r P times 1 minus P over K}} slows growth as P approaches the [[carrying-capacity|carrying capacity]] K. Separating with partial fractions (1.6) gives` },
            { type: 'eq', eq: { tex: R`P(t)=\frac{K}{1+\frac{K-P_0}{P_0}e^{-rt}}`, say: 'P of t equals K over 1 plus K minus P 0 over P 0 times e to the minus r t', label: 'logistic solution' } },
            { type: 'p', text: R`An S-curve: fastest growth at {{P=K/2|P equals K over 2}}, where the rate is {{rK/4|r K over 4}}. It describes populations, the spread of a technology and of an epidemic’s early phase.` },
          ],
        },
        {
          id: 'lost',
          title: 'Do not lose solutions',
          blocks: [
            { type: 'note', kind: 'pitfall', text: 'Dividing by h(y) assumes h(y) ≠ 0. The constant solutions where h(y) = 0 (equilibria like y = 0 or P = K) must be added back by hand.' },
            { type: 'p', text: R`Sometimes the integral can’t be solved for y. Then the answer is an implicit relation such as {{y^3+y=t^2+C|y cubed plus y equals t squared plus C}}: still a correct description, and fine for plotting or root-finding.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: logistic S-curves levelling off at the carrying capacity, salt in a tank approaching its steady state, and separation of variables step by step.', anims: [logisticAnim(), tankAnim(), separateAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sep', prompt: 'Which equation is separable?', answer: { kind: 'mc', options: ["y' = t + y", "y' = t·y²", "y' = sin(ty)", "y' = t − y²"], correct: 1 }, explain: 'It is a function of t times a function of y.' },
        { id: 'rc-half', prompt: R`What is the half-life for {{y'=-0.1y|y prime equals minus 0.1 y}}?`, answer: { kind: 'numeric', value: Math.log(2) / 0.1, relTol: 1e-3 }, explain: 'ln 2 / 0.1 ≈ 6.93.' },
        { id: 'rc-K', prompt: R`For {{P'=0.3P(1-P/500)|P prime equals 0.3 P times 1 minus P over 500}}, where does every positive population end up?`, answer: { kind: 'numeric', value: 500, absTol: 1e-9 }, explain: 'The carrying capacity K = 500.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: linear equations',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'linear',
          title: 'The standard form',
          blocks: [
            { type: 'p', text: R`A [[linear-first-order|linear first-order equation]] has the form {{y'+p(t)y=q(t)|y prime plus p of t y equals q of t}}. The tank: {{Q'+\tfrac1{20}Q=1|Q prime plus one twentieth Q equals 1}}. An RC circuit: {{V'+\tfrac1{RC}V=\tfrac{E}{RC}|V prime plus 1 over R C times V equals E over R C}}.` },
          ],
        },
        {
          id: 'mu',
          title: 'The integrating factor',
          blocks: [
            { type: 'p', text: R`Multiply by {{\mu(t)=e^{\int p\,dt}|mu of t equals e to the integral of p}}. Since {{\mu'=p\mu|mu prime equals p mu}}, the product rule shows the left side is exactly {{(\mu y)'|the derivative of mu y}}:` },
            { type: 'eq', eq: { tex: R`(\mu y)'=\mu q\ \Rightarrow\ y=\frac1\mu\Big(\int\mu q\,dt+C\Big)`, say: 'the derivative of mu y equals mu q, so y equals 1 over mu times the integral of mu q plus C', label: 'integrating factor' } },
            { type: 'p', text: R`Tank: {{\mu=e^{t/20}|mu equals e to the t over 20}}, so {{(e^{t/20}Q)'=e^{t/20}|the derivative of e to the t over 20 times Q equals e to the t over 20}}, giving {{Q=20+Ce^{-t/20}|Q equals 20 plus C e to the minus t over 20}}. With {{Q(0)=10|Q of 0 equals 10}}: {{C=-10|C equals minus 10}}.` },
          ],
        },
        {
          id: 'structure',
          title: 'Steady state plus transient',
          blocks: [
            { type: 'p', text: R`The tank solution splits into a steady part, 20 kg, and a transient part, {{-10e^{-t/20}|minus 10 e to the minus t over 20}}, which fades: [[steady-state-solution|steady state plus transient]]. This is the "particular plus homogeneous" structure of linear systems (2.3) again, and it carries over to every linear ODE.` },
            { type: 'p', text: 'The decay rate of the transient (here 1/20 per minute) sets how long the system takes to "forget" its starting state: about 3 to 5 time constants.' },
          ],
        },
        {
          id: 'harvest',
          title: 'Parameters can change everything',
          blocks: [
            { type: 'p', text: R`Add a constant harvest to the logistic model: {{P'=rP(1-P/K)-H|P prime equals r P times 1 minus P over K minus H}}. The equilibria solve a quadratic; for {{H<rK/4|H less than r K over 4}} there are two (one stable, one unstable). At {{H=rK/4|H equals r K over 4}} they collide and vanish: a [[saddle-node|saddle-node bifurcation]]. Beyond it, the population always collapses.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: harvestLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`Fish grow as {{P'=0.5P(1-P/100)|P prime equals 0.5 P times 1 minus P over 100}}: at most 12.5 per year of natural growth. A fleet catches 14 per year, starting from a full stock of 100. What happens?`,
      answer: { kind: 'mc', options: ['The stock settles a bit below 100', 'The stock settles at 50', 'The stock declines and collapses within about 30 years', 'The stock oscillates'], correct: 2 },
      reveal: harvestReveal(),
      explain: R`With {{H=14>rK/4=12.5|H equals 14, more than r K over 4 equals 12.5}} there is no equilibrium: the catch always exceeds growth. The decline is slow at first (growth is near its maximum around 50), which can hide the danger, then fast. Collapse happens at about 29 years.`,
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
          title: 'Formula or solver?',
          blocks: [
            { type: 'p', text: 'Exact formulas show parameter dependence (half-life ln 2/k, maximum yield rK/4) and are perfect for testing code. But most real models are nonlinear and coupled, so they are solved numerically, and formulas are kept for checks and limits.' },
            { type: 'p', text: 'Solvers can stop at events: “when does the salt reach 15 kg?” or “when does the population hit zero?”. In SciPy, pass an event function whose zero marks the event.' },
            { type: 'note', kind: 'compsci', text: 'Computer algebra (SymPy’s dsolve) recognises separable and linear equations automatically and returns the formula, including integrating factors.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport sympy as sp\nfrom scipy.integrate import solve_ivp\n\nt = sp.symbols('t')\nQ = sp.Function('Q')\nprint(sp.dsolve(sp.Eq(Q(t).diff(t), 1 - Q(t) / 20), Q(t), ics={Q(0): 10}))\n# Eq(Q(t), 20 - 10*exp(-t/20))\n\nf = lambda t, P: [0.5 * P[0] * (1 - P[0] / 100) - 14]\nextinct = lambda t, P: P[0]\nextinct.terminal = True               # stop when P reaches 0\nsol = solve_ivp(f, (0, 200), [100.0], events=extinct, max_step=0.1)\nprint(sol.t_events[0])                # [28.57...] years", say: 'sympy dsolve returns Q of t equals 20 minus 10 e to the minus t over 20. With solve i v p and a terminal event function, the harvested population reaches zero at about 28.6 years.' },
            { type: 'note', kind: 'python', text: 'An event function returns a number that crosses zero at the event; set .terminal = True to stop there. sol.t_events holds the times.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Dropping the equilibrium solutions when dividing by h(y).',
                'Forgetting the constant of integration, or adding it only on one side and then exponentiating wrongly.',
                'Using an integrating factor before putting the equation in standard form y′ + py = q.',
                'Getting the sign of the outflow term wrong in mixing problems.',
                'Concluding "sustainable" from a slow initial decline.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Fisheries and forestry models set quotas from the logistic model’s maximum yield, with safety margins because the collapse is abrupt.' },
            { type: 'p', text: 'Pharmacology fits linear compartment models to blood measurements; the transient’s rate is the elimination constant.' },
            { type: 'p', text: 'Circuit and thermal simulators rely on the exact exponential solution within each time step for linear components.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Separable: y′ = g(t)h(y); separate, integrate, keep the equilibria.',
                R`Linear: {{y'+py=q|y prime plus p y equals q}}; multiply by {{\mu=e^{\int p}|mu equals e to the integral of p}}.`,
                'Linear solutions = steady state + transient.',
                'Logistic growth levels off at K; harvesting past rK/4 destroys the equilibria.',
                'Use formulas for insight and tests, solvers (with events) for everything else.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve the tank equation {{Q'=1-\frac{Q}{20}|Q prime equals 1 minus Q over 20}} with {{Q(0)=10|Q of 0 equals 10}}, and find {{Q(30)|Q of 30}}.`,
      lines: [
        { tex: R`Q'+\tfrac{1}{20}Q=1`, say: 'Q prime plus one twentieth Q equals 1', why: 'Standard linear form: p = 1/20, q = 1.' },
        { tex: R`\mu=e^{t/20},\quad(e^{t/20}Q)'=e^{t/20}`, say: 'mu equals e to the t over 20, and the derivative of mu Q equals e to the t over 20', why: 'Integrating factor.' },
        { tex: R`e^{t/20}Q=20e^{t/20}+C\ \Rightarrow\ Q=20+Ce^{-t/20}`, say: 'integrating gives Q equals 20 plus C e to the minus t over 20', why: 'Integrate both sides, divide by μ.' },
        { tex: R`Q(0)=10\Rightarrow C=-10,\quad Q(30)=20-10e^{-1.5}\approx17.77\ \text{kg}`, say: 'C equals minus 10, and Q of 30 is 20 minus 10 e to the minus 1.5, about 17.77 kilograms', why: 'Steady state 20 kg; transient decays with time constant 20 min.' },
      ],
      takeaway: 'Put the equation in standard form, multiply by μ = e^(∫p dt), integrate, divide by μ, then fix the constant.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-sep',
          prompt: R`Solve {{y'=2ty|y prime equals 2 t y}}, {{y(0)=1|y of 0 equals 1}}. What is {{y(1)|y of 1}}?`,
          answer: { kind: 'numeric', value: Math.E, relTol: 1e-6 },
          hints: [R`Separate: {{\int dy/y=\int2t\,dt|the integral of d y over y equals the integral of 2 t d t}}.`, R`{{\ln y=t^2+C|ln y equals t squared plus C}}.`, R`{{y=e^{t^2}|y equals e to the t squared}} since y(0) = 1.`],
          solution: [{ tex: R`y=e^{t^2},\quad y(1)=e\approx2.718`, say: 'y equals e to the t squared, so y of 1 is e', why: 'Separation of variables.' }],
          solutionFinal: 'E',
          truth: 'exp(1**2)',
        },
        {
          id: 'yt-half',
          prompt: R`A substance decays by {{y'=-0.1y|y prime equals minus 0.1 y}} (t in hours). What is its half-life, in hours?`,
          answer: { kind: 'numeric', value: Math.log(2) / 0.1, relTol: 1e-6 },
          hints: [R`{{y=y_0e^{-0.1t}|y equals y 0 e to the minus 0.1 t}}.`, R`Set {{e^{-0.1t}=\tfrac12|e to the minus 0.1 t equals one half}}.`, R`{{t=\ln2/0.1|t equals ln 2 over 0.1}}.`],
          solution: [{ tex: R`t_{1/2}=\frac{\ln2}{0.1}\approx6.93\ \text{h}`, say: 'ln 2 over 0.1, about 6.93 hours', why: 'Independent of the starting amount.' }],
          solutionFinal: '10*log(2)',
          truth: 'log(2) / Rational(1, 10)',
        },
        {
          id: 'yt-steady',
          prompt: R`What value does every solution of {{y'+2y=4|y prime plus 2 y equals 4}} approach?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['At steady state, y′ = 0.', '2y = 4.', 'The transient e^(−2t) dies out.'],
          solution: [{ tex: R`y=2+Ce^{-2t}\to2`, say: 'y equals 2 plus C e to the minus 2 t, which tends to 2', why: 'Steady state b/a = 4/2.' }],
          solutionFinal: '2',
          truth: 'Rational(4, 2)',
        },
        {
          id: 'yt-mu',
          prompt: R`Solve {{y'+\frac{y}{t}=1|y prime plus y over t equals 1}} for {{t>0|t positive}} with {{y(1)=1|y of 1 equals 1}}. Find {{y(2)|y of 2}}.`,
          answer: { kind: 'numeric', value: 1.25, relTol: 1e-9 },
          hints: [R`{{\mu=e^{\int dt/t}=t|mu equals e to the integral of d t over t, which is t}}.`, R`{{(ty)'=t|the derivative of t y equals t}}, so {{ty=t^2/2+C|t y equals t squared over 2 plus C}}.`, R`{{y(1)=1|y of 1 equals 1}} gives {{C=\tfrac12|C equals one half}}.`],
          solution: [
            { tex: R`y=\frac t2+\frac{1}{2t}`, say: 'y equals t over 2 plus 1 over 2 t', why: 'Integrating factor μ = t.' },
            { tex: R`y(2)=1+\tfrac14=1.25`, say: 'y of 2 equals 1.25', why: 'Substitute t = 2.' },
          ],
          solutionFinal: '5/4',
          truth: 'Rational(2, 2) + Rational(1, 4)',
        },
        {
          id: 'yt-msy',
          prompt: R`For {{P'=0.4P(1-P/1000)-H|P prime equals 0.4 P times 1 minus P over 1000 minus H}}, what is the largest harvest H that still leaves an equilibrium?`,
          answer: { kind: 'numeric', value: 100, absTol: 1e-9 },
          hints: ['Natural growth rP(1 − P/K) is largest at P = K/2.', 'Its maximum value is rK/4.', '0.4 × 1000 / 4.'],
          solution: [{ tex: R`H_{\max}=\frac{rK}{4}=\frac{0.4\cdot1000}{4}=100`, say: 'H max equals r K over 4, which is 100', why: 'Beyond it the equilibria vanish.' }],
          solutionFinal: '100',
          truth: 'Rational(4, 10) * 1000 / 4',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-logistic',
        title: 'Logistic solution, checked against a solver',
        prompt: 'Write `logistic(t, r, K, P0)` returning the exact logistic solution P(t) = K / (1 + ((K − P0)/P0) e^(−rt)). It should work for numbers and for NumPy arrays of t.',
        starter: 'import numpy as np\n\ndef logistic(t, r, K, P0):\n    return P0 * np.exp(r * t)\n',
        solution: 'import numpy as np\n\ndef logistic(t, r, K, P0):\n    return K / (1 + (K - P0) / P0 * np.exp(-r * np.asarray(t, dtype=float)))\n',
        tests: [
          'import numpy as np',
          'from scipy.integrate import solve_ivp',
          'def test_against_solver():',
          '    ts = np.linspace(0, 12, 7)',
          '    sol = solve_ivp(lambda t, P: 0.8 * P * (1 - P / 100), (0, 12), [5.0], t_eval=ts, rtol=1e-10, atol=1e-10)',
          '    assert np.allclose(logistic(ts, 0.8, 100, 5), sol.y[0], rtol=1e-7)',
          'def test_limits():',
          '    assert abs(logistic(0, 0.5, 200, 30) - 30) < 1e-12',
          '    assert abs(logistic(100, 0.5, 200, 30) - 200) < 1e-6',
        ].join('\n'),
        hints: ['Copy the formula from the lesson.', 'Use np.exp so arrays work.', 'Convert t with np.asarray(t, dtype=float).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: let SymPy solve y′ = −2y with y(0) = 3.',
      template: "import sympy as sp\nt = sp.symbols('t')\ny = sp.Function('y')\nsol = sp.⟦ds⟧(sp.Eq(y(t).diff(t), -2 * y(t)), y(t), ics={y(0): 3})\nexpr = sol.⟦side⟧\n",
      blanks: [
        { id: 'ds', answers: ['dsolve'], check: 'exact', width: 7, hint: 'SymPy’s ODE solver.' },
        { id: 'side', answers: ['rhs'], check: 'exact', width: 4, hint: 'The right-hand side of the equation y(t) = …' },
      ],
      tests: ['def test_solution():', '    assert sp.simplify(expr - 3 * sp.exp(-2 * t)) == 0'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Ecology', title: 'Harvest quotas', text: 'Fishing quotas start from the logistic maximum sustainable yield, with margins because collapse is sudden.' },
        { field: 'Pharmacology', title: 'Infusions', text: 'A constant drip into the blood with first-order elimination is the tank equation; the steady level is infusion rate over clearance.' },
        { field: 'Electronics', title: 'RC charging', text: 'Capacitor voltage approaches the supply with time constant RC: steady state plus transient.' },
        { field: 'Geochronology', title: 'Radiometric dating', text: 'Ages of rocks and fossils come from first-order decay and known half-lives.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-half',
          title: 'Half-life and decay rate',
          difficulty: 'easy',
          prompt: 'Write `rate_from_half_life(t_half)` returning k such that y′ = −ky has the given half-life, and `remaining(y0, t_half, t)` returning y(t).',
          starter: 'def rate_from_half_life(t_half):\n    return 1 / t_half\n\ndef remaining(y0, t_half, t):\n    return y0 / 2\n',
          solution: 'import math\n\ndef rate_from_half_life(t_half):\n    return math.log(2) / t_half\n\ndef remaining(y0, t_half, t):\n    return y0 * 0.5 ** (t / t_half)\n',
          tests: ['import math', 'def test_values():', '    assert abs(rate_from_half_life(5730) - math.log(2) / 5730) < 1e-15', '    assert abs(remaining(80, 10, 30) - 10) < 1e-12'].join('\n'),
          hints: ['e^(−k t½) = 1/2 gives k = ln 2 / t½.', 'After t, the fraction left is (1/2)^(t/t½).', 'Multiply by y0.'],
        },
        {
          id: 'pb-linear',
          title: 'Constant-coefficient linear ODE',
          difficulty: 'easy',
          prompt: 'Write `linear_solution(a, b, y0, t)` for y′ + a y = b (a ≠ 0), returning b/a + (y0 − b/a) e^(−a t).',
          starter: 'def linear_solution(a, b, y0, t):\n    return y0\n',
          solution: 'import math\n\ndef linear_solution(a, b, y0, t):\n    s = b / a\n    return s + (y0 - s) * math.exp(-a * t)\n',
          tests: ['import math', 'def test_tank():', '    assert abs(linear_solution(0.05, 1, 10, 30) - (20 - 10 * math.exp(-1.5))) < 1e-12', 'def test_ode():', '    h = 1e-6', '    y = lambda t: linear_solution(2, 4, 7, t)', '    assert abs((y(1 + h) - y(1 - h)) / (2 * h) + 2 * y(1) - 4) < 1e-6'].join('\n'),
          hints: ['Steady state s = b/a.', 'Transient: (y0 − s) e^(−a t).', 'Add them.'],
        },
        {
          id: 'pb-harvest',
          title: 'Will the fish survive?',
          difficulty: 'medium',
          prompt: 'Write `survives(r, K, H, P0, T=200)` returning True if the population of P′ = rP(1 − P/K) − H stays positive up to time T. Use solve_ivp with a terminal event at P = 0.',
          starter: 'def survives(r, K, H, P0, T=200):\n    return H <= r * K / 4\n',
          solution: 'from scipy.integrate import solve_ivp\n\ndef survives(r, K, H, P0, T=200):\n    ev = lambda t, P: P[0]\n    ev.terminal = True\n    ev.direction = -1\n    sol = solve_ivp(lambda t, P: [r * P[0] * (1 - P[0] / K) - H], (0, T), [float(P0)], events=ev, max_step=0.5)\n    return len(sol.t_events[0]) == 0\n',
          tests: ['def test_cases():', '    assert survives(0.5, 100, 10, 100)', '    assert not survives(0.5, 100, 14, 100)', '    assert not survives(0.5, 100, 10, 20)  # below the unstable equilibrium'].join('\n'),
          hints: ['A sustainable H is not enough: the start must be above the unstable equilibrium.', 'Make an event function returning P; set terminal = True.', 'Survival means no event occurred.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → First Order DE: "Linear Differential Equations", "Separable Differential Equations", "Modeling with First Order DE", "Equilibrium Solutions"', why: 'Many worked examples including mixing problems.' },
        { source: 'MIT OpenCourseWare 18.03SC', item: 'Unit I sessions on separable equations, linear equations and integrating factors, with problem sets and solutions', why: 'Graded practice with solutions.' },
        { source: 'Khan Academy', item: 'Differential equations → "First order differential equations" (separable equations, exponential and logistic models)', why: 'Short exercises with hints.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: how do you solve separable and linear first-order equations, what do "steady state" and "transient" mean, and why can a small increase in harvesting destroy a population? Use the words "separate", "integrating factor" and "equilibrium".',
      quiz: [
        { id: 'qz-mu', prompt: R`What is the integrating factor for {{y'+3y=e^t|y prime plus 3 y equals e to the t}}?`, answer: { kind: 'mc', options: ['e^t', 'e^{3t}', '3t', 'e^{−3t}'], correct: 1 }, explain: 'μ = e^(∫3 dt) = e^(3t).' },
        { id: 'qz-fast', prompt: 'A logistic population grows fastest when P equals…', answer: { kind: 'mc', options: ['0', 'K/4', 'K/2', 'K'], correct: 2 }, explain: 'rP(1 − P/K) is maximal at P = K/2.' },
        { id: 'qz-tc', prompt: R`How long until the transient in {{Q=20-10e^{-t/20}|Q equals 20 minus 10 e to the minus t over 20}} falls to {{e^{-1}|e to the minus 1}} of its start (minutes)?`, answer: { kind: 'numeric', value: 20, absTol: 1e-9 }, explain: 'One time constant: 20 minutes.' },
      ],
    },
  ],
};

export default topic;
