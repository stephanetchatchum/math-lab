/**
 * Probability and statistics 4.4 — Joint distributions and correlation.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { mean, normPdf, normalSampler, rng } from '../../prob';

const R = String.raw;

/** n samples of a bivariate normal with means 0, sds sx, sy and correlation rho. */
function bivar(n: number, sx: number, sy: number, rho: number, seed: number): Pt[] {
  const z = normalSampler(rng(seed));
  return Array.from({ length: n }, () => { const a = z(), b = z(); return [sx * a, sy * (rho * a + Math.sqrt(1 - rho * rho) * b)] as Pt; });
}
function corr(pts: Pt[]): number {
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
}
/** The k-sigma ellipse of the bivariate normal. */
const ellipse = (sx: number, sy: number, rho: number, k = 2): Pt[] => range(0, 2 * Math.PI, 97).map((t) => { const a = k * Math.cos(t), b = k * Math.sin(t); return [sx * a, sy * (rho * a + Math.sqrt(1 - rho * rho) * b)]; });
const dots = (pts: Pt[], role: 'q-x' | 'q-a' = 'q-x', r = 2.2): SceneItem[] => pts.map((p) => ({ kind: 'point', at: p, role, r }));
const bvPdf = (rho: number) => (x: number, y: number) => Math.exp(-(x * x - 2 * rho * x * y + y * y) / (2 * (1 - rho * rho))) / (2 * Math.PI * Math.sqrt(1 - rho * rho));

// ------------------------------------------------------------------ animations

function scatterAnim(): AnimationDef {
  const rhos = [0, 0.5, 0.9, -0.7];
  return anim(
    'correlation-scatter',
    'What correlation looks like',
    rhos.map((rho, i) => {
      const pts = bivar(300, 1, 1, rho, 30 + i);
      return frame(
        scene([-3.5, 3.5], [-3.5, 3.5], [...dots(pts), { kind: 'polyline', points: ellipse(1, 1, rho), role: 'q-a', width: 2, dash: true }], `Scatter of 300 points with correlation ${rho}.`, { size: [420, 420], xLabel: 'X', yLabel: 'Y' }),
        rho === 0
          ? `300 pairs X, Y with correlation 0: a round cloud. Knowing X tells you nothing about Y. Sample correlation ${fmt(corr(pts), 2)}.`
          : rho === -0.7
            ? `Correlation minus 0.7: large X goes with small Y. Sample correlation ${fmt(corr(pts), 2)}. The dashed ellipse holds about 86 percent of the points.`
            : `Correlation ${rho}: the cloud stretches along a rising line. Sample correlation ${fmt(corr(pts), 2)}.`,
        i === 0 ? { tex: R`\rho=\frac{\operatorname{Cov}(X,Y)}{\sigma_X\sigma_Y}\in[-1,1]`, say: 'rho equals the covariance over sigma X sigma Y, between minus 1 and 1' } : undefined,
      );
    }),
  );
}

function covAnim(): AnimationDef {
  const pts = bivar(40, 1, 1, 0.6, 41).map(([x, y]) => [x + 1, y + 1] as Pt);
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
  const rects: SceneItem[] = pts.map(([x, y]) => {
    const pos = (x - mx) * (y - my) > 0;
    return { kind: 'rect', x: Math.min(x, mx), y: Math.min(y, my), w: Math.abs(x - mx), h: Math.abs(y - my), role: pos ? 'error' : 'q-x', opacity: 0.16, stroke: false };
  });
  const cov = mean(pts.map(([x, y]) => (x - mx) * (y - my)));
  const base: SceneItem[] = [{ kind: 'vline', x: mx, role: 'muted', dash: true }, { kind: 'hline', y: my, role: 'muted', dash: true }];
  return anim(
    'covariance-rectangles',
    'Covariance as signed rectangles',
    [
      frame(scene([-2, 4], [-2, 4], [...base, ...dots(pts, 'q-x', 3.5)], 'Forty points with dashed lines at the mean of X and the mean of Y.', { size: [420, 420], xLabel: 'X', yLabel: 'Y' }), 'Forty pairs. The dashed lines mark the means of X and Y and split the plane into four quadrants.'),
      frame(scene([-2, 4], [-2, 4], [...base, ...rects, ...dots(pts, 'q-x', 3.5)], 'Each point joined to the mean point by a rectangle: red where the product is positive, blue where negative.', { size: [420, 420], xLabel: 'X', yLabel: 'Y' }), 'Each point makes a rectangle with the mean point. Upper right and lower left (both above or both below average) count positive, red. The other two count negative, blue.', { tex: R`\operatorname{Cov}(X,Y)=\mathbb E[(X-\mu_X)(Y-\mu_Y)]`, say: 'the covariance of X and Y is the expected product of the deviations' }),
      frame(scene([-2, 4], [-2, 4], [...base, ...rects, ...dots(pts, 'q-x', 3.5)], 'The same rectangles, with red dominating.', { size: [420, 420], xLabel: 'X', yLabel: 'Y' }), `The average signed area is the covariance: ${fmt(cov, 3)} here, positive because red wins. Its size depends on units; dividing by both standard deviations gives the correlation, ${fmt(corr(pts), 2)}.`),
    ],
  );
}

