/**
 * Calculus 1.10 — Multiple integrals.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';

const R = String.raw;

const F = (x: number, y: number) => 1 + x * x * y;
const EXACT = 10 / 3;

/** Deterministic PRNG (mulberry32) so animations and verify agree. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Midpoint columns under f on a rectangle, as 3D quads, plus their total volume. */
export function columns(f: (x: number, y: number) => number, xr: [number, number], yr: [number, number], nx: number, ny: number, role: Item3D['role'] = 'q-h'): { items: Item3D[]; sum: number } {
  const hx = (xr[1] - xr[0]) / nx, hy = (yr[1] - yr[0]) / ny;
  const items: Item3D[] = [];
  let sum = 0;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x0 = xr[0] + i * hx, x1 = x0 + hx, y0 = yr[0] + j * hy, y1 = y0 + hy;
      const h = f(x0 + hx / 2, y0 + hy / 2);
      sum += h * hx * hy;
      const q = (a: P3, b: P3, c: P3, d: P3, dark: number): Item3D => ({ kind: 'quad', corners: [a, b, c, d], role, opacity: 1, dark, solid: true });
      items.push(
        q([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h], 0),
        q([x0, y0, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h], 0.25),
        q([x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h], 0.25),
        q([x0, y0, 0], [x0, y1, 0], [x0, y1, h], [x0, y0, h], 0.45),
        q([x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h], 0.45),
      );
    }
  return { items, sum };
}

function s3(alt: string, items: Item3D[], x: [number, number], y: [number, number], z: [number, number], az = -60, el = 26): Scene {
  return { ...scene(x, y, [], alt), view3d: { z, items, azimuth: az, elevation: el } };
}

// ------------------------------------------------------------------ animations

function boxesAnim(): AnimationDef {
  return anim(
    'columns',
    'Volume as a sum of thin columns',
    [[2, 1], [4, 2], [8, 4]].map(([nx, ny]) => {
      const { items, sum } = columns(F, [0, 2], [0, 1], nx, ny);
      return frame(
        s3(`${nx * ny} columns under the surface z equals 1 plus x squared y over the rectangle 0 to 2 by 0 to 1.`, [{ kind: 'surface', f: F, role: 'q-f', opacity: 0.25, n: 16 }, ...items], [0, 2], [0, 1], [0, 5.2]),
        nx === 2
          ? `Split the base into ${nx * ny} rectangles. Over each, build a column as tall as the surface at its centre. Total volume ${fmt(sum, 6)}.`
          : `${nx * ny} columns: total ${fmt(sum, 6)}. The exact volume is 10 thirds, about 3.33333; the error is ${sayNum(EXACT - sum, 3)}.${nx === 8 ? ' In the limit, this double Riemann sum is the double integral.' : ''}`,
        { tex: R`\sum f(x_i,y_j)\,\Delta x\,\Delta y=${fmt(sum, 6)}`, say: `the double sum is ${fmt(sum, 6)}` },
      );
    }),
  );
}

function slicesAnim(): AnimationDef {
  const A = (x: number) => 1 + (x * x) / 2;
  const sliceAt = (x: number): Item3D[] => {
    const top: P3[] = range(0, 1, 30).map((y) => [x, y, F(x, y)]);
    return [
      { kind: 'curve', points: [[x, 0, 0], ...top, [x, 1, 0], [x, 0, 0]], role: 'q-x', width: 3 },
      { kind: 'quad', corners: [[x, 0, 0], [x, 1, 0], [x, 1, F(x, 1)], [x, 0, F(x, 0)]], role: 'q-x', opacity: 0.3 },
    ];
  };
  const fr = [0.5, 1, 1.5].map((x) =>
    frame(
      s3(`The surface with a vertical slice at x equals ${x}.`, [{ kind: 'surface', f: F, role: 'q-f', opacity: 0.35, n: 16 }, ...sliceAt(x)], [0, 2], [0, 1], [0, 5.2]),
      `Fix x at ${x} and integrate over y: the slice has area A of x equals 1 plus x squared over 2, which is ${fmt(A(x), 4)}.`,
      { tex: R`A(${x})=\int_0^1(1+${x}^2y)\,dy=${fmt(A(x), 4)}`, say: `A of ${x} equals the integral over y, which is ${fmt(A(x), 4)}` },
    ),
  );
  fr.push(
    frame(
      scene([-0.1, 2.1], [-0.2, 3.3], [{ kind: 'area', f: A, from: 0, to: 2, role: 'q-x', opacity: 0.3 }, { kind: 'fn', f: A, from: 0, to: 2, role: 'q-x', width: 3 }], 'Graph of the slice area A of x from 0 to 2, area shaded.', { xLabel: 'x', yLabel: 'A(x)' }),
      'Now integrate the slice areas over x. Volume equals the integral of A of x from 0 to 2: 2 plus 8 sixths, which is 10 thirds. Two ordinary integrals, one inside the other.',
      { tex: R`V=\int_0^2A(x)\,dx=\int_0^2\Big(1+\frac{x^2}{2}\Big)dx=\frac{10}{3}`, say: 'V equals the integral of A of x from 0 to 2, which is 10 thirds' },
    ),
  );
  return anim('iterated', 'Slice, integrate, integrate again', fr);
}

