/**
 * Complex numbers and Fourier analysis 5.4 — The Fourier transform.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { normalSampler, rng } from '../../prob';
import { type C, cabs, dft } from '../../complex';

const R = String.raw;
const PI = Math.PI;

const box = (w: number) => (t: number) => (Math.abs(t) <= w / 2 ? 1 : 0);
/** Transform of a box of width w and height 1: F(ω) = w sinc, i.e. 2 sin(ωw/2)/ω. */
const boxF = (w: number) => (om: number) => (Math.abs(om) < 1e-9 ? w : (2 * Math.sin((om * w) / 2)) / om);

// ------------------------------------------------------------------ animations

function seriesToTransformAnim(): AnimationDef {
  const Ls = [2, 4, 16];
  return anim(
    'series-to-transform',
    'From series to transform',
    Ls.map((L) => {
      const stems: SceneItem[] = [];
      for (let n = -Math.floor(20 * L / (2 * PI)); n <= Math.floor(20 * L / (2 * PI)); n++) {
        const om = (2 * PI * n) / L;
        const v = boxF(1)(om); // L·c_n
        stems.push({ kind: 'segment', a: [om, 0], b: [om, v], role: 'q-a', width: L > 8 ? 1.5 : 3 }, { kind: 'point', at: [om, v], role: 'q-a', r: L > 8 ? 2 : 4 });
      }
      return frame(
        scene([-20, 20], [-0.35, 1.15], [{ kind: 'fn', f: boxF(1), role: 'muted', width: 1.2, dash: true, samples: 800 }, ...stems], `Fourier coefficients of a pulse repeating every ${L}, scaled by the period.`, { xLabel: 'angular frequency ω', yLabel: 'L · cₙ' }),
        L === 2
          ? 'A pulse of width 1 repeating every L equals 2 time units. Its Fourier series has harmonics spaced 2 pi over L apart (stems, scaled by L).'
          : L === 16
            ? 'Period 16: the harmonics are so dense they trace a continuous curve. Let the period go to infinity, so the pulse happens once: the sum over harmonics becomes an integral over all frequencies, the Fourier transform.'
            : 'Period 4: the pulses are further apart, so the harmonics are closer together, but they follow the same dashed envelope.',
        L === 2 ? { tex: R`\hat f(\omega)=\int_{-\infty}^{\infty}f(t)\,e^{-i\omega t}\,dt`, say: 'f hat of omega equals the integral over all t of f of t e to the minus i omega t' } : undefined,
      );
    }),
  );
}

function uncertaintyAnim(): AnimationDef {
  const sigmas = [0.4, 1, 2.5];
  return anim(
    'time-frequency',
    'Narrow in time, wide in frequency',
    sigmas.map((s, i) =>
      frame(
        scene([-6, 6], [0, 1.1], [{ kind: 'fn', f: (t) => Math.exp(-(t * t) / (2 * s * s)), role: 'q-x', width: 3 }, { kind: 'fn', f: (w) => Math.exp(-(w * w * s * s) / 2), role: 'q-a', width: 3 }], `A Gaussian pulse of width ${s} and its transform of width ${fmt(1 / s, 3)}.`, { xLabel: 't (blue) or ω (yellow)', yLabel: 'scaled' }),
        i === 0
          ? `A Gaussian pulse in time (blue) of width ${s} has a Gaussian transform (yellow) of width 1 over ${s}, that is ${fmt(1 / s, 3)}. A short click contains a wide range of frequencies.`
          : i === 2
            ? `Width ${s} in time, ${fmt(1 / s, 3)} in frequency: a long, steady tone is nearly one pure frequency. The product of the widths stays 1: you cannot be sharp in both. This is the uncertainty principle, the same mathematics as in quantum mechanics.`
            : 'Width 1 in time and 1 in frequency. The Gaussian is its own transform shape.',
        i === 0 ? { tex: R`e^{-t^2/2\sigma^2}\ \longleftrightarrow\ \sigma\sqrt{2\pi}\,e^{-\sigma^2\omega^2/2},\qquad\Delta t\,\Delta\omega\ge\tfrac12`, say: 'a Gaussian of width sigma transforms to a Gaussian of width 1 over sigma; the widths satisfy delta t delta omega at least one half' } : undefined,
      ),
    ),
  );
}

