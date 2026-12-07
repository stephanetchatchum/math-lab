/**
 * Calculus 1.9 — Gradient, directional derivatives, Hessian.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';

const R = String.raw;

const hill = (x: number, y: number) => 3 - 0.4 * x * x - 0.2 * y * y + 0.2 * x * y;
const hillG = (x: number, y: number): Pt => [-0.8 * x + 0.2 * y, -0.4 * y + 0.2 * x];
const LEVELS = [2.8, 2.4, 2, 1.6, 1.2, 0.8, 0.4];

const bowl = (x: number, y: number) => x * x + 10 * y * y;
const bowlG = (x: number, y: number): Pt => [2 * x, 20 * y];

/** Gradient-descent path. */
export function descend(grad: (x: number, y: number) => Pt, start: Pt, alpha: number, n: number): Pt[] {
  const P: Pt[] = [start];
  let [x, y] = start;
  for (let k = 0; k < n; k++) {
    const [gx, gy] = grad(x, y);
    x -= alpha * gx;
    y -= alpha * gy;
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) break;
    P.push([x, y]);
  }
  return P;
}

function arrowsOn(grad: (x: number, y: number) => Pt, xs: number[], ys: number[], scale: number, role: SceneItem['role'] = 'q-slope'): SceneItem[] {
  const out: SceneItem[] = [];
  for (const x of xs)
    for (const y of ys) {
      const [gx, gy] = grad(x, y);
      if (Math.hypot(gx, gy) < 1e-9) continue;
      out.push({ kind: 'segment', a: [x, y], b: [x + scale * gx, y + scale * gy], role, width: 2, arrow: true });
    }
  return out;
}

// ------------------------------------------------------------------ animations

function fieldAnim(): AnimationDef {
  const grid = [-1.5, -0.5, 0.5, 1.5];
  const contours: SceneItem = { kind: 'contour', f: hill, levels: LEVELS, role: 'q-f', width: 1.6 };
  const p: Pt = [1.2, -0.8];
  const g = hillG(...p);
  const n = Math.hypot(...g);
  const tdir: Pt = [-g[1] / n, g[0] / n];
  const opts = { size: [440, 440] as [number, number], xLabel: 'x', yLabel: 'y' };
  return anim(
    'gradient-field',
    'Gradient arrows point uphill, across the contours',
    [
      frame(scene([-2, 2], [-2, 2], [contours], 'Contour map of the hill.', opts), 'The contour map of the hill from 1.8. The top is near the middle.'),
      frame(
        scene([-2, 2], [-2, 2], [contours, ...arrowsOn(hillG, grid, grid, 0.45)], 'Contour map with gradient arrows on a grid.', opts),
        'At each point, draw the vector of the two partial derivatives. These gradient arrows all point uphill, towards the top, and are longest where the contours are closest.',
      ),
      frame(
        scene([-2, 2], [-2, 2], [
          contours,
          { kind: 'segment', a: [p[0] - 0.6 * tdir[0], p[1] - 0.6 * tdir[1]], b: [p[0] + 0.6 * tdir[0], p[1] + 0.6 * tdir[1]], role: 'muted', width: 2, dash: true },
          { kind: 'segment', a: p, b: [p[0] + 0.8 * g[0], p[1] + 0.8 * g[1]], role: 'q-slope', width: 3, arrow: true },
          { kind: 'point', at: p, role: 'active', r: 6, label: '∇f', labelDir: 'sw' },
        ], 'One gradient arrow with the contour direction drawn dashed through the same point.', opts),
        'Zoom in on one point. The dashed line runs along the contour, where the height does not change. The gradient is perpendicular to it: it points straight across the contours, the steepest way up.',
        { tex: R`\nabla f(1.2,-0.8)=(${fmt(g[0], 3)},\ ${fmt(g[1], 3)}),\quad|\nabla f|=${fmt(n, 3)}`, say: `the gradient at 1.2, minus 0.8 is ${fmt(g[0], 3)}, ${fmt(g[1], 3)}, with length ${fmt(n, 3)}` },
      ),
    ],
  );
}

function directionAnim(): AnimationDef {
  const p: Pt = [1.2, -0.8];
  const g = hillG(...p);
  const gDeg = Math.round(((Math.atan2(g[1], g[0]) * 180) / Math.PI + 360) % 360);
  return directionFrames(p, g, [0, 60, 120, gDeg, 240, 300].sort((x, y) => x - y));
}

function directionFrames(p: Pt, g: Pt, angles: number[]): AnimationDef {
  const gAngle = ((Math.atan2(g[1], g[0]) * 180) / Math.PI + 360) % 360;
  return anim(
    'directional',
    'The slope in every direction',
    angles.map((deg) => {
      const t = (deg * Math.PI) / 180;
      const u: Pt = [Math.cos(t), Math.sin(t)];
      const D = g[0] * u[0] + g[1] * u[1];
      const along = Math.abs(deg - gAngle) < 1;
      return frame(
        scene([-2, 2], [-2, 2], [
          { kind: 'contour', f: hill, levels: LEVELS, role: 'q-f', width: 1.4 },
          { kind: 'segment', a: p, b: [p[0] + 0.8 * g[0], p[1] + 0.8 * g[1]], role: 'muted', width: 2, arrow: true },
          { kind: 'segment', a: p, b: [p[0] + 0.7 * u[0], p[1] + 0.7 * u[1]], role: D > 0.001 ? 'result' : D < -0.001 ? 'error' : 'done', width: 3.5, arrow: true },
          { kind: 'point', at: p, role: 'active', r: 6 },
        ], `Unit direction at ${deg} degrees from the point, with the gradient in grey.`, { size: [440, 440], xLabel: 'x', yLabel: 'y' }),
        along
          ? `Pointing along the gradient, at ${deg} degrees: the slope is ${fmt(D, 3)}, the largest of all, equal to the gradient’s length.`
          : `Facing ${deg} degrees, the slope is ${fmt(D, 3)}: the dot product of the gradient with this unit direction.${D < 0 ? ' Negative: downhill.' : ''}`,
        { tex: R`D_{\mathbf u}f=\nabla f\cdot\mathbf u=${fmt(D, 3)}`, say: `the directional derivative equals the gradient dot u, which is ${fmt(D, 3)}` },
      );
    }),
  );
}

