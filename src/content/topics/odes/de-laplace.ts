/**
 * Differential equations 3.9 — Laplace and Poisson equations.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, sayNum, scene } from '../../lib';

const R = String.raw;
const PI = Math.PI;

/** Laplace on the unit square, u = 1 on the top edge (y = 1), 0 on the others. */
function plateTop(x: number, y: number, terms = 61): number {
  if (y >= 1) return x > 0 && x < 1 ? 1 : 0.5;
  let s = 0;
  for (let n = 1; n <= terms; n += 2) {
    const k = n * PI;
    // sinh(k y)/sinh(k) computed stably
    s += (4 / k) * Math.sin(k * x) * Math.exp(k * (y - 1)) * ((1 - Math.exp(-2 * k * y)) / (1 - Math.exp(-2 * k)));
  }
  return s;
}
/** Edge values top, bottom, left, right → solution by superposition of rotated copies. */
const plate = (top: number, bottom: number, left: number, right: number) => (x: number, y: number) =>
  top * plateTop(x, y) + bottom * plateTop(1 - x, 1 - y) + left * plateTop(y, 1 - x) + right * plateTop(1 - y, x);

/** Jacobi iterations for ∇²u = f on an (n+1)×(n+1) grid of the unit square with boundary g. */
function jacobi(n: number, g: (x: number, y: number) => number, f: (x: number, y: number) => number, iters: number, omega = 0): number[][] {
  const h = 1 / n;
  const U = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 || i === n || j === n ? g(i * h, j * h) : 0)));
  for (let k = 0; k < iters; k++) {
    if (omega > 0) {
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
        const gs = (U[i + 1][j] + U[i - 1][j] + U[i][j + 1] + U[i][j - 1] - h * h * f(i * h, j * h)) / 4;
        U[i][j] += omega * (gs - U[i][j]);
      }
    } else {
      const V = U.map((r) => r.slice());
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) V[i][j] = (U[i + 1][j] + U[i - 1][j] + U[i][j + 1] + U[i][j - 1] - h * h * f(i * h, j * h)) / 4;
      for (let i = 1; i < n; i++) U[i] = V[i];
    }
  }
  return U;
}
/** Grid values U[i][j] at (i h, j h) → pixel rects. */
function pixels(U: number[][], role: 'error' | 'q-a' | 'q-x', scale = 1): SceneItem[] {
  const n = U.length - 1, h = 1 / n;
  const out: SceneItem[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const v = Math.max(0, Math.min(1, U[i][j] / scale));
    if (v > 0.01) out.push({ kind: 'rect', x: Math.max(0, (i - 0.5) * h), y: Math.max(0, (j - 0.5) * h), w: h * (i === 0 || i === n ? 0.5 : 1) + 0.002, h: h * (j === 0 || j === n ? 0.5 : 1) + 0.002, role, opacity: 0.85 * v, stroke: false });
  }
  return out;
}
const bilinear = (U: number[][]) => (x: number, y: number) => {
  const n = U.length - 1;
  const fx = Math.min(n - 1e-9, Math.max(0, x * n)), fy = Math.min(n - 1e-9, Math.max(0, y * n));
  const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
  return (1 - a) * (1 - b) * U[i][j] + a * (1 - b) * U[i + 1][j] + (1 - a) * b * U[i][j + 1] + a * b * U[i + 1][j + 1];
};
const edges = (hot: 'top' | 'bottom' | 'left' | 'right' | 'all'): SceneItem[] => {
  const seg = (a: Pt, b: Pt, on: boolean): SceneItem => ({ kind: 'segment', a, b, role: on ? 'error' : 'q-x', width: 6 });
  return [
    seg([0, 1], [1, 1], hot === 'top' || hot === 'all'),
    seg([0, 0], [1, 0], hot === 'bottom' || hot === 'all'),
    seg([0, 0], [0, 1], hot === 'left' || hot === 'all'),
    seg([1, 0], [1, 1], hot === 'right' || hot === 'all'),
  ];
};

// ------------------------------------------------------------------ animations

function jacobiAnim(): AnimationDef {
  const n = 20;
  const g = (_x: number, y: number) => (y >= 1 - 1e-12 ? 1 : 0);
  const its = [0, 10, 100, 1000];
  return anim(
    'jacobi',
    'Jacobi iteration: averaging until nothing changes',
    its.map((k) => {
      const U = jacobi(n, g, () => 0, k);
      const c = U[n / 2][n / 2];
      return frame(
        scene([0, 1], [0, 1], [...pixels(U, 'error'), { kind: 'contour', f: bilinear(U), levels: [0.1, 0.25, 0.5], role: 'q-a', width: 1.5 }, ...edges('top'), { kind: 'point', at: [0.5, 0.5], role: 'q-a', r: 5 }], `Jacobi iteration ${k} on a 21 by 21 grid.`, { size: [420, 420] }),
        k === 0
          ? 'A 21 by 21 grid on the plate, interior values starting at 0. Jacobi replaces every interior value by the average of its four neighbours, again and again.'
          : k === 1000
            ? `After 1000 sweeps the centre is ${fmt(c, 4)}, the exact value is 0.25. Jacobi is simple but slow: the number of sweeps grows like the number of grid points per side squared.`
            : c < 1e-3
            ? `After ${k} sweeps: only the rows near the top have warmed. The centre value is ${sayNum(c, 2)}: information moves one cell per sweep.`
            : `After ${k} sweeps: heat from the top edge has seeped in. The centre value is ${fmt(c, 3)}, still short of the exact 0.25.`,
        k === 0 ? { tex: R`u_{ij}\leftarrow\tfrac14\big(u_{i+1,j}+u_{i-1,j}+u_{i,j+1}+u_{i,j-1}\big)`, say: 'u i j becomes one quarter of the sum of its four neighbours' } : undefined,
      );
    }),
  );
}

