/**
 * Complex numbers and Fourier analysis 5.2 — Complex exponentials and phasors.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { arrow } from '../../linalg';
import { type C, cabs, carg, cdiv } from '../../complex';

const R = String.raw;
const deg = (r: number) => (r * 180) / Math.PI;

// ------------------------------------------------------------------ animations

/** Phasor circle on the left (centre (−3, 0), radius A) and its vertical shadow traced as a wave on the right. */
function rotatingAnim(): AnimationDef {
  const A = 1.5, phi = Math.PI / 6;
  const cx = -3;
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (3 * Math.PI) / 2];
  const T0 = 0, x0 = 0, scale = 1.6; // wave starts at x = 0, ωt maps to x = ωt / scale
  return anim(
    'rotating-phasor',
    'A sinusoid is the shadow of a rotating arrow',
    angles.map((wt, i) => {
      const th = wt + phi;
      const tip: Pt = [cx + A * Math.cos(th), A * Math.sin(th)];
      const wave: Pt[] = range(T0, wt, Math.max(2, Math.round(wt * 20))).map((s) => [x0 + s / scale, A * Math.sin(s + phi)]);
      const items: SceneItem[] = [
        { kind: 'polyline', points: range(0, 2 * Math.PI, 97).map((t) => [cx + A * Math.cos(t), A * Math.sin(t)] as Pt), role: 'muted', width: 1, dash: true, closed: true },
        arrow([cx, 0], tip, 'q-a'),
        { kind: 'segment', a: tip, b: [x0 + wt / scale, A * Math.sin(th)], role: 'muted', dash: true },
        ...(wave.length > 1 ? [{ kind: 'polyline' as const, points: wave, role: 'error' as const, width: 3 }] : []),
        { kind: 'point', at: [x0 + wt / scale, A * Math.sin(th)], role: 'error', r: 5 },
        { kind: 'vline', x: 0, role: 'muted' },
      ];
      return frame(
        scene([-5, 4.5], [-2.2, 2.2], items, `A rotating arrow at angle ${fmt(deg(th), 3)} degrees and the wave traced so far.`, { size: [620, 300], axes: false }),
        i === 0
          ? 'An arrow of length A equals 1.5, starting at 30 degrees, will turn steadily anticlockwise at angular speed omega. Its height is traced on the right as time passes.'
          : i === 4
            ? 'Three quarters of a turn: the trace is a sine wave. A rotating arrow and an oscillation are the same thing seen two ways. Its length is the amplitude, its starting angle the phase.'
            : `omega t equals ${fmt(deg(wt), 3)} degrees: the arrow has turned that far and its shadow traces the wave.`,
        i === 0 ? { tex: R`A\cos(\omega t+\varphi)=\operatorname{Re}\big(Ae^{i\varphi}\,e^{i\omega t}\big)`, say: 'A cosine omega t plus phi is the real part of A e to the i phi times e to the i omega t' } : undefined,
      );
    }),
  );
}

function addAnim(): AnimationDef {
  const P1: C = [3, 0], P2: C = [0, 4];
  const S: C = [3, 4];
  const w = (p: C) => (t: number) => cabs(p) * Math.cos(t + carg(p));
  return anim(
    'adding-phasors',
    'Adding oscillations = adding arrows',
    [
      frame(scene([-1, 6], [-1, 5], [arrow([0, 0], [3, 0], 'q-x'), arrow([0, 0], [0, 4], 'q-a'), { kind: 'label', at: [1.5, -0.4], text: '3∠0°', role: 'q-x', size: 14 }, { kind: 'label', at: [-0.6, 2], text: '4∠90°', role: 'q-a', size: 14 }], 'Two phasor arrows at right angles, lengths 3 and 4.', { size: [420, 360], xLabel: 'Re', yLabel: 'Im' }), 'Two oscillations with the same frequency: 3 cosine omega t and 4 cosine of omega t plus 90 degrees. Their phasors are 3 and 4 i.'),
      frame(scene([-1, 6], [-1, 5], [arrow([0, 0], [3, 0], 'q-x', 2), arrow([3, 0], [3, 4], 'q-a', 2), arrow([0, 0], [3, 4], 'error'), { kind: 'label', at: [0.7, 2.7], text: '5∠53.1°', role: 'error', size: 14 }], 'The two arrows placed tip to tail with the resultant arrow of length 5.', { size: [420, 360], xLabel: 'Re', yLabel: 'Im' }), `Add the arrows tip to tail: 3 plus 4 i, length 5 at ${fmt(deg(carg(S)), 3)} degrees. Since both rotate together, the sum is one oscillation: 5 cosine of omega t plus 53.1 degrees.`, { tex: R`3+4i=5e^{i\,0.927}`, say: '3 plus 4 i equals 5 e to the i 0.927' }),
      frame(scene([0, 4 * Math.PI], [-5.5, 5.5], [{ kind: 'fn', f: w(P1), role: 'q-x', width: 1.5, dash: true }, { kind: 'fn', f: w(P2), role: 'q-a', width: 1.5, dash: true }, { kind: 'fn', f: w(S), role: 'error', width: 3 }], 'Two dashed waves and their sum, a larger wave.', { xLabel: 'ωt', yLabel: 'value' }), 'Check in time: the dashed waves add point by point to the red one, amplitude 5, not 7, because their peaks happen at different times. Phasors do this addition with no trigonometry.'),
    ],
  );
}

