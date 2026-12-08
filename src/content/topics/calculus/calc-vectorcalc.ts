/**
 * Calculus 1.11 — Vector calculus.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;

type Field = (x: number, y: number) => Pt;

/** Arrow glyphs for a field on an n×n grid; lengths scaled so the longest is `maxLen`. */
export function fieldArrows(F: Field, xr: [number, number], yr: [number, number], n: number, maxLen: number, role: SceneItem['role'] = 'muted'): SceneItem[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([xr[0] + ((i + 0.5) * (xr[1] - xr[0])) / n, yr[0] + ((j + 0.5) * (yr[1] - yr[0])) / n]);
  const mags = pts.map((p) => Math.hypot(...F(...p)));
  const big = Math.max(...mags, 1e-12);
  const out: SceneItem[] = [];
  pts.forEach((p, k) => {
    if (mags[k] < 1e-9) return;
    const [u, v] = F(...p);
    const L = (maxLen * (0.35 + 0.65 * Math.sqrt(mags[k] / big))) / mags[k];
    out.push({ kind: 'segment', a: p, b: [p[0] + u * L, p[1] + v * L], role, width: 1.8, arrow: true });
  });
  return out;
}

/** Work of F along a parametric path r(t), t in [a, b], by the midpoint rule. */
export function work(F: Field, r: (t: number) => Pt, a: number, b: number, n = 400): number {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const t = a + (i + 0.5) * h;
    const p0 = r(t - h / 2), p1 = r(t + h / 2);
    const [u, v] = F(...r(t));
    s += u * (p1[0] - p0[0]) + v * (p1[1] - p0[1]);
  }
  return s;
}

const rot: Field = (x, y) => [-y, x];
const src: Field = (x, y) => [x, y];
const grad: Field = (x, y) => [y, x];
const BOX: [number, number] = [-2, 2];
const SQ = { size: [440, 440] as [number, number], xLabel: 'x', yLabel: 'y' };

// ------------------------------------------------------------------ animations

function fieldsAnim(): AnimationDef {
  const cases: [Field, string, string, { tex: string; say: string }][] = [
    [src, 'A source: F equals (x, y). Arrows point straight out and grow with distance. Fluid is being created everywhere: divergence 2, no rotation.', 'Source field x, y.', { tex: R`\nabla\cdot\mathbf F=2,\quad\operatorname{curl}\mathbf F=0`, say: 'divergence 2, curl 0' }],
    [rot, 'A rotation: F equals (minus y, x). Arrows circle the origin. Nothing is created or destroyed, divergence 0, but everything turns: curl 2.', 'Rotation field minus y, x.', { tex: R`\nabla\cdot\mathbf F=0,\quad\operatorname{curl}\mathbf F=2`, say: 'divergence 0, curl 2' }],
    [grad, 'F equals (y, x): arrows flow in along one diagonal and out along the other. No source and no rotation: it is the gradient of the function x y.', 'Saddle-shaped gradient field y, x.', { tex: R`\mathbf F=\nabla(xy),\quad\nabla\cdot\mathbf F=0,\quad\operatorname{curl}\mathbf F=0`, say: 'F is the gradient of x y, with divergence 0 and curl 0' }],
    [(_x, y) => [y, 0], 'A shear: F equals (y, 0). Layers slide past each other, like a river faster near the surface. No source, but a paddle wheel would spin: curl minus 1.', 'Shear field y, 0.', { tex: R`\nabla\cdot\mathbf F=0,\quad\operatorname{curl}\mathbf F=-1`, say: 'divergence 0, curl minus 1' }],
  ];
  return anim(
    'fields',
    'Four vector fields',
    cases.map(([F, cap, alt, eq]) => frame(scene(BOX, BOX, fieldArrows(F, BOX, BOX, 9, 0.42, 'q-f'), alt, SQ), cap, eq)),
  );
}

function workAnim(): AnimationDef {
  const ts = [0, Math.PI / 8, Math.PI / 4, (3 * Math.PI) / 8, Math.PI / 2];
  const arrows = fieldArrows(rot, [-1.6, 1.6], [-1.6, 1.6], 8, 0.36);
  return anim(
    'work',
    'Work along a path',
    ts.map((t, k) => {
      const p: Pt = [Math.cos(t), Math.sin(t)];
      const Fp = rot(...p);
      const path = range(0, t || 1e-6, 30).map((s) => [Math.cos(s), Math.sin(s)] as Pt);
      return frame(
        scene([-1.6, 1.6], [-1.6, 1.6], [
          ...arrows,
          { kind: 'polyline', points: range(0, Math.PI / 2, 40).map((s) => [Math.cos(s), Math.sin(s)] as Pt), role: 'muted', width: 2, dash: true },
          { kind: 'polyline', points: path, role: 'q-x', width: 4 },
          { kind: 'segment', a: p, b: [p[0] + 0.6 * Fp[0], p[1] + 0.6 * Fp[1]], role: 'q-f', width: 3, arrow: true },
          { kind: 'point', at: p, role: 'active', r: 6 },
        ], `A particle on the unit circle at angle ${fmt(t, 3)}, with the rotation field.`, SQ),
        k === 0
          ? 'Push a particle around a quarter of the unit circle through the rotation field. At each moment, work done is the field component along the motion times the distance moved.'
          : k === ts.length - 1
            ? 'At the end of the quarter circle the work is pi over 2, about 1.571. The field pushed with the motion the whole way.'
            : `So far: work ${fmt(t, 4)}. Here the field points exactly along the path with strength 1, so each bit of arc adds its own length.`,
        { tex: R`W=\int_C\mathbf F\cdot d\mathbf r=${fmt(t, 4)}`, say: `the work, the line integral of F dot d r, is ${fmt(t, 4)} so far` },
      );
    }),
  );
}

