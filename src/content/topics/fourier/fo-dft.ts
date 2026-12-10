/**
 * Complex numbers and Fourier analysis 5.5 — The DFT and the FFT.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';
import { cabs, dft } from '../../complex';

const R = String.raw;
const PI = Math.PI;

/** Stem plot of |X_k| for k = 0..K at positions xs. */
function stems(xs: number[], vals: number[], role: 'q-a' | 'q-x' | 'error' = 'q-a', r = 3): SceneItem[] {
  return xs.flatMap((x, i) => [{ kind: 'segment' as const, a: [x, 0] as Pt, b: [x, vals[i]] as Pt, role, width: 2 }, { kind: 'point' as const, at: [x, vals[i]] as Pt, role, r }]);
}
const alias = (f: number, fs: number) => { const r = ((f % fs) + fs) % fs; return Math.min(r, fs - r); };

// ------------------------------------------------------------------ animations

function aliasAnim(): AnimationDef {
  const f = 9, fs = 10;
  const ts = range(0, 1, fs + 1);
  const samples: Pt[] = ts.map((t) => [t, Math.sin(2 * PI * f * t)]);
  return anim(
    'aliasing',
    'Aliasing: too few samples lie',
    [
      frame(scene([0, 1], [-1.3, 1.3], [{ kind: 'fn', f: (t) => Math.sin(2 * PI * f * t), role: 'q-x', width: 2, samples: 800 }], 'A fast 9 hertz sine wave over one second.', { xLabel: 't (s)', yLabel: 'signal' }), 'A 9 hertz signal: nine full oscillations per second.'),
      frame(scene([0, 1], [-1.3, 1.3], [{ kind: 'fn', f: (t) => Math.sin(2 * PI * f * t), role: 'q-x', width: 1, samples: 800 }, ...samples.map((p) => ({ kind: 'point' as const, at: p, role: 'error' as const, r: 6 }))], 'The fast wave with ten sample dots.', { xLabel: 't (s)', yLabel: 'signal' }), 'Sample it only 10 times per second (red dots). Between samples the wave does almost a full cycle, and the samples cannot see that.'),
      frame(scene([0, 1], [-1.3, 1.3], [{ kind: 'fn', f: (t) => Math.sin(2 * PI * f * t), role: 'muted', width: 1, samples: 800 }, { kind: 'fn', f: (t) => -Math.sin(2 * PI * 1 * t), role: 'q-a', width: 3, samples: 400 }, ...samples.map((p) => ({ kind: 'point' as const, at: p, role: 'error' as const, r: 6 }))], 'A slow 1 hertz wave passing exactly through the same samples.', { xLabel: 't (s)', yLabel: 'signal' }), 'A slow 1 hertz wave (yellow) passes through exactly the same samples. From the data alone the two are indistinguishable: 9 hertz has been aliased to 1 hertz. To avoid this, sample faster than twice the highest frequency present.', { tex: R`f_s>2f_{\max}\quad(\text{Nyquist}),\qquad f\equiv f\pm kf_s`, say: 'the sampling rate must exceed twice the highest frequency; frequencies differing by multiples of f s look the same' }),
    ],
  );
}

function leakageAnim(): AnimationDef {
  const N = 64;
  const ks = range(0, 32, 33);
  const make = (cycles: number, hann: boolean) => {
    const x = Array.from({ length: N }, (_, n) => Math.sin((2 * PI * cycles * n) / N) * (hann ? 0.5 - 0.5 * Math.cos((2 * PI * n) / N) : 1));
    const X = dft(x);
    return ks.map((k) => (2 * cabs(X[k])) / N);
  };
  const fr = (cycles: number, hann: boolean, cap: string, eq?: { tex: string; say: string }) =>
    frame(scene([-0.5, 32.5], [0, 1.1], stems(ks, make(cycles, hann), hann ? 'q-x' : 'q-a'), `DFT magnitudes of a sine with ${cycles} cycles in the window${hann ? ', Hann window' : ''}.`, { xLabel: 'frequency bin k', yLabel: '|X_k| (scaled)' }), cap, eq);
  return anim(
    'leakage',
    'Spectral leakage and windows',
    [
      fr(8, false, 'A sine with exactly 8 cycles in 64 samples: its DFT is a single spike at bin 8. The bins are spaced 1 over the record length T apart.', { tex: R`X_k=\sum_{n=0}^{N-1}x_n\,e^{-2\pi ikn/N},\qquad\Delta f=\frac1T=\frac{f_s}N`, say: 'X k is the sum of x n e to the minus 2 pi i k n over N; bins are 1 over T apart' }),
      fr(8.5, false, 'With 8.5 cycles the window cuts the wave mid-cycle. The frequency falls between bins and its energy leaks into many: a broad skirt instead of a spike.'),
      fr(8.5, true, 'Multiply by a smooth Hann window before transforming: the ends taper to zero, the skirt drops sharply and only a few bins near 8.5 remain. The price is a slightly wider peak.'),
    ],
  );
}