function meanValueAnim(): AnimationDef {
  const u = (x: number, y: number) => x * x - y * y;
  const c: Pt = [1, 0.5];
  const rs = [0.5, 1, 1.5];
  const circle = (r: number): Pt[] => range(0, 2 * PI, 97).map((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);
  const avg = (r: number) => { const ts = range(0, 2 * PI, 2001).slice(0, -1); return ts.reduce((a, t) => a + u(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)), 0) / ts.length; };
  const base: SceneItem[] = [{ kind: 'contour', f: u, levels: [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3], role: 'muted', width: 1.2 }];
  return anim(
    'mean-value',
    'The mean value property',
    rs.map((r) => {
      const a = avg(r);
      return frame(
        scene([-2.5, 2.5], [-2.5, 2.5], [...base, { kind: 'polyline', points: circle(r), role: 'q-a', width: 3, closed: true }, { kind: 'point', at: c, role: 'error', r: 5 }], `Circle of radius ${r} around the point 1, 0.5 on contours of x squared minus y squared.`, { size: [420, 420], xLabel: 'x', yLabel: 'y' }),
        r === 0.5
          ? `u equals x squared minus y squared is harmonic: its Laplacian is 2 minus 2, which is 0. At the red point u equals 0.75. Average of u around the circle of radius 0.5: ${fmt(a, 4)}.`
          : r === 1.5
            ? `Radius 1.5: average ${fmt(a, 4)} again. A harmonic function equals its average on every circle, so it can have no peak or dip inside: that is the maximum principle.`
            : `Radius 1: the average around the circle is ${fmt(a, 4)}, still exactly the value at the centre.`,
        r === 0.5 ? { tex: R`u(\mathbf{x}_0)=\frac{1}{2\pi r}\oint_{|\mathbf{x}-\mathbf{x}_0|=r}u\,ds`, say: 'u at the centre equals the average of u over any circle around it' } : undefined,
      );
    }),
  );
}

function poissonAnim(): AnimationDef {
  const n = 40;
  const src = (x: number, y: number) => 60 * Math.exp(-((x - 0.35) ** 2 + (y - 0.6) ** 2) / 0.006) - 40 * Math.exp(-((x - 0.7) ** 2 + (y - 0.3) ** 2) / 0.006);
  const U = jacobi(n, () => 0, (x, y) => -src(x, y), 600, 2 / (1 + Math.sin(PI / n)));
  const uf = bilinear(U);
  const max = Math.max(...U.flat()), min = Math.min(...U.flat());
  return anim(
    'poisson-charges',
    'Poisson’s equation: sources make bumps',
    [
      frame(scene([0, 1], [0, 1], [{ kind: 'contour', f: src, levels: [5, 20, 40], role: 'error', width: 2 }, { kind: 'contour', f: (x, y) => -src(x, y), levels: [5, 15, 30], role: 'q-x', width: 2 }, { kind: 'polyline', points: [[0, 0], [1, 0], [1, 1], [0, 1]], role: 'muted', width: 3, closed: true }], 'Two sources in a grounded square: a positive one and a weaker negative one.', { size: [420, 420] }), 'A grounded box (u equals 0 on the walls) with a positive charge (red) and a weaker negative charge (blue). Poisson’s equation: minus the Laplacian of u equals the source f.', { tex: R`-\nabla^2u=f\ \text{in }\Omega,\quad u=0\ \text{on }\partial\Omega`, say: 'minus the Laplacian of u equals f inside, u equals 0 on the boundary' }),
      frame(scene([0, 1], [0, 1], [{ kind: 'contour', f: uf, levels: [0.02, 0.05, 0.1, 0.15, 0.2].filter((l) => l < max), role: 'error', width: 2 }, { kind: 'contour', f: (x, y) => -uf(x, y), levels: [0.02, 0.05, 0.1].filter((l) => l < -min), role: 'q-x', width: 2 }, { kind: 'polyline', points: [[0, 0], [1, 0], [1, 1], [0, 1]], role: 'muted', width: 3, closed: true }], 'Contours of the potential: closed rings around each charge.', { size: [420, 420] }), `The potential u: a hill around the positive charge (peak ${fmt(max, 2)}) and a hollow around the negative one (${fmt(min, 2)}). Away from the charges u is harmonic again.`),
      frame({ ...scene([0, 1], [0, 1], [], 'The potential drawn as a surface with a peak and a hollow.'), view3d: { z: [min * 1.1, max * 1.1], items: [{ kind: 'surface', f: uf, role: 'q-a', opacity: 0.8, n: 32 }], azimuth: -40, elevation: 30, zLabel: 'u' } }, 'As a surface: a tent pushed up by the positive charge and down by the negative one, pinned to 0 at the walls. Drag to rotate.'),
    ],
  );
}

function superposeReveal(): AnimationDef {
  const lv = [0.1, 0.25, 0.5, 0.75];
  const fr = (hot: 'top' | 'right' | 'all', f: (x: number, y: number) => number, cap: string) =>
    frame(scene([0, 1], [0, 1], [...(hot === 'all' ? [] : [{ kind: 'contour' as const, f, levels: lv, role: 'q-a' as const, width: 2 }]), ...edges(hot), { kind: 'point', at: [0.5, 0.5], role: 'q-a', r: 6, label: fmt(100 * f(0.5, 0.5), 3), labelDir: 'ne' }], `Plate with ${hot} edge hot.`, { size: [420, 420] }), cap);
  return anim(
    'superposition',
    'Four rotated plates add up',
    [
      fr('top', plate(1, 0, 0, 0), 'Top edge at 100, others at 0. Call the centre value C.'),
      fr('right', plate(0, 0, 0, 1), 'Rotate the plate: right edge at 100. By symmetry the centre value is the same C.'),
      fr('all', plate(1, 1, 1, 1), 'Add the four rotated problems: every edge is at 100, so the solution is 100 everywhere. Laplace is linear, so 4C equals 100 and C equals 25.'),
    ],
  );
}