function greenAnim(): AnimationDef {
  const cells = (n: number): SceneItem[] => {
    const out: SceneItem[] = [];
    const h = 2 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x0 = -1 + i * h, y0 = -1 + j * h;
        const corners: Pt[] = [[x0, y0], [x0 + h, y0], [x0 + h, y0 + h], [x0, y0 + h]];
        out.push({ kind: 'polyline', points: corners, closed: true, role: 'muted', width: 1.2 });
        for (let e = 0; e < 4; e++) {
          const a = corners[e], b = corners[(e + 1) % 4];
          const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const d: Pt = [(b[0] - a[0]) * 0.18, (b[1] - a[1]) * 0.18];
          const inset: Pt = [(-(b[1] - a[1]) / h) * h * 0.08, ((b[0] - a[0]) / h) * h * 0.08];
          const boundary = (e === 0 && j === 0) || (e === 1 && i === n - 1) || (e === 2 && j === n - 1) || (e === 3 && i === 0);
          out.push({ kind: 'segment', a: [m[0] - d[0] + inset[0], m[1] - d[1] + inset[1]], b: [m[0] + d[0] + inset[0], m[1] + d[1] + inset[1]], role: boundary ? 'result' : 'q-slope', width: 2.2, arrow: true });
        }
      }
    return out;
  };
  const opts = { size: [440, 440] as [number, number], axes: false, grid: false };
  return anim(
    'green',
    'Green’s theorem: inner edges cancel',
    [1, 2, 4].map((n) =>
      frame(
        scene([-1.2, 1.2], [-1.2, 1.2], cells(n), `The square split into ${n * n} cells, each with counter-clockwise arrows on its edges.`, opts),
        n === 1
          ? 'Circulation around the square: add up F dot d r going counter-clockwise around its edge.'
          : n === 2
            ? 'Split it into 4 cells and go around each one. Every inner edge is walked twice, in opposite directions, so those contributions cancel. Only the outer (green) edges are left: the same total.'
            : 'With 16 cells it still holds. Each tiny cell’s circulation is about curl F times its area. Adding them: the circulation round the boundary equals the integral of the curl over the inside.',
        n === 4 ? { tex: R`\oint_{\partial D}\mathbf F\cdot d\mathbf r=\iint_D\operatorname{curl}\mathbf F\,dA`, say: 'the circulation around the boundary of D equals the double integral of the curl over D' } : undefined,
      ),
    ),
  );
}