function fftAnim(): AnimationDef {
  const Ns = range(1, 20, 20).map((p) => 2 ** p);
  const lg = (v: number) => Math.log10(v);
  const naive: Pt[] = Ns.map((n) => [lg(n), lg(n * n)]);
  const fast: Pt[] = Ns.map((n) => [lg(n), lg(n * Math.log2(n))]);
  const idx = range(0, 7, 8);
  const boxes = (sel: (n: number) => boolean, role: 'q-x' | 'q-a', y: number): SceneItem[] => idx.filter(sel).map((_n, j) => ({ kind: 'rect' as const, x: j * 1.1 + (role === 'q-a' ? 5 : 0.5), y, w: 0.9, h: 0.9, role, opacity: 0.6 }));
  return anim(
    'fft-idea',
    'The FFT: divide and conquer',
    [
      frame(scene([0, 10], [0, 4], [...idx.map((n) => ({ kind: 'rect' as const, x: 0.8 + n * 1.05, y: 2.6, w: 0.9, h: 0.9, role: (n % 2 ? 'q-a' : 'q-x') as 'q-a' | 'q-x', opacity: 0.6 })), ...idx.map((n) => ({ kind: 'label' as const, at: [1.25 + n * 1.05, 3.05] as Pt, text: `x${n}`, role: 'ink' as const, size: 13 })), ...boxes((n) => n % 2 === 0, 'q-x', 0.6), ...boxes((n) => n % 2 === 1, 'q-a', 0.6), { kind: 'label', at: [2.6, 1.85], text: 'even: size-4 DFT', role: 'q-x', size: 13 }, { kind: 'label', at: [6.9, 1.85], text: 'odd: size-4 DFT', role: 'q-a', size: 13 }], 'Eight samples split into four even-indexed and four odd-indexed ones.', { axes: false, grid: false, size: [560, 260] }), 'A DFT of size 8 splits into two DFTs of size 4, of the even and the odd samples, combined with one twiddle factor e to the minus 2 pi i k over 8 each. Split again and again down to size 1.', { tex: R`X_k=E_k+e^{-2\pi ik/N}O_k,\qquad X_{k+N/2}=E_k-e^{-2\pi ik/N}O_k`, say: 'X k equals E k plus the twiddle times O k, and X k plus N over 2 equals E k minus the twiddle times O k' }),
      frame(scene([0, 6.2], [0, 12.5], [{ kind: 'polyline', points: naive, role: 'error', width: 3 }, { kind: 'polyline', points: fast, role: 'done', width: 3 }, { kind: 'label', at: [4.5, 10.5], text: 'direct: N²', role: 'error', size: 14 }, { kind: 'label', at: [5, 6], text: 'FFT: N log₂ N', role: 'done', size: 14 }], 'Operation counts on log axes: N squared rising much faster than N log N.', { xLabel: 'N', yLabel: 'operations', logTicks: { x: true, y: true } }), 'Each level of splitting costs about N operations and there are log base 2 of N levels: N log N in total instead of N squared.'),
      frame(scene([0, 6.2], [0, 12.5], [{ kind: 'polyline', points: naive, role: 'error', width: 3 }, { kind: 'polyline', points: fast, role: 'done', width: 3 }, { kind: 'vline', x: 6, role: 'muted', dash: true }, { kind: 'point', at: [6, 12], role: 'error', r: 6 }, { kind: 'point', at: [6, lg(1e6 * Math.log2(1e6))], role: 'done', r: 6 }], 'The two curves at one million points, far apart.', { xLabel: 'N', yLabel: 'operations', logTicks: { x: true, y: true } }), `For a million samples: ${sayNum(1e12, 2)} operations directly, about ${sayNum(1e6 * Math.log2(1e6), 2)} with the FFT, fifty thousand times fewer. Hours become milliseconds; this is what made digital signal processing possible.`),
    ],
  );
}