function convolutionAnim(): AnimationDef {
  const f = box(2), g = box(2);
  const conv = (s: number) => Math.max(0, 2 - Math.abs(s)); // box(2) * box(2) = triangle of height 2
  const shifts = [-1.5, 0, 1];
  return anim(
    'convolution',
    'Convolution: slide, multiply, add',
    shifts.map((s, i) => {
      const lo = Math.max(-1, s - 1), hi = Math.min(1, s + 1);
      const res: Pt[] = range(-3, s, Math.max(2, Math.round((s + 3) * 30))).map((u) => [u, conv(u) / 2]);
      return frame(
        scene([-3.5, 3.5], [0, 1.3], [{ kind: 'fn', f, role: 'q-x', width: 2.5, samples: 600 }, { kind: 'fn', f: (t) => 0.98 * g(s - t), role: 'q-a', width: 2.5, samples: 600 }, ...(hi > lo ? [{ kind: 'rect' as const, x: lo, y: 0, w: hi - lo, h: 0.98, role: 'error' as const, opacity: 0.3 }] : []), { kind: 'polyline', points: res, role: 'error', width: 3 }, { kind: 'point', at: [s, conv(s) / 2], role: 'error', r: 5 }], `Two boxes overlapping at shift ${s}, with the convolution traced so far.`, { xLabel: 't', yLabel: 'value' }),
        i === 0
          ? `To convolve f (blue) with g, flip g, slide it to position s (yellow), multiply, and take the area of the overlap (shaded). At s equals minus 1.5 the overlap has area ${fmt(conv(s), 2)}; the red curve records area over 2 as s moves.`
          : i === 1
            ? 'At s equals 0 the boxes coincide: the largest overlap. Convolution measures how much f and a shifted g agree; it is how a blur, an echo or an instrument response acts on a signal.'
            : 'Sliding on, the overlap shrinks again. Two boxes convolve to a triangle. In frequency, convolution becomes plain multiplication: sinc times sinc.',
        i === 0 ? { tex: R`(f*g)(s)=\int f(t)\,g(s-t)\,dt,\qquad\widehat{f*g}=\hat f\,\hat g`, say: 'f convolved with g at s is the integral of f of t times g of s minus t; its transform is f hat times g hat' } : undefined,
      );
    }),
  );
}

