/**
 * Probability and statistics 4.8 — Regression and model fitting.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { mean, normalSampler, rng } from '../../prob';

const R = String.raw;

/** Solve a small dense system by Gaussian elimination with partial pivoting. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
/** Polynomial least squares (optionally ridge) in the variable t = 2x − 1 on [0, 1]. Returns a predictor. */
function polyFit(pts: Pt[], deg: number, lam = 0): (x: number) => number {
  const t = (x: number) => 2 * x - 1;
  const rows = pts.map(([x]) => Array.from({ length: deg + 1 }, (_, j) => t(x) ** j));
  const A = Array.from({ length: deg + 1 }, (_, i) => Array.from({ length: deg + 1 }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lam : 0)));
  const b = Array.from({ length: deg + 1 }, (_, i) => rows.reduce((s, r, k) => s + r[i] * pts[k][1], 0));
  const c = solve(A, b);
  return (x) => c.reduce((s, ci, j) => s + ci * t(x) ** j, 0);
}
const truth = (x: number) => Math.sin(2 * Math.PI * x);
function noisy(n: number, sigma: number, seed: number, spread = true): Pt[] {
  const u = rng(seed), z = normalSampler(rng(seed + 1));
  return Array.from({ length: n }, (_, i) => { const x = spread ? (i + 0.5) / n + (u() - 0.5) * 0.6 / n : u(); return [x, truth(x) + sigma * z()] as Pt; });
}
const rmse = (pts: Pt[], f: (x: number) => number) => Math.sqrt(mean(pts.map(([x, y]) => (y - f(x)) ** 2)));
const dots = (pts: Pt[], role: 'q-x' | 'q-a' | 'muted' | 'error' = 'q-x', r = 4): SceneItem[] => pts.map((p) => ({ kind: 'point', at: p, role, r }));
function lineFit(pts: Pt[]): { a: number; b: number } {
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const b = sxy / sxx;
  return { a: my - b * mx, b };
}
const clip = (f: (x: number) => number, lo: number, hi: number) => (x: number) => Math.max(lo, Math.min(hi, f(x)));

// ------------------------------------------------------------------ animations

function lsqAnim(): AnimationDef {
  const z = normalSampler(rng(3));
  const pts: Pt[] = range(1, 9, 9).map((x) => [x, 1 + 0.6 * x + 0.8 * z()] as Pt);
  const sse = (a: number, b: number) => pts.reduce((s, [x, y]) => s + (y - a - b * x) ** 2, 0);
  const { a, b } = lineFit(pts);
  const resid = (a0: number, b0: number, squares: boolean): SceneItem[] => pts.flatMap(([x, y]) => {
    const yh = a0 + b0 * x, r = y - yh;
    const items: SceneItem[] = [{ kind: 'segment', a: [x, y], b: [x, yh], role: 'error', width: 2 }];
    if (squares) items.push({ kind: 'rect', x, y: Math.min(y, yh), w: Math.abs(r) * 0.62, h: Math.abs(r), role: 'error', opacity: 0.18, stroke: false });
    return items;
  });
  const guess = { a: 3.5, b: 0.15 };
  return anim(
    'least-squares',
    'Least squares: smallest total squared miss',
    [
      frame(scene([0, 10], [0, 9], [...dots(pts), { kind: 'line', through: [0, guess.a], slope: guess.b, role: 'q-a', width: 2.5 }, ...resid(guess.a, guess.b, false)], 'Nine points with a poorly fitting line and red vertical misses.', { xLabel: 'x', yLabel: 'y' }), 'Nine noisy measurements and a guessed line. Each red segment is a residual: measured y minus the line’s prediction.', { tex: R`r_i=y_i-(a+bx_i)`, say: 'r i equals y i minus a plus b x i' }),
      frame(scene([0, 10], [0, 9], [...dots(pts), { kind: 'line', through: [0, guess.a], slope: guess.b, role: 'q-a', width: 2.5 }, ...resid(guess.a, guess.b, true)], 'The same residuals drawn as shaded squares.', { xLabel: 'x', yLabel: 'y' }), `Square each residual and add: the total squared error is ${fmt(sse(guess.a, guess.b), 3)}. Squares punish big misses and make the minimum easy to find with calculus.`, { tex: R`S(a,b)=\sum_i\big(y_i-a-bx_i\big)^2`, say: 'S of a and b is the sum of squared residuals' }),
      frame(scene([0, 10], [0, 9], [...dots(pts), { kind: 'line', through: [0, a], slope: b, role: 'done', width: 3 }, ...resid(a, b, true)], 'The best-fit line with much smaller residual squares.', { xLabel: 'x', yLabel: 'y' }), `The least-squares line has the smallest possible total, ${fmt(sse(a, b), 3)}: slope ${fmt(b, 3)}, intercept ${fmt(a, 3)}. Its residuals add to zero and the line passes through the mean point.`, { tex: R`\hat b=\frac{\sum(x_i-\bar x)(y_i-\bar y)}{\sum(x_i-\bar x)^2},\quad\hat a=\bar y-\hat b\bar x`, say: 'b hat is the sum of products of deviations over the sum of squared x deviations; a hat is y bar minus b hat x bar' }),
    ],
  );
}