function polarAnim(): AnimationDef {
  const wedge = (r0: number, r1: number, t0: number, t1: number): Pt[] => [
    ...range(t0, t1, 12).map((t) => [r0 * Math.cos(t), r0 * Math.sin(t)] as Pt),
    ...range(t1, t0, 12).map((t) => [r1 * Math.cos(t), r1 * Math.sin(t)] as Pt),
  ];
  const grid: SceneItem[] = [];
  for (let k = 1; k <= 4; k++) grid.push({ kind: 'polyline', points: range(0, 2 * Math.PI, 80).map((t) => [0.5 * k * Math.cos(t), 0.5 * k * Math.sin(t)] as Pt), role: 'muted', width: 1.2 });
  for (let k = 0; k < 12; k++) {
    const t = (k * Math.PI) / 6;
    grid.push({ kind: 'segment', a: [0, 0], b: [2 * Math.cos(t), 2 * Math.sin(t)], role: 'muted', width: 1.2 });
  }
  const opts = { size: [440, 440] as [number, number], axes: false, grid: false };
  const dt = Math.PI / 6;
  return anim(
    'polar',
    'Polar rectangles grow with r',
    [
      frame(scene([-2.2, 2.2], [-2.2, 2.2], grid, 'A polar grid of circles and rays.', opts), 'Cut a disk with circles every 0.5 and rays every 30 degrees. The pieces are polar rectangles.'),
      frame(
        scene([-2.2, 2.2], [-2.2, 2.2], [...grid, { kind: 'polyline', points: wedge(0.5, 1, 0, dt), closed: true, fill: true, role: 'q-x' }], 'An inner polar rectangle highlighted.', opts),
        `An inner piece: radii 0.5 to 1, angle 30 degrees. Its area is about r times delta r times delta theta: 0.75 times 0.5 times 0.524, about ${fmt(0.75 * 0.5 * dt, 3)}.`,
      ),
      frame(
        scene([-2.2, 2.2], [-2.2, 2.2], [...grid, { kind: 'polyline', points: wedge(0.5, 1, 0, dt), closed: true, fill: true, role: 'q-x' }, { kind: 'polyline', points: wedge(1.5, 2, 0, dt), closed: true, fill: true, role: 'q-slope' }], 'An inner and an outer polar rectangle highlighted.', opts),
        `An outer piece with the same delta r and delta theta is ${fmt((1.75 / 0.75), 3)} times bigger: about ${fmt(1.75 * 0.5 * dt, 3)}. Further out, the same angle sweeps more area. That factor r is why d A equals r d r d theta.`,
        { tex: R`dA=r\,dr\,d\theta`, say: 'd A equals r d r d theta' },
      ),
    ],
  );
}