function shiftReveal(): AnimationDef {
  const shifts = [0, 1, 3];
  return anim(
    'shift-phase',
    'A time shift only changes the phase',
    shifts.map((t0) =>
      frame(
        scene([-15, 15], [-1.2, 1.2], [{ kind: 'fn', f: (w) => boxF(1)(w) * Math.cos(w * t0), role: 'q-x', width: 1.5, samples: 1200 }, { kind: 'fn', f: (w) => Math.abs(boxF(1)(w)), role: 'error', width: 3, samples: 800 }], `Transform of a unit pulse delayed by ${t0}: magnitude and real part.`, { xLabel: 'ω', yLabel: 'F(ω)' }),
        t0 === 0
          ? 'A pulse of width 1 centred at time 0. Red: the magnitude of its transform. Blue: the real part.'
          : `The same pulse delayed by ${t0}. The real part (blue) now wiggles ${t0 === 3 ? 'fast' : 'gently'}, because the transform is multiplied by e to the minus i omega times ${t0}. The magnitude (red) has not changed at all.`,
        t0 === 0 ? { tex: R`f(t-t_0)\ \longleftrightarrow\ e^{-i\omega t_0}\hat f(\omega)`, say: 'f of t minus t 0 transforms to e to the minus i omega t 0 times f hat of omega' } : undefined,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const N = 256;
const tgrid = range(0, 1, N + 1).slice(0, N);
const clean = tgrid.map((t) => Math.sin(2 * PI * 3 * t) + 0.5 * Math.sin(2 * PI * 12 * t));
const noise = (() => { const z = normalSampler(rng(5)); return tgrid.map(() => 0.6 * z()); })();
const idftReal = (X: C[]) => { const M = X.length; return Array.from({ length: M }, (_, n) => { let s = 0; for (let k = 0; k < M; k++) { const a = (2 * PI * k * n) / M; s += X[k][0] * Math.cos(a) - X[k][1] * Math.sin(a); } return s / M; }); };
const specCache = new Map<string, C[]>();

const filterLab: SandboxDef = {
  id: 'filter-lab',
  title: 'Filtering in the frequency domain',
  intro: R`A clean signal (3 Hz plus a weaker 12 Hz) buried in noise, sampled 256 times over 1 second. Transform it, keep only the chosen band of frequencies, and transform back. Dashed: the clean signal. Blue: the filtered result.`,
  choices: [
    { id: 'type', label: 'Filter', init: 'low', options: [{ value: 'low', label: 'low-pass (keep f ≤ cutoff)' }, { value: 'high', label: 'high-pass (keep f ≥ cutoff)' }, { value: 'none', label: 'none (raw noisy signal)' }] },
    { id: 'src', label: 'Input', init: 'noisy', options: [{ value: 'noisy', label: 'noisy' }, { value: 'clean', label: 'clean' }] },
  ],
  sliders: [{ id: 'fc', label: 'cutoff (Hz)', min: 1, max: 60, step: 1, init: 15, role: 'q-a' }],
  render: (s) => {
    const x = s.choices.src === 'noisy' ? clean.map((v, i) => v + noise[i]) : clean;
    if (!specCache.has(s.choices.src)) specCache.set(s.choices.src, dft(x));
    const X = specCache.get(s.choices.src)!;
    const fc = s.values.fc;
    const keep = (k: number) => { const f = Math.min(k, N - k); return s.choices.type === 'none' ? true : s.choices.type === 'low' ? f <= fc : f >= fc; };
    const Y: C[] = X.map((v, k) => (keep(k) ? v : [0, 0]));
    const y = idftReal(Y);
    const err = Math.sqrt(y.reduce((a, v, i) => a + (v - clean[i]) ** 2, 0) / N);
    const kept = Y.reduce((a, v) => a + cabs(v) ** 2, 0) / X.reduce((a, v) => a + cabs(v) ** 2, 0);
    const items: SceneItem[] = [{ kind: 'polyline', points: tgrid.map((t, i) => [t, x[i]] as Pt), role: 'muted', width: 0.8 }, { kind: 'polyline', points: tgrid.map((t, i) => [t, clean[i]] as Pt), role: 'done', width: 1.5, dash: true }, { kind: 'polyline', points: tgrid.map((t, i) => [t, y[i]] as Pt), role: 'q-x', width: 2.5 }];
    const readouts: Readout[] = [
      { label: 'RMS error vs clean', value: fmt(err, 3), role: 'error' },
      { label: 'energy kept', value: `${fmt(100 * kept, 3)}%`, role: 'q-a' },
      { label: 'frequencies kept', value: `${Array.from({ length: N / 2 + 1 }, (_, k) => k).filter(keep).length} of ${N / 2 + 1}`, role: 'muted' },
    ];
    return { scene: scene([0, 1], [-3.5, 3.5], items, 'Noisy signal, clean signal and filtered signal over one second.', { xLabel: 't (s)', yLabel: 'signal' }), readouts };
  },
  tryThis: [
    'Low-pass at 15 Hz: both tones survive and most noise is gone. Find the cutoff with the smallest error.',
    'Low-pass at 5 Hz: the 12 Hz tone is removed too.',
    'High-pass at 10 Hz: only the 12 Hz tone (and high noise) remain.',
    'Clean input with a low-pass at 2 Hz: everything vanishes; filters cannot recover frequencies they remove.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = scene([-20, 20], [-0.35, 1.15], [{ kind: 'fn', f: boxF(1), role: 'q-a', width: 3, samples: 800 }, { kind: 'fn', f: (w) => 0.6 * Math.exp(-(w * w) / 8), role: 'q-x', width: 2, dash: true }], 'The transform of a short pulse spreading across many frequencies, compared with a narrower bell.', { xLabel: 'angular frequency ω', yLabel: 'transform' });

const topic: Topic = {
  id: 'fo-transform',
  course: 'fourier',
  number: '5.4',
  title: 'The Fourier transform',
  blurb: 'Frequency domain and the convolution theorem.',
  icon: 'ℱ',
  prereqs: ['fo-series'],
  glossary: [
    { id: 'fourier-transform', term: 'Fourier transform', def: '{{\\hat f(\\omega)=\\int f(t)e^{-i\\omega t}dt|f hat of omega equals the integral of f e to the minus i omega t}}: how much of each frequency ω a (non-periodic) signal contains.' },
    { id: 'inverse-fourier', term: 'Inverse transform', def: '{{f(t)=\\frac1{2\\pi}\\int\\hat f(\\omega)e^{i\\omega t}d\\omega|f equals 1 over 2 pi times the integral of f hat e to the i omega t}}: rebuilding the signal from its frequencies.' },
    { id: 'frequency-domain', term: 'Frequency domain', def: 'Describing a signal by its transform rather than its values in time (or space). Many operations are simpler there.' },
    { id: 'sinc', term: 'sinc function', def: '{{\\operatorname{sinc}(x)=\\sin x/x|sinc x equals sine x over x}}: the transform of a rectangular pulse, with a main lobe and decaying side lobes.' },
    { id: 'convolution', term: 'Convolution', def: '{{(f*g)(s)=\\int f(t)g(s-t)\\,dt|f convolved with g}}: a weighted moving average; how blurs, echoes and linear time-invariant systems act on signals.' },
    { id: 'convolution-theorem', term: 'Convolution theorem', def: 'The transform of a convolution is the product of the transforms: {{\\widehat{f*g}=\\hat f\\hat g|f star g hat equals f hat times g hat}}.' },
    { id: 'time-frequency-uncertainty', term: 'Time–frequency uncertainty', def: 'A signal cannot be narrow in both time and frequency: for widths measured as standard deviations, {{\\Delta t\\,\\Delta\\omega\\ge\\tfrac12|delta t delta omega at least one half}}.' },
    { id: 'dirac-delta', term: 'Dirac delta', def: 'An idealised spike δ(t) of zero width and unit area, with {{\\int f(t)\\delta(t-a)dt=f(a)|the integral of f times delta at a equals f of a}}. Its transform is 1: all frequencies equally.' },
    { id: 'plancherel', term: 'Plancherel theorem', def: 'Energy is the same in both domains: {{\\int\\lvert f\\rvert^2dt=\\frac1{2\\pi}\\int\\lvert\\hat f\\rvert^2d\\omega|the integral of f squared equals 1 over 2 pi times the integral of f hat squared}}.' },
  ],
  formulas: [
    { name: 'Transform pair', tex: R`\hat f(\omega)=\int f(t)e^{-i\omega t}dt,\quad f(t)=\frac1{2\pi}\int\hat f(\omega)e^{i\omega t}d\omega`, say: 'f hat is the integral of f e to the minus i omega t; f is 1 over 2 pi times the integral of f hat e to the i omega t' },
    { name: 'Box ↔ sinc', tex: R`\mathbf 1_{\lvert t\rvert\le a}\ \longleftrightarrow\ \frac{2\sin a\omega}{\omega}`, say: 'a box from minus a to a transforms to 2 sine a omega over omega' },
    { name: 'Gaussian', tex: R`e^{-t^2/2\sigma^2}\ \longleftrightarrow\ \sigma\sqrt{2\pi}\,e^{-\sigma^2\omega^2/2}`, say: 'a Gaussian of width sigma transforms to a Gaussian of width 1 over sigma' },
    { name: 'Shift and scale', tex: R`f(t-t_0)\leftrightarrow e^{-i\omega t_0}\hat f,\qquad f(at)\leftrightarrow\frac1{\lvert a\rvert}\hat f\Big(\frac\omega a\Big)`, say: 'a time shift multiplies by e to the minus i omega t 0; squeezing time by a stretches frequency by a' },
    { name: 'Derivative', tex: R`f'(t)\ \longleftrightarrow\ i\omega\hat f(\omega)`, say: 'f prime transforms to i omega f hat' },
    { name: 'Convolution theorem', tex: R`\widehat{f*g}=\hat f\,\hat g,\qquad\widehat{fg}=\tfrac1{2\pi}\hat f*\hat g`, say: 'the transform of f star g is f hat times g hat; the transform of a product is a convolution over 2 pi' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A single clap, a camera flash, one heartbeat: these signals are not periodic, so they have no Fourier series. Can we still ask which frequencies they contain?',
      scene: hookScene,
      teaser: R`Yes: the Fourier transform. It gives a continuous spectrum, an amount for every frequency. A short sharp pulse spreads over a wide band (yellow: the transform of a brief click), while a long smooth one stays narrow. And it turns blurring and echoes, which are convolutions, into simple multiplication. It is the basis of MRI, crystallography, radio and audio.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the transform',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This takes Fourier series (5.3) to non-periodic signals. It uses complex exponentials (5.1–5.2) and improper integrals (1.5). Sampled data use its discrete version, the DFT and FFT (5.5). Quantum mechanics (Course 7) uses the same transform between position and momentum.' },
          ],
        },
        {
          id: 'limit',
          title: 'From series to transform',
          blocks: [
            { type: 'p', text: R`A function of period L has harmonics at {{\omega_n=2\pi n/L|omega n equals 2 pi n over L}}. Let L grow: the harmonics crowd together, and the sum over n becomes an integral over ω. The [[fourier-transform|Fourier transform]] is {{\hat f(\omega)=\int_{-\infty}^\infty f(t)e^{-i\omega t}dt|f hat of omega equals the integral of f of t e to the minus i omega t}}, and the [[inverse-fourier|inverse]] rebuilds f from it.` },
            { type: 'p', text: R`{{\hat f(\omega)|f hat of omega}} is complex: its magnitude says how much of frequency ω is present, its angle the phase. For real f, {{\hat f(-\omega)=\overline{\hat f(\omega)}|f hat at minus omega is the conjugate}}, so the positive frequencies carry all the information. Working with {{\hat f|f hat}} is working in the [[frequency-domain|frequency domain]].` },
          ],
        },
        {
          id: 'examples',
          title: 'Key pairs',
          blocks: [
            {
              type: 'list',
              items: [
                R`A box (pulse) of half-width a ↔ {{2\sin(a\omega)/\omega|2 sine a omega over omega}}, a [[sinc]]: a main lobe of width about {{2\pi/a|2 pi over a}} plus ripples.`,
                R`A Gaussian ↔ a Gaussian, with width σ ↔ 1/σ.`,
                R`A decaying exponential {{e^{-\alpha t}|e to the minus alpha t}} for t ≥ 0 ↔ {{1/(\alpha+i\omega)|1 over alpha plus i omega}}: the RC filter shape (5.2) and the Lorentzian line shape of spectroscopy.`,
                R`A [[dirac-delta|delta spike]] δ(t) ↔ 1 (all frequencies equally); a pure tone {{e^{i\omega_0t}|e to the i omega 0 t}} ↔ a spike at {{\omega_0|omega 0}}.`,
              ],
            },
          ],
        },
        {
          id: 'uncertainty',
          title: 'Narrow vs wide',
          blocks: [
            { type: 'p', text: R`Squeezing a signal in time stretches its transform: {{f(at)\leftrightarrow\frac1{\lvert a\rvert}\hat f(\omega/a)|f of a t transforms to 1 over a times f hat of omega over a}}. The [[time-frequency-uncertainty|uncertainty principle]] {{\Delta t\,\Delta\omega\ge\frac12|delta t delta omega at least one half}} makes this precise; Gaussians reach the bound. Short pulses need wide bandwidth: that is why fast data links need high-frequency carriers.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a Fourier series becoming a transform as the period grows, the trade-off between width in time and in frequency, and convolution as slide-multiply-add.', anims: [seriesToTransformAnim(), uncertaintyAnim(), convolutionAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-zero', prompt: 'f̂(0) equals…', answer: { kind: 'mc', options: ['f(0)', 'The area under f', 'The maximum of f', 'Zero'], correct: 1 }, explain: 'e^(0) = 1, so f̂(0) = ∫ f dt.' },
        { id: 'rc-narrow', prompt: 'Making a pulse 3 times shorter makes its spectrum…', answer: { kind: 'mc', options: ['3 times narrower', '3 times wider', 'Unchanged', '9 times wider'], correct: 1 }, explain: 'f(3t) ↔ (1/3) f̂(ω/3).' },
        { id: 'rc-delta', prompt: 'The transform of an ideal spike δ(t) is…', answer: { kind: 'mc', options: ['A spike', 'Zero', 'Constant: all frequencies', 'A Gaussian'], correct: 2 }, explain: 'Infinitely short means infinitely wide in frequency.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: properties and convolution',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'props',
          title: 'Properties',
          blocks: [
            {
              type: 'list',
              items: [
                'Linearity: the transform of a sum is the sum of transforms.',
                R`Shift: {{f(t-t_0)\leftrightarrow e^{-i\omega t_0}\hat f|a delay multiplies by e to the minus i omega t 0}}: only the phase changes.`,
                R`Derivative: {{f'\leftrightarrow i\omega\hat f|f prime transforms to i omega f hat}}: linear ODEs with constant coefficients become algebra (as with phasors, 5.2).`,
                R`[[plancherel|Plancherel]]: total energy is the same in both domains.`,
              ],
            },
          ],
        },
        {
          id: 'conv',
          title: 'Convolution',
          blocks: [
            { type: 'p', text: R`[[convolution|Convolution]] {{(f*g)(s)=\int f(t)g(s-t)\,dt|f star g at s equals the integral of f of t g of s minus t}} slides a flipped g along f and adds up the products. A blur is the image convolved with the blur kernel; a room’s echo is the sound convolved with its impulse response; any linear, time-invariant system acts by convolution with its response to a delta spike.` },
            { type: 'p', text: R`The [[convolution-theorem|convolution theorem]]: {{\widehat{f*g}=\hat f\hat g|the transform of f star g is f hat times g hat}}. Convolution in time is multiplication in frequency. So a system is fully described by its frequency response {{H(\omega)=\hat h(\omega)|H of omega equals h hat}} (5.2), and filtering means multiplying the spectrum by H.` },
          ],
        },
        {
          id: 'deconv',
          title: 'Undoing a convolution',
          blocks: [
            { type: 'p', text: R`In principle deblurring is division: {{\hat f=\widehat{f*g}/\hat g|f hat equals the blurred transform over g hat}}. But where {{\hat g|g hat}} is tiny (high frequencies for a blur), dividing amplifies noise enormously: the same ill-posedness as backward heat flow (3.6). Practical deconvolution regularises (Wiener filtering, 2.9, 4.8).` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: filterLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'You delay a pulse by 3 seconds without changing its shape. What happens to the magnitude |f̂(ω)| of its Fourier transform?',
      answer: { kind: 'mc', options: ['It shifts by 3 along the ω axis', 'It does not change at all', 'It gets 3 times wider', 'It becomes zero'], correct: 1 },
      reveal: shiftReveal(),
      explain: R`A delay multiplies the transform by {{e^{-i\omega t_0}|e to the minus i omega t 0}}, which has magnitude 1. The amount of each frequency is unchanged; only the phases rotate, faster for higher ω. That is why spectrum analysers show |f̂| and ignore when the sound started.`,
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
          title: 'Transforms on a computer',
          blocks: [
            { type: 'p', text: 'Computers sample signals, so they compute the DFT (5.5), which approximates the transform when the signal is sampled finely enough and recorded long enough. The FFT makes it fast.' },
            { type: 'p', text: R`Fast convolution: convolving two length-n signals directly costs {{O(n^2)|order n squared}}; FFT, multiply, inverse FFT costs {{O(n\log n)|order n log n}}. Pad with zeros so the circular convolution of the DFT does not wrap around. scipy.signal.fftconvolve does this.` },
            { type: 'p', text: 'Spectral differentiation: multiply the FFT by iω and transform back to get very accurate derivatives of smooth periodic data. Noise at high frequency gets amplified, so filter first.' },
            { type: 'note', kind: 'compsci', text: 'Convolutional neural networks (Course 10) learn convolution kernels; for large kernels, libraries compute them with FFTs.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.signal import fftconvolve\n\n# convolution two ways\nrng = np.random.default_rng(0)\nx = rng.standard_normal(5000)\nk = np.exp(-np.linspace(-3, 3, 301)**2)        # Gaussian blur kernel\nk /= k.sum()\ny1 = np.convolve(x, k)                          # direct, O(n m)\ny2 = fftconvolve(x, k)                          # FFT, O(n log n)\nprint(np.abs(y1 - y2).max())                    # about 1e-16\n\n# the convolution theorem by hand, with zero padding\nn = len(x) + len(k) - 1\ny3 = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(k, n), n)\nprint(np.abs(y1 - y3).max())                    # about 1e-16", say: 'Blur 5000 random samples with a 301-point Gaussian kernel in two ways: direct np.convolve and scipy’s FFT convolution. They agree to about 10 to the minus 16. Then the convolution theorem by hand: zero-pad both to the full length, multiply their real FFTs, and inverse transform: the same answer.' },
            { type: 'note', kind: 'python', text: 'np.fft.rfft(x, n) zero-pads x to length n. For real signals use rfft/irfft: half the work and memory.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Mixing conventions: ω vs f = ω/2π, and where the 2π goes (books differ; check the definition).',
                'Plotting the real part of f̂ instead of |f̂|.',
                'Forgetting zero padding, so the FFT convolution wraps around.',
                'Dividing by a near-zero ĝ when deconvolving.',
                'Expecting a short signal to have a sharp spectrum.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'MRI scanners measure the Fourier transform of the image directly; reconstruction is an inverse FFT.' },
            { type: 'p', text: 'X-ray crystallography: diffraction patterns are |Fourier transform|² of the electron density.' },
            { type: 'p', text: 'Spectroscopy: FTIR and NMR spectrometers record a time signal and Fourier transform it into a spectrum.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'f̂(ω) = ∫ f e^(−iωt) dt: the continuous spectrum of a non-periodic signal; the inverse rebuilds f.',
                'Box ↔ sinc, Gaussian ↔ Gaussian, delta ↔ constant; narrow in time means wide in frequency.',
                'Shift → phase factor; derivative → multiply by iω; energy is preserved.',
                'Convolution in time = multiplication in frequency: filters, blurs, echoes.',
                'Compute with the FFT; zero-pad for convolution; beware dividing by small ĝ.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the Fourier transform of the box {{f(t)=1|f equals 1}} for {{\lvert t\rvert\le a|absolute t at most a}} and 0 otherwise.`,
      lines: [
        { tex: R`\hat f(\omega)=\int_{-a}^{a}e^{-i\omega t}\,dt`, say: 'f hat equals the integral from minus a to a of e to the minus i omega t', why: 'f is 1 on the box and 0 elsewhere.' },
        { tex: R`=\Big[\frac{e^{-i\omega t}}{-i\omega}\Big]_{-a}^{a}=\frac{e^{i\omega a}-e^{-i\omega a}}{i\omega}`, say: 'equals e to the i omega a minus e to the minus i omega a, over i omega', why: 'Integrate the exponential.' },
        { tex: R`=\frac{2\sin(a\omega)}{\omega}`, say: 'equals 2 sine a omega over omega', why: 'Euler: e^(iθ) − e^(−iθ) = 2i sin θ.' },
        { tex: R`\hat f(0)=2a,\quad\text{zeros at }\omega=\frac{k\pi}{a}`, say: 'f hat at 0 equals 2 a, with zeros at omega equals k pi over a', why: 'The area, and a main lobe of half-width π/a: narrower box, wider lobe.' },
      ],
      takeaway: 'Integrate f times e^(−iωt) and use Euler’s formula to tidy up; check f̂(0) = area.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-area',
          prompt: R`For the box of height 1 on {{[-1,1]|minus 1 to 1}}, what is {{\hat f(0)|f hat at 0}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['f̂(0) = ∫ f dt.', 'The area of the box.', 'Width 2, height 1.'],
          solution: [{ tex: R`\hat f(0)=2`, say: 'f hat at 0 equals 2', why: 'Also 2 sin(aω)/ω → 2a as ω → 0.' }],
          solutionFinal: '2',
          truth: 'integrate(1, (t, -1, 1))',
        },
        {
          id: 'yt-width',
          prompt: 'A Gaussian pulse is made twice as long in time. By what factor does the width of its spectrum change?',
          answer: { kind: 'numeric', value: 0.5, absTol: 1e-9 },
          hints: ['Width σ in time ↔ 1/σ in frequency.', 'σ doubles.', '1/2.'],
          solution: [{ tex: R`\sigma\to2\sigma\ \Rightarrow\ \tfrac1\sigma\to\tfrac1{2\sigma}`, say: 'sigma to 2 sigma means 1 over sigma halves', why: 'Longer tones are purer.' }],
          solutionFinal: '1/2',
          truth: 'Rational(1, 2)',
        },
        {
          id: 'yt-shift',
          prompt: R`A signal is delayed by 3 s. What is the ratio {{\lvert\hat f_{\text{delayed}}(\omega)\rvert/\lvert\hat f(\omega)\rvert|of the magnitudes}} at any ω?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Delay multiplies by e^(−iωt₀).', '|e^(−iωt₀)| = 1.', 'Ratio 1.'],
          solution: [{ tex: R`\lvert e^{-3i\omega}\rvert=1`, say: 'the magnitude of e to the minus 3 i omega is 1', why: 'Only the phase changes.' }],
          solutionFinal: '1',
          truth: 'Abs(exp(-3*I*2))',
        },
        {
          id: 'yt-convarea',
          prompt: 'f has area 2 and g has area 3. What is the area under f * g?',
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: ['Area = transform at ω = 0.', 'Convolution theorem: (f*g)^ = f̂ ĝ.', '2 × 3.'],
          solution: [{ tex: R`\widehat{f*g}(0)=\hat f(0)\hat g(0)=6`, say: 'f star g hat at 0 equals 2 times 3, which is 6', why: 'Areas multiply under convolution.' }],
          solutionFinal: '6',
          truth: '2*3',
        },
        {
          id: 'yt-deriv',
          prompt: R`At {{\omega=2|omega equals 2}}, {{\lvert\hat f(\omega)\rvert=3|f hat has magnitude 3}}. What is the magnitude of the transform of {{f'|f prime}} there?`,
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: ['f′ ↔ iωf̂.', '|i·2·f̂| = 2|f̂|.', '6.'],
          solution: [{ tex: R`\lvert i\omega\hat f\rvert=2\cdot3=6`, say: 'the magnitude of i omega f hat is 2 times 3, which is 6', why: 'Derivatives boost high frequencies.' }],
          solutionFinal: '6',
          truth: 'Abs(I*2*3)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-conv',
        title: 'Direct convolution',
        prompt: 'Write `convolve(a, b)` returning the full discrete convolution c[k] = Σ a[i]·b[k − i] (length len(a) + len(b) − 1) with plain loops or slicing, without np.convolve.',
        starter: 'import numpy as np\n\ndef convolve(a, b):\n    return np.asarray(a) * np.asarray(b)[: len(a)]\n',
        solution: 'import numpy as np\n\ndef convolve(a, b):\n    a, b = np.asarray(a, float), np.asarray(b, float)\n    c = np.zeros(len(a) + len(b) - 1)\n    for i, ai in enumerate(a):\n        c[i:i + len(b)] += ai * b\n    return c\n',
        tests: ['import numpy as np', 'def test_small():', '    assert np.allclose(convolve([1, 1], [1, 1]), [1, 2, 1])', '    assert np.allclose(convolve([1, 2, 3], [0, 1]), [0, 1, 2, 3])', 'def test_random():', '    rng = np.random.default_rng(0)', '    a, b = rng.random(50), rng.random(13)', '    assert np.allclose(convolve(a, b), np.convolve(a, b))'].join('\n'),
        hints: ['The output has len(a) + len(b) − 1 entries.', 'Each a[i] adds a shifted, scaled copy of b.', 'c[i : i + len(b)] += a[i] * b.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to convolve two signals with the FFT (convolution theorem) and zero padding.',
      template: "import numpy as np\nrng = np.random.default_rng(1)\na, b = rng.random(300), rng.random(40)\nn = len(a) + len(b) - ⟦p⟧\nc = np.fft.irfft(np.fft.rfft(a, n) ⟦op⟧ np.fft.rfft(b, n), n)\n",
      blanks: [
        { id: 'p', answers: ['1'], check: 'exact', width: 2, hint: 'Full convolution length.' },
        { id: 'op', answers: ['*'], check: 'exact', width: 2, hint: 'Convolution becomes multiplication.' },
      ],
      tests: ['def test_match():', '    assert np.allclose(c, np.convolve(a, b))'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Medical imaging', title: 'MRI', text: 'The scanner samples the Fourier transform of the body; an inverse FFT makes the image.' },
        { field: 'Chemistry', title: 'FTIR and NMR', text: 'Spectrometers record time signals and transform them into spectra.' },
        { field: 'Audio', title: 'Reverb and EQ', text: 'Convolution with room impulse responses adds realistic echo; equalisers multiply spectra.' },
        { field: 'Astronomy', title: 'Radio interferometry', text: 'Telescope arrays sample the Fourier transform of the sky.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-box',
          title: 'Transform of a box',
          difficulty: 'easy',
          prompt: 'Write `box_transform(w, a)` returning 2 sin(aω)/ω for the box of half-width a (and 2a at ω = 0). w may be a NumPy array.',
          starter: 'import numpy as np\n\ndef box_transform(w, a):\n    return np.sin(a * np.asarray(w))\n',
          solution: 'import numpy as np\n\ndef box_transform(w, a):\n    w = np.asarray(w, float)\n    return 2 * a * np.sinc(a * w / np.pi)\n',
          tests: ['import numpy as np', 'def test_values():', '    assert abs(box_transform(0.0, 1.5) - 3) < 1e-12', '    assert abs(box_transform(np.pi, 1.0)) < 1e-12', '    assert abs(box_transform(1.0, 1.0) - 2 * np.sin(1)) < 1e-12'].join('\n'),
          hints: ['Handle ω = 0 separately, or use np.sinc.', 'np.sinc(x) = sin(πx)/(πx).', '2a·sinc(aω/π) = 2 sin(aω)/ω.'],
        },
        {
          id: 'pb-shift',
          title: 'Delay in the frequency domain',
          difficulty: 'easy',
          prompt: 'Write `delay_spectrum(F, w, t0)` returning the transform of the delayed signal, F·e^(−iωt₀), for arrays F (complex) and w.',
          starter: 'import numpy as np\n\ndef delay_spectrum(F, w, t0):\n    return F\n',
          solution: 'import numpy as np\n\ndef delay_spectrum(F, w, t0):\n    return np.asarray(F) * np.exp(-1j * np.asarray(w) * t0)\n',
          tests: ['import numpy as np', 'def test_magnitude():', '    w = np.linspace(-5, 5, 11)', '    F = np.exp(-w**2)', '    G = delay_spectrum(F, w, 2.0)', '    assert np.allclose(abs(G), abs(F)) and np.allclose(G[6], F[6] * np.exp(-2j))'].join('\n'),
          hints: ['Multiply by a phase factor.', 'e^(−iωt₀) has magnitude 1.', 'Use 1j for i.'],
        },
        {
          id: 'pb-lowpass',
          title: 'FFT low-pass filter',
          difficulty: 'medium',
          prompt: 'Write `lowpass(x, dt, fc)` removing all frequency content above fc hertz from a real signal sampled every dt seconds: rfft, zero the bins with frequency > fc (np.fft.rfftfreq), irfft back to the same length.',
          starter: 'import numpy as np\n\ndef lowpass(x, dt, fc):\n    return np.asarray(x, float)\n',
          solution: 'import numpy as np\n\ndef lowpass(x, dt, fc):\n    x = np.asarray(x, float)\n    X = np.fft.rfft(x)\n    f = np.fft.rfftfreq(len(x), dt)\n    X[f > fc] = 0\n    return np.fft.irfft(X, len(x))\n',
          tests: ['import numpy as np', 'def test_two_tones():', '    dt = 1 / 1000', '    t = np.arange(2000) * dt', '    x = np.sin(2 * np.pi * 5 * t) + np.sin(2 * np.pi * 120 * t)', '    y = lowpass(x, dt, 50)', '    assert np.allclose(y, np.sin(2 * np.pi * 5 * t), atol=1e-9)', 'def test_length_odd():', '    y = lowpass(np.ones(999), 0.01, 1)', '    assert len(y) == 999 and np.allclose(y, 1)'].join('\n'),
          hints: ['X = np.fft.rfft(x).', 'Frequencies of the bins: np.fft.rfftfreq(n, dt).', 'Zero those above fc; np.fft.irfft(X, n) with the original n.'],
        },
      ],
      outside: [
        { source: '3Blue1Brown (YouTube)', item: '“But what is the Fourier Transform? A visual introduction” and “But what is a convolution?”', why: 'Visual intuition for both ideas.' },
        { source: 'Stanford EE261 “The Fourier Transform and its Applications” (Brad Osgood, free lecture notes and videos)', item: 'Problem sets on transform pairs, convolution and the uncertainty principle', why: 'A full course with many exercises.' },
        { source: 'MIT OpenCourseWare 6.003 “Signals and Systems”', item: 'Problem sets on Fourier transforms and filtering', why: 'Engineering practice with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does the Fourier transform tell you about a signal, why are narrow signals wide in frequency, and what does the convolution theorem say? Use the words "spectrum", "convolution" and "filter".',
      quiz: [
        { id: 'qz-lti', prompt: 'A linear, time-invariant system is completely described by…', answer: { kind: 'mc', options: ['Its output at t = 0', 'Its impulse response (or frequency response)', 'Its maximum gain', 'Its input'], correct: 1 }, explain: 'Output = input convolved with the impulse response.' },
        { id: 'qz-fft', prompt: 'Convolving two signals of length n via FFT costs about…', answer: { kind: 'mc', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], correct: 1 }, explain: 'Three FFTs and a multiplication.' },
        { id: 'qz-gauss', prompt: 'Which signal has a transform of the same shape as itself?', answer: { kind: 'mc', options: ['A box', 'A Gaussian', 'A sawtooth', 'A step'], correct: 1 }, explain: 'Gaussian ↔ Gaussian.' },
      ],
    },
  ],
};

export default topic;