function aliasReveal(): AnimationDef {
  const f = 90, fs = 100, N = 100;
  const x = Array.from({ length: N }, (_, n) => Math.cos((2 * PI * f * n) / fs));
  const X = dft(x);
  const ks = range(0, 50, 51);
  const mags = ks.map((k) => (2 * cabs(X[k])) / N);
  return anim(
    'alias-spectrum',
    'Where does 90 Hz go?',
    [
      frame(scene([0, 0.2], [-1.3, 1.3], [{ kind: 'fn', f: (t) => Math.cos(2 * PI * f * t), role: 'muted', width: 1, samples: 1000 }, { kind: 'fn', f: (t) => Math.cos(2 * PI * 10 * t), role: 'q-a', width: 2.5 }, ...range(0, 0.2, 21).map((t) => ({ kind: 'point' as const, at: [t, Math.cos(2 * PI * f * t)] as Pt, role: 'error' as const, r: 5 }))], 'A 90 hertz tone sampled at 100 hertz, with a 10 hertz wave through the samples.', { xLabel: 't (s)', yLabel: 'signal' }), 'A 90 hertz tone sampled at 100 hertz: the samples (red) trace out a 10 hertz wave (yellow).'),
      frame(scene([-1, 51], [0, 1.15], stems(ks.map((k) => k * (fs / N)), mags), 'Spectrum from 0 to 50 hertz with a single peak at 10 hertz.', { xLabel: 'frequency (Hz)', yLabel: 'amplitude' }), 'The DFT shows one peak at 10 hertz, below the Nyquist frequency of 50. 90 hertz folded to 100 minus 90. Real instruments put an analogue low-pass filter before the sampler to stop this.'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const specLab: SandboxDef = {
  id: 'spectrum-lab',
  title: 'A spectrum analyser',
  intro: R`A cosine of frequency f is sampled at rate {{f_s|f s}} for N samples. The stems are the DFT magnitudes from 0 up to the Nyquist frequency {{f_s/2|f s over 2}}. Try frequencies above Nyquist, between bins, and with a window.`,
  choices: [{ id: 'win', label: 'Window', init: 'none', options: [{ value: 'none', label: 'none (rectangular)' }, { value: 'hann', label: 'Hann' }] }],
  sliders: [
    { id: 'f', label: 'signal frequency f (Hz)', min: 1, max: 200, step: 0.25, init: 23, role: 'q-x' },
    { id: 'fs', label: 'sampling rate fₛ (Hz)', min: 20, max: 200, step: 1, init: 100, role: 'error' },
    { id: 'N', label: 'samples N', min: 16, max: 256, step: 16, init: 64, role: 'q-a' },
  ],
  render: (s) => {
    const { f, fs } = s.values;
    const N = Math.round(s.values.N);
    const hann = s.choices.win === 'hann';
    const x = Array.from({ length: N }, (_, n) => Math.cos((2 * PI * f * n) / fs) * (hann ? 0.5 - 0.5 * Math.cos((2 * PI * n) / N) : 1));
    const X = dft(x);
    const K = Math.floor(N / 2);
    const ks = range(0, K, K + 1);
    const scale = hann ? 4 / N : 2 / N;
    const mags = ks.map((k) => scale * cabs(X[k]) * (k === 0 || k === K ? 0.5 : 1));
    const peak = ks.reduce((b, k) => (mags[k] > mags[b] ? k : b), 0);
    const freqs = ks.map((k) => (k * fs) / N);
    const readouts: Readout[] = [
      { label: 'Nyquist fₛ/2', value: `${fmt(fs / 2, 4)} Hz`, role: 'error' },
      { label: 'expected (aliased) frequency', value: `${fmt(alias(f, fs), 4)} Hz`, role: 'q-x' },
      { label: 'peak bin', value: `${fmt(freqs[peak], 4)} Hz`, role: 'q-a' },
      { label: 'resolution fₛ/N', value: `${fmt(fs / N, 3)} Hz`, role: 'muted' },
    ];
    return { scene: scene([-fs / 100, fs / 2 + fs / 100], [0, 1.15], stems(freqs, mags, 'q-a', N > 128 ? 2 : 3), `Spectrum of a ${f} hertz cosine sampled at ${fs} hertz.`, { xLabel: 'frequency (Hz)', yLabel: 'amplitude' }), readouts };
  },
  tryThis: [
    'Raise f past fₛ/2: the peak turns around and walks back down (aliasing).',
    'Set f = 23.4 with N = 64: leakage. Switch on the Hann window.',
    'Double N: the bins get closer together (finer resolution) but the Nyquist limit stays.',
    'Set f exactly to a bin frequency (a multiple of fₛ/N): a single clean stem.',
  ],
};

// ------------------------------------------------------------------ topic

const hookN = 128, hookFs = 128;
const hookX = (() => { const x = Array.from({ length: hookN }, (_, n) => Math.sin((2 * PI * 10 * n) / hookFs) + 0.5 * Math.sin((2 * PI * 25 * n) / hookFs) + 0.3 * Math.sin((2 * PI * 41 * n) / hookFs)); const X = dft(x); return range(0, 64, 65).map((k) => (2 * cabs(X[k])) / hookN); })();
const hookScene = scene([-1, 65], [0, 1.15], stems(range(0, 64, 65), hookX, 'q-a', 2.5), 'A spectrum with three peaks at 10, 25 and 41 hertz.', { xLabel: 'frequency (Hz)', yLabel: 'amplitude' });

const topic: Topic = {
  id: 'fo-dft',
  course: 'fourier',
  number: '5.5',
  title: 'The DFT and the FFT',
  blurb: 'Sampling, aliasing, Nyquist, leakage.',
  icon: '⫶',
  prereqs: ['fo-transform', 'la-transformations'],
  glossary: [
    { id: 'sampling-rate', term: 'Sampling rate fₛ', def: 'How many samples per second are taken of a signal; the spacing is Δt = 1/fₛ.' },
    { id: 'dft', term: 'Discrete Fourier transform (DFT)', def: '{{X_k=\\sum_{n=0}^{N-1}x_ne^{-2\\pi ikn/N}|X k equals the sum of x n e to the minus 2 pi i k n over N}}: N samples in, N complex frequency amplitudes out. A matrix–vector product with the Fourier matrix.' },
    { id: 'fft', term: 'Fast Fourier transform (FFT)', def: 'An algorithm computing the DFT in O(N log N) operations by recursively splitting it into smaller DFTs (Cooley–Tukey).' },
    { id: 'nyquist-frequency', term: 'Nyquist frequency', def: 'Half the sampling rate, fₛ/2: the highest frequency that can be represented without ambiguity.' },
    { id: 'aliasing', term: 'Aliasing', def: 'A frequency above the Nyquist frequency appearing as a lower one after sampling, because frequencies differing by multiples of fₛ give identical samples.' },
    { id: 'frequency-resolution', term: 'Frequency resolution', def: 'The spacing of DFT bins, Δf = fₛ/N = 1/T, set by the length of the record T.' },
    { id: 'spectral-leakage', term: 'Spectral leakage', def: 'Energy of a frequency spreading into many bins when the record does not contain a whole number of its cycles.' },
    { id: 'window-function', term: 'Window function', def: 'A taper (such as Hann) multiplied into a record before the DFT to reduce leakage, at the cost of slightly wider peaks.' },
    { id: 'fourier-matrix', term: 'Fourier matrix', def: '{{F_{kn}=e^{-2\\pi ikn/N}|F k n equals e to the minus 2 pi i k n over N}}; its columns are orthogonal, and {{F^{-1}=\\overline F/N|F inverse equals F conjugate over N}}.' },
  ],
  formulas: [
    { name: 'DFT and inverse', tex: R`X_k=\sum_{n=0}^{N-1}x_ne^{-2\pi ikn/N},\qquad x_n=\frac1N\sum_{k=0}^{N-1}X_ke^{2\pi ikn/N}`, say: 'X k equals the sum of x n e to the minus 2 pi i k n over N; x n equals 1 over N times the sum of X k e to the plus 2 pi i k n over N' },
    { name: 'Bin frequencies', tex: R`f_k=\frac{k\,f_s}{N},\quad\Delta f=\frac{f_s}N=\frac1T`, say: 'bin k sits at k f s over N; the spacing is f s over N, 1 over the record length' },
    { name: 'Nyquist', tex: R`f_{\text{Nyq}}=\frac{f_s}2`, say: 'the Nyquist frequency is f s over 2' },
    { name: 'Aliasing', tex: R`f\ \to\ \lvert f-kf_s\rvert\ \text{(nearest)}`, say: 'f appears at the distance to the nearest multiple of f s' },
    { name: 'FFT split', tex: R`X_k=E_k+\omega_N^kO_k,\ \ X_{k+N/2}=E_k-\omega_N^kO_k,\ \ \omega_N=e^{-2\pi i/N}`, say: 'X k is E k plus omega N to the k times O k; X k plus N over 2 is E k minus that' },
    { name: 'Real input symmetry', tex: R`X_{N-k}=\overline{X_k}`, say: 'for real input, X N minus k is the conjugate of X k' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Your phone records sound as 48 000 numbers per second. How does a tuner app find the note you are singing, fast enough to update every fraction of a second?',
      scene: hookScene,
      teaser: R`It computes the discrete Fourier transform of a short block of samples with the FFT, which turns N samples into N frequency amplitudes in about {{N\log N|N log N}} steps. Peaks in the result are the frequencies present (here 10, 25 and 41 Hz). Sampling has rules though: sample too slowly and frequencies masquerade as others (aliasing); cut the record badly and they smear (leakage).`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: sampling and the DFT',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This is the computable version of the Fourier transform (5.4) and series (5.3), built on roots of unity (5.1) and linear maps (2.2). The FFT underlies spectral PDE methods (6.12), fast convolution, and much of signal and image processing.' },
          ],
        },
        {
          id: 'sampling',
          title: 'Sampling',
          blocks: [
            { type: 'p', text: R`A signal measured every {{\Delta t=1/f_s|delta t equals 1 over f s}} seconds gives samples {{x_n=x(n\Delta t)|x n equals x of n delta t}}, at [[sampling-rate|sampling rate]] {{f_s|f s}}. Sampling forgets what happens between samples. The [[nyquist-frequency|Nyquist frequency]] {{f_s/2|f s over 2}} is the limit: frequencies below it are recorded faithfully; above it they [[aliasing|alias]], folding back to {{\lvert f-kf_s\rvert|the distance to the nearest multiple of f s}}.` },
            { type: 'p', text: 'The sampling theorem: a signal with no frequencies above B can be reconstructed exactly from samples taken faster than 2B. CDs sample at 44.1 kHz because hearing stops near 20 kHz; an analogue anti-aliasing filter removes anything higher before sampling.' },
          ],
        },
        {
          id: 'dft',
          title: 'The DFT',
          blocks: [
            { type: 'p', text: R`The [[dft|DFT]] of N samples is {{X_k=\sum_nx_ne^{-2\pi ikn/N}|X k equals the sum of x n e to the minus 2 pi i k n over N}}, k = 0, …, N − 1: the Fourier transform integral replaced by a sum. Bin k corresponds to {{f_k=kf_s/N|f k equals k f s over N}}; bins above N/2 are the negative frequencies. For real input {{X_{N-k}=\overline{X_k}|X N minus k is the conjugate of X k}}, so only k ≤ N/2 is needed.` },
            { type: 'p', text: R`As a matrix, {{X=Fx|X equals F x}} with the [[fourier-matrix|Fourier matrix]] {{F_{kn}=\omega^{kn}|F k n equals omega to the k n}}, {{\omega=e^{-2\pi i/N}|omega equals e to the minus 2 pi i over N}} (a root of unity, 5.1). Its columns are orthogonal, so the inverse is {{\overline F/N|F conjugate over N}}: a change to an orthogonal basis of sampled waves (2.6).` },
          ],
        },
        {
          id: 'resolution',
          title: 'Resolution',
          blocks: [
            { type: 'p', text: R`Bins are [[frequency-resolution|spaced]] {{\Delta f=f_s/N=1/T|delta f equals f s over N, which is 1 over T}} apart, set by the record length T, not the sampling rate. To tell 440 Hz from 441 Hz you need about a second of data. Zero padding interpolates the spectrum more smoothly but adds no new resolution.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: aliasing when sampling too slowly, spectral leakage and windowing, and the divide-and-conquer idea of the FFT.', anims: [aliasAnim(), leakageAnim(), fftAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-nyq', prompt: 'Audio sampled at 8000 Hz can faithfully represent frequencies up to…', answer: { kind: 'mc', options: ['8000 Hz', '4000 Hz', '16 000 Hz', '2000 Hz'], correct: 1 }, explain: 'Nyquist fₛ/2.' },
        { id: 'rc-res', prompt: 'To halve the bin spacing Δf, you should…', answer: { kind: 'mc', options: ['Double the sampling rate', 'Record twice as long', 'Use a window', 'Halve N'], correct: 1 }, explain: 'Δf = 1/T.' },
        { id: 'rc-leak', prompt: 'Spectral leakage happens when…', answer: { kind: 'mc', options: ['The sampling rate is too high', 'The record does not hold a whole number of cycles', 'N is a power of 2', 'The signal is real'], correct: 1 }, explain: 'The cut ends make a discontinuity when the record is repeated.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: leakage and the FFT',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'leak',
          title: 'Leakage and windows',
          blocks: [
            { type: 'p', text: R`The DFT treats the record as one period of a periodic signal. If the record holds a fractional number of cycles, the repeated signal jumps at the seam and its energy [[spectral-leakage|leaks]] into many bins (a sinc-shaped skirt, 5.4). Multiplying by a [[window-function|window]] that tapers to zero at both ends (Hann, Hamming) removes the jump: far less leakage, slightly wider peaks. Always window before analysing an arbitrary record.` },
          ],
        },
        {
          id: 'fft',
          title: 'The FFT',
          blocks: [
            { type: 'p', text: R`Computing the DFT as a matrix–vector product costs {{N^2|N squared}} operations. The [[fft|FFT]] (Cooley–Tukey, 1965, though Gauss knew it) splits the sum into even and odd samples: two DFTs of size N/2 plus N/2 multiplications by twiddle factors. Repeating gives {{\log_2N|log base 2 of N}} levels of N work each: {{O(N\log N)|order N log N}}.` },
            { type: 'p', text: 'For N = 10⁶ that is about 2 × 10⁷ operations instead of 10¹²: from hours to milliseconds. Modern libraries (FFTW, pocketfft in NumPy) handle any N, not just powers of 2, though sizes with small prime factors are fastest.' },
          ],
        },
        {
          id: 'uses',
          title: 'What the FFT enables',
          blocks: [
            {
              type: 'list',
              items: [
                'Spectral analysis: what frequencies a signal contains (power spectrum |X_k|²).',
                'Fast convolution and correlation (5.4): filtering, cross-correlation for time delays.',
                'Spectral methods for PDEs: derivatives as multiplication by ik in the frequency domain.',
                'Fast multiplication of huge integers and polynomials.',
                'Image compression and processing (the 2D FFT and its cousin the DCT in JPEG).',
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: specLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A 90 Hz tone is sampled at 100 samples per second and analysed with the DFT. Where is the peak?',
      answer: { kind: 'mc', options: ['90 Hz', '10 Hz', '50 Hz', 'There is no peak'], correct: 1 },
      reveal: aliasReveal(),
      explain: R`The Nyquist frequency is 50 Hz, so 90 Hz cannot be represented. It aliases to {{\lvert90-100\rvert=10|the absolute value of 90 minus 100, which is 10}} Hz: the samples of a 90 Hz cosine at 100 Hz are identical to those of a 10 Hz cosine. Nothing in the data can tell them apart.`,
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
          title: 'Using FFTs correctly',
          blocks: [
            {
              type: 'list',
              items: [
                'Frequencies: use np.fft.fftfreq(N, dt) or rfftfreq for real input; bins above N/2 are negative frequencies (fftshift reorders them).',
                'Scaling: NumPy’s forward FFT has no 1/N; amplitude of a sinusoid is 2|X_k|/N (except at k = 0 and N/2).',
                'Real signals: use rfft (half the work) and irfft with the original length.',
                'Remove the mean (or detrend) first, so a large DC value does not leak.',
                'Average spectra over several windowed segments to reduce noise (Welch’s method, scipy.signal.welch).',
              ],
            },
            { type: 'note', kind: 'compsci', text: 'The FFT is among the most important algorithms of the 20th century; it is in every phone modem (OFDM in 4G/5G and Wi-Fi), audio codec and MRI scanner.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nfs = 1000.0                          # samples per second\nt = np.arange(0, 1.0, 1 / fs)        # 1 s of data, N = 1000\nrng = np.random.default_rng(0)\nx = np.sin(2 * np.pi * 50 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + 0.5 * rng.standard_normal(t.size)\n\nX = np.fft.rfft(x * np.hanning(t.size))\nf = np.fft.rfftfreq(t.size, 1 / fs)\npeaks = f[np.argsort(abs(X))[-2:]]\nprint(sorted(peaks))                  # [50.0, 120.0]\nprint(f[1] - f[0], f[-1])             # resolution 1 Hz, Nyquist 500 Hz\n\nx2 = np.random.default_rng(1).standard_normal(1024)\nprint(np.allclose(np.fft.fft(x2), np.exp(-2j * np.pi * np.outer(np.arange(1024), np.arange(1024)) / 1024) @ x2))", say: 'One second of a 50 hertz and a 120 hertz sine plus noise, sampled at 1000 hertz. Apply a Hann window, take the real FFT, and the two largest bins are at 50 and 120 hertz. The bin spacing is 1 hertz and the last bin is the Nyquist frequency, 500. Finally, check that NumPy’s FFT equals the Fourier matrix times the vector.' },
            { type: 'note', kind: 'python', text: 'np.fft.fft, ifft, rfft, irfft, fft2 and fftfreq cover most needs; scipy.fft adds DCTs and multithreading.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Reading bin index k as hertz instead of k·fₛ/N.',
                'Forgetting that bins above N/2 are negative frequencies.',
                'Sampling without an anti-aliasing filter.',
                'Analysing a record without a window and mistaking leakage for real frequencies.',
                'Thinking zero padding improves resolution (it only interpolates).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Spectral solvers for turbulence and weather use FFTs every time step.' },
            { type: 'p', text: 'Gravitational-wave detectors search for chirps by FFT-based matched filtering.' },
            { type: 'p', text: 'Molecular dynamics uses FFTs (particle-mesh Ewald) for long-range electrostatic forces.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Sampling at fₛ represents frequencies up to the Nyquist frequency fₛ/2; higher ones alias.',
                'DFT: Xₖ = Σ xₙe^(−2πikn/N), a change to an orthogonal basis; bins at k fₛ/N, spacing 1/T.',
                'Leakage when the record holds a fractional number of cycles; windows reduce it.',
                'FFT: divide and conquer, O(N log N) instead of O(N²).',
                'Use rfft/rfftfreq, scale by 2/N for amplitudes, window first.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Compute the DFT of {{x=(1,2,3,4)|x equals 1, 2, 3, 4}}.`,
      lines: [
        { tex: R`\omega=e^{-2\pi i/4}=-i`, say: 'omega equals e to the minus 2 pi i over 4, which is minus i', why: 'Fourth root of unity.' },
        { tex: R`X_0=1+2+3+4=10`, say: 'X 0 equals 10', why: 'The sum: N times the mean.' },
        { tex: R`X_1=1+2(-i)+3(-1)+4(i)=-2+2i`, say: 'X 1 equals 1 minus 2 i minus 3 plus 4 i, which is minus 2 plus 2 i', why: 'Powers of ω: 1, −i, −1, i.' },
        { tex: R`X_2=1-2+3-4=-2,\quad X_3=\overline{X_1}=-2-2i`, say: 'X 2 equals minus 2, and X 3 is the conjugate of X 1, minus 2 minus 2 i', why: 'Real input: X₃ = conj(X₁).' },
      ],
      takeaway: 'Multiply by powers of ω = e^(−2πi/N) and add; for real input only half the bins are new.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-nyq',
          prompt: 'Audio is sampled at 44 100 Hz. What is the Nyquist frequency in Hz?',
          answer: { kind: 'numeric', value: 22050, absTol: 1e-9 },
          hints: ['Half the sampling rate.', '44 100 / 2.', '22 050.'],
          solution: [{ tex: R`44100/2=22050`, say: '44100 over 2 is 22050', why: 'Just above the limit of human hearing.' }],
          solutionFinal: '22050',
          truth: '44100/2',
        },
        {
          id: 'yt-res',
          prompt: 'You take N = 2000 samples at fₛ = 1000 Hz. What is the frequency resolution in Hz?',
          answer: { kind: 'numeric', value: 0.5, absTol: 1e-9 },
          hints: ['Δf = fₛ/N.', 'Or 1/T with T = 2 s.', '0.5.'],
          solution: [{ tex: R`\Delta f=\frac{1000}{2000}=0.5`, say: 'delta f equals 1000 over 2000, which is 0.5', why: 'Two seconds of data.' }],
          solutionFinal: '1/2',
          truth: 'Rational(1000, 2000)',
        },
        {
          id: 'yt-alias',
          prompt: 'A 70 Hz signal is sampled at 100 Hz. At what frequency does it appear?',
          answer: { kind: 'numeric', value: 30, absTol: 1e-9 },
          hints: ['Nyquist is 50 Hz.', 'Fold: |70 − 100|.', '30.'],
          solution: [{ tex: R`\lvert70-100\rvert=30\ \text{Hz}`, say: 'the absolute value of 70 minus 100 is 30 hertz', why: 'Above Nyquist, frequencies reflect.' }],
          solutionFinal: '30',
          truth: 'Abs(70 - 100)',
        },
        {
          id: 'yt-ops',
          prompt: R`Roughly how many operations does an FFT of size {{N=1024|N equals 1024}} take, counting {{N\log_2N|N log base 2 of N}}?`,
          answer: { kind: 'numeric', value: 10240, absTol: 1e-9 },
          hints: ['log₂ 1024 = 10.', '1024 × 10.', '10 240 (vs about a million directly).'],
          solution: [{ tex: R`1024\times10=10240`, say: '1024 times 10 is 10240', why: 'Versus 1024² ≈ 10⁶: 100 times fewer.' }],
          solutionFinal: '10240',
          truth: '1024*log(1024, 2)',
        },
        {
          id: 'yt-x0',
          prompt: R`What is {{X_0|X 0}}, the first DFT coefficient of {{x=(3,1,4,1,5)|x equals 3, 1, 4, 1, 5}}?`,
          answer: { kind: 'numeric', value: 14, absTol: 1e-9 },
          hints: ['e⁰ = 1 for every term.', 'X₀ = Σ xₙ.', '3 + 1 + 4 + 1 + 5.'],
          solution: [{ tex: R`X_0=14`, say: 'X 0 equals 14', why: 'N times the mean: the DC component.' }],
          solutionFinal: '14',
          truth: '3 + 1 + 4 + 1 + 5',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-dft',
        title: 'The DFT as a matrix',
        prompt: 'Write `dft(x)` computing the DFT of a 1D array by building the Fourier matrix F[k, n] = exp(−2πikn/N) and returning F @ x. Check it against np.fft.fft.',
        starter: 'import numpy as np\n\ndef dft(x):\n    return np.asarray(x, complex)\n',
        solution: 'import numpy as np\n\ndef dft(x):\n    x = np.asarray(x, complex)\n    N = len(x)\n    k = np.arange(N)\n    F = np.exp(-2j * np.pi * np.outer(k, k) / N)\n    return F @ x\n',
        tests: ['import numpy as np', 'def test_small():', '    assert np.allclose(dft([1, 2, 3, 4]), [10, -2 + 2j, -2, -2 - 2j])', 'def test_random():', '    x = np.random.default_rng(0).standard_normal(37)', '    assert np.allclose(dft(x), np.fft.fft(x))'].join('\n'),
        hints: ['k = np.arange(N).', 'np.outer(k, k) gives all products kn.', 'F = exp(−2πi·kn/N); return F @ x.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to find the dominant frequency of a sampled signal.',
      template: "import numpy as np\nfs = 500.0\nt = np.arange(0, 2.0, 1 / fs)\nx = np.sin(2 * np.pi * 37 * t)\nX = np.fft.⟦a⟧(x)\nf = np.fft.rfftfreq(len(x), ⟦b⟧)\nfpeak = f[np.argmax(np.abs(X))]\n",
      blanks: [
        { id: 'a', answers: ['rfft'], check: 'exact', width: 5, hint: 'Real input, positive frequencies.' },
        { id: 'b', answers: ['1 / fs', '1/fs', '1.0 / fs'], check: 'exact', width: 7, hint: 'The sample spacing.' },
      ],
      tests: ['def test_peak():', '    assert abs(fpeak - 37) < 1e-9', '    assert abs(f[1] - 0.5) < 1e-12'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Telecom', title: 'OFDM in Wi-Fi and 4G/5G', text: 'Data ride on hundreds of carriers created and separated by FFTs in every phone.' },
        { field: 'Audio', title: 'Tuners and codecs', text: 'Pitch detection and MP3/AAC compression run on short-time FFTs.' },
        { field: 'Science', title: 'Spectral analysis', text: 'Tides, sunspots, heartbeats and vibrations are analysed by their power spectra.' },
        { field: 'Simulation', title: 'Fast solvers', text: 'FFT-based Poisson solvers and particle-mesh methods power cosmology and chemistry codes.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-alias',
          title: 'Aliased frequency',
          difficulty: 'easy',
          prompt: 'Write `alias_freq(f, fs)` returning the apparent frequency in [0, fs/2] of a sinusoid of frequency f sampled at rate fs.',
          starter: 'def alias_freq(f, fs):\n    return f\n',
          solution: 'def alias_freq(f, fs):\n    r = f % fs\n    return min(r, fs - r)\n',
          tests: ['def test_values():', '    assert alias_freq(90, 100) == 10', '    assert alias_freq(30, 100) == 30', '    assert alias_freq(70, 100) == 30', '    assert alias_freq(250, 100) == 50', '    assert alias_freq(310, 100) == 10'].join('\n'),
          hints: ['Reduce f modulo fs.', 'Values above fs/2 fold back: fs − r.', 'Take the smaller of r and fs − r.'],
        },
        {
          id: 'pb-bins',
          title: 'Bin frequencies',
          difficulty: 'easy',
          prompt: 'Write `bin_freqs(N, fs)` returning a NumPy array of the frequencies of the rfft bins (0, fs/N, …, up to fs/2), matching np.fft.rfftfreq(N, 1/fs), without calling it.',
          starter: 'import numpy as np\n\ndef bin_freqs(N, fs):\n    return np.arange(N) * fs\n',
          solution: 'import numpy as np\n\ndef bin_freqs(N, fs):\n    return np.arange(N // 2 + 1) * fs / N\n',
          tests: ['import numpy as np', 'def test_even():', '    assert np.allclose(bin_freqs(8, 100), np.fft.rfftfreq(8, 1 / 100))', 'def test_odd():', '    assert np.allclose(bin_freqs(9, 50), np.fft.rfftfreq(9, 1 / 50))'].join('\n'),
          hints: ['There are N//2 + 1 rfft bins.', 'Bin k is at k·fs/N.', 'np.arange(N // 2 + 1).'],
        },
        {
          id: 'pb-fft',
          title: 'Recursive radix-2 FFT',
          difficulty: 'medium',
          prompt: 'Write `fft(x)` for len(x) a power of 2, recursively: split into even and odd samples, transform each, and combine with Xₖ = Eₖ + wᵏOₖ, Xₖ₊N/2 = Eₖ − wᵏOₖ, w = e^(−2πi/N). Return a complex NumPy array.',
          starter: 'import numpy as np\n\ndef fft(x):\n    return np.fft.ifft(x)\n',
          solution: 'import numpy as np\n\ndef fft(x):\n    x = np.asarray(x, complex)\n    N = len(x)\n    if N == 1:\n        return x.copy()\n    E = fft(x[0::2])\n    O = fft(x[1::2])\n    w = np.exp(-2j * np.pi * np.arange(N // 2) / N)\n    return np.concatenate([E + w * O, E - w * O])\n',
          tests: ['import numpy as np', 'def test_match():', '    x = np.random.default_rng(0).standard_normal(256)', '    assert np.allclose(fft(x), np.fft.fft(x))', 'def test_small():', '    assert np.allclose(fft([1, 2, 3, 4]), [10, -2 + 2j, -2, -2 - 2j])', '    assert np.allclose(fft([5]), [5])'].join('\n'),
          hints: ['Base case: size 1 returns itself.', 'E = fft(x[0::2]), O = fft(x[1::2]).', 'Twiddles w = exp(−2πik/N) for k < N/2; concatenate E + wO and E − wO.'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 / Gilbert Strang lectures', item: 'Lecture on the Fourier matrix and the FFT, with problem set exercises', why: 'The DFT as linear algebra.' },
        { source: 'Steven W. Smith, “The Scientist and Engineer’s Guide to Digital Signal Processing” (free online)', item: 'Chapters 3 (ADC and DAC, sampling), 8–9 (DFT and its applications), 12 (FFT)', why: 'Practical explanations with exercises.' },
        { source: 'Reducible / 3Blue1Brown (YouTube)', item: '“The Fast Fourier Transform (FFT): Most Ingenious Algorithm Ever?”', why: 'The divide-and-conquer idea visualised.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does the DFT compute from N samples, what limits do sampling rate and record length set, and why is the FFT so important? Use the words "Nyquist", "aliasing" and "leakage".',
      quiz: [
        { id: 'qz-neg', prompt: 'For N = 8 real samples, bin k = 6 corresponds to…', answer: { kind: 'mc', options: ['A higher frequency than bin 4', 'The negative frequency −2·fₛ/N', 'Noise', 'Zero'], correct: 1 }, explain: 'Bins above N/2 wrap to negative frequencies: k − N = −2.' },
        { id: 'qz-pad', prompt: 'Zero padding a record before the FFT…', answer: { kind: 'mc', options: ['Improves true frequency resolution', 'Interpolates the spectrum without adding information', 'Removes aliasing', 'Removes leakage'], correct: 1 }, explain: 'Resolution is set by the record length.' },
        { id: 'qz-cost', prompt: 'Doubling N makes an FFT take about…', answer: { kind: 'mc', options: ['Twice as long (a little more)', 'Four times as long', 'The same time', 'Eight times as long'], correct: 0 }, explain: 'N log N: 2N log 2N ≈ 2·N log N.' },
      ],
    },
  ],
};

export default topic;