function conditionalAnim(): AnimationDef {
  const rho = 0.7;
  const f = bvPdf(rho);
  const x0 = 1.2;
  const condSd = Math.sqrt(1 - rho * rho);
  const base: SceneItem[] = [{ kind: 'contour', f, levels: [0.02, 0.06, 0.12, 0.18], role: 'q-x', width: 1.5 }];
  return anim(
    'marginal-conditional',
    'Marginals and conditionals',
    [
      frame(scene([-3, 3], [-3, 3], base, 'Contours of a joint density shaped like a tilted ellipse.', { size: [420, 420], xLabel: 'x', yLabel: 'y' }), 'A joint density f of x and y, shown by its contours: a hill of probability. Here X and Y are standard normal with correlation 0.7.', { tex: R`P((X,Y)\in A)=\iint_Af(x,y)\,dx\,dy`, say: 'P that X, Y lies in A is the double integral of f over A' }),
      frame(scene([-3, 3], [-3, 3], [...base, { kind: 'fn', f: (x) => -3 + 3 * normPdf(x), role: 'q-a', width: 3 }], 'The same contours with a bell curve along the bottom edge.', { size: [420, 420], xLabel: 'x', yLabel: 'y' }), 'Squash the hill sideways onto the x axis: integrating out y gives the marginal density of X alone, standard normal (yellow, along the bottom).', { tex: R`f_X(x)=\int f(x,y)\,dy`, say: 'f X of x is the integral of f over y' }),
      frame(scene([-3, 3], [-3, 3], [...base, { kind: 'vline', x: x0, role: 'error' }, { kind: 'polyline', points: range(-3, 3, 121).map((y) => [x0 + 1.2 * normPdf(y, rho * x0, condSd), y] as Pt), role: 'error', width: 3 }, { kind: 'point', at: [x0, rho * x0], role: 'error', r: 5 }], 'A vertical slice at x equals 1.2 with a narrower bell curve along it.', { size: [420, 420], xLabel: 'x', yLabel: 'y' }), `Now learn that X equals ${x0}. Slice the hill there and rescale: the conditional density of Y is normal with mean 0.7 times ${x0}, which is ${fmt(rho * x0, 3)}, and sd ${fmt(condSd, 3)}, narrower than 1. Knowing X tells you about Y.`, { tex: R`f_{Y\mid X}(y\mid x)=\frac{f(x,y)}{f_X(x)}`, say: 'the conditional density of Y given X equals f of x and y over f X of x' }),
    ],
  );
}