// ------------------------------------------------------------------ sandbox

const plateLab: SandboxDef = {
  id: 'plate-lab',
  title: 'A plate with four edge temperatures',
  intro: R`Set the temperature on each edge of a unit square. The exact steady state is a sum of four series solutions. Switch to Jacobi to see the iteration on a 21 × 21 grid after a chosen number of sweeps.`,
  choices: [{ id: 'view', label: 'Show', init: 'exact', options: [{ value: 'exact', label: 'exact (series)' }, { value: 'jacobi', label: 'Jacobi iterate' }, { value: 'sor', label: 'SOR iterate (ω = 1.73)' }] }],
  sliders: [
    { id: 'top', label: 'top', min: 0, max: 100, step: 1, init: 100, role: 'error' },
    { id: 'bottom', label: 'bottom', min: 0, max: 100, step: 1, init: 0, role: 'q-x' },
    { id: 'left', label: 'left', min: 0, max: 100, step: 1, init: 0, role: 'q-x' },
    { id: 'right', label: 'right', min: 0, max: 100, step: 1, init: 40, role: 'q-x' },
    { id: 'k', label: 'sweeps', min: 0, max: 600, step: 1, init: 50, role: 'q-t' },
  ],
  render: (s) => {
    const { top, bottom, left, right } = s.values;
    const ex = plate(top, bottom, left, right);
    const lv = [10, 20, 30, 40, 50, 60, 70, 80, 90];
    const box: SceneItem[] = [
      { kind: 'segment', a: [0, 1], b: [1, 1], role: 'error', width: 2 + top / 15 },
      { kind: 'segment', a: [0, 0], b: [1, 0], role: 'error', width: 2 + bottom / 15 },
      { kind: 'segment', a: [0, 0], b: [0, 1], role: 'error', width: 2 + left / 15 },
      { kind: 'segment', a: [1, 0], b: [1, 1], role: 'error', width: 2 + right / 15 },
    ];
    const readouts: Readout[] = [{ label: 'exact centre value', value: fmt(ex(0.5, 0.5), 4), role: 'done' }, { label: 'average of the four edges', value: fmt((top + bottom + left + right) / 4, 4), role: 'muted' }];
    let items: SceneItem[];
    if (s.choices.view === 'exact') {
      items = [{ kind: 'contour', f: ex, levels: lv, role: 'q-a', width: 2 }];
    } else {
      const n = 20, k = Math.round(s.values.k);
      const g = (x: number, y: number) => (y >= 1 - 1e-12 ? top : y <= 1e-12 ? bottom : x <= 1e-12 ? left : right);
      const U = jacobi(n, g, () => 0, k, s.choices.view === 'sor' ? 2 / (1 + Math.sin(PI / n)) : 0);
      let err = 0;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) err = Math.max(err, Math.abs(U[i][j] - ex(i / n, j / n)));
      items = [...pixels(U, 'error', 100), { kind: 'contour', f: bilinear(U), levels: lv, role: 'q-a', width: 1.5 }];
      readouts.push({ label: 'iterate centre value', value: fmt(U[n / 2][n / 2], 4), role: 'q-a' }, { label: 'max error vs exact', value: fmt(err, 3), role: 'error' });
    }
    return { scene: scene([0, 1], [0, 1], [...items, ...box], 'Steady temperature in a square plate.', { size: [420, 420] }), readouts };
  },
  tryThis: [
    'Set all four edges to different values: the centre is always their average. Why?',
    'Jacobi with 50, 200, 600 sweeps: the error falls slowly. Switch to SOR: far fewer sweeps for the same error.',
    'Make the top 100 and the rest 0: the hottest interior point is right below the top edge, never in the middle.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = {
  ...scene([0, 1], [0, 1], [], 'Steady temperature in a plate with a hot top edge and a warm right edge, as a surface.'),
  view3d: { z: [0, 105], items: [{ kind: 'surface', f: (x, y) => Math.min(100, plate(100, 0, 0, 40)(x, y)), role: 'error', opacity: 0.8, n: 30 }], azimuth: -40, elevation: 30, zLabel: 'u' },
};

