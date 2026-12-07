/**
 * Calculus 1.3 — Differentiation rules.
 * Derivatives quoted here were checked with sympy (see npm run verify).
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;

// ------------------------------------------------------------------ animations

/** Product rule as a growing rectangle with sides f and g. */
function productAnim(): AnimationDef {
  const f = 3, g = 2, df = 0.9, dg = 0.6;
  const sc = (k: number, note: string, alt: string): Scene => {
    const items: SceneItem[] = [
      { kind: 'rect', x: 0, y: 0, w: f, h: g, role: 'q-f', opacity: 0.35 },
      { kind: 'label', at: [f / 2, g / 2], text: 'f · g', role: 'q-f', anchor: 'middle', hand: true, size: 28 },
      { kind: 'brace', a: [0, -0.3], b: [f, -0.3], text: 'f', role: 'q-f' },
      { kind: 'brace', a: [-0.3, 0], b: [-0.3, g], text: 'g', role: 'q-x' },
    ];
    if (k >= 1) {
      items.push({ kind: 'rect', x: f, y: 0, w: df, h: g, role: 'q-slope', opacity: 0.45 }, { kind: 'label', at: [f + df / 2, g / 2], text: 'Δf · g', role: 'q-slope', anchor: 'middle', hand: true, size: 18 });
      items.push({ kind: 'rect', x: 0, y: g, w: f, h: dg, role: 'given', opacity: 0.45 }, { kind: 'label', at: [f / 2, g + dg / 2], text: 'f · Δg', role: 'given', anchor: 'middle', hand: true, size: 18 });
    }
    if (k >= 2) items.push({ kind: 'rect', x: f, y: g, w: df, h: dg, role: 'error', opacity: 0.6 }, { kind: 'label', at: [f + df / 2, g + dg + 0.25], text: 'Δf·Δg', role: 'error', anchor: 'middle', size: 14 });
    items.push({ kind: 'label', at: [2.2, 3.6], text: note, role: 'active', anchor: 'middle', hand: true, size: 20 });
    return scene([-0.8, 4.8], [-0.8, 4], items, alt, { axes: false, grid: false, size: [520, 440] });
  };
  return anim('product', 'The product rule is a growing rectangle', [
    frame(sc(0, 'area = f · g', 'A rectangle of width f and height g.'), 'Think of f times g as the area of a rectangle with sides f and g.'),
    frame(sc(1, 'both sides grow', 'The rectangle with two new strips: delta f times g on the right, f times delta g on top.'), 'Now let x change a little. Side f grows by delta f, side g by delta g. Two new strips appear: delta f times g, and f times delta g.'),
    frame(sc(2, 'the corner is tiny', 'The two strips plus a small corner delta f times delta g.'), 'There is also a small corner, delta f times delta g. It is a product of two small changes, so it shrinks much faster than the strips.'),
    frame(sc(2, '(fg)′ = f′g + fg′', 'The same rectangle, summarised by the product rule.'), 'Divide the new area by the change in x and let the change go to zero. The corner vanishes and the strips give the product rule: f prime g plus f g prime.', { tex: R`(fg)'=\Q{slope}{f'}g+f\,\R{given}{g'}`, say: 'f g prime equals f prime g plus f g prime' }),
  ]);
}

/** Chain rule: a small interval is stretched twice. */
function chainAnim(): AnimationDef {
  // x -> u = 3x  -> y = u^2 at x = 1: u = 3, dy/du = 6, du/dx = 3
  const lines = (k: number, alt: string): Scene => {
    const items: SceneItem[] = [];
    const row = (y: number, label: string, role: 'q-x' | 'q-slope' | 'q-f', a: number, w: number, scale: number) => {
      items.push({ kind: 'segment', a: [0, y], b: [10, y], role: 'ink', width: 1.5 });
      items.push({ kind: 'label', at: [-0.2, y + 0.05], text: label, role, anchor: 'end', hand: true, size: 20 });
      items.push({ kind: 'segment', a: [a, y], b: [a + w * scale, y], role, width: 8 });
    };
    row(3, 'x', 'q-x', 1, 0.2, 1);
    if (k >= 1) row(2, 'u = 3x', 'q-slope', 1, 0.2, 3);
    if (k >= 2) row(1, 'y = u²', 'q-f', 1, 0.2, 18);
    if (k >= 1) items.push({ kind: 'label', at: [7.5, 2.6], text: '× 3  (du/dx)', role: 'q-slope', hand: true, size: 20 });
    if (k >= 2) items.push({ kind: 'label', at: [7.5, 1.6], text: '× 6  (dy/du at u = 3)', role: 'q-f', hand: true, size: 20 });
    if (k >= 3) items.push({ kind: 'label', at: [5, 0.25], text: 'total stretch: 3 × 6 = 18 = dy/dx', role: 'result', anchor: 'middle', hand: true, size: 22 });
    return scene([-2, 10.5], [0, 3.6], items, alt, { axes: false, grid: false, size: [640, 260] });
  };
  return anim('chain', 'The chain rule: stretch factors multiply', [
    frame(lines(0, 'A short interval on the x line.'), 'Take a short interval of x values near x equals 1.'),
    frame(lines(1, 'The inner function u equals 3 x stretches it by 3.'), 'The inner function u equals 3 x stretches every short interval by its derivative, 3.'),
    frame(lines(2, 'The outer function y equals u squared stretches it again, by 6.'), 'The outer function y equals u squared stretches it again, by its derivative at u equals 3, which is 6.'),
    frame(lines(3, 'Total stretch 18.'), 'Two stretches in a row multiply: 3 times 6 is 18. That product is the derivative of the composition, 9 x squared, at x equals 1.', { tex: R`\frac{dy}{dx}=\frac{dy}{du}\cdot\frac{du}{dx}=6\cdot3=18`, say: 'd y by d x equals d y by d u times d u by d x, 6 times 3, which is 18' }),
  ]);
}

