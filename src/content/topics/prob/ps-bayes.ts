/**
 * Probability and statistics 4.9 — Bayesian inference.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { betaPdf, mean, normalSampler, rng } from '../../prob';

const R = String.raw;

/** Equal-tailed credible interval of Beta(a, b) by a fine grid. */
function betaInterval(a: number, b: number, level = 0.95): [number, number] {
  const xs = range(0.0005, 0.9995, 2000);
  const ps = xs.map((x) => betaPdf(x, a, b));
  const tot = ps.reduce((s, v) => s + v, 0);
  let c = 0, lo = 0, hi = 1;
  const t1 = (1 - level) / 2, t2 = 1 - t1;
  for (let i = 0; i < xs.length; i++) { const prev = c; c += ps[i] / tot; if (prev < t1 && c >= t1) lo = xs[i]; if (prev < t2 && c >= t2) hi = xs[i]; }
  return [lo, hi];
}
const flips = (() => { const u = rng(12); return Array.from({ length: 200 }, () => (u() < 0.7 ? 1 : 0)); })();
const heads = (n: number) => flips.slice(0, n).reduce((s: number, v) => s + v, 0);

// ------------------------------------------------------------------ animations

function updateAnim(): AnimationDef {
  const ns = [0, 1, 5, 20, 100];
  return anim(
    'bayes-updating',
    'Learning from flips',
    ns.map((n) => {
      const k = heads(n), a = 2 + k, b = 2 + n - k;
      const [lo, hi] = betaInterval(a, b);
      const ymax = Math.max(...range(0.01, 0.99, 99).map((x) => betaPdf(x, a, b))) * 1.15;
      return frame(
        scene([0, 1], [0, Math.max(2, ymax)], [{ kind: 'area', f: (x) => betaPdf(x, a, b), from: lo, to: hi, role: 'q-a', opacity: 0.3 }, { kind: 'fn', f: (x) => betaPdf(x, a, b), role: 'q-a', width: 3, from: 0.001, to: 0.999 }, { kind: 'vline', x: 0.7, role: 'muted', dash: true }], `Belief about p after ${n} flips.`, { xLabel: 'p (chance of heads)', yLabel: 'density' }),
        n === 0
          ? 'A coin of unknown bias p. Before any flips, a gentle prior belief: Beta 2, 2, centred on one half but open to anything. The dashed line marks the true p, 0.7, unknown to us.'
          : n === 100
            ? `After 100 flips (${k} heads) the posterior is narrow: 95 percent credible interval ${fmt(lo, 2)} to ${fmt(hi, 2)}. The data have overwhelmed the prior.`
            : `After ${n} flip${n > 1 ? 's' : ''} (${k} head${k === 1 ? '' : 's'}): the posterior shifts and narrows. 95 percent credible interval ${fmt(lo, 2)} to ${fmt(hi, 2)}.`,
        n === 0 ? { tex: R`\text{Beta}(a,b)\ \xrightarrow{\ k\text{ heads},\ n-k\text{ tails}\ }\ \text{Beta}(a+k,\ b+n-k)`, say: 'Beta a, b becomes Beta a plus k, b plus n minus k after k heads and n minus k tails' } : undefined,
      );
    }),
  );
}

function productAnim(): AnimationDef {
  const prior = (x: number) => betaPdf(x, 4, 4);
  const lik = (x: number) => x ** 9 * (1 - x) ** 1;
  const likMax = lik(0.9);
  const post = (x: number) => betaPdf(x, 13, 5);
  const ymax = 4.2;
  return anim(
    'prior-times-likelihood',
    'Posterior = prior × likelihood',
    [
      frame(scene([0, 1], [0, ymax], [{ kind: 'fn', f: prior, role: 'q-x', width: 3 }], 'A prior curve centred at one half.', { xLabel: 'p', yLabel: 'density' }), 'Prior: what you believed before the data. Here Beta 4, 4: fairly sure the coin is close to fair.', { tex: R`p(\theta\mid D)\ \propto\ p(D\mid\theta)\,p(\theta)`, say: 'the posterior is proportional to the likelihood times the prior' }),
      frame(scene([0, 1], [0, ymax], [{ kind: 'fn', f: prior, role: 'q-x', width: 1.5, dash: true }, { kind: 'fn', f: (x) => (3 * lik(x)) / likMax, role: 'error', width: 3 }], 'The prior dashed and a likelihood curve peaking at 0.9.', { xLabel: 'p', yLabel: 'scaled' }), 'Data: 9 heads in 10 flips. The likelihood, p to the 9 times 1 minus p, says the data favour p near 0.9.'),
      frame(scene([0, 1], [0, ymax], [{ kind: 'fn', f: prior, role: 'q-x', width: 1.5, dash: true }, { kind: 'fn', f: (x) => (3 * lik(x)) / likMax, role: 'error', width: 1.5, dash: true }, { kind: 'fn', f: post, role: 'q-a', width: 3.5 }], 'The posterior curve peaking between the prior and the likelihood.', { xLabel: 'p', yLabel: 'density' }), `Multiply point by point and rescale to area 1: the posterior, Beta 13, 5, with mean ${fmt(13 / 18, 3)}. It is a compromise, pulled from 0.9 towards one half by the prior, and narrower than either.`),
    ],
  );
}

