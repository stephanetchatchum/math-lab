/**
 * Probability and statistics 4.6 — Estimation and confidence intervals.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { histItems, mean, normInv, normalSampler, rng, sd, tInv, variance } from '../../prob';

const R = String.raw;

const MU = 10, SIG = 2;

/** m intervals from samples of size n; t (sample sd) or z (known σ). */
function intervals(m: number, n: number, conf: number, method: 'z' | 'zs' | 't', seed: number): { lo: number; hi: number; hit: boolean; xbar: number }[] {
  const z = normalSampler(rng(seed));
  const q = method === 't' ? tInv(1 - (1 - conf) / 2, n - 1) : normInv(1 - (1 - conf) / 2);
  return Array.from({ length: m }, () => {
    const xs = Array.from({ length: n }, () => MU + SIG * z());
    const xbar = mean(xs);
    const half = (q * (method === 'z' ? SIG : sd(xs))) / Math.sqrt(n);
    return { lo: xbar - half, hi: xbar + half, hit: Math.abs(xbar - MU) <= half, xbar };
  });
}
const ciItems = (iv: { lo: number; hi: number; hit: boolean; xbar: number }[]): SceneItem[] => [
  { kind: 'hline', y: MU, role: 'done', dash: true, label: 'true μ' },
  ...iv.flatMap((v, i) => [
    { kind: 'segment' as const, a: [i + 1, v.lo] as Pt, b: [i + 1, v.hi] as Pt, role: v.hit ? ('q-x' as const) : ('error' as const), width: v.hit ? 2 : 3 },
    { kind: 'point' as const, at: [i + 1, v.xbar] as Pt, role: v.hit ? ('q-x' as const) : ('error' as const), r: 2.5 },
  ]),
];

// ------------------------------------------------------------------ animations

function coverageAnim(): AnimationDef {
  const iv = intervals(100, 25, 0.95, 'z', 61);
  const misses = (k: number) => iv.slice(0, k).filter((v) => !v.hit).length;
  return anim(
    'coverage',
    'What 95% confidence means',
    [1, 20, 100].map((k) =>
      frame(
        scene([0, Math.max(k, 20) + 1], [8, 12], ciItems(iv.slice(0, k)), `${k} confidence intervals drawn as vertical bars around a dashed true mean.`, { xLabel: 'sample number', yLabel: 'interval' }),
        k === 1
          ? 'One sample of 25 measurements gives one interval: the sample mean plus or minus 1.96 sigma over root n. Does it contain the true mean 10? This time, yes, but in practice you never know.'
          : k === 20
            ? `Twenty different samples, twenty intervals. Each wobbles with its sample; ${misses(20)} of 20 miss the true value (red).`
            : `After 100 samples, ${misses(100)} intervals miss. The method catches the truth about 95 percent of the time: the 95 percent describes the procedure, not any single interval.`,
        k === 1 ? { tex: R`\bar x\pm z_{0.975}\frac{\sigma}{\sqrt n},\quad z_{0.975}=1.96`, say: 'x bar plus or minus 1.96 sigma over root n' } : undefined,
      ),
    ),
  );
}

function biasAnim(): AnimationDef {
  const z = normalSampler(rng(71));
  const n = 5, reps = 5000;
  const samples = Array.from({ length: reps }, () => Array.from({ length: n }, () => z()));
  const v0 = samples.map((s) => variance(s, 0)), v1 = samples.map((s) => variance(s, 1));
  const fr = (vs: number[], label: string, cap: string, eq?: { tex: string; say: string }) =>
    frame(scene([0, 4], [0, 1.1], [...histItems(vs, 0, 4, 40, 'q-x'), { kind: 'vline', x: 1, role: 'done', dash: true }, { kind: 'vline', x: mean(vs), role: 'error', label }], `Histogram of 5000 variance estimates from samples of 5.`, { xLabel: 'estimate of σ²', yLabel: 'density' }), cap, eq);
  return anim(
    'variance-bias',
    'Why divide by n − 1',
    [
      fr(v0, 'average', `Take 5000 samples of 5 values with true variance 1 (dashed line). Estimate the variance by dividing the sum of squared deviations by n. The average estimate is ${fmt(mean(v0), 3)}: too small on average. The estimator is biased.`, { tex: R`\mathbb E\Big[\frac1n\sum(X_i-\bar X)^2\Big]=\frac{n-1}{n}\sigma^2`, say: 'the expected value of 1 over n times the sum of squared deviations is n minus 1 over n times sigma squared' }),
      fr(v1, 'average', `Divide by n minus 1 instead: the average estimate is ${fmt(mean(v1), 3)}. Unbiased. Deviations are measured from the sample mean, which is always closer to the data than the true mean.`, { tex: R`s^2=\frac1{n-1}\sum(x_i-\bar x)^2`, say: 's squared equals the sum of squared deviations over n minus 1' }),
      fr(v1, 'average', `Unbiased does not mean accurate: with only 5 values, individual estimates range widely (sd ${fmt(sd(v1), 2)}). Bias and variance are separate kinds of error; the mean squared error combines them.`, { tex: R`\text{MSE}=\text{bias}^2+\text{variance}`, say: 'mean squared error equals bias squared plus variance' }),
    ],
  );
}