function overfitAnim(): AnimationDef {
  const pts = noisy(10, 0.25, 11);
  const degs = [1, 3, 9];
  return anim(
    'overfitting',
    'Underfitting and overfitting',
    degs.map((d) => {
      const f = polyFit(pts, d);
      return frame(
        scene([0, 1], [-2, 2], [{ kind: 'fn', f: truth, role: 'muted', width: 1.5, dash: true }, { kind: 'fn', f: clip(f, -2.2, 2.2), role: d === 3 ? 'done' : 'error', width: 3, samples: 600 }, ...dots(pts)], `A degree ${d} polynomial fitted to ten noisy points.`, { xLabel: 'x', yLabel: 'y' }),
        d === 1
          ? `Ten noisy samples of a sine wave (dashed). A straight line is too simple: it misses the shape. Training error ${fmt(rmse(pts, f), 2)}. Underfitting: high bias.`
          : d === 3
            ? `A cubic captures the shape and ignores the noise. Training error ${fmt(rmse(pts, f), 2)}, close to the noise level 0.25.`
            : `Degree 9 with 10 points passes through every point: training error essentially 0. But it swings wildly between them. Overfitting: it has memorised the noise, high variance.`,
        d === 1 ? { tex: R`y\approx\beta_0+\beta_1x+\dots+\beta_dx^d`, say: 'y is about beta 0 plus beta 1 x and so on up to beta d x to the d' } : undefined,
      );
    }),
  );
}

function trainTestAnim(): AnimationDef {
  const train = noisy(12, 0.25, 21);
  const test = noisy(200, 0.25, 22, false);
  const degs = range(0, 9, 10);
  const tr: Pt[] = [], te: Pt[] = [];
  for (const d of degs) { const f = polyFit(train, d); tr.push([d, rmse(train, f)]); te.push([d, Math.min(1.5, rmse(test, f))]); }
  const best = te.reduce((b, p) => (p[1] < b[1] ? p : b));
  const base = (show: 'train' | 'both' | 'best'): SceneItem[] => [
    { kind: 'hline', y: 0.25, role: 'muted', dash: true, label: 'noise level' },
    { kind: 'polyline', points: tr, role: 'q-x', width: 2.5 },
    ...tr.map((p) => ({ kind: 'point' as const, at: p, role: 'q-x' as const, r: 4 })),
    ...(show !== 'train' ? [{ kind: 'polyline' as const, points: te, role: 'q-a' as const, width: 2.5 }, ...te.map((p) => ({ kind: 'point' as const, at: p, role: 'q-a' as const, r: 4 }))] : []),
    ...(show === 'best' ? [{ kind: 'point' as const, at: best, role: 'error' as const, r: 8, label: `best: degree ${best[0]}`, labelDir: 'n' as const }] : []),
  ];
  return anim(
    'train-test',
    'Choosing complexity with held-out data',
    [
      frame(scene([-0.5, 9.5], [0, 1.5], base('train'), 'Training error falling steadily with polynomial degree.', { xLabel: 'polynomial degree', yLabel: 'RMS error' }), 'Fit polynomials of degree 0 to 9 to 12 training points. Training error (blue) only goes down as the model gets more flexible. It cannot tell you when to stop.'),
      frame(scene([-0.5, 9.5], [0, 1.5], base('both'), 'Training error falling and test error falling then rising: a U shape.', { xLabel: 'polynomial degree', yLabel: 'RMS error' }), 'Now measure the error on 200 new points the fit never saw (yellow). It falls, then rises again as the model starts fitting noise: the bias–variance trade-off.'),
      frame(scene([-0.5, 9.5], [0, 1.5], base('best'), 'The minimum of the test error curve marked.', { xLabel: 'polynomial degree', yLabel: 'RMS error' }), `Choose the complexity with the lowest held-out error: degree ${best[0]} here, with error ${fmt(best[1], 2)}, near the noise level. Cross-validation does this without wasting data.`),
    ],
  );
}