/** Implicit differentiation on a circle. */
function circleAnim(): AnimationDef {
  const pts: Pt[] = [[3, 4], [5 * Math.cos(1.2), 5 * Math.sin(1.2)], [-4, 3], [4, -3]];
  const circle: Pt[] = range(0, 2 * Math.PI, 160).map((t) => [5 * Math.cos(t), 5 * Math.sin(t)] as Pt);
  return anim(
    'implicit',
    'Implicit differentiation: slopes on a circle',
    pts.map(([px, py], k) => {
      const m = -px / py;
      return frame(
        scene([-7, 7], [-6.5, 6.5], [
          { kind: 'polyline', points: circle, role: 'q-f', width: 3 },
          { kind: 'line', through: [px, py], slope: m, role: 'result', width: 2.5 },
          { kind: 'segment', a: [0, 0], b: [px, py], role: 'muted', dash: true },
          { kind: 'point', at: [px, py], role: 'active', label: `(${fmt(px, 3)}, ${fmt(py, 3)})`, labelDir: px >= 0 ? 'ne' : 'nw' },
        ], `Circle of radius 5 with the tangent at ${fmt(px, 3)}, ${fmt(py, 3)}, slope ${fmt(m, 3)}.`, { size: [460, 440] }),
        k === 0
          ? 'The circle x squared plus y squared equals 25 is not one function y of x. Still, every point has a tangent. At 3, 4 its slope is minus x over y, minus three quarters.'
          : `At ${fmt(px, 3)}, ${fmt(py, 3)}: slope minus x over y is ${fmt(m, 3)}. The tangent is always at right angles to the radius.`,
        { tex: R`\frac{dy}{dx}=-\frac{x}{y}=${fmt(m, 3)}`, say: `d y by d x equals minus x over y, ${fmt(m, 3)}` },
      );
    }),
  );
}

function forgotInnerReveal(): AnimationDef {
  const f = (x: number) => (3 * x + 1) ** 5;
  const sc = (items: SceneItem[], alt: string) => scene([-0.45, 0.3], [-0.3, 3.2], [{ kind: 'fn', f, role: 'q-f', width: 3.5 }, { kind: 'point', at: [0, 1], role: 'active', r: 5 }, ...items], alt);
  return anim('forgot-inner', 'The slope of (3x + 1)⁵ at 0', [
    frame(sc([{ kind: 'line', through: [0, 1], slope: 5, role: 'error', width: 2.5, dash: true }], 'The curve with a line of slope 5 through 0, 1, which is too shallow.'), 'Slope 5, from forgetting the inner function: the dashed line is clearly too shallow.'),
    frame(sc([{ kind: 'line', through: [0, 1], slope: 5, role: 'error', width: 2, dash: true }, { kind: 'line', through: [0, 1], slope: 15, role: 'result', width: 3 }], 'The curve with the correct tangent of slope 15.'), 'Slope 15 touches the curve: 5 times 1 to the 4, times 3. The inner function 3 x plus 1 changes three times as fast as x, and that factor must be included.'),
  ]);
}

// ------------------------------------------------------------------ sandbox

type Fn = { label: string; f: (x: number) => number; d: (x: number) => number };
const OUTER: Record<string, Fn> = {
  sin: { label: 'sin u', f: Math.sin, d: Math.cos },
  exp: { label: 'eᵘ', f: Math.exp, d: Math.exp },
  sq: { label: 'u²', f: (u) => u * u, d: (u) => 2 * u },
};
const INNER: Record<string, Fn> = {
  sq: { label: 'x²', f: (x) => x * x, d: (x) => 2 * x },
  three: { label: '3x', f: (x) => 3 * x, d: () => 3 },
  sin: { label: 'sin x', f: Math.sin, d: Math.cos },
};

const chainLab: SandboxDef = {
  id: 'chain-lab',
  title: 'Chain rule lab',
  intro: R`Build {{h(x)=f(g(x))|h of x equals f of g of x}} from an outer and an inner function, and drag the point. The tangent slope is the product {{f'(g(x))\cdot g'(x)|f prime of g of x times g prime of x}}; the readouts show both factors and compare the product with a numerical slope.`,
  choices: [
    { id: 'f', label: 'Outer f(u)', init: 'sin', options: Object.entries(OUTER).map(([value, v]) => ({ value, label: v.label })) },
    { id: 'g', label: 'Inner g(x)', init: 'sq', options: Object.entries(INNER).map(([value, v]) => ({ value, label: v.label })) },
  ],
  points: [{ id: 'p', label: 'point on h', init: [1, 0], role: 'q-x', constrain: (p, s) => { const x = Math.round(p[0] * 100) / 100; return [x, OUTER[s.choices.f].f(INNER[s.choices.g].f(x))]; } }],
  render: (s) => {
    const F = OUTER[s.choices.f], G = INNER[s.choices.g];
    const h = (x: number) => F.f(G.f(x));
    const x0 = s.points.p[0];
    const inner = G.d(x0), outer = F.d(G.f(x0));
    const slope = outer * inner;
    const num = (h(x0 + 1e-5) - h(x0 - 1e-5)) / 2e-5;
    const ys = Array.from({ length: 121 }, (_, i) => h(-2.5 + i / 24)).filter(Number.isFinite);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
    hi = Math.min(hi, 20);
    const readouts: Readout[] = [
      { label: "g′(x)  inner rate", value: fmt(inner, 5), role: 'q-x' },
      { label: "f′(g(x))  outer rate", value: fmt(outer, 5), role: 'q-f' },
      { label: 'product = h′(x)', value: fmt(slope, 6), role: 'q-slope' },
      { label: 'numerical slope', value: fmt(num, 6), role: 'result' },
    ];
    return {
      scene: scene([-2.5, 2.5], [lo - 0.1 * (hi - lo), hi + 0.1 * (hi - lo)], [{ kind: 'fn', f: h, role: 'q-f', width: 3.5, samples: 500 }, { kind: 'line', through: [x0, h(x0)], slope, role: 'result', width: 2.5 }], `Graph of ${F.label} with u equal to ${G.label}, and its tangent at x equals ${x0}.`),
      readouts,
    };
  },
  tryThis: [
    R`With {{\sin(x^2)|sine of x squared}}, drag to {{x=0|x equals 0}}. The inner rate is 0, so the slope is 0 whatever the outer rate is.`,
    R`Choose {{e^{3x}|e to the 3 x}}. The inner rate is always 3, so every slope is 3 times the height.`,
    R`Find a point where the outer rate is 0 but the inner one isn’t. What does the curve look like there?`,
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 10], [0, 3.6], [
  { kind: 'label', at: [0.8, 2.5], text: 'time t', role: 'q-t', hand: true, size: 24 },
  { kind: 'segment', a: [2.4, 2.6], b: [4, 2.6], role: 'muted', arrow: true },
  { kind: 'label', at: [3.2, 2.95], text: '+3 km per h', role: 'q-slope', anchor: 'middle', hand: true, size: 18 },
  { kind: 'label', at: [4.3, 2.5], text: 'height h', role: 'q-x', hand: true, size: 24 },
  { kind: 'segment', a: [6.2, 2.6], b: [7.6, 2.6], role: 'muted', arrow: true },
  { kind: 'label', at: [6.9, 2.95], text: '−6 °C per km', role: 'q-slope', anchor: 'middle', hand: true, size: 18 },
  { kind: 'label', at: [7.8, 2.5], text: 'temp T', role: 'q-f', hand: true, size: 24 },
  { kind: 'label', at: [5, 1.0], text: 'T per hour = ?', role: 'active', anchor: 'middle', hand: true, size: 28 },
], 'Time drives height at 3 kilometres per hour; height drives temperature at minus 6 degrees per kilometre. How fast does temperature change per hour?', { axes: false, grid: false, size: [640, 230] });