function likelihoodAnim(): AnimationDef {
  const k = 7, n = 10;
  const L = (p: number) => p ** k * (1 - p) ** (n - k);
  const Lmax = L(0.7);
  const ll = (p: number) => k * Math.log(p) + (n - k) * Math.log(1 - p);
  const se = Math.sqrt(0.7 * 0.3 / n);
  return anim(
    'likelihood',
    'Maximum likelihood',
    [
      frame(scene([0, 1], [0, 1.1], [{ kind: 'fn', f: (p) => L(p) / Lmax, role: 'q-x', width: 3, from: 0.001, to: 0.999 }, { kind: 'point', at: [0.5, L(0.5) / Lmax], role: 'muted', r: 5, label: 'p = 0.5', labelDir: 'ne' }], 'A likelihood curve over p rising to a peak near 0.7.', { xLabel: 'p', yLabel: 'likelihood (scaled)' }), 'A coin gives 7 heads in 10 flips. For each possible p, how probable were these data? That probability, as a function of p, is the likelihood. A fair coin, p equals 0.5, makes them fairly unlikely.', { tex: R`L(p)=p^7(1-p)^3`, say: 'L of p equals p to the 7 times 1 minus p cubed' }),
      frame(scene([0, 1], [0, 1.1], [{ kind: 'fn', f: (p) => L(p) / Lmax, role: 'q-x', width: 3, from: 0.001, to: 0.999 }, { kind: 'vline', x: 0.7, role: 'error', label: 'p̂ = 0.7' }], 'The same curve with its peak at 0.7 marked.', { xLabel: 'p', yLabel: 'likelihood (scaled)' }), 'The maximum likelihood estimate is the p that makes the data most probable: 7 out of 10, 0.7. Setting the derivative of log L to 0 gives p hat equals k over n.'),
      frame(scene([0.2, 1], [-6, 0.5], [{ kind: 'fn', f: (p) => ll(p) - ll(0.7), role: 'q-a', width: 3, from: 0.2, to: 0.99 }, { kind: 'hline', y: -1.92, role: 'muted', dash: true }, { kind: 'segment', a: [0.7 - 1.96 * se, -1.92], b: [0.7 + 1.96 * se, -1.92], role: 'error', width: 4 }], 'The log-likelihood, a downward parabola-like curve, with an interval marked where it is within 1.92 of its peak.', { xLabel: 'p', yLabel: 'log-likelihood drop' }), `The log-likelihood is close to a parabola near its peak; its curvature gives the standard error, about ${fmt(se, 2)}. Values of p within about 1.92 of the top form an approximate 95 percent interval, here roughly 0.42 to 0.98.`, { tex: R`\operatorname{SE}(\hat p)\approx\Big(-\frac{d^2\ell}{dp^2}\Big)^{-1/2}=\sqrt{\frac{\hat p(1-\hat p)}{n}}`, say: 'the standard error of p hat is about 1 over root of minus the second derivative of the log-likelihood, which equals root p hat times 1 minus p hat over n' }),
    ],
  );
}

