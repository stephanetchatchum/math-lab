/**
 * Practice skills for Course 0: Foundations.
 */
import { choice, expression, numeric } from '../build';
import { frac, m, n, poly, shift, wl } from '../fmt';
import type { Skill } from '../types';

const R = String.raw;

export const foundationsSkills: Skill[] = [
  // ------------------------------------------------------------------ algebra
  {
    id: 'f-algebra.fractions',
    topic: 'f-algebra',
    name: 'Adding and subtracting fractions',
    gen: (r) => {
      const b = r.int(2, 9), d = r.int(2, 9), a = r.nz(-7, 7), c = r.nz(-7, 7);
      const s = frac(a * d + c * b, b * d);
      return numeric({
        prompt: `Compute ${m(R`${frac(a, b).tex}+${c < 0 ? `\\left(${frac(c, d).tex}\\right)` : frac(c, d).tex}`)} and give the result as a fraction.`,
        value: s.value,
        typed: s.text,
        tex: s.tex,
        truth: `Rational(${a}, ${b}) + Rational(${c}, ${d})`,
        hint: 'Use a common denominator, such as the product of the two denominators.',
        solution: [wl(R`\frac{${a}\cdot${d}+${n(c, true)}\cdot${b}}{${b}\cdot${d}}=\frac{${a * d + c * b}}{${b * d}}`, 'Common denominator bd.'), wl(`=${s.tex}`, 'Simplify.')],
        mistakes: [{ value: (a + c) / (b + d), say: 'Fractions don’t add top-to-top and bottom-to-bottom. Rewrite both over a common denominator first.' }],
      });
    },
  },
  {
    id: 'f-algebra.exponents',
    topic: 'f-algebra',
    name: 'Laws of exponents',
    gen: (r) => {
      const a = r.int(2, 7), b = r.int(-3, 5), c = r.int(1, 6);
      const e = a + b - c;
      return expression({
        prompt: `Simplify ${m(R`\frac{x^{${a}}\cdot x^{${b}}}{x^{${c}}}`)} to a single power of x.`,
        expr: `x^(${e})`,
        tex: `x^{${e}}`,
        truth: `x**(${e})`,
        hint: R`Multiplying adds exponents; dividing subtracts them: {{x^{m}x^{n}=x^{m+n}|x to the m times x to the n equals x to the m plus n}}.`,
        solution: [wl(R`x^{${a}+${n(b, true)}-${c}}=x^{${e}}`, 'Add for the product, subtract for the quotient.')],
        mistakes: [{ expr: `x^(${a * b - c})`, say: 'When multiplying powers of the same base you add the exponents, not multiply them.' }],
      });
    },
  },
  {
    id: 'f-algebra.linear',
    topic: 'f-algebra',
    name: 'Solving linear equations',
    gen: (r) => {
      const a = r.nz(-6, 6), b = r.int(-9, 9);
      let c = r.int(-6, 6);
      if (c === a) c = a + 1;
      const d = r.int(-9, 9);
      const x = frac(d - b, a - c);
      return numeric({
        prompt: `Solve ${m(`${poly([[a, 1], [b, 0]]).tex}=${poly([[c, 1], [d, 0]]).tex}`)} for x.`,
        value: x.value,
        typed: x.text,
        tex: x.tex,
        truth: `Rational(${d} - (${b}), ${a} - (${c}))`,
        hint: 'Collect the x terms on one side and the numbers on the other, then divide.',
        solution: [wl(`${a - c}x=${d - b}`, 'Subtract the same things from both sides.'), wl(`x=${x.tex}`, 'Divide by the coefficient of x.')],
        mistakes: [{ value: (d + b) / (a - c), say: 'Sign slip: moving a number to the other side changes its sign.' }],
      });
    },
  },
  {
    id: 'f-algebra.quadratic',
    topic: 'f-algebra',
    name: 'Solving quadratic equations',
    prereqs: ['f-algebra.linear'],
    gen: (r) => {
      const p = r.int(-6, 6);
      let q = r.int(-6, 6);
      if (q === p) q = p + 2;
      const big = Math.max(p, q);
      const eq = poly([[1, 2], [-(p + q), 1], [p * q, 0]]);
      return numeric({
        prompt: `${m(`${eq.tex}=0`)} has two solutions. What is the larger one?`,
        value: big,
        truth: `Max(*solve(${eq.py}, x))`,
        hint: R`Factor as {{(x-p)(x-q)|x minus p times x minus q}}: two numbers with product ${p * q} and sum ${p + q}.`,
        solution: [wl(`${eq.tex}=(${shift('x', p)})(${shift('x', q)})`, 'Factor.'), wl(`x=${p}\\ \\text{or}\\ x=${q}`, 'A product is zero when a factor is zero.')],
        mistakes: [{ value: -big, say: 'Sign: (x − p) = 0 gives x = +p.' }],
      });
    },
  },
  {
    id: 'f-algebra.rearrange',
    topic: 'f-algebra',
    name: 'Rearranging formulas',
    gen: (r) => {
      const c = r.pick([
        { f: R`v=u+at`, target: 't', expr: '(v-u)/a', tex: R`t=\frac{v-u}{a}`, vars: ['v', 'u', 'a'], py: '(v-u)/a', wrong: '(v+u)/a' },
        { f: R`E=\tfrac12mv^{2}`, target: 'm', expr: '2*E/v^2', tex: R`m=\frac{2E}{v^{2}}`, vars: ['E', 'v'], py: '2*E/v**2', wrong: 'E/(2*v^2)' },
        { f: R`F=\frac{kq}{r^{2}}`, target: 'k', expr: 'F*r^2/q', tex: R`k=\frac{Fr^{2}}{q}`, vars: ['F', 'r', 'q'], py: 'F*r**2/q', wrong: 'F/(q*r^2)' },
        { f: R`P=\frac{nRT}{V}`, target: 'T', expr: 'P*V/(n*R)', tex: R`T=\frac{PV}{nR}`, vars: ['P', 'V', 'n', 'R'], py: 'P*V/(n*R)', wrong: 'P*n*R/V' },
      ]);
      return expression({
        prompt: `Rearrange ${m(c.f)} to make ${m(c.target)} the subject.`,
        expr: c.expr,
        tex: c.tex,
        vars: c.vars,
        truth: c.py,
        hint: 'Undo the operations around the target in reverse order, doing the same to both sides.',
        solution: [wl(c.tex, 'Isolate the target step by step.')],
        mistakes: [{ expr: c.wrong, say: 'Check each step: undo additions by subtracting and multiplications by dividing, on both sides.' }],
      });
    },
  },
  {
    id: 'f-algebra.inequality',
    topic: 'f-algebra',
    name: 'Solving inequalities',
    prereqs: ['f-algebra.linear'],
    gen: (r) => {
      const a = r.int(2, 6), b = r.int(-9, 9), k = r.int(-5, 5);
      const c = -a * k + b;
      return choice(r, {
        prompt: `Solve ${m(`-${a}x+${n(b, true)}<${c}`)}.`,
        correct: m(`x>${k}`),
        wrong: [{ text: m(`x<${k}`), say: 'Dividing an inequality by a negative number reverses it.' }, m(`x>${-k}`), m(`x<${-k}`)],
        hint: 'Subtract the constant, then divide by the coefficient of x. What happens to the sign when that coefficient is negative?',
        solution: [wl(`-${a}x<${c - b}`, 'Subtract the constant from both sides.'), wl(`x>${k}`, `Divide by −${a}: the inequality reverses.`)],
      });
    },
  },
  // ------------------------------------------------------------------ functions
  {
    id: 'f-functions.composition',
    topic: 'f-functions',
    name: 'Composing functions',
    gen: (r) => {
      const a = r.nz(-4, 4), b = r.int(-5, 5), c = r.int(-4, 4), p = r.int(-3, 3);
      const g = p * p + c, v = a * g + b;
      return numeric({
        prompt: `${m(`f(x)=${poly([[a, 1], [b, 0]]).tex}`)} and ${m(`g(x)=${poly([[1, 2], [c, 0]]).tex}`)}. Find ${m(`f(g(${p}))`)}.`,
        value: v,
        truth: `(${a}*((${p})**2 + (${c})) + (${b}))`,
        hint: 'Work from the inside out: compute g first, then feed the result into f.',
        solution: [wl(`g(${p})=${g}`, 'Inner function first.'), wl(`f(${g})=${v}`, 'Then the outer one.')],
        mistakes: [{ value: (a * p + b) ** 2 + c, say: 'That is g(f(x)): the order matters. f(g(x)) applies g first.' }],
      });
    },
  },
  {
    id: 'f-functions.inverse',
    topic: 'f-functions',
    name: 'Inverse functions',
    prereqs: ['f-algebra.rearrange'],
    gen: (r) => {
      const a = r.nz(-5, 5), b = r.nz(-6, 6);
      return expression({
        prompt: `Find the inverse of ${m(`f(x)=${poly([[a, 1], [b, 0]]).tex}`)}. Give ${m('f^{-1}(x)')}.`,
        expr: `(x - (${b}))/(${a})`,
        tex: R`f^{-1}(x)=\frac{${shift('x', b)}}{${a}}`,
        truth: `(x - (${b}))/(${a})`,
        hint: 'Write y = f(x), solve for x, then swap the names.',
        solution: [wl(`y=${poly([[a, 1], [b, 0]]).tex}\\Rightarrow x=\\frac{${shift('y', b)}}{${a}}`, 'Solve for x.'), wl(R`f^{-1}(x)=\frac{${shift('x', b)}}{${a}}`, 'Rename.')],
        mistakes: [{ expr: `1/(${a}*x + ${b})`, say: 'f⁻¹ means the inverse function (undo f), not the reciprocal 1/f.' }],
      });
    },
  },
  {
    id: 'f-functions.domain',
    topic: 'f-functions',
    name: 'Domains',
    gen: (r) => {
      const a = r.int(-5, 5), b = r.nz(-4, 4);
      const kind = r.pick(['sqrt', 'frac'] as const);
      if (kind === 'sqrt') {
        return numeric({
          prompt: `What is the smallest x in the domain of ${m(R`f(x)=\sqrt{${shift('x', a)}}+${b}`)}?`,
          value: a,
          truth: `${a}`,
          hint: 'A square root needs a non-negative inside.',
          solution: [wl(`${shift('x', a)}\\ge0\\Rightarrow x\\ge${a}`, 'Inside of the root at least 0.')],
          mistakes: [{ value: -a, say: 'Solve x − a ≥ 0: x ≥ a.' }],
        });
      }
      return numeric({
        prompt: `Which value of x must be excluded from the domain of ${m(R`f(x)=\frac{${b}}{${shift('x', a)}}`)}?`,
        value: a,
        truth: `${a}`,
        hint: 'You cannot divide by zero.',
        solution: [wl(`${shift('x', a)}=0\\Rightarrow x=${a}`, 'The denominator vanishes there.')],
        mistakes: [{ value: -a, say: 'x − a = 0 gives x = a.' }],
      });
    },
  },
  {
    id: 'f-functions.transform',
    topic: 'f-functions',
    name: 'Transformations of graphs',
    gen: (r) => {
      const h = r.nz(-5, 5), k = r.int(-5, 5);
      return numeric({
        prompt: `The graph of ${m('y=x^{2}')} is moved to ${m(`y=(${shift('x', h)})^{2}+${n(k, true)}`)}. What is the x-coordinate of the new vertex?`,
        value: h,
        truth: `${h}`,
        hint: R`{{f(x-h)|f of x minus h}} shifts the graph h units to the right.`,
        solution: [wl(`(${shift('x', h)})^{2}=0\\Rightarrow x=${h}`, 'The vertex is where the bracket vanishes.')],
        mistakes: [{ value: -h, say: 'Replacing x by x − h moves the graph right by h (the sign looks backwards).' }],
      });
    },
  },
  // ------------------------------------------------------------------ exponentials and logs
  {
    id: 'f-explog.laws',
    topic: 'f-explog',
    name: 'Laws of logarithms',
    gen: (r) => {
      const base = r.pick([2, 3, 10]);
      const a = r.int(1, 5), b = r.int(1, 4), c = r.int(0, 3);
      const v = a + b - c;
      return numeric({
        prompt: `Evaluate ${m(R`\log_{${base}}(${base ** a})+\log_{${base}}(${base ** b})-\log_{${base}}(${base ** c})`)}.`,
        value: v,
        truth: `log(${base ** a}, ${base}) + log(${base ** b}, ${base}) - log(${base ** c}, ${base})`,
        hint: R`{{\log_b(b^{k})=k|log base b of b to the k equals k}}.`,
        solution: [wl(`${a}+${b}-${c}=${v}`, 'Each log is just the exponent.')],
        mistakes: [{ value: a * b - c, say: 'Logs turn products into sums: log(xy) = log x + log y.' }],
      });
    },
  },
  {
    id: 'f-explog.solve',
    topic: 'f-explog',
    name: 'Solving exponential equations',
    prereqs: ['f-explog.laws'],
    gen: (r) => {
      const a = r.int(2, 5), c = a * r.int(2, 9), k = r.nz(-3, 3);
      const v = Math.log(c / a) / k;
      return numeric({
        prompt: `Solve ${m(`${a}e^{${k}x}=${c}`)} for x.`,
        value: v,
        typed: `ln(${c / a})/(${k})`,
        tex: R`\frac{\ln ${c / a}}{${k}}`,
        truth: `log(${c / a})/(${k})`,
        relTol: 1e-6,
        hint: 'Divide by the coefficient, then take ln of both sides.',
        solution: [wl(`e^{${k}x}=${c / a}`, 'Isolate the exponential.'), wl(R`${k}x=\ln ${c / a}\Rightarrow x=\frac{\ln ${c / a}}{${k}}`, `≈ ${v.toFixed(4)}.`)],
        mistakes: [{ value: Math.log(c) / k - a, say: 'Divide by the coefficient before taking logs: ln(a·eᵘ) = ln a + u.' }],
      });
    },
  },
  {
    id: 'f-explog.halflife',
    topic: 'f-explog',
    name: 'Exponential decay and half-life',
    gen: (r) => {
      const N0 = 100 * r.int(1, 20), T = r.int(2, 30), k = r.int(1, 4);
      const v = N0 / 2 ** k;
      return numeric({
        prompt: `A sample of ${N0} mg has a half-life of ${T} days. How many mg remain after ${k * T} days?`,
        value: v,
        truth: `${N0}*Rational(1,2)**${k}`,
        hint: `${k * T} days is ${k} half-lives. Each halves the amount.`,
        solution: [wl(R`N=${N0}\left(\tfrac12\right)^{${k * T}/${T}}=${N0}\cdot\tfrac1{${2 ** k}}=${v}`, 'Halve once per half-life.')],
        mistakes: [{ value: Math.max(0, N0 - (k * N0) / 2), say: 'Decay is not linear: each half-life halves what is left, it does not remove a fixed amount.' }],
      });
    },
  },
  {
    id: 'f-explog.simplify',
    topic: 'f-explog',
    name: 'Simplifying with ln and e',
    gen: (r) => {
      const a = r.int(2, 7), b = r.int(1, 6);
      return expression({
        prompt: `Simplify ${m(R`\ln(x^{${a}})-\ln(x^{${b}})+e^{\ln x}`)} (for x > 0).`,
        expr: `${a - b}*ln(x) + x`,
        tex: R`${a - b}\ln x+x`,
        truth: `${a - b}*log(x) + x`,
        hint: R`{{\ln(x^{k})=k\ln x|log of x to the k equals k log x}}, and {{e^{\ln x}=x|e to the log x equals x}}.`,
        solution: [wl(R`${a}\ln x-${b}\ln x+x=${a - b}\ln x+x`, 'Power rule for logs; exp and ln undo each other.')],
        mistakes: [{ expr: `ln(x^${a} - x^${b}) + x`, say: 'ln A − ln B = ln(A/B), not ln(A − B).' }],
      });
    },
  },
  // ------------------------------------------------------------------ trigonometry
  {
    id: 'f-trig.radians',
    topic: 'f-trig',
    name: 'Degrees and radians',
    gen: (r) => {
      const d = r.pick([30, 45, 60, 90, 120, 135, 150, 210, 270, 300]);
      const f = frac(d, 180);
      return numeric({
        prompt: `Convert ${d}° to radians.`,
        value: (d * Math.PI) / 180,
        typed: `${f.text}*pi`,
        tex: `${f.tex}\\pi`,
        truth: `${d}*pi/180`,
        hint: R`{{180^\circ=\pi|180 degrees equals pi}} radians.`,
        solution: [wl(R`${d}\cdot\frac{\pi}{180}=${f.tex}\pi`, 'Multiply by π/180.')],
        mistakes: [{ value: (d * 180) / Math.PI, say: 'Wrong way round: degrees → radians multiplies by π/180.' }],
      });
    },
  },
  {
    id: 'f-trig.exact',
    topic: 'f-trig',
    name: 'Exact values on the unit circle',
    prereqs: ['f-trig.radians'],
    gen: (r) => {
      const c = r.pick([
        { tex: R`\sin\frac{\pi}{6}`, typed: '1/2', v: 0.5, py: 'sin(pi/6)', vtex: R`\tfrac12` },
        { tex: R`\cos\frac{\pi}{3}`, typed: '1/2', v: 0.5, py: 'cos(pi/3)', vtex: R`\tfrac12` },
        { tex: R`\cos\frac{\pi}{6}`, typed: 'sqrt(3)/2', v: Math.sqrt(3) / 2, py: 'cos(pi/6)', vtex: R`\tfrac{\sqrt3}{2}` },
        { tex: R`\sin\frac{\pi}{4}`, typed: 'sqrt(2)/2', v: Math.SQRT2 / 2, py: 'sin(pi/4)', vtex: R`\tfrac{\sqrt2}{2}` },
        { tex: R`\tan\frac{\pi}{4}`, typed: '1', v: 1, py: 'tan(pi/4)', vtex: '1' },
        { tex: R`\cos\frac{2\pi}{3}`, typed: '-1/2', v: -0.5, py: 'cos(2*pi/3)', vtex: R`-\tfrac12` },
        { tex: R`\sin\frac{5\pi}{6}`, typed: '1/2', v: 0.5, py: 'sin(5*pi/6)', vtex: R`\tfrac12` },
        { tex: R`\cos\pi`, typed: '-1', v: -1, py: 'cos(pi)', vtex: '-1' },
        { tex: R`\tan\frac{\pi}{3}`, typed: 'sqrt(3)', v: Math.sqrt(3), py: 'tan(pi/3)', vtex: R`\sqrt3` },
      ]);
      return numeric({
        prompt: `Give the exact value of ${m(c.tex)}.`,
        value: c.v,
        typed: c.typed,
        tex: c.vtex,
        truth: c.py,
        hint: 'Use the 30-60-90 and 45-45-90 triangles, and the quadrant’s signs on the unit circle.',
        solution: [wl(`${c.tex}=${c.vtex}`, 'Standard angle on the unit circle.')],
      });
    },
  },
  {
    id: 'f-trig.triangle',
    topic: 'f-trig',
    name: 'Solving right triangles',
    gen: (r) => {
      const h = r.int(2, 20);
      const ang = r.pick([30, 60] as const);
      const side = r.pick(['opposite', 'adjacent'] as const);
      const v = side === 'opposite' ? h * Math.sin((ang * Math.PI) / 180) : h * Math.cos((ang * Math.PI) / 180);
      const useHalf = (side === 'opposite' && ang === 30) || (side === 'adjacent' && ang === 60);
      return numeric({
        prompt: `A right triangle has hypotenuse ${h} and an angle of ${ang}°. How long is the side ${side} that angle?`,
        value: v,
        typed: useHalf ? `${h}/2` : `${h}*sqrt(3)/2`,
        tex: useHalf ? frac(h, 2).tex : R`\frac{${h}\sqrt3}{2}`,
        truth: `${h}*${side === 'opposite' ? 'sin' : 'cos'}(${ang}*pi/180)`,
        hint: R`SOH CAH TOA: opposite = hypotenuse·sin θ, adjacent = hypotenuse·cos θ.`,
        solution: [wl(R`${h}\${side === 'opposite' ? 'sin' : 'cos'}${ang}^\circ=${useHalf ? frac(h, 2).tex : R`\frac{${h}\sqrt3}{2}`}`, `≈ ${v.toFixed(3)}.`)],
        mistakes: [{ value: side === 'opposite' ? h * Math.cos((ang * Math.PI) / 180) : h * Math.sin((ang * Math.PI) / 180), say: 'Swapped sin and cos: opposite uses sin, adjacent uses cos.' }],
      });
    },
  },
  {
    id: 'f-trig.identity',
    topic: 'f-trig',
    name: 'Using sin² + cos² = 1',
    gen: (r) => {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as const);
      const f = frac(b, c);
      return numeric({
        prompt: `${m(R`\sin\theta=${frac(a, c).tex}`)} and θ is acute. Find ${m(R`\cos\theta`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `sqrt(1 - Rational(${a}, ${c})**2)`,
        hint: R`{{\cos^{2}\theta=1-\sin^{2}\theta|cosine squared equals 1 minus sine squared}}; acute means cos θ > 0.`,
        solution: [wl(R`\cos\theta=\sqrt{1-\frac{${a * a}}{${c * c}}}=\sqrt{\frac{${b * b}}{${c * c}}}=${f.tex}`, 'Pythagorean identity.')],
        mistakes: [{ value: 1 - a / c, say: 'Square first: cos²θ = 1 − sin²θ, then take the root.' }],
      });
    },
  },
  // ------------------------------------------------------------------ units
  {
    id: 'f-units.convert',
    topic: 'f-units',
    name: 'Unit conversion',
    gen: (r) => {
      const v = 18 * r.int(1, 10);
      return numeric({
        prompt: `Convert ${v} km/h to m/s.`,
        value: v / 3.6,
        truth: `${v}*1000/3600`,
        hint: '1 km = 1000 m and 1 h = 3600 s.',
        solution: [wl(R`${v}\cdot\frac{1000}{3600}=${v / 3.6}`, 'Multiply by 1000 m/km and divide by 3600 s/h.')],
        mistakes: [{ value: v * 3.6, say: 'Wrong way round: km/h → m/s divides by 3.6.' }],
      });
    },
  },
  {
    id: 'f-units.scientific',
    topic: 'f-units',
    name: 'Scientific notation',
    gen: (r) => {
      const a = r.int(2, 9), b = r.int(2, 9), p = r.int(-8, 8), q = r.int(-8, 8);
      const v = a * b * 10 ** (p + q);
      return numeric({
        prompt: `Compute ${m(R`(${a}\times10^{${p}})(${b}\times10^{${q}})`)}. (You may type e.g. 3.2e-5.)`,
        value: v,
        typed: `${a * b}e${p + q}`,
        tex: R`${a * b}\times10^{${p + q}}`,
        truth: `${a * b}*10**(${p + q})`,
        relTol: 1e-9,
        hint: 'Multiply the numbers; add the powers of ten.',
        solution: [wl(R`${a}\cdot${b}\times10^{${p}+${n(q, true)}}=${a * b}\times10^{${p + q}}`, 'Exponents add.')],
        mistakes: [{ value: a * b * 10 ** (p * q), say: 'Powers of ten multiply by adding the exponents.' }],
      });
    },
  },
  {
    id: 'f-units.dimensions',
    topic: 'f-units',
    name: 'Dimensional analysis',
    gen: (r) => {
      const c = r.pick([
        { q: 'energy (J = kg·m²/s²)', right: R`\tfrac12mv^{2}`, wrong: [R`mv`, R`ma`, R`\tfrac{m}{v^{2}}`] },
        { q: 'force (N = kg·m/s²)', right: R`ma`, wrong: [R`mv`, R`mv^{2}`, R`\tfrac{m}{a}`] },
        { q: 'velocity (m/s)', right: R`\sqrt{gh}`, wrong: [R`gh`, R`\tfrac{g}{h}`, R`g\,t^{2}`] },
        { q: 'time (s)', right: R`\sqrt{L/g}`, wrong: [R`L/g`, R`\sqrt{gL}`, R`g/L`] },
      ]);
      return choice(r, {
        prompt: `Here m is a mass, v a velocity, a and g accelerations, h and L lengths, t a time. Which expression has the units of ${c.q}?`,
        correct: m(c.right),
        wrong: c.wrong.map((w) => ({ text: m(w), say: 'Work out its units: replace each symbol by its units and simplify.' })),
        hint: 'Write each symbol’s units (kg, m/s, m/s², m, s) and simplify.',
        solution: [wl(c.right, `Its units simplify to those of ${c.q.split(' (')[0]}.`)],
      });
    },
  },
  // ------------------------------------------------------------------ logic
  {
    id: 'f-logic.implication',
    topic: 'f-logic',
    name: 'Implications and their truth',
    gen: (r) => {
      const P = r.pick([true, false]), Q = r.pick([true, false]);
      const v = !P || Q;
      return choice(r, {
        prompt: `P is ${P ? 'true' : 'false'} and Q is ${Q ? 'true' : 'false'}. Is “if P then Q” (${m(R`P\Rightarrow Q`)}) true or false?`,
        correct: v ? 'True' : 'False',
        wrong: [{ text: v ? 'False' : 'True', say: 'An implication is false only when P is true and Q is false. A false P makes it (vacuously) true.' }],
        hint: 'An implication only breaks a promise when the condition holds but the conclusion fails.',
        solution: [wl(R`P\Rightarrow Q\ \equiv\ \neg P\lor Q`, v ? 'True here.' : 'False: P true and Q false.')],
      });
    },
  },
  {
    id: 'f-logic.negation',
    topic: 'f-logic',
    name: 'Negating quantified statements',
    gen: (r) => {
      const c = r.pick([
        { s: 'Every student passed.', right: 'Some student did not pass.', wrong: ['No student passed.', 'Every student failed to pass all tests.', 'Some student passed.'] },
        { s: 'There is a prime number that is even.', right: 'Every prime number is odd.', wrong: ['There is a prime number that is odd.', 'No number is prime.', 'Every even number is prime.'] },
        { s: 'For every x, x² ≥ 0.', right: 'There is an x with x² < 0.', wrong: ['For every x, x² < 0.', 'There is an x with x² ≥ 0.', 'For every x, x² ≤ 0.'] },
      ]);
      return choice(r, {
        prompt: `Which is the negation of: “${c.s}”?`,
        correct: c.right,
        wrong: c.wrong.map((w, i) => (i === 0 ? { text: w, say: 'Negating “for all” gives “there exists … not”, not “for none”.' } : w)),
        hint: 'not (for all x, P) ≡ there exists x with not P; not (there exists x, P) ≡ for all x, not P.',
        solution: [wl(R`\neg(\forall x\,P)\equiv\exists x\,\neg P`, c.right)],
      });
    },
  },
  {
    id: 'f-logic.sets',
    topic: 'f-logic',
    name: 'Counting with sets (union and intersection)',
    gen: (r) => {
      const a = r.int(10, 40), b = r.int(10, 40), c = r.int(1, Math.min(a, b) - 1);
      return numeric({
        prompt: `In a class, ${a} students study physics, ${b} study chemistry and ${c} study both. How many study at least one of them?`,
        value: a + b - c,
        truth: `${a} + ${b} - ${c}`,
        hint: R`{{\lvert A\cup B\rvert=\lvert A\rvert+\lvert B\rvert-\lvert A\cap B\rvert|size of A union B equals size of A plus size of B minus size of the intersection}}.`,
        solution: [wl(R`${a}+${b}-${c}=${a + b - c}`, 'Subtract the overlap, counted twice.')],
        mistakes: [{ value: a + b, say: 'Students in both were counted twice: subtract the overlap once.' }],
      });
    },
  },
  {
    id: 'f-logic.contrapositive',
    topic: 'f-logic',
    name: 'Converse and contrapositive',
    gen: (r) => {
      const c = r.pick([
        { p: 'it rains', q: 'the ground is wet', np: 'it does not rain', nq: 'the ground is not wet' },
        { p: 'n is divisible by 4', q: 'n is even', np: 'n is not divisible by 4', nq: 'n is odd' },
        { p: 'a function is differentiable', q: 'it is continuous', np: 'a function is not differentiable', nq: 'it is not continuous' },
      ]);
      return choice(r, {
        prompt: `Which statement is logically equivalent to “If ${c.p}, then ${c.q}”?`,
        correct: `If ${c.nq}, then ${c.np}.`,
        wrong: [{ text: `If ${c.q}, then ${c.p}.`, say: 'That is the converse, which can be false even when the original is true.' }, { text: `If ${c.np}, then ${c.nq}.`, say: 'That is the inverse (equivalent to the converse), not the original.' }],
        hint: 'The contrapositive “not Q ⇒ not P” always has the same truth value as “P ⇒ Q”.',
        solution: [wl(R`(P\Rightarrow Q)\equiv(\neg Q\Rightarrow\neg P)`, 'The contrapositive.')],
      });
    },
  },
];