function mcmcAnim(): AnimationDef {
  const rho = 0.8;
  const logp = (x: number, y: number) => -(x * x - 2 * rho * x * y + y * y) / (2 * (1 - rho * rho));
  const u = rng(81), z = normalSampler(rng(82));
  const chain: Pt[] = [[-2.5, 2.5]];
  let acc = 0;
  for (let i = 0; i < 4000; i++) {
    const [x, y] = chain[chain.length - 1];
    const px = x + 0.6 * z(), py = y + 0.6 * z();
    if (Math.log(u()) < logp(px, py) - logp(x, y)) { chain.push([px, py]); acc++; } else chain.push([x, y]);
  }
  const contours: SceneItem = { kind: 'contour', f: (x, y) => Math.exp(logp(x, y)), levels: [0.05, 0.3, 0.7], role: 'muted', width: 1.5 };
  const S = (items: SceneItem[], alt: string) => scene([-3.5, 3.5], [-3.5, 3.5], [contours, ...items], alt, { size: [420, 420], xLabel: 'θ₁', yLabel: 'θ₂' });
  return anim(
    'metropolis',
    'MCMC: a random walk that samples the posterior',
    [
      frame(S([{ kind: 'polyline', points: chain.slice(0, 40), role: 'q-a', width: 1.5 }, ...chain.slice(0, 40).map((p) => ({ kind: 'point' as const, at: p, role: 'q-a' as const, r: 3 })), { kind: 'point', at: chain[0], role: 'error', r: 6, label: 'start', labelDir: 'ne' }], 'A zig-zag path of 40 steps from a corner into the contours.'), 'A posterior for two parameters (contours) that we can evaluate but not sample directly. Metropolis: propose a random step; always accept if it goes uphill, otherwise accept with probability equal to the density ratio. The first 40 steps walk in from a poor start.', { tex: R`\text{accept with prob. }\min\Big(1,\frac{p(\theta')}{p(\theta)}\Big)`, say: 'accept with probability the minimum of 1 and p of theta prime over p of theta' }),
      frame(S(chain.slice(50, 450).map((p) => ({ kind: 'point' as const, at: p, role: 'q-a' as const, r: 2 })), '400 chain positions scattered inside the contours.'), 'Drop the warm-up (burn-in) and keep going: 400 positions already fill the high-probability region in the right proportions.'),
      frame(S(chain.slice(50).map((p) => ({ kind: 'point' as const, at: p, role: 'q-a' as const, r: 1.4 })), 'Thousands of chain positions forming a dense tilted cloud.'), `4000 steps, ${fmt((100 * acc) / 4000, 2)} percent of proposals accepted. Averages over the cloud estimate posterior means: here ${fmt(mean(chain.slice(50).map((p) => p[0])), 2)} for θ₁ (true 0). Only ratios of the density were needed, never its normalising constant.`),
    ],
  );
}

