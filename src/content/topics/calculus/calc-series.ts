/**
 * Calculus 1.7 — Sequences and series.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene, texNum } from '../../lib';

const R = String.raw;

const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));

/** Taylor polynomial of degree n about 0 from a coefficient function. */
function taylor(coef: (k: number) => number, n: number) {
  return (x: number) => {
    let s = 0;
    for (let k = n; k >= 0; k--) s = s * x + coef(k);
    return s;
  };
}

// ------------------------------------------------------------------ animations

function geometricAnim(): AnimationDef {
  const frames = [1, 2, 3, 4, 5, 6, 8].map((n) => {
    const items: SceneItem[] = [{ kind: 'rect', x: 0, y: 0, w: 1, h: 1, role: 'muted', opacity: 0.12 }];
    // successive halves: alternate cutting vertically and horizontally
    let x = 0;
    let y = 0;
    let w = 1;
    let h = 1;
    for (let k = 1; k <= n; k++) {
      if (k % 2 === 1) {
        items.push({ kind: 'rect', x, y, w: w / 2, h, role: k % 4 === 1 ? 'q-f' : 'q-a', opacity: 0.55 });
        x += w / 2;
        w /= 2;
      } else {
        items.push({ kind: 'rect', x, y, w, h: h / 2, role: k % 4 === 2 ? 'q-slope' : 'q-x', opacity: 0.55 });
        y += h / 2;
        h /= 2;
      }
    }
    const S = 1 - Math.pow(2, -n);
    return frame(
      scene([-0.05, 1.05], [-0.05, 1.05], items, `Unit square with ${n} pieces shaded, halves, quarters and so on, total ${S}.`, { size: [420, 420], grid: false }),
      n === 1
        ? 'Start with half of a unit square.'
        : `${n} terms: one half plus one quarter and so on, up to 1 over 2 to the ${n}. Total ${fmt(S, 8)}. The gap left is exactly the last piece added.${n === 8 ? ' The partial sums approach 1: the series converges to 1.' : ''}`,
      { tex: R`S_{${n}}=1-2^{-${n}}=${fmt(S, 8)}`, say: `S ${n} equals 1 minus 2 to the minus ${n}, which is ${fmt(S, 8)}` },
    );
  });
  return anim('geometric', 'Halves that add up to one', frames);
}

/** Largest x in [0, 7] up to which |T − sin| stays below 0.01. */
function goodTo(T: (x: number) => number): number {
  let x = 0;
  while (x < 7 && Math.abs(T(x) - Math.sin(x)) < 0.01) x += 0.01;
  return x;
}

function taylorAnim(): AnimationDef {
  const coef = (k: number) => (k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1) / fact(k));
  return anim(
    'taylor-sin',
    'Taylor polynomials hugging sin x',
    [1, 3, 5, 7, 9, 13].map((n) => {
      const T = taylor(coef, n);
      return frame(
        scene([-7, 7], [-2.5, 2.5], [
          { kind: 'fn', f: Math.sin, role: 'q-f', width: 3.5 },
          { kind: 'fn', f: (x) => Math.max(-4, Math.min(4, T(x))), role: 'result', width: 2.5 },
        ], `Sine and its Taylor polynomial of degree ${n}.`),
        n === 1
          ? 'Degree 1: the tangent line, y equals x. Good only near 0.'
          : `Degree ${n}: within 0.01 of sine for x up to about ${fmt(goodTo(T), 2)} on each side. Each new term widens the region where the polynomial follows the curve.${n === 13 ? ' For sine, the polynomials converge for every x.' : ''}`,
        { tex: R`\sin1-T_{${n}}(1)=${texNum(Math.sin(1) - T(1), 3)}`, say: `the error at x equals 1 is ${sayNum(Math.sin(1) - T(1), 3)}` },
      );
    }),
  );
}

function alternatingAnim(): AnimationDef {
  const partial: number[] = [];
  let s = 0;
  for (let k = 1; k <= 10; k++) {
    s += (k % 2 ? 1 : -1) / k;
    partial.push(s);
  }
  return anim(
    'alternating',
    'Alternating harmonic series: zig-zag to ln 2',
    [1, 2, 3, 4, 6, 10].map((n) =>
      frame(
        scene([0, 11], [0, 1.1], [
          { kind: 'hline', y: Math.LN2, role: 'done', dash: true, label: 'ln 2' },
          { kind: 'polyline', points: partial.slice(0, n).map((v, i) => [i + 1, v] as Pt), role: 'q-f', width: 2.5 },
          ...partial.slice(0, n).map((v, i) => ({ kind: 'point' as const, at: [i + 1, v] as Pt, role: 'q-f' as const, r: 4 })),
        ], `Partial sums of the alternating harmonic series up to ${n} terms.`, { xLabel: 'terms', yLabel: 'partial sum' }),
        n === 1
          ? 'One minus a half plus a third minus a quarter, and so on. The first partial sum is 1.'
          : `After ${n} terms: ${fmt(partial[n - 1], 6)}. The sums jump above and below ln 2, about 0.693147, and the error is smaller than the next term, 1 over ${n + 1}.`,
      ),
    ),
  );
}