const topic: Topic = {
  id: 'calc-rules',
  course: 'calculus',
  number: '1.3',
  title: 'Differentiation rules',
  blurb: 'Product, quotient, chain; implicit differentiation.',
  icon: '⛓',
  prereqs: ['calc-derivative', 'f-explog', 'f-trig'],
  glossary: [
    { id: 'linearity', term: 'Linearity of the derivative', def: 'The derivative of {{af+bg|a f plus b g}} is {{af\'+bg\'|a f prime plus b g prime}} for constants a and b. Sums and constant multiples go straight through.' },
    { id: 'product-rule', term: 'Product rule', def: '{{(fg)\'=f\'g+fg\'|f g prime equals f prime g plus f g prime}}. Each factor takes a turn being differentiated.' },
    { id: 'chain-rule', term: 'Chain rule', def: '{{(f\\circ g)\'(x)=f\'(g(x))\\,g\'(x)|the derivative of f after g is f prime at g of x times g prime of x}}. Rates of change multiply along a chain of dependence.' },
    { id: 'quotient-rule', term: 'Quotient rule', def: '{{(f/g)\'=(f\'g-fg\')/g^2|f over g, prime, equals f prime g minus f g prime, over g squared}}, where g is not zero.' },
    { id: 'implicit-diff', term: 'Implicit differentiation', def: 'Differentiating both sides of an equation in x and y, treating y as a function of x (so each y term picks up a factor dy/dx), then solving for dy/dx.' },
    { id: 'autodiff', term: 'Automatic differentiation', def: 'Computing exact derivatives of a program by applying the chain rule to every elementary operation as the program runs. Used by JAX, PyTorch and many simulation codes.' },
    { id: 'dual-number', term: 'Dual number', def: 'A number {{a+b\\varepsilon|a plus b epsilon}} with {{\\varepsilon^2=0|epsilon squared equals zero}}. Evaluating f at {{x+\\varepsilon|x plus epsilon}} gives {{f(x)+f\'(x)\\varepsilon|f of x plus f prime of x epsilon}}: forward-mode automatic differentiation.' },
  ],
  formulas: [
    { name: 'Linearity', tex: R`(af+bg)'=af'+bg'`, say: 'a f plus b g, prime, equals a f prime plus b g prime' },
    { name: 'Product rule', tex: R`(fg)'=f'g+fg'`, say: 'f g prime equals f prime g plus f g prime' },
    { name: 'Quotient rule', tex: R`\left(\frac fg\right)'=\frac{f'g-fg'}{g^2}`, say: 'f over g prime equals f prime g minus f g prime, over g squared' },
    { name: 'Chain rule', tex: R`\frac{d}{dx}f\big(g(x)\big)=f'\big(g(x)\big)\,g'(x),\qquad \frac{dy}{dx}=\frac{dy}{du}\frac{du}{dx}`, say: 'd by d x of f of g of x equals f prime of g of x times g prime of x; d y by d x equals d y by d u times d u by d x' },
    { name: 'Logarithm', tex: R`\frac{d}{dx}\ln x=\frac1x`, say: 'd by d x of ln x equals 1 over x' },
    { name: 'General exponential and power', tex: R`\frac{d}{dx}a^x=a^x\ln a,\qquad \frac{d}{dx}x^n=nx^{n-1}\ (n\in\mathbb R)`, say: 'd by d x of a to the x equals a to the x ln a; d by d x of x to the n equals n x to the n minus 1, for any real n' },
    { name: 'Inverse tangent', tex: R`\frac{d}{dx}\arctan x=\frac{1}{1+x^2}`, say: 'd by d x of arctan x equals 1 over 1 plus x squared' },
    { name: 'Dual numbers', tex: R`f(x+\varepsilon)=f(x)+f'(x)\,\varepsilon,\quad \varepsilon^2=0`, say: 'f of x plus epsilon equals f of x plus f prime of x epsilon, with epsilon squared zero' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A weather balloon rises 3 km every hour. The air cools by 6 °C for every km you go up. How fast does the temperature around the balloon fall, per hour?',
      scene: hookScene,
      teaser: R`18 °C per hour: {{3\times6|3 times 6}}. Height changes with time, temperature changes with height, and the rates **multiply**. That is the chain rule, the most important rule in this topic. With it and two others you can differentiate any formula without going back to limits.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the idea',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'In 1.2 every derivative came from the limit definition. That works, but it is slow. This topic gives rules that build the derivative of any formula from the derivatives of its pieces.' },
            { type: 'p', text: 'It needs the derivative (1.2), exponentials and logarithms (0.3) and trigonometry (0.4). Every later topic uses these rules, and the chain rule is the engine of automatic differentiation and of training neural networks.' },
            { type: 'note', kind: 'compsci', text: 'A computer program is one long chain of simple operations. Applying the chain rule to each operation as it runs gives exact derivatives of the whole program: automatic differentiation.' },
          ],
        },
        {
          id: 'linear',
          title: 'Sums, constants and the basic derivatives',
          blocks: [
            { type: 'p', text: R`The derivative is [[linearity|linear]]: {{(af+bg)'=af'+bg'|a f plus b g, prime, equals a f prime plus b g prime}}. It follows from the limit laws, because the difference quotient of a sum is the sum of the difference quotients. So differentiate term by term.` },
            { type: 'eq', eq: { tex: R`\frac{d}{dx}\big(4x^3-2\sin x+7\big)=12x^2-2\cos x`, say: 'd by d x of 4 x cubed minus 2 sine x plus 7 equals 12 x squared minus 2 cos x', label: 'term by term' } },
            {
              type: 'table',
              head: ['Function', 'Derivative', 'From'],
              rows: [
                ['{{x^n|x to the n}}', '{{nx^{n-1}|n x to the n minus 1}}', 'Binomial theorem (1.2); any real n below'],
                ['{{e^x|e to the x}}', '{{e^x|e to the x}}', 'Definition of e (1.2)'],
                ['{{\\ln x|ln x}}', '{{1/x|1 over x}}', 'Implicit differentiation (part 2)'],
                ['{{\\sin x,\\ \\cos x|sine x, cos x}}', '{{\\cos x,\\ -\\sin x|cos x, minus sine x}}', 'Squeeze limit (1.1)'],
                ['a constant {{c|c}}', '{{0|zero}}', 'It never changes'],
              ],
            },
          ],
        },
        {
          id: 'product',
          title: 'The product rule',
          blocks: [
            { type: 'p', text: R`The derivative of a product is **not** the product of derivatives. Picture {{f\cdot g|f times g}} as the area of a rectangle. When {{x|x}} changes a little, both sides grow, and the area gains two strips, {{\Delta f\cdot g|delta f times g}} and {{f\cdot\Delta g|f times delta g}}, plus a tiny corner.` },
            { type: 'eq', eq: { tex: R`(fg)'=\Q{slope}{f'}\,g+f\,\R{given}{g'}`, say: 'f g prime equals f prime g plus f g prime', label: 'product rule' } },
            { type: 'p', text: R`Why the corner doesn’t count: it is {{\Delta f\,\Delta g|delta f times delta g}}, and after dividing by {{h|h}} it is {{\frac{\Delta f}{h}\cdot\Delta g|delta f over h, times delta g}}. The first factor tends to {{f'|f prime}}; the second tends to 0. So the corner contributes nothing in the limit.` },
            { type: 'p', text: R`Example: {{\frac{d}{dx}(x^2\sin x)=2x\sin x+x^2\cos x|the derivative of x squared sine x is 2 x sine x plus x squared cos x}}.` },
          ],
        },
        {
          id: 'chain',
          title: 'The chain rule',
          blocks: [
            { type: 'p', text: R`For a composition {{f(g(x))|f of g of x}}, the inner function {{g|g}} changes {{g'|g prime}} times as fast as {{x|x}}, and the outer function {{f|f}} changes {{f'|f prime}} times as fast as its input. Rates along a chain multiply:` },
            { type: 'eq', eq: { tex: R`\frac{d}{dx}f\big(g(x)\big)=\Q{f}{f'\big(g(x)\big)}\cdot\Q{x}{g'(x)}\qquad\frac{dy}{dx}=\frac{dy}{du}\cdot\frac{du}{dx}`, say: 'd by d x of f of g of x equals f prime of g of x times g prime of x; in Leibniz notation, d y by d x equals d y by d u times d u by d x', label: 'chain rule' } },
            { type: 'p', text: R`Note that {{f'|f prime}} is evaluated at the **inner value** {{g(x)|g of x}}, not at {{x|x}}. Example: {{\frac{d}{dx}\sin(x^2)=\cos(x^2)\cdot2x|the derivative of sine of x squared is cos of x squared times 2 x}}.` },
            { type: 'note', kind: 'intuition', text: 'Work from the outside in: differentiate the outermost function, keep its inside untouched, then multiply by the derivative of the inside. Repeat for each layer.' },
          ],
        },
        {
          id: 'why',
          title: 'Why the chain rule holds, and the quotient rule',
          blocks: [
            { type: 'p', text: R`Use the best straight-line approximations from 1.2. Near {{x|x}}, {{g(x+h)\approx g(x)+g'(x)h|g of x plus h is about g of x plus g prime h}}: the inside moves by about {{g'h|g prime h}}. Then {{f|f}} moves by about {{f'(g(x))\cdot g'(x)h|f prime of g of x times g prime h}}. Divide by {{h|h}} and let it go to 0.` },
            { type: 'p', text: R`(A complete proof handles the case where {{g|g}} doesn’t move at all, but the idea is exactly this: a composition of two nearly-linear maps is nearly linear, with the slopes multiplied.)` },
            { type: 'p', text: R`The quotient rule needs nothing new. Write {{f/g=f\cdot g^{-1}|f over g as f times g to the minus 1}}. The chain rule gives {{(g^{-1})'=-g'/g^2|g to the minus 1, prime, equals minus g prime over g squared}}, and the product rule finishes it:` },
            { type: 'eq', eq: { tex: R`\left(\frac fg\right)'=\frac{f'g-fg'}{g^2}\qquad(g\neq0)`, say: 'f over g prime equals f prime g minus f g prime, over g squared, where g is not zero', label: 'quotient rule' } },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the product rule as a growing rectangle, the chain rule as stretches that multiply, and implicit slopes on a circle.', anims: [productAnim(), chainAnim(), circleAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-product', prompt: R`Which is {{\frac{d}{dx}(fg)|the derivative of f times g}}?`, answer: { kind: 'mc', options: ["f′ g′", "f′ g + f g′", "f′ g − f g′", "(f g)′ = f′ / g′"], correct: 1 }, explain: 'Each factor takes a turn being differentiated while the other stays put: the two strips of the rectangle.' },
        { id: 'rc-chain', prompt: R`Differentiate {{\sin(x^2)|sine of x squared}}. Type it in terms of {{x|x}}.`, answer: { kind: 'expr', expr: '2*x*cos(x^2)', vars: ['x'] }, explain: R`Outer: {{\cos(\cdot)|cos}} evaluated at the inside, {{x^2|x squared}}. Times the inner derivative {{2x|2 x}}.` },
        { id: 'rc-where', prompt: R`In {{f'(g(x))\cdot g'(x)|f prime of g of x times g prime of x}}, where is {{f'|f prime}} evaluated?`, answer: { kind: 'mc', options: ['At x', 'At g(x), the inner value', 'At 0', 'At g′(x)'], correct: 1 }, explain: 'The outer function sees g(x) as its input, so its rate is taken there.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: deeper',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'implicit',
          title: 'Implicit differentiation',
          blocks: [
            { type: 'p', text: R`Some curves are given by an equation, not by {{y=f(x)|y equals f of x}}: the circle {{x^2+y^2=25|x squared plus y squared equals 25}}. Near most points, {{y|y}} is still a function of {{x|x}}, so we can differentiate both sides, treating {{y|y}} as {{y(x)|y of x}}.` },
            { type: 'eq', eq: { tex: R`2x+2y\,\frac{dy}{dx}=0\ \ \Longrightarrow\ \ \frac{dy}{dx}=-\frac xy`, say: '2 x plus 2 y d y by d x equals zero, so d y by d x equals minus x over y', label: 'circle' } },
            { type: 'p', text: R`The {{y^2|y squared}} term needed the chain rule: its derivative is {{2y\cdot y'|2 y times y prime}}, not {{2y|2 y}}. At {{(3,4)|3, 4}} the slope is {{-3/4|minus three quarters}}. This [[implicit-diff|implicit differentiation]] works for any curve given by an equation.` },
            { type: 'note', kind: 'pitfall', text: 'Every term containing y gets a factor dy/dx. Forgetting it is the most common error in implicit differentiation.' },
          ],
        },
        {
          id: 'logs',
          title: 'Logarithms, powers and inverse functions',
          blocks: [
            { type: 'p', text: R`Let {{y=\ln x|y equals ln x}}, so {{e^y=x|e to the y equals x}}. Differentiate implicitly: {{e^y\,y'=1|e to the y times y prime equals 1}}, so {{y'=1/e^y=1/x|y prime equals 1 over x}}. The derivative of {{\ln x|ln x}} is {{1/x|1 over x}}.` },
            { type: 'p', text: R`Now any power and base follow. {{x^n=e^{n\ln x}|x to the n equals e to the n ln x}}, so by the chain rule {{(x^n)'=e^{n\ln x}\cdot\frac nx=nx^{n-1}|n x to the n minus 1}} for every real {{n|n}}. Similarly {{(a^x)'=a^x\ln a|a to the x prime equals a to the x ln a}}.` },
            { type: 'p', text: R`The same trick gives inverse functions: from {{\tan y=x|tan y equals x}} you get {{\frac{d}{dx}\arctan x=\frac1{1+x^2}|the derivative of arctan x is 1 over 1 plus x squared}}. Geometrically, the inverse’s slope is the reciprocal of the original’s.` },
          ],
        },
        {
          id: 'strategy',
          title: 'Strategy for any formula',
          blocks: [
            {
              type: 'list',
              items: [
                'Find the last operation in the formula: that is the rule to use first. A sum: term by term. A product: product rule. A quotient: quotient rule. A function of something: chain rule.',
                'Apply it, writing the derivatives of the pieces as unknowns for now.',
                'Differentiate each piece the same way, from the outside in.',
                R`For products of many powers, such as {{x^x|x to the x}}, take logs first: {{\ln y=x\ln x|ln y equals x ln x}}, then differentiate implicitly.`,
                'Simplify at the end, and check the result numerically at one point.',
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: chainLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`What is the slope of {{y=(3x+1)^5|y equals 3 x plus 1, to the 5}} at {{x=0|x equals zero}}?`,
      answer: { kind: 'mc', options: ['5', '15', '1', '3'], correct: 1 },
      reveal: forgotInnerReveal(),
      explain: R`{{y'=5(3x+1)^4\cdot3|5 times 3 x plus 1 to the 4, times 3}}, which is 15 at 0. Answering 5 is the classic chain-rule slip: differentiating the power but forgetting that the inside, {{3x+1|3 x plus 1}}, changes 3 times as fast as {{x|x}}.`,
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
            { type: 'p', text: R`**Symbolic** differentiation can blow up. The product rule turns one product into a sum of products, and repeating it compounds. For {{\frac{(x^2+1)^3\sin^2x\,e^x}{x+2}|x squared plus 1 cubed, times sine squared x, times e to the x, over x plus 2}} sympy counts 10 operations; its derivative has 48, and the second derivative 141.` },
            { type: 'p', text: R`**Finite differences** (1.2) are easy but limited to about 8 or 11 good digits and cost extra function evaluations per variable.` },
            { type: 'p', text: R`**[[autodiff|Automatic differentiation]]** gets exact derivatives cheaply. Carry each number together with its derivative, and update both at every operation with the rules from this topic. With [[dual-number|dual numbers]], {{f(x+\varepsilon)=f(x)+f'(x)\varepsilon|f of x plus epsilon equals f of x plus f prime of x epsilon}}: the derivative rides along.` },
            { type: 'eq', eq: { tex: R`(a+b\varepsilon)(c+d\varepsilon)=ac+(ad+bc)\,\varepsilon\qquad(\varepsilon^2=0)`, say: 'a plus b epsilon times c plus d epsilon equals a c plus a d plus b c epsilon, because epsilon squared is zero', label: 'the product rule, built in' } },
            { type: 'note', kind: 'compsci', text: 'The ε part of a product is ad + bc: exactly the product rule. Forward-mode AD costs a small constant times the original program. Reverse mode (backpropagation) gets a whole gradient for a similar cost, which is why neural networks with millions of parameters can be trained.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import sympy as sp\nx = sp.symbols('x')\nprint(sp.diff(x**2 * sp.exp(sp.sin(x)), x))\n# x**2*exp(sin(x))*cos(x) + 2*x*exp(sin(x))\nprint(sp.diff(x**x, x))          # x**x*(log(x) + 1)\nprint(sp.diff(sp.atan(x), x))    # 1/(x**2 + 1)", say: 'sympy dot diff applies the rules for you: the product and chain rules for x squared e to the sine x, logarithmic differentiation for x to the x, and the inverse tangent rule.' },
            { type: 'p', text: 'A minimal forward-mode automatic differentiation in a few lines:' },
            { type: 'code', code: 'import math\n\nclass Dual:\n    def __init__(self, val, der):\n        self.val, self.der = val, der\n    def __add__(self, o):\n        return Dual(self.val + o.val, self.der + o.der)\n    def __mul__(self, o):\n        return Dual(self.val * o.val, self.der * o.val + self.val * o.der)  # product rule\n\ndef sin(d):\n    return Dual(math.sin(d.val), math.cos(d.val) * d.der)                 # chain rule\n\nx = Dual(1.0, 1.0)           # seed: dx/dx = 1\ny = x * x * sin(x)           # y = x^2 sin x\nprint(y.val, y.der)          # value and exact derivative 2x sin x + x^2 cos x at 1', say: 'A Dual class stores a value and a derivative. Multiplication uses the product rule, sine uses the chain rule. Seeding x with derivative 1 and computing x times x times sine x gives the value and the exact derivative at 1.' },
            { type: 'note', kind: 'python', text: 'JAX (`jax.grad`) and PyTorch (`.backward()`) do this for whole NumPy-style programs. They are not available in this in-browser Python, so here you build the idea yourself.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                R`Writing {{(fg)'=f'g'|f g prime equals f prime g prime}}.`,
                R`Forgetting the inner derivative: {{\frac{d}{dx}e^{x^2}=e^{x^2}|the derivative of e to the x squared is e to the x squared}} is wrong; it is {{2xe^{x^2}|2 x e to the x squared}}.`,
                'Swapping the order in the quotient rule: the top is f′g − fg′, and the minus sign makes order matter.',
                R`Evaluating {{f'|f prime}} at {{x|x}} instead of at {{g(x)|g of x}} in the chain rule.`,
                'Leaving out dy/dx on y terms in implicit differentiation.',
                R`Using {{nx^{n-1}|n x to the n minus 1}} on {{a^x|a to the x}}. The variable is in the exponent, so the answer is {{a^x\ln a|a to the x ln a}}.`,
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Backpropagation, the algorithm that trains neural networks, is the chain rule applied backwards through a computation, reusing intermediate results so a full gradient costs little more than one evaluation.' },
            { type: 'p', text: 'Implicit ODE solvers for stiff problems (topic 6.11) need the Jacobian, the matrix of derivatives of the right-hand side. Codes get it from hand-derived formulas, finite differences or automatic differentiation.' },
            { type: 'p', text: 'Sensitivity analysis asks how a simulation output changes with each input parameter. Adjoint methods, used in weather forecasting and aerodynamic design, compute all these derivatives at once with the chain rule in reverse.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Derivatives are linear: differentiate sums term by term; constants factor out.',
                R`Product: {{(fg)'=f'g+fg'|f prime g plus f g prime}}. Quotient: {{(f'g-fg')/g^2|f prime g minus f g prime, over g squared}}.`,
                R`Chain: {{(f\circ g)'=f'(g(x))\,g'(x)|f prime at g of x times g prime of x}}; rates multiply. Work from the outside in.`,
                R`Implicit differentiation handles curves given by equations and gives {{(\ln x)'=1/x|ln x prime is 1 over x}}, real powers and inverse functions.`,
                'Computers differentiate symbolically, by finite differences, or exactly and cheaply by automatic differentiation.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Differentiate {{h(x)=x^2e^{\sin x}|h of x equals x squared e to the sine x}}.`,
      lines: [
        { tex: R`h=f\cdot g,\quad f=x^2,\quad g=e^{\sin x}`, say: 'h is f times g, with f equal to x squared and g equal to e to the sine x', why: 'The last operation is a product, so the product rule goes first.' },
        { tex: R`h'=f'g+fg'`, say: 'h prime equals f prime g plus f g prime', why: 'Product rule.' },
        { tex: R`f'=2x`, say: 'f prime equals 2 x', why: 'Power rule.' },
        { tex: R`g'=e^{\sin x}\cdot\cos x`, say: 'g prime equals e to the sine x times cos x', why: 'Chain rule: outer e^(·) at the inside sin x, times the inner derivative cos x.' },
        { tex: R`h'=2x\,e^{\sin x}+x^2\cos x\,e^{\sin x}`, say: 'h prime equals 2 x e to the sine x plus x squared cos x e to the sine x', why: 'Substituted the pieces.' },
        { tex: R`h'=x\,e^{\sin x}\,(2+x\cos x)`, say: 'h prime equals x e to the sine x times 2 plus x cos x', why: 'Factored out x·e^(sin x). Check at x = 1: both forms give 2.2232.' },
      ],
      takeaway: 'Name the last operation, apply its rule, and leave the pieces as unknowns. Then differentiate each piece, using the chain rule whenever a function has something other than plain x inside it.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-poly',
          prompt: R`Differentiate {{x^3-4x+7|x cubed minus 4 x plus 7}}.`,
          answer: { kind: 'expr', expr: '3*x^2 - 4', vars: ['x'] },
          hints: ['Differentiate term by term.', R`{{\frac{d}{dx}x^3=3x^2|the derivative of x cubed is 3 x squared}}.`, 'A constant has derivative 0.'],
          solution: [{ tex: R`3x^2-4+0`, say: '3 x squared minus 4 plus zero', why: 'Power rule on each term; the constant 7 disappears.' }],
          solutionFinal: '3*x**2 - 4',
          truth: 'diff(x**3 - 4*x + 7, x)',
        },
        {
          id: 'yt-prod',
          prompt: R`Differentiate {{x^2\sin x|x squared sine x}}.`,
          answer: { kind: 'expr', expr: '2*x*sin(x) + x^2*cos(x)', vars: ['x'] },
          hints: ['It is a product of two functions.', R`{{f=x^2|f equals x squared}} and {{g=\sin x|g equals sine x}}.`, R`{{f'g+fg'|f prime g plus f g prime}} with {{f'=2x|f prime equals 2 x}} and {{g'=\cos x|g prime equals cos x}}.`],
          solution: [{ tex: R`2x\sin x+x^2\cos x`, say: '2 x sine x plus x squared cos x', why: 'Product rule.' }],
          solutionFinal: '2*x*sin(x) + x**2*cos(x)',
          truth: 'diff(x**2*sin(x), x)',
        },
        {
          id: 'yt-chain',
          prompt: R`Differentiate {{e^{3x^2}|e to the 3 x squared}}.`,
          answer: { kind: 'expr', expr: '6*x*exp(3*x^2)', vars: ['x'] },
          hints: ['Outside: an exponential. Inside: 3x².', R`The outer derivative is {{e^{(\cdot)}|e to the power}} with the inside left unchanged.`, R`Multiply by the inner derivative {{6x|6 x}}.`],
          solution: [{ tex: R`e^{3x^2}\cdot6x`, say: 'e to the 3 x squared times 6 x', why: 'Chain rule.' }],
          solutionFinal: '6*x*exp(3*x**2)',
          truth: 'diff(exp(3*x**2), x)',
        },
        {
          id: 'yt-quot',
          prompt: R`Differentiate {{\frac{x}{x+1}|x over x plus 1}} and simplify.`,
          answer: { kind: 'expr', expr: '1/(x+1)^2', vars: ['x'] },
          hints: ['Use the quotient rule with f = x and g = x + 1.', R`{{f'=1|f prime is 1}}, {{g'=1|g prime is 1}}.`, R`{{\frac{1\cdot(x+1)-x\cdot1}{(x+1)^2}|1 times x plus 1, minus x times 1, over x plus 1 squared}}.`],
          solution: [
            { tex: R`\frac{(x+1)-x}{(x+1)^2}`, say: 'x plus 1 minus x, over x plus 1 squared', why: 'Quotient rule.' },
            { tex: R`=\frac{1}{(x+1)^2}`, say: 'equals 1 over x plus 1 squared', why: 'Simplified the top.' },
          ],
          solutionFinal: '1/(x+1)**2',
          truth: 'diff(x/(x + 1), x)',
        },
        {
          id: 'yt-implicit',
          prompt: R`Find the slope of the circle {{x^2+y^2=25|x squared plus y squared equals 25}} at the point {{(3,4)|3, 4}}.`,
          answer: { kind: 'numeric', value: -0.75, relTol: 1e-9 },
          hints: ['Differentiate both sides with respect to x.', R`{{y^2|y squared}} gives {{2y\,y'|2 y y prime}} by the chain rule.`, R`{{2x+2yy'=0|2 x plus 2 y y prime equals zero}}; solve for {{y'|y prime}} and substitute.`],
          solution: [
            { tex: R`2x+2y\,y'=0\ \Rightarrow\ y'=-\frac xy`, say: '2 x plus 2 y y prime equals zero, so y prime equals minus x over y', why: 'Implicit differentiation.' },
            { tex: R`y'(3,4)=-\frac34`, say: 'at 3, 4 the slope is minus three quarters', why: 'Substituted the point.' },
          ],
          solutionFinal: '-3/4',
          truth: 'idiff(x**2 + y**2 - 25, y, x).subs({x: 3, y: 4})',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-dual',
        title: 'Automatic differentiation with dual numbers',
        prompt: 'Complete the `Dual` class so that `+`, `-` and `*` carry derivatives (sum and product rules), and write `sin`, `exp` and `log` for duals (chain rule). Then `derivative(f, x)` evaluates `f(Dual(x, 1.0))` and returns the derivative part. The tests compare with exact derivatives to 1e-12, with no step size anywhere.',
        starter:
          'import math\n\nclass Dual:\n    def __init__(self, val, der=0.0):\n        self.val, self.der = val, der\n\n    @staticmethod\n    def lift(o):\n        return o if isinstance(o, Dual) else Dual(o, 0.0)   # constants have derivative 0\n\n    def __add__(self, o):\n        o = Dual.lift(o)\n        return Dual(self.val + o.val, self.der + o.der)\n    __radd__ = __add__\n\n    def __sub__(self, o):\n        pass\n\n    def __mul__(self, o):\n        pass\n    __rmul__ = __mul__\n\ndef sin(d):\n    pass\n\ndef exp(d):\n    pass\n\ndef log(d):\n    pass\n\ndef derivative(f, x):\n    return f(Dual(x, 1.0)).der\n',
        solution:
          'import math\n\nclass Dual:\n    def __init__(self, val, der=0.0):\n        self.val, self.der = val, der\n\n    @staticmethod\n    def lift(o):\n        return o if isinstance(o, Dual) else Dual(o, 0.0)\n\n    def __add__(self, o):\n        o = Dual.lift(o)\n        return Dual(self.val + o.val, self.der + o.der)\n    __radd__ = __add__\n\n    def __sub__(self, o):\n        o = Dual.lift(o)\n        return Dual(self.val - o.val, self.der - o.der)\n\n    def __mul__(self, o):\n        o = Dual.lift(o)\n        return Dual(self.val * o.val, self.der * o.val + self.val * o.der)\n    __rmul__ = __mul__\n\ndef sin(d):\n    return Dual(math.sin(d.val), math.cos(d.val) * d.der)\n\ndef exp(d):\n    e = math.exp(d.val)\n    return Dual(e, e * d.der)\n\ndef log(d):\n    return Dual(math.log(d.val), d.der / d.val)\n\ndef derivative(f, x):\n    return f(Dual(x, 1.0)).der\n',
        tests: [
          'import math',
          'def test_product_and_chain():',
          '    d = derivative(lambda x: x * x * sin(x), 1.0)',
          '    assert abs(d - (2 * math.sin(1) + math.cos(1))) < 1e-12, d',
          'def test_nested_chain():',
          '    d = derivative(lambda x: exp(sin(x * x)), 0.7)',
          '    exact = math.exp(math.sin(0.49)) * math.cos(0.49) * 1.4',
          '    assert abs(d - exact) < 1e-12, d',
          'def test_log_and_constants():',
          '    d = derivative(lambda x: 3 * log(x) - x + 2, 2.0)',
          '    assert abs(d - (3 / 2 - 1)) < 1e-12, d',
        ].join('\n'),
        hints: [
          'Subtraction is like addition: values subtract, derivatives subtract.',
          'Multiplication: value a·c, derivative a′·c + a·c′. That is the product rule.',
          'sin(d): value sin(a), derivative cos(a)·a′. exp: e^a and e^a·a′. log: ln a and a′/a.',
        ],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: "Fill the gaps so `chain(fprime, g, gprime)` returns the derivative of {{f(g(x))|f of g of x}} as a function.".replace(/\\`/g, '`'),
      template: 'import math\n\ndef chain(fprime, g, gprime):\n    return lambda x: ⟦a⟧(⟦b⟧) * ⟦c⟧(x)\n\n# d/dx sin(x^2) = cos(x^2) * 2x\nd = chain(math.cos, lambda x: x * x, lambda x: 2 * x)\nprint(d(1.0))\n',
      blanks: [
        { id: 'a', answers: ['fprime'], check: 'exact', hint: 'The outer derivative.' },
        { id: 'b', answers: ['g(x)'], check: 'exact', width: 6, hint: 'Where is the outer derivative evaluated?' },
        { id: 'c', answers: ['gprime'], check: 'exact', hint: 'Multiply by the inner derivative.' },
      ],
      tests: [
        'def test_sin_x_squared():',
        '    assert abs(d(1.0) - math.cos(1.0) * 2) < 1e-15',
        'def test_exp_3x():',
        '    e3 = chain(math.exp, lambda x: 3 * x, lambda x: 3)',
        '    assert abs(e3(0.5) - 3 * math.exp(1.5)) < 1e-12',
      ].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Machine learning', title: 'Backpropagation', text: 'Training a neural network computes the derivative of the loss with respect to every weight by applying the chain rule backwards through the network, layer by layer.' },
        { field: 'Scientific computing', title: 'Automatic differentiation libraries', text: 'JAX, PyTorch and specialised tools for Fortran and C++ codes differentiate whole simulations exactly, by applying the product and chain rules to every operation.' },
        { field: 'Weather forecasting', title: 'Adjoint models', text: 'Data assimilation adjusts a forecast’s starting state to fit observations. It needs derivatives of the whole model with respect to millions of inputs, computed with the chain rule in reverse (adjoint models).' },
        { field: 'Robotics', title: 'Jacobians of linkages', text: 'How fast a robot’s hand moves when each joint turns is the Jacobian of its position formula, a matrix of derivatives built with the chain rule through every joint.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-polyder',
          title: 'Differentiate a polynomial',
          difficulty: 'easy',
          prompt: 'A polynomial is a list of coefficients, lowest power first: `[7, -4, 0, 1]` is 7 − 4x + x³. Write `poly_derivative(c)` returning the coefficient list of its derivative (`[-4, 0, 3]` here). A constant gives `[0]`.',
          starter: 'def poly_derivative(c):\n    pass\n',
          solution: 'def poly_derivative(c):\n    d = [k * c[k] for k in range(1, len(c))]\n    return d if d else [0]\n',
          tests: ['def test_cubic():', '    assert poly_derivative([7, -4, 0, 1]) == [-4, 0, 3]', 'def test_constant():', '    assert poly_derivative([5]) == [0]', 'def test_line():', '    assert poly_derivative([1, 2]) == [2]'].join('\n'),
          hints: ['The term c[k]·xᵏ has derivative k·c[k]·xᵏ⁻¹.', 'So the new coefficient for power k − 1 is k·c[k].', 'Start at k = 1 (the constant disappears).'],
        },
        {
          id: 'pb-prodfun',
          title: 'Product rule as code',
          difficulty: 'easy',
          prompt: 'Write `product_rule(f, fp, g, gp)` returning a function of x that computes the derivative of f·g, given the functions and their derivatives.',
          starter: 'def product_rule(f, fp, g, gp):\n    return lambda x: fp(x) * gp(x)\n',
          solution: 'def product_rule(f, fp, g, gp):\n    return lambda x: fp(x) * g(x) + f(x) * gp(x)\n',
          tests: ['import math', 'def test_x2_sin():', '    d = product_rule(lambda x: x * x, lambda x: 2 * x, math.sin, math.cos)', '    assert abs(d(1.0) - (2 * math.sin(1) + math.cos(1))) < 1e-15', 'def test_exp_exp():', '    d = product_rule(math.exp, math.exp, math.exp, math.exp)', '    assert abs(d(0.3) - 2 * math.exp(0.6)) < 1e-12'].join('\n'),
          hints: ['The starter multiplies the derivatives: that is the classic mistake.', 'Each factor takes a turn being differentiated.', "return lambda x: fp(x) * g(x) + f(x) * gp(x)"],
        },
        {
          id: 'pb-chainmany',
          title: 'A chain of many functions',
          difficulty: 'medium',
          prompt: 'Write `chain_derivative(fs, dfs, x)` for a composition of several functions applied in order, `fs[0]` first. `dfs[i]` is the derivative of `fs[i]`. Return the derivative of the whole chain at `x` by walking forward: keep the current value and the running product of rates.',
          starter: 'def chain_derivative(fs, dfs, x):\n    rate = 1.0\n    # for each function: multiply the rate by its derivative at the current value, then apply it\n    return rate\n',
          solution: 'def chain_derivative(fs, dfs, x):\n    value, rate = x, 1.0\n    for f, df in zip(fs, dfs):\n        rate *= df(value)\n        value = f(value)\n    return rate\n',
          tests: [
            'import math',
            'def test_sin_exp_square():',
            '    # sin(exp(x^2)): square first, then exp, then sin',
            '    fs = [lambda x: x * x, math.exp, math.sin]',
            '    dfs = [lambda x: 2 * x, math.exp, math.cos]',
            '    x = 0.8',
            '    exact = math.cos(math.exp(x * x)) * math.exp(x * x) * 2 * x',
            '    assert abs(chain_derivative(fs, dfs, x) - exact) < 1e-12',
            'def test_single():',
            '    assert chain_derivative([math.sin], [math.cos], 0.0) == 1.0',
          ].join('\n'),
          hints: ['Walk through the functions in order, keeping the current value.', 'Before applying fs[i], multiply the rate by dfs[i] at the current value.', 'Then update the value with fs[i]. This is forward-mode differentiation.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus I → Derivatives chapter: "Product and Quotient Rule", "Chain Rule", "Implicit Differentiation", "Logarithmic Differentiation" (practice problems)', why: 'Lots of drill with full solutions.' },
        { source: '3Blue1Brown', item: 'Essence of Calculus, chapter 4 "Visualizing the chain rule and product rule" and chapter 6 "Implicit differentiation, what’s going on here?"', why: 'The pictures behind the rules.' },
        { source: 'OpenStax Calculus Volume 1 (also on LibreTexts)', item: 'Chapter 3: sections "Differentiation Rules", "The Chain Rule", "Implicit Differentiation", "Derivatives of Exponential and Logarithmic Functions"', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'AP Calculus AB → "Differentiation: composite, implicit, and inverse functions"', why: 'Interactive practice.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: state the product and chain rules in your own words, explain why rates multiply along a chain, and say how a computer can differentiate a program exactly. Use the words "inner", "outer" and "automatic".',
      quiz: [
        { id: 'qz-ln', prompt: R`What is the derivative of {{\ln(x^2+1)|ln of x squared plus 1}} at {{x=1|x equals 1}}?`, answer: { kind: 'numeric', value: 1, relTol: 1e-9 }, explain: R`{{\frac{2x}{x^2+1}|2 x over x squared plus 1}}, which is {{2/2=1|2 over 2, which is 1}} at {{x=1|x equals 1}}.` },
        { id: 'qz-ax', prompt: R`What is {{\frac{d}{dx}2^x|the derivative of 2 to the x}}?`, answer: { kind: 'mc', options: ['{{x\\,2^{x-1}|x times 2 to the x minus 1}}', '{{2^x|2 to the x}}', '{{2^x\\ln2|2 to the x ln 2}}', '{{2^x/\\ln2|2 to the x over ln 2}}'], correct: 2 }, explain: R`{{2^x=e^{x\ln2}|2 to the x equals e to the x ln 2}}; the chain rule gives {{2^x\ln2|2 to the x ln 2}}.` },
        { id: 'qz-dual', prompt: R`Dual numbers multiply as {{(a+b\varepsilon)(c+d\varepsilon)|a plus b epsilon times c plus d epsilon}}. What is the {{\varepsilon|epsilon}} part?`, answer: { kind: 'mc', options: ['bd', 'ad + bc', 'ac', 'ac + bd'], correct: 1 }, explain: R`The {{bd\,\varepsilon^2|b d epsilon squared}} term vanishes, leaving {{ad+bc|a d plus b c}}: the product rule.` },
      ],
    },
  ],
};

export default topic;
