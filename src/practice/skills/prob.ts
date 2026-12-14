/**
 * Practice skills for Course 4: Probability & statistics.
 * Answers that are decimals accept about three significant figures.
 */
import { choice, numeric } from '../build';
import { frac, m, wl } from '../fmt';
import { choose, normCdf, tInv } from '../../content/prob';
import type { Skill } from '../types';

const R = String.raw;
const d3 = (x: number) => +x.toPrecision(3);

export const probSkills: Skill[] = [
  // ------------------------------------------------------------------ basics
  {
    id: 'ps-basics.complement',
    topic: 'ps-basics',
    name: 'Complements: “at least one”',
    gen: (r) => {
      const k = r.int(2, 6), p = r.pick([2, 3, 4, 6]);
      const f = frac(p ** k - (p - 1) ** k, p ** k);
      return numeric({
        prompt: `An event has probability ${m(`\\tfrac1${p}`)} on each of ${k} independent tries. What is the probability it happens at least once?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `1 - (1 - Rational(1, ${p}))**${k}`,
        hint: 'P(at least once) = 1 − P(never).',
        solution: [wl(R`P(\text{never})=\left(\tfrac{${p - 1}}{${p}}\right)^{${k}}`, 'Independent misses multiply.'), wl(R`1-\left(\tfrac{${p - 1}}{${p}}\right)^{${k}}=${f.tex}`, 'Complement.')],
        mistakes: [{ value: k / p, say: 'Adding probabilities double-counts the overlaps (and can exceed 1). Use the complement.' }],
      });
    },
  },
  {
    id: 'ps-basics.union',
    topic: 'ps-basics',
    name: 'Addition rule',
    gen: (r) => {
      const A = r.int(2, 6), B = r.int(2, 6), AB = r.int(1, Math.min(A, B));
      const a = A / 10, b = B / 10, ab = AB / 10, u = (A + B - AB) / 10;
      return numeric({
        prompt: `${m(`P(A)=${a},\\ P(B)=${b},\\ P(A\\cap B)=${ab}`)}. Find ${m(R`P(A\cup B)`)}.`,
        value: u,
        truth: `Rational(${A}+${B}-${AB}, 10)`,
        hint: R`{{P(A\cup B)=P(A)+P(B)-P(A\cap B)|P of A or B equals P A plus P B minus P of both}}.`,
        solution: [wl(`${a}+${b}-${ab}=${u}`, 'Subtract the overlap counted twice.')],
        mistakes: [{ value: (A + B) / 10, say: 'The overlap is counted twice: subtract P(A ∩ B).' }],
      });
    },
  },
  {
    id: 'ps-basics.conditional',
    topic: 'ps-basics',
    name: 'Conditional probability from a table',
    gen: (r) => {
      const t = [[r.int(5, 40), r.int(5, 40)], [r.int(5, 40), r.int(5, 40)]];
      const col = t[0][0] + t[1][0];
      const f = frac(t[0][0], col);
      return numeric({
        prompt: `Of patients who tested positive (T) or negative, and are sick (S) or healthy: S&T ${t[0][0]}, S&not T ${t[0][1]}, healthy&T ${t[1][0]}, healthy&not T ${t[1][1]}. Find ${m('P(S\\mid T)')}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `Rational(${t[0][0]}, ${col})`,
        hint: 'Restrict to the T column: sick-and-positive over all positives.',
        solution: [wl(R`P(S\mid T)=\frac{${t[0][0]}}{${t[0][0]}+${t[1][0]}}=${f.tex}`, 'Condition = shrink the sample space to T.')],
        mistakes: [{ value: t[0][0] / (t[0][0] + t[0][1]), say: 'That is P(T | S): you divided by all sick people. Divide by all positives.' }],
      });
    },
  },
  {
    id: 'ps-basics.counting',
    topic: 'ps-basics',
    name: 'Counting: combinations',
    gen: (r) => {
      const nn = r.int(5, 12), k = r.int(2, 4);
      return numeric({
        prompt: `How many ways can you choose a team of ${k} from ${nn} people (order does not matter)?`,
        value: choose(nn, k),
        truth: `binomial(${nn}, ${k})`,
        hint: R`{{\binom nk=\frac{n!}{k!(n-k)!}|n choose k equals n factorial over k factorial times n minus k factorial}}.`,
        solution: [wl(R`\binom{${nn}}{${k}}=${choose(nn, k)}`, 'Ordered choices divided by k! orderings.')],
        mistakes: [{ value: choose(nn, k) * [1, 1, 2, 6, 24][k], say: 'That counts ordered selections. Divide by k! since order does not matter.' }],
      });
    },
  },
  // ------------------------------------------------------------------ random variables
  {
    id: 'ps-rv.expectation',
    topic: 'ps-rv',
    name: 'Expected value',
    gen: (r) => {
      const xs = [r.int(-3, 0), r.int(1, 3), r.int(4, 8)];
      const ws = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], W = ws[0] + ws[1] + ws[2];
      const e = frac(xs[0] * ws[0] + xs[1] * ws[1] + xs[2] * ws[2], W);
      return numeric({
        prompt: `X takes values ${m(xs.join(',\\ '))} with probabilities ${m(ws.map((w) => frac(w, W).tex).join(',\\ '))}. Find ${m('E[X]')}.`,
        value: e.value,
        typed: e.text,
        tex: e.tex,
        truth: `Rational(${xs[0] * ws[0] + xs[1] * ws[1] + xs[2] * ws[2]}, ${W})`,
        hint: R`{{E[X]=\sum x\,p(x)|E of X is the sum of x times p of x}}.`,
        solution: [wl(xs.map((x, i) => `${x < 0 ? `(${x})` : x}\\cdot${frac(ws[i], W).tex}`).join('+') + `=${e.tex}`, 'Probability-weighted average.')],
        mistakes: [{ value: (xs[0] + xs[1] + xs[2]) / 3, say: 'The values are not equally likely: weight each by its probability.' }],
      });
    },
  },
  {
    id: 'ps-rv.variance',
    topic: 'ps-rv',
    name: 'Variance',
    prereqs: ['ps-rv.expectation'],
    gen: (r) => {
      const a = r.int(0, 3), b = a + r.int(1, 4) * 2;
      // fair coin between a and b: variance ((b-a)/2)²
      const v = ((b - a) / 2) ** 2;
      return numeric({
        prompt: `X is ${a} or ${b}, each with probability ½. Find ${m('\\operatorname{Var}(X)')}.`,
        value: v,
        truth: `Rational(1,2)*(${a})**2 + Rational(1,2)*(${b})**2 - (Rational(${a}+${b}, 2))**2`,
        hint: R`{{\operatorname{Var}X=E[X^{2}]-(E[X])^{2}|Var X equals E of X squared minus E X squared}}.`,
        solution: [wl(`E[X]=${(a + b) / 2},\\ E[X^{2}]=${(a * a + b * b) / 2}`, 'Two expectations.'), wl(`${(a * a + b * b) / 2}-${((a + b) / 2) ** 2}=${v}`, 'Variance.')],
        mistakes: [{ value: (b - a) / 2, say: 'That is the standard deviation. Variance is its square.' }, { value: (a * a + b * b) / 2, say: 'Subtract (E[X])².' }],
      });
    },
  },
  {
    id: 'ps-rv.linearity',
    topic: 'ps-rv',
    name: 'Mean and variance of aX + b',
    prereqs: ['ps-rv.variance'],
    gen: (r) => {
      const mu = r.int(-5, 10), s2 = r.int(1, 9), a = r.nz(-4, 4), b = r.int(-6, 6);
      const ask = r.pick(['mean', 'var'] as const);
      return numeric({
        prompt: `${m(`E[X]=${mu},\\ \\operatorname{Var}(X)=${s2}`)}. Find ${m(ask === 'mean' ? `E[${a}X${b < 0 ? b : `+${b}`}]` : `\\operatorname{Var}(${a}X${b < 0 ? b : `+${b}`})`)}.`,
        value: ask === 'mean' ? a * mu + b : a * a * s2,
        truth: ask === 'mean' ? `(${a})*(${mu}) + (${b})` : `(${a})**2*${s2}`,
        hint: ask === 'mean' ? 'Expectation is linear.' : 'Shifts do not change spread; scaling by a multiplies variance by a².',
        solution: [wl(ask === 'mean' ? `${a}\\cdot${mu}${b < 0 ? b : `+${b}`}=${a * mu + b}` : `(${a})^{2}\\cdot${s2}=${a * a * s2}`, ask === 'mean' ? 'E[aX + b] = aE[X] + b.' : 'Var(aX + b) = a²Var X.')],
        mistakes: ask === 'mean' ? [{ value: a * mu, say: 'Add the constant b too.' }] : [{ value: a * s2, say: 'Variance scales by a², not a.' }, { value: a * a * s2 + b, say: 'Adding a constant does not change the variance.' }],
      });
    },
  },
  // ------------------------------------------------------------------ distributions
  {
    id: 'ps-distributions.binomial',
    topic: 'ps-distributions',
    name: 'Binomial probabilities',
    prereqs: ['ps-basics.counting'],
    gen: (r) => {
      const nn = r.int(3, 6), k = r.int(0, nn), p = r.pick([2, 3, 4]);
      const num = choose(nn, k) * (p - 1) ** (nn - k), den = p ** nn;
      const f = frac(num, den);
      return numeric({
        prompt: `A trial succeeds with probability ${m(`\\tfrac1${p}`)}. In ${nn} independent trials, what is the probability of exactly ${k} successes?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `binomial(${nn}, ${k})*Rational(1, ${p})**${k}*Rational(${p - 1}, ${p})**${nn - k}`,
        hint: R`{{\binom nk p^{k}(1-p)^{n-k}|n choose k, p to the k, 1 minus p to the n minus k}}.`,
        solution: [wl(R`\binom{${nn}}{${k}}\left(\tfrac1${p}\right)^{${k}}\left(\tfrac{${p - 1}}{${p}}\right)^{${nn - k}}=${f.tex}`, 'Count the arrangements, times the probability of each.')],
        mistakes: [{ value: (1 / p) ** k * ((p - 1) / p) ** (nn - k), say: `That is one particular order. Multiply by C(${nn}, ${k}) orderings.` }],
      });
    },
  },
  {
    id: 'ps-distributions.poisson',
    topic: 'ps-distributions',
    name: 'Poisson probabilities',
    gen: (r) => {
      const lam = r.int(1, 5), k = r.int(0, 4);
      const v = (Math.exp(-lam) * lam ** k) / [1, 1, 2, 6, 24][k];
      return numeric({
        prompt: `Events arrive at an average of ${lam} per hour (Poisson). What is the probability of exactly ${k} in one hour? (3 significant figures)`,
        value: v,
        typed: String(d3(v)),
        tex: R`\frac{${lam}^{${k}}e^{-${lam}}}{${k}!}\approx${d3(v)}`,
        truth: `${lam}**${k}*exp(-${lam})/factorial(${k})`,
        relTol: 6e-3,
        hint: R`{{P(k)=\frac{\lambda^{k}e^{-\lambda}}{k!}|P of k equals lambda to the k e to the minus lambda over k factorial}}.`,
        solution: [wl(R`\frac{${lam}^{${k}}e^{-${lam}}}{${k}!}\approx${d3(v)}`, 'Poisson formula.')],
        mistakes: k === 0 ? [] : [{ value: lam ** k * Math.exp(-lam), say: 'Divide by k!.' }],
      });
    },
  },
  {
    id: 'ps-distributions.normal',
    topic: 'ps-distributions',
    name: 'Normal probabilities',
    gen: (r) => {
      const mu = 10 * r.int(5, 15), s = r.pick([5, 10, 15, 2]), z = r.pick([1, 2, -1, -2, 1.5, 0.5]);
      const x = mu + z * s;
      const above = r.u() < 0.5;
      const v = above ? 1 - normCdf(z) : normCdf(z);
      return numeric({
        prompt: `${m(`X\\sim N(${mu},\\ ${s}^{2})`)}. Find ${m(`P(X${above ? '>' : '<'}${x})`)}. (3 decimal places)`,
        value: v,
        typed: v.toFixed(3),
        tex: v.toFixed(4),
        truth: `${above ? '1 - ' : ''}(1 + erf(Rational(${Math.round(z * 10)}, 10)/sqrt(2)))/2`,
        absTol: 1.5e-3,
        hint: R`Standardise: {{z=(x-\mu)/\sigma|z equals x minus mu over sigma}}, then use Φ(z).`,
        solution: [wl(`z=\\frac{${x}-${mu}}{${s}}=${z}`, 'Standardise.'), wl(`${above ? `1-\\Phi(${z})` : `\\Phi(${z})`}=${v.toFixed(4)}`, 'Normal table.')],
        mistakes: [{ value: 1 - v, say: `Check the direction: you computed P(X ${above ? '<' : '>'} ${x}).` }],
      });
    },
  },
  {
    id: 'ps-distributions.exponential',
    topic: 'ps-distributions',
    name: 'Exponential waiting times',
    gen: (r) => {
      const mean = r.int(2, 10), t = r.int(1, 10);
      const v = Math.exp(-t / mean);
      return numeric({
        prompt: `Waiting times are exponential with mean ${mean} min. What is the probability of waiting more than ${t} min? (3 significant figures)`,
        value: v,
        typed: `e^(-${t}/${mean})`,
        tex: R`e^{-${t}/${mean}}\approx${d3(v)}`,
        truth: `exp(-Rational(${t}, ${mean}))`,
        relTol: 6e-3,
        hint: R`{{P(T>t)=e^{-t/\text{mean}}|P of T greater than t equals e to the minus t over the mean}}.`,
        solution: [wl(R`e^{-${t}/${mean}}\approx${d3(v)}`, 'Rate λ = 1/mean.')],
        mistakes: [{ value: 1 - v, say: 'That is P(T < t). The question asks for longer than t.' }, { value: Math.exp(-t * mean), say: 'The rate is 1/mean: exponent −t/mean.' }],
      });
    },
  },
  // ------------------------------------------------------------------ joint
  {
    id: 'ps-joint.covariance',
    topic: 'ps-joint',
    name: 'Variance of a sum',
    prereqs: ['ps-rv.linearity'],
    gen: (r) => {
      const vx = r.int(1, 9), vy = r.int(1, 9), c = r.int(-2, 2);
      const sign = r.pick([1, -1]);
      const v = vx + vy + 2 * sign * c;
      return numeric({
        prompt: `${m(`\\operatorname{Var}X=${vx},\\ \\operatorname{Var}Y=${vy},\\ \\operatorname{Cov}(X,Y)=${c}`)}. Find ${m(`\\operatorname{Var}(X${sign > 0 ? '+' : '-'}Y)`)}.`,
        value: v,
        truth: `${vx} + ${vy} + 2*(${sign})*(${c})`,
        hint: R`{{\operatorname{Var}(X\pm Y)=\operatorname{Var}X+\operatorname{Var}Y\pm2\operatorname{Cov}|Var of X plus or minus Y equals the sum of variances plus or minus 2 Cov}}.`,
        solution: [wl(`${vx}+${vy}${sign > 0 ? '+' : '-'}2(${c})=${v}`, 'Variances always add; the covariance term carries the sign.')],
        mistakes: [{ value: vx + sign * vy, say: 'Variances add even for X − Y (the minus sign is squared).' }, ...(c !== 0 ? [{ value: vx + vy, say: 'X and Y are correlated: include the 2 Cov term.' }] : [])],
      });
    },
  },
  {
    id: 'ps-joint.correlation',
    topic: 'ps-joint',
    name: 'Correlation coefficient',
    gen: (r) => {
      const sx = r.int(1, 5), sy = r.int(1, 5), rho = r.pick([-0.8, -0.5, 0, 0.25, 0.5, 0.6, 0.9]);
      const c = Math.round(rho * sx * sy * 100) / 100;
      const rr = c / (sx * sy);
      return numeric({
        prompt: `${m(`\\operatorname{Cov}(X,Y)=${c},\\ \\sigma_X=${sx},\\ \\sigma_Y=${sy}`)}. Find the correlation ${m('\\rho')}.`,
        value: rr,
        truth: `Rational(${Math.round(c * 100)}, 100)/(${sx}*${sy})`,
        hint: R`{{\rho=\frac{\operatorname{Cov}}{\sigma_X\sigma_Y}|rho equals Cov over sigma X sigma Y}}.`,
        solution: [wl(R`\rho=\frac{${c}}{${sx}\cdot${sy}}=${+rr.toFixed(4)}`, 'Always between −1 and 1.')],
        mistakes: [{ value: c / (sx * sx * sy * sy), say: 'Divide by the standard deviations, not the variances.' }],
      });
    },
  },
  {
    id: 'ps-joint.independence',
    topic: 'ps-joint',
    name: 'Independence and zero correlation',
    gen: (r) => {
      const c = r.pick([
        { q: 'X and Y are independent. Is Cov(X, Y) = 0?', right: 'Yes, always', why: 'Independence gives E[XY] = E[X]E[Y].' },
        { q: 'Cov(X, Y) = 0. Are X and Y independent?', right: 'Not necessarily', why: 'Example: X uniform on [−1, 1], Y = X²: uncorrelated but Y is a function of X.' },
        { q: 'X is standard normal and Y = X². Is Cov(X, Y) = 0?', right: 'Yes, always', why: 'E[X³] = 0 by symmetry, so Cov = E[X³] − E[X]E[X²] = 0 — though they are dependent.' },
        { q: '(X, Y) is jointly normal with Cov(X, Y) = 0. Are X and Y independent?', right: 'Yes, always', why: 'For jointly normal variables, uncorrelated implies independent.' },
      ]);
      return choice(r, {
        prompt: c.q,
        correct: c.right,
        wrong: [{ text: c.right === 'Yes, always' ? 'Not necessarily' : 'Yes, always', say: c.why }],
        hint: 'Independence ⇒ zero covariance, but the converse needs extra structure.',
        solution: [wl(R`\operatorname{Cov}=E[XY]-E[X]E[Y]`, c.why)],
      });
    },
  },
  // ------------------------------------------------------------------ CLT
  {
    id: 'ps-clt.se',
    topic: 'ps-clt',
    name: 'Standard error of a mean',
    gen: (r) => {
      const s = r.pick([2, 3, 5, 10, 12, 20]), nn = r.pick([4, 9, 16, 25, 36, 100]);
      return numeric({
        prompt: `Measurements have standard deviation ${s}. What is the standard deviation of the mean of ${nn} of them?`,
        value: s / Math.sqrt(nn),
        typed: frac(s, Math.sqrt(nn)).text,
        tex: frac(s, Math.sqrt(nn)).tex,
        truth: `${s}/sqrt(${nn})`,
        hint: R`{{\sigma/\sqrt n|sigma over root n}}.`,
        solution: [wl(R`\frac{${s}}{\sqrt{${nn}}}=${frac(s, Math.sqrt(nn)).tex}`, 'Variances of independent terms add; dividing by n shrinks the variance by n.')],
        mistakes: [{ value: s / nn, say: 'Divide by √n, not n: averaging n values reduces the spread by √n.' }],
      });
    },
  },
  {
    id: 'ps-clt.approx',
    topic: 'ps-clt',
    name: 'Normal approximation to a sum',
    prereqs: ['ps-clt.se', 'ps-distributions.normal'],
    gen: (r) => {
      const nn = r.pick([100, 400, 2500]), z = r.pick([1, 2, -1, -2]);
      const mu = nn / 2, s = Math.sqrt(nn) / 2;
      const k = mu + z * s;
      const v = 1 - normCdf(z);
      return numeric({
        prompt: `A fair coin is tossed ${nn} times. Using the normal approximation (no continuity correction), estimate ${m(`P(\\text{heads}>${k})`)}. (3 decimal places)`,
        value: v,
        typed: v.toFixed(3),
        tex: v.toFixed(4),
        truth: `1 - (1 + erf((${k} - ${mu})/${s}/sqrt(2)))/2`,
        absTol: 1.5e-3,
        hint: R`Heads has mean {{n/2|n over 2}} and sd {{\sqrt n/2|root n over 2}}.`,
        solution: [wl(R`\mu=${mu},\ \sigma=${s},\ z=\frac{${k}-${mu}}{${s}}=${z}`, 'Standardise.'), wl(`1-\\Phi(${z})\\approx${v.toFixed(4)}`, 'Upper tail.')],
        mistakes: [{ value: 1 - v, say: 'You found the lower tail. The question asks for more than.' }],
      });
    },
  },
  {
    id: 'ps-clt.samplesize',
    topic: 'ps-clt',
    name: 'How many samples for a given accuracy?',
    prereqs: ['ps-clt.se'],
    gen: (r) => {
      const f = r.pick([2, 3, 4, 10]);
      return numeric({
        prompt: `You want the standard error of a mean to be ${f} times smaller. By what factor must the sample size grow?`,
        value: f * f,
        truth: `${f}**2`,
        hint: 'SE ∝ 1/√n.',
        solution: [wl(R`\frac{1}{\sqrt{${f * f}}}=\frac1{${f}}`, `n must grow by ${f}² = ${f * f}.`)],
        mistakes: [{ value: f, say: 'The SE shrinks like 1/√n, so you need f² times as many samples.' }],
      });
    },
  },
  // ------------------------------------------------------------------ estimation
  {
    id: 'ps-estimation.ci',
    topic: 'ps-estimation',
    name: 'Confidence intervals',
    prereqs: ['ps-clt.se'],
    gen: (r) => {
      const xbar = r.int(20, 80), s = r.pick([4, 6, 10, 12]), nn = r.pick([16, 36, 64, 100]);
      const z = r.pick([{ c: 95, z: 1.96 }, { c: 90, z: 1.645 }, { c: 99, z: 2.576 }]);
      const half = (z.z * s) / Math.sqrt(nn);
      const upper = r.u() < 0.5;
      const v = upper ? xbar + half : xbar - half;
      return numeric({
        prompt: `A sample of ${nn} has mean ${xbar}; σ = ${s} is known. Give the ${upper ? 'upper' : 'lower'} end of the ${z.c}% confidence interval.`,
        value: v,
        typed: String(+v.toFixed(4)),
        tex: String(+v.toFixed(4)),
        truth: `${xbar} ${upper ? '+' : '-'} Rational(${Math.round(z.z * 1000)}, 1000)*${s}/sqrt(${nn})`,
        absTol: 0.01,
        hint: R`{{\bar x\pm z^{*}\sigma/\sqrt n|x bar plus or minus z star sigma over root n}} with z* = ${z.z}.`,
        solution: [wl(R`${z.z}\cdot\frac{${s}}{\sqrt{${nn}}}=${+half.toFixed(4)}`, 'Margin of error.'), wl(`${xbar}${upper ? '+' : '-'}${+half.toFixed(4)}=${+v.toFixed(4)}`, 'Interval end.')],
        mistakes: [{ value: upper ? xbar + z.z * s : xbar - z.z * s, say: 'Use the standard error σ/√n, not σ.' }],
      });
    },
  },
  {
    id: 'ps-estimation.tcrit',
    topic: 'ps-estimation',
    name: 'Small samples: the t interval',
    prereqs: ['ps-estimation.ci'],
    gen: (r) => {
      const nn = r.pick([5, 10, 15, 20]), s = r.int(2, 8), xbar = r.int(10, 50);
      const t = tInv(0.975, nn - 1);
      const half = (t * s) / Math.sqrt(nn);
      return numeric({
        prompt: `n = ${nn}, sample mean ${xbar}, sample sd ${s}. The 95% t critical value with ${nn - 1} degrees of freedom is ${t.toFixed(3)}. What is the margin of error? (2 decimal places)`,
        value: half,
        typed: half.toFixed(2),
        tex: half.toFixed(3),
        truth: `Rational(${Math.round(t * 1000)}, 1000)*${s}/sqrt(${nn})`,
        absTol: 0.01,
        hint: R`{{t^{*}s/\sqrt n|t star s over root n}}.`,
        solution: [wl(R`${t.toFixed(3)}\cdot\frac{${s}}{\sqrt{${nn}}}\approx${half.toFixed(3)}`, 'Same shape as the z interval, wider critical value.')],
        mistakes: [{ value: (1.96 * s) / Math.sqrt(nn), say: 'With a small sample and estimated s, use the t value, not 1.96.' }],
      });
    },
  },
  {
    id: 'ps-estimation.mle',
    topic: 'ps-estimation',
    name: 'Maximum likelihood estimates',
    gen: (r) => {
      const kind = r.pick(['coin', 'poisson', 'exp'] as const);
      if (kind === 'coin') {
        const nn = r.int(10, 50), k = r.int(1, nn - 1);
        const f = frac(k, nn);
        return numeric({ prompt: `A coin shows ${k} heads in ${nn} tosses. What is the maximum likelihood estimate of p?`, value: f.value, typed: f.text, tex: f.tex, truth: `Rational(${k}, ${nn})`, hint: R`Maximise {{p^{k}(1-p)^{n-k}|p to the k times 1 minus p to the n minus k}}: set the derivative of its log to 0.`, solution: [wl(R`\frac{k}{p}-\frac{n-k}{1-p}=0\Rightarrow\hat p=\frac{${k}}{${nn}}`, 'The sample proportion.')] });
      }
      const xs = [r.int(0, 6), r.int(0, 6), r.int(0, 6), r.int(1, 6)];
      const S = xs.reduce((a, b) => a + b, 0);
      if (kind === 'poisson') {
        const f = frac(S, 4);
        return numeric({ prompt: `Poisson counts ${m(xs.join(',\\ '))}. What is the MLE of λ?`, value: f.value, typed: f.text, tex: f.tex, truth: `Rational(${S}, 4)`, hint: 'For a Poisson the MLE is the sample mean.', solution: [wl(R`\hat\lambda=\bar x=\frac{${S}}{4}=${f.tex}`, 'Derivative of the log-likelihood: Σx/λ − n = 0.')] });
      }
      const f = frac(4, S);
      return numeric({ prompt: `Exponential waiting times ${m(xs.join(',\\ '))}. What is the MLE of the rate λ?`, value: f.value, typed: f.text, tex: f.tex, truth: `Rational(4, ${S})`, hint: R`Log-likelihood {{n\ln\lambda-\lambda\sum x|n log lambda minus lambda sum x}}.`, solution: [wl(R`\hat\lambda=\frac{n}{\sum x}=\frac{4}{${S}}=${f.tex}`, 'One over the sample mean.')], mistakes: [{ value: S / 4, say: 'That estimates the mean waiting time; the rate is its reciprocal.' }] });
    },
  },
  // ------------------------------------------------------------------ testing
  {
    id: 'ps-testing.z',
    topic: 'ps-testing',
    name: 'Test statistics',
    prereqs: ['ps-clt.se'],
    gen: (r) => {
      const mu0 = r.int(50, 100), s = r.pick([10, 12, 15, 20]), nn = r.pick([16, 25, 36, 100]);
      const z = r.pick([-2.5, -2, -1.5, 1, 1.5, 2, 3]);
      const xbar = mu0 + (z * s) / Math.sqrt(nn);
      return numeric({
        prompt: `H₀: μ = ${mu0}, σ = ${s} known. A sample of ${nn} has mean ${+xbar.toFixed(4)}. What is the z statistic?`,
        value: z,
        truth: `(Rational(${Math.round(xbar * 10000)}, 10000) - ${mu0})/(${s}/sqrt(${nn}))`,
        absTol: 1e-3,
        hint: R`{{z=\frac{\bar x-\mu_0}{\sigma/\sqrt n}|z equals x bar minus mu 0 over sigma over root n}}.`,
        solution: [wl(R`z=\frac{${+xbar.toFixed(4)}-${mu0}}{${s}/\sqrt{${nn}}}=${z}`, 'Distance from H₀ in standard errors.')],
        mistakes: [{ value: (xbar - mu0) / s, say: 'Divide by the standard error σ/√n, not σ.' }],
      });
    },
  },
  {
    id: 'ps-testing.pvalue',
    topic: 'ps-testing',
    name: 'p-values',
    prereqs: ['ps-testing.z', 'ps-distributions.normal'],
    gen: (r) => {
      const z = r.pick([1, 1.5, 2, 2.5, -2, -1.5]), two = r.u() < 0.5;
      const v = two ? 2 * (1 - normCdf(Math.abs(z))) : 1 - normCdf(z);
      return numeric({
        prompt: `A z test gives ${m(`z=${z}`)}. What is the ${two ? 'two-sided' : 'one-sided (greater than)'} p-value? (3 decimal places)`,
        value: v,
        typed: v.toFixed(3),
        tex: v.toFixed(4),
        truth: two ? `2*(1 - (1 + erf(Rational(${Math.round(Math.abs(z) * 10)}, 10)/sqrt(2)))/2)` : `1 - (1 + erf(Rational(${Math.round(z * 10)}, 10)/sqrt(2)))/2`,
        absTol: 1.5e-3,
        hint: two ? 'Twice the tail beyond |z|.' : 'The area above z.',
        solution: [wl(two ? `2(1-\\Phi(${Math.abs(z)}))=${v.toFixed(4)}` : `1-\\Phi(${z})=${v.toFixed(4)}`, 'Probability, under H₀, of a result at least this extreme.')],
        mistakes: two ? [{ value: v / 2, say: 'Two-sided: count both tails (double it).' }] : [{ value: 1 - v, say: 'You took the lower tail.' }],
      });
    },
  },
  {
    id: 'ps-testing.interpret',
    topic: 'ps-testing',
    name: 'Interpreting tests',
    gen: (r) => {
      const c = r.pick([
        { q: 'p = 0.03 at α = 0.05. What do you conclude?', right: 'Reject H₀', wrong: [{ text: 'Do not reject H₀', say: 'p < α: the data are unusual enough under H₀ to reject it.' }, { text: 'H₀ is true with probability 0.97', say: 'A p-value is not the probability that H₀ is true.' }] },
        { q: 'p = 0.20 at α = 0.05. What do you conclude?', right: 'Do not reject H₀', wrong: [{ text: 'Accept H₀ as proven', say: 'Failing to reject is not proof: the test may lack power.' }, { text: 'Reject H₀', say: 'p > α: not enough evidence.' }] },
        { q: 'What is a type I error?', right: 'Rejecting H₀ when it is true', wrong: [{ text: 'Not rejecting H₀ when it is false', say: 'That is a type II error.' }, { text: 'Using the wrong test', say: 'Type I/II errors are about wrong conclusions, not wrong tests.' }] },
        { q: 'What does p = 0.01 mean?', right: 'If H₀ were true, data this extreme would occur 1% of the time', wrong: [{ text: 'H₀ is true with probability 1%', say: 'p is computed assuming H₀; it is not P(H₀).' }, { text: 'The effect is large', say: 'Tiny effects give tiny p with enough data. p measures evidence, not size.' }] },
      ]);
      return choice(r, { prompt: c.q, correct: c.right, wrong: c.wrong, hint: 'Compare p with α; recall what p is conditioned on.', solution: [wl(R`p\ \text{vs}\ \alpha`, c.right + '.')] });
    },
  },
  // ------------------------------------------------------------------ regression
  {
    id: 'ps-regression.slope',
    topic: 'ps-regression',
    name: 'Least-squares slope',
    gen: (r) => {
      const xs = [1, 2, 3, 4, 5];
      const b = r.int(-3, 3), a = r.int(-5, 5);
      const noise = r.shuffle([-1, 0, 1, 0, 0]);
      const ys = xs.map((x, i) => a + b * x + noise[i]);
      const xb = 3, yb = ys.reduce((p, q) => p + q, 0) / 5;
      const sxy = xs.reduce((p, x, i) => p + (x - xb) * (ys[i] - yb), 0), sxx = 10;
      const f = frac(Math.round(sxy * 5), 50);
      return numeric({
        prompt: `Fit ${m('y=a+bx')} by least squares to ${m(xs.map((x, i) => `(${x},${ys[i]})`).join(',\\ '))}. What is b?`,
        value: sxy / sxx,
        typed: f.text,
        tex: f.tex,
        truth: `Rational(${Math.round(sxy * 5)}, 50)`,
        hint: R`{{b=\frac{\sum(x-\bar x)(y-\bar y)}{\sum(x-\bar x)^{2}}|b equals S x y over S x x}}; here x̄ = 3 and Σ(x − x̄)² = 10.`,
        solution: [wl(R`\bar y=${+yb.toFixed(4)},\ S_{xy}=${+sxy.toFixed(4)}`, 'Centred cross-products.'), wl(R`b=\frac{${+sxy.toFixed(4)}}{10}=${f.tex}`, 'Slope.')],
        mistakes: [{ value: (ys[4] - ys[0]) / 4, say: 'That joins the end points only. Least squares uses all the points.' }],
      });
    },
  },
  {
    id: 'ps-regression.r2',
    topic: 'ps-regression',
    name: 'R² and residuals',
    gen: (r) => {
      const kind = r.pick(['r2', 'resid'] as const);
      if (kind === 'r2') {
        const rho = r.pick([0.3, 0.5, 0.6, 0.8, 0.9, -0.7, -0.4]);
        const v = Math.round(rho * rho * 10000) / 10000;
        return numeric({ prompt: `Simple linear regression with correlation ${m(`r=${rho}`)}. What fraction of the variance of y does the line explain?`, value: v, truth: `(Rational(${Math.round(rho * 10)}, 10))**2`, hint: 'In simple regression R² = r².', solution: [wl(`R^{2}=(${rho})^{2}=${v}`, 'Square of the correlation.')], mistakes: [{ value: Math.abs(rho), say: 'Square r.' }] });
      }
      const a = r.int(-5, 5), b = r.nz(-3, 3), x = r.int(0, 6), e = r.nz(-4, 4);
      const y = a + b * x + e;
      return numeric({ prompt: `The fitted line is ${m(`\\hat y=${a}${b < 0 ? b : `+${b}`}x`)}. The point ${m(`(${x},${y})`)} has what residual?`, value: e, truth: `${y} - (${a} + (${b})*${x})`, hint: 'Residual = observed − predicted.', solution: [wl(`\\hat y=${a + b * x}`, 'Prediction.'), wl(`${y}-${a + b * x}=${e}`, 'Residual.')], mistakes: [{ value: -e, say: 'Residual is observed minus predicted, not the reverse.' }] });
    },
  },
  {
    id: 'ps-regression.predict',
    topic: 'ps-regression',
    name: 'Regression line through the means',
    gen: (r) => {
      const xb = r.int(2, 10), yb = r.int(10, 50), sx = r.int(1, 5), sy = r.int(2, 10), rho = r.pick([0.5, 0.8, -0.6, 0.4]);
      const x = xb + r.nz(-3, 3);
      const b = (rho * sy) / sx;
      const v = yb + b * (x - xb);
      return numeric({
        prompt: `${m(`\\bar x=${xb},\\ \\bar y=${yb},\\ s_x=${sx},\\ s_y=${sy},\\ r=${rho}`)}. Predict y at ${m(`x=${x}`)}.`,
        value: v,
        truth: `${yb} + Rational(${Math.round(rho * 10)}, 10)*${sy}/${sx}*(${x} - ${xb})`,
        hint: R`Slope {{b=r\,s_y/s_x|b equals r s y over s x}}; the line passes through (x̄, ȳ).`,
        solution: [wl(R`b=${rho}\cdot\frac{${sy}}{${sx}}=${+b.toFixed(4)}`, 'Slope.'), wl(R`${yb}+${+b.toFixed(4)}(${x}-${xb})=${+v.toFixed(4)}`, 'Through the means.')],
        mistakes: [{ value: yb + (sy / sx) * (x - xb), say: 'Multiply by r: regression pulls predictions towards the mean.' }],
      });
    },
  },
  // ------------------------------------------------------------------ Bayes
  {
    id: 'ps-bayes.rule',
    topic: 'ps-bayes',
    name: 'Bayes’ rule (base rates)',
    prereqs: ['ps-basics.conditional'],
    gen: (r) => {
      const prev = r.pick([1, 2, 5, 10]), sens = r.pick([90, 95, 99]), fp = r.pick([1, 5, 10]);
      // per 1000 people
      const N = 1000, sick = (prev * N) / 100;
      const tp = (sick * sens) / 100, fpos = ((N - sick) * fp) / 100;
      const f = frac(Math.round(tp * 100), Math.round((tp + fpos) * 100));
      return numeric({
        prompt: `A disease affects ${prev}% of people. A test detects ${sens}% of cases and gives false positives for ${fp}% of healthy people. If you test positive, what is the probability you are sick?`,
        value: tp / (tp + fpos),
        typed: f.text,
        tex: `${f.tex}\\approx${(tp / (tp + fpos)).toFixed(3)}`,
        truth: `Rational(${prev},100)*Rational(${sens},100)/(Rational(${prev},100)*Rational(${sens},100) + Rational(${100 - prev},100)*Rational(${fp},100))`,
        relTol: 3e-3,
        hint: 'Imagine 1000 people. Count true positives and false positives.',
        solution: [wl(`\\text{TP}=${tp},\\ \\text{FP}=${fpos}`, `Of ${sick} sick, ${sens}% test positive; of ${N - sick} healthy, ${fp}% do.`), wl(R`\frac{${tp}}{${tp}+${fpos}}\approx${(tp / (tp + fpos)).toFixed(3)}`, 'Positives that are real.')],
        mistakes: [{ value: sens / 100, say: 'That is P(positive | sick). Bayes flips it, and the low base rate matters.' }],
      });
    },
  },
  {
    id: 'ps-bayes.beta',
    topic: 'ps-bayes',
    name: 'Beta–binomial updating',
    gen: (r) => {
      const a = r.int(1, 4), b = r.int(1, 4), k = r.int(0, 10), nn = k + r.int(0, 10);
      const f = frac(a + k, a + b + nn);
      return numeric({
        prompt: `Prior ${m(`\\text{Beta}(${a},${b})`)} for p. You see ${k} successes in ${nn} trials. What is the posterior mean of p?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `Rational(${a + k}, ${a + b + nn})`,
        hint: R`Posterior {{\text{Beta}(a+k,\ b+n-k)|Beta a plus k, b plus n minus k}}; its mean is a′/(a′ + b′).`,
        solution: [wl(R`\text{Beta}(${a + k},${b + nn - k})`, 'Add successes to a, failures to b.'), wl(R`\frac{${a + k}}{${a + b + nn}}=${f.tex}`, 'Posterior mean.')],
        mistakes: nn > 0 ? [{ value: k / nn, say: 'That ignores the prior. The posterior mean blends prior pseudo-counts with the data.' }] : [],
      });
    },
  },
  {
    id: 'ps-bayes.odds',
    topic: 'ps-bayes',
    name: 'Updating with likelihood ratios',
    gen: (r) => {
      const p = r.pick([[1, 4], [1, 2], [1, 9], [2, 3]]), lr = r.int(2, 9);
      const odds0 = frac(p[0], p[1] - p[0]);
      const post = frac(p[0] * lr, p[1] - p[0] + p[0] * lr);
      return numeric({
        prompt: `Prior probability ${m(frac(p[0], p[1]).tex)}. The evidence is ${lr} times more likely if the hypothesis is true. What is the posterior probability?`,
        value: post.value,
        typed: post.text,
        tex: post.tex,
        truth: `(Rational(${p[0]}, ${p[1] - p[0]})*${lr})/(1 + Rational(${p[0]}, ${p[1] - p[0]})*${lr})`,
        hint: 'Posterior odds = prior odds × likelihood ratio; then convert odds o to probability o/(1 + o).',
        solution: [wl(`\\text{prior odds}=${odds0.tex}`, 'p/(1 − p).'), wl(R`\text{posterior odds}=${frac(p[0] * lr, p[1] - p[0]).tex}\Rightarrow ${post.tex}`, 'Multiply, then o/(1 + o).')],
        mistakes: [{ value: Math.min((p[0] / p[1]) * lr, 99), say: 'Multiply the odds, not the probability (which could exceed 1).' }],
      });
    },
  },
  // ------------------------------------------------------------------ errors
  {
    id: 'ps-errors.propagation',
    topic: 'ps-errors',
    name: 'Propagating independent errors',
    gen: (r) => {
      const kind = r.pick(['sum', 'product'] as const);
      if (kind === 'sum') {
        const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [0.3, 0.4, 0.5], [8, 15, 17]]);
        return numeric({ prompt: `x has uncertainty ±${a} and y has ±${b} (independent). What is the uncertainty in ${m('x+y')}?`, value: c, truth: `sqrt(Rational(${a * 10},10)**2 + Rational(${b * 10},10)**2)`, hint: 'Independent errors add in quadrature.', solution: [wl(R`\sqrt{${a}^{2}+${b}^{2}}=${c}`, 'Variances add.')], mistakes: [{ value: a + b, say: 'Adding the errors directly is the worst case. Independent errors add in quadrature.' }] });
      }
      const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
      return numeric({ prompt: `x has ${a}% relative uncertainty and y has ${b}% (independent). What is the relative uncertainty (%) of ${m('xy')}?`, value: c, truth: `sqrt(${a}**2 + ${b}**2)`, hint: 'For products, relative errors add in quadrature.', solution: [wl(R`\sqrt{${a}^{2}+${b}^{2}}=${c}\%`, 'Relative variances add.')], mistakes: [{ value: a * b, say: 'Relative errors combine in quadrature; they do not multiply.' }, { value: a + b, say: 'Use quadrature for independent errors.' }] });
    },
  },
  {
    id: 'ps-errors.power',
    topic: 'ps-errors',
    name: 'Errors in powers',
    gen: (r) => {
      const k = r.pick([2, 3, 0.5, -1]), e = r.int(1, 5);
      const v = Math.abs(k) * e;
      return numeric({
        prompt: `r has ${e}% relative uncertainty. What is the relative uncertainty (%) of ${m(k === 0.5 ? '\\sqrt r' : k === -1 ? '1/r' : `r^{${k}}`)}?`,
        value: v,
        truth: `Abs(${k === 0.5 ? 'Rational(1,2)' : k})*${e}`,
        hint: R`For {{x^{k}|x to the k}}, the relative error is |k| times the relative error in x.`,
        solution: [wl(R`|${k}|\cdot${e}\%=${v}\%`, 'From d(ln f) = k d(ln x).')],
        mistakes: k === 2 || k === 3 ? [{ value: Math.sqrt(k) * e, say: 'The k factors of r are the same measurement — fully correlated — so the errors add linearly: |k|·ε.' }] : [],
      });
    },
  },
  {
    id: 'ps-errors.sigfig',
    topic: 'ps-errors',
    name: 'Averaging repeated measurements',
    prereqs: ['ps-clt.se'],
    gen: (r) => {
      const xs = Array.from({ length: 4 }, () => 10 + r.int(-3, 3) / 10);
      const mu = xs.reduce((a, b) => a + b, 0) / 4;
      const s = Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / 3);
      const ask = r.pick(['mean', 'se'] as const);
      if (s === 0 && ask === 'se') xs[0] += 0.1;
      const mu2 = xs.reduce((a, b) => a + b, 0) / 4;
      const s2 = Math.sqrt(xs.reduce((a, b) => a + (b - mu2) ** 2, 0) / 3);
      const v = ask === 'mean' ? mu2 : s2 / 2;
      const ints = xs.map((x) => Math.round(x * 10));
      return numeric({
        prompt: `Four measurements: ${m(xs.map((x) => x.toFixed(1)).join(',\\ '))}. ${ask === 'mean' ? 'What is their mean?' : 'What is the standard error of the mean (sample sd with n − 1, divided by √n)? (3 decimal places)'}`,
        value: v,
        typed: ask === 'mean' ? String(+v.toFixed(4)) : v.toFixed(3),
        tex: String(+v.toFixed(4)),
        truth: ask === 'mean' ? `Rational(${ints.reduce((a, b) => a + b, 0)}, 40)` : `sqrt((${ints.map((x) => `(${x} - Rational(${ints.reduce((a, b) => a + b, 0)}, 4))**2`).join(' + ')})/3)/10/2`,
        absTol: ask === 'mean' ? 1e-6 : 1.5e-3,
        hint: ask === 'mean' ? 'Add and divide by 4.' : R`{{s/\sqrt n|s over root n}} with s from n − 1.`,
        solution: ask === 'mean' ? [wl(`\\bar x=${+mu2.toFixed(4)}`, 'Average.')] : [wl(`s=${s2.toFixed(4)}`, 'Sample sd.'), wl(R`\frac{s}{\sqrt4}=${(s2 / 2).toFixed(4)}`, 'Standard error.')],
        mistakes: ask === 'se' ? [{ value: s2, say: 'That is the spread of single readings. The mean is better: divide by √n.' }] : [],
      });
    },
  },
];
