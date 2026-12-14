/**
 * Practice skills for Course 3: Differential equations.
 */
import { choice, numeric } from '../build';
import { frac, m, n, wl } from '../fmt';
import type { Skill } from '../types';

const R = String.raw;
const tm = (A: number[][]) => R`\begin{pmatrix}${A.map((r) => r.join('&')).join(R`\\`)}\end{pmatrix}`;

export const odeSkills: Skill[] = [
  // ------------------------------------------------------------------ intro
  {
    id: 'de-intro.order',
    topic: 'de-intro',
    name: 'Order and linearity',
    gen: (r) => {
      const c = r.pick([
        { eq: R`y''+3y'+2y=\sin t`, right: 'Second order, linear' },
        { eq: R`y'=y^{2}-t`, right: 'First order, nonlinear' },
        { eq: R`y'''+ty=0`, right: 'Third order, linear' },
        { eq: R`y''+\sin y=0`, right: 'Second order, nonlinear' },
        { eq: R`t^{2}y'+y=e^{t}`, right: 'First order, linear' },
        { eq: R`y'\,y''=1`, right: 'Second order, nonlinear' },
      ]);
      const all = ['First order, linear', 'First order, nonlinear', 'Second order, linear', 'Second order, nonlinear', 'Third order, linear'];
      return choice(r, {
        prompt: `Classify ${m(c.eq)}.`,
        correct: c.right,
        wrong: r.sample(all.filter((x) => x !== c.right), 3).map((x) => ({ text: x, say: 'Order = highest derivative. Linear = y and its derivatives appear only to the first power, not multiplied together or inside functions (coefficients may depend on t).' })),
        hint: 'Find the highest derivative; then check whether y, y′, … appear only linearly.',
        solution: [wl(c.eq, c.right + '.')],
      });
    },
  },
  {
    id: 'de-intro.ivp',
    topic: 'de-intro',
    name: 'Using an initial condition',
    gen: (r) => {
      const k = r.nz(-3, 3), y0 = r.nz(-6, 6), c = r.int(-4, 4);
      // y = C e^{kt} + c solves y' = k(y - c)
      return numeric({
        prompt: `${m(`y=Ce^{${k}t}+${n(c, true)}`)} solves ${m(`y'=${k}(y-${n(c, true)})`)}. Find C so that ${m(`y(0)=${y0}`)}.`,
        value: y0 - c,
        truth: `${y0} - (${c})`,
        hint: 'Substitute t = 0: e⁰ = 1.',
        solution: [wl(`y(0)=C+${n(c, true)}=${y0}`, 'Set t = 0.'), wl(`C=${y0 - c}`, 'Solve.')],
        mistakes: [{ value: y0, say: `y(0) = C + ${c}, not C: subtract ${c}.` }],
      });
    },
  },
  {
    id: 'de-intro.euler',
    topic: 'de-intro',
    name: 'One step of Euler’s method',
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.int(-3, 3), y0 = r.int(-4, 4), t0 = r.int(0, 2);
      const h = r.pick([0.1, 0.5, 0.2]);
      const f = a * t0 + b * y0;
      const y1 = y0 + h * f;
      return numeric({
        prompt: `Take one Euler step of size ${m(`h=${h}`)} for ${m(`y'=${a}t+${n(b, true)}y`)} from ${m(`(t_0,y_0)=(${t0},${y0})`)}. What is ${m('y_1')}?`,
        value: y1,
        truth: `${y0} + Rational(${Math.round(h * 10)}, 10)*(${a}*${t0} + (${b})*(${y0}))`,
        hint: R`{{y_1=y_0+h\,f(t_0,y_0)|y 1 equals y 0 plus h times the slope at the start}}.`,
        solution: [wl(`f(${t0},${y0})=${f}`, 'Slope at the start.'), wl(`y_1=${y0}+${h}\\cdot${n(f, true)}=${y1}`, 'Follow the tangent for one step.')],
        mistakes: [{ value: h * f, say: 'Euler adds the step to the current value: y₁ = y₀ + h f.' }],
      });
    },
  },
  {
    id: 'de-intro.equilibrium',
    topic: 'de-intro',
    name: 'Equilibria and their stability',
    gen: (r) => {
      const p = r.int(-3, 1);
      const q = p + r.int(1, 4);
      const sgn = r.sign();
      const askStable = r.u() < 0.5;
      // y' = sgn (y - p)(y - q): for sgn = +1 the smaller root p is stable
      const stable = sgn > 0 ? p : q;
      const unstable = sgn > 0 ? q : p;
      const f = `${sgn < 0 ? '-' : ''}(y${p > 0 ? `-${p}` : p < 0 ? `+${-p}` : ''})(y${q > 0 ? `-${q}` : q < 0 ? `+${-q}` : ''})`;
      return numeric({
        prompt: `${m(`y'=${f}`)} has two equilibria. Which one is ${askStable ? 'stable' : 'unstable'}?`,
        value: askStable ? stable : unstable,
        truth: `${askStable ? stable : unstable}`,
        hint: 'Find where y′ = 0, then check the sign of y′ on each side (phase line): arrows pointing in mean stable.',
        solution: [wl(`y=${p},\\ y=${q}`, 'Equilibria where the right side is 0.'), wl(R`\text{stable: }y=${stable},\ \text{unstable: }y=${unstable}`, sgn > 0 ? 'Between the roots y′ < 0, outside y′ > 0.' : 'Between the roots y′ > 0, outside y′ < 0.')],
        mistakes: [{ value: askStable ? unstable : stable, say: 'Check the sign of y′ just above and below each equilibrium. Stable: solutions on both sides move towards it.' }],
      });
    },
  },
  // ------------------------------------------------------------------ first order
  {
    id: 'de-first.growth',
    topic: 'de-first',
    name: 'Exponential growth and decay',
    gen: (r) => {
      const y0 = 10 * r.int(1, 20), T = r.int(1, 10), k = r.int(1, 3);
      const grow = r.u() < 0.5;
      // doubling or halving time T; ask value after k·T
      const v = grow ? y0 * 2 ** k : y0 / 2 ** k;
      return numeric({
        prompt: `A quantity obeys ${m("y'=ry")} with ${m(`y(0)=${y0}`)} and ${grow ? 'doubles' : 'halves'} every ${T} hours. What is y after ${k * T} hours?`,
        value: v,
        truth: `${y0}*${grow ? 2 : 'Rational(1,2)'}**${k}`,
        hint: `${k * T} hours is ${k} ${grow ? 'doubling' : 'halving'} times.`,
        solution: [wl(R`y=${y0}\cdot${grow ? 2 : R`\left(\tfrac12\right)`}^{${k}}=${v}`, 'y = y₀eʳᵗ multiplies by the same factor every period.')],
        mistakes: [{ value: grow ? y0 * (1 + k) : y0 * Math.max(0, 1 - k / 2), say: 'Exponential change multiplies by a fixed factor each period; it does not add a fixed amount.' }],
      });
    },
  },
  {
    id: 'de-first.linear',
    topic: 'de-first',
    name: 'Linear first-order ODEs and steady states',
    gen: (r) => {
      const a = r.int(1, 5), b = r.nz(-6, 6) * a, y0 = r.int(-5, 5);
      const ss = b / a;
      const ask = r.pick(['ss', 'C'] as const);
      return numeric({
        prompt: `${m(`y'+${a}y=${b}`)} with ${m(`y(0)=${y0}`)} has solution ${m(`y=${ss}+Ce^{-${a}t}`)}. ${ask === 'ss' ? 'What value does y approach as t → ∞?' : 'Find C.'}`,
        value: ask === 'ss' ? ss : y0 - ss,
        truth: ask === 'ss' ? `limit(${ss} + ${y0 - ss}*exp(-${a}*Symbol('t')), Symbol('t'), oo)` : `${y0} - ${ss}`,
        hint: ask === 'ss' ? 'The exponential term dies away; the steady state solves y′ = 0.' : 'Substitute t = 0.',
        solution: ask === 'ss' ? [wl(`${a}y=${b}\\Rightarrow y=${ss}`, 'Steady state: set y′ = 0.')] : [wl(`${y0}=${ss}+C\\Rightarrow C=${y0 - ss}`, 'Initial condition.')],
        mistakes: ask === 'ss' ? [{ value: y0, say: 'The initial value is forgotten exponentially fast; the long-run value is the steady state b/a.' }] : [{ value: y0, say: `C = y(0) − ${ss}.` }],
      });
    },
  },
  {
    id: 'de-first.separable',
    topic: 'de-first',
    name: 'Separable equations',
    gen: (r) => {
      const k = r.int(1, 3), y0 = r.int(1, 5);
      const t1 = r.int(1, 2);
      // y' = k t y  →  y = y0 e^{k t²/2}
      const v = y0 * Math.exp((k * t1 * t1) / 2);
      return numeric({
        prompt: `Solve ${m(`y'=${k === 1 ? '' : k}ty`)} with ${m(`y(0)=${y0}`)} and give ${m(`y(${t1})`)}.`,
        value: v,
        typed: `${y0}*e^(${k * t1 * t1}/2)`,
        tex: R`${y0}e^{${frac(k * t1 * t1, 2).tex}}`,
        truth: `${y0}*exp(Rational(${k * t1 * t1}, 2))`,
        relTol: 2e-3,
        hint: R`Separate: {{\frac{dy}{y}=${k}t\,dt|d y over y equals ${k} t d t}}, integrate both sides.`,
        solution: [wl(R`\ln y=\tfrac{${k}}{2}t^{2}+c\Rightarrow y=${y0}e^{${k}t^{2}/2}`, 'Integrate and use y(0).'), wl(R`y(${t1})=${y0}e^{${frac(k * t1 * t1, 2).tex}}\approx${v.toFixed(3)}`, 'Evaluate.')],
        mistakes: [{ value: y0 * Math.exp(k * t1), say: 'Integrate the t side too: ∫ k t dt = k t²/2.' }],
      });
    },
  },
  {
    id: 'de-first.logistic',
    topic: 'de-first',
    name: 'Logistic growth',
    gen: (r) => {
      const K = 100 * r.int(2, 20), rr = r.pick([0.5, 1, 2]);
      const ask = r.pick(['K', 'max'] as const);
      return numeric({
        prompt: `A population follows ${m(R`P'=${rr}P\left(1-\frac{P}{${K}}\right)`)}. ${ask === 'K' ? 'What value does P approach (from a small positive start)?' : 'At what population is it growing fastest?'}`,
        value: ask === 'K' ? K : K / 2,
        truth: ask === 'K' ? `${K}` : `${K}/2`,
        hint: ask === 'K' ? 'The carrying capacity is the stable equilibrium.' : 'Maximise the right-hand side rP(1 − P/K) over P.',
        solution: ask === 'K' ? [wl(`P=${K}`, 'Stable equilibrium (the carrying capacity).')] : [wl(R`\frac{d}{dP}\Big[P\Big(1-\frac{P}{${K}}\Big)\Big]=1-\frac{2P}{${K}}=0\Rightarrow P=${K / 2}`, 'Half the carrying capacity.')],
        mistakes: ask === 'K' ? [{ value: 0, say: 'P = 0 is an equilibrium but unstable: a small positive population grows away from it.' }] : [{ value: K, say: 'At P = K growth stops. Growth is fastest at K/2.' }],
      });
    },
  },
  // ------------------------------------------------------------------ second order
  {
    id: 'de-second.roots',
    topic: 'de-second',
    name: 'Characteristic equation and damping type',
    gen: (r) => {
      const m0 = 1, k = r.int(1, 9) ** 2;
      const crit = 2 * Math.sqrt(k);
      const kind = r.pick(['under', 'critical', 'over'] as const);
      const c = kind === 'critical' ? crit : kind === 'under' ? r.int(0, Math.max(0, crit - 1)) : crit + r.int(1, 5);
      const right = { under: 'Underdamped: oscillates while decaying', critical: 'Critically damped', over: 'Overdamped: no oscillation' }[kind];
      return choice(r, {
        prompt: `Classify the motion of ${m(`y''+${c}y'+${k}y=0`)}.`,
        correct: right,
        wrong: ['Underdamped: oscillates while decaying', 'Critically damped', 'Overdamped: no oscillation'].filter((x) => x !== right).map((x) => ({ text: x, say: R`Compare c² with 4mk: {{c^{2}<4mk|c squared less than 4 m k}} under, = critical, > over.` })),
        hint: R`Roots of {{r^{2}+cr+k=0|r squared plus c r plus k equals 0}}: look at the discriminant c² − 4k.`,
        solution: [wl(`c^{2}-4k=${c * c}-${4 * k}=${c * c - 4 * k * m0}`, kind === 'under' ? 'Negative: complex roots, decaying oscillation.' : kind === 'critical' ? 'Zero: repeated root.' : 'Positive: two real negative roots.')],
      });
    },
  },
  {
    id: 'de-second.frequency',
    topic: 'de-second',
    name: 'Natural frequency',
    gen: (r) => {
      const mm = r.pick([1, 2, 4, 0.5]), w = r.int(1, 10);
      const k = mm * w * w;
      return numeric({
        prompt: `A mass of ${mm} kg on a spring with ${m(`k=${k}`)} N/m. What is its natural angular frequency (rad/s)?`,
        value: w,
        truth: `sqrt(${k}/${mm})`,
        hint: R`{{\omega_0=\sqrt{k/m}|omega 0 equals root k over m}}.`,
        solution: [wl(R`\omega_0=\sqrt{${k}/${mm}}=${w}`, 'From m y″ + k y = 0.')],
        mistakes: [{ value: Math.sqrt(mm / k), say: 'Upside down: ω₀ = √(k/m) — stiffer springs oscillate faster.' }, { value: k / mm, say: 'Take the square root: ω₀² = k/m.' }],
      });
    },
  },
  {
    id: 'de-second.damping',
    topic: 'de-second',
    name: 'Damping ratio',
    prereqs: ['de-second.frequency'],
    gen: (r) => {
      const mm = r.pick([1, 2, 4]), k = mm * r.pick([1, 4, 9, 16, 25]), c = r.int(1, 12);
      const z = c / (2 * Math.sqrt(mm * k));
      const f = frac(c, 2 * Math.sqrt(mm * k));
      return numeric({
        prompt: `Find the damping ratio ${m(R`\zeta=\frac{c}{2\sqrt{mk}}`)} for ${m(`m=${mm},\\ c=${c},\\ k=${k}`)}.`,
        value: z,
        typed: f.text,
        tex: f.tex,
        truth: `${c}/(2*sqrt(${mm * k}))`,
        hint: `√(mk) = √${mm * k} = ${Math.sqrt(mm * k)}.`,
        solution: [wl(R`\zeta=\frac{${c}}{2\cdot${Math.sqrt(mm * k)}}=${f.tex}`, z < 1 ? 'Below 1: underdamped.' : z === 1 ? 'Exactly 1: critical.' : 'Above 1: overdamped.')],
      });
    },
  },
  {
    id: 'de-second.forced',
    topic: 'de-second',
    name: 'Particular solutions and resonance',
    gen: (r) => {
      const w0 = r.int(2, 6), w = r.int(1, 7), F = r.nz(-12, 12);
      if (w === w0)
        return choice(r, {
          prompt: `What happens to ${m(`y''+${w0 * w0}y=${F}\\cos(${w}t)`)} over time?`,
          correct: 'Resonance: the amplitude grows without bound',
          wrong: [{ text: 'It settles to a steady oscillation', say: `The forcing frequency ${w} equals the natural frequency √${w0 * w0} = ${w0}: undamped resonance.` }, 'It decays to zero', 'It stays bounded but chaotic'],
          hint: 'Compare the forcing frequency with the natural frequency.',
          solution: [wl(R`\omega=\omega_0=${w0}`, 'Forcing at the natural frequency: the particular solution is t sin(ω₀t), growing linearly.')],
        });
      const A = frac(F, w0 * w0 - w * w);
      return numeric({
        prompt: `Find A so that ${m(`y_p=A\\cos(${w}t)`)} solves ${m(`y''+${w0 * w0}y=${F}\\cos(${w}t)`)}.`,
        value: A.value,
        typed: A.text,
        tex: A.tex,
        truth: `Rational(${F}, ${w0 * w0} - ${w * w})`,
        hint: R`Substitute: {{y_p''=-${w * w}A\cos(${w}t)|y p double prime equals minus ${w * w} A cosine}}.`,
        solution: [wl(R`(-${w * w}+${w0 * w0})A=${F}`, 'Collect the cosine terms.'), wl(`A=${A.tex}`, 'Divide.')],
        mistakes: [{ value: F / (w0 * w0), say: `y_p″ contributes too: (ω₀² − ω²)A = F with ω² = ${w * w}.` }],
      });
    },
  },
  // ------------------------------------------------------------------ systems
  {
    id: 'de-systems.classify',
    topic: 'de-systems',
    name: 'Classifying equilibria of linear systems',
    prereqs: ['la-eigen.tracedet'],
    gen: (r) => {
      const c = r.pick([
        { A: [[1, 2], [3, -1]], right: 'Saddle' },
        { A: [[-2, 0], [0, -3]], right: 'Stable node' },
        { A: [[2, 1], [0, 3]], right: 'Unstable node' },
        { A: [[-1, -4], [4, -1]], right: 'Stable spiral' },
        { A: [[1, -3], [3, 1]], right: 'Unstable spiral' },
        { A: [[0, 2], [-2, 0]], right: 'Centre' },
        { A: [[-3, 1], [1, -3]], right: 'Stable node' },
        { A: [[0, 1], [-5, -2]], right: 'Stable spiral' },
      ]);
      const tr = c.A[0][0] + c.A[1][1], det = c.A[0][0] * c.A[1][1] - c.A[0][1] * c.A[1][0];
      const all = ['Saddle', 'Stable node', 'Unstable node', 'Stable spiral', 'Unstable spiral', 'Centre'];
      return choice(r, {
        prompt: `Classify the equilibrium of ${m(R`\mathbf x'=${tm(c.A)}\mathbf x`)}.`,
        correct: c.right,
        wrong: r.sample(all.filter((x) => x !== c.right), 3).map((x) => ({ text: x, say: 'Use τ = trace and Δ = det: Δ < 0 saddle; Δ > 0 and τ² < 4Δ spiral (centre if τ = 0); otherwise node. τ < 0 stable.' })),
        hint: 'Compute trace τ and determinant Δ.',
        solution: [wl(R`\tau=${tr},\ \ \Delta=${det},\ \ \tau^{2}-4\Delta=${tr * tr - 4 * det}`, `${c.right}.`)],
      });
    },
  },
  {
    id: 'de-systems.decoupled',
    topic: 'de-systems',
    name: 'Solving a diagonal system',
    gen: (r) => {
      const a = r.nz(-2, 2), x0 = r.nz(-4, 4), t = r.int(1, 2);
      const v = x0 * Math.exp(a * t);
      return numeric({
        prompt: `${m(R`\mathbf x'=\begin{pmatrix}${a}&0\\0&${r.nz(-3, 3)}\end{pmatrix}\mathbf x`)} with ${m(`x_1(0)=${x0}`)}. Find ${m(`x_1(${t})`)}.`,
        value: v,
        typed: `${x0}*e^(${a * t})`,
        tex: R`${x0}e^{${a * t}}`,
        truth: `${x0}*exp(${a * t})`,
        relTol: 2e-3,
        hint: 'A diagonal system splits into separate equations: x₁′ = a x₁.',
        solution: [wl(R`x_1(t)=${x0}e^{${a}t}`, 'Uncoupled exponential.'), wl(R`x_1(${t})=${x0}e^{${a * t}}\approx${v.toFixed(3)}`, 'Evaluate.')],
      });
    },
  },
  // ------------------------------------------------------------------ nonlinear
  {
    id: 'de-nonlinear.fixedpoints',
    topic: 'de-nonlinear',
    name: 'Fixed points',
    gen: (r) => {
      const a = r.int(1, 4), b = r.int(1, 4);
      // x' = x(a - x) , nonzero fixed point a; or logistic map x_{n+1} = r x (1-x): fixed point 1 - 1/r
      const kind = r.pick(['ode', 'map'] as const);
      if (kind === 'ode')
        return numeric({ prompt: `Find the non-zero fixed point of ${m(`x'=x(${a}-${b === 1 ? '' : b}x)`)}.`, value: a / b, typed: frac(a, b).text, tex: frac(a, b).tex, truth: `Rational(${a}, ${b})`, hint: 'Set the right-hand side to 0.', solution: [wl(`${a}-${b}x=0\\Rightarrow x=${frac(a, b).tex}`, 'The other factor gives x = 0.')], mistakes: [{ value: a, say: `Solve ${a} − ${b}x = 0: divide by ${b}.` }] });
      const rr = r.pick([2, 2.5, 3, 4]);
      const f = frac(rr * 2 - 2, rr * 2);
      return numeric({ prompt: `Find the non-zero fixed point of the logistic map ${m(`x_{n+1}=${rr}x_n(1-x_n)`)}.`, value: 1 - 1 / rr, typed: f.text, tex: f.tex, truth: `1 - 1/Rational(${rr * 2}, 2)`, hint: R`Solve {{x=rx(1-x)|x equals r x times 1 minus x}} with x ≠ 0.`, solution: [wl(R`1=${rr}(1-x)\Rightarrow x=1-\tfrac{1}{${rr}}=${f.tex}`, 'Divide by x.')], mistakes: [{ value: 1 / rr, say: 'x = 1 − 1/r, not 1/r.' }] });
    },
  },
  {
    id: 'de-nonlinear.stability',
    topic: 'de-nonlinear',
    name: 'Stability by linearisation',
    prereqs: ['de-nonlinear.fixedpoints', 'calc-rules.power'],
    gen: (r) => {
      const a = r.int(1, 5);
      const at = r.pick([0, a]);
      // x' = x(a - x): f'(x) = a - 2x
      const slope = a - 2 * at;
      return choice(r, {
        prompt: `For ${m(`x'=x(${a}-x)`)}, is the fixed point ${m(`x=${at}`)} stable or unstable?`,
        correct: slope < 0 ? 'Stable' : 'Unstable',
        wrong: [{ text: slope < 0 ? 'Unstable' : 'Stable', say: 'Linearise: the sign of f′ at the fixed point decides. f′ < 0 stable, f′ > 0 unstable.' }],
        hint: R`Compute {{f'(x^*)|f prime at the fixed point}} for f(x) = x(${a} − x).`,
        solution: [wl(`f'(x)=${a}-2x,\\ \\ f'(${at})=${slope}`, slope < 0 ? 'Negative: perturbations decay.' : 'Positive: perturbations grow.')],
      });
    },
  },
  {
    id: 'de-nonlinear.jacobian',
    topic: 'de-nonlinear',
    name: 'Jacobian at a fixed point',
    prereqs: ['calc-partials.evaluate'],
    gen: (r) => {
      const a = r.int(1, 3), b = r.int(1, 3);
      // Lotka–Volterra x' = x(a - y), y' = y(x - b); coexistence point (b, a); J = [[0, -b], [a, 0]], det = ab
      const ask = r.pick(['det', 'tr'] as const);
      return numeric({
        prompt: `${m(`x'=x(${a}-y),\\ y'=y(x-${b})`)} has a fixed point at ${m(`(${b},${a})`)}. What is the ${ask === 'det' ? 'determinant' : 'trace'} of the Jacobian there?`,
        value: ask === 'det' ? a * b : 0,
        truth: ask === 'det' ? `Matrix([[${a}-${a}, -${b}], [${a}, ${b}-${b}]]).det()` : `0`,
        hint: R`Jacobian {{J=\begin{pmatrix}a-y&-x\\y&x-b\end{pmatrix}|J has entries a minus y, minus x, y, x minus b}}; substitute the point.`,
        solution: [wl(R`J(${b},${a})=${tm([[0, -b], [a, 0]])}`, 'Diagonal entries vanish at the fixed point.'), wl(ask === 'det' ? `\\det J=${a * b}` : `\\operatorname{tr}J=0`, 'Trace 0, det > 0: a centre in the linearisation (predator–prey cycles).')],
      });
    },
  },
  // ------------------------------------------------------------------ PDEs
  {
    id: 'de-pdeintro.classify',
    topic: 'de-pdeintro',
    name: 'Classifying second-order PDEs',
    gen: (r) => {
      const A = r.int(1, 3), C = r.int(-3, 4);
      const B = r.int(-3, 3);
      const disc = B * B - A * C;
      const right = disc < 0 ? 'Elliptic' : disc === 0 ? 'Parabolic' : 'Hyperbolic';
      const mid = 2 * B;
      return choice(r, {
        prompt: `Classify ${m(`${A}u_{xx}${mid === 0 ? '' : mid > 0 ? `+${mid}u_{xy}` : `${mid}u_{xy}`}${C === 0 ? '' : C > 0 ? `+${C}u_{yy}` : `${C}u_{yy}`}=0`)}.`,
        correct: right,
        wrong: ['Elliptic', 'Parabolic', 'Hyperbolic'].filter((x) => x !== right).map((x) => ({ text: x, say: 'Use B² − AC where the u_xy coefficient is 2B: negative elliptic, zero parabolic, positive hyperbolic.' })),
        hint: 'Write the equation as A u_xx + 2B u_xy + C u_yy and compute B² − AC.',
        solution: [wl(`B^{2}-AC=${B * B}-${A * C}=${disc}`, `${right}.`)],
      });
    },
  },
  {
    id: 'de-pdeintro.difference',
    topic: 'de-pdeintro',
    name: 'Second differences',
    gen: (r) => {
      const u = [r.int(-5, 9), r.int(-5, 9), r.int(-5, 9)], h = r.pick([1, 0.5, 0.1]);
      const v = (u[0] - 2 * u[1] + u[2]) / (h * h);
      return numeric({
        prompt: `Grid values ${m(u.join(',\\ '))} at spacing ${m(`h=${h}`)}. Estimate ${m('u_{xx}')} at the middle point.`,
        value: v,
        truth: `(${u[0]} - 2*(${u[1]}) + (${u[2]}))/Rational(${Math.round(h * 10)}, 10)**2`,
        hint: R`{{\frac{u_{i+1}-2u_i+u_{i-1}}{h^{2}}|u i plus 1 minus 2 u i plus u i minus 1, over h squared}}.`,
        solution: [wl(R`\frac{${u[2]}-2\cdot${n(u[1], true)}+${n(u[0], true)}}{${h}^{2}}=${v}`, 'Central second difference.')],
        mistakes: [{ value: u[0] - 2 * u[1] + u[2], say: 'Divide by h².' }],
      });
    },
  },
  {
    id: 'de-heat.decay',
    topic: 'de-heat',
    name: 'Heat-equation mode decay',
    gen: (r) => {
      const nn = r.int(1, 4), L = r.pick([1, 2]), alpha = r.pick([1, 2, 0.5]);
      const rate = alpha * ((nn * Math.PI) / L) ** 2;
      return numeric({
        prompt: `For ${m(`u_t=${alpha}u_{xx}`)} on ${m(`[0,${L}]`)} with zero ends, the mode ${m(`\\sin(${nn}\\pi x/${L})`)} decays like ${m('e^{-\\lambda t}')}. Find λ.`,
        value: rate,
        typed: `${alpha}*(${nn}*pi/${L})^2`,
        tex: R`${alpha}\left(\frac{${nn}\pi}{${L}}\right)^{2}`,
        truth: `${alpha}*(${nn}*pi/${L})**2`,
        relTol: 2e-3,
        hint: R`{{\lambda=\alpha(n\pi/L)^{2}|lambda equals alpha times n pi over L squared}}.`,
        solution: [wl(R`\lambda=${alpha}\left(\frac{${nn}\pi}{${L}}\right)^{2}\approx${rate.toFixed(3)}`, 'Separation of variables.')],
        mistakes: [{ value: alpha * nn * Math.PI / L, say: 'Square it: the decay rate is α(nπ/L)², so fine modes die much faster.' }],
      });
    },
  },
  {
    id: 'de-heat.ftcs',
    topic: 'de-heat',
    name: 'Explicit time-step limit',
    gen: (r) => {
      const h = r.pick([0.1, 0.05, 0.02, 0.2]), alpha = r.pick([1, 2, 0.5]);
      const dt = (h * h) / (2 * alpha);
      return numeric({
        prompt: `FTCS for ${m(`u_t=${alpha}u_{xx}`)} with ${m(`h=${h}`)}. What is the largest stable time step?`,
        value: dt,
        truth: `Rational(${Math.round(h * 100)}, 100)**2/(2*${alpha === 0.5 ? 'Rational(1,2)' : alpha})`,
        hint: R`{{\Delta t\le h^{2}/(2\alpha)|delta t at most h squared over 2 alpha}}.`,
        solution: [wl(R`\Delta t=\frac{${h}^{2}}{2\cdot${alpha}}=${dt}`, 'Halving h quarters the allowed step.')],
        mistakes: [{ value: h / (2 * alpha), say: 'The limit scales with h², not h.' }],
      });
    },
  },
  {
    id: 'de-heat.steady',
    topic: 'de-heat',
    name: 'Steady temperature in a rod',
    gen: (r) => {
      const TL = r.int(0, 50), TR = r.int(0, 100), L = r.pick([1, 2, 4, 10]), x = r.int(1, L - 1 || 1) * (L === 1 ? 0.5 : 1);
      const v = TL + ((TR - TL) * x) / L;
      return numeric({
        prompt: `A rod of length ${L} has ends held at ${TL}° and ${TR}°. What is the steady temperature at ${m(`x=${x}`)}?`,
        value: v,
        truth: `${TL} + (${TR} - ${TL})*Rational(${x * 2}, ${L * 2})`,
        hint: R`Steady means {{u_{xx}=0|u x x equals 0}}: a straight line between the end values.`,
        solution: [wl(R`${TL}+(${TR}-${TL})\frac{${x}}{${L}}=${v}`, 'Linear interpolation.')],
        mistakes: [{ value: (TL + TR) / 2, say: 'That is the middle of the rod. Interpolate at the given x.' }],
      });
    },
  },
  {
    id: 'de-wave.frequency',
    topic: 'de-wave',
    name: 'Wave speed and string frequencies',
    gen: (r) => {
      const T = r.pick([100, 400, 900, 1600]), rho = r.pick([0.01, 0.04, 0.1]), L = r.pick([0.5, 1, 0.25]), nn = r.int(1, 3);
      const c = Math.sqrt(T / rho), f = (nn * c) / (2 * L);
      return numeric({
        prompt: `A string with tension ${T} N, mass ${rho} kg/m and length ${L} m. What is the frequency of harmonic ${nn} (in Hz)?`,
        value: f,
        truth: `${nn}*sqrt(${T}/Rational(${Math.round(rho * 100)}, 100))/(2*Rational(${Math.round(L * 100)}, 100))`,
        relTol: 2e-3,
        hint: R`{{c=\sqrt{T/\rho}|c equals root T over rho}} and {{f_n=nc/(2L)|f n equals n c over 2 L}}.`,
        solution: [wl(R`c=\sqrt{${T}/${rho}}=${+c.toFixed(4)}`, 'Wave speed.'), wl(R`f_{${nn}}=\frac{${nn}\cdot${+c.toFixed(4)}}{2\cdot${L}}=${+f.toFixed(3)}`, 'Harmonic n.')],
        mistakes: [{ value: (nn * c) / L, say: 'The fundamental wavelength is 2L: f = nc/(2L).' }],
      });
    },
  },
  {
    id: 'de-wave.cfl',
    topic: 'de-wave',
    name: 'The CFL condition',
    gen: (r) => {
      const c = r.pick([1, 2, 340, 5]), h = r.pick([0.01, 0.1, 0.5]);
      const dt = h / c;
      return numeric({
        prompt: `Leapfrog for the wave equation with ${m(`c=${c}`)} and grid spacing ${m(`h=${h}`)}. What is the largest stable time step?`,
        value: dt,
        truth: `Rational(${Math.round(h * 100)}, 100)/${c}`,
        hint: R`CFL: {{c\,\Delta t/h\le1|c delta t over h at most 1}}.`,
        solution: [wl(R`\Delta t=\frac{h}{c}=${+dt.toPrecision(6)}`, 'The wave may not outrun the stencil in one step.')],
        mistakes: [{ value: (h * h) / c, say: 'For waves the limit is proportional to h (not h², as for heat).' }],
      });
    },
  },
  {
    id: 'de-wave.dalembert',
    topic: 'de-wave',
    name: 'd’Alembert’s formula',
    gen: (r) => {
      const c = r.int(1, 3), t = r.int(1, 2), x0 = r.int(-2, 2);
      const f = (s: number) => s * s; // f(x) = x²
      const v = 0.5 * (f(x0 - c * t) + f(x0 + c * t));
      return numeric({
        prompt: `A long string starts from rest with ${m('u(x,0)=x^{2}')} and wave speed ${m(`c=${c}`)}. Find ${m(`u(${x0},${t})`)}.`,
        value: v,
        truth: `Rational(1,2)*((${x0} - ${c * t})**2 + (${x0} + ${c * t})**2)`,
        hint: R`{{u=\tfrac12[f(x-ct)+f(x+ct)]|u equals half of f at x minus c t plus f at x plus c t}}.`,
        solution: [wl(R`\tfrac12\big[(${x0 - c * t})^{2}+(${x0 + c * t})^{2}\big]=${v}`, 'Average of the two travelling copies.')],
        mistakes: [{ value: f(x0), say: 'The start splits into two copies travelling at ±c: evaluate f at x ∓ ct.' }],
      });
    },
  },
  {
    id: 'de-laplace.average',
    topic: 'de-laplace',
    name: 'Mean value property and Jacobi updates',
    gen: (r) => {
      const kind = r.pick(['plate', 'jacobi'] as const);
      if (kind === 'plate') {
        const e = [r.int(0, 100), r.int(0, 100), r.int(0, 100), r.int(0, 100)];
        return numeric({ prompt: `A square plate has its four edges held at ${e.join('°, ')}°. What is the steady temperature at the centre?`, value: e.reduce((a, b) => a + b, 0) / 4, truth: `(${e.join('+')})/4`, hint: 'By symmetry and superposition each edge contributes a quarter of its value at the centre.', solution: [wl(R`\tfrac14(${e.join('+')})=${e.reduce((a, b) => a + b, 0) / 4}`, 'Average of the edges.')], mistakes: [{ value: Math.max(...e), say: 'Harmonic functions have no interior extremes: the centre is the average, not the hottest edge.' }] });
      }
      const nb = [r.int(-5, 9), r.int(-5, 9), r.int(-5, 9), r.int(-5, 9)];
      return numeric({ prompt: `A Jacobi sweep for Laplace’s equation updates a point with neighbours ${nb.join(', ')}. What is its new value?`, value: nb.reduce((a, b) => a + b, 0) / 4, truth: `(${nb.join('+')})/4`, hint: 'Average of the four neighbours.', solution: [wl(R`\tfrac14(${nb.join('+')})`, 'Discrete mean value property.')] });
    },
  },
  {
    id: 'de-laplace.harmonic',
    topic: 'de-laplace',
    name: 'Recognising harmonic functions',
    prereqs: ['calc-partials.mixed'],
    gen: (r) => {
      const c = r.pick([
        { f: 'x^{2}-y^{2}', yes: true, why: '2 − 2 = 0.' },
        { f: 'x^{2}+y^{2}', yes: false, why: '2 + 2 = 4 ≠ 0.' },
        { f: 'xy', yes: true, why: '0 + 0 = 0.' },
        { f: 'e^{x}\\cos y', yes: true, why: 'eˣcos y − eˣcos y = 0.' },
        { f: 'e^{x}\\sin x', yes: false, why: 'u_yy = 0 but u_xx ≠ 0.' },
        { f: 'x^{3}-3xy^{2}', yes: true, why: '6x − 6x = 0.' },
        { f: 'x^{3}+y^{3}', yes: false, why: '6x + 6y ≠ 0.' },
      ]);
      return choice(r, {
        prompt: `Is ${m(`u=${c.f}`)} harmonic (does ${m('u_{xx}+u_{yy}=0')})?`,
        correct: c.yes ? 'Yes' : 'No',
        wrong: [{ text: c.yes ? 'No' : 'Yes', say: 'Compute u_xx and u_yy separately and add them.' }],
        hint: 'Differentiate twice in x, twice in y, and add.',
        solution: [wl(`u_{xx}+u_{yy}`, c.why)],
      });
    },
  },
];