function mcReveal(): AnimationDef {
  const rand = rng(7);
  const pts: Pt[] = Array.from({ length: 4000 }, () => [rand(), rand()]);
  const Ns = [10, 100, 1000, 4000];
  return anim(
    'monte-carlo',
    'Monte Carlo: throw random points',
    Ns.map((N) => {
      const sub = pts.slice(0, N);
      const inside = sub.filter(([x, y]) => x * x + y * y <= 1).length;
      const est = (4 * inside) / N;
      const show = sub.slice(0, 1200);
      return frame(
        scene([0, 1], [0, 1], [
          { kind: 'fn', f: (x) => Math.sqrt(Math.max(0, 1 - x * x)), from: 0, to: 1, role: 'q-f', width: 2.5 },
          ...show.map((p) => ({ kind: 'point' as const, at: p, role: (p[0] * p[0] + p[1] * p[1] <= 1 ? 'result' : 'error') as 'result' | 'error', r: N <= 100 ? 4 : 2 })),
        ], `${N} random points in the unit square, coloured by whether they fall inside the quarter circle.`, { size: [420, 420] }),
        `${N} points, ${inside} inside the quarter circle. Estimate of pi: 4 times ${inside} over ${N}, which is ${fmt(est, 5)}. Error ${fmt(Math.abs(est - Math.PI), 2)}; the typical error is about 1.6 over root N, ${fmt(1.64 / Math.sqrt(N), 2)}.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const SURF: Record<string, { label: string; f: (x: number, y: number) => number; x: [number, number]; y: [number, number]; z: [number, number]; exact: number }> = {
  poly: { label: '1 + x²y on [0,2]×[0,1]', f: F, x: [0, 2], y: [0, 1], z: [0, 5.2], exact: EXACT },
  bump: { label: 'e^(−x²−y²) on [−2,2]²', f: (x, y) => Math.exp(-x * x - y * y), x: [-2, 2], y: [-2, 2], z: [0, 1.1], exact: Math.PI * 0.995322265 ** 2 },
  wave: { label: '1 + sin x · sin y on [0,π]²', f: (x, y) => 1 + Math.sin(x) * Math.sin(y), x: [0, Math.PI], y: [0, Math.PI], z: [0, 2.1], exact: Math.PI * Math.PI + 4 },
};

const columnLab: SandboxDef = {
  id: 'column-lab',
  title: 'Double Riemann sum in 3D',
  intro: R`Choose a surface and split the base into {{n_x\times n_y|n x by n y}} rectangles. The columns’ total volume approximates the double integral. Drag to rotate.`,
  choices: [
    { id: 'f', label: 'Surface', init: 'poly', options: Object.entries(SURF).map(([value, d]) => ({ value, label: d.label })) },
    { id: 'surf', label: 'Show surface', init: 'yes', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
  ],
  sliders: [
    { id: 'nx', label: 'n_x', min: 1, max: 12, step: 1, init: 4, role: 'q-h' },
    { id: 'ny', label: 'n_y', min: 1, max: 12, step: 1, init: 3, role: 'q-h' },
  ],
  render: (s) => {
    const d = SURF[s.choices.f];
    const nx = Math.round(s.values.nx), ny = Math.round(s.values.ny);
    const { items, sum } = columns(d.f, d.x, d.y, nx, ny);
    const all: Item3D[] = s.choices.surf === 'yes' ? [{ kind: 'surface', f: d.f, role: 'q-f', opacity: 0.25, n: 18 }, ...items] : items;
    const readouts: Readout[] = [
      { label: 'columns', value: String(nx * ny), role: 'q-h' },
      { label: 'sum', value: fmt(sum, 7), role: 'q-h' },
      { label: 'exact', value: fmt(d.exact, 7), role: 'q-f' },
      { label: 'error', value: Math.abs(sum - d.exact).toExponential(2), role: 'error' },
    ];
    return { scene: s3(`${d.label} with ${nx} by ${ny} midpoint columns.`, all, d.x, d.y, d.z), readouts };
  },
  tryThis: [
    'Double both n_x and n_y: the error drops by about 4, as for the 1D midpoint rule, but the cost (columns) goes up 4 times.',
    'For the bump, which matters more: n_x or n_y? (It is symmetric.)',
    'Estimate how many columns a 3D integral with the same accuracy per direction would need.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene = s3('A sand pile shaped like a smooth bump over a square base.', [
  { kind: 'surface', f: (x, y) => 1.6 * Math.exp(-(x * x + y * y) / 1.2), role: 'q-a', opacity: 0.75, n: 24 },
  { kind: 'contours', f: (x, y) => 1.6 * Math.exp(-(x * x + y * y) / 1.2), levels: [0.2, 0.6, 1, 1.4], role: 'muted' },
], [-2, 2], [-2, 2], [0, 1.8]);

const topic: Topic = {
  id: 'calc-multiple',
  course: 'calculus',
  number: '1.10',
  title: 'Multiple integrals',
  blurb: 'Double and triple integrals, the Jacobian.',
  icon: '∬',
  prereqs: ['calc-integral', 'calc-partials'],
  glossary: [
    { id: 'double-integral', term: 'Double integral', def: 'The limit of sums {{\\sum f(x_i,y_j)\\Delta A|the sum of f times delta A}} over a region D, written {{\\iint_D f\\,dA|the double integral over D of f d A}}: the volume under the surface z = f(x, y).' },
    { id: 'iterated-integral', term: 'Iterated integral', def: 'A double integral computed as two single integrals, one inside the other: {{\\int_a^b\\!\\int_c^d f\\,dy\\,dx|the integral over x of the integral over y}}.' },
    { id: 'fubini', term: 'Fubini’s theorem', def: 'For a continuous f on a rectangle, the double integral equals the iterated integral in either order.' },
    { id: 'jacobian', term: 'Jacobian (determinant)', def: 'The factor by which a change of variables stretches area (or volume): {{\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right||the absolute value of the determinant of the partial derivatives of x, y by u, v}}. For polar coordinates it is r.' },
    { id: 'triple-integral', term: 'Triple integral', def: '{{\\iiint_E f\\,dV|the triple integral over E of f d V}}: sums over a 3D region, used for mass from density, charge from charge density, and so on.' },
    { id: 'monte-carlo', term: 'Monte Carlo integration', def: 'Estimating an integral as the average of f at random points times the region’s size. Its error falls like {{1/\\sqrt N|1 over root N}} in any dimension.' },
    { id: 'curse-of-dimensionality', term: 'Curse of dimensionality', def: 'Grid-based methods need {{n^d|n to the d}} points in d dimensions: hopeless beyond a handful of dimensions.' },
    { id: 'centre-of-mass', term: 'Centre of mass', def: 'The density-weighted average position, {{\\bar x=\\frac{1}{M}\\iint x\\,\\rho\\,dA|x bar equals 1 over M times the integral of x rho d A}}.' },
  ],
  formulas: [
    { name: 'Fubini', tex: R`\iint_{[a,b]\times[c,d]}f\,dA=\int_a^b\!\!\int_c^d f(x,y)\,dy\,dx=\int_c^d\!\!\int_a^b f(x,y)\,dx\,dy`, say: 'the double integral over a rectangle equals either iterated integral' },
    { name: 'General region', tex: R`\iint_D f\,dA=\int_a^b\!\!\int_{g_1(x)}^{g_2(x)}f(x,y)\,dy\,dx`, say: 'the integral over D equals the integral from a to b of the integral from g 1 of x to g 2 of x' },
    { name: 'Polar', tex: R`dA=r\,dr\,d\theta`, say: 'd A equals r d r d theta' },
    { name: 'Change of variables', tex: R`\iint_D f\,dx\,dy=\iint_{D'}f\,\left|\frac{\partial(x,y)}{\partial(u,v)}\right|du\,dv`, say: 'the integral in x y equals the integral in u v times the absolute Jacobian determinant' },
    { name: 'Spherical', tex: R`dV=\rho^2\sin\phi\,d\rho\,d\phi\,d\theta`, say: 'd V equals rho squared sine phi d rho d phi d theta' },
    { name: 'Monte Carlo', tex: R`\int_D f\approx|D|\,\frac1N\sum_{k=1}^Nf(\mathbf x_k),\quad\text{error}\sim\frac{\sigma}{\sqrt N}`, say: 'the integral is about the size of D times the average of f at N random points; the error is about sigma over root N' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A pile of sand sits on a square base. Its height at each point is known. How much sand is there?',
      scene: hookScene,
      teaser: R`Add up height times area over the whole base: a sum over two directions at once. That is a [[double-integral|double integral]], {{\iint h(x,y)\,dA|the double integral of h d A}}. It computes volumes, masses, charges and probabilities over 2D and 3D regions, and its cost in many dimensions explains why simulations use random sampling.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: double integrals',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Single integrals (1.5) add up along a line. Real quantities live in areas and volumes: heat in a plate, mass in a body, probability spread over several variables.' },
            { type: 'p', text: 'This topic needs integrals (1.5–1.6) and functions of several variables (1.8). It is used in vector calculus (1.11), joint probability distributions (4.4), and finite-element methods for PDEs.' },
            { type: 'note', kind: 'compsci', text: 'Finite-element codes evaluate millions of small double and triple integrals, one per element, using fixed quadrature rules.' },
          ],
        },
        {
          id: 'def',
          title: 'Volume as a limit of sums',
          blocks: [
            { type: 'p', text: R`Split a rectangle into small rectangles of area {{\Delta A=\Delta x\,\Delta y|delta A equals delta x delta y}}. Over each, a column as tall as {{f|f}} at a sample point has volume {{f(x_i,y_j)\Delta A|f of x i y j times delta A}}. Add them and refine:` },
            { type: 'eq', eq: { tex: R`\iint_D f(x,y)\,dA=\lim\sum_{i,j}f(x_i,y_j)\,\Delta A`, say: 'the double integral over D of f d A equals the limit of the double sum of f times delta A', label: 'double integral' } },
            { type: 'p', text: R`For {{f\ge0|f non-negative}} it is the volume under the surface. With {{f=1|f equals 1}} it is the area of {{D|D}}. With {{f|f}} a density it is total mass.` },
          ],
        },
        {
          id: 'iterated',
          title: 'Iterated integrals and Fubini',
          blocks: [
            { type: 'p', text: R`Compute it in slices. Fix {{x|x}}, integrate over {{y|y}} to get the slice area {{A(x)|A of x}}, then integrate {{A(x)|A of x}} over {{x|x}}. [[fubini|Fubini’s theorem]]: for continuous {{f|f}} either order gives the same answer.` },
            { type: 'eq', eq: { tex: R`\int_0^2\!\!\int_0^1(1+x^2y)\,dy\,dx=\int_0^2\Big(1+\frac{x^2}{2}\Big)dx=\frac{10}{3}`, say: 'the integral over x from 0 to 2 of the integral over y from 0 to 1 of 1 plus x squared y equals the integral of 1 plus x squared over 2, which is 10 thirds', label: 'example' } },
            { type: 'p', text: 'Work from the inside out: the inner integral treats the outer variable as a constant, exactly like a partial derivative in reverse.' },
          ],
        },
        {
          id: 'regions',
          title: 'Non-rectangular regions',
          blocks: [
            { type: 'p', text: R`If {{D|D}} lies between two curves, the inner limits depend on the outer variable. For the triangle {{0\le y\le x\le1|y from 0 to x, x from 0 to 1}}: {{\int_0^1\!\int_0^x f\,dy\,dx|the integral over x from 0 to 1 of the integral over y from 0 to x}}.` },
            { type: 'p', text: R`Sketch the region first. Pick the order that makes the limits simplest; swapping the order of integration can turn an impossible integral into an easy one, but the limits must be redrawn, not just swapped.` },
            { type: 'note', kind: 'pitfall', text: 'Inner limits may contain the outer variable; outer limits must be constants. If your answer still contains x after both integrals, the limits are in the wrong order.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations (the 3D ones rotate): columns under a surface, slicing to compute the volume, and why polar area elements grow with r.', anims: [boxesAnim(), slicesAnim(), polarAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-area', prompt: R`What is {{\iint_D 1\,dA|the double integral of 1}} over the rectangle {{[0,3]\times[0,2]|0 to 3 by 0 to 2}}?`, answer: { kind: 'numeric', value: 6, absTol: 1e-9 }, explain: 'Integrating 1 gives the area: 3 × 2 = 6.' },
        { id: 'rc-inner', prompt: R`In {{\int_0^1\!\int_0^x f\,dy\,dx|the integral over x of the integral over y from 0 to x}}, which integral is done first?`, answer: { kind: 'mc', options: ['The one over x', 'The one over y', 'Either', 'Neither: it is a single integral'], correct: 1 }, explain: 'Inside out: the inner integral (dy, with limits depending on x) first.' },
        { id: 'rc-polar', prompt: 'In polar coordinates, the area element dA is…', answer: { kind: 'mc', options: ['dr dθ', 'r dr dθ', 'r² dr dθ', 'dr/r dθ'], correct: 1 }, explain: 'The polar rectangle is about r·Δθ wide and Δr deep.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: changing coordinates, and three dimensions',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'polar',
          title: 'Polar coordinates',
          blocks: [
            { type: 'p', text: R`Disks and rings are awkward in {{x,y|x, y}} but simple in polar coordinates, {{x=r\cos\theta|x equals r cos theta}}, {{y=r\sin\theta|y equals r sine theta}}. A small polar rectangle has sides {{\Delta r|delta r}} and {{r\,\Delta\theta|r delta theta}}, so:` },
            { type: 'eq', eq: { tex: R`\iint_D f\,dA=\int\!\!\int f(r\cos\theta,r\sin\theta)\,r\,dr\,d\theta`, say: 'the double integral equals the integral of f in polar form times r d r d theta', label: 'polar' } },
            { type: 'p', text: R`Over the disk {{r\le2|r at most 2}}: {{\iint(x^2+y^2)\,dA=\int_0^{2\pi}\!\int_0^2r^2\cdot r\,dr\,d\theta=2\pi\cdot4=8\pi|the integral of r squared times r, over r from 0 to 2 and theta from 0 to 2 pi, which is 8 pi}}.` },
          ],
        },
        {
          id: 'jacobian',
          title: 'The Jacobian',
          blocks: [
            { type: 'p', text: R`Any change of variables {{x=x(u,v)|x equals x of u v}}, {{y=y(u,v)|y equals y of u v}} stretches small areas by a factor: the absolute value of the [[jacobian|Jacobian determinant]].` },
            { type: 'eq', eq: { tex: R`\frac{\partial(x,y)}{\partial(u,v)}=\det\begin{pmatrix}x_u&x_v\\y_u&y_v\end{pmatrix}`, say: 'the Jacobian equals the determinant of the matrix x u, x v; y u, y v', label: 'Jacobian' } },
            { type: 'p', text: R`For polar coordinates it is {{\cos\theta\cdot r\cos\theta-(-r\sin\theta)\sin\theta=r|cos theta times r cos theta minus minus r sine theta times sine theta, which is r}}. For the scaling {{x=2u|x equals 2 u}}, {{y=3v|y equals 3 v}} it is 6: unit squares become 2 × 3 rectangles. Course 2 explains this as the determinant of a linear map.` },
          ],
        },
        {
          id: 'triple',
          title: 'Triple integrals',
          blocks: [
            { type: 'p', text: R`The same ideas work in 3D: {{\iiint_E f\,dV|the triple integral over E of f d V}}, computed as three nested integrals. Cylindrical coordinates have {{dV=r\,dr\,d\theta\,dz|d V equals r d r d theta d z}}; spherical have {{dV=\rho^2\sin\phi\,d\rho\,d\phi\,d\theta|d V equals rho squared sine phi d rho d phi d theta}}.` },
            { type: 'p', text: R`The volume of a ball of radius {{a|a}}: {{\int_0^{2\pi}\!\int_0^\pi\!\int_0^a\rho^2\sin\phi\,d\rho\,d\phi\,d\theta=2\pi\cdot2\cdot\frac{a^3}{3}=\frac43\pi a^3|2 pi times 2 times a cubed over 3, which is 4 thirds pi a cubed}}.` },
          ],
        },
        {
          id: 'apps',
          title: 'What they compute',
          blocks: [
            {
              type: 'list',
              items: [
                R`Mass: {{M=\iint\rho\,dA|M equals the integral of the density}}. Charge, population and heat content work the same way.`,
                R`[[centre-of-mass|Centre of mass]]: {{\bar x=\frac1M\iint x\rho\,dA|x bar equals 1 over M times the integral of x rho}}, and likewise {{\bar y|y bar}}.`,
                R`Average value: {{\frac{1}{\text{area}}\iint f\,dA|1 over the area times the integral of f}}.`,
                R`Probability: for a joint density {{p(x,y)|p of x y}}, {{P((X,Y)\in D)=\iint_D p\,dA|the probability of landing in D is the integral of p over D}} (Course 4).`,
              ],
            },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: columnLab },
    {
      id: 'predict',
      kind: 'predict',
      question: R`Monte Carlo integration averages {{f|f}} at {{N|N}} random points; its error shrinks like {{1/\sqrt N|1 over root N}}. To gain one more correct digit, you need about how many times more points?`,
      answer: { kind: 'mc', options: ['2', '10', '100', '1000'], correct: 2 },
      reveal: mcReveal(),
      explain: R`One more digit means dividing the error by 10, so {{\sqrt N|root N}} must grow by 10 and {{N|N}} by 100. That is slow, but the rate does not depend on the dimension. A grid with 10 points per axis needs {{10^{10}|10 to the 10}} points in 10 dimensions; Monte Carlo does not care.`,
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
          title: 'Grids, cost, and the curse of dimensionality',
          blocks: [
            { type: 'p', text: R`A product rule uses {{n|n}} points per axis: {{n^2|n squared}} evaluations in 2D, {{n^3|n cubed}} in 3D, {{n^d|n to the d}} in {{d|d}} dimensions. For the midpoint rule the error is still {{\propto h^2\propto n^{-2}|proportional to h squared}}, so in terms of the total count {{N=n^d|N equals n to the d}} the error is {{N^{-2/d}|N to the minus 2 over d}}: worse and worse as {{d|d}} grows. This is the [[curse-of-dimensionality|curse of dimensionality]].` },
            { type: 'p', text: R`[[monte-carlo|Monte Carlo]] averages {{f|f}} at random points. Its error is {{\sigma/\sqrt N|sigma over root N}} in any dimension. It wins beyond about four dimensions, and it handles odd-shaped regions easily: sample a box, keep the points inside.` },
            { type: 'note', kind: 'compsci', text: 'Statistical physics, particle transport, financial risk and Bayesian statistics all integrate over huge numbers of dimensions, so they use Monte Carlo and its refinements (importance sampling, Markov chain Monte Carlo).' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import integrate\n\n# dblquad integrates f(y, x): inner variable first!\nval, err = integrate.dblquad(lambda y, x: 1 + x**2 * y, 0, 2, 0, 1)\nprint(val)                                  # 3.3333333333333335\n\n# triangle 0 <= y <= x <= 1: inner limits are functions of x\nprint(integrate.dblquad(lambda y, x: x * y, 0, 1, 0, lambda x: x)[0])   # 0.125\n\nrng = np.random.default_rng(1)\npts = rng.random((1_000_000, 2))\nprint(4 * np.mean((pts**2).sum(axis=1) <= 1))   # about 3.14, error ~ 0.002", say: 'scipy integrate dblquad gives 10 thirds for the rectangle, and 0.125 for the triangle when the inner limit is a function of x. A million random points estimate pi to about 3 decimals.' },
            { type: 'note', kind: 'python', text: 'dblquad’s function takes (y, x): the inner variable first. Getting the order wrong silently integrates a different function.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting the factor r in polar coordinates (or ρ² sin φ in spherical).',
                'Swapping the order of integration without redrawing the limits.',
                'Outer limits that depend on a variable; only inner limits may.',
                'Using a Jacobian determinant without its absolute value.',
                'Expecting a grid method to work in 20 dimensions.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finite-element methods map every element to a reference triangle or cube with a Jacobian, then integrate there with a fixed Gauss rule.' },
            { type: 'p', text: 'Radiative transfer, neutron transport and lighting in computer graphics are integrals over directions and paths, computed by Monte Carlo.' },
            { type: 'p', text: 'Centres of mass and moments of inertia of CAD parts, used in every mechanical simulation, are triple integrals over the part’s volume.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A double integral is a limit of column sums: volume, mass, area, probability.',
                'Compute it as an iterated integral, inside out; Fubini lets you choose the order.',
                'Change variables with the absolute Jacobian: r for polar, ρ² sin φ for spherical.',
                R`Grids cost {{n^d|n to the d}}; Monte Carlo has error {{\propto1/\sqrt N|proportional to 1 over root N}} in any dimension.`,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Compute {{\iint_D xy\,dA|the double integral of x y}} over the triangle {{D: 0\le y\le x\le1|D, where y runs from 0 to x and x from 0 to 1}}.`,
      lines: [
        { tex: R`\int_0^1\!\!\int_0^x xy\,dy\,dx`, say: 'the integral over x from 0 to 1 of the integral over y from 0 to x of x y', why: 'For each x, y runs from 0 up to the line y = x.' },
        { tex: R`\int_0^x xy\,dy=x\cdot\frac{x^2}{2}=\frac{x^3}{2}`, say: 'the inner integral is x times x squared over 2, which is x cubed over 2', why: 'Inner integral; x is a constant here.' },
        { tex: R`\int_0^1\frac{x^3}{2}\,dx=\frac18`, say: 'the integral of x cubed over 2 from 0 to 1 is one eighth', why: 'Outer integral.' },
      ],
      takeaway: 'Sketch the region, write the inner limits as functions of the outer variable, and integrate from the inside out.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-rect',
          prompt: R`Evaluate {{\int_0^2\!\int_0^1(x+y)\,dy\,dx|the integral over x from 0 to 2 of the integral over y from 0 to 1 of x plus y}}.`,
          answer: { kind: 'numeric', value: 3, relTol: 1e-9 },
          hints: ['Inner integral over y, with x constant.', R`{{\int_0^1(x+y)\,dy=x+\frac12|the inner integral is x plus one half}}.`, R`{{\int_0^2(x+\frac12)\,dx|the integral of x plus one half from 0 to 2}}.`],
          solution: [
            { tex: R`\int_0^1(x+y)\,dy=x+\tfrac12`, say: 'the inner integral equals x plus one half', why: 'y from 0 to 1.' },
            { tex: R`\int_0^2\big(x+\tfrac12\big)dx=2+1=3`, say: 'the outer integral equals 2 plus 1, which is 3', why: 'x from 0 to 2.' },
          ],
          solutionFinal: '3',
          truth: 'integrate(integrate(x + y, (y, 0, 1)), (x, 0, 2))',
        },
        {
          id: 'yt-sep',
          prompt: R`Evaluate {{\iint x\sin y\,dA|the double integral of x sine y}} over {{[0,1]\times[0,\pi]|0 to 1 by 0 to pi}}.`,
          answer: { kind: 'numeric', value: 1, relTol: 1e-9 },
          hints: ['The integrand is a product of a function of x and a function of y.', 'On a rectangle it splits into the product of two single integrals.', R`{{\int_0^1x\,dx=\frac12|the x integral is one half}}, {{\int_0^\pi\sin y\,dy=2|the y integral is 2}}.`],
          solution: [{ tex: R`\Big(\int_0^1x\,dx\Big)\Big(\int_0^\pi\sin y\,dy\Big)=\tfrac12\cdot2=1`, say: 'one half times 2, which is 1', why: 'Separable integrand on a rectangle.' }],
          solutionFinal: '1',
          truth: 'integrate(integrate(x*sin(y), (y, 0, pi)), (x, 0, 1))',
        },
        {
          id: 'yt-polar',
          prompt: R`Use polar coordinates to evaluate {{\iint_D(x^2+y^2)\,dA|the double integral of x squared plus y squared}} over the disk {{x^2+y^2\le4|x squared plus y squared at most 4}}.`,
          answer: { kind: 'numeric', value: 8 * Math.PI, relTol: 1e-6 },
          hints: [R`{{x^2+y^2=r^2|x squared plus y squared equals r squared}} and {{dA=r\,dr\,d\theta|d A equals r d r d theta}}.`, R`{{\int_0^{2\pi}\!\int_0^2r^3\,dr\,d\theta|the integral of r cubed}}.`, R`{{\int_0^2r^3\,dr=4|the r integral is 4}}.`],
          solution: [{ tex: R`\int_0^{2\pi}\!\!\int_0^2r^2\cdot r\,dr\,d\theta=2\pi\cdot4=8\pi\approx25.13`, say: '2 pi times 4, which is 8 pi, about 25.13', why: 'Do not forget the extra r.' }],
          solutionFinal: '8*pi',
          truth: 'integrate(integrate(r**3, (r, 0, 2)), (theta, 0, 2*pi))',
        },
        {
          id: 'yt-between',
          prompt: R`Find the area between {{y=x^2|y equals x squared}} and {{y=x|y equals x}} for {{0\le x\le1|x from 0 to 1}}, as a double integral of 1.`,
          answer: { kind: 'numeric', value: 1 / 6, relTol: 1e-9 },
          hints: [R`For each {{x|x}}, {{y|y}} runs from {{x^2|x squared}} up to {{x|x}}.`, R`Inner: {{\int_{x^2}^x1\,dy=x-x^2|x minus x squared}}.`, R`{{\int_0^1(x-x^2)\,dx|the integral of x minus x squared}}.`],
          solution: [{ tex: R`\int_0^1\!\!\int_{x^2}^{x}dy\,dx=\int_0^1(x-x^2)\,dx=\tfrac12-\tfrac13=\tfrac16`, say: 'the integral of x minus x squared from 0 to 1, which is one half minus one third, one sixth', why: 'Area = double integral of 1.' }],
          solutionFinal: '1/6',
          truth: 'integrate(integrate(1, (y, x**2, x)), (x, 0, 1))',
        },
        {
          id: 'yt-jac',
          prompt: R`For the change of variables {{x=2u|x equals 2 u}}, {{y=3v|y equals 3 v}}, what is the Jacobian determinant {{\frac{\partial(x,y)}{\partial(u,v)}|the Jacobian of x y by u v}}?`,
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: [R`{{x_u=2|x u equals 2}}, {{x_v=0|x v equals 0}}.`, R`{{y_u=0|y u equals 0}}, {{y_v=3|y v equals 3}}.`, 'Determinant of a diagonal matrix: product of the diagonal.'],
          solution: [{ tex: R`\det\begin{pmatrix}2&0\\0&3\end{pmatrix}=6`, say: 'the determinant of 2, 0; 0, 3 is 6', why: 'A unit square in (u, v) becomes a 2 × 3 rectangle.' }],
          solutionFinal: '6',
          truth: '2*3 - 0*0',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-mid2d',
        title: 'Two-dimensional midpoint rule',
        prompt: 'Write `midpoint2d(f, ax, bx, ay, by, nx, ny)` approximating the integral of f(x, y) over [ax, bx] × [ay, by] with nx × ny midpoint cells.',
        starter: 'def midpoint2d(f, ax, bx, ay, by, nx, ny):\n    return f((ax + bx) / 2, (ay + by) / 2)\n',
        solution:
          'def midpoint2d(f, ax, bx, ay, by, nx, ny):\n    hx = (bx - ax) / nx\n    hy = (by - ay) / ny\n    s = 0.0\n    for i in range(nx):\n        x = ax + (i + 0.5) * hx\n        for j in range(ny):\n            s += f(x, ay + (j + 0.5) * hy)\n    return s * hx * hy\n',
        tests: [
          'import math',
          'def test_known():',
          '    assert abs(midpoint2d(lambda x, y: 1 + x * x * y, 0, 2, 0, 1, 8, 4) - 3.328125) < 1e-12',
          'def test_converges():',
          '    v = midpoint2d(lambda x, y: x * math.sin(y), 0, 1, 0, math.pi, 50, 50)',
          '    assert abs(v - 1) < 1e-3',
          'def test_order():',
          '    f = lambda x, y: math.exp(x + y)',
          '    exact = (math.e - 1) ** 2',
          '    e1 = abs(midpoint2d(f, 0, 1, 0, 1, 10, 10) - exact)',
          '    e2 = abs(midpoint2d(f, 0, 1, 0, 1, 20, 20) - exact)',
          '    assert 3.8 < e1 / e2 < 4.2',
        ].join('\n'),
        hints: ['Cell widths hx, hy.', 'Centres at a + (i + 0.5)·h in each direction.', 'Sum f over all centres, multiply by hx·hy.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in a Monte Carlo estimate of π from random points in the unit square.',
      template: 'import numpy as np\nrng = np.random.default_rng(0)\nN = 100_000\npts = rng.random((N, 2))\ninside = (pts**2).sum(axis=1) <= ⟦r2⟧\nest = 4 * inside.⟦agg⟧()\n',
      blanks: [
        { id: 'r2', answers: ['1', '1.0'], check: 'exact', width: 4, hint: 'Inside the quarter circle of radius 1: x² + y² ≤ ?' },
        { id: 'agg', answers: ['mean'], check: 'exact', width: 6, hint: 'The fraction of points inside: the average of a True/False array.' },
      ],
      tests: ['def test_pi():', '    assert abs(est - np.pi) < 0.02, est'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Finite elements', title: 'Element integrals', text: 'Stiffness and mass matrices are built from double and triple integrals over each element, mapped to a reference shape by a Jacobian.' },
        { field: 'Physics', title: 'Mass and moments', text: 'Total mass, centre of mass and moment of inertia of a body are triple integrals of its density.' },
        { field: 'Statistics', title: 'Joint probabilities', text: 'The probability that two random quantities fall in a region is the double integral of their joint density.' },
        { field: 'Computer graphics', title: 'Rendering', text: 'The light reaching a pixel is an integral over directions and surfaces, estimated by Monte Carlo path tracing.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-com',
          title: 'Centre of mass of point masses',
          difficulty: 'easy',
          prompt: 'Write `centre_of_mass(masses, points)` returning (x̄, ȳ) for point masses at (x, y) positions: the mass-weighted average (the discrete version of ∬ x ρ dA / M).',
          starter: 'def centre_of_mass(masses, points):\n    return 0.0, 0.0\n',
          solution: 'def centre_of_mass(masses, points):\n    M = sum(masses)\n    x = sum(m * p[0] for m, p in zip(masses, points)) / M\n    y = sum(m * p[1] for m, p in zip(masses, points)) / M\n    return x, y\n',
          tests: ['def test_values():', '    assert centre_of_mass([1, 1], [(0, 0), (2, 0)]) == (1.0, 0.0)', '    assert centre_of_mass([3, 1], [(0, 0), (4, 4)]) == (1.0, 1.0)'].join('\n'),
          hints: ['Total mass M = sum of the masses.', 'x̄ = Σ m·x / M.', 'Same for ȳ.'],
        },
        {
          id: 'pb-mc1d',
          title: 'Monte Carlo in one dimension',
          difficulty: 'easy',
          prompt: 'Write `mc_integrate(f, a, b, N, seed=0)` estimating the integral of a vectorised f over [a, b] as (b − a) times the mean of f at N uniform random points, using `np.random.default_rng(seed)`.',
          starter: 'import numpy as np\n\ndef mc_integrate(f, a, b, N, seed=0):\n    return 0.0\n',
          solution: 'import numpy as np\n\ndef mc_integrate(f, a, b, N, seed=0):\n    rng = np.random.default_rng(seed)\n    x = a + (b - a) * rng.random(N)\n    return (b - a) * np.mean(f(x))\n',
          tests: ['import numpy as np', 'def test_sin():', '    assert abs(mc_integrate(np.sin, 0, np.pi, 200_000) - 2) < 0.01', 'def test_const():', '    assert abs(mc_integrate(lambda x: 0 * x + 3, 1, 5, 10) - 12) < 1e-12'].join('\n'),
          hints: ['rng.random(N) gives N numbers in [0, 1).', 'Scale them to [a, b].', 'Multiply the mean of f by the length b − a.'],
        },
        {
          id: 'pb-ball',
          title: 'Volume of a ball in d dimensions',
          difficulty: 'medium',
          prompt: 'Write `ball_volume(d, N=400_000, seed=0)` estimating the volume of the unit ball in d dimensions: sample N points uniformly in the cube [−1, 1]^d and multiply the fraction inside by the cube’s volume 2^d.',
          starter: 'import numpy as np\n\ndef ball_volume(d, N=400_000, seed=0):\n    return 2.0 ** d\n',
          solution: 'import numpy as np\n\ndef ball_volume(d, N=400_000, seed=0):\n    rng = np.random.default_rng(seed)\n    pts = rng.uniform(-1, 1, size=(N, d))\n    inside = (pts**2).sum(axis=1) <= 1\n    return 2.0 ** d * inside.mean()\n',
          tests: ['import math', 'def test_2d():', '    assert abs(ball_volume(2) - math.pi) < 0.02', 'def test_3d():', '    assert abs(ball_volume(3) - 4 * math.pi / 3) < 0.03', 'def test_5d():', '    assert abs(ball_volume(5) - math.pi ** 2.5 / math.gamma(3.5)) < 0.1'].join('\n'),
          hints: ['rng.uniform(-1, 1, size=(N, d)).', 'A point is inside if the sum of its squared coordinates is at most 1.', 'Fraction inside × 2^d.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Calculus III → Multiple Integrals: "Double Integrals", "Iterated Integrals", "Double Integrals over General Regions", "Double Integrals in Polar Coordinates", "Triple Integrals", "Change of Variables"', why: 'Worked examples and practice problems for each section.' },
        { source: 'OpenStax Calculus Volume 3 (also on LibreTexts)', item: 'Chapter 5 "Multiple Integration", sections 5.1–5.7', why: 'Graded exercises with answers.' },
        { source: 'Khan Academy', item: 'Multivariable calculus → "Integrating multivariable functions" (double and triple integrals)', why: 'Visual explanations and practice.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does a double integral add up, how do you compute one as an iterated integral, and why does Monte Carlo beat grids in high dimensions? Use the words "slice", "Jacobian" and "dimension".',
      quiz: [
        { id: 'qz-disk', prompt: R`What is {{\iint_D1\,dA|the integral of 1}} over the disk of radius 3, using polar coordinates?`, answer: { kind: 'numeric', value: 9 * Math.PI, relTol: 1e-6 }, explain: R`{{\int_0^{2\pi}\!\int_0^3r\,dr\,d\theta=2\pi\cdot\frac92=9\pi|2 pi times 9 halves, which is 9 pi}}.` },
        { id: 'qz-cost', prompt: 'A midpoint grid with 20 points per axis in 6 dimensions needs how many evaluations?', answer: { kind: 'mc', options: ['120', '20⁶ = 64 million', '6²⁰', '400'], correct: 1 }, explain: 'n^d = 20⁶ = 64 000 000.' },
        { id: 'qz-jac', prompt: 'Why does polar coordinates need the extra factor r?', answer: { kind: 'mc', options: ['To make the units work only', 'Because a polar rectangle’s area is about r Δr Δθ', 'Because θ is in radians', 'It doesn’t; that’s a mistake'], correct: 1 }, explain: 'The arc side of a polar rectangle has length r Δθ.' },
      ],
    },
  ],
};

export default topic;
