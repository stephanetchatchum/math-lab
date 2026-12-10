/**
 * Probability and statistics 4.5 — Law of large numbers and the CLT.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { binomPmf, histItems, mean, normPdf, normalSampler, rng, sd } from '../../prob';

const R = String.raw;

const DIE_SD = Math.sqrt(35 / 12);

// ------------------------------------------------------------------ animations

function llnAnim(): AnimationDef {
  const N = 10000;
  const paths = [1, 2, 3].map((seed) => {
    const u = rng(100 + seed);
    let s = 0;
    const pts: Pt[] = [];
    for (let i = 1; i <= N; i++) {
      s += 1 + Math.floor(6 * u());
      if (i < 50 || i % 10 === 0) pts.push([Math.log10(i), s / i]);
    }
    return pts;
  });
  const funnel = (sign: number): Pt[] => range(0, 4, 81).map((lx) => [lx, 3.5 + (sign * 2 * DIE_SD) / Math.sqrt(10 ** lx)]);
  const ns = [10, 100, 1000, 10000];
  const roles = ['q-x', 'q-a', 'error'] as const;
  return anim(
    'lln',
    'Averages settle down',
    ns.map((n) =>
      frame(
        scene([0, 4], [1, 6], [
          { kind: 'hline', y: 3.5, role: 'done', dash: true, label: '3.5' },
          { kind: 'polyline', points: funnel(1), role: 'muted', dash: true },
          { kind: 'polyline', points: funnel(-1), role: 'muted', dash: true },
          ...paths.map((p, i) => ({ kind: 'polyline' as const, points: p.filter((q) => q[0] <= Math.log10(n) + 1e-9), role: roles[i], width: 2 })),
        ], `Running averages of three sequences of die rolls up to ${n} rolls.`, { xLabel: 'number of rolls', yLabel: 'running average', logTicks: { x: true } }),
        n === 10
          ? 'Three people each roll a die over and over and track their running average. After 10 rolls they disagree a lot.'
          : n === 10000
            ? `After 10 000 rolls all three averages are within ${fmt(Math.max(...paths.map((p) => Math.abs(p[p.length - 1][1] - 3.5))), 2)} of 3.5. The dashed funnel is 3.5 plus or minus 2 sigma over root n: the error shrinks like 1 over root n.`
            : `After ${n} rolls: closer to 3.5, the mean of one roll. This is the law of large numbers.`,
        n === 10 ? { tex: R`\bar X_n=\frac1n\sum_{i=1}^nX_i\ \longrightarrow\ \mu`, say: 'the average X bar n tends to mu' } : undefined,
      ),
    ),
  );
}

function cltAnim(): AnimationDef {
  const ns = [1, 2, 5, 30];
  const reps = 6000;
  return anim(
    'clt',
    'Averages turn normal',
    ns.map((n) => {
      const u = rng(200 + n);
      const means = Array.from({ length: reps }, () => { let s = 0; for (let i = 0; i < n; i++) s += -Math.log(1 - u()); return s / n; });
      const se = 1 / Math.sqrt(n);
      return frame(
        scene([0, 4], [0, n === 30 ? 2.4 : 1.4], [...histItems(means, 0, 4, 48, 'q-x'), ...(n > 1 ? [{ kind: 'fn' as const, f: (x: number) => normPdf(x, 1, se), role: 'q-a' as const, width: 2.5 }] : [{ kind: 'fn' as const, f: (x: number) => (x < 0 ? 0 : Math.exp(-x)), role: 'muted' as const, width: 2, dash: true }])], `Histogram of ${reps} averages of ${n} exponential values.`, { xLabel: `average of ${n}`, yLabel: 'density' }),
        n === 1
          ? 'Exponential waiting times with mean 1: very skewed, nothing like a bell. Each bar shows many single draws.'
          : n === 30
            ? `Averages of 30: a symmetric bell centred on 1 with sd 1 over root 30, about ${fmt(se, 2)}. The yellow normal curve fits. This is the central limit theorem.`
            : `Average ${n} independent draws, many times over. The histogram is already less skewed and narrower; the yellow curve is the normal with mean 1 and sd 1 over root ${n}.`,
        n === 1 ? { tex: R`\bar X_n\approx N\Big(\mu,\frac{\sigma^2}{n}\Big)`, say: 'X bar n is approximately normal with mean mu and variance sigma squared over n' } : undefined,
      );
    }),
  );
}

function galtonAnim(): AnimationDef {
  const rows = 12;
  const pegs: SceneItem[] = [];
  for (let r = 0; r < rows; r++) for (let j = 0; j <= r; j++) pegs.push({ kind: 'point', at: [j - r / 2, rows - r + 6] as Pt, role: 'muted', r: 2.5 });
  const u = rng(77);
  const path: Pt[] = [[0, rows + 7]];
  let pos = 0;
  for (let r = 0; r < rows; r++) { path.push([pos - 0, rows - r + 6]); pos += u() < 0.5 ? -0.5 : 0.5; }
  path.push([pos, 6], [pos, 0.5]);
  const sim = (balls: number) => { const v = rng(500); const c = new Array(rows + 1).fill(0); for (let b = 0; b < balls; b++) { let k = 0; for (let r = 0; r < rows; r++) if (v() < 0.5) k++; c[k]++; } return c; };
  const bars = (c: number[], H: number): SceneItem[] => { const tot = c.reduce((a, b) => a + b, 0); return c.map((n, k) => ({ kind: 'rect' as const, x: k - rows / 2 - 0.4, y: 0, w: 0.8, h: (n / tot) * H, role: 'q-x' as const, opacity: 0.7 })); };
  const H = 5 / binomPmf(6, 12, 0.5);
  const curve: SceneItem = { kind: 'fn', f: (x) => H * normPdf(x, 0, Math.sqrt(rows) / 2), role: 'q-a', width: 2.5 };
  return anim(
    'galton',
    'A Galton board',
    [
      frame(scene([-7.5, 7.5], [0, 20], [...pegs, { kind: 'polyline', points: path, role: 'error', width: 2.5 }, { kind: 'point', at: path[path.length - 1], role: 'error', r: 5 }], 'A triangle of pegs with one ball’s zig-zag path.', { axes: false, grid: false, size: [520, 440] }), 'A ball falls through 12 rows of pegs, bouncing left or right with equal chance at each. Its final position is a sum of 12 independent plus or minus one halves.'),
      frame(scene([-7.5, 7.5], [0, 20], [...pegs, ...bars(sim(100), H)], 'The pegs with a rough histogram of 100 landed balls.', { axes: false, grid: false, size: [520, 440] }), '100 balls: a rough heap, highest in the middle. Many paths lead to the centre, few to the edges.'),
      frame(scene([-7.5, 7.5], [0, 20], [...pegs, ...bars(sim(5000), H), curve], 'The pegs with a smooth histogram of 5000 balls and a normal curve.', { axes: false, grid: false, size: [520, 440] }), '5000 balls: the binomial heap matches the normal bell curve (yellow) with sd root 12 over 2. Sums of many small random pushes give the bell.'),
    ],
  );
}

function cauchyReveal(): AnimationDef {
  const u = rng(31);
  const N = 10000;
  const paths: Pt[][] = [[], []];
  let sc = 0, sn = 0;
  const z = normalSampler(rng(32));
  for (let i = 1; i <= N; i++) {
    sc += Math.tan(Math.PI * (u() - 0.5));
    sn += z();
    if (i < 50 || i % 10 === 0) { paths[0].push([Math.log10(i), Math.max(-6, Math.min(6, sc / i))]); paths[1].push([Math.log10(i), sn / i]); }
  }
  const ns = [100, 1000, 10000];
  return anim(
    'cauchy',
    'An average that never settles',
    ns.map((n) =>
      frame(
        scene([0, 4], [-6, 6], [
          { kind: 'hline', y: 0, role: 'muted', dash: true },
          { kind: 'polyline', points: paths[1].filter((p) => p[0] <= Math.log10(n) + 1e-9), role: 'q-x', width: 2 },
          { kind: 'polyline', points: paths[0].filter((p) => p[0] <= Math.log10(n) + 1e-9), role: 'error', width: 2 },
        ], `Running averages of normal and Cauchy samples up to ${n}.`, { xLabel: 'n', yLabel: 'running average', logTicks: { x: true } }),
        n === 10000
          ? 'After 10 000 draws the Cauchy average (red) is still lurching: a single huge value can move it arbitrarily far. The Cauchy distribution has no mean, so neither the law of large numbers nor the CLT applies.'
          : `Running averages of ${n} draws: standard normal (blue) and Cauchy (red), both symmetric about 0. The normal average settles; the Cauchy one jumps whenever an enormous value arrives.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const SOURCES: Record<string, { label: string; draw: (u: () => number) => number; mu: number; sigma: number }> = {
  die: { label: 'a die (1–6)', draw: (u) => 1 + Math.floor(6 * u()), mu: 3.5, sigma: DIE_SD },
  expo: { label: 'exponential (mean 1)', draw: (u) => -Math.log(1 - u()), mu: 1, sigma: 1 },
  coin: { label: 'coin (0 or 1), p = 0.1', draw: (u) => (u() < 0.1 ? 1 : 0), mu: 0.1, sigma: Math.sqrt(0.09) },
  unif: { label: 'uniform on [0, 1]', draw: (u) => u(), mu: 0.5, sigma: Math.sqrt(1 / 12) },
};

const cltLab: SandboxDef = {
  id: 'clt-lab',
  title: 'The CLT machine',
  intro: R`Pick a source distribution and a sample size n. The machine draws n values, averages them, and repeats 4000 times. The histogram shows the averages, standardised as {{z=(\bar x-\mu)/(\sigma/\sqrt n)|z equals x bar minus mu over sigma over root n}}; the yellow curve is the standard normal.`,
  choices: [{ id: 'src', label: 'Source', init: 'expo', options: Object.entries(SOURCES).map(([value, s]) => ({ value, label: s.label })) }],
  sliders: [
    { id: 'n', label: 'sample size n', min: 1, max: 100, step: 1, init: 5, role: 'q-x' },
    { id: 'seed', label: 'seed', min: 1, max: 30, step: 1, init: 1, role: 'muted' },
  ],
  render: (s) => {
    const src = SOURCES[s.choices.src];
    const n = Math.round(s.values.n);
    const u = rng(Math.round(s.values.seed) * 7919);
    const means = Array.from({ length: 4000 }, () => { let t = 0; for (let i = 0; i < n; i++) t += src.draw(u); return t / n; });
    const se = src.sigma / Math.sqrt(n);
    const zs = means.map((m) => (m - src.mu) / se);
    const within = zs.filter((z) => Math.abs(z) <= 1.96).length / zs.length;
    const items: SceneItem[] = [...histItems(zs, -4.5, 4.5, 45, 'q-x'), { kind: 'fn', f: (x) => normPdf(x), role: 'q-a', width: 2.5 }];
    const readouts: Readout[] = [
      { label: 'sd of averages', value: fmt(sd(means), 4), role: 'q-x' },
      { label: 'σ/√n', value: fmt(se, 4), role: 'done' },
      { label: 'share within ±1.96', value: fmt(within, 3), role: 'q-a' },
      { label: 'mean of averages', value: fmt(mean(means), 4), role: 'muted' },
    ];
    return { scene: scene([-4.5, 4.5], [0, 0.75], items, `Standardised averages of ${n} draws from ${src.label}.`, { xLabel: 'standardised average z', yLabel: 'density' }), readouts };
  },
  tryThis: [
    'Exponential with n = 1, 5, 30: the skew fades and the share within ±1.96 approaches 0.95.',
    'The rare coin (p = 0.1) needs a much larger n before the bell appears. Try n = 10 and n = 100.',
    'The uniform looks normal already at n = 3: symmetric sources converge fast.',
    'Check that the sd of the averages matches σ/√n for every n.',
  ],
};

// ------------------------------------------------------------------ topic

const hookMeans = (() => { const u = rng(9); return Array.from({ length: 5000 }, () => { let s = 0; for (let i = 0; i < 100; i++) s += 1 + Math.floor(6 * u()); return s; }); })();

const topic: Topic = {
  id: 'ps-clt',
  course: 'prob',
  number: '4.5',
  title: 'Law of large numbers and the CLT',
  blurb: 'Averages settle; sums turn normal — live.',
  icon: '⩫',
  prereqs: ['ps-joint'],
  glossary: [
    { id: 'iid', term: 'i.i.d.', def: 'Independent and identically distributed: repeated draws from the same distribution that do not influence each other.' },
    { id: 'sample-mean', term: 'Sample mean', def: '{{\\bar X_n=\\frac1n\\sum X_i|X bar n equals the average of the X i}}. For i.i.d. draws, mean μ and variance σ²/n.' },
    { id: 'law-of-large-numbers', term: 'Law of large numbers', def: 'The sample mean of i.i.d. draws with finite mean converges to μ as n grows.' },
    { id: 'standard-error', term: 'Standard error', def: 'The standard deviation of an estimate; for a sample mean {{\\sigma/\\sqrt n|sigma over root n}}. Halving it needs four times as much data.' },
    { id: 'central-limit-theorem', term: 'Central limit theorem (CLT)', def: 'For i.i.d. draws with finite variance, {{(\\bar X_n-\\mu)/(\\sigma/\\sqrt n)|the standardised sample mean}} tends to a standard normal, whatever the original distribution.' },
    { id: 'continuity-correction', term: 'Continuity correction', def: 'When approximating a discrete count by a normal, use P(X ≤ k) ≈ Φ((k + ½ − μ)/σ): the bar for k covers k ± ½.' },
    { id: 'cauchy-dist', term: 'Cauchy distribution', def: 'A heavy-tailed, symmetric distribution with no mean or variance; its sample averages never settle. The standard counterexample to the LLN and CLT.' },
  ],
  formulas: [
    { name: 'Mean and variance of the average', tex: R`\mathbb E[\bar X_n]=\mu,\quad\operatorname{Var}(\bar X_n)=\frac{\sigma^2}n`, say: 'E of X bar n equals mu, and its variance equals sigma squared over n' },
    { name: 'Standard error', tex: R`\operatorname{SE}=\frac{\sigma}{\sqrt n}`, say: 'the standard error is sigma over root n' },
    { name: 'Sum of n', tex: R`S_n=\sum X_i:\ \ \mathbb E=n\mu,\ \ \operatorname{sd}=\sigma\sqrt n`, say: 'the sum has mean n mu and standard deviation sigma root n' },
    { name: 'CLT', tex: R`\frac{\bar X_n-\mu}{\sigma/\sqrt n}\ \xrightarrow{d}\ N(0,1)`, say: 'X bar n minus mu, over sigma over root n, tends in distribution to the standard normal' },
    { name: 'Normal approximation to the binomial', tex: R`P(X\le k)\approx\Phi\Big(\frac{k+\frac12-np}{\sqrt{np(1-p)}}\Big)`, say: 'P of X at most k is about Phi of k plus one half minus n p, over root n p times 1 minus p' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Roll 100 dice and add them. A single die is flat: every face equally likely. What does the distribution of the total look like?',
      scene: scene([270, 430], [0, 0.026], [...histItems(hookMeans, 270, 430, 40, 'q-x'), { kind: 'fn', f: (x) => normPdf(x, 350, 10 * DIE_SD), role: 'q-a', width: 2.5 }], 'Histogram of 5000 totals of 100 dice: a bell centred at 350.', { xLabel: 'total of 100 dice', yLabel: 'density' }),
      teaser: R`A bell curve, centred on 350 with standard deviation about 17. Adding many independent pieces always produces this shape, whatever the pieces look like: that is the central limit theorem. It is why errors are normal, why averages are reliable, and why polls of 1000 people work.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the law of large numbers',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This topic explains why averaging works and why the normal distribution (4.3) is everywhere. It uses means and variances of sums (4.2, 4.4). Confidence intervals (4.6), tests (4.7) and Monte Carlo error bars (6.15) all rest on it.' },
          ],
        },
        {
          id: 'mean',
          title: 'The sample mean',
          blocks: [
            { type: 'p', text: R`Take n [[iid|i.i.d.]] draws {{X_1,\dots,X_n|X 1 to X n}} with mean μ and variance σ². Their [[sample-mean|average]] {{\bar X_n|X bar n}} has {{\mathbb E\bar X_n=\mu|E of X bar n equals mu}} (linearity) and {{\operatorname{Var}\bar X_n=\sigma^2/n|variance sigma squared over n}} (independent variances add, then divide by n²).` },
            { type: 'p', text: R`So the [[standard-error|standard error]] is {{\sigma/\sqrt n|sigma over root n}}. Four times the data halves the error; 100 times the data gives one more digit. This square-root law governs every measurement campaign and every simulation.` },
          ],
        },
        {
          id: 'lln',
          title: 'The law of large numbers',
          blocks: [
            { type: 'p', text: R`Since the variance of the average goes to 0, {{\bar X_n\to\mu|X bar n tends to mu}}: the [[law-of-large-numbers|law of large numbers]]. Chebyshev makes it quantitative: {{P(\lvert\bar X_n-\mu\rvert\ge\varepsilon)\le\sigma^2/(n\varepsilon^2)|the chance of missing by epsilon is at most sigma squared over n epsilon squared}}.` },
            { type: 'p', text: 'This is what makes probability a frequency (4.1), insurance companies profitable, and Monte Carlo integration (6.15) converge.' },
            { type: 'note', kind: 'pitfall', text: 'The gambler’s fallacy: after ten heads, tails is not “due”. The LLN works by swamping early luck with many later flips, not by correcting it.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: running averages settling down, averages of a skewed distribution turning normal, and a Galton board.', anims: [llnAnim(), cltAnim(), galtonAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-se', prompt: 'To cut the standard error of an average by a factor of 10 you need…', answer: { kind: 'mc', options: ['10 times the data', '100 times the data', '√10 times the data', '1000 times the data'], correct: 1 }, explain: 'SE ∝ 1/√n.' },
        { id: 'rc-gambler', prompt: 'A fair coin shows 8 heads in a row. The next flip is…', answer: { kind: 'mc', options: ['More likely tails', 'More likely heads', 'Still 50–50', 'Impossible to say'], correct: 2 }, explain: 'Independent flips have no memory.' },
        { id: 'rc-var', prompt: 'The variance of the average of n i.i.d. values with variance σ² is…', answer: { kind: 'mc', options: ['σ²', 'σ²/n', 'σ/√n', 'nσ²'], correct: 1 }, explain: 'Its standard deviation is σ/√n.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: the central limit theorem',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'clt',
          title: 'The theorem',
          blocks: [
            { type: 'p', text: R`The LLN says where the average goes; the [[central-limit-theorem|CLT]] says how it is spread on the way: {{\frac{\bar X_n-\mu}{\sigma/\sqrt n}\to N(0,1)|the standardised average tends to the standard normal}} for any distribution with finite variance. Equivalently the sum {{S_n|S n}} is approximately {{N(n\mu,n\sigma^2)|normal with mean n mu, variance n sigma squared}}.` },
            { type: 'p', text: 'How large n must be depends on the source: symmetric distributions converge in a handful of terms, skewed or rare-event ones need many more (try the sandbox). A common rule of thumb, n ≥ 30, is only a rough guide.' },
          ],
        },
        {
          id: 'why',
          title: 'Why the normal appears in nature',
          blocks: [
            { type: 'p', text: 'Measurement errors combine many small disturbances (vibration, temperature, electronics); heights combine many genes and influences; a Galton board combines many bounces. Sums of many small independent effects are normal, which is why least squares (4.8) and ±2σ error bars work so often.' },
            { type: 'p', text: 'Products of many effects are log-normal instead (take logs, and the product becomes a sum).' },
          ],
        },
        {
          id: 'binom',
          title: 'Normal approximation to counts',
          blocks: [
            { type: 'p', text: R`A binomial count is a sum of n Bernoullis, so for large n it is about {{N(np,np(1-p))|normal with mean n p and variance n p times 1 minus p}}. Use the [[continuity-correction|continuity correction]]: {{P(X\le k)\approx\Phi\big((k+\tfrac12-np)/\sqrt{np(1-p)}\big)|P of X at most k is about Phi of k plus one half minus n p over root n p q}}. A Poisson with large λ is likewise about {{N(\lambda,\lambda)|normal with mean and variance lambda}}.` },
          ],
        },
        {
          id: 'fail',
          title: 'When it fails',
          blocks: [
            { type: 'p', text: R`The CLT needs finite variance and not-too-strong dependence. Heavy-tailed data (the [[cauchy-dist|Cauchy]] distribution, some financial returns, earthquake sizes) can have averages dominated by single extreme values. Strongly correlated data (time series) behave as if there were fewer independent samples than n.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: cltLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'The Cauchy distribution is symmetric about 0. You average n Cauchy draws. As n grows, the average…',
      answer: { kind: 'mc', options: ['Settles at 0', 'Settles at some other value', 'Never settles: it keeps jumping', 'Grows without bound'], correct: 2 },
      reveal: cauchyReveal(),
      explain: R`The Cauchy tails are so heavy that it has no mean: {{\int\lvert x\rvert f(x)\,dx=\infty|the integral of absolute x times f diverges}}. Remarkably, the average of n Cauchy draws is again standard Cauchy, exactly as spread out as one draw. Averaging does not help at all.`,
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
          title: 'Error bars for simulations',
          blocks: [
            { type: 'p', text: R`Any quantity estimated by averaging N random samples (Monte Carlo) has error about {{s/\sqrt N|s over root N}}, with s the sample standard deviation. Report {{\bar x\pm2s/\sqrt N|x bar plus or minus 2 s over root N}} as an approximate 95% range (by the CLT).` },
            { type: 'p', text: R`The {{1/\sqrt N|1 over root N}} rate does not depend on dimension. That is why Monte Carlo wins for high-dimensional integrals (6.15), where grid methods need {{h^{-d}|h to the minus d}} points, but loses badly in one dimension against quadrature (6.6).` },
            { type: 'p', text: 'Correlated samples (from MCMC, 4.9, or a time series) carry less information: estimate the error with batch means or an effective sample size, not s/√N.' },
            { type: 'note', kind: 'compsci', text: 'Variance reduction (antithetic samples, control variates, importance sampling) shrinks s, not the 1/√N rate, and can save orders of magnitude of computer time.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nrng = np.random.default_rng(0)\n# Monte Carlo estimate of pi with an error bar\nN = 1_000_000\nx, y = rng.random(N), rng.random(N)\ninside = 4.0 * (x * x + y * y <= 1)     # 4 or 0, mean pi\nest = inside.mean()\nse = inside.std(ddof=1) / np.sqrt(N)\nprint(est, '+/-', 2 * se)                 # 3.141 +/- 0.0033\n\n# CLT check: 10 000 averages of 30 exponentials\nm = rng.exponential(1.0, size=(10_000, 30)).mean(axis=1)\nprint(m.std(), 1 / np.sqrt(30))           # both about 0.183", say: 'Estimate pi by throwing a million random points in the unit square: four times the fraction inside the quarter circle. The standard error is the sample standard deviation over root N, giving about 3.141 plus or minus 0.0033. Then a CLT check: the standard deviation of 10 thousand averages of 30 exponentials is about 0.183, matching 1 over root 30.' },
            { type: 'note', kind: 'python', text: 'Draw a whole (reps, n) array at once and average along axis=1: far faster than Python loops.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Thinking the CLT makes the data normal (it is about averages and sums, not individual values).',
                'Using σ/√n for correlated samples.',
                'Assuming n = 30 is always enough (skewed or rare-event data need more).',
                'Expecting the LLN to “balance out” past luck (gambler’s fallacy).',
                'Applying averages to heavy-tailed data without checking for infinite variance.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Every Monte Carlo result (particle transport, finance, Bayesian computation) is quoted with a CLT-based error bar.' },
            { type: 'p', text: 'Signal averaging: repeating a noisy measurement N times improves the signal-to-noise ratio by √N.' },
            { type: 'p', text: 'Statistical mechanics: macroscopic quantities are averages over ~10²³ particles, so their relative fluctuations are about 10⁻¹².' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'The average of n i.i.d. values has mean μ and standard error σ/√n.',
                'LLN: averages converge to μ. CLT: they are approximately N(μ, σ²/n), whatever the source.',
                'Sums of many small independent effects are normal; that is why errors are.',
                'Normal approximations to binomial and Poisson counts, with a continuity correction.',
                'Monte Carlo error ∝ 1/√N, independent of dimension; fails for infinite variance or strong correlation.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`You roll 100 fair dice. Approximate the probability that the total is at least 370.`,
      lines: [
        { tex: R`\mu=3.5,\ \sigma^2=\tfrac{35}{12}\ \Rightarrow\ \mathbb E S=350,\ \operatorname{sd}S=\sqrt{100\cdot\tfrac{35}{12}}\approx17.08`, say: 'one die has mean 3.5 and variance 35 over 12, so the total has mean 350 and sd about 17.08', why: 'Means and variances of independent sums add.' },
        { tex: R`P(S\ge370)\approx P\Big(Z\ge\frac{369.5-350}{17.08}\Big)=P(Z\ge1.14)`, say: 'P of S at least 370 is about P of Z at least 369.5 minus 350 over 17.08, which is 1.14', why: 'CLT with a continuity correction (the total is an integer).' },
        { tex: R`\approx1-\Phi(1.14)\approx0.127`, say: 'about 1 minus Phi of 1.14, which is 0.127', why: 'Roughly a 1 in 8 chance.' },
      ],
      takeaway: 'Find the mean and sd of the sum, standardise (with a half-unit correction for counts), and use Φ.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-se',
          prompt: 'Measurements have σ = 10. What is the standard error of the mean of 25 measurements?',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['SE = σ/√n.', '√25 = 5.', '10/5.'],
          solution: [{ tex: R`10/\sqrt{25}=2`, say: '10 over 5 equals 2', why: 'Five times better than one measurement.' }],
          solutionFinal: '2',
          truth: '10/sqrt(25)',
        },
        {
          id: 'yt-factor',
          prompt: 'By what factor must n grow to halve the standard error?',
          answer: { kind: 'numeric', value: 4, absTol: 1e-9 },
          hints: ['SE ∝ 1/√n.', 'Halving needs √n to double.', 'n quadruples.'],
          solution: [{ tex: R`\frac{1}{\sqrt{4n}}=\frac12\cdot\frac1{\sqrt n}`, say: '1 over root 4 n is half of 1 over root n', why: 'The square-root law.' }],
          solutionFinal: '4',
          truth: '2**2',
        },
        {
          id: 'yt-sum-mean',
          prompt: 'What is the expected total of 100 fair dice?',
          answer: { kind: 'numeric', value: 350, absTol: 1e-9 },
          hints: ['Linearity.', '100 × 3.5.', '350.'],
          solution: [{ tex: R`100\times3.5=350`, say: '100 times 3.5 equals 350', why: 'Means add.' }],
          solutionFinal: '350',
          truth: '100*Rational(7,2)',
        },
        {
          id: 'yt-sum-sd',
          prompt: 'What is the standard deviation of the total of 100 fair dice? (One die has variance 35/12.)',
          answer: { kind: 'numeric', value: Math.sqrt(100 * 35 / 12), relTol: 1e-3 },
          hints: ['Variances add: 100 × 35/12.', 'That is about 291.7.', 'Take the square root.'],
          solution: [{ tex: R`\sqrt{100\cdot35/12}\approx17.08`, say: 'root of 100 times 35 over 12, about 17.08', why: 'sd grows like √n, so relative spread shrinks.' }],
          solutionFinal: '17.08',
          truth: 'sqrt(100*Rational(35,12))',
        },
        {
          id: 'yt-tail',
          prompt: 'A population has mean 50 and sd 12. For the mean of a sample of 36, approximate P(mean > 54).',
          answer: { kind: 'numeric', value: 0.02275, absTol: 5e-4 },
          hints: ['SE = 12/6 = 2.', 'z = (54 − 50)/2 = 2.', '1 − Φ(2).'],
          solution: [{ tex: R`1-\Phi(2)\approx0.023`, say: '1 minus Phi of 2, about 0.023', why: 'A sample mean 4 above μ is unusual even though single values often are.' }],
          solutionFinal: '0.02275',
          truth: 'Rational(1,2) - erf(2/sqrt(2))/2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-se',
        title: 'Mean with an error bar',
        prompt: 'Write `mean_se(x)` returning (mean, standard error) of a sample, with the standard error s/√n using the n − 1 sample standard deviation.',
        starter: 'import numpy as np\n\ndef mean_se(x):\n    x = np.asarray(x, float)\n    return x.mean(), x.std()\n',
        solution: 'import numpy as np\n\ndef mean_se(x):\n    x = np.asarray(x, float)\n    return float(x.mean()), float(x.std(ddof=1) / np.sqrt(len(x)))\n',
        tests: ['import numpy as np', 'def test_small():', '    m, se = mean_se([1, 2, 3, 4])', '    assert m == 2.5 and abs(se - np.sqrt(5 / 3) / 2) < 1e-12', 'def test_scaling():', '    rng = np.random.default_rng(0)', '    _, a = mean_se(rng.standard_normal(10_000))', '    _, b = mean_se(rng.standard_normal(40_000))', '    assert 1.8 < a / b < 2.2'].join('\n'),
        hints: ['x.std(ddof=1) is the n − 1 version.', 'Divide by √n.', 'Return floats.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to estimate ∫₀¹ e^(−x²) dx by Monte Carlo with an error bar.',
      template: "import numpy as np\nrng = np.random.default_rng(2)\nN = 200_000\nfx = np.exp(-rng.random(N)**2)\nest = fx.⟦m⟧()\nse = fx.std(ddof=1) / np.⟦r⟧(N)\n",
      blanks: [
        { id: 'm', answers: ['mean'], check: 'exact', width: 5, hint: 'The integral over [0, 1] is the average of f(U).' },
        { id: 'r', answers: ['sqrt'], check: 'exact', width: 5, hint: 'Standard error: s over root N.' },
      ],
      tests: ['def test_estimate():', '    exact = 0.7468241328124271', '    assert abs(est - exact) < 4 * se', '    assert 2e-4 < se < 1e-3'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Polling', title: 'Margins of error', text: 'A poll of 1000 has a margin of about ±3%: 2 × √(0.25/1000).' },
        { field: 'Physics', title: 'Signal averaging', text: 'Averaging N sweeps of a noisy spectrum improves signal-to-noise by √N.' },
        { field: 'Insurance', title: 'Pooling risk', text: 'Total claims over many policies are predictable even though each one is not.' },
        { field: 'Simulation', title: 'Monte Carlo error bars', text: 'Every simulated average is reported as mean ± 2 standard errors.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-n',
          title: 'How many samples?',
          difficulty: 'easy',
          prompt: 'Write `samples_needed(sigma, target_se)` returning the smallest integer n with σ/√n ≤ target_se.',
          starter: 'def samples_needed(sigma, target_se):\n    return int(sigma / target_se)\n',
          solution: 'import math\n\ndef samples_needed(sigma, target_se):\n    n = math.ceil((sigma / target_se) ** 2 - 1e-9)\n    return max(n, 1)\n',
          tests: ['def test_values():', '    assert samples_needed(10, 2) == 25', '    assert samples_needed(10, 1) == 100', '    assert samples_needed(1, 0.3) == 12'].join('\n'),
          hints: ['Solve σ/√n = target for n.', 'n = (σ/target)².', 'Round up.'],
        },
        {
          id: 'pb-binapprox',
          title: 'Normal approximation to a binomial',
          difficulty: 'easy',
          prompt: 'Write `binom_cdf_normal(k, n, p)` approximating P(X ≤ k) for X ~ Binomial(n, p) with the normal approximation and continuity correction.',
          starter: 'import math\n\ndef binom_cdf_normal(k, n, p):\n    return k / n\n',
          solution: 'import math\n\ndef binom_cdf_normal(k, n, p):\n    mu = n * p\n    s = math.sqrt(n * p * (1 - p))\n    z = (k + 0.5 - mu) / s\n    return 0.5 * (1 + math.erf(z / math.sqrt(2)))\n',
          tests: ['from scipy import stats', 'def test_close():', '    for k in (40, 50, 55):', '        assert abs(binom_cdf_normal(k, 100, 0.5) - stats.binom.cdf(k, 100, 0.5)) < 3e-3', 'def test_center():', '    assert abs(binom_cdf_normal(50, 100, 0.5) - 0.5398) < 1e-3'].join('\n'),
          hints: ['μ = np, σ = √(np(1 − p)).', 'Use k + ½.', 'Φ(z) via math.erf.'],
        },
        {
          id: 'pb-mc',
          title: 'Monte Carlo integration with error bar',
          difficulty: 'medium',
          prompt: 'Write `mc_integrate(f, a, b, N, seed=0)` estimating ∫ₐᵇ f by (b − a) times the average of f at N uniform points, returning (estimate, standard error). f takes a NumPy array.',
          starter: 'import numpy as np\n\ndef mc_integrate(f, a, b, N, seed=0):\n    x = np.linspace(a, b, N)\n    return float(np.mean(f(x))), 0.0\n',
          solution: 'import numpy as np\n\ndef mc_integrate(f, a, b, N, seed=0):\n    rng = np.random.default_rng(seed)\n    x = rng.uniform(a, b, N)\n    v = (b - a) * f(x)\n    return float(v.mean()), float(v.std(ddof=1) / np.sqrt(N))\n',
          tests: ['import numpy as np', 'def test_sin():', '    est, se = mc_integrate(np.sin, 0, np.pi, 100_000, seed=1)', '    assert abs(est - 2) < 4 * se and se < 0.01', 'def test_rate():', '    _, s1 = mc_integrate(np.exp, 0, 1, 10_000, seed=2)', '    _, s2 = mc_integrate(np.exp, 0, 1, 160_000, seed=3)', '    assert 3.5 < s1 / s2 < 4.5'].join('\n'),
          hints: ['Draw N uniform points on [a, b].', 'Average (b − a)·f(x).', 'Standard error: sample sd over √N.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Sampling distributions”: Sample means, Central limit theorem, Standard error', why: 'Graded exercises on sampling distributions.' },
        { source: '3Blue1Brown (YouTube)', item: '“But what is the Central Limit Theorem?” and “Why π is in the normal distribution”', why: 'Visual intuition for sums turning normal.' },
        { source: 'OpenIntro Statistics (free PDF)', item: 'Chapter 5 “Foundations for inference” exercises (point estimates and sampling variability)', why: 'Applied problems on standard errors and the CLT.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what do the law of large numbers and the central limit theorem say, how does the standard error depend on n, and when do they fail? Use the words "standard error", "normal" and "independent".',
      quiz: [
        { id: 'qz-clt', prompt: 'The CLT says that for large n…', answer: { kind: 'mc', options: ['Every data value is normal', 'The sample mean is approximately normal', 'The sample is uniform', 'The variance goes to infinity'], correct: 1 }, explain: 'It is about the average (or sum), not individual values.' },
        { id: 'qz-sd-sum', prompt: 'The sum of n i.i.d. values has standard deviation…', answer: { kind: 'mc', options: ['nσ', 'σ√n', 'σ/√n', 'σ'], correct: 1 }, explain: 'Variance nσ².' },
        { id: 'qz-mc', prompt: 'Monte Carlo error in 10 dimensions shrinks like…', answer: { kind: 'mc', options: ['N^(−1/10)', 'N^(−1/2)', 'N^(−2)', 'It does not shrink'], correct: 1 }, explain: 'The rate is the same in any dimension.' },
      ],
    },
  ],
};

export default topic;
