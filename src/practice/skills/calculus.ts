/**
 * Practice skills for Course 1: Calculus.
 */
import { choice, expression, numeric } from '../build';
import { dpoly, evalPoly, frac, lin2, m, n, poly, shift, wl, type Term } from '../fmt';
import type { Skill } from '../types';

const R = String.raw;
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));

export const calculusSkills: Skill[] = [
  // ------------------------------------------------------------------ limits
  {
    id: 'calc-limits.substitute',
    topic: 'calc-limits',
    name: 'Limits by direct substitution',
    gen: (r) => {
      const a = r.int(-3, 4);
      const t: Term[] = [[r.nz(-3, 3), 2], [r.int(-5, 5), 1], [r.int(-6, 6), 0]];
      const p = poly(t);
      const v = evalPoly(t, a);
      return numeric({
        prompt: `Find ${m(R`\lim_{x\to ${a}}\left(${p.tex}\right)`)}.`,
        value: v,
        truth: `limit(${p.py}, x, ${a})`,
        hint: 'A polynomial is continuous: just substitute the value.',
        solution: [wl(R`\lim_{x\to ${a}}\left(${p.tex}\right)=${p.tex.replace(/x/g, `(${a})`)}`, 'Polynomials are continuous, so the limit is the value.'), wl(`=${v}`, 'Arithmetic.')],
      });
    },
  },
  {
    id: 'calc-limits.factor',
    topic: 'calc-limits',
    name: 'Limits of the form 0/0: factor and cancel',
    prereqs: ['calc-limits.substitute'],
    gen: (r) => {
      const a = r.nz(-4, 4);
      let b = r.int(-5, 5);
      if (b === a) b = a + 1;
      const num = poly([[1, 2], [-(a + b), 1], [a * b, 0]]);
      return numeric({
        prompt: `Find ${m(R`\lim_{x\to ${a}}\frac{${num.tex}}{${shift('x', a)}}`)}.`,
        value: a - b,
        truth: `limit((${num.py})/(x - (${a})), x, ${a})`,
        hint: `Substituting gives 0/0. Factor the top: one factor is ${m(R`(${shift('x', a)})`)}.`,
        solution: [
          wl(R`${num.tex}=(${shift('x', a)})(${shift('x', b)})`, 'Factor the numerator; x = a is a root.'),
          wl(R`\frac{(${shift('x', a)})(${shift('x', b)})}{${shift('x', a)}}=${shift('x', b)}\quad(x\ne ${a})`, 'Cancel the common factor (allowed because x ≠ a near the limit).'),
          wl(R`\lim_{x\to ${a}}(${shift('x', b)})=${a - b}`, 'Now substitute.'),
        ],
        mistakes: [{ value: 0, say: 'A 0/0 form is not 0: it means “simplify first”. Factor and cancel, then substitute.' }],
      });
    },
  },
  {
    id: 'calc-limits.infinity',
    topic: 'calc-limits',
    name: 'Limits at infinity of rational functions',
    gen: (r) => {
      const a = r.nz(-6, 6), b = r.int(-5, 5), d = r.nz(1, 5), e = r.int(-5, 5);
      const top = poly([[a, 2], [b, 1], [1, 0]]), bot = poly([[d, 2], [e, 0]]);
      const f = frac(a, d);
      return numeric({
        prompt: `Find ${m(R`\lim_{x\to\infty}\frac{${top.tex}}{${bot.tex}}`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `limit((${top.py})/(${bot.py}), x, oo)`,
        hint: 'Divide top and bottom by the highest power of x, x².',
        solution: [wl(R`\frac{${top.tex}}{${bot.tex}}=\frac{${a}+${n(b, true)}/x+1/x^{2}}{${d}+${n(e, true)}/x^{2}}`, 'Divide every term by x².'), wl(R`\to\frac{${a}}{${d}}=${f.tex}`, 'Terms with 1/x and 1/x² tend to 0.')],
        mistakes: [{ value: 0, say: 'Same degree on top and bottom: the limit is the ratio of the leading coefficients, not 0.' }],
      });
    },
  },
  {
    id: 'calc-limits.sinx',
    topic: 'calc-limits',
    name: 'The limit sin x / x',
    gen: (r) => {
      const a = r.int(2, 9), b = r.int(2, 9);
      const f = frac(a, b);
      return numeric({
        prompt: `Find ${m(R`\lim_{x\to0}\frac{\sin(${a}x)}{${b}x}`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `limit(sin(${a}*x)/(${b}*x), x, 0)`,
        hint: R`Use {{\lim_{u\to0}\sin u/u=1|the limit of sine u over u is 1}} with u = ${a}x.`,
        solution: [wl(R`\frac{\sin(${a}x)}{${b}x}=\frac{${a}}{${b}}\cdot\frac{\sin(${a}x)}{${a}x}`, 'Multiply and divide by the inside of the sine.'), wl(R`\to\frac{${a}}{${b}}\cdot1=${f.tex}`, 'The second factor tends to 1.')],
        mistakes: [{ value: 1, say: R`The standard limit needs the same thing inside the sine and in the denominator. Rewrite as {{\frac{${a}}{${b}}\cdot\frac{\sin(${a}x)}{${a}x}|a over b times sine a x over a x}}.` }],
      });
    },
  },
  {
    id: 'calc-limits.continuity',
    topic: 'calc-limits',
    name: 'Making a piecewise function continuous',
    prereqs: ['calc-limits.substitute'],
    gen: (r) => {
      const c = r.int(1, 4), k = r.int(2, 5);
      const a = k * c - c; // x + a = k x at x = c
      return numeric({
        prompt: `${m(R`f(x)=x+${a}`)} for ${m('x<' + c)} and ${m('f(x)=kx')} for ${m(R`x\ge ${c}`)}. Which value of k makes f continuous at ${m(`x=${c}`)}?`,
        value: k,
        truth: `Rational(${c} + ${a}, ${c})`,
        hint: 'Continuous means the left and right limits at the join are equal.',
        solution: [wl(R`\lim_{x\to ${c}^-}f=${c}+${a}=${c + a}`, 'Left piece at the join.'), wl(R`\lim_{x\to ${c}^+}f=${c}k`, 'Right piece at the join.'), wl(R`${c}k=${c + a}\Rightarrow k=${k}`, 'Set them equal.')],
      });
    },
  },
  // ------------------------------------------------------------------ the derivative
  {
    id: 'calc-derivative.limit',
    topic: 'calc-derivative',
    name: 'Derivative at a point from the definition',
    prereqs: ['calc-limits.factor'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.int(-5, 5), p = r.int(-3, 3);
      const f = poly([[a, 2], [b, 1]]);
      const v = 2 * a * p + b;
      return numeric({
        prompt: `For ${m(`f(x)=${f.tex}`)}, use ${m(R`f'(${p})=\lim_{h\to0}\frac{f(${p}+h)-f(${p})}{h}`)} to find ${m(`f'(${p})`)}.`,
        value: v,
        truth: `diff(${f.py}, x).subs(x, ${p})`,
        hint: `Expand f(${p} + h) − f(${p}); every term has a factor h.`,
        solution: [
          wl(R`f(${p}+h)-f(${p})=${a}(2\cdot${n(p, true)}h+h^{2})+${n(b, true)}h`, 'Expand and cancel f(p).'),
          wl(R`\frac{f(${p}+h)-f(${p})}{h}=${2 * a * p + b}+${n(a, true)}h`, 'Divide by h.'),
          wl(R`f'(${p})=${v}`, 'Let h → 0.'),
        ],
      });
    },
  },
  {
    id: 'calc-derivative.tangent',
    topic: 'calc-derivative',
    name: 'Equation of a tangent line',
    prereqs: ['calc-rules.power'],
    gen: (r) => {
      const t: Term[] = [[r.nz(-2, 3), 2], [r.int(-4, 4), 1], [r.int(-5, 5), 0]];
      const p = r.int(-2, 3);
      const f = poly(t);
      const slope = evalPoly(dpoly(t), p), y0 = evalPoly(t, p);
      const line = poly([[slope, 1], [y0 - slope * p, 0]]);
      return expression({
        prompt: `Find the tangent line to ${m(`y=${f.tex}`)} at ${m(`x=${p}`)}. Give y as an expression in x.`,
        expr: line.expr,
        tex: `y=${line.tex}`,
        truth: `diff(${f.py}, x).subs(x, ${p})*(x - (${p})) + (${f.py}).subs(x, ${p})`,
        hint: R`You need the point {{(p,f(p))|p, f of p}} and the slope {{f'(p)|f prime of p}}; then {{y=f(p)+f'(p)(x-p)|y equals f of p plus f prime of p times x minus p}}.`,
        solution: [wl(`f(${p})=${y0},\\quad f'(x)=${poly(dpoly(t)).tex},\\quad f'(${p})=${slope}`, 'Point and slope.'), wl(`y=${y0}+${n(slope, true)}(${shift('x', p)})=${line.tex}`, 'Point–slope form, then expand.')],
        mistakes: y0 - slope * p !== 0 ? [{ expr: poly([[slope, 1]]).expr, say: 'That line has the right slope but passes through the origin. Use y − f(p) = f′(p)(x − p).' }] : [],
      });
    },
  },
  {
    id: 'calc-derivative.average',
    topic: 'calc-derivative',
    name: 'Average vs instantaneous rate of change',
    gen: (r) => {
      const t: Term[] = [[r.nz(-2, 3), 2], [r.int(-4, 4), 1]];
      const p = r.int(-2, 2), q = p + r.int(1, 4);
      const f = poly(t);
      const v = (evalPoly(t, q) - evalPoly(t, p)) / (q - p);
      return numeric({
        prompt: `What is the average rate of change of ${m(`f(x)=${f.tex}`)} between ${m(`x=${p}`)} and ${m(`x=${q}`)}?`,
        value: v,
        truth: `((${f.py}).subs(x, ${q}) - (${f.py}).subs(x, ${p}))/(${q} - (${p}))`,
        hint: 'Average rate = change in f divided by change in x: the slope of the secant.',
        solution: [wl(R`\frac{f(${q})-f(${p})}{${q}-${n(p, true)}}=\frac{${evalPoly(t, q)}-${n(evalPoly(t, p), true)}}{${q - p}}=${v}`, 'Slope of the secant line.')],
        mistakes: [{ value: evalPoly(dpoly(t), p), say: 'That is the instantaneous rate f′ at the left end. The average rate uses the two end values of f.' }],
      });
    },
  },
  // ------------------------------------------------------------------ differentiation rules
  {
    id: 'calc-rules.power',
    topic: 'calc-rules',
    name: 'Power rule (including negative powers)',
    gen: (r) => {
      const t: Term[] = [[r.nz(-5, 5), r.int(3, 5)], [r.nz(-6, 6), 2], [r.nz(-4, 4), r.pick([-1, -2, 1])], [r.int(-9, 9), 0]];
      const f = poly(t), d = poly(dpoly(t));
      return expression({
        prompt: `Differentiate ${m(`f(x)=${f.tex}`)}.`,
        expr: d.expr,
        tex: `f'(x)=${d.tex}`,
        truth: `diff(${f.py}, x)`,
        hint: R`Each term {{cx^{n}|c x to the n}} becomes {{ncx^{n-1}|n c x to the n minus 1}}; constants vanish.`,
        solution: [wl(`f'(x)=${d.tex}`, 'Power rule term by term; the constant term differentiates to 0.')],
        mistakes: [{ expr: poly(t.filter(([, p]) => p !== 0).map(([c, p]) => [c * p, p + 1] as Term)).expr, say: 'Multiply by the power and then lower the power by one (n − 1), not raise it.' }],
      });
    },
  },
  {
    id: 'calc-rules.product',
    topic: 'calc-rules',
    name: 'Product rule',
    prereqs: ['calc-rules.power', 'calc-rules.elementary'],
    gen: (r) => {
      const k = r.int(2, 4), c = r.nz(-3, 3);
      const form = r.pick(['exp', 'sin'] as const);
      const u = `x^${k}`;
      if (form === 'exp') {
        return expression({
          prompt: `Differentiate ${m(R`f(x)=x^{${k}}e^{${c}x}`)}.`,
          expr: `${k}*x^${k - 1}*e^(${c}*x) + ${c}*x^${k}*e^(${c}*x)`,
          tex: R`f'(x)=${k}x^{${k - 1}}e^{${c}x}+${n(c, true)}x^{${k}}e^{${c}x}`,
          truth: `diff(x**${k}*exp(${c}*x), x)`,
          hint: R`Product rule: {{(uv)'=u'v+uv'|u v prime equals u prime v plus u v prime}} with u = x^${k}, v = e^(${c}x).`,
          solution: [wl(R`u'=${k}x^{${k - 1}},\quad v'=${c}e^{${c}x}`, 'Differentiate each factor (chain rule for v).'), wl(R`f'=${k}x^{${k - 1}}e^{${c}x}+${n(c, true)}x^{${k}}e^{${c}x}`, "u′v + uv′.")],
          mistakes: [{ expr: `${k * c}*x^${k - 1}*e^(${c}*x)`, say: 'The derivative of a product is not the product of the derivatives. Use u′v + uv′.' }],
        });
      }
      return expression({
        prompt: `Differentiate ${m(R`f(x)=x^{${k}}\sin x`)}.`,
        expr: `${k}*x^${k - 1}*sin(x) + ${u}*cos(x)`,
        tex: R`f'(x)=${k}x^{${k - 1}}\sin x+x^{${k}}\cos x`,
        truth: `diff(x**${k}*sin(x), x)`,
        hint: R`Product rule with u = x^${k} and v = sin x.`,
        solution: [wl(R`f'=${k}x^{${k - 1}}\sin x+x^{${k}}\cos x`, "u′v + uv′.")],
        mistakes: [{ expr: `${k}*x^${k - 1}*cos(x)`, say: 'The derivative of a product is not the product of the derivatives. Use u′v + uv′.' }],
      });
    },
  },
  {
    id: 'calc-rules.quotient',
    topic: 'calc-rules',
    name: 'Quotient rule',
    prereqs: ['calc-rules.power'],
    gen: (r) => {
      const a = r.nz(-4, 4), b = r.int(-5, 5), c = r.nz(1, 4);
      let d = r.nz(-5, 5);
      while (a * d - b * c === 0) d = r.nz(-5, 5);
      const top = poly([[a, 1], [b, 0]]), bot = poly([[c, 1], [d, 0]]);
      const k = a * d - b * c;
      return expression({
        prompt: `Differentiate ${m(R`f(x)=\frac{${top.tex}}{${bot.tex}}`)}.`,
        expr: `${k}/(${bot.expr})^2`,
        tex: R`f'(x)=\frac{${k}}{(${bot.tex})^{2}}`,
        truth: `diff((${top.py})/(${bot.py}), x)`,
        hint: R`Quotient rule: {{(u/v)'=(u'v-uv')/v^{2}|u over v prime equals u prime v minus u v prime, over v squared}}.`,
        solution: [wl(R`f'=\frac{${a}(${bot.tex})-(${top.tex})\cdot${n(c, true)}}{(${bot.tex})^{2}}`, "u′v − uv′ over v²."), wl(R`=\frac{${k}}{(${bot.tex})^{2}}`, 'The x terms cancel.')],
        mistakes: [{ expr: `${-k}/(${bot.expr})^2`, say: 'Sign error: the quotient rule is u′v − uv′ (top’s derivative first).' }],
      });
    },
  },
  {
    id: 'calc-rules.chain',
    topic: 'calc-rules',
    name: 'Chain rule',
    prereqs: ['calc-rules.power', 'calc-rules.elementary'],
    gen: (r) => {
      const kind = r.pick(['power', 'sin', 'exp'] as const);
      const a = r.nz(-4, 4), b = r.int(-5, 5);
      const inner = poly([[a, 1], [b, 0]]);
      if (kind === 'power') {
        const p = r.int(3, 6);
        return expression({
          prompt: `Differentiate ${m(R`f(x)=(${inner.tex})^{${p}}`)}.`,
          expr: `${p * a}*(${inner.expr})^${p - 1}`,
          tex: R`f'(x)=${p * a}(${inner.tex})^{${p - 1}}`,
          truth: `diff((${inner.py})**${p}, x)`,
          hint: R`Outside: {{u^{${p}}|u to the ${p}}}. Inside: u = ${inner.tex.replace(/\\/g, '')}. Multiply the outer derivative by u′.`,
          solution: [wl(R`f'=${p}(${inner.tex})^{${p - 1}}\cdot${n(a, true)}`, 'Derivative of the outside, times derivative of the inside.'), wl(R`=${p * a}(${inner.tex})^{${p - 1}}`, 'Tidy up.')],
          mistakes: [{ expr: `${p}*(${inner.expr})^${p - 1}`, say: R`You differentiated the outside but forgot to multiply by the derivative of the inside ({{${a}|${a}}}). That is the chain rule.`, skill: 'calc-rules.chain' }],
        });
      }
      const k = r.int(2, 3);
      const innerQ = poly([[a, k], [b, 0]]);
      const dIn = poly([[a * k, k - 1]]);
      if (kind === 'sin') {
        return expression({
          prompt: `Differentiate ${m(R`f(x)=\sin(${innerQ.tex})`)}.`,
          expr: `(${dIn.expr})*cos(${innerQ.expr})`,
          tex: R`f'(x)=${dIn.tex}\cos(${innerQ.tex})`,
          truth: `diff(sin(${innerQ.py}), x)`,
          hint: R`Outside: sin u. Inside: u = ${innerQ.tex.replace(/[{}\\]/g, '')}.`,
          solution: [wl(R`f'=\cos(${innerQ.tex})\cdot${dIn.tex}`, 'cos of the same inside, times the inside’s derivative.')],
          mistakes: [{ expr: `cos(${innerQ.expr})`, say: 'Missing the inner derivative: multiply by the derivative of what is inside the sine.', skill: 'calc-rules.chain' }],
        });
      }
      return expression({
        prompt: `Differentiate ${m(R`f(x)=e^{${innerQ.tex}}`)}.`,
        expr: `(${dIn.expr})*e^(${innerQ.expr})`,
        tex: R`f'(x)=${dIn.tex}e^{${innerQ.tex}}`,
        truth: `diff(exp(${innerQ.py}), x)`,
        hint: 'The derivative of e^u is e^u times u′.',
        solution: [wl(R`f'=e^{${innerQ.tex}}\cdot${dIn.tex}`, 'Same exponential, times the derivative of the exponent.')],
        mistakes: [{ expr: `e^(${innerQ.expr})`, say: 'Missing the inner derivative: e^u differentiates to e^u · u′.', skill: 'calc-rules.chain' }],
      });
    },
  },
  {
    id: 'calc-rules.elementary',
    topic: 'calc-rules',
    name: 'Derivatives of eˣ, ln x, sin x, cos x',
    gen: (r) => {
      const a = r.nz(-5, 5), b = r.nz(-4, 4), c = r.nz(-3, 3);
      return expression({
        prompt: `Differentiate ${m(R`f(x)=${a}e^{x}+${n(b, true)}\ln x+${n(c, true)}\cos x`)}.`,
        expr: `${a}*e^x + ${b}/x - ${c}*sin(x)`,
        tex: R`f'(x)=${a}e^{x}+\frac{${b}}{x}-${n(c, true)}\sin x`,
        truth: `diff(${a}*exp(x) + ${b}*log(x) + ${c}*cos(x), x)`,
        hint: R`{{(e^x)'=e^x|e to the x differentiates to itself}}, {{(\ln x)'=1/x|log x differentiates to 1 over x}}, {{(\cos x)'=-\sin x|cosine differentiates to minus sine}}.`,
        solution: [wl(R`f'(x)=${a}e^{x}+\frac{${b}}{x}-${n(c, true)}\sin x`, 'Term by term with the standard derivatives.')],
        mistakes: [{ expr: `${a}*e^x + ${b}/x + ${c}*sin(x)`, say: 'The derivative of cos x is −sin x (note the minus sign).' }],
      });
    },
  },
  {
    id: 'calc-rules.implicit',
    topic: 'calc-rules',
    name: 'Implicit differentiation',
    prereqs: ['calc-rules.chain'],
    gen: (r) => {
      const [x0, y0, rr] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]] as const);
      const sx = r.sign(), sy = r.sign();
      const X = sx * x0, Y = sy * y0;
      const f = frac(-X, Y);
      return numeric({
        prompt: `The curve ${m(`x^{2}+y^{2}=${rr * rr}`)} passes through ${m(`(${X},${Y})`)}. Find ${m(R`\frac{dy}{dx}`)} there.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `Rational(${-X}, ${Y})`,
        hint: R`Differentiate both sides with respect to x, remembering {{\frac{d}{dx}y^{2}=2y\,y'|the derivative of y squared is 2 y y prime}}.`,
        solution: [wl(R`2x+2y\,y'=0`, 'Differentiate both sides; chain rule on y².'), wl(R`y'=-\frac{x}{y}=-\frac{${X}}{${Y}}=${f.tex}`, 'Solve for y′ and substitute the point.')],
        mistakes: [{ value: -Y / X, say: 'Upside down: solving 2x + 2y y′ = 0 gives y′ = −x/y.' }],
      });
    },
  },
  // ------------------------------------------------------------------ applications
  {
    id: 'calc-applications.critical',
    topic: 'calc-applications',
    name: 'Critical points and local extrema',
    prereqs: ['calc-rules.power'],
    gen: (r) => {
      const a = r.int(1, 4), c = r.int(-5, 5);
      const t: Term[] = [[1, 3], [-3 * a * a, 1], [c, 0]];
      const f = poly(t);
      const askMax = r.u() < 0.5;
      return numeric({
        prompt: `${m(`f(x)=${f.tex}`)}. At which x does f have a local ${askMax ? 'maximum' : 'minimum'}?`,
        value: askMax ? -a : a,
        truth: askMax ? `-sqrt(${a * a})` : `sqrt(${a * a})`,
        hint: R`Solve {{f'(x)=0|f prime equals 0}}, then use the sign of {{f''|f double prime}} (negative: maximum).`,
        solution: [wl(R`f'(x)=3x^{2}-${3 * a * a}=0\Rightarrow x=\pm${a}`, 'Critical points.'), wl(R`f''(x)=6x:\ f''(${a})>0,\ f''(-${a})<0`, 'Second derivative test.'), wl(`x=${askMax ? -a : a}`, askMax ? 'f″ < 0: local maximum.' : 'f″ > 0: local minimum.')],
        mistakes: [{ value: askMax ? a : -a, say: 'That critical point is the other kind. Check the sign of f″: negative means a maximum, positive a minimum.' }],
      });
    },
  },
  {
    id: 'calc-applications.optimise',
    topic: 'calc-applications',
    name: 'Optimisation word problems',
    prereqs: ['calc-applications.critical'],
    gen: (r) => {
      const L = 4 * r.int(5, 30);
      return numeric({
        prompt: `A farmer has ${L} m of fence to enclose a rectangle against a long straight wall (no fence needed on the wall side). What is the largest possible area, in m²?`,
        value: (L * L) / 8,
        truth: `(${L}**2)/8`,
        hint: R`Let x be the two sides perpendicular to the wall; the side parallel is {{${L}-2x|${L} minus 2 x}}. Maximise {{A=x(${L}-2x)|A equals x times ${L} minus 2 x}}.`,
        solution: [wl(R`A(x)=x(${L}-2x)=${L}x-2x^{2}`, 'Area in terms of one variable.'), wl(R`A'(x)=${L}-4x=0\Rightarrow x=${L / 4}`, 'Set the derivative to zero.'), wl(R`A=${L / 4}\cdot${L / 2}=${(L * L) / 8}`, 'The parallel side is L/2: twice as long as the others.')],
        mistakes: [{ value: (L * L) / 16, say: 'That is the best square with all four sides fenced. Here the wall is free, so the optimal shape is twice as long as it is deep.' }],
      });
    },
  },
  {
    id: 'calc-applications.linearise',
    topic: 'calc-applications',
    name: 'Linear approximation',
    prereqs: ['calc-derivative.tangent'],
    gen: (r) => {
      const a = r.int(3, 12), d = r.nz(-3, 3);
      const N = a * a + d;
      const f = frac(2 * a * a + d, 2 * a);
      return numeric({
        prompt: `Use the tangent line to ${m(R`\sqrt{x}`)} at ${m(`x=${a * a}`)} to approximate ${m(R`\sqrt{${N}}`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `${a} + Rational(${d}, ${2 * a})`,
        relTol: 1e-6,
        hint: R`{{\sqrt{x}\approx\sqrt{a}+\frac{1}{2\sqrt a}(x-a)|root x is about root a plus 1 over 2 root a times x minus a}}.`,
        solution: [wl(R`\sqrt{${N}}\approx${a}+\frac{1}{2\cdot${a}}(${N}-${a * a})`, 'Value plus slope times the step.'), wl(R`=${a}+\frac{${d}}{${2 * a}}=${f.tex}`, `True value ≈ ${Math.sqrt(N).toFixed(5)}.`)],
        mistakes: [{ value: Math.sqrt(N), say: 'That is the exact root from a calculator. The question asks for the tangent-line (linear) approximation.' }],
      });
    },
  },
  {
    id: 'calc-applications.related',
    topic: 'calc-applications',
    name: 'Related rates',
    prereqs: ['calc-rules.chain'],
    gen: (r) => {
      const rate = r.int(1, 5), R0 = r.int(2, 20);
      return numeric({
        prompt: `A circular ripple’s radius grows at ${rate} cm/s. How fast is its area growing (cm²/s) when the radius is ${R0} cm?`,
        value: 2 * Math.PI * R0 * rate,
        typed: `${2 * R0 * rate}*pi`,
        tex: R`${2 * R0 * rate}\pi`,
        truth: `2*pi*${R0}*${rate}`,
        hint: R`Differentiate {{A=\pi r^{2}|A equals pi r squared}} with respect to time.`,
        solution: [wl(R`\frac{dA}{dt}=2\pi r\frac{dr}{dt}`, 'Chain rule in time.'), wl(R`=2\pi(${R0})(${rate})=${2 * R0 * rate}\pi`, `About ${(2 * Math.PI * R0 * rate).toFixed(1)} cm²/s.`)],
        mistakes: [{ value: Math.PI * R0 * R0, say: 'That is the area itself. The question asks for its rate of change dA/dt.' }],
      });
    },
  },
  {
    id: 'calc-applications.newton',
    topic: 'calc-applications',
    name: 'One step of Newton’s method',
    prereqs: ['calc-derivative.tangent'],
    gen: (r) => {
      const N = r.pick([2, 3, 5, 7, 10, 11, 13]), x0 = r.int(1, 4);
      const f = frac(x0 * x0 + N, 2 * x0);
      return numeric({
        prompt: `Apply one step of Newton’s method to ${m(`f(x)=x^{2}-${N}`)} starting from ${m(`x_0=${x0}`)}. What is ${m('x_1')}?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `${x0} - (${x0}**2 - ${N})/(2*${x0})`,
        hint: R`{{x_1=x_0-f(x_0)/f'(x_0)|x 1 equals x 0 minus f of x 0 over f prime of x 0}}.`,
        solution: [wl(R`x_1=${x0}-\frac{${x0 * x0}-${N}}{${2 * x0}}`, 'Newton update.'), wl(`=${f.tex}`, `≈ ${f.value.toFixed(4)}; √${N} ≈ ${Math.sqrt(N).toFixed(4)}.`)],
        mistakes: [{ value: x0 + (x0 * x0 - N) / (2 * x0), say: 'Sign: Newton subtracts f/f′. x₁ = x₀ − f(x₀)/f′(x₀).' }],
      });
    },
  },
  // ------------------------------------------------------------------ integrals
  {
    id: 'calc-integral.antiderivative',
    topic: 'calc-integral',
    name: 'Antiderivatives of polynomials',
    gen: (r) => {
      const t: Term[] = [[r.nz(-4, 4) * 3, 2], [r.nz(-5, 5) * 2, 1], [r.nz(-6, 6), 0]];
      const f = poly(t);
      const F = poly(t.map(([c, p]) => [c / (p + 1), p + 1] as Term));
      return expression({
        prompt: `Find the antiderivative ${m('F(x)')} of ${m(`f(x)=${f.tex}`)} with ${m('F(0)=0')}.`,
        expr: F.expr,
        tex: `F(x)=${F.tex}`,
        truth: `integrate(${f.py}, x)`,
        hint: R`Raise each power by one and divide by the new power: {{x^{n}\to\frac{x^{n+1}}{n+1}|x to the n becomes x to the n plus 1 over n plus 1}}.`,
        solution: [wl(`F(x)=${F.tex}+C`, 'Reverse power rule term by term.'), wl('F(0)=0\\Rightarrow C=0', 'The condition fixes the constant.')],
        mistakes: [{ expr: poly(dpoly(t)).expr, say: 'That is the derivative. Integration goes the other way: raise the power and divide by it.' }],
      });
    },
  },
  {
    id: 'calc-integral.definite',
    topic: 'calc-integral',
    name: 'Definite integrals with the Fundamental Theorem',
    prereqs: ['calc-integral.antiderivative'],
    gen: (r) => {
      const t: Term[] = [[r.nz(-3, 3) * 3, 2], [r.int(-4, 4) * 2, 1], [r.int(-5, 5), 0]];
      const a = r.int(-2, 1), b = a + r.int(1, 3);
      const f = poly(t), F = (x: number) => t.reduce((s, [c, p]) => s + (c / (p + 1)) * x ** (p + 1), 0);
      const v = F(b) - F(a);
      return numeric({
        prompt: `Evaluate ${m(R`\int_{${a}}^{${b}}\left(${f.tex}\right)dx`)}.`,
        value: v,
        truth: `integrate(${f.py}, (x, ${a}, ${b}))`,
        hint: 'Find an antiderivative F, then compute F(upper) − F(lower).',
        solution: [wl(`F(x)=${poly(t.map(([c, p]) => [c / (p + 1), p + 1] as Term)).tex}`, 'Antiderivative.'), wl(`F(${b})-F(${a})=${F(b)}-${n(F(a), true)}=${v}`, 'Fundamental Theorem of Calculus.')],
        mistakes: [{ value: F(a) - F(b), say: 'Order: it is F(upper) − F(lower).' }],
      });
    },
  },
  {
    id: 'calc-integral.area',
    topic: 'calc-integral',
    name: 'Area between curves',
    prereqs: ['calc-integral.definite'],
    gen: (r) => {
      const k = r.int(1, 6);
      const f = frac(k ** 3, 6);
      return numeric({
        prompt: `Find the area enclosed between ${m('y=x^{2}')} and ${m(`y=${k === 1 ? '' : k}x`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `integrate(${k}*x - x**2, (x, 0, ${k}))`,
        hint: `Find where they cross, then integrate (top − bottom) between the crossings.`,
        solution: [wl(R`x^{2}=${k}x\Rightarrow x=0,\ ${k}`, 'Intersection points.'), wl(R`\int_{0}^{${k}}(${k}x-x^{2})\,dx=\frac{${k}^{3}}{2}-\frac{${k}^{3}}{3}=${f.tex}`, 'The line is above the parabola between the crossings.')],
        mistakes: [{ value: -f.value, say: 'An area is positive: integrate top minus bottom (the line is above the parabola here).' }],
      });
    },
  },
  {
    id: 'calc-integral.ftc',
    topic: 'calc-integral',
    name: 'Derivative of an integral (FTC part 1)',
    prereqs: ['calc-rules.chain'],
    gen: (r) => {
      const c = r.int(1, 5), p = r.int(1, 3);
      const fT = `t^{2}+${c}`;
      const v = (p ** 4 + c) * 2 * p;
      return numeric({
        prompt: `Let ${m(R`G(x)=\int_{0}^{x^{2}}(${fT})\,dt`)}. Find ${m(`G'(${p})`)}.`,
        value: v,
        truth: `diff(integrate(Symbol('t')**2 + ${c}, (Symbol('t'), 0, x**2)), x).subs(x, ${p})`,
        hint: R`FTC: {{\frac{d}{dx}\int_{0}^{u}f(t)dt=f(u)\,u'|the derivative is f of u times u prime}} with u = x².`,
        solution: [wl(R`G'(x)=f(x^{2})\cdot2x=(x^{4}+${c})\cdot2x`, 'FTC plus the chain rule.'), wl(`G'(${p})=(${p ** 4}+${c})\\cdot${2 * p}=${v}`, 'Substitute.')],
        mistakes: [{ value: p ** 4 + c, say: 'The upper limit is x², not x, so multiply by its derivative 2x (chain rule).', skill: 'calc-rules.chain' }],
      });
    },
  },
  {
    id: 'calc-integral.riemann',
    topic: 'calc-integral',
    name: 'Riemann sums',
    gen: (r) => {
      const b = r.pick([1, 2, 3, 4, 5, 6]), nn = 4;
      const h = b / nn;
      const left = [0, 1, 2, 3].reduce((s, i) => s + h * (i * h) ** 2, 0);
      const f = frac(7 * b ** 3, 32);
      return numeric({
        prompt: `Estimate ${m(R`\int_{0}^{${b}}x^{2}\,dx`)} with a left Riemann sum using ${nn} equal subintervals.`,
        value: left,
        typed: f.text,
        tex: f.tex,
        truth: [0, 1, 2, 3].map((i) => `Rational(${b},4)*(${i}*Rational(${b},4))**2`).join(' + '),
        hint: `Width h = ${b}/4. Add h·f at the left end of each piece: x = 0, h, 2h, 3h.`,
        solution: [wl(R`h=${h},\ \ \sum h\,f(x_i)=${h}\left(0^{2}+${h}^{2}+${2 * h}^{2}+${3 * h}^{2}\right)`, 'Left endpoints.'), wl(`=${f.tex}`, `Exact value ${frac(b ** 3, 3).tex.replace(/\\/g, '')}: the left sum underestimates an increasing function.`)],
        mistakes: [{ value: b ** 3 / 3, say: 'That is the exact integral. The question asks for the left Riemann sum with 4 rectangles.' }],
      });
    },
  },
  // ------------------------------------------------------------------ techniques
  {
    id: 'calc-techniques.substitution',
    topic: 'calc-techniques',
    name: 'Integration by substitution',
    prereqs: ['calc-integral.definite', 'calc-rules.chain'],
    gen: (r) => {
      const c = r.int(1, 2), k = r.int(1, 3);
      const top = (c * c + 1) ** (k + 1) - 1, bot = 2 * (k + 1);
      const f = frac(top, bot);
      return numeric({
        prompt: `Evaluate ${m(R`\int_{0}^{${c}}x\,(x^{2}+1)^{${k}}\,dx`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `integrate(x*(x**2 + 1)**${k}, (x, 0, ${c}))`,
        hint: R`Let {{u=x^{2}+1|u equals x squared plus 1}}, so {{du=2x\,dx|d u equals 2 x d x}}. Change the limits too.`,
        solution: [wl(R`u=x^{2}+1:\ \ x\,dx=\tfrac12du,\ \ u:1\to${c * c + 1}`, 'Substitute and change limits.'), wl(R`\tfrac12\int_{1}^{${c * c + 1}}u^{${k}}du=\frac{${c * c + 1}^{${k + 1}}-1}{${bot}}=${f.tex}`, 'Power rule in u.')],
        mistakes: [{ value: f.value * 2, say: 'You dropped the factor ½ from du = 2x dx.' }],
      });
    },
  },
  {
    id: 'calc-techniques.parts',
    topic: 'calc-techniques',
    name: 'Integration by parts',
    prereqs: ['calc-integral.definite', 'calc-rules.product'],
    gen: (r) => {
      const k = r.int(1, 3);
      const v = (Math.exp(k) * (k - 1) + 1) / (k * k);
      return numeric({
        prompt: `Evaluate ${m(R`\int_{0}^{1}x\,e^{${k === 1 ? '' : k}x}\,dx`)}.`,
        value: v,
        typed: `(e^${k}*(${k}-1)+1)/${k * k}`,
        tex: R`\frac{${k === 1 ? '' : `${k - 1}e^{${k}}`}+1}{${k * k}}`.replace('{+1}', '{1}'),
        truth: `integrate(x*exp(${k}*x), (x, 0, 1))`,
        hint: R`Parts with u = x, {{dv=e^{${k}x}dx|d v equals e to the ${k} x d x}}: {{\int u\,dv=uv-\int v\,du|integral u d v equals u v minus integral v d u}}.`,
        solution: [wl(R`u=x,\ v=\tfrac1{${k}}e^{${k}x}`, 'Choose u to become simpler when differentiated.'), wl(R`\Big[\tfrac{x}{${k}}e^{${k}x}\Big]_0^1-\tfrac1{${k}}\int_0^1e^{${k}x}dx=\tfrac{e^{${k}}}{${k}}-\tfrac{e^{${k}}-1}{${k * k}}`, 'uv minus the integral of v du.'), wl(R`=${v.toFixed(6)}`, 'Numerical value.')],
        relTol: 1e-5,
      });
    },
  },
  {
    id: 'calc-techniques.partialfractions',
    topic: 'calc-techniques',
    name: 'Partial fractions',
    prereqs: ['calc-integral.definite'],
    gen: (r) => {
      const k = r.int(1, 4);
      const v = (Math.log(2 / (2 + k)) - Math.log(1 / (1 + k))) / k;
      return numeric({
        prompt: `Evaluate ${m(R`\int_{1}^{2}\frac{dx}{x(x+${k})}`)}.`,
        value: v,
        typed: `(ln(2/${2 + k}) - ln(1/${1 + k}))/${k}`,
        tex: R`\frac1{${k}}\ln\frac{${2 * (1 + k)}}{${2 + k}}`,
        truth: `integrate(1/(x*(x + ${k})), (x, 1, 2))`,
        relTol: 1e-6,
        hint: R`Write {{\frac{1}{x(x+${k})}=\frac{A}{x}+\frac{B}{x+${k}}|1 over x times x plus ${k} equals A over x plus B over x plus ${k}}}.`,
        solution: [wl(R`\frac{1}{x(x+${k})}=\frac{1}{${k}}\Big(\frac1x-\frac1{x+${k}}\Big)`, 'Partial fractions: A = 1/k, B = −1/k.'), wl(R`\frac1{${k}}\Big[\ln\frac{x}{x+${k}}\Big]_1^2=\frac1{${k}}\ln\frac{${2 * (1 + k)}}{${2 + k}}`, `≈ ${v.toFixed(5)}.`)],
      });
    },
  },
  {
    id: 'calc-techniques.choose',
    topic: 'calc-techniques',
    name: 'Choosing an integration technique',
    gen: (r) => {
      const cases = [
        { tex: R`\int x\cos x\,dx`, right: 'By parts', why: 'A product of a polynomial and a trig function: differentiate x away.' },
        { tex: R`\int x\cos(x^{2})\,dx`, right: 'Substitution', why: 'The derivative of the inside, 2x, appears as a factor.' },
        { tex: R`\int\frac{dx}{x^{2}-4}`, right: 'Partial fractions', why: 'A rational function whose denominator factors as (x − 2)(x + 2).' },
        { tex: R`\int_0^1e^{-x^{2}}dx`, right: 'Numerical quadrature', why: 'e^(−x²) has no elementary antiderivative.' },
        { tex: R`\int x^{2}e^{x}\,dx`, right: 'By parts', why: 'Polynomial times exponential: parts twice.' },
        { tex: R`\int\frac{2x}{x^{2}+1}dx`, right: 'Substitution', why: 'The top is the derivative of the bottom.' },
      ];
      const c = r.pick(cases);
      const all = ['By parts', 'Substitution', 'Partial fractions', 'Numerical quadrature'];
      return choice(r, {
        prompt: `Which technique fits ${m(c.tex)} best?`,
        correct: c.right,
        wrong: all.filter((x) => x !== c.right),
        hint: 'Look for: inside-derivative (substitution), product with a polynomial (parts), factorable rational (partial fractions), no closed form (numeric).',
        solution: [wl(c.tex, c.why)],
      });
    },
  },
  // ------------------------------------------------------------------ series
  {
    id: 'calc-series.geometric',
    topic: 'calc-series',
    name: 'Geometric series',
    gen: (r) => {
      const a = r.nz(-6, 6), q = r.int(2, 6), p = r.nz(-(q - 1), q - 1);
      const s = frac(a * q, q - p);
      return numeric({
        prompt: `Find ${m(R`\sum_{n=0}^{\infty}${a}\left(${frac(p, q).tex}\right)^{n}`)}.`,
        value: s.value,
        typed: s.text,
        tex: s.tex,
        truth: `${a}/(1 - Rational(${p}, ${q}))`,
        hint: R`{{\sum_{n=0}^{\infty}ar^{n}=\frac{a}{1-r}|the sum of a r to the n is a over 1 minus r}} when |r| < 1.`,
        solution: [wl(R`\frac{${a}}{1-\left(${frac(p, q).tex}\right)}=${s.tex}`, 'First term over one minus the ratio.')],
        mistakes: [{ value: (a * p) / (q - p), say: 'The sum starts at n = 0, so the first term is a itself: a/(1 − r).' }],
      });
    },
  },
  {
    id: 'calc-series.pseries',
    topic: 'calc-series',
    name: 'Convergence of p-series and geometric series',
    gen: (r) => {
      const cases = [
        { tex: R`\sum_{n=1}^{\infty}\frac{1}{n}`, conv: false, why: 'Harmonic series (p = 1): diverges.' },
        { tex: R`\sum_{n=1}^{\infty}\frac{1}{n^{2}}`, conv: true, why: 'p-series with p = 2 > 1: converges (to π²/6).' },
        { tex: R`\sum_{n=1}^{\infty}\frac{1}{\sqrt n}`, conv: false, why: 'p = 1/2 ≤ 1: diverges.' },
        { tex: R`\sum_{n=1}^{\infty}\frac{1}{n^{3/2}}`, conv: true, why: 'p = 3/2 > 1: converges.' },
        { tex: R`\sum_{n=0}^{\infty}\left(\tfrac{5}{4}\right)^{n}`, conv: false, why: 'Geometric with |r| = 5/4 ≥ 1: diverges.' },
        { tex: R`\sum_{n=0}^{\infty}\left(-\tfrac{2}{3}\right)^{n}`, conv: true, why: 'Geometric with |r| = 2/3 < 1: converges.' },
        { tex: R`\sum_{n=1}^{\infty}\frac{n}{n+1}`, conv: false, why: 'Terms tend to 1, not 0: diverges (divergence test).' },
      ];
      const c = r.pick(cases);
      return choice(r, {
        prompt: `Does ${m(c.tex)} converge?`,
        correct: c.conv ? 'Converges' : 'Diverges',
        wrong: [c.conv ? { text: 'Diverges', say: 'Check the test again: for 1/nᵖ it converges exactly when p > 1; geometric when |r| < 1.' } : { text: 'Converges', say: 'Terms going to 0 is not enough (the harmonic series diverges). Use the p-test or ratio.' }],
        hint: R`p-series {{\sum1/n^{p}|sum of 1 over n to the p}} converge iff p > 1; geometric iff |r| < 1; if terms don’t tend to 0, it diverges.`,
        solution: [wl(c.tex, c.why)],
      });
    },
  },
  {
    id: 'calc-series.taylor',
    topic: 'calc-series',
    name: 'Taylor (Maclaurin) coefficients',
    prereqs: ['calc-rules.chain'],
    gen: (r) => {
      const a = r.nz(-3, 3), k = r.int(2, 4);
      const f = frac(a ** k, fact(k));
      return numeric({
        prompt: `What is the coefficient of ${m(`x^{${k}}`)} in the Maclaurin series of ${m(`e^{${a}x}`)}?`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `series(exp(${a}*x), x, 0, ${k + 1}).removeO().coeff(x, ${k})`,
        hint: R`{{e^{u}=\sum u^{n}/n!|e to the u is the sum of u to the n over n factorial}}; substitute u = ${a}x.`,
        solution: [wl(R`e^{${a}x}=\sum\frac{(${a}x)^{n}}{n!}`, 'Substitute into the series for e^u.'), wl(R`\frac{(${a})^{${k}}}{${k}!}=${f.tex}`, `The n = ${k} term.`)],
        mistakes: [{ value: a ** k, say: `Divide by ${k}! — Taylor coefficients are f⁽ⁿ⁾(0)/n!.` }],
      });
    },
  },
  {
    id: 'calc-series.radius',
    topic: 'calc-series',
    name: 'Radius of convergence',
    prereqs: ['calc-series.geometric'],
    gen: (r) => {
      const c = r.int(2, 9);
      return numeric({
        prompt: `Find the radius of convergence of ${m(R`\sum_{n=0}^{\infty}\frac{n\,x^{n}}{${c}^{n}}`)}.`,
        value: c,
        truth: `1/limit(((Symbol('n')+1)/${c}**(Symbol('n')+1))/(Symbol('n')/${c}**Symbol('n')), Symbol('n'), oo)`,
        hint: R`Ratio test: {{\left|\frac{a_{n+1}}{a_n}\right|\to\frac{|x|}{${c}}|the ratio tends to absolute x over ${c}}}.`,
        solution: [wl(R`\left|\frac{(n+1)x^{n+1}/${c}^{n+1}}{n x^{n}/${c}^{n}}\right|=\frac{n+1}{n}\frac{|x|}{${c}}\to\frac{|x|}{${c}}`, 'Ratio test.'), wl(R`\frac{|x|}{${c}}<1\iff|x|<${c}`, `Radius ${c}.`)],
        mistakes: [{ value: 1 / c, say: 'Upside down: the series converges for |x|/c < 1, i.e. |x| < c.' }],
      });
    },
  },
  // ------------------------------------------------------------------ partial derivatives
  {
    id: 'calc-partials.compute',
    topic: 'calc-partials',
    name: 'Computing partial derivatives',
    prereqs: ['calc-rules.power'],
    gen: (r) => {
      const a = r.nz(-4, 4), mm = r.int(2, 3), nn = r.int(1, 3), b = r.nz(-5, 5), c = r.nz(-4, 4);
      return expression({
        prompt: `For ${m(`f(x,y)=${a}x^{${mm}}y^{${nn}}+${n(b, true)}xy+${n(c, true)}y^{2}`)}, find ${m(R`\frac{\partial f}{\partial x}`)}.`,
        expr: `${a * mm}*x^${mm - 1}*y^${nn} + ${b}*y`,
        tex: R`f_x=${a * mm}x^{${mm - 1}}y^{${nn}}+${n(b, true)}y`,
        vars: ['x', 'y'],
        truth: `diff(${a}*x**${mm}*y**${nn} + ${b}*x*y + ${c}*y**2, x)`,
        hint: 'Treat y as a constant and differentiate with respect to x.',
        solution: [wl(R`f_x=${a * mm}x^{${mm - 1}}y^{${nn}}+${n(b, true)}y+0`, `y is constant: the ${c}y² term vanishes.`)],
        mistakes: [{ expr: `${a * mm}*x^${mm - 1}*y^${nn} + ${b}*y + ${2 * c}*y`, say: `When differentiating in x, y is a constant: ${c}y² is a constant and its x-derivative is 0.` }],
      });
    },
  },
  {
    id: 'calc-partials.evaluate',
    topic: 'calc-partials',
    name: 'Partial derivatives at a point',
    prereqs: ['calc-partials.compute'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-4, 4), p = r.int(-2, 2), q = r.nz(-2, 2);
      const v = 2 * a * p * p * q + b; // f = a x² y² + b y  →  f_y = 2a x² y + b
      return numeric({
        prompt: `For ${m(`f(x,y)=${a}x^{2}y^{2}+${n(b, true)}y`)}, find ${m(R`\frac{\partial f}{\partial y}`)} at ${m(`(${p},${q})`)}.`,
        value: v,
        truth: `diff(${a}*x**2*Symbol('y')**2 + ${b}*Symbol('y'), Symbol('y')).subs({x: ${p}, Symbol('y'): ${q}})`,
        hint: 'Differentiate in y with x held fixed, then substitute both values.',
        solution: [wl(R`f_y=${2 * a}x^{2}y+${n(b, true)}`, 'x is constant.'), wl(R`f_y(${p},${q})=${2 * a}(${p})^{2}(${q})+${n(b, true)}=${v}`, 'Substitute.')],
      });
    },
  },
  {
    id: 'calc-partials.mixed',
    topic: 'calc-partials',
    name: 'Mixed second partial derivatives',
    prereqs: ['calc-partials.compute'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-4, 4), p = r.int(-2, 2), q = r.int(-2, 2);
      const v = 6 * a * p * p * q + b; // f = a x³ y² + b x y → f_xy = 6a x² y + b
      return numeric({
        prompt: `For ${m(`f(x,y)=${a}x^{3}y^{2}+${n(b, true)}xy`)}, find ${m('f_{xy}')} at ${m(`(${p},${q})`)}.`,
        value: v,
        truth: `diff(${a}*x**3*Symbol('y')**2 + ${b}*x*Symbol('y'), x, Symbol('y')).subs({x: ${p}, Symbol('y'): ${q}})`,
        hint: 'Differentiate in x, then differentiate the result in y (the order does not matter for smooth f).',
        solution: [wl(R`f_x=${3 * a}x^{2}y^{2}+${n(b, true)}y`, 'First in x.'), wl(R`f_{xy}=${6 * a}x^{2}y+${n(b, true)}`, 'Then in y.'), wl(`f_{xy}(${p},${q})=${v}`, 'Substitute.')],
      });
    },
  },
  // ------------------------------------------------------------------ gradient
  {
    id: 'calc-gradient.directional',
    topic: 'calc-gradient',
    name: 'Directional derivatives',
    prereqs: ['calc-partials.evaluate'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-3, 3), p = r.int(-2, 2), q = r.int(-2, 2);
      const [ux, uy] = r.pick([[3, 4], [4, 3], [-3, 4], [3, -4], [0, 5], [5, 0]] as const);
      const gx = 2 * a * p, gy = 2 * b * q;
      const f = frac(gx * ux + gy * uy, 5);
      return numeric({
        prompt: `${m(`f(x,y)=${a}x^{2}+${n(b, true)}y^{2}`)}. Find the directional derivative at ${m(`(${p},${q})`)} in the direction of ${m(`(${ux},${uy})`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `(2*(${a})*(${p})*(${ux}) + 2*(${b})*(${q})*(${uy}))/sqrt((${ux})**2 + (${uy})**2)`,
        hint: R`{{D_{\mathbf u}f=\nabla f\cdot\mathbf u|D u f equals grad f dot u}} with u a unit vector: divide the direction by its length 5.`,
        solution: [wl(R`\nabla f(${p},${q})=(${gx},${gy})`, 'Gradient.'), wl(R`\mathbf u=\tfrac15(${ux},${uy})`, 'Unit vector.'), wl(R`D_{\mathbf u}f=\frac{${gx}\cdot${n(ux, true)}+${n(gy, true)}\cdot${n(uy, true)}}{5}=${f.tex}`, 'Dot product.')],
        mistakes: [{ value: gx * ux + gy * uy, say: 'Use a unit vector: divide the direction (length 5) by 5 first.' }],
      });
    },
  },
  {
    id: 'calc-gradient.steepest',
    topic: 'calc-gradient',
    name: 'Steepest ascent: size of the gradient',
    prereqs: ['calc-partials.evaluate'],
    gen: (r) => {
      const [gx0, gy0, len] = r.pick([[6, 8, 10], [8, 6, 10], [12, 16, 20], [10, 24, 26], [16, 12, 20]] as const);
      const a = gx0 / 2, b = gy0 / 2; // f = a x² + b y² at (1,1) → ∇f = (2a, 2b)
      return numeric({
        prompt: `${m(`f(x,y)=${a}x^{2}+${b}y^{2}`)}. What is the largest rate of increase of f at ${m('(1,1)')}?`,
        value: len,
        truth: `sqrt((2*${a})**2 + (2*${b})**2)`,
        hint: 'The maximum directional derivative is the length of the gradient, in the gradient’s direction.',
        solution: [wl(R`\nabla f(1,1)=(${2 * a},${2 * b})`, 'Gradient.'), wl(R`\lvert\nabla f\rvert=\sqrt{${4 * a * a}+${4 * b * b}}=${len}`, 'Its length.')],
        mistakes: [{ value: 2 * a + 2 * b, say: 'The rate is the length √(fₓ² + f_y²), not the sum of the components.' }],
      });
    },
  },
  {
    id: 'calc-gradient.classify',
    topic: 'calc-gradient',
    name: 'Classifying critical points with the Hessian',
    prereqs: ['calc-partials.mixed'],
    gen: (r) => {
      const k = r.pick([0, 1, -1, 3, -3, 4]);
      const sgn = r.pick([1, -1]);
      const det = 4 - k * k;
      const kind = det < 0 ? 'Saddle point' : sgn > 0 ? 'Local minimum' : 'Local maximum';
      const ftex = sgn > 0 ? `x^{2}${k === 0 ? '' : `${k > 0 ? '+' : '-'}${Math.abs(k) === 1 ? '' : Math.abs(k)}xy`}+y^{2}` : `-x^{2}${k === 0 ? '' : `${k > 0 ? '+' : '-'}${Math.abs(k) === 1 ? '' : Math.abs(k)}xy`}-y^{2}`;
      return choice(r, {
        prompt: `${m(`f(x,y)=${ftex}`)} has a critical point at the origin. What kind is it?`,
        correct: kind,
        wrong: ['Local minimum', 'Local maximum', 'Saddle point'].filter((x) => x !== kind).map((x) => ({ text: x, say: R`Use the Hessian: {{D=f_{xx}f_{yy}-f_{xy}^{2}|D equals f x x f y y minus f x y squared}}. D < 0 saddle; D > 0 and f_xx > 0 minimum; D > 0 and f_xx < 0 maximum.` })),
        hint: R`Compute {{D=f_{xx}f_{yy}-f_{xy}^{2}|D equals f x x times f y y minus f x y squared}}.`,
        solution: [wl(R`f_{xx}=${2 * sgn},\ f_{yy}=${2 * sgn},\ f_{xy}=${sgn * k}`, 'Second derivatives.'), wl(R`D=4-${k * k}=${det}`, det < 0 ? 'D < 0: saddle.' : sgn > 0 ? 'D > 0, fₓₓ > 0: minimum.' : 'D > 0, fₓₓ < 0: maximum.')],
      });
    },
  },
  // ------------------------------------------------------------------ multiple integrals
  {
    id: 'calc-multiple.rectangle',
    topic: 'calc-multiple',
    name: 'Double integrals over rectangles',
    prereqs: ['calc-integral.definite'],
    gen: (r) => {
      const a = r.int(1, 4), b = r.int(1, 4), c = r.int(1, 3);
      const f = frac(a * a * b * b * c, 4);
      return numeric({
        prompt: `Evaluate ${m(R`\iint_R ${c === 1 ? '' : c}xy\,dA`)} over the rectangle ${m(R`0\le x\le ${a},\ 0\le y\le ${b}`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `integrate(integrate(${c}*x*Symbol('y'), (x, 0, ${a})), (Symbol('y'), 0, ${b}))`,
        hint: 'The integrand factors, so the double integral is a product of two single integrals.',
        solution: [wl(R`${c}\int_0^{${a}}x\,dx\int_0^{${b}}y\,dy=${c}\cdot\frac{${a * a}}{2}\cdot\frac{${b * b}}{2}`, 'Separate the variables.'), wl(`=${f.tex}`, 'Multiply.')],
      });
    },
  },
  {
    id: 'calc-multiple.polar',
    topic: 'calc-multiple',
    name: 'Double integrals in polar coordinates',
    prereqs: ['calc-multiple.rectangle'],
    gen: (r) => {
      const R0 = r.int(1, 4);
      const f = frac(R0 ** 4, 2);
      return numeric({
        prompt: `Evaluate ${m(R`\iint_D(x^{2}+y^{2})\,dA`)} over the disc ${m(R`x^{2}+y^{2}\le${R0 * R0}`)}.`,
        value: (Math.PI * R0 ** 4) / 2,
        typed: `${f.text}*pi`,
        tex: `${f.tex}\\pi`,
        truth: `integrate(integrate(Symbol('r')**3, (Symbol('r'), 0, ${R0})), (Symbol('t'), 0, 2*pi))`,
        hint: R`In polar coordinates {{x^{2}+y^{2}=r^{2}|x squared plus y squared equals r squared}} and {{dA=r\,dr\,d\theta|d A equals r d r d theta}}.`,
        solution: [wl(R`\int_0^{2\pi}\int_0^{${R0}}r^{2}\cdot r\,dr\,d\theta`, 'Do not forget the extra factor r.'), wl(R`=2\pi\cdot\frac{${R0}^{4}}{4}=${f.tex}\pi`, 'Integrate.')],
        mistakes: [{ value: (2 * Math.PI * R0 ** 3) / 3, say: 'Missing the Jacobian: in polar coordinates dA = r dr dθ, so the integrand becomes r²·r.' }],
      });
    },
  },
  {
    id: 'calc-multiple.jacobian',
    topic: 'calc-multiple',
    name: 'Jacobian of a change of variables',
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.int(-3, 3), c = r.int(-3, 3);
      let d = r.nz(-3, 3);
      while (a * d - b * c === 0) d = r.nz(-3, 3);
      const det = a * d - b * c;
      return numeric({
        prompt: `The change of variables ${m(`x=${lin2(a, 'u', b, 'v')},\\ y=${lin2(c, 'u', d, 'v')}`)} scales areas by what factor ${m(R`\lvert J\rvert`)}?`,
        value: Math.abs(det),
        truth: `Abs(${a}*${d} - ${b}*${c})`,
        hint: R`{{J=\det\begin{pmatrix}x_u&x_v\\y_u&y_v\end{pmatrix}|J is the determinant of the partial derivatives}}.`,
        solution: [wl(R`J=\det\begin{pmatrix}${a}&${b}\\${c}&${d}\end{pmatrix}=${det}`, 'Determinant of the matrix of partials.'), wl(R`\lvert J\rvert=${Math.abs(det)}`, 'Area scale factor (2.4).')],
        mistakes: [{ value: a + d, say: 'That is the trace. The area factor is the absolute determinant.' }],
      });
    },
  },
  // ------------------------------------------------------------------ vector calculus
  {
    id: 'calc-vectorcalc.divergence',
    topic: 'calc-vectorcalc',
    name: 'Divergence',
    prereqs: ['calc-partials.evaluate'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-3, 3), c = r.nz(-3, 3);
      const p = r.int(-2, 2), q = r.int(-2, 2), s = r.int(-2, 2);
      const v = 2 * a * p * q + b * s + c * p; // F = (a x² y, b y z, c x z)
      return numeric({
        prompt: `Find ${m(R`\nabla\cdot\mathbf F`)} at ${m(`(${p},${q},${s})`)} for ${m(R`\mathbf F=(${a}x^{2}y,\ ${b}yz,\ ${c}xz)`)}.`,
        value: v,
        truth: `(diff(${a}*x**2*Symbol('y'), x) + diff(${b}*Symbol('y')*Symbol('z'), Symbol('y')) + diff(${c}*x*Symbol('z'), Symbol('z'))).subs({x: ${p}, Symbol('y'): ${q}, Symbol('z'): ${s}})`,
        hint: R`{{\nabla\cdot\mathbf F=P_x+Q_y+R_z|divergence equals P x plus Q y plus R z}}: each component differentiated in its own variable.`,
        solution: [wl(R`\nabla\cdot\mathbf F=${2 * a}xy+${n(b, true)}z+${n(c, true)}x`, 'Sum of the three partials.'), wl(`=${v}`, 'Substitute the point.')],
      });
    },
  },
  {
    id: 'calc-vectorcalc.curl',
    topic: 'calc-vectorcalc',
    name: 'Curl of a 2D field',
    prereqs: ['calc-partials.evaluate'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-3, 3), p = r.int(-2, 2), q = r.int(-2, 2);
      const v = 2 * b * p - 2 * a * q; // F = (a y², b x²)
      return numeric({
        prompt: `For ${m(R`\mathbf F=(${a}y^{2},\ ${b}x^{2})`)}, find the scalar curl ${m(R`\frac{\partial Q}{\partial x}-\frac{\partial P}{\partial y}`)} at ${m(`(${p},${q})`)}.`,
        value: v,
        truth: `(diff(${b}*x**2, x) - diff(${a}*Symbol('y')**2, Symbol('y'))).subs({x: ${p}, Symbol('y'): ${q}})`,
        hint: 'P is the first component, Q the second. Q_x − P_y.',
        solution: [wl(R`Q_x=${2 * b}x,\ \ P_y=${2 * a}y`, 'Partials.'), wl(`${2 * b}(${p})-${n(2 * a, true)}(${q})=${v}`, 'Q_x − P_y at the point.')],
        mistakes: [{ value: -v, say: 'Order: the 2D curl is Q_x − P_y.' }],
      });
    },
  },
  {
    id: 'calc-vectorcalc.conservative',
    topic: 'calc-vectorcalc',
    name: 'Line integrals of gradient fields',
    prereqs: ['calc-gradient.directional'],
    gen: (r) => {
      const a = r.nz(-3, 3), b = r.nz(-3, 3);
      const A = [r.int(-2, 2), r.int(-2, 2)], B = [r.int(-2, 3), r.int(-2, 3)];
      const phi = (x: number, y: number) => a * x * x * y + b * y;
      const v = phi(B[0], B[1]) - phi(A[0], A[1]);
      return numeric({
        prompt: `${m(R`\mathbf F=\nabla\varphi`)} with ${m(R`\varphi=${a}x^{2}y+${n(b, true)}y`)}. Find ${m(R`\int_C\mathbf F\cdot d\mathbf r`)} along any path C from ${m(`(${A[0]},${A[1]})`)} to ${m(`(${B[0]},${B[1]})`)}.`,
        value: v,
        truth: `(${a}*x**2*Symbol('y') + ${b}*Symbol('y')).subs({x: ${B[0]}, Symbol('y'): ${B[1]}}) - (${a}*x**2*Symbol('y') + ${b}*Symbol('y')).subs({x: ${A[0]}, Symbol('y'): ${A[1]}})`,
        hint: 'For a gradient field the line integral depends only on the endpoints: φ(end) − φ(start).',
        solution: [wl(R`\int_C\nabla\varphi\cdot d\mathbf r=\varphi(${B[0]},${B[1]})-\varphi(${A[0]},${A[1]})`, 'Fundamental theorem for line integrals.'), wl(`=${phi(B[0], B[1])}-${n(phi(A[0], A[1]), true)}=${v}`, 'Evaluate.')],
        mistakes: [{ value: -v, say: 'Order: φ(end) − φ(start).' }],
      });
    },
  },
  {
    id: 'calc-vectorcalc.green',
    topic: 'calc-vectorcalc',
    name: 'Green’s theorem',
    prereqs: ['calc-vectorcalc.curl', 'calc-multiple.rectangle'],
    gen: (r) => {
      const a = r.int(1, 5), b = r.int(1, 5), k = r.int(1, 3);
      const v = 2 * k * a * b;
      return numeric({
        prompt: `Use Green’s theorem to find ${m(R`\oint_C(-${k === 1 ? '' : k}y\,dx+${k === 1 ? '' : k}x\,dy)`)} anticlockwise around the rectangle ${m(R`0\le x\le${a},\ 0\le y\le${b}`)}.`,
        value: v,
        truth: `integrate(integrate(${k} - (-${k}), (x, 0, ${a})), (Symbol('y'), 0, ${b}))`,
        hint: R`Green: {{\oint P\,dx+Q\,dy=\iint(Q_x-P_y)\,dA|the circulation equals the double integral of Q x minus P y}}.`,
        solution: [wl(R`Q_x-P_y=${k}-(-${k})=${2 * k}`, 'The curl is constant.'), wl(R`\iint_R${2 * k}\,dA=${2 * k}\cdot${a * b}=${v}`, 'Constant times the area.')],
        mistakes: [{ value: k * a * b, say: 'Q_x − P_y = k − (−k) = 2k: both terms contribute.' }],
      });
    },
  },
];
