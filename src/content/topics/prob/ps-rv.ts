/**
 * Probability and statistics 4.2 — Random variables and distributions.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { histItems, mean, pmfBars, rng, variance } from '../../prob';

const R = String.raw;

const diceP = (k: number) => (k < 2 || k > 12 ? 0 : (6 - Math.abs(k - 7)) / 36);
const diceCdf = (x: number) => { let s = 0; for (let k = 2; k <= Math.floor(x); k++) s += diceP(k); return s; };

// ------------------------------------------------------------------ animations

function pmfCdfAnim(): AnimationDef {
  const stair: Pt[] = [[0, 0]];
  for (let k = 2; k <= 12; k++) { stair.push([k, diceCdf(k - 1)], [k, diceCdf(k)]); }
  stair.push([14, 1]);
  return anim(
    'pmf-cdf',
    'From probabilities to the CDF',
    [
      frame(scene([0, 14], [0, 0.2], [...pmfBars(diceP, 2, 12, 'q-x')], 'Bar chart of the sum of two dice.', { xLabel: 'k', yLabel: 'P(X = k)' }), 'X is the sum of two dice: a random variable, a number decided by chance. Its probability mass function lists P of X equals k for each value. The bars add to 1.', { tex: R`p(k)=P(X=k),\quad\sum_kp(k)=1`, say: 'p of k equals P of X equals k, and the p of k add to 1' }),
      frame(scene([0, 14], [0, 0.2], [...pmfBars(diceP, 2, 12, 'q-x'), ...pmfBars((k) => (k <= 4 ? diceP(k) : 0), 2, 4, 'error', 0.7, 0.95)], 'The bars for 2, 3 and 4 highlighted.', { xLabel: 'k', yLabel: 'P(X = k)' }), 'P of X at most 4 adds the bars for 2, 3 and 4: 1 plus 2 plus 3 thirty-sixths, which is 1 sixth.'),
      frame(scene([0, 14], [0, 1.05], [{ kind: 'polyline', points: stair, role: 'q-a', width: 2.5 }, { kind: 'point', at: [4, diceCdf(4)], role: 'error', r: 6, label: '1/6', labelDir: 'nw' }], 'A staircase rising from 0 to 1.', { xLabel: 'x', yLabel: 'F(x)' }), 'The cumulative distribution function F of x equals P of X at most x keeps adding bars. It rises in steps from 0 to 1; at 4 it is 1 sixth.', { tex: R`F(x)=P(X\le x)`, say: 'F of x equals P of X at most x' }),
    ],
  );
}

function pdfAnim(): AnimationDef {
  const lam = 1;
  const f = (x: number) => (x < 0 ? 0 : lam * Math.exp(-lam * x));
  const F = (x: number) => (x < 0 ? 0 : 1 - Math.exp(-lam * x));
  return anim(
    'pdf-area',
    'Continuous variables: probability is area',
    [
      frame(scene([-0.5, 5], [0, 1.1], [{ kind: 'fn', f, role: 'q-x', width: 3 }], 'The exponential density, decreasing from 1.', { xLabel: 'x', yLabel: 'f(x)' }), 'The waiting time X until a random event can be any real number, so single values have probability 0. Instead X has a density f, here e to the minus x for x at least 0.'),
      frame(scene([-0.5, 5], [0, 1.1], [{ kind: 'area', f, from: 0.5, to: 1.5, role: 'error', opacity: 0.45 }, { kind: 'fn', f, role: 'q-x', width: 3 }], 'The area under the density between 0.5 and 1.5 shaded.', { xLabel: 'x', yLabel: 'f(x)' }), `P of X between 0.5 and 1.5 is the area under f: e to the minus 0.5 minus e to the minus 1.5, which is ${fmt(F(1.5) - F(0.5), 3)}. Total area is 1.`, { tex: R`P(a\le X\le b)=\int_a^bf(x)\,dx`, say: 'P of X between a and b equals the integral from a to b of f' }),
      frame(scene([-0.5, 5], [0, 1.1], [{ kind: 'fn', f, role: 'q-x', width: 1.5, dash: true }, { kind: 'fn', f: F, role: 'q-a', width: 3 }, { kind: 'point', at: [1.5, F(1.5)], role: 'error', r: 5 }, { kind: 'point', at: [0.5, F(0.5)], role: 'error', r: 5 }], 'The CDF rising smoothly to 1, with the density dashed.', { xLabel: 'x', yLabel: 'F(x)' }), 'The CDF is the area so far: F of x equals 1 minus e to the minus x. The same probability is the rise of F between the two dots. Its slope is the density: F prime equals f.', { tex: R`F(x)=\int_{-\infty}^xf,\qquad F'=f`, say: 'F of x is the integral of f up to x, and F prime equals f' }),
    ],
  );
}

function balanceAnim(): AnimationDef {
  const narrow = (k: number) => [0, 0, 0.1, 0.2, 0.4, 0.2, 0.1, 0, 0][k] ?? 0;
  const wide = (k: number) => [0.15, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.15][k] ?? 0;
  const skew = (k: number) => [0.35, 0.25, 0.15, 0.1, 0.06, 0.04, 0.03, 0.02, 0][k] ?? 0;
  const stats = (p: (k: number) => number) => { let m = 0, m2 = 0; for (let k = 0; k <= 8; k++) { m += k * p(k); m2 += k * k * p(k); } return { m, s: Math.sqrt(m2 - m * m) }; };
  const fr = (p: (k: number) => number, cap: (m: number, s: number) => string, eq?: { tex: string; say: string }) => {
    const { m, s } = stats(p);
    const items: SceneItem[] = [
      ...pmfBars(p, 0, 8, 'q-x'),
      { kind: 'polyline', points: [[m, -0.02], [m - 0.25, -0.06], [m + 0.25, -0.06]], role: 'error', closed: true, fill: true, width: 1.5 },
      { kind: 'segment', a: [m - s, 0.45], b: [m + s, 0.45], role: 'q-a', width: 3 },
      { kind: 'label', at: [m, 0.48], text: '±σ', role: 'q-a', size: 14 },
    ];
    return frame(scene([-0.8, 8.8], [-0.07, 0.52], items, 'A bar chart balanced on a triangle at its mean, with a bracket showing one standard deviation each side.', { xLabel: 'x', yLabel: 'p' }), cap(m, s), eq);
  };
  return anim(
    'balance',
    'Mean and spread',
    [
      fr(narrow, (m, s) => `The expectation E of X is the balance point of the bars, the probability-weighted average: here ${fmt(m, 3)}. The standard deviation sigma, ${fmt(s, 3)}, measures the typical distance from it.`, { tex: R`\mathbb E[X]=\sum_kk\,p(k),\quad\operatorname{Var}X=\mathbb E[(X-\mu)^2]`, say: 'E of X is the sum of k times p of k, and the variance is the expected squared distance from the mean' }),
      fr(wide, (m, s) => `Same mean ${fmt(m, 3)}, but the probability is spread out: sigma is ${fmt(s, 3)}. The mean alone does not describe a distribution.`),
      fr(skew, (m, s) => `A skewed distribution: the long right tail pulls the balance point to ${fmt(m, 3)}, past the most likely value 0. Sigma is ${fmt(s, 3)}.`),
    ],
  );
}

function jensenReveal(): AnimationDef {
  const u = rng(11);
  const xs = Array.from({ length: 4000 }, () => 2 * u());
  const ys = xs.map((x) => x * x);
  const ns = [50, 500, 4000];
  return anim(
    'jensen',
    'The mean of a square',
    ns.map((n) => {
      const m = mean(ys.slice(0, n));
      return frame(
        scene([0, 4], [0, 1.6], [
          ...histItems(ys.slice(0, n), 0, 4, 20, 'q-x'),
          { kind: 'fn', f: (y) => (y > 0 && y < 4 ? 1 / (4 * Math.sqrt(y)) : 0), role: 'q-a', width: 2, from: 0.02, to: 4 },
          { kind: 'vline', x: 1, role: 'muted', dash: true, label: '(E X)² = 1' },
          { kind: 'vline', x: m, role: 'error', label: 'mean of X²' },
        ], `Histogram of ${n} values of X squared.`, { xLabel: 'X²', yLabel: 'density' }),
        n === 4000
          ? `With 4000 samples the average of X squared is ${fmt(m, 3)}, close to the exact 4 thirds. E of X squared exceeds E of X, squared, by exactly the variance, 1 third.`
          : `${n} samples of X uniform on 0 to 2, squared. Their average is ${fmt(m, 3)}, not 1.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const DISTS: Record<string, { label: string; inv: (u: number) => number; pdf: (x: number) => number; lo: number; hi: number; ymax: number; mu: number; v: number }> = {
  unif: { label: 'uniform on [0, 2]', inv: (u) => 2 * u, pdf: (x) => (x >= 0 && x <= 2 ? 0.5 : 0), lo: -0.5, hi: 2.5, ymax: 1, mu: 1, v: 1 / 3 },
  expo: { label: 'exponential, rate 1', inv: (u) => -Math.log(1 - u), pdf: (x) => (x >= 0 ? Math.exp(-x) : 0), lo: 0, hi: 6, ymax: 1.2, mu: 1, v: 1 },
  tri: { label: 'triangle on [0, 1], f = 2x', inv: (u) => Math.sqrt(u), pdf: (x) => (x >= 0 && x <= 1 ? 2 * x : 0), lo: -0.2, hi: 1.2, ymax: 2.4, mu: 2 / 3, v: 1 / 18 },
};

const sampleLab: SandboxDef = {
  id: 'inverse-transform-lab',
  title: 'Sampling a distribution',
  intro: R`Computers make uniform random numbers U. Feeding them through the inverse CDF, {{X=F^{-1}(U)|X equals F inverse of U}}, gives samples with any distribution. Compare the histogram with the density, and the sample mean and variance with the exact values.`,
  choices: [{ id: 'd', label: 'Distribution', init: 'expo', options: Object.entries(DISTS).map(([value, d]) => ({ value, label: d.label })) }],
  sliders: [
    { id: 'n', label: 'samples (log₁₀)', min: 1, max: 4.5, step: 0.1, init: 2.5, role: 'q-x' },
    { id: 'seed', label: 'seed', min: 1, max: 50, step: 1, init: 1, role: 'muted' },
  ],
  render: (s) => {
    const d = DISTS[s.choices.d];
    const n = Math.round(10 ** s.values.n);
    const u = rng(Math.round(s.values.seed));
    const xs = Array.from({ length: n }, () => d.inv(u()));
    const items: SceneItem[] = [...histItems(xs, d.lo, d.hi, 30, 'q-x'), { kind: 'fn', f: d.pdf, role: 'q-a', width: 2.5, samples: 400 }, { kind: 'vline', x: mean(xs), role: 'error', label: 'sample mean' }];
    const readouts: Readout[] = [
      { label: 'n', value: `${n}`, role: 'muted' },
      { label: 'sample mean', value: fmt(mean(xs), 4), role: 'error' },
      { label: 'exact mean', value: fmt(d.mu, 4), role: 'done' },
      { label: 'sample variance', value: fmt(variance(xs), 4), role: 'q-x' },
      { label: 'exact variance', value: fmt(d.v, 4), role: 'done' },
    ];
    return { scene: scene([d.lo, d.hi], [0, d.ymax], items, `Histogram of ${n} samples with the exact density.`, { xLabel: 'x', yLabel: 'density' }), readouts };
  },
  tryThis: [
    'Start at 10 samples and slide up to 30 000: the histogram settles onto the density.',
    'Change the seed at n = 30: the sample mean jumps around. At n = 30 000 it barely moves.',
    'The triangle uses X = √U. Why does that give f(x) = 2x? (Hint: P(√U ≤ x) = P(U ≤ x²).)',
  ],
};

// ------------------------------------------------------------------ topic

const hookU = rng(3);
const hookWaits = Array.from({ length: 3000 }, () => -Math.log(1 - hookU()) * 4);

const topic: Topic = {
  id: 'ps-rv',
  course: 'prob',
  number: '4.2',
  title: 'Random variables and distributions',
  blurb: 'Expectation and variance.',
  icon: 'X',
  prereqs: ['ps-basics', 'calc-integral'],
  glossary: [
    { id: 'random-variable', term: 'Random variable', def: 'A number determined by a random outcome, such as the sum of two dice or a waiting time. Written with a capital letter, X.' },
    { id: 'pmf', term: 'Probability mass function (pmf)', def: 'For a discrete X, {{p(k)=P(X=k)|p of k equals P of X equals k}}; the values add to 1.' },
    { id: 'pdf', term: 'Probability density function (pdf)', def: 'For a continuous X, a function f ≥ 0 with total area 1 such that {{P(a\\le X\\le b)=\\int_a^bf|P of X between a and b equals the integral of f}}. Not a probability itself: it can exceed 1.' },
    { id: 'cdf', term: 'Cumulative distribution function (CDF)', def: '{{F(x)=P(X\\le x)|F of x equals P of X at most x}}. Rises from 0 to 1; for a continuous X, F′ = f.' },
    { id: 'expectation', term: 'Expectation (mean)', def: '{{\\mathbb E[X]=\\sum k\\,p(k)|E of X equals the sum of k p of k}} or {{\\int x f(x)\\,dx|the integral of x f of x}}: the probability-weighted average, the balance point.' },
    { id: 'variance', term: 'Variance', def: '{{\\operatorname{Var}X=\\mathbb E[(X-\\mu)^2]=\\mathbb E[X^2]-\\mu^2|the variance is E of X minus mu squared, also E of X squared minus mu squared}}: the expected squared distance from the mean.' },
    { id: 'standard-deviation', term: 'Standard deviation σ', def: 'The square root of the variance, in the same units as X: the typical size of deviations from the mean.' },
    { id: 'linearity-of-expectation', term: 'Linearity of expectation', def: '{{\\mathbb E[aX+bY+c]=a\\mathbb E[X]+b\\mathbb E[Y]+c|E of a X plus b Y plus c equals a E X plus b E Y plus c}}, always, even for dependent X and Y.' },
    { id: 'lotus', term: 'Expectation of a function', def: '{{\\mathbb E[g(X)]=\\sum g(k)p(k)|E of g of X equals the sum of g of k p of k}} or {{\\int g(x)f(x)\\,dx|the integral of g f}}. In general {{\\mathbb E[g(X)]\\ne g(\\mathbb E X)|E of g of X is not g of E X}}.' },
    { id: 'quantile', term: 'Quantile', def: 'The value {{x_p|x p}} with {{F(x_p)=p|F of x p equals p}}; the median is the 0.5 quantile.' },
    { id: 'inverse-transform-sampling', term: 'Inverse transform sampling', def: 'If U is uniform on (0, 1), then {{F^{-1}(U)|F inverse of U}} has CDF F. Turns uniform random numbers into any distribution.' },
  ],
  formulas: [
    { name: 'CDF', tex: R`F(x)=P(X\le x)`, say: 'F of x equals P of X at most x' },
    { name: 'Interval probability', tex: R`P(a<X\le b)=F(b)-F(a)=\int_a^bf(x)\,dx`, say: 'P of X between a and b equals F of b minus F of a, the integral of f from a to b' },
    { name: 'Mean', tex: R`\mu=\mathbb E[X]=\sum_kk\,p(k)\ \text{ or }\ \int x\,f(x)\,dx`, say: 'mu equals E of X, the sum of k p of k or the integral of x f of x' },
    { name: 'Variance', tex: R`\operatorname{Var}X=\mathbb E[X^2]-\mu^2`, say: 'the variance equals E of X squared minus mu squared' },
    { name: 'Linear change', tex: R`\mathbb E[aX+b]=a\mu+b,\quad\operatorname{Var}(aX+b)=a^2\operatorname{Var}X`, say: 'E of a X plus b equals a mu plus b; the variance of a X plus b equals a squared times the variance of X' },
    { name: 'Standardise', tex: R`Z=\frac{X-\mu}{\sigma}`, say: 'Z equals X minus mu over sigma' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Buses arrive at random, on average every 4 minutes. You turn up at a random time. How long do you expect to wait, and how much does that vary?',
      scene: scene([0, 20], [0, 0.27], [...histItems(hookWaits, 0, 20, 40, 'q-x'), { kind: 'fn', f: (x) => Math.exp(-x / 4) / 4, role: 'q-a', width: 2.5 }, { kind: 'vline', x: 4, role: 'error', label: 'mean 4 min' }], 'Histogram of 3000 simulated waiting times, highest near 0 with a long tail to the right, and the smooth exponential density.', { xLabel: 'waiting time (min)', yLabel: 'density' }),
      teaser: R`The wait is a random variable: its value is uncertain, but its distribution is known. Most waits are short, a few are long (the histogram of 3000 simulated waits). The mean is 4 minutes and the standard deviation is also 4 minutes. A distribution, its mean and its spread: this topic’s three ideas.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: describing a random quantity',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Events (4.1) are yes-or-no; most quantities in science are numbers. A random variable attaches a number to each outcome. Continuous distributions need integrals (1.5). The standard distributions follow in 4.3, several variables at once in 4.4.' },
          ],
        },
        {
          id: 'discrete',
          title: 'Discrete random variables',
          blocks: [
            { type: 'p', text: R`A [[random-variable|random variable]] X takes values by chance. If the values can be listed (0, 1, 2, …), X is discrete and is described by its [[pmf]] {{p(k)=P(X=k)|p of k equals P of X equals k}}: bars that add to 1. The sum of two dice has bars rising from 2 to 7 and falling to 12.` },
          ],
        },
        {
          id: 'continuous',
          title: 'Continuous random variables',
          blocks: [
            { type: 'p', text: R`A measurement or a waiting time can take any real value, so each single value has probability 0. Such X has a [[pdf|density]] f: probability is area, {{P(a\le X\le b)=\int_a^bf|P of X between a and b equals the integral of f from a to b}}. A density is probability per unit length, so it can be larger than 1 (a narrow spike) as long as the total area is 1.` },
          ],
        },
        {
          id: 'cdf',
          title: 'The CDF and quantiles',
          blocks: [
            { type: 'p', text: R`Both kinds have a [[cdf|CDF]] {{F(x)=P(X\le x)|F of x equals P of X at most x}}: a staircase for discrete X, a smooth rise for continuous X (with {{F'=f|F prime equals f}}). Interval probabilities are differences {{F(b)-F(a)|F of b minus F of a}}.` },
            { type: 'p', text: R`Reading the CDF backwards gives [[quantile|quantiles]]: the median solves {{F(m)=0.5|F of m equals 0.5}}, the 95th percentile solves {{F(x)=0.95|F of x equals 0.95}}. Quantiles are how you state “95% of waits are under 12 minutes”.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a pmf and its staircase CDF, a density where probability is area, and the mean as a balance point with the standard deviation as spread.', anims: [pmfCdfAnim(), pdfAnim(), balanceAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-pdf', prompt: 'A density f(x) equals 3 at some point. Is that a problem?', answer: { kind: 'mc', options: ['Yes, probabilities cannot exceed 1', 'No, densities can exceed 1; only total area must be 1', 'Only for discrete variables', 'Only if f is continuous'], correct: 1 }, explain: 'Density is probability per unit length.' },
        { id: 'rc-cdf', prompt: 'F(5) = 0.8 and F(2) = 0.3. What is P(2 < X ≤ 5)?', answer: { kind: 'mc', options: ['0.5', '1.1', '0.24', '0.8'], correct: 0 }, explain: 'F(5) − F(2).' },
        { id: 'rc-spread', prompt: 'Two distributions have the same mean. Must they have the same variance?', answer: { kind: 'mc', options: ['Yes', 'No'], correct: 1 }, explain: 'The second balance animation: same mean, wider spread.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: expectation and variance',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'mean',
          title: 'Expectation',
          blocks: [
            { type: 'p', text: R`The [[expectation]] {{\mathbb E[X]=\sum k\,p(k)|E of X equals the sum of k p of k}} (or {{\int xf(x)\,dx|the integral of x f of x}}) is the long-run average of many draws and the balance point of the distribution. One die: {{(1+\dots+6)/6=3.5|1 through 6 over 6, which is 3.5}}, a value the die never shows.` },
            { type: 'p', text: R`[[linearity-of-expectation|Linearity]]: {{\mathbb E[aX+bY+c]=a\mathbb E X+b\mathbb E Y+c|E of a X plus b Y plus c equals a E X plus b E Y plus c}}, with no independence needed. The expected sum of two dice is {{3.5+3.5=7|3.5 plus 3.5 equals 7}} immediately.` },
            { type: 'p', text: R`For a function, {{\mathbb E[g(X)]=\sum g(k)p(k)|E of g of X equals the sum of g of k p of k}} (see [[lotus|expectation of a function]]). In general {{\mathbb E[g(X)]\ne g(\mathbb E X)|E of g of X is not g of E of X}}; that is the trap in the predict step.` },
          ],
        },
        {
          id: 'var',
          title: 'Variance and standard deviation',
          blocks: [
            { type: 'p', text: R`The [[variance]] {{\operatorname{Var}X=\mathbb E[(X-\mu)^2]|the variance is the expected squared distance from mu}} measures spread. The shortcut {{\mathbb E[X^2]-\mu^2|E of X squared minus mu squared}} is easier by hand (but loses digits in floating point; 4.10 and 6.1). The [[standard-deviation|standard deviation]] {{\sigma=\sqrt{\operatorname{Var}X}|sigma equals root variance}} has the units of X.` },
            { type: 'p', text: R`Shifting does not change spread; scaling does: {{\operatorname{Var}(aX+b)=a^2\operatorname{Var}X|the variance of a X plus b equals a squared variance of X}}. So the standardised {{Z=(X-\mu)/\sigma|Z equals X minus mu over sigma}} has mean 0 and variance 1: it measures “how many standard deviations from the mean”.` },
          ],
        },
        {
          id: 'chebyshev',
          title: 'How far from the mean?',
          blocks: [
            { type: 'p', text: R`Chebyshev’s inequality holds for every distribution: {{P(\lvert X-\mu\rvert\ge k\sigma)\le1/k^2|P of being at least k sigma from mu is at most 1 over k squared}}. At least 75% of any distribution lies within 2σ of the mean. Specific distributions (like the normal, 95% within 2σ) do much better.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: sampleLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'X is uniform on [0, 2], so E[X] = 1. What is E[X²]?',
      answer: { kind: 'mc', options: ['1', '4/3', '2', '1/2'], correct: 1 },
      reveal: jensenReveal(),
      explain: R`{{\mathbb E[X^2]=\int_0^2x^2\cdot\tfrac12\,dx=\tfrac43|E of X squared equals the integral of x squared times one half from 0 to 2, which is 4 thirds}}. Squaring is convex, so the average of squares beats the square of the average; the gap is exactly the variance, {{\tfrac43-1=\tfrac13|4 thirds minus 1, one third}}.`,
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
          title: 'Sampling and estimating',
          blocks: [
            { type: 'p', text: R`[[inverse-transform-sampling|Inverse transform sampling]]: if U is uniform on (0, 1), {{X=F^{-1}(U)|X equals F inverse of U}} has CDF F. For the exponential, {{X=-\ln(1-U)/\lambda|X equals minus log of 1 minus U over lambda}}. Libraries use faster special methods, but the idea underlies them all.` },
            { type: 'p', text: R`From n samples, the sample mean {{\bar x=\frac1n\sum x_i|x bar equals the average of the x i}} estimates μ, and the sample variance {{s^2=\frac{1}{n-1}\sum(x_i-\bar x)^2|s squared equals the sum of squared deviations over n minus 1}} estimates σ² (the n − 1 removes a bias, 4.6). Both get better like {{1/\sqrt n|1 over root n}}.` },
            { type: 'p', text: R`For a known density, compute moments by numerical integration (scipy.integrate.quad, 6.6). Heavy tails need care: some distributions (Cauchy) have no mean at all, and sample averages never settle.` },
            { type: 'note', kind: 'compsci', text: 'Compute the variance with a two-pass or Welford algorithm, not E[X²] − μ²: when σ is tiny compared with μ the subtraction cancels catastrophically.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import stats\n\nX = stats.expon(scale=4)            # waiting time, mean 4 minutes\nprint(X.mean(), X.std())            # 4.0 4.0\nprint(X.cdf(2))                     # P(wait <= 2) = 0.393\nprint(X.ppf(0.95))                  # 95% of waits are under 11.98 minutes\n\nrng = np.random.default_rng(0)\nu = rng.random(100_000)\nx = -4 * np.log(1 - u)              # inverse transform sampling\nprint(x.mean(), x.std(ddof=1))      # close to 4 and 4", say: 'scipy stats exponential with scale 4: mean and standard deviation both 4, P of waiting at most 2 is 0.393, and the 95th percentile is 11.98 minutes. Then inverse transform sampling with NumPy gives a sample mean and standard deviation close to 4.' },
            { type: 'note', kind: 'python', text: 'scipy.stats objects share methods: .pdf/.pmf, .cdf, .ppf (the quantile, inverse CDF), .mean(), .std(), .rvs(size, random_state).' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Reading a density value as a probability.',
                'Assuming E[g(X)] = g(E[X]) for nonlinear g.',
                'Writing Var(aX + b) = a·Var(X) (it is a²) or adding standard deviations instead of variances.',
                'Dividing by n instead of n − 1 for the sample variance (or not knowing which numpy uses: ddof=0 by default).',
                'Reporting only a mean for a skewed or heavy-tailed quantity.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Uncertainty quantification describes uncertain model inputs as random variables and computes the mean and spread of the outputs (4.10).' },
            { type: 'p', text: 'Queueing and network models use waiting-time distributions to size servers and buffers.' },
            { type: 'p', text: 'Every Monte Carlo simulation starts from uniform random numbers turned into the needed distributions.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A random variable is a number decided by chance; pmf for discrete, pdf (area = probability) for continuous; the CDF for both.',
                'E[X] is the weighted average; it is linear. Var X = E[(X − μ)²] = E[X²] − μ²; σ = √Var.',
                'E[aX + b] = aμ + b and Var(aX + b) = a²Var X; standardise with Z = (X − μ)/σ.',
                'E[g(X)] ≠ g(E[X]) in general.',
                'Inverse transform sampling: F⁻¹(U) has CDF F.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the mean and variance of one roll of a fair die.`,
      lines: [
        { tex: R`\mu=\frac{1+2+3+4+5+6}{6}=\frac{21}{6}=3.5`, say: 'mu equals 21 over 6, which is 3.5', why: 'Each face has probability 1/6.' },
        { tex: R`\mathbb E[X^2]=\frac{1+4+9+16+25+36}{6}=\frac{91}{6}`, say: 'E of X squared equals 91 over 6', why: 'Average of the squares.' },
        { tex: R`\operatorname{Var}X=\frac{91}{6}-\frac{49}{4}=\frac{35}{12}\approx2.92`, say: 'the variance equals 91 over 6 minus 49 over 4, which is 35 over 12, about 2.92', why: 'The shortcut formula.' },
        { tex: R`\sigma\approx1.71`, say: 'sigma is about 1.71', why: 'A typical roll is about 1.7 away from 3.5.' },
      ],
      takeaway: 'Mean: weighted average. Variance: average of squares minus square of the average.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-mean',
          prompt: 'X takes values 0, 1, 2 with probabilities 0.2, 0.5, 0.3. Find E[X].',
          answer: { kind: 'numeric', value: 1.1, absTol: 1e-9 },
          hints: ['Sum of value × probability.', '0(0.2) + 1(0.5) + 2(0.3).', '0.5 + 0.6.'],
          solution: [{ tex: R`0+0.5+0.6=1.1`, say: '0 plus 0.5 plus 0.6 equals 1.1', why: 'The balance point.' }],
          solutionFinal: '1.1',
          truth: '0*Rational(2,10) + 1*Rational(5,10) + 2*Rational(3,10)',
        },
        {
          id: 'yt-var',
          prompt: 'For the same X, find Var X.',
          answer: { kind: 'numeric', value: 0.49, absTol: 1e-9 },
          hints: ['E[X²] = 0(0.2) + 1(0.5) + 4(0.3) = 1.7.', 'Subtract μ² = 1.21.', '1.7 − 1.21.'],
          solution: [{ tex: R`1.7-1.21=0.49`, say: '1.7 minus 1.21 equals 0.49', why: 'σ = 0.7.' }],
          solutionFinal: '0.49',
          truth: '(Rational(5,10) + 4*Rational(3,10)) - Rational(11,10)**2',
        },
        {
          id: 'yt-pdf',
          prompt: R`X has density {{f(x)=2x|f of x equals 2 x}} on {{[0,1]|0 to 1}}. Find E[X].`,
          answer: { kind: 'numeric', value: 2 / 3, relTol: 1e-6 },
          hints: [R`{{\int_0^1x\cdot2x\,dx|integral of x times 2 x}}.`, R`{{\int_0^12x^2dx|integral of 2 x squared}}.`, '2/3.'],
          solution: [{ tex: R`\int_0^12x^2\,dx=\tfrac23`, say: 'the integral of 2 x squared from 0 to 1 is 2 thirds', why: 'More weight near 1 pulls the mean above 1/2.' }],
          solutionFinal: '2/3',
          truth: 'integrate(x*2*x, (x, 0, 1))',
        },
        {
          id: 'yt-lin',
          prompt: 'E[X] = 4 and Var X = 2. Find Var(3X + 2).',
          answer: { kind: 'numeric', value: 18, absTol: 1e-9 },
          hints: ['The shift +2 does not change spread.', 'Scaling by 3 multiplies variance by 9.', '9 × 2.'],
          solution: [{ tex: R`3^2\cdot2=18`, say: '3 squared times 2 equals 18', why: 'And E[3X + 2] = 14.' }],
          solutionFinal: '18',
          truth: '3**2 * 2',
        },
        {
          id: 'yt-median',
          prompt: R`X is exponential with {{F(x)=1-e^{-x}|F of x equals 1 minus e to the minus x}}. Find the median.`,
          answer: { kind: 'numeric', value: Math.LN2, relTol: 1e-6 },
          hints: [R`Solve {{F(m)=0.5|F of m equals 0.5}}.`, R`{{e^{-m}=0.5|e to the minus m equals 0.5}}.`, 'm = ln 2.'],
          solution: [{ tex: R`m=\ln2\approx0.693`, say: 'm equals log 2, about 0.693', why: 'Below the mean 1: the long right tail pulls the mean up.' }],
          solutionFinal: 'log(2)',
          truth: 'log(2)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-moments',
        title: 'Mean and variance of a pmf',
        prompt: 'Write `moments(values, probs)` returning (mean, variance) of a discrete distribution. Raise ValueError if the probabilities do not sum to 1 (within 1e-9) or any is negative. Compute the variance as E[(X − μ)²].',
        starter: 'import numpy as np\n\ndef moments(values, probs):\n    v = np.asarray(values, float)\n    return v.mean(), v.var()\n',
        solution: 'import numpy as np\n\ndef moments(values, probs):\n    v = np.asarray(values, float)\n    p = np.asarray(probs, float)\n    if np.any(p < 0) or abs(p.sum() - 1) > 1e-9:\n        raise ValueError("not a probability distribution")\n    mu = float(np.sum(v * p))\n    return mu, float(np.sum((v - mu) ** 2 * p))\n',
        tests: [
          'def test_die():',
          '    m, v = moments(range(1, 7), [1 / 6] * 6)',
          '    assert abs(m - 3.5) < 1e-12 and abs(v - 35 / 12) < 1e-12',
          'def test_example():',
          '    m, v = moments([0, 1, 2], [0.2, 0.5, 0.3])',
          '    assert abs(m - 1.1) < 1e-12 and abs(v - 0.49) < 1e-12',
          'def test_bad():',
          '    try:',
          '        moments([0, 1], [0.5, 0.6])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Check the probabilities first.', 'μ = Σ v p.', 'Var = Σ (v − μ)² p.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to sample an exponential distribution with rate λ by inverse transform.',
      template: "import numpy as np\nlam = 0.5\nrng = np.random.default_rng(0)\nu = rng.random(200_000)\nx = -np.log(⟦a⟧) / ⟦b⟧\n",
      blanks: [
        { id: 'a', answers: ['1 - u', '1-u', 'u'], check: 'exact', width: 6, hint: 'F(x) = 1 − e^(−λx); solve F(x) = u.' },
        { id: 'b', answers: ['lam'], check: 'exact', width: 4, hint: 'The rate.' },
      ],
      tests: ['def test_moments():', '    assert abs(x.mean() - 2) < 0.03', '    assert abs(x.var() - 4) < 0.1', '    assert x.min() >= 0'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Operations', title: 'Service levels', text: 'Call centres plan staff from waiting-time quantiles, not just averages.' },
        { field: 'Finance', title: 'Risk', text: 'Value-at-risk is a quantile of the loss distribution.' },
        { field: 'Engineering', title: 'Tolerances', text: 'Part dimensions are random variables; their mean and σ set yield and fit.' },
        { field: 'Simulation', title: 'Random number generation', text: 'Inverse transforms and related tricks turn uniform bits into physics-ready samples.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-cdf',
          title: 'CDF from a pmf',
          difficulty: 'easy',
          prompt: 'Write `cdf_values(probs)` returning the list of cumulative sums F(k₀), F(k₁), … for probabilities listed in order of increasing value.',
          starter: 'def cdf_values(probs):\n    return list(probs)\n',
          solution: 'def cdf_values(probs):\n    out, s = [], 0.0\n    for p in probs:\n        s += p\n        out.append(s)\n    return out\n',
          tests: ['def test_dice():', '    p = [(6 - abs(k - 7)) / 36 for k in range(2, 13)]', '    F = cdf_values(p)', '    assert abs(F[2] - 6 / 36) < 1e-12 and abs(F[-1] - 1) < 1e-12'].join('\n'),
          hints: ['Running total.', 'Append after each addition.', 'The last value is 1.'],
        },
        {
          id: 'pb-quant',
          title: 'Exponential quantile',
          difficulty: 'easy',
          prompt: 'Write `exp_quantile(p, rate)` returning the p-quantile of an exponential distribution with the given rate.',
          starter: 'import math\n\ndef exp_quantile(p, rate):\n    return p / rate\n',
          solution: 'import math\n\ndef exp_quantile(p, rate):\n    return -math.log(1 - p) / rate\n',
          tests: ['import math', 'def test_median():', '    assert abs(exp_quantile(0.5, 1) - math.log(2)) < 1e-12', 'def test_bus():', '    assert abs(exp_quantile(0.95, 0.25) - 11.982929) < 1e-5'].join('\n'),
          hints: ['F(x) = 1 − e^(−λx).', 'Solve F(x) = p.', 'x = −ln(1 − p)/λ.'],
        },
        {
          id: 'pb-numeric',
          title: 'Moments of a density',
          difficulty: 'medium',
          prompt: 'Write `density_moments(f, a, b)` using scipy.integrate.quad to return (mean, variance) of a density f on [a, b]. Raise ValueError if the total area differs from 1 by more than 1e-6.',
          starter: 'def density_moments(f, a, b):\n    return (a + b) / 2, 0.0\n',
          solution: 'from scipy.integrate import quad\n\ndef density_moments(f, a, b):\n    area = quad(f, a, b)[0]\n    if abs(area - 1) > 1e-6:\n        raise ValueError("not a density")\n    mu = quad(lambda x: x * f(x), a, b)[0]\n    var = quad(lambda x: (x - mu) ** 2 * f(x), a, b)[0]\n    return mu, var\n',
          tests: ['import math', 'def test_triangle():', '    m, v = density_moments(lambda x: 2 * x, 0, 1)', '    assert abs(m - 2 / 3) < 1e-9 and abs(v - 1 / 18) < 1e-9', 'def test_exp():', '    m, v = density_moments(lambda x: math.exp(-x), 0, 50)', '    assert abs(m - 1) < 1e-6 and abs(v - 1) < 1e-6', 'def test_bad():', '    try:', '        density_moments(lambda x: 1.0, 0, 2)', '    except ValueError:', '        return', '    assert False'].join('\n'),
          hints: ['quad(f, a, b) returns (value, error).', 'Mean: integrate x f(x).', 'Variance: integrate (x − μ)² f(x).'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Random variables”: Discrete random variables, Expected value, Variance and standard deviation of a discrete random variable, Continuous random variables', why: 'Graded practice on pmfs, densities and moments.' },
        { source: 'Harvard Stat 110 (free online)', item: 'Strategic Practice and Homework 3–5 (random variables, expectation, indicator variables, continuous distributions)', why: 'Problems with full solutions, including linearity tricks.' },
        { source: 'Blitzstein & Hwang, “Introduction to Probability” (free PDF)', item: 'Chapters 3–5 exercises (random variables, expectation, continuous random variables)', why: 'Graded problems from basic to challenging.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a random variable, how do pmfs, pdfs and CDFs describe it, and what do the mean and variance measure? Use the words "density", "expectation" and "spread".',
      quiz: [
        { id: 'qz-lin', prompt: 'E[X + Y] = E[X] + E[Y] holds…', answer: { kind: 'mc', options: ['Only if X and Y are independent', 'Always', 'Only for normal variables', 'Never'], correct: 1 }, explain: 'Linearity of expectation needs no independence.' },
        { id: 'qz-sd', prompt: 'If X is measured in metres, the standard deviation is in…', answer: { kind: 'mc', options: ['m²', 'm', 'dimensionless', '1/m'], correct: 1 }, explain: 'σ = √Var; the variance is in m².' },
        { id: 'qz-it', prompt: 'If U is uniform on (0, 1), F⁻¹(U) has…', answer: { kind: 'mc', options: ['CDF F', 'Density F', 'Uniform distribution', 'Mean F(0.5)'], correct: 0 }, explain: 'Inverse transform sampling.' },
      ],
    },
  ],
};

export default topic;