function residualReveal(): AnimationDef {
  const z = normalSampler(rng(41));
  const pts: Pt[] = range(0, 10, 25).map((x) => [x, 2 + 0.15 * x * x + 0.6 * z()] as Pt);
  const { a, b } = lineFit(pts);
  const my = mean(pts.map((p) => p[1]));
  const r2 = 1 - pts.reduce((s, [x, y]) => s + (y - a - b * x) ** 2, 0) / pts.reduce((s, [, y]) => s + (y - my) ** 2, 0);
  const res: Pt[] = pts.map(([x, y]) => [x, y - a - b * x]);
  return anim(
    'residual-plot',
    'Always plot the residuals',
    [
      frame(scene([0, 10], [-2, 20], [...dots(pts), { kind: 'line', through: [0, a], slope: b, role: 'q-a', width: 2.5 }], 'A straight line through points that curve upwards.', { xLabel: 'x', yLabel: 'y' }), `A straight line fitted to 25 points: R squared equals ${fmt(r2, 3)}. Looks like a great fit.`),
      frame(scene([0, 10], [-4, 4], [{ kind: 'hline', y: 0, role: 'muted', dash: true }, ...dots(res, 'error')], 'Residuals forming a clear U shape around zero.', { xLabel: 'x', yLabel: 'residual' }), 'Plot residual against x: a clear U shape. The errors are not random noise; the line is systematically wrong at both ends and in the middle. The true relation curves.'),
      frame(scene([0, 10], [-4, 4], [{ kind: 'hline', y: 0, role: 'muted', dash: true }, ...dots(pts.map(([x, y]) => [x, y - polyFit(pts.map(([u, v]) => [u / 10, v] as Pt), 2)(x / 10)] as Pt), 'q-x')], 'Residuals of a quadratic fit scattered evenly around zero.', { xLabel: 'x', yLabel: 'residual' }), 'Fit a quadratic instead: the residuals become a patternless band around 0. That, not a high R squared, is the sign of an adequate model.'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const BASE: Pt[] = (() => { const z = normalSampler(rng(51)); return range(0.5, 9.5, 12).map((x) => [x, 1 + 0.5 * x + 0.5 * z()] as Pt); })();

const fitLab: SandboxDef = {
  id: 'fit-lab',
  title: 'Fitting a model',
  intro: R`Twelve fixed blue points plus one point you can drag (red). Choose the polynomial degree and the ridge penalty λ (which shrinks the coefficients). Watch the fit, R² and the slope respond.`,
  points: [{ id: 'p', label: 'movable point', init: [8, 2], role: 'error', constrain: (p) => [Math.max(0, Math.min(10, p[0])), Math.max(-4, Math.min(12, p[1]))] }],
  sliders: [
    { id: 'deg', label: 'degree', min: 1, max: 8, step: 1, init: 1, role: 'q-a' },
    { id: 'lam', label: 'ridge λ (log₁₀)', min: -6, max: 2, step: 0.1, init: -6, role: 'q-t' },
  ],
  render: (s) => {
    const all: Pt[] = [...BASE, s.points.p];
    const deg = Math.round(s.values.deg), lam = 10 ** s.values.lam;
    const scaled = all.map(([x, y]) => [x / 10, y] as Pt);
    const f0 = polyFit(scaled, deg, lam);
    const f = (x: number) => f0(x / 10);
    const my = mean(all.map((p) => p[1]));
    const ssr = all.reduce((t, [x, y]) => t + (y - f(x)) ** 2, 0), sst = all.reduce((t, [, y]) => t + (y - my) ** 2, 0);
    const without = lineFit(BASE), withp = lineFit(all);
    const items: SceneItem[] = [...dots(BASE), { kind: 'fn', f: clip(f, -5, 13), role: 'q-a', width: 3, samples: 500 }];
    const readouts: Readout[] = [
      { label: 'R²', value: fmt(1 - ssr / sst, 3), role: 'done' },
      { label: 'RMS residual', value: fmt(Math.sqrt(ssr / all.length), 3), role: 'q-a' },
      { label: 'line slope with red point', value: fmt(withp.b, 3), role: 'error' },
      { label: 'line slope without it', value: fmt(without.b, 3), role: 'q-x' },
    ];
    return { scene: scene([0, 10], [-4, 12], items, `Polynomial fit of degree ${deg} to thirteen points.`, { xLabel: 'x', yLabel: 'y' }), readouts };
  },
  tryThis: [
    'Degree 1: drag the red point far below the others at x = 9. One outlier tilts the whole line.',
    'Drag it to x = 5 instead: points near the middle have little leverage.',
    'Degree 8: the curve chases every point. Raise λ to 0.1 or 1 and watch it calm down.',
    'Put the red point on the trend: R² is high. Move it away: R² drops.',
  ],
};

// ------------------------------------------------------------------ topic

const hookPts = (() => { const z = normalSampler(rng(61)); return range(0, 10, 30).map((x) => [x, 15 + 2.1 * x + 1.8 * z()] as Pt); })();
const hookFit = lineFit(hookPts);

const topic: Topic = {
  id: 'ps-regression',
  course: 'prob',
  number: '4.8',
  title: 'Regression and model fitting',
  blurb: 'Least squares, residuals, overfitting.',
  icon: '⟋',
  prereqs: ['ps-estimation', 'la-orthogonality'],
  glossary: [
    { id: 'linear-regression', term: 'Linear regression', def: 'Modelling y as a linear combination of features plus noise, {{y=X\\beta+\\varepsilon|y equals X beta plus epsilon}}, with β chosen by least squares. “Linear” means linear in β: polynomials count.' },
    { id: 'design-matrix', term: 'Design matrix', def: 'The matrix X whose rows are observations and whose columns are features (1, x, x², …). Fitting solves the least-squares problem {{X\\beta\\approx y|X beta approximately y}}.' },
    { id: 'r-squared', term: 'R²', def: 'The fraction of the variation in y explained by the fit: {{1-\\text{SS}_{\\text{res}}/\\text{SS}_{\\text{tot}}|1 minus residual sum of squares over total sum of squares}}. High R² does not prove the model is right.' },
    { id: 'residual-plot', term: 'Residual plot', def: 'Residuals plotted against x or fitted values. A patternless band means the model captures the structure; curves or funnels mean it does not.' },
    { id: 'overfitting', term: 'Overfitting', def: 'A model so flexible it fits the noise in the training data, giving small training error but large error on new data.' },
    { id: 'bias-variance', term: 'Bias–variance trade-off', def: 'Simple models are biased (miss structure); flexible models have high variance (chase noise). Test error is smallest in between.' },
    { id: 'cross-validation', term: 'Cross-validation', def: 'Estimating prediction error by repeatedly fitting on part of the data and testing on the held-out rest (k-fold: k parts, each held out once).' },
    { id: 'ridge-regression', term: 'Ridge regression', def: 'Least squares plus a penalty {{\\lambda\\lVert\\beta\\rVert^2|lambda times the squared length of beta}}; shrinks coefficients, trading a little bias for much less variance.' },
    { id: 'nonlinear-least-squares', term: 'Nonlinear least squares', def: 'Fitting a model nonlinear in its parameters (such as {{Ae^{-kt}|A e to the minus k t}}) by minimising squared residuals iteratively, as in scipy.optimize.curve_fit.' },
  ],
  formulas: [
    { name: 'Least-squares line', tex: R`\hat b=\frac{\sum(x_i-\bar x)(y_i-\bar y)}{\sum(x_i-\bar x)^2},\ \ \hat a=\bar y-\hat b\bar x`, say: 'b hat is the sum of products of deviations over the sum of squared x deviations; a hat equals y bar minus b hat x bar' },
    { name: 'Normal equations', tex: R`X^{\mathsf T}X\hat\beta=X^{\mathsf T}y`, say: 'X transpose X beta hat equals X transpose y' },
    { name: 'R²', tex: R`R^2=1-\frac{\sum(y_i-\hat y_i)^2}{\sum(y_i-\bar y)^2}`, say: 'R squared equals 1 minus the residual sum of squares over the total sum of squares' },
    { name: 'Noise estimate', tex: R`\hat\sigma^2=\frac{1}{n-p}\sum(y_i-\hat y_i)^2`, say: 'sigma hat squared equals the residual sum of squares over n minus p' },
    { name: 'Coefficient covariance', tex: R`\operatorname{Cov}(\hat\beta)=\hat\sigma^2(X^{\mathsf T}X)^{-1}`, say: 'the covariance of beta hat is sigma hat squared times X transpose X inverse' },
    { name: 'Ridge', tex: R`\hat\beta_\lambda=(X^{\mathsf T}X+\lambda I)^{-1}X^{\mathsf T}y`, say: 'beta hat lambda equals X transpose X plus lambda I, inverse, times X transpose y' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'You measure how far a spring stretches under 30 different loads. The points scatter around a trend. What is the spring constant, and how precisely do the data determine it?',
      scene: scene([0, 10], [8, 42], [...dots(hookPts), { kind: 'line', through: [0, hookFit.a], slope: hookFit.b, role: 'q-a', width: 3 }], 'Thirty scattered points with a straight line through them.', { xLabel: 'load (N)', yLabel: 'length (mm)' }),
      teaser: R`Fit a line by least squares: the line that makes the total squared miss smallest. Its slope estimates the spring constant (here about {{2.1|2.1}} mm per newton), and the scatter of the residuals gives its error bar. The same method fits curves, calibrates instruments and trains models; the danger is fitting noise instead of signal.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: least squares',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Regression is estimation (4.6) for relationships. Its algebra is projection onto the column space (2.6): the normal equations and QR. Its statistics use the noise model of 4.3. Machine learning (Course 10) generalises it to huge, flexible models.' },
          ],
        },
        {
          id: 'line',
          title: 'Fitting a line',
          blocks: [
            { type: 'p', text: R`Model: {{y_i=a+bx_i+\varepsilon_i|y i equals a plus b x i plus noise}}. Choose a and b to minimise the sum of squared [[residual|residuals]] {{\sum(y_i-a-bx_i)^2|the sum of y i minus a minus b x i, squared}}. Setting both partial derivatives to zero (1.9) gives {{\hat b=S_{xy}/S_{xx}|b hat equals S x y over S x x}} and {{\hat a=\bar y-\hat b\bar x|a hat equals y bar minus b hat x bar}}.` },
            { type: 'p', text: 'Why squares? They make the problem linear (one solve), they match the maximum-likelihood estimate when the noise is normal (4.6), and they punish large misses. The price: outliers have a big pull.' },
          ],
        },
        {
          id: 'matrix',
          title: 'The matrix view',
          blocks: [
            { type: 'p', text: R`Stack the model as {{y\approx X\beta|y approximately X beta}} with a [[design-matrix|design matrix]] X whose columns are the features (a column of 1s, x, maybe x², sin x, …). This is [[linear-regression|linear regression]]: linear in β, whatever the features are.` },
            { type: 'p', text: R`Least squares projects y onto the column space of X (2.6): the [[normal-equations|normal equations]] {{X^{\mathsf T}X\hat\beta=X^{\mathsf T}y|X transpose X beta hat equals X transpose y}}. Numerically, solve with QR or lstsq rather than forming {{X^{\mathsf T}X|X transpose X}}, which squares the condition number.` },
          ],
        },
        {
          id: 'quality',
          title: 'How good is the fit?',
          blocks: [
            { type: 'p', text: R`[[r-squared|R²]] is the fraction of the variance of y explained. The residual standard deviation {{\hat\sigma=\sqrt{\text{SS}_{\text{res}}/(n-p)}|sigma hat}} estimates the noise (p parameters used up). The coefficient standard errors come from {{\hat\sigma^2(X^{\mathsf T}X)^{-1}|sigma hat squared X transpose X inverse}}; for a line, {{\operatorname{SE}(\hat b)=\hat\sigma/\sqrt{S_{xx}}|SE of b hat equals sigma hat over root S x x}}: spread-out x values pin the slope down better.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: least squares as the smallest total of squared misses, under- and overfitting a polynomial, and choosing complexity with held-out data.', anims: [lsqAnim(), overfitAnim(), trainTestAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-mean', prompt: 'The least-squares line always passes through…', answer: { kind: 'mc', options: ['The origin', 'The point (x̄, ȳ)', 'The first data point', 'The largest residual'], correct: 1 }, explain: 'â = ȳ − b̂x̄.' },
        { id: 'rc-linear', prompt: 'Fitting y = β₀ + β₁x + β₂x² by least squares is…', answer: { kind: 'mc', options: ['Nonlinear regression', 'Linear regression (linear in β)', 'Impossible', 'Logistic regression'], correct: 1 }, explain: 'Columns 1, x, x² in the design matrix.' },
        { id: 'rc-train', prompt: 'Increasing polynomial degree always lowers…', answer: { kind: 'mc', options: ['Test error', 'Training error', 'Both', 'Neither'], correct: 1 }, explain: 'More flexibility can only fit the training data better.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: overfitting and model choice',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'overfit',
          title: 'Overfitting',
          blocks: [
            { type: 'p', text: R`A model with as many parameters as data points fits them exactly, noise and all. That is [[overfitting]]: zero training error, poor predictions. Too few parameters underfit. The [[bias-variance|bias–variance trade-off]]: expected test error = bias² + variance + irreducible noise.` },
          ],
        },
        {
          id: 'cv',
          title: 'Held-out data and cross-validation',
          blocks: [
            { type: 'p', text: R`Judge a model on data it was not fitted to. Split into training and test sets, or use k-fold [[cross-validation|cross-validation]]: split into k parts, fit on k − 1, test on the remaining one, rotate, and average. Choose the complexity with the smallest cross-validated error, then refit on everything.` },
            { type: 'note', kind: 'pitfall', text: 'Never tune on the test set. If you look at test error to choose the model, it is no longer an honest estimate; keep a final test set untouched.' },
          ],
        },
        {
          id: 'ridge',
          title: 'Regularisation',
          blocks: [
            { type: 'p', text: R`[[ridge-regression|Ridge regression]] adds {{\lambda\lVert\beta\rVert^2|lambda times the squared length of beta}} to the squared error: {{\hat\beta=(X^{\mathsf T}X+\lambda I)^{-1}X^{\mathsf T}y|beta hat equals X transpose X plus lambda I inverse X transpose y}}. Large coefficients (wild wiggles) are penalised, and an ill-conditioned {{X^{\mathsf T}X|X transpose X}} becomes well-conditioned (2.10). Lasso uses {{\lambda\sum\lvert\beta_j\rvert|lambda times the sum of absolute betas}} and sets some coefficients exactly to zero. Choose λ by cross-validation.` },
          ],
        },
        {
          id: 'diagnose',
          title: 'Checking a fit',
          blocks: [
            {
              type: 'list',
              items: [
                'Plot the data and the fit.',
                'Plot the [[residual-plot|residuals]] against x and against ŷ: look for curves (wrong model), funnels (noise growing with y), outliers.',
                'Check high-leverage points (far from x̄): they can swing the fit.',
                'Regression shows association, not causation; extrapolating beyond the data is risky.',
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: fitLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A straight line fitted to 25 points has R² = 0.93. Is a straight line a good model for these data?',
      answer: { kind: 'mc', options: ['Yes: R² above 0.9 means a good model', 'Not necessarily: check the residuals', 'No: R² must be above 0.99', 'Only if the slope is positive'], correct: 1 },
      reveal: residualReveal(),
      explain: R`R² measures how much variation the line explains, not whether the line is the right shape. A curved relationship can give a high R² for a straight line while the residuals show a clear pattern. Patterned residuals mean a missing term (here x²).`,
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
          title: 'Solving least squares well',
          blocks: [
            { type: 'p', text: R`Use QR (np.linalg.lstsq or scipy.linalg.lstsq): it works with κ(X) rather than κ(X)² (2.6, 2.10). Polynomial features in raw x are badly conditioned (columns 1, x, …, x¹⁰ look alike); centre and scale x first, or use orthogonal polynomials.` },
            { type: 'p', text: R`[[nonlinear-least-squares|Nonlinear models]] such as {{y=Ae^{-kt}+c|y equals A e to the minus k t plus c}} need iterative minimisation (Gauss–Newton, Levenberg–Marquardt; 6.14). scipy.optimize.curve_fit returns the parameters and their covariance matrix; it needs reasonable starting guesses.` },
            { type: 'note', kind: 'compsci', text: 'If the noise differs between points, weight each squared residual by 1/σᵢ² (weighted least squares); the χ² of the fit then tells you whether the model and error bars agree.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.optimize import curve_fit\n\nrng = np.random.default_rng(0)\nx = np.linspace(0, 10, 30)\ny = 15 + 2.1 * x + rng.normal(0, 1.8, x.size)\n\nX = np.column_stack([np.ones_like(x), x])          # design matrix\nbeta, *_ = np.linalg.lstsq(X, y, rcond=None)\nres = y - X @ beta\nsigma2 = res @ res / (len(x) - 2)\ncov = sigma2 * np.linalg.inv(X.T @ X)\nprint(beta, np.sqrt(np.diag(cov)))                # slope near 2.1 with its SE\n\n# nonlinear: exponential decay\nt = np.linspace(0, 5, 40)\nd = 3.0 * np.exp(-0.8 * t) + 0.5 + rng.normal(0, 0.05, t.size)\np, pcov = curve_fit(lambda t, A, k, c: A * np.exp(-k * t) + c, t, d, p0=[1, 1, 0])\nprint(p, np.sqrt(np.diag(pcov)))                  # near 3.0, 0.8, 0.5", say: 'Fit a straight line with lstsq on the design matrix of ones and x, then estimate the noise variance from the residuals with n minus 2 degrees of freedom, and get standard errors from sigma squared times X transpose X inverse. Then fit an exponential decay A e to the minus k t plus c with curve fit, which returns the parameters near 3, 0.8 and 0.5 and their covariance.' },
            { type: 'note', kind: 'python', text: 'np.polyfit(x, y, deg) fits polynomials directly; statsmodels.OLS prints a full regression table; scikit-learn has Ridge, Lasso and cross_val_score.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Judging a model by R² or training error alone.',
                'Choosing the model on the test set.',
                'Solving the normal equations with an explicit inverse on badly scaled features.',
                'Extrapolating a polynomial beyond the data.',
                'Reading a regression coefficient as a causal effect.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Calibration curves turn instrument readings into physical quantities, with prediction intervals.' },
            { type: 'p', text: 'Surrogate models: fit cheap regressions to a few expensive simulations to explore a design space.' },
            { type: 'p', text: 'Machine learning: linear and ridge regression are the base of every neural network’s final layer and many baselines (Course 10).' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Least squares minimises the sum of squared residuals; for a line b̂ = S_xy/S_xx, â = ȳ − b̂x̄.',
                'Linear regression = projection: XᵀXβ̂ = Xᵀy, solved with QR; coefficients have covariance σ̂²(XᵀX)⁻¹.',
                'R² is not proof of a good model: plot the residuals.',
                'Flexible models overfit; choose complexity by held-out error or cross-validation; regularise with ridge or lasso.',
                'Nonlinear models: iterative fitting with curve_fit and starting guesses.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Fit a least-squares line to (1, 2), (2, 3), (3, 5), (4, 6).`,
      lines: [
        { tex: R`\bar x=2.5,\quad\bar y=4`, say: 'x bar equals 2.5, y bar equals 4', why: 'Centre first.' },
        { tex: R`S_{xy}=(-1.5)(-2)+(-0.5)(-1)+(0.5)(1)+(1.5)(2)=7`, say: 'S x y equals 3 plus 0.5 plus 0.5 plus 3, which is 7', why: 'Sum of products of deviations.' },
        { tex: R`S_{xx}=2.25+0.25+0.25+2.25=5`, say: 'S x x equals 5', why: 'Sum of squared x deviations.' },
        { tex: R`\hat b=\tfrac75=1.4,\quad\hat a=4-1.4(2.5)=0.5`, say: 'b hat equals 7 fifths, 1.4, and a hat equals 4 minus 3.5, which is 0.5', why: 'ŷ = 0.5 + 1.4x; residuals 0.1, −0.3, 0.3, −0.1 add to 0.' },
      ],
      takeaway: 'Centre the data, divide S_xy by S_xx for the slope, and make the line pass through the mean point.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-slope',
          prompt: 'Find the least-squares slope for the points (0, 1), (1, 3), (2, 5).',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['The points lie exactly on a line.', 'Each step of 1 in x raises y by 2.', 'Slope 2.'],
          solution: [{ tex: R`\hat b=\frac{(-1)(-2)+0+(1)(2)}{1+0+1}=2`, say: 'b hat equals 4 over 2, which is 2', why: 'An exact fit has zero residuals.' }],
          solutionFinal: '2',
          truth: '((0-1)*(1-3) + (1-1)*(3-3) + (2-1)*(5-3)) / ((0-1)**2 + 0 + (2-1)**2)',
        },
        {
          id: 'yt-slope2',
          prompt: 'Find the least-squares slope for (1, 2), (2, 3), (3, 5).',
          answer: { kind: 'numeric', value: 1.5, absTol: 1e-9 },
          hints: ['x̄ = 2, ȳ = 10/3.', 'S_xy = (−1)(−4/3) + 0 + (1)(5/3) = 3.', 'S_xx = 2.'],
          solution: [{ tex: R`\hat b=3/2=1.5`, say: 'b hat equals 3 over 2, which is 1.5', why: 'Intercept 10/3 − 3 = 1/3.' }],
          solutionFinal: '3/2',
          truth: '((1-2)*(2-Rational(10,3)) + 0 + (3-2)*(5-Rational(10,3))) / 2',
        },
        {
          id: 'yt-r2',
          prompt: 'A fit has residual sum of squares 20 and total sum of squares 100. What is R²?',
          answer: { kind: 'numeric', value: 0.8, absTol: 1e-9 },
          hints: ['R² = 1 − SS_res/SS_tot.', '20/100 = 0.2.', '1 − 0.2.'],
          solution: [{ tex: R`1-\tfrac{20}{100}=0.8`, say: '1 minus 0.2 equals 0.8', why: '80% of the variation explained.' }],
          solutionFinal: '0.8',
          truth: '1 - Rational(20, 100)',
        },
        {
          id: 'yt-resid',
          prompt: R`The fitted line is {{\hat y=1+2x|y hat equals 1 plus 2 x}}. What is the residual of the data point (2, 7)?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Residual = observed − predicted.', 'Predicted at x = 2: 5.', '7 − 5.'],
          solution: [{ tex: R`7-(1+4)=2`, say: '7 minus 5 equals 2', why: 'The point lies 2 above the line.' }],
          solutionFinal: '2',
          truth: '7 - (1 + 2*2)',
        },
        {
          id: 'yt-interp',
          prompt: 'A degree-9 polynomial is fitted by least squares to 10 points with distinct x values. Its training error is…',
          answer: { kind: 'mc', options: ['Zero', 'Equal to the noise level', 'Large', 'Undefined'], correct: 0 },
          hints: ['10 coefficients, 10 equations.', 'The polynomial can pass through every point.', 'Interpolation.'],
          solution: [{ tex: R`\text{10 parameters, 10 points: exact interpolation}`, say: '10 parameters and 10 points give exact interpolation', why: 'Zero training error, typically terrible test error.' }],
          solutionFinal: '0',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-line',
        title: 'Least-squares line',
        prompt: 'Write `fit_line(x, y)` returning (intercept, slope) of the least-squares line, computed from centred sums (not np.polyfit).',
        starter: 'import numpy as np\n\ndef fit_line(x, y):\n    x, y = np.asarray(x, float), np.asarray(y, float)\n    return y[0], (y[-1] - y[0]) / (x[-1] - x[0])\n',
        solution: 'import numpy as np\n\ndef fit_line(x, y):\n    x, y = np.asarray(x, float), np.asarray(y, float)\n    dx, dy = x - x.mean(), y - y.mean()\n    b = np.sum(dx * dy) / np.sum(dx * dx)\n    return float(y.mean() - b * x.mean()), float(b)\n',
        tests: ['import numpy as np', 'def test_worked():', '    a, b = fit_line([1, 2, 3, 4], [2, 3, 5, 6])', '    assert abs(a - 0.5) < 1e-12 and abs(b - 1.4) < 1e-12', 'def test_polyfit():', '    rng = np.random.default_rng(0)', '    x = rng.random(50) * 10', '    y = 3 - 0.7 * x + rng.normal(0, 1, 50)', '    a, b = fit_line(x, y)', '    pb, pa = np.polyfit(x, y, 1)', '    assert abs(a - pa) < 1e-9 and abs(b - pb) < 1e-9'].join('\n'),
        hints: ['Centre x and y.', 'b = Σdx·dy / Σdx².', 'a = ȳ − b·x̄.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to fit a quadratic with a design matrix and lstsq.',
      template: "import numpy as np\nrng = np.random.default_rng(1)\nx = np.linspace(-2, 2, 40)\ny = 1 - 2 * x + 0.5 * x**2 + rng.normal(0, 0.1, x.size)\nX = np.column_stack([np.ones_like(x), x, ⟦c⟧])\nbeta, *_ = np.linalg.⟦f⟧(X, y, rcond=None)\n",
      blanks: [
        { id: 'c', answers: ['x**2', 'x ** 2', 'x*x', 'x * x'], check: 'exact', width: 6, hint: 'The third feature.' },
        { id: 'f', answers: ['lstsq'], check: 'exact', width: 6, hint: 'Least-squares solver.' },
      ],
      tests: ['def test_beta():', '    assert np.allclose(beta, [1, -2, 0.5], atol=0.06)'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Chemistry', title: 'Calibration curves', text: 'Absorbance against known concentrations gives a line used to measure unknown samples.' },
        { field: 'Physics', title: 'Measuring constants', text: 'Slopes of fitted lines give g, spring constants, resistances, with error bars.' },
        { field: 'Economics', title: 'Demand models', text: 'Regression relates sales to price and season, with care about causation.' },
        { field: 'Machine learning', title: 'Baselines and last layers', text: 'Ridge regression on features is a strong baseline and the core of many models.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-r2',
          title: 'R²',
          difficulty: 'easy',
          prompt: 'Write `r_squared(y, yhat)` returning 1 − SS_res/SS_tot.',
          starter: 'import numpy as np\n\ndef r_squared(y, yhat):\n    return float(np.corrcoef(y, yhat)[0, 1])\n',
          solution: 'import numpy as np\n\ndef r_squared(y, yhat):\n    y, yhat = np.asarray(y, float), np.asarray(yhat, float)\n    ss_res = np.sum((y - yhat) ** 2)\n    ss_tot = np.sum((y - y.mean()) ** 2)\n    return float(1 - ss_res / ss_tot)\n',
          tests: ['def test_values():', '    assert r_squared([1, 2, 3], [1, 2, 3]) == 1.0', '    assert abs(r_squared([1, 2, 3], [2, 2, 2])) < 1e-12', '    assert abs(r_squared([2, 3, 5, 6], [1.9, 3.3, 4.7, 6.1]) - (1 - 0.2 / 10)) < 1e-12'].join('\n'),
          hints: ['SS_res = Σ(y − ŷ)².', 'SS_tot = Σ(y − ȳ)².', '1 − ratio.'],
        },
        {
          id: 'pb-design',
          title: 'Polynomial design matrix',
          difficulty: 'easy',
          prompt: 'Write `design_matrix(x, deg)` returning the n × (deg + 1) matrix with columns 1, x, x², …, x^deg.',
          starter: 'import numpy as np\n\ndef design_matrix(x, deg):\n    x = np.asarray(x, float)\n    return np.column_stack([x] * (deg + 1))\n',
          solution: 'import numpy as np\n\ndef design_matrix(x, deg):\n    x = np.asarray(x, float)\n    return np.column_stack([x ** j for j in range(deg + 1)])\n',
          tests: ['import numpy as np', 'def test_shape():', '    X = design_matrix([1, 2, 3], 2)', '    assert np.allclose(X, [[1, 1, 1], [1, 2, 4], [1, 3, 9]])', 'def test_vander():', '    x = np.linspace(0, 1, 7)', '    assert np.allclose(design_matrix(x, 4), np.vander(x, 5, increasing=True))'].join('\n'),
          hints: ['One column per power.', 'x ** 0 is a column of ones.', 'np.column_stack a list of columns.'],
        },
        {
          id: 'pb-ridge',
          title: 'Ridge regression',
          difficulty: 'medium',
          prompt: 'Write `ridge(X, y, lam)` returning β = (XᵀX + λI)⁻¹Xᵀy, computed with np.linalg.solve (no explicit inverse).',
          starter: 'import numpy as np\n\ndef ridge(X, y, lam):\n    return np.linalg.lstsq(X, y, rcond=None)[0]\n',
          solution: 'import numpy as np\n\ndef ridge(X, y, lam):\n    X, y = np.asarray(X, float), np.asarray(y, float)\n    A = X.T @ X + lam * np.eye(X.shape[1])\n    return np.linalg.solve(A, X.T @ y)\n',
          tests: ['import numpy as np', 'rng = np.random.default_rng(0)', 'X = rng.standard_normal((50, 5))', 'y = X @ np.array([1.0, -2, 0.5, 0, 3]) + rng.normal(0, 0.1, 50)', 'def test_zero():', '    assert np.allclose(ridge(X, y, 0.0), np.linalg.lstsq(X, y, rcond=None)[0])', 'def test_shrink():', '    n0, n1 = np.linalg.norm(ridge(X, y, 0.0)), np.linalg.norm(ridge(X, y, 100.0))', '    assert n1 < 0.8 * n0', 'def test_identity():', '    b = ridge(np.eye(3), np.array([2.0, 4, 6]), 1.0)', '    assert np.allclose(b, [1, 2, 3])'].join('\n'),
          hints: ['A = XᵀX + λI.', 'Right side Xᵀy.', 'np.linalg.solve(A, rhs).'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Exploring bivariate numerical data”: Introduction to trend lines, Least-squares regression equations, Assessing the fit in least-squares regression (residual plots, R²)', why: 'Graded practice on fitting and diagnosing lines.' },
        { source: 'An Introduction to Statistical Learning (free PDF, with Python labs)', item: 'Chapter 3 “Linear Regression” and Chapter 5 “Resampling Methods” exercises', why: 'Regression, cross-validation and the bias–variance trade-off with labs.' },
        { source: 'OpenIntro Statistics (free PDF)', item: 'Chapter 8 “Introduction to linear regression” exercises', why: 'Interpretation, residuals and outliers.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does least squares minimise, how is it solved with matrices, and how do you avoid overfitting? Use the words "residual", "cross-validation" and "regularisation".',
      quiz: [
        { id: 'qz-qr', prompt: 'Why prefer QR (lstsq) over forming XᵀX?', answer: { kind: 'mc', options: ['It is always faster', 'Forming XᵀX squares the condition number', 'XᵀX is not symmetric', 'QR gives a different answer'], correct: 1 }, explain: 'Same solution in exact arithmetic; QR loses fewer digits.' },
        { id: 'qz-ridge', prompt: 'Increasing the ridge penalty λ…', answer: { kind: 'mc', options: ['Increases variance', 'Shrinks the coefficients, adding bias but reducing variance', 'Has no effect on the fit', 'Always improves training error'], correct: 1 }, explain: 'A deliberate bias for stability.' },
        { id: 'qz-lev', prompt: 'Which point pulls a fitted line most?', answer: { kind: 'mc', options: ['An outlier near x̄', 'An outlier far from x̄', 'A point on the line', 'The mean point'], correct: 1 }, explain: 'High leverage: far from the centre of the x values.' },
      ],
    },
  ],
};

export default topic;
