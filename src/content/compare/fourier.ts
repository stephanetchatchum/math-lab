import type { CompareTable } from '../types';

const tables: CompareTable[] = [
  {
    id: 'fourier-family',
    title: 'The Fourier family',
    intro: 'Four versions of the same idea, depending on whether the signal is periodic and whether it is continuous or sampled.',
    head: ['Tool', 'Signal', 'Frequencies', 'Formula', 'Topic'],
    rows: [
      ['Fourier series', 'Continuous, periodic', 'Discrete harmonics n = 0, ±1, …', '{{c_n=\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}fe^{-inx}dx|c n equals 1 over 2 pi times the integral of f e to the minus i n x}}', '5.3'],
      ['Fourier transform', 'Continuous, not periodic', 'Continuous ω', '{{\\hat f(\\omega)=\\int fe^{-i\\omega t}dt|f hat equals the integral of f e to the minus i omega t}}', '5.4'],
      ['DFT', 'N samples (treated as one period)', 'N bins, spacing fₛ/N', '{{X_k=\\sum x_ne^{-2\\pi ikn/N}|X k equals the sum of x n e to the minus 2 pi i k n over N}}', '5.5'],
      ['FFT', 'Same as DFT', 'Same as DFT', 'An algorithm: O(N log N) instead of O(N²)', '5.5'],
    ],
  },
  {
    id: 'domains',
    title: 'Time domain ↔ frequency domain',
    intro: 'Operations that are hard in one domain are often easy in the other.',
    head: ['In time (or space)', 'In frequency'],
    rows: [
      ['Shift by t₀', 'Multiply by {{e^{-i\\omega t_0}|e to the minus i omega t 0}} (phase only)'],
      ['Differentiate', 'Multiply by {{i\\omega|i omega}}'],
      ['Convolve (blur, echo, filter)', 'Multiply'],
      ['Multiply (window, modulate)', 'Convolve'],
      ['Narrow pulse', 'Wide spectrum (and vice versa)'],
      ['Jump or corner', 'Slowly decaying coefficients (1/n or 1/n²)'],
      ['Sample at rate fₛ', 'Spectrum repeats every fₛ: aliasing above fₛ/2'],
      ['Energy ∫|f|²', 'Same energy (Parseval / Plancherel)'],
    ],
  },
  {
    id: 'complex-forms',
    title: 'Complex numbers: which form when',
    intro: 'Rectangular for adding, polar for multiplying.',
    head: ['Task', 'Best form', 'Why'],
    rows: [
      ['Add or subtract', 'a + bi', 'Componentwise, like vectors'],
      ['Multiply or divide', '{{re^{i\\theta}|r e to the i theta}}', 'Lengths multiply, angles add'],
      ['Powers and roots', '{{re^{i\\theta}|r e to the i theta}}', 'De Moivre: rⁿe^(inθ); n roots spaced 2π/n'],
      ['Sinusoids at one frequency', 'Phasor {{Ae^{i\\varphi}|A e to the i phi}}', 'Calculus becomes algebra: d/dt → iω'],
      ['Circuits (AC)', 'Impedances R, iωL, 1/(iωC)', 'Complex Ohm’s law V = ZI'],
    ],
  },
];
export default tables;
