/**
 * Calculus 1.4 — Applications of derivatives.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';

const R = String.raw;

// ------------------------------------------------------------------ animations

function slopeSignAnim(): AnimationDef {
  const f = (x: number) => x * x * x / 3 - x;
  const df = (x: number) => x * x - 1;
  const xs = [-2, -1.5, -1, -0.4, 0.3, 1, 1.6];
  return anim(
    'slope-sign',
    'Where the tangent goes flat',
    xs.map((x0) => {
      const m = df(x0);
      const flat = Math.abs(m) < 1e-9;
      return frame(
        scene([-2.4, 2.4], [-1.6, 1.6], [
          { kind: 'fn', f, role: 'q-f', width: 3.5 },
          { kind: 'line', through: [x0, f(x0)], slope: m, role: flat ? 'done' : m > 0 ? 'result' : 'error', width: 2.5 },
          { kind: 'point', at: [x0, f(x0)], role: 'active', r: 6 },
        ], `Cubic curve with its tangent at x equals ${x0}, slope ${fmt(m, 3)}.`),
        flat
          ? `At x equals ${x0} the tangent is flat: slope 0. ${x0 < 0 ? 'The curve stops rising and starts falling: a local maximum.' : 'The curve stops falling and starts rising: a local minimum.'}`
          : `At x equals ${x0} the slope is ${fmt(m, 3)}: the curve is ${m > 0 ? 'rising' : 'falling'}.`,
      );
    }),
  );
}

function ladderAnim(): AnimationDef {
  const L = 5;
  const xs = [1, 2, 3, 4, 4.6];
  return anim(
    'ladder',
    'A sliding ladder: related rates',
    xs.map((x) => {
      const y = Math.sqrt(L * L - x * x);
      const dy = -(x / y) * 0.5;
      return frame(
        scene([-0.5, 6], [-0.5, 5.5], [
          { kind: 'segment', a: [0, 0], b: [0, 5.3], role: 'muted', width: 4 },
          { kind: 'segment', a: [0, 0], b: [5.8, 0], role: 'muted', width: 4 },
          { kind: 'segment', a: [x, 0], b: [0, y], role: 'q-f', width: 6 },
          { kind: 'point', at: [x, 0], role: 'q-x', label: `x = ${x} m`, labelDir: 'se' },
          { kind: 'point', at: [0, y], role: 'q-slope', label: `y = ${fmt(y, 3)} m`, labelDir: 'e' },
        ], `A 5 metre ladder with its foot ${x} metres from the wall and its top ${fmt(y, 3)} metres up.`, { size: [480, 440], grid: false }),
        `The foot is pulled out at 0.5 metres per second. With the foot ${x} metres out, the top slides down at ${fmt(-dy, 3)} metres per second.${x >= 4 ? ' The closer the ladder gets to the floor, the faster the top falls.' : ''}`,
        { tex: R`\frac{dy}{dt}=-\frac{x}{y}\frac{dx}{dt}=-\frac{${x}}{${fmt(y, 3)}}\cdot0.5=${fmt(dy, 3)}\ \text{m/s}`, say: `d y by d t equals minus x over y times d x by d t, which is ${fmt(dy, 3)} metres per second` },
      );
    }),
  );
}

export function newtonIterates(x0 = 1, n = 5): number[] {
  const xs = [x0];
  for (let i = 0; i < n; i++) xs.push(xs[i] - (xs[i] * xs[i] - 2) / (2 * xs[i]));
  return xs;
}

function newtonAnim(): AnimationDef {
  const f = (x: number) => x * x - 2;
  const xs = newtonIterates(1, 3);
  return anim(
    'newton',
    'Newton’s method: follow the tangent to the axis',
    xs.slice(0, 3).map((x, k) => {
      const nx = xs[k + 1];
      return frame(
        scene([0.8, 2.2], [-1.3, 2.9], [
          { kind: 'fn', f, role: 'q-f', width: 3.5 },
          { kind: 'segment', a: [x, 0], b: [x, f(x)], role: 'muted', dash: true },
          { kind: 'point', at: [x, f(x)], role: 'active', r: 6 },
          { kind: 'line', through: [x, f(x)], slope: 2 * x, role: 'result', width: 2.5 },
          { kind: 'point', at: [nx, 0], role: 'done', r: 6, label: `x${k + 1} = ${nx.toPrecision(8)}`, labelDir: 'se' },
          { kind: 'vline', x: Math.SQRT2, role: 'muted', label: '√2' },
        ], `Newton step from x equals ${x}: the tangent crosses the axis at ${nx.toPrecision(8)}.`),
        k === 0
          ? `Start at x 0 equals 1. The tangent there crosses the axis at 1.5: a better guess for the root, root 2.`
          : `From ${x.toPrecision(8)}, the tangent lands at ${nx.toPrecision(10)}. The error went from ${sayNum(Math.abs(x - Math.SQRT2), 2)} to ${sayNum(Math.abs(nx - Math.SQRT2), 2)}: roughly squared.`,
        { tex: R`x_{${k + 1}}=x_${k}-\frac{f(x_${k})}{f'(x_${k})}=${nx.toPrecision(8)}`, say: `x ${k + 1} equals x ${k} minus f over f prime, which is ${nx.toPrecision(8)}` },
      );
    }),
  );
}

function newtonReveal(): AnimationDef {
  const xs = newtonIterates(1, 4);
  const errs = xs.map((x) => Math.max(1e-17, Math.abs(x - Math.SQRT2)));
  return anim(
    'newton-digits',
    'Correct digits double each step',
    errs.map((_, k) =>
      frame(
        scene([-0.3, 4.3], [-17, 0.5], [
          { kind: 'polyline', points: errs.slice(0, k + 1).map((e, i) => [i, Math.log10(e)] as Pt), role: 'result', width: 2.5 },
          ...errs.slice(0, k + 1).map((e, i) => ({ kind: 'point' as const, at: [i, Math.log10(e)] as Pt, role: 'result' as const, r: 5 })),
        ], `Log of the error of Newton's method after ${k} steps.`, { logTicks: { y: true }, xLabel: 'step', yLabel: 'error' }),
        k === 0 ? 'Start: x equals 1, error about 0.41.' : `Step ${k}: x equals ${xs[k].toPrecision(15)}, error ${sayNum(errs[k], 2)}. ${k >= 2 ? 'The number of correct digits roughly doubles each step.' : ''}`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const boxLab: SandboxDef = {
  id: 'box-lab',
  title: 'Open-box designer',
  intro: R`Cut a square of side {{x|x}} from each corner of a 20 cm × 12 cm sheet and fold up the sides. The volume is {{V(x)=x(20-2x)(12-2x)|V of x equals x times 20 minus 2 x times 12 minus 2 x}}. Slide {{x|x}} and watch the tangent: the best box is where it goes flat.`,
  sliders: [{ id: 'x', label: 'cut size x (cm)', min: 0, max: 6, step: 0.01, init: 1, role: 'q-x' }],
  render: (s) => {
    const x = s.values.x;
    const V = (t: number) => t * (20 - 2 * t) * (12 - 2 * t);
    const dV = (t: number) => 12 * t * t - 128 * t + 240;
    const items: SceneItem[] = [
      { kind: 'fn', f: V, from: 0, to: 6, role: 'q-f', width: 3.5 },
      { kind: 'line', through: [x, V(x)], slope: dV(x), role: Math.abs(dV(x)) < 3 ? 'done' : 'result', width: 2 },
      { kind: 'point', at: [x, V(x)], role: 'active', r: 6 },
    ];
    const readouts: Readout[] = [
      { label: 'volume V(x)', value: `${fmt(V(x), 5)} cm³`, role: 'q-f' },
      { label: "V′(x)", value: fmt(dV(x), 4), role: Math.abs(dV(x)) < 3 ? 'done' : 'q-slope' },
      { label: 'box', value: `${fmt(20 - 2 * x, 3)} × ${fmt(12 - 2 * x, 3)} × ${fmt(x, 3)} cm`, role: 'q-x' },
    ];
    return { scene: scene([0, 6], [0, 300], items, `Graph of the box volume against cut size, with the tangent at x equals ${x}.`, { xLabel: 'x (cm)', yLabel: 'V (cm³)' }), readouts, note: Math.abs(dV(x)) < 3 ? 'Tangent flat: this is (very nearly) the largest box.' : undefined };
  },
  tryThis: [
    'Find the largest volume by sliding. Where is V′(x) zero?',
    'Why is the volume 0 at both x = 0 and x = 6? What does the box look like there?',
    'Left of the maximum V′ is positive, right of it negative. That sign change is the first-derivative test.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 44], [-2, 26], [
  { kind: 'segment', a: [0, 24], b: [44, 24], role: 'muted', width: 6 },
  { kind: 'label', at: [22, 25.2], text: 'wall', role: 'muted', anchor: 'middle', size: 15 },
  { kind: 'rect', x: 2, y: 22, w: 36, h: 2, role: 'q-slope', opacity: 0.35 },
  { kind: 'label', at: [20, 19.5], text: '2 × 36 = 72 m²', role: 'q-slope', anchor: 'middle', size: 15 },
  { kind: 'rect', x: 12, y: 10, w: 20, h: 14, role: 'q-f', opacity: 0.18 },
  { kind: 'rect', x: 12, y: 14, w: 20, h: 10, role: 'done', opacity: 0.35 },
  { kind: 'label', at: [22, 16.5], text: '10 × 20 = 200 m²', role: 'done', anchor: 'middle', size: 15 },
  { kind: 'label', at: [22, 2], text: '40 m of fence, three sides: which shape?', role: 'active', anchor: 'middle', hand: true, size: 22 },
], 'Pens of different shapes against a wall using 40 metres of fence on three sides.', { axes: false, grid: false });

const topic: Topic = {
  id: 'calc-applications',
  course: 'calculus',
  number: '1.4',
  title: 'Applications of derivatives',
  blurb: 'Optimisation, related rates, linearisation, Newton preview.',
  icon: '⛰',
  prereqs: ['calc-rules'],
  glossary: [
    { id: 'critical-point', term: 'Critical point', def: 'A point where {{f\'(x)=0|f prime of x equals zero}} or f′ does not exist. Interior maxima and minima of a differentiable function can only occur there.' },
    { id: 'local-extremum', term: 'Local maximum / minimum', def: 'A point higher (or lower) than every nearby point. The global maximum is the highest point of all on the domain.' },
    { id: 'concavity', term: 'Concavity', def: 'The way a graph bends: concave up where {{f\'\'>0|f double prime is positive}} (like a cup), concave down where {{f\'\'<0|f double prime is negative}}. A sign change is an inflection point.' },
    { id: 'related-rates', term: 'Related rates', def: 'Finding how fast one quantity changes from how fast another does, by differentiating the equation that links them with respect to time.' },
    { id: 'newton-method', term: 'Newton’s method', def: 'Root finding by following tangent lines: {{x_{n+1}=x_n-f(x_n)/f\'(x_n)|x n plus 1 equals x n minus f over f prime}}. Near a simple root the number of correct digits roughly doubles each step.' },
    { id: 'lhopital', term: 'L’Hôpital’s rule', def: 'For a 0/0 or ∞/∞ limit, {{\\lim f/g=\\lim f\'/g\'|the limit of f over g equals the limit of f prime over g prime}}, when the right-hand limit exists.' },
    { id: 'mvt', term: 'Mean value theorem', def: 'If f is continuous on [a, b] and differentiable inside, some point c has {{f\'(c)=\\frac{f(b)-f(a)}{b-a}|f prime of c equals the average rate}}: the instantaneous rate equals the average rate somewhere.' },
  ],
  formulas: [
    { name: 'Critical points', tex: R`f'(c)=0\ \text{or}\ f'(c)\ \text{undefined}`, say: 'f prime of c equals zero, or f prime of c is undefined' },
    { name: 'Second-derivative test', tex: R`f'(c)=0,\ f''(c)<0\Rightarrow\text{max};\quad f''(c)>0\Rightarrow\text{min}`, say: 'if f prime of c is zero and f double prime of c is negative, a maximum; if positive, a minimum' },
    { name: 'Mean value theorem', tex: R`f'(c)=\frac{f(b)-f(a)}{b-a}\ \text{for some } c\in(a,b)`, say: 'f prime of c equals f of b minus f of a, over b minus a, for some c between a and b' },
    { name: 'Linear approximation', tex: R`f(x)\approx f(a)+f'(a)(x-a),\qquad \Delta f\approx f'(a)\,\Delta x`, say: 'f of x is approximately f of a plus f prime of a times x minus a; the change in f is about f prime times the change in x' },
    { name: 'Newton’s method', tex: R`x_{n+1}=x_n-\frac{f(x_n)}{f'(x_n)}`, say: 'x n plus 1 equals x n minus f of x n over f prime of x n' },
    { name: 'L’Hôpital’s rule', tex: R`\lim_{x\to a}\frac{f(x)}{g(x)}=\lim_{x\to a}\frac{f'(x)}{g'(x)}\quad\left(\tfrac00\text{ or }\tfrac\infty\infty\right)`, say: 'for zero over zero or infinity over infinity, the limit of f over g equals the limit of f prime over g prime' },
    { name: 'Ladder (related rates)', tex: R`x^2+y^2=L^2\ \Rightarrow\ \frac{dy}{dt}=-\frac xy\frac{dx}{dt}`, say: 'x squared plus y squared equals L squared, so d y by d t equals minus x over y times d x by d t' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'You have 40 m of fence to make a rectangular pen against a long wall (the wall is the fourth side). What dimensions give the most area?',
      scene: hookScene,
      teaser: R`10 m out from the wall and 20 m along it, for 200 m². With width {{x|x}}, the area is {{A=x(40-2x)|A equals x times 40 minus 2 x}}, and the best {{x|x}} is where the area stops increasing: where {{A'(x)=0|A prime of x equals zero}}. Finding the best design, predicting how fast things change, approximating hard functions and finding roots: this topic puts the derivative to work.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: optimisation',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The derivative tells you the rate of change at every point. Knowing the rate lets you find where a quantity is largest or smallest, relate rates of linked quantities, approximate functions by lines, and hunt for roots.' },
            { type: 'p', text: 'It needs the rules from 1.3. It leads directly to multivariable optimisation (1.9), root finding (6.3) and optimisation algorithms (6.14).' },
            { type: 'note', kind: 'compsci', text: 'Engineering design, model fitting and training machine-learning models are all optimisation: choose inputs to make some output as small or as large as possible. The tools in this topic are the one-variable version of all of them.' },
          ],
        },
        {
          id: 'extrema',
          title: 'Maxima, minima and critical points',
          blocks: [
            { type: 'p', text: R`A [[local-extremum|local maximum]] is a point higher than everything nearby. At a smooth peak the tangent is flat. So interior maxima and minima happen at [[critical-point|critical points]]: where {{f'(x)=0|f prime of x equals zero}}, or where {{f'|f prime}} doesn’t exist (a corner).` },
            { type: 'p', text: R`To find the **largest** value of {{f|f}} on a closed interval {{[a,b]|a to b}}: list the critical points inside, add the two endpoints, evaluate {{f|f}} at all of them and take the biggest. Endpoints matter: the maximum is often at the edge.` },
            { type: 'note', kind: 'pitfall', text: R`{{f'(c)=0|f prime of c equals zero}} doesn’t guarantee an extremum. {{x^3|x cubed}} has {{f'(0)=0|f prime of zero equals zero}} but just flattens momentarily and keeps rising: an inflection point.` },
          ],
        },
        {
          id: 'tests',
          title: 'Telling maxima from minima',
          blocks: [
            { type: 'p', text: R`**First-derivative test:** if {{f'|f prime}} changes from positive to negative at {{c|c}}, the function rises then falls: a maximum. Negative to positive: a minimum. No sign change: neither.` },
            { type: 'p', text: R`**Second-derivative test:** {{f''|f double prime}} measures [[concavity]]. If {{f'(c)=0|f prime of c is zero}} and {{f''(c)<0|f double prime of c is negative}}, the graph bends down like a cap: a maximum. If {{f''(c)>0|f double prime of c is positive}}, a cup: a minimum. If {{f''(c)=0|f double prime of c is zero}}, the test says nothing.` },
            { type: 'eq', eq: { tex: R`f'(c)=0:\quad f''(c)<0\Rightarrow\text{local max},\qquad f''(c)>0\Rightarrow\text{local min}`, say: 'where f prime of c is zero: if f double prime is negative, a local maximum; if positive, a local minimum', label: 'second-derivative test' } },
          ],
        },
        {
          id: 'solve',
          title: 'How to solve an optimisation problem',
          blocks: [
            {
              type: 'list',
              items: [
                'Name the quantity to optimise and draw a picture.',
                'Write it as a function of one variable, using the constraint to eliminate the others (40 m of fence: length = 40 − 2x).',
                'Find the domain: which values of the variable make physical sense?',
                'Find the critical points, add the endpoints, and compare values.',
                'Answer the question asked, with units, and check it is sensible.',
              ],
            },
            { type: 'p', text: R`For the pen: {{A(x)=40x-2x^2|A of x equals 40 x minus 2 x squared}} on {{0\le x\le20|x from 0 to 20}}. {{A'(x)=40-4x=0|A prime equals 40 minus 4 x equals zero}} gives {{x=10|x equals 10}}, and {{A(10)=200|A of 10 is 200}} beats the endpoints, which give 0.` },
          ],
        },
        {
          id: 'why',
          title: 'Why: Fermat’s theorem and the mean value theorem',
          blocks: [
            { type: 'p', text: R`**Fermat:** if {{f|f}} has a local maximum at an interior point {{c|c}} where it is differentiable, then {{f'(c)=0|f prime of c is zero}}. Near a maximum, {{f(c+h)-f(c)\le0|f of c plus h minus f of c is at most zero}}. Divided by a positive {{h|h}} the quotient is ≤ 0; by a negative {{h|h}}, ≥ 0. The limit must be both, so it is 0.` },
            { type: 'p', text: R`The [[mvt|mean value theorem]] says a smooth journey’s average speed is reached at some instant: {{f'(c)=\frac{f(b)-f(a)}{b-a}|f prime of c equals the average rate}}. It is why {{f'>0|f prime positive}} everywhere means increasing, and why error estimates for numerical methods work.` },
            { type: 'note', kind: 'intuition', text: 'If you drove 100 km in one hour, at some moment your speedometer read exactly 100 km/h. That is the mean value theorem.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: tangents going flat at peaks and valleys, a sliding ladder, and Newton’s method closing in on √2.', anims: [slopeSignAnim(), ladderAnim(), newtonAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-crit', prompt: R`Where are the critical points of {{f(x)=x^2-6x+1|f of x equals x squared minus 6 x plus 1}}? Give the x-value.`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: R`{{f'(x)=2x-6=0|f prime equals 2 x minus 6, zero}} at {{x=3|x equals 3}}.` },
        { id: 'rc-second', prompt: R`At a critical point, {{f''(c)=-4|f double prime of c equals minus 4}}. What kind of point is it?`, answer: { kind: 'mc', options: ['Local maximum', 'Local minimum', 'Inflection point', 'Can’t tell'], correct: 0 }, explain: 'Negative second derivative: the graph bends down there, like a cap.' },
        { id: 'rc-endpoints', prompt: 'When finding the largest value of f on a closed interval, besides the critical points you must also check…', answer: { kind: 'mc', options: ['Where f = 0', 'The endpoints', 'Where f″ = 0', 'Nothing else'], correct: 1 }, explain: 'The maximum can sit at an edge of the interval, where f′ need not be 0.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: more applications',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'related',
          title: 'Related rates',
          blocks: [
            { type: 'p', text: R`When two changing quantities are linked by an equation, their rates are linked too. Differentiate the equation with respect to **time**, using the chain rule. That is [[related-rates|related rates]].` },
            { type: 'p', text: R`A 5 m ladder leans on a wall; its foot slides out at 0.5 m/s. With foot distance {{x|x}} and top height {{y|y}}, {{x^2+y^2=25|x squared plus y squared equals 25}}. Differentiate: {{2x\dot x+2y\dot y=0|2 x x dot plus 2 y y dot equals zero}}.` },
            { type: 'eq', eq: { tex: R`\frac{dy}{dt}=-\frac{x}{y}\,\frac{dx}{dt}`, say: 'd y by d t equals minus x over y times d x by d t', label: 'ladder' } },
            { type: 'p', text: R`At {{x=3|x equals 3}}, {{y=4|y equals 4}}: the top falls at {{\frac34\times0.5=0.375|three quarters times 0.5, which is 0.375}} m/s. As the ladder nears the floor, {{y\to0|y goes to zero}} and the fall speeds up.` },
          ],
        },
        {
          id: 'linear',
          title: 'Linear approximation and error propagation',
          blocks: [
            { type: 'p', text: R`Near {{a|a}} the tangent line is an excellent stand-in for {{f|f}} (1.2): {{f(x)\approx f(a)+f'(a)(x-a)|f of x is about f of a plus f prime of a times x minus a}}. For example {{\sqrt{4.1}\approx2+\frac{0.1}{4}=2.025|root 4.1 is about 2 plus 0.1 over 4, which is 2.025}}; the true value is 2.02485.` },
            { type: 'p', text: R`Read it as "a small change in the input causes a change {{\Delta f\approx f'(a)\,\Delta x|delta f about f prime times delta x}} in the output". That is how measurement errors propagate: a 1% error in a radius gives about a 2% error in an area, because {{A=\pi r^2|A equals pi r squared}} has {{A'/A=2/r|A prime over A equals 2 over r}}.` },
            { type: 'note', kind: 'compsci', text: 'Linearising around an operating point is how nonlinear systems are analysed in control, stability analysis (5.5 in the ODE course) and uncertainty propagation (4.10).' },
          ],
        },
        {
          id: 'newton',
          title: 'Newton’s method',
          blocks: [
            { type: 'p', text: R`To solve {{f(x)=0|f of x equals zero}}, replace {{f|f}} by its tangent at a guess {{x_n|x n}} and solve that instead. The tangent hits zero at the next guess:` },
            { type: 'eq', eq: { tex: R`x_{n+1}=x_n-\frac{f(x_n)}{f'(x_n)}`, say: 'x n plus 1 equals x n minus f of x n over f prime of x n', label: 'Newton’s method' } },
            { type: 'p', text: R`For {{x^2-2|x squared minus 2}} from {{x_0=1|x 0 equals 1}}: 1.5, 1.41667, 1.4142157, 1.414213562375. Near a simple root the error is roughly **squared** each step, so the number of correct digits doubles: this is [[newton-method|quadratic convergence]].` },
            { type: 'note', kind: 'pitfall', text: R`Newton can fail: if {{f'(x_n)\approx0|f prime is nearly zero}} the step shoots far away, and a bad start can cycle forever. For {{x^3-2x+2|x cubed minus 2 x plus 2}} from 0 the iterates go 1, 0, 1, 0, … Topic 6.3 covers safeguards.` },
          ],
        },
        {
          id: 'lhopital',
          title: 'L’Hôpital’s rule',
          blocks: [
            { type: 'p', text: R`For a {{0/0|zero over zero}} limit, replace top and bottom by their linear approximations: near {{a|a}}, {{f(x)\approx f'(a)(x-a)|f is about f prime of a times x minus a}} and {{g(x)\approx g'(a)(x-a)|g is about g prime of a times x minus a}}. The {{(x-a)|x minus a}} cancels:` },
            { type: 'eq', eq: { tex: R`\lim_{x\to a}\frac{f(x)}{g(x)}=\lim_{x\to a}\frac{f'(x)}{g'(x)}`, say: 'the limit of f over g equals the limit of f prime over g prime', label: 'L’Hôpital' } },
            { type: 'p', text: R`[[lhopital|L’Hôpital’s rule]] also works for {{\infty/\infty|infinity over infinity}}, and can be repeated: {{\lim_{x\to0}\frac{e^x-1-x}{x^2}=\lim\frac{e^x-1}{2x}=\lim\frac{e^x}{2}=\frac12|applying it twice gives one half}}. Check that you really have 0/0 or ∞/∞ first.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: boxLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`Newton’s method for {{x^2=2|x squared equals 2}} starts at {{x_0=1|x 0 equals 1}} (error about 0.4). After 4 steps, about how many correct digits of {{\sqrt2|root 2}} does it have?`,
      answer: { kind: 'mc', options: ['About 4', 'About 8', 'About 12', 'All 16'], correct: 2 },
      reveal: newtonReveal(),
      explain: R`The errors are 0.41, 0.086, 0.0025, 2.1 × 10⁻⁶, 1.6 × 10⁻¹²: each roughly the square of the one before. From the third step on, the correct digits double each step, so step 4 has about 12, and step 5 reaches full double precision.`,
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
            { type: 'p', text: R`Numerically, optimising a smooth {{f|f}} usually means solving {{f'(x)=0|f prime of x equals zero}}, for example with Newton’s method on {{f'|f prime}}: {{x_{n+1}=x_n-f'(x_n)/f''(x_n)|x n plus 1 equals x n minus f prime over f double prime}}.` },
            { type: 'p', text: 'Each Newton step needs f and f′. When f′ is unavailable or unreliable, methods that need only values are safer: bisection (guaranteed but slow), the secant method, or golden-section search for minima. SciPy’s brentq and minimize_scalar combine safe and fast steps.' },
            { type: 'p', text: R`Stopping rules matter. Stop when the step {{\lvert x_{n+1}-x_n\rvert|the size of the step}} or the residual {{\lvert f(x_n)\rvert|the size of f of x n}} falls below a tolerance, and always cap the number of iterations so a failing method can’t loop forever.` },
            { type: 'note', kind: 'compsci', text: 'A minimum is flat, so its location is less precise than its value: near a minimum, f changes like (x − x*)², and rounding error in f limits x* to about the square root of machine precision, around 8 digits.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "from scipy import optimize\n\nV = lambda x: x * (20 - 2*x) * (12 - 2*x)\nres = optimize.minimize_scalar(lambda x: -V(x), bounds=(0, 6), method='bounded')\nprint(res.x, V(res.x))                    # 2.4274 262.68\n\nprint(optimize.newton(lambda x: x*x - 2, 1.0, fprime=lambda x: 2*x))   # 1.4142135623730951\nprint(optimize.brentq(lambda x: x*x - 2, 0, 2))                        # 1.4142135623730951", say: 'scipy dot optimize: minimize scalar maximises the box volume by minimising minus V on 0 to 6, giving x about 2.43 and volume about 262.7. newton and brentq find root 2.' },
            { type: 'note', kind: 'python', text: 'SciPy minimises. To maximise V, minimise −V. Always pass bounds or a bracket when you know where the answer must lie.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting to check the endpoints of a closed interval.',
                R`Assuming every critical point is an extremum ({{x^3|x cubed}} at 0 is not).`,
                'Substituting numbers before differentiating in a related-rates problem: substitute after.',
                'Leaving the domain: a box cut larger than half the sheet is not a box.',
                'Running Newton’s method without an iteration cap or from a guess where f′ is nearly zero.',
                'Using L’Hôpital’s rule on a limit that is not 0/0 or ∞/∞.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Newton’s method is inside almost every nonlinear solver: implicit time steps for stiff ODEs, circuit simulators, and the equilibrium calculations of structural mechanics, usually in its multi-variable form with a Jacobian.' },
            { type: 'p', text: 'Optimal design (lightest beam that holds the load, least drag) and model calibration (parameters that best fit data) are optimisation problems, solved by gradient-based methods built from the ideas here.' },
            { type: 'p', text: 'Linearisation drives uncertainty estimates: the error in a computed result is approximately the derivative times the error in each input.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`Extrema of smooth functions sit at critical points ({{f'=0|f prime zero}}) or at endpoints; compare all candidates.`,
                'First-derivative test: sign change of f′. Second-derivative test: sign of f″.',
                'Related rates: differentiate the linking equation with respect to time, then substitute.',
                R`Linearisation {{\Delta f\approx f'\Delta x|delta f about f prime delta x}} approximates values and propagates errors.`,
                'Newton’s method follows tangents and doubles correct digits near a simple root, but needs a good start and safeguards.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: 'From a 20 cm × 12 cm sheet, cut equal squares of side x from the corners and fold up an open box. Which x gives the largest volume?',
      lines: [
        { tex: R`V(x)=x(20-2x)(12-2x),\quad 0\le x\le6`, say: 'V of x equals x times 20 minus 2 x times 12 minus 2 x, for x from 0 to 6', why: 'Height x, base (20 − 2x) by (12 − 2x). x can’t exceed 6.' },
        { tex: R`V(x)=4x^3-64x^2+240x`, say: 'V of x equals 4 x cubed minus 64 x squared plus 240 x', why: 'Expanded.' },
        { tex: R`V'(x)=12x^2-128x+240=0`, say: 'V prime of x equals 12 x squared minus 128 x plus 240, set to zero', why: 'Critical points.' },
        { tex: R`3x^2-32x+60=0\ \Rightarrow\ x=\frac{32\pm\sqrt{304}}{6}`, say: '3 x squared minus 32 x plus 60 equals zero, so x equals 32 plus or minus root 304, over 6', why: 'Divided by 4; quadratic formula.' },
        { tex: R`x\approx2.427\ \ (\text{the other root, }8.24,\text{ is outside }[0,6])`, say: 'x is about 2.427; the other root, 8.24, is outside the domain', why: 'Kept the root inside the domain.' },
        { tex: R`V(2.427)\approx262.7\ \text{cm}^3,\quad V(0)=V(6)=0`, say: 'V of 2.427 is about 262.7 cubic centimetres; at the endpoints the volume is zero', why: 'Compared with the endpoints: this is the maximum.' },
      ],
      takeaway: 'Write the quantity as a function of one variable, state its domain, then compare critical points with the endpoints. The algebra may produce a root that is physically impossible; the domain removes it.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-max',
          prompt: R`What is the largest value of {{f(x)=x(10-x)|f of x equals x times 10 minus x}}?`,
          answer: { kind: 'numeric', value: 25, relTol: 1e-9 },
          hints: ['Expand and differentiate.', R`{{f'(x)=10-2x|f prime equals 10 minus 2 x}}.`, R`It is zero at {{x=5|x equals 5}}. Evaluate {{f(5)|f of 5}}.`],
          solution: [
            { tex: R`f'(x)=10-2x=0\Rightarrow x=5`, say: 'f prime equals 10 minus 2 x, zero at x equals 5', why: 'Critical point.' },
            { tex: R`f''=-2<0,\quad f(5)=25`, say: 'f double prime is minus 2, negative, and f of 5 is 25', why: 'Second-derivative test: a maximum.' },
          ],
          solutionFinal: '25',
          truth: 'maximum(x*(10 - x), x)',
        },
        {
          id: 'yt-circle',
          prompt: R`A circle’s radius grows at 2 cm/s. How fast is its area growing when the radius is 5 cm? Include units.`,
          answer: { kind: 'numeric', value: 20 * Math.PI, relTol: 1e-3, unit: 'cm^2/s' },
          hints: [R`{{A=\pi r^2|A equals pi r squared}}. Differentiate with respect to time.`, R`{{\frac{dA}{dt}=2\pi r\frac{dr}{dt}|d A by d t equals 2 pi r d r by d t}}.`, R`Substitute {{r=5|r equals 5}} and {{dr/dt=2|d r by d t equals 2}}.`],
          solution: [
            { tex: R`\frac{dA}{dt}=2\pi r\,\frac{dr}{dt}`, say: 'd A by d t equals 2 pi r d r by d t', why: 'Chain rule on A = πr².' },
            { tex: R`=2\pi\cdot5\cdot2=20\pi\approx62.8\ \text{cm}^2/\text{s}`, say: 'equals 2 pi times 5 times 2, which is 20 pi, about 62.8 square centimetres per second', why: 'Substituted after differentiating.' },
          ],
          solutionFinal: '20*pi',
          truth: 'diff(pi*r**2, r).subs(r, 5) * 2',
        },
        {
          id: 'yt-linapprox',
          prompt: R`Use a linear approximation at 4 to estimate {{\sqrt{4.1}|root 4.1}}.`,
          answer: { kind: 'numeric', value: 2.025, relTol: 1e-6 },
          hints: [R`{{f(x)=\sqrt x|f of x equals root x}}, {{a=4|a equals 4}}.`, R`{{f'(x)=\frac{1}{2\sqrt x}|f prime equals 1 over 2 root x}}, so {{f'(4)=\frac14|f prime of 4 is one quarter}}.`, R`{{f(4.1)\approx2+\frac14\cdot0.1|f of 4.1 is about 2 plus one quarter of 0.1}}.`],
          solution: [
            { tex: R`\sqrt{4.1}\approx\sqrt4+\frac{1}{2\sqrt4}(0.1)`, say: 'root 4.1 is about root 4 plus 1 over 2 root 4 times 0.1', why: 'Tangent line at 4.' },
            { tex: R`=2+0.025=2.025`, say: 'equals 2 plus 0.025, which is 2.025', why: 'True value 2.02485: error about 0.00015.' },
          ],
          solutionFinal: '2.025',
          truth: 'sqrt(4) + diff(sqrt(x), x).subs(x, 4) * Rational(1, 10)',
        },
        {
          id: 'yt-newton',
          prompt: R`Do one Newton step for {{f(x)=x^2-2|f of x equals x squared minus 2}} from {{x_0=1|x 0 equals 1}}. What is {{x_1|x 1}}?`,
          answer: { kind: 'numeric', value: 1.5, relTol: 1e-9 },
          hints: [R`{{x_1=x_0-f(x_0)/f'(x_0)|x 1 equals x 0 minus f over f prime}}.`, R`{{f(1)=-1|f of 1 is minus 1}}, {{f'(1)=2|f prime of 1 is 2}}.`, R`{{1-(-1)/2|1 minus minus 1 over 2}}.`],
          solution: [{ tex: R`x_1=1-\frac{-1}{2}=1.5`, say: 'x 1 equals 1 minus minus 1 over 2, which is 1.5', why: 'Newton’s formula.' }],
          solutionFinal: '3/2',
          truth: '1 - (1**2 - 2)/(2*1)',
        },
        {
          id: 'yt-lhopital',
          prompt: R`Find {{\lim_{x\to0}\frac{e^x-1-x}{x^2}|the limit at zero of e to the x minus 1 minus x, over x squared}}.`,
          answer: { kind: 'numeric', value: 0.5, relTol: 1e-9 },
          hints: ['Substitution gives 0/0: use L’Hôpital’s rule.', R`Once: {{\frac{e^x-1}{2x}|e to the x minus 1 over 2 x}}, still 0/0.`, R`Again: {{\frac{e^x}{2}|e to the x over 2}}.`],
          solution: [
            { tex: R`\lim\frac{e^x-1-x}{x^2}=\lim\frac{e^x-1}{2x}=\lim\frac{e^x}{2}`, say: 'the limit equals the limit of e to the x minus 1 over 2 x, which equals the limit of e to the x over 2', why: 'L’Hôpital twice; both times it was 0/0.' },
            { tex: R`=\frac12`, say: 'equals one half', why: 'Substituted x = 0.' },
          ],
          solutionFinal: '1/2',
          truth: 'limit((exp(x) - 1 - x)/x**2, x, 0)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-newton',
        title: 'Newton’s method with safeguards',
        prompt: 'Write `newton(f, df, x0, tol=1e-14, maxit=50)` returning `(root, iterations)`. Stop when the step `|x_new − x|` is at most `tol * max(1, |x_new|)`. Raise `ZeroDivisionError` if `df(x) == 0`, and `RuntimeError` if it hasn’t converged after `maxit` steps.',
        starter: 'def newton(f, df, x0, tol=1e-14, maxit=50):\n    x = x0\n    for k in range(maxit):\n        x = x - f(x) / df(x)\n    return x, maxit\n',
        solution:
          'def newton(f, df, x0, tol=1e-14, maxit=50):\n    x = x0\n    for k in range(1, maxit + 1):\n        d = df(x)\n        if d == 0:\n            raise ZeroDivisionError("zero derivative")\n        x_new = x - f(x) / d\n        if abs(x_new - x) <= tol * max(1.0, abs(x_new)):\n            return x_new, k\n        x = x_new\n    raise RuntimeError("no convergence")\n',
        tests: [
          'import math',
          'def test_sqrt2_fast():',
          '    r, k = newton(lambda x: x*x - 2, lambda x: 2*x, 1.0)',
          '    assert abs(r - math.sqrt(2)) < 1e-15 and k <= 7, (r, k)',
          'def test_cos_equals_x():',
          '    r, k = newton(lambda x: math.cos(x) - x, lambda x: -math.sin(x) - 1, 1.0)',
          '    assert abs(math.cos(r) - r) < 1e-14',
          'def test_zero_derivative():',
          '    try:',
          '        newton(lambda x: x*x + 1, lambda x: 2*x, 0.0)',
          '    except ZeroDivisionError:',
          '        return',
          '    assert False',
          'def test_cycle_detected():',
          '    try:',
          '        newton(lambda x: x**3 - 2*x + 2, lambda x: 3*x*x - 2, 0.0, maxit=30)',
          '    except RuntimeError:',
          '        return',
          '    assert False, "this start cycles 0, 1, 0, 1 and should not converge"',
        ].join('\n'),
        hints: ['Count iterations from 1 and compute the new x from the tangent.', 'Check df(x) == 0 before dividing; compare |x_new − x| with the tolerance before moving on.', 'If the loop finishes without returning, raise RuntimeError.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in the closed-interval method: compare the endpoints and the critical points, and return the best.',
      template: 'def best_on_interval(f, a, b, critical_points):\n    candidates = [a, b] + [c for c in critical_points if ⟦cond⟧]\n    return ⟦pick⟧(candidates, key=f)\n\nV = lambda x: x * (20 - 2*x) * (12 - 2*x)\ncrit = [2.4274007043062196, 8.239265962360447]\nx_best = best_on_interval(V, 0, 6, crit)\n',
      blanks: [
        { id: 'cond', answers: ['a <= c <= b', 'a < c < b'], check: 'exact', width: 12, hint: 'Only critical points inside the interval count.' },
        { id: 'pick', answers: ['max'], check: 'exact', hint: 'We want the largest value of f.' },
      ],
      tests: ['def test_box():', '    assert abs(x_best - 2.4274007043062196) < 1e-12', 'def test_endpoint_wins():', '    assert best_on_interval(lambda x: x, 0, 5, [2.0]) == 5'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Engineering design', title: 'Shape optimisation', text: 'Wings, heat sinks and structural parts are optimised by computing how a performance measure changes with each design parameter and moving towards improvement.' },
        { field: 'Numerical solvers', title: 'Newton inside everything', text: 'Implicit ODE solvers, circuit simulators and nonlinear finite-element codes solve equations at every step with Newton’s method, relying on its fast convergence near the solution.' },
        { field: 'Measurement science', title: 'Error propagation', text: 'The uncertainty of a computed quantity is estimated with derivatives: Δf ≈ f′Δx for each uncertain input.' },
        { field: 'Robotics and tracking', title: 'Related rates', text: 'Converting joint speeds into hand speed, or a camera’s angular rate into target speed, is a related-rates computation done many times a second.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-vertex',
          title: 'Vertex of a parabola',
          difficulty: 'easy',
          prompt: 'Write `vertex(a, b, c)` returning the x-coordinate where {{ax^2+bx+c|a x squared plus b x plus c}} has zero slope (assume a ≠ 0).',
          starter: 'def vertex(a, b, c):\n    pass\n',
          solution: 'def vertex(a, b, c):\n    return -b / (2 * a)\n',
          tests: ['def test_values():', '    assert vertex(1, -6, 1) == 3', '    assert vertex(-2, 40, 0) == 10'].join('\n'),
          hints: ['Differentiate: 2ax + b.', 'Set it to zero.', 'return -b / (2 * a)'],
        },
        {
          id: 'pb-linear',
          title: 'Build a linear approximation',
          difficulty: 'easy',
          prompt: 'Write `linearise(f, df, a)` returning the function x ↦ f(a) + f′(a)(x − a).',
          starter: 'def linearise(f, df, a):\n    pass\n',
          solution: 'def linearise(f, df, a):\n    fa, da = f(a), df(a)\n    return lambda x: fa + da * (x - a)\n',
          tests: ['import math', 'def test_sqrt():', '    L = linearise(math.sqrt, lambda x: 0.5 / math.sqrt(x), 4.0)', '    assert abs(L(4.1) - 2.025) < 1e-12', 'def test_exact_at_a():', '    L = linearise(math.exp, math.exp, 1.0)', '    assert abs(L(1.0) - math.e) < 1e-15'].join('\n'),
          hints: ['Compute f(a) and f′(a) once.', 'Return a function of x.', 'lambda x: fa + da * (x - a)'],
        },
        {
          id: 'pb-golden',
          title: 'Golden-section search',
          difficulty: 'medium',
          prompt: 'Write `golden_max(f, a, b, tol=1e-9)` that finds the maximiser of a function with a single peak on [a, b] using only function values. Keep two interior points c = b − r(b − a) and d = a + r(b − a) with r = (√5 − 1)/2; if f(c) > f(d) the peak is in [a, d], otherwise in [c, b]. Stop when b − a < tol.',
          starter: 'def golden_max(f, a, b, tol=1e-9):\n    return (a + b) / 2\n',
          solution:
            'import math\n\ndef golden_max(f, a, b, tol=1e-9):\n    r = (math.sqrt(5) - 1) / 2\n    c, d = b - r * (b - a), a + r * (b - a)\n    fc, fd = f(c), f(d)\n    while b - a > tol:\n        if fc > fd:\n            b, d, fd = d, c, fc\n            c = b - r * (b - a)\n            fc = f(c)\n        else:\n            a, c, fc = c, d, fd\n            d = a + r * (b - a)\n            fd = f(d)\n    return (a + b) / 2\n',
          tests: [
            'def test_box():',
            '    V = lambda x: x * (20 - 2*x) * (12 - 2*x)',
            '    assert abs(golden_max(V, 0, 6) - 2.4274007043062196) < 1e-7',
            'def test_parabola():',
            '    assert abs(golden_max(lambda x: -(x - 1.3)**2, -5, 5) - 1.3) < 1e-7',
          ].join('\n'),
          hints: ['The ratio r ≈ 0.618 lets you reuse one of the two interior points each step.', 'If f(c) > f(d), throw away [d, b]: the old c becomes the new d.', 'Otherwise throw away [a, c]: the old d becomes the new c. Evaluate only the one new point.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus I → Applications of Derivatives: "Minimum and Maximum Values", "Finding Absolute Extrema", "Optimization", "L’Hospital’s Rule", "Linear Approximations", "Newton’s Method"; and "Related Rates" in the Derivatives chapter', why: 'Many worked examples and practice problems.' },
        { source: 'OpenStax Calculus Volume 1 (also on LibreTexts)', item: 'Chapter 4 "Applications of Derivatives": related rates, linear approximations, maxima and minima, applied optimisation, L’Hôpital’s rule, Newton’s method', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'AP Calculus AB → "Contextual applications of differentiation" and "Applying derivatives to analyze functions"', why: 'Interactive practice.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: how do you find the best value of a quantity, how do related rates work, and why does Newton’s method converge so fast near a root? Use the words "critical point", "endpoint" and "tangent".',
      quiz: [
        { id: 'qz-min', prompt: R`Where is {{f(x)=x^2-4x+7|f of x equals x squared minus 4 x plus 7}} smallest? Give the x-value.`, answer: { kind: 'numeric', value: 2, absTol: 1e-9 }, explain: R`{{f'=2x-4=0|f prime equals 2 x minus 4, zero}} at 2, and {{f''=2>0|f double prime is positive}}: a minimum.` },
        { id: 'qz-err', prompt: 'A sphere’s radius is measured with a 1% error. About how large is the error in its computed volume?', answer: { kind: 'mc', options: ['1%', '2%', '3%', '9%'], correct: 2 }, explain: R`{{V\propto r^3|V proportional to r cubed}}, so {{\Delta V/V\approx3\,\Delta r/r|relative change in V is about 3 times that in r}}.` },
        { id: 'qz-newton', prompt: 'What makes Newton’s method fail?', answer: { kind: 'mc', options: ['Starting too close to the root', 'f′(xₙ) near zero, or a poor starting guess', 'Using too many iterations', 'A function with a simple root'], correct: 1 }, explain: 'A nearly flat tangent sends the next guess far away; a bad start can wander or cycle.' },
      ],
    },
  ],
};

export default topic;
