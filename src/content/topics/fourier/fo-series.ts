/**
 * Complex numbers and Fourier analysis 5.3 — Fourier series.
 */
import type { AnimationDef, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;
const PI = Math.PI;

/** Wrap x into (−π, π]. */
const wrap = (x: number) => x - 2 * PI * Math.floor((x + PI) / (2 * PI));
const square = (x: number) => (wrap(x) >= 0 ? 1 : -1);
const saw = (x: number) => wrap(x) / PI;
const tri = (x: number) => 1 - (2 * Math.abs(wrap(x))) / PI;
const halfsine = (x: number) => Math.max(0, Math.sin(x));
/** Partial sums by known coefficients. */
const squareN = (N: number) => (x: number) => { let s = 0; for (let n = 1; n <= N; n += 2) s += (4 / (n * PI)) * Math.sin(n * x); return s; };
const sawN = (N: number) => (x: number) => { let s = 0; for (let n = 1; n <= N; n++) s += ((2 * (n % 2 ? 1 : -1)) / (n * PI)) * Math.sin(n * x); return s; };
const triN = (N: number) => (x: number) => { let s = 0; for (let n = 1; n <= N; n += 2) s += (8 / (n * n * PI * PI)) * Math.cos(n * x); return s; };
/** Numerical coefficients on [−π, π] by the trapezoid rule (periodic: equally weighted). */
function coeffs(f: (x: number) => number, N: number, M = 4096): { a: number[]; b: number[] } {
  const xs = Array.from({ length: M }, (_, j) => -PI + (2 * PI * (j + 0.5)) / M);
  const fx = xs.map(f);
  const a = Array.from({ length: N + 1 }, (_, n) => (2 / M) * fx.reduce((s, v, j) => s + v * Math.cos(n * xs[j]), 0));
  const b = Array.from({ length: N + 1 }, (_, n) => (n === 0 ? 0 : (2 / M) * fx.reduce((s, v, j) => s + v * Math.sin(n * xs[j]), 0)));
  return { a, b };
}
const partial = (c: { a: number[]; b: number[] }, N: number) => (x: number) => { let s = c.a[0] / 2; for (let n = 1; n <= N; n++) s += c.a[n] * Math.cos(n * x) + c.b[n] * Math.sin(n * x); return s; };

// ------------------------------------------------------------------ animations

function buildAnim(): AnimationDef {
  const Ns = [1, 3, 7, 25];
  return anim(
    'square-buildup',
    'Building a square wave from sines',
    Ns.map((N, i) =>
      frame(
        scene([-PI, 3 * PI], [-1.5, 1.5], [{ kind: 'fn', f: square, role: 'muted', width: 1.5, dash: true, samples: 800 }, ...(N > 1 ? [{ kind: 'fn' as const, f: (x: number) => (4 / (N * PI)) * Math.sin(N * x), role: 'q-a' as const, width: 1.2, samples: 800 }] : []), { kind: 'fn', f: squareN(N), role: 'q-x', width: 3, samples: 800 }], `Square wave and its Fourier sum with odd terms up to ${N}.`, { xLabel: 'x', yLabel: 'f' }),
        i === 0
          ? 'A square wave, plus 1 and minus 1, period 2 pi (dashed). The first Fourier term, 4 over pi times sine x, already has the right period and roughly the right shape.'
          : i === 3
            ? 'Odd harmonics up to 25: the sum hugs the square wave everywhere except right at the jumps, where it overshoots. The coefficients are 4 over n pi: they shrink only like 1 over n, because of the jumps.'
            : `Add the next odd harmonics up to ${N} (the newest one in yellow): each sharpens the corners and flattens the tops.`,
        i === 0 ? { tex: R`\text{square}(x)=\frac4\pi\Big(\sin x+\frac{\sin3x}3+\frac{\sin5x}5+\dots\Big)`, say: 'the square wave equals 4 over pi times sine x plus sine 3 x over 3 plus sine 5 x over 5 and so on' } : undefined,
      ),
    ),
  );
}

function projectionAnim(): AnimationDef {
  const f = saw;
  const fr = (n: number, cap: string, eq?: { tex: string; say: string }) => {
    const prod = (x: number) => f(x) * Math.sin(n * x);
    const bn = (1 / PI) * range(-PI, PI, 2001).reduce((s, x, j, arr) => s + prod(x) * (j === 0 || j === arr.length - 1 ? 0.5 : 1), 0) * ((2 * PI) / 2000);
    return frame(
      scene([-PI, PI], [-1.2, 1.2], [{ kind: 'area', f: prod, from: -PI, to: PI, role: 'q-a', opacity: 0.35 }, { kind: 'fn', f, role: 'q-x', width: 2, samples: 600 }, { kind: 'fn', f: (x) => Math.sin(n * x), role: 'muted', width: 1.2, dash: true }, { kind: 'fn', f: prod, role: 'q-a', width: 2.5, samples: 600 }], `The sawtooth, sine ${n} x, and their product with its area shaded.`, { xLabel: 'x', yLabel: 'value' }),
      cap.replace('BN', fmt(bn, 3)),
      eq,
    );
  };
  return anim(
    'coefficient-projection',
    'A coefficient is an average of f times a wave',
    [
      fr(1, 'How much of sine x is in the sawtooth (blue)? Multiply them (yellow) and average over a period: b 1 equals 1 over pi times the area, BN. Where f and the sine agree in sign the product is positive.', { tex: R`b_n=\frac1\pi\int_{-\pi}^{\pi}f(x)\sin(nx)\,dx`, say: 'b n equals 1 over pi times the integral of f of x sine n x' }),
      fr(2, 'For sine 2 x the product swings positive and negative; the areas nearly cancel but not quite: b 2 equals BN.'),
      fr(5, 'For sine 5 x much more cancels: b 5 equals BN. Different sines are orthogonal, so each coefficient picks out exactly its own wave, like projecting a vector onto an axis (2.6).', { tex: R`\int_{-\pi}^{\pi}\sin mx\sin nx\,dx=0\quad(m\ne n)`, say: 'the integral of sine m x sine n x over a period is 0 when m is not n' }),
    ],
  );
}

function spectrumAnim(): AnimationDef {
  const cases: { name: string; f: (x: number) => number; c: (n: number) => number; cap: string }[] = [
    { name: 'square', f: square, c: (n) => (n % 2 ? 4 / (n * PI) : 0), cap: 'Square wave (jumps): amplitudes fall like 1 over n. On log axes, a slow straight decline.' },
    { name: 'triangle', f: tri, c: (n) => (n % 2 ? 8 / (n * n * PI * PI) : 0), cap: 'Triangle wave (continuous, with corners): like 1 over n squared, much faster. Smoother functions need fewer terms.' },
    { name: 'smooth', f: (x) => Math.exp(Math.cos(x)) / 2.7, c: (n) => (2 * besselI(n)) / 2.7, cap: 'A smooth periodic function, e to the cosine x: amplitudes fall faster than any power of n. A handful of terms gives many digits of accuracy.' },
  ];
  return anim(
    'spectra',
    'Smoothness decides how fast coefficients shrink',
    cases.map((c) => {
      const stems: SceneItem[] = [];
      for (let n = 1; n <= 20; n++) { const v = Math.abs(c.c(n)); if (v > 1e-9) { const ly = Math.log10(v); stems.push({ kind: 'segment', a: [n, -9], b: [n, ly], role: 'q-a', width: 4 }, { kind: 'point', at: [n, ly], role: 'q-a', r: 4 }); } }
      return frame(scene([0, 21], [-9, 0.5], stems, `Spectrum of the ${c.name} wave on a logarithmic scale.`, { xLabel: 'harmonic n', yLabel: 'amplitude', logTicks: { y: true } }), c.cap);
    }),
  );
}
/** Modified Bessel I_n(1) by its series. */
function besselI(n: number): number { let s = 0, term = 1 / factorial(n) / 2 ** n; for (let k = 0; k < 30; k++) { s += term; term *= 0.25 / ((k + 1) * (k + 1 + n)); } return s; }
function factorial(n: number): number { let p = 1; for (let k = 2; k <= n; k++) p *= k; return p; }

function gibbsReveal(): AnimationDef {
  const Ns = [11, 51, 201];
  return anim(
    'gibbs',
    'The Gibbs overshoot',
    Ns.map((N) => {
      const f = squareN(N);
      const peakX = PI / (N + 1);
      const peak = f(peakX);
      return frame(
        scene([-0.05, 0.6], [0.6, 1.25], [{ kind: 'fn', f: square, role: 'muted', width: 1.5, dash: true, from: 0.0001, to: 0.6 }, { kind: 'fn', f, role: 'q-x', width: 2.5, samples: 1500 }, { kind: 'hline', y: 1.179, role: 'error', dash: true, label: '1.18' }], `Zoom near the jump of the square wave with ${N} terms.`, { xLabel: 'x', yLabel: 'f' }),
        N === 201
          ? `201 terms: the bump is squeezed into a tiny region next to the jump, but its height is still ${fmt(peak, 4)}: 0.18 above 1, about 9 percent of the jump of 2. It never shrinks: the Gibbs phenomenon.`
          : `Zoom on the jump at x equals 0 with terms up to ${N}: the first peak reaches ${fmt(peak, 4)}.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const WAVES: Record<string, { label: string; f: (x: number) => number; sum?: (N: number) => (x: number) => number }> = {
  square: { label: 'square', f: square, sum: squareN },
  saw: { label: 'sawtooth', f: saw, sum: sawN },
  tri: { label: 'triangle', f: tri, sum: triN },
  half: { label: 'half-wave rectified sine', f: halfsine },
  pulse: { label: 'narrow pulse', f: (x) => (Math.abs(wrap(x)) < 0.4 ? 1 : 0) },
};
const cache = new Map<string, { a: number[]; b: number[] }>();

const seriesLab: SandboxDef = {
  id: 'fourier-series-lab',
  title: 'Fourier series explorer',
  intro: R`Choose a periodic signal (period 2π) and the number of harmonics N. Blue: the partial sum. Dashed: the signal. The readouts show the RMS error and the share of the signal’s energy captured, from Parseval’s identity.`,
  choices: [{ id: 'w', label: 'Signal', init: 'square', options: Object.entries(WAVES).map(([value, w]) => ({ value, label: w.label })) }],
  sliders: [{ id: 'N', label: 'harmonics N', min: 0, max: 60, step: 1, init: 5, role: 'q-x' }],
  render: (s) => {
    const W = WAVES[s.choices.w];
    const N = Math.round(s.values.N);
    if (!cache.has(s.choices.w)) cache.set(s.choices.w, coeffs(W.f, 60));
    const c = cache.get(s.choices.w)!;
    const fN = partial(c, N);
    const xs = Array.from({ length: 2000 }, (_, j) => -PI + (2 * PI * (j + 0.5)) / 2000);
    const msf = xs.reduce((t, x) => t + W.f(x) ** 2, 0) / xs.length;
    const err = Math.sqrt(xs.reduce((t, x) => t + (W.f(x) - fN(x)) ** 2, 0) / xs.length);
    let captured = c.a[0] ** 2 / 4;
    for (let n = 1; n <= N; n++) captured += (c.a[n] ** 2 + c.b[n] ** 2) / 2;
    const items: SceneItem[] = [{ kind: 'fn', f: W.f, role: 'muted', width: 1.5, dash: true, samples: 1000 }, { kind: 'fn', f: fN, role: 'q-x', width: 3, samples: 1000 }];
    const readouts: Readout[] = [
      { label: 'RMS error', value: fmt(err, 3), role: 'error' },
      { label: 'energy captured', value: `${fmt((100 * captured) / msf, 4)}%`, role: 'done' },
      { label: `amplitude of harmonic ${Math.max(N, 1)}`, value: fmt(Math.hypot(c.a[Math.max(N, 1)], c.b[Math.max(N, 1)]), 3), role: 'q-a' },
    ];
    return { scene: scene([-PI, 3 * PI], [-1.5, 1.5], items, `Fourier partial sum with ${N} harmonics of the ${W.label} wave.`, { xLabel: 'x', yLabel: 'f' }), readouts };
  },
  tryThis: [
    'Square vs triangle at N = 5: the triangle is already almost perfect.',
    'Half-wave rectified sine: it needs a constant term and cosines. Why?',
    'Narrow pulse: the energy spreads over many harmonics. Narrow in x means wide in frequency (5.4).',
    'Watch the energy captured approach 100% as N grows, even for the square wave.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = scene([-PI, 3 * PI], [-1.5, 1.5], [{ kind: 'fn', f: square, role: 'muted', width: 1.5, dash: true, samples: 800 }, { kind: 'fn', f: (x) => (4 / PI) * Math.sin(x), role: 'q-a', width: 1.2 }, { kind: 'fn', f: (x) => (4 / (3 * PI)) * Math.sin(3 * x), role: 'q-t', width: 1.2 }, { kind: 'fn', f: squareN(9), role: 'q-x', width: 3, samples: 800 }], 'A square wave, two sine waves, and their combination approaching the square wave.', { xLabel: 'time', yLabel: 'signal' });

const topic: Topic = {
  id: 'fo-series',
  course: 'fourier',
  number: '5.3',
  title: 'Fourier series',
  blurb: 'Building signals from waves; Gibbs.',
  icon: '⊿',
  prereqs: ['fo-phasors', 'calc-integral'],
  glossary: [
    { id: 'periodic-function', term: 'Periodic function', def: 'f(x + P) = f(x) for all x; P is the period. Here usually 2π after rescaling.' },
    { id: 'fourier-series', term: 'Fourier series', def: '{{f(x)=\\tfrac{a_0}2+\\sum(a_n\\cos nx+b_n\\sin nx)|f equals a 0 over 2 plus the sum of a n cosine n x plus b n sine n x}}, or {{\\sum c_ne^{inx}|the sum of c n e to the i n x}}: a periodic function as a sum of harmonics.' },
    { id: 'fourier-coefficients', term: 'Fourier coefficients', def: '{{a_n=\\frac1\\pi\\int f\\cos nx|a n equals 1 over pi times the integral of f cosine n x}}, {{b_n=\\frac1\\pi\\int f\\sin nx|b n similarly with sine}}, {{c_n=\\frac1{2\\pi}\\int fe^{-inx}|c n equals 1 over 2 pi times the integral of f e to the minus i n x}}: projections of f onto each wave.' },
    { id: 'orthogonality-functions', term: 'Orthogonality of functions', def: 'Two functions are orthogonal if {{\\int fg=0|the integral of f g is 0}}. Sines and cosines of different integer frequencies are orthogonal over a period.' },
    { id: 'spectrum', term: 'Spectrum', def: 'The set of amplitudes (and phases) of the harmonics of a signal: what frequencies it contains and how strongly.' },
    { id: 'gibbs-phenomenon', term: 'Gibbs phenomenon', def: 'Near a jump, Fourier partial sums overshoot by about 9% of the jump, however many terms are used; the overshoot only moves closer to the jump.' },
    { id: 'parseval', term: 'Parseval’s identity', def: 'The mean square of f equals the sum of the squares of its coefficients: {{\\frac1{2\\pi}\\int\\lvert f\\rvert^2=\\sum\\lvert c_n\\rvert^2|the mean of f squared equals the sum of c n squared}}. Energy is shared out among the harmonics.' },
    { id: 'even-odd', term: 'Even and odd functions', def: 'Even: f(−x) = f(x), only cosines. Odd: f(−x) = −f(x), only sines. Symmetry halves the work.' },
  ],
  formulas: [
    { name: 'Real form', tex: R`f(x)=\frac{a_0}2+\sum_{n\ge1}\big(a_n\cos nx+b_n\sin nx\big)`, say: 'f equals a 0 over 2 plus the sum of a n cosine n x plus b n sine n x' },
    { name: 'Coefficients', tex: R`a_n=\frac1\pi\int_{-\pi}^{\pi}f\cos nx\,dx,\quad b_n=\frac1\pi\int_{-\pi}^{\pi}f\sin nx\,dx`, say: 'a n and b n are 1 over pi times the integrals of f times cosine n x and sine n x over a period' },
    { name: 'Complex form', tex: R`f=\sum_{n=-\infty}^{\infty}c_ne^{inx},\quad c_n=\frac1{2\pi}\int_{-\pi}^{\pi}f(x)e^{-inx}\,dx`, say: 'f equals the sum of c n e to the i n x, with c n equal to 1 over 2 pi times the integral of f e to the minus i n x' },
    { name: 'Period L', tex: R`f(x)=\sum c_ne^{2\pi inx/L}`, say: 'for period L, use e to the 2 pi i n x over L' },
    { name: 'Square wave', tex: R`\frac4\pi\sum_{n\text{ odd}}\frac{\sin nx}n`, say: '4 over pi times the sum over odd n of sine n x over n' },
    { name: 'Parseval', tex: R`\frac1{2\pi}\int_{-\pi}^{\pi}\lvert f\rvert^2dx=\frac{a_0^2}4+\frac12\sum(a_n^2+b_n^2)`, say: 'the mean square of f equals a 0 squared over 4 plus one half the sum of a n squared plus b n squared' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A violin and a flute play the same note, yet sound completely different. A digital clock signal is a square wave. What do they have in common?',
      scene: hookScene,
      teaser: R`Every periodic signal is a sum of pure sine waves at whole-number multiples of one frequency: its Fourier series. The note’s pitch is the fundamental; the instrument’s sound is the mix of harmonics. Here two sines (thin) and a few more already approximate a square wave (thick). Fourier invented this in 1807 to solve the heat equation (3.7).`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: sums of waves',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Sine series already solved the heat and wave equations (3.7–3.8). Here the idea becomes general: any periodic function. It uses integrals (1.5), orthogonality (2.6) and phasors (5.2). The Fourier transform (5.4) extends it to non-periodic signals and the DFT (5.5) to sampled data.' },
          ],
        },
        {
          id: 'series',
          title: 'The series',
          blocks: [
            { type: 'p', text: R`A [[periodic-function|periodic function]] with period 2π can be written as a [[fourier-series|Fourier series]] {{\frac{a_0}2+\sum(a_n\cos nx+b_n\sin nx)|a 0 over 2 plus the sum of a n cosine n x plus b n sine n x}}. Harmonic n oscillates n times per period. The constant {{a_0/2|a 0 over 2}} is the average.` },
            { type: 'p', text: 'For another period L, stretch: use cos(2πnx/L) and sin(2πnx/L). In time, a signal of period T has harmonics at f, 2f, 3f, … with f = 1/T.' },
          ],
        },
        {
          id: 'coeffs',
          title: 'Finding the coefficients',
          blocks: [
            { type: 'p', text: R`Sines and cosines of different integer frequencies are [[orthogonality-functions|orthogonal]]: {{\int_{-\pi}^{\pi}\sin mx\sin nx\,dx=0|the integral of sine m x sine n x is 0}} for m ≠ n, and similarly for the other pairs. Multiply the series by sin nx and integrate: every term vanishes except one. So {{b_n=\frac1\pi\int f\sin nx\,dx|b n equals 1 over pi times the integral of f sine n x}}, and likewise for {{a_n|a n}}: the [[fourier-coefficients|Fourier coefficients]] are projections, exactly like coordinates in an orthonormal basis (2.6).` },
            { type: 'p', text: R`Symmetry saves work ([[even-odd|even and odd functions]]): an odd function (like the square wave about 0) has only sines; an even one only cosines.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: building a square wave from sines, a coefficient as the average of f times a wave, and how smoothness controls the spectrum.', anims: [buildAnim(), projectionAnim(), spectrumAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-odd', prompt: 'The square wave (−1 on (−π, 0), +1 on (0, π)) is odd. Its series contains…', answer: { kind: 'mc', options: ['Only cosines', 'Only sines', 'Both', 'Only a constant'], correct: 1 }, explain: 'Odd functions have aₙ = 0.' },
        { id: 'rc-orth', prompt: '∫ sin 3x · sin 5x dx over a full period equals…', answer: { kind: 'mc', options: ['π', '0', '1', '2π'], correct: 1 }, explain: 'Orthogonality.' },
        { id: 'rc-a0', prompt: 'a₀/2 in a Fourier series is…', answer: { kind: 'mc', options: ['The largest value', 'The average value of f', 'The amplitude of the fundamental', 'Always zero'], correct: 1 }, explain: '(1/2π)∫f dx.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: complex form, convergence and energy',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'complex',
          title: 'Complex form',
          blocks: [
            { type: 'p', text: R`Using {{\cos nx=\frac{e^{inx}+e^{-inx}}2|cosine n x equals e to the i n x plus e to the minus i n x over 2}}, the series becomes {{\sum_{n=-\infty}^{\infty}c_ne^{inx}|the sum over all integers n of c n e to the i n x}} with {{c_n=\frac1{2\pi}\int fe^{-inx}dx|c n equals 1 over 2 pi times the integral of f e to the minus i n x}}. Each term is a phasor rotating n times per period (5.2); negative n rotate the other way. For real f, {{c_{-n}=\overline{c_n}|c minus n is the conjugate of c n}}.` },
            { type: 'p', text: R`The [[spectrum]] |cₙ| shows which frequencies are present. Differentiation multiplies {{c_n|c n}} by {{in|i n}}: high harmonics get amplified, which is why derivatives of noisy signals are noisy.` },
          ],
        },
        {
          id: 'conv',
          title: 'Convergence and smoothness',
          blocks: [
            { type: 'p', text: 'Smoothness decides how fast the coefficients shrink: jumps give 1/n, corners 1/n², a continuous k-th derivative faster than 1/nᵏ, and smooth (analytic) periodic functions decay exponentially. Fast decay means few terms are needed.' },
            { type: 'p', text: R`At a jump the series converges to the midpoint of the jump, and partial sums overshoot by about 9% of the jump right next to it: the [[gibbs-phenomenon|Gibbs phenomenon]]. The overshoot narrows as N grows but never shrinks in height. Smoothing the coefficients (Fejér averaging, windowing) removes it at the cost of sharpness.` },
          ],
        },
        {
          id: 'parseval',
          title: 'Energy: Parseval',
          blocks: [
            { type: 'p', text: R`[[parseval|Parseval’s identity]]: {{\frac1{2\pi}\int\lvert f\rvert^2=\sum\lvert c_n\rvert^2|the mean square of f equals the sum of the squared coefficients}}. The signal’s power is shared out among its harmonics, as Pythagoras in infinitely many dimensions. Truncating the series loses exactly the energy of the dropped terms, and the truncated series is the best least-squares approximation with N harmonics.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: seriesLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'As you add more and more terms to the Fourier series of a square wave, what happens to the overshoot right next to each jump?',
      answer: { kind: 'mc', options: ['It shrinks to zero', 'It stays at about 9% of the jump, but gets narrower', 'It grows without limit', 'It disappears after 100 terms'], correct: 1 },
      reveal: gibbsReveal(),
      explain: R`The peak of the partial sum near the jump tends to {{\frac2\pi\int_0^\pi\frac{\sin t}t\,dt\approx1.179|2 over pi times the integral of sine t over t from 0 to pi, about 1.179}}, so for a jump from −1 to 1 the sum rises to about 1.18 instead of 1: an excess of 0.18, about 9% of the jump of 2. The series still converges at every fixed point; the bump just moves towards the jump.`,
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
          title: 'Computing coefficients',
          blocks: [
            { type: 'p', text: R`Coefficients are integrals, so compute them numerically. For periodic functions the plain trapezoid rule with M equally spaced points is spectacularly accurate (error falling exponentially for smooth f, 6.6), and computing all coefficients at once is exactly the DFT, done by the FFT in {{O(M\log M)|order M log M}} (5.5).` },
            { type: 'p', text: 'Aliasing warning: with M samples you can only resolve harmonics up to M/2; higher ones fold back onto lower ones (5.5).' },
            { type: 'p', text: 'Spectral methods solve PDEs by representing the solution as a Fourier series: derivatives become multiplication by in, giving extremely accurate solvers for smooth periodic problems (turbulence, weather on the sphere).' },
            { type: 'note', kind: 'compsci', text: 'Audio and image compression (MP3, JPEG) keep only the large coefficients of a Fourier-type transform: Parseval says the energy, and hence the error, of what is dropped is small.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nM = 1024\nx = -np.pi + 2 * np.pi * (np.arange(M) + 0.5) / M     # equally spaced, midpoints\nf = np.sign(x)                                          # square wave\n\ndef b(n):\n    return 2 / M * np.sum(f * np.sin(n * x))               # trapezoid rule for (1/pi) * integral\n\nprint([round(b(n), 4) for n in range(1, 6)])             # 1.2732, 0, 0.4244, 0, 0.2546\nprint(4 / np.pi, 4 / (3 * np.pi))                       # exact b1, b3\n\nN = 51\nS = sum(b(n) * np.sin(n * x) for n in range(1, N + 1))\nprint(S.max())                                          # about 1.18: Gibbs overshoot", say: 'Sample a square wave at 1024 equally spaced points and compute b n with the trapezoid rule: 1.2732, 0, 0.4244, 0, 0.2546, matching 4 over n pi for odd n. Then the partial sum with 51 harmonics peaks at about 1.18: the Gibbs overshoot.' },
            { type: 'note', kind: 'python', text: 'For many coefficients use np.fft.rfft on the samples (5.5): it returns all of them in one call.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting the factor ½ on a₀ (or the 1/π vs 1/2π normalisation).',
                'Using the wrong period: rescale to 2π or use 2πn/L.',
                'Expecting fast convergence for a discontinuous signal.',
                'Treating the Gibbs overshoot as a bug that more terms will fix.',
                'Computing many coefficients with slow loops instead of the FFT.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Music synthesis and analysis: timbre is the harmonic spectrum.' },
            { type: 'p', text: 'Spectral PDE solvers for periodic domains (fluid turbulence, plasma physics).' },
            { type: 'p', text: 'Power electronics: harmonics of switching waveforms cause interference that must be filtered.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Periodic signals are sums of harmonics: a₀/2 + Σ(aₙ cos nx + bₙ sin nx) = Σ cₙe^(inx).',
                'Coefficients are projections thanks to orthogonality: bₙ = (1/π)∫ f sin nx.',
                'Odd → sines, even → cosines.',
                'Smoothness controls decay: jumps 1/n, corners 1/n², smooth exponentially; Gibbs overshoot ~9% at jumps.',
                'Parseval: energy is the sum of squared coefficients; truncation is the best least-squares approximation.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the Fourier series of the square wave {{f=-1|f equals minus 1}} on {{(-\pi,0)|minus pi to 0}}, {{f=1|f equals 1}} on {{(0,\pi)|0 to pi}}.`,
      lines: [
        { tex: R`a_n=0`, say: 'a n equals 0', why: 'f is odd, so only sines.' },
        { tex: R`b_n=\frac2\pi\int_0^\pi\sin nx\,dx=\frac2\pi\cdot\frac{1-\cos n\pi}{n}`, say: 'b n equals 2 over pi times the integral from 0 to pi of sine n x, which is 2 over pi times 1 minus cosine n pi over n', why: 'f sin nx is even: double the half-integral.' },
        { tex: R`1-\cos n\pi=\begin{cases}2&n\text{ odd}\\0&n\text{ even}\end{cases}`, say: '1 minus cosine n pi is 2 for odd n and 0 for even n', why: 'cos nπ = (−1)ⁿ.' },
        { tex: R`f=\frac4\pi\Big(\sin x+\frac{\sin3x}3+\frac{\sin5x}5+\dots\Big)`, say: 'f equals 4 over pi times sine x plus sine 3 x over 3 plus sine 5 x over 5 and so on', why: 'Only odd harmonics, amplitudes 4/(nπ).' },
      ],
      takeaway: 'Use symmetry first, then integrate f against each sine or cosine.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-b1',
          prompt: R`For the square wave above, what is {{b_1|b 1}}?`,
          answer: { kind: 'numeric', value: 4 / PI, relTol: 1e-6 },
          hints: ['bₙ = 4/(nπ) for odd n.', 'n = 1.', '4/π.'],
          solution: [{ tex: R`b_1=\frac4\pi\approx1.273`, say: 'b 1 equals 4 over pi, about 1.273', why: 'The fundamental is taller than the square wave itself.' }],
          solutionFinal: '4/pi',
          truth: '(2/pi)*integrate(sin(x), (x, 0, pi))',
        },
        {
          id: 'yt-mean',
          prompt: R`What is the constant term {{a_0/2|a 0 over 2}} of {{f(x)=1+\cos x|f equals 1 plus cosine x}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['a₀/2 is the average.', 'The average of cos x over a period is 0.', '1.'],
          solution: [{ tex: R`\frac1{2\pi}\int_{-\pi}^{\pi}(1+\cos x)\,dx=1`, say: 'the average is 1', why: 'f is already a (two-term) Fourier series.' }],
          solutionFinal: '1',
          truth: 'integrate(1 + cos(x), (x, -pi, pi)) / (2*pi)',
        },
        {
          id: 'yt-saw',
          prompt: R`For {{f(x)=x|f equals x}} on {{(-\pi,\pi)|minus pi to pi}} (extended periodically), find {{b_3|b 3}}.`,
          answer: { kind: 'numeric', value: 2 / 3, relTol: 1e-6 },
          hints: [R`{{b_n=\frac2\pi\int_0^\pi x\sin nx\,dx|b n equals 2 over pi times the integral of x sine n x from 0 to pi}}.`, 'Integration by parts gives bₙ = 2(−1)ⁿ⁺¹/n.', 'n = 3.'],
          solution: [{ tex: R`b_3=\frac{2}{3}`, say: 'b 3 equals 2 thirds', why: 'Sawtooth coefficients fall like 1/n (a jump at ±π).' }],
          solutionFinal: '2/3',
          truth: 'integrate(x*sin(3*x), (x, -pi, pi)) / pi',
        },
        {
          id: 'yt-parseval',
          prompt: 'What is the mean of f² over a period for the ±1 square wave? (Parseval says this equals the sum of the energies of its harmonics.)',
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['f² = 1 everywhere.', 'Its mean is 1.', 'Check: ½Σ(4/nπ)² over odd n = 1.'],
          solution: [{ tex: R`\frac12\sum_{n\text{ odd}}\frac{16}{n^2\pi^2}=\frac{8}{\pi^2}\cdot\frac{\pi^2}8=1`, say: 'one half the sum of 16 over n squared pi squared over odd n equals 1', why: 'A famous route to Σ 1/n² over odd n = π²/8.' }],
          solutionFinal: '1',
          truth: 'integrate(1, (x, -pi, pi)) / (2*pi)',
        },
        {
          id: 'yt-decay',
          prompt: 'Which periodic function has Fourier coefficients that shrink fastest?',
          answer: { kind: 'mc', options: ['A square wave', 'A sawtooth', 'A triangle wave', 'e^(cos x)'], correct: 3 },
          hints: ['Jumps give 1/n.', 'Corners give 1/n².', 'Smooth functions decay exponentially.'],
          solution: [{ tex: R`e^{\cos x}\ \text{is smooth: } \lvert c_n\rvert\sim\frac{1}{2^nn!}`, say: 'e to the cosine x is smooth, so its coefficients fall faster than exponentially', why: 'No jumps or corners anywhere.' }],
          solutionFinal: '3',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-coeffs',
        title: 'Fourier coefficients by quadrature',
        prompt: 'Write `fourier_coeffs(f, N, M=2048)` returning arrays (a, b) of length N + 1 with a[n] = (1/π)∫f cos nx and b[n] = (1/π)∫f sin nx over (−π, π), computed with M equally spaced points (the periodic trapezoid rule: 2/M times the sum). b[0] = 0.',
        starter: 'import numpy as np\n\ndef fourier_coeffs(f, N, M=2048):\n    return np.zeros(N + 1), np.zeros(N + 1)\n',
        solution: 'import numpy as np\n\ndef fourier_coeffs(f, N, M=2048):\n    x = -np.pi + 2 * np.pi * np.arange(M) / M\n    fx = f(x)\n    n = np.arange(N + 1)[:, None]\n    a = 2 / M * np.sum(fx * np.cos(n * x), axis=1)\n    b = 2 / M * np.sum(fx * np.sin(n * x), axis=1)\n    b[0] = 0.0\n    return a, b\n',
        tests: [
          'import numpy as np',
          'def test_trig():',
          '    a, b = fourier_coeffs(lambda x: 3 + 2 * np.cos(2 * x) - np.sin(5 * x), 6)',
          '    assert np.allclose(a, [6, 0, 2, 0, 0, 0, 0], atol=1e-12)',
          '    assert np.allclose(b, [0, 0, 0, 0, 0, -1, 0], atol=1e-12)',
          'def test_square():',
          '    a, b = fourier_coeffs(lambda x: np.where(x >= 0, 1.0, -1.0), 5, M=20000)',
          '    assert abs(b[1] - 4 / np.pi) < 1e-3 and abs(b[3] - 4 / (3 * np.pi)) < 1e-3 and abs(b[2]) < 1e-3',
        ].join('\n'),
        hints: ['x = −π + 2πj/M for j = 0..M−1.', 'a[n] = (2/M)Σ f(x) cos(nx).', 'Broadcast n as a column to get all coefficients at once.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to build the partial sum of the square wave and measure its overshoot.',
      template: "import numpy as np\nx = np.linspace(-np.pi, np.pi, 20001)\nN = 101\nS = np.zeros_like(x)\nfor n in range(1, N + 1, ⟦step⟧):\n    S += 4 / (n * np.pi) * np.⟦fn⟧(n * x)\novershoot = S.max() - 1\n",
      blanks: [
        { id: 'step', answers: ['2'], check: 'exact', width: 2, hint: 'Only odd harmonics.' },
        { id: 'fn', answers: ['sin'], check: 'exact', width: 4, hint: 'The square wave is odd.' },
      ],
      tests: ['def test_gibbs():', '    assert 0.17 < overshoot < 0.19', '    assert abs(S[np.argmin(abs(x - np.pi / 2))] - 1) < 0.02'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Music', title: 'Timbre and synthesis', text: 'Instruments differ in their harmonic spectra; synthesisers add harmonics to imitate them.' },
        { field: 'Physics', title: 'Heat and waves', text: 'Fourier series solve the heat, wave and Laplace equations on intervals and rectangles.' },
        { field: 'Electronics', title: 'Harmonic distortion', text: 'Switching circuits create square-ish waves whose harmonics must be filtered.' },
        { field: 'Compression', title: 'MP3 and JPEG', text: 'Keep the large coefficients, drop the small ones: Parseval bounds the error.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-square',
          title: 'Square-wave partial sum',
          difficulty: 'easy',
          prompt: 'Write `square_partial(x, N)` returning (4/π)Σ sin(nx)/n over odd n ≤ N (x may be a NumPy array).',
          starter: 'import numpy as np\n\ndef square_partial(x, N):\n    return np.sin(x)\n',
          solution: 'import numpy as np\n\ndef square_partial(x, N):\n    x = np.asarray(x, float)\n    s = np.zeros_like(x)\n    for n in range(1, N + 1, 2):\n        s += np.sin(n * x) / n\n    return 4 / np.pi * s\n',
          tests: ['import numpy as np', 'def test_values():', '    assert abs(square_partial(np.pi / 2, 1) - 4 / np.pi) < 1e-12', '    assert abs(square_partial(np.pi / 2, 999) - 1) < 2e-3', '    assert abs(square_partial(0.0, 51)) < 1e-12'].join('\n'),
          hints: ['Loop over odd n.', 'Add sin(nx)/n.', 'Multiply by 4/π.'],
        },
        {
          id: 'pb-energy',
          title: 'Energy captured',
          difficulty: 'easy',
          prompt: 'Write `energy_fraction(b, N, total)` returning the fraction of the mean-square `total` captured by the first N sine coefficients b[1..N]: (½Σ b[n]²)/total. b is indexed from 0 (b[0] unused).',
          starter: 'def energy_fraction(b, N, total):\n    return sum(b[1:N + 1]) / total\n',
          solution: 'def energy_fraction(b, N, total):\n    return 0.5 * sum(v * v for v in b[1:N + 1]) / total\n',
          tests: ['import math', 'def test_square():', '    b = [0] + [4 / (n * math.pi) if n % 2 else 0 for n in range(1, 2000)]', '    assert abs(energy_fraction(b, 1, 1.0) - 8 / math.pi**2) < 1e-12', '    assert energy_fraction(b, 1999, 1.0) > 0.999'].join('\n'),
          hints: ['Each sine term carries energy bₙ²/2.', 'Sum over n = 1..N.', 'Divide by the total mean square.'],
        },
        {
          id: 'pb-gibbs',
          title: 'Measure the Gibbs overshoot',
          difficulty: 'medium',
          prompt: 'Write `gibbs_peak(N)` returning the maximum of the square-wave partial sum (odd harmonics up to N) on (0, π/2), found numerically. It should approach about 1.179 for large N (an excess of 0.179, 9% of the jump of 2).',
          starter: 'def gibbs_peak(N):\n    return 1.0\n',
          solution: 'import numpy as np\nfrom scipy.optimize import minimize_scalar\n\ndef S(x, N):\n    n = np.arange(1, N + 1, 2)\n    return 4 / np.pi * np.sum(np.sin(n * x) / n)\n\ndef gibbs_peak(N):\n    x0 = np.pi / (N + 1)\n    res = minimize_scalar(lambda x: -S(x, N), bounds=(0.2 * x0, 2 * x0), method="bounded", options={"xatol": 1e-12})\n    return float(-res.fun)\n',
          tests: ['def test_limit():', '    assert abs(gibbs_peak(1001) - 1.17898) < 1e-3', 'def test_not_shrinking():', '    assert abs(gibbs_peak(51) - gibbs_peak(501)) < 5e-3', 'def test_small():', '    assert abs(gibbs_peak(1) - 4 / 3.141592653589793) < 1e-6'].join('\n'),
          hints: ['The first peak is near x = π/(N + 1).', 'Maximise the partial sum on a small bracket around it.', 'scipy.optimize.minimize_scalar with method="bounded" on −S.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Boundary Value Problems & Fourier Series: “Periodic Functions & Orthogonal Functions”, “Fourier Sine Series”, “Fourier Series”, “Convergence of Fourier Series”', why: 'Worked examples and practice problems.' },
        { source: '3Blue1Brown (YouTube)', item: '“But what is a Fourier series? From heat flow to drawing with circles” (DE4)', why: 'Complex exponentials drawing any shape.' },
        { source: 'MIT OpenCourseWare 18.03', item: 'Problem sets on Fourier series (square waves, sawtooth, Gibbs)', why: 'Exercises with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a Fourier series, how are its coefficients found, and how does the smoothness of a signal affect its spectrum? Use the words "harmonic", "orthogonal" and "Gibbs".',
      quiz: [
        { id: 'qz-even', prompt: 'An even periodic function has a Fourier series with…', answer: { kind: 'mc', options: ['Only sines', 'Only cosines (and a constant)', 'No constant', 'Only odd harmonics'], correct: 1 }, explain: 'f(−x) = f(x) kills the sine coefficients.' },
        { id: 'qz-tri', prompt: 'A triangle wave’s coefficients decay like…', answer: { kind: 'mc', options: ['1/n', '1/n²', 'e^(−n)', 'They do not decay'], correct: 1 }, explain: 'Continuous with corners.' },
        { id: 'qz-best', prompt: 'The Fourier partial sum with N harmonics is…', answer: { kind: 'mc', options: ['The interpolating trig polynomial', 'The best least-squares approximation with N harmonics', 'Always exact at the jumps', 'The Taylor polynomial'], correct: 1 }, explain: 'Orthogonal projection, as in 2.6.' },
      ],
    },
  ],
};

export default topic;