function zigzagAnim(alpha: number, id: string, title: string, ns: number[], captions: (k: number, P: Pt[]) => string): AnimationDef {
  const P = descend(bowlG, [9, 1], alpha, Math.max(...ns));
  return anim(
    id,
    title,
    ns.map((n) => {
      const path = P.slice(0, n + 1);
      const last = path[path.length - 1];
      return frame(
        scene([-10, 10], [-4.5, 4.5], [
          { kind: 'contour', f: bowl, levels: [2, 8, 20, 40, 60, 81, 100, 150, 200], role: 'q-f', width: 1.4 },
          { kind: 'polyline', points: path, role: 'q-slope', width: 2.5 },
          ...path.map((q) => ({ kind: 'point' as const, at: q, role: 'q-slope' as const, r: 3.5 })),
          { kind: 'point', at: last, role: 'active', r: 6 },
        ], `Gradient descent on x squared plus 10 y squared with step ${alpha}, after ${n} steps.`, { xLabel: 'x', yLabel: 'y' }),
        captions(n, path),
        { tex: R`(x_{${n}},y_{${n}})=(${fmt(last[0], 3)},\ ${fmt(last[1], 3)})`, say: `after ${n} steps the point is ${fmt(last[0], 3)}, ${fmt(last[1], 3)}` },
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const FUNCS: Record<string, { label: string; f: (x: number, y: number) => number; g: (x: number, y: number) => Pt; x: [number, number]; y: [number, number]; levels: number[]; start: Pt; min: Pt }> = {
  round: { label: 'round bowl x² + y²', f: (x, y) => x * x + y * y, g: (x, y) => [2 * x, 2 * y], x: [-10, 10], y: [-6, 6], levels: [1, 4, 9, 16, 25, 36, 49, 64, 81], start: [8, 4], min: [0, 0] },
  narrow: { label: 'narrow valley x² + 10y²', f: bowl, g: bowlG, x: [-10, 10], y: [-6, 6], levels: [2, 8, 20, 40, 60, 81, 100, 150, 200, 300], start: [9, 1], min: [0, 0] },
  banana: { label: 'curved valley (1 − x)² + 5(y − x²)²', f: (x, y) => (1 - x) ** 2 + 5 * (y - x * x) ** 2, g: (x, y) => [-2 * (1 - x) - 20 * x * (y - x * x), 10 * (y - x * x)], x: [-2, 2], y: [-1, 3], levels: [0.05, 0.2, 0.5, 1, 2, 4, 8, 15], start: [-1.5, 2.5], min: [1, 1] },
};

const descentLab: SandboxDef = {
  id: 'descent-lab',
  title: 'Gradient descent lab',
  intro: R`Drag the starting point. Each step moves against the gradient: {{\mathbf x\leftarrow\mathbf x-\alpha\nabla f(\mathbf x)|x becomes x minus alpha times the gradient}}. Change the step size {{\alpha|alpha}} and watch the path.`,
  choices: [{ id: 'f', label: 'Function', init: 'narrow', options: Object.entries(FUNCS).map(([value, d]) => ({ value, label: d.label })) }],
  sliders: [
    { id: 'alpha', label: 'step size α', min: 0.001, max: 0.3, step: 0.001, init: 0.05, log: true, role: 'q-slope' },
    { id: 'n', label: 'steps', min: 0, max: 200, step: 1, init: 30, role: 'muted' },
  ],
  points: [{ id: 's', label: 'start', init: [9, 1], role: 'active', constrain: (p, s) => { const d = FUNCS[s.choices.f]; return [Math.max(d.x[0], Math.min(d.x[1], p[0])), Math.max(d.y[0], Math.min(d.y[1], p[1]))]; } }],
  render: (s) => {
    const d = FUNCS[s.choices.f];
    const P = descend(d.g, s.points.s, s.values.alpha, Math.round(s.values.n));
    const last = P[P.length - 1];
    const blew = P.length < Math.round(s.values.n) + 1;
    const gl = Math.hypot(...d.g(...last));
    const readouts: Readout[] = [
      { label: 'end point', value: `(${fmt(last[0], 4)}, ${fmt(last[1], 4)})`, role: 'q-slope' },
      { label: 'f at end', value: blew ? 'diverged' : fmt(d.f(...last), 4), role: blew ? 'error' : 'q-f' },
      { label: '|∇f| at end', value: blew ? '—' : fmt(gl, 3), role: 'muted' },
      { label: 'minimum at', value: `(${d.min[0]}, ${d.min[1]})`, role: 'done' },
    ];
    const clip = (q: Pt): Pt => [Math.max(d.x[0] * 3, Math.min(d.x[1] * 3, q[0])), Math.max(d.y[0] * 3, Math.min(d.y[1] * 3, q[1]))];
    return {
      scene: scene(d.x, d.y, [
        { kind: 'contour', f: d.f, levels: d.levels, role: 'q-f', width: 1.4 },
        { kind: 'point', at: d.min, role: 'done', r: 5 },
        { kind: 'polyline', points: P.map(clip), role: 'q-slope', width: 2.2 },
        { kind: 'point', at: clip(last), role: 'q-slope', r: 5 },
      ], `${d.label}: gradient descent path with step ${fmt(s.values.alpha, 3)}.`, { xLabel: 'x', yLabel: 'y' }),
      readouts,
      note: blew ? 'The iterates blew up: the step is too large for this function.' : undefined,
    };
  },
  tryThis: [
    'Round bowl: try α = 0.5 … (the slider stops at 0.3; try 0.25). Then on the narrow valley, find the largest α that still converges.',
    'Narrow valley with α = 0.09: the path zig-zags across the valley. Why does it bounce in y but crawl in x?',
    'Curved valley from (−1.5, 2.5): how many steps does it take to reach (1, 1)? This is why plain gradient descent is rarely used alone.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-2, 2], [-2, 2], [
  { kind: 'contour', f: hill, levels: LEVELS, role: 'q-f', width: 1.6 },
  ...arrowsOn(hillG, [-1.5, -0.5, 0.5, 1.5], [-1.5, -0.5, 0.5, 1.5], 0.45),
  { kind: 'label', at: [0, -1.75], text: 'which way is straight up?', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Contour map of a hill with arrows pointing uphill.', { size: [440, 440] });

const topic: Topic = {
  id: 'calc-gradient',
  course: 'calculus',
  number: '1.9',
  title: 'Gradient, directional derivatives, Hessian',
  blurb: 'Steepest ascent and multivariable optimisation.',
  icon: '∇',
  prereqs: ['calc-partials'],
  glossary: [
    { id: 'gradient', term: 'Gradient', def: 'The vector of partial derivatives, {{\\nabla f=(f_x,f_y)|grad f equals f x, f y}}. It points in the direction of steepest increase, and its length is that steepest rate.' },
    { id: 'directional-derivative', term: 'Directional derivative', def: 'The rate of change of f in the direction of a unit vector u: {{D_{\\mathbf u}f=\\nabla f\\cdot\\mathbf u|D u f equals grad f dot u}}.' },
    { id: 'hessian', term: 'Hessian', def: 'The matrix of second partial derivatives, {{\\begin{pmatrix}f_{xx}&f_{xy}\\\\f_{yx}&f_{yy}\\end{pmatrix}|the matrix f x x, f x y; f y x, f y y}}. It describes the curvature of f in every direction.' },
    { id: 'saddle-point', term: 'Saddle point', def: 'A critical point that is a minimum along some directions and a maximum along others, like the centre of {{x^2-y^2|x squared minus y squared}}.' },
    { id: 'gradient-descent', term: 'Gradient descent', def: 'Minimise f by repeatedly stepping against the gradient: {{\\mathbf x\\leftarrow\\mathbf x-\\alpha\\nabla f|x becomes x minus alpha grad f}}.' },
    { id: 'step-size', term: 'Step size (learning rate)', def: 'The factor α in gradient descent. Too small is slow; too large overshoots and can diverge. For a quadratic it must be below 2/(largest curvature).' },
    { id: 'lagrange-multiplier', term: 'Lagrange multiplier', def: 'At a constrained extremum of f on g = c, {{\\nabla f=\\lambda\\nabla g|grad f equals lambda grad g}}: the level curves of f and g touch. λ measures how the optimum changes as c changes.' },
  ],
  formulas: [
    { name: 'Gradient', tex: R`\nabla f=\left(\frac{\partial f}{\partial x},\ \frac{\partial f}{\partial y}\right)`, say: 'grad f equals partial f partial x, partial f partial y' },
    { name: 'Directional derivative', tex: R`D_{\mathbf u}f=\nabla f\cdot\mathbf u=|\nabla f|\cos\theta`, say: 'D u f equals grad f dot u, which is the length of grad f times cos theta' },
    { name: 'Hessian test', tex: R`D=f_{xx}f_{yy}-f_{xy}^2:\ D>0,f_{xx}>0\Rightarrow\min;\ D>0,f_{xx}<0\Rightarrow\max;\ D<0\Rightarrow\text{saddle}`, say: 'D equals f x x f y y minus f x y squared. D positive and f x x positive: minimum. D positive and f x x negative: maximum. D negative: saddle' },
    { name: 'Gradient descent', tex: R`\mathbf x_{k+1}=\mathbf x_k-\alpha\nabla f(\mathbf x_k)`, say: 'x k plus 1 equals x k minus alpha times grad f at x k' },
    { name: 'Newton’s method (2D)', tex: R`\mathbf x_{k+1}=\mathbf x_k-H^{-1}\nabla f(\mathbf x_k)`, say: 'x k plus 1 equals x k minus the inverse Hessian times the gradient' },
    { name: 'Lagrange condition', tex: R`\nabla f=\lambda\nabla g,\quad g(x,y)=c`, say: 'grad f equals lambda grad g, with g of x y equal to c' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Lost in fog on a hillside, you want to reach the top. You can only feel the slope under your feet. Which way do you step?',
      scene: hookScene,
      teaser: R`Straight up the steepest slope: perpendicular to the contour through your feet. That direction is the [[gradient]] {{\nabla f|grad f}}, the vector of the two partial derivatives. Step against it instead and you go downhill fastest. That one idea, repeated millions of times, is how simulations are calibrated and how neural networks learn.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: the gradient',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Partial derivatives (1.8) give slopes along the axes. The gradient packages them into one vector that knows the slope in every direction.' },
            { type: 'p', text: 'It is the key to multivariable optimisation (this topic), to vector calculus (1.11), and to optimisation algorithms (6.14) and machine learning (Course 10). The Hessian reappears in Newton’s method and in stability analysis.' },
            { type: 'note', kind: 'compsci', text: 'Training a neural network is gradient descent on a function of millions of variables, with the gradient computed by automatic differentiation.' },
          ],
        },
        {
          id: 'def',
          title: 'The gradient vector',
          blocks: [
            { type: 'p', text: R`The [[gradient]] of {{f(x,y)|f of x y}} is the vector of its partial derivatives, written {{\nabla f|grad f}} ("del f" or "grad f"):` },
            { type: 'eq', eq: { tex: R`\nabla f(x,y)=\big(f_x(x,y),\ f_y(x,y)\big)`, say: 'grad f of x y equals f x, f y', label: 'gradient' } },
            { type: 'p', text: R`For {{f=x^2y|f equals x squared y}}: {{\nabla f=(2xy,\ x^2)|grad f equals 2 x y, x squared}}, so at {{(1,2)|1, 2}} it is {{(4,1)|4, 1}}. In three variables it has three components, and so on: one per input.` },
          ],
        },
        {
          id: 'directional',
          title: 'Directional derivatives',
          blocks: [
            { type: 'p', text: R`Walk from a point in the direction of a unit vector {{\mathbf u=(u_1,u_2)|u equals u 1, u 2}}. By the linear approximation, a small step {{h\mathbf u|h u}} changes {{f|f}} by about {{h(f_xu_1+f_yu_2)|h times f x u 1 plus f y u 2}}. So the [[directional-derivative|directional derivative]] is a dot product:` },
            { type: 'eq', eq: { tex: R`D_{\mathbf u}f=\nabla f\cdot\mathbf u`, say: 'D u f equals grad f dot u', label: 'directional derivative' } },
            { type: 'p', text: R`At {{(1,2)|1, 2}} for {{x^2y|x squared y}}, facing {{\mathbf u=(\frac35,\frac45)|u equals 3 fifths, 4 fifths}}: {{D_{\mathbf u}f=4\cdot\frac35+1\cdot\frac45=3.2|D u f equals 4 times 3 fifths plus 1 times 4 fifths, which is 3.2}}.` },
            { type: 'note', kind: 'pitfall', text: R`{{\mathbf u|u}} must be a unit vector. To face towards (3, 4), divide by its length 5 first. Otherwise the "slope" is scaled by the vector’s length.` },
          ],
        },
        {
          id: 'steepest',
          title: 'Steepest ascent',
          blocks: [
            { type: 'p', text: R`Since {{\nabla f\cdot\mathbf u=|\nabla f|\cos\theta|grad f dot u equals the length of grad f times cos theta}}, where {{\theta|theta}} is the angle between them, the slope is largest when {{\theta=0|theta is 0}}: facing along the gradient. The steepest slope is {{|\nabla f||the length of grad f}}.` },
            { type: 'p', text: R`Facing the opposite way ({{\theta=\pi|theta equals pi}}) gives the steepest descent, {{-|\nabla f||minus the length of grad f}}. Facing at right angles ({{\theta=\frac\pi2|theta equals pi over 2}}) gives slope 0: you are walking along a contour.` },
          ],
        },
        {
          id: 'perp',
          title: 'The gradient is perpendicular to level curves',
          blocks: [
            { type: 'p', text: R`Along a level curve {{f|f}} doesn’t change, so the directional derivative along it is 0. That means {{\nabla f|grad f}} is perpendicular to the level curve. On a contour map, gradients cross the contours at right angles, and are longest where the contours crowd.` },
            { type: 'p', text: R`In 3D, {{\nabla F|grad F}} is perpendicular to the level surface {{F(x,y,z)=c|F of x y z equals c}}, which gives normal vectors to surfaces: for the sphere {{x^2+y^2+z^2=r^2|x squared plus y squared plus z squared equals r squared}}, {{\nabla F=(2x,2y,2z)|grad F equals 2 x, 2 y, 2 z}} points straight out.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: gradient arrows on a contour map, the slope in every direction from one point, and gradient descent zig-zagging down a narrow valley.', anims: [fieldAnim(), directionAnim(), zigzagAnim(0.09, 'zigzag', 'Gradient descent in a narrow valley', [1, 3, 6, 12, 25], (n, P) => (n === 1 ? 'From (9, 1), step against the gradient with step size 0.09. The valley is steep in y, so the first step overshoots across it.' : n === 25 ? `After 25 steps the point is at (${fmt(P[P.length - 1][0], 3)}, ${fmt(P[P.length - 1][1], 3)}). Each step multiplies y by minus 0.8 and x by 0.82: the steep direction forces a small step, and the whole descent goes only as fast as the bounces allow.` : `After ${n} steps: bouncing from side to side across the valley while creeping along it.`))] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-grad', prompt: R`For {{f=x^2+3y|f equals x squared plus 3 y}}, what is {{|\nabla f|\,|the length of grad f}} at {{(2,0)|2, 0}}?`, answer: { kind: 'numeric', value: 5, absTol: 1e-9 }, explain: R`{{\nabla f=(2x,3)=(4,3)|grad f equals 2 x, 3, which is 4, 3}}: length 5.` },
        { id: 'rc-perp', prompt: 'The gradient at a point is ___ to the level curve through that point.', answer: { kind: 'mc', options: ['Parallel', 'Perpendicular', 'At 45°', 'Unrelated'], correct: 1 }, explain: 'Along the level curve f does not change, so the gradient has no component along it.' },
        { id: 'rc-down', prompt: 'To decrease f as fast as possible, step in the direction of…', answer: { kind: 'mc', options: ['∇f', '−∇f', 'A level curve', 'The x-axis'], correct: 1 }, explain: 'The directional derivative is most negative opposite to the gradient.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: optimisation in several variables',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'critical',
          title: 'Critical points',
          blocks: [
            { type: 'p', text: R`At a smooth peak or pit the tangent plane is flat, so every partial derivative is 0: {{\nabla f=\mathbf 0|grad f equals the zero vector}}. Points where this holds are [[critical-point|critical points]].` },
            { type: 'p', text: R`As in one variable, a critical point need not be an extremum. Besides maxima and minima there are [[saddle-point|saddle points]]: {{x^2-y^2|x squared minus y squared}} at the origin is a minimum along x and a maximum along y.` },
          ],
        },
        {
          id: 'hessian',
          title: 'The Hessian and the second-derivative test',
          blocks: [
            { type: 'p', text: R`Collect the second partials into the [[hessian|Hessian]] matrix {{H=\begin{pmatrix}f_{xx}&f_{xy}\\f_{xy}&f_{yy}\end{pmatrix}|H equals the matrix f x x, f x y; f x y, f y y}}. It plays the role of {{f''|f double prime}}: near a critical point, {{f\approx f(\mathbf a)+\tfrac12\Delta\mathbf x^{\mathsf T}H\Delta\mathbf x|f is about f of a plus one half delta x transpose H delta x}}.` },
            { type: 'eq', eq: { tex: R`D=f_{xx}f_{yy}-f_{xy}^2`, say: 'D equals f x x times f y y minus f x y squared', label: 'determinant of H' } },
            { type: 'p', text: R`If {{D>0|D positive}} and {{f_{xx}>0|f x x positive}}: minimum (curves up in every direction). {{D>0|D positive}}, {{f_{xx}<0|f x x negative}}: maximum. {{D<0|D negative}}: saddle. {{D=0|D zero}}: the test is silent. In Course 2 you will see this is about the signs of the Hessian’s eigenvalues.` },
          ],
        },
        {
          id: 'example',
          title: 'An example',
          blocks: [
            { type: 'p', text: R`{{f=x^3-3x+y^2|f equals x cubed minus 3 x plus y squared}}. {{\nabla f=(3x^2-3,\ 2y)=\mathbf0|grad f equals 3 x squared minus 3, 2 y, set to zero}} gives {{(\pm1,0)|plus or minus 1, 0}}. {{f_{xx}=6x|f x x equals 6 x}}, {{f_{yy}=2|f y y equals 2}}, {{f_{xy}=0|f x y equals 0}}, so {{D=12x|D equals 12 x}}.` },
            { type: 'p', text: R`At {{(1,0)|1, 0}}: {{D=12>0|D equals 12, positive}}, {{f_{xx}=6>0|f x x equals 6, positive}}: a local minimum. At {{(-1,0)|minus 1, 0}}: {{D=-12<0|D equals minus 12}}: a saddle.` },
          ],
        },
        {
          id: 'lagrange',
          title: 'Constraints: Lagrange multipliers',
          blocks: [
            { type: 'p', text: R`To maximise {{f|f}} while staying on a curve {{g(x,y)=c|g of x y equals c}}, walk along the curve until {{f|f}} stops increasing. There the curve just touches a level curve of {{f|f}}, so their gradients are parallel:` },
            { type: 'eq', eq: { tex: R`\nabla f=\lambda\,\nabla g,\qquad g(x,y)=c`, say: 'grad f equals lambda grad g, with g of x y equal to c', label: 'Lagrange' } },
            { type: 'p', text: R`Maximise {{xy|x y}} with {{x+y=10|x plus y equals 10}}: {{(y,x)=\lambda(1,1)|y, x equals lambda times 1, 1}} gives {{x=y=5|x equals y equals 5}}, and {{xy=25|x y equals 25}}. The [[lagrange-multiplier|multiplier]] {{\lambda=5|lambda equals 5}} says the maximum grows by about 5 per unit increase of the budget 10.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: descentLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`On {{f=x^2+10y^2|f equals x squared plus 10 y squared}}, gradient descent with step {{\alpha=0.09|alpha equals 0.09}} zig-zags but converges. What happens with {{\alpha=0.11|alpha equals 0.11}}?`,
      answer: { kind: 'mc', options: ['It converges a little faster', 'It converges a little slower', 'The zig-zags grow and it diverges', 'It stops after one step'], correct: 2 },
      reveal: zigzagAnim(0.11, 'too-big', 'Step size 0.11: past the limit', [1, 3, 6, 10], (n, P) => (n === 10 ? `After 10 steps y is ${fmt(P[P.length - 1][1], 3)}: each bounce is 1.2 times bigger than the last. The x direction is still fine; the steep y direction has gone unstable.` : `After ${n} steps: y is ${fmt(P[P.length - 1][1], 3)}.`)),
      explain: R`In {{y|y}} each step multiplies {{y|y}} by {{1-20\alpha|1 minus 20 alpha}}. For {{\alpha=0.11|alpha 0.11}} that is {{-1.2|minus 1.2}}: bigger than 1 in size, so it grows. Stability needs {{\alpha<2/20=0.1|alpha less than 2 over 20, which is 0.1}}, set by the steepest curvature, while progress in {{x|x}} is set by the gentlest. That mismatch is what makes ill-conditioned problems slow.`,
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
          title: 'Gradient descent and its limits',
          blocks: [
            { type: 'p', text: R`[[gradient-descent|Gradient descent]] repeats {{\mathbf x\leftarrow\mathbf x-\alpha\nabla f(\mathbf x)|x becomes x minus alpha grad f}} until {{|\nabla f||the length of grad f}} is tiny. Each step needs only the gradient, so it scales to millions of variables.` },
            { type: 'p', text: R`The [[step-size|step size]] must be below {{2/\lambda_{\max}|2 over the largest curvature}} for stability, but progress along gentle directions goes like {{\alpha\lambda_{\min}|alpha times the smallest curvature}}. When the curvatures differ a lot (an ill-conditioned problem), descent needs about {{\lambda_{\max}/\lambda_{\min}|the ratio of the curvatures}} steps.` },
            { type: 'p', text: R`Newton’s method uses the Hessian: {{\mathbf x\leftarrow\mathbf x-H^{-1}\nabla f|x becomes x minus H inverse grad f}}. It rescales every direction by its curvature and solves a quadratic in one step, but each step needs second derivatives and a linear solve. Practical methods (BFGS, conjugate gradients, Adam) sit in between.` },
            { type: 'note', kind: 'compsci', text: 'Numerical gradients by finite differences cost 2n evaluations; for big models that is far too many. Reverse-mode automatic differentiation gives the full gradient for a few evaluations’ worth of work.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import optimize\n\nf = lambda p: (1 - p[0])**2 + 5 * (p[1] - p[0]**2)**2\ngrad = lambda p: np.array([-2*(1 - p[0]) - 20*p[0]*(p[1] - p[0]**2), 10*(p[1] - p[0]**2)])\n\nx = np.array([-1.5, 2.5])\nfor k in range(2000):\n    x = x - 0.02 * grad(x)\nprint(x)                      # [1. 1.] to about 7 digits, after 2000 steps\n\nres = optimize.minimize(f, [-1.5, 2.5], jac=grad, method='BFGS')\nprint(res.x, res.nit)         # [1. 1.] in 17 iterations", say: 'Plain gradient descent on the curved valley takes 2000 steps to reach 1, 1 to about 7 digits. scipy optimize minimize with BFGS, given the gradient, gets there in 17 iterations.' },
            { type: 'note', kind: 'python', text: 'Pass jac= (the gradient) to minimize whenever you can; otherwise scipy estimates it by finite differences, which is slower and less accurate.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Using a non-unit direction vector in a directional derivative.',
                'Stepping along +∇f when minimising.',
                'Calling every critical point a minimum; check D, or watch for saddles.',
                R`Forgetting the {{f_{xy}^2|f x y squared}} term in {{D|D}}.`,
                'Choosing a step size by trial on one problem and reusing it where the curvature is larger.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Model calibration minimises the misfit between simulation and data over many parameters, using gradients from adjoint methods (reverse-mode differentiation through the simulation).' },
            { type: 'p', text: 'Forces in molecular dynamics are negative gradients of a potential energy: F = −∇V. Energy minimisation of a molecule is gradient descent on V.' },
            { type: 'p', text: 'The Hessian at a minimum gives vibration frequencies of molecules and uncertainty estimates for fitted parameters.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{\nabla f|grad f}} collects the partials; {{D_{\mathbf u}f=\nabla f\cdot\mathbf u|D u f equals grad f dot u}}.`,
                R`The gradient points to steepest ascent with rate {{|\nabla f||its length}}, and is perpendicular to level curves.`,
                'Critical points have ∇f = 0; classify with the Hessian (D and f_xx).',
                'Constrained optima: ∇f = λ∇g.',
                'Gradient descent needs a step below 2/(largest curvature) and is slow when curvatures differ widely.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find and classify the critical points of {{f(x,y)=x^3-3x+y^2|f equals x cubed minus 3 x plus y squared}}.`,
      lines: [
        { tex: R`\nabla f=(3x^2-3,\ 2y)`, say: 'grad f equals 3 x squared minus 3, 2 y', why: 'Partial derivatives.' },
        { tex: R`3x^2-3=0,\ 2y=0\ \Rightarrow\ (1,0),\ (-1,0)`, say: '3 x squared minus 3 equals 0 and 2 y equals 0 give 1, 0 and minus 1, 0', why: 'Set the gradient to zero.' },
        { tex: R`f_{xx}=6x,\ f_{yy}=2,\ f_{xy}=0\ \Rightarrow\ D=12x`, say: 'f x x equals 6 x, f y y equals 2, f x y equals 0, so D equals 12 x', why: 'Second partials.' },
        { tex: R`(1,0):\ D=12>0,\ f_{xx}=6>0\ \Rightarrow\ \text{local min}`, say: 'at 1, 0: D is 12 and f x x is 6, both positive: a local minimum', why: 'Second-derivative test.' },
        { tex: R`(-1,0):\ D=-12<0\ \Rightarrow\ \text{saddle}`, say: 'at minus 1, 0: D is minus 12: a saddle', why: 'Negative D means opposite curvatures.' },
      ],
      takeaway: 'Solve ∇f = 0, then evaluate D = f_xx f_yy − f_xy² at each critical point. The sign of D decides saddle or not; the sign of f_xx decides min or max.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-rate',
          prompt: R`For {{f=x^2y|f equals x squared y}}, what is the greatest rate of increase of {{f|f}} at {{(1,2)|1, 2}}?`,
          answer: { kind: 'numeric', value: Math.sqrt(17), relTol: 1e-6 },
          hints: [R`It is {{|\nabla f||the length of the gradient}}.`, R`{{\nabla f=(2xy,\ x^2)=(4,1)|grad f equals 2 x y, x squared, which is 4, 1}}.`, R`{{\sqrt{4^2+1^2}|root of 4 squared plus 1 squared}}.`],
          solution: [{ tex: R`|\nabla f(1,2)|=|(4,1)|=\sqrt{17}\approx4.123`, say: 'the length of 4, 1 is root 17, about 4.123', why: 'Steepest slope equals the gradient’s length.' }],
          solutionFinal: 'sqrt(17)',
          truth: 'sqrt(diff(x**2*y, x).subs(x, 1).subs(y, 2)**2 + diff(x**2*y, y).subs(x, 1).subs(y, 2)**2)',
        },
        {
          id: 'yt-dir',
          prompt: R`For {{f=x^2y|f equals x squared y}} at {{(1,2)|1, 2}}, find the directional derivative towards the direction {{(3,4)|3, 4}}.`,
          answer: { kind: 'numeric', value: 3.2, relTol: 1e-9 },
          hints: [R`Make it a unit vector: {{\mathbf u=(\frac35,\frac45)|u equals 3 fifths, 4 fifths}}.`, R`{{\nabla f=(4,1)|grad f equals 4, 1}}.`, R`Dot product: {{4\cdot\frac35+1\cdot\frac45|4 times 3 fifths plus 1 times 4 fifths}}.`],
          solution: [{ tex: R`D_{\mathbf u}f=(4,1)\cdot(\tfrac35,\tfrac45)=\tfrac{12}{5}+\tfrac45=\tfrac{16}{5}=3.2`, say: '4, 1 dot 3 fifths, 4 fifths equals 12 fifths plus 4 fifths, which is 16 fifths, 3.2', why: 'Normalised first.' }],
          solutionFinal: '16/5',
          truth: 'Rational(4)*Rational(3, 5) + 1*Rational(4, 5)',
        },
        {
          id: 'yt-D',
          prompt: R`For {{f=x^2+xy+y^2|f equals x squared plus x y plus y squared}}, compute {{D=f_{xx}f_{yy}-f_{xy}^2|D equals f x x f y y minus f x y squared}} at the origin.`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: [R`{{f_{xx}=2|f x x equals 2}}, {{f_{yy}=2|f y y equals 2}}.`, R`{{f_{xy}=1|f x y equals 1}}.`, R`{{2\cdot2-1^2|2 times 2 minus 1 squared}}.`],
          solution: [{ tex: R`D=2\cdot2-1^2=3>0,\ f_{xx}>0`, say: 'D equals 4 minus 1, which is 3, positive, and f x x is positive', why: 'So the origin is a minimum.' }],
          solutionFinal: '3',
          truth: 'diff(x**2 + x*y + y**2, x, 2)*diff(x**2 + x*y + y**2, y, 2) - diff(x**2 + x*y + y**2, x, y)**2',
        },
        {
          id: 'yt-classify',
          prompt: R`Classify the critical point at the origin of {{f=x^2-4xy+y^2|f equals x squared minus 4 x y plus y squared}}.`,
          answer: { kind: 'mc', options: ['Local minimum', 'Local maximum', 'Saddle point', 'The test fails'], correct: 2 },
          hints: [R`{{f_{xx}=2|f x x equals 2}}, {{f_{yy}=2|f y y equals 2}}, {{f_{xy}=-4|f x y equals minus 4}}.`, R`{{D=4-16|D equals 4 minus 16}}.`, 'Negative D means…'],
          solution: [{ tex: R`D=2\cdot2-(-4)^2=-12<0`, say: 'D equals 4 minus 16, which is minus 12, negative', why: 'A saddle: along y = x, f = −2x² falls; along y = −x, f = 6x² rises.' }],
          solutionFinal: '2',
        },
        {
          id: 'yt-lagrange',
          prompt: R`Maximise {{xy|x y}} subject to {{x+y=10|x plus y equals 10}}.`,
          answer: { kind: 'numeric', value: 25, relTol: 1e-9 },
          hints: [R`{{\nabla(xy)=(y,x)|grad of x y equals y, x}}, {{\nabla(x+y)=(1,1)|grad of x plus y equals 1, 1}}.`, R`{{y=\lambda|y equals lambda}} and {{x=\lambda|x equals lambda}}, so {{x=y|x equals y}}.`, R`With {{x+y=10|x plus y equals 10}}: {{x=y=5|x equals y equals 5}}.`],
          solution: [
            { tex: R`(y,x)=\lambda(1,1)\Rightarrow x=y=5`, say: 'y, x equals lambda times 1, 1, so x equals y equals 5', why: 'Lagrange condition plus the constraint.' },
            { tex: R`xy=25`, say: 'x y equals 25', why: 'The maximum value.' },
          ],
          solutionFinal: '25',
          truth: 'maximum(x*(10 - x), x)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-gd',
        title: 'Gradient descent with a stopping rule',
        prompt: 'Write `descend(grad, x0, alpha, tol=1e-8, maxit=10000)` for NumPy vectors. Repeat x ← x − α·grad(x) until `np.linalg.norm(grad(x)) < tol`, returning `(x, k)` where k is the number of steps taken. Raise `RuntimeError` if it has not converged after `maxit` steps or if x stops being finite.',
        starter: 'import numpy as np\n\ndef descend(grad, x0, alpha, tol=1e-8, maxit=10000):\n    x = np.array(x0, dtype=float)\n    for k in range(maxit):\n        x = x + alpha * grad(x)\n    return x, maxit\n',
        solution:
          'import numpy as np\n\ndef descend(grad, x0, alpha, tol=1e-8, maxit=10000):\n    x = np.array(x0, dtype=float)\n    for k in range(maxit + 1):\n        g = grad(x)\n        if np.linalg.norm(g) < tol:\n            return x, k\n        if k == maxit:\n            break\n        x = x - alpha * g\n        if not np.all(np.isfinite(x)):\n            break\n    raise RuntimeError("did not converge")\n',
        tests: [
          'import numpy as np',
          'bowl = lambda p: np.array([2 * p[0], 20 * p[1]])',
          'def test_converges():',
          '    x, k = descend(bowl, [9, 1], 0.05)',
          '    assert np.linalg.norm(x) < 1e-8 and 150 < k < 300, (x, k)',
          'def test_already_there():',
          '    x, k = descend(bowl, [0, 0], 0.05)',
          '    assert k == 0',
          'def test_too_big():',
          '    try:',
          '        descend(bowl, [9, 1], 0.11, maxit=500)',
          '    except RuntimeError:',
          '        return',
          '    assert False, "alpha = 0.11 diverges on this bowl"',
        ].join('\n'),
        hints: ['Minimising means stepping against the gradient: subtract.', 'Check the stopping test before each step, so a start at the minimum returns k = 0.', 'Raise RuntimeError when the loop runs out or x becomes inf or nan.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in one Newton step for minimisation: solve H·s = ∇f, then move.',
      template: 'import numpy as np\n\ndef newton_step(grad, hess, x):\n    s = np.linalg.⟦solve⟧(hess(x), grad(x))\n    return x ⟦op⟧ s\n',
      blanks: [
        { id: 'solve', answers: ['solve'], check: 'exact', width: 6, hint: 'Solve a linear system (don’t invert the matrix).' },
        { id: 'op', answers: ['-'], check: 'exact', width: 2, hint: 'x_new = x − H⁻¹∇f.' },
      ],
      tests: [
        'g = lambda p: np.array([2 * p[0] + p[1], p[0] + 2 * p[1] - 3])',
        'H = lambda p: np.array([[2.0, 1.0], [1.0, 2.0]])',
        'def test_one_step_quadratic():',
        '    x = newton_step(g, H, np.array([5.0, -7.0]))',
        '    assert np.allclose(g(x), 0)',
      ].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Machine learning', title: 'Training', text: 'Networks are trained by stochastic gradient descent and its variants on loss functions with millions of parameters.' },
        { field: 'Chemistry', title: 'Forces from energy', text: 'Atomic forces are −∇V. Minimising V finds stable molecular shapes; saddle points are transition states of reactions.' },
        { field: 'Engineering design', title: 'Adjoint optimisation', text: 'Aircraft wings and turbine blades are shaped by gradient-based optimisation, with gradients from adjoint simulations.' },
        { field: 'Geoscience', title: 'Inverse problems', text: 'Seismic imaging adjusts a model of the Earth’s interior to fit recorded waves by descending the gradient of the misfit.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-dir',
          title: 'Directional derivative',
          difficulty: 'easy',
          prompt: 'Write `directional(g, d)` returning the directional derivative for gradient `g` (a list) in direction `d` (any non-zero list of the same length): normalise d, then take the dot product.',
          starter: 'def directional(g, d):\n    return sum(a * b for a, b in zip(g, d))\n',
          solution: 'import math\n\ndef directional(g, d):\n    n = math.sqrt(sum(b * b for b in d))\n    return sum(a * b for a, b in zip(g, d)) / n\n',
          tests: ['def test_values():', '    assert abs(directional([4, 1], [3, 4]) - 3.2) < 1e-12', '    assert abs(directional([1, 2, 2], [0, 0, 5]) - 2) < 1e-12'].join('\n'),
          hints: ['Length of d: square root of the sum of squares.', 'Dot product: sum of products.', 'Divide the dot product by the length.'],
        },
        {
          id: 'pb-classify',
          title: 'Second-derivative test',
          difficulty: 'easy',
          prompt: 'Write `classify(fxx, fyy, fxy)` returning "min", "max", "saddle" or "unknown" (when D = 0).',
          starter: 'def classify(fxx, fyy, fxy):\n    return "min"\n',
          solution: 'def classify(fxx, fyy, fxy):\n    D = fxx * fyy - fxy ** 2\n    if D < 0:\n        return "saddle"\n    if D == 0:\n        return "unknown"\n    return "min" if fxx > 0 else "max"\n',
          tests: ['def test_cases():', '    assert classify(2, 2, 1) == "min"', '    assert classify(-2, -3, 0) == "max"', '    assert classify(2, 2, -4) == "saddle"', '    assert classify(1, 4, 2) == "unknown"'].join('\n'),
          hints: ['Compute D first.', 'Negative D: saddle. Zero: unknown.', 'Positive D: the sign of fxx decides.'],
        },
        {
          id: 'pb-numgrad',
          title: 'Numerical gradient in n dimensions',
          difficulty: 'medium',
          prompt: 'Write `num_grad(f, x, h=1e-6)` returning a NumPy array of central-difference partial derivatives of f at the point x (a 1D array of any length).',
          starter: 'import numpy as np\n\ndef num_grad(f, x, h=1e-6):\n    return np.zeros_like(x)\n',
          solution: 'import numpy as np\n\ndef num_grad(f, x, h=1e-6):\n    x = np.asarray(x, dtype=float)\n    g = np.empty_like(x)\n    for i in range(len(x)):\n        e = np.zeros_like(x)\n        e[i] = h\n        g[i] = (f(x + e) - f(x - e)) / (2 * h)\n    return g\n',
          tests: ['import numpy as np', 'def test_quadratic():', '    f = lambda p: p[0]**2 * p[1] + 3 * p[2]', '    assert np.allclose(num_grad(f, np.array([1.0, 2.0, 5.0])), [4, 1, 3], atol=1e-6)', 'def test_rosen():', '    f = lambda p: (1 - p[0])**2 + 5 * (p[1] - p[0]**2)**2', '    assert np.allclose(num_grad(f, np.array([1.0, 1.0])), [0, 0], atol=1e-6)'].join('\n'),
          hints: ['Loop over the coordinates.', 'Perturb only coordinate i by ±h using a unit vector e.', 'Divide the difference by 2h.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus III → Partial Derivatives: "Directional Derivatives"; Applications of Partial Derivatives: "Gradient Vector, Tangent Planes and Normal Lines", "Relative Minimums and Maximums", "Absolute Minimums and Maximums", "Lagrange Multipliers"', why: 'Worked examples and practice problems.' },
        { source: 'OpenStax Calculus Volume 3 (also on LibreTexts)', item: 'Chapter 4, sections 4.6 "Directional Derivatives and the Gradient", 4.7 "Maxima/Minima Problems", 4.8 "Lagrange Multipliers"', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'Multivariable calculus → "Gradient and directional derivatives" and "Applications of multivariable derivatives" (optimisation, Lagrange multipliers)', why: 'Interactive practice and visual explanations.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does the gradient tell you, how do you find and classify critical points, and why can gradient descent be slow? Use the words "steepest", "Hessian" and "step size".',
      quiz: [
        { id: 'qz-perp', prompt: R`At a point where {{\nabla f=(3,4)|grad f equals 3, 4}}, what is the directional derivative along {{(-4,3)/5|minus 4, 3, over 5}}?`, answer: { kind: 'numeric', value: 0, absTol: 1e-9 }, explain: 'Perpendicular to the gradient: along the level curve, slope 0.' },
        { id: 'qz-saddle', prompt: 'At a critical point D = f_xx f_yy − f_xy² < 0. It is…', answer: { kind: 'mc', options: ['A minimum', 'A maximum', 'A saddle', 'Undetermined'], correct: 2 }, explain: 'Opposite curvatures in different directions.' },
        { id: 'qz-alpha', prompt: 'For gradient descent on a quadratic with largest curvature 50, the step size must be below…', answer: { kind: 'mc', options: ['0.02', '0.04', '0.5', '2'], correct: 1 }, explain: 'α < 2/λ_max = 2/50 = 0.04.' },
      ],
    },
  ],
};

export default topic;