function rcAnim(): AnimationDef {
  const H = (w: number): C => cdiv([1, 0], [1, w]); // RC = 1
  const ws = [0.3, 1, 4];
  return anim(
    'rc-filter',
    'An RC low-pass filter',
    ws.map((w, i) => {
      const h = H(w);
      const g = cabs(h), ph = carg(h);
      const T = (2 * Math.PI) / w;
      return frame(
        scene([0, 2 * T], [-1.2, 1.2], [{ kind: 'fn', f: (t) => Math.cos(w * t), role: 'q-x', width: 2, samples: 500 }, { kind: 'fn', f: (t) => g * Math.cos(w * t + ph), role: 'error', width: 3, samples: 500 }], `Input and output waves at omega times RC equal to ${w}.`, { xLabel: 't (units of RC)', yLabel: 'voltage' }),
        i === 0
          ? `A resistor and capacitor, input voltage cosine omega t (blue), output across the capacitor (red). Slow input, omega RC equals 0.3: the output follows, gain ${fmt(g, 3)}, lag ${fmt(-deg(ph), 3)} degrees.`
          : i === 2
            ? `Fast input, omega RC equals 4: gain ${fmt(g, 3)} and lag ${fmt(-deg(ph), 3)} degrees. High frequencies are blocked: a low-pass filter. With phasors this took one division instead of solving an ODE.`
            : `At omega RC equals 1, the cutoff: gain 1 over root 2, about ${fmt(g, 3)}, and a 45 degree lag.`,
        i === 0 ? { tex: R`H(\omega)=\frac{V_{\text{out}}}{V_{\text{in}}}=\frac{1}{1+i\omega RC}`, say: 'H of omega, output over input, equals 1 over 1 plus i omega R C' } : undefined,
      );
    }),
  );
}

