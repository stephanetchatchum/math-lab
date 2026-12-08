/**
 * Differential equations 3.1 — What a differential equation is.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { type F1, eulerPath, rk4Path, slopeField } from '../../ode';

const R = String.raw;

const cool: F1 = (_t, T) => -0.05 * (T - 20);

// ------------------------------------------------------------------ animations

function fieldAnim(): AnimationDef {
  const f: F1 = (t, y) => t - y;
  const tr: [number, number] = [-1, 4], yr: [number, number] = [-2, 3];
  const field = slopeField(f, tr, yr);
  const starts = [2.5, 1, -0.5, -1.8];
  return anim(
    'direction-field',
    'Follow the arrows',
    [
      frame(scene(tr, yr, field, 'Slope field of y prime equals t minus y.'), 'The equation y prime equals t minus y gives a slope at every point (t, y). Draw a short dash with that slope everywhere: a direction field.', { tex: R`y'=t-y`, say: 'y prime equals t minus y' }),
      ...starts.map((y0, k) =>
        frame(
          scene(tr, yr, [...field, ...starts.slice(0, k + 1).map((s, i) => ({ kind: 'polyline' as const, points: rk4Path(f, 0, s, 4, 200), role: (i === k ? 'q-f' : 'q-a') as SceneItem['role'], width: i === k ? 3.5 : 2 })), { kind: 'point', at: [0, y0], role: 'active', r: 6 }], `Solution curve starting at y equals ${y0} when t is 0.`),
          k === 0
            ? `A solution is a curve that is tangent to the dashes everywhere. Start at y equals ${y0} when t is 0 and follow the field.`
            : k === starts.length - 1
              ? 'Every starting point gives its own curve, and they all crowd towards the line y equals t minus 1. One equation, a whole family of solutions; the starting value picks one.'
              : `Start at y equals ${y0}: a different curve, same rule.`,
        ),
      ),
    ],
  );
}

function coolAnim(): AnimationDef {
  const T0s = [90, 60, 20, 5];
  const tr: [number, number] = [0, 60], yr: [number, number] = [0, 100];
  return anim(
    'cooling-family',
    'An initial value picks one solution',
    T0s.map((T0, k) =>
      frame(
        scene(tr, yr, [
          ...slopeField(cool, tr, yr, 15, 11),
          { kind: 'hline', y: 20, role: 'muted', dash: true, label: 'room 20°' },
          ...T0s.slice(0, k + 1).map((s, i) => ({ kind: 'fn' as const, f: (t: number) => 20 + (s - 20) * Math.exp(-0.05 * t), role: (i === k ? 'q-f' : 'q-a') as SceneItem['role'], width: i === k ? 3.5 : 2 })),
          { kind: 'point', at: [0, T0], role: 'active', r: 6 },
        ], `Temperature curve starting at ${T0} degrees.`, { xLabel: 't (min)', yLabel: 'T (°C)' }),
        T0 === 20
          ? 'Starting at room temperature, nothing happens: T equals 20 forever. That constant solution is an equilibrium.'
          : T0 < 20
            ? 'A cold drink at 5 degrees warms towards 20 by the same law.'
            : `Coffee at ${T0} degrees: T of t equals 20 plus ${T0 - 20} e to the minus 0.05 t. The same equation, a different starting temperature.`,
        { tex: R`T(t)=20+(${T0}-20)e^{-0.05t}`, say: `T of t equals 20 plus ${T0 - 20} e to the minus 0.05 t` },
      ),
    ),
  );
}

function eulerAnim(): AnimationDef {
  const f: F1 = (_t, y) => y;
  return anim(
    'euler',
    'Euler’s method: walk along the tangent',
    [1, 2, 3, 4].map((k) => {
      const path = eulerPath(f, 0, 1, 0.5, k);
      const [t, y] = path[path.length - 1];
      return frame(
        scene([-0.1, 2.2], [0, 8], [
          { kind: 'fn', f: Math.exp, from: 0, to: 2.1, role: 'q-f', width: 3 },
          { kind: 'polyline', points: path, role: 'q-slope', width: 2.5 },
          ...path.map((p) => ({ kind: 'point' as const, at: p, role: 'q-slope' as const, r: 4 })),
        ], `Euler steps of size 0.5 for y prime equals y, after ${k} steps.`),
        k === 1
          ? 'To solve y prime equals y from y of 0 equals 1 on a computer: the slope at the start is 1, so step 0.5 along that tangent to y equals 1.5.'
          : k === 4
            ? `After 4 steps: y of 2 is about ${fmt(y, 4)}. The true value is e squared, about 7.389. Each step uses the slope from the start of the step, which is too small here, so Euler falls behind.`
            : `Step ${k}: recompute the slope where you landed and step again. Now at t equals ${t}, y equals ${fmt(y, 4)}.`,
        { tex: R`y_{n+1}=y_n+h\,f(t_n,y_n)`, say: 'y n plus 1 equals y n plus h times f at t n, y n' },
      );
    }),
  );
}

function eulerReveal(): AnimationDef {
  const hs = [1, 0.5, 0.25, 0.1];
  return anim(
    'euler-h',
    'Smaller steps, smaller error',
    hs.map((h, k) => {
      const path = eulerPath((_t, y) => y, 0, 1, h, Math.round(2 / h));
      const y = path[path.length - 1][1];
      return frame(
        scene([-0.1, 2.2], [0, 8], [
          { kind: 'fn', f: Math.exp, from: 0, to: 2.1, role: 'q-f', width: 3 },
          ...hs.slice(0, k + 1).map((hh, i) => ({ kind: 'polyline' as const, points: eulerPath((_t, yy) => yy, 0, 1, hh, Math.round(2 / hh)), role: (i === k ? 'q-slope' : 'muted') as SceneItem['role'], width: i === k ? 2.5 : 1.2 })),
        ], `Euler paths with step ${h} compared with e to the t.`),
        `Step ${h}: y of 2 comes out as ${fmt(y, 4)}, an error of ${fmt(Math.exp(2) - y, 3)}.${k > 0 ? ` Halving the step roughly halves the error: Euler is first order.` : ''}`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const ODES: Record<string, { label: string; f: F1; t: [number, number]; y: [number, number]; init: Pt }> = {
  linear: { label: "y' = t − y", f: (t, y) => t - y, t: [-1, 4], y: [-2, 3], init: [0, 2] },
  logistic: { label: "y' = y(1 − y)", f: (_t, y) => y * (1 - y), t: [0, 8], y: [-0.5, 1.6], init: [0, 0.1] },
  riccati: { label: "y' = y² − t", f: (t, y) => y * y - t, t: [-2, 4], y: [-3, 3], init: [-2, 0] },
  bell: { label: "y' = −2ty", f: (t, y) => -2 * t * y, t: [-2.5, 2.5], y: [-1.5, 1.5], init: [-2, 0.05] },
  cool: { label: "T' = −0.05(T − 20)", f: cool, t: [0, 60], y: [0, 100], init: [0, 90] },
};

const fieldLab: SandboxDef = {
  id: 'field-lab',
  title: 'Direction-field explorer',
  intro: R`Pick an equation {{y'=f(t,y)|y prime equals f of t and y}}. Drag the starting point: the curve through it is the solution of that initial value problem, computed forwards and backwards.`,
  choices: [{ id: 'eq', label: 'Equation', init: 'linear', options: Object.entries(ODES).map(([value, d]) => ({ value, label: d.label })) }],
  points: [{ id: 'p', label: 'initial point', init: [0, 2], role: 'active', constrain: (p, s) => { const d = ODES[s.choices.eq]; return [Math.max(d.t[0], Math.min(d.t[1], p[0])), Math.max(d.y[0], Math.min(d.y[1], p[1]))]; } }],
  render: (s) => {
    const d = ODES[s.choices.eq];
    const [t0, y0] = s.points.p;
    const lim = 10 * (d.y[1] - d.y[0]);
    const fwd = rk4Path(d.f, t0, y0, d.t[1], 300, lim);
    const back = rk4Path(d.f, t0, y0, d.t[0], 300, lim);
    const end = fwd[fwd.length - 1];
    const clip = (p: Pt): Pt => [p[0], Math.max(d.y[0] - 1, Math.min(d.y[1] + 1, p[1]))];
    const readouts: Readout[] = [
      { label: 'start (t₀, y₀)', value: `(${fmt(t0, 3)}, ${fmt(y0, 3)})`, role: 'active' },
      { label: "slope y' there", value: fmt(d.f(t0, y0), 4), role: 'q-slope' },
      { label: `y at t = ${fmt(end[0], 3)}`, value: fmt(end[1], 4), role: 'q-f' },
    ];
    return {
      scene: scene(d.t, d.y, [...slopeField(d.f, d.t, d.y), { kind: 'polyline', points: back.map(clip), role: 'q-a', width: 2.5 }, { kind: 'polyline', points: fwd.map(clip), role: 'q-f', width: 3 }], `Direction field of ${d.label} with the solution through (${fmt(t0, 3)}, ${fmt(y0, 3)}).`),
      readouts,
      note: fwd.length < 300 ? 'This solution blows up (runs off to infinity) in finite time.' : undefined,
    };
  },
  tryThis: [
    'Logistic: start just above 0 and just below 0. Which equilibrium attracts, which repels?',
    "y' = y² − t: some solutions are caught by a curve near y = −√t, others shoot to infinity. Find the boundary.",
    "y' = −2ty: every solution is a bell curve. Why can two different solution curves never cross?",
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 60], [0, 100], [
  ...slopeField(cool, [0, 60], [0, 100], 15, 11),
  { kind: 'point', at: [0, 90], role: 'active', r: 7, label: 'now: 90 °C', labelDir: 'ne' },
  { kind: 'hline', y: 20, role: 'muted', dash: true, label: 'room 20°' },
  { kind: 'label', at: [35, 80], text: 'temperature at 20 min?', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Coffee at 90 degrees in a 20 degree room, with dashes showing how fast it cools at each temperature.', { xLabel: 't (min)', yLabel: 'T (°C)' });

const topic: Topic = {
  id: 'de-intro',
  course: 'odes',
  number: '3.1',
  title: 'What a differential equation is',
  blurb: 'Modelling, direction fields, initial value problems.',
  icon: '↝',
  prereqs: ['calc-derivative', 'calc-integral'],
  glossary: [
    { id: 'ode', term: 'Ordinary differential equation (ODE)', def: 'An equation linking an unknown function of one variable to its derivatives, like {{y\'=-2y|y prime equals minus 2 y}}. A solution is a function that makes it true.' },
    { id: 'ode-order', term: 'Order', def: 'The highest derivative in a differential equation: {{y\'\'+y=0|y double prime plus y equals 0}} is second order.' },
    { id: 'initial-value-problem', term: 'Initial value problem', def: 'A differential equation plus the value of the solution (and enough derivatives) at a starting time. It usually has exactly one solution.' },
    { id: 'direction-field', term: 'Direction field', def: 'Short dashes with slope {{f(t,y)|f of t and y}} drawn at many points. Solutions of {{y\'=f(t,y)|y prime equals f}} are curves tangent to them everywhere.' },
    { id: 'equilibrium', term: 'Equilibrium solution', def: 'A constant solution: a value where the rate of change is zero, such as room temperature for a cooling cup.' },
    { id: 'phase-line', term: 'Phase line', def: 'For {{y\'=f(y)|y prime equals f of y}}: a line marking equilibria with arrows showing whether y rises or falls in between. It shows which equilibria are stable.' },
    { id: 'euler-method', term: 'Euler’s method', def: 'The simplest numerical solver: step along the tangent, {{y_{n+1}=y_n+hf(t_n,y_n)|y n plus 1 equals y n plus h f}}. Its error is proportional to the step h.' },
    { id: 'existence-uniqueness', term: 'Existence and uniqueness', def: 'If f and its y-derivative are continuous near the starting point, the initial value problem has exactly one solution there (the Picard–Lindelöf theorem).' },
  ],
  formulas: [
    { name: 'First-order ODE', tex: R`y'=f(t,y),\quad y(t_0)=y_0`, say: 'y prime equals f of t and y, with y at t 0 equal to y 0' },
    { name: 'Exponential growth/decay', tex: R`y'=ky\ \Rightarrow\ y=y_0e^{kt}`, say: 'y prime equals k y gives y equals y 0 e to the k t' },
    { name: 'Newton’s cooling', tex: R`T'=-k(T-T_a)\ \Rightarrow\ T=T_a+(T_0-T_a)e^{-kt}`, say: 'T prime equals minus k times T minus T a, so T equals T a plus T 0 minus T a times e to the minus k t' },
    { name: 'Euler’s method', tex: R`y_{n+1}=y_n+h\,f(t_n,y_n)`, say: 'y n plus 1 equals y n plus h f at t n, y n' },
    { name: 'Equilibria', tex: R`y'=f(y),\ f(y^*)=0;\ \ f'(y^*)<0\Rightarrow\text{stable}`, say: 'for y prime equals f of y, equilibria satisfy f of y star equals 0; if f prime of y star is negative, it is stable' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A coffee is at 90 °C in a 20 °C room. It cools faster the hotter it is. What is its temperature after 20 minutes?',
      scene: hookScene,
      teaser: R`About 46 °C, if it loses about 5% of its excess temperature per minute. You don’t know the temperature formula, only a law for its rate of change: {{T'=-0.05(T-20)|T prime equals minus 0.05 times T minus 20}}. An equation for a rate is a [[ode|differential equation]]. Almost every law of physics, chemistry, biology and economics is one, and simulation means solving them.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: laws of change',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Derivatives (1.2) measure rates; integrals (1.5) add them up. A differential equation goes one step further: it says how the rate depends on the current state, and asks for the whole history.' },
            { type: 'p', text: 'This topic opens Course 3. Next come solution methods (3.2–3.3), systems and phase portraits (3.4–3.5), and PDEs (3.6–3.9). The numerical solvers of 6.10–6.11 build on Euler’s method from here.' },
            { type: 'note', kind: 'compsci', text: 'A physics engine, a climate model and an epidemic model all do the same thing at heart: take the current state, compute its rate of change from a law, step forward a little, repeat.' },
          ],
        },
        {
          id: 'what',
          title: 'Equations for functions',
          blocks: [
            { type: 'p', text: R`An ordinary [[ode|differential equation]] relates an unknown function {{y(t)|y of t}} to its derivatives. {{y'=-2y|y prime equals minus 2 y}} says the rate of change is minus twice the current value. The [[ode-order|order]] is the highest derivative: {{y''=-9.8|y double prime equals minus 9.8}} (free fall) is second order.` },
            { type: 'p', text: R`A solution is a function, not a number. Check one by substituting: {{y=5e^{-2t}|y equals 5 e to the minus 2 t}} gives {{y'=-10e^{-2t}=-2y|y prime equals minus 10 e to the minus 2 t, which is minus 2 y}}. ✓` },
          ],
        },
        {
          id: 'model',
          title: 'Where they come from',
          blocks: [
            {
              type: 'list',
              items: [
                R`Growth: a population grows in proportion to its size, {{P'=rP|P prime equals r P}}.`,
                R`Cooling: heat loss proportional to the temperature difference, {{T'=-k(T-T_a)|T prime equals minus k times T minus T a}}.`,
                R`Motion: Newton’s law {{F=ma|F equals m a}} is {{mx''=F(x,x',t)|m x double prime equals F}}.`,
                R`Rate in minus rate out: salt in a tank, drug in the blood, charge on a capacitor.`,
              ],
            },
            { type: 'p', text: 'Modelling means writing down how the rate depends on the state, with honest units, and stating what is held fixed. Then the mathematics takes over.' },
          ],
        },
        {
          id: 'field',
          title: 'Direction fields',
          blocks: [
            { type: 'p', text: R`{{y'=f(t,y)|y prime equals f of t and y}} gives a slope at every point of the (t, y) plane. Draw a dash with that slope at many points: a [[direction-field|direction field]]. Solutions are curves that follow the dashes. You can see their behaviour before solving anything.` },
          ],
        },
        {
          id: 'ivp',
          title: 'Initial value problems',
          blocks: [
            { type: 'p', text: R`{{y'=-2y|y prime equals minus 2 y}} has a whole family of solutions {{y=Ce^{-2t}|y equals C e to the minus 2 t}}, one for each constant C. Adding a starting value, such as {{y(0)=3|y of 0 equals 3}}, picks one: {{C=3|C equals 3}}. Equation plus starting value is an [[initial-value-problem|initial value problem]].` },
            { type: 'p', text: 'A second-order equation needs two starting values (position and velocity): one constant of integration per order.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: solutions following a direction field, a family of cooling curves picked out by their starting temperatures, and Euler’s method stepping along tangents.', anims: [fieldAnim(), coolAnim(), eulerAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-order', prompt: R`What is the order of {{y'''+t\,y'=\sin t|y triple prime plus t y prime equals sine t}}?`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: 'The highest derivative is the third.' },
        { id: 'rc-check', prompt: R`Which function solves {{y'=3y|y prime equals 3 y}}?`, answer: { kind: 'mc', options: ['y = 3t', 'y = e^{3t}', 'y = t³', 'y = 3e^t'], correct: 1 }, explain: R`{{(e^{3t})'=3e^{3t}|the derivative of e to the 3 t is 3 e to the 3 t}}.` },
        { id: 'rc-ivp', prompt: R`{{y=Ce^{-t}|y equals C e to the minus t}} with {{y(0)=4|y of 0 equals 4}}. What is C?`, answer: { kind: 'numeric', value: 4, absTol: 1e-9 }, explain: 'At t = 0, e⁰ = 1, so C = 4.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: equilibria, uniqueness and Euler',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'equilibria',
          title: 'Equilibria and the phase line',
          blocks: [
            { type: 'p', text: R`When the rate depends only on the state, {{y'=f(y)|y prime equals f of y}} (autonomous), constant solutions sit where {{f(y^*)=0|f of y star equals 0}}: [[equilibrium|equilibria]]. Between them, y moves up where {{f>0|f is positive}} and down where {{f<0|f is negative}}.` },
            { type: 'p', text: R`Mark that on a [[phase-line|phase line]]. For the logistic equation {{y'=y(1-y)|y prime equals y times 1 minus y}}: equilibria at 0 and 1; arrows point away from 0 and towards 1. So 1 is stable (nearby solutions return) and 0 is unstable. In general, {{f'(y^*)<0|f prime of y star negative}} means stable.` },
          ],
        },
        {
          id: 'unique',
          title: 'Existence and uniqueness',
          blocks: [
            { type: 'p', text: R`If {{f|f}} and {{\partial f/\partial y|partial f partial y}} are continuous, every initial value problem has exactly one solution near its start ([[existence-uniqueness|Picard–Lindelöf]]). Two solution curves of such an equation can never cross: at the crossing point they would share a starting value.` },
            { type: 'p', text: R`Without the condition, strange things happen. {{y'=\sqrt{|y|}|y prime equals root of the absolute value of y}} with {{y(0)=0|y of 0 equals 0}} has the solution {{y=0|y equals 0}}, and also {{y=t^2/4|y equals t squared over 4}} for {{t\ge0|t at least 0}}. Solutions can also blow up in finite time: {{y'=y^2|y prime equals y squared}}, {{y(0)=1|y of 0 equals 1}} gives {{y=1/(1-t)|y equals 1 over 1 minus t}}, infinite at {{t=1|t equals 1}}.` },
          ],
        },
        {
          id: 'euler',
          title: 'Euler’s method',
          blocks: [
            { type: 'p', text: R`Most ODEs have no formula for their solution. [[euler-method|Euler’s method]] walks along the direction field: from {{(t_n,y_n)|t n, y n}}, take a step {{h|h}} along the slope there.` },
            { type: 'eq', eq: { tex: R`y_{n+1}=y_n+h\,f(t_n,y_n),\qquad t_{n+1}=t_n+h`, say: 'y n plus 1 equals y n plus h f at t n, y n; t n plus 1 equals t n plus h', label: 'Euler' } },
            { type: 'p', text: R`Each step makes an error of order {{h^2|h squared}} (the dropped Taylor term, 1.7); over {{1/h|1 over h}} steps they add up to an error of order {{h|h}}. Halving the step halves the error and doubles the work. Better methods (6.10) do far better per step.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: fieldLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`Euler’s method with step {{h=0.5|h equals 0.5}} solves {{y'=y|y prime equals y}}, {{y(0)=1|y of 0 equals 1}}, up to {{t=2|t equals 2}}. The exact answer is {{e^2\approx7.39|e squared, about 7.39}}. Euler gives…`,
      answer: { kind: 'mc', options: ['About 7.39: exact', 'Too large, about 9', 'Too small, about 5', 'Negative'], correct: 2 },
      reveal: eulerReveal(),
      explain: R`Each step multiplies by {{1+h=1.5|1 plus h, which is 1.5}}, so Euler gives {{1.5^4\approx5.06|1.5 to the 4, about 5.06}}: 32% low. The slope keeps increasing during each step, but Euler uses only the slope at its start. Smaller steps help, slowly: {{h=0.1|h equals 0.1}} still gives 6.73.`,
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
          title: 'Solvers in practice',
          blocks: [
            { type: 'p', text: 'Libraries use higher-order methods (Runge–Kutta) with adaptive step sizes: they estimate the error of each step and shrink or grow h to keep it below a tolerance. You choose the tolerance, not the step.' },
            { type: 'p', text: 'Some equations are stiff: they contain very fast decay alongside slow change, and explicit methods like Euler must take tiny steps to stay stable. Implicit methods fix this (6.11). If a solver takes forever, suspect stiffness.' },
            { type: 'note', kind: 'compsci', text: 'Always check a numerical solution: halve the tolerance (or step) and see whether the answer changes; check conserved quantities and known limits.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.integrate import solve_ivp\n\n# coffee: T' = -0.05 (T - 20), T(0) = 90\nsol = solve_ivp(lambda t, T: -0.05 * (T - 20), (0, 60), [90.0],\n                t_eval=[0, 20, 40, 60], rtol=1e-8)\nprint(np.round(sol.y[0], 3))          # [90. 45.752 29.473 23.485]\nprint(20 + 70 * np.exp(-0.05 * 20))   # 45.7516 (exact)\n\n# Euler by hand for y' = y\nh, y = 0.5, 1.0\nfor _ in range(4):\n    y += h * y\nprint(y, np.exp(2))                   # 5.0625 7.389", say: 'scipy solve i v p solves the coffee equation; at 20 minutes it gives 45.752, matching the exact 45.7516. Four Euler steps of 0.5 for y prime equals y give 5.06 against e squared, 7.389.' },
            { type: 'note', kind: 'python', text: 'solve_ivp takes f(t, y) with y as an array (even for one equation), a time span, and an initial array. The solution is in sol.t and sol.y (one row per component).' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Treating a solution as a number instead of a function.',
                'Forgetting the initial condition, or giving too few for a higher-order equation.',
                'Writing f(y, t) when the solver expects f(t, y).',
                'Trusting a numerical solution without checking it at a smaller tolerance.',
                'Assuming solutions exist for all time (they can blow up).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Pharmacokinetics models drug concentration with compartment ODEs to choose doses.' },
            { type: 'p', text: 'Epidemic models (SIR) are small ODE systems whose parameters are fitted to case data.' },
            { type: 'p', text: 'Orbit propagation for satellites integrates Newton’s law with high-accuracy adaptive solvers.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A differential equation is a law for a rate of change; its solutions are functions.',
                'Direction fields show solutions before you solve; an initial value picks one.',
                'Equilibria are constant solutions; the phase line shows which are stable.',
                'Smooth f: exactly one solution, curves never cross. Otherwise, beware.',
                R`Euler steps along tangents with error {{\propto h|proportional to h}}; libraries use adaptive Runge–Kutta.`,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Show that {{y=Ce^{-2t}|y equals C e to the minus 2 t}} solves {{y'=-2y|y prime equals minus 2 y}}, then find the solution with {{y(0)=3|y of 0 equals 3}} and its value at {{t=1|t equals 1}}.`,
      lines: [
        { tex: R`y'=-2Ce^{-2t}=-2y\ \checkmark`, say: 'y prime equals minus 2 C e to the minus 2 t, which is minus 2 y', why: 'Substitute and compare both sides.' },
        { tex: R`y(0)=Ce^0=C=3`, say: 'y of 0 equals C, which is 3', why: 'Apply the initial condition.' },
        { tex: R`y(t)=3e^{-2t},\quad y(1)=3e^{-2}\approx0.406`, say: 'y of t equals 3 e to the minus 2 t, and y of 1 is about 0.406', why: 'The decay rate 2 means the value shrinks by e² per unit time.' },
      ],
      takeaway: 'Check a proposed solution by substituting it; fix the constant with the initial value.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-order',
          prompt: R`What is the order of {{y''+3y'+2y=\cos t|y double prime plus 3 y prime plus 2 y equals cos t}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Look for the highest derivative.', 'y″ is the second derivative.', 'So the order is 2.'],
          solution: [{ tex: R`\text{highest derivative: }y''`, say: 'the highest derivative is y double prime', why: 'Second order: two initial conditions needed.' }],
          solutionFinal: '2',
          truth: '2',
        },
        {
          id: 'yt-decay',
          prompt: R`{{y'=-0.1y|y prime equals minus 0.1 y}}, {{y(0)=5|y of 0 equals 5}}. Find {{y(10)|y of 10}}.`,
          answer: { kind: 'numeric', value: 5 * Math.exp(-1), relTol: 1e-6 },
          hints: [R`Solution: {{y=5e^{-0.1t}|y equals 5 e to the minus 0.1 t}}.`, 'At t = 10 the exponent is −1.', R`{{5/e|5 over e}}.`],
          solution: [{ tex: R`y(10)=5e^{-1}\approx1.839`, say: '5 e to the minus 1, about 1.839', why: 'Exponential decay.' }],
          solutionFinal: '5*exp(-1)',
          truth: '5*exp(-Rational(1, 10)*10)',
        },
        {
          id: 'yt-stable',
          prompt: R`For {{y'=y(1-y)|y prime equals y times 1 minus y}}, which equilibrium is stable? Give its value.`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Equilibria: 0 and 1.', R`{{f'(y)=1-2y|f prime of y equals 1 minus 2 y}}.`, R`{{f'(1)=-1<0|f prime of 1 is minus 1, negative}}.`],
          solution: [{ tex: R`f'(0)=1>0\ (\text{unstable}),\quad f'(1)=-1<0\ (\text{stable})`, say: 'f prime of 0 is 1, unstable; f prime of 1 is minus 1, stable', why: 'Arrows on the phase line point towards 1.' }],
          solutionFinal: '1',
          truth: '1',
        },
        {
          id: 'yt-euler',
          prompt: R`One Euler step of size {{h=0.1|h equals 0.1}} for {{y'=t-y|y prime equals t minus y}} from {{y(0)=1|y of 0 equals 1}}. What is {{y_1|y 1}}?`,
          answer: { kind: 'numeric', value: 0.9, relTol: 1e-9 },
          hints: [R`Slope at the start: {{f(0,1)=0-1=-1|f of 0, 1 equals minus 1}}.`, R`{{y_1=y_0+hf|y 1 equals y 0 plus h f}}.`, '1 + 0.1·(−1).'],
          solution: [{ tex: R`y_1=1+0.1\cdot(-1)=0.9`, say: 'y 1 equals 1 plus 0.1 times minus 1, which is 0.9', why: 'One step along the tangent.' }],
          solutionFinal: '9/10',
          truth: '1 + Rational(1, 10)*(0 - 1)',
        },
        {
          id: 'yt-sol',
          prompt: R`Which function solves {{y''=-y|y double prime equals minus y}}?`,
          answer: { kind: 'mc', options: ['y = e^t', 'y = sin t', 'y = t²', 'y = e^{−t}'], correct: 1 },
          hints: ['Differentiate each twice.', R`{{(\sin t)''=-\sin t|the second derivative of sine is minus sine}}.`, 'Exponentials give +y, not −y.'],
          solution: [{ tex: R`(\sin t)''=-\sin t\ \checkmark`, say: 'the second derivative of sine t is minus sine t', why: 'So are cos t and any A sin t + B cos t: oscillation (3.3).' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-euler',
        title: 'Euler’s method',
        prompt: 'Write `euler(f, t0, y0, h, n)` returning two lists, the times and the values, after n Euler steps of size h for y′ = f(t, y) (scalar). Both lists have length n + 1 and start with t0 and y0.',
        starter: 'def euler(f, t0, y0, h, n):\n    ts, ys = [t0], [y0]\n    for _ in range(n):\n        ys.append(ys[-1] + h)\n        ts.append(ts[-1] + h)\n    return ts, ys\n',
        solution: 'def euler(f, t0, y0, h, n):\n    ts, ys = [t0], [y0]\n    for _ in range(n):\n        ys.append(ys[-1] + h * f(ts[-1], ys[-1]))\n        ts.append(ts[-1] + h)\n    return ts, ys\n',
        tests: [
          'import math',
          'def test_exp():',
          '    ts, ys = euler(lambda t, y: y, 0.0, 1.0, 0.5, 4)',
          '    assert len(ys) == 5 and abs(ys[-1] - 5.0625) < 1e-12 and abs(ts[-1] - 2) < 1e-12',
          'def test_first_order():',
          '    e1 = abs(euler(lambda t, y: y, 0, 1, 0.01, 100)[1][-1] - math.e)',
          '    e2 = abs(euler(lambda t, y: y, 0, 1, 0.005, 200)[1][-1] - math.e)',
          '    assert 1.9 < e1 / e2 < 2.1',
          'def test_time_dependent():',
          '    ts, ys = euler(lambda t, y: t - y, 0, 1, 0.1, 1)',
          '    assert abs(ys[1] - 0.9) < 1e-12',
        ].join('\n'),
        hints: ['Use the slope at the start of each step: f(t_n, y_n).', 'y_{n+1} = y_n + h·f(t_n, y_n).', 'Advance t by h each step too.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: solve y′ = −2y, y(0) = 3 with SciPy and read off y(1).',
      template: 'from scipy import integrate\nsol = integrate.⟦fn⟧(lambda t, y: -2 * y, (0, 1), [3.0], rtol=1e-10, atol=1e-12)\ny_end = sol.y[0, ⟦idx⟧]\n',
      blanks: [
        { id: 'fn', answers: ['solve_ivp'], check: 'exact', width: 10, hint: 'SciPy’s initial-value-problem solver.' },
        { id: 'idx', answers: ['-1'], check: 'exact', width: 3, hint: 'The last time point.' },
      ],
      tests: ['import math', 'def test_value():', '    assert abs(y_end - 3 * math.exp(-2)) < 1e-8'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Medicine', title: 'Drug dosing', text: 'Concentration in the blood follows a decay ODE between doses; the half-life sets how often to dose.' },
        { field: 'Epidemiology', title: 'SIR models', text: 'Infections are modelled by rates of moving between susceptible, infected and recovered groups.' },
        { field: 'Engineering', title: 'Circuits', text: 'Capacitor voltage in an RC circuit obeys the same equation as a cooling cup.' },
        { field: 'Space flight', title: 'Orbit propagation', text: 'Satellite positions are predicted by integrating Newton’s law of gravitation forward in time.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-check',
          title: 'Check a solution numerically',
          difficulty: 'easy',
          prompt: 'Write `residual(y, dy, f, ts)` returning the largest |dy(t) − f(t, y(t))| over the times ts: zero (up to rounding) when y solves y′ = f(t, y).',
          starter: 'def residual(y, dy, f, ts):\n    return 0.0\n',
          solution: 'def residual(y, dy, f, ts):\n    return max(abs(dy(t) - f(t, y(t))) for t in ts)\n',
          tests: ['import math', 'def test_solution():', '    r = residual(lambda t: 5 * math.exp(-2 * t), lambda t: -10 * math.exp(-2 * t), lambda t, y: -2 * y, [0, 0.5, 1, 3])', '    assert r < 1e-12', 'def test_not_solution():', '    assert residual(lambda t: t * t, lambda t: 2 * t, lambda t, y: y, [1.0]) == 1.0'].join('\n'),
          hints: ['Evaluate both sides at each time.', 'Take the absolute difference.', 'Return the max.'],
        },
        {
          id: 'pb-cool',
          title: 'When is the coffee drinkable?',
          difficulty: 'easy',
          prompt: 'Using T(t) = Ta + (T0 − Ta) e^(−kt), write `time_to(T0, Ta, k, target)` returning the time when T reaches target (assume target lies strictly between Ta and T0).',
          starter: 'def time_to(T0, Ta, k, target):\n    return (T0 - target) / k\n',
          solution: 'import math\n\ndef time_to(T0, Ta, k, target):\n    return math.log((T0 - Ta) / (target - Ta)) / k\n',
          tests: ['import math', 'def test_coffee():', '    assert abs(time_to(90, 20, 0.05, 60) - 20 * math.log(70 / 40)) < 1e-12', 'def test_check():', '    t = time_to(90, 20, 0.05, 45)', '    assert abs(20 + 70 * math.exp(-0.05 * t) - 45) < 1e-12'].join('\n'),
          hints: ['Solve target − Ta = (T0 − Ta) e^(−kt) for t.', 'Take logs.', 't = ln((T0 − Ta)/(target − Ta)) / k.'],
        },
        {
          id: 'pb-until',
          title: 'Euler until a threshold',
          difficulty: 'medium',
          prompt: 'Write `first_crossing(f, t0, y0, h, level, tmax)` that takes Euler steps until y first reaches `level` (from either side) and returns the crossing time, linearly interpolated within the last step. Return None if it doesn’t happen by tmax.',
          starter: 'def first_crossing(f, t0, y0, h, level, tmax):\n    return None\n',
          solution:
            'def first_crossing(f, t0, y0, h, level, tmax):\n    t, y = t0, y0\n    s0 = y - level\n    if s0 == 0:\n        return t\n    while t < tmax:\n        yn = y + h * f(t, y)\n        if (yn - level) * s0 <= 0:\n            return t + h * (level - y) / (yn - y)\n        t, y = t + h, yn\n    return None\n',
          tests: ['import math', 'def test_coffee():', '    t = first_crossing(lambda t, T: -0.05 * (T - 20), 0, 90, 0.001, 60, 100)', '    assert abs(t - 20 * math.log(70 / 40)) < 1e-3', 'def test_never():', '    assert first_crossing(lambda t, y: -y, 0, 1, 0.01, -1, 10) is None'].join('\n'),
          hints: ['Track the sign of y − level.', 'When it changes (or hits zero), the crossing is inside the last step.', 'Interpolate: t + h·(level − y)/(y_new − y).'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Basic Concepts ("Definitions", "Direction Fields") and First Order DE → "Euler’s Method", "Equilibrium Solutions"', why: 'Worked examples and practice problems.' },
        { source: '3Blue1Brown (YouTube)', item: '"Differential equations, a tourist’s guide" (DE1)', why: 'Phase spaces and why most equations are solved numerically.' },
        { source: 'MIT OpenCourseWare 18.03SC', item: 'Unit I "First Order Differential Equations": geometric methods and numerical methods sessions, with problem sets', why: 'Direction fields and Euler’s method with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a differential equation, what does an initial condition do, and how does Euler’s method approximate a solution? Use the words "rate", "direction field" and "step".',
      quiz: [
        { id: 'qz-eq', prompt: R`Find the equilibrium of {{y'=6-2y|y prime equals 6 minus 2 y}}.`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: '6 − 2y = 0 gives y = 3 (stable, since the slope of f is −2).' },
        { id: 'qz-cross', prompt: 'For y′ = f(t, y) with smooth f, two different solution curves can…', answer: { kind: 'mc', options: ['Cross once', 'Cross many times', 'Never cross', 'Only cross at t = 0'], correct: 2 }, explain: 'Uniqueness: a crossing point would be a shared initial value.' },
        { id: 'qz-euler', prompt: 'Halving the Euler step size makes the error about…', answer: { kind: 'mc', options: ['The same', 'Half as big', 'A quarter as big', 'Twice as big'], correct: 1 }, explain: 'Euler is first order: error ∝ h.' },
      ],
    },
  ],
};

export default topic;