function cancelReveal(): AnimationDef {
  const x = -20;
  const terms: number[] = [];
  let t = 1;
  for (let k = 0; k <= 100; k++) {
    terms.push(t);
    t *= x / (k + 1);
  }
  const ks = [5, 20, 40, 60, 100];
  return anim(
    'cancel',
    'Huge terms, tiny answer',
    ks.map((K) =>
      frame(
        scene([0, 102], [-18, 9], [
          { kind: 'polyline', points: terms.slice(0, K + 1).map((v, k) => [k, Math.log10(Math.abs(v))] as Pt), role: 'error', width: 2.5 },
          { kind: 'hline', y: Math.log10(Math.exp(-20)), role: 'done', dash: true, label: 'e^−20' },
          { kind: 'hline', y: Math.log10(4.31e7 * 1.1e-16), role: 'muted', dash: true, label: 'rounding noise' },
        ], `Size of the Taylor terms for e to the minus 20, up to term ${K}, on a log scale.`, { logTicks: { y: true }, xLabel: 'term k', yLabel: '|term|' }),
        K === 5
          ? 'The terms 20 to the k over k factorial grow at first: the 5th is already about 26 667, with alternating signs.'
          : K === 20
            ? 'They peak near k equals 20 at about 43 million. The answer we want, e to the minus 20, is about 2 times 10 to the minus 9.'
            : K === 100
              ? 'The sum came out as 6.1 times 10 to the minus 9: three times the true value. Every term was computed well; their cancellation destroyed the answer. Compute 1 over e to the 20 instead.'
              : 'Each term carries a rounding error near 10 to the minus 16 times its size: about 5 times 10 to the minus 9 for the biggest. That noise is larger than the answer itself.',
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const TAYLOR: Record<string, { label: string; f: (x: number) => number; coef: (k: number) => number; radius: number; y: [number, number]; x: [number, number] }> = {
  exp: { label: 'eˣ', f: Math.exp, coef: (k) => 1 / fact(k), radius: Infinity, y: [-2, 12], x: [-4, 3] },
  sin: { label: 'sin x', f: Math.sin, coef: (k) => (k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1) / fact(k)), radius: Infinity, y: [-2.5, 2.5], x: [-8, 8] },
  log: { label: 'ln(1 + x)', f: (x) => (x > -1 ? Math.log(1 + x) : NaN), coef: (k) => (k === 0 ? 0 : (k % 2 ? 1 : -1) / k), radius: 1, y: [-3, 2], x: [-1.5, 2.5] },
  geo: { label: '1/(1 − x)', f: (x) => 1 / (1 - x), coef: () => 1, radius: 1, y: [-3, 8], x: [-2, 1.6] },
};

const taylorLab: SandboxDef = {
  id: 'taylor-lab',
  title: 'Taylor polynomial explorer',
  intro: R`Choose a function and a degree {{n|n}}. The Taylor polynomial about 0 is drawn over the function. Move the test point {{x|x}} to read off the error there.`,
  choices: [{ id: 'f', label: 'Function', init: 'exp', options: Object.entries(TAYLOR).map(([value, d]) => ({ value, label: d.label })) }],
  sliders: [
    { id: 'n', label: 'degree n', min: 0, max: 20, step: 1, init: 3, role: 'result' },
    { id: 'x', label: 'test point x', min: -3, max: 3, step: 0.05, init: 1, role: 'q-x' },
  ],
  render: (s) => {
    const d = TAYLOR[s.choices.f];
    const n = Math.round(s.values.n);
    const T = taylor(d.coef, n);
    const x = Math.max(d.x[0], Math.min(d.x[1], s.values.x));
    const fx = d.f(x);
    const tx = T(x);
    const clip = (v: number) => Math.max(d.y[0] - 5, Math.min(d.y[1] + 5, v));
    const items: SceneItem[] = [
      { kind: 'fn', f: (t) => clip(d.f(t)), role: 'q-f', width: 3.5 },
      { kind: 'fn', f: (t) => clip(T(t)), role: 'result', width: 2.5 },
      { kind: 'vline', x, role: 'q-x', dash: true },
    ];
    if (Number.isFinite(d.radius)) {
      items.push({ kind: 'vline', x: -d.radius, role: 'muted', label: '−R' }, { kind: 'vline', x: d.radius, role: 'muted', label: 'R' });
    }
    if (Number.isFinite(fx)) items.push({ kind: 'point', at: [x, clip(fx)], role: 'q-f', r: 5 });
    items.push({ kind: 'point', at: [x, clip(tx)], role: 'result', r: 5 });
    const readouts: Readout[] = [
      { label: 'f(x)', value: Number.isFinite(fx) ? fmt(fx, 8) : 'undefined', role: 'q-f' },
      { label: `T${n}(x)`, value: fmt(tx, 8), role: 'result' },
      { label: 'error', value: Number.isFinite(fx) ? Math.abs(fx - tx).toExponential(2) : '—', role: 'error' },
      { label: 'radius of convergence', value: Number.isFinite(d.radius) ? String(d.radius) : '∞', role: 'muted' },
    ];
    return {
      scene: scene(d.x, d.y, items, `${d.label} and its degree ${n} Taylor polynomial, with a test point at ${fmt(x, 3)}.`),
      readouts,
      note: x !== s.values.x ? 'The test point is clamped to the plotted range.' : undefined,
    };
  },
  tryThis: [
    'eˣ at x = 1: how big must n be for the error to drop below 10⁻⁶?',
    'ln(1 + x) at x = 0.5, then at x = 1.5. Raise n in each case. What happens outside the radius?',
    '1/(1 − x) is the geometric series. Why can no polynomial follow it across x = 1?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.05, 1.05], [-0.05, 1.05], [
  { kind: 'rect', x: 0, y: 0, w: 0.5, h: 1, role: 'q-f', opacity: 0.5 },
  { kind: 'rect', x: 0.5, y: 0, w: 0.5, h: 0.5, role: 'q-slope', opacity: 0.5 },
  { kind: 'rect', x: 0.5, y: 0.5, w: 0.25, h: 0.5, role: 'q-a', opacity: 0.5 },
  { kind: 'rect', x: 0.75, y: 0.5, w: 0.25, h: 0.25, role: 'q-x', opacity: 0.5 },
  { kind: 'label', at: [0.5, 0.88], text: '½ + ¼ + ⅛ + … = ?', role: 'active', anchor: 'middle', hand: true, size: 24 },
], 'A unit square cut into a half, a quarter, an eighth and a sixteenth.', { size: [420, 420], grid: false, axes: false });

const topic: Topic = {
  id: 'calc-series',
  course: 'calculus',
  number: '1.7',
  title: 'Sequences and series',
  blurb: 'Convergence, Taylor series, error terms.',
  icon: '∑',
  prereqs: ['calc-rules', 'calc-integral'],
  glossary: [
    { id: 'sequence', term: 'Sequence', def: 'An infinite list {{a_1,a_2,a_3,\\dots|a 1, a 2, a 3 and so on}}. It converges to L if its terms get and stay arbitrarily close to L.' },
    { id: 'series', term: 'Series', def: 'An infinite sum {{\\sum a_k|the sum of a k}}, defined as the limit of its partial sums. It converges if that limit exists.' },
    { id: 'partial-sum', term: 'Partial sum', def: 'The sum of the first n terms, {{S_n=a_1+\\dots+a_n|S n equals a 1 plus up to a n}}.' },
    { id: 'geometric-series', term: 'Geometric series', def: '{{\\sum_{k\\ge0} ar^k|the sum of a r to the k}}, each term a fixed ratio r times the last. It converges to {{\\frac{a}{1-r}|a over 1 minus r}} when {{|r|<1|the absolute value of r is less than 1}}.' },
    { id: 'harmonic-series', term: 'Harmonic series', def: '{{\\sum 1/k|the sum of 1 over k}}. Its terms go to zero but it diverges, growing like ln n.' },
    { id: 'ratio-test', term: 'Ratio test', def: 'If {{|a_{k+1}/a_k|\\to L|the ratio of successive terms tends to L}}, the series converges absolutely when L < 1 and diverges when L > 1. L = 1 gives no information.' },
    { id: 'taylor-series', term: 'Taylor series', def: 'The power series {{\\sum\\frac{f^{(k)}(a)}{k!}(x-a)^k|the sum of the k-th derivative at a over k factorial times x minus a to the k}} that matches all derivatives of f at a.' },
    { id: 'radius-of-convergence', term: 'Radius of convergence', def: 'The R for which a power series converges when {{|x-a|<R|x is within R of a}} and diverges when {{|x-a|>R|x is further than R from a}}.' },
    { id: 'remainder', term: 'Remainder (error term)', def: 'The difference between f and its Taylor polynomial. Lagrange’s form: {{R_n=\\frac{f^{(n+1)}(c)}{(n+1)!}(x-a)^{n+1}|R n equals the next derivative at some c over n plus 1 factorial times x minus a to the n plus 1}}.' },
  ],
  formulas: [
    { name: 'Geometric series', tex: R`\sum_{k=0}^\infty ar^k=\frac{a}{1-r}\quad(|r|<1)`, say: 'the sum from k equals 0 to infinity of a r to the k equals a over 1 minus r, when r is less than 1 in size' },
    { name: 'p-series', tex: R`\sum_{k=1}^\infty\frac1{k^p}\ \text{converges}\iff p>1`, say: 'the sum of 1 over k to the p converges if and only if p is greater than 1' },
    { name: 'Taylor series', tex: R`f(x)=\sum_{k=0}^\infty\frac{f^{(k)}(a)}{k!}(x-a)^k`, say: 'f of x equals the sum of the k-th derivative at a over k factorial times x minus a to the k' },
    { name: 'Lagrange remainder', tex: R`R_n(x)=\frac{f^{(n+1)}(c)}{(n+1)!}(x-a)^{n+1}`, say: 'R n of x equals the n plus first derivative at some c, over n plus 1 factorial, times x minus a to the n plus 1' },
    { name: 'Standard series', tex: R`e^x=\sum\frac{x^k}{k!},\ \sin x=\sum\frac{(-1)^kx^{2k+1}}{(2k+1)!},\ \frac1{1-x}=\sum x^k`, say: 'e to the x is the sum of x to the k over k factorial; sine x is the alternating sum of odd powers over their factorials; 1 over 1 minus x is the sum of x to the k' },
    { name: 'Alternating series bound', tex: R`|S-S_n|\le|a_{n+1}|`, say: 'the error after n terms is at most the size of the next term' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Add a half, a quarter, an eighth, a sixteenth, and keep going forever. Is the total infinite?',
      scene: hookScene,
      teaser: R`No: exactly 1. Each piece fills half of what is left of the square. Infinitely many terms can add to a finite number, but not always: {{1+\frac12+\frac13+\frac14+\dots|1 plus a half plus a third plus a quarter and so on}} grows without limit. This topic tells the two apart, then uses infinite sums to build functions like {{\sin|sine}} and {{e^x|e to the x}} out of polynomials, which is how computers evaluate them.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: convergence',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Every numerical method approximates something infinite with something finite. Series are the language for "how good is this approximation, and how fast does it improve?"' },
            { type: 'p', text: 'This topic needs limits (1.1), derivatives (1.3) and integrals (1.5). It underpins error analysis (6.2), finite differences (6.5), ODE solvers (6.10), and Fourier series (5.3).' },
            { type: 'note', kind: 'compsci', text: 'When you call sin(x) or exp(x), the library evaluates a carefully chosen polynomial, a cousin of the Taylor polynomials you will meet here.' },
          ],
        },
        {
          id: 'sequences',
          title: 'Sequences and partial sums',
          blocks: [
            { type: 'p', text: R`A [[sequence]] {{a_k|a k}} converges to {{L|L}} if its terms eventually stay as close to {{L|L}} as you like. For example {{1/k\to0|1 over k goes to 0}} and {{(1+1/k)^k\to e|1 plus 1 over k, to the k, goes to e}}.` },
            { type: 'p', text: R`A [[series]] {{\sum a_k|the sum of a k}} is the sequence of its [[partial-sum|partial sums]] {{S_n=a_1+\dots+a_n|S n equals a 1 plus up to a n}}. It converges to {{S|S}} if {{S_n\to S|S n goes to S}}. Otherwise it diverges.` },
          ],
        },
        {
          id: 'geometric',
          title: 'The geometric series',
          blocks: [
            { type: 'p', text: R`In a [[geometric-series|geometric series]] each term is the previous one times {{r|r}}. Multiply {{S_n=a+ar+\dots+ar^{n-1}|S n equals a plus a r up to a r to the n minus 1}} by {{r|r}} and subtract: {{S_n(1-r)=a(1-r^n)|S n times 1 minus r equals a times 1 minus r to the n}}.` },
            { type: 'eq', eq: { tex: R`S_n=a\,\frac{1-r^n}{1-r}\ \xrightarrow{\ |r|<1\ }\ \frac{a}{1-r}`, say: 'S n equals a times 1 minus r to the n over 1 minus r, which tends to a over 1 minus r when r is less than 1 in size', label: 'geometric series' } },
            { type: 'p', text: R`With {{a=r=\frac12|a and r both one half}}: {{\frac{1/2}{1/2}=1|one half over one half, which is 1}}. If {{|r|\ge1|r is at least 1 in size}} the terms don’t shrink and the series diverges.` },
          ],
        },
        {
          id: 'harmonic',
          title: 'Terms going to zero is not enough',
          blocks: [
            { type: 'p', text: R`If {{\sum a_k|the sum}} converges, then {{a_k\to0|a k goes to 0}}. The converse fails. The [[harmonic-series|harmonic series]] {{\sum\frac1k|the sum of 1 over k}} has shrinking terms but diverges: {{S_n\approx\ln n+0.5772|S n is about ln n plus 0.5772}}.` },
            { type: 'p', text: R`Compare it with the integral of {{1/x|1 over x}}: the rectangles of height {{1/k|1 over k}} sit above the curve, so {{S_n\ge\ln(n+1)\to\infty|S n is at least ln of n plus 1, which goes to infinity}}. This is the integral test: {{\sum f(k)|the sum of f of k}} and {{\int_1^\infty f|the integral of f}} converge or diverge together, for positive decreasing {{f|f}}.` },
          ],
        },
        {
          id: 'pseries',
          title: 'p-series',
          blocks: [
            { type: 'p', text: R`By the integral test and 1.6, {{\sum\frac1{k^p}|the sum of 1 over k to the p}} converges exactly when {{p>1|p is greater than 1}}. For {{p=2|p equals 2}} the sum is {{\frac{\pi^2}{6}\approx1.6449|pi squared over 6, about 1.6449}}, a famous result of Euler.` },
            { type: 'note', kind: 'pitfall', text: 'Convergence can be painfully slow: the partial sums of Σ1/k² have error about 1/n, so a million terms give only six correct digits. Converging and being useful to sum directly are different things.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: halves filling a square, Taylor polynomials closing in on sin x, and an alternating series zig-zagging to its limit.', anims: [geometricAnim(), taylorAnim(), alternatingAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-geo', prompt: R`What is {{\sum_{k=0}^\infty\left(\tfrac14\right)^k|the sum from k equals 0 of one quarter to the k}}?`, answer: { kind: 'numeric', value: 4 / 3, relTol: 1e-6 }, explain: R`{{\frac{1}{1-1/4}=\frac43|1 over 1 minus a quarter, which is 4 thirds}}.` },
        { id: 'rc-harm', prompt: R`The terms of {{\sum1/k|the sum of 1 over k}} go to 0. Does it converge?`, answer: { kind: 'mc', options: ['Yes, to about 1.64', 'Yes, to ln 2', 'No, it grows like ln n', 'No, it oscillates'], correct: 2 }, explain: 'Terms tending to 0 is necessary but not sufficient. The harmonic series diverges.' },
        { id: 'rc-p', prompt: R`For which {{p|p}} does {{\sum1/k^p|the sum of 1 over k to the p}} converge?`, answer: { kind: 'mc', options: ['p > 0', 'p ≥ 1', 'p > 1', 'p > 2'], correct: 2 }, explain: 'Same boundary as the integral of x to the minus p from 1 to infinity.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: tests and Taylor series',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'ratio',
          title: 'The ratio test and alternating series',
          blocks: [
            { type: 'p', text: R`[[ratio-test|Ratio test]]: if {{\left|\frac{a_{k+1}}{a_k}\right|\to L|the ratio of successive terms tends to L}}, the series converges when {{L<1|L less than 1}} (it behaves like a geometric series) and diverges when {{L>1|L greater than 1}}. For {{\sum\frac{x^k}{k!}|the sum of x to the k over k factorial}}, {{L=\lim\frac{|x|}{k+1}=0|L equals the limit of x over k plus 1, which is 0}}: it converges for every {{x|x}}.` },
            { type: 'p', text: R`An alternating series {{a_1-a_2+a_3-\dots|a 1 minus a 2 plus a 3 and so on}} with terms decreasing to 0 converges, and the error after {{n|n}} terms is at most the next term: {{|S-S_n|\le a_{n+1}|the error is at most a n plus 1}}. So {{1-\frac12+\frac13-\dots=\ln2|the alternating harmonic series equals ln 2}} converges, though slowly.` },
          ],
        },
        {
          id: 'taylor',
          title: 'Taylor polynomials',
          blocks: [
            { type: 'p', text: R`The tangent line matches {{f|f}} and {{f'|f prime}} at {{a|a}}. Add a quadratic term to match {{f''|f double prime}}, a cubic to match {{f'''|f triple prime}}, and so on. The degree-{{n|n}} Taylor polynomial matches the first {{n|n}} derivatives:` },
            { type: 'eq', eq: { tex: R`T_n(x)=\sum_{k=0}^{n}\frac{f^{(k)}(a)}{k!}(x-a)^k`, say: 'T n of x equals the sum from k equals 0 to n of the k-th derivative at a over k factorial times x minus a to the k', label: 'Taylor polynomial' } },
            { type: 'p', text: R`The {{k!|k factorial}} cancels the factor that differentiating {{(x-a)^k|x minus a to the k}} k times produces. About {{a=0|a equals 0}}: {{e^x\approx1+x+\frac{x^2}{2}+\frac{x^3}{6}|e to the x is about 1 plus x plus x squared over 2 plus x cubed over 6}}.` },
          ],
        },
        {
          id: 'series-list',
          title: 'Taylor series to know',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{e^x=1+x+\frac{x^2}{2!}+\frac{x^3}{3!}+\dots|e to the x equals 1 plus x plus x squared over 2 factorial and so on}}, all {{x|x}}.`,
                R`{{\sin x=x-\frac{x^3}{3!}+\frac{x^5}{5!}-\dots|sine x equals x minus x cubed over 3 factorial plus x to the 5 over 5 factorial and so on}}, all {{x|x}}.`,
                R`{{\cos x=1-\frac{x^2}{2!}+\frac{x^4}{4!}-\dots|cos x equals 1 minus x squared over 2 factorial plus x to the 4 over 4 factorial and so on}}, all {{x|x}}.`,
                R`{{\frac1{1-x}=1+x+x^2+\dots|1 over 1 minus x equals 1 plus x plus x squared and so on}}, for {{|x|<1|x less than 1 in size}}.`,
                R`{{\ln(1+x)=x-\frac{x^2}2+\frac{x^3}3-\dots|ln of 1 plus x equals x minus x squared over 2 plus x cubed over 3 and so on}}, for {{-1<x\le1|x between minus 1 and 1}}.`,
              ],
            },
          ],
        },
        {
          id: 'remainder',
          title: 'Error terms and the radius of convergence',
          blocks: [
            { type: 'p', text: R`How wrong is {{T_n|T n}}? The [[remainder|Lagrange remainder]] says the error is the next term with the derivative evaluated at some unknown {{c|c}} between {{a|a}} and {{x|x}}:` },
            { type: 'eq', eq: { tex: R`f(x)-T_n(x)=\frac{f^{(n+1)}(c)}{(n+1)!}(x-a)^{n+1}`, say: 'f of x minus T n of x equals the n plus first derivative at c, over n plus 1 factorial, times x minus a to the n plus 1', label: 'Lagrange remainder' } },
            { type: 'p', text: R`Near {{a|a}} the error behaves like {{(x-a)^{n+1}|x minus a to the n plus 1}}: halve the distance and the error drops by {{2^{n+1}|2 to the n plus 1}}. This "order" idea is how numerical methods are compared. A series converges only within its [[radius-of-convergence|radius of convergence]]: 1 for {{\ln(1+x)|ln of 1 plus x}} and {{\frac1{1-x}|1 over 1 minus x}}, infinite for {{e^x|e to the x}}.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: taylorLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`The Taylor series of {{e^x|e to the x}} converges for every {{x|x}}. In double precision, sum it at {{x=-20|x equals minus 20}} until the terms are negligible (100 terms). Compared with the true {{e^{-20}\approx2.06\times10^{-9}|e to the minus 20, about 2.06 times 10 to the minus 9}}, the result is…`,
      answer: { kind: 'mc', options: ['Correct to about 15 digits', 'Correct to about 8 digits', 'Wrong by a factor of about 3', 'Exactly zero'], correct: 2 },
      reveal: cancelReveal(),
      explain: R`It gives about {{6.1\times10^{-9}|6.1 times 10 to the minus 9}}. The terms reach 43 million with alternating signs, and each carries rounding error near {{10^{-16}|10 to the minus 16}} of its size: about {{5\times10^{-9}|5 times 10 to the minus 9}}, more than the answer. The fix is algebra, not more terms: compute {{1/e^{20}|1 over e to the 20}}.`,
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
          title: 'Summing in floating point',
          blocks: [
            { type: 'p', text: 'A mathematically convergent series can be numerically useless. Two dangers: cancellation, when large terms of opposite sign leave a small result, and slow convergence, when millions of terms are needed.' },
            { type: 'p', text: R`Adding a small term to a large total can lose the small term entirely ({{1+10^{-17}=1|1 plus 10 to the minus 17 equals 1}} in double precision). Summing smallest terms first, or using compensated (Kahan) summation, keeps the lost digits.` },
            { type: 'p', text: 'Libraries reduce arguments before using series: sin x is reduced to a small interval using periodicity, exp(x) is split as 2^m · e^r with small r. The series then needs only a handful of terms.' },
            { type: 'note', kind: 'compsci', text: R`The truncation error of a method (the dropped Taylor terms) falls as the step shrinks, while rounding error grows. The best step balances the two: the trade-off from finite differences (1.2) has its explanation here.` },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import math\nimport numpy as np\nimport sympy as sp\n\nx, k = sp.symbols('x k')\nprint(sp.series(sp.sin(x), x, 0, 8))               # x - x**3/6 + x**5/120 - x**7/5040 + O(x**8)\nprint(sp.summation(1 / k**2, (k, 1, sp.oo)))      # pi**2/6\n\nS = np.cumsum(1 / np.arange(1, 10**6 + 1) ** 2)\nprint(math.pi**2 / 6 - S[-1])                      # about 1e-06: error ~ 1/n\nprint(math.fsum([1.0] + [1e-17] * 10**5))          # 1.000000000001 (exact rounding)", say: 'sympy series gives the Taylor polynomial of sine, and summation gives pi squared over 6. numpy cumsum computes a million partial sums, leaving an error of about 10 to the minus 6. math fsum adds floats with exact rounding.' },
            { type: 'note', kind: 'python', text: 'series(f, x, a, n) expands about a up to (but not including) order n. Use .removeO() to get a plain polynomial, and sp.lambdify to turn it into a fast NumPy function.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Concluding a series converges because its terms go to 0.',
                R`Using {{\frac{a}{1-r}|a over 1 minus r}} when {{|r|\ge1|r is at least 1 in size}}.`,
                'Using a Taylor series outside its radius of convergence (ln(1 + x) at x = 2).',
                'Forgetting the factorials in Taylor coefficients.',
                'Summing an alternating series with huge terms in floating point and trusting the result.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'The order of accuracy of every finite-difference formula, quadrature rule and ODE solver is found by Taylor-expanding the method and seeing which terms cancel.' },
            { type: 'p', text: 'Perturbation methods in physics expand solutions as series in a small parameter; quantum field theory and celestial mechanics both rely on them.' },
            { type: 'p', text: 'Series acceleration (Richardson extrapolation, Aitken’s method) combines partial results to cancel leading error terms, turning slow series into fast ones.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A series converges if its partial sums do. Terms tending to 0 is necessary but not enough.',
                R`Geometric series: {{a/(1-r)|a over 1 minus r}} for {{|r|<1|r less than 1}}; p-series converge for {{p>1|p greater than 1}}.`,
                'Taylor polynomials match derivatives; the remainder behaves like the next term.',
                'Power series converge within a radius of convergence.',
                'In floating point, watch for cancellation and slow convergence; reduce arguments first.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Estimate {{\ln(1.2)|ln of 1.2}} with the degree-3 Taylor polynomial about 0, and bound the error.`,
      lines: [
        { tex: R`\ln(1+x)\approx x-\frac{x^2}{2}+\frac{x^3}{3}`, say: 'ln of 1 plus x is about x minus x squared over 2 plus x cubed over 3', why: 'Degree-3 Taylor polynomial.' },
        { tex: R`x=0.2:\quad0.2-0.02+0.002\overline{6}=0.182\overline{6}`, say: 'at x equals 0.2: 0.2 minus 0.02 plus 0.00267, which is 0.18267', why: 'Substituted.' },
        { tex: R`|\text{error}|\le\frac{0.2^4}{4}=0.0004`, say: 'the error is at most 0.2 to the 4 over 4, which is 0.0004', why: 'Alternating series with decreasing terms: error at most the next term.' },
        { tex: R`\ln1.2=0.18232\dots,\ \text{actual error }0.00035`, say: 'the true value is 0.18232, so the actual error is 0.00035', why: 'Within the bound.' },
      ],
      takeaway: 'Write the Taylor polynomial, substitute, then bound the error by the first omitted term (for alternating series) or the Lagrange remainder.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-geo',
          prompt: R`Find {{\sum_{n=0}^\infty\left(\tfrac13\right)^n|the sum from n equals 0 to infinity of one third to the n}}.`,
          answer: { kind: 'numeric', value: 1.5, relTol: 1e-9 },
          hints: ['It is geometric. What are a and r?', R`{{a=1|a equals 1}}, {{r=\frac13|r equals one third}}.`, R`{{\frac{1}{1-1/3}|1 over 1 minus one third}}.`],
          solution: [{ tex: R`\frac{1}{1-\frac13}=\frac{1}{2/3}=\frac32`, say: '1 over 1 minus a third equals 1 over 2 thirds, which is 3 halves', why: 'Geometric series, |r| < 1.' }],
          solutionFinal: '3/2',
          truth: 'summation(Rational(1, 3)**n, (n, 0, oo))',
        },
        {
          id: 'yt-coef',
          prompt: R`What is the coefficient of {{x^3|x cubed}} in the Taylor series of {{e^{2x}|e to the 2 x}} about 0?`,
          answer: { kind: 'numeric', value: 4 / 3, relTol: 1e-9 },
          hints: [R`Replace {{x|x}} by {{2x|2 x}} in {{\sum\frac{x^k}{k!}|the sum of x to the k over k factorial}}.`, R`The cubic term is {{\frac{(2x)^3}{3!}|2 x cubed over 3 factorial}}.`, R`{{\frac{8}{6}|8 over 6}}.`],
          solution: [{ tex: R`\frac{(2x)^3}{3!}=\frac{8x^3}{6}=\frac43x^3`, say: '2 x cubed over 3 factorial equals 8 x cubed over 6, which is 4 thirds x cubed', why: 'Substituted 2x into the series of eˣ.' }],
          solutionFinal: '4/3',
          truth: 'series(exp(2*x), x, 0, 4).removeO().coeff(x, 3)',
        },
        {
          id: 'yt-basel',
          prompt: R`Give {{\sum_{n=1}^\infty\frac1{n^2}|the sum from n equals 1 of 1 over n squared}} to 4 decimal places.`,
          answer: { kind: 'numeric', value: Math.PI ** 2 / 6, absTol: 6e-5 },
          hints: ['It is a p-series with p = 2, so it converges.', 'Its exact value is a famous result involving π.', R`{{\frac{\pi^2}{6}|pi squared over 6}}.`],
          solution: [{ tex: R`\sum\frac1{n^2}=\frac{\pi^2}{6}\approx1.6449`, say: 'the sum equals pi squared over 6, about 1.6449', why: 'Euler’s result (the Basel problem).' }],
          solutionFinal: 'pi**2/6',
          truth: 'summation(1/n**2, (n, 1, oo))',
        },
        {
          id: 'yt-radius',
          prompt: R`What is the radius of convergence of {{\sum_{n\ge0}\frac{x^n}{2^n}|the sum of x to the n over 2 to the n}}?`,
          answer: { kind: 'numeric', value: 2, relTol: 1e-9 },
          hints: [R`It is geometric with {{r=x/2|r equals x over 2}}.`, R`It converges when {{|x/2|<1|x over 2 is less than 1 in size}}.`, 'Solve for |x|.'],
          solution: [{ tex: R`\left|\tfrac x2\right|<1\iff|x|<2`, say: 'x over 2 less than 1 in size means x less than 2 in size', why: 'Geometric series condition.' }],
          solutionFinal: '2',
          truth: 'limit(Rational(1, 2)**n / Rational(1, 2)**(n + 1), n, oo)',
        },
        {
          id: 'yt-sin',
          prompt: R`Use {{\sin x\approx x-\frac{x^3}{6}|sine x is about x minus x cubed over 6}} to estimate {{\sin(0.1)|sine of 0.1}}. Give at least 7 significant figures.`,
          answer: { kind: 'numeric', value: 0.1 - 0.001 / 6, relTol: 1e-8 },
          hints: [R`{{0.1^3=0.001|0.1 cubed is 0.001}}.`, R`{{0.001/6\approx0.000166667|0.001 over 6, about 0.000166667}}.`, 'Subtract from 0.1.'],
          solution: [{ tex: R`0.1-\frac{0.001}{6}=0.0998333\dots`, say: '0.1 minus 0.001 over 6 equals 0.0998333', why: 'The next term, x⁵/120 ≈ 8 × 10⁻⁸, bounds the error.' }],
          solutionFinal: '599/6000',
          truth: 'series(sin(x), x, 0, 4).removeO().subs(x, Rational(1, 10))',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-exp',
        title: 'A safe exponential from its series',
        prompt: 'Write `exp_series(x)` that sums the Taylor series of eˣ until the next term is below `1e-17` times the running sum. For negative x, avoid cancellation by returning `1 / exp_series(-x)`. It must match `math.exp` to a relative error of `1e-13` for x in [−30, 30].',
        starter: 'def exp_series(x):\n    s, term, k = 0.0, 1.0, 0\n    while abs(term) > 1e-17 * abs(s):\n        s += term\n        k += 1\n        term *= x / k\n    return s\n',
        solution:
          'def exp_series(x):\n    if x < 0:\n        return 1.0 / exp_series(-x)\n    s, term, k = 0.0, 1.0, 0\n    while term > 1e-17 * s:\n        s += term\n        k += 1\n        term *= x / k\n    return s\n',
        tests: [
          'import math',
          'def test_positive():',
          '    for x in [0.0, 0.5, 1.0, 10.0, 30.0]:',
          '        assert abs(exp_series(x) / math.exp(x) - 1) < 1e-13, x',
          'def test_negative():',
          '    for x in [-1.0, -20.0, -30.0]:',
          '        assert abs(exp_series(x) / math.exp(x) - 1) < 1e-13, x',
        ].join('\n'),
        hints: ['Each term is the previous one times x/k.', 'The starter fails at negative x: cancellation, as in the prediction.', 'Use a do-while style: start with s = 0, term = 1, loop while term > tol·s; handle x < 0 first.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to build the degree-n Taylor polynomial of eˣ about 0.',
      template: 'import math\n\ndef exp_poly(x, n):\n    return sum(x**k / math.⟦fn⟧(k) for k in range(⟦start⟧, n + 1))\n',
      blanks: [
        { id: 'fn', answers: ['factorial'], check: 'exact', width: 10, hint: 'The k-th coefficient is 1 over k…' },
        { id: 'start', answers: ['0'], check: 'exact', width: 3, hint: 'The constant term is the k = ? term.' },
      ],
      tests: ['def test_values():', '    assert exp_poly(1.0, 3) == 1 + 1 + 0.5 + 1 / 6', '    assert abs(exp_poly(1.0, 20) - math.e) < 1e-15', '    assert exp_poly(2.0, 0) == 1'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Numerical libraries', title: 'Evaluating sin, exp, log', text: 'Math libraries reduce the argument to a small range, then evaluate a short polynomial whose coefficients are tuned to keep the error below half a unit in the last place.' },
        { field: 'Numerical methods', title: 'Order of accuracy', text: 'Taylor expansions show that the midpoint rule is second order, RK4 fourth order, and central differences second order: the basis for choosing step sizes.' },
        { field: 'Physics', title: 'Small-angle approximations', text: 'sin θ ≈ θ turns the nonlinear pendulum into simple harmonic motion; keeping the next term predicts how the period grows with amplitude.' },
        { field: 'Finance and statistics', title: 'Geometric sums', text: 'Present values of regular payments, and expected waiting times, are geometric series.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-geo',
          title: 'Geometric partial sums',
          difficulty: 'easy',
          prompt: 'Write `geo_partial(a, r, n)` returning a + ar + … + arⁿ⁻¹ (n terms). Handle r = 1.',
          starter: 'def geo_partial(a, r, n):\n    return a * (1 - r**n) / (1 - r)\n',
          solution: 'def geo_partial(a, r, n):\n    if r == 1:\n        return a * n\n    return a * (1 - r**n) / (1 - r)\n',
          tests: ['def test_values():', '    assert geo_partial(1, 0.5, 3) == 1.75', '    assert geo_partial(2, 1, 5) == 10', '    assert geo_partial(1, -1, 4) == 0'].join('\n'),
          hints: ['Use the closed form from the lesson.', 'It divides by 1 − r, so r = 1 needs its own case.', 'With r = 1 every term is a.'],
        },
        {
          id: 'pb-terms',
          title: 'How many terms for e?',
          difficulty: 'easy',
          prompt: 'The degree-n Taylor polynomial of eˣ at x = 1 has error at most 3/(n+1)!. Write `terms_needed(eps)` returning the smallest n with 3/(n+1)! < eps.',
          starter: 'def terms_needed(eps):\n    return 10\n',
          solution: 'import math\n\ndef terms_needed(eps):\n    n = 0\n    while 3 / math.factorial(n + 1) >= eps:\n        n += 1\n    return n\n',
          tests: ['def test_values():', '    assert terms_needed(5e-7) == 10', '    assert terms_needed(1) == 2', '    assert terms_needed(1e-15) == 17'].join('\n'),
          hints: ['Start at n = 0 and increase.', 'Stop as soon as the bound is below eps.', 'math.factorial(n + 1).'],
        },
        {
          id: 'pb-kahan',
          title: 'Compensated summation',
          difficulty: 'medium',
          prompt: 'Write `kahan_sum(xs)` using Kahan’s algorithm: keep a running compensation `c` for the low-order bits lost in each addition. With `y = x - c`, `t = s + y`, set `c = (t - s) - y` and `s = t`.',
          starter: 'def kahan_sum(xs):\n    s = 0.0\n    for x in xs:\n        s += x\n    return s\n',
          solution: 'def kahan_sum(xs):\n    s = 0.0\n    c = 0.0\n    for x in xs:\n        y = x - c\n        t = s + y\n        c = (t - s) - y\n        s = t\n    return s\n',
          tests: ['def test_tiny_terms():', '    xs = [1.0] + [1e-17] * 100000', '    assert abs(kahan_sum(xs) - (1 + 1e-12)) < 1e-15', 'def test_plain():', '    assert kahan_sum([0.5, 0.25, 0.125]) == 0.875'].join('\n'),
          hints: ['c holds what was lost when y was added to s.', 't − s is what actually got added; subtracting y leaves the (negated) loss.', 'Subtract c from the next term before adding it.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus II → Series & Sequences: "Series – The Basics", "Convergence/Divergence of Series", "Integral Test", "Alternating Series Test", "Ratio Test", "Power Series", "Taylor Series"', why: 'Worked examples for every test.' },
        { source: 'OpenStax Calculus Volume 2 (also on LibreTexts)', item: 'Chapter 5 "Sequences and Series" and Chapter 6 "Power Series"', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'AP Calculus BC → "Infinite sequences and series"', why: 'Interactive practice on convergence tests and Taylor polynomials.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: when does an infinite sum have a finite value, how does a Taylor polynomial approximate a function, and why can a convergent series still fail numerically? Use the words "partial sums", "remainder" and "cancellation".',
      quiz: [
        { id: 'qz-geo', prompt: R`Find {{\sum_{k=1}^\infty 3\left(\tfrac12\right)^k|the sum from k equals 1 of 3 times one half to the k}}.`, answer: { kind: 'numeric', value: 3, relTol: 1e-9 }, explain: R`First term {{a=\frac32|a equals 3 halves}}, ratio {{\frac12|one half}}: {{\frac{3/2}{1/2}=3|3 halves over one half, which is 3}}.` },
        { id: 'qz-err', prompt: 'Near a, the error of the degree-n Taylor polynomial behaves like…', answer: { kind: 'mc', options: ['(x − a)ⁿ', '(x − a)ⁿ⁺¹', '1/n', 'n!'], correct: 1 }, explain: 'The first omitted term is of degree n + 1.' },
        { id: 'qz-radius', prompt: 'Does the Taylor series of ln(1 + x) about 0 converge at x = 2?', answer: { kind: 'mc', options: ['Yes, to ln 3', 'No: x = 2 is outside the radius of convergence, 1', 'Only with enough terms', 'Yes, slowly'], correct: 1 }, explain: 'The terms ±2ᵏ/k grow without bound.' },
      ],
    },
  ],
};

export default topic;
