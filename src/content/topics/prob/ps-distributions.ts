/**
 * Probability and statistics 4.3 — Key distributions.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';
import { binomPmf, histItems, normCdf, normPdf, pmfBars, poissonPmf, rng } from '../../prob';

const R = String.raw;

// ------------------------------------------------------------------ animations

function binomPoissonAnim(): AnimationDef {
  const cases: [number, number][] = [[10, 0.3], [30, 0.1], [300, 0.01]];
  return anim(
    'binomial-to-poisson',
    'Rare events: binomial becomes Poisson',
    cases.map(([n, p], i) => {
      const items: SceneItem[] = [
        ...pmfBars((k) => binomPmf(k, n, p), 0, 12, 'q-x', 0.4).map((it) => (it.kind === 'rect' ? { ...it, x: it.x - 0.2 } : it)),
        ...pmfBars((k) => poissonPmf(k, 3), 0, 12, 'q-a', 0.4, 0.55).map((it) => (it.kind === 'rect' ? { ...it, x: it.x + 0.2 } : it)),
      ];
      let tv = 0;
      for (let k = 0; k <= 40; k++) tv += Math.abs(binomPmf(k, n, p) - poissonPmf(k, 3));
      return frame(
        scene([-0.8, 12.8], [0, 0.3], items, `Binomial with n ${n} and p ${p} beside Poisson with mean 3.`, { xLabel: 'k', yLabel: 'P(X = k)' }),
        i === 0
          ? `Blue: binomial, the number of successes in n equals 10 independent tries with p equals 0.3, mean 3. Yellow: Poisson with mean 3. Total difference ${fmt(tv / 2, 2)}.`
          : i === 2
            ? `n equals 300 tries with p equals 0.01: almost identical, total difference ${fmt(tv / 2, 2)}. Many rare chances add up to a Poisson count: typos per page, decays per second, calls per minute.`
            : `n equals 30, p equals 0.1, still mean 3: closer, total difference ${fmt(tv / 2, 2)}.`,
        i === 0 ? { tex: R`P(X=k)=\binom nkp^k(1-p)^{n-k}\ \longrightarrow\ e^{-\lambda}\frac{\lambda^k}{k!}`, say: 'n choose k p to the k, 1 minus p to the n minus k, tends to e to the minus lambda, lambda to the k over k factorial' } : undefined,
      );
    }),
  );
}

function processAnim(): AnimationDef {
  const u = rng(21);
  const rate = 3, T = 20;
  const times: number[] = [];
  let t = -Math.log(1 - u()) / rate;
  while (t < T) { times.push(t); t += -Math.log(1 - u()) / rate; }
  const gaps = times.slice(1).map((x, i) => x - times[i]);
  // longer run for the gap histogram
  const u2 = rng(22);
  const many = Array.from({ length: 3000 }, () => -Math.log(1 - u2()) / rate);
  const counts = Array.from({ length: T }, (_, j) => times.filter((x) => x >= j && x < j + 1).length);
  const dots: SceneItem[] = times.map((x) => ({ kind: 'point', at: [x, 0.5] as Pt, role: 'q-x', r: 3.5 }));
  return anim(
    'poisson-process',
    'Random arrivals: counts and gaps',
    [
      frame(scene([0, 20], [0, 1], [{ kind: 'hline', y: 0.5, role: 'muted' }, ...dots], 'Dots scattered at random along a time line.', { xLabel: 'time', size: [640, 200] }), `Arrivals at random, independently, at an average rate of 3 per unit time: a Poisson process. Here ${times.length} arrivals in 20 time units. Notice the clumps and gaps: randomness is not evenly spread.`),
      frame(scene([0, 20], [0, 9], [...counts.map((c, j) => ({ kind: 'rect' as const, x: j + 0.1, y: 0, w: 0.8, h: c, role: 'q-x' as const, opacity: 0.6 })), { kind: 'hline', y: 3, role: 'q-a', dash: true, label: 'mean 3' }], 'Bars giving the count of arrivals in each unit interval.', { xLabel: 'interval', yLabel: 'count' }), `The count in each unit interval is Poisson with mean 3: here counts run from ${Math.min(...counts)} to ${Math.max(...counts)}. For a Poisson count the variance equals the mean.`, { tex: R`N\sim\text{Poisson}(\lambda t)`, say: 'N is Poisson with mean lambda t' }),
      frame(scene([0, 2], [0, 3.3], [...histItems(many, 0, 2, 30, 'q-x'), { kind: 'fn', f: (x) => rate * Math.exp(-rate * x), role: 'q-a', width: 2.5 }], 'Histogram of gaps between arrivals with an exponential curve.', { xLabel: 'gap', yLabel: 'density' }), `The gaps between arrivals are exponential with rate 3, mean 1 third. Short gaps are the most common. In this run the longest of the ${gaps.length} gaps was ${fmt(Math.max(...gaps), 2)}.`, { tex: R`f(t)=\lambda e^{-\lambda t},\ t\ge0`, say: 'f of t equals lambda e to the minus lambda t, for t at least 0' }),
    ],
  );
}

function normalAnim(): AnimationDef {
  const ks = [1, 2, 3];
  return anim(
    'normal-rule',
    'The normal curve: 68–95–99.7',
    ks.map((k) =>
      frame(
        scene([-4, 4], [0, 0.45], [
          { kind: 'area', f: (x) => normPdf(x), from: -k, to: k, role: 'q-x', opacity: 0.4 },
          { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 3 },
          { kind: 'vline', x: -k, role: 'muted', dash: true },
          { kind: 'vline', x: k, role: 'muted', dash: true },
        ], `Standard normal curve with the area within ${k} standard deviations shaded.`, { xLabel: 'z (standard deviations from the mean)', yLabel: 'density' }),
        k === 1
          ? `The normal bell curve, here with mean 0 and standard deviation 1. ${fmt(100 * (normCdf(1) - normCdf(-1)), 3)} percent of the area lies within 1 standard deviation of the mean.`
          : k === 2
            ? `Within 2 standard deviations: ${fmt(100 * (normCdf(2) - normCdf(-2)), 3)} percent. More exactly, 95 percent lies within 1.96 standard deviations.`
            : `Within 3: ${fmt(100 * (normCdf(3) - normCdf(-3)), 4)} percent. The tails fall off very fast: beyond 5 standard deviations is about 1 in 3.5 million.`,
        k === 1 ? { tex: R`f(x)=\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/(2\sigma^2)}`, say: 'f of x equals 1 over sigma root 2 pi, times e to the minus x minus mu squared over 2 sigma squared' } : undefined,
      ),
    ),
  );
}

function tailReveal(): AnimationDef {
  const tail = (n: number, k: number) => { let s = 0; for (let j = k; j <= n; j++) s += binomPmf(j, n, 0.5); return s; };
  const fr = (n: number, cap: string) => {
    const k = 0.6 * n;
    const items: SceneItem[] = [];
    for (let j = 0; j <= n; j++) {
      const v = binomPmf(j, n, 0.5) * n; // scaled so the area over proportion is 1
      if (v > 1e-4) items.push({ kind: 'rect', x: j / n - 0.4 / n, y: 0, w: 0.8 / n, h: v, role: j >= k ? 'error' : 'q-x', opacity: 0.7 });
    }
    return frame(scene([0, 1], [0, 8.5], [...items, { kind: 'vline', x: 0.6, role: 'error', dash: true, label: '60%' }], `Distribution of the proportion of heads in ${n} flips with the part at 60 percent or more in red.`, { xLabel: 'proportion of heads', yLabel: 'scaled probability' }), cap.replace('TAIL', sayNum(tail(n, k), 3)));
  };
  return anim(
    'proportion-tails',
    'More flips, narrower spread',
    [
      fr(10, 'Proportion of heads in 10 fair flips. At least 6 heads (red) has probability TAIL: common.'),
      fr(100, 'In 100 flips the proportion is far more concentrated. At least 60 heads has probability TAIL: rare.'),
      fr(1000, 'In 1000 flips, at least 600 heads has probability TAIL. The spread of a proportion shrinks like 1 over root n: averages settle (4.5).'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const distLab: SandboxDef = {
  id: 'distribution-lab',
  title: 'Distribution explorer',
  intro: R`Choose a family and move its parameters. Each family uses only its own sliders (binomial: n and p; Poisson: λ; exponential: λ; normal: μ and σ). The readouts give the mean, the standard deviation and one probability.`,
  choices: [{ id: 'fam', label: 'Family', init: 'binom', options: [{ value: 'binom', label: 'Binomial(n, p)' }, { value: 'pois', label: 'Poisson(λ)' }, { value: 'expo', label: 'Exponential(λ)' }, { value: 'norm', label: 'Normal(μ, σ)' }] }],
  sliders: [
    { id: 'n', label: 'n', min: 1, max: 60, step: 1, init: 20, role: 'q-x' },
    { id: 'p', label: 'p', min: 0.01, max: 0.99, step: 0.01, init: 0.3, role: 'q-x' },
    { id: 'lam', label: 'λ', min: 0.2, max: 15, step: 0.1, init: 3, role: 'q-a' },
    { id: 'mu', label: 'μ', min: -3, max: 3, step: 0.1, init: 0, role: 'q-t' },
    { id: 'sig', label: 'σ', min: 0.2, max: 3, step: 0.05, init: 1, role: 'q-t' },
  ],
  render: (s) => {
    const { n: nn, p, lam, mu, sig } = s.values;
    const n = Math.round(nn);
    let items: SceneItem[], readouts: Readout[], x: [number, number], y: [number, number], alt: string;
    if (s.choices.fam === 'binom') {
      const m = n * p, sd = Math.sqrt(n * p * (1 - p));
      items = pmfBars((k) => binomPmf(k, n, p), 0, n, 'q-x');
      let le = 0; for (let k = 0; k <= Math.floor(m); k++) le += binomPmf(k, n, p);
      readouts = [{ label: 'mean np', value: fmt(m, 4), role: 'done' }, { label: 'sd √(np(1−p))', value: fmt(sd, 4), role: 'muted' }, { label: `P(X ≤ ${Math.floor(m)})`, value: fmt(le, 4), role: 'q-x' }];
      x = [-1, n + 1]; y = [0, Math.max(...Array.from({ length: n + 1 }, (_, k) => binomPmf(k, n, p))) * 1.15]; alt = `Binomial pmf with n ${n} and p ${p}.`;
    } else if (s.choices.fam === 'pois') {
      const K = Math.ceil(lam + 5 * Math.sqrt(lam) + 3);
      items = pmfBars((k) => poissonPmf(k, lam), 0, K, 'q-a');
      readouts = [{ label: 'mean λ', value: fmt(lam, 4), role: 'done' }, { label: 'sd √λ', value: fmt(Math.sqrt(lam), 4), role: 'muted' }, { label: 'P(X = 0) = e^(−λ)', value: fmt(Math.exp(-lam), 4), role: 'q-a' }];
      x = [-1, K + 1]; y = [0, Math.max(...Array.from({ length: K + 1 }, (_, k) => poissonPmf(k, lam))) * 1.15]; alt = `Poisson pmf with mean ${lam}.`;
    } else if (s.choices.fam === 'expo') {
      const X1 = 6 / lam;
      items = [{ kind: 'area', f: (t) => lam * Math.exp(-lam * t), from: 0, to: 1 / lam, role: 'q-a', opacity: 0.3 }, { kind: 'fn', f: (t) => (t < 0 ? 0 : lam * Math.exp(-lam * t)), role: 'q-a', width: 3 }];
      readouts = [{ label: 'mean 1/λ', value: fmt(1 / lam, 4), role: 'done' }, { label: 'sd 1/λ', value: fmt(1 / lam, 4), role: 'muted' }, { label: 'P(T ≤ mean)', value: fmt(1 - Math.exp(-1), 4), role: 'q-a' }];
      x = [-0.05 * X1, X1]; y = [0, lam * 1.15]; alt = `Exponential density with rate ${lam}.`;
    } else {
      items = [{ kind: 'area', f: (t) => normPdf(t, mu, sig), from: mu - sig, to: mu + sig, role: 'q-t', opacity: 0.3 }, { kind: 'fn', f: (t) => normPdf(t, mu, sig), role: 'q-t', width: 3 }];
      readouts = [{ label: 'mean μ', value: fmt(mu, 4), role: 'done' }, { label: 'sd σ', value: fmt(sig, 4), role: 'muted' }, { label: 'P(|X − μ| ≤ σ)', value: fmt(normCdf(1) - normCdf(-1), 4), role: 'q-t' }];
      x = [-8, 8]; y = [0, normPdf(0, 0, sig) * 1.15]; alt = `Normal density with mean ${mu} and sd ${sig}.`;
    }
    return { scene: scene(x, y, items, alt, { xLabel: 'x', yLabel: s.choices.fam === 'binom' || s.choices.fam === 'pois' ? 'P(X = k)' : 'density' }), readouts };
  },
  tryThis: [
    'Binomial with n = 60, p = 0.5: already bell-shaped. With p = 0.05 it is skewed.',
    'Poisson with λ = 0.5 vs λ = 12: from a spike at 0 to a bell.',
    'Exponential: P(T ≤ mean) is always 0.632 whatever λ is. Why?',
    'Normal: moving μ slides the curve; σ stretches it, and the peak drops to keep area 1.',
  ],
};

// ------------------------------------------------------------------ topic

const topic: Topic = {
  id: 'ps-distributions',
  course: 'prob',
  number: '4.3',
  title: 'Key distributions',
  blurb: 'Binomial, Poisson, normal, exponential, uniform.',
  icon: '⌒',
  prereqs: ['ps-rv'],
  glossary: [
    { id: 'bernoulli-dist', term: 'Bernoulli distribution', def: 'One trial: 1 with probability p, 0 otherwise. Mean p, variance p(1 − p).' },
    { id: 'binomial-dist', term: 'Binomial distribution', def: 'Number of successes in n independent trials with probability p: {{\\binom nkp^k(1-p)^{n-k}|n choose k p to the k, 1 minus p to the n minus k}}. Mean np, variance np(1 − p).' },
    { id: 'poisson-dist', term: 'Poisson distribution', def: 'Counts of rare independent events: {{P(k)=e^{-\\lambda}\\lambda^k/k!|e to the minus lambda, lambda to the k over k factorial}}. Mean and variance both λ.' },
    { id: 'uniform-dist', term: 'Uniform distribution', def: 'Every value in [a, b] equally likely: density 1/(b − a), mean (a + b)/2, variance (b − a)²/12.' },
    { id: 'exponential-dist', term: 'Exponential distribution', def: 'Waiting time to the next event of a Poisson process: density {{\\lambda e^{-\\lambda t}|lambda e to the minus lambda t}}, mean and sd 1/λ.' },
    { id: 'memoryless', term: 'Memoryless property', def: '{{P(T>s+t\\mid T>s)=P(T>t)|P of T beyond s plus t given T beyond s equals P of T beyond t}}: having waited does not shorten the remaining wait. Only the exponential (and geometric) have it.' },
    { id: 'poisson-process', term: 'Poisson process', def: 'Events at random times, independently, at constant rate λ: counts in an interval of length t are Poisson(λt), gaps are exponential(λ).' },
    { id: 'normal-dist', term: 'Normal (Gaussian) distribution', def: 'The bell curve {{N(\\mu,\\sigma^2)|N of mu, sigma squared}}: about 68%, 95%, 99.7% within 1, 2, 3 standard deviations. Arises from sums of many small effects (4.5).' },
    { id: 'standard-normal', term: 'Standard normal', def: 'N(0, 1), with CDF written Φ. Any normal X becomes standard via {{Z=(X-\\mu)/\\sigma|Z equals X minus mu over sigma}}.' },
  ],
  formulas: [
    { name: 'Binomial', tex: R`P(X=k)=\binom nkp^k(1-p)^{n-k},\ \ \mu=np,\ \sigma^2=np(1-p)`, say: 'P of X equals k is n choose k p to the k, 1 minus p to the n minus k; mean n p, variance n p times 1 minus p' },
    { name: 'Poisson', tex: R`P(X=k)=e^{-\lambda}\frac{\lambda^k}{k!},\ \ \mu=\sigma^2=\lambda`, say: 'P of X equals k is e to the minus lambda, lambda to the k over k factorial; mean and variance lambda' },
    { name: 'Uniform', tex: R`f=\frac1{b-a},\ \ \mu=\frac{a+b}2,\ \sigma^2=\frac{(b-a)^2}{12}`, say: 'density 1 over b minus a, mean a plus b over 2, variance b minus a squared over 12' },
    { name: 'Exponential', tex: R`f(t)=\lambda e^{-\lambda t},\ \ P(T>t)=e^{-\lambda t},\ \ \mu=\sigma=\tfrac1\lambda`, say: 'density lambda e to the minus lambda t, P of T beyond t equals e to the minus lambda t, mean and sd 1 over lambda' },
    { name: 'Normal', tex: R`f(x)=\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/(2\sigma^2)}`, say: 'f of x equals 1 over sigma root 2 pi, e to the minus x minus mu squared over 2 sigma squared' },
    { name: 'Standardising', tex: R`P(X\le x)=\Phi\Big(\frac{x-\mu}\sigma\Big)`, say: 'P of X at most x equals Phi of x minus mu over sigma' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Coin flips, radioactive decays, bus arrivals, measurement errors. Do you need a new distribution for every situation?',
      scene: scene([-4, 4], [0, 0.45], [{ kind: 'area', f: (x) => normPdf(x), from: -1.96, to: 1.96, role: 'q-x', opacity: 0.3 }, { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 3 }], 'The normal bell curve with its central 95 percent shaded.', { xLabel: 'z', yLabel: 'density' }),
      teaser: R`No. A handful of families cover most of science, each from a simple mechanism. Counting successes gives the binomial, rare events the Poisson, waiting times the exponential, and sums of many small effects the normal bell curve (the central 95% is shaded). Recognise the mechanism and you know the distribution.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: counting distributions',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'These are the standard models built from random variables (4.2). The CLT (4.5) explains why the normal is everywhere; estimation and testing (4.6, 4.7) rely on these shapes; radioactive decay (Course 7) is Poisson.' },
          ],
        },
        {
          id: 'binom',
          title: 'Bernoulli and binomial',
          blocks: [
            { type: 'p', text: R`A [[bernoulli-dist|Bernoulli]] trial is success (1) with probability p or failure (0). Repeat it n times independently and count successes: [[binomial-dist|binomial]] {{P(X=k)=\binom nkp^k(1-p)^{n-k}|n choose k p to the k, 1 minus p to the n minus k}}. The binomial coefficient counts the orders in which k successes can occur.` },
            { type: 'p', text: R`X is a sum of n Bernoulli variables, so by linearity {{\mathbb E X=np|E X equals n p}}, and (independence) {{\operatorname{Var}X=np(1-p)|variance n p times 1 minus p}}. Examples: defective items in a batch, voters in a poll, correct guesses on a test.` },
          ],
        },
        {
          id: 'poisson',
          title: 'Poisson',
          blocks: [
            { type: 'p', text: R`Many chances, each rare: n large, p small, {{np=\lambda|n p equals lambda}} fixed. The binomial tends to the [[poisson-dist|Poisson]] {{e^{-\lambda}\lambda^k/k!|e to the minus lambda, lambda to the k over k factorial}}. Its mean and variance are both λ, so its standard deviation is {{\sqrt\lambda|root lambda}}: counting 100 events gives about 10% uncertainty, 10 000 events about 1%.` },
            { type: 'p', text: 'Examples: radioactive decays per second, photons hitting a detector pixel, typos per page, mutations per genome, customers per minute.' },
          ],
        },
        {
          id: 'uniform',
          title: 'Uniform',
          blocks: [
            { type: 'p', text: R`The [[uniform-dist|uniform]] distribution on [a, b] has constant density. It models rounding errors (within half a unit) and is the raw material of every random number generator; inverse transforms (4.2) turn it into anything else.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the binomial turning into the Poisson, a Poisson process with its counts and gaps, and the 68–95–99.7 rule of the normal curve.', anims: [binomPoissonAnim(), processAnim(), normalAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-which', prompt: 'Number of radioactive decays detected in one second:', answer: { kind: 'mc', options: ['Binomial with small n', 'Poisson', 'Exponential', 'Uniform'], correct: 1 }, explain: 'Many atoms, each with a tiny chance: rare independent events.' },
        { id: 'rc-var', prompt: 'A Poisson count has mean 25. Its standard deviation is…', answer: { kind: 'mc', options: ['25', '5', '625', '12.5'], correct: 1 }, explain: '√λ.' },
        { id: 'rc-95', prompt: 'About what fraction of a normal distribution lies within 2σ of the mean?', answer: { kind: 'mc', options: ['68%', '95%', '99.7%', '50%'], correct: 1 }, explain: '95.4%, or exactly 95% within 1.96σ.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: continuous distributions',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'expo',
          title: 'Exponential waiting times',
          blocks: [
            { type: 'p', text: R`In a [[poisson-process|Poisson process]] with rate λ, the wait T to the next event is [[exponential-dist|exponential]]: {{P(T>t)=e^{-\lambda t}|P of T beyond t equals e to the minus lambda t}} (no events in time t is Poisson with k = 0). Mean {{1/\lambda|1 over lambda}}.` },
            { type: 'p', text: R`It is [[memoryless]]: {{P(T>s+t\mid T>s)=e^{-\lambda t}|P of T beyond s plus t given beyond s equals e to the minus lambda t}}. An atom that has not decayed is as good as new; a half-life (1.x, 0.3) is the median, {{\ln2/\lambda|log 2 over lambda}}. Lightbulbs and people, which wear out, are not memoryless.` },
          ],
        },
        {
          id: 'normal',
          title: 'The normal distribution',
          blocks: [
            { type: 'p', text: R`The [[normal-dist|normal]] {{N(\mu,\sigma^2)|N of mu, sigma squared}} is the bell curve {{\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/2\sigma^2}|1 over sigma root 2 pi, e to the minus x minus mu squared over 2 sigma squared}}. It describes measurement errors, heights, noise: anything that is the sum of many small independent effects (the CLT, 4.5).` },
            { type: 'p', text: R`Its CDF has no formula; it is written in terms of the [[standard-normal|standard normal]] CDF Φ: {{P(X\le x)=\Phi((x-\mu)/\sigma)|P of X at most x equals Phi of x minus mu over sigma}}. Key values: Φ(1) ≈ 0.841, Φ(1.645) ≈ 0.95, Φ(1.96) ≈ 0.975, Φ(2.576) ≈ 0.995.` },
            { type: 'p', text: R`Sums of independent normals are normal: means add, variances add. And {{aX+b|a X plus b}} is normal with mean {{a\mu+b|a mu plus b}} and sd {{\lvert a\rvert\sigma|absolute a times sigma}}.` },
          ],
        },
        {
          id: 'choose',
          title: 'Choosing a model',
          blocks: [
            {
              type: 'list',
              items: [
                'Count of successes out of a fixed n: binomial.',
                'Count of events in time or space with no fixed maximum: Poisson (check that variance ≈ mean).',
                'Time until an event with constant rate: exponential.',
                'Sum or average of many effects; measurement noise: normal.',
                'Strictly positive, multiplicative effects (incomes, particle sizes): often log-normal (log X is normal).',
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: distLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A fair coin. Which is more likely: at least 6 heads in 10 flips, or at least 60 heads in 100 flips?',
      answer: { kind: 'mc', options: ['At least 6 of 10', 'At least 60 of 100', 'They are equally likely (both 60%)', 'Cannot tell'], correct: 0 },
      reveal: tailReveal(),
      explain: R`The count has sd {{\sqrt{n}/2|root n over 2}}, so the proportion has sd {{1/(2\sqrt n)|1 over 2 root n}}: 0.16 for 10 flips, 0.05 for 100. Sixty percent is 0.6 sd above one half for 10 flips (probability 0.38) but 2 sd above for 100 flips (probability 0.03).`,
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
          title: 'Evaluating distributions safely',
          blocks: [
            { type: 'p', text: R`Binomial coefficients overflow fast ({{\binom{1000}{500}|1000 choose 500}} has 300 digits). Work with logarithms: {{\ln\binom nk=\ln\Gamma(n+1)-\ln\Gamma(k+1)-\ln\Gamma(n-k+1)|log of n choose k via log gamma}}, then exponentiate at the end. scipy.special.gammaln and scipy.stats do this for you.` },
            { type: 'p', text: R`The normal CDF uses the error function: {{\Phi(z)=\tfrac12\big(1+\operatorname{erf}(z/\sqrt2)\big)|Phi of z equals one half of 1 plus erf of z over root 2}}. For far tails compute {{1-\Phi(z)|1 minus Phi of z}} directly (norm.sf in SciPy): subtracting from 1 loses everything below 10⁻¹⁶.` },
            { type: 'p', text: 'Quantiles (inverse CDFs) like z = 1.96 come from root finding or rational approximations (6.3): norm.ppf(0.975).' },
            { type: 'note', kind: 'compsci', text: 'Simulating a Poisson process: add exponential gaps until you pass the end time. Or draw N ~ Poisson(λT) and place N uniform points; both give the same process.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "from scipy import stats\n\nprint(stats.binom.pmf(6, 10, 0.5))          # 0.205\nprint(stats.binom.sf(5, 10, 0.5))           # P(X >= 6) = 0.377\nprint(stats.binom.sf(59, 100, 0.5))        # P(X >= 60) = 0.028\nprint(stats.poisson.pmf(0, 3))              # e^-3 = 0.0498\nprint(stats.expon(scale=2).sf(5))           # P(T > 5), rate 0.5: 0.082\nprint(stats.norm.cdf(1.96))                 # 0.975\nprint(stats.norm.ppf(0.975))                # 1.96\nprint(stats.norm.sf(6))                     # 9.9e-10, not 1 - cdf", say: 'scipy stats gives the binomial pmf and tail probabilities: 0.377 for at least 6 of 10 and 0.028 for at least 60 of 100. Poisson P of 0 with mean 3 is 0.0498. The exponential survival function with mean 2 at 5 is 0.082. The normal CDF at 1.96 is 0.975, ppf inverts it, and sf gives far tails like 10 to the minus 9 at 6 accurately.' },
            { type: 'note', kind: 'python', text: 'sf is the survival function 1 − cdf, computed accurately. binom.sf(k − 1, n, p) is P(X ≥ k), because sf(k) = P(X > k).' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Using a binomial when trials are not independent (drawing without replacement from a small population).',
                'Using a Poisson when the variance is much bigger than the mean (overdispersion: clustered events).',
                'Mixing up the rate λ and the mean 1/λ for the exponential (scipy uses scale = 1/λ).',
                'Assuming data are normal without looking: check a histogram or a quantile plot.',
                'Off-by-one in tail probabilities: P(X ≥ k) vs P(X > k) for discrete variables.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Photon counting in imaging and astronomy: Poisson noise sets the limit of what can be measured.' },
            { type: 'p', text: 'Discrete-event simulation of networks, factories and hospitals uses exponential and Poisson inputs.' },
            { type: 'p', text: 'Gaussian noise models underlie least squares (4.8), Kalman filters and most of machine learning.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Binomial: successes in n trials, mean np, variance np(1 − p).',
                'Poisson: rare-event counts, mean = variance = λ; the limit of the binomial.',
                'Exponential: memoryless waiting times, mean 1/λ; gaps of a Poisson process.',
                'Normal: sums of small effects; 68–95–99.7; standardise with z = (x − μ)/σ.',
                'Compute with logs and survival functions; scipy.stats does it all.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`A help desk gets on average 3 calls per minute, at random. Find the probability of (a) no calls in a minute, (b) at most 2 calls, (c) waiting more than 1 minute for the next call.`,
      lines: [
        { tex: R`N\sim\text{Poisson}(3):\ P(N=0)=e^{-3}\approx0.0498`, say: 'N is Poisson with mean 3, so P of N equals 0 is e to the minus 3, about 0.0498', why: 'Random independent arrivals: a Poisson count.' },
        { tex: R`P(N\le2)=e^{-3}\Big(1+3+\frac{9}{2}\Big)=8.5e^{-3}\approx0.423`, say: 'P of N at most 2 equals e to the minus 3 times 1 plus 3 plus 9 halves, which is 8.5 e to the minus 3, about 0.423', why: 'Add the first three Poisson probabilities.' },
        { tex: R`P(T>1)=e^{-3\cdot1}\approx0.0498`, say: 'P of T beyond 1 equals e to the minus 3, about 0.0498', why: 'Waiting more than a minute means no calls in that minute: the same event as (a).' },
      ],
      takeaway: 'Poisson counts and exponential waits are two views of the same random arrivals.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-binom',
          prompt: 'Four fair coin flips. What is P(exactly 2 heads)?',
          answer: { kind: 'numeric', value: 0.375, absTol: 1e-9 },
          hints: ['Binomial with n = 4, p = 1/2.', 'C(4, 2) = 6.', '6/16.'],
          solution: [{ tex: R`\binom42\big(\tfrac12\big)^4=\tfrac{6}{16}=0.375`, say: '4 choose 2 times one half to the fourth equals 6 sixteenths, 0.375', why: 'Six orders, each with probability 1/16.' }],
          solutionFinal: '3/8',
          truth: 'binomial(4, 2) * Rational(1, 2)**4',
        },
        {
          id: 'yt-pois',
          prompt: 'Typos occur at an average of 2 per page. What is the probability that a page has none?',
          answer: { kind: 'numeric', value: Math.exp(-2), relTol: 1e-6 },
          hints: ['Poisson with λ = 2.', 'P(0) = e^(−λ).', 'e^(−2).'],
          solution: [{ tex: R`e^{-2}\approx0.135`, say: 'e to the minus 2, about 0.135', why: 'About one page in seven is perfect.' }],
          solutionFinal: 'exp(-2)',
          truth: 'exp(-2)',
        },
        {
          id: 'yt-memory',
          prompt: R`A lifetime T is exponential with rate 0.5 per year. Given it has lasted 3 years, what is the probability it lasts more than 5 in total?`,
          answer: { kind: 'numeric', value: Math.exp(-1), relTol: 1e-6 },
          hints: ['Memoryless: only the extra 2 years matter.', 'P(T > 2) = e^(−0.5 · 2).', 'e^(−1).'],
          solution: [{ tex: R`P(T>5\mid T>3)=P(T>2)=e^{-1}\approx0.368`, say: 'P of T beyond 5 given beyond 3 equals P of T beyond 2, e to the minus 1, about 0.368', why: 'No ageing.' }],
          solutionFinal: 'exp(-1)',
          truth: 'exp(-Rational(1,2)*5) / exp(-Rational(1,2)*3)',
        },
        {
          id: 'yt-z',
          prompt: 'Test scores are normal with mean 100 and sd 15. What is the z-score of 130?',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['z = (x − μ)/σ.', '(130 − 100)/15.', '30/15.'],
          solution: [{ tex: R`z=\frac{130-100}{15}=2`, say: 'z equals 30 over 15, which is 2', why: 'About 2.3% score higher.' }],
          solutionFinal: '2',
          truth: '(130 - 100) / 15',
        },
        {
          id: 'yt-phi',
          prompt: R`For a standard normal Z, find {{P(Z\le1.96)|P of Z at most 1.96}} to three decimals.`,
          answer: { kind: 'numeric', value: normCdf(1.96), absTol: 6e-4 },
          hints: ['The central 95% lies within ±1.96.', '2.5% is in each tail.', '1 − 0.025.'],
          solution: [{ tex: R`\Phi(1.96)\approx0.975`, say: 'Phi of 1.96 is about 0.975', why: 'The source of the 1.96 in 95% confidence intervals (4.6).' }],
          solutionFinal: '0.975',
          truth: 'Rational(1,2) + erf(Rational(196,100)/sqrt(2))/2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-binom',
        title: 'Binomial probabilities',
        prompt: 'Write `binom_pmf(k, n, p)` using math.comb, and `binom_at_least(k, n, p)` returning P(X ≥ k).',
        starter: 'import math\n\ndef binom_pmf(k, n, p):\n    return p ** k\n\ndef binom_at_least(k, n, p):\n    return 1 - binom_pmf(k, n, p)\n',
        solution: 'import math\n\ndef binom_pmf(k, n, p):\n    if k < 0 or k > n:\n        return 0.0\n    return math.comb(n, k) * p ** k * (1 - p) ** (n - k)\n\ndef binom_at_least(k, n, p):\n    return sum(binom_pmf(j, n, p) for j in range(max(k, 0), n + 1))\n',
        tests: ['def test_pmf():', '    assert abs(binom_pmf(2, 4, 0.5) - 0.375) < 1e-12', '    assert binom_pmf(5, 4, 0.5) == 0', 'def test_tails():', '    assert abs(binom_at_least(6, 10, 0.5) - 0.376953125) < 1e-12', '    assert abs(binom_at_least(60, 100, 0.5) - 0.028443966820490392) < 1e-12', '    assert abs(binom_at_least(0, 7, 0.3) - 1) < 1e-12'].join('\n'),
        hints: ['math.comb(n, k) is the binomial coefficient.', 'Return 0 outside 0..n.', 'Sum the pmf from k to n.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: heights are normal with mean 170 cm and sd 8 cm. Find the fraction between 160 and 180 cm and the height of the tallest 5%.',
      template: "from scipy import stats\nH = stats.norm(loc=170, scale=⟦s⟧)\nfrac = H.cdf(180) - H.⟦f⟧(160)\ntop5 = H.ppf(⟦q⟧)\n",
      blanks: [
        { id: 's', answers: ['8'], check: 'exact', width: 3, hint: 'scale is the standard deviation.' },
        { id: 'f', answers: ['cdf'], check: 'exact', width: 4, hint: 'An interval is a difference of CDF values.' },
        { id: 'q', answers: ['0.95', '.95'], check: 'exact', width: 5, hint: 'The value with 95% below it.' },
      ],
      tests: ['def test_values():', '    assert abs(frac - 0.7887) < 1e-3', '    assert abs(top5 - 183.16) < 0.01'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Physics', title: 'Counting statistics', text: 'Detector counts are Poisson: N counts carry an uncertainty of about √N.' },
        { field: 'Quality control', title: 'Acceptance sampling', text: 'Binomial probabilities decide how many items to inspect per batch.' },
        { field: 'Reliability', title: 'Failure times', text: 'Exponential (and Weibull) lifetimes set maintenance schedules.' },
        { field: 'Measurement', title: 'Error bars', text: 'Normal errors justify ±2σ intervals and least-squares fitting.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-pois',
          title: 'Poisson pmf without overflow',
          difficulty: 'easy',
          prompt: 'Write `poisson_pmf(k, lam)` computing e^(−λ)λᵏ/k! through logarithms (math.lgamma), so it works for k = 1000.',
          starter: 'import math\n\ndef poisson_pmf(k, lam):\n    return math.exp(-lam) * lam ** k / math.factorial(k)\n',
          solution: 'import math\n\ndef poisson_pmf(k, lam):\n    if k < 0:\n        return 0.0\n    return math.exp(k * math.log(lam) - lam - math.lgamma(k + 1))\n',
          tests: ['import math', 'def test_small():', '    assert abs(poisson_pmf(0, 3) - math.exp(-3)) < 1e-15', '    assert abs(poisson_pmf(2, 3) - 4.5 * math.exp(-3)) < 1e-14', 'def test_large():', '    v = poisson_pmf(1000, 1000.0)', '    assert abs(v - 0.012614611348721) < 1e-10'].join('\n'),
          hints: ['log P = k ln λ − λ − ln k!.', 'ln k! = math.lgamma(k + 1).', 'Exponentiate at the end.'],
        },
        {
          id: 'pb-z',
          title: 'Normal interval probability',
          difficulty: 'easy',
          prompt: 'Write `normal_between(a, b, mu, sigma)` returning P(a ≤ X ≤ b) for X ~ N(μ, σ²), using math.erf.',
          starter: 'import math\n\ndef normal_between(a, b, mu, sigma):\n    return (b - a) / sigma\n',
          solution: 'import math\n\ndef Phi(z):\n    return 0.5 * (1 + math.erf(z / math.sqrt(2)))\n\ndef normal_between(a, b, mu, sigma):\n    return Phi((b - mu) / sigma) - Phi((a - mu) / sigma)\n',
          tests: ['def test_rule():', '    assert abs(normal_between(-1, 1, 0, 1) - 0.682689) < 1e-6', '    assert abs(normal_between(160, 180, 170, 8) - 0.788700) < 1e-6'].join('\n'),
          hints: ['Φ(z) = ½(1 + erf(z/√2)).', 'Standardise both ends.', 'Subtract.'],
        },
        {
          id: 'pb-process',
          title: 'Simulate a Poisson process',
          difficulty: 'medium',
          prompt: 'Write `poisson_process(rate, T, seed=0)` returning a sorted NumPy array of event times in [0, T), generated by adding exponential gaps (rng.exponential(1/rate)) until passing T.',
          starter: 'import numpy as np\n\ndef poisson_process(rate, T, seed=0):\n    return np.linspace(0, T, int(rate * T), endpoint=False)\n',
          solution: 'import numpy as np\n\ndef poisson_process(rate, T, seed=0):\n    rng = np.random.default_rng(seed)\n    times = []\n    t = rng.exponential(1 / rate)\n    while t < T:\n        times.append(t)\n        t += rng.exponential(1 / rate)\n    return np.array(times)\n',
          tests: [
            'import numpy as np',
            'def test_basic():',
            '    t = poisson_process(3.0, 50.0, seed=1)',
            '    assert np.all(np.diff(t) > 0) and t.min() >= 0 and t.max() < 50',
            'def test_counts():',
            '    counts = [len(poisson_process(3.0, 10.0, seed=s)) for s in range(300)]',
            '    assert abs(np.mean(counts) - 30) < 1.0',
            '    assert abs(np.var(counts) - 30) < 8',
            'def test_not_regular():',
            '    gaps = np.diff(poisson_process(3.0, 200.0, seed=2))',
            '    assert gaps.std() > 0.25',
          ].join('\n'),
          hints: ['Start with t = first gap.', 'While t < T: record t, add another exponential gap.', 'numpy’s exponential takes scale = 1/rate.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Random variables”: Binomial random variables, Poisson distribution; and “Modeling data distributions”: Normal distributions calculations', why: 'Graded practice with each family.' },
        { source: 'Harvard Stat 110 (free online)', item: 'Strategic Practice and Homework on the binomial, Poisson, exponential and normal (sets 4–6)', why: 'Problems on choosing and using models, with solutions.' },
        { source: 'OpenIntro Statistics (free PDF)', item: 'Chapter 4 “Distributions of random variables” exercises', why: 'Applied problems on normal, binomial and Poisson models.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: name the five key distributions and the mechanism behind each, and say how the Poisson and exponential are linked. Use the words "rare", "memoryless" and "bell".',
      quiz: [
        { id: 'qz-mech', prompt: 'Heights of adults are roughly normal because…', answer: { kind: 'mc', options: ['Height is a sum of many small genetic and environmental effects', 'Heights are counts', 'Heights are waiting times', 'They are uniform'], correct: 0 }, explain: 'Sums of many small effects: the CLT.' },
        { id: 'qz-binomvar', prompt: 'The binomial variance np(1 − p) is largest when p is…', answer: { kind: 'mc', options: ['0', '1/2', '1', 'Small'], correct: 1 }, explain: 'p(1 − p) peaks at 1/2.' },
        { id: 'qz-scipy', prompt: 'In SciPy, stats.expon(scale=s) has rate…', answer: { kind: 'mc', options: ['s', '1/s', 's²', 'e^s'], correct: 1 }, explain: 'scale is the mean 1/λ.' },
      ],
    },
  ],
};

export default topic;
