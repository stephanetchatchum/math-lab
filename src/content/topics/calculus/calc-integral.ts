/**
 * Calculus 1.5 — The integral.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';

const R = String.raw;

type Rule = 'left' | 'right' | 'mid' | 'trap';

/** Rectangles (or trapezoids) for a Riemann sum, plus the sum itself. */
export function riemann(f: (x: number) => number, a: number, b: number, n: number, rule: Rule): { sum: number; items: SceneItem[] } {
  const h = (b - a) / n;
  let sum = 0;
  const items: SceneItem[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    if (rule === 'trap') {
      const f0 = f(x0);
      const f1 = f(x1);
      sum += (h * (f0 + f1)) / 2;
      items.push({ kind: 'polyline', points: [[x0, 0], [x0, f0], [x1, f1], [x1, 0]], closed: true, fill: true, role: 'q-h', width: 1 });
    } else {
      const xs = rule === 'left' ? x0 : rule === 'right' ? x1 : x0 + h / 2;
      const y = f(xs);
      sum += h * y;
      items.push({ kind: 'rect', x: x0, y: Math.min(0, y), w: h, h: Math.abs(y), role: 'q-h', opacity: 0.3 });
      if (n <= 16) items.push({ kind: 'point', at: [xs, y], role: 'q-h', r: 3 });
    }
  }
  return { sum, items };
}

// ------------------------------------------------------------------ animations

function refineAnim(): AnimationDef {
  const f = (x: number) => x * x;
  const exact = 8 / 3;
  return anim(
    'refine',
    'More, thinner rectangles',
    [2, 4, 8, 16, 32].map((n) => {
      const { sum, items } = riemann(f, 0, 2, n, 'mid');
      return frame(
        scene([-0.1, 2.15], [-0.3, 4.3], [...items, { kind: 'fn', f, from: 0, to: 2.1, role: 'q-f', width: 3 }], `Midpoint rectangles, ${n} of them, under y equals x squared from 0 to 2.`),
        n === 2
          ? 'Two rectangles, each as tall as the curve at its midpoint. Their total area is a rough guess for the area under the curve.'
          : `${n} rectangles: total ${fmt(sum, 6)}. The exact area is 8 thirds, about 2.66667, so the error is ${sayNum(exact - sum, 3)}.${n === 32 ? ' The limit as the rectangles get thinner is the integral.' : ''}`,
        { tex: R`M_{${n}}=${fmt(sum, 6)}`, say: `the midpoint sum with ${n} rectangles is ${fmt(sum, 6)}` },
      );
    }),
  );
}

function accumulateAnim(): AnimationDef {
  const f = (t: number) => 1 + 0.5 * Math.sin(2 * t);
  const A = (x: number) => x + 0.25 * (1 - Math.cos(2 * x));
  return anim(
    'accumulate',
    'The area function grows at rate f',
    [0.5, 1, 1.5, 2, 2.5, 3].map((x) =>
      frame(
        scene([-0.1, 3.3], [-0.2, 3.8], [
          { kind: 'area', f, from: 0, to: x, role: 'q-f', opacity: 0.25 },
          { kind: 'fn', f, from: 0, to: 3.2, role: 'q-f', width: 3 },
          { kind: 'fn', f: A, from: 0, to: x, role: 'q-a', width: 3.5 },
          { kind: 'line', through: [x, A(x)], slope: f(x), role: 'q-slope', width: 2, dash: true },
          { kind: 'point', at: [x, A(x)], role: 'q-a', r: 6, label: `A = ${fmt(A(x), 3)}`, labelDir: 'nw' },
          { kind: 'point', at: [x, f(x)], role: 'q-f', r: 5, label: `f = ${fmt(f(x), 3)}`, labelDir: 'se' },
        ], `Shaded area under f from 0 to ${x}, and the area function A drawn up to ${x} with its tangent.`),
        `Up to x equals ${x}, the shaded area is A equals ${fmt(A(x), 3)}. The tangent to the area curve has slope ${fmt(f(x), 3)}: exactly the height of f there. ${x === 0.5 ? 'Where f is tall, the area grows fast.' : x === 3 ? 'The rate at which area accumulates is the function itself. That is the Fundamental Theorem.' : ''}`,
        { tex: R`A'(${x})=f(${x})=${fmt(f(x), 3)}`, say: `A prime of ${x} equals f of ${x}, which is ${fmt(f(x), 3)}` },
      ),
    ),
  );
}

function signedAnim(): AnimationDef {
  const steps: [number, string, string][] = [
    [Math.PI / 2, '1', 'Sine is positive here, so the area counts as positive: 1 so far.'],
    [Math.PI, '2', 'At pi the positive hump is complete: area 2.'],
    [(3 * Math.PI) / 2, '1', 'Below the axis, area counts as negative. Half the lower hump takes away 1.'],
    [2 * Math.PI, '0', 'Over a full period the lower hump cancels the upper one: the integral is 0, even though the total shaded area is 4.'],
  ];
  return anim(
    'signed',
    'Area below the axis counts as negative',
    steps.map(([x, total, cap]) =>
      frame(
        scene([-0.2, 6.6], [-1.4, 1.4], [
          { kind: 'area', f: Math.sin, from: 0, to: Math.min(x, Math.PI), role: 'result', opacity: 0.3 },
          ...(x > Math.PI ? [{ kind: 'area' as const, f: Math.sin, from: Math.PI, to: x, role: 'error' as const, opacity: 0.3 }] : []),
          { kind: 'fn', f: Math.sin, from: 0, to: 6.5, role: 'q-f', width: 3 },
          { kind: 'vline', x, role: 'muted', dash: true },
        ], `Sine from 0 to ${fmt(x, 3)}, area above the axis in green and below it in red.`),
        cap,
        { tex: R`\int_0^{${fmt(x, 4)}}\sin x\,dx=${total}`, say: `the integral of sine from 0 to ${fmt(x, 4)} is ${total}` },
      ),
    ),
  );
}

