/**
 * Probability and statistics 4.7 — Hypothesis testing and p-values.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';
import { histItems, normCdf, normInv, normPdf, normalSampler, rng } from '../../prob';

const R = String.raw;

/** Two-sided p-values of z-tests on null data (n = 20, σ = 1 known). */
function nullPvals(m: number, seed: number): number[] {
  const z = normalSampler(rng(seed));
  return Array.from({ length: m }, () => {
    let s = 0;
    for (let i = 0; i < 20; i++) s += z();
    const zz = s / Math.sqrt(20);
    return 2 * (1 - normCdf(Math.abs(zz)));
  });
}

// ------------------------------------------------------------------ animations

function pvalueAnim(): AnimationDef {
  const zObs = 2.3;
  const p = 2 * (1 - normCdf(zObs));
  const curve: SceneItem = { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 3 };
  return anim(
    'p-value',
    'A p-value is a tail area',
    [
      frame(scene([-4, 4], [0, 0.45], [curve], 'The standard normal curve: the null distribution of the test statistic.', { xLabel: 'z', yLabel: 'density' }), 'A drug trial. Null hypothesis: the drug does nothing. If so, the standardised difference z between groups follows this curve, centred at 0.', { tex: R`z=\frac{\bar x-\mu_0}{\sigma/\sqrt n}\ \sim\ N(0,1)\ \text{under }H_0`, say: 'z equals x bar minus mu 0 over sigma over root n, standard normal if the null hypothesis holds' }),
      frame(scene([-4, 4], [0, 0.45], [curve, { kind: 'vline', x: zObs, role: 'error', label: 'observed z = 2.3' }], 'The same curve with the observed value 2.3 marked.', { xLabel: 'z', yLabel: 'density' }), 'The trial gives z equals 2.3. Is that surprising if the drug does nothing?'),
      frame(scene([-4, 4], [0, 0.45], [{ kind: 'area', f: (x) => normPdf(x), from: zObs, to: 4, role: 'error', opacity: 0.5 }, { kind: 'area', f: (x) => normPdf(x), from: -4, to: -zObs, role: 'error', opacity: 0.5 }, curve, { kind: 'vline', x: zObs, role: 'error' }, { kind: 'vline', x: -zObs, role: 'error', dash: true }], 'Both tails beyond plus and minus 2.3 shaded.', { xLabel: 'z', yLabel: 'density' }), `The p-value is the probability, assuming the null, of a result at least this extreme in either direction: the two red tails, ${fmt(p, 2)}. Small p means the data would be unusual if the drug did nothing.`, { tex: R`p=P\big(\lvert Z\rvert\ge\lvert z_{\text{obs}}\rvert\ \big|\ H_0\big)`, say: 'p equals the probability that absolute Z is at least the observed absolute z, given the null hypothesis' }),
    ],
  );
}

function powerAnim(): AnimationDef {
  const zc = 1.96;
  const fr = (shift: number, cap: string, eq?: { tex: string; say: string }) => {
    const items: SceneItem[] = [
      { kind: 'area', f: (x) => normPdf(x), from: zc, to: 6, role: 'error', opacity: 0.55 },
      { kind: 'area', f: (x) => normPdf(x, shift), from: -3, to: zc, role: 'q-a', opacity: 0.35 },
      { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 2.5 },
      { kind: 'fn', f: (x) => normPdf(x, shift), role: 'q-a', width: 2.5 },
      { kind: 'vline', x: zc, role: 'muted', dash: true, label: 'reject if z > 1.96' },
    ];
    return frame(scene([-3.5, 6.5], [0, 0.45], items, 'Null and alternative curves with the rejection threshold, the type one error area in red and the type two error area in yellow.', { xLabel: 'z', yLabel: 'density' }), cap.replace('POW', fmt(1 - normCdf(zc - shift), 2)).replace('BETA', fmt(normCdf(zc - shift), 2)), eq);
  };
  return anim(
    'errors-power',
    'Two kinds of error, and power',
    [
      fr(2, 'Blue: z if the drug does nothing. Yellow: z if it has a real effect. Rejecting the null when z exceeds 1.96 makes a false alarm (red, type one error) 2.5 percent of the time on this side.', { tex: R`\alpha=P(\text{reject}\mid H_0),\quad\beta=P(\text{keep}\mid H_1)`, say: 'alpha is the probability of rejecting when the null is true, beta of keeping it when the alternative is true' }),
      fr(2, 'But a real effect can still give z below 1.96: a miss (yellow, type two error), probability BETA here. The power, the chance of detecting the effect, is only POW.'),
      fr(3.5, 'Quadruple the sample size: the alternative curve moves twice as far right (z grows like root n). Now the miss probability is BETA and the power POW. Power comes from sample size and effect size.', { tex: R`\text{power}=1-\beta`, say: 'power equals 1 minus beta' }),
    ],
  );
}

