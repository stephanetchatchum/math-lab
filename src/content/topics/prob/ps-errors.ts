/**
 * Probability and statistics 4.10 — Uncertainty and error propagation.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { histItems, mean, normPdf, normalSampler, rng, sd } from '../../prob';

const R = String.raw;

const circle = (c: Pt, r: number): Pt[] => range(0, 2 * Math.PI, 73).map((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);

// ------------------------------------------------------------------ animations

function targetAnim(): AnimationDef {
  const rings: SceneItem[] = [3, 2, 1].map((r) => ({ kind: 'polyline' as const, points: circle([0, 0], r), role: 'muted' as const, width: 1.5, closed: true }));
  const cases: { bias: Pt; s: number; cap: string }[] = [
    { bias: [0, 0], s: 0.25, cap: 'Accurate and precise: the shots cluster tightly around the centre. Small random error, no systematic error.' },
    { bias: [1.4, 1.1], s: 0.25, cap: 'Precise but not accurate: a tight cluster in the wrong place. A systematic error (miscalibration, a wrong model) that repeating measurements will never reveal or remove.' },
    { bias: [0, 0], s: 1.1, cap: 'Accurate but imprecise: centred on the target but scattered. Random error. Averaging n shots shrinks it like 1 over root n.' },
    { bias: [-1.2, 0.9], s: 1.0, cap: 'Neither: biased and scattered. Uncertainty budgets must account for both kinds of error.' },
  ];
  return anim(
    'accuracy-precision',
    'Accuracy and precision',
    cases.map((c, i) => {
      const z = normalSampler(rng(300 + i));
      const pts: Pt[] = Array.from({ length: 25 }, () => [c.bias[0] + c.s * z(), c.bias[1] + c.s * z()]);
      return frame(scene([-3.5, 3.5], [-3.5, 3.5], [...rings, { kind: 'point', at: [0, 0], role: 'done', r: 4 }, ...pts.map((p) => ({ kind: 'point' as const, at: p, role: 'error' as const, r: 3.5 }))], 'A target with 25 shots.', { size: [380, 380], axes: false, grid: false }), c.cap);
    }),
  );
}

function linearAnim(): AnimationDef {
  const f = (x: number) => x * x;
  const x0 = 3, s = 0.25;
  const slope = 2 * x0;
  const inX = (x: number) => 2.5 * normPdf(x, x0, s);
  const outY = (y: number) => 2.5 * normPdf(y, f(x0), slope * s);
  const base: SceneItem[] = [{ kind: 'fn', f, role: 'q-x', width: 3 }];
  return anim(
    'linear-propagation',
    'Propagating an error through a function',
    [
      frame(scene([0, 5], [0, 16], [...base, { kind: 'polyline', points: range(x0 - 4 * s, x0 + 4 * s, 60).map((x) => [x, inX(x)] as Pt), role: 'q-a', width: 2.5 }, { kind: 'vline', x: x0, role: 'q-a', dash: true }], 'The curve y equals x squared with a narrow bell curve on the x axis at 3.', { xLabel: 'x', yLabel: 'y' }), 'A measured input x equals 3 plus or minus 0.25 (yellow bell on the x axis). What is the uncertainty of y equals x squared?'),
      frame(scene([0, 5], [0, 16], [...base, { kind: 'polyline', points: range(x0 - 4 * s, x0 + 4 * s, 60).map((x) => [x, inX(x)] as Pt), role: 'q-a', width: 2.5 }, { kind: 'line', through: [x0, f(x0)], slope, role: 'error', width: 2, dash: true }, { kind: 'segment', a: [x0 - s, f(x0) - slope * s], b: [x0 + s, f(x0) + slope * s], role: 'error', width: 4 }], 'The tangent line at 3 mapping the input spread to an output spread.', { xLabel: 'x', yLabel: 'y' }), 'Near x equals 3 the curve is almost its tangent line, with slope f prime equals 6. A small change in x is multiplied by 6.', { tex: R`\delta y\approx f'(x_0)\,\delta x`, say: 'delta y is about f prime of x 0 times delta x' }),
      frame(scene([0, 5], [0, 16], [...base, { kind: 'polyline', points: range(x0 - 4 * s, x0 + 4 * s, 60).map((x) => [x, inX(x)] as Pt), role: 'q-a', width: 2.5 }, { kind: 'polyline', points: range(f(x0) - 4 * slope * s, f(x0) + 4 * slope * s, 60).map((y) => [outY(y) * 1.2, y] as Pt), role: 'error', width: 2.5 }, { kind: 'hline', y: f(x0), role: 'error', dash: true }], 'An output bell curve drawn along the y axis around 9.', { xLabel: 'x', yLabel: 'y' }), `So y is about 9 plus or minus 6 times 0.25, which is 1.5: the output sd is the absolute slope times the input sd. Valid while the curve is nearly straight across the input spread.`, { tex: R`\sigma_y\approx\lvert f'(x_0)\rvert\,\sigma_x`, say: 'sigma y is about absolute f prime of x 0 times sigma x' }),
    ],
  );
}

function pendulumAnim(): AnimationDef {
  const L0 = 1.0, sL = 0.005, T0 = 2.007, sT = 0.01;
  const g = (L: number, T: number) => (4 * Math.PI * Math.PI * L) / (T * T);
  const g0 = g(L0, T0);
  const relLin = Math.sqrt((sL / L0) ** 2 + (2 * sT / T0) ** 2);
  const sLin = g0 * relLin;
  const z = normalSampler(rng(401));
  const sims = Array.from({ length: 6000 }, () => g(L0 + sL * z(), T0 + sT * z()));
  const lo = g0 - 5 * sLin, hi = g0 + 5 * sLin;
  const ymax = normPdf(0, 0, sLin) * 1.3;
  const contrib = [(sL / L0) ** 2, (2 * sT / T0) ** 2];
  return anim(
    'pendulum-mc',
    'Monte Carlo error propagation',
    [
      frame(scene([lo, hi], [0, ymax], histItems(sims.slice(0, 300), lo, hi, 30, 'q-x'), 'Histogram of 300 simulated values of g.', { xLabel: 'g (m/s²)', yLabel: 'density' }), `A pendulum: L equals 1.000 plus or minus 0.005 metres, period T equals 2.007 plus or minus 0.010 seconds, so g equals 4 pi squared L over T squared, about ${fmt(g0, 4)}. Monte Carlo: draw L and T from their error distributions 300 times and compute g each time.`, { tex: R`g=\frac{4\pi^2L}{T^2}`, say: 'g equals 4 pi squared L over T squared' }),
      frame(scene([lo, hi], [0, ymax], [...histItems(sims, lo, hi, 40, 'q-x'), { kind: 'fn', f: (x) => normPdf(x, g0, sLin), role: 'q-a', width: 2.5 }], 'A histogram of 6000 values of g with a normal curve from the linear formula.', { xLabel: 'g (m/s²)', yLabel: 'density' }), `6000 draws: the spread of g is ${fmt(sd(sims), 3)}. The linear formula (yellow) predicts ${fmt(sLin, 3)}: they agree because the errors are small.`, { tex: R`\Big(\frac{\sigma_g}{g}\Big)^2\approx\Big(\frac{\sigma_L}{L}\Big)^2+\Big(2\frac{\sigma_T}{T}\Big)^2`, say: 'the relative error of g squared is about the relative error of L squared plus twice the relative error of T, squared' }),
      frame(scene([0, 3], [0, 1.1], [{ kind: 'rect', x: 0.4, y: 0, w: 0.8, h: contrib[0] / (contrib[0] + contrib[1]), role: 'q-x', opacity: 0.7 }, { kind: 'rect', x: 1.8, y: 0, w: 0.8, h: contrib[1] / (contrib[0] + contrib[1]), role: 'error', opacity: 0.7 }, { kind: 'label', at: [0.8, 0.95], text: 'length L', role: 'q-x', size: 14 }, { kind: 'label', at: [2.2, 0.95], text: 'period T', role: 'error', size: 14 }], 'Two bars showing the share of the variance of g from L and from T.', { xLabel: '', yLabel: 'share of variance' }), `Error budget: the period contributes ${fmt(100 * contrib[1] / (contrib[0] + contrib[1]), 2)} percent of the variance of g, because T is squared and its relative error doubles. To improve g, time more swings; measuring L better barely helps.`),
    ],
  );
}

function differenceReveal(): AnimationDef {
  const z = normalSampler(rng(501));
  const a = Array.from({ length: 5000 }, () => 100 + 0.5 * z());
  const b = Array.from({ length: 5000 }, () => 99 + 0.5 * z());
  const d = a.map((v, i) => v - b[i]);
  return anim(
    'cancellation',
    'Subtracting nearly equal numbers',
    [
      frame(scene([97, 102], [0, 0.95], [...histItems(a, 97, 102, 50, 'q-x'), ...histItems(b, 97, 102, 50, 'q-a')], 'Two overlapping histograms near 99 and 100.', { xLabel: 'measured length (mm)', yLabel: 'density' }), 'Two lengths measured to plus or minus 0.5 mm: 100.0 and 99.0. Each has a relative error of half a percent.'),
      frame(scene([-2, 4], [0, 0.7], [...histItems(d, -2, 4, 40, 'error'), { kind: 'fn', f: (x) => normPdf(x, 1, 0.5 * Math.SQRT2), role: 'q-a', width: 2.5 }, { kind: 'vline', x: 0, role: 'muted', dash: true }], 'A wide histogram of differences centred at 1 with a tail below 0.', { xLabel: 'difference (mm)', yLabel: 'density' }), `Their difference is 1.0 plus or minus ${fmt(sd(d), 2)} mm: the absolute errors add in quadrature, 0.5 root 2, while the value shrank to 1. Relative error ${fmt((100 * sd(d)) / mean(d), 2)} percent. In ${fmt(100 * d.filter((v) => v < 0).length / d.length, 2)} percent of trials the sign is even wrong.`, { tex: R`\sigma_{a-b}=\sqrt{\sigma_a^2+\sigma_b^2}`, say: 'sigma of a minus b is root of sigma a squared plus sigma b squared' }),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const OPS: Record<string, { label: string; f: (x: number, y: number) => number; grad: (x: number, y: number) => [number, number] }> = {
  sum: { label: 'x + y', f: (x, y) => x + y, grad: () => [1, 1] },
  diff: { label: 'x − y', f: (x, y) => x - y, grad: () => [1, -1] },
  prod: { label: 'x · y', f: (x, y) => x * y, grad: (x, y) => [y, x] },
  quot: { label: 'x / y', f: (x, y) => x / y, grad: (x, y) => [1 / y, -x / (y * y)] },
  pow: { label: 'x³ · y', f: (x, y) => x ** 3 * y, grad: (x, y) => [3 * x * x * y, x ** 3] },
  exp: { label: 'exp(x) · y', f: (x, y) => Math.exp(x) * y, grad: (x, y) => [Math.exp(x) * y, Math.exp(x)] },
};

const propLab: SandboxDef = {
  id: 'propagation-lab',
  title: 'Linear formula versus Monte Carlo',
  intro: R`Two measured inputs x ± σ_x and y ± σ_y, possibly correlated (ρ). The output f(x, y) is propagated two ways: the linear formula {{\sigma_f^2=\nabla f^{\mathsf T}\Sigma\nabla f|sigma f squared equals grad f transpose Sigma grad f}} (yellow curve) and 20 000 Monte Carlo draws (histogram).`,
  choices: [{ id: 'op', label: 'f(x, y)', init: 'quot', options: Object.entries(OPS).map(([value, o]) => ({ value, label: o.label })) }],
  sliders: [
    { id: 'x', label: 'x', min: 0.2, max: 5, step: 0.05, init: 2, role: 'q-x' },
    { id: 'sx', label: 'σ_x', min: 0, max: 1.5, step: 0.01, init: 0.1, role: 'q-x' },
    { id: 'y', label: 'y', min: 0.2, max: 5, step: 0.05, init: 1, role: 'q-a' },
    { id: 'sy', label: 'σ_y', min: 0, max: 1, step: 0.01, init: 0.1, role: 'q-a' },
    { id: 'rho', label: 'correlation ρ', min: -0.99, max: 0.99, step: 0.01, init: 0, role: 'error' },
  ],
  render: (s) => {
    const { x, sx, y, sy, rho } = s.values;
    const op = OPS[s.choices.op];
    const [gx, gy] = op.grad(x, y);
    const sLin = Math.sqrt(gx * gx * sx * sx + gy * gy * sy * sy + 2 * gx * gy * rho * sx * sy);
    const f0 = op.f(x, y);
    const z = normalSampler(rng(77));
    const sims: number[] = [];
    for (let i = 0; i < 20000; i++) { const a = z(), b = z(); sims.push(op.f(x + sx * a, y + sy * (rho * a + Math.sqrt(1 - rho * rho) * b))); }
    const sorted = sims.slice().sort((p, q) => p - q);
    const lo = Math.min(sorted[200], f0 - 4 * sLin), hi = Math.max(sorted[19800], f0 + 4 * sLin);
    const span = Math.max(hi - lo, 1e-6);
    const xr: [number, number] = [lo - 0.05 * span, hi + 0.05 * span];
    const finite = sims.filter((v) => Number.isFinite(v));
    const peak = sLin > 0 ? normPdf(0, 0, sLin) : 1;
    const items: SceneItem[] = [...histItems(finite, xr[0], xr[1], 50, 'q-x'), ...(sLin > 0 ? [{ kind: 'fn' as const, f: (v: number) => normPdf(v, f0, sLin), role: 'q-a' as const, width: 2.5 }] : []), { kind: 'vline', x: f0, role: 'muted', dash: true }];
    const readouts: Readout[] = [
      { label: 'f at the inputs', value: fmt(f0, 4), role: 'muted' },
      { label: 'linear σ_f', value: fmt(sLin, 3), role: 'q-a' },
      { label: 'Monte Carlo σ_f', value: fmt(sd(finite), 3), role: 'q-x' },
      { label: 'Monte Carlo mean', value: fmt(mean(finite), 4), role: 'q-x' },
      { label: 'relative error', value: `${fmt((100 * sLin) / Math.abs(f0 || 1e-12), 3)}%`, role: 'done' },
    ];
    return { scene: scene(xr, [0, peak * 1.6], items, `Distribution of ${op.label} by Monte Carlo and the linear formula.`, { xLabel: op.label, yLabel: 'density' }), readouts };
  },
  tryThis: [
    'x − y with x = 2, y = 1.9: a tiny result with a huge relative error.',
    'x − y with ρ = 0.95: correlated errors cancel. Then x + y with ρ = 0.95: they pile up.',
    'x / y with y = 0.3 and σ_y = 0.1: the Monte Carlo histogram is skewed and wider than the linear formula says.',
    'x³ · y: the relative error of x counts three times.',
  ],
};

// ------------------------------------------------------------------ topic

const topic: Topic = {
  id: 'ps-errors',
  course: 'prob',
  number: '4.10',
  title: 'Uncertainty and error propagation',
  blurb: 'How measurement and model errors flow through.',
  icon: '±',
  prereqs: ['ps-estimation', 'calc-gradient'],
  glossary: [
    { id: 'random-error', term: 'Random error', def: 'Scatter that varies unpredictably between repeated measurements; reduced by averaging (like 1/√n).' },
    { id: 'systematic-error', term: 'Systematic error', def: 'A consistent offset or scale error (calibration, method, model). Repetition does not reveal or reduce it.' },
    { id: 'accuracy-precision', term: 'Accuracy and precision', def: 'Accuracy: closeness to the true value (small systematic error). Precision: closeness of repeated results to each other (small random error).' },
    { id: 'standard-uncertainty', term: 'Standard uncertainty', def: 'An uncertainty expressed as a standard deviation. The expanded uncertainty multiplies it by a coverage factor (usually 2, about 95%).' },
    { id: 'relative-uncertainty', term: 'Relative uncertainty', def: 'Uncertainty divided by the value, σ/|x|, often in percent. Products and powers combine relative uncertainties.' },
    { id: 'error-propagation', term: 'Error propagation', def: 'Finding the uncertainty of a computed result from the uncertainties of its inputs, by linearisation {{\\sigma_f^2\\approx\\sum(\\partial f/\\partial x_i)^2\\sigma_i^2|sigma f squared is about the sum of squared partials times sigma i squared}} or by Monte Carlo.' },
    { id: 'quadrature-sum', term: 'Adding in quadrature', def: 'Combining independent uncertainties as {{\\sqrt{\\sigma_1^2+\\sigma_2^2+\\dots}|root of the sum of squares}}, not by plain addition.' },
    { id: 'error-budget', term: 'Error budget', def: 'A table of each input’s contribution to the output variance; it shows where improving a measurement pays off.' },
    { id: 'sensitivity-analysis', term: 'Sensitivity analysis', def: 'Studying how much a model’s output changes with each input or parameter, locally (derivatives) or globally (sampling).' },
  ],
  formulas: [
    { name: 'One input', tex: R`\sigma_f\approx\lvert f'(x)\rvert\,\sigma_x`, say: 'sigma f is about absolute f prime times sigma x' },
    { name: 'Independent inputs', tex: R`\sigma_f^2\approx\sum_i\Big(\frac{\partial f}{\partial x_i}\Big)^2\sigma_i^2`, say: 'sigma f squared is about the sum of squared partial derivatives times sigma i squared' },
    { name: 'Correlated inputs', tex: R`\sigma_f^2\approx\nabla f^{\mathsf T}\,\Sigma\,\nabla f,\qquad\Sigma_{\mathbf y}=J\,\Sigma_{\mathbf x}J^{\mathsf T}`, say: 'sigma f squared is about grad f transpose Sigma grad f; for vector outputs, the covariance is J Sigma J transpose' },
    { name: 'Sums and differences', tex: R`\sigma_{x\pm y}=\sqrt{\sigma_x^2+\sigma_y^2}`, say: 'sigma of x plus or minus y equals root of sigma x squared plus sigma y squared' },
    { name: 'Products and powers', tex: R`f=x^ay^b:\ \ \Big(\frac{\sigma_f}{f}\Big)^2\approx a^2\Big(\frac{\sigma_x}{x}\Big)^2+b^2\Big(\frac{\sigma_y}{y}\Big)^2`, say: 'for f equals x to the a y to the b, the relative error squared is a squared times the relative error of x squared plus b squared times that of y squared' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'You time a pendulum to find g. The length is known to 0.5% and the period to 0.5%. How precise is g, and which measurement should you improve?',
      scene: scene([0, 3], [0, 1.1], [{ kind: 'rect', x: 0.4, y: 0, w: 0.8, h: 0.2, role: 'q-x', opacity: 0.7 }, { kind: 'rect', x: 1.8, y: 0, w: 0.8, h: 0.8, role: 'error', opacity: 0.7 }, { kind: 'label', at: [0.8, 0.95], text: 'length L', role: 'q-x', size: 14 }, { kind: 'label', at: [2.2, 0.95], text: 'period T', role: 'error', size: 14 }], 'Two bars: the period contributes four times as much variance as the length.', { xLabel: '', yLabel: 'share of the variance of g' }),
      teaser: R`{{g=4\pi^2L/T^2|g equals 4 pi squared L over T squared}}. The period is squared, so its relative error counts twice: g is known to about {{\sqrt{0.5^2+1^2}\approx1.1\%|root of 0.5 squared plus 1 squared, about 1.1 percent}}, and the period causes 80% of the uncertainty. Error propagation tells you how uncertain any computed result is, and where to spend effort.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: kinds of error',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This topic combines variance rules (4.4), standard errors (4.5–4.6) and linearisation with gradients (1.4, 1.9). Floating-point rounding error (6.1) and numerical method error (6.x) are further sources; verification and validation (6.16) brings them together.' },
          ],
        },
        {
          id: 'kinds',
          title: 'Random and systematic',
          blocks: [
            { type: 'p', text: R`[[random-error|Random errors]] scatter repeated measurements; average n readings and they shrink like {{1/\sqrt n|1 over root n}}. [[systematic-error|Systematic errors]] shift every reading the same way (a miscalibrated scale, a temperature effect, a simplified model); averaging does nothing. [[accuracy-precision|Precision]] is about the first, accuracy about both.` },
            { type: 'p', text: 'Systematic errors are found by calibration against standards, by changing method, and by thinking. They are often the larger part of a real uncertainty budget.' },
          ],
        },
        {
          id: 'report',
          title: 'Stating an uncertainty',
          blocks: [
            { type: 'p', text: R`Report a result as value ± [[standard-uncertainty|standard uncertainty]] with units, such as {{g=9.80\pm0.11\ \text{m/s}^2|g equals 9.80 plus or minus 0.11 metres per second squared}}, and say what the ± means (1σ, or 2σ ≈ 95%). [[relative-uncertainty|Relative uncertainty]] {{\sigma/\lvert x\rvert|sigma over absolute x}} compares precision across quantities.` },
            { type: 'p', text: 'Round the uncertainty to one or two significant figures and the value to match: 9.803 ± 0.11 should be written 9.80 ± 0.11.' },
          ],
        },
        {
          id: 'model',
          title: 'Model and numerical error',
          blocks: [
            { type: 'p', text: 'In computation, the measured inputs are only one source. Model error (the equations are a simplification), discretisation error (h, Δt: 6.x), rounding error (6.1) and statistical error (Monte Carlo, 4.5) all contribute. A good result states which of these were estimated and how.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: accuracy versus precision, propagating an error through a function with its tangent, and Monte Carlo propagation with an error budget for a pendulum.', anims: [targetAnim(), linearAnim(), pendulumAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-sys', prompt: 'A thermometer reads 0.8 °C too high every time. Averaging 100 readings…', answer: { kind: 'mc', options: ['Removes the error', 'Reduces it by 10', 'Leaves the 0.8 °C offset', 'Doubles it'], correct: 2 }, explain: 'Systematic errors survive averaging.' },
        { id: 'rc-slope', prompt: 'y = f(x) with f′(x₀) = −4 and σ_x = 0.1. Approximately σ_y is…', answer: { kind: 'mc', options: ['−0.4', '0.4', '0.1', '1.6'], correct: 1 }, explain: '|f′|·σ_x; a standard deviation is never negative.' },
        { id: 'rc-quad', prompt: 'Two independent errors of 3 and 4 combine to…', answer: { kind: 'mc', options: ['7', '5', '1', '12'], correct: 1 }, explain: 'In quadrature: √(9 + 16).' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: propagation rules',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'linear',
          title: 'Linearisation',
          blocks: [
            { type: 'p', text: R`For small errors, {{f(\mathbf x+\delta\mathbf x)\approx f(\mathbf x)+\nabla f\cdot\delta\mathbf x|f at x plus delta x is about f of x plus grad f dot delta x}} (1.9). A linear combination of independent errors has variance {{\sum(\partial f/\partial x_i)^2\sigma_i^2|the sum of squared partials times sigma i squared}} (4.4). That is [[error-propagation|error propagation]]: each input’s error, scaled by how sensitive f is to it, [[quadrature-sum|added in quadrature]].` },
            { type: 'p', text: R`Correlated inputs need the covariance: {{\sigma_f^2=\nabla f^{\mathsf T}\Sigma\nabla f|sigma f squared equals grad f transpose Sigma grad f}}. For several outputs, {{\Sigma_{\mathbf y}=J\Sigma_{\mathbf x}J^{\mathsf T}|the output covariance is J Sigma J transpose}} with the Jacobian J. Fitted parameters (4.8) are usually correlated, so use their full covariance matrix.` },
          ],
        },
        {
          id: 'rules',
          title: 'Handy special cases',
          blocks: [
            {
              type: 'list',
              items: [
                R`Sums and differences: absolute errors add in quadrature, {{\sigma_{x\pm y}=\sqrt{\sigma_x^2+\sigma_y^2}|root of sigma x squared plus sigma y squared}}.`,
                R`Products and quotients: relative errors add in quadrature.`,
                R`Powers {{x^a|x to the a}}: the relative error is multiplied by |a|. Squares double it; square roots halve it.`,
                R`Scaling by an exact constant c: {{\sigma_{cx}=\lvert c\rvert\sigma_x|sigma of c x equals absolute c times sigma x}}.`,
              ],
            },
          ],
        },
        {
          id: 'budget',
          title: 'Error budgets',
          blocks: [
            { type: 'p', text: R`List each term {{(\partial f/\partial x_i)^2\sigma_i^2|the squared partial times sigma i squared}} as a share of the total: an [[error-budget|error budget]]. Because shares add as squares, the largest one dominates; halving a small contribution changes almost nothing. Improve the biggest term first.` },
          ],
        },
        {
          id: 'limits',
          title: 'When linearisation fails',
          blocks: [
            { type: 'p', text: 'If the errors are large compared with the curvature of f, the output is skewed and its mean shifts (E[f(X)] ≠ f(E[X]), 4.2). Dividing by a quantity whose uncertainty reaches zero is the classic disaster. Then use Monte Carlo: sample the inputs, compute f for each, and look at the output distribution directly.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: propLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Two lengths are measured as 100.0 ± 0.5 mm and 99.0 ± 0.5 mm (independent). What is the relative uncertainty of their difference?',
      answer: { kind: 'mc', options: ['About 0.5%', 'About 1%', 'About 70%', 'About 7%'], correct: 2 },
      reveal: differenceReveal(),
      explain: R`The difference is 1.0 mm with {{\sigma=\sqrt{0.5^2+0.5^2}\approx0.71|sigma equals root of 0.5 squared plus 0.5 squared, about 0.71}} mm: a 71% relative error. Subtracting nearly equal numbers keeps the absolute errors but shrinks the value. The same cancellation ruins floating-point formulas (6.1).`,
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
          title: 'Derivatives, Monte Carlo and sensitivity',
          blocks: [
            { type: 'p', text: R`The partial derivatives can come from calculus, from finite differences {{(f(x+h)-f(x-h))/2h|f of x plus h minus f of x minus h over 2 h}} (6.5; choose h well above rounding level), or from automatic differentiation (exact, used in JAX and PyTorch).` },
            { type: 'p', text: 'Monte Carlo propagation needs no derivatives and handles nonlinearity, correlations (draw inputs with a Cholesky factor, 4.4) and non-normal inputs. Its own error falls like 1/√N: 10⁴ draws give the output standard deviation to about 1%.' },
            { type: 'p', text: R`For expensive simulations, [[sensitivity-analysis|sensitivity analysis]] first finds which of many inputs matter (global methods such as Sobol indices), then propagates only those, possibly through a cheap surrogate model (4.8).` },
            { type: 'note', kind: 'compsci', text: 'Libraries: uncertainties (Python) propagates linear errors automatically through formulas, including correlations; the GUM (Guide to the Expression of Uncertainty in Measurement) is the international standard.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nL, sL = 1.000, 0.005        # m\nT, sT = 2.007, 0.010        # s\ng = 4 * np.pi**2 * L / T**2\n\n# linear propagation with relative errors (powers 1 and -2)\nrel = np.sqrt((sL / L)**2 + (2 * sT / T)**2)\nprint(g, g * rel)                      # 9.801 +/- 0.109\n\n# Monte Carlo propagation\nrng = np.random.default_rng(0)\nLs = rng.normal(L, sL, 100_000)\nTs = rng.normal(T, sT, 100_000)\ngs = 4 * np.pi**2 * Ls / Ts**2\nprint(gs.mean(), gs.std(ddof=1))       # agrees: errors are small\nprint((sL / L)**2 / rel**2, (2 * sT / T)**2 / rel**2)   # budget: 0.2, 0.8", say: 'The pendulum: g equals 4 pi squared L over T squared, 9.801. Linear propagation with relative errors, power 1 for L and minus 2 for T, gives plus or minus 0.109. Monte Carlo with 100 thousand draws of L and T agrees. The error budget shows the length contributes about 20 percent of the variance and the period about 80 percent.' },
            { type: 'note', kind: 'python', text: 'Vectorise Monte Carlo: draw whole arrays of inputs and evaluate the formula once on arrays, rather than looping.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Adding uncertainties linearly instead of in quadrature (for independent errors).',
                'Ignoring correlations between inputs, especially fitted parameters.',
                'Forgetting that powers multiply relative errors.',
                'Trusting linear propagation for large errors or near a division by zero.',
                'Quoting ten digits of a result with a 1% uncertainty.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Climate projections propagate uncertain parameters through ensembles of model runs.' },
            { type: 'p', text: 'Engineering safety factors come from propagating material and load uncertainties to failure probabilities.' },
            { type: 'p', text: 'Fundamental constants (CODATA) are adjusted by least squares with full covariance propagation.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Random errors average away; systematic errors do not. Report value ± uncertainty with units.',
                'Linear propagation: σ_f² ≈ Σ(∂f/∂xᵢ)²σᵢ², or ∇fᵀΣ∇f with correlations.',
                'Sums: absolute errors in quadrature. Products: relative errors in quadrature. Powers multiply relative errors.',
                'An error budget shows which input to improve.',
                'For large errors or nonlinear models, propagate by Monte Carlo.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`A cylinder has radius {{r=2.00\pm0.02|r equals 2.00 plus or minus 0.02}} cm and height {{h=10.0\pm0.1|h equals 10.0 plus or minus 0.1}} cm. Find its volume {{V=\pi r^2h|V equals pi r squared h}} with uncertainty.`,
      lines: [
        { tex: R`V=\pi(2.00)^2(10.0)\approx125.7\ \text{cm}^3`, say: 'V equals pi times 4 times 10, about 125.7 cubic centimetres', why: 'The value.' },
        { tex: R`\frac{\sigma_r}{r}=1\%,\quad\frac{\sigma_h}{h}=1\%`, say: 'the relative errors are 1 percent each', why: 'Products and powers: work with relative errors.' },
        { tex: R`\frac{\sigma_V}{V}=\sqrt{(2\cdot1\%)^2+(1\%)^2}=\sqrt5\,\%\approx2.24\%`, say: 'the relative error of V is root of 2 percent squared plus 1 percent squared, root 5 percent, about 2.24 percent', why: 'r is squared, so its relative error doubles.' },
        { tex: R`V=126\pm3\ \text{cm}^3`, say: 'V equals 126 plus or minus 3 cubic centimetres', why: 'σ_V ≈ 2.8; round sensibly.' },
      ],
      takeaway: 'For products and powers, convert to relative errors, multiply each by its power, add in quadrature, then convert back.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-sum',
          prompt: 'Two independent lengths have uncertainties 3 mm and 4 mm. What is the uncertainty of their sum?',
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['Add in quadrature.', '√(9 + 16).', '5.'],
          solution: [{ tex: R`\sqrt{3^2+4^2}=5`, say: 'root of 9 plus 16 equals 5', why: 'Less than 7: errors partly cancel.' }],
          solutionFinal: '5',
          truth: 'sqrt(3**2 + 4**2)',
        },
        {
          id: 'yt-prod',
          prompt: 'x has relative uncertainty 2% and y 3% (independent). What is the relative uncertainty (in %) of xy?',
          answer: { kind: 'numeric', value: Math.sqrt(13), relTol: 1e-3 },
          hints: ['Products: relative errors in quadrature.', '√(2² + 3²).', '√13.'],
          solution: [{ tex: R`\sqrt{4+9}=\sqrt{13}\approx3.61\%`, say: 'root 13, about 3.61 percent', why: 'Same rule for x/y.' }],
          solutionFinal: 'sqrt(13)',
          truth: 'sqrt(2**2 + 3**2)',
        },
        {
          id: 'yt-square',
          prompt: R`{{x=5.0\pm0.1|x equals 5.0 plus or minus 0.1}}. What is the uncertainty of {{x^2|x squared}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['σ ≈ |f′|σ_x with f′ = 2x.', '2 × 5 × 0.1.', '1.'],
          solution: [{ tex: R`2(5)(0.1)=1`, say: '2 times 5 times 0.1 equals 1', why: 'x² = 25 ± 1: relative error doubled from 2% to 4%.' }],
          solutionFinal: '1',
          truth: '2*5*Rational(1,10)',
        },
        {
          id: 'yt-pend',
          prompt: R`For {{g=4\pi^2L/T^2|g equals 4 pi squared L over T squared}}, L has 1% relative uncertainty and T has 0.5%. What is the relative uncertainty of g (in %)?`,
          answer: { kind: 'numeric', value: Math.SQRT2, relTol: 1e-3 },
          hints: ['Power 1 for L, −2 for T.', '√(1² + (2 × 0.5)²).', '√2.'],
          solution: [{ tex: R`\sqrt{1^2+1^2}=\sqrt2\approx1.41\%`, say: 'root of 1 plus 1, root 2, about 1.41 percent', why: 'The period counts double.' }],
          solutionFinal: 'sqrt(2)',
          truth: 'sqrt(1**2 + (2*Rational(1,2))**2)',
        },
        {
          id: 'yt-corr',
          prompt: 'x and y each have σ = 1 and are perfectly correlated (ρ = 1). What is the uncertainty of x − y?',
          answer: { kind: 'numeric', value: 0, absTol: 1e-9 },
          hints: ['σ² = σx² + σy² − 2ρσxσy.', '1 + 1 − 2.', '0.'],
          solution: [{ tex: R`\sqrt{1+1-2}=0`, say: 'root of 1 plus 1 minus 2 is 0', why: 'A shared error cancels completely in a difference: the basis of differential measurements.' }],
          solutionFinal: '0',
          truth: 'sqrt(1 + 1 - 2*1*1*1)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-linprop',
        title: 'Linear error propagation',
        prompt: 'Write `propagate(f, x, sigma, h=1e-6)` for independent inputs: estimate each ∂f/∂xᵢ by a central difference (step h·max(1, |xᵢ|)) and return σ_f = √Σ(∂f/∂xᵢ)²σᵢ². f takes a NumPy array.',
        starter: 'import numpy as np\n\ndef propagate(f, x, sigma, h=1e-6):\n    return float(np.sum(sigma))\n',
        solution: 'import numpy as np\n\ndef propagate(f, x, sigma, h=1e-6):\n    x = np.asarray(x, float)\n    sigma = np.asarray(sigma, float)\n    grad = np.empty_like(x)\n    for i in range(len(x)):\n        e = np.zeros_like(x)\n        step = h * max(1.0, abs(x[i]))\n        e[i] = step\n        grad[i] = (f(x + e) - f(x - e)) / (2 * step)\n    return float(np.sqrt(np.sum((grad * sigma) ** 2)))\n',
        tests: [
          'import numpy as np',
          'def test_sum():',
          '    assert abs(propagate(lambda v: v[0] + v[1], [1, 2], [3, 4]) - 5) < 1e-6',
          'def test_pendulum():',
          '    g = lambda v: 4 * np.pi**2 * v[0] / v[1]**2',
          '    s = propagate(g, [1.0, 2.007], [0.005, 0.010])',
          '    val = g(np.array([1.0, 2.007]))',
          '    rel = np.sqrt((0.005 / 1.0)**2 + (2 * 0.010 / 2.007)**2)',
          '    assert abs(s - val * rel) < 1e-6',
        ].join('\n'),
        hints: ['Loop over inputs; perturb one at a time by ±step.', 'Central difference: (f(x + e) − f(x − e))/(2·step).', 'Combine with √Σ(gᵢσᵢ)².'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to propagate errors by Monte Carlo for the cylinder volume V = πr²h.',
      template: "import numpy as np\nrng = np.random.default_rng(0)\nN = 200_000\nr = rng.normal(2.00, 0.02, N)\nh = rng.normal(⟦m⟧, 0.1, N)\nV = np.pi * r**⟦p⟧ * h\nsV = V.std(ddof=1)\n",
      blanks: [
        { id: 'm', answers: ['10.0', '10'], check: 'exact', width: 5, hint: 'The measured height.' },
        { id: 'p', answers: ['2'], check: 'exact', width: 2, hint: 'Radius squared.' },
      ],
      tests: ['def test_sv():', '    expected = np.pi * 4 * 10 * np.sqrt(5) * 0.01', '    assert abs(sV - expected) < 0.05'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Metrology', title: 'Uncertainty budgets', text: 'Calibration labs follow the GUM to list and combine every contribution.' },
        { field: 'Engineering', title: 'Tolerance stack-up', text: 'Part tolerances propagate (in quadrature, or worst case) to assembly fits.' },
        { field: 'Climate', title: 'Ensemble projections', text: 'Perturbed-parameter ensembles propagate model uncertainty to forecasts.' },
        { field: 'Physics', title: 'Fundamental constants', text: 'CODATA values carry full covariance matrices from combined measurements.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-quad',
          title: 'Quadrature sum',
          difficulty: 'easy',
          prompt: 'Write `quad_sum(*sigmas)` returning √(σ₁² + σ₂² + …).',
          starter: 'def quad_sum(*sigmas):\n    return sum(sigmas)\n',
          solution: 'import math\n\ndef quad_sum(*sigmas):\n    return math.sqrt(sum(s * s for s in sigmas))\n',
          tests: ['def test_values():', '    assert quad_sum(3, 4) == 5', '    assert abs(quad_sum(1, 1, 1, 1) - 2) < 1e-12', '    assert quad_sum(2) == 2'].join('\n'),
          hints: ['Square each.', 'Sum.', 'Square root.'],
        },
        {
          id: 'pb-power',
          title: 'Relative error of a power law',
          difficulty: 'easy',
          prompt: 'Write `rel_error_powerlaw(rels, powers)` returning the relative error of f = Π xᵢ^aᵢ given the relative errors of the xᵢ (independent): √Σ(aᵢ·relᵢ)².',
          starter: 'def rel_error_powerlaw(rels, powers):\n    return sum(rels)\n',
          solution: 'import math\n\ndef rel_error_powerlaw(rels, powers):\n    return math.sqrt(sum((a * r) ** 2 for r, a in zip(rels, powers)))\n',
          tests: ['def test_pendulum():', '    assert abs(rel_error_powerlaw([0.01, 0.005], [1, -2]) - 2 ** 0.5 / 100) < 1e-12', 'def test_cylinder():', '    assert abs(rel_error_powerlaw([0.01, 0.01], [2, 1]) - 5 ** 0.5 / 100) < 1e-12'].join('\n'),
          hints: ['Multiply each relative error by its power.', 'Square and add.', 'Square root (the sign of the power does not matter).'],
        },
        {
          id: 'pb-cov',
          title: 'Covariance propagation with a Jacobian',
          difficulty: 'medium',
          prompt: 'Write `propagate_cov(f, x, Sigma, h=1e-6)` for a vector function f: ℝⁿ → ℝᵐ (returning a NumPy array). Build the Jacobian J by central differences and return J Σ Jᵀ.',
          starter: 'import numpy as np\n\ndef propagate_cov(f, x, Sigma, h=1e-6):\n    return np.asarray(Sigma, float)\n',
          solution: 'import numpy as np\n\ndef propagate_cov(f, x, Sigma, h=1e-6):\n    x = np.asarray(x, float)\n    f0 = np.atleast_1d(f(x))\n    J = np.empty((len(f0), len(x)))\n    for j in range(len(x)):\n        e = np.zeros_like(x)\n        step = h * max(1.0, abs(x[j]))\n        e[j] = step\n        J[:, j] = (np.atleast_1d(f(x + e)) - np.atleast_1d(f(x - e))) / (2 * step)\n    return J @ np.asarray(Sigma, float) @ J.T\n',
          tests: [
            'import numpy as np',
            'def test_linear():',
            '    A = np.array([[1.0, 2.0], [0.0, 3.0]])',
            '    S = np.array([[1.0, 0.5], [0.5, 2.0]])',
            '    assert np.allclose(propagate_cov(lambda v: A @ v, [1.0, 1.0], S), A @ S @ A.T, atol=1e-6)',
            'def test_polar():',
            '    f = lambda v: np.array([v[0] * np.cos(v[1]), v[0] * np.sin(v[1])])',
            '    C = propagate_cov(f, [2.0, 0.0], np.diag([0.01, 0.0025]))',
            '    assert np.allclose(C, np.diag([0.01, 4 * 0.0025]), atol=1e-8)',
          ].join('\n'),
          hints: ['Column j of J: central difference in input j.', 'Use np.atleast_1d so scalar outputs work.', 'Return J @ Σ @ J.T.'],
        },
      ],
      outside: [
        { source: 'John R. Taylor, “An Introduction to Error Analysis”', item: 'Chapters 3 “Propagation of uncertainties” and 4 problem sets', why: 'The classic, with many worked and practice problems.' },
        { source: 'NIST Technical Note 1297 and the GUM (JCGM 100, free)', item: 'Worked examples of combined standard uncertainty', why: 'How professional metrologists do it.' },
        { source: 'MIT OpenCourseWare 8.13 / physics lab handouts', item: 'Error analysis problem sets for introductory labs', why: 'Practice on real lab calculations.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is the difference between random and systematic error, how are uncertainties propagated through a formula, and when should you use Monte Carlo instead? Use the words "quadrature", "relative" and "budget".',
      quiz: [
        { id: 'qz-sqrt', prompt: 'x has relative uncertainty 4%. The relative uncertainty of √x is…', answer: { kind: 'mc', options: ['4%', '2%', '8%', '16%'], correct: 1 }, explain: 'Power ½ halves it.' },
        { id: 'qz-budget', prompt: 'Contributions to a variance are 9 and 1 (squared units). Halving the smaller standard uncertainty reduces the total σ from √10 to…', answer: { kind: 'mc', options: ['√9.25 ≈ 3.04', '√5', '2', '√9.5'], correct: 0 }, explain: '9 + 0.25: almost no gain. Improve the big term.' },
        { id: 'qz-mc', prompt: 'Linear propagation is least trustworthy when…', answer: { kind: 'mc', options: ['Errors are tiny', 'f is linear', 'Errors are large compared with the curvature of f', 'Inputs are independent'], correct: 2 }, explain: 'The tangent no longer represents f across the spread.' },
      ],
    },
  ],
};

export default topic;