function pathsReveal(): AnimationDef {
  const paths: [string, (t: number) => Pt, string][] = [
    ['straight line', (t) => [t, t], 'Straight from (0, 0) to (1, 1).'],
    ['right then up', (t) => (t < 0.5 ? [2 * t, 0] : [1, 2 * t - 1]), 'Along the x-axis, then straight up.'],
    ['wiggly path', (t) => [t, t + 0.35 * Math.sin(3 * Math.PI * t)], 'A wiggly path between the same points.'],
  ];
  const arrows = fieldArrows(grad, [-0.3, 1.5], [-0.6, 1.6], 8, 0.2);
  return anim(
    'path-independence',
    'Three paths, one answer',
    paths.map(([name, r, alt]) => {
      const W = work(grad, r, 0, 1, 2000);
      return frame(
        scene([-0.3, 1.5], [-0.6, 1.6], [
          ...arrows,
          { kind: 'polyline', points: range(0, 1, 120).map(r), role: 'q-x', width: 3.5 },
          { kind: 'point', at: [0, 0], role: 'given', r: 5 },
          { kind: 'point', at: [1, 1], role: 'done', r: 6 },
        ], `${alt} Field y, x drawn in grey.`, SQ),
        `Along the ${name}, the work is ${fmt(W, 6)}. ${name === 'wiggly path' ? 'Every path gives 1: the field is the gradient of x y, so the work is x y at the end minus x y at the start.' : ''}`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const FIELDS: Record<string, { label: string; F: Field; div: (x: number, y: number) => number; curl: (x: number, y: number) => number }> = {
  rot: { label: 'rotation (−y, x)', F: rot, div: () => 0, curl: () => 2 },
  src: { label: 'source (x, y)', F: src, div: () => 2, curl: () => 0 },
  saddle: { label: 'saddle (x, −y)', F: (x, y) => [x, -y], div: () => 0, curl: () => 0 },
  shear: { label: 'shear (y, 0)', F: (_x, y) => [y, 0], div: () => 0, curl: () => -1 },
  swirl: { label: 'swirl (x − y, x + y)/(1 + r²)', F: (x, y) => [(x - y) / (1 + x * x + y * y), (x + y) / (1 + x * x + y * y)], div: (x, y) => 2 / (1 + x * x + y * y) ** 2, curl: (x, y) => 2 / (1 + x * x + y * y) ** 2 },
  wave: { label: 'wave (sin y, sin x)', F: (x, y) => [Math.sin(y), Math.sin(x)], div: () => 0, curl: (x, y) => Math.cos(x) - Math.cos(y) },
};

const fieldLab: SandboxDef = {
  id: 'field-lab',
  title: 'Divergence and curl probe',
  intro: R`Drag the probe. The small circle around it measures the field’s **outflow** (flux) and **circulation**; divided by the circle’s area they approach the divergence and the curl at the centre.`,
  choices: [{ id: 'f', label: 'Field', init: 'swirl', options: Object.entries(FIELDS).map(([value, d]) => ({ value, label: d.label })) }],
  sliders: [{ id: 'r', label: 'probe radius', min: 0.05, max: 1, step: 0.01, init: 0.4, role: 'q-x' }],
  points: [{ id: 'p', label: 'probe', init: [0.8, 0.5], role: 'active', constrain: (p) => [Math.max(-2, Math.min(2, p[0])), Math.max(-2, Math.min(2, p[1]))] }],
  render: (s) => {
    const d = FIELDS[s.choices.f];
    const [cx, cy] = s.points.p;
    const rr = s.values.r;
    const circ = (t: number): Pt => [cx + rr * Math.cos(t), cy + rr * Math.sin(t)];
    const circulation = work(d.F, circ, 0, 2 * Math.PI, 400);
    // flux: integral of F · n ds with n = (cos t, sin t), ds = r dt
    let flux = 0;
    const n = 400;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * 2 * Math.PI) / n;
      const [u, v] = d.F(...circ(t));
      flux += (u * Math.cos(t) + v * Math.sin(t)) * rr * ((2 * Math.PI) / n);
    }
    const area = Math.PI * rr * rr;
    const readouts: Readout[] = [
      { label: 'flux / area', value: fmt(flux / area, 4), role: 'q-f' },
      { label: 'divergence at centre', value: fmt(d.div(cx, cy), 4), role: 'q-f' },
      { label: 'circulation / area', value: fmt(circulation / area, 4), role: 'q-slope' },
      { label: 'curl at centre', value: fmt(d.curl(cx, cy), 4), role: 'q-slope' },
    ];
    return {
      scene: scene(BOX, BOX, [
        ...fieldArrows(d.F, BOX, BOX, 11, 0.32),
        { kind: 'polyline', points: range(0, 2 * Math.PI, 60).map(circ), role: 'q-x', width: 2.5 },
      ], `${d.label} with a probe circle of radius ${fmt(rr, 2)} at (${fmt(cx, 3)}, ${fmt(cy, 3)}).`, SQ),
      readouts,
    };
  },
  tryThis: [
    'Rotation field: move the probe anywhere. The curl is 2 everywhere, not only at the centre of rotation.',
    'Shear field: no arrow curls around, yet the curl is −1. Why does a paddle wheel spin here?',
    'Swirl field: shrink the probe radius. Flux/area and circulation/area converge to the divergence and curl at the centre.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene(BOX, BOX, [
  ...fieldArrows(FIELDS.swirl.F, BOX, BOX, 11, 0.34, 'q-f'),
  { kind: 'polyline', points: range(0, 2 * Math.PI, 60).map((t) => [0.9 * Math.cos(t), 0.9 * Math.sin(t)] as Pt), role: 'active', width: 2.5, dash: true },
  { kind: 'label', at: [0, -1.75], text: 'how much flows out? how much swirls?', role: 'active', anchor: 'middle', hand: true, size: 19 },
], 'A swirling outward flow with a dashed circle drawn in it.', { size: [440, 440] });

const topic: Topic = {
  id: 'calc-vectorcalc',
  course: 'calculus',
  number: '1.11',
  title: 'Vector calculus',
  blurb: 'Divergence, curl, Green, Stokes and Gauss.',
  icon: '∮',
  prereqs: ['calc-gradient', 'calc-multiple', 'la-vectors'],
  glossary: [
    { id: 'vector-field', term: 'Vector field', def: 'An arrow attached to every point: {{\\mathbf F(x,y)=(P,Q)|F of x y equals P, Q}}. Wind, fluid velocity, force and electric fields are vector fields.' },
    { id: 'line-integral', term: 'Line integral (work)', def: '{{\\int_C\\mathbf F\\cdot d\\mathbf r=\\int_a^b\\mathbf F(\\mathbf r(t))\\cdot\\mathbf r\'(t)\\,dt|the integral of F dot r prime along the path}}: the work F does on a particle moving along C.' },
    { id: 'conservative-field', term: 'Conservative field', def: 'A field that is a gradient, {{\\mathbf F=\\nabla\\varphi|F equals grad phi}}. Its line integrals depend only on the endpoints, and are zero around any closed loop.' },
    { id: 'potential-function', term: 'Potential function', def: 'A function φ with {{\\nabla\\varphi=\\mathbf F|grad phi equals F}}. In physics the potential energy is usually −φ.' },
    { id: 'divergence', term: 'Divergence', def: '{{\\nabla\\cdot\\mathbf F=P_x+Q_y|div F equals P x plus Q y}} (plus {{R_z|R z}} in 3D): net outflow per unit area (volume) at a point. Positive at sources, negative at sinks.' },
    { id: 'curl', term: 'Curl', def: 'Rotation per unit area. In 2D the scalar {{Q_x-P_y|Q x minus P y}}; in 3D the vector {{\\nabla\\times\\mathbf F|del cross F}}, whose direction is the spin axis.' },
    { id: 'flux', term: 'Flux', def: 'The amount of a field passing through a curve or surface: {{\\int\\mathbf F\\cdot\\mathbf n\\,ds|the integral of F dot n}}, with n the unit normal.' },
    { id: 'greens-theorem', term: 'Green’s theorem', def: '{{\\oint_{\\partial D}\\mathbf F\\cdot d\\mathbf r=\\iint_D(Q_x-P_y)\\,dA|the circulation round the boundary equals the integral of the curl inside}}.' },
    { id: 'divergence-theorem', term: 'Divergence theorem (Gauss)', def: 'Flux out of a closed surface equals the integral of the divergence inside: {{\\oiint\\mathbf F\\cdot\\mathbf n\\,dS=\\iiint\\nabla\\cdot\\mathbf F\\,dV|the outward flux equals the volume integral of the divergence}}.' },
    { id: 'stokes-theorem', term: 'Stokes’ theorem', def: 'Circulation round a curve equals the flux of the curl through any surface it bounds: {{\\oint\\mathbf F\\cdot d\\mathbf r=\\iint(\\nabla\\times\\mathbf F)\\cdot\\mathbf n\\,dS|the circulation equals the flux of the curl}}.' },
  ],
  formulas: [
    { name: 'Line integral', tex: R`\int_C\mathbf F\cdot d\mathbf r=\int_a^b\mathbf F(\mathbf r(t))\cdot\mathbf r'(t)\,dt`, say: 'the line integral of F along C equals the integral from a to b of F at r of t dot r prime of t' },
    { name: 'Gradient theorem', tex: R`\int_C\nabla\varphi\cdot d\mathbf r=\varphi(\mathbf b)-\varphi(\mathbf a)`, say: 'the line integral of grad phi equals phi at the end minus phi at the start' },
    { name: 'Divergence and curl (2D)', tex: R`\nabla\cdot\mathbf F=P_x+Q_y,\qquad\operatorname{curl}\mathbf F=Q_x-P_y`, say: 'divergence equals P x plus Q y; curl equals Q x minus P y' },
    { name: 'Curl (3D)', tex: R`\nabla\times\mathbf F=(R_y-Q_z,\ P_z-R_x,\ Q_x-P_y)`, say: 'del cross F equals R y minus Q z, P z minus R x, Q x minus P y' },
    { name: 'Green', tex: R`\oint_{\partial D}P\,dx+Q\,dy=\iint_D(Q_x-P_y)\,dA`, say: 'the circulation round the boundary of D equals the integral over D of Q x minus P y' },
    { name: 'Divergence theorem', tex: R`\iint_{\partial E}\mathbf F\cdot\mathbf n\,dS=\iiint_E\nabla\cdot\mathbf F\,dV`, say: 'the flux out of the boundary of E equals the integral of the divergence over E' },
    { name: 'Stokes', tex: R`\oint_{\partial S}\mathbf F\cdot d\mathbf r=\iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS`, say: 'the circulation round the edge of S equals the flux of the curl through S' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Water swirls and spreads across a pond. Draw a circle on the surface. How much water flows out across it, and how much circulates around it?',
      scene: hookScene,
      teaser: R`Two numbers describe a flow at each point: how much it spreads out (the [[divergence]]) and how much it spins (the [[curl]]). Add up the spreading inside the circle and you get the outflow across it; add up the spin and you get the circulation around it. Those are the great theorems of Green, Gauss and Stokes, the language of fluids and electromagnetism.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: fields and line integrals',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Gradients (1.9) turned a scalar function into a vector field. Now vector fields are the main object: velocities of fluids, forces, electric and magnetic fields.' },
            { type: 'p', text: 'This topic uses the gradient (1.9), multiple integrals (1.10) and vectors (2.1). It underlies the derivation of the heat and wave equations (Course 3), conservation laws in fluid simulation, and Maxwell’s equations.' },
            { type: 'note', kind: 'compsci', text: 'Finite-volume solvers, used for most fluid simulation, are the divergence theorem applied to every cell of a mesh.' },
          ],
        },
        {
          id: 'fields',
          title: 'Vector fields',
          blocks: [
            { type: 'p', text: R`A [[vector-field|vector field]] {{\mathbf F(x,y)=(P(x,y),\,Q(x,y))|F equals P, Q}} attaches an arrow to every point. Draw it by sampling a grid of points and drawing each arrow, scaled to fit.` },
            { type: 'p', text: R`Examples: {{(x,y)|x, y}} points away from the origin (a source); {{(-y,x)|minus y, x}} circles it (a rotation); the gradient of any function, like {{\nabla(xy)=(y,x)|grad of x y equals y, x}}, points uphill everywhere.` },
          ],
        },
        {
          id: 'line',
          title: 'Line integrals: work along a path',
          blocks: [
            { type: 'p', text: R`Move along a curve {{C|C}}, parametrised by {{\mathbf r(t)|r of t}} for {{a\le t\le b|t from a to b}}. Over a small step {{d\mathbf r|d r}} the field does work {{\mathbf F\cdot d\mathbf r|F dot d r}}. Add them up:` },
            { type: 'eq', eq: { tex: R`\int_C\mathbf F\cdot d\mathbf r=\int_a^b\mathbf F(\mathbf r(t))\cdot\mathbf r'(t)\,dt`, say: 'the line integral equals the integral of F at r of t dot r prime of t', label: 'line integral' } },
            { type: 'p', text: R`For {{\mathbf F=(-y,x)|F equals minus y, x}} on the quarter circle {{\mathbf r=(\cos t,\sin t)|r equals cos t, sine t}}, {{0\le t\le\frac\pi2|t from 0 to pi over 2}}: {{\mathbf F\cdot\mathbf r'=\sin^2t+\cos^2t=1|F dot r prime equals 1}}, so the work is {{\frac\pi2|pi over 2}}.` },
          ],
        },
        {
          id: 'conservative',
          title: 'Conservative fields',
          blocks: [
            { type: 'p', text: R`If {{\mathbf F=\nabla\varphi|F is grad phi}}, the chain rule gives {{\mathbf F\cdot\mathbf r'=\frac{d}{dt}\varphi(\mathbf r(t))|F dot r prime equals the derivative of phi along the path}}. So the line integral is just {{\varphi(\text{end})-\varphi(\text{start})|phi at the end minus phi at the start}}: the Fundamental Theorem, for paths.` },
            { type: 'p', text: R`Such fields are [[conservative-field|conservative]]: work is independent of the path and zero round any loop. Gravity and electrostatic forces are conservative, which is why potential energy makes sense. The [[potential-function|potential]] {{\varphi|phi}} can be found by integrating {{P|P}} in {{x|x}} and matching {{Q|Q}}.` },
            { type: 'note', kind: 'pitfall', text: R`Test before assuming: a 2D field on a region without holes is conservative exactly when {{Q_x=P_y|Q x equals P y}}. The rotation field has {{Q_x-P_y=2|Q x minus P y equals 2}}, so it is not: the quarter circle and the straight chord from (1, 0) to (0, 1) give π/2 and 1.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: four basic fields and their divergence and curl, work accumulating along a path, and why Green’s theorem holds.', anims: [fieldsAnim(), workAnim(), greenAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-dot', prompt: R`Along a path, the field is always perpendicular to the direction of motion. What is the work?`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: R`{{\mathbf F\cdot\mathbf r'=0|F dot r prime is 0}} everywhere: no work, like a satellite in a circular orbit.` },
        { id: 'rc-cons', prompt: 'For a conservative field, the work from A to B…', answer: { kind: 'mc', options: ['Depends on the path', 'Is always zero', 'Equals φ(B) − φ(A)', 'Equals the path length'], correct: 2 }, explain: 'Gradient theorem: only the endpoints matter.' },
        { id: 'rc-test', prompt: R`Is {{\mathbf F=(2x,\,2y)|F equals 2 x, 2 y}} conservative?`, answer: { kind: 'mc', options: ['Yes: it is the gradient of x² + y²', 'No: its curl is 2', 'No: its divergence is 4', 'Only on a circle'], correct: 0 }, explain: R`{{Q_x-P_y=0-0=0|Q x minus P y equals 0}}, and indeed {{\nabla(x^2+y^2)=(2x,2y)|grad of x squared plus y squared equals 2 x, 2 y}}.` },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: divergence, curl, and the big theorems',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'div',
          title: 'Divergence: spreading out',
          blocks: [
            { type: 'p', text: R`The [[flux]] of a field across a closed curve is the net amount flowing out, {{\oint\mathbf F\cdot\mathbf n\,ds|the integral of F dot n}}. Shrink the curve around a point and divide by the area enclosed: the limit is the [[divergence]].` },
            { type: 'eq', eq: { tex: R`\nabla\cdot\mathbf F=\frac{\partial P}{\partial x}+\frac{\partial Q}{\partial y}`, say: 'div F equals partial P partial x plus partial Q partial y', label: 'divergence' } },
            { type: 'p', text: R`Positive divergence: a source (fluid appearing, heat being generated). Negative: a sink. Zero: incompressible flow, what goes in comes out. {{(x,y)|x, y}} has divergence 2; {{(-y,x)|minus y, x}} has 0.` },
          ],
        },
        {
          id: 'curl',
          title: 'Curl: spinning',
          blocks: [
            { type: 'p', text: R`Circulation round a small loop, divided by the area enclosed, gives the [[curl]]: in 2D the scalar {{Q_x-P_y|Q x minus P y}}. Picture a tiny paddle wheel in the flow; the curl is twice its spin rate.` },
            { type: 'p', text: R`In 3D the curl is a vector, {{\nabla\times\mathbf F|del cross F}}, pointing along the spin axis. The 2D curl is its z-component. A gradient field always has zero curl, because mixed partials agree: {{\partial_x\varphi_y-\partial_y\varphi_x=0|phi y x minus phi x y equals 0}}.` },
          ],
        },
        {
          id: 'green',
          title: 'Green’s theorem',
          blocks: [
            { type: 'p', text: R`Cut a region {{D|D}} into tiny cells. Each cell’s circulation is about {{\operatorname{curl}\mathbf F\,\Delta A|curl F times delta A}}. Adding all cells, the shared inner edges cancel, leaving only the boundary:` },
            { type: 'eq', eq: { tex: R`\oint_{\partial D}\mathbf F\cdot d\mathbf r=\iint_D\Big(\frac{\partial Q}{\partial x}-\frac{\partial P}{\partial y}\Big)dA`, say: 'the circulation round the boundary of D equals the double integral of Q x minus P y', label: 'Green' } },
            { type: 'p', text: R`The same argument with outflow instead of circulation gives the flux form: {{\oint\mathbf F\cdot\mathbf n\,ds=\iint\nabla\cdot\mathbf F\,dA|outflow across the boundary equals the integral of the divergence inside}}. The boundary is traversed counter-clockwise, with the region on the left.` },
          ],
        },
        {
          id: 'gauss-stokes',
          title: 'Gauss and Stokes in 3D',
          blocks: [
            { type: 'p', text: R`**[[divergence-theorem|Divergence theorem]]:** the flux out of a closed surface equals the integral of the divergence over the volume inside. For {{\mathbf F=(x,y,z)|F equals x, y, z}} out of the unit sphere: divergence 3, so the flux is {{3\cdot\frac43\pi=4\pi|3 times 4 thirds pi, which is 4 pi}}.` },
            { type: 'p', text: R`**[[stokes-theorem|Stokes’ theorem]]:** the circulation round a closed curve equals the flux of the curl through any surface spanning it. Green’s theorem is the flat case.` },
            { type: 'note', kind: 'intuition', text: 'All of these say the same thing as the Fundamental Theorem of Calculus: adding up a derivative over the inside equals evaluating the original thing on the boundary.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: fieldLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`The field {{\mathbf F=(y,x)|F equals y, x}} pushes a particle from {{(0,0)|0, 0}} to {{(1,1)|1, 1}}. Along a straight line the work is 1. Along a wiggly path between the same points, the work is…`,
      answer: { kind: 'mc', options: ['More than 1: the path is longer', 'Less than 1', 'Exactly 1', 'Zero'], correct: 2 },
      reveal: pathsReveal(),
      explain: R`{{(y,x)=\nabla(xy)|y, x is the gradient of x y}}, so the work is {{xy|x y}} at the end minus at the start: {{1-0=1|1 minus 0, which is 1}}, for every path. Extra length doesn’t matter; the field pushes back as much as it helps on the detours.`,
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
          title: 'Fields on grids, and conservation',
          blocks: [
            { type: 'p', text: R`A line integral is a 1D integral once the path is parametrised: sample {{t|t}}, evaluate {{\mathbf F(\mathbf r(t))\cdot\mathbf r'(t)|F dot r prime}}, and use any quadrature rule. Divergence and curl on a grid are sums of partial derivatives, each a finite difference.` },
            { type: 'p', text: 'Finite-volume methods store the average of a conserved quantity in each cell and update it by the fluxes through the cell’s faces. By the divergence theorem that is exact bookkeeping: whatever leaves one cell enters its neighbour, so mass and energy are conserved to rounding error, even on coarse grids.' },
            { type: 'note', kind: 'compsci', text: 'Discretisations that keep the identities of vector calculus exactly (div of curl = 0, curl of grad = 0) avoid spurious solutions. The Yee scheme used in electromagnetic simulation is the classic example.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport sympy as sp\nfrom scipy import integrate\n\nx, y = sp.symbols('x y')\nP, Q = -y, x\nprint(sp.diff(P, x) + sp.diff(Q, y), sp.diff(Q, x) - sp.diff(P, y))   # 0 2\n\n# work of (-y, x) round the unit circle: Green says 2 * area = 2*pi\nf = lambda t: (-np.sin(t)) * (-np.sin(t)) + np.cos(t) * np.cos(t)\nprint(integrate.quad(f, 0, 2 * np.pi)[0], 2 * np.pi)                 # 6.283... twice\n\nxs = np.linspace(-2, 2, 201)\nX, Y = np.meshgrid(xs, xs, indexing='ij')\nU, V = X - Y, X + Y\ndiv = np.gradient(U, xs, axis=0) + np.gradient(V, xs, axis=1)\nprint(div.min(), div.max())                                            # both 2, up to rounding", say: 'sympy gives divergence 0 and curl 2 for minus y, x. scipy quad computes the circulation round the unit circle, 2 pi, matching Green. numpy gradient gives divergence 2 everywhere for the field x minus y, x plus y.' },
            { type: 'note', kind: 'python', text: 'For divergence you need ∂U/∂x (axis 0) and ∂V/∂y (axis 1) with indexing="ij". Mixing the axes gives a plausible-looking but wrong field.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting the r′(t) factor in a line integral.',
                'Traversing the boundary clockwise in Green’s theorem (it flips the sign).',
                'Assuming a field is conservative without checking Q_x = P_y.',
                R`Using {{Q_x=P_y|Q x equals P y}} on a region with a hole: {{\frac{(-y,x)}{x^2+y^2}|minus y, x over x squared plus y squared}} passes the test but has circulation {{2\pi|2 pi}} round the origin.`,
                'Mixing up divergence (a scalar: spreading) and curl (rotation).',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'The Navier–Stokes equations for fluids are conservation laws in divergence form; the incompressibility condition is ∇·u = 0, enforced at every step of a flow solver.' },
            { type: 'p', text: 'Maxwell’s equations are statements about divergence and curl of the electric and magnetic fields; the integral forms follow by Gauss and Stokes.' },
            { type: 'p', text: 'Vorticity (the curl of velocity) is how turbulence, vortex shedding and weather systems are analysed and visualised.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`Line integrals {{\int\mathbf F\cdot d\mathbf r|the integral of F dot d r}} measure work; parametrise and integrate.`,
                'Gradient fields are conservative: work depends only on the endpoints.',
                R`Divergence {{P_x+Q_y|P x plus Q y}} measures spreading; curl {{Q_x-P_y|Q x minus P y}} measures spinning.`,
                'Green, Gauss and Stokes: boundary totals equal interior integrals of a derivative.',
                'Finite-volume solvers conserve quantities exactly because of the divergence theorem.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Check Green’s theorem for {{\mathbf F=(-y,x)|F equals minus y, x}} on the unit disk.`,
      lines: [
        { tex: R`\mathbf r(t)=(\cos t,\sin t),\ \mathbf r'(t)=(-\sin t,\cos t)`, say: 'r of t equals cos t, sine t, and r prime equals minus sine t, cos t', why: 'Counter-clockwise boundary, t from 0 to 2π.' },
        { tex: R`\mathbf F\cdot\mathbf r'=\sin^2t+\cos^2t=1`, say: 'F dot r prime equals sine squared plus cos squared, which is 1', why: 'F at r(t) is (−sin t, cos t).' },
        { tex: R`\oint\mathbf F\cdot d\mathbf r=\int_0^{2\pi}1\,dt=2\pi`, say: 'the circulation equals the integral of 1 from 0 to 2 pi, which is 2 pi', why: 'Left side.' },
        { tex: R`\iint_D(Q_x-P_y)\,dA=\iint_D2\,dA=2\pi`, say: 'the integral of Q x minus P y, which is 2, over the disk, equals 2 pi', why: 'Right side: curl 2 times area π.' },
      ],
      takeaway: 'Both sides agree. Often one side is much easier than the other; Green’s theorem lets you choose.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-div',
          prompt: R`Find the divergence of {{\mathbf F=(x^2,\,y^2,\,z^2)|F equals x squared, y squared, z squared}} at {{(1,2,3)|1, 2, 3}}.`,
          answer: { kind: 'numeric', value: 12, absTol: 1e-9 },
          hints: [R`{{\nabla\cdot\mathbf F=P_x+Q_y+R_z|div F equals P x plus Q y plus R z}}.`, R`{{2x+2y+2z|2 x plus 2 y plus 2 z}}.`, 'Substitute the point.'],
          solution: [{ tex: R`2(1)+2(2)+2(3)=12`, say: '2 plus 4 plus 6, which is 12', why: 'Sum of the diagonal partials.' }],
          solutionFinal: '12',
          truth: '(diff(x**2, x) + diff(y**2, y) + diff(z**2, z)).subs(x, 1).subs(y, 2).subs(z, 3)',
        },
        {
          id: 'yt-curl',
          prompt: R`Find the 2D curl {{Q_x-P_y|Q x minus P y}} of {{\mathbf F=(x^2y,\,xy^2)|F equals x squared y, x y squared}} at {{(1,2)|1, 2}}.`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: [R`{{Q_x=y^2|Q x equals y squared}}.`, R`{{P_y=x^2|P y equals x squared}}.`, R`{{4-1|4 minus 1}}.`],
          solution: [{ tex: R`Q_x-P_y=y^2-x^2=4-1=3`, say: 'Q x minus P y equals y squared minus x squared, which is 3', why: 'At (1, 2).' }],
          solutionFinal: '3',
          truth: '(diff(x*y**2, x) - diff(x**2*y, y)).subs(x, 1).subs(y, 2)',
        },
        {
          id: 'yt-chord',
          prompt: R`Find the work of {{\mathbf F=(-y,x)|F equals minus y, x}} along the straight segment from {{(1,0)|1, 0}} to {{(0,1)|0, 1}}.`,
          answer: { kind: 'numeric', value: 1, relTol: 1e-9 },
          hints: [R`{{\mathbf r(t)=(1-t,\,t)|r of t equals 1 minus t, t}}, {{0\le t\le1|t from 0 to 1}}.`, R`{{\mathbf r'=(-1,1)|r prime equals minus 1, 1}}; {{\mathbf F(\mathbf r)=(-t,\,1-t)|F at r equals minus t, 1 minus t}}.`, R`{{\mathbf F\cdot\mathbf r'=t+1-t=1|F dot r prime equals 1}}.`],
          solution: [{ tex: R`\int_0^1(-t)(-1)+(1-t)(1)\,dt=\int_0^11\,dt=1`, say: 'the integral of 1 from 0 to 1, which is 1', why: 'Compare π/2 along the arc: the field is not conservative.' }],
          solutionFinal: '1',
          truth: 'integrate((-t)*(-1) + (1 - t)*1, (t, 0, 1))',
        },
        {
          id: 'yt-potential',
          prompt: R`{{\mathbf F=(2xy,\,x^2)|F equals 2 x y, x squared}} is conservative. Find the work from {{(0,0)|0, 0}} to {{(2,3)|2, 3}}.`,
          answer: { kind: 'numeric', value: 12, absTol: 1e-9 },
          hints: [R`Find {{\varphi|phi}} with {{\varphi_x=2xy|phi x equals 2 x y}}: try {{x^2y|x squared y}}.`, R`Check {{\varphi_y=x^2|phi y equals x squared}}. Yes.`, R`{{\varphi(2,3)-\varphi(0,0)|phi at 2, 3 minus phi at 0, 0}}.`],
          solution: [{ tex: R`\varphi=x^2y,\quad W=\varphi(2,3)-\varphi(0,0)=12`, say: 'phi equals x squared y, so W equals 12 minus 0, which is 12', why: 'Gradient theorem.' }],
          solutionFinal: '12',
          truth: '(x**2*y).subs(x, 2).subs(y, 3)',
        },
        {
          id: 'yt-flux',
          prompt: R`Use the divergence form of Green’s theorem to find the outward flux of {{\mathbf F=(x,y)|F equals x, y}} across the circle of radius 2.`,
          answer: { kind: 'numeric', value: 8 * Math.PI, relTol: 1e-6 },
          hints: [R`{{\nabla\cdot\mathbf F=2|div F equals 2}}.`, R`Flux {{=\iint_D2\,dA|equals the integral of 2 over the disk}}.`, R`Area of the disk: {{4\pi|4 pi}}.`],
          solution: [{ tex: R`\iint_D2\,dA=2\cdot4\pi=8\pi\approx25.13`, say: '2 times 4 pi, which is 8 pi, about 25.13', why: 'Check directly: F·n = 2 on the circle, times length 4π.' }],
          solutionFinal: '8*pi',
          truth: '2 * pi * 2**2',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-line',
        title: 'Line integrals numerically',
        prompt: 'Write `line_integral(F, r, dr, a, b, n=1000)` computing ∫ F(r(t)) · r′(t) dt over [a, b] with the midpoint rule. `F(x, y)` returns a pair, `r(t)` returns a point, `dr(t)` returns r′(t).',
        starter: 'def line_integral(F, r, dr, a, b, n=1000):\n    h = (b - a) / n\n    return h * sum(F(*r(a + (i + 0.5) * h))[0] for i in range(n))\n',
        solution:
          'def line_integral(F, r, dr, a, b, n=1000):\n    h = (b - a) / n\n    s = 0.0\n    for i in range(n):\n        t = a + (i + 0.5) * h\n        P, Q = F(*r(t))\n        dx, dy = dr(t)\n        s += P * dx + Q * dy\n    return s * h\n',
        tests: [
          'import math',
          'rot = lambda x, y: (-y, x)',
          'def test_quarter_circle():',
          '    v = line_integral(rot, lambda t: (math.cos(t), math.sin(t)), lambda t: (-math.sin(t), math.cos(t)), 0, math.pi / 2)',
          '    assert abs(v - math.pi / 2) < 1e-9',
          'def test_chord():',
          '    v = line_integral(rot, lambda t: (1 - t, t), lambda t: (-1, 1), 0, 1)',
          '    assert abs(v - 1) < 1e-12',
          'def test_conservative():',
          '    g = lambda x, y: (2 * x * y, x * x)',
          '    v = line_integral(g, lambda t: (2 * t, 3 * t * t), lambda t: (2, 6 * t), 0, 1)',
          '    assert abs(v - 12) < 1e-5',
        ].join('\n'),
        hints: ['Sample t at the midpoints of n subintervals.', 'At each t: P, Q = F(*r(t)) and dx, dy = dr(t).', 'Add P·dx + Q·dy, then multiply by h.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: compute the divergence of F = (x − y, x + y) on a grid with np.gradient.',
      template: "import numpy as np\nxs = np.linspace(-2, 2, 201)\nX, Y = np.meshgrid(xs, xs, indexing='ij')\nU, V = X - Y, X + Y\ndiv = np.gradient(U, xs, axis=⟦ax⟧) + np.gradient(V, xs, axis=⟦ay⟧)\n",
      blanks: [
        { id: 'ax', answers: ['0'], check: 'exact', width: 3, hint: 'With indexing="ij", x varies along axis…' },
        { id: 'ay', answers: ['1'], check: 'exact', width: 3, hint: 'and y along axis…' },
      ],
      tests: ['def test_div():', '    assert np.allclose(div, 2)'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Fluid dynamics', title: 'Incompressible flow', text: 'Solvers enforce ∇·u = 0 at every step; vorticity ∇×u reveals vortices and turbulence.' },
        { field: 'Electromagnetism', title: 'Maxwell’s equations', text: 'Gauss’s law and Faraday’s law are divergence and curl statements; antenna and circuit simulators discretise them directly.' },
        { field: 'Finite volumes', title: 'Exact conservation', text: 'Updating each cell by its boundary fluxes conserves mass, momentum and energy to rounding error.' },
        { field: 'Physics', title: 'Potential energy', text: 'Conservative forces come from potentials, so work and energy can be computed from endpoints alone.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-div',
          title: 'Divergence by central differences',
          difficulty: 'easy',
          prompt: 'Write `div2d(F, x, y, h=1e-5)` estimating P_x + Q_y at (x, y), where F(x, y) returns (P, Q).',
          starter: 'def div2d(F, x, y, h=1e-5):\n    return 0.0\n',
          solution: 'def div2d(F, x, y, h=1e-5):\n    Px = (F(x + h, y)[0] - F(x - h, y)[0]) / (2 * h)\n    Qy = (F(x, y + h)[1] - F(x, y - h)[1]) / (2 * h)\n    return Px + Qy\n',
          tests: ['def test_source():', '    assert abs(div2d(lambda x, y: (x, y), 0.3, -1.2) - 2) < 1e-8', 'def test_rotation():', '    assert abs(div2d(lambda x, y: (-y, x), 1.0, 2.0)) < 1e-8', 'def test_poly():', '    assert abs(div2d(lambda x, y: (x * x * y, x * y * y), 1.0, 2.0) - 8) < 1e-6'].join('\n'),
          hints: ['P_x: difference of the first component in x.', 'Q_y: difference of the second component in y.', 'Add them.'],
        },
        {
          id: 'pb-curl',
          title: '2D curl by central differences',
          difficulty: 'easy',
          prompt: 'Write `curl2d(F, x, y, h=1e-5)` estimating Q_x − P_y at (x, y).',
          starter: 'def curl2d(F, x, y, h=1e-5):\n    return 0.0\n',
          solution: 'def curl2d(F, x, y, h=1e-5):\n    Qx = (F(x + h, y)[1] - F(x - h, y)[1]) / (2 * h)\n    Py = (F(x, y + h)[0] - F(x, y - h)[0]) / (2 * h)\n    return Qx - Py\n',
          tests: ['def test_rotation():', '    assert abs(curl2d(lambda x, y: (-y, x), 0.5, 0.5) - 2) < 1e-8', 'def test_gradient_field():', '    assert abs(curl2d(lambda x, y: (y, x), 1.3, -0.7)) < 1e-8', 'def test_shear():', '    assert abs(curl2d(lambda x, y: (y, 0.0), 0.0, 0.0) + 1) < 1e-8'].join('\n'),
          hints: ['Q_x: second component, stepped in x.', 'P_y: first component, stepped in y.', 'Return Q_x − P_y.'],
        },
        {
          id: 'pb-poly',
          title: 'Circulation round a polygon',
          difficulty: 'medium',
          prompt: 'Write `circulation(F, vertices, n=200)` returning the work of F round the closed polygon through `vertices` (in order, last joined back to first), using the midpoint rule with n points per edge.',
          starter: 'def circulation(F, vertices, n=200):\n    return 0.0\n',
          solution:
            'def circulation(F, vertices, n=200):\n    total = 0.0\n    m = len(vertices)\n    for k in range(m):\n        (x0, y0), (x1, y1) = vertices[k], vertices[(k + 1) % m]\n        dx, dy = x1 - x0, y1 - y0\n        for i in range(n):\n            t = (i + 0.5) / n\n            P, Q = F(x0 + t * dx, y0 + t * dy)\n            total += (P * dx + Q * dy) / n\n    return total\n',
          tests: [
            'rot = lambda x, y: (-y, x)',
            'def test_square():',
            '    assert abs(circulation(rot, [(0, 0), (1, 0), (1, 1), (0, 1)]) - 2) < 1e-9',
            'def test_clockwise_flips():',
            '    assert abs(circulation(rot, [(0, 0), (0, 1), (1, 1), (1, 0)]) + 2) < 1e-9',
            'def test_green_triangle():',
            '    F = lambda x, y: (x * y, x * x)',
            '    v = circulation(F, [(0, 0), (1, 0), (1, 1)])',
            '    assert abs(v - 1 / 3) < 1e-4  # integral of (2x - x) over the triangle',
          ].join('\n'),
          hints: ['Each edge: r(t) = start + t·(end − start), r′ = end − start, t in [0, 1].', 'Midpoint rule on each edge with step 1/n.', 'Join the last vertex back to the first with (k + 1) % m.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus III → Line Integrals: "Vector Fields", "Line Integrals of Vector Fields", "Fundamental Theorem for Line Integrals", "Conservative Vector Fields", "Green’s Theorem"; Surface Integrals: "Curl and Divergence", "Stokes’ Theorem", "Divergence Theorem"', why: 'Worked examples and practice problems.' },
        { source: 'OpenStax Calculus Volume 3 (also on LibreTexts)', item: 'Chapter 6 "Vector Calculus", sections 6.1–6.8', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'Multivariable calculus → "Green’s, Stokes’, and the divergence theorems"', why: 'Visual explanations with practice.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what do divergence and curl measure, what does Green’s theorem say, and why does a conservative field give the same work along every path? Use the words "boundary", "circulation" and "potential".',
      quiz: [
        { id: 'qz-loop', prompt: R`What is the work of {{\nabla\varphi|grad phi}} round any closed loop?`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: 'Start and end are the same point: φ(end) − φ(start) = 0.' },
        { id: 'qz-incomp', prompt: 'A fluid flow with ∇·u = 0 everywhere is…', answer: { kind: 'mc', options: ['Irrotational', 'Incompressible', 'Conservative', 'At rest'], correct: 1 }, explain: 'No net outflow from any small region: volume is conserved.' },
        { id: 'qz-green', prompt: R`Green’s theorem: the circulation of {{(-y,x)|minus y, x}} round a region of area 5 is…`, answer: { kind: 'numeric', value: 10, absTol: 1e-9 }, explain: 'curl = 2, so circulation = 2 × area = 10.' },
      ],
    },
  ],
};

export default topic;