function multipleAnim(): AnimationDef {
  const ps = nullPvals(100, 91);
  const dots = (k: number, thr: number): SceneItem[] => ps.slice(0, k).map((p, i) => ({ kind: 'point' as const, at: [i + 1, p] as Pt, role: p < thr ? ('error' as const) : ('q-x' as const), r: p < thr ? 5 : 3 }));
  const count = (k: number, thr: number) => ps.slice(0, k).filter((p) => p < thr).length;
  return anim(
    'multiple-testing',
    'Test enough things and something “works”',
    [
      frame(scene([0, 21], [0, 1], [{ kind: 'hline', y: 0.05, role: 'error', dash: true, label: '0.05' }, ...dots(20, 0.05)], 'Twenty p-values scattered between 0 and 1 with a line at 0.05.', { xLabel: 'test number', yLabel: 'p-value' }), `20 jelly-bean colours tested for a link to acne. None has any effect: all data are pure noise. Still, ${count(20, 0.05)} of the 20 p-values fall below 0.05 (red). Expect about 1 in 20 by chance.`),
      frame(scene([0, 101], [0, 1], [{ kind: 'hline', y: 0.05, role: 'error', dash: true }, ...dots(100, 0.05)], 'A hundred p-values with several below the 0.05 line.', { xLabel: 'test number', yLabel: 'p-value' }), `100 null tests: ${count(100, 0.05)} “significant” results. Publish only those and the literature fills with false findings.`),
      frame(scene([0, 101], [0, 0.1], [{ kind: 'hline', y: 0.05, role: 'muted', dash: true, label: '0.05' }, { kind: 'hline', y: 0.0005, role: 'done', label: 'Bonferroni 0.05/100' }, ...dots(100, 0.0005).filter((it) => it.kind === 'point' && it.at[1] <= 0.1)], 'Zoom on small p-values with a much lower Bonferroni threshold line.', { xLabel: 'test number', yLabel: 'p-value' }), `Bonferroni: with m tests, require p below 0.05 over m. Here 0.0005: ${count(100, 0.0005)} false positives. The chance of any false alarm in the whole family stays at most 5 percent.`, { tex: R`\text{reject if }p<\alpha/m`, say: 'reject if p is below alpha over m' }),
    ],
  );
}