function convergeReveal(): AnimationDef {
  const ns = [0, 10, 50, 200];
  return anim(
    'priors-converge',
    'Different priors, same data',
    ns.map((n) => {
      const k = heads(n);
      const A = [20 + k, 2 + n - k], B = [2 + k, 20 + n - k];
      const ymax = Math.max(...range(0.01, 0.99, 99).flatMap((x) => [betaPdf(x, A[0], A[1]), betaPdf(x, B[0], B[1])])) * 1.12;
      return frame(
        scene([0, 1], [0, ymax], [{ kind: 'fn', f: (x) => betaPdf(x, A[0], A[1]), role: 'error', width: 3, from: 0.001, to: 0.999 }, { kind: 'fn', f: (x) => betaPdf(x, B[0], B[1]), role: 'q-x', width: 3, from: 0.001, to: 0.999 }, { kind: 'vline', x: 0.7, role: 'muted', dash: true }], `Two posteriors after ${n} flips.`, { xLabel: 'p', yLabel: 'density' }),
        n === 0
          ? 'Two scientists with strong opposite priors: red is sure the coin favours heads (Beta 20, 2), blue that it favours tails (Beta 2, 20).'
          : n === 200
            ? `After 200 flips (${k} heads) the posterior means are ${fmt(A[0] / (A[0] + A[1]), 3)} and ${fmt(B[0] / (B[0] + B[1]), 3)}: practically the same. With enough data, honest priors stop mattering.`
            : `After ${n} flips (${k} heads): posterior means ${fmt(A[0] / (A[0] + A[1]), 3)} and ${fmt(B[0] / (B[0] + B[1]), 3)}. The data pull both towards the truth.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const betaLab: SandboxDef = {
  id: 'beta-lab',
  title: 'Beta–binomial updating',
  intro: R`Choose a Beta(a, b) prior for a success probability p, then the data: k successes in n trials. The posterior is Beta(a + k, b + n − k). Blue: prior. Red: likelihood (scaled). Yellow: posterior with its 95% credible interval shaded.`,
  sliders: [
    { id: 'a', label: 'prior a', min: 0.5, max: 30, step: 0.5, init: 2, role: 'q-x' },
    { id: 'b', label: 'prior b', min: 0.5, max: 30, step: 0.5, init: 2, role: 'q-x' },
    { id: 'n', label: 'trials n', min: 0, max: 200, step: 1, init: 20, role: 'error' },
    { id: 'k', label: 'successes k', min: 0, max: 200, step: 1, init: 14, role: 'error' },
  ],
  render: (s) => {
    const { a, b } = s.values;
    const n = Math.round(s.values.n), k = Math.min(Math.round(s.values.k), n);
    const pa = a + k, pb = b + n - k;
    const [lo, hi] = betaInterval(pa, pb);
    const xs = range(0.002, 0.998, 300);
    const ymax = Math.max(...xs.map((x) => Math.max(betaPdf(x, pa, pb), betaPdf(x, a, b)))) * 1.12;
    const lik = (x: number) => (n === 0 ? 1 : Math.exp(k * Math.log(x) + (n - k) * Math.log(1 - x) - (k > 0 && k < n ? k * Math.log(k / n) + (n - k) * Math.log(1 - k / n) : 0)));
    const items: SceneItem[] = [
      { kind: 'area', f: (x) => betaPdf(x, pa, pb), from: lo, to: hi, role: 'q-a', opacity: 0.3 },
      { kind: 'fn', f: (x) => betaPdf(x, a, b), role: 'q-x', width: 2, dash: true, from: 0.002, to: 0.998 },
      ...(n > 0 ? [{ kind: 'fn' as const, f: (x: number) => 0.8 * ymax * lik(x), role: 'error' as const, width: 1.5, dash: true, from: 0.002, to: 0.998 }] : []),
      { kind: 'fn', f: (x) => betaPdf(x, pa, pb), role: 'q-a', width: 3, from: 0.002, to: 0.998 },
    ];
    const readouts: Readout[] = [
      { label: 'posterior', value: `Beta(${fmt(pa, 3)}, ${fmt(pb, 3)})`, role: 'q-a' },
      { label: 'posterior mean', value: fmt(pa / (pa + pb), 3), role: 'q-a' },
      { label: '95% credible interval', value: `${fmt(lo, 3)} – ${fmt(hi, 3)}`, role: 'done' },
      { label: 'MLE k/n', value: n > 0 ? fmt(k / n, 3) : '—', role: 'error' },
    ];
    return { scene: scene([0, 1], [0, Math.max(ymax, 1)], items, `Prior Beta ${a}, ${b} updated with ${k} successes in ${n} trials.`, { xLabel: 'p', yLabel: 'density' }), readouts };
  },
  tryThis: [
    'n = 0: the posterior is the prior. Then add data and watch it move.',
    'A strong prior (a = b = 30) with 7 of 10: the posterior barely moves. With 140 of 200, it does.',
    '0 successes in 10 trials: the MLE says p = 0, the posterior with a = b = 1 says about 0.08. Which is more sensible?',
    'Compare the posterior mean with the MLE as n grows.',
  ],
};

// ------------------------------------------------------------------ topic

const topic: Topic = {
  id: 'ps-bayes',
  course: 'prob',
  number: '4.9',
  title: 'Bayesian inference',
  blurb: 'Priors, posteriors and MCMC intuition.',
  icon: '∝',
  prereqs: ['ps-regression'],
  glossary: [
    { id: 'prior', term: 'Prior', def: 'A probability distribution for an unknown parameter expressing what is believed before seeing the data.' },
    { id: 'posterior', term: 'Posterior', def: 'The updated distribution of the parameter after the data: proportional to likelihood × prior.' },
    { id: 'beta-dist', term: 'Beta distribution', def: 'A family of densities on [0, 1], {{\\propto p^{a-1}(1-p)^{b-1}|proportional to p to the a minus 1 times 1 minus p to the b minus 1}}, mean a/(a + b). The natural prior for a probability.' },
    { id: 'conjugate-prior', term: 'Conjugate prior', def: 'A prior whose posterior is in the same family, so updating just changes parameters: Beta for binomial data, normal for normal data with known variance, Gamma for Poisson rates.' },
    { id: 'credible-interval', term: 'Credible interval', def: 'An interval containing the parameter with a stated posterior probability, such as 95%. Unlike a confidence interval, it is a direct probability statement about the parameter.' },
    { id: 'map-estimate', term: 'MAP estimate', def: 'Maximum a posteriori: the peak of the posterior. With a flat prior it equals the MLE; with a Gaussian prior on regression coefficients it is ridge regression.' },
    { id: 'posterior-predictive', term: 'Posterior predictive', def: 'The distribution of a future observation, averaging the model’s predictions over the posterior uncertainty in the parameters.' },
    { id: 'mcmc', term: 'MCMC', def: 'Markov chain Monte Carlo: a random walk designed so that its long-run distribution is the posterior; averages along the chain estimate posterior quantities.' },
    { id: 'metropolis-algorithm', term: 'Metropolis algorithm', def: 'Propose θ′ near θ; accept with probability min(1, p(θ′)/p(θ)), otherwise stay. Needs only ratios of the unnormalised posterior.' },
    { id: 'burn-in', term: 'Burn-in', def: 'The early part of an MCMC run, before the chain has reached the high-probability region; it is discarded.' },
  ],
  formulas: [
    { name: 'Bayes for parameters', tex: R`p(\theta\mid D)=\frac{p(D\mid\theta)\,p(\theta)}{p(D)}\ \propto\ \text{likelihood}\times\text{prior}`, say: 'the posterior equals the likelihood times the prior over the evidence: proportional to likelihood times prior' },
    { name: 'Beta–binomial', tex: R`\text{Beta}(a,b)+(k\text{ of }n)\ \Rightarrow\ \text{Beta}(a+k,\ b+n-k)`, say: 'a Beta a, b prior with k successes in n trials gives Beta a plus k, b plus n minus k' },
    { name: 'Beta mean', tex: R`\mathbb E[p]=\frac{a}{a+b}`, say: 'the mean is a over a plus b' },
    { name: 'Normal–normal', tex: R`\mu_{\text{post}}=\frac{\mu_0/\tau^2+n\bar x/\sigma^2}{1/\tau^2+n/\sigma^2},\quad\frac1{\tau_{\text{post}}^2}=\frac1{\tau^2}+\frac n{\sigma^2}`, say: 'the posterior mean is the precision-weighted average of prior mean and data mean; precisions add' },
    { name: 'Metropolis acceptance', tex: R`\alpha=\min\Big(1,\frac{\tilde p(\theta')}{\tilde p(\theta)}\Big)`, say: 'accept with probability the minimum of 1 and the ratio of unnormalised posteriors' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A new drug cured 3 of 3 patients in a pilot. A frequentist estimate says the cure rate is 100%. Do you believe that?',
      scene: scene([0, 1], [0, 4.5], [{ kind: 'fn', f: (x) => betaPdf(x, 2, 2), role: 'q-x', width: 2, dash: true }, { kind: 'fn', f: (x) => betaPdf(x, 5, 2), role: 'q-a', width: 3.5 }, { kind: 'vline', x: 1, role: 'error', label: 'MLE = 1' }], 'A dashed prior curve and a posterior curve peaking near 0.8, with the estimate 1 marked at the right edge.', { xLabel: 'cure rate p', yLabel: 'density' }),
      teaser: R`Nobody does. Bayesian inference makes your prior belief explicit (dashed: most drugs work sometimes, rarely always) and updates it with the data by Bayes’ theorem. The posterior (yellow) is centred near 0.71, with plenty of uncertainty: three patients are not much. More data would sharpen it; with enough data the prior stops mattering.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: Bayes for parameters',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This is Bayes’ theorem (4.1) applied to unknown parameters instead of events, using likelihoods (4.6). It gives a different reading of intervals than 4.6–4.7, connects to ridge regression (4.8), and its computational engine, MCMC, is a Monte Carlo method (6.15) built on Markov chains (2.7).' },
          ],
        },
        {
          id: 'idea',
          title: 'Parameters as random',
          blocks: [
            { type: 'p', text: R`Treat an unknown parameter θ as uncertain and describe that uncertainty by a [[prior]] {{p(\theta)|p of theta}}. After data D, Bayes’ theorem gives the [[posterior]] {{p(\theta\mid D)\propto p(D\mid\theta)\,p(\theta)|p of theta given D, proportional to the likelihood times the prior}}. The denominator {{p(D)|p of D}} only rescales to area 1.` },
            { type: 'p', text: 'The posterior is the full answer: its mean or median is a point estimate, its spread is the uncertainty, and intervals and predictions come straight from it. Yesterday’s posterior is today’s prior: learning is sequential.' },
          ],
        },
        {
          id: 'beta',
          title: 'The Beta–binomial model',
          blocks: [
            { type: 'p', text: R`For a probability p, a [[beta-dist|Beta(a, b)]] prior {{\propto p^{a-1}(1-p)^{b-1}|proportional to p to the a minus 1, 1 minus p to the b minus 1}} times the binomial likelihood {{p^k(1-p)^{n-k}|p to the k, 1 minus p to the n minus k}} gives {{\text{Beta}(a+k,b+n-k)|Beta a plus k, b plus n minus k}}. Updating is addition: a [[conjugate-prior|conjugate prior]].` },
            { type: 'p', text: R`Read a and b as “prior pseudo-counts” of successes and failures. Beta(1, 1) is flat; Beta(2, 2) mildly favours the middle. The posterior mean {{(a+k)/(a+b+n)|a plus k over a plus b plus n}} sits between the prior mean and k/n, closer to k/n as n grows.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a posterior sharpening as coin flips arrive, the posterior as prior times likelihood, and MCMC sampling a two-parameter posterior.', anims: [updateAnim(), productAnim(), mcmcAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-post', prompt: 'Prior Beta(2, 2); data 7 successes in 10 trials. The posterior is…', answer: { kind: 'mc', options: ['Beta(7, 3)', 'Beta(9, 5)', 'Beta(9, 12)', 'Beta(2, 2)'], correct: 1 }, explain: 'Add successes to a and failures to b.' },
        { id: 'rc-prop', prompt: 'The posterior is proportional to…', answer: { kind: 'mc', options: ['Prior + likelihood', 'Prior × likelihood', 'Likelihood / prior', 'Prior only'], correct: 1 }, explain: 'Bayes’ theorem.' },
        { id: 'rc-much', prompt: 'As data accumulate, the influence of a (non-zero, sensible) prior…', answer: { kind: 'mc', options: ['Grows', 'Fades', 'Stays fixed', 'Becomes infinite'], correct: 1 }, explain: 'The likelihood dominates.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: using the posterior',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'summaries',
          title: 'Point estimates and intervals',
          blocks: [
            { type: 'p', text: R`Summaries: posterior mean, median, or the [[map-estimate|MAP]] (the peak). A 95% [[credible-interval|credible interval]] holds 95% of the posterior probability: “given the model and prior, p is between 0.55 and 0.83 with probability 0.95”. That is the statement people usually want, and it is not what a confidence interval says (4.6).` },
          ],
        },
        {
          id: 'normal',
          title: 'Normal data: precision-weighted averages',
          blocks: [
            { type: 'p', text: R`Measuring μ with normal noise σ, starting from a normal prior {{N(\mu_0,\tau^2)|normal with mean mu 0 and variance tau squared}}: the posterior is normal, with precisions (1/variance) adding: {{1/\tau_{\text{post}}^2=1/\tau^2+n/\sigma^2|1 over the posterior variance equals 1 over tau squared plus n over sigma squared}}. Its mean is the precision-weighted average of the prior mean and {{\bar x|x bar}}.` },
            { type: 'p', text: 'This is how a Kalman filter fuses a forecast with a measurement, and how weather models assimilate observations: trust each source in proportion to its precision.' },
          ],
        },
        {
          id: 'predict',
          title: 'Prediction and regularisation',
          blocks: [
            { type: 'p', text: R`The [[posterior-predictive|posterior predictive]] averages over parameter uncertainty: the chance the next flip is heads is the posterior mean of p, {{(a+k)/(a+b+n)|a plus k over a plus b plus n}}. With a flat prior and 0 heads in 10, this gives 1/12, not 0: Laplace’s rule of succession.` },
            { type: 'p', text: R`Priors regularise: a normal prior {{\beta\sim N(0,\tau^2I)|beta normal with mean 0}} on regression coefficients makes the MAP exactly ridge regression with {{\lambda=\sigma^2/\tau^2|lambda equals sigma squared over tau squared}} (4.8). Many “tricks” in machine learning are priors in disguise.` },
          ],
        },
        {
          id: 'choosing',
          title: 'Choosing priors',
          blocks: [
            { type: 'p', text: 'Use what is genuinely known (physical limits, earlier studies), state it openly, and check that conclusions are robust to reasonable alternatives (sensitivity analysis). Weakly informative priors rule out absurd values without dominating the data.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: betaLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Two scientists have strongly opposite priors about a coin: one thinks it heavily favours heads, the other tails. They both see the same 200 flips. Their posteriors…',
      answer: { kind: 'mc', options: ['Stay far apart', 'Swap places', 'End up nearly the same', 'Both become flat'], correct: 2 },
      reveal: convergeReveal(),
      explain: R`Each prior adds about 22 pseudo-flips; 200 real flips outweigh them. The posterior means {{(a+k)/(a+b+n)|a plus k over a plus b plus n}} differ by {{18/(222)\approx0.08|18 over 222}} at most and shrink further with more data. Bayesian inference is subjective at the start but converges when the data are informative.`,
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
          title: 'Grids and MCMC',
          blocks: [
            { type: 'p', text: R`One or two parameters: evaluate likelihood × prior on a grid, normalise, and read off everything. Beyond a few parameters a grid explodes ({{100^d|100 to the d}} points), and the normalising constant {{p(D)|p of D}} is an intractable integral.` },
            { type: 'p', text: R`[[mcmc|MCMC]] avoids both. The [[metropolis-algorithm|Metropolis algorithm]] proposes {{\theta'=\theta+\text{noise}|theta prime equals theta plus noise}} and accepts with probability {{\min(1,\tilde p(\theta')/\tilde p(\theta))|the minimum of 1 and the ratio}}; only ratios are needed, so {{p(D)|p of D}} cancels. The chain is a Markov chain whose steady state (2.7) is the posterior.` },
            {
              type: 'list',
              items: [
                'Discard the [[burn-in]]; start several chains from different points and check they agree.',
                'Tune the step size: aim for roughly 20–50% acceptance. Too small: slow crawl. Too large: almost every proposal rejected.',
                'Successive samples are correlated: the effective sample size is smaller than the number of steps (4.5).',
                'Modern samplers (Hamiltonian Monte Carlo, NUTS in Stan and PyMC) use gradients to move much more efficiently in many dimensions.',
              ],
            },
            { type: 'note', kind: 'compsci', text: 'Compute with log densities: products of many likelihood terms underflow. Accept if log(u) < log p̃(θ′) − log p̃(θ).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import stats\n\n# conjugate update: Beta(2, 2) prior, 14 successes in 20 trials\npost = stats.beta(2 + 14, 2 + 6)\nprint(post.mean(), post.interval(0.95))        # 0.667, about (0.47, 0.83)\n\n# Metropolis for the same posterior, on the log scale\ndef logp(p):\n    if not 0 < p < 1:\n        return -np.inf\n    return 15 * np.log(p) + 7 * np.log(1 - p)\n\nrng = np.random.default_rng(0)\nchain, p = [], 0.5\nfor _ in range(20_000):\n    q = p + rng.normal(0, 0.1)\n    if np.log(rng.random()) < logp(q) - logp(p):\n        p = q\n    chain.append(p)\nchain = np.array(chain[2000:])                 # drop burn-in\nprint(chain.mean(), np.percentile(chain, [2.5, 97.5]))   # matches the exact answer", say: 'The conjugate update gives a Beta 16, 8 posterior with mean 0.667 and 95 percent credible interval about 0.47 to 0.83. Then Metropolis on the log scale for the same posterior: propose a normal step of size 0.1, accept when log u is below the change in log density, run 20 thousand steps and drop the first 2 thousand. The chain’s mean and percentiles match the exact answer.' },
            { type: 'note', kind: 'python', text: 'For real models use PyMC, Stan (cmdstanpy) or NumPyro: you write the model, they run efficient samplers and convergence diagnostics.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Using a prior that rules out the truth (zero prior probability can never be updated).',
                'Hiding a strong prior instead of stating and testing it.',
                'Treating MCMC output as independent samples.',
                'Not checking convergence (one chain, no burn-in, no trace plot).',
                'Reading a credible interval as a confidence interval or the reverse.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Uncertainty quantification: calibrate simulation parameters against data and propagate the posterior to predictions.' },
            { type: 'p', text: 'Cosmology and epidemiology fit models with dozens of parameters by MCMC.' },
            { type: 'p', text: 'Robotics: Kalman and particle filters are sequential Bayesian updating in real time.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Posterior ∝ likelihood × prior; the posterior is the full answer.',
                'Conjugate pairs make updating easy: Beta(a, b) + k of n → Beta(a + k, b + n − k).',
                'Normal data: precisions add, means are precision-weighted.',
                'Credible intervals are direct probability statements; priors regularise (ridge = Gaussian prior).',
                'MCMC (Metropolis and beyond) samples posteriors using only density ratios.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`A sensor reads a temperature with noise sd σ = 2 °C. Your prior for the true temperature is N(20, 1²) (sd 1). One reading gives 24 °C. Find the posterior.`,
      lines: [
        { tex: R`\frac1{\tau_{\text{post}}^2}=\frac1{1}+\frac1{4}=\frac54\ \Rightarrow\ \tau_{\text{post}}^2=0.8`, say: 'the posterior precision is 1 plus one quarter, 5 quarters, so the posterior variance is 0.8', why: 'Precisions add.' },
        { tex: R`\mu_{\text{post}}=0.8\Big(\frac{20}{1}+\frac{24}{4}\Big)=0.8(26)=20.8`, say: 'the posterior mean is 0.8 times 20 plus 6, which is 20.8', why: 'Precision-weighted average: the prior is 4 times as precise as the reading.' },
        { tex: R`\theta\mid D\sim N(20.8,\ 0.894^2)`, say: 'the posterior is normal with mean 20.8 and sd 0.894', why: 'More certain than either source alone.' },
      ],
      takeaway: 'For normal–normal updating, add precisions, then average the means weighted by precision.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-mean',
          prompt: 'Prior Beta(2, 2); 7 successes in 10 trials. What is the posterior mean?',
          answer: { kind: 'numeric', value: 9 / 14, relTol: 1e-6 },
          hints: ['Posterior Beta(9, 5).', 'Mean a/(a + b).', '9/14.'],
          solution: [{ tex: R`\frac{9}{9+5}=\frac9{14}\approx0.643`, say: '9 over 14, about 0.643', why: 'Between the prior mean 0.5 and the MLE 0.7.' }],
          solutionFinal: '9/14',
          truth: 'Rational(2+7, 2+7+2+3)',
        },
        {
          id: 'yt-laplace',
          prompt: 'Flat prior Beta(1, 1); 0 successes in 10 trials. What is the posterior mean of p?',
          answer: { kind: 'numeric', value: 1 / 12, relTol: 1e-6 },
          hints: ['Posterior Beta(1, 11).', 'Mean 1/(1 + 11).', '1/12.'],
          solution: [{ tex: R`\frac{1}{12}\approx0.083`, say: 'one twelfth, about 0.083', why: 'Laplace’s rule of succession: never certain from finite data.' }],
          solutionFinal: '1/12',
          truth: 'Rational(1, 12)',
        },
        {
          id: 'yt-nn-mean',
          prompt: 'Prior N(0, 1); one observation x = 2 with noise variance 1. What is the posterior mean?',
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Equal precisions (1 and 1).', 'Average of 0 and 2 with equal weights.', '1.'],
          solution: [{ tex: R`\frac{0\cdot1+2\cdot1}{1+1}=1`, say: '0 plus 2, over 2, equals 1', why: 'Halfway: prior and data are equally trustworthy.' }],
          solutionFinal: '1',
          truth: '(0*1 + 2*1) / (1 + 1)',
        },
        {
          id: 'yt-nn-var',
          prompt: 'In the same problem, what is the posterior variance?',
          answer: { kind: 'numeric', value: 0.5, absTol: 1e-9 },
          hints: ['Precisions add: 1 + 1 = 2.', 'Variance is 1/precision.', '1/2.'],
          solution: [{ tex: R`\frac1{1+1}=0.5`, say: '1 over 2 is 0.5', why: 'Smaller than either alone.' }],
          solutionFinal: '1/2',
          truth: 'Rational(1, 2)',
        },
        {
          id: 'yt-metro',
          prompt: 'In Metropolis, a proposal has a higher posterior density than the current point. It is accepted with probability…',
          answer: { kind: 'mc', options: ['0', 'The density ratio', '1', '0.5'], correct: 2 },
          hints: ['α = min(1, p(θ′)/p(θ)).', 'The ratio is above 1.', 'min(1, ratio) = 1.'],
          solution: [{ tex: R`\min(1,\ \text{ratio}>1)=1`, say: 'the minimum of 1 and a ratio above 1 is 1', why: 'Uphill moves are always taken; downhill sometimes.' }],
          solutionFinal: '2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-beta',
        title: 'Beta–binomial update',
        prompt: 'Write `beta_update(a, b, k, n)` returning (a_post, b_post, posterior_mean) for a Beta(a, b) prior and k successes in n trials.',
        starter: 'def beta_update(a, b, k, n):\n    return a, b, a / (a + b)\n',
        solution: 'def beta_update(a, b, k, n):\n    a2, b2 = a + k, b + n - k\n    return a2, b2, a2 / (a2 + b2)\n',
        tests: ['def test_values():', '    a, b, m = beta_update(2, 2, 7, 10)', '    assert (a, b) == (9, 5) and abs(m - 9 / 14) < 1e-12', 'def test_laplace():', '    assert abs(beta_update(1, 1, 0, 10)[2] - 1 / 12) < 1e-12', 'def test_sequential():', '    a, b, _ = beta_update(1, 1, 3, 5)', '    a, b, _ = beta_update(a, b, 4, 5)', '    assert (a, b) == beta_update(1, 1, 7, 10)[:2]'].join('\n'),
        hints: ['Add successes to a.', 'Add failures n − k to b.', 'Mean a/(a + b).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to compute a posterior on a grid (prior Beta(2, 2), 14 successes in 20 trials).',
      template: "import numpy as np\np = np.linspace(0.0005, 0.9995, 2000)\nprior = p * (1 - p)\nlik = p**14 * (1 - p)**⟦f⟧\npost = prior * lik\npost = post / np.trapezoid(post, ⟦x⟧)\npost_mean = np.trapezoid(p * post, p)\n",
      blanks: [
        { id: 'f', answers: ['6'], check: 'exact', width: 3, hint: 'Failures: n − k.' },
        { id: 'x', answers: ['p'], check: 'exact', width: 2, hint: 'Integrate over the grid of p.' },
      ],
      tests: ['def test_mean():', '    assert abs(post_mean - 16 / 24) < 1e-4', '    assert abs(np.trapezoid(post, p) - 1) < 1e-9'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Medicine', title: 'Adaptive trials', text: 'Bayesian updating lets trials stop early or shift patients to the better arm.' },
        { field: 'Navigation', title: 'Kalman filters', text: 'GPS and robots fuse predictions and sensor readings by precision-weighted Bayes.' },
        { field: 'Cosmology', title: 'Parameter estimation', text: 'MCMC maps the posterior of cosmological parameters from the cosmic microwave background.' },
        { field: 'Machine learning', title: 'Uncertainty-aware models', text: 'Bayesian neural networks and Gaussian processes report how unsure their predictions are.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-nn',
          title: 'Normal–normal update',
          difficulty: 'easy',
          prompt: 'Write `normal_update(mu0, tau2, xbar, sigma2, n)` returning (posterior mean, posterior variance) for a N(mu0, tau2) prior and n observations with mean xbar and noise variance sigma2.',
          starter: 'def normal_update(mu0, tau2, xbar, sigma2, n):\n    return xbar, sigma2 / n\n',
          solution: 'def normal_update(mu0, tau2, xbar, sigma2, n):\n    prec = 1 / tau2 + n / sigma2\n    mean = (mu0 / tau2 + n * xbar / sigma2) / prec\n    return mean, 1 / prec\n',
          tests: ['def test_sensor():', '    m, v = normal_update(20, 1, 24, 4, 1)', '    assert abs(m - 20.8) < 1e-12 and abs(v - 0.8) < 1e-12', 'def test_many():', '    m, v = normal_update(0, 1, 5, 1, 1000)', '    assert abs(m - 5) < 0.01 and v < 0.001'].join('\n'),
          hints: ['Precision = 1/τ² + n/σ².', 'Mean = (μ₀/τ² + n x̄/σ²)/precision.', 'Variance = 1/precision.'],
        },
        {
          id: 'pb-grid',
          title: 'Grid posterior',
          difficulty: 'easy',
          prompt: 'Write `grid_posterior(grid, prior, lik)` returning the posterior on the grid normalised so it integrates to 1 with np.trapezoid.',
          starter: 'import numpy as np\n\ndef grid_posterior(grid, prior, lik):\n    return prior * lik\n',
          solution: 'import numpy as np\n\ndef grid_posterior(grid, prior, lik):\n    post = np.asarray(prior, float) * np.asarray(lik, float)\n    return post / np.trapezoid(post, grid)\n',
          tests: ['import numpy as np', 'def test_beta():', '    p = np.linspace(0, 1, 4001)', '    post = grid_posterior(p, np.ones_like(p), p**3 * (1 - p))', '    assert abs(np.trapezoid(post, p) - 1) < 1e-12', '    assert abs(np.trapezoid(p * post, p) - 4 / 6) < 1e-6'].join('\n'),
          hints: ['Multiply prior and likelihood.', 'np.trapezoid(post, grid) is the total.', 'Divide.'],
        },
        {
          id: 'pb-metro',
          title: 'Metropolis sampler',
          difficulty: 'medium',
          prompt: 'Write `metropolis(logp, x0, steps, step=1.0, seed=0)` for a 1D target with log density logp (unnormalised). Propose x + step·N(0, 1); accept if log(u) < logp(new) − logp(old). Return (samples array of length steps, acceptance rate).',
          starter: 'import numpy as np\n\ndef metropolis(logp, x0, steps, step=1.0, seed=0):\n    return np.full(steps, x0, float), 1.0\n',
          solution: 'import numpy as np\n\ndef metropolis(logp, x0, steps, step=1.0, seed=0):\n    rng = np.random.default_rng(seed)\n    x, lp = float(x0), logp(x0)\n    out = np.empty(steps)\n    acc = 0\n    for i in range(steps):\n        y = x + step * rng.standard_normal()\n        ly = logp(y)\n        if np.log(rng.random()) < ly - lp:\n            x, lp = y, ly\n            acc += 1\n        out[i] = x\n    return out, acc / steps\n',
          tests: ['import numpy as np', 'def test_normal():', '    s, a = metropolis(lambda x: -0.5 * (x - 3) ** 2 / 4, 0.0, 40_000, step=3.0, seed=1)', '    s = s[2000:]', '    assert abs(s.mean() - 3) < 0.1 and abs(s.std() - 2) < 0.1', '    assert 0.2 < a < 0.7', 'def test_small_step():', '    _, a = metropolis(lambda x: -0.5 * x * x, 0.0, 5000, step=0.05, seed=2)', '    assert a > 0.9'].join('\n'),
          hints: ['Keep the current log density to avoid recomputing it.', 'Accept: move; reject: stay (and still record x).', 'Count acceptances.'],
        },
      ],
      outside: [
        { source: 'Seeing Theory (Brown University, interactive)', item: '“Bayesian Inference”: Bayes’ theorem, likelihood function, prior to posterior', why: 'Interactive updating with immediate feedback.' },
        { source: 'Richard McElreath, “Statistical Rethinking” lectures (free on YouTube) and book exercises', item: 'Chapters 2–3 practice problems (grid approximation, sampling the posterior)', why: 'The most popular hands-on introduction to Bayesian modelling.' },
        { source: 'Allen Downey, “Think Bayes” (free online, Python)', item: 'Chapters 4–6 exercises (estimating proportions, counts, odds)', why: 'Bayesian problems solved in Python, step by step.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: how does Bayesian inference combine a prior with data, what does a credible interval mean, and why is MCMC needed? Use the words "posterior", "conjugate" and "Metropolis".',
      quiz: [
        { id: 'qz-map', prompt: 'With a flat prior, the MAP estimate equals…', answer: { kind: 'mc', options: ['The prior mean', 'The MLE', 'Zero', 'The posterior median always'], correct: 1 }, explain: 'Posterior ∝ likelihood when the prior is constant.' },
        { id: 'qz-ridge', prompt: 'A zero-mean Gaussian prior on regression coefficients gives a MAP estimate equal to…', answer: { kind: 'mc', options: ['Ordinary least squares', 'Ridge regression', 'Lasso', 'The median'], correct: 1 }, explain: 'The log prior is −‖β‖²/(2τ²).' },
        { id: 'qz-mcmc', prompt: 'Metropolis needs the posterior…', answer: { kind: 'mc', options: ['Fully normalised', 'Only up to a constant (ratios)', 'In closed form for its CDF', 'Only at its peak'], correct: 1 }, explain: 'p(D) cancels in the acceptance ratio.' },
      ],
    },
  ],
};

export default topic;