function zeroCorrReveal(): AnimationDef {
  const u = rng(55);
  const all: Pt[] = Array.from({ length: 400 }, () => { const x = 2 * u() - 1; return [x, x * x] as Pt; });
  const ns = [40, 400];
  return anim(
    'zero-correlation',
    'Uncorrelated but dependent',
    [
      ...ns.map((n) =>
        frame(scene([-1.2, 1.2], [-0.2, 1.2], [...dots(all.slice(0, n), 'q-x', 3)], `${n} points of Y equals X squared.`, { size: [480, 360], xLabel: 'X', yLabel: 'Y' }), `X uniform on minus 1 to 1 and Y equals X squared, ${n} points. Sample correlation: ${fmt(corr(all.slice(0, n)), 2)}.`),
      ),
      frame(scene([-1.2, 1.2], [-0.2, 1.2], [...dots(all, 'q-x', 3), { kind: 'line', through: [0, mean(all.map((p) => p[1]))], slope: 0, role: 'error', width: 2.5 }], 'The parabola of points with a flat best-fit line.', { size: [480, 360], xLabel: 'X', yLabel: 'Y' }), 'The best straight line is flat: the left half pulls the slope down exactly as much as the right half pushes it up. Correlation measures only linear association; Y is completely determined by X yet uncorrelated with it.'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const bvLab: SandboxDef = {
  id: 'bivariate-lab',
  title: 'Correlated normal pairs',
  intro: R`Pairs (X, Y) with standard deviations σ_X, σ_Y and correlation ρ, built as {{X=\sigma_XZ_1,\ Y=\sigma_Y(\rho Z_1+\sqrt{1-\rho^2}Z_2)|X equals sigma X Z 1 and Y equals sigma Y times rho Z 1 plus root 1 minus rho squared Z 2}} from independent standard normals. The dashed curve is the 2σ ellipse.`,
  sliders: [
    { id: 'sx', label: 'σ_X', min: 0.3, max: 2.5, step: 0.05, init: 1, role: 'q-x' },
    { id: 'sy', label: 'σ_Y', min: 0.3, max: 2.5, step: 0.05, init: 1, role: 'q-a' },
    { id: 'rho', label: 'ρ', min: -0.99, max: 0.99, step: 0.01, init: 0.6, role: 'error' },
    { id: 'n', label: 'points', min: 10, max: 1000, step: 10, init: 300, role: 'muted' },
  ],
  render: (s) => {
    const { sx, sy, rho } = s.values;
    const n = Math.round(s.values.n);
    const pts = bivar(n, sx, sy, rho, 7);
    const cov = rho * sx * sy;
    const readouts: Readout[] = [
      { label: 'sample correlation', value: fmt(corr(pts), 3), role: 'error' },
      { label: 'Cov(X, Y) = ρσ_Xσ_Y', value: fmt(cov, 3), role: 'muted' },
      { label: 'Var(X + Y)', value: fmt(sx * sx + sy * sy + 2 * cov, 4), role: 'q-x' },
      { label: 'Var(X − Y)', value: fmt(sx * sx + sy * sy - 2 * cov, 4), role: 'q-a' },
    ];
    return { scene: scene([-6, 6], [-6, 6], [...dots(pts, 'q-x', 2), { kind: 'polyline', points: ellipse(sx, sy, rho), role: 'q-a', width: 2, dash: true }], `Scatter of ${n} correlated normal pairs.`, { size: [440, 440], xLabel: 'X', yLabel: 'Y' }), readouts };
  },
  tryThis: [
    'Push ρ to 0.99: the cloud collapses onto a line. At −0.99, a falling line.',
    'With ρ = 0, change σ_X and σ_Y: the ellipse lines up with the axes.',
    'Compare Var(X + Y) and Var(X − Y) as ρ changes. Which one is used to cancel common noise?',
    'With 10 points, how far is the sample correlation from ρ?',
  ],
};

// ------------------------------------------------------------------ topic

const hookPts = bivar(250, 1, 1, 0.75, 9).map(([x, y]) => [170 + 8 * x, 70 + 10 * y] as Pt);

const topic: Topic = {
  id: 'ps-joint',
  course: 'prob',
  number: '4.4',
  title: 'Joint distributions and correlation',
  blurb: 'Covariance, independence, correlation.',
  icon: '⁘',
  prereqs: ['ps-distributions'],
  glossary: [
    { id: 'joint-distribution', term: 'Joint distribution', def: 'The distribution of several random variables together: a table {{p(x,y)|p of x and y}} or a density {{f(x,y)|f of x and y}} over the plane.' },
    { id: 'marginal-distribution', term: 'Marginal distribution', def: 'The distribution of one variable alone, obtained by summing or integrating the joint over the others.' },
    { id: 'conditional-distribution', term: 'Conditional distribution', def: 'The distribution of Y once X = x is known: {{f(x,y)/f_X(x)|f of x and y over f X of x}}, a slice of the joint rescaled to area 1.' },
    { id: 'independent-rvs', term: 'Independent random variables', def: 'X and Y with {{f(x,y)=f_X(x)f_Y(y)|f of x and y equals f X times f Y}}: the joint factors, and conditioning on one never changes the other.' },
    { id: 'covariance', term: 'Covariance', def: '{{\\operatorname{Cov}(X,Y)=\\mathbb E[(X-\\mu_X)(Y-\\mu_Y)]=\\mathbb E[XY]-\\mu_X\\mu_Y|the covariance is the expected product of deviations, also E X Y minus mu X mu Y}}. Positive when X and Y tend to be large together.' },
    { id: 'correlation-coefficient', term: 'Correlation coefficient ρ', def: 'Covariance divided by both standard deviations: unit-free, between −1 and 1. ±1 means an exact straight-line relation; 0 means no linear relation.' },
    { id: 'covariance-matrix', term: 'Covariance matrix', def: 'For a random vector, {{\\Sigma_{ij}=\\operatorname{Cov}(X_i,X_j)|Sigma i j equals the covariance of X i and X j}}: symmetric positive semidefinite (2.8), variances on the diagonal.' },
    { id: 'multivariate-normal', term: 'Multivariate normal', def: 'The bell curve in several dimensions, set by a mean vector and covariance matrix; its contours are ellipses along the eigenvectors of Σ.' },
  ],
  formulas: [
    { name: 'Marginal', tex: R`f_X(x)=\int f(x,y)\,dy`, say: 'f X of x is the integral of f over y' },
    { name: 'Covariance', tex: R`\operatorname{Cov}(X,Y)=\mathbb E[XY]-\mu_X\mu_Y`, say: 'the covariance equals E of X Y minus mu X mu Y' },
    { name: 'Correlation', tex: R`\rho=\frac{\operatorname{Cov}(X,Y)}{\sigma_X\sigma_Y}`, say: 'rho equals the covariance over sigma X sigma Y' },
    { name: 'Variance of a sum', tex: R`\operatorname{Var}(X\pm Y)=\operatorname{Var}X+\operatorname{Var}Y\pm2\operatorname{Cov}(X,Y)`, say: 'the variance of X plus or minus Y equals Var X plus Var Y plus or minus twice the covariance' },
    { name: 'Linear combinations', tex: R`\operatorname{Var}(\mathbf a^{\mathsf T}\mathbf X)=\mathbf a^{\mathsf T}\Sigma\,\mathbf a`, say: 'the variance of a transpose X equals a transpose Sigma a' },
    { name: 'Independence', tex: R`f(x,y)=f_X(x)\,f_Y(y)\ \Rightarrow\ \operatorname{Cov}=0`, say: 'if the joint factors, the covariance is 0' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Taller people tend to be heavier, but not always. How do you describe two random quantities that move together loosely?',
      scene: scene([145, 195], [35, 105], hookPts.map((p) => ({ kind: 'point' as const, at: p, role: 'q-x' as const, r: 2.5 })), 'A rising cloud of 250 simulated height and weight points.', { xLabel: 'height (cm)', yLabel: 'weight (kg)' }),
      teaser: R`With their joint distribution. The cloud of (height, weight) pairs rises from left to right: the two are positively correlated, here {{\rho\approx0.75|rho about 0.75}}. Correlation measures how tightly points follow a line; covariance measures how two variables vary together. Both are central to fitting models (4.8), combining errors (4.10) and reducing data (PCA, 2.9).`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: joint, marginal, conditional',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'One random variable (4.2) is rarely the whole story: inputs to a model, coordinates of a particle, pixels of an image all vary together. Double integrals (1.10) handle continuous pairs; covariance matrices are symmetric positive semidefinite (2.8). This leads to the CLT (4.5) and regression (4.8).' },
          ],
        },
        {
          id: 'joint',
          title: 'Joint distributions',
          blocks: [
            { type: 'p', text: R`A [[joint-distribution|joint distribution]] gives probabilities for pairs: a table {{p(x,y)=P(X=x,Y=y)|p of x and y equals P of X equals x and Y equals y}} or a density {{f(x,y)|f of x and y}}, where probability is volume under a surface: {{P((X,Y)\in A)=\iint_Af|the double integral of f over A}}.` },
          ],
        },
        {
          id: 'marg',
          title: 'Marginals and conditionals',
          blocks: [
            { type: 'p', text: R`The [[marginal-distribution|marginal]] of X ignores Y: sum each row of the table, or {{f_X(x)=\int f(x,y)\,dy|f X of x is the integral of f over y}}. The [[conditional-distribution|conditional]] of Y given X = x is the slice at x, rescaled: {{f(x,y)/f_X(x)|f of x and y over f X of x}}. It is conditional probability (4.1) for variables.` },
            { type: 'p', text: 'Marginals do not determine the joint: very different clouds can have identical marginals. The relationship lives in the joint.' },
          ],
        },
        {
          id: 'indep',
          title: 'Independence',
          blocks: [
            { type: 'p', text: R`X and Y are [[independent-rvs|independent]] if the joint factors: {{f(x,y)=f_X(x)f_Y(y)|f of x and y equals f X times f Y}}. Then every conditional equals the marginal, {{\mathbb E[XY]=\mathbb E X\,\mathbb E Y|E X Y equals E X times E Y}}, and variances add. Repeated measurements, separate dice and independent noise sources are the standard examples.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: what different correlations look like, covariance as signed rectangles, and marginal and conditional distributions of a joint density.', anims: [scatterAnim(), covAnim(), conditionalAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sign', prompt: 'A cloud falls from upper left to lower right. Its correlation is…', answer: { kind: 'mc', options: ['Positive', 'Negative', 'Zero', 'Undefined'], correct: 1 }, explain: 'Large X with small Y.' },
        { id: 'rc-marg', prompt: 'To get the marginal of X from a joint table you…', answer: { kind: 'mc', options: ['Sum over y for each x', 'Multiply the rows', 'Take the diagonal', 'Divide by P(Y)'], correct: 0 }, explain: 'Add up all the ways X = x can happen.' },
        { id: 'rc-cond', prompt: 'For correlated normals, conditioning on X makes the spread of Y…', answer: { kind: 'mc', options: ['Larger', 'Smaller', 'Unchanged', 'Zero'], correct: 1 }, explain: 'Var(Y | X) = σ_Y²(1 − ρ²): information about X reduces uncertainty about Y.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: covariance and correlation',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'cov',
          title: 'Covariance',
          blocks: [
            { type: 'p', text: R`[[covariance|Covariance]] {{\operatorname{Cov}(X,Y)=\mathbb E[(X-\mu_X)(Y-\mu_Y)]=\mathbb E[XY]-\mu_X\mu_Y|the covariance is the expected product of deviations, or E X Y minus mu X mu Y}}: positive when X and Y are above (or below) their means together. {{\operatorname{Cov}(X,X)=\operatorname{Var}X|the covariance of X with itself is the variance}}.` },
            { type: 'p', text: R`The key use: {{\operatorname{Var}(X+Y)=\operatorname{Var}X+\operatorname{Var}Y+2\operatorname{Cov}(X,Y)|the variance of X plus Y equals Var X plus Var Y plus twice the covariance}}. Independent errors add in quadrature; positively correlated errors add more; and subtracting two positively correlated readings cancels their common noise (differential measurements, paired experiments).` },
          ],
        },
        {
          id: 'corr',
          title: 'Correlation',
          blocks: [
            { type: 'p', text: R`Covariance has units (cm·kg) and grows if you change cm to mm. The [[correlation-coefficient|correlation]] {{\rho=\operatorname{Cov}/(\sigma_X\sigma_Y)|rho equals the covariance over sigma X sigma Y}} is unit-free and lies in [−1, 1] (by Cauchy–Schwarz, 2.6: it is the cosine of the angle between the centred variables). {{\rho=\pm1|rho plus or minus 1}} exactly when Y is a linear function of X.` },
            {
              type: 'list',
              items: [
                'Independent ⇒ uncorrelated, but not the other way: Y = X² can have ρ = 0 (the predict step).',
                'Correlation is not causation: ice-cream sales and drownings both rise in summer.',
                'One outlier can create or destroy a correlation; always look at the scatter plot.',
              ],
            },
          ],
        },
        {
          id: 'matrix',
          title: 'Covariance matrices',
          blocks: [
            { type: 'p', text: R`For a vector {{\mathbf X=(X_1,\dots,X_d)|X 1 to X d}}, the [[covariance-matrix|covariance matrix]] {{\Sigma_{ij}=\operatorname{Cov}(X_i,X_j)|Sigma i j equals the covariance of X i and X j}} is symmetric positive semidefinite. Any linear combination has {{\operatorname{Var}(\mathbf a^{\mathsf T}\mathbf X)=\mathbf a^{\mathsf T}\Sigma\mathbf a\ge0|the variance of a transpose X equals a transpose Sigma a, never negative}}.` },
            { type: 'p', text: R`The [[multivariate-normal|multivariate normal]] has elliptical contours whose axes are the eigenvectors of Σ, with lengths proportional to the square roots of the eigenvalues (2.8). PCA (2.9) finds exactly these axes from data.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: bvLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'X is uniform on [−1, 1] and Y = X². Y is completely determined by X. What is their correlation?',
      answer: { kind: 'mc', options: ['1', 'Close to 1', '0', '−1'], correct: 2 },
      reveal: zeroCorrReveal(),
      explain: R`{{\operatorname{Cov}(X,X^2)=\mathbb E[X^3]-\mathbb E[X]\,\mathbb E[X^2]=0-0=0|the covariance of X and X squared is E X cubed minus E X times E X squared, 0 minus 0}}, by symmetry. Correlation only sees straight-line trends; a perfect U-shaped dependence is invisible to it.`,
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
          title: 'Estimating and generating',
          blocks: [
            { type: 'p', text: R`From data, the sample covariance {{\frac1{n-1}\sum(x_i-\bar x)(y_i-\bar y)|1 over n minus 1 times the sum of products of deviations}} and the sample correlation r estimate Cov and ρ. Centre first: the one-pass formula {{\overline{xy}-\bar x\bar y|mean of x y minus x bar y bar}} cancels badly when the means are large.` },
            { type: 'p', text: R`To generate correlated normals with covariance Σ, factor {{\Sigma=LL^{\mathsf T}|Sigma equals L L transpose}} (Cholesky, 2.8) and set {{\mathbf X=L\mathbf Z|X equals L Z}} with independent standard normals Z. Then {{\operatorname{Cov}(L\mathbf Z)=LL^{\mathsf T}=\Sigma|the covariance of L Z is L L transpose, Sigma}}.` },
            { type: 'p', text: 'The sample correlation of n points has standard error of roughly (1 − ρ²)/√n: with 20 points, r = 0.4 is weak evidence of any correlation at all (4.7).' },
            { type: 'note', kind: 'compsci', text: 'With more variables than samples (genomics, finance), the sample covariance matrix is singular. Shrinkage estimators blend it with a diagonal matrix to make it usable.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nrng = np.random.default_rng(0)\nSigma = np.array([[4.0, 3.0],\n                  [3.0, 9.0]])          # sd 2 and 3, correlation 0.5\nL = np.linalg.cholesky(Sigma)\nZ = rng.standard_normal((50_000, 2))\nX = Z @ L.T                            # rows are correlated pairs\n\nprint(np.cov(X, rowvar=False))         # close to Sigma\nprint(np.corrcoef(X[:, 0], X[:, 1])[0, 1])   # close to 0.5\nprint(np.var(X[:, 0] + X[:, 1], ddof=1))     # close to 4 + 9 + 2*3 = 19", say: 'Build the covariance matrix with standard deviations 2 and 3 and correlation 0.5, take its Cholesky factor, and multiply 50 thousand pairs of independent standard normals by it. The sample covariance matrix comes out close to Sigma, the correlation close to 0.5, and the variance of the sum close to 4 plus 9 plus 2 times 3, which is 19.' },
            { type: 'note', kind: 'python', text: 'np.cov treats rows as variables by default; pass rowvar=False when each row is an observation. np.corrcoef returns a matrix: take the off-diagonal entry.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Reading correlation as causation.',
                'Concluding independence from zero correlation.',
                'Adding standard deviations of correlated errors, or ignoring the covariance term.',
                'Trusting r without plotting the data (outliers, curves, clusters).',
                'Mixing up np.cov’s rowvar convention.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finance: portfolio risk is aᵀΣa; diversification works because asset correlations are below 1.' },
            { type: 'p', text: 'Data assimilation (weather): background-error covariance matrices spread an observation’s influence to nearby grid points.' },
            { type: 'p', text: 'Gaussian processes (10.x) model unknown functions through a covariance between function values.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Joint distributions describe variables together; marginals sum out, conditionals slice.',
                'Independent: the joint factors; then E[XY] = E[X]E[Y] and variances add.',
                'Cov(X, Y) = E[XY] − μ_Xμ_Y; ρ = Cov/(σ_Xσ_Y) ∈ [−1, 1] measures linear association only.',
                'Var(X ± Y) = Var X + Var Y ± 2Cov; Var(aᵀX) = aᵀΣa.',
                'Generate correlated normals with a Cholesky factor of Σ.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`X and Y are each 0 or 1 with {{P(0,0)=0.4|P of 0, 0 equals 0.4}}, {{P(0,1)=0.1|P of 0, 1 equals 0.1}}, {{P(1,0)=0.1|P of 1, 0 equals 0.1}}, {{P(1,1)=0.4|P of 1, 1 equals 0.4}}. Find the marginals, the covariance and the correlation.`,
      lines: [
        { tex: R`P(X=1)=0.1+0.4=0.5,\quad P(Y=1)=0.5`, say: 'P of X equals 1 is 0.5, and the same for Y', why: 'Sum the joint over the other variable.' },
        { tex: R`\mathbb E[XY]=P(1,1)=0.4`, say: 'E of X Y equals P of 1, 1, which is 0.4', why: 'XY is 1 only when both are 1.' },
        { tex: R`\operatorname{Cov}=0.4-0.5\cdot0.5=0.15`, say: 'the covariance is 0.4 minus 0.25, which is 0.15', why: 'E[XY] − E[X]E[Y].' },
        { tex: R`\rho=\frac{0.15}{\sqrt{0.25}\sqrt{0.25}}=0.6`, say: 'rho equals 0.15 over 0.5 times 0.5, which is 0.6', why: 'Bernoulli(1/2) has variance 0.25.' },
      ],
      takeaway: 'Marginals by summing, covariance by E[XY] − E[X]E[Y], correlation by dividing by both standard deviations.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-cov',
          prompt: 'E[XY] = 10, E[X] = 2, E[Y] = 3. Find Cov(X, Y).',
          answer: { kind: 'numeric', value: 4, absTol: 1e-9 },
          hints: ['Cov = E[XY] − E[X]E[Y].', '10 − 6.', '4.'],
          solution: [{ tex: R`10-2\cdot3=4`, say: '10 minus 6 equals 4', why: 'Positive: they move together.' }],
          solutionFinal: '4',
          truth: '10 - 2*3',
        },
        {
          id: 'yt-varsum',
          prompt: 'Var X = 4, Var Y = 9, Cov(X, Y) = 3. Find Var(X + Y).',
          answer: { kind: 'numeric', value: 19, absTol: 1e-9 },
          hints: ['Var(X + Y) = Var X + Var Y + 2Cov.', '4 + 9 + 6.', '19.'],
          solution: [{ tex: R`4+9+2(3)=19`, say: '4 plus 9 plus 6 equals 19', why: 'More than 13, the independent case.' }],
          solutionFinal: '19',
          truth: '4 + 9 + 2*3',
        },
        {
          id: 'yt-rho',
          prompt: 'Cov(X, Y) = 6, σ_X = 2, σ_Y = 5. Find the correlation.',
          answer: { kind: 'numeric', value: 0.6, absTol: 1e-9 },
          hints: ['ρ = Cov/(σ_Xσ_Y).', '6/10.', '0.6.'],
          solution: [{ tex: R`\rho=\frac{6}{2\cdot5}=0.6`, say: 'rho equals 6 over 10, which is 0.6', why: 'Unit-free.' }],
          solutionFinal: '0.6',
          truth: 'Rational(6, 10)',
        },
        {
          id: 'yt-diff',
          prompt: 'X and Y are independent with variances 4 and 9. Find Var(X − Y).',
          answer: { kind: 'numeric', value: 13, absTol: 1e-9 },
          hints: ['Var(X − Y) = Var X + Var Y − 2Cov.', 'Independent: Cov = 0.', '4 + 9.'],
          solution: [{ tex: R`4+9=13`, say: '4 plus 9 equals 13', why: 'Variances add even when you subtract the variables.' }],
          solutionFinal: '13',
          truth: '4 + 9',
        },
        {
          id: 'yt-indep',
          prompt: 'Cov(X, Y) = 0. Are X and Y necessarily independent?',
          answer: { kind: 'mc', options: ['Yes', 'No'], correct: 1 },
          hints: ['Think of Y = X² with symmetric X.', 'Covariance only detects linear trends.', 'Independence needs the whole joint to factor.'],
          solution: [{ tex: R`\operatorname{Cov}(X,X^2)=0\ \text{yet dependent}`, say: 'the covariance of X and X squared is 0, yet they are dependent', why: 'For jointly normal variables, though, zero covariance does imply independence.' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-corr',
        title: 'Sample correlation',
        prompt: 'Write `correlation(x, y)` returning the sample (Pearson) correlation of two equal-length sequences, centring first. Do not use np.corrcoef.',
        starter: 'import numpy as np\n\ndef correlation(x, y):\n    x, y = np.asarray(x, float), np.asarray(y, float)\n    return float(np.mean(x * y))\n',
        solution: 'import numpy as np\n\ndef correlation(x, y):\n    x, y = np.asarray(x, float), np.asarray(y, float)\n    dx, dy = x - x.mean(), y - y.mean()\n    return float(np.sum(dx * dy) / np.sqrt(np.sum(dx * dx) * np.sum(dy * dy)))\n',
        tests: ['import numpy as np', 'def test_line():', '    x = np.arange(10.0)', '    assert abs(correlation(x, 3 * x + 2) - 1) < 1e-12', '    assert abs(correlation(x, -x) + 1) < 1e-12', 'def test_random():', '    rng = np.random.default_rng(3)', '    a, b = rng.standard_normal(200), rng.standard_normal(200)', '    assert abs(correlation(a, b) - np.corrcoef(a, b)[0, 1]) < 1e-12', 'def test_offset():', '    x = np.array([1e9 + 1, 1e9 + 2, 1e9 + 3])', '    assert abs(correlation(x, [1, 2, 3]) - 1) < 1e-9'].join('\n'),
        hints: ['Subtract the means.', 'Sum of products over √(sum of squares × sum of squares).', 'The n − 1 factors cancel.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to generate correlated normal pairs with a Cholesky factor.',
      template: "import numpy as np\nSigma = np.array([[1.0, 0.8], [0.8, 1.0]])\nL = np.linalg.⟦f⟧(Sigma)\nrng = np.random.default_rng(0)\nZ = rng.standard_normal((40_000, 2))\nX = Z @ L.⟦t⟧\nr = np.corrcoef(X[:, 0], X[:, 1])[0, 1]\n",
      blanks: [
        { id: 'f', answers: ['cholesky'], check: 'exact', width: 9, hint: 'Σ = L Lᵀ.' },
        { id: 't', answers: ['T'], check: 'exact', width: 2, hint: 'Each row z becomes (L z)ᵀ = z Lᵀ.' },
      ],
      tests: ['def test_corr():', '    assert abs(r - 0.8) < 0.01', '    assert abs(X[:, 1].std() - 1) < 0.02'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Finance', title: 'Diversification', text: 'Portfolio variance aᵀΣa falls when assets are weakly correlated.' },
        { field: 'Meteorology', title: 'Data assimilation', text: 'Error covariances decide how observations correct a forecast.' },
        { field: 'Genetics', title: 'Heritability', text: 'Correlations between relatives estimate genetic and environmental contributions.' },
        { field: 'Experiments', title: 'Paired designs', text: 'Measuring before and after on the same subject cancels shared variation.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-marg',
          title: 'Marginals from a table',
          difficulty: 'easy',
          prompt: 'Write `marginals(P)` for a 2D NumPy array P[i, j] = P(X = xᵢ, Y = yⱼ), returning (pX, pY).',
          starter: 'import numpy as np\n\ndef marginals(P):\n    return P[:, 0], P[0, :]\n',
          solution: 'import numpy as np\n\ndef marginals(P):\n    P = np.asarray(P, float)\n    return P.sum(axis=1), P.sum(axis=0)\n',
          tests: ['import numpy as np', 'def test_table():', '    P = np.array([[0.4, 0.1], [0.1, 0.4]])', '    px, py = marginals(P)', '    assert np.allclose(px, [0.5, 0.5]) and np.allclose(py, [0.5, 0.5])', 'def test_shape():', '    P = np.full((3, 4), 1 / 12)', '    px, py = marginals(P)', '    assert px.shape == (3,) and py.shape == (4,) and np.allclose(py, 0.25)'].join('\n'),
          hints: ['Sum over the other variable.', 'axis=1 sums along each row.', 'axis=0 sums down each column.'],
        },
        {
          id: 'pb-varsum',
          title: 'Variance of sum and difference',
          difficulty: 'easy',
          prompt: 'Write `var_sum_diff(vx, vy, rho)` returning (Var(X + Y), Var(X − Y)) given the two variances and the correlation.',
          starter: 'def var_sum_diff(vx, vy, rho):\n    return vx + vy, vx + vy\n',
          solution: 'import math\n\ndef var_sum_diff(vx, vy, rho):\n    c = rho * math.sqrt(vx * vy)\n    return vx + vy + 2 * c, vx + vy - 2 * c\n',
          tests: ['def test_values():', '    s, d = var_sum_diff(4, 9, 0.5)', '    assert abs(s - 19) < 1e-12 and abs(d - 7) < 1e-12', 'def test_cancel():', '    s, d = var_sum_diff(1, 1, 1)', '    assert abs(d) < 1e-12'].join('\n'),
          hints: ['Cov = ρσ_Xσ_Y.', 'σ = √variance.', '± 2Cov.'],
        },
        {
          id: 'pb-gen',
          title: 'Correlated normal generator',
          difficulty: 'medium',
          prompt: 'Write `correlated_normals(n, sx, sy, rho, seed=0)` returning an (n, 2) NumPy array of pairs with means 0, standard deviations sx and sy, and correlation rho, using a Cholesky factor of the covariance matrix.',
          starter: 'import numpy as np\n\ndef correlated_normals(n, sx, sy, rho, seed=0):\n    rng = np.random.default_rng(seed)\n    return rng.standard_normal((n, 2))\n',
          solution: 'import numpy as np\n\ndef correlated_normals(n, sx, sy, rho, seed=0):\n    S = np.array([[sx * sx, rho * sx * sy], [rho * sx * sy, sy * sy]])\n    L = np.linalg.cholesky(S)\n    rng = np.random.default_rng(seed)\n    return rng.standard_normal((n, 2)) @ L.T\n',
          tests: ['import numpy as np', 'def test_stats():', '    X = correlated_normals(60_000, 2.0, 0.5, -0.6, seed=4)', '    assert X.shape == (60_000, 2)', '    assert abs(X[:, 0].std() - 2.0) < 0.03 and abs(X[:, 1].std() - 0.5) < 0.01', '    assert abs(np.corrcoef(X.T)[0, 1] + 0.6) < 0.01'].join('\n'),
          hints: ['Build Σ with variances on the diagonal and ρσ_Xσ_Y off it.', 'L = np.linalg.cholesky(Σ).', 'Rows of Z @ L.T have covariance Σ.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Exploring bivariate numerical data”: Scatterplots, Correlation coefficients; and “Random variables”: Combining random variables', why: 'Practice reading scatter plots and combining variances.' },
        { source: 'Harvard Stat 110 (free online)', item: 'Strategic Practice and Homework on joint distributions and covariance (sets 7–8)', why: 'Problems with full solutions on marginals, conditionals and covariance.' },
        { source: 'Blitzstein & Hwang, “Introduction to Probability” (free PDF)', item: 'Chapter 7 “Joint distributions” exercises', why: 'Covariance, correlation and the multivariate normal.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what do joint, marginal and conditional distributions describe, what do covariance and correlation measure, and why is zero correlation not independence? Use the words "marginal", "covariance" and "linear".',
      quiz: [
        { id: 'qz-units', prompt: 'Changing X from metres to centimetres multiplies Cov(X, Y) by…', answer: { kind: 'mc', options: ['1', '100', '10 000', '0.01'], correct: 1 }, explain: 'Covariance scales with each variable; correlation does not change.' },
        { id: 'qz-range', prompt: 'The correlation of two variables can be…', answer: { kind: 'mc', options: ['Any real number', 'Between −1 and 1', 'Between 0 and 1', 'Only −1, 0 or 1'], correct: 1 }, explain: 'Cauchy–Schwarz.' },
        { id: 'qz-paired', prompt: 'Two readings share a common noise source (ρ = 0.9). Their difference has variance…', answer: { kind: 'mc', options: ['Larger than the sum of the variances', 'Smaller than the sum of the variances', 'Equal to the sum', 'Zero'], correct: 1 }, explain: 'Var(X − Y) = Var X + Var Y − 2Cov.' },
      ],
    },
  ],
};

export default topic;
