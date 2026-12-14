/**
 * Practice skills for Course 5: Complex numbers & Fourier.
 */
import { choice, numeric } from '../build';
import { frac, m, wl } from '../fmt';
import type { Skill } from '../types';

const R = String.raw;
const cx = (a: number, b: number) => (b === 0 ? `${a}` : a === 0 ? `${b === 1 ? '' : b === -1 ? '-' : b}i` : `${a}${b < 0 ? '-' : '+'}${Math.abs(b) === 1 ? '' : Math.abs(b)}i`);

export const fourierSkills: Skill[] = [
  // ------------------------------------------------------------------ complex
  {
    id: 'fo-complex.multiply',
    topic: 'fo-complex',
    name: 'Multiplying complex numbers',
    gen: (r) => {
      const a = r.int(-5, 5), b = r.nz(-5, 5), c = r.int(-5, 5), d = r.nz(-5, 5);
      const re = a * c - b * d, im = a * d + b * c;
      const ask = r.pick(['re', 'im'] as const);
      return numeric({
        prompt: `What is the ${ask === 're' ? 'real' : 'imaginary'} part of ${m(`(${cx(a, b)})(${cx(c, d)})`)}?`,
        value: ask === 're' ? re : im,
        truth: `${ask}((${a} + (${b})*I)*(${c} + (${d})*I))`,
        hint: R`Expand and use {{i^{2}=-1|i squared equals minus 1}}.`,
        solution: [wl(`${a * c}+${a * d}i+${b * c}i+${b * d}i^{2}`, 'Expand.'), wl(`=${cx(re, im)}`, 'i² = −1.')],
        mistakes: ask === 're' ? [{ value: a * c + b * d, say: 'i·i = −1, so the bd term is subtracted.' }] : [{ value: b * d, say: 'The imaginary part is ad + bc (the cross terms).' }],
      });
    },
  },
  {
    id: 'fo-complex.modulus',
    topic: 'fo-complex',
    name: 'Modulus and argument',
    gen: (r) => {
      const ask = r.pick(['mod', 'arg'] as const);
      if (ask === 'mod') {
        const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [1, 0, 1], [0, 2, 2]]);
        const sa = r.sign(), sb = r.sign();
        return numeric({ prompt: `Find ${m(`|${cx(sa * a, sb * b)}|`)}.`, value: c, truth: `Abs(${sa * a} + (${sb * b})*I)`, hint: R`{{|a+bi|=\sqrt{a^{2}+b^{2}}|modulus is root of a squared plus b squared}}.`, solution: [wl(R`\sqrt{${a * a}+${b * b}}=${c}`, 'Distance from 0.')], mistakes: [{ value: a + b, say: 'Use Pythagoras, not a + b.' }] });
      }
      const c = r.pick([
        { z: [1, 1], deg: 45 }, { z: [-1, 1], deg: 135 }, { z: [0, 3], deg: 90 }, { z: [-2, 0], deg: 180 }, { z: [1, -1], deg: -45 }, { z: [-1, -1], deg: -135 },
      ]);
      return numeric({
        prompt: `Find the argument of ${m(cx(c.z[0], c.z[1]))} in degrees, in ${m('(-180,180]')}.`,
        value: c.deg,
        truth: `arg(${c.z[0]} + (${c.z[1]})*I)*180/pi`,
        hint: 'Plot it: which quadrant? The angle is measured from the positive real axis.',
        solution: [wl(R`\arg=${c.deg}^\circ`, 'Read the quadrant, then the reference angle.')],
        mistakes: [{ value: (Math.atan(c.z[1] / c.z[0]) * 180) / Math.PI, say: 'arctan(b/a) ignores the quadrant when a < 0. Use the picture (atan2).' }],
      });
    },
  },
  {
    id: 'fo-complex.divide',
    topic: 'fo-complex',
    name: 'Dividing complex numbers',
    prereqs: ['fo-complex.multiply'],
    gen: (r) => {
      const a = r.int(-6, 6), b = r.int(-6, 6), c = r.nz(-3, 3), d = r.nz(-3, 3);
      const den = c * c + d * d;
      const ask = r.pick(['re', 'im'] as const);
      const num = ask === 're' ? a * c + b * d : b * c - a * d;
      const f = frac(num, den);
      return numeric({
        prompt: `What is the ${ask === 're' ? 'real' : 'imaginary'} part of ${m(R`\dfrac{${cx(a, b) || '0'}}{${cx(c, d)}}`)}?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `${ask}((${a} + (${b})*I)/(${c} + (${d})*I))`,
        hint: 'Multiply top and bottom by the conjugate of the denominator.',
        solution: [wl(R`\frac{(${cx(a, b) || '0'})(${cx(c, -d)})}{${c * c}+${d * d}}`, 'The denominator becomes |c + di|².'), wl(`=${frac(a * c + b * d, den).tex}${b * c - a * d < 0 ? '-' : '+'}${frac(Math.abs(b * c - a * d), den).tex}i`, 'Split real and imaginary parts.')],
        mistakes: [{ value: ask === 're' ? a / c : b / d, say: 'You cannot divide part by part. Multiply by the conjugate.' }],
      });
    },
  },
  {
    id: 'fo-complex.demoivre',
    topic: 'fo-complex',
    name: 'Powers in polar form',
    prereqs: ['fo-complex.modulus'],
    gen: (r) => {
      const c = r.pick([{ z: '1+i', mod2: 2, deg: 45 }, { z: '1-i', mod2: 2, deg: -45 }, { z: '-1+i', mod2: 2, deg: 135 }, { z: R`\sqrt3+i`, mod2: 4, deg: 30 }]);
      const k = r.pick([2, 4, 6, 8]);
      const mod = Math.sqrt(c.mod2) ** k;
      const ask = r.pick(['mod', 'arg'] as const);
      const ang = (((c.deg * k) % 360) + 540) % 360 - 180 || 180;
      const angN = ang === -180 ? 180 : ang;
      return numeric({
        prompt: ask === 'mod' ? `Find ${m(`|(${c.z})^{${k}}|`)}.` : `Find the argument of ${m(`(${c.z})^{${k}}`)} in degrees, in ${m('(-180,180]')}.`,
        value: ask === 'mod' ? mod : angN,
        truth: ask === 'mod' ? `sqrt(${c.mod2})**${k}` : `${angN}`,
        hint: R`{{(re^{i\theta})^{k}=r^{k}e^{ik\theta}|r e to the i theta, to the k, equals r to the k, e to the i k theta}}.`,
        solution: [wl(R`|z|=\sqrt{${c.mod2}},\ \arg z=${c.deg}^\circ`, 'Polar form.'), wl(R`|z|^{${k}}=${mod},\ \ ${k}\cdot${c.deg}^\circ=${c.deg * k}^\circ\equiv${angN}^\circ`, 'Raise the modulus, multiply the angle.')],
        mistakes: ask === 'mod' ? [{ value: c.mod2 * k, say: 'Raise the modulus to the power k; do not multiply.' }] : [{ value: c.deg + k, say: 'Powers multiply the angle by k.' }],
      });
    },
  },
  {
    id: 'fo-complex.euler',
    topic: 'fo-complex',
    name: 'Euler’s formula',
    gen: (r) => {
      const c = r.pick([
        { e: R`e^{i\pi}`, py: 'exp(I*pi)', re: -1, im: 0 }, { e: R`e^{i\pi/2}`, py: 'exp(I*pi/2)', re: 0, im: 1 }, { e: R`e^{-i\pi/2}`, py: 'exp(-I*pi/2)', re: 0, im: -1 },
        { e: R`2e^{i\pi/3}`, py: '2*exp(I*pi/3)', re: 1, im: Math.sqrt(3) }, { e: R`e^{2\pi i}`, py: 'exp(2*pi*I)', re: 1, im: 0 },
        { e: R`4e^{i\pi/6}`, py: '4*exp(I*pi/6)', re: 2 * Math.sqrt(3), im: 2 }, { e: R`\sqrt2\,e^{i\pi/4}`, py: 'sqrt(2)*exp(I*pi/4)', re: 1, im: 1 },
      ]);
      const ask = r.pick(['re', 'im'] as const);
      const v = ask === 're' ? c.re : c.im;
      const sq = (x: number) => (Math.abs(x - Math.sqrt(3)) < 1e-9 ? ['sqrt(3)', R`\sqrt3`] : Math.abs(x - 2 * Math.sqrt(3)) < 1e-9 ? ['2*sqrt(3)', R`2\sqrt3`] : [String(x), String(x)]);
      const pyE = c.py;
      return numeric({
        prompt: `What is the ${ask === 're' ? 'real' : 'imaginary'} part of ${m(c.e)}?`,
        value: v,
        typed: sq(v)[0],
        tex: sq(v)[1],
        truth: `${ask}(${pyE})`,
        hint: R`{{e^{i\theta}=\cos\theta+i\sin\theta|e to the i theta equals cos theta plus i sin theta}}.`,
        solution: [wl(R`${c.e}`, `Real part ${sq(c.re)[1]}, imaginary part ${sq(c.im)[1]}: cos and sin of the angle, times the modulus.`)],
      });
    },
  },
  // ------------------------------------------------------------------ phasors
  {
    id: 'fo-phasors.add',
    topic: 'fo-phasors',
    name: 'Adding sinusoids with phasors',
    prereqs: ['fo-complex.modulus'],
    gen: (r) => {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [1, 1, Math.SQRT2]]);
      const w = r.int(1, 5);
      return numeric({
        prompt: `Write ${m(`${a}\\cos(${w}t)+${b}\\sin(${w}t)`)} as ${m(`A\\cos(${w}t-\\varphi)`)}. What is A?`,
        value: c,
        typed: c === Math.SQRT2 ? 'sqrt(2)' : String(c),
        tex: c === Math.SQRT2 ? R`\sqrt2` : String(c),
        truth: `sqrt(${a}**2 + ${b}**2)`,
        hint: R`The phasor is {{${a}-${b}i|${a} minus ${b} i}}; A is its modulus.`,
        solution: [wl(R`A=\sqrt{${a}^{2}+${b}^{2}}`, 'Same frequency: add the phasors, take the length.')],
        mistakes: [{ value: a + b, say: 'Amplitudes of out-of-phase waves do not simply add: use √(a² + b²).' }],
      });
    },
  },
  {
    id: 'fo-phasors.impedance',
    topic: 'fo-phasors',
    name: 'Impedance and amplitude response',
    gen: (r) => {
      const [R0, X, Z] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [12, 5, 13]]);
      const V = Z * r.int(1, 4);
      return numeric({
        prompt: `A circuit has resistance ${R0} Ω and reactance ${X} Ω (impedance ${m(`${R0}+${X}i`)}). What is the current amplitude for a voltage amplitude of ${V} V?`,
        value: V / Z,
        truth: `${V}/Abs(${R0} + ${X}*I)`,
        hint: R`{{|I|=|V|/|Z|=|V|/\sqrt{R^{2}+X^{2}}|I equals V over the modulus of Z}}.`,
        solution: [wl(R`|Z|=\sqrt{${R0}^{2}+${X}^{2}}=${Z}`, 'Modulus of the impedance.'), wl(R`\frac{${V}}{${Z}}=${V / Z}`, 'Ohm’s law with complex numbers.')],
        mistakes: [{ value: V / (R0 + X), say: 'Use the modulus |Z| = √(R² + X²), not R + X.' }],
      });
    },
  },
  {
    id: 'fo-phasors.ode',
    topic: 'fo-phasors',
    name: 'Steady state of a driven first-order system',
    gen: (r) => {
      const [k, w, A] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [1, 1, Math.SQRT2]]);
      const F = A * r.int(1, 3);
      return numeric({
        prompt: `Find the steady-state amplitude of ${m(`y'+${k}y=${F === A && A === Math.SQRT2 ? R`\sqrt2` : F}\\cos(${w}t)`)}.`,
        value: F / A,
        truth: `${F === A && A === Math.SQRT2 ? 'sqrt(2)' : F}/Abs(${k} + ${w}*I)`,
        hint: R`Try {{y=\operatorname{Re}(Ye^{i${w}t})|y is the real part of Y e to the i ${w} t}}: then {{(${w}i+${k})Y=F|${w} i plus ${k}, times Y, equals F}}.`,
        solution: [wl(R`|Y|=\frac{F}{|${k}+${w}i|}=\frac{${F === A && A === Math.SQRT2 ? R`\sqrt2` : F}}{${A === Math.SQRT2 ? R`\sqrt2` : A}}`, 'Divide by the modulus of the transfer factor.')],
        mistakes: [{ value: F / k, say: 'The derivative contributes iω: divide by |k + iω|, not k.' }],
      });
    },
  },
  // ------------------------------------------------------------------ series
  {
    id: 'fo-series.coefficient',
    topic: 'fo-series',
    name: 'Fourier coefficients of a square wave',
    gen: (r) => {
      const nn = r.int(1, 7), h = r.pick([1, 2, 4]);
      const v = nn % 2 ? (4 * h) / (nn * Math.PI) : 0;
      return numeric({
        prompt: `The square wave equal to ${h} on ${m('(0,\\pi)')} and ${-h} on ${m('(-\\pi,0)')} has ${m(R`b_n=\frac{${2 * h}}{n\pi}(1-(-1)^{n})`)}. Find ${m(`b_{${nn}}`)}.`,
        value: v,
        typed: v === 0 ? '0' : `${4 * h}/(${nn}*pi)`,
        tex: v === 0 ? '0' : R`\frac{${4 * h}}{${nn === 1 ? '' : nn}\pi}`,
        truth: `${2 * h}/(${nn}*pi)*(1 - (-1)**${nn})`,
        hint: R`{{(-1)^{n}|minus 1 to the n}} is 1 for even n and −1 for odd n.`,
        solution: [wl(R`1-(-1)^{${nn}}=${nn % 2 ? 2 : 0}`, nn % 2 ? 'Odd harmonic.' : 'Even harmonics vanish.'), wl(`b_{${nn}}=${v === 0 ? '0' : R`\frac{${4 * h}}{${nn === 1 ? '' : nn}\pi}`}`, 'Substitute.')],
        mistakes: nn % 2 ? [{ value: (2 * h) / (nn * Math.PI), say: '1 − (−1)ⁿ = 2 for odd n.' }] : [{ value: (4 * h) / (nn * Math.PI), say: `For even n, (−1)^n = 1, so b_${nn} = 0.` }],
      });
    },
  },
  {
    id: 'fo-series.symmetry',
    topic: 'fo-series',
    name: 'Symmetry: sine or cosine series?',
    gen: (r) => {
      const c = r.pick([
        { f: 'f(x)=x', right: 'Only sine terms' },
        { f: 'f(x)=x^{2}', right: 'Only cosine terms (and a constant)' },
        { f: 'f(x)=|x|', right: 'Only cosine terms (and a constant)' },
        { f: R`f(x)=\operatorname{sign}(x)`, right: 'Only sine terms' },
        { f: 'f(x)=x^{3}', right: 'Only sine terms' },
        { f: 'f(x)=e^{x}', right: 'Both sine and cosine terms' },
        { f: R`f(x)=\cos^{2}x`, right: 'Only cosine terms (and a constant)' },
      ]);
      const all = ['Only sine terms', 'Only cosine terms (and a constant)', 'Both sine and cosine terms'];
      return choice(r, {
        prompt: `On ${m('(-\\pi,\\pi)')}, which terms appear in the Fourier series of ${m(c.f)}?`,
        correct: c.right,
        wrong: all.filter((x) => x !== c.right).map((x) => ({ text: x, say: 'Odd functions (f(−x) = −f(x)) have only sines; even functions only cosines; neither: both.' })),
        hint: 'Check f(−x): equal to f(x) (even) or −f(x) (odd)?',
        solution: [wl(c.f, c.right + '.')],
      });
    },
  },
  {
    id: 'fo-series.decay',
    topic: 'fo-series',
    name: 'Smoothness and coefficient decay',
    gen: (r) => {
      const c = r.pick([
        { f: 'a square wave (jump)', p: 1 },
        { f: 'a triangle wave (kink, continuous)', p: 2 },
        { f: 'a periodic function whose first derivative is continuous but the second jumps', p: 3 },
      ]);
      return numeric({
        prompt: `The Fourier coefficients of ${c.f} decay like ${m('1/n^{p}')}. What is p?`,
        value: c.p,
        truth: `${c.p}`,
        hint: 'Each extra continuous derivative buys one more power of 1/n.',
        solution: [wl(`p=${c.p}`, 'Jumps give 1/n; continuous with a kink gives 1/n²; and so on.')],
      });
    },
  },
  {
    id: 'fo-series.parseval',
    topic: 'fo-series',
    name: 'Power in harmonics (Parseval)',
    gen: (r) => {
      const a = [r.int(1, 6), r.int(0, 4), r.int(0, 3)];
      const v = (a[0] ** 2 + a[1] ** 2 + a[2] ** 2) / 2;
      return numeric({
        prompt: `${m(`f(t)=${a[0]}\\sin t+${a[1]}\\sin 2t+${a[2]}\\sin 3t`)}. What is the mean of ${m('f(t)^{2}')} over a period?`,
        value: v,
        truth: `integrate((${a[0]}*sin(x) + ${a[1]}*sin(2*x) + ${a[2]}*sin(3*x))**2, (x, 0, 2*pi))/(2*pi)`,
        hint: 'Cross terms average to zero; each sin² averages to ½.',
        solution: [wl(R`\tfrac12(${a[0]}^{2}+${a[1]}^{2}+${a[2]}^{2})=${v}`, 'Parseval: power splits over the harmonics.')],
        mistakes: [{ value: 2 * v, say: 'sin² averages to ½, not 1.' }, { value: (a[0] + a[1] + a[2]) ** 2 / 2, say: 'Orthogonality: the cross terms vanish, so add the squares, not square the sum.' }],
      });
    },
  },
  // ------------------------------------------------------------------ transform
  {
    id: 'fo-transform.properties',
    topic: 'fo-transform',
    name: 'Shift and scaling properties',
    gen: (r) => {
      const c = r.pick([
        { q: R`If {{\hat f(\omega)|f hat of omega}} is the transform of f(t), what is the magnitude of the transform of f(t − 3)?`, right: 'The same magnitude, |f̂(ω)|', wrong: [{ text: '|f̂(ω − 3)|', say: 'A shift in time multiplies by e^{−3iω}; the magnitude is unchanged.' }, { text: '3|f̂(ω)|', say: 'Shifting does not scale the transform.' }] },
        { q: 'Compressing a pulse in time, f(2t), does what to its spectrum?', right: 'Spreads it to twice the width (and halves the height)', wrong: [{ text: 'Compresses it to half the width', say: 'Time and frequency widths are inversely related.' }, { text: 'Leaves it unchanged', say: 'f(at) ↦ (1/|a|) f̂(ω/a).' }] },
        { q: 'Multiplying f(t) by e^{iω₀t} does what to its transform?', right: 'Shifts it by ω₀ in frequency', wrong: [{ text: 'Shifts it in time', say: 'Modulation in time = shift in frequency.' }, { text: 'Multiplies it by ω₀', say: 'It is a shift, not a scaling.' }] },
        { q: 'The transform of a convolution f ∗ g is…', right: 'the product f̂ · ĝ', wrong: [{ text: 'the convolution f̂ ∗ ĝ', say: 'Convolution in one domain is multiplication in the other.' }, { text: 'the sum f̂ + ĝ', say: 'Only sums transform to sums.' }] },
      ]);
      return choice(r, { prompt: c.q, correct: c.right, wrong: c.wrong, hint: 'Shift ↔ phase; scale ↔ inverse scale; convolution ↔ product.', solution: [wl(R`\mathcal F`, c.right + '.')] });
    },
  },
  {
    id: 'fo-transform.gaussian',
    topic: 'fo-transform',
    name: 'Time–frequency uncertainty',
    gen: (r) => {
      const s = r.pick([0.5, 1, 2, 4, 0.25]);
      return numeric({
        prompt: `A Gaussian pulse ${m(R`e^{-t^{2}/(2\sigma^{2})}`)} with ${m(`\\sigma=${s}`)} has a Gaussian transform of width ${m(R`1/\sigma`)}. What is that width?`,
        value: 1 / s,
        truth: `1/Rational(${s * 4}, 4)`,
        hint: 'Narrow in time ↔ wide in frequency: width product σ·(1/σ) = 1.',
        solution: [wl(R`\frac1{${s}}=${1 / s}`, 'The Gaussian is its own transform shape.')],
        mistakes: [{ value: s, say: 'Widths are inverse: a narrow pulse has a broad spectrum.' }],
      });
    },
  },
  {
    id: 'fo-transform.bandwidth',
    topic: 'fo-transform',
    name: 'Sampling rate (Nyquist)',
    gen: (r) => {
      const f = r.pick([20, 100, 440, 4000, 22050, 50]);
      const kind = r.pick(['rate', 'alias'] as const);
      if (kind === 'rate') return numeric({ prompt: `A signal contains frequencies up to ${f} Hz. What is the minimum sampling rate (Hz) to avoid aliasing?`, value: 2 * f, truth: `2*${f}`, hint: 'Nyquist: more than two samples per cycle of the highest frequency.', solution: [wl(`2\\cdot${f}=${2 * f}`, 'Nyquist rate.')], mistakes: [{ value: f, say: 'Sampling at f itself makes the tone look constant: you need 2f.' }] });
      const fs = r.pick([100, 1000, 48]), ft = fs - r.int(1, Math.floor(fs / 2) - 1);
      return numeric({ prompt: `A ${ft} Hz tone is sampled at ${fs} Hz. At what frequency (Hz, between 0 and ${fs / 2}) does it appear?`, value: fs - ft, truth: `${fs} - ${ft}`, hint: 'Above fs/2 a tone folds back: f_alias = |f − k·fs|.', solution: [wl(`|${ft}-${fs}|=${fs - ft}`, 'Fold around the sampling rate.')], mistakes: [{ value: ft, say: `${ft} Hz is above the Nyquist limit ${fs / 2} Hz, so it aliases.` }] });
    },
  },
  // ------------------------------------------------------------------ DFT
  {
    id: 'fo-dft.small',
    topic: 'fo-dft',
    name: 'A 4-point DFT by hand',
    prereqs: ['fo-complex.euler'],
    gen: (r) => {
      const x = [r.int(-3, 4), r.int(-3, 4), r.int(-3, 4), r.int(-3, 4)];
      const k = r.int(0, 3);
      // X_k = sum x_n (-i)^{nk}
      const w = [[1, 0], [0, -1], [-1, 0], [0, 1]];
      let re = 0, im = 0;
      x.forEach((v, nIdx) => { const p = w[(nIdx * k) % 4]; re += v * p[0]; im += v * p[1]; });
      const ask = k === 0 || k === 2 ? 're' : r.pick(['re', 'im'] as const);
      return numeric({
        prompt: `${m(`x=(${x.join(',')})`)}. Using ${m(R`X_k=\sum_n x_n e^{-2\pi i nk/4}`)}, find the ${ask === 're' ? 'real' : 'imaginary'} part of ${m(`X_{${k}}`)}.`,
        value: ask === 're' ? re : im,
        truth: `${ask}(${x.map((v, nIdx) => `(${v})*exp(-2*pi*I*${nIdx}*${k}/4)`).join(' + ')})`,
        hint: R`For N = 4, {{e^{-2\pi i/4}=-i|e to the minus 2 pi i over 4 equals minus i}}: powers 1, −i, −1, i.`,
        solution: [wl(`X_{${k}}=${x.map((v, nIdx) => `${v < 0 ? `(${v})` : v}\\cdot(${['1', '-i', '-1', 'i'][(nIdx * k) % 4]})`).join('+')}`, 'Weights (−i)^{nk}.'), wl(`=${cx(re, im)}`, 'Collect.')],
        mistakes: k === 0 ? [] : [{ value: ask === 're' ? x.reduce((a, b) => a + b, 0) : -im, say: k % 2 ? 'Check the sign convention: e^{−2πi/4} = −i, not i.' : 'For k ≠ 0, weight each sample by (−i)^{nk}.' }],
      });
    },
  },
  {
    id: 'fo-dft.bins',
    topic: 'fo-dft',
    name: 'Frequency bins',
    gen: (r) => {
      const fs = r.pick([1000, 8000, 100, 44100]), N = r.pick([100, 1000, 512, 50]);
      const kind = r.pick(['res', 'bin'] as const);
      if (kind === 'res') {
        const f = frac(fs, N);
        return numeric({ prompt: `An FFT of ${N} samples taken at ${fs} Hz. What is the frequency spacing between bins (Hz)?`, value: fs / N, typed: f.text, tex: f.tex, truth: `Rational(${fs}, ${N})`, hint: 'Δf = fs/N = 1/(total duration).', solution: [wl(R`\frac{${fs}}{${N}}=${f.tex}`, 'Longer records give finer resolution.')], mistakes: [{ value: N / fs, say: 'That is the duration in seconds; the spacing is its reciprocal.' }] });
      }
      const k = r.int(1, 20);
      const f = frac(k * fs, N);
      return numeric({ prompt: `With ${N} samples at ${fs} Hz, which frequency (Hz) does bin ${m(`k=${k}`)} represent?`, value: (k * fs) / N, typed: f.text, tex: f.tex, truth: `Rational(${k * fs}, ${N})`, hint: R`{{f_k=k\,f_s/N|f k equals k f s over N}}.`, solution: [wl(R`${k}\cdot\frac{${fs}}{${N}}=${f.tex}`, 'k cycles per record.')], mistakes: [{ value: k, say: 'Bin k is k cycles per record, i.e. k·fs/N Hz.' }] });
    },
  },
  {
    id: 'fo-dft.cost',
    topic: 'fo-dft',
    name: 'FFT speed-up',
    gen: (r) => {
      const p = r.pick([10, 12, 16, 20]);
      const N = 2 ** p;
      const v = N / p;
      return numeric({
        prompt: `For ${m(`N=2^{${p}}`)}, the direct DFT takes about ${m('N^{2}')} operations and the FFT about ${m(R`N\log_2N`)}. What is the speed-up factor?`,
        value: v,
        truth: `2**${p}/${p}`,
        hint: R`{{N^{2}/(N\log_2N)=N/\log_2N|N squared over N log N equals N over log N}}.`,
        solution: [wl(R`\frac{2^{${p}}}{${p}}=${+v.toFixed(2)}`, 'The FFT reuses half-size DFTs recursively.')],
        mistakes: [{ value: N, say: 'Divide by log₂N too: speed-up = N / log₂N.' }],
      });
    },
  },
];
