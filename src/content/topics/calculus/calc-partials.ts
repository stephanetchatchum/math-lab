/**
 * Calculus 1.8 — Multivariable functions and partial derivatives.
 */
import type { AnimationDef, Item3D, P3, Readout, SandboxDef, Scene, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';

const R = String.raw;

// A smooth hill used throughout.
const hill = (x: number, y: number) => 3 - 0.4 * x * x - 0.2 * y * y + 0.2 * x * y;
const hillX = (x: number, y: number) => -0.8 * x + 0.2 * y;
const hillY = (x: number, y: number) => -0.4 * y + 0.2 * x;
const DOM: [number, number] = [-2, 2];
const ZR: [number, number] = [-0.5, 3.5];

/** Points along the slice through (x0, y0) in the x direction (dir 'x') or y direction. */
function slice(f: (x: number, y: number) => number, dir: 'x' | 'y', x0: number, y0: number, dom: [number, number], dom2 = dom): P3[] {
  return dir === 'x' ? range(dom[0], dom[1], 60).map((x) => [x, y0, f(x, y0)]) : range(dom2[0], dom2[1], 60).map((y) => [x0, y, f(x0, y)]);
}

/** Short tangent segment in direction dir with the given slope. */
function tangent(dir: 'x' | 'y', x0: number, y0: number, z0: number, slope: number, len = 0.7): P3[] {
  return dir === 'x'
    ? [[x0 - len, y0, z0 - len * slope], [x0 + len, y0, z0 + len * slope]]
    : [[x0, y0 - len, z0 - len * slope], [x0, y0 + len, z0 + len * slope]];
}

function s3(alt: string, items: Item3D[], x: [number, number] = DOM, y: [number, number] = DOM, z: [number, number] = ZR, extra: Partial<Scene> = {}): Scene {
  return { ...scene(x, y, [], alt, extra), view3d: { z, items } };
}

// ------------------------------------------------------------------ animations

function sliceAnim(): AnimationDef {
  const cases: ['x' | 'y', number, number][] = [
    ['x', 1, -1.2],
    ['x', 1, 0],
    ['x', 1, 1.2],
    ['y', -1, 1],
    ['y', 0, 1],
    ['y', 1.2, 1],
  ];
  return anim(
    'slices',
    'Slice the surface, then take an ordinary derivative',
    cases.map(([dir, x0, y0]) => {
      const z0 = hill(x0, y0);
      const m = dir === 'x' ? hillX(x0, y0) : hillY(x0, y0);
      return frame(
        s3(`Hill surface sliced along ${dir === 'x' ? `y equals ${y0}` : `x equals ${x0}`}, with the tangent at (${x0}, ${y0}).`, [
          { kind: 'surface', f: hill, role: 'q-f', opacity: 0.45 },
          { kind: 'curve', points: slice(hill, dir, x0, y0, DOM), role: dir === 'x' ? 'q-x' : 'q-t', width: 3.5 },
          { kind: 'curve', points: tangent(dir, x0, y0, z0, m), role: 'q-slope', width: 4 },
          { kind: 'point', at: [x0, y0, z0], role: 'active', r: 6 },
        ]),
        dir === 'x'
          ? `Hold y at ${y0} and walk in the x direction. The slice is an ordinary curve; its slope at x equals ${x0} is ${fmt(m, 3)}. That is the partial derivative with respect to x.`
          : `Now hold x at ${x0} and walk in the y direction. The slope of this slice at y equals ${y0} is ${fmt(m, 3)}: the partial derivative with respect to y.`,
        dir === 'x'
          ? { tex: R`\frac{\partial f}{\partial x}(${x0},${y0})=${fmt(m, 3)}`, say: `partial f partial x at ${x0}, ${y0} equals ${fmt(m, 3)}` }
          : { tex: R`\frac{\partial f}{\partial y}(${x0},${y0})=${fmt(m, 3)}`, say: `partial f partial y at ${x0}, ${y0} equals ${fmt(m, 3)}` },
      );
    }),
  );
}

function contourAnim(): AnimationDef {
  const levels = [2.8, 2.4, 2, 1.6, 1.2, 0.8, 0.4];
  const fr = [1, 3, 7].map((k) =>
    frame(
      scene(DOM, DOM, [{ kind: 'contour', f: hill, levels: levels.slice(0, k), role: 'q-f', width: 2 }, { kind: 'point', at: [0, 0], role: 'muted', r: 4 }], `Contour map of the hill with ${k} level curves.`, { size: [440, 440], xLabel: 'x', yLabel: 'y' }),
      k === 1
        ? 'Seen from above, mark every point at height 2.8: an oval near the top. That is a level curve.'
        : k === 3
          ? 'Add the curves at heights 2.4 and 2. They nest outward as the hill drops.'
          : 'With seven levels, equally spaced in height, this is a contour map. Where curves crowd together the hill is steep; where they spread out it is gentle.',
    ),
  );
  fr.push(
    frame(
      s3('The hill with its level curves drawn on the surface and projected onto the floor.', [
        { kind: 'surface', f: hill, role: 'q-f', opacity: 0.35 },
        { kind: 'contours', f: hill, levels, role: 'q-f', onSurface: true },
        { kind: 'contours', f: hill, levels, role: 'muted' },
      ]),
      'The same curves on the surface itself: each is a horizontal slice of the hill, dropped onto the floor to make the map. Drag to rotate.',
    ),
  );
  return anim('contours', 'From surface to contour map', fr);
}

function planeAnim(): AnimationDef {
  const pts: [number, number][] = [[-1, 1], [0, 0], [1, -0.5], [1.5, 1.5]];
  return anim(
    'tangent-plane',
    'The tangent plane',
    pts.map(([a, b]) => {
      const c = hill(a, b), p = hillX(a, b), q = hillY(a, b);
      const L = (x: number, y: number): P3 => [x, y, c + p * (x - a) + q * (y - b)];
      const d = 0.7;
      return frame(
        s3(`The hill with its tangent plane at (${a}, ${b}).`, [
          { kind: 'surface', f: hill, role: 'q-f', opacity: 0.5 },
          { kind: 'quad', corners: [L(a - d, b - d), L(a + d, b - d), L(a + d, b + d), L(a - d, b + d)], role: 'result', opacity: 0.55 },
          { kind: 'point', at: [a, b, c], role: 'active', r: 6 },
        ]),
        `At (${a}, ${b}) the partial slopes are ${fmt(p, 3)} in x and ${fmt(q, 3)} in y. Those two slopes fix a plane that just touches the surface: the tangent plane, the best flat approximation there.`,
        { tex: R`z\approx${fmt(c, 4)}${p >= 0 ? '+' : ''}${fmt(p, 3)}(x${a > 0 ? '-' + a : a < 0 ? '+' + -a : ''})${q >= 0 ? '+' : ''}${fmt(q, 3)}(y${b > 0 ? '-' + b : b < 0 ? '+' + -b : ''})`, say: `z is about ${fmt(c, 4)} plus ${fmt(p, 3)} times the change in x, plus ${fmt(q, 3)} times the change in y` },
      );
    }),
  );
}

function predictReveal(): AnimationDef {
  const f = (x: number, y: number) => x * x * y;
  const X: [number, number] = [0, 2];
  const Y: [number, number] = [0, 3];
  const Z: [number, number] = [0, 12];
  const base: Item3D[] = [{ kind: 'surface', f, role: 'q-f', opacity: 0.45 }, { kind: 'point', at: [1, 2, 2], role: 'active', r: 6 }];
  const xs: Item3D[] = [{ kind: 'curve', points: slice(f, 'x', 1, 2, X), role: 'q-x', width: 3.5 }, { kind: 'curve', points: tangent('x', 1, 2, 2, 4, 0.5), role: 'q-slope', width: 4 }];
  const ys: Item3D[] = [{ kind: 'curve', points: slice(f, 'y', 1, 2, X, Y), role: 'q-t', width: 3.5 }, { kind: 'curve', points: tangent('y', 1, 2, 2, 1, 0.8), role: 'q-slope', width: 4 }];
  return anim(
    'which-steeper',
    'Two directions, two slopes',
    [
      frame(s3('Surface z equals x squared y with the point (1, 2, 2).', base, X, Y, Z), 'The surface z equals x squared y, and the point above (1, 2).'),
      frame(s3('Slice in the x direction through (1, 2).', [...base, ...xs], X, Y, Z), 'Walking in x with y fixed at 2, the slice is 2 x squared. Its slope at x equals 1 is 4.', { tex: R`f_x=2xy=4`, say: 'f x equals 2 x y, which is 4' }),
      frame(s3('Slice in the y direction through (1, 2).', [...base, ...ys], X, Y, Z), 'Walking in y with x fixed at 1, the slice is just y: a straight line with slope 1.', { tex: R`f_y=x^2=1`, say: 'f y equals x squared, which is 1' }),
      frame(s3('Both slices through (1, 2).', [...base, ...xs, ...ys], X, Y, Z), 'So the surface is four times as steep in the x direction as in the y direction at this point.'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const SURF: Record<string, { label: string; f: (x: number, y: number) => number; fx: (x: number, y: number) => number; fy: (x: number, y: number) => number; d: [number, number]; z: [number, number] }> = {
  hill: { label: 'hill 3 − 0.4x² − 0.2y² + 0.2xy', f: hill, fx: hillX, fy: hillY, d: DOM, z: ZR },
  saddle: { label: 'saddle x² − y²', f: (x, y) => x * x - y * y, fx: (x) => 2 * x, fy: (_x, y) => -2 * y, d: DOM, z: [-4.2, 4.2] },
  wave: { label: 'sin x · cos y', f: (x, y) => Math.sin(x) * Math.cos(y), fx: (x, y) => Math.cos(x) * Math.cos(y), fy: (x, y) => -Math.sin(x) * Math.sin(y), d: [-3, 3], z: [-1.6, 1.6] },
  x2y: { label: 'x²y', f: (x, y) => x * x * y, fx: (x, y) => 2 * x * y, fy: (x) => x * x, d: DOM, z: [-8.5, 8.5] },
};

const sliceLab: SandboxDef = {
  id: 'slice-lab',
  title: 'Partial-derivative explorer',
  intro: R`Pick a surface and a point {{(x_0,y_0)|x 0, y 0}}. The coloured curves are the slices through it; the short lines are their tangents, with slopes {{f_x|f x}} and {{f_y|f y}}. Drag the picture to rotate it.`,
  choices: [
    { id: 'f', label: 'Surface', init: 'hill', options: Object.entries(SURF).map(([value, d]) => ({ value, label: d.label })) },
    { id: 'show', label: 'Show', init: 'slices', options: [{ value: 'slices', label: 'Slices and tangents' }, { value: 'plane', label: 'Tangent plane' }] },
  ],
  sliders: [
    { id: 'x', label: 'x₀ (fraction of range)', min: -1, max: 1, step: 0.02, init: 0.5, role: 'q-x' },
    { id: 'y', label: 'y₀ (fraction of range)', min: -1, max: 1, step: 0.02, init: -0.3, role: 'q-t' },
  ],
  render: (s) => {
    const d = SURF[s.choices.f];
    const half = (d.d[1] - d.d[0]) / 2;
    const x0 = s.values.x * half, y0 = s.values.y * half;
    const z0 = d.f(x0, y0), p = d.fx(x0, y0), q = d.fy(x0, y0);
    const items: Item3D[] = [{ kind: 'surface', f: d.f, role: 'q-f', opacity: 0.5 }];
    if (s.choices.show === 'plane') {
      const L = (x: number, y: number): P3 => [x, y, z0 + p * (x - x0) + q * (y - y0)];
      const e = half * 0.35;
      items.push({ kind: 'quad', corners: [L(x0 - e, y0 - e), L(x0 + e, y0 - e), L(x0 + e, y0 + e), L(x0 - e, y0 + e)], role: 'result', opacity: 0.55 });
    } else {
      items.push(
        { kind: 'curve', points: slice(d.f, 'x', x0, y0, d.d), role: 'q-x', width: 3 },
        { kind: 'curve', points: slice(d.f, 'y', x0, y0, d.d), role: 'q-t', width: 3 },
        { kind: 'curve', points: tangent('x', x0, y0, z0, p, half * 0.3), role: 'q-slope', width: 4 },
        { kind: 'curve', points: tangent('y', x0, y0, z0, q, half * 0.3), role: 'q-slope', width: 4 },
      );
    }
    items.push({ kind: 'point', at: [x0, y0, z0], role: 'active', r: 6 });
    const readouts: Readout[] = [
      { label: '(x₀, y₀)', value: `(${fmt(x0, 3)}, ${fmt(y0, 3)})`, role: 'active' },
      { label: 'f(x₀, y₀)', value: fmt(z0, 4), role: 'q-f' },
      { label: '∂f/∂x', value: fmt(p, 4), role: 'q-x' },
      { label: '∂f/∂y', value: fmt(q, 4), role: 'q-t' },
    ];
    return { scene: s3(`${d.label} with the point (${fmt(x0, 3)}, ${fmt(y0, 3)}).`, items, d.d, d.d, d.z), readouts };
  },
  tryThis: [
    'On the saddle, put the point at the origin. Both partials are 0, yet it is neither a peak nor a pit.',
    'On sin x · cos y, find a point where ∂f/∂x is 0 but ∂f/∂y is not. What does the x slice look like there?',
    'Switch to the tangent plane and move the point. Does the plane always touch without cutting? (Try the saddle.)',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = s3('A smooth hill with a walker standing on its side.', [
  { kind: 'surface', f: hill, role: 'q-f', opacity: 0.55 },
  { kind: 'point', at: [1.2, -0.8, hill(1.2, -0.8)], role: 'active', r: 7, label: 'you' },
  { kind: 'arrow', from: [1.2, -0.8, hill(1.2, -0.8)], to: [1.9, -0.8, hill(1.2, -0.8) + 0.7 * hillX(1.2, -0.8)], role: 'q-x', label: 'east' },
  { kind: 'arrow', from: [1.2, -0.8, hill(1.2, -0.8)], to: [1.2, -0.1, hill(1.2, -0.8) + 0.7 * hillY(1.2, -0.8)], role: 'q-t', label: 'north' },
]);

const topic: Topic = {
  id: 'calc-partials',
  course: 'calculus',
  number: '1.8',
  title: 'Multivariable functions and partial derivatives',
  blurb: 'Surfaces, slices and partial rates.',
  icon: '⧉',
  prereqs: ['calc-rules'],
  glossary: [
    { id: 'multivariable-function', term: 'Function of several variables', def: 'A rule giving one output for several inputs, like {{f(x,y)|f of x and y}}: temperature at each point of a plate, or cost as a function of many design choices.' },
    { id: 'surface-graph', term: 'Graph of f(x, y)', def: 'The surface {{z=f(x,y)|z equals f of x and y}} in 3D: a height above each point of the plane.' },
    { id: 'level-curve', term: 'Level curve', def: 'The set of points where {{f(x,y)=c|f of x and y equals c}}: a horizontal slice of the graph. In 3D the analogue is a level surface.' },
    { id: 'contour-map', term: 'Contour map', def: 'A plot of level curves at equally spaced heights. Close curves mean steep; far apart means gentle.' },
    { id: 'partial-derivative', term: 'Partial derivative', def: 'The rate of change of f when one input changes and the others are held fixed: {{\\frac{\\partial f}{\\partial x}|partial f partial x}}, also written {{f_x|f x}}.' },
    { id: 'mixed-partial', term: 'Mixed partial derivative', def: 'A second derivative taken in two different variables, like {{f_{xy}|f x y}}. For smooth f the order does not matter (Clairaut’s theorem).' },
    { id: 'tangent-plane', term: 'Tangent plane', def: 'The plane {{z=f(a,b)+f_x(a,b)(x-a)+f_y(a,b)(y-b)|z equals f of a b plus f x times x minus a plus f y times y minus b}}: the best flat approximation to a surface near (a, b).' },
  ],
  formulas: [
    { name: 'Partial derivative', tex: R`\frac{\partial f}{\partial x}(a,b)=\lim_{h\to0}\frac{f(a+h,b)-f(a,b)}{h}`, say: 'partial f partial x at a b equals the limit as h goes to 0 of f of a plus h, b, minus f of a b, over h' },
    { name: 'Clairaut', tex: R`f_{xy}=f_{yx}\quad(\text{continuous second partials})`, say: 'f x y equals f y x when the second partials are continuous' },
    { name: 'Tangent plane', tex: R`z=f(a,b)+f_x(a,b)(x-a)+f_y(a,b)(y-b)`, say: 'z equals f of a b plus f x times x minus a plus f y times y minus b' },
    { name: 'Linear approximation', tex: R`\Delta f\approx f_x\,\Delta x+f_y\,\Delta y`, say: 'delta f is about f x delta x plus f y delta y' },
    { name: 'Chain rule (path)', tex: R`\frac{d}{dt}f(x(t),y(t))=f_x\,x'(t)+f_y\,y'(t)`, say: 'the derivative of f along a path equals f x times x prime plus f y times y prime' },
    { name: 'Central difference', tex: R`f_x\approx\frac{f(x+h,y)-f(x-h,y)}{2h}`, say: 'f x is about f of x plus h, y minus f of x minus h, y, over 2 h' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'You are standing on the side of a hill. How steep is it where you stand?',
      scene: hookScene,
      teaser: R`It depends which way you face. Here, facing east the ground falls away; facing north it rises a little. A function of two variables has a rate of change in every direction. The two simplest are along the axes: the [[partial-derivative|partial derivatives]] {{\frac{\partial f}{\partial x}|partial f partial x}} and {{\frac{\partial f}{\partial y}|partial f partial y}}. Drag the hill to look at it from any side.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: surfaces and slices',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Almost nothing in science depends on just one variable. Temperature depends on position and time; drag depends on speed, shape and air density; a neural network’s error depends on millions of weights.' },
            { type: 'p', text: 'This topic extends derivatives (1.2–1.3) to several inputs. It leads to the gradient and optimisation (1.9), multiple integrals (1.10), vector calculus (1.11) and every partial differential equation (5.6–5.9).' },
            { type: 'note', kind: 'compsci', text: 'A simulation of heat in a 2D plate stores temperature on a grid of (x, y) points. Partial derivatives become differences between neighbouring grid values.' },
          ],
        },
        {
          id: 'functions',
          title: 'Functions of two variables',
          blocks: [
            { type: 'p', text: R`A [[multivariable-function|function of two variables]] {{f(x,y)|f of x and y}} assigns a number to each point of a region of the plane. Its [[surface-graph|graph]] {{z=f(x,y)|z equals f of x y}} is a surface: picture height above a map.` },
            { type: 'p', text: R`Example: {{f(x,y)=x^2-y^2|f equals x squared minus y squared}} is a saddle, rising along the x-axis and falling along the y-axis. Example: {{T(x,y)=e^{-(x^2+y^2)}|T equals e to the minus x squared plus y squared}} is a bump of heat centred at the origin.` },
          ],
        },
        {
          id: 'levels',
          title: 'Level curves and contour maps',
          blocks: [
            { type: 'p', text: R`Surfaces are hard to draw; maps are easy. A [[level-curve|level curve]] is where {{f(x,y)=c|f equals c}}: everything at the same height. Drawing several at equal spacing gives a [[contour-map|contour map]], like a hiking map or a weather map of pressure.` },
            { type: 'p', text: R`For {{x^2+y^2|x squared plus y squared}} the level curves are circles. For {{x^2-y^2|x squared minus y squared}} they are hyperbolas, with the two lines {{y=\pm x|y equals plus or minus x}} at level 0. Crowded contours mean a steep surface.` },
          ],
        },
        {
          id: 'partial',
          title: 'Partial derivatives',
          blocks: [
            { type: 'p', text: R`Hold {{y|y}} fixed at {{b|b}}. Then {{f(x,b)|f of x, b}} is an ordinary function of {{x|x}}: a slice of the surface. Its slope is the partial derivative with respect to {{x|x}}:` },
            { type: 'eq', eq: { tex: R`\frac{\partial f}{\partial x}(a,b)=\lim_{h\to0}\frac{f(a+h,b)-f(a,b)}{h}`, say: 'partial f partial x at a b equals the limit of f of a plus h, b, minus f of a b, over h', label: 'definition' } },
            { type: 'p', text: R`Likewise {{\frac{\partial f}{\partial y}|partial f partial y}} holds {{x|x}} fixed. The curly {{\partial|partial}} warns that other variables exist and are being held constant. Short forms: {{f_x|f x}}, {{f_y|f y}}.` },
          ],
        },
        {
          id: 'compute',
          title: 'Computing them',
          blocks: [
            { type: 'p', text: R`Differentiate as usual, treating the other variables as constants. For {{f=x^2y+\sin y|f equals x squared y plus sine y}}: {{f_x=2xy|f x equals 2 x y}} (the {{\sin y|sine y}} is a constant, so it vanishes) and {{f_y=x^2+\cos y|f y equals x squared plus cos y}}.` },
            { type: 'note', kind: 'pitfall', text: R`A term like {{x^2y|x squared y}} is not a product rule in {{x|x}}: {{y|y}} is just a constant factor. The product rule is only needed when both factors contain the variable you differentiate by.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations, in 3D: drag any of them to rotate. Slices and their slopes, a contour map built from level curves, and the tangent plane.', anims: [sliceAnim(), contourAnim(), planeAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-fx', prompt: R`For {{f=3x^2y|f equals 3 x squared y}}, what is {{f_x|f x}}? Type it in terms of {{x|x}} and {{y|y}}.`, answer: { kind: 'expr', expr: '6*x*y', vars: ['x', 'y'] }, explain: R`Treat {{y|y}} as a constant: {{3y\cdot2x=6xy|3 y times 2 x equals 6 x y}}.` },
        { id: 'rc-level', prompt: R`The level curves of {{x^2+y^2|x squared plus y squared}} are…`, answer: { kind: 'mc', options: ['Lines through the origin', 'Circles centred at the origin', 'Parabolas', 'Hyperbolas'], correct: 1 }, explain: R`{{x^2+y^2=c|x squared plus y squared equals c}} is a circle of radius {{\sqrt c|root c}}.` },
        { id: 'rc-steep', prompt: 'On a contour map, where is the surface steepest?', answer: { kind: 'mc', options: ['Where the contours are far apart', 'Where the contours are close together', 'On the highest contour', 'At the centre'], correct: 1 }, explain: 'Close contours mean the height changes a lot over a short distance.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: second partials, planes and paths',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'second',
          title: 'Higher-order partials',
          blocks: [
            { type: 'p', text: R`Differentiate again: {{f_{xx}|f x x}}, {{f_{yy}|f y y}} measure the curvature of the slices, and the [[mixed-partial|mixed partials]] {{f_{xy}=(f_x)_y|f x y, which is f x differentiated by y}} measure how the x-slope changes as you move in y.` },
            { type: 'p', text: R`**Clairaut’s theorem:** if the second partials are continuous, {{f_{xy}=f_{yx}|f x y equals f y x}}. For {{f=x^2y^3|f equals x squared y cubed}}: {{f_x=2xy^3|f x equals 2 x y cubed}}, {{f_{xy}=6xy^2|f x y equals 6 x y squared}}; and {{f_y=3x^2y^2|f y equals 3 x squared y squared}}, {{f_{yx}=6xy^2|f y x equals 6 x y squared}}.` },
          ],
        },
        {
          id: 'plane',
          title: 'The tangent plane and linear approximation',
          blocks: [
            { type: 'p', text: R`The two slice tangents at {{(a,b)|a, b}} span a plane: the [[tangent-plane|tangent plane]]. Near {{(a,b)|a, b}} it approximates the surface, just as the tangent line approximated a curve.` },
            { type: 'eq', eq: { tex: R`f(x,y)\approx f(a,b)+f_x(a,b)(x-a)+f_y(a,b)(y-b)`, say: 'f of x y is about f of a b plus f x times x minus a plus f y times y minus b', label: 'linear approximation' } },
            { type: 'p', text: R`In changes: {{\Delta f\approx f_x\Delta x+f_y\Delta y|delta f is about f x delta x plus f y delta y}}. Each input contributes its own partial rate times its own change. This is how uncertainties in several measurements combine.` },
          ],
        },
        {
          id: 'chain',
          title: 'The chain rule along a path',
          blocks: [
            { type: 'p', text: R`If you walk along a path {{(x(t),y(t))|x of t, y of t}}, the height you experience changes at the rate` },
            { type: 'eq', eq: { tex: R`\frac{d}{dt}f(x(t),y(t))=\frac{\partial f}{\partial x}\frac{dx}{dt}+\frac{\partial f}{\partial y}\frac{dy}{dt}`, say: 'the derivative of f along the path equals partial f partial x times d x d t plus partial f partial y times d y d t', label: 'chain rule' } },
            { type: 'p', text: 'It is the linear approximation divided by Δt. In a simulation, this is how a quantity sampled by a moving particle changes as the particle moves through a field.' },
          ],
        },
        {
          id: 'smooth',
          title: 'A warning about smoothness',
          blocks: [
            { type: 'p', text: R`Having both partials at a point does not guarantee a tangent plane. {{f=\frac{xy}{x^2+y^2}|f equals x y over x squared plus y squared}} (with {{f(0,0)=0|f of the origin equals 0}}) has {{f_x=f_y=0|both partials zero}} at the origin, yet along the line {{y=x|y equals x}} it equals {{\frac12|one half}} everywhere: it isn’t even continuous there.` },
            { type: 'p', text: 'The safe condition: if the partials exist and are continuous near a point, the tangent plane approximation works there. Smooth physical models satisfy this.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: sliceLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`On the surface {{z=x^2y|z equals x squared y}}, at the point above {{(1,2)|1, 2}}, is it steeper walking in the x direction or in the y direction?`,
      answer: { kind: 'mc', options: ['The x direction', 'The y direction', 'Equally steep', 'It is flat in both'], correct: 0 },
      reveal: predictReveal(),
      explain: R`{{f_x=2xy=4|f x equals 2 x y, which is 4}} and {{f_y=x^2=1|f y equals x squared, which is 1}}. The x-slope is four times larger. In 1.9 you will see the steepest direction of all is neither axis, but the gradient direction.`,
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
          title: 'Partial derivatives on a computer',
          blocks: [
            { type: 'p', text: R`Finite differences work one variable at a time: {{f_x\approx\frac{f(x+h,y)-f(x-h,y)}{2h}|f x is about f of x plus h minus f of x minus h, over 2 h}}. With {{n|n}} variables, central differences cost {{2n|2 n}} evaluations of {{f|f}}: expensive when {{f|f}} is a whole simulation.` },
            { type: 'p', text: 'On a grid (temperatures stored at points of a mesh), the partial derivative at an interior point uses its neighbours along that axis. np.gradient does exactly this, with one-sided differences at the edges.' },
            { type: 'note', kind: 'compsci', text: 'Automatic differentiation (seen in 1.3) gives all partials of a scalar function at a cost of a few function evaluations, however many inputs there are. That is why it powers machine learning.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport sympy as sp\n\nx, y = sp.symbols('x y')\nf = x**2 * y + sp.sin(x * y)\nprint(sp.diff(f, x), '|', sp.diff(f, y))   # 2*x*y + y*cos(x*y) | x**2 + x*cos(x*y)\nprint(sp.diff(f, x, y) == sp.diff(f, y, x))  # True (Clairaut)\n\nxs = np.linspace(-2, 2, 401)\nX, Y = np.meshgrid(xs, xs, indexing='ij')\nF = X**2 * Y\nFx, Fy = np.gradient(F, xs, xs)\ni, j = 300, 350                       # the grid point (1, 1.5)\nprint(Fx[i, j], Fy[i, j])             # about 3.0 and 1.0", say: 'sympy diff gives both partials and confirms the mixed partials agree. numpy meshgrid builds the grid, and gradient returns the partial derivatives at every grid point: about 3 and 1 at the point 1, 1.5.' },
            { type: 'note', kind: 'python', text: "Use `indexing='ij'` so that the first array index goes with x and the second with y; the default 'xy' swaps them, a common source of bugs." },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Differentiating the "constant" variable anyway (writing f_x of x²y as 2xy + x²).',
                'Using the product rule on a factor that doesn’t contain the variable.',
                'Mixing up meshgrid index orders, so f_x and f_y come out swapped.',
                'Assuming existing partials mean the function is smooth there.',
                'Reading a contour map’s spacing as height rather than steepness.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'The heat equation, wave equation and Navier–Stokes equations are written in partial derivatives. Solving them numerically starts by replacing each partial with a difference on a grid.' },
            { type: 'p', text: 'Sensitivity analysis asks how a model’s output depends on each parameter: the partial derivatives tell you which inputs matter most and which can be measured roughly.' },
            { type: 'p', text: 'Contour plots are the standard way to view 2D fields: pressure, potential energy surfaces in chemistry, loss landscapes in machine learning.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A function of two variables is a surface; level curves give a contour map.',
                'A partial derivative is the slope of a slice: differentiate in one variable, holding the others fixed.',
                R`Mixed partials agree for smooth functions: {{f_{xy}=f_{yx}|f x y equals f y x}}.`,
                R`Tangent plane: {{\Delta f\approx f_x\Delta x+f_y\Delta y|delta f is about f x delta x plus f y delta y}}.`,
                'Numerically: one difference per variable, or automatic differentiation for many variables.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`For {{f(x,y)=x^2y+\sin(xy)|f equals x squared y plus sine of x y}}, find both partial derivatives at {{(1,0)|1, 0}}.`,
      lines: [
        { tex: R`f_x=2xy+y\cos(xy)`, say: 'f x equals 2 x y plus y cos of x y', why: 'y is constant: chain rule on sin(xy) gives the inner derivative y.' },
        { tex: R`f_y=x^2+x\cos(xy)`, say: 'f y equals x squared plus x cos of x y', why: 'x is constant now; the inner derivative is x.' },
        { tex: R`f_x(1,0)=0+0=0`, say: 'f x at 1, 0 equals 0', why: 'Substituted.' },
        { tex: R`f_y(1,0)=1+1\cdot\cos0=2`, say: 'f y at 1, 0 equals 1 plus 1 times cos 0, which is 2', why: 'Substituted.' },
      ],
      takeaway: 'Differentiate symbolically first, holding the other variable fixed, then substitute the point. Here the surface is level in x but rises with slope 2 in y.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-fx',
          prompt: R`Find {{\frac{\partial}{\partial x}\left(x^3y^2\right)|partial by partial x of x cubed y squared}}.`,
          answer: { kind: 'expr', expr: '3*x^2*y^2', vars: ['x', 'y'] },
          hints: ['Treat y² as a constant factor.', R`The derivative of {{x^3|x cubed}} is {{3x^2|3 x squared}}.`, R`Multiply by {{y^2|y squared}}.`],
          solution: [{ tex: R`3x^2\cdot y^2`, say: '3 x squared times y squared', why: 'Power rule in x; y² is a constant.' }],
          solutionFinal: '3*x**2*y**2',
          truth: 'diff(x**3*y**2, x)',
        },
        {
          id: 'yt-fy',
          prompt: R`For {{f=e^{xy}|f equals e to the x y}}, find {{f_y(1,0)|f y at 1, 0}}.`,
          answer: { kind: 'numeric', value: 1, relTol: 1e-9 },
          hints: ['Chain rule in y; x is a constant.', R`{{f_y=x\,e^{xy}|f y equals x e to the x y}}.`, R`At {{(1,0)|1, 0}}: {{1\cdot e^0|1 times e to the 0}}.`],
          solution: [{ tex: R`f_y=xe^{xy}\Rightarrow f_y(1,0)=1\cdot e^0=1`, say: 'f y equals x e to the x y, so at 1, 0 it is 1', why: 'Inner derivative of xy with respect to y is x.' }],
          solutionFinal: '1',
          truth: 'diff(exp(x*y), y).subs(x, 1).subs(y, 0)',
        },
        {
          id: 'yt-mixed',
          prompt: R`Find the mixed partial {{f_{xy}|f x y}} of {{f=x^2y^3|f equals x squared y cubed}}.`,
          answer: { kind: 'expr', expr: '6*x*y^2', vars: ['x', 'y'] },
          hints: [R`First {{f_x=2xy^3|f x equals 2 x y cubed}}.`, R`Now differentiate that with respect to {{y|y}}.`, R`{{2x\cdot3y^2|2 x times 3 y squared}}.`],
          solution: [
            { tex: R`f_x=2xy^3`, say: 'f x equals 2 x y cubed', why: 'Differentiate in x.' },
            { tex: R`f_{xy}=6xy^2`, say: 'f x y equals 6 x y squared', why: 'Then in y. Doing y first gives the same (Clairaut).' },
          ],
          solutionFinal: '6*x*y**2',
          truth: 'diff(x**2*y**3, x, y)',
        },
        {
          id: 'yt-plane',
          prompt: R`Use the tangent plane of {{f=\sqrt{x^2+y^2}|f equals root of x squared plus y squared}} at {{(3,4)|3, 4}} to estimate {{f(3.1,\,3.9)|f of 3.1, 3.9}}.`,
          answer: { kind: 'numeric', value: 4.98, relTol: 1e-6 },
          hints: [R`{{f(3,4)=5|f of 3, 4 equals 5}}; {{f_x=x/f|f x equals x over f}}, {{f_y=y/f|f y equals y over f}}.`, R`At {{(3,4)|3, 4}}: {{f_x=0.6|f x equals 0.6}}, {{f_y=0.8|f y equals 0.8}}.`, R`{{\Delta x=0.1|delta x 0.1}}, {{\Delta y=-0.1|delta y minus 0.1}}.`],
          solution: [
            { tex: R`f\approx5+0.6(0.1)+0.8(-0.1)`, say: 'f is about 5 plus 0.6 times 0.1 plus 0.8 times minus 0.1', why: 'Tangent plane at (3, 4).' },
            { tex: R`=5+0.06-0.08=4.98`, say: 'equals 4.98', why: 'True value: √24.82 ≈ 4.98197.' },
          ],
          solutionFinal: '4.98',
          truth: '5 + diff(sqrt(x**2 + y**2), x).subs(x, 3).subs(y, 4) / 10 - diff(sqrt(x**2 + y**2), y).subs(x, 3).subs(y, 4) / 10',
        },
        {
          id: 'yt-contour',
          prompt: R`What are the level curves of {{f=x-2y|f equals x minus 2 y}}?`,
          answer: { kind: 'mc', options: ['Parallel straight lines', 'Circles', 'Lines through the origin only', 'Parabolas'], correct: 0 },
          hints: [R`Set {{x-2y=c|x minus 2 y equals c}}.`, R`Solve for {{y|y}}.`, R`{{y=\frac{x-c}{2}|y equals x minus c over 2}}: same slope for every c.`],
          solution: [{ tex: R`y=\tfrac12x-\tfrac c2`, say: 'y equals one half x minus c over 2', why: 'Every level curve has slope 1/2: parallel lines, evenly spaced. The surface is a tilted plane.' }],
          solutionFinal: '0',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-partials',
        title: 'Partial derivatives by central differences',
        prompt: 'Write `partials(f, x, y, h=1e-5)` returning the pair `(fx, fy)` using central differences, where `f` takes two floats.',
        starter: 'def partials(f, x, y, h=1e-5):\n    fx = (f(x + h, y) - f(x, y)) / h\n    return fx, fx\n',
        solution: 'def partials(f, x, y, h=1e-5):\n    fx = (f(x + h, y) - f(x - h, y)) / (2 * h)\n    fy = (f(x, y + h) - f(x, y - h)) / (2 * h)\n    return fx, fy\n',
        tests: [
          'import math',
          'def test_x2y():',
          '    fx, fy = partials(lambda x, y: x * x * y, 1.0, 2.0)',
          '    assert abs(fx - 4) < 1e-8 and abs(fy - 1) < 1e-8, (fx, fy)',
          'def test_trig():',
          '    fx, fy = partials(lambda x, y: x * x * y + math.sin(x * y), 1.0, 0.0)',
          '    assert abs(fx) < 1e-8 and abs(fy - 2) < 1e-8, (fx, fy)',
        ].join('\n'),
        hints: ['Step x only for fx, y only for fy.', 'Central: (f(x + h) − f(x − h)) / 2h.', 'Return a tuple (fx, fy).'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: sample f(x, y) = x²y on a grid and take its partial derivatives with NumPy.',
      template: "import numpy as np\nxs = np.linspace(-2, 2, 401)\nX, Y = np.⟦mesh⟧(xs, xs, indexing='ij')\nF = X**2 * Y\nFx, Fy = np.⟦grad⟧(F, xs, xs)\n",
      blanks: [
        { id: 'mesh', answers: ['meshgrid'], check: 'exact', width: 9, hint: 'Builds 2D coordinate arrays from two 1D arrays.' },
        { id: 'grad', answers: ['gradient'], check: 'exact', width: 9, hint: 'Finite-difference derivatives along every axis.' },
      ],
      tests: ['def test_point():', '    i, j = 300, 350', '    assert abs(X[i, j] - 1) < 1e-12 and abs(Y[i, j] - 1.5) < 1e-12', '    assert abs(Fx[i, j] - 3) < 1e-3 and abs(Fy[i, j] - 1) < 1e-3'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Heat and diffusion', title: 'Partial differential equations', text: 'The heat equation u_t = α(u_xx + u_yy) relates partial derivatives in time and space; solvers replace each one by grid differences.' },
        { field: 'Thermodynamics', title: 'Holding the right thing fixed', text: 'Quantities like (∂P/∂T) at constant volume are partial derivatives; which variable is held fixed changes the answer.' },
        { field: 'Uncertainty', title: 'Error propagation', text: 'Δf ≈ f_x Δx + f_y Δy combines measurement errors in several inputs into the error of a computed result.' },
        { field: 'Machine learning', title: 'Loss landscapes', text: 'A model’s loss is a function of all its weights; each partial derivative says how the loss responds to one weight.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-slice',
          title: 'Take a slice',
          difficulty: 'easy',
          prompt: 'Write `slice_x(f, y0)` returning the one-variable function g(x) = f(x, y0).',
          starter: 'def slice_x(f, y0):\n    return f\n',
          solution: 'def slice_x(f, y0):\n    return lambda x: f(x, y0)\n',
          tests: ['def test_slice():', '    g = slice_x(lambda x, y: x * x * y, 2.0)', '    assert g(3.0) == 18.0 and g(-1.0) == 2.0'].join('\n'),
          hints: ['Return a new function of one argument.', 'Inside it, call f with y fixed.', 'lambda x: f(x, y0)'],
        },
        {
          id: 'pb-plane',
          title: 'Tangent-plane estimate',
          difficulty: 'easy',
          prompt: 'Write `plane_estimate(f0, fx, fy, dx, dy)` returning the linear approximation f0 + fx·dx + fy·dy.',
          starter: 'def plane_estimate(f0, fx, fy, dx, dy):\n    return f0\n',
          solution: 'def plane_estimate(f0, fx, fy, dx, dy):\n    return f0 + fx * dx + fy * dy\n',
          tests: ['def test_value():', '    assert abs(plane_estimate(5, 0.6, 0.8, 0.1, -0.1) - 4.98) < 1e-12'].join('\n'),
          hints: ['Each input contributes its partial times its change.', 'Add both contributions to f0.', 'return f0 + fx * dx + fy * dy'],
        },
        {
          id: 'pb-mixed',
          title: 'Mixed partial by differences',
          difficulty: 'medium',
          prompt: 'Write `mixed(f, x, y, h=1e-4)` estimating f_xy with the four-point formula [f(x+h, y+h) − f(x+h, y−h) − f(x−h, y+h) + f(x−h, y−h)] / (4h²).',
          starter: 'def mixed(f, x, y, h=1e-4):\n    return 0.0\n',
          solution: 'def mixed(f, x, y, h=1e-4):\n    return (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h)\n',
          tests: ['import math', 'def test_poly():', '    assert abs(mixed(lambda x, y: x * x * y ** 3, 1.0, 2.0) - 24) < 1e-5', 'def test_exp():', '    assert abs(mixed(lambda x, y: math.exp(x * y), 0.5, 1.0) - (1 + 0.5) * math.exp(0.5)) < 1e-5'].join('\n'),
          hints: ['It is a central difference in y of central differences in x.', 'Four evaluations at the corners of a small square.', 'Divide by 4h².'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus III → Partial Derivatives: "Partial Derivatives", "Interpretations of Partial Derivatives", "Higher Order Partial Derivatives", "Chain Rule"; and 3-Dimensional Space → "Functions of Several Variables"', why: 'Worked examples and practice problems.' },
        { source: 'OpenStax Calculus Volume 3 (also on LibreTexts)', item: 'Chapter 4 "Differentiation of Functions of Several Variables", sections 4.1–4.5', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'Multivariable calculus → "Derivatives of multivariable functions" (partial derivatives unit)', why: 'Interactive practice and visual explanations.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a partial derivative geometrically, how do you compute one, and what does the tangent plane let you do? Use the words "slice", "held fixed" and "contour".',
      quiz: [
        { id: 'qz-fy', prompt: R`For {{f=x^2+3xy|f equals x squared plus 3 x y}}, find {{f_y(2,5)|f y at 2, 5}}.`, answer: { kind: 'numeric', value: 6, absTol: 1e-9 }, explain: R`{{f_y=3x|f y equals 3 x}}, so 6 at {{x=2|x equals 2}}.` },
        { id: 'qz-clair', prompt: R`If {{f_{xy}=4x|f x y equals 4 x}} for a smooth f, what is {{f_{yx}|f y x}}?`, answer: { kind: 'mc', options: ['4x', '4y', '0', 'Can’t tell'], correct: 0 }, explain: 'Clairaut: mixed partials agree for smooth functions.' },
        { id: 'qz-cost', prompt: 'Central differences for all partials of a function of 100 variables need about how many function evaluations?', answer: { kind: 'mc', options: ['2', '100', '200', '10 000'], correct: 2 }, explain: 'Two per variable: 2n = 200.' },
      ],
    },
  ],
};

export default topic;