function uniformReveal(): AnimationDef {
  const ps = nullPvals(4000, 93);
  return anim(
    'null-pvalues',
    'p-values when nothing is going on',
    [100, 1000, 4000].map((m) =>
      frame(
        scene([0, 1], [0, 1.8], [...histItems(ps.slice(0, m), 0, 1, 20, 'q-x'), { kind: 'hline', y: 1, role: 'q-a', dash: true }], `Histogram of ${m} p-values from null experiments.`, { xLabel: 'p-value', yLabel: 'density' }),
        m === 4000
          ? `4000 null experiments: flat. Under the null hypothesis a p-value is uniform on 0 to 1, so P of p below 0.05 is exactly 0.05 (here ${fmt(ps.filter((p) => p < 0.05).length / 4000, 3)}). A p-value of 0.5 is no more “likely null” than one of 0.9.`
          : `${m} experiments where the null is true. The p-values spread evenly between 0 and 1.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const powerLab: SandboxDef = {
  id: 'power-lab',
  title: 'Planning a study: power',
  intro: R`A z-test of {{H_0:\mu=\mu_0|H 0, mu equals mu 0}}. The effect size d is the true difference in units of σ; with n observations the test statistic centres at {{d\sqrt n|d root n}} under the alternative. Red: false-alarm area α. Yellow: miss area β.`,
  choices: [{ id: 'sides', label: 'Test', init: 'two', options: [{ value: 'two', label: 'two-sided' }, { value: 'one', label: 'one-sided (greater)' }] }],
  sliders: [
    { id: 'd', label: 'effect size d', min: 0, max: 1.5, step: 0.01, init: 0.3, role: 'q-a' },
    { id: 'n', label: 'sample size n', min: 2, max: 300, step: 1, init: 50, role: 'q-x' },
    { id: 'alpha', label: 'α', min: 0.001, max: 0.2, step: 0.001, init: 0.05, role: 'error' },
  ],
  render: (s) => {
    const { d, alpha } = s.values;
    const n = Math.round(s.values.n);
    const shift = d * Math.sqrt(n);
    const two = s.choices.sides === 'two';
    const zc = normInv(1 - (two ? alpha / 2 : alpha));
    const power = 1 - normCdf(zc - shift) + (two ? normCdf(-zc - shift) : 0);
    const hi = Math.max(5, shift + 3.5);
    const items: SceneItem[] = [
      { kind: 'area', f: (x) => normPdf(x), from: zc, to: hi, role: 'error', opacity: 0.55 },
      ...(two ? [{ kind: 'area' as const, f: (x: number) => normPdf(x), from: -4, to: -zc, role: 'error' as const, opacity: 0.55 }] : []),
      { kind: 'area', f: (x) => normPdf(x, shift), from: two ? -zc : -4, to: zc, role: 'q-a', opacity: 0.3 },
      { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 2.5 },
      { kind: 'fn', f: (x) => normPdf(x, shift), role: 'q-a', width: 2.5 },
      { kind: 'vline', x: zc, role: 'muted', dash: true },
      ...(two ? [{ kind: 'vline' as const, x: -zc, role: 'muted' as const, dash: true }] : []),
    ];
    const zb = normInv(0.8);
    const n80 = Math.ceil(((zc + zb) / Math.max(d, 1e-6)) ** 2);
    const readouts: Readout[] = [
      { label: 'critical z', value: fmt(zc, 4), role: 'muted' },
      { label: 'power 1 − β', value: fmt(power, 3), role: 'q-a' },
      { label: 'n for 80% power', value: d > 0 ? `${n80}` : '∞', role: 'done' },
    ];
    return { scene: scene([-4, hi], [0, 0.45], items, `Null and alternative distributions for effect ${d} and n ${n}.`, { xLabel: 'z', yLabel: 'density' }), readouts };
  },
  tryThis: [
    'd = 0.2 (a small effect): how large must n be for 80% power?',
    'Set d = 0: the “power” equals α. A test of a non-existent effect still rejects α of the time.',
    'Lower α to 0.001: fewer false alarms, but power drops unless n grows.',
    'Compare one- and two-sided tests at the same α and n.',
  ],
};

// ------------------------------------------------------------------ topic

const topic: Topic = {
  id: 'ps-testing',
  course: 'prob',
  number: '4.7',
  title: 'Hypothesis testing and p-values',
  blurb: 'What a p-value is, and is not.',
  icon: 'p',
  prereqs: ['ps-estimation'],
  glossary: [
    { id: 'null-hypothesis', term: 'Null hypothesis H₀', def: 'The default “nothing is going on” claim to test against, such as “the drug has no effect” or “the coin is fair”.' },
    { id: 'alternative-hypothesis', term: 'Alternative hypothesis H₁', def: 'What you suspect instead, such as “the drug has some effect” (two-sided) or “it lowers blood pressure” (one-sided).' },
    { id: 'test-statistic', term: 'Test statistic', def: 'A number computed from data whose distribution is known if H₀ is true, such as z or t.' },
    { id: 'p-value', term: 'p-value', def: 'The probability, assuming H₀ is true, of data at least as extreme as those observed. Not the probability that H₀ is true.' },
    { id: 'significance-level', term: 'Significance level α', def: 'The false-alarm rate you accept, often 0.05: reject H₀ when p < α.' },
    { id: 'type-i-error', term: 'Type I error', def: 'Rejecting a true null hypothesis: a false alarm. Probability α.' },
    { id: 'type-ii-error', term: 'Type II error', def: 'Failing to reject a false null hypothesis: a miss. Probability β.' },
    { id: 'statistical-power', term: 'Power', def: '1 − β: the probability of detecting an effect that is really there. Grows with effect size, sample size and α.' },
    { id: 'multiple-testing', term: 'Multiple testing', def: 'Running many tests inflates the chance of false positives; corrections such as Bonferroni (α/m) or false-discovery-rate control compensate.' },
    { id: 'effect-size', term: 'Effect size', def: 'How big an effect is, in natural or standardised units (such as d = difference / σ). Significance says an effect is detectable, not that it is large.' },
    { id: 'permutation-test', term: 'Permutation test', def: 'A test that builds the null distribution by shuffling group labels many times and recomputing the statistic. Needs no normality assumption.' },
  ],
  formulas: [
    { name: 'z statistic', tex: R`z=\frac{\bar x-\mu_0}{\sigma/\sqrt n}`, say: 'z equals x bar minus mu 0 over sigma over root n' },
    { name: 't statistic', tex: R`t=\frac{\bar x-\mu_0}{s/\sqrt n}\sim t_{n-1}`, say: 't equals x bar minus mu 0 over s over root n, t distributed with n minus 1 degrees of freedom' },
    { name: 'Two-sided p-value', tex: R`p=2\big(1-\Phi(\lvert z\rvert)\big)`, say: 'p equals 2 times 1 minus Phi of absolute z' },
    { name: 'Two-sample t (Welch)', tex: R`t=\frac{\bar x_1-\bar x_2}{\sqrt{s_1^2/n_1+s_2^2/n_2}}`, say: 't equals the difference in means over root of s 1 squared over n 1 plus s 2 squared over n 2' },
    { name: 'Sample size for power', tex: R`n\approx\Big(\frac{z_{1-\alpha/2}+z_{1-\beta}}{d}\Big)^2`, say: 'n is about z 1 minus alpha over 2 plus z 1 minus beta, over d, squared' },
    { name: 'Bonferroni', tex: R`\text{reject if }p_i<\alpha/m`, say: 'reject if p i is below alpha over m' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A new drug lowers blood pressure by 4 mmHg more than placebo in a trial, with p = 0.02. Does that mean there is a 98% chance the drug works?',
      scene: scene([-4, 4], [0, 0.45], [{ kind: 'area', f: (x) => normPdf(x), from: 2.33, to: 4, role: 'error', opacity: 0.5 }, { kind: 'area', f: (x) => normPdf(x), from: -4, to: -2.33, role: 'error', opacity: 0.5 }, { kind: 'fn', f: (x) => normPdf(x), role: 'q-x', width: 3 }], 'A bell curve with both far tails shaded red, together about 2 percent.', { xLabel: 'test statistic if the drug did nothing', yLabel: 'density' }),
      teaser: R`No. p = 0.02 means: if the drug did nothing, a difference this large would turn up only 2% of the time (the red tails). That is evidence against “no effect”, but it is not the probability that the drug works, and it says nothing about whether 4 mmHg matters. p-values are the most used and most misread numbers in science.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the logic of a test',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Testing is the mirror image of confidence intervals (4.6): a 95% interval contains exactly the null values a 5% two-sided test would not reject. It uses the normal and t distributions (4.3, 4.6). Bayesian inference (4.9) offers a different answer to the same question.' },
          ],
        },
        {
          id: 'logic',
          title: 'Proof by unlikely data',
          blocks: [
            { type: 'p', text: R`State a [[null-hypothesis|null hypothesis]] H₀ (“no effect”) and an [[alternative-hypothesis|alternative]] H₁. Choose a [[test-statistic|test statistic]] whose distribution under H₀ you know, such as {{z=(\bar x-\mu_0)/(\sigma/\sqrt n)|z equals x bar minus mu 0 over sigma over root n}}. If the observed value would be very unusual under H₀, doubt H₀.` },
            { type: 'p', text: R`It is like proof by contradiction (0.6) with uncertainty: “if H₀ were true, data like these would be rare; we got them; so H₀ is doubtful.” Failing to reject is not proof that H₀ is true: absence of evidence is not evidence of absence, especially in small studies.` },
          ],
        },
        {
          id: 'pvalue',
          title: 'The p-value',
          blocks: [
            { type: 'p', text: R`The [[p-value]] is {{P(\text{data at least this extreme}\mid H_0)|the probability of data at least this extreme given the null}}. Two-sided for z: {{p=2(1-\Phi(\lvert z\rvert))|p equals 2 times 1 minus Phi of absolute z}}. With a [[significance-level|significance level]] α (often 0.05), reject H₀ when {{p<\alpha|p below alpha}}.` },
            {
              type: 'list',
              items: [
                'p is not P(H₀ is true). That needs a prior (4.9).',
                'p is not the probability the result is a fluke, nor 1 − p the probability of replication.',
                'p < 0.05 is not a law of nature; it is a convention. Report the p-value and the effect with its interval.',
              ],
            },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a p-value as a tail area, the two kinds of error and power, and what happens when you run many tests.', anims: [pvalueAnim(), powerAnim(), multipleAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-p', prompt: 'p = 0.03 means…', answer: { kind: 'mc', options: ['H₀ is true with probability 0.03', 'If H₀ were true, data this extreme would occur 3% of the time', 'The effect is small', 'The result will replicate 97% of the time'], correct: 1 }, explain: 'A probability of data given H₀, not of H₀ given data.' },
        { id: 'rc-fail', prompt: 'A small study finds p = 0.4. You should conclude…', answer: { kind: 'mc', options: ['There is no effect', 'The data are not strong evidence either way', 'The effect is negative', 'The study is wrong'], correct: 1 }, explain: 'Not rejecting is not proving H₀; the study may lack power.' },
        { id: 'rc-alpha', prompt: 'α = 0.05 is the probability of…', answer: { kind: 'mc', options: ['A miss', 'A false alarm when H₀ is true', 'H₀ being true', 'Replication'], correct: 1 }, explain: 'Type I error rate.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: errors, power and pitfalls',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'errors',
          title: 'Two kinds of error',
          blocks: [
            { type: 'p', text: R`A [[type-i-error|type I error]] rejects a true H₀ (a false alarm), with probability α. A [[type-ii-error|type II error]] keeps a false H₀ (a miss), with probability β. [[statistical-power|Power]] {{1-\beta|1 minus beta}} is the chance of detecting a real effect. Lowering α raises β, unless you collect more data.` },
            { type: 'p', text: R`For a z-test with [[effect-size|effect size]] {{d=(\mu-\mu_0)/\sigma|d equals mu minus mu 0 over sigma}}, the statistic centres at {{d\sqrt n|d root n}}. For 80% power at α = 0.05 (two-sided) you need {{n\approx(1.96+0.84)^2/d^2\approx7.85/d^2|n about 7.85 over d squared}}: 196 for a small effect d = 0.2, 32 for d = 0.5.` },
            { type: 'note', kind: 'pitfall', text: 'Underpowered studies that do reach p < 0.05 tend to overestimate the effect (the winner’s curse): only the lucky large estimates cross the line.' },
          ],
        },
        {
          id: 'multiple',
          title: 'Multiple testing and p-hacking',
          blocks: [
            { type: 'p', text: R`With m independent tests of true nulls, {{P(\text{at least one }p<0.05)=1-0.95^m|the probability of at least one false positive is 1 minus 0.95 to the m}}: 64% for m = 20. The Bonferroni correction tests each at α/m. False-discovery-rate methods (Benjamini–Hochberg) are less strict and standard in genomics.` },
            { type: 'p', text: '[[multiple-testing|Hidden multiple testing]] (“p-hacking”: trying several outcomes, subgroups, exclusions or stopping times and reporting the one that worked) has the same effect without anyone counting. Pre-registration and reporting every analysis are the remedies.' },
          ],
        },
        {
          id: 'sig',
          title: 'Significant is not important',
          blocks: [
            { type: 'p', text: 'With a million observations, a difference of 0.01 mmHg can be “highly significant” and medically meaningless. With 10 observations, a large and important effect can be “not significant”. Always report the effect size with a confidence interval (4.6); the interval shows both size and uncertainty.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: powerLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'You repeat an experiment thousands of times in a world where the null hypothesis is exactly true. What does the histogram of the p-values look like?',
      answer: { kind: 'mc', options: ['Piled up near 1', 'Flat (uniform) from 0 to 1', 'A bell centred at 0.5', 'Piled up near 0'], correct: 1 },
      reveal: uniformReveal(),
      explain: R`If H₀ is true, {{P(p\le a)=a|the probability that p is at most a equals a}} for every a; that is the definition of a uniform distribution, and exactly why rejecting at p < 0.05 gives a 5% false-alarm rate. A p-value near 1 is not evidence for H₀; under H₀ every value is equally likely. When there is a real effect, p-values pile up near 0.`,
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
          title: 'Common tests and simulation',
          blocks: [
            {
              type: 'list',
              items: [
                'One-sample t-test: is the mean equal to μ₀? (stats.ttest_1samp)',
                'Two-sample (Welch) t-test: do two groups differ in mean? (stats.ttest_ind with equal_var=False)',
                'Paired t-test: before vs after on the same subjects (stats.ttest_rel), which removes between-subject variation (4.4).',
                'Chi-squared test: do counts match expected frequencies? (stats.chisquare, stats.chi2_contingency)',
              ],
            },
            { type: 'p', text: R`When assumptions are doubtful, simulate the null. A [[permutation-test|permutation test]] shuffles the group labels thousands of times; the p-value is the fraction of shuffles with a difference at least as large as observed. It needs only exchangeability under H₀.` },
            { type: 'note', kind: 'compsci', text: 'With a simulated p-value from B shuffles, the smallest possible value is about 1/B, and the estimate itself has Monte Carlo error √(p(1 − p)/B). Use B ≥ 10 000 for small p.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import stats\n\nrng = np.random.default_rng(0)\ndrug = rng.normal(-8, 10, 40)        # change in blood pressure\nplacebo = rng.normal(-3, 10, 40)\nres = stats.ttest_ind(drug, placebo, equal_var=False)\nprint(res.statistic, res.pvalue)\n\n# permutation test of the same difference\nobs = drug.mean() - placebo.mean()\npooled = np.concatenate([drug, placebo])\ndiffs = []\nfor _ in range(10_000):\n    rng.shuffle(pooled)\n    diffs.append(pooled[:40].mean() - pooled[40:].mean())\nprint(np.mean(np.abs(diffs) >= abs(obs)))   # close to the t-test p-value", say: 'Simulate 40 patients on the drug and 40 on placebo, then run Welch’s two-sample t-test for the statistic and p-value. Then a permutation test: pool the 80 values, shuffle them 10 thousand times, split into two groups of 40, and record the differences of means. The fraction at least as large as the observed difference is close to the t-test p-value.' },
            { type: 'note', kind: 'python', text: 'scipy.stats tests return an object with .statistic and .pvalue. statsmodels.stats.multitest.multipletests applies Bonferroni or Benjamini–Hochberg corrections.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Reading p as the probability that H₀ is true.',
                'Treating p > 0.05 as proof of no effect.',
                'Testing many things and reporting only the significant ones.',
                'Ignoring effect size: significant ≠ important.',
                'Using an unpaired test on paired data (throws away power).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Comparing algorithms: run each on many random seeds and use a paired test on the same seeds before claiming one is faster or more accurate.' },
            { type: 'p', text: 'Genomics and particle physics test millions of hypotheses; physics demands 5σ (p ≈ 3 × 10⁻⁷) for a discovery partly for this reason.' },
            { type: 'p', text: 'A/B testing in web services runs continuous experiments, with sequential methods to allow early stopping without inflating α.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A test asks how surprising the data would be if H₀ were true; the p-value is that probability for data at least as extreme.',
                'Reject when p < α; α is the false-alarm rate, β the miss rate, 1 − β the power.',
                'Power grows with effect size and √n; plan n before collecting data.',
                'Many tests produce false positives; correct with Bonferroni or FDR, and avoid p-hacking.',
                'Report effect sizes with intervals; significance is not importance.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`A machine should fill 500 g bags. 36 bags give {{\bar x=497|x bar equals 497}} g; σ = 9 g is known from long experience. Test H₀: μ = 500 against a two-sided alternative at α = 0.05.`,
      lines: [
        { tex: R`\operatorname{SE}=\frac{9}{\sqrt{36}}=1.5`, say: 'the standard error is 9 over 6, which is 1.5', why: 'Spread of the sample mean.' },
        { tex: R`z=\frac{497-500}{1.5}=-2`, say: 'z equals minus 3 over 1.5, which is minus 2', why: 'Two standard errors below the target.' },
        { tex: R`p=2\big(1-\Phi(2)\big)\approx0.046`, say: 'p equals 2 times 1 minus Phi of 2, about 0.046', why: 'Both tails.' },
        { tex: R`p<0.05:\ \text{reject }H_0`, say: 'p is below 0.05, so reject the null hypothesis', why: 'Evidence the machine underfills, by about 3 g (95% CI 494.1 to 499.9 g).' },
      ],
      takeaway: 'Standardise the estimate under H₀, find the tail probability, compare with α, and report the effect with its interval.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-p2',
          prompt: 'A z-test gives z = 2. What is the two-sided p-value?',
          answer: { kind: 'numeric', value: 2 * (1 - normCdf(2)), absTol: 5e-4 },
          hints: ['p = 2(1 − Φ(2)).', 'Φ(2) ≈ 0.9772.', '2 × 0.0228.'],
          solution: [{ tex: R`p\approx0.0455`, say: 'p is about 0.0455', why: 'Just under 0.05.' }],
          solutionFinal: '0.0455',
          truth: '1 - erf(2/sqrt(2))',
        },
        {
          id: 'yt-one',
          prompt: 'A one-sided z-test (greater) gives z = 1.645. What is the p-value?',
          answer: { kind: 'numeric', value: 0.05, absTol: 1e-3 },
          hints: ['One tail only.', 'p = 1 − Φ(1.645).', 'The 95th percentile of the normal.'],
          solution: [{ tex: R`1-\Phi(1.645)\approx0.05`, say: '1 minus Phi of 1.645, about 0.05', why: 'The one-sided 5% critical value.' }],
          solutionFinal: '0.05',
          truth: 'Rational(1,2) - erf(Rational(1645,1000)/sqrt(2))/2',
        },
        {
          id: 'yt-expect',
          prompt: '20 independent tests are run at α = 0.05, and every null is true. How many false positives do you expect?',
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Each test is a false alarm with probability 0.05.', 'Linearity of expectation.', '20 × 0.05.'],
          solution: [{ tex: R`20\times0.05=1`, say: '20 times 0.05 equals 1', why: 'One “discovery” from pure noise.' }],
          solutionFinal: '1',
          truth: '20*Rational(5,100)',
        },
        {
          id: 'yt-any',
          prompt: 'For those 20 tests, what is the probability of at least one false positive?',
          answer: { kind: 'numeric', value: 1 - 0.95 ** 20, absTol: 1e-3 },
          hints: ['Complement: no false positives at all.', '0.95²⁰.', '1 − 0.95²⁰.'],
          solution: [{ tex: R`1-0.95^{20}\approx0.64`, say: '1 minus 0.95 to the 20, about 0.64', why: 'More likely than not.' }],
          solutionFinal: '0.6415',
          truth: '1 - Rational(95,100)**20',
        },
        {
          id: 'yt-bonf',
          prompt: 'With 10 tests and a family-wise α of 0.05, what is the Bonferroni threshold for each test?',
          answer: { kind: 'numeric', value: 0.005, absTol: 1e-9 },
          hints: ['α/m.', '0.05/10.', '0.005.'],
          solution: [{ tex: R`0.05/10=0.005`, say: '0.05 over 10 is 0.005', why: 'Conservative but simple.' }],
          solutionFinal: '0.005',
          truth: 'Rational(5,100)/10',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-ztest',
        title: 'A z-test',
        prompt: 'Write `z_test(xbar, mu0, sigma, n)` returning (z, two-sided p-value), using math.erf for Φ.',
        starter: 'import math\n\ndef z_test(xbar, mu0, sigma, n):\n    z = (xbar - mu0) / sigma\n    return z, 0.05\n',
        solution: 'import math\n\ndef z_test(xbar, mu0, sigma, n):\n    z = (xbar - mu0) / (sigma / math.sqrt(n))\n    Phi = 0.5 * (1 + math.erf(abs(z) / math.sqrt(2)))\n    return z, 2 * (1 - Phi)\n',
        tests: ['def test_bags():', '    z, p = z_test(497, 500, 9, 36)', '    assert abs(z + 2) < 1e-12 and abs(p - 0.0455003) < 1e-6', 'def test_null():', '    z, p = z_test(5, 5, 1, 10)', '    assert z == 0 and abs(p - 1) < 1e-12'].join('\n'),
        hints: ['SE = σ/√n.', 'Φ(z) = ½(1 + erf(z/√2)).', 'p = 2(1 − Φ(|z|)).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to run a paired t-test on before/after measurements.',
      template: "import numpy as np\nfrom scipy import stats\nrng = np.random.default_rng(4)\nbefore = rng.normal(140, 15, 25)\nafter = before - 4 + rng.normal(0, 5, 25)\nres = stats.⟦f⟧(before, after)\nd = before - after\nt_manual = d.mean() / (d.std(ddof=1) / np.sqrt(⟦n⟧))\n",
      blanks: [
        { id: 'f', answers: ['ttest_rel'], check: 'exact', width: 10, hint: 'Related (paired) samples.' },
        { id: 'n', answers: ['25', 'len(d)'], check: 'exact', width: 6, hint: 'Number of pairs.' },
      ],
      tests: ['def test_paired():', '    assert abs(res.statistic - t_manual) < 1e-9', '    assert res.pvalue < 0.01'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Medicine', title: 'Clinical trials', text: 'Pre-registered tests with planned power decide whether treatments are approved.' },
        { field: 'Physics', title: '5σ discoveries', text: 'The Higgs boson was announced when the background-only p-value fell below about 3 × 10⁻⁷.' },
        { field: 'Genomics', title: 'Genome-wide association', text: 'Millions of tests use p < 5 × 10⁻⁸ to control false positives.' },
        { field: 'Industry', title: 'A/B testing', text: 'Web companies test design changes on live traffic with power calculations and FDR control.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-bonf',
          title: 'Bonferroni correction',
          difficulty: 'easy',
          prompt: 'Write `bonferroni(pvals, alpha=0.05)` returning a list of booleans: True where p < alpha/m.',
          starter: 'def bonferroni(pvals, alpha=0.05):\n    return [p < alpha for p in pvals]\n',
          solution: 'def bonferroni(pvals, alpha=0.05):\n    m = len(pvals)\n    return [p < alpha / m for p in pvals]\n',
          tests: ['def test_values():', '    assert bonferroni([0.001, 0.02, 0.004, 0.3, 0.006]) == [True, False, True, False, True]'].join('\n'),
          hints: ['m = number of tests.', 'Threshold α/m.', 'Compare each p.'],
        },
        {
          id: 'pb-power',
          title: 'Power of a one-sided z-test',
          difficulty: 'easy',
          prompt: 'Write `power_z(d, n, alpha=0.05)` for a one-sided z-test with effect size d: power = 1 − Φ(z₁₋α − d√n). Use scipy.stats.norm.',
          starter: 'def power_z(d, n, alpha=0.05):\n    return 1 - alpha\n',
          solution: 'import math\nfrom scipy.stats import norm\n\ndef power_z(d, n, alpha=0.05):\n    return float(1 - norm.cdf(norm.ppf(1 - alpha) - d * math.sqrt(n)))\n',
          tests: ['def test_zero():', '    assert abs(power_z(0, 50) - 0.05) < 1e-12', 'def test_value():', '    assert abs(power_z(0.5, 25) - 0.8037649) < 1e-6'].join('\n'),
          hints: ['Critical value norm.ppf(1 − α).', 'Under H₁ the statistic centres at d√n.', 'Power = P(Z > critical − d√n).'],
        },
        {
          id: 'pb-perm',
          title: 'Permutation test',
          difficulty: 'medium',
          prompt: 'Write `permutation_test(a, b, B=5000, seed=0)` returning the two-sided p-value for a difference in means: the fraction of B label shuffles with |mean difference| ≥ the observed one. Count the observed arrangement too: return (count + 1)/(B + 1).',
          starter: 'import numpy as np\n\ndef permutation_test(a, b, B=5000, seed=0):\n    return 0.5\n',
          solution: 'import numpy as np\n\ndef permutation_test(a, b, B=5000, seed=0):\n    a, b = np.asarray(a, float), np.asarray(b, float)\n    obs = abs(a.mean() - b.mean())\n    pooled = np.concatenate([a, b])\n    rng = np.random.default_rng(seed)\n    count = 0\n    for _ in range(B):\n        rng.shuffle(pooled)\n        if abs(pooled[:len(a)].mean() - pooled[len(a):].mean()) >= obs - 1e-12:\n            count += 1\n    return (count + 1) / (B + 1)\n',
          tests: ['import numpy as np', 'def test_same():', '    rng = np.random.default_rng(1)', '    p = permutation_test(rng.normal(0, 1, 30), rng.normal(0, 1, 30), B=2000)', '    assert p > 0.05', 'def test_diff():', '    rng = np.random.default_rng(2)', '    p = permutation_test(rng.normal(0, 1, 30), rng.normal(1.2, 1, 30), B=2000)', '    assert p < 0.002', 'def test_range():', '    p = permutation_test([1, 2, 3], [4, 5, 6], B=500)', '    assert 0 < p <= 1'].join('\n'),
          hints: ['Observed |difference of means|.', 'Shuffle the pooled data, split at len(a), recompute.', 'Count shuffles at least as extreme; (count + 1)/(B + 1).'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Significance tests (hypothesis testing)”: The idea of significance tests, Error probabilities and power, Tests about a population mean', why: 'Graded practice on p-values, errors and power.' },
        { source: 'OpenIntro Statistics (free PDF)', item: 'Chapter 5.3 “Hypothesis testing for a proportion” and Chapter 7 “Inference for numerical data” exercises', why: 'Many applied testing problems.' },
        { source: 'The ASA Statement on p-Values (2016, free)', item: 'The six principles, plus the follow-up discussion', why: 'What p-values do and do not mean, from the American Statistical Association.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does a p-value measure, what are type I and type II errors, and why do multiple tests need correcting? Use the words "null hypothesis", "power" and "false positive".',
      quiz: [
        { id: 'qz-ci', prompt: 'A 95% CI for a mean difference is [0.5, 3.1]. A two-sided test of “difference = 0” at α = 0.05 would…', answer: { kind: 'mc', options: ['Reject', 'Not reject', 'Be impossible to tell', 'Give p = 0.95'], correct: 0 }, explain: '0 lies outside the interval.' },
        { id: 'qz-power', prompt: 'Which raises power?', answer: { kind: 'mc', options: ['Smaller n', 'Smaller effect', 'Larger n', 'Smaller α'], correct: 2 }, explain: 'The statistic centres at d√n.' },
        { id: 'qz-null', prompt: 'Under a true null, p-values are…', answer: { kind: 'mc', options: ['Mostly near 1', 'Uniform on [0, 1]', 'Mostly near 0', 'Normal'], correct: 1 }, explain: 'That is what makes α the false-alarm rate.' },
      ],
    },
  ],
};

export default topic;