function tReveal(): AnimationDef {
  const zIv = intervals(40, 5, 0.95, 'zs', 81);
  const tIv = intervals(40, 5, 0.95, 't', 81);
  const covZ = intervals(4000, 5, 0.95, 'zs', 82).filter((v) => v.hit).length / 4000;
  const covT = intervals(4000, 5, 0.95, 't', 82).filter((v) => v.hit).length / 4000;
  return anim(
    't-intervals',
    'Small samples need t',
    [
      frame(scene([0, 41], [5, 15], ciItems(zIv), 'Forty intervals from samples of 5 using 1.96 times s over root n.', { xLabel: 'sample', yLabel: 'interval' }), `Samples of 5, intervals x bar plus or minus 1.96 s over root n, with s estimated from the same 5 values. ${zIv.filter((v) => !v.hit).length} of 40 miss. Over 4000 samples the coverage is only ${fmt(100 * covZ, 3)} percent, not 95.`),
      frame(scene([0, 41], [5, 15], ciItems(tIv), 'Forty intervals using the t multiplier 2.78.', { xLabel: 'sample', yLabel: 'interval' }), `Use the t multiplier for 4 degrees of freedom, 2.78, instead of 1.96: the intervals widen to account for the uncertainty in s. Coverage over 4000 samples: ${fmt(100 * covT, 3)} percent.`, { tex: R`\bar x\pm t_{n-1,\,0.975}\frac{s}{\sqrt n}`, say: 'x bar plus or minus t with n minus 1 degrees of freedom times s over root n' }),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const ciLab: SandboxDef = {
  id: 'ci-lab',
  title: 'Confidence interval machine',
  intro: R`Samples of size n come from a normal population with μ = 10 and σ = 2. Each vertical bar is one interval. Choose the method: z with the true σ, z with the sample s (wrong for small n), or t with s. The coverage readout uses 2000 samples.`,
  choices: [{ id: 'method', label: 'Method', init: 't', options: [{ value: 'z', label: 'z, σ known' }, { value: 'zs', label: 'z with s (naive)' }, { value: 't', label: 't with s' }] }],
  sliders: [
    { id: 'n', label: 'sample size n', min: 2, max: 100, step: 1, init: 10, role: 'q-x' },
    { id: 'conf', label: 'confidence level', min: 0.5, max: 0.99, step: 0.01, init: 0.95, role: 'q-a' },
    { id: 'seed', label: 'seed', min: 1, max: 30, step: 1, init: 1, role: 'muted' },
  ],
  render: (s) => {
    const n = Math.round(s.values.n), conf = s.values.conf, method = s.choices.method as 'z' | 'zs' | 't';
    const seed = Math.round(s.values.seed);
    const iv = intervals(50, n, conf, method, 1000 + seed);
    const cov = intervals(2000, n, conf, method, 5000 + seed).filter((v) => v.hit).length / 2000;
    const width = mean(iv.map((v) => v.hi - v.lo));
    const readouts: Readout[] = [
      { label: 'coverage (2000 samples)', value: fmt(cov, 3), role: 'done' },
      { label: 'target', value: fmt(conf, 3), role: 'muted' },
      { label: 'average width', value: fmt(width, 3), role: 'q-x' },
      { label: 'misses shown', value: `${iv.filter((v) => !v.hit).length} of 50`, role: 'error' },
    ];
    return { scene: scene([0, 51], [4, 16], ciItems(iv), `Fifty ${method} intervals from samples of ${n}.`, { xLabel: 'sample', yLabel: 'interval' }), readouts };
  },
  tryThis: [
    'n = 3 with “z with s”: coverage far below target. Switch to t: back to target, but much wider.',
    'Raise the confidence level to 0.99: wider intervals, fewer misses. Lower it to 0.5: half miss.',
    'Watch the average width as n goes from 4 to 100: it shrinks like 1/√n.',
  ],
};

// ------------------------------------------------------------------ topic

const topic: Topic = {
  id: 'ps-estimation',
  course: 'prob',
  number: '4.6',
  title: 'Estimation and confidence intervals',
  blurb: 'Estimators, bias, intervals.',
  icon: '⊢',
  prereqs: ['ps-clt'],
  glossary: [
    { id: 'estimator', term: 'Estimator', def: 'A rule that turns data into a guess for an unknown parameter, such as the sample mean for μ. Being computed from random data, it is itself a random variable.' },
    { id: 'bias', term: 'Bias', def: 'The average error of an estimator: {{\\mathbb E[\\hat\\theta]-\\theta|E of theta hat minus theta}}. Unbiased means right on average.' },
    { id: 'mean-squared-error', term: 'Mean squared error (MSE)', def: '{{\\mathbb E[(\\hat\\theta-\\theta)^2]=\\text{bias}^2+\\text{variance}|E of theta hat minus theta squared equals bias squared plus variance}}: the overall accuracy of an estimator.' },
    { id: 'bessel-correction', term: 'Bessel’s correction', def: 'Dividing by n − 1 instead of n in the sample variance, which makes it unbiased.' },
    { id: 'likelihood-function', term: 'Likelihood', def: 'The probability (or density) of the observed data, viewed as a function of the unknown parameters.' },
    { id: 'maximum-likelihood', term: 'Maximum likelihood estimate (MLE)', def: 'The parameter value that makes the observed data most probable. Usually found by maximising the log-likelihood.' },
    { id: 'confidence-interval', term: 'Confidence interval', def: 'An interval computed from data by a procedure that captures the true parameter in a stated fraction (say 95%) of repeated samples.' },
    { id: 't-distribution', term: 'Student t distribution', def: 'The distribution of {{(\\bar X-\\mu)/(s/\\sqrt n)|x bar minus mu over s over root n}} for normal data: like the normal but with heavier tails, set by n − 1 degrees of freedom.' },
    { id: 'bootstrap', term: 'Bootstrap', def: 'Estimating the sampling variability of a statistic by recomputing it on many resamples (with replacement) of the data itself.' },
  ],
  formulas: [
    { name: 'Sample mean and variance', tex: R`\bar x=\frac1n\sum x_i,\qquad s^2=\frac1{n-1}\sum(x_i-\bar x)^2`, say: 'x bar is the average; s squared is the sum of squared deviations over n minus 1' },
    { name: 'MSE', tex: R`\mathbb E[(\hat\theta-\theta)^2]=\text{bias}^2+\operatorname{Var}\hat\theta`, say: 'mean squared error equals bias squared plus variance' },
    { name: 'z interval', tex: R`\bar x\pm z_{1-\alpha/2}\,\frac{\sigma}{\sqrt n}`, say: 'x bar plus or minus z times sigma over root n' },
    { name: 't interval', tex: R`\bar x\pm t_{n-1,\,1-\alpha/2}\,\frac{s}{\sqrt n}`, say: 'x bar plus or minus t with n minus 1 degrees of freedom times s over root n' },
    { name: 'Proportion', tex: R`\hat p\pm1.96\sqrt{\frac{\hat p(1-\hat p)}n}`, say: 'p hat plus or minus 1.96 root p hat times 1 minus p hat over n' },
    { name: 'MLE', tex: R`\hat\theta=\arg\max_\theta\ \ell(\theta),\quad\ell=\sum_i\ln f(x_i;\theta)`, say: 'theta hat maximises the log-likelihood, the sum of log f of x i' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'You measure a resistor 25 times and get an average of 99.6 Ω. What is its true resistance? How sure can you be?',
      scene: scene([0, 21], [8, 12], ciItems(intervals(20, 25, 0.95, 'z', 61)), 'Twenty confidence intervals around a dashed true value, one of them in red missing it.', { xLabel: 'repeat of the experiment', yLabel: 'interval' }),
      teaser: R`You cannot know it exactly, but you can give a range with a guarantee about the method: a 95% confidence interval. The picture shows 20 repeats of the same experiment; each interval moves with its data, and about 1 in 20 misses the true value (red). This topic is about turning data into estimates with honest error bars.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: estimators and their errors',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Probability (4.1–4.5) goes from a known distribution to data. Statistics goes backwards: from data to the unknown distribution. This topic uses the standard error and the CLT (4.5); tests (4.7), regression (4.8) and Bayesian inference (4.9) extend it.' },
          ],
        },
        {
          id: 'estimators',
          title: 'Estimators are random',
          blocks: [
            { type: 'p', text: R`An [[estimator]] {{\hat\theta|theta hat}} is a formula applied to data, like {{\bar x|x bar}} for μ. A different sample gives a different value, so {{\hat\theta|theta hat}} has a sampling distribution, with a mean and a spread. Its standard deviation is the standard error (4.5).` },
          ],
        },
        {
          id: 'bias',
          title: 'Bias, variance and MSE',
          blocks: [
            { type: 'p', text: R`[[bias|Bias]] is the average error {{\mathbb E\hat\theta-\theta|E theta hat minus theta}}; variance is the scatter. The [[mean-squared-error|mean squared error]] is {{\text{bias}^2+\text{variance}|bias squared plus variance}}. A small bias can be worth a large drop in variance (shrinkage, regularisation, 4.8).` },
            { type: 'p', text: R`The sample mean is unbiased. The variance with divisor n is biased low by the factor {{(n-1)/n|n minus 1 over n}}: deviations from {{\bar x|x bar}} are smaller than from μ. [[bessel-correction|Bessel’s correction]], dividing by {{n-1|n minus 1}}, fixes it.` },
          ],
        },
        {
          id: 'mle',
          title: 'Maximum likelihood',
          blocks: [
            { type: 'p', text: R`A general recipe: write the [[likelihood-function|likelihood]] {{L(\theta)=\prod f(x_i;\theta)|L of theta, the product of f of x i}}, the probability of the data for each θ, and choose the θ that maximises it: the [[maximum-likelihood|MLE]]. Maximise the log-likelihood {{\ell=\sum\ln f(x_i;\theta)|ell, the sum of log f}} instead (a sum is easier, and safer numerically).` },
            { type: 'p', text: R`Examples: for a coin, {{\hat p=k/n|p hat equals k over n}}; for exponential data, {{\hat\lambda=1/\bar x|lambda hat equals 1 over x bar}}; for normal data, {{\hat\mu=\bar x|mu hat equals x bar}}. For large n, MLEs are nearly unbiased, nearly normal, and as precise as possible; the curvature of ℓ gives their standard error.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: what the 95% in a confidence interval means, why the sample variance divides by n − 1, and maximum likelihood for a coin.', anims: [coverageAnim(), biasAnim(), likelihoodAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-mean', prompt: 'A 95% confidence interval is [9.2, 10.8]. Which statement is right?', answer: { kind: 'mc', options: ['μ is in [9.2, 10.8] with probability 0.95', '95% of the data lie in [9.2, 10.8]', 'The procedure that made it captures μ in 95% of repeated samples', 'μ = 10 for sure'], correct: 2 }, explain: 'μ is fixed; the interval is random. The 95% describes the method.' },
        { id: 'rc-bias', prompt: 'Dividing by n in the sample variance gives estimates that are on average…', answer: { kind: 'mc', options: ['Too large', 'Too small', 'Exactly right', 'Infinite'], correct: 1 }, explain: 'By the factor (n − 1)/n.' },
        { id: 'rc-mle', prompt: 'A coin shows 30 heads in 120 flips. The MLE of p is…', answer: { kind: 'mc', options: ['0.5', '0.25', '0.3', '0.75'], correct: 1 }, explain: 'k/n = 30/120.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: confidence intervals',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'z',
          title: 'Building an interval',
          blocks: [
            { type: 'p', text: R`By the CLT, {{\bar X|X bar}} is about normal with sd {{\sigma/\sqrt n|sigma over root n}}, so it lands within {{1.96\sigma/\sqrt n|1.96 sigma over root n}} of μ 95% of the time. Turn that around: the [[confidence-interval|interval]] {{\bar x\pm1.96\sigma/\sqrt n|x bar plus or minus 1.96 sigma over root n}} contains μ for 95% of samples. Other levels use other quantiles: 1.645 for 90%, 2.576 for 99%.` },
            { type: 'p', text: 'Interpretation: before sampling, the interval has a 95% chance of catching μ. After sampling, this particular interval either contains μ or not; 95% is a property of the method. (A Bayesian credible interval, 4.9, does make a probability statement about μ itself.)' },
          ],
        },
        {
          id: 't',
          title: 'Unknown σ: the t distribution',
          blocks: [
            { type: 'p', text: R`Usually σ is unknown and replaced by s. That adds uncertainty: for normal data {{(\bar X-\mu)/(s/\sqrt n)|x bar minus mu over s over root n}} has the [[t-distribution|t distribution]] with {{n-1|n minus 1}} degrees of freedom, with heavier tails than the normal. Use {{t_{n-1,0.975}|the t quantile}}: 2.78 for n = 5, 2.26 for n = 10, 2.05 for n = 30, approaching 1.96.` },
          ],
        },
        {
          id: 'prop',
          title: 'Proportions and margins of error',
          blocks: [
            { type: 'p', text: R`For a proportion, {{\hat p\pm1.96\sqrt{\hat p(1-\hat p)/n}|p hat plus or minus 1.96 root p hat 1 minus p hat over n}}. With {{n=1000|n equals 1000}} and {{\hat p\approx0.5|p hat near one half}} the margin is about ±3%, whatever the population size. (For small n or p near 0 or 1, use the Wilson interval instead.)` },
            { type: 'p', text: 'A margin of error covers random sampling error only. Biased samples (only people who answer phones, only patients who stayed in the study) are not fixed by a larger n.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: ciLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'You take samples of only 5 measurements and use x̄ ± 1.96·s/√5 as a “95%” interval, with s from the same 5 values. In the long run, how often does it contain the true mean?',
      answer: { kind: 'mc', options: ['About 95%', 'About 88%', 'About 99%', 'About 50%'], correct: 1 },
      reveal: tReveal(),
      explain: R`With 5 values, s is often much smaller than σ, making the interval too narrow. The correct multiplier comes from the t distribution with 4 degrees of freedom, 2.78 instead of 1.96. Using 1.96 gives only about 88% coverage.`,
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
          title: 'Numerical MLE and the bootstrap',
          blocks: [
            { type: 'p', text: R`Most likelihoods have no closed-form maximum. Minimise {{-\ell(\theta)|minus the log-likelihood}} with an optimiser (6.14); the inverse Hessian at the optimum approximates the covariance matrix of the estimates. Always work with log-likelihoods: a product of 1000 densities underflows to 0.` },
            { type: 'p', text: R`The [[bootstrap]] needs no formula: resample the data with replacement B times (say 2000), recompute the statistic each time, and use the spread of those values as its standard error, or their 2.5% and 97.5% percentiles as an interval. It works for medians, ratios, fitted parameters, anything you can compute.` },
            { type: 'note', kind: 'compsci', text: 'The bootstrap trades thinking for computing: 2000 recomputations of a cheap statistic take milliseconds. It struggles with very small samples and with extremes (like the maximum).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import stats\n\nx = np.array([99.1, 100.4, 99.8, 98.9, 100.2, 99.5, 99.9, 100.6, 99.3, 99.7])\nn = len(x)\nm, s = x.mean(), x.std(ddof=1)\nt = stats.t.ppf(0.975, n - 1)                 # 2.262\nprint(m - t * s / np.sqrt(n), m + t * s / np.sqrt(n))   # about 99.31 to 100.17\n\n# bootstrap interval for the median\nrng = np.random.default_rng(0)\nmeds = np.median(rng.choice(x, size=(5000, n), replace=True), axis=1)\nprint(np.percentile(meds, [2.5, 97.5]))", say: 'Ten resistor readings: mean 99.74, sample sd 0.6. The t quantile for 9 degrees of freedom is 2.262, giving a 95 percent interval of about 99.31 to 100.17 ohms. Then a bootstrap: resample the 10 values with replacement 5000 times, take each median, and use the 2.5 and 97.5 percentiles as an interval for the median.' },
            { type: 'note', kind: 'python', text: 'stats.t.interval(0.95, n - 1, loc=m, scale=s/np.sqrt(n)) does the t interval in one call; scipy.stats.bootstrap automates resampling.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Saying “μ is in this interval with 95% probability” (frequentist intervals do not mean that).',
                'Using 1.96 with s for small samples instead of the t quantile.',
                'Reporting the sample sd s as the uncertainty of the mean (it should be s/√n).',
                'Believing a big sample removes bias from a non-random sample.',
                'Maximising a product of densities directly and getting underflow.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Model calibration: physical constants and material parameters are fitted by maximum likelihood with error bars.' },
            { type: 'p', text: 'Benchmarking: run times vary; report a mean with a confidence interval (or a bootstrap interval for the median).' },
            { type: 'p', text: 'Clinical trials and A/B tests report effects with confidence intervals, not just yes/no.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Estimators are random; judge them by bias, variance and MSE = bias² + variance.',
                'Sample variance divides by n − 1 to be unbiased.',
                'MLE: maximise the log-likelihood; its curvature gives the standard error.',
                'CI: estimate ± quantile × SE; use t for small samples with unknown σ; 95% is about the procedure.',
                'Bootstrap: resample to get standard errors and intervals for anything.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Ten readings have {{\bar x=99.74|x bar equals 99.74}} and {{s=0.60|s equals 0.60}}. Find a 95% confidence interval for the true value.`,
      lines: [
        { tex: R`\operatorname{SE}=\frac{s}{\sqrt n}=\frac{0.60}{\sqrt{10}}\approx0.190`, say: 'the standard error is 0.60 over root 10, about 0.190', why: 'Uncertainty of the mean, not of one reading.' },
        { tex: R`t_{9,\,0.975}=2.262`, say: 't with 9 degrees of freedom at 0.975 is 2.262', why: 'σ unknown and n small: use t, not 1.96.' },
        { tex: R`99.74\pm2.262(0.190)=99.74\pm0.43`, say: '99.74 plus or minus 0.43', why: 'Half-width = quantile × SE.' },
        { tex: R`[99.31,\ 100.17]`, say: 'from 99.31 to 100.17', why: 'The nominal 100 Ω is inside: the data are consistent with it.' },
      ],
      takeaway: 'CI = estimate ± (t or z quantile) × standard error. Use t when σ is estimated from a small sample.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-z',
          prompt: R`{{\bar x=20|x bar equals 20}}, known {{\sigma=4|sigma equals 4}}, {{n=16|n equals 16}}. What is the upper end of the 95% z interval?`,
          answer: { kind: 'numeric', value: 21.96, absTol: 1e-6 },
          hints: ['SE = 4/√16 = 1.', 'Half-width 1.96 × 1.', '20 + 1.96.'],
          solution: [{ tex: R`20+1.96\cdot\frac{4}{4}=21.96`, say: '20 plus 1.96 equals 21.96', why: 'Interval [18.04, 21.96].' }],
          solutionFinal: '21.96',
          truth: '20 + Rational(196,100)*4/sqrt(16)',
        },
        {
          id: 'yt-mle',
          prompt: 'Waiting times are exponential. Ten observed waits average 2.5 minutes. What is the MLE of the rate λ (per minute)?',
          answer: { kind: 'numeric', value: 0.4, absTol: 1e-9 },
          hints: ['ℓ(λ) = n ln λ − λΣx.', 'Set dℓ/dλ = n/λ − Σx = 0.', 'λ̂ = 1/x̄.'],
          solution: [{ tex: R`\hat\lambda=\frac1{\bar x}=\frac1{2.5}=0.4`, say: 'lambda hat equals 1 over 2.5, which is 0.4', why: 'Rate is the reciprocal of the mean wait.' }],
          solutionFinal: '0.4',
          truth: '1/Rational(5,2)',
        },
        {
          id: 'yt-s2',
          prompt: 'Find the sample variance s² (divisor n − 1) of 2, 4, 6.',
          answer: { kind: 'numeric', value: 4, absTol: 1e-9 },
          hints: ['Mean 4.', 'Squared deviations 4, 0, 4: sum 8.', 'Divide by n − 1 = 2.'],
          solution: [{ tex: R`s^2=\frac{4+0+4}{2}=4`, say: 's squared equals 8 over 2, which is 4', why: 'Dividing by 3 would give 2.67.' }],
          solutionFinal: '4',
          truth: '((2-4)**2 + 0 + (6-4)**2) / 2',
        },
        {
          id: 'yt-margin',
          prompt: 'A poll of 400 people finds 50% support. What is the 95% margin of error (as a proportion)?',
          answer: { kind: 'numeric', value: 0.049, absTol: 1e-3 },
          hints: ['SE = √(0.5 × 0.5/400).', 'That is 0.025.', '1.96 × 0.025.'],
          solution: [{ tex: R`1.96\sqrt{\frac{0.25}{400}}=0.049`, say: '1.96 times root of 0.25 over 400 equals 0.049', why: 'About ±5 percentage points.' }],
          solutionFinal: '0.049',
          truth: 'Rational(196,100)*sqrt(Rational(1,4)/400)',
        },
        {
          id: 'yt-width',
          prompt: 'To make a confidence interval 3 times narrower (same confidence), the sample size must grow by a factor of…',
          answer: { kind: 'numeric', value: 9, absTol: 1e-9 },
          hints: ['Width ∝ 1/√n.', '√n must triple.', 'n × 9.'],
          solution: [{ tex: R`(\sqrt{9})=3`, say: 'root 9 is 3', why: 'Precision is expensive.' }],
          solutionFinal: '9',
          truth: '3**2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-tint',
        title: 'A t confidence interval',
        prompt: 'Write `t_interval(x, conf=0.95)` returning (low, high) for the mean of a sample x, using the sample sd (ddof=1) and the t quantile from scipy.stats.t.ppf.',
        starter: 'import numpy as np\n\ndef t_interval(x, conf=0.95):\n    x = np.asarray(x, float)\n    m, s = x.mean(), x.std()\n    return m - 1.96 * s, m + 1.96 * s\n',
        solution: 'import numpy as np\nfrom scipy import stats\n\ndef t_interval(x, conf=0.95):\n    x = np.asarray(x, float)\n    n = len(x)\n    m, s = x.mean(), x.std(ddof=1)\n    q = stats.t.ppf(1 - (1 - conf) / 2, n - 1)\n    h = q * s / np.sqrt(n)\n    return float(m - h), float(m + h)\n',
        tests: [
          'import numpy as np',
          'from scipy import stats',
          'def test_resistor():',
          '    x = [99.1, 100.4, 99.8, 98.9, 100.2, 99.5, 99.9, 100.6, 99.3, 99.7]',
          '    lo, hi = t_interval(x)',
          '    ref = stats.t.interval(0.95, 9, loc=np.mean(x), scale=np.std(x, ddof=1) / np.sqrt(10))',
          '    assert abs(lo - ref[0]) < 1e-9 and abs(hi - ref[1]) < 1e-9',
          'def test_coverage():',
          '    rng = np.random.default_rng(0)',
          '    hits = 0',
          '    for _ in range(2000):',
          '        lo, hi = t_interval(rng.normal(5, 2, 5))',
          '        hits += lo <= 5 <= hi',
          '    assert 0.93 < hits / 2000 < 0.97',
        ].join('\n'),
        hints: ['s = x.std(ddof=1).', 'q = stats.t.ppf(0.975, n − 1) for 95%.', 'Half-width q·s/√n.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to compute a bootstrap standard error of the median.',
      template: "import numpy as np\nrng = np.random.default_rng(0)\nx = rng.exponential(2.0, 60)\nB = 4000\nidx = rng.integers(0, len(x), size=(B, len(x)))\nmeds = np.median(x[⟦i⟧], axis=⟦a⟧)\nse = meds.std(ddof=1)\n",
      blanks: [
        { id: 'i', answers: ['idx'], check: 'exact', width: 4, hint: 'Each row of idx is one resample.' },
        { id: 'a', answers: ['1'], check: 'exact', width: 2, hint: 'Median within each resample (row).' },
      ],
      tests: ['def test_se():', '    assert meds.shape == (4000,)', '    assert 0.1 < se < 0.6'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Metrology', title: 'Calibration certificates', text: 'Instrument values are reported with expanded uncertainty: an interval at stated confidence.' },
        { field: 'Medicine', title: 'Clinical trials', text: 'Treatment effects are given as estimates with 95% confidence intervals.' },
        { field: 'Polling', title: 'Margins of error', text: 'Survey results carry ±3% for about 1000 responses.' },
        { field: 'Physics', title: 'Parameter fitting', text: 'Maximum likelihood fits give constants with standard errors from the curvature.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-z',
          title: 'z interval',
          difficulty: 'easy',
          prompt: 'Write `z_interval(mean, sigma, n, z=1.96)` returning (low, high).',
          starter: 'def z_interval(mean, sigma, n, z=1.96):\n    return mean - z * sigma, mean + z * sigma\n',
          solution: 'import math\n\ndef z_interval(mean, sigma, n, z=1.96):\n    h = z * sigma / math.sqrt(n)\n    return mean - h, mean + h\n',
          tests: ['def test_value():', '    lo, hi = z_interval(20, 4, 16)', '    assert abs(lo - 18.04) < 1e-12 and abs(hi - 21.96) < 1e-12'].join('\n'),
          hints: ['SE = σ/√n.', 'Half-width z·SE.', 'Return both ends.'],
        },
        {
          id: 'pb-wald',
          title: 'Interval for a proportion',
          difficulty: 'easy',
          prompt: 'Write `prop_interval(k, n, z=1.96)` returning the Wald interval p̂ ± z√(p̂(1 − p̂)/n), clipped to [0, 1].',
          starter: 'def prop_interval(k, n, z=1.96):\n    p = k / n\n    return p, p\n',
          solution: 'import math\n\ndef prop_interval(k, n, z=1.96):\n    p = k / n\n    h = z * math.sqrt(p * (1 - p) / n)\n    return max(0.0, p - h), min(1.0, p + h)\n',
          tests: ['def test_poll():', '    lo, hi = prop_interval(200, 400)', '    assert abs(hi - 0.549) < 1e-12 and abs(lo - 0.451) < 1e-12', 'def test_clip():', '    lo, hi = prop_interval(1, 10)', '    assert lo == 0.0'].join('\n'),
          hints: ['p̂ = k/n.', 'Half-width z·√(p̂(1 − p̂)/n).', 'Clip with max and min.'],
        },
        {
          id: 'pb-boot',
          title: 'Bootstrap percentile interval',
          difficulty: 'medium',
          prompt: 'Write `bootstrap_ci(x, stat, B=2000, conf=0.95, seed=0)` resampling x with replacement B times, applying stat (a function of a 1D array) to each resample, and returning the (lower, upper) percentiles at (1 − conf)/2 and 1 − (1 − conf)/2.',
          starter: 'import numpy as np\n\ndef bootstrap_ci(x, stat, B=2000, conf=0.95, seed=0):\n    v = stat(np.asarray(x))\n    return v, v\n',
          solution: 'import numpy as np\n\ndef bootstrap_ci(x, stat, B=2000, conf=0.95, seed=0):\n    x = np.asarray(x, float)\n    rng = np.random.default_rng(seed)\n    vals = np.array([stat(x[rng.integers(0, len(x), len(x))]) for _ in range(B)])\n    a = (1 - conf) / 2\n    lo, hi = np.percentile(vals, [100 * a, 100 * (1 - a)])\n    return float(lo), float(hi)\n',
          tests: ['import numpy as np', 'def test_mean():', '    rng = np.random.default_rng(1)', '    x = rng.normal(10, 2, 200)', '    lo, hi = bootstrap_ci(x, np.mean)', '    se = x.std(ddof=1) / np.sqrt(200)', '    assert abs((hi - lo) - 2 * 1.96 * se) < 0.15', '    assert lo < x.mean() < hi', 'def test_median():', '    x = np.arange(1.0, 102.0)', '    lo, hi = bootstrap_ci(x, np.median, B=1000, seed=2)', '    assert lo < 51 < hi'].join('\n'),
          hints: ['Indices: rng.integers(0, n, n) for each resample.', 'Apply stat to each resample.', 'np.percentile at 2.5 and 97.5.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Confidence intervals”: Introduction, Estimating a population proportion, Estimating a population mean (t intervals)', why: 'Graded practice building and interpreting intervals.' },
        { source: 'OpenIntro Statistics (free PDF)', item: 'Chapters 5–7 exercises (inference for proportions and means)', why: 'Many applied interval problems with solutions to odd numbers.' },
        { source: 'Seeing Theory (Brown University, interactive)', item: '“Frequentist Inference”: point estimation, confidence interval, bootstrapping', why: 'Interactive coverage simulations.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what makes a good estimator, how is a confidence interval built, what does “95%” mean, and when is the t distribution needed? Use the words "bias", "standard error" and "coverage".',
      quiz: [
        { id: 'qz-mse', prompt: 'An estimator with a small bias and a much smaller variance can have…', answer: { kind: 'mc', options: ['A lower MSE than an unbiased one', 'Infinite MSE', 'Zero MSE', 'No standard error'], correct: 0 }, explain: 'MSE = bias² + variance.' },
        { id: 'qz-t', prompt: 'As n grows, the t quantile for 95% approaches…', answer: { kind: 'mc', options: ['0', '1.645', '1.96', '2.576'], correct: 2 }, explain: 'The t distribution tends to the normal.' },
        { id: 'qz-boot', prompt: 'The bootstrap resamples…', answer: { kind: 'mc', options: ['A new population', 'The observed data, with replacement', 'The parameters', 'Only outliers'], correct: 1 }, explain: 'The sample stands in for the population.' },
      ],
    },
  ],
};

export default topic;