function errorReveal(): AnimationDef {
  const f = (x: number) => x * x;
  const ns = [2, 4, 8, 16, 32, 64];
  const errL = ns.map((n) => Math.abs(8 / 3 - riemann(f, 0, 2, n, 'left').sum));
  const errM = ns.map((n) => Math.abs(8 / 3 - riemann(f, 0, 2, n, 'mid').sum));
  return anim(
    'rule-error',
    'Error against number of rectangles',
    ns.map((n, k) =>
      frame(
        scene([0, 2], [-5, 0.5], [
          { kind: 'polyline', points: ns.slice(0, k + 1).map((m, i) => [Math.log10(m), Math.log10(errL[i])] as Pt), role: 'error', width: 2.5 },
          { kind: 'polyline', points: ns.slice(0, k + 1).map((m, i) => [Math.log10(m), Math.log10(errM[i])] as Pt), role: 'result', width: 2.5 },
          { kind: 'point', at: [Math.log10(n), Math.log10(errL[k])], role: 'error', r: 5, label: 'left', labelDir: 'ne' },
          { kind: 'point', at: [Math.log10(n), Math.log10(errM[k])], role: 'result', r: 5, label: 'midpoint', labelDir: 'sw' },
        ], `Log-log plot of error against n for the left and midpoint rules, up to n equals ${n}.`, { logTicks: { x: true, y: true }, xLabel: 'n', yLabel: 'error' }),
        k === 0
          ? `n equals 2: left error ${sayNum(errL[0], 3)}, midpoint error ${sayNum(errM[0], 3)}.`
          : `n equals ${n}: left error ${sayNum(errL[k], 3)}, midpoint error ${sayNum(errM[k], 3)}. Doubling n halved the left error but divided the midpoint error by ${fmt(errM[k - 1] / errM[k], 3)}.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const FUNCS: Record<string, { label: string; f: (x: number) => number; a: number; b: number; exact: number; y: [number, number] }> = {
  sq: { label: 'x² on [0, 2]', f: (x) => x * x, a: 0, b: 2, exact: 8 / 3, y: [-0.3, 4.3] },
  sin: { label: 'sin x on [0, π]', f: Math.sin, a: 0, b: Math.PI, exact: 2, y: [-0.2, 1.2] },
  exp: { label: 'eˣ on [0, 1]', f: Math.exp, a: 0, b: 1, exact: Math.E - 1, y: [-0.2, 2.9] },
  bump: { label: '1/(1+x²) on [0, 1]', f: (x) => 1 / (1 + x * x), a: 0, b: 1, exact: Math.PI / 4, y: [-0.1, 1.15] },
};

const riemannLab: SandboxDef = {
  id: 'riemann-lab',
  title: 'Riemann sum lab',
  intro: R`Pick a function and a rule, then change the number of pieces {{n|n}}. The shaded total is the estimate; the readouts compare it with the exact integral.`,
  choices: [
    { id: 'f', label: 'Function', init: 'sq', options: Object.entries(FUNCS).map(([value, d]) => ({ value, label: d.label })) },
    {
      id: 'rule',
      label: 'Rule',
      init: 'left',
      options: [
        { value: 'left', label: 'Left endpoints' },
        { value: 'right', label: 'Right endpoints' },
        { value: 'mid', label: 'Midpoints' },
        { value: 'trap', label: 'Trapezoids' },
      ],
    },
  ],
  sliders: [{ id: 'n', label: 'pieces n', min: 1, max: 64, step: 1, init: 4, role: 'q-h' }],
  render: (s) => {
    const d = FUNCS[s.choices.f];
    const n = Math.round(s.values.n);
    const { sum, items } = riemann(d.f, d.a, d.b, n, s.choices.rule as Rule);
    const err = sum - d.exact;
    const readouts: Readout[] = [
      { label: 'estimate', value: fmt(sum, 8), role: 'q-h' },
      { label: 'exact', value: fmt(d.exact, 8), role: 'q-f' },
      { label: 'error', value: Math.abs(err) < 1e-15 ? '0' : err.toExponential(2), role: 'error' },
      { label: 'function evaluations', value: String(s.choices.rule === 'trap' ? n + 1 : n), role: 'muted' },
    ];
    const pad = (d.b - d.a) * 0.05;
    return {
      scene: scene([d.a - pad, d.b + pad], d.y, [...items, { kind: 'fn', f: d.f, from: d.a - pad, to: d.b + pad, role: 'q-f', width: 3 }], `${d.label} with ${n} pieces using the ${s.choices.rule} rule.`),
      readouts,
    };
  },
  tryThis: [
    'For x², is the left sum too small or too large? Why, for an increasing function?',
    'Set n = 8 and compare left with midpoint errors. Then try n = 16. Which shrinks faster?',
    'Midpoint and trapezoid errors have opposite signs for x². Their weighted mix (2M + T)/3 is Simpson’s rule (topic 6.6).',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.5, 11], [-3, 34], [
  { kind: 'area', f: (t) => 3 * t, from: 0, to: 10, role: 'q-f', opacity: 0.25 },
  { kind: 'fn', f: (t) => 3 * t, from: 0, to: 10, role: 'q-f', width: 3.5 },
  { kind: 'label', at: [6.8, 8], text: 'distance = area', role: 'q-f', anchor: 'middle', size: 18, hand: true },
  { kind: 'label', at: [3, 28], text: 'speed 3t m/s for 10 s: how far?', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Speed of a car rising steadily from 0 to 30 metres per second over 10 seconds, with the area under the graph shaded.', { xLabel: 't (s)', yLabel: 'v (m/s)' });

const topic: Topic = {
  id: 'calc-integral',
  course: 'calculus',
  number: '1.5',
  title: 'The integral',
  blurb: 'Riemann sums, accumulation, the Fundamental Theorem.',
  icon: '∫',
  prereqs: ['calc-derivative'],
  glossary: [
    { id: 'riemann-sum', term: 'Riemann sum', def: 'An approximation of an integral by thin rectangles: {{\\sum f(x_i^*)\\,\\Delta x|the sum of f at sample points times the width}}. Left, right and midpoint sums differ in where each rectangle samples f.' },
    { id: 'definite-integral', term: 'Definite integral', def: 'The limit of Riemann sums as the rectangles get thinner, written {{\\int_a^b f(x)\\,dx|the integral from a to b of f of x d x}}: the signed area between the graph and the x-axis.' },
    { id: 'integrand', term: 'Integrand', def: 'The function being integrated: the f in {{\\int_a^b f(x)\\,dx|the integral of f}}.' },
    { id: 'signed-area', term: 'Signed area', def: 'Area counted positive above the x-axis and negative below it. The definite integral measures signed area.' },
    { id: 'antiderivative', term: 'Antiderivative', def: 'A function F with {{F\'=f|F prime equals f}}. Antiderivatives of the same f differ by a constant, written {{+C|plus C}}.' },
    { id: 'ftc', term: 'Fundamental Theorem of Calculus', def: 'Integration and differentiation undo each other: the area function {{\\int_a^x f|the integral from a to x of f}} has derivative f, and {{\\int_a^b f=F(b)-F(a)|the integral from a to b of f equals F of b minus F of a}} for any antiderivative F.' },
    { id: 'net-change', term: 'Net change', def: 'The integral of a rate gives the total change: {{\\int_a^b F\'(t)\\,dt=F(b)-F(a)|the integral of a rate equals the change}}. Integrating velocity gives displacement.' },
    { id: 'average-value', term: 'Average value', def: 'The constant height with the same integral: {{\\bar f=\\frac{1}{b-a}\\int_a^b f|f bar equals one over b minus a times the integral}}.' },
  ],
  formulas: [
    { name: 'Riemann sum', tex: R`\int_a^b f(x)\,dx=\lim_{n\to\infty}\sum_{i=1}^n f(x_i^*)\,\Delta x,\quad \Delta x=\frac{b-a}{n}`, say: 'the integral from a to b of f is the limit of the sum of f at the sample points times delta x, where delta x is b minus a over n' },
    { name: 'FTC part 1', tex: R`\frac{d}{dx}\int_a^x f(t)\,dt=f(x)`, say: 'the derivative of the integral from a to x of f of t is f of x' },
    { name: 'FTC part 2', tex: R`\int_a^b f(x)\,dx=F(b)-F(a),\quad F'=f`, say: 'the integral from a to b of f equals F of b minus F of a, where F prime is f' },
    { name: 'Power rule for integrals', tex: R`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C\quad(n\ne-1)`, say: 'the integral of x to the n is x to the n plus 1 over n plus 1, plus C, for n not minus 1' },
    { name: 'Average value', tex: R`\bar f=\frac{1}{b-a}\int_a^b f(x)\,dx`, say: 'f bar equals one over b minus a times the integral from a to b of f' },
    { name: 'Midpoint and trapezoid errors', tex: R`E_M\approx\frac{(b-a)h^2}{24}f'',\quad E_T\approx-\frac{(b-a)h^2}{12}f''`, say: 'the midpoint error is about b minus a times h squared over 24 times f double prime; the trapezoid error is about minus twice that' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A car speeds up steadily: its speed is 3t m/s at time t seconds. You only have the speedometer. How far does it travel in the first 10 seconds?',
      scene: hookScene,
      teaser: R`150 m: the area of the triangle under the speed graph, {{\frac12\cdot10\cdot30|one half times 10 times 30}}. Distance is the area under the speed graph. For curved graphs you need thinner and thinner rectangles, and their limit is the integral. Then a surprise: the area is found by *undoing* a derivative.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: area and accumulation',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The derivative answers "how fast is it changing?". The integral answers the reverse question: "given how fast it changes, how much has built up?" Distance from speed, total rainfall from rainfall rate, energy from power.' },
            { type: 'p', text: 'It needs the derivative (1.2). It leads to integration techniques (1.6), multiple integrals (1.10), differential equations (Course 5), probability densities (Course 4) and numerical quadrature (6.6).' },
            { type: 'note', kind: 'compsci', text: 'Every simulation that steps forward in time is accumulating rates: a time-stepping ODE solver is a running integral. The Riemann sums here are the first, simplest such methods.' },
          ],
        },
        {
          id: 'sums',
          title: 'Riemann sums',
          blocks: [
            { type: 'p', text: R`Split {{[a,b]|a to b}} into {{n|n}} strips of width {{\Delta x=\frac{b-a}{n}|delta x equals b minus a over n}}. In each strip, pick a sample point {{x_i^*|x i star}} and build a rectangle of height {{f(x_i^*)|f of x i star}}. Add them up: that is a [[riemann-sum|Riemann sum]].` },
            { type: 'eq', eq: { tex: R`S_n=\sum_{i=1}^{n} f(x_i^*)\,\Delta x`, say: 'S n equals the sum from i equals 1 to n of f of x i star times delta x', label: 'Riemann sum' } },
            { type: 'p', text: R`Left sums sample each strip’s left edge, right sums the right edge, midpoint sums the middle. For {{x^2|x squared}} on {{[0,2]|0 to 2}} with 4 strips: left 1.75, right 3.75, midpoint 2.625. The true area is {{\frac83\approx2.667|8 thirds, about 2.667}}.` },
          ],
        },
        {
          id: 'definite',
          title: 'The definite integral',
          blocks: [
            { type: 'p', text: R`As {{n\to\infty|n goes to infinity}}, every choice of sample points gives the same limit for a continuous {{f|f}}. That limit is the [[definite-integral|definite integral]]:` },
            { type: 'eq', eq: { tex: R`\int_a^b f(x)\,dx=\lim_{n\to\infty}\sum_{i=1}^n f(x_i^*)\,\Delta x`, say: 'the integral from a to b of f of x d x equals the limit of the Riemann sums', label: 'definite integral' } },
            { type: 'p', text: R`The {{\int|integral sign}} is a stretched S for "sum"; {{dx|d x}} is the limit of {{\Delta x|delta x}}. The [[integrand]] {{f|f}} can be any continuous function, and the result is a number, not a function.` },
            { type: 'note', kind: 'pitfall', text: R`The integral measures [[signed-area|signed area]]: parts below the axis count negative. {{\int_0^{2\pi}\sin x\,dx=0|the integral of sine over a full period is zero}}, though the shaded area is 4.` },
          ],
        },
        {
          id: 'props',
          title: 'Properties',
          blocks: [
            {
              type: 'list',
              items: [
                R`Linear: {{\int(af+bg)=a\int f+b\int g|the integral of a f plus b g equals a times the integral of f plus b times the integral of g}}.`,
                R`Additive over intervals: {{\int_a^b f+\int_b^c f=\int_a^c f|integral a to b plus b to c equals a to c}}.`,
                R`Reversing the limits flips the sign: {{\int_b^a f=-\int_a^b f|integral b to a equals minus integral a to b}}.`,
                R`If {{f\le g|f at most g}} on {{[a,b]|a to b}}, then {{\int_a^b f\le\int_a^b g|the integral of f is at most that of g}}.`,
              ],
            },
          ],
        },
        {
          id: 'ftc',
          title: 'The Fundamental Theorem',
          blocks: [
            { type: 'p', text: R`Let {{A(x)=\int_a^x f(t)\,dt|A of x equals the integral from a to x of f}} be the area so far. Moving {{x|x}} a little, by {{h|h}}, adds a thin strip of area about {{f(x)\,h|f of x times h}}. So {{\frac{A(x+h)-A(x)}{h}\to f(x)|the difference quotient of A goes to f of x}}:` },
            { type: 'eq', eq: { tex: R`A'(x)=f(x)`, say: 'A prime of x equals f of x', label: 'FTC part 1' } },
            { type: 'p', text: R`So the area function is an [[antiderivative]] of {{f|f}}. Any two antiderivatives differ by a constant, so for any {{F|F}} with {{F'=f|F prime equals f}}, {{\int_a^b f=F(b)-F(a)|the integral from a to b of f equals F of b minus F of a}}. That is the [[ftc|Fundamental Theorem of Calculus]]: area by undoing a derivative.` },
            { type: 'note', kind: 'intuition', text: 'The rate at which area accumulates under a curve is the height of the curve. A tall curve adds area fast; a curve at zero adds none.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: rectangles getting thinner, the area function growing at rate f, and area below the axis counting as negative.', anims: [refineAnim(), accumulateAnim(), signedAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-const', prompt: R`What is {{\int_0^4 3\,dx|the integral from 0 to 4 of 3 d x}}?`, answer: { kind: 'numeric', value: 12, absTol: 1e-9 }, explain: 'A rectangle 4 wide and 3 tall: area 12.' },
        { id: 'rc-ftc', prompt: R`If {{F'=f|F prime equals f}}, then {{\int_a^b f(x)\,dx|the integral from a to b of f}} equals…`, answer: { kind: 'mc', options: ['F(b) − F(a)', 'F(a) − F(b)', 'f(b) − f(a)', 'F(b) + F(a)'], correct: 0 }, explain: 'Fundamental Theorem, part 2: upper limit minus lower limit.' },
        { id: 'rc-sign', prompt: 'On an interval where f is negative, the integral of f is…', answer: { kind: 'mc', options: ['Positive', 'Negative', 'Zero', 'Undefined'], correct: 1 }, explain: 'Area below the axis counts as negative: signed area.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: using the integral',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'evaluate',
          title: 'Evaluating integrals with antiderivatives',
          blocks: [
            { type: 'p', text: R`Find an antiderivative, then subtract. The power rule reversed: {{\int x^n\,dx=\frac{x^{n+1}}{n+1}+C|the integral of x to the n is x to the n plus 1 over n plus 1 plus C}} for {{n\ne-1|n not minus 1}}, and {{\int\frac1x\,dx=\ln|x|+C|the integral of 1 over x is ln of the absolute value of x plus C}}.` },
            { type: 'eq', eq: { tex: R`\int_0^2 x^2\,dx=\Big[\tfrac{x^3}{3}\Big]_0^2=\frac83-0=\frac83`, say: 'the integral from 0 to 2 of x squared is x cubed over 3 between 0 and 2, which is 8 thirds', label: 'example' } },
            { type: 'p', text: R`Useful pairs: {{\int e^x=e^x|the integral of e to the x is e to the x}}, {{\int\cos x=\sin x|the integral of cos is sine}}, {{\int\sin x=-\cos x|the integral of sine is minus cos}}. Always check by differentiating your answer.` },
          ],
        },
        {
          id: 'netchange',
          title: 'Net change, displacement and distance',
          blocks: [
            { type: 'p', text: R`Integrating a rate gives the [[net-change|net change]]. Integrating velocity gives displacement: {{\int_a^b v(t)\,dt=s(b)-s(a)|the integral of v equals s of b minus s of a}}. If the object reverses, backward motion cancels forward motion.` },
            { type: 'p', text: R`Total distance travelled counts both directions as positive: {{\int_a^b |v(t)|\,dt|the integral of the absolute value of v}}. Split the interval where {{v|v}} changes sign and add the absolute values.` },
          ],
        },
        {
          id: 'average',
          title: 'Average value',
          blocks: [
            { type: 'p', text: R`The [[average-value|average value]] of {{f|f}} on {{[a,b]|a to b}} is the height of the rectangle with the same area: {{\bar f=\frac{1}{b-a}\int_a^b f|f bar equals 1 over b minus a times the integral}}. The average of {{x^2|x squared}} on {{[0,3]|0 to 3}} is {{\frac13\cdot9=3|one third of 9, which is 3}}.` },
            { type: 'note', kind: 'compsci', text: 'Averages over time are everywhere in simulation output: mean temperature, average power, time-averaged energy. Computing them means integrating sampled data numerically.' },
          ],
        },
        {
          id: 'errors',
          title: 'How good is a Riemann sum?',
          blocks: [
            { type: 'p', text: R`With strip width {{h|h}}, left and right sums have error proportional to {{h|h}}: doubling {{n|n}} halves the error. Midpoint and trapezoid sums have error proportional to {{h^2|h squared}}: doubling {{n|n}} divides it by 4.` },
            { type: 'p', text: R`Why? On each strip, the midpoint rule’s errors from a sloping {{f|f}} cancel on the two halves; only the curvature {{f''|f double prime}} is left, and it gives an error of size {{h^3|h cubed}} per strip, {{h^2|h squared}} in total.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: riemannLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`The midpoint rule for {{\int_0^2x^2\,dx|the integral of x squared from 0 to 2}} with 8 rectangles has error about 0.0104. With 16 rectangles, the error divides by about…`,
      answer: { kind: 'mc', options: ['2', '4', '8', '16'], correct: 1 },
      reveal: errorReveal(),
      explain: R`The midpoint error is proportional to {{h^2|h squared}}: halving {{h|h}} quarters it, from 0.0104 to 0.0026. On the log-log plot the midpoint line has slope −2 and the left-rule line slope −1.`,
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
          title: 'Costs and numerical issues',
          blocks: [
            { type: 'p', text: R`A rule with {{n|n}} strips costs about {{n|n}} evaluations of {{f|f}}. For a target error {{\varepsilon|epsilon}}, a first-order rule needs {{n\propto1/\varepsilon|n proportional to 1 over epsilon}}, a second-order rule only {{n\propto1/\sqrt\varepsilon|n proportional to 1 over root epsilon}}. Higher order is a huge saving.` },
            { type: 'p', text: 'Most integrals have no antiderivative in closed form (try e^(−x²)), so numerical integration is the everyday tool. Adaptive methods put more points where f changes quickly.' },
            { type: 'note', kind: 'pitfall', text: 'Smoothness matters: the h² error estimate needs a bounded f″. At a kink, jump or singularity the convergence slows. Split the interval at such points.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import integrate\n\nf = lambda x: x**2\nprint(integrate.quad(f, 0, 2))      # (2.666..., error estimate ~3e-14)\n\nx = np.linspace(0, 2, 101)          # 100 strips\nprint(np.trapezoid(f(x), x))        # 2.6668: error h**2 sized\n\nh = 2 / 100\nmid = np.arange(100) * h + h / 2\nprint(h * f(mid).sum())             # 2.66660", say: 'scipy integrate quad gives 2.667 with an error estimate. numpy trapezoid on 101 points gives 2.6668. The midpoint sum, h times the sum of f at the midpoints, gives 2.6666.' },
            { type: 'note', kind: 'python', text: 'quad returns a pair: the value and an estimate of its error. Use np.trapezoid (np.trapz in older NumPy) for sampled data, quad when you can evaluate f anywhere.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Computing F(a) − F(b) instead of F(b) − F(a).',
                'Forgetting that area below the axis is negative, or mixing up displacement and distance.',
                R`Using the power rule for {{n=-1|n equals minus 1}}: {{\int x^{-1}\,dx=\ln|x||the integral of 1 over x is ln absolute x}}.`,
                R`Dropping {{+C|plus C}} in indefinite integrals (it cancels in definite ones).`,
                'Thinking more rectangles always fixes things: rounding error and non-smooth f limit what a simple rule can do.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finite-volume methods for fluids keep track of the integral of mass, momentum and energy over each cell; conservation laws are integral statements.' },
            { type: 'p', text: 'Probabilities are integrals of densities, expected values are integrals, and Monte Carlo methods estimate high-dimensional integrals by random sampling.' },
            { type: 'p', text: 'Signal energy, work done by a force, and total dose of a drug are all integrals of sampled data computed with the trapezoid rule or better.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'The definite integral is the limit of Riemann sums: signed area under the curve.',
                R`FTC: the area function has derivative {{f|f}}, so {{\int_a^b f=F(b)-F(a)|the integral equals F of b minus F of a}} for any antiderivative.`,
                'Integrating a rate gives net change; integrate |v| for total distance.',
                R`Left and right sums have error {{\propto h|proportional to h}}; midpoint and trapezoid {{\propto h^2|proportional to h squared}}.`,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Evaluate {{\int_0^2(3x^2-2x)\,dx|the integral from 0 to 2 of 3 x squared minus 2 x}}.`,
      lines: [
        { tex: R`F(x)=x^3-x^2`, say: 'F of x equals x cubed minus x squared', why: 'Power rule in reverse on each term: 3x² → x³, 2x → x².' },
        { tex: R`F'(x)=3x^2-2x\ \checkmark`, say: 'F prime of x equals 3 x squared minus 2 x, check', why: 'Checked by differentiating.' },
        { tex: R`\int_0^2(3x^2-2x)\,dx=F(2)-F(0)`, say: 'the integral equals F of 2 minus F of 0', why: 'Fundamental Theorem.' },
        { tex: R`=(8-4)-(0-0)=4`, say: 'equals 8 minus 4, minus 0, which is 4', why: 'Upper minus lower.' },
      ],
      takeaway: 'Find an antiderivative, check it by differentiating, then evaluate at the upper limit minus the lower limit.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-cube',
          prompt: R`Evaluate {{\int_0^1 x^3\,dx|the integral from 0 to 1 of x cubed}}.`,
          answer: { kind: 'numeric', value: 0.25, relTol: 1e-9 },
          hints: ['Find an antiderivative of x³.', R`{{\frac{x^4}{4}|x to the 4 over 4}}.`, 'Evaluate at 1 and at 0, then subtract.'],
          solution: [{ tex: R`\Big[\tfrac{x^4}{4}\Big]_0^1=\tfrac14-0=\tfrac14`, say: 'x to the 4 over 4 between 0 and 1 is one quarter', why: 'Power rule reversed, then FTC.' }],
          solutionFinal: '1/4',
          truth: 'integrate(x**3, (x, 0, 1))',
        },
        {
          id: 'yt-sin',
          prompt: R`Evaluate {{\int_0^{\pi}\sin x\,dx|the integral from 0 to pi of sine x}}.`,
          answer: { kind: 'numeric', value: 2, relTol: 1e-9 },
          hints: [R`An antiderivative of {{\sin x|sine x}} is {{-\cos x|minus cos x}}.`, R`{{-\cos\pi=1|minus cos pi is 1}} and {{-\cos0=-1|minus cos 0 is minus 1}}.`, 'Upper minus lower.'],
          solution: [{ tex: R`\Big[-\cos x\Big]_0^{\pi}=1-(-1)=2`, say: 'minus cos x between 0 and pi is 1 minus minus 1, which is 2', why: 'FTC.' }],
          solutionFinal: '2',
          truth: 'integrate(sin(x), (x, 0, pi))',
        },
        {
          id: 'yt-left',
          prompt: R`Compute the left Riemann sum for {{\int_0^2x^2\,dx|the integral of x squared from 0 to 2}} with 4 strips.`,
          answer: { kind: 'numeric', value: 1.75, relTol: 1e-9 },
          hints: [R`{{\Delta x=0.5|delta x is 0.5}}; the left endpoints are 0, 0.5, 1, 1.5.`, 'Heights: 0, 0.25, 1, 2.25.', 'Add the heights and multiply by 0.5.'],
          solution: [
            { tex: R`0.5\,(0+0.25+1+2.25)`, say: '0.5 times 0 plus 0.25 plus 1 plus 2.25', why: 'Width times the sum of the left heights.' },
            { tex: R`=0.5\cdot3.5=1.75`, say: 'equals 0.5 times 3.5, which is 1.75', why: 'An underestimate of 8/3, as expected for an increasing function.' },
          ],
          solutionFinal: '7/4',
          truth: 'Rational(1, 2) * (0 + Rational(1, 4) + 1 + Rational(9, 4))',
        },
        {
          id: 'yt-avg',
          prompt: R`What is the average value of {{x^2|x squared}} on {{[0,3]|0 to 3}}?`,
          answer: { kind: 'numeric', value: 3, relTol: 1e-9 },
          hints: [R`{{\bar f=\frac{1}{b-a}\int_a^b f|f bar equals 1 over b minus a times the integral}}.`, R`{{\int_0^3x^2\,dx=9|the integral is 9}}.`, 'Divide by the length, 3.'],
          solution: [{ tex: R`\bar f=\frac13\int_0^3x^2\,dx=\frac13\cdot9=3`, say: 'f bar equals one third of 9, which is 3', why: 'Integral divided by the interval length.' }],
          solutionFinal: '3',
          truth: 'integrate(x**2, (x, 0, 3)) / 3',
        },
        {
          id: 'yt-ftc1',
          prompt: R`Find {{\frac{d}{dx}\int_0^x e^{t^2}\,dt|the derivative with respect to x of the integral from 0 to x of e to the t squared}}. Type it in terms of {{x|x}}.`,
          answer: { kind: 'expr', expr: 'exp(x^2)', vars: ['x'] },
          hints: ['You don’t need to evaluate the integral (it has no elementary antiderivative).', 'FTC part 1: the derivative of the area function is the integrand.', R`Put {{x|x}} in place of {{t|t}}.`],
          solution: [{ tex: R`\frac{d}{dx}\int_0^x e^{t^2}\,dt=e^{x^2}`, say: 'the derivative is e to the x squared', why: 'FTC part 1.' }],
          solutionFinal: 'exp(x**2)',
          truth: 'diff(integrate(exp(t**2), (t, 0, x)), x)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-riemann',
        title: 'Four integration rules',
        prompt: 'Write `riemann(f, a, b, n, rule)` for `rule` in `"left"`, `"right"`, `"mid"`, `"trap"`, using `n` equal strips. Raise `ValueError` for any other rule. `f` takes a float and returns a float.',
        starter: 'def riemann(f, a, b, n, rule):\n    h = (b - a) / n\n    return 0.0\n',
        solution:
          'def riemann(f, a, b, n, rule):\n    h = (b - a) / n\n    xs = [a + i * h for i in range(n)]\n    if rule == "left":\n        return h * sum(f(x) for x in xs)\n    if rule == "right":\n        return h * sum(f(x + h) for x in xs)\n    if rule == "mid":\n        return h * sum(f(x + h / 2) for x in xs)\n    if rule == "trap":\n        return h * sum((f(x) + f(x + h)) / 2 for x in xs)\n    raise ValueError(rule)\n',
        tests: [
          'import math',
          'sq = lambda x: x * x',
          'def test_known_values():',
          '    assert abs(riemann(sq, 0, 2, 4, "left") - 1.75) < 1e-12',
          '    assert abs(riemann(sq, 0, 2, 4, "right") - 3.75) < 1e-12',
          '    assert abs(riemann(sq, 0, 2, 4, "mid") - 2.625) < 1e-12',
          '    assert abs(riemann(sq, 0, 2, 4, "trap") - 2.75) < 1e-12',
          'def test_orders():',
          '    e1 = abs(riemann(math.sin, 0, math.pi, 32, "mid") - 2)',
          '    e2 = abs(riemann(math.sin, 0, math.pi, 64, "mid") - 2)',
          '    assert 3.8 < e1 / e2 < 4.2, e1 / e2',
          '    l1 = abs(riemann(math.exp, 0, 1, 32, "left") - (math.e - 1))',
          '    l2 = abs(riemann(math.exp, 0, 1, 64, "left") - (math.e - 1))',
          '    assert 1.9 < l1 / l2 < 2.1, l1 / l2',
          'def test_bad_rule():',
          '    try:',
          '        riemann(sq, 0, 1, 4, "simpson")',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Strip i runs from a + i·h to a + (i+1)·h.', 'Left samples the start, right the end, mid the centre; trap averages start and end.', 'Multiply the sum of heights by h. Raise ValueError at the end.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in a vectorised midpoint rule with NumPy.',
      template: 'import numpy as np\n\ndef midpoint(f, a, b, n):\n    h = (b - a) / n\n    x = a + (np.arange(n) + ⟦half⟧) * h\n    return h * ⟦total⟧\n',
      blanks: [
        { id: 'half', answers: ['0.5', '1/2', '.5'], check: 'exact', width: 5, hint: 'How far into each strip is its midpoint, in strip widths?' },
        { id: 'total', answers: ['f(x).sum()', 'np.sum(f(x))', 'sum(f(x))'], check: 'exact', width: 14, hint: 'Add up the heights at all midpoints.' },
      ],
      tests: ['def test_sq():', '    assert abs(midpoint(lambda x: x**2, 0, 2, 4) - 2.625) < 1e-12', 'def test_sin():', '    assert abs(midpoint(np.sin, 0, np.pi, 1000) - 2) < 1e-6'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Physics simulation', title: 'Time stepping', text: 'Positions come from integrating velocities, velocities from integrating accelerations. Every physics engine is a carefully designed running integral.' },
        { field: 'Fluid dynamics', title: 'Conservation laws', text: 'Finite-volume solvers update the integral of mass, momentum and energy in each cell from the fluxes through its faces.' },
        { field: 'Statistics', title: 'Probabilities', text: 'The probability that a measurement lies in a range is the integral of its density over that range.' },
        { field: 'Engineering', title: 'Work and energy', text: 'Work is the integral of force over distance; energy used is the integral of power over time, computed from sampled sensor data.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-distance',
          title: 'Displacement and distance from samples',
          difficulty: 'easy',
          prompt: 'Velocities `v` (a list) are sampled every `dt` seconds. Using the left rule, return the pair `(displacement, distance)`: the integral of v and the integral of |v|.',
          starter: 'def travel(v, dt):\n    return 0.0, 0.0\n',
          solution: 'def travel(v, dt):\n    return dt * sum(v), dt * sum(abs(x) for x in v)\n',
          tests: ['def test_back_and_forth():', '    d, s = travel([2, 2, -2, -2], 0.5)', '    assert d == 0 and s == 4', 'def test_forward():', '    assert travel([1, 2, 3], 1.0) == (6.0, 6.0)'].join('\n'),
          hints: ['Left rule: each sample times dt.', 'Distance uses abs() on each sample.', 'return dt * sum(v), dt * sum(abs(x) for x in v)'],
        },
        {
          id: 'pb-average',
          title: 'Average value',
          difficulty: 'easy',
          prompt: 'Write `average(f, a, b, n=1000)` returning the average value of f on [a, b], with the integral computed by the midpoint rule.',
          starter: 'def average(f, a, b, n=1000):\n    return f((a + b) / 2)\n',
          solution: 'def average(f, a, b, n=1000):\n    h = (b - a) / n\n    total = h * sum(f(a + (i + 0.5) * h) for i in range(n))\n    return total / (b - a)\n',
          tests: ['import math', 'def test_sq():', '    assert abs(average(lambda x: x * x, 0, 3) - 3) < 1e-5', 'def test_sin():', '    assert abs(average(math.sin, 0, math.pi) - 2 / math.pi) < 1e-6'].join('\n'),
          hints: ['Compute the integral with the midpoint rule.', 'Divide by the interval length b − a.', 'The h and the 1/(b − a) combine to 1/n.'],
        },
        {
          id: 'pb-cumtrapz',
          title: 'Running integral',
          difficulty: 'medium',
          prompt: 'Write `cumulative(y, dx)` returning a list whose k-th entry is the trapezoid-rule integral of the samples `y[0..k]` (so entry 0 is 0). This is the area function A(x) from sampled data.',
          starter: 'def cumulative(y, dx):\n    return [0.0] * len(y)\n',
          solution: 'def cumulative(y, dx):\n    out = [0.0]\n    for k in range(1, len(y)):\n        out.append(out[-1] + dx * (y[k - 1] + y[k]) / 2)\n    return out\n',
          tests: [
            'def test_linear_is_exact():',
            '    y = [2 * k * 0.1 for k in range(11)]',
            '    A = cumulative(y, 0.1)',
            '    assert len(A) == 11 and A[0] == 0',
            '    assert abs(A[-1] - 1.0) < 1e-12',
            'def test_square():',
            '    n = 200; dx = 2 / n',
            '    A = cumulative([(k * dx) ** 2 for k in range(n + 1)], dx)',
            '    assert abs(A[-1] - 8 / 3) < 1e-4 and abs(A[n // 2] - 1 / 3) < 1e-4',
          ].join('\n'),
          hints: ['Start the list with 0.', 'Each new entry adds one trapezoid: dx·(y[k−1] + y[k])/2.', 'Loop k from 1 to len(y) − 1.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus I → Integrals: "Indefinite Integrals", "Computing Indefinite Integrals", "Area Problem", "Definition of the Definite Integral", "Computing Definite Integrals"', why: 'Worked examples and practice sets with solutions.' },
        { source: 'OpenStax Calculus Volume 1 (also on LibreTexts)', item: 'Chapter 5 "Integration": approximating areas, the definite integral, the Fundamental Theorem, integration formulas and the net change theorem', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'AP Calculus AB → "Integration and accumulation of change"', why: 'Interactive practice on Riemann sums and the Fundamental Theorem.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does a definite integral measure, how do Riemann sums approximate it, and why does differentiating the area function give back f? Use the words "rectangles", "limit" and "antiderivative".',
      quiz: [
        { id: 'qz-eval', prompt: R`Evaluate {{\int_1^3 2x\,dx|the integral from 1 to 3 of 2 x}}.`, answer: { kind: 'numeric', value: 8, absTol: 1e-9 }, explain: R`{{[x^2]_1^3=9-1=8|x squared between 1 and 3 is 9 minus 1, which is 8}}.` },
        { id: 'qz-order', prompt: 'Doubling n divides the error by about 4 for which rule?', answer: { kind: 'mc', options: ['Left endpoint', 'Right endpoint', 'Midpoint', 'None of them'], correct: 2 }, explain: 'Midpoint (and trapezoid) errors are proportional to h².' },
        { id: 'qz-dist', prompt: 'A particle moves forward then back to its start. The integral of its velocity over the trip is…', answer: { kind: 'mc', options: ['The total distance', 'Zero', 'Negative', 'Its top speed'], correct: 1 }, explain: 'The integral of velocity is displacement, the net change in position: zero for a round trip.' },
      ],
    },
  ],
};

export default topic;
