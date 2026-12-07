/**
 * Calculus 1.6 — Integration techniques.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;

// ------------------------------------------------------------------ animations

function substitutionAnim(): AnimationDef {
  const g = (x: number) => 2 * x * Math.cos(x * x);
  const a = 0.6;
  const b = 0.75;
  return anim(
    'substitution',
    'Substitution: the same area, measured in u',
    [
      frame(
        scene([-0.05, 1.1], [-0.1, 1.6], [
          { kind: 'area', f: g, from: 0, to: 1, role: 'q-f', opacity: 0.3 },
          { kind: 'fn', f: g, from: 0, to: 1.05, role: 'q-f', width: 3 },
        ], 'Area under 2 x cos x squared from 0 to 1.'),
        'The area under 2 x cos of x squared, from x equals 0 to 1. No power rule applies directly.',
        { tex: R`\int_0^1 2x\cos(x^2)\,dx`, say: 'the integral from 0 to 1 of 2 x cos x squared d x' },
      ),
      frame(
        scene([-0.05, 1.1], [-0.1, 1.6], [
          { kind: 'area', f: g, from: 0, to: 1, role: 'q-f', opacity: 0.2 },
          { kind: 'fn', f: g, from: 0, to: 1.05, role: 'q-f', width: 2, dash: true },
          { kind: 'area', f: Math.cos, from: 0, to: 1, role: 'q-a', opacity: 0.3 },
          { kind: 'fn', f: Math.cos, from: 0, to: 1.05, role: 'q-a', width: 3 },
        ], 'Area under cos u from 0 to 1 drawn over the original.'),
        'Put u equals x squared. Then d u equals 2 x d x, and as x runs from 0 to 1, u also runs from 0 to 1. The integral becomes the area under cos u.',
        { tex: R`u=x^2,\ du=2x\,dx:\quad\int_0^1\cos u\,du`, say: 'u equals x squared, d u equals 2 x d x, giving the integral from 0 to 1 of cos u d u' },
      ),
      frame(
        scene([-0.05, 1.1], [-0.1, 1.6], [
          { kind: 'area', f: g, from: a, to: b, role: 'q-f', opacity: 0.55 },
          { kind: 'fn', f: g, from: 0, to: 1.05, role: 'q-f', width: 2.5 },
          { kind: 'area', f: Math.cos, from: a * a, to: b * b, role: 'q-a', opacity: 0.55 },
          { kind: 'fn', f: Math.cos, from: 0, to: 1.05, role: 'q-a', width: 2.5 },
        ], 'A strip from x 0.6 to 0.75 and the matching strip in u from 0.36 to 0.5625.'),
        `Strip by strip it matches: x from ${a} to ${b} becomes u from ${fmt(a * a, 3)} to ${fmt(b * b, 4)}. The u strip is wider by the factor 2 x, exactly the factor the original integrand had in front.`,
      ),
      frame(
        scene([-0.05, 1.1], [-0.1, 1.6], [
          { kind: 'area', f: Math.cos, from: 0, to: 1, role: 'done', opacity: 0.35 },
          { kind: 'fn', f: Math.cos, from: 0, to: 1.05, role: 'done', width: 3 },
        ], 'Area under cos u from 0 to 1.'),
        'Both areas equal sine of 1, about 0.8415. Substitution is the chain rule run backwards.',
        { tex: R`\int_0^1\cos u\,du=\sin1\approx0.8415`, say: 'the integral of cos u from 0 to 1 is sine 1, about 0.8415' },
      ),
    ],
  );
}

function partsAnim(): AnimationDef {
  const curve: Pt[] = range(0, 1, 40).map((t) => [t, Math.exp(t)]);
  const left: Pt[] = [[0, 1], ...curve, [0, Math.E]];
  const base = [
    { kind: 'fn' as const, f: Math.exp, from: 0, to: 1, role: 'q-f' as const, width: 3.5 },
    { kind: 'point' as const, at: [1, Math.E] as Pt, role: 'q-f' as const, r: 5, label: '(u, v) = (1, e)', labelDir: 'e' as const },
  ];
  return anim(
    'by-parts',
    'Integration by parts as areas',
    [
      frame(
        scene([-0.1, 1.6], [-0.2, 3.1], base, 'The curve v equals e to the u, for u from 0 to 1, in the u v plane.', { xLabel: 'u', yLabel: 'v' }),
        'For the integral of x times e to the x, take u equals x and v equals e to the x. Plot v against u: the curve runs from (0, 1) to (1, e).',
      ),
      frame(
        scene([-0.1, 1.6], [-0.2, 3.1], [{ kind: 'area', f: Math.exp, from: 0, to: 1, role: 'q-a', opacity: 0.35 }, ...base], 'Area under the curve, the integral of v d u.', { xLabel: 'u', yLabel: 'v' }),
        'The area under the curve is the integral of v d u: the integral of e to the x d x, which is e minus 1, about 1.718.',
        { tex: R`\int v\,du=\int_0^1e^x\,dx=e-1`, say: 'the integral of v d u equals e minus 1' },
      ),
      frame(
        scene([-0.1, 1.6], [-0.2, 3.1], [
          { kind: 'area', f: Math.exp, from: 0, to: 1, role: 'q-a', opacity: 0.35 },
          { kind: 'polyline', points: left, closed: true, fill: true, role: 'result', width: 1 },
          ...base,
        ], 'Area to the left of the curve, the integral of u d v.', { xLabel: 'u', yLabel: 'v' }),
        'The area to the left of the curve is the integral of u d v: the integral of x e to the x d x, the one we want.',
        { tex: R`\int u\,dv=\int_0^1xe^x\,dx`, say: 'the integral of u d v equals the integral of x e to the x d x' },
      ),
      frame(
        scene([-0.1, 1.6], [-0.2, 3.1], [
          { kind: 'rect', x: 0, y: 0, w: 1, h: Math.E, role: 'done', opacity: 0.2 },
          { kind: 'area', f: Math.exp, from: 0, to: 1, role: 'q-a', opacity: 0.35 },
          { kind: 'polyline', points: left, closed: true, fill: true, role: 'result', width: 1 },
          ...base,
        ], 'Together the two areas fill the rectangle 1 by e.', { xLabel: 'u', yLabel: 'v' }),
        'Together they fill the rectangle 1 by e. So the wanted area is e minus (e minus 1), which is 1. That is integration by parts: the product rule run backwards.',
        { tex: R`\int u\,dv=uv\Big|-\int v\,du=e-(e-1)=1`, say: 'the integral of u d v equals u v evaluated, minus the integral of v d u: e minus e minus 1, which is 1' },
      ),
    ],
  );
}

function partialAnim(): AnimationDef {
  const f = (x: number) => 1 / (x * (x + 1));
  const p = (x: number) => 1 / x;
  const q = (x: number) => -1 / (x + 1);
  const view = [[0.25, 3.2], [-1.1, 3.2]] as const;
  return anim(
    'partial-fractions',
    'Partial fractions: split, then integrate each piece',
    [
      frame(
        scene([...view[0]], [...view[1]], [{ kind: 'fn', f, from: 0.3, to: 3.2, role: 'q-f', width: 3.5 }], 'Graph of 1 over x times x plus 1.'),
        'One over x times x plus 1: no obvious antiderivative.',
        { tex: R`\frac{1}{x(x+1)}`, say: '1 over x times x plus 1' },
      ),
      frame(
        scene([...view[0]], [...view[1]], [
          { kind: 'fn', f, from: 0.3, to: 3.2, role: 'q-f', width: 2, dash: true },
          { kind: 'fn', f: p, from: 0.3, to: 3.2, role: 'q-x', width: 3 },
          { kind: 'fn', f: q, from: 0.3, to: 3.2, role: 'q-slope', width: 3 },
        ], 'The two pieces 1 over x and minus 1 over x plus 1.'),
        'It splits into 1 over x minus 1 over x plus 1. Add the two coloured curves and you get the dashed one back.',
        { tex: R`\frac{1}{x(x+1)}=\frac1x-\frac{1}{x+1}`, say: '1 over x times x plus 1 equals 1 over x minus 1 over x plus 1' },
      ),
      frame(
        scene([...view[0]], [...view[1]], [
          { kind: 'area', f, from: 1, to: 2, role: 'done', opacity: 0.4 },
          { kind: 'fn', f, from: 0.3, to: 3.2, role: 'q-f', width: 3 },
        ], 'Area under the original curve from 1 to 2.'),
        'Each piece integrates to a logarithm. From 1 to 2 the area is ln 2 minus (ln 3 minus ln 2), which is ln of 4 thirds, about 0.2877.',
        { tex: R`\int_1^2\frac{dx}{x(x+1)}=\Big[\ln\tfrac{x}{x+1}\Big]_1^2=\ln\tfrac43\approx0.2877`, say: 'the integral from 1 to 2 equals ln of x over x plus 1 between 1 and 2, which is ln 4 thirds, about 0.2877' },
      ),
    ],
  );
}

function harmonicReveal(): AnimationDef {
  const Rs = [10, 100, 1e3, 1e4, 1e6];
  return anim(
    'tails',
    'Area out to R: 1/x against 1/x²',
    Rs.map((Rv, k) =>
      frame(
        scene([0.8, 6.3], [-0.3, 14.5], [
          { kind: 'polyline', points: Rs.slice(0, k + 1).map((r) => [Math.log10(r), Math.log(r)] as Pt), role: 'error', width: 2.5 },
          { kind: 'polyline', points: Rs.slice(0, k + 1).map((r) => [Math.log10(r), 1 - 1 / r] as Pt), role: 'result', width: 2.5 },
          { kind: 'point', at: [Math.log10(Rv), Math.log(Rv)], role: 'error', r: 5, label: `1/x: ${fmt(Math.log(Rv), 4)}`, labelDir: 'nw' },
          { kind: 'point', at: [Math.log10(Rv), 1 - 1 / Rv], role: 'result', r: 5, label: `1/x²: ${fmt(1 - 1 / Rv, 6)}`, labelDir: 'n' },
          { kind: 'hline', y: 1, role: 'muted', dash: true },
        ], `Area from 1 to R equals ${Rv} for 1 over x and 1 over x squared.`, { logTicks: { x: true }, xLabel: 'R', yLabel: 'area from 1 to R' }),
        k === Rs.length - 1
          ? `At R equals a million: ln R is ${fmt(Math.log(Rv), 4)} and still growing, without limit. The 1 over x squared area has settled at 1.`
          : `R equals ${Rv}: under 1 over x the area is ln R, ${fmt(Math.log(Rv), 4)}. Under 1 over x squared it is 1 minus 1 over R, ${fmt(1 - 1 / Rv, 6)}.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const tailLab: SandboxDef = {
  id: 'tail-lab',
  title: 'Improper integral explorer',
  intro: R`The area under {{x^{-p}|x to the minus p}} from 1 to {{R|R}}. Push {{R|R}} out and watch whether the area settles (the integral converges) or keeps growing (it diverges).`,
  sliders: [
    { id: 'p', label: 'power p', min: 0.5, max: 3, step: 0.05, init: 2, role: 'q-a' },
    { id: 'R', label: 'upper limit R', min: 2, max: 10000, step: 1, init: 10, log: true, role: 'q-x' },
  ],
  render: (s) => {
    const p = s.values.p;
    const Rv = s.values.R;
    const f = (x: number) => Math.pow(x, -p);
    const area = Math.abs(p - 1) < 1e-9 ? Math.log(Rv) : (Math.pow(Rv, 1 - p) - 1) / (1 - p);
    const limit = p > 1 + 1e-9 ? 1 / (p - 1) : Infinity;
    const xmax = Math.min(Rv, 20);
    const readouts: Readout[] = [
      { label: 'area from 1 to R', value: fmt(area, 6), role: 'q-a' },
      { label: 'limit as R → ∞', value: Number.isFinite(limit) ? fmt(limit, 6) : '∞ (diverges)', role: Number.isFinite(limit) ? 'done' : 'error' },
      { label: 'tail still missing', value: Number.isFinite(limit) ? fmt(limit - area, 4) : '∞', role: 'muted' },
    ];
    return {
      scene: scene([0, xmax * 1.05], [-0.05, 1.1], [
        { kind: 'area', f, from: 1, to: xmax, role: 'q-a', opacity: 0.3 },
        { kind: 'fn', f, from: 0.95, to: xmax * 1.05, role: 'q-f', width: 3 },
      ], `Area under x to the minus ${p} from 1 to ${fmt(Rv, 4)}.`),
      readouts,
      note: Rv > 20 ? 'The plot shows x up to 20; the readouts use the full R.' : undefined,
    };
  },
  tryThis: [
    'Set p = 2 and push R to 10 000. The area approaches 1.',
    'Set p = 1. The area keeps growing like ln R: slowly, but forever.',
    'Find the boundary: for which p does the limit exist? Try 1.05 and 0.95.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.05, 2.2], [-0.1, 1.15], [
  { kind: 'area', f: (x) => Math.exp(-x * x), from: 0, to: 2, role: 'q-a', opacity: 0.3 },
  { kind: 'fn', f: (x) => Math.exp(-x * x), from: 0, to: 2.2, role: 'q-f', width: 3.5 },
  { kind: 'label', at: [1.15, 0.9], text: 'antiderivative of e^(−x²)?', role: 'active', anchor: 'middle', size: 20, hand: true },
], 'The bell curve e to the minus x squared from 0 to 2 with the area shaded.');

const topic: Topic = {
  id: 'calc-techniques',
  course: 'calculus',
  number: '1.6',
  title: 'Integration techniques',
  blurb: 'Substitution, by parts, partial fractions; when to go numeric.',
  icon: '⚙',
  prereqs: ['calc-integral', 'calc-rules'],
  glossary: [
    { id: 'substitution', term: 'Substitution', def: 'Changing the variable of integration, {{u=g(x)|u equals g of x}}, {{du=g\'(x)\\,dx|d u equals g prime of x d x}}. It undoes the chain rule.' },
    { id: 'by-parts', term: 'Integration by parts', def: '{{\\int u\\,dv=uv-\\int v\\,du|the integral of u d v equals u v minus the integral of v d u}}. It undoes the product rule; it helps when differentiating u simplifies it.' },
    { id: 'partial-fractions', term: 'Partial fractions', def: 'Splitting a rational function into simpler fractions, such as {{\\frac{1}{x(x+1)}=\\frac1x-\\frac1{x+1}|1 over x times x plus 1 equals 1 over x minus 1 over x plus 1}}, each easy to integrate.' },
    { id: 'improper-integral', term: 'Improper integral', def: 'An integral over an infinite interval or of an unbounded function, defined as a limit. It converges if the limit exists and diverges otherwise.' },
    { id: 'closed-form', term: 'Closed form', def: 'An expression built from a finite number of standard functions. Many integrals, such as that of {{e^{-x^2}|e to the minus x squared}}, have no closed-form antiderivative.' },
  ],
  formulas: [
    { name: 'Substitution', tex: R`\int_a^b f(g(x))\,g'(x)\,dx=\int_{g(a)}^{g(b)}f(u)\,du`, say: 'the integral of f of g of x times g prime of x from a to b equals the integral of f of u from g of a to g of b' },
    { name: 'Integration by parts', tex: R`\int u\,dv=uv-\int v\,du`, say: 'the integral of u d v equals u v minus the integral of v d u' },
    { name: 'Logarithm', tex: R`\int\frac{dx}{x+c}=\ln|x+c|+C`, say: 'the integral of 1 over x plus c is ln of the absolute value of x plus c, plus C' },
    { name: 'p-integrals', tex: R`\int_1^\infty\frac{dx}{x^p}=\frac{1}{p-1}\ (p>1),\ \text{diverges for } p\le1`, say: 'the integral from 1 to infinity of 1 over x to the p is 1 over p minus 1 when p is greater than 1, and diverges otherwise' },
    { name: 'Simpson’s rule', tex: R`\int_a^b f\approx\frac h3\big[f_0+4f_1+2f_2+4f_3+\dots+4f_{n-1}+f_n\big]`, say: 'the integral is about h over 3 times f 0 plus 4 f 1 plus 2 f 2 and so on, ending with 4 f n minus 1 plus f n' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'The bell curve e^(−x²) is the most important shape in statistics. What is the area under it from 0 to 2?',
      scene: hookScene,
      teaser: R`About 0.8821, but no formula built from the usual functions gives it: {{e^{-x^2}|e to the minus x squared}} has no [[closed-form|closed-form]] antiderivative. Some integrals yield to clever techniques (substitution, by parts, partial fractions). Many don’t, and then you compute them numerically. This topic teaches both, and how to tell which you face.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: undoing the derivative rules',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'The Fundamental Theorem (1.5) turns integrals into a hunt for antiderivatives. Each differentiation rule (1.3) has a reverse: the chain rule gives substitution, the product rule gives integration by parts.' },
            { type: 'p', text: 'These techniques are used to solve differential equations (5.2), compute Fourier coefficients (7.3) and find probabilities and moments (4.2). Numerical integration (6.6) takes over when they fail.' },
            { type: 'note', kind: 'compsci', text: 'Computer algebra systems such as SymPy run these techniques, and stronger algorithms, automatically. Knowing them by hand helps you read, check and simplify what a CAS returns.' },
          ],
        },
        {
          id: 'subst',
          title: 'Substitution',
          blocks: [
            { type: 'p', text: R`The chain rule says {{\frac{d}{dx}F(g(x))=f(g(x))g'(x)|the derivative of F of g of x is f of g of x times g prime of x}}. So an integrand of the form {{f(g(x))\,g'(x)|f of g of x times g prime of x}} integrates to {{F(g(x))|F of g of x}}.` },
            { type: 'p', text: R`In practice: pick an inner expression {{u=g(x)|u equals g of x}} whose derivative also appears, write {{du=g'(x)\,dx|d u equals g prime of x d x}}, and rewrite everything in {{u|u}}. For {{\int2x\,e^{x^2}\,dx|the integral of 2 x e to the x squared}}: {{u=x^2|u equals x squared}}, {{du=2x\,dx|d u equals 2 x d x}}, so it is {{\int e^u\,du=e^{x^2}+C|the integral of e to the u, which is e to the x squared plus C}}.` },
            { type: 'eq', eq: { tex: R`\int_a^b f(g(x))\,g'(x)\,dx=\int_{g(a)}^{g(b)}f(u)\,du`, say: 'the integral from a to b of f of g of x g prime of x equals the integral from g of a to g of b of f of u', label: 'substitution, with limits' } },
            { type: 'note', kind: 'pitfall', text: 'In a definite integral, change the limits too (to u-values), or go back to x before substituting. Mixing x-limits with a u-integrand is the classic error.' },
          ],
        },
        {
          id: 'parts',
          title: 'Integration by parts',
          blocks: [
            { type: 'p', text: R`The product rule {{(uv)'=u'v+uv'|u v prime equals u prime v plus u v prime}}, integrated, gives:` },
            { type: 'eq', eq: { tex: R`\int u\,dv=uv-\int v\,du`, say: 'the integral of u d v equals u v minus the integral of v d u', label: 'by parts' } },
            { type: 'p', text: R`Choose {{u|u}} as the factor that gets simpler when differentiated (a polynomial, a logarithm) and {{dv|d v}} as one you can integrate. For {{\int xe^x\,dx|the integral of x e to the x}}: {{u=x|u equals x}}, {{dv=e^x\,dx|d v equals e to the x d x}}, giving {{xe^x-\int e^x\,dx=(x-1)e^x+C|x e to the x minus the integral of e to the x, which is x minus 1 times e to the x plus C}}.` },
          ],
        },
        {
          id: 'choose',
          title: 'Choosing the technique',
          blocks: [
            {
              type: 'list',
              items: [
                'Is it a standard form, possibly after algebra (expand, split a fraction, use a trig identity)? Integrate directly.',
                'Is there an inner function whose derivative also appears (up to a constant)? Substitute.',
                'Is it a product of a polynomial or logarithm with something you can integrate? By parts.',
                'Is it a ratio of polynomials? Partial fractions (next part).',
                'None of these working after a few minutes? Try SymPy, then go numeric.',
              ],
            },
          ],
        },
        {
          id: 'repeat',
          title: 'Repeated parts and a loop trick',
          blocks: [
            { type: 'p', text: R`Sometimes by parts must be applied twice: {{\int x^2e^x\,dx|the integral of x squared e to the x}} reduces the power each time, giving {{(x^2-2x+2)e^x+C|x squared minus 2 x plus 2, times e to the x, plus C}}.` },
            { type: 'p', text: R`For {{\int e^x\sin x\,dx|the integral of e to the x sine x}} two rounds bring back the original integral, {{I|I}}, with a minus sign. Solve the equation for {{I|I}}: {{I=\tfrac12e^x(\sin x-\cos x)+C|I equals one half e to the x times sine x minus cos x, plus C}}.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: substitution as stretching the axis, integration by parts as two areas filling a rectangle, and a fraction splitting into two simpler ones.', anims: [substitutionAnim(), partsAnim(), partialAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sub', prompt: R`For {{\int\cos(3x)\,dx|the integral of cos 3 x}}, a good substitution is…`, answer: { kind: 'mc', options: ['u = 3x', 'u = cos x', 'u = cos 3x', 'u = x³'], correct: 0 }, explain: R`{{u=3x|u equals 3 x}}, {{du=3\,dx|d u equals 3 d x}}: the integral becomes {{\frac13\sin(3x)+C|one third sine 3 x plus C}}.` },
        { id: 'rc-parts', prompt: R`For {{\int x\ln x\,dx|the integral of x ln x}} by parts, which should be u?`, answer: { kind: 'mc', options: ['x', 'ln x', 'x ln x', 'dx'], correct: 1 }, explain: R`Differentiating {{\ln x|ln x}} gives {{1/x|1 over x}}, which is simpler; {{x\,dx|x d x}} is easy to integrate.` },
        { id: 'rc-limits', prompt: R`In {{\int_0^2 2x\,e^{x^2}dx|the integral from 0 to 2 of 2 x e to the x squared}} with {{u=x^2|u equals x squared}}, what is the new upper limit?`, answer: { kind: 'numeric', value: 4, absTol: 1e-9 }, explain: R`At {{x=2|x equals 2}}, {{u=4|u equals 4}}.` },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: fractions, infinity, and the limits of technique',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'pf',
          title: 'Partial fractions',
          blocks: [
            { type: 'p', text: R`A ratio of polynomials with a factorable denominator splits into [[partial-fractions|partial fractions]]. Write {{\frac{1}{x(x+1)}=\frac Ax+\frac B{x+1}|1 over x times x plus 1 equals A over x plus B over x plus 1}}, multiply through: {{1=A(x+1)+Bx|1 equals A times x plus 1 plus B x}}.` },
            { type: 'p', text: R`Set {{x=0|x equals 0}}: {{A=1|A equals 1}}. Set {{x=-1|x equals minus 1}}: {{B=-1|B equals minus 1}}. So {{\int\frac{dx}{x(x+1)}=\ln|x|-\ln|x+1|+C|the integral equals ln x minus ln x plus 1, plus C}}.` },
            { type: 'note', kind: 'pitfall', text: 'If the top’s degree is at least the bottom’s, do polynomial division first. Repeated factors like (x − 1)² need terms A/(x − 1) + B/(x − 1)².' },
          ],
        },
        {
          id: 'improper',
          title: 'Improper integrals',
          blocks: [
            { type: 'p', text: R`An integral to infinity is a limit: {{\int_1^\infty f=\lim_{R\to\infty}\int_1^R f|the integral to infinity is the limit as R goes to infinity of the integral to R}}. It [[improper-integral|converges]] if the limit exists.` },
            { type: 'eq', eq: { tex: R`\int_1^\infty\frac{dx}{x^2}=\lim_{R\to\infty}\Big(1-\frac1R\Big)=1,\qquad\int_1^\infty\frac{dx}{x}=\lim_{R\to\infty}\ln R=\infty`, say: 'the integral of 1 over x squared from 1 to infinity is 1; the integral of 1 over x diverges', label: 'converges / diverges' } },
            { type: 'p', text: R`In general {{\int_1^\infty x^{-p}\,dx|the integral of x to the minus p}} converges exactly when {{p>1|p is greater than 1}}. Integrands that blow up at an endpoint, like {{1/\sqrt x|1 over root x}} at 0, are handled the same way, as a limit.` },
          ],
        },
        {
          id: 'trig',
          title: 'Trigonometric integrals, briefly',
          blocks: [
            { type: 'p', text: R`Identities turn powers of sine and cosine into easy pieces: {{\sin^2x=\frac{1-\cos2x}{2}|sine squared x equals 1 minus cos 2 x over 2}}, so {{\int_0^\pi\sin^2x\,dx=\frac\pi2|the integral of sine squared from 0 to pi is pi over 2}}.` },
            { type: 'p', text: R`A square root of {{1-x^2|1 minus x squared}} suggests {{x=\sin\theta|x equals sine theta}}: {{\int_0^1\sqrt{1-x^2}\,dx=\frac\pi4|the integral of root 1 minus x squared from 0 to 1 is pi over 4}}, a quarter of the unit circle.` },
          ],
        },
        {
          id: 'noclosed',
          title: 'When there is no formula',
          blocks: [
            { type: 'p', text: R`Many innocent-looking integrands have no closed-form antiderivative: {{e^{-x^2}|e to the minus x squared}}, {{\frac{\sin x}{x}|sine x over x}}, {{\sqrt{1+x^3}|root of 1 plus x cubed}}. No technique will find one; this was proved, not just never found.` },
            { type: 'p', text: 'Such integrals get names (the error function erf, the sine integral Si) and are computed numerically. In practice, most integrals in simulations, data analysis and probability are computed numerically.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: tailLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`The area under {{1/x^2|1 over x squared}} from 1 to {{R|R}} approaches 1 as {{R\to\infty|R goes to infinity}}. What happens to the area under {{1/x|1 over x}}?`,
      answer: { kind: 'mc', options: ['It approaches 1 as well', 'It approaches some larger number, about 10', 'It grows without limit, but slowly', 'It grows like R'], correct: 2 },
      reveal: harmonicReveal(),
      explain: R`The area is {{\ln R|ln R}}: about 2.3 at {{R=10|R equals 10}} and only 13.8 at a million, but it never settles. {{1/x|1 over x}} shrinks too slowly. The same split, p > 1 or not, decides whether the series {{\sum1/n^p|the sum of 1 over n to the p}} converges (1.7).`,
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
          title: 'When to go numeric',
          blocks: [
            { type: 'p', text: 'Go numeric when there is no closed form, when the integrand is only known as data or as the output of a simulation, or when the closed form is so long that evaluating it is slower and less accurate than integrating directly.' },
            { type: 'p', text: R`Simpson’s rule fits a parabola through each pair of strips. Its error is proportional to {{h^4|h to the fourth}}: doubling {{n|n}} divides it by 16. It is exact for cubics.` },
            { type: 'p', text: 'Infinite intervals and endpoint singularities need care: substitute to map them to finite, smooth problems, or use a library routine designed for them (scipy’s quad accepts np.inf as a limit).' },
            { type: 'note', kind: 'compsci', text: 'A closed form can be numerically worse than integrating. For example, an antiderivative evaluated as F(b) − F(a) with F(b) ≈ F(a) loses digits by cancellation (0.5).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport sympy as sp\nfrom scipy import integrate\n\nx = sp.symbols('x')\nprint(sp.integrate(x * sp.exp(x), x))            # (x - 1)*exp(x)\nprint(sp.integrate(1 / (x * (x + 1)), (x, 1, 2)))  # -log(3) + 2*log(2)\nprint(sp.integrate(sp.exp(-x**2), (x, 0, 2)))      # sqrt(pi)*erf(2)/2\n\nprint(integrate.quad(lambda t: np.exp(-t**2), 0, 2)[0])     # 0.8820813907624217\nprint(integrate.quad(lambda t: 1 / t**2, 1, np.inf)[0])     # 1.0", say: 'sympy integrate gives x minus 1 times e to the x, the partial-fraction answer 2 ln 2 minus ln 3, and the bell-curve area in terms of erf. scipy quad gives the numbers 0.882 and 1 point 0, including an infinite limit.' },
            { type: 'note', kind: 'python', text: 'SymPy returns exact answers or special functions (erf). Call .evalf() for a number. If sympy returns an unevaluated Integral, it found no closed form: switch to scipy.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Substituting but keeping the old x-limits in a definite integral.',
                'Picking u in by parts so the new integral is harder (u = eˣ in ∫ x eˣ dx).',
                'Partial fractions without dividing first when the numerator’s degree is too high.',
                R`Treating {{\int_{-1}^1\frac{dx}{x^2}|the integral from minus 1 to 1 of 1 over x squared}} as an ordinary integral: it is improper at 0, and diverges.`,
                'Spending an hour on a hand technique for an integral with no closed form.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finite-element methods rely on integration by parts: it moves a derivative from the unknown solution onto a test function, producing the "weak form" that the computer actually solves.' },
            { type: 'p', text: 'Changes of variable remove singularities and map infinite domains to finite ones before numerical integration, often making an integral thousands of times cheaper.' },
            { type: 'p', text: 'Partial fractions appear in control and signal processing: inverting Laplace and z-transforms splits a transfer function into simple modes.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Substitution reverses the chain rule; change the limits as well.',
                R`By parts reverses the product rule: {{\int u\,dv=uv-\int v\,du|the integral of u d v equals u v minus the integral of v d u}}; choose u to simplify.`,
                'Partial fractions split rational functions into logarithms and simple powers.',
                R`Improper integrals are limits; {{\int_1^\infty x^{-p}|the integral of x to the minus p}} converges iff {{p>1|p greater than 1}}.`,
                'Many integrals have no closed form: use quad or Simpson’s rule.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Evaluate {{\int_0^1 x\,e^x\,dx|the integral from 0 to 1 of x e to the x}}.`,
      lines: [
        { tex: R`u=x,\ dv=e^x\,dx\ \Rightarrow\ du=dx,\ v=e^x`, say: 'u equals x and d v equals e to the x d x, so d u equals d x and v equals e to the x', why: 'Differentiating x makes it simpler; eˣ is easy to integrate.' },
        { tex: R`\int_0^1xe^x\,dx=\Big[xe^x\Big]_0^1-\int_0^1e^x\,dx`, say: 'the integral equals x e to the x between 0 and 1 minus the integral of e to the x', why: 'Integration by parts, with limits.' },
        { tex: R`=(e-0)-(e-1)`, say: 'equals e minus 0, minus e minus 1', why: 'Evaluated both pieces.' },
        { tex: R`=1`, say: 'equals 1', why: 'Matches the area picture in the animation.' },
      ],
      takeaway: 'Choose u to be the factor that differentiation simplifies. Keep the boundary term uv evaluated between the limits.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-sub',
          prompt: R`Evaluate {{\int_0^1 2x\,e^{x^2}\,dx|the integral from 0 to 1 of 2 x e to the x squared}}.`,
          answer: { kind: 'numeric', value: Math.E - 1, relTol: 1e-6 },
          hints: [R`Let {{u=x^2|u equals x squared}}.`, R`{{du=2x\,dx|d u equals 2 x d x}}; the limits stay 0 and 1.`, R`{{\int_0^1e^u\,du|the integral from 0 to 1 of e to the u}}.`],
          solution: [
            { tex: R`\int_0^1e^u\,du=e^1-e^0`, say: 'the integral of e to the u from 0 to 1 is e minus 1', why: 'Substitution, limits changed to u = 0 and u = 1.' },
            { tex: R`=e-1\approx1.718`, say: 'equals e minus 1, about 1.718', why: 'Evaluated: e to the 0 is 1.' },
          ],
          solutionFinal: 'E - 1',
          truth: 'integrate(2*x*exp(x**2), (x, 0, 1))',
        },
        {
          id: 'yt-parts',
          prompt: R`Evaluate {{\int_0^{\pi/2} x\cos x\,dx|the integral from 0 to pi over 2 of x cos x}}.`,
          answer: { kind: 'numeric', value: Math.PI / 2 - 1, relTol: 1e-6 },
          hints: [R`By parts with {{u=x|u equals x}}, {{dv=\cos x\,dx|d v equals cos x d x}}.`, R`{{v=\sin x|v equals sine x}}: {{\int x\cos x=x\sin x-\int\sin x|x sine x minus the integral of sine x}}.`, R`So the antiderivative is {{x\sin x+\cos x|x sine x plus cos x}}.`],
          solution: [
            { tex: R`\Big[x\sin x+\cos x\Big]_0^{\pi/2}`, say: 'x sine x plus cos x, between 0 and pi over 2', why: 'By parts.' },
            { tex: R`=\Big(\tfrac\pi2+0\Big)-(0+1)=\tfrac\pi2-1\approx0.5708`, say: 'equals pi over 2 minus 1, about 0.5708', why: 'Upper minus lower.' },
          ],
          solutionFinal: 'pi/2 - 1',
          truth: 'integrate(x*cos(x), (x, 0, pi/2))',
        },
        {
          id: 'yt-pf',
          prompt: R`Evaluate {{\int_1^2\frac{dx}{x(x+1)}|the integral from 1 to 2 of 1 over x times x plus 1}}.`,
          answer: { kind: 'numeric', value: Math.log(4 / 3), relTol: 1e-6 },
          hints: [R`{{\frac{1}{x(x+1)}=\frac1x-\frac1{x+1}|split into 1 over x minus 1 over x plus 1}}.`, R`Antiderivative: {{\ln x-\ln(x+1)|ln x minus ln of x plus 1}}.`, R`At 2: {{\ln\frac23|ln 2 thirds}}. At 1: {{\ln\frac12|ln one half}}.`],
          solution: [
            { tex: R`\Big[\ln\tfrac{x}{x+1}\Big]_1^2=\ln\tfrac23-\ln\tfrac12`, say: 'ln of x over x plus 1 between 1 and 2 equals ln 2 thirds minus ln one half', why: 'Partial fractions, then logarithms.' },
            { tex: R`=\ln\tfrac43\approx0.2877`, say: 'equals ln 4 thirds, about 0.2877', why: 'Combined the logs.' },
          ],
          solutionFinal: 'log(4/3)',
          truth: 'integrate(1/(x*(x + 1)), (x, 1, 2))',
        },
        {
          id: 'yt-improper',
          prompt: R`Evaluate {{\int_1^\infty\frac{dx}{x^3}|the integral from 1 to infinity of 1 over x cubed}}.`,
          answer: { kind: 'numeric', value: 0.5, relTol: 1e-9 },
          hints: [R`Antiderivative: {{-\frac{1}{2x^2}|minus 1 over 2 x squared}}.`, R`Evaluate from 1 to {{R|R}}: {{\frac12-\frac{1}{2R^2}|one half minus 1 over 2 R squared}}.`, R`Let {{R\to\infty|R go to infinity}}.`],
          solution: [{ tex: R`\lim_{R\to\infty}\Big(\tfrac12-\tfrac{1}{2R^2}\Big)=\tfrac12`, say: 'the limit of one half minus 1 over 2 R squared is one half', why: 'Converges since p = 3 > 1.' }],
          solutionFinal: '1/2',
          truth: 'integrate(x**-3, (x, 1, oo))',
        },
        {
          id: 'yt-choose',
          prompt: R`Which technique fits {{\int x^2\ln x\,dx|the integral of x squared ln x}} best?`,
          answer: { kind: 'mc', options: ['Substitution u = x²', 'By parts with u = ln x', 'Partial fractions', 'It has no closed form'], correct: 1 },
          hints: ['It is a product of two different kinds of function.', 'Which factor simplifies when differentiated?', R`{{\ln x\to1/x|ln x becomes 1 over x}}, and {{x^2|x squared}} integrates easily.`],
          solution: [{ tex: R`\int x^2\ln x\,dx=\frac{x^3}{3}\ln x-\int\frac{x^3}{3}\cdot\frac1x\,dx=\frac{x^3}{3}\ln x-\frac{x^3}{9}+C`, say: 'x cubed over 3 ln x minus the integral of x squared over 3, which gives x cubed over 3 ln x minus x cubed over 9 plus C', why: 'u = ln x, dv = x² dx.' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-simpson',
        title: 'Composite Simpson’s rule',
        prompt: 'Write `simpson(f, a, b, n)` using `n` strips (n must be even; raise `ValueError` otherwise). Weights: 1, 4, 2, 4, …, 2, 4, 1, all times h/3.',
        starter: 'def simpson(f, a, b, n):\n    h = (b - a) / n\n    return h * sum(f(a + i * h) for i in range(n))\n',
        solution:
          'def simpson(f, a, b, n):\n    if n % 2:\n        raise ValueError("n must be even")\n    h = (b - a) / n\n    s = f(a) + f(b)\n    for i in range(1, n):\n        s += (4 if i % 2 else 2) * f(a + i * h)\n    return s * h / 3\n',
        tests: [
          'import math',
          'def test_exact_for_cubics():',
          '    assert abs(simpson(lambda x: x**3 - 2*x + 1, 0, 2, 2) - 2.0) < 1e-12',
          'def test_bell():',
          '    assert abs(simpson(lambda x: math.exp(-x * x), 0, 2, 50) - 0.8820813907624217) < 1e-7',
          'def test_fourth_order():',
          '    e1 = abs(simpson(math.sin, 0, math.pi, 16) - 2)',
          '    e2 = abs(simpson(math.sin, 0, math.pi, 32) - 2)',
          '    assert 15 < e1 / e2 < 17, e1 / e2',
          'def test_odd_n():',
          '    try:',
          '        simpson(math.sin, 0, 1, 3)',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Check n % 2 first.', 'Endpoints get weight 1; odd interior points 4; even interior points 2.', 'Multiply the weighted sum by h/3.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: use SymPy to find an antiderivative of x eˣ and evaluate it from 0 to 1.',
      template: "import sympy as sp\nx = sp.symbols('x')\nF = sp.⟦fn⟧(x * sp.exp(x), x)\nval = F.subs(x, 1) - F.subs(x, ⟦lo⟧)\n",
      blanks: [
        { id: 'fn', answers: ['integrate'], check: 'exact', width: 10, hint: 'The SymPy function that finds antiderivatives.' },
        { id: 'lo', answers: ['0'], check: 'exact', width: 3, hint: 'The lower limit.' },
      ],
      tests: ['def test_value():', '    assert sp.simplify(val - 1) == 0', 'def test_antiderivative():', '    assert sp.simplify(sp.diff(F, x) - x * sp.exp(x)) == 0'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Finite elements', title: 'The weak form', text: 'Integration by parts turns a differential equation into an integral equation with fewer derivatives on the unknown. Structural, thermal and electromagnetic solvers are built on it.' },
        { field: 'Statistics', title: 'The normal distribution', text: 'Normal probabilities have no closed form; libraries compute erf with carefully designed approximations, accurate to the last digit.' },
        { field: 'Signal processing', title: 'Transfer functions', text: 'Partial fractions split a system’s transfer function into simple decaying or oscillating modes.' },
        { field: 'Physics', title: 'Infinite domains', text: 'Gravitational and electrostatic potentials, and radiation from a source, are integrals to infinity that converge because the integrand decays fast enough.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-ptail',
          title: 'Area out to R',
          difficulty: 'easy',
          prompt: "Write `tail(p, R)` returning {{\\int_1^R x^{-p}\\,dx|the integral from 1 to R of x to the minus p}} exactly, including the case {{p=1|p equals 1}}.",
          starter: 'def tail(p, R):\n    return (R ** (1 - p) - 1) / (1 - p)\n',
          solution: 'import math\n\ndef tail(p, R):\n    if p == 1:\n        return math.log(R)\n    return (R ** (1 - p) - 1) / (1 - p)\n',
          tests: ['import math', 'def test_cases():', '    assert abs(tail(2, 10) - 0.9) < 1e-12', '    assert abs(tail(1, math.e ** 3) - 3) < 1e-12', '    assert abs(tail(0.5, 4) - 2) < 1e-12'].join('\n'),
          hints: ['For p ≠ 1 the power rule applies.', 'For p = 1 the antiderivative is ln x.', 'Handle p == 1 before dividing by 1 − p.'],
        },
        {
          id: 'pb-pf',
          title: 'Partial-fraction coefficients',
          difficulty: 'easy',
          prompt: "For {{\\frac{1}{(x-a)(x-b)}=\\frac{A}{x-a}+\\frac{B}{x-b}|1 over x minus a times x minus b equals A over x minus a plus B over x minus b}} with {{a\\ne b|a not equal to b}}, write `coeffs(a, b)` returning `(A, B)`.",
          starter: 'def coeffs(a, b):\n    return 1, 1\n',
          solution: 'def coeffs(a, b):\n    return 1 / (a - b), 1 / (b - a)\n',
          tests: ['def test_known():', '    assert coeffs(0, -1) == (1.0, -1.0)', 'def test_identity():', '    A, B = coeffs(2, 5)', '    for x in [0.0, 1.0, 3.7]:', '        assert abs(1 / ((x - 2) * (x - 5)) - (A / (x - 2) + B / (x - 5))) < 1e-12'].join('\n'),
          hints: ['Multiply through: 1 = A(x − b) + B(x − a).', 'Set x = a to find A, x = b to find B.', 'A = 1/(a − b), B = 1/(b − a).'],
        },
        {
          id: 'pb-inf',
          title: 'Integrating to infinity',
          difficulty: 'medium',
          prompt: "Write `to_infinity(f, a, n=2000)` approximating {{\\int_a^\\infty f(x)\\,dx|the integral from a to infinity of f}} by substituting {{x=a+\\frac{t}{1-t}|x equals a plus t over 1 minus t}}, which maps {{t\\in[0,1)|t from 0 to 1}} onto {{[a,\\infty)|a to infinity}}, then applying the midpoint rule in {{t|t}} with `n` strips. Remember {{dx=\\frac{dt}{(1-t)^2}|d x equals d t over 1 minus t squared}}.",
          starter: 'def to_infinity(f, a, n=2000):\n    h = 1 / n\n    return h * sum(f(a + (i + 0.5) * h) for i in range(n))\n',
          solution: 'def to_infinity(f, a, n=2000):\n    h = 1 / n\n    s = 0.0\n    for i in range(n):\n        t = (i + 0.5) * h\n        s += f(a + t / (1 - t)) / (1 - t) ** 2\n    return h * s\n',
          tests: ['import math', 'def test_inverse_square():', '    assert abs(to_infinity(lambda x: x ** -2, 1) - 1) < 1e-6', 'def test_exp():', '    assert abs(to_infinity(lambda x: math.exp(-x), 0) - 1) < 1e-6', 'def test_bell():', '    assert abs(to_infinity(lambda x: math.exp(-x * x), 0) - math.sqrt(math.pi) / 2) < 1e-6'].join('\n'),
          hints: ['The midpoints t never reach 1, so 1/(1 − t) stays finite.', 'Each term is f(x(t)) times dx/dt.', 'dx/dt = 1/(1 − t)².'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus I → Integrals: "Substitution Rule for Indefinite Integrals" and "…for Definite Integrals"; Calculus II → Integration Techniques: "Integration by Parts", "Partial Fractions", "Improper Integrals", "Approximating Definite Integrals"', why: 'Many worked examples and practice problems.' },
        { source: 'OpenStax Calculus Volume 2 (also on LibreTexts)', item: 'Chapter 3 "Techniques of Integration" (integration by parts, trigonometric integrals, partial fractions, numerical integration, improper integrals); substitution is section 5.5 of Volume 1', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'Integral Calculus → "Integration techniques"', why: 'Interactive practice on each technique.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: which derivative rule does each technique reverse, how do you decide between them, and when should you stop and integrate numerically? Use the words "substitution", "by parts" and "closed form".',
      quiz: [
        { id: 'qz-sub', prompt: R`Evaluate {{\int_0^{\pi}\cos x\,e^{\sin x}\,dx|the integral from 0 to pi of cos x e to the sine x}}.`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: R`{{u=\sin x|u equals sine x}} runs from 0 back to 0, so the integral is {{\int_0^0e^u\,du=0|the integral from 0 to 0, which is 0}}.` },
        { id: 'qz-conv', prompt: R`Which integral converges?`, answer: { kind: 'mc', options: ['∫₁^∞ 1/√x dx', '∫₁^∞ 1/x dx', '∫₁^∞ 1/x^1.5 dx', '∫₁^∞ 1 dx'], correct: 2 }, explain: 'Only p = 1.5 has p > 1.' },
        { id: 'qz-simpson', prompt: 'Doubling n in Simpson’s rule divides the error by about…', answer: { kind: 'mc', options: ['2', '4', '8', '16'], correct: 3 }, explain: 'Simpson’s error is proportional to h⁴: 2⁴ = 16.' },
      ],
    },
  ],
};

export default topic;