function beatsReveal(): AnimationDef {
  const f1 = 440, f2 = 442;
  const sig = (t: number) => Math.cos(2 * Math.PI * f1 * t) + Math.cos(2 * Math.PI * f2 * t);
  const env = (t: number) => 2 * Math.abs(Math.cos(Math.PI * (f2 - f1) * t));
  return anim(
    'beats',
    'Beats',
    [
      frame(scene([0, 0.02], [-2.2, 2.2], [{ kind: 'fn', f: sig, role: 'q-x', width: 1.5, samples: 800 }], 'A fast wave over 20 milliseconds with nearly constant amplitude 2.', { xLabel: 't (s)', yLabel: 'pressure' }), 'Two tones, 440 and 442 hertz, added. Over 20 milliseconds they are almost in step: the sum looks like one 441 hertz tone of amplitude 2.'),
      frame(scene([0, 1.5], [-2.2, 2.2], [{ kind: 'fn', f: sig, role: 'q-x', width: 0.6, samples: 4000 }, { kind: 'fn', f: env, role: 'error', width: 2.5, samples: 800 }, { kind: 'fn', f: (t) => -env(t), role: 'error', width: 2.5, samples: 800 }], 'Over 1.5 seconds the loudness pulses: the envelope swells and vanishes.', { xLabel: 't (s)', yLabel: 'pressure' }), 'Over 1.5 seconds: the loudness swells and fades twice a second. The two phasors rotate at slightly different speeds, so they line up and cancel in turn, 442 minus 440 times per second. Musicians tune by listening for these beats to slow down and stop.', { tex: R`\cos a+\cos b=2\cos\tfrac{a-b}2\cos\tfrac{a+b}2`, say: 'cosine a plus cosine b equals 2 cosine of a minus b over 2 times cosine of a plus b over 2' }),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const rlcLab: SandboxDef = {
  id: 'rlc-lab',
  title: 'A driven RLC circuit',
  intro: R`A resistor R, inductor L and capacitor C in series, driven by a voltage {{\cos\omega t|cosine omega t}} (amplitude 1 V). The impedance is {{Z=R+i\omega L+\frac{1}{i\omega C}|Z equals R plus i omega L plus 1 over i omega C}} and the current phasor is {{I=V/Z|I equals V over Z}}. The curve is the current amplitude for every ω; the dot is your ω.`,
  sliders: [
    { id: 'R', label: 'R (Ω)', min: 1, max: 100, step: 1, init: 10, role: 'q-x' },
    { id: 'L', label: 'L (mH)', min: 10, max: 500, step: 5, init: 100, role: 'q-a' },
    { id: 'C', label: 'C (μF)', min: 1, max: 100, step: 1, init: 10, role: 'q-t' },
    { id: 'w', label: 'ω (rad/s)', min: 100, max: 3000, step: 10, init: 800, role: 'error' },
  ],
  render: (s) => {
    const R0 = s.values.R, L = s.values.L / 1000, Cc = s.values.C * 1e-6, w = s.values.w;
    const Z = (ww: number): C => [R0, ww * L - 1 / (ww * Cc)];
    const I = (ww: number) => 1 / cabs(Z(ww));
    const w0 = 1 / Math.sqrt(L * Cc);
    const z = Z(w);
    const curve: Pt[] = range(100, 3000, 400).map((ww) => [ww, I(ww)]);
    const ymax = Math.max(...curve.map((p) => p[1]), I(w)) * 1.15;
    const items: SceneItem[] = [{ kind: 'polyline', points: curve, role: 'q-x', width: 2.5 }, ...(w0 >= 100 && w0 <= 3000 ? [{ kind: 'vline' as const, x: w0, role: 'muted' as const, dash: true, label: 'ω₀' }] : []), { kind: 'point', at: [w, I(w)], role: 'error', r: 6 }];
    const readouts: Readout[] = [
      { label: '|Z| (Ω)', value: fmt(cabs(z), 4), role: 'muted' },
      { label: 'current amplitude (A)', value: fmt(I(w), 3), role: 'error' },
      { label: 'phase of current vs voltage', value: `${fmt(-deg(carg(z)), 3)}°`, role: 'q-a' },
      { label: 'resonance ω₀ = 1/√(LC)', value: fmt(w0, 4), role: 'done' },
    ];
    return { scene: scene([100, 3000], [0, ymax], items, 'Current amplitude against driving frequency with a resonance peak.', { xLabel: 'ω (rad/s)', yLabel: 'current (A)' }), readouts };
  },
  tryThis: [
    'Move ω to the resonance ω₀: the inductor and capacitor cancel, Z = R, and current and voltage are in phase.',
    'Lower R: the peak becomes taller and narrower (a radio tuning to one station).',
    'Below resonance the current leads the voltage (capacitive); above, it lags (inductive).',
    'Change L or C and watch ω₀ = 1/√(LC) move.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = scene([0, 4 * Math.PI], [-1.6, 1.6], [{ kind: 'fn', f: (t) => Math.cos(t), role: 'q-x', width: 2.5 }, { kind: 'fn', f: (t) => 0.7 * Math.cos(t - 0.8), role: 'error', width: 2.5 }], 'Two waves of the same frequency with different heights and a time shift.', { xLabel: 'ωt', yLabel: 'signal' });

const topic: Topic = {
  id: 'fo-phasors',
  course: 'fourier',
  number: '5.2',
  title: 'Complex exponentials and phasors',
  blurb: 'Oscillations as rotating arrows; AC circuits.',
  icon: '⟳',
  prereqs: ['fo-complex'],
  glossary: [
    { id: 'sinusoid', term: 'Sinusoid', def: 'A signal {{A\\cos(\\omega t+\\varphi)|A cosine omega t plus phi}}: amplitude A, angular frequency ω, phase φ.' },
    { id: 'angular-frequency', term: 'Angular frequency ω', def: 'Radians per second: {{\\omega=2\\pi f|omega equals 2 pi f}}, where f is the frequency in hertz (cycles per second).' },
    { id: 'phase-shift', term: 'Phase shift', def: 'The angle φ by which a sinusoid leads (φ > 0) or lags (φ < 0) a reference cosine; a time shift of φ/ω.' },
    { id: 'phasor', term: 'Phasor', def: 'The complex number {{Ae^{i\\varphi}|A e to the i phi}} that stores the amplitude and phase of a sinusoid at a known frequency. The signal is {{\\operatorname{Re}(Ae^{i\\varphi}e^{i\\omega t})|the real part of the phasor times e to the i omega t}}.' },
    { id: 'impedance', term: 'Impedance', def: 'The complex ratio of voltage to current phasors: R for a resistor, {{i\\omega L|i omega L}} for an inductor, {{1/(i\\omega C)|1 over i omega C}} for a capacitor. Combines like resistance.' },
    { id: 'frequency-response', term: 'Frequency response', def: 'For a linear system, the complex factor {{H(\\omega)|H of omega}} multiplying an input phasor: |H| is the gain, arg H the phase shift.' },
    { id: 'low-pass-filter', term: 'Low-pass filter', def: 'A system that passes slow oscillations and attenuates fast ones, such as an RC circuit with {{H=1/(1+i\\omega RC)|H equals 1 over 1 plus i omega R C}}.' },
    { id: 'cutoff-frequency', term: 'Cutoff frequency', def: 'Where the gain of a filter falls to {{1/\\sqrt2|1 over root 2}} (−3 dB); for an RC filter {{\\omega_c=1/(RC)|omega c equals 1 over R C}}.' },
    { id: 'beats', term: 'Beats', def: 'The slow swelling and fading of loudness when two tones of nearly equal frequency are added; the beat frequency is the difference {{\\lvert f_1-f_2\\rvert|the absolute difference of the frequencies}}.' },
  ],
  formulas: [
    { name: 'Sinusoid as a phasor', tex: R`A\cos(\omega t+\varphi)=\operatorname{Re}\big(\hat A\,e^{i\omega t}\big),\quad\hat A=Ae^{i\varphi}`, say: 'A cosine omega t plus phi equals the real part of A hat e to the i omega t, with A hat equal to A e to the i phi' },
    { name: 'Derivative', tex: R`\frac{d}{dt}e^{i\omega t}=i\omega\,e^{i\omega t}`, say: 'the derivative of e to the i omega t is i omega e to the i omega t' },
    { name: 'Impedances', tex: R`Z_R=R,\quad Z_L=i\omega L,\quad Z_C=\frac{1}{i\omega C}`, say: 'Z R equals R, Z L equals i omega L, Z C equals 1 over i omega C' },
    { name: 'RC low-pass', tex: R`H(\omega)=\frac{1}{1+i\omega RC},\quad\lvert H\rvert=\frac{1}{\sqrt{1+(\omega RC)^2}}`, say: 'H equals 1 over 1 plus i omega R C; its magnitude is 1 over root of 1 plus omega R C squared' },
    { name: 'Resonance', tex: R`\omega_0=\frac1{\sqrt{LC}}`, say: 'omega 0 equals 1 over root L C' },
    { name: 'a cos + b sin', tex: R`a\cos\omega t+b\sin\omega t=\sqrt{a^2+b^2}\cos(\omega t-\delta),\ \tan\delta=\tfrac ba`, say: 'a cosine plus b sine equals root a squared plus b squared times cosine of omega t minus delta, with tan delta equal to b over a' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Mains electricity, sound, radio, vibrating bridges: steady oscillations at one frequency. Every circuit element shifts and scales them. Is there a way to analyse them without solving differential equations every time?',
      scene: hookScene,
      teaser: R`Yes. A sinusoid at a known frequency is fully described by two numbers, its amplitude and phase: one complex number, the phasor. Then differentiation becomes multiplication by {{i\omega|i omega}}, circuits become complex algebra, and adding waves becomes adding arrows. The red wave here is the blue one scaled by 0.7 and delayed: one complex factor.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: rotating arrows',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This uses Euler’s formula (5.1) and the forced oscillator (3.3). It sets up Fourier series (5.3): any periodic signal is a sum of phasors at different frequencies. Electrical circuits and wave physics (Course 7) use it constantly.' },
          ],
        },
        {
          id: 'sinusoid',
          title: 'Sinusoids',
          blocks: [
            { type: 'p', text: R`A [[sinusoid]] {{A\cos(\omega t+\varphi)|A cosine omega t plus phi}} has amplitude A, [[angular-frequency|angular frequency]] {{\omega=2\pi f|omega equals 2 pi f}}, and [[phase-shift|phase]] φ. Shifting the phase slides the wave in time: positive φ means it peaks earlier (leads).` },
          ],
        },
        {
          id: 'phasor',
          title: 'The rotating arrow',
          blocks: [
            { type: 'p', text: R`{{Ae^{i(\omega t+\varphi)}|A e to the i omega t plus phi}} is an arrow of length A rotating at angular speed ω, starting at angle φ. Its real part is {{A\cos(\omega t+\varphi)|A cosine omega t plus phi}}: the sinusoid is the shadow of the arrow. Factor out the rotation: {{\operatorname{Re}(\hat Ae^{i\omega t})|the real part of A hat e to the i omega t}} with the [[phasor]] {{\hat A=Ae^{i\varphi}|A hat equals A e to the i phi}}.` },
            { type: 'p', text: 'When everything oscillates at the same ω, the factor e^(iωt) is common to all quantities and can be dropped. Each sinusoid becomes a fixed complex number.' },
          ],
        },
        {
          id: 'adding',
          title: 'Adding and differentiating',
          blocks: [
            { type: 'p', text: R`Sums of same-frequency sinusoids are sinusoids: add the phasors as vectors. That gives {{a\cos\omega t+b\sin\omega t=\sqrt{a^2+b^2}\cos(\omega t-\delta)|a cos plus b sin equals root a squared plus b squared times cosine of omega t minus delta}} in one line.` },
            { type: 'p', text: R`Since {{\frac{d}{dt}e^{i\omega t}=i\omega e^{i\omega t}|the derivative of e to the i omega t is i omega e to the i omega t}}, differentiating multiplies a phasor by {{i\omega|i omega}}: scale by ω and rotate 90° ahead. Integrating divides by {{i\omega|i omega}}. Linear ODEs with sinusoidal forcing become algebra.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a sinusoid as the shadow of a rotating arrow, adding two oscillations by adding arrows, and an RC filter at different frequencies.', anims: [rotatingAnim(), addAnim(), rcAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-amp', prompt: 'The phasor 3 + 4i stands for a sinusoid with amplitude…', answer: { kind: 'mc', options: ['3', '4', '5', '7'], correct: 2 }, explain: '|3 + 4i| = 5.' },
        { id: 'rc-deriv', prompt: 'Differentiating a sinusoid of angular frequency ω multiplies its phasor by…', answer: { kind: 'mc', options: ['ω', 'iω', '1/(iω)', '−ω²'], correct: 1 }, explain: 'd/dt e^(iωt) = iω e^(iωt).' },
        { id: 'rc-sum', prompt: 'Two sinusoids of the same frequency with amplitudes 3 and 4 add to amplitude…', answer: { kind: 'mc', options: ['Always 7', 'Always 5', 'Between 1 and 7, depending on the phases', 'Always 1'], correct: 2 }, explain: 'Add the arrows: in phase 7, opposite 1, at right angles 5.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: circuits and frequency response',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'impedance',
          title: 'Impedance',
          blocks: [
            { type: 'p', text: R`For phasors, each circuit element is a complex [[impedance]] Z with {{V=ZI|V equals Z I}}: a resistor R; an inductor ({{V=L\,dI/dt|V equals L d I d t}}) {{i\omega L|i omega L}}; a capacitor ({{I=C\,dV/dt|I equals C d V d t}}) {{1/(i\omega C)|1 over i omega C}}. Series impedances add; parallel ones combine like resistors in parallel. Ohm’s law with complex numbers solves AC circuits.` },
          ],
        },
        {
          id: 'response',
          title: 'Frequency response and filters',
          blocks: [
            { type: 'p', text: R`A linear system multiplies an input phasor by its [[frequency-response|frequency response]] {{H(\omega)|H of omega}}: the output has gain |H| and phase shift arg H. For an RC voltage divider, {{H=\frac{1/(i\omega C)}{R+1/(i\omega C)}=\frac{1}{1+i\omega RC}|H equals 1 over 1 plus i omega R C}}: a [[low-pass-filter|low-pass filter]] with [[cutoff-frequency|cutoff]] {{\omega_c=1/(RC)|omega c equals 1 over R C}}.` },
            { type: 'p', text: 'Engineers plot |H| and arg H against frequency on log axes (a Bode plot). Loudspeaker crossovers, anti-aliasing filters (5.5) and audio equalisers are designed this way.' },
          ],
        },
        {
          id: 'resonance',
          title: 'Resonance',
          blocks: [
            { type: 'p', text: R`In a series RLC circuit {{Z=R+i(\omega L-\tfrac{1}{\omega C})|Z equals R plus i times omega L minus 1 over omega C}}. At {{\omega_0=1/\sqrt{LC}|omega 0 equals 1 over root L C}} the inductor and capacitor cancel, Z = R, and the current peaks: [[resonance]], the circuit version of the driven oscillator in 3.3. Radios select a station this way.` },
          ],
        },
        {
          id: 'damped',
          title: 'Growing and decaying oscillations',
          blocks: [
            { type: 'p', text: R`A complex frequency {{s=-\alpha+i\omega|s equals minus alpha plus i omega}} gives {{e^{st}=e^{-\alpha t}e^{i\omega t}|e to the s t equals e to the minus alpha t times e to the i omega t}}: a spiralling arrow, a damped oscillation. Eigenvalues of linear systems (2.7, 3.4) are exactly such s: the real part sets growth or decay, the imaginary part the frequency.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: rlcLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Two tuning forks ring together, one at 440 Hz and one at 442 Hz. What do you hear?',
      answer: { kind: 'mc', options: ['A steady 441 Hz tone', 'A tone whose loudness pulses twice per second', 'Two separate notes', 'Silence: they cancel'], correct: 1 },
      reveal: beatsReveal(),
      explain: R`The two phasors rotate at slightly different speeds, so they drift in and out of alignment: in step (loud), opposite (quiet), twice per second. The sum is a 441 Hz tone whose amplitude varies as {{2\lvert\cos(\pi\cdot2\,t)\rvert|2 times the absolute cosine of 2 pi t}}: beats at the difference frequency.`,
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
          title: 'Complex algebra instead of ODEs',
          blocks: [
            { type: 'p', text: 'For linear circuits and structures under steady sinusoidal forcing, compute complex impedances or a complex linear system A(ω)x = b at each frequency of interest (a frequency sweep). This is far cheaper than time-stepping ODEs until transients die out.' },
            { type: 'p', text: 'Large networks give sparse complex linear systems (2.10): circuit simulators (SPICE’s AC analysis) and acoustic or electromagnetic solvers in the frequency domain all work this way.' },
            { type: 'p', text: 'To measure a phasor from data, fit a cos ωt + b sin ωt by least squares (4.8): amplitude √(a² + b²), phase −atan2(b, a). Lock-in amplifiers do this in hardware.' },
            { type: 'note', kind: 'compsci', text: 'Phasors assume one frequency and a linear system. Nonlinear elements (diodes, saturating amplifiers) generate new frequencies and need time-domain simulation or harmonic balance.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nR, L, C = 10.0, 0.1, 10e-6\nw = np.logspace(2, 4, 400)                    # 100 to 10 000 rad/s\nZ = R + 1j * w * L + 1 / (1j * w * C)\nI = 1.0 / Z                                    # current phasor for a 1 V drive\nw0 = 1 / np.sqrt(L * C)\nprint(w0, w[np.argmax(abs(I))])                # 1000 and the peak near it\nprint(abs(I).max(), np.degrees(np.angle(I[0])))   # 0.1 A at resonance; current leads at low w\n\n# adding phasors: 3 cos(wt) + 4 sin(wt) = 3 cos(wt) + 4 cos(wt - 90 deg)\nP = 3 + 4 * np.exp(-1j * np.pi / 2)\nprint(abs(P), np.degrees(np.angle(P)))         # 5.0 and -53.13", say: 'A series RLC circuit with R 10 ohms, L 0.1 henry and C 10 microfarads: compute the complex impedance over a sweep of frequencies, the current phasor as 1 over Z, and find the peak near the resonance 1000 radians per second, where the current is 0.1 amps. At low frequency the current leads. Then 3 cosine plus 4 sine as phasors: amplitude 5 and phase minus 53.13 degrees.' },
            { type: 'note', kind: 'python', text: 'NumPy broadcasts complex arithmetic over whole frequency arrays; np.abs and np.angle give gain and phase. scipy.signal.freqs computes responses of standard filters.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Adding phasors of different frequencies (they do not rotate together).',
                'Mixing f (Hz) and ω (rad/s): ω = 2πf.',
                'Forgetting the capacitor’s impedance is 1/(iωC) = −i/(ωC), not iωC.',
                'Reading a phase in degrees when the code gives radians.',
                'Forgetting that phasors describe steady state only, not the start-up transient.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Power grids are analysed with phasors (power-flow equations), and phasor measurement units synchronise across continents.' },
            { type: 'p', text: 'Structural engineers compute frequency responses of buildings to find resonances that wind or earthquakes could excite.' },
            { type: 'p', text: 'MRI and radar demodulate signals into phasors (in-phase and quadrature components).' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A cos(ωt + φ) = Re(Ae^(iφ) e^(iωt)): a rotating arrow; the phasor Ae^(iφ) stores amplitude and phase.',
                'Same-frequency sinusoids add like arrows; d/dt multiplies a phasor by iω.',
                'Impedances R, iωL, 1/(iωC) turn AC circuits into complex Ohm’s law.',
                'Frequency response H(ω): gain |H|, phase arg H; RC is a low-pass filter with cutoff 1/(RC); RLC resonates at 1/√(LC).',
                'Different frequencies beat at their difference.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`An RC low-pass filter has {{R=1\ \text{k}\Omega|R equals 1 kilo-ohm}} and {{C=1\ \mu\text{F}|C equals 1 microfarad}}. The input is {{2\cos(2000t)|2 cosine 2000 t}} volts. Find the output.`,
      lines: [
        { tex: R`\omega RC=2000\cdot10^3\cdot10^{-6}=2`, say: 'omega R C equals 2000 times 1000 times 10 to the minus 6, which is 2', why: 'Twice the cutoff frequency 1000 rad/s.' },
        { tex: R`H=\frac{1}{1+2i}=\frac{1-2i}{5}`, say: 'H equals 1 over 1 plus 2 i, which is 1 minus 2 i over 5', why: 'Multiply by the conjugate.' },
        { tex: R`\lvert H\rvert=\tfrac1{\sqrt5}\approx0.447,\quad\arg H=-\arctan2\approx-63.4^\circ`, say: 'the gain is 1 over root 5, about 0.447, and the phase is minus arctan 2, about minus 63.4 degrees', why: 'Gain and lag.' },
        { tex: R`v_{\text{out}}=0.894\cos(2000t-1.107)`, say: 'v out equals 0.894 cosine of 2000 t minus 1.107', why: 'Multiply the input phasor 2 by H.' },
      ],
      takeaway: 'Write the input as a phasor, multiply by H(ω), and read off amplitude and phase.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-amp',
          prompt: R`What is the amplitude of {{3\cos\omega t+4\sin\omega t|3 cosine omega t plus 4 sine omega t}}?`,
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['Phasors 3 and −4i (sin is cos shifted back 90°).', 'Add: 3 − 4i.', '|3 − 4i|.'],
          solution: [{ tex: R`\sqrt{3^2+4^2}=5`, say: 'root of 9 plus 16 is 5', why: 'Peaks at different times, so less than 7.' }],
          solutionFinal: '5',
          truth: 'Abs(3 - 4*I)',
        },
        {
          id: 'yt-z',
          prompt: R`A resistor of 3 Ω in series with an inductor whose reactance {{\omega L|omega L}} is 4 Ω. What is |Z| in ohms?`,
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['Z = 3 + 4i.', 'Modulus.', '5.'],
          solution: [{ tex: R`\lvert3+4i\rvert=5`, say: 'the modulus of 3 plus 4 i is 5', why: 'Current lags the voltage by 53°.' }],
          solutionFinal: '5',
          truth: 'Abs(3 + 4*I)',
        },
        {
          id: 'yt-cutoff',
          prompt: R`An RC filter has {{R=1000|R equals 1000}} Ω and {{C=10^{-6}|C equals 10 to the minus 6}} F. What is the cutoff angular frequency in rad/s?`,
          answer: { kind: 'numeric', value: 1000, relTol: 1e-9 },
          hints: ['ω_c = 1/(RC).', 'RC = 10⁻³ s.', '1000.'],
          solution: [{ tex: R`\omega_c=\frac{1}{10^{-3}}=1000`, say: 'omega c equals 1 over 10 to the minus 3, which is 1000', why: 'About 159 Hz.' }],
          solutionFinal: '1000',
          truth: '1/(1000*Rational(1, 10**6))',
        },
        {
          id: 'yt-beat',
          prompt: 'Two notes at 440 Hz and 444 Hz sound together. How many beats per second do you hear?',
          answer: { kind: 'numeric', value: 4, absTol: 1e-9 },
          hints: ['Beat frequency = |f₁ − f₂|.', '444 − 440.', '4.'],
          solution: [{ tex: R`444-440=4\ \text{Hz}`, say: '444 minus 440 is 4 hertz', why: 'Tune until the beats stop.' }],
          solutionFinal: '4',
          truth: '444 - 440',
        },
        {
          id: 'yt-res',
          prompt: R`A series RLC circuit has {{L=0.1|L equals 0.1}} H and {{C=10^{-5}|C equals 10 to the minus 5}} F. What is its resonant angular frequency?`,
          answer: { kind: 'numeric', value: 1000, relTol: 1e-9 },
          hints: ['ω₀ = 1/√(LC).', 'LC = 10⁻⁶.', '1/10⁻³.'],
          solution: [{ tex: R`\omega_0=\frac{1}{\sqrt{10^{-6}}}=1000`, say: 'omega 0 equals 1 over root 10 to the minus 6, which is 1000', why: 'Where ωL = 1/(ωC).' }],
          solutionFinal: '1000',
          truth: '1/sqrt(Rational(1,10)*Rational(1, 10**5))',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-phasorsum',
        title: 'Adding sinusoids',
        prompt: 'Write `add_sinusoids(amps, phases)` returning (A, phi) such that Σ aₖcos(ωt + φₖ) = A cos(ωt + phi), with phi in (−π, π].',
        starter: 'import numpy as np\n\ndef add_sinusoids(amps, phases):\n    return sum(amps), 0.0\n',
        solution: 'import numpy as np\n\ndef add_sinusoids(amps, phases):\n    P = np.sum(np.asarray(amps) * np.exp(1j * np.asarray(phases)))\n    return float(abs(P)), float(np.angle(P))\n',
        tests: [
          'import numpy as np',
          'def test_right_angle():',
          '    A, phi = add_sinusoids([3, 4], [0, np.pi / 2])',
          '    assert abs(A - 5) < 1e-12 and abs(phi - np.arctan2(4, 3)) < 1e-12',
          'def test_time():',
          '    amps, ph = [1.0, 2.0, 0.5], [0.3, -1.2, 2.5]',
          '    A, phi = add_sinusoids(amps, ph)',
          '    t = np.linspace(0, 10, 200)',
          '    lhs = sum(a * np.cos(2 * t + p) for a, p in zip(amps, ph))',
          '    assert np.allclose(lhs, A * np.cos(2 * t + phi))',
        ].join('\n'),
        hints: ['Each term is the phasor aₖe^(iφₖ).', 'Add them as complex numbers.', 'abs and np.angle of the sum.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to compute the gain and phase of an RC low-pass filter over a range of frequencies.',
      template: "import numpy as np\nR, C = 1e3, 1e-6\nw = np.logspace(1, 5, 300)\nH = 1 / (1 + ⟦a⟧ * w * R * C)\ngain = np.⟦b⟧(H)\nphase = np.angle(H)\n",
      blanks: [
        { id: 'a', answers: ['1j', '1J'], check: 'exact', width: 3, hint: 'The capacitor gives an imaginary term.' },
        { id: 'b', answers: ['abs'], check: 'exact', width: 4, hint: 'Gain is the modulus.' },
      ],
      tests: ['def test_cutoff():', '    k = np.argmin(abs(w - 1000))', '    assert abs(gain[k] - 1 / np.sqrt(2)) < 0.02', '    assert abs(phase[k] + np.pi / 4) < 0.02', '    assert gain[0] > 0.99 and gain[-1] < 0.02'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Power engineering', title: 'AC grids', text: 'Voltages and currents across a grid are phasors; power flow is complex algebra.' },
        { field: 'Audio', title: 'Filters and equalisers', text: 'Crossovers and tone controls are designed from H(ω).' },
        { field: 'Radio', title: 'Tuning circuits', text: 'An LC resonance picks one station out of many.' },
        { field: 'Structures', title: 'Vibration analysis', text: 'Frequency responses reveal resonances to avoid under wind or traffic.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-zseries',
          title: 'Series impedance',
          difficulty: 'easy',
          prompt: 'Write `z_series(R, L, C, w)` returning the complex impedance of R, L and C in series at angular frequency w.',
          starter: 'def z_series(R, L, C, w):\n    return R + L + C\n',
          solution: 'def z_series(R, L, C, w):\n    return R + 1j * w * L + 1 / (1j * w * C)\n',
          tests: ['def test_resonance():', '    z = z_series(10, 0.1, 1e-5, 1000)', '    assert abs(z - 10) < 1e-9', 'def test_low():', '    z = z_series(10, 0.1, 1e-5, 100)', '    assert z.imag < 0'].join('\n'),
          hints: ['Series impedances add.', 'Inductor iωL.', 'Capacitor 1/(iωC).'],
        },
        {
          id: 'pb-gain',
          title: 'RC gain in decibels',
          difficulty: 'easy',
          prompt: 'Write `rc_gain_db(w, R, C)` returning 20·log10|H| for the RC low-pass filter H = 1/(1 + iωRC).',
          starter: 'import math\n\ndef rc_gain_db(w, R, C):\n    return 0.0\n',
          solution: 'import math\n\ndef rc_gain_db(w, R, C):\n    return 20 * math.log10(1 / math.sqrt(1 + (w * R * C) ** 2))\n',
          tests: ['def test_cutoff():', '    assert abs(rc_gain_db(1000, 1e3, 1e-6) + 3.0103) < 1e-3', 'def test_decade():', '    assert abs(rc_gain_db(1e5, 1e3, 1e-6) + 40) < 0.01'].join('\n'),
          hints: ['|H| = 1/√(1 + (ωRC)²).', 'Decibels: 20 log₁₀ of the gain.', '−3 dB at the cutoff.'],
        },
        {
          id: 'pb-fit',
          title: 'Measure a phasor from data',
          difficulty: 'medium',
          prompt: 'Write `fit_phasor(t, y, w)` fitting y ≈ a cos(wt) + b sin(wt) by least squares and returning (amplitude, phase) with y ≈ A cos(wt + phase).',
          starter: 'import numpy as np\n\ndef fit_phasor(t, y, w):\n    return float(np.max(np.abs(y))), 0.0\n',
          solution: 'import numpy as np\n\ndef fit_phasor(t, y, w):\n    t, y = np.asarray(t, float), np.asarray(y, float)\n    X = np.column_stack([np.cos(w * t), np.sin(w * t)])\n    (a, b), *_ = np.linalg.lstsq(X, y, rcond=None)\n    return float(np.hypot(a, b)), float(np.arctan2(-b, a))\n',
          tests: [
            'import numpy as np',
            'def test_noisy():',
            '    rng = np.random.default_rng(0)',
            '    t = np.linspace(0, 5, 500)',
            '    y = 2.5 * np.cos(3 * t + 0.7) + rng.normal(0, 0.3, t.size)',
            '    A, ph = fit_phasor(t, y, 3)',
            '    assert abs(A - 2.5) < 0.05 and abs(ph - 0.7) < 0.03',
            'def test_offset_phase():',
            '    t = np.linspace(0, 2, 100)',
            '    A, ph = fit_phasor(t, np.sin(5 * t), 5)',
            '    assert abs(A - 1) < 1e-9 and abs(ph + np.pi / 2) < 1e-9',
          ].join('\n'),
          hints: ['Design matrix columns cos(wt), sin(wt).', 'A cos(wt + φ) = A cos φ cos wt − A sin φ sin wt, so a = A cos φ, b = −A sin φ.', 'A = hypot(a, b), φ = atan2(−b, a).'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Electrical engineering → “Circuit analysis”: AC analysis (sinusoids, impedance, phasors)', why: 'Worked examples of complex circuit analysis.' },
        { source: 'MIT OpenCourseWare 6.002 “Circuits and Electronics”', item: 'Problem sets on sinusoidal steady state and impedance', why: 'Practice on filters and resonance with solutions.' },
        { source: 'All About Circuits (free textbook)', item: 'Volume II “AC”: chapters on complex numbers, reactance and impedance, resonance', why: 'Many practice circuits.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a phasor, why does it turn calculus into algebra, and how do impedances describe resistors, inductors and capacitors? Use the words "amplitude", "phase" and "impedance".',
      quiz: [
        { id: 'qz-lead', prompt: 'In a pure capacitor the current…', answer: { kind: 'mc', options: ['Leads the voltage by 90°', 'Lags by 90°', 'Is in phase', 'Is zero'], correct: 0 }, explain: 'I = iωC V: multiplied by i, a 90° lead.' },
        { id: 'qz-rc', prompt: 'At ten times the cutoff, an RC low-pass filter’s gain is about…', answer: { kind: 'mc', options: ['1', '1/√2', '0.1', '0.01'], correct: 2 }, explain: '1/√(1 + 100) ≈ 0.0995.' },
        { id: 'qz-damp', prompt: 'The complex frequency s = −2 + 5i describes…', answer: { kind: 'mc', options: ['Growing oscillation', 'Decaying oscillation at 5 rad/s', 'Pure decay', 'A constant'], correct: 1 }, explain: 'e^(st) = e^(−2t)e^(5it).' },
      ],
    },
  ],
};

export default topic;