const topic: Topic = {
  id: 'de-laplace',
  course: 'odes',
  number: '3.9',
  title: 'Laplace and Poisson equations',
  blurb: 'Steady states and potentials.',
  icon: '◎',
  prereqs: ['de-heat'],
  glossary: [
    { id: 'harmonic-function', term: 'Harmonic function', def: 'A solution of Laplace’s equation {{\\nabla^2u=0|the Laplacian of u equals 0}}, such as {{x^2-y^2|x squared minus y squared}} or {{e^x\\cos y|e to the x cosine y}}.' },
    { id: 'mean-value-property', term: 'Mean value property', def: 'A harmonic function equals its average over any circle (or sphere) centred at a point inside its domain.' },
    { id: 'poisson-eq', term: 'Poisson equation', def: '{{-\\nabla^2u=f|minus the Laplacian of u equals f}}: Laplace with a source, for example a charge density or a heat source.' },
    { id: 'boundary-value-problem', term: 'Boundary value problem', def: 'A differential equation with conditions given on the boundary of a region rather than at an initial time.' },
    { id: 'five-point-stencil', term: 'Five-point stencil', def: 'The 2D discrete Laplacian {{(u_E+u_W+u_N+u_S-4u_C)/h^2|u east plus west plus north plus south minus 4 u centre, over h squared}}, error O(h²).' },
    { id: 'jacobi-iteration', term: 'Jacobi iteration', def: 'Replace every unknown by the value its own equation gives using the old neighbours. For Laplace: each point becomes the average of its four neighbours.' },
    { id: 'gauss-seidel', term: 'Gauss–Seidel', def: 'Like Jacobi but using new values as soon as they are computed; about twice as fast and needs no second array.' },
    { id: 'sor', term: 'SOR (successive over-relaxation)', def: 'Gauss–Seidel with each update exaggerated by a factor {{1<\\omega<2|omega between 1 and 2}}; with the best ω the work drops from O(n²) to O(n) sweeps for n points per side.' },
    { id: 'green-function', term: 'Green’s function', def: 'The response to a unit point source; the solution for any source is the sum (integral) of point responses. In 3D free space {{1/(4\\pi r)|1 over 4 pi r}}.' },
  ],
  formulas: [
    { name: 'Laplace', tex: R`\nabla^2u=u_{xx}+u_{yy}=0`, say: 'the Laplacian of u, u x x plus u y y, equals 0' },
    { name: 'Poisson', tex: R`-\nabla^2u=f`, say: 'minus the Laplacian of u equals f' },
    { name: 'Mean value', tex: R`u(\mathbf x_0)=\frac{1}{2\pi r}\oint u\,ds`, say: 'u at a point equals its average around any circle about it' },
    { name: 'Rectangle (top edge g)', tex: R`u=\sum_n b_n\frac{\sinh(n\pi y/a)}{\sinh(n\pi b/a)}\sin\frac{n\pi x}{a}`, say: 'u equals the sum of b n, sinh n pi y over a over sinh n pi b over a, times sine n pi x over a' },
    { name: 'Five-point stencil', tex: R`\nabla^2u\approx\frac{u_{i+1,j}+u_{i-1,j}+u_{i,j+1}+u_{i,j-1}-4u_{ij}}{h^2}`, say: 'the Laplacian is about the four neighbours minus 4 times the centre, over h squared' },
    { name: 'Point charge (3D)', tex: R`G(\mathbf x)=\frac{1}{4\pi\lvert\mathbf x\rvert}`, say: 'G equals 1 over 4 pi times the distance' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A metal plate has its top edge held at 100 °C, its right edge at 40 °C and the others at 0 °C. Long after, what is the temperature inside, and where is it hottest?',
      scene: hookScene,
      teaser: R`Once nothing changes, the heat equation leaves {{u_{xx}+u_{yy}=0|u x x plus u y y equals 0}}: the Laplace equation. Its solutions are as smooth and unbumpy as possible: every point is the average of its surroundings, so the hottest point is always on the edge, never inside (drag the surface). The centre of this plate is at exactly 35 °C, the average of the four edge temperatures.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: harmonic functions',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Laplace’s equation is the model elliptic PDE (3.6) and the long-time limit of heat flow (3.7). It needs the Laplacian and divergence from 1.10. Its discrete form is the biggest source of large sparse linear systems (2.10, 6.7–6.8), and finite elements (6.13) were built for it.' },
          ],
        },
        {
          id: 'where',
          title: 'Where it appears',
          blocks: [
            {
              type: 'list',
              items: [
                R`Steady heat: set {{u_t=0|u t equals 0}} in the heat equation.`,
                R`Electrostatics: the potential satisfies {{-\nabla^2\phi=\rho/\varepsilon_0|minus the Laplacian of phi equals rho over epsilon 0}} (Poisson), and Laplace where there is no charge.`,
                R`Gravity: {{\nabla^2\Phi=4\pi G\rho|the Laplacian of Phi equals 4 pi G rho}}.`,
                'Ideal fluid flow, soap films over a wire frame (small slopes), and the pressure equation in many flow solvers.',
              ],
            },
            { type: 'p', text: R`In every case, {{\nabla^2u=\nabla\cdot\nabla u|the Laplacian is the divergence of the gradient}} (1.10): the net outflow of the gradient. Laplace says no net outflow from any small region: everything that flows in flows out.` },
          ],
        },
        {
          id: 'mean',
          title: 'The mean value property',
          blocks: [
            { type: 'p', text: R`A [[harmonic-function|harmonic function]] equals its average around every circle centred inside the region: the [[mean-value-property|mean value property]]. The discrete version is clear from the stencil: {{u_C=\tfrac14(u_E+u_W+u_N+u_S)|u centre equals a quarter of the four neighbours}}.` },
            { type: 'p', text: R`Consequences: the [[maximum-principle|maximum principle]] (max and min lie on the boundary); uniqueness (the difference of two solutions with the same boundary values is harmonic with zero boundary, so it is zero); and stability (boundary data off by ε gives a solution off by at most ε). Laplace’s problem is well-posed.` },
          ],
        },
        {
          id: 'bvp',
          title: 'Boundary value problems',
          blocks: [
            { type: 'p', text: R`There is no time and no initial condition: the solution is set entirely by the [[boundary-value-problem|boundary data]], Dirichlet (u given) or Neumann (normal derivative given) on every part of the boundary. Changing the boundary anywhere changes the solution everywhere, a little: elliptic problems are global.` },
            { type: 'note', kind: 'pitfall', text: 'Pure Neumann (flux everywhere) needs the total flux to be zero, and then u is fixed only up to a constant, like the insulated rod (3.7).' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the mean value property, Jacobi iteration filling in a plate, and Poisson’s equation with two charges (in 3D at the end).', anims: [meanValueAnim(), jacobiAnim(), poissonAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-harm', prompt: 'Which function is harmonic?', answer: { kind: 'mc', options: ['x² + y²', 'x² − y²', 'x²y', 'sin x sin y'], correct: 1 }, explain: 'u_xx + u_yy = 2 − 2 = 0.' },
        { id: 'rc-max', prompt: 'Where is the maximum of a harmonic function on a closed region?', answer: { kind: 'mc', options: ['At the centre', 'On the boundary', 'Anywhere', 'At a critical point inside'], correct: 1 }, explain: 'The maximum principle.' },
        { id: 'rc-ic', prompt: 'How many initial conditions does Laplace’s equation need?', answer: { kind: 'mc', options: ['None, only boundary conditions', 'One', 'Two', 'One per edge'], correct: 0 }, explain: 'It has no time variable.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: exact solutions',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'rect',
          title: 'Separation on a rectangle',
          blocks: [
            { type: 'p', text: R`On {{[0,a]\times[0,b]|a by b rectangle}} with u = 0 on three sides and u = g(x) on the top, try {{u=X(x)Y(y)|u equals X times Y}}: {{X''/X=-Y''/Y=-\lambda|X double prime over X equals minus Y double prime over Y equals minus lambda}}. The zero side conditions give {{X_n=\sin(n\pi x/a)|X n equals sine n pi x over a}}; then {{Y''=(n\pi/a)^2Y|Y double prime equals n pi over a squared Y}} with {{Y(0)=0|Y of 0 equals 0}} gives {{Y_n=\sinh(n\pi y/a)|Y n equals sinh n pi y over a}}.` },
            { type: 'p', text: R`Match the top with a sine series of g: {{u=\sum b_n\frac{\sinh(n\pi y/a)}{\sinh(n\pi b/a)}\sin\frac{n\pi x}{a}|u equals the sum of b n sinh ratio sine n pi x over a}}. Each mode dies off exponentially away from the edge, faster for more wiggles: fine detail on the boundary is invisible deep inside.` },
          ],
        },
        {
          id: 'superposition',
          title: 'Superposition',
          blocks: [
            { type: 'p', text: 'With non-zero data on several sides, solve one side at a time (others at 0) and add. The same trick, using symmetry, shows the centre of a square is the average of its four edge values.' },
          ],
        },
        {
          id: 'poisson',
          title: 'Poisson and Green’s functions',
          blocks: [
            { type: 'p', text: R`[[poisson-eq|Poisson’s equation]] {{-\nabla^2u=f|minus the Laplacian of u equals f}} adds a source. In 1D, {{-u''=f|minus u double prime equals f}} with zero ends: for {{f=2|f equals 2}}, {{u=x(1-x)|u equals x times 1 minus x}}.` },
            { type: 'p', text: R`A unit point source gives the [[green-function|Green’s function]]: {{\frac1{4\pi r}|1 over 4 pi r}} in 3D (Coulomb and Newton), {{-\frac1{2\pi}\ln r|minus 1 over 2 pi log r}} in 2D. Any source is a sum of point sources, so {{u=\int G(\mathbf x-\mathbf y)f(\mathbf y)\,d\mathbf y|u equals the integral of G times f}}. Fast multipole methods evaluate this for millions of particles.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: plateLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A square plate has its top edge at 100 °C and the other three edges at 0 °C. What is the steady temperature at the exact centre?',
      answer: { kind: 'mc', options: ['50 °C', '33.3 °C', '25 °C', '0 °C'], correct: 2 },
      reveal: superposeReveal(),
      explain: 'Rotating the plate gives three more problems with the same centre value C. Adding all four gives every edge at 100, whose solution is 100 everywhere. Linearity: 4C = 100, so C = 25.',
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
          title: 'Discretising and solving',
          blocks: [
            { type: 'p', text: R`On an n × n grid the [[five-point-stencil|five-point stencil]] turns {{-\nabla^2u=f|minus the Laplacian of u equals f}} into a linear system {{A\mathbf u=\mathbf f|A u equals f}} with about n² unknowns, five non-zeros per row, symmetric positive definite (2.8). The error is {{O(h^2)|order h squared}}.` },
            {
              type: 'list',
              items: [
                'Sparse direct (2.10): exact up to rounding, fine to about a million unknowns in 2D.',
                R`[[jacobi-iteration|Jacobi]]: average the neighbours. Simple and parallel, but needs about {{n^2|n squared}} sweeps, since information crawls one cell per sweep.`,
                R`[[gauss-seidel|Gauss–Seidel]]: use new values immediately; about twice as fast. [[sor|SOR]] with {{\omega\approx2/(1+\sin(\pi/n))|omega about 2 over 1 plus sine pi over n}}: about n sweeps.`,
                'Conjugate gradients (6.8) with a good preconditioner, and multigrid (O(n²) total work, optimal), are what large codes use.',
              ],
            },
            { type: 'note', kind: 'compsci', text: 'Fast Poisson solvers: on a rectangle with constant coefficients, the sine transform diagonalises the stencil, giving an O(N log N) solve (5.x). Spectral weather models use this.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nimport scipy.sparse as sp\nfrom scipy.sparse.linalg import spsolve\n\nn = 64                                   # interior points per side\nh = 1 / (n + 1)\nx = np.linspace(h, 1 - h, n)\nX, Y = np.meshgrid(x, x, indexing='ij')\n\nT = sp.diags([-1, 2, -1], [-1, 0, 1], shape=(n, n)) / h**2   # -d2/dx2\nI = sp.identity(n)\nA = sp.kron(T, I) + sp.kron(I, T)        # -Laplacian, n^2 unknowns\n\nexact = np.sin(np.pi * X) * np.sin(np.pi * Y)\nf = 2 * np.pi**2 * exact                 # so -Lap(exact) = f\nu = spsolve(A.tocsc(), f.ravel()).reshape(n, n)\nprint(A.shape, A.nnz, np.abs(u - exact).max())   # 4096 unknowns, error about 2e-4", say: 'Build the 1D second-difference matrix, combine two copies with Kronecker products into the 2D minus Laplacian with 4096 unknowns and about 20 thousand non-zeros, and solve with a sparse direct solver. Against the exact solution sine pi x sine pi y the error is about 2 times 10 to the minus 4, the h squared discretisation error.' },
            { type: 'note', kind: 'python', text: 'sp.kron(T, I) + sp.kron(I, T) is the standard way to build 2D (and, with three terms, 3D) Laplacians from the 1D one.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Sign conventions: −∇²u = f makes A positive definite; ∇²u = f flips it.',
                'Forgetting to move known boundary values to the right-hand side.',
                'Building the matrix dense: 10⁶ unknowns would need 8 TB.',
                'Stopping Jacobi when the change per sweep is small: it moves so slowly that a small change does not mean a small error. Check the residual.',
                'Pure Neumann problems: singular matrix unless you fix the constant.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Incompressible flow solvers solve a Poisson equation for pressure at every time step; it dominates their run time.' },
            { type: 'p', text: 'Electronics: capacitance and field strength around conductors come from Laplace solves.' },
            { type: 'p', text: 'Image editing: Poisson blending pastes a region by matching gradients, solving a Poisson equation for seamless edges.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Laplace ∇²u = 0: steady states and potentials; Poisson adds a source.',
                'Harmonic functions equal their averages: maximum principle, uniqueness, well-posedness.',
                'Rectangles: sine × sinh series, plus superposition side by side.',
                'Point sources give Green’s functions: 1/(4πr) in 3D.',
                'Numerically: five-point stencil, sparse SPD systems; Jacobi is slow, SOR, CG and multigrid are fast.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve {{-u''=1|minus u double prime equals 1}} on {{[0,1]|0 to 1}} with {{u(0)=u(1)=0|u zero at both ends}}, then check one Jacobi sweep at the middle of a 3-point grid.`,
      lines: [
        { tex: R`u''=-1\Rightarrow u=-\tfrac{x^2}2+Ax+B`, say: 'u double prime equals minus 1, so u equals minus x squared over 2 plus A x plus B', why: 'Integrate twice.' },
        { tex: R`u(0)=0\Rightarrow B=0,\ \ u(1)=0\Rightarrow A=\tfrac12`, say: 'B equals 0 and A equals one half', why: 'Apply the boundary conditions.' },
        { tex: R`u=\tfrac12x(1-x),\quad u(\tfrac12)=\tfrac18`, say: 'u equals one half x times 1 minus x, and u at one half is one eighth', why: 'A parabola pinned at both ends.' },
        { tex: R`h=\tfrac12:\ u_1=\tfrac12(u_0+u_2+h^2f)=\tfrac12\cdot\tfrac14=\tfrac18`, say: 'with h equals one half, u 1 equals one half of u 0 plus u 2 plus h squared f, which is one eighth', why: 'The 1D Jacobi update; exact here because the solution is quadratic.' },
      ],
      takeaway: 'Poisson in 1D: integrate twice and fit the boundary. On a grid, each unknown is the neighbour average plus h²f over the number of neighbours.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-harm',
          prompt: R`Is {{u=e^x\cos y|u equals e to the x cosine y}} harmonic?`,
          answer: { kind: 'mc', options: ['Yes', 'No'], correct: 0 },
          hints: [R`{{u_{xx}=e^x\cos y|u x x equals e to the x cosine y}}.`, R`{{u_{yy}=-e^x\cos y|u y y equals minus e to the x cosine y}}.`, 'Add them.'],
          solution: [{ tex: R`u_{xx}+u_{yy}=e^x\cos y-e^x\cos y=0`, say: 'the sum is 0', why: 'It is the real part of e to the z, and every complex-analytic function gives harmonic functions (5.1).' }],
          solutionFinal: '0',
        },
        {
          id: 'yt-jac',
          prompt: R`An interior grid point of a Laplace problem has neighbours 1, 2, 3 and 4. What value does one Jacobi update give it?`,
          answer: { kind: 'numeric', value: 2.5, absTol: 1e-9 },
          hints: ['Laplace: no source term.', 'Average of the four neighbours.', '(1 + 2 + 3 + 4)/4.'],
          solution: [{ tex: R`\tfrac14(1+2+3+4)=2.5`, say: 'a quarter of 10 is 2.5', why: 'The discrete mean value property.' }],
          solutionFinal: '2.5',
          truth: 'Rational(1+2+3+4, 4)',
        },
        {
          id: 'yt-centre',
          prompt: R`A square plate has edges at 20, 40, 60 and 80 °C. What is the steady temperature at its centre?`,
          answer: { kind: 'numeric', value: 50, absTol: 1e-6 },
          hints: ['Superpose four one-edge problems.', 'Each edge contributes a quarter of its value at the centre.', '(20 + 40 + 60 + 80)/4.'],
          solution: [{ tex: R`\tfrac14(20+40+60+80)=50`, say: 'a quarter of 200 is 50', why: 'Symmetry and linearity.' }],
          solutionFinal: '50',
          truth: '(20 + 40 + 60 + 80)/4',
        },
        {
          id: 'yt-poisson1d',
          prompt: R`Solve {{-u''=2|minus u double prime equals 2}} on {{[0,1]|0 to 1}} with zero ends. What is {{u(0.5)|u at 0.5}}?`,
          answer: { kind: 'numeric', value: 0.25, absTol: 1e-9 },
          hints: [R`{{u=-x^2+Ax+B|u equals minus x squared plus A x plus B}}.`, 'B = 0, A = 1.', 'u = x(1 − x).'],
          solution: [{ tex: R`u=x(1-x),\ u(\tfrac12)=\tfrac14`, say: 'u equals x times 1 minus x, which is one quarter at one half', why: 'Integrate twice and fit the ends.' }],
          solutionFinal: '1/4',
          truth: 'Rational(1,2)*(1 - Rational(1,2))',
        },
        {
          id: 'yt-mean',
          prompt: R`{{u=xy|u equals x y}} is harmonic. What is its average over the circle of radius 1 centred at {{(2,3)|2, 3}}?`,
          answer: { kind: 'numeric', value: 6, absTol: 1e-9 },
          hints: ['Mean value property.', 'The average equals the centre value.', 'u(2, 3).'],
          solution: [{ tex: R`u(2,3)=6`, say: 'u at 2, 3 equals 6', why: 'No integral needed.' }],
          solutionFinal: '6',
          truth: 'integrate((2 + cos(t))*(3 + sin(t)), (t, 0, 2*pi)) / (2*pi)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-jacobi',
        title: 'One Jacobi sweep',
        prompt: 'Write `jacobi_sweep(U, F, h)` for −∇²u = f: return a new array equal to U on the boundary, and at interior points (U[i+1,j] + U[i−1,j] + U[i,j+1] + U[i,j−1] + h²F[i,j]) / 4. Use slicing; do not modify U.',
        starter: 'import numpy as np\n\ndef jacobi_sweep(U, F, h):\n    V = U.copy()\n    V[1:-1, 1:-1] = U[1:-1, 1:-1]\n    return V\n',
        solution: 'import numpy as np\n\ndef jacobi_sweep(U, F, h):\n    V = U.copy()\n    V[1:-1, 1:-1] = (U[2:, 1:-1] + U[:-2, 1:-1] + U[1:-1, 2:] + U[1:-1, :-2] + h * h * F[1:-1, 1:-1]) / 4\n    return V\n',
        tests: [
          'import numpy as np',
          'def test_fixed_point():',
          '    x = np.linspace(0, 1, 11)',
          '    X, Y = np.meshgrid(x, x, indexing="ij")',
          '    U = X**2 - Y**2',
          '    assert np.allclose(jacobi_sweep(U, np.zeros_like(U), 0.1), U)',
          'def test_converge():',
          '    n = 16',
          '    x = np.linspace(0, 1, n + 1)',
          '    X, Y = np.meshgrid(x, x, indexing="ij")',
          '    F = 2 * np.pi**2 * np.sin(np.pi * X) * np.sin(np.pi * Y)',
          '    U = np.zeros_like(F)',
          '    for _ in range(1500):',
          '        U = jacobi_sweep(U, F, 1 / n)',
          '    assert np.abs(U - np.sin(np.pi * X) * np.sin(np.pi * Y)).max() < 0.01',
          'def test_pure():',
          '    U = np.arange(25.0).reshape(5, 5)',
          '    V = jacobi_sweep(U, np.zeros_like(U), 1.0)',
          '    assert U[2, 2] == 12.0 and V is not U',
        ].join('\n'),
        hints: ['Neighbour slices: U[2:, 1:-1], U[:-2, 1:-1], U[1:-1, 2:], U[1:-1, :-2].', 'Add h²F at the interior.', 'Divide by 4 and write into a copy.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to build the 2D negative Laplacian with Kronecker products and solve a Poisson problem.',
      template: "import numpy as np\nimport scipy.sparse as sp\nfrom scipy.sparse.linalg import spsolve\nn = 30\nh = 1 / (n + 1)\nx = np.linspace(h, 1 - h, n)\nX, Y = np.meshgrid(x, x, indexing='ij')\nT = sp.diags([-1, 2, -1], [-1, 0, 1], shape=(n, n)) / h**2\nI = sp.identity(n)\nA = sp.kron(T, I) + sp.kron(⟦a⟧, ⟦b⟧)\nf = 2 * np.pi**2 * np.sin(np.pi * X) * np.sin(np.pi * Y)\nu = spsolve(A.tocsc(), f.ravel()).reshape(n, n)\n",
      blanks: [
        { id: 'a', answers: ['I'], check: 'exact', width: 2, hint: 'The second term acts on the other index.' },
        { id: 'b', answers: ['T'], check: 'exact', width: 2, hint: 'Second difference along y.' },
      ],
      tests: ['def test_solution():', '    exact = np.sin(np.pi * X) * np.sin(np.pi * Y)', '    assert np.abs(u - exact).max() < 2e-3'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Fluid dynamics', title: 'Pressure projection', text: 'Incompressible solvers solve a Poisson equation for pressure every step.' },
        { field: 'Electronics', title: 'Capacitance extraction', text: 'Laplace solves around chip wiring give capacitances for circuit timing.' },
        { field: 'Astrophysics', title: 'Gravity', text: 'Poisson solvers (often multigrid or FFT) give the gravitational field of galaxies and dark matter.' },
        { field: 'Graphics', title: 'Poisson image editing', text: 'Seamless cloning solves a Poisson equation with the pasted region’s gradients.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-centre',
          title: 'Centre of a square plate',
          difficulty: 'easy',
          prompt: 'Write `centre_value(top, bottom, left, right)` returning the steady temperature at the centre of a square plate with those edge temperatures.',
          starter: 'def centre_value(top, bottom, left, right):\n    return max(top, bottom, left, right)\n',
          solution: 'def centre_value(top, bottom, left, right):\n    return (top + bottom + left + right) / 4\n',
          tests: ['def test_values():', '    assert centre_value(100, 0, 0, 0) == 25', '    assert centre_value(20, 40, 60, 80) == 50'].join('\n'),
          hints: ['Superposition of four one-edge problems.', 'By symmetry each gives a quarter of its value at the centre.', 'Average.'],
        },
        {
          id: 'pb-resid',
          title: 'Residual',
          difficulty: 'easy',
          prompt: 'Write `residual(U, F, h)` returning the largest |∇²U + F| over interior points (five-point stencil), i.e. how far U is from solving −∇²u = f.',
          starter: 'import numpy as np\n\ndef residual(U, F, h):\n    return 0.0\n',
          solution: 'import numpy as np\n\ndef residual(U, F, h):\n    L = (U[2:, 1:-1] + U[:-2, 1:-1] + U[1:-1, 2:] + U[1:-1, :-2] - 4 * U[1:-1, 1:-1]) / h**2\n    return float(np.abs(L + F[1:-1, 1:-1]).max())\n',
          tests: ['import numpy as np', 'x = np.linspace(0, 1, 21)', 'X, Y = np.meshgrid(x, x, indexing="ij")', 'def test_exact():', '    assert residual(X**2 + Y**2, -4 * np.ones_like(X), 0.05) < 1e-9', 'def test_wrong():', '    assert abs(residual(X**2 + Y**2, np.zeros_like(X), 0.05) - 4) < 1e-9'].join('\n'),
          hints: ['Five-point stencil with slices.', 'Add F at the interior.', 'Max of the absolute value.'],
        },
        {
          id: 'pb-sor',
          title: 'SOR solver',
          difficulty: 'medium',
          prompt: 'Write `sor(F, h, omega, tol)` for −∇²u = f on the unit square with u = 0 on the boundary (F is (n+1)×(n+1)). Sweep Gauss–Seidel in place, over-relaxed by omega, until the largest change in a sweep is below tol. Return (U, sweeps).',
          starter: 'import numpy as np\n\ndef sor(F, h, omega, tol):\n    return np.zeros_like(F), 0\n',
          solution: 'import numpy as np\n\ndef sor(F, h, omega, tol):\n    U = np.zeros_like(F, dtype=float)\n    m = F.shape[0] - 1\n    sweeps = 0\n    while True:\n        change = 0.0\n        for i in range(1, m):\n            for j in range(1, m):\n                gs = (U[i + 1, j] + U[i - 1, j] + U[i, j + 1] + U[i, j - 1] + h * h * F[i, j]) / 4\n                d = omega * (gs - U[i, j])\n                U[i, j] += d\n                change = max(change, abs(d))\n        sweeps += 1\n        if change < tol or sweeps > 10000:\n            return U, sweeps\n',
          tests: [
            'import numpy as np',
            'n = 20',
            'x = np.linspace(0, 1, n + 1)',
            'X, Y = np.meshgrid(x, x, indexing="ij")',
            'F = 2 * np.pi**2 * np.sin(np.pi * X) * np.sin(np.pi * Y)',
            'def test_accuracy():',
            '    U, k = sor(F, 1 / n, 1.7, 1e-8)',
            '    assert np.abs(U - np.sin(np.pi * X) * np.sin(np.pi * Y)).max() < 5e-3',
            'def test_faster_than_gs():',
            '    _, k1 = sor(F, 1 / n, 1.0, 1e-6)',
            '    _, k2 = sor(F, 1 / n, 1.73, 1e-6)',
            '    assert k2 < k1 / 3',
          ].join('\n'),
          hints: ['Loop i, j over the interior, updating U in place.', 'Gauss–Seidel value gs, then U += ω(gs − U).', 'Track the largest |change| per sweep and stop below tol.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Partial Differential Equations: "Laplace’s Equation"', why: 'Separation of variables on rectangles and disks, with examples.' },
        { source: 'MIT OpenCourseWare 18.303 "Linear Partial Differential Equations"', item: 'Problem sets on Laplace and Poisson equations and Green’s functions', why: 'Practice with solutions.' },
        { source: 'Walter Strauss, "Partial Differential Equations: An Introduction"', item: 'Chapter 6 "Harmonic Functions" (Laplace equation, rectangles and cubes, Poisson’s formula)', why: 'Exercises on the maximum principle and separation of variables.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: where do the Laplace and Poisson equations come from, what is special about harmonic functions, and how are these equations solved on a computer? Use the words "boundary", "average" and "sparse".',
      quiz: [
        { id: 'qz-unique', prompt: 'Why is the solution of a Dirichlet Laplace problem unique?', answer: { kind: 'mc', options: ['The equation is linear and the maximum principle forces the difference of two solutions to be 0', 'Because of an initial condition', 'Because the domain is a square', 'It is not unique'], correct: 0 }, explain: 'The difference is harmonic with zero boundary values.' },
        { id: 'qz-jac', prompt: 'Jacobi on an n × n grid needs about how many sweeps to converge?', answer: { kind: 'mc', options: ['n', 'n²', 'log n', '1'], correct: 1 }, explain: 'Information moves one cell per sweep and must diffuse across.' },
        { id: 'qz-green', prompt: 'The 3D Green’s function of −∇² is…', answer: { kind: 'mc', options: ['1/(4πr)', 'ln r', 'e^(−r)', 'r²'], correct: 0 }, explain: 'Coulomb’s and Newton’s potential.' },
      ],
    },
  ],
};

export default topic;
