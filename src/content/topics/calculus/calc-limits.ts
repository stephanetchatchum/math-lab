/**
 * Calculus 1.1 — Limits and continuity.
 * Numbers quoted in the text were computed in Python (double precision).
 */
import type { AnimationDef, Pt, QuantityClass, Readout, Role, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';

const R = String.raw;

const sinc = (x: number) => (x === 0 ? NaN : Math.sin(x) / x);
const hole = (at: Pt, role: Role | QuantityClass = 'q-f'): SceneItem => ({ kind: 'point', at, role, hollow: true, r: 6 });

// ------------------------------------------------------------------ animations

/** Approaching the hole in (x² − 1)/(x − 1) from both sides. */
function approachAnim(): AnimationDef {
  const f = (x: number) => (x === 1 ? NaN : (x * x - 1) / (x - 1));
  const hs = [0.8, 0.5, 0.25, 0.1, 0.01];
  const frames = hs.map((h, k) => {
    const L: Pt = [1 - h, f(1 - h)], Rr: Pt = [1 + h, f(1 + h)];
    return frame(
      scene([-0.5, 2.5], [0, 4], [
        { kind: 'fn', f, role: 'q-f', width: 3.5 },
        hole([1, 2]),
        { kind: 'point', at: L, role: 'given', r: 6, label: `x = ${fmt(1 - h, 3)}`, labelDir: 'nw' },
        { kind: 'point', at: Rr, role: 'q-slope', r: 6, label: `x = ${fmt(1 + h, 3)}`, labelDir: 'se' },
        { kind: 'hline', y: 2, role: 'result', label: 'L = 2' },
      ], `Graph of x squared minus 1 over x minus 1, a line with a hole at x equals 1. Points at ${fmt(1 - h, 3)} and ${fmt(1 + h, 3)}.`),
      k === 0
        ? 'The function x squared minus 1, over x minus 1, is undefined at x equals 1: there is a hole. Look at points on either side.'
        : k === hs.length - 1
          ? `Within 0.01 of 1, the values are ${fmt(L[1], 4)} and ${fmt(Rr[1], 4)}. Both sides close in on 2. The limit is 2, though f of 1 does not exist.`
          : `Step closer, to within ${h} of 1. The values are ${fmt(L[1], 4)} from the left and ${fmt(Rr[1], 4)} from the right.`,
      { tex: R`f(${fmt(1 - h, 3)})=${fmt(L[1], 4)},\quad f(${fmt(1 + h, 3)})=${fmt(Rr[1], 4)}`, say: `f of ${fmt(1 - h, 3)} is ${fmt(L[1], 4)}, and f of ${fmt(1 + h, 3)} is ${fmt(Rr[1], 4)}` },
    );
  });
  return anim('approach', 'Approaching a hole from both sides', frames);
}

/** The ε–δ game for f(x) = x² at a = 1, L = 1. */
function epsDeltaAnim(): AnimationDef {
  const f = (x: number) => x * x;
  const rounds: [number, number][] = [[0.8, 0.3], [0.4, 0.15], [0.2, 0.08]];
  const sc = (eps: number, delta: number | null, alt: string): Scene => {
    const items: SceneItem[] = [
      { kind: 'rect', x: -0.2, y: 1 - eps, w: 3, h: 2 * eps, role: 'q-slope', opacity: 0.18 },
      { kind: 'hline', y: 1 + eps, role: 'q-slope', label: `L + ε` },
      { kind: 'hline', y: 1 - eps, role: 'q-slope', label: `L − ε` },
      { kind: 'fn', f, role: 'q-f', width: 3.5 },
      { kind: 'point', at: [1, 1], role: 'active', r: 5 },
    ];
    if (delta !== null) {
      items.push({ kind: 'rect', x: 1 - delta, y: -0.3, w: 2 * delta, h: 3.3, role: 'q-x', opacity: 0.18 });
      items.push({ kind: 'fn', f, from: 1 - delta, to: 1 + delta, role: 'done', width: 6 });
      items.push({ kind: 'brace', a: [1 - delta, -0.15], b: [1 + delta, -0.15], text: `δ = ${delta}`, role: 'q-x' });
    }
    return scene([-0.2, 2.2], [-0.4, 3], items, alt);
  };
  const frames = rounds.flatMap(([eps, delta], i) => [
    frame(sc(eps, null, `Band of width plus or minus ${eps} around L equals 1.`), i === 0 ? `The challenge: keep f of x within epsilon of 1. The opponent picks epsilon equal to ${eps}: the orange band.` : `The opponent shrinks the band: epsilon equals ${eps}.`),
    frame(sc(eps, delta, `Band of half-width ${eps} and an x-window of half-width ${delta}; the curve inside the window stays inside the band.`), `You answer with delta equals ${delta}: for every x within ${delta} of 1, the green part of the curve stays inside the band. Challenge met.`),
  ]);
  frames.push(frame(sc(0.2, 0.08, 'Final round shown again.'), 'Whatever epsilon the opponent picks, you can always find a delta. That is exactly what "the limit of x squared at 1 is 1" means.', { tex: R`\forall\varepsilon>0\ \exists\delta>0:\ 0<|x-1|<\delta\Rightarrow|x^2-1|<\varepsilon`, say: 'for every epsilon greater than zero there is a delta greater than zero such that x within delta of 1 forces x squared within epsilon of 1' }));
  return anim('eps-delta', 'The epsilon–delta game', frames);
}

/** Squeeze: cos x ≤ sin x / x ≤ 1. */
function squeezeAnim(): AnimationDef {
  const windows = [3, 1.5, 0.6, 0.2];
  return anim(
    'squeeze',
    'The squeeze theorem: why sin x / x → 1',
    windows.map((w, k) =>
      frame(
        scene([-w, w], [k < 2 ? 0.4 : 1 - (w * w) / 2.5, k < 2 ? 1.15 : 1 + (w * w) / 20], [
          { kind: 'hline', y: 1, role: 'given', label: 'y = 1' },
          { kind: 'fn', f: Math.cos, role: 'q-slope', width: 2.5 },
          { kind: 'fn', f: sinc, role: 'q-f', width: 3.5 },
          hole([0, 1]),
        ], `Near zero, sine x over x lies between cos x and 1. Window of half-width ${w}.`),
        [
          'Near 0, the curve sine x over x (purple) is trapped: below the line y equals 1 (blue), above the curve cos x (orange).',
          'Zoom in. The two outer curves close in on each other.',
          'Closer still. Both outer curves approach 1 as x goes to 0.',
          'Squeezed between two curves that both tend to 1, sine x over x has no choice: its limit is 1 too.',
        ][k],
      ),
    ),
  );
}

/** Floating-point evaluation of (1 − cos x)/x² as x shrinks. */
export function cosRatioData(): { k: number; naive: number; stable: number }[] {
  return Array.from({ length: 9 }, (_, i) => {
    const x = Math.pow(10, -(i + 1));
    return { k: i + 1, naive: (1 - Math.cos(x)) / (x * x), stable: (2 * Math.sin(x / 2) ** 2) / (x * x) };
  });
}

function cosReveal(): AnimationDef {
  const d = cosRatioData();
  return anim(
    'cos-reveal',
    'What the computer actually returns',
    d.map((p, i) =>
      frame(
        scene([-9.5, -0.5], [-0.05, 0.6], [
          { kind: 'hline', y: 0.5, role: 'result', label: 'true limit 1/2' },
          { kind: 'polyline', points: d.slice(0, i + 1).map((q) => [-q.k, q.naive] as Pt), role: 'error', width: 2.5 },
          ...d.slice(0, i + 1).map((q) => ({ kind: 'point' as const, at: [-q.k, q.naive] as Pt, role: 'error' as const, r: 5 })),
        ], `Computed values of 1 minus cos x over x squared for x from ten to the minus 1 down to ten to the minus ${p.k}.`, { xLabel: 'log₁₀ x', grid: false }),
        p.k <= 4
          ? `x equals 10 to the minus ${p.k}: the computer gives ${fmt(p.naive, 6)}. Close to one half, as expected.`
          : p.k < 8
            ? `x equals 10 to the minus ${p.k}: ${fmt(p.naive, 6)}. The digits are getting worse, not better.`
            : `x equals 10 to the minus ${p.k}: exactly 0. Cos x rounds to exactly 1, so the top is 0. The table converges to the wrong answer.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

type LimFn = { label: string; f: (x: number) => number; a: number; L: number | null; y: [number, number] };
const LIM: Record<string, LimFn> = {
  lin: { label: '2x + 1 at a = 1', f: (x) => 2 * x + 1, a: 1, L: 3, y: [0.5, 5.5] },
  sq: { label: 'x² at a = 2', f: (x) => x * x, a: 2, L: 4, y: [1, 7] },
  sinc: { label: 'sin(x)/x at a = 0', f: sinc, a: 0, L: 1, y: [0.4, 1.3] },
  step: { label: 'step at a = 0', f: (x) => (x < 0 ? 0 : 1), a: 0, L: null, y: [-0.5, 1.5] },
};

const epsLab: SandboxDef = {
  id: 'eps-lab',
  title: 'Epsilon–delta lab',
  intro: R`You play the epsilon–delta game. Pick a challenge {{\varepsilon|epsilon}} (the orange band around {{L|L}}), then find a {{\delta|delta}} (the blue window around {{a|a}}) so the whole curve inside the window stays in the band. For the step function, try {{L=0.5|L equals 0.5}}: no {{\delta|delta}} ever works for small {{\varepsilon|epsilon}}.`,
  choices: [{ id: 'f', label: 'Function', init: 'sq', options: Object.entries(LIM).map(([value, v]) => ({ value, label: v.label })) }],
  sliders: [
    { id: 'eps', label: 'ε (challenge)', min: -2, max: 0, step: 0.05, init: -0.5, log: true, role: 'q-slope', format: (v) => v.toPrecision(2) },
    { id: 'delta', label: 'δ (your answer)', min: -3, max: 0, step: 0.05, init: -0.5, log: true, role: 'q-x', format: (v) => v.toPrecision(2) },
  ],
  render: (s) => {
    const F = LIM[s.choices.f];
    const L = F.L ?? 0.5;
    const { eps, delta } = s.values;
    // worst deviation inside the punctured window
    let worst = 0;
    for (let i = 1; i <= 400; i++) {
      const t = (i / 400) * delta;
      for (const x of [F.a - t, F.a + t]) {
        const v = F.f(x);
        if (Number.isFinite(v)) worst = Math.max(worst, Math.abs(v - L));
      }
    }
    const ok = worst < eps;
    const span = F.y[1] - F.y[0];
    const items: SceneItem[] = [
      { kind: 'rect', x: F.a - 3, y: L - eps, w: 6, h: 2 * eps, role: 'q-slope', opacity: 0.18 },
      { kind: 'rect', x: F.a - delta, y: F.y[0], w: 2 * delta, h: span, role: 'q-x', opacity: 0.15 },
      { kind: 'fn', f: F.f, role: 'q-f', width: 3, samples: 600 },
      { kind: 'fn', f: F.f, from: F.a - delta, to: F.a + delta, role: ok ? 'done' : 'error', width: 6, samples: 300 },
      { kind: 'point', at: [F.a, L], role: 'active', hollow: true, r: 6 },
    ];
    const readouts: Readout[] = [
      { label: 'largest |f(x) − L| in the window', value: worst.toPrecision(3), role: ok ? 'done' : 'error' },
      { label: 'challenge ε', value: eps.toPrecision(3), role: 'q-slope' },
      { label: 'verdict', value: ok ? 'δ works ✓' : 'too wide: shrink δ', role: ok ? 'done' : 'error' },
    ];
    return {
      scene: scene([F.a - 2.5, F.a + 2.5], F.y, items, `${F.label}: band of half-width ${eps.toPrecision(2)} around ${L}, window of half-width ${delta.toPrecision(2)} around ${F.a}.`),
      readouts,
      note: F.L === null ? 'The step jumps from 0 to 1. Any window around 0 contains both values, so for ε < 0.5 no δ works: there is no limit.' : undefined,
    };
  },
  tryThis: [
    R`For {{2x+1|2 x plus 1}}, find the largest {{\delta|delta}} that works for a few values of {{\varepsilon|epsilon}}. What is the pattern?`,
    R`For {{x^2|x squared}} at 2, halving {{\varepsilon|epsilon}} roughly halves the {{\delta|delta}} you need. Why?`,
    'Switch to the step function. Shrink δ as far as you like: for ε below 0.5 the window always contains points at height 0 and at height 1.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-8, 8], [-0.4, 1.3], [{ kind: 'fn', f: sinc, role: 'q-f', width: 3.5, samples: 600 }, hole([0, 1]), { kind: 'label', at: [0.4, 1.18], text: 'x = 0: "error"?', role: 'active', hand: true, size: 22 }], 'Graph of sine x over x: a wave whose central peak heads towards height 1 at x equals 0, where the formula is undefined.');

const topic: Topic = {
  id: 'calc-limits',
  course: 'calculus',
  number: '1.1',
  title: 'Limits and continuity',
  blurb: 'Getting as close as you like: the epsilon idea, visually.',
  icon: '→',
  prereqs: ['f-functions'],
  glossary: [
    { id: 'one-sided-limit', term: 'One-sided limit', def: 'The value f(x) approaches as x approaches a from one side only: {{\\lim_{x\\to a^-}|from the left}} or {{\\lim_{x\\to a^+}|from the right}}. The two-sided limit exists exactly when both exist and agree.' },
    { id: 'epsilon-delta', term: 'Epsilon–delta definition', def: 'The precise meaning of {{\\lim_{x\\to a}f(x)=L|the limit of f at a is L}}: for every {{\\varepsilon>0|epsilon greater than zero}} there is a {{\\delta>0|delta greater than zero}} such that {{0<|x-a|<\\delta|x within delta of a, but not equal}} forces {{|f(x)-L|<\\varepsilon|f of x within epsilon of L}}.' },
    { id: 'removable', term: 'Removable discontinuity', def: 'A hole: the limit exists but the function is undefined there or has a different value. Redefining one point makes it continuous.' },
    { id: 'squeeze', term: 'Squeeze theorem', def: 'If {{g\\le f\\le h|g at most f at most h}} near a and both g and h tend to L, then f tends to L too.' },
    { id: 'ivt', term: 'Intermediate value theorem', def: 'A continuous function on [a, b] takes every value between f(a) and f(b). In particular, a sign change guarantees a root in between.' },
    { id: 'asymptote', term: 'Asymptote', def: 'A line a graph approaches: horizontal when {{\\lim_{x\\to\\infty}f(x)=L|f tends to L at infinity}}, vertical when f blows up as x approaches a point.' },
  ],
  formulas: [
    { name: 'Limit (informal)', tex: R`\lim_{x\to a}f(x)=L`, say: 'the limit of f of x as x approaches a equals L' },
    { name: 'Epsilon–delta definition', tex: R`\forall\varepsilon>0\ \exists\delta>0:\ 0<|x-a|<\delta\ \Rightarrow\ |f(x)-L|<\varepsilon`, say: 'for every epsilon greater than zero there is a delta greater than zero such that x within delta of a, x not equal to a, implies f of x within epsilon of L' },
    { name: 'Limit laws', tex: R`\lim(f\pm g)=\lim f\pm\lim g,\quad \lim fg=\lim f\cdot\lim g,\quad \lim\frac fg=\frac{\lim f}{\lim g}\ (\lim g\neq0)`, say: 'the limit of a sum is the sum of limits; of a product, the product; of a quotient, the quotient, if the bottom limit is not zero' },
    { name: 'Continuity', tex: R`f\text{ continuous at }a\iff \lim_{x\to a}f(x)=f(a)`, say: 'f is continuous at a exactly when the limit of f at a equals f of a' },
    { name: 'A key limit', tex: R`\lim_{x\to0}\frac{\sin x}{x}=1\quad(x\text{ in radians})`, say: 'the limit as x goes to zero of sine x over x equals 1, with x in radians' },
    { name: 'Squeeze theorem', tex: R`g\le f\le h,\ \lim g=\lim h=L\ \Rightarrow\ \lim f=L`, say: 'if g is at most f is at most h and g and h both tend to L, then f tends to L' },
    { name: 'Stable rewrite', tex: R`\frac{1-\cos x}{x^2}=\frac{2\sin^2(x/2)}{x^2}`, say: '1 minus cos x over x squared equals 2 sine squared of x over 2, over x squared' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'What is sin(x)/x at x = 0? Your calculator says "error". The graph seems to say 1. Which is right?',
      scene: hookScene,
      teaser: R`Both. At {{x=0|x equals zero}} the formula is {{0/0|zero over zero}}, which has no value. But as {{x|x}} gets close to 0, {{\sin x/x|sine x over x}} gets as close to 1 as you like. A **limit** describes what a function approaches, not what it equals. That idea is the foundation of every derivative, integral and convergence test to come.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the idea',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'This is the first topic of calculus. A derivative is a limit of slopes, an integral is a limit of sums, and a Taylor series is a limit of polynomials. All of them rest on the idea of "approaching".' },
            { type: 'p', text: 'It builds on functions and graphs (0.2) and uses the logic of "for all" and "there exists" from 0.6. The next topic, the derivative, applies it at once.' },
            { type: 'note', kind: 'compsci', text: 'Numerical methods are limits in disguise. A simulation with a smaller time step, a finer grid or more iterations should approach the true answer. "Converges" means exactly that: the computed values have a limit, and it is the right one.' },
          ],
        },
        {
          id: 'what',
          title: 'What a limit is',
          blocks: [
            { type: 'p', text: R`We write {{\lim_{x\to a}f(x)=L|the limit of f of x as x approaches a equals L}} when {{f(x)|f of x}} gets as close to {{L|L}} as we like by taking {{x|x}} close enough to {{a|a}}, but **not equal** to {{a|a}}. See the core definition of a [[limit]].` },
            { type: 'eq', eq: { tex: R`\lim_{\Q{x}{x}\to \Q{x}{a}}\Q{f}{f(x)}=\R{result}{L}`, say: 'the limit as x approaches a of f of x equals L', label: 'limit' } },
            { type: 'p', text: R`The value at {{a|a}} itself plays no part. It may be undefined, or different from {{L|L}}. Take {{f(x)=\frac{x^2-1}{x-1}|f of x equals x squared minus 1 over x minus 1}}: at 1 it is {{0/0|zero over zero}}, but for {{x\neq1|x not 1}} it equals {{x+1|x plus 1}}, so its limit at 1 is 2.` },
            { type: 'note', kind: 'remember', text: R`Getting {{0/0|zero over zero}} on substitution doesn’t mean "no limit". It means "this needs more work": factor, cancel or rewrite, then try again.` },
          ],
        },
        {
          id: 'picture',
          title: 'Picture it: approaching from both sides',
          blocks: [
            {
              type: 'figure',
              scene: scene([-1.5, 1.5], [-0.6, 1.6], [
                { kind: 'fn', f: (x) => (x < 0 ? x * x : NaN), from: -1.5, to: 0, role: 'given', width: 3.5 },
                { kind: 'fn', f: (x) => (x > 0 ? 1 + x / 3 : NaN), from: 0, to: 1.5, role: 'q-slope', width: 3.5 },
                hole([0, 0]),
                { kind: 'point', at: [0, 1], role: 'q-slope', r: 6 },
                { kind: 'label', at: [-1.4, 1.3], text: 'from the left → 0', role: 'given', hand: true, size: 20 },
                { kind: 'label', at: [0.2, 0.55], text: 'from the right → 1', role: 'q-slope', hand: true, size: 20 },
              ], 'A function with a jump at zero: from the left it approaches 0, from the right it approaches 1.'),
              caption: R`A jump at 0: the [[one-sided-limit|one-sided limits]] are 0 from the left and 1 from the right. They disagree, so the two-sided limit does not exist.`,
            },
            { type: 'p', text: R`The two-sided limit exists exactly when both one-sided limits exist and agree: {{\lim_{x\to a^-}f=\lim_{x\to a^+}f=L|left limit equals right limit equals L}}.` },
          ],
        },
        {
          id: 'precise',
          title: 'The precise definition: epsilon and delta',
          blocks: [
            { type: 'p', text: R`"As close as we like" can be made exact, and it reads like a game. An opponent names a tolerance {{\varepsilon>0|epsilon}}. You must answer with a window {{\delta>0|delta}} so that every {{x|x}} within {{\delta|delta}} of {{a|a}} (except {{a|a}} itself) has {{f(x)|f of x}} within {{\varepsilon|epsilon}} of {{L|L}}.` },
            { type: 'eq', eq: { tex: R`\forall\Q{slope}{\varepsilon}>0\ \ \exists\Q{x}{\delta}>0:\quad 0<|x-a|<\Q{x}{\delta}\ \Rightarrow\ |f(x)-L|<\Q{slope}{\varepsilon}`, say: 'for every epsilon greater than zero there is a delta greater than zero such that, if x is within delta of a but not equal to a, then f of x is within epsilon of L', label: 'epsilon–delta' } },
            { type: 'p', text: R`If you can always win, the limit is {{L|L}}. Example: {{f(x)=2x+1|f of x equals 2 x plus 1}} at {{a=1|a equals 1}}, {{L=3|L equals 3}}. Since {{|f(x)-3|=2|x-1||f of x minus 3 equals 2 times x minus 1}}, the answer {{\delta=\varepsilon/2|delta equals epsilon over 2}} always wins.` },
            { type: 'note', kind: 'intuition', text: 'ε is the accuracy demanded, δ is how close to a you must stay to deliver it. This is exactly the shape of every guarantee in numerical analysis: "to get error below ε, use a step smaller than δ".' },
          ],
        },
        {
          id: 'laws',
          title: 'Why computing limits works',
          blocks: [
            { type: 'p', text: R`From the definition one proves the **limit laws**: the limit of a sum is the sum of the limits, and likewise for differences, products, and quotients when the bottom limit isn’t 0. Each proof is an ε–δ argument done once, so we never have to repeat it.` },
            { type: 'p', text: R`They give a recipe. First try **direct substitution**: for polynomials, exponentials, sine and cosine it simply works. If it gives {{0/0|zero over zero}}, **rewrite**: factor and cancel, or multiply by a conjugate, then substitute again.` },
            { type: 'eq', eq: { tex: R`\lim_{x\to1}\frac{x^2-1}{x-1}=\lim_{x\to1}\frac{(x-1)(x+1)}{x-1}=\lim_{x\to1}(x+1)=2`, say: 'the limit of x squared minus 1 over x minus 1 equals the limit of x minus 1 times x plus 1, over x minus 1, which is the limit of x plus 1, equal to 2' } },
            { type: 'note', kind: 'why', text: R`Cancelling {{x-1|x minus 1}} is allowed because the limit never looks at {{x=1|x equals 1}} itself, where that factor is zero.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: closing in on a hole from both sides, the epsilon–delta game, and the squeeze that proves sin x / x → 1.', anims: [approachAnim(), epsDeltaAnim(), squeezeAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-hole', prompt: R`What is {{\lim_{x\to1}\frac{x^2-1}{x-1}|the limit as x goes to 1 of x squared minus 1 over x minus 1}}?`, answer: { kind: 'numeric', value: 2, absTol: 1e-9 }, explain: R`For {{x\neq1|x not 1}} the fraction equals {{x+1|x plus 1}}, which tends to 2.` },
        { id: 'rc-value', prompt: R`If {{\lim_{x\to a}f(x)=L|the limit of f at a is L}}, must {{f(a)=L|f of a equal L}}?`, answer: { kind: 'mc', options: ['Yes, always', 'No: f(a) may be undefined or different', 'Only if L = 0', 'Only for polynomials'], correct: 1 }, explain: 'A limit ignores the value at a itself. When the two do agree, the function is continuous there.' },
        { id: 'rc-onesided', prompt: 'The left limit at a is 2 and the right limit is 5. What is the two-sided limit?', answer: { kind: 'mc', options: ['3.5', '2', '5', 'It does not exist'], correct: 3 }, explain: 'The two-sided limit exists only when both one-sided limits agree.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: deeper',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'continuity',
          title: 'Continuity',
          blocks: [
            { type: 'p', text: R`{{f|f}} is [[continuous]] at {{a|a}} when three things hold: {{f(a)|f of a}} is defined, the limit exists, and they are equal. Informally: you can draw the graph there without lifting the pen.` },
            { type: 'eq', eq: { tex: R`\lim_{x\to a}f(x)=f(a)`, say: 'the limit of f of x as x approaches a equals f of a', label: 'continuity' } },
            { type: 'p', text: R`Discontinuities come in three kinds. A [[removable|removable]] one is a hole. A **jump** has one-sided limits that disagree. An **infinite** one blows up, like {{1/x|1 over x}} at 0.` },
            { type: 'p', text: 'Polynomials, exponentials, logarithms (for x > 0), sine and cosine are continuous wherever they are defined, and so are sums, products, quotients (where the bottom isn’t 0) and compositions of them. That is why direct substitution works so often.' },
          ],
        },
        {
          id: 'squeeze',
          title: 'The squeeze theorem and sin x / x',
          blocks: [
            { type: 'p', text: R`Substitution fails for {{\frac{\sin x}{x}|sine x over x}} at 0, and no algebra cancels it. The [[squeeze|squeeze theorem]] helps: if {{f|f}} is trapped between two functions that share the same limit, {{f|f}} has it too.` },
            { type: 'p', text: R`On the unit circle, for small {{x>0|x positive}} in radians, the areas of a triangle, a sector and a larger triangle give {{\sin x\le x\le\tan x|sine x at most x at most tan x}}. Divide by {{\sin x|sine x}} and take reciprocals:` },
            { type: 'eq', eq: { tex: R`\cos x\ \le\ \frac{\sin x}{x}\ \le\ 1`, say: 'cos x is at most sine x over x, which is at most 1' } },
            { type: 'p', text: R`Both ends tend to 1, so {{\lim_{x\to0}\frac{\sin x}{x}=1|the limit of sine x over x at zero is 1}}. This limit is exactly what makes the derivative of {{\sin|sine}} equal {{\cos|cos}} in the next topic.` },
          ],
        },
        {
          id: 'infinity',
          title: 'Limits at infinity and infinite limits',
          blocks: [
            { type: 'p', text: R`{{\lim_{x\to\infty}f(x)=L|the limit as x goes to infinity is L}} means {{f(x)|f of x}} gets as close to {{L|L}} as we like for all large enough {{x|x}}: the graph has a horizontal [[asymptote]]. For a ratio of polynomials only the highest powers matter: {{\frac{3x^2+1}{2x^2-x}\to\frac32|tends to three halves}}.` },
            { type: 'p', text: R`{{\lim_{x\to0^+}\frac1x=\infty|the limit of 1 over x from the right is infinity}} is shorthand for "grows without bound". Infinity is not a number, so this limit technically does not exist; the notation records **how** it fails.` },
            { type: 'note', kind: 'pitfall', text: R`{{\infty-\infty|infinity minus infinity}} and {{\infty/\infty|infinity over infinity}} have no fixed value. {{x^2-x|x squared minus x}} and {{x-x^2|x minus x squared}} are both "infinity minus infinity", and they tend to {{+\infty|plus infinity}} and {{-\infty|minus infinity}}.` },
          ],
        },
        {
          id: 'ivt',
          title: 'The intermediate value theorem',
          blocks: [
            { type: 'p', text: R`The [[ivt|intermediate value theorem]]: if {{f|f}} is continuous on {{[a,b]|the interval a b}}, it takes every value between {{f(a)|f of a}} and {{f(b)|f of b}}. A continuous curve can’t get from below the axis to above it without crossing.` },
            { type: 'p', text: R`So if {{f(a)<0<f(b)|f of a is negative and f of b positive}}, there is a root in between. Bisection (0.2’s inverse finder) uses exactly this: halve the interval, keep the half with the sign change, repeat.` },
            { type: 'note', kind: 'pitfall', text: R`Without continuity the guarantee is gone. {{1/x|1 over x}} is negative at −1 and positive at 1, but has no root in between: it jumps through infinity.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: epsLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`The limit of {{\frac{1-\cos x}{x^2}|1 minus cos x over x squared}} as {{x\to0|x goes to zero}} is exactly {{\tfrac12|one half}}. A computer evaluates it at {{x=10^{-1},10^{-2},\dots,10^{-9}|x equals ten to the minus 1 down to ten to the minus 9}}. What does the table show?`,
      answer: { kind: 'mc', options: ['It gets steadily closer to 0.5', 'Close to 0.5 at first, then worse, then exactly 0', 'Exactly 0.5 every time', 'It grows without bound'], correct: 1 },
      reveal: cosReveal(),
      explain: R`For tiny {{x|x}}, {{\cos x|cos x}} is so close to 1 that {{1-\cos x|1 minus cos x}} loses its digits to [[cancellation]], and from {{x=10^{-8}|ten to the minus 8}} it is exactly 0. A table of values can converge to the wrong limit. Rewriting it as {{\frac{2\sin^2(x/2)}{x^2}|2 sine squared of x over 2, over x squared}} avoids the subtraction and gives 0.5.`,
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
          title: 'Costs and numerical issues',
          blocks: [
            { type: 'p', text: R`A limit can’t be computed by plugging in "very close" values. For {{\frac{1-\cos x}{x^2}|1 minus cos x over x squared}} the table is good to about 4 digits near {{x=10^{-4}|ten to the minus 4}}, worse below that, and exactly 0 from {{10^{-8}|ten to the minus 8}}: [[rounding-error|rounding error]] grows as {{x|x}} shrinks.` },
            { type: 'p', text: 'The cure is algebra before arithmetic. Rewrite the expression so nothing nearly equal is subtracted, then evaluate. The identity 1 − cos x = 2 sin²(x/2) turns the unstable formula into one that is accurate for every x.' },
            { type: 'p', text: 'When a method produces a sequence of approximations (more iterations, a smaller step), we judge convergence by how the change between successive values shrinks. A change that stops shrinking, or starts growing, signals rounding error, not convergence.' },
            { type: 'note', kind: 'compsci', text: 'This is the same V-shaped trade-off as the finite-difference step in 1.2: making a parameter "closer to the limit" helps until rounding error takes over.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import sympy as sp\nx = sp.symbols('x')\nprint(sp.limit(sp.sin(x) / x, x, 0))                 # 1\nprint(sp.limit((x**2 - 1) / (x - 1), x, 1))          # 2\nprint(sp.limit(1 / x, x, 0, '+'), sp.limit(1 / x, x, 0, '-'))   # oo -oo\nprint(sp.limit((3*x**2 + 1) / (2*x**2 - x), x, sp.oo))  # 3/2", say: 'sympy dot limit computes limits exactly: sine x over x at zero is 1; x squared minus 1 over x minus 1 at 1 is 2; 1 over x from the right is infinity and from the left minus infinity; the rational function at infinity tends to three halves.' },
            { type: 'code', code: 'import numpy as np\nx = 1e-8\nprint((1 - np.cos(x)) / x**2)          # 0.0   (cancellation)\nprint(2 * np.sin(x / 2)**2 / x**2)      # 0.5   (rewritten, stable)', say: 'At x equals ten to the minus 8 the naive formula gives 0, the rewritten one gives 0.5.' },
            { type: 'note', kind: 'python', text: "`sp.limit(f, x, a, '+')` and `'-'` give one-sided limits. Use `sp.oo` for infinity." },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                R`Concluding "no limit" from {{0/0|zero over zero}}. It means: rewrite and try again.`,
                'Thinking the limit must equal the value at the point.',
                'Forgetting to check both sides at a jump or a piecewise boundary.',
                R`Treating {{\infty-\infty|infinity minus infinity}} or {{\infty/\infty|infinity over infinity}} as a number.`,
                R`Using degrees: {{\sin x/x\to1|sine x over x tends to 1}} only holds with {{x|x}} in radians.`,
                'Trusting a table of values for ever-smaller x on a computer.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Convergence tests are limits: a solver is said to converge if its error tends to zero as the grid is refined or the iterations continue. Topic 6.16 shows how to measure this on real codes.' },
            { type: 'p', text: 'Root finders such as bisection and Brent’s method (used by SciPy’s brentq) need a sign change on an interval, and they rely on the intermediate value theorem to guarantee a root.' },
            { type: 'p', text: 'Discontinuities are where numerical methods struggle. Shock waves in gas dynamics are jumps, and solvers need special shock-capturing schemes so they don’t produce wild oscillations next to them.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{\lim_{x\to a}f(x)=L|the limit of f at a is L}}: values near {{a|a}} (not at it) get as close to {{L|L}} as we like. Precisely: the epsilon–delta definition.`,
                'Both one-sided limits must exist and agree. A limit ignores the value at the point.',
                R`Compute by substitution, or rewrite {{0/0|zero over zero}} by factoring, conjugates or the squeeze theorem; {{\sin x/x\to1|sine x over x tends to 1}}.`,
                'Continuous means limit equals value. The intermediate value theorem guarantees roots at sign changes.',
                'On a computer, approach limits with algebra first; tables of values suffer cancellation.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find {{\lim_{x\to4}\frac{\sqrt{x}-2}{x-4}|the limit as x goes to 4 of root x minus 2, over x minus 4}}.`,
      lines: [
        { tex: R`\frac{\sqrt4-2}{4-4}=\frac00`, say: 'root 4 minus 2 over 4 minus 4 is zero over zero', why: 'Tried direct substitution: 0/0, so rewrite.' },
        { tex: R`\frac{\sqrt x-2}{x-4}\cdot\frac{\sqrt x+2}{\sqrt x+2}=\frac{x-4}{(x-4)(\sqrt x+2)}`, say: 'multiply by root x plus 2 over itself: x minus 4 over x minus 4 times root x plus 2', why: 'Multiplied by the conjugate; the top becomes (√x)² − 2² = x − 4.' },
        { tex: R`=\frac{1}{\sqrt x+2}\qquad(x\neq4)`, say: 'equals 1 over root x plus 2, for x not 4', why: 'Cancelled x − 4, allowed because x ≠ 4 inside the limit.' },
        { tex: R`\lim_{x\to4}\frac{1}{\sqrt x+2}=\frac{1}{2+2}=\frac14`, say: 'the limit is 1 over 2 plus 2, one quarter', why: 'Now substitution works: the expression is continuous at 4.' },
      ],
      takeaway: 'Substitute first. If you get 0/0, find the factor that causes it (here, hidden by the square root), cancel it, and substitute again. The answer, 1/4, is also the slope of √x at 4: limits like this are derivatives in disguise.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-factor',
          prompt: R`Find {{\lim_{x\to3}\frac{x^2-9}{x-3}|the limit as x goes to 3 of x squared minus 9 over x minus 3}}.`,
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: ['Substitution gives 0/0. Factor the top.', R`{{x^2-9=(x-3)(x+3)|x squared minus 9 equals x minus 3 times x plus 3}}.`, R`After cancelling, substitute {{x=3|x equals 3}} into {{x+3|x plus 3}}.`],
          solution: [
            { tex: R`\frac{(x-3)(x+3)}{x-3}=x+3\quad(x\neq3)`, say: 'x minus 3 times x plus 3, over x minus 3, equals x plus 3', why: 'Difference of squares, then cancelled x − 3.' },
            { tex: R`\lim_{x\to3}(x+3)=6`, say: 'the limit of x plus 3 at 3 is 6', why: 'Substituted.' },
          ],
          solutionFinal: '6',
          truth: 'limit((x**2 - 9)/(x - 3), x, 3)',
        },
        {
          id: 'yt-infinity',
          prompt: R`Find {{\lim_{x\to\infty}\frac{3x^2+1}{2x^2-x}|the limit at infinity of 3 x squared plus 1 over 2 x squared minus x}}.`,
          answer: { kind: 'numeric', value: 1.5, relTol: 1e-9 },
          hints: ['Divide top and bottom by the highest power of x.', R`That gives {{\frac{3+1/x^2}{2-1/x}|3 plus 1 over x squared, over 2 minus 1 over x}}.`, R`As {{x\to\infty|x goes to infinity}}, {{1/x\to0|1 over x goes to zero}}.`],
          solution: [
            { tex: R`\frac{3x^2+1}{2x^2-x}=\frac{3+1/x^2}{2-1/x}`, say: 'equals 3 plus 1 over x squared, over 2 minus 1 over x', why: 'Divided top and bottom by x².' },
            { tex: R`\to\frac{3+0}{2-0}=\frac32`, say: 'tends to 3 over 2', why: 'The small terms vanish at infinity.' },
          ],
          solutionFinal: '3/2',
          truth: 'limit((3*x**2 + 1)/(2*x**2 - x), x, oo)',
        },
        {
          id: 'yt-sin3x',
          prompt: R`Find {{\lim_{x\to0}\frac{\sin 3x}{x}|the limit at zero of sine 3 x over x}}.`,
          answer: { kind: 'numeric', value: 3, relTol: 1e-9 },
          hints: [R`Make it look like {{\frac{\sin u}{u}|sine u over u}}.`, R`Write {{\frac{\sin3x}{x}=3\cdot\frac{\sin3x}{3x}|sine 3 x over x equals 3 times sine 3 x over 3 x}}.`, R`As {{x\to0|x goes to zero}}, {{u=3x\to0|u equals 3 x goes to zero}} too.`],
          solution: [
            { tex: R`\frac{\sin3x}{x}=3\cdot\frac{\sin3x}{3x}`, say: 'sine 3 x over x equals 3 times sine 3 x over 3 x', why: 'Multiplied and divided by 3.' },
            { tex: R`\to3\cdot1=3`, say: 'tends to 3 times 1, which is 3', why: 'With u = 3x → 0, sin u / u → 1.' },
          ],
          solutionFinal: '3',
          truth: 'limit(sin(3*x)/x, x, 0)',
        },
        {
          id: 'yt-delta',
          prompt: R`For {{f(x)=3x-1|f of x equals 3 x minus 1}} at {{a=2|a equals 2}} (so {{L=5|L equals 5}}), the challenge is {{\varepsilon=0.03|epsilon equals 0.03}}. What is the largest {{\delta|delta}} that works?`,
          answer: { kind: 'numeric', value: 0.01, relTol: 1e-6 },
          hints: [R`Write {{|f(x)-5||f of x minus 5}} in terms of {{|x-2||x minus 2}}.`, R`{{|3x-1-5|=3|x-2||absolute 3 x minus 6 equals 3 times absolute x minus 2}}.`, R`You need {{3|x-2|<0.03|3 times x minus 2 less than 0.03}}.`],
          solution: [
            { tex: R`|f(x)-5|=|3x-6|=3|x-2|`, say: 'f of x minus 5 equals 3 x minus 6, which is 3 times x minus 2', why: 'Simplified the distance from L.' },
            { tex: R`3|x-2|<0.03\iff|x-2|<0.01`, say: '3 times x minus 2 less than 0.03 exactly when x minus 2 is less than 0.01', why: 'Divided by 3.' },
            { tex: R`\delta=\frac{\varepsilon}{3}=0.01`, say: 'delta equals epsilon over 3, which is 0.01', why: 'Any larger δ lets |f(x) − 5| reach 0.03 or more.' },
          ],
          solutionFinal: '0.01',
          truth: 'Rational(3, 100)/3',
        },
        {
          id: 'yt-cont',
          prompt: R`{{f(x)=x+1|f of x equals x plus 1}} for {{x<1|x less than 1}}, {{f(1)=3|f of 1 equals 3}}, and {{f(x)=2x|f of x equals 2 x}} for {{x>1|x greater than 1}}. Which is true at {{x=1|x equals 1}}?`,
          answer: { kind: 'mc', options: ['The limit is 3 and f is continuous', 'The limit is 2 but f is not continuous (removable)', 'There is a jump: no limit', 'The limit is infinite'], correct: 1 },
          hints: ['Find the left and right limits separately.', 'From the left: 1 + 1 = 2. From the right: 2 · 1 = 2.', 'They agree, so the limit is 2. Compare it with f(1).'],
          solution: [
            { tex: R`\lim_{x\to1^-}f=2,\quad\lim_{x\to1^+}f=2`, say: 'the left and right limits at 1 are both 2', why: 'Substituted into each piece.' },
            { tex: R`\lim_{x\to1}f=2\neq3=f(1)`, say: 'the limit is 2, not equal to f of 1, which is 3', why: 'Limit exists but differs from the value: a removable discontinuity.' },
          ],
          solutionFinal: '2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-stable',
        title: 'Evaluate near a limit without losing digits',
        prompt: "Write `g(x)` that computes {{\frac{1-\cos x}{x^2}|1 minus cos x over x squared}} accurately for every `x != 0`, including tiny ones, using the identity {{1-\cos x=2\sin^2(x/2)|1 minus cos x equals 2 sine squared of x over 2}}. It must work on NumPy arrays. Then set `table` to `g` evaluated at `10.0 ** -np.arange(1, 10)`.",
        starter: 'import numpy as np\n\ndef g(x):\n    return (1 - np.cos(x)) / x**2\n\ntable = g(10.0 ** -np.arange(1, 10))\n',
        solution: 'import numpy as np\n\ndef g(x):\n    return 2 * np.sin(x / 2)**2 / x**2\n\ntable = g(10.0 ** -np.arange(1, 10))\n',
        tests: [
          'import numpy as np',
          'def test_tiny_x():',
          '    assert abs(g(1e-8) - 0.5) < 1e-14 and abs(g(1e-12) - 0.5) < 1e-14',
          'def test_matches_at_ordinary_x():',
          '    x = np.array([0.5, 1.0, 2.0])',
          '    assert np.allclose(g(x), (1 - np.cos(x)) / x**2, rtol=1e-13)',
          'def test_table_converges_to_half():',
          '    assert len(table) == 9 and abs(table[-1] - 0.5) < 1e-15 and np.all(np.diff(table) >= 0)',
        ].join('\n'),
        hints: ['The subtraction 1 − cos x is the problem: both numbers are nearly 1.', 'Replace it with 2·sin²(x/2), which has no subtraction.', 'return 2 * np.sin(x / 2)**2 / x**2'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'derivation',
      intro: R`Fill the gaps to find {{\lim_{x\to0}\frac{\sqrt{x+9}-3}{x}|the limit at zero of root x plus 9 minus 3, over x}} with the conjugate. Type each missing expression in terms of {{x|x}}, or a number.`,
      template:
        '(√(x+9) − 3) / x  =  (√(x+9) − 3)(√(x+9) + 3) / ( x (√(x+9) + 3) )\n' +
        '                  =  ⟦top⟧ / ( x (√(x+9) + 3) )          (difference of squares)\n' +
        '                  =  ⟦after⟧                              (cancel x, for x ≠ 0)\n' +
        'limit as x → 0    =  ⟦lim⟧\n',
      blanks: [
        { id: 'top', answers: ['x'], check: 'expr', vars: ['x'], width: 6, hint: '(x + 9) − 9.' },
        { id: 'after', answers: ['1/(sqrt(x+9)+3)'], check: 'expr', vars: ['x'], width: 18, hint: 'Cancel the x on top with the x on the bottom.' },
        { id: 'lim', answers: ['1/6'], check: 'expr', vars: ['x'], width: 6, hint: 'Substitute x = 0: √9 = 3.' },
      ],
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Numerical analysis', title: 'Convergence', text: 'A method converges if its error has limit zero as the step shrinks or iterations grow. Order of convergence (error ∝ hᵖ) is a statement about how fast that limit is approached.' },
        { field: 'Scientific software', title: 'Root finding with a guarantee', text: 'Bracketing root finders such as bisection and Brent’s method (SciPy’s brentq) start from a sign change and rely on the intermediate value theorem to promise a root inside.' },
        { field: 'Computational fluid dynamics', title: 'Shocks are discontinuities', text: 'Supersonic flow contains shock waves: jumps in pressure and density. Finite-volume solvers use shock-capturing schemes so they stay stable next to these discontinuities.' },
        { field: 'Numerical libraries', title: 'Special functions near limits', text: 'Library routines such as log1p, expm1 and sinc evaluate functions near their removable singularities with rewritten formulas, exactly like the stable g(x) in this topic.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-onesided',
          title: 'Peek at both sides',
          difficulty: 'easy',
          prompt: 'Write `sides(f, a, h)` returning the tuple `(f(a - h), f(a + h))`.',
          starter: 'def sides(f, a, h):\n    pass\n',
          solution: 'def sides(f, a, h):\n    return f(a - h), f(a + h)\n',
          tests: ['def test_step():', '    step = lambda x: 0 if x < 0 else 1', '    assert sides(step, 0, 1e-6) == (0, 1)', 'def test_smooth():', '    l, r = sides(lambda x: x * x, 2, 1e-3)', '    assert abs(l - 3.996001) < 1e-12 and abs(r - 4.004001) < 1e-12'].join('\n'),
          hints: ['Evaluate f a little to the left and a little to the right.', 'Left is a − h, right is a + h.', 'return f(a - h), f(a + h)'],
        },
        {
          id: 'pb-sign',
          title: 'Does the IVT promise a root?',
          difficulty: 'easy',
          prompt: 'Write `sign_change(f, a, b)` returning `True` if `f(a)` and `f(b)` have strictly opposite signs.',
          starter: 'def sign_change(f, a, b):\n    return False\n',
          solution: 'def sign_change(f, a, b):\n    return f(a) * f(b) < 0\n',
          tests: ['import math', 'def test_yes():', '    assert sign_change(lambda x: x * x - 2, 0, 2)', 'def test_no():', '    assert not sign_change(math.exp, -1, 1)', 'def test_root_at_end_is_not_strict():', '    assert not sign_change(lambda x: x, 0, 1)'].join('\n'),
          hints: ['Opposite signs means one is negative and the other positive.', 'Their product is then negative.', 'return f(a) * f(b) < 0'],
        },
        {
          id: 'pb-bisect',
          title: 'Bisection, guaranteed by the IVT',
          difficulty: 'medium',
          prompt: 'Write `bisect(f, a, b, tol=1e-12)` returning a root of a continuous `f` in `[a, b]`. If there is no sign change, raise `ValueError`. Keep the invariant "the root lies between a and b" and stop when `b - a < tol`.',
          starter: 'def bisect(f, a, b, tol=1e-12):\n    while b - a > tol:\n        m = (a + b) / 2\n        a = m\n    return a\n',
          solution: 'def bisect(f, a, b, tol=1e-12):\n    fa = f(a)\n    if fa * f(b) > 0:\n        raise ValueError("no sign change on [a, b]")\n    while b - a > tol:\n        m = 0.5 * (a + b)\n        fm = f(m)\n        if fa * fm <= 0:\n            b = m\n        else:\n            a, fa = m, fm\n    return 0.5 * (a + b)\n',
          tests: [
            'import math',
            'def test_sqrt2():',
            '    assert abs(bisect(lambda x: x * x - 2, 0, 2) - math.sqrt(2)) < 1e-11',
            'def test_cos():',
            '    assert abs(bisect(math.cos, 0, 3) - math.pi / 2) < 1e-11',
            'def test_no_sign_change():',
            '    try:',
            '        bisect(lambda x: x * x + 1, -1, 1)',
            '    except ValueError:',
            '        return',
            '    assert False, "expected ValueError"',
          ].join('\n'),
          hints: ['Check the sign change once at the start.', 'At the midpoint m, keep [a, m] if f(a) and f(m) differ in sign, otherwise keep [m, b].', 'Storing f(a) avoids evaluating it again every loop.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus I → Limits chapter: "The Limit", "One-Sided Limits", "Computing Limits", "Limits At Infinity", "Continuity", "The Definition of the Limit" (practice problems)', why: 'Many graded exercises with full solutions.' },
        { source: '3Blue1Brown', item: 'Essence of Calculus, chapter 7: "Limits, L’Hôpital’s rule, and epsilon delta definitions"', why: 'A visual take on the epsilon–delta idea.' },
        { source: 'OpenStax Calculus Volume 1 (also on LibreTexts)', item: 'Chapter 2 "Limits": sections 2.2 to 2.5, including "The Precise Definition of a Limit"', why: 'End-of-section exercises from easy to hard.' },
        { source: 'Khan Academy', item: 'AP Calculus AB → "Limits and continuity" unit', why: 'Short interactive drills.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does a limit describe, what does continuity add, and why can’t a computer find a limit just by plugging in tiny numbers? Use the words "approach", "epsilon" and "cancellation".',
      quiz: [
        { id: 'qz-sub', prompt: R`What is {{\lim_{x\to2}(x^2+3x)|the limit at 2 of x squared plus 3 x}}?`, answer: { kind: 'numeric', value: 10, absTol: 1e-9 }, explain: 'A polynomial is continuous, so substitute: 4 + 6 = 10.' },
        { id: 'qz-type', prompt: R`{{\frac{x^2-4}{x-2}|x squared minus 4 over x minus 2}} at {{x=2|x equals 2}} has which kind of discontinuity?`, answer: { kind: 'mc', options: ['Removable (a hole)', 'Jump', 'Infinite', 'None: it is continuous'], correct: 0 }, explain: 'It equals x + 2 except at 2, where it is undefined: the limit 4 exists but there is no value.' },
        { id: 'qz-ivt', prompt: 'f is continuous, f(0) = −3 and f(2) = 5. What does the intermediate value theorem guarantee?', answer: { kind: 'mc', options: ['f(1) = 1', 'f has a root between 0 and 2', 'f is increasing', 'f has exactly one root'], correct: 1 }, explain: 'A sign change on an interval of continuity forces at least one root. It says nothing about how many or where exactly.' },
      ],
    },
  ],
};

export default topic;
