/**
 * Linear algebra 2.1 — Vectors.
 */
import type { AnimationDef, Item3D, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, scene } from '../../lib';

const R = String.raw;

const SQ = { size: [440, 440] as [number, number] };
const arrow = (a: Pt, b: Pt, role: SceneItem['role'], width = 3.5): SceneItem => ({ kind: 'segment', a, b, role, width, arrow: true });
const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const len = (u: number[]) => Math.sqrt(dot(u, u));

/** Deterministic PRNG (mulberry32) and standard normal samples. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normals(r: () => number, n: number): number[] {
  const out: number[] = [];
  while (out.length < n) {
    const u = Math.max(r(), 1e-12), v = r();
    const m = Math.sqrt(-2 * Math.log(u));
    out.push(m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v));
  }
  return out.slice(0, n);
}

// ------------------------------------------------------------------ animations

function comboAnim(): AnimationDef {
  const u: Pt = [2, 1], v: Pt = [-1, 2];
  const steps: [number, number][] = [[1, 0], [1, 1], [2, 1], [2, 1.5], [0.6, 1.8]];
  return anim(
    'combination',
    'Adding scaled arrows: linear combinations',
    steps.map(([a, b], k) => {
      const au: Pt = [a * u[0], a * u[1]];
      const w: Pt = [au[0] + b * v[0], au[1] + b * v[1]];
      return frame(
        scene([-3, 5], [-1, 6], [
          arrow([0, 0], u, 'q-x', 2),
          arrow([0, 0], v, 'q-t', 2),
          arrow([0, 0], au, 'q-x'),
          ...(b !== 0 ? [arrow(au, w, 'q-t')] : []),
          arrow([0, 0], w, 'result', 3),
          { kind: 'point', at: w, role: 'result', r: 4, label: `(${fmt(w[0], 3)}, ${fmt(w[1], 3)})`, labelDir: 'ne' },
        ], `${a} times u plus ${b} times v, drawn tip to tail.`, SQ),
        k === 0
          ? 'Two vectors: u equals (2, 1) in blue and v equals (minus 1, 2) in green. Start with 1 copy of u.'
          : k === steps.length - 1
            ? `Any mix works: ${a} u plus ${b} v lands at (${fmt(w[0], 3)}, ${fmt(w[1], 3)}). Because u and v point in different directions, the right mix reaches every point of the plane.`
            : `${a} u plus ${b} v: walk along u, then from its tip walk along v. The result lands at (${fmt(w[0], 3)}, ${fmt(w[1], 3)}).`,
        { tex: R`${a}\,\mathbf u+${b}\,\mathbf v=(${fmt(w[0], 3)},\ ${fmt(w[1], 3)})`, say: `${a} u plus ${b} v equals ${fmt(w[0], 3)}, ${fmt(w[1], 3)}` },
      );
    }),
  );
}

function projAnim(): AnimationDef {
  const u: Pt = [3, 0];
  const angles = [20, 50, 80, 90, 120, 160];
  return anim(
    'projection',
    'The dot product is a shadow',
    angles.map((deg) => {
      const t = (deg * Math.PI) / 180;
      const v: Pt = [2.5 * Math.cos(t), 2.5 * Math.sin(t)];
      const d0 = dot(u, v);
      const d = Math.abs(d0) < 1e-12 ? 0 : d0;
      const p: Pt = [d / 3, 0];
      return frame(
        scene([-3, 4], [-0.8, 3], [
          arrow([0, 0], u, 'q-x'),
          arrow([0, 0], v, 'q-t'),
          { kind: 'segment', a: v, b: p, role: 'muted', dash: true, width: 1.5 },
          { kind: 'segment', a: [0, 0], b: p, role: d >= 0 ? 'result' : 'error', width: 6 },
        ], `u along the x-axis and v at ${deg} degrees, with v's shadow on u.`, { size: [560, 320] }),
        deg === 90
          ? 'At 90 degrees the shadow vanishes: the dot product is 0. Perpendicular vectors have dot product 0.'
          : `v at ${deg} degrees. Its shadow on u has signed length ${fmt(d / 3, 3)}; times the length of u, 3, that is the dot product, ${fmt(d, 3)}.${d < 0 ? ' Past 90 degrees the shadow points backwards: negative.' : ''}`,
        { tex: R`\mathbf u\cdot\mathbf v=|\mathbf u||\mathbf v|\cos\theta=${fmt(d, 3)}`, say: `u dot v equals length u times length v times cos theta, which is ${fmt(d, 3)}` },
      );
    }),
  );
}

function crossAnim(): AnimationDef {
  const u = [2, 0, 0];
  const vs = [[0, 1.5, 0], [1, 1.5, 0], [1.5, 0.8, 0], [2, 0, 0]];
  return anim(
    'cross',
    'The cross product stands up from the plane',
    vs.map((v) => {
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const items: Item3D[] = [
        { kind: 'quad', corners: [[0, 0, 0], [u[0], u[1], u[2]], [u[0] + v[0], u[1] + v[1], 0], [v[0], v[1], v[2]]], role: 'q-a', opacity: 0.35 },
        { kind: 'arrow', from: [0, 0, 0], to: [u[0], u[1], u[2]], role: 'q-x', label: 'u' },
        { kind: 'arrow', from: [0, 0, 0], to: [v[0], v[1], v[2]], role: 'q-t', label: 'v' },
      ];
      if (len(c) > 1e-9) items.push({ kind: 'arrow', from: [0, 0, 0], to: [c[0], c[1], c[2]], role: 'result', label: 'u × v' });
      return frame(
        { ...scene([-0.5, 3.5], [-0.5, 2], [], `u along x, v in the x y plane, and their cross product.`), view3d: { z: [-0.2, 3.2], items, azimuth: -50, elevation: 22 } },
        len(c) < 1e-9
          ? 'When v points along u the parallelogram flattens to nothing, and so does the cross product: parallel vectors have cross product 0.'
          : `The cross product is perpendicular to both u and v, with length equal to the parallelogram’s area, ${fmt(len(c), 3)}. Drag to look from the side.`,
        { tex: R`\mathbf u\times\mathbf v=(${c.map((x) => fmt(x, 3)).join(',\\ ')})`, say: `u cross v equals ${c.map((x) => fmt(x, 3)).join(', ')}` },
      );
    }),
  );
}

function angleReveal(): AnimationDef {
  const dims = [2, 10, 100, 1000];
  const r = rng(11);
  return anim(
    'high-dim-angles',
    'Random directions in many dimensions',
    dims.map((d) => {
      const bins = new Array(18).fill(0);
      const pairs = 300;
      for (let k = 0; k < pairs; k++) {
        const a = normals(r, d), b = normals(r, d);
        const ang = (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b))))) * 180) / Math.PI;
        bins[Math.min(17, Math.floor(ang / 10))]++;
      }
      const items: SceneItem[] = bins.map((c, i) => ({ kind: 'rect', x: i * 10 + 0.5, y: 0, w: 9, h: c / pairs, role: 'q-a', opacity: 0.6 }));
      items.push({ kind: 'vline', x: 90, role: 'muted', dash: true, label: '90°' });
      return frame(
        scene([0, 180], [0, 1], items, `Histogram of angles between 300 pairs of random vectors in ${d} dimensions.`, { xLabel: 'angle (degrees)', yLabel: 'fraction' }),
        d === 2
          ? 'In 2 dimensions, the angle between two random directions is spread evenly from 0 to 180 degrees.'
          : d === 1000
            ? 'In 1000 dimensions, almost every pair is within a few degrees of perpendicular. High-dimensional space has room for an enormous number of nearly orthogonal directions.'
            : `In ${d} dimensions the angles bunch up around 90 degrees.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const vecLab: SandboxDef = {
  id: 'vector-lab',
  title: 'Two-vector playground',
  intro: R`Drag the tips of {{\mathbf u|u}} and {{\mathbf v|v}}. Read off their lengths, dot product and angle, and see the projection of {{\mathbf v|v}} onto {{\mathbf u|u}} or their sum.`,
  choices: [{ id: 'show', label: 'Show', init: 'proj', options: [{ value: 'proj', label: 'Projection of v onto u' }, { value: 'sum', label: 'Sum u + v' }, { value: 'diff', label: 'Difference v − u' }] }],
  points: [
    { id: 'u', label: 'tip of u', init: [3, 1], role: 'q-x', constrain: (p) => [Math.round(Math.max(-4, Math.min(4, p[0])) * 10) / 10, Math.round(Math.max(-4, Math.min(4, p[1])) * 10) / 10] },
    { id: 'v', label: 'tip of v', init: [1, 2.5], role: 'q-t', constrain: (p) => [Math.round(Math.max(-4, Math.min(4, p[0])) * 10) / 10, Math.round(Math.max(-4, Math.min(4, p[1])) * 10) / 10] },
  ],
  render: (s) => {
    const u = s.points.u, v = s.points.v;
    const nu = len(u), nv = len(v), d = dot(u, v);
    const ang = nu > 0 && nv > 0 ? (Math.atan2(Math.abs(u[0] * v[1] - u[1] * v[0]), d) * 180) / Math.PI : NaN;
    const items: SceneItem[] = [arrow([0, 0], u, 'q-x'), arrow([0, 0], v, 'q-t')];
    if (s.choices.show === 'proj' && nu > 0) {
      const p: Pt = [(d / (nu * nu)) * u[0], (d / (nu * nu)) * u[1]];
      items.push({ kind: 'segment', a: v, b: p, role: 'muted', dash: true, width: 1.5 }, { kind: 'segment', a: [0, 0], b: p, role: 'result', width: 6 });
    } else if (s.choices.show === 'sum') {
      items.push(arrow(u, [u[0] + v[0], u[1] + v[1]], 'q-t', 1.5), arrow([0, 0], [u[0] + v[0], u[1] + v[1]], 'result'));
    } else if (s.choices.show === 'diff') {
      items.push(arrow(u, v, 'result'));
    }
    const readouts: Readout[] = [
      { label: '|u|, |v|', value: `${fmt(nu, 4)}, ${fmt(nv, 4)}`, role: 'muted' },
      { label: 'u · v', value: fmt(d, 4), role: Math.abs(d) < 1e-9 ? 'done' : 'result' },
      { label: 'angle', value: Number.isFinite(ang) ? `${fmt(ang, 4)}°` : '—', role: 'q-a' },
      { label: 'shadow of v on u', value: nu > 0 ? fmt(d / nu, 4) : '—', role: 'result' },
    ];
    return { scene: scene([-5, 5], [-5, 5], items, `Vectors u to (${u[0]}, ${u[1]}) and v to (${v[0]}, ${v[1]}).`, SQ), readouts, note: Math.abs(d) < 1e-9 && nu > 0 && nv > 0 ? 'u · v = 0: the vectors are perpendicular.' : undefined };
  },
  tryThis: [
    'Make u · v exactly 0 without either vector being zero. What angle do you get?',
    'Keep v fixed and make u twice as long. What happens to u · v and to the shadow?',
    'Choose "Difference v − u": it is the arrow from u’s tip to v’s tip. Its length is the distance between the points.',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-0.5, 5], [-0.5, 4], [
  arrow([0, 0], [4, 0], 'q-x'),
  arrow([4, 0], [4, 3], 'q-t'),
  arrow([0, 0], [4, 3], 'result', 4),
  { kind: 'label', at: [2, -0.3], text: 'engine 4 m/s east', role: 'q-x', anchor: 'middle', size: 15 },
  { kind: 'label', at: [4.15, 1.5], text: 'current 3 m/s north', role: 'q-t', anchor: 'start', size: 15 },
  { kind: 'label', at: [1.6, 2.6], text: 'actual path?', role: 'active', anchor: 'middle', size: 22, hand: true },
], 'A boat pushed east by its engine and north by a current.', { size: [520, 420], grid: false, axes: false });

const topic: Topic = {
  id: 'la-vectors',
  course: 'linalg',
  number: '2.1',
  title: 'Vectors',
  blurb: 'Arrows and lists: dot product, projection, norms.',
  icon: '↗',
  prereqs: ['f-trig'],
  glossary: [
    { id: 'vector', term: 'Vector', def: 'An ordered list of numbers, like {{(3,4)|3, 4}}, pictured as an arrow from the origin. It has a length and a direction, but no fixed position.' },
    { id: 'scalar', term: 'Scalar', def: 'An ordinary number. Multiplying a vector by a scalar stretches it (and flips it if the scalar is negative).' },
    { id: 'norm', term: 'Norm (length)', def: 'The length of a vector, {{|\\mathbf v|=\\sqrt{v_1^2+\\dots+v_n^2}|the square root of the sum of squares}}. Other norms: the 1-norm (sum of absolute values) and the max-norm.' },
    { id: 'unit-vector', term: 'Unit vector', def: 'A vector of length 1, used to describe a pure direction: {{\\mathbf v/|\\mathbf v||v divided by its length}}.' },
    { id: 'linear-combination', term: 'Linear combination', def: 'A sum of scaled vectors, {{a\\mathbf u+b\\mathbf v|a u plus b v}}. The set of all of them is the span.' },
    { id: 'dot-product', term: 'Dot product', def: '{{\\mathbf u\\cdot\\mathbf v=u_1v_1+\\dots+u_nv_n=|\\mathbf u||\\mathbf v|\\cos\\theta|u dot v equals the sum of products, which equals the lengths times cos theta}}. Zero exactly when the vectors are perpendicular.' },
    { id: 'orthogonal', term: 'Orthogonal', def: 'Perpendicular: {{\\mathbf u\\cdot\\mathbf v=0|u dot v equals 0}}. The word works in any number of dimensions.' },
    { id: 'projection', term: 'Projection', def: 'The shadow of one vector on the line of another: {{\\frac{\\mathbf u\\cdot\\mathbf v}{\\mathbf u\\cdot\\mathbf u}\\mathbf u|u dot v over u dot u, times u}}.' },
    { id: 'cross-product', term: 'Cross product', def: 'For 3D vectors, {{\\mathbf u\\times\\mathbf v|u cross v}}: perpendicular to both, with length equal to the area of the parallelogram they span.' },
    { id: 'cosine-similarity', term: 'Cosine similarity', def: '{{\\cos\\theta=\\frac{\\mathbf u\\cdot\\mathbf v}{|\\mathbf u||\\mathbf v|}|cos theta equals u dot v over the product of the lengths}}: how aligned two vectors are, from −1 to 1, ignoring their lengths.' },
  ],
  formulas: [
    { name: 'Norm', tex: R`|\mathbf v|=\sqrt{v_1^2+v_2^2+\dots+v_n^2}`, say: 'the length of v is the square root of v 1 squared plus v 2 squared and so on' },
    { name: 'Dot product', tex: R`\mathbf u\cdot\mathbf v=\sum_i u_iv_i=|\mathbf u||\mathbf v|\cos\theta`, say: 'u dot v is the sum of u i v i, which equals length u times length v times cos theta' },
    { name: 'Projection', tex: R`\operatorname{proj}_{\mathbf u}\mathbf v=\frac{\mathbf u\cdot\mathbf v}{\mathbf u\cdot\mathbf u}\,\mathbf u`, say: 'the projection of v onto u is u dot v over u dot u, times u' },
    { name: 'Cross product', tex: R`\mathbf u\times\mathbf v=(u_2v_3-u_3v_2,\ u_3v_1-u_1v_3,\ u_1v_2-u_2v_1)`, say: 'u cross v equals u 2 v 3 minus u 3 v 2, u 3 v 1 minus u 1 v 3, u 1 v 2 minus u 2 v 1' },
    { name: 'Cauchy–Schwarz', tex: R`|\mathbf u\cdot\mathbf v|\le|\mathbf u|\,|\mathbf v|`, say: 'the size of u dot v is at most the product of the lengths' },
    { name: 'Triangle inequality', tex: R`|\mathbf u+\mathbf v|\le|\mathbf u|+|\mathbf v|`, say: 'the length of u plus v is at most the length of u plus the length of v' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A boat’s engine drives it east at 4 m/s while a current pushes it north at 3 m/s. Where does it actually go, and how fast?',
      scene: hookScene,
      teaser: R`At 5 m/s, about 37° north of east: add the two pushes tip to tail, then measure the result with Pythagoras, {{\sqrt{4^2+3^2}=5|root of 4 squared plus 3 squared, which is 5}}. Quantities with a direction add like arrows. Written as lists of numbers, the same arrows describe a pixel’s colour, a molecule’s position, or a data point with 1000 features.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: arrows and lists',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Linear algebra is the mathematics of many numbers at once. Almost every large computation in science, from simulating a bridge to training a neural network, ends up as operations on vectors and matrices.' },
            { type: 'p', text: 'This topic needs only trigonometry (0.4). Everything in Course 2 builds on it, as do gradients and vector calculus (1.9, 1.11), statistics with many variables (Course 4) and machine learning (Course 10).' },
            { type: 'note', kind: 'compsci', text: 'In code a vector is just an array. NumPy operations on whole arrays run as fast compiled loops, which is why scientific Python is written in terms of vectors.' },
          ],
        },
        {
          id: 'what',
          title: 'Two pictures of one idea',
          blocks: [
            { type: 'p', text: R`A [[vector]] is a list of numbers, {{\mathbf v=(3,4)|v equals 3, 4}}, and also an arrow from the origin to the point {{(3,4)|3, 4}}. The arrow picture gives intuition in 2D and 3D; the list picture works in any number of dimensions.` },
            { type: 'p', text: R`Bold letters mark vectors; plain letters are [[scalar|scalars]] (numbers). In {{n|n}} dimensions a vector has {{n|n}} components: {{\mathbf v=(v_1,\dots,v_n)|v equals v 1 up to v n}}. The set of all of them is called {{\mathbb R^n|R n}}.` },
          ],
        },
        {
          id: 'ops',
          title: 'Adding and scaling',
          blocks: [
            { type: 'p', text: R`Add component by component: {{(2,1)+(-1,2)=(1,3)|2, 1 plus minus 1, 2 equals 1, 3}}. As arrows: place the second at the tip of the first. Multiply by a scalar component by component: {{3(2,1)=(6,3)|3 times 2, 1 equals 6, 3}}, three times as long in the same direction.` },
            { type: 'p', text: R`A [[linear-combination|linear combination]] mixes vectors with weights: {{a\mathbf u+b\mathbf v|a u plus b v}}. Asking which weights reach a given target is the central question of Course 2.` },
          ],
        },
        {
          id: 'length',
          title: 'Length and direction',
          blocks: [
            { type: 'p', text: R`The [[norm]] (length) comes from Pythagoras, in any dimension:` },
            { type: 'eq', eq: { tex: R`|\mathbf v|=\sqrt{v_1^2+v_2^2+\dots+v_n^2}`, say: 'the length of v is the square root of the sum of the squares of its components', label: 'Euclidean norm' } },
            { type: 'p', text: R`{{|(3,4,12)|=\sqrt{9+16+144}=13|the length of 3, 4, 12 is root 169, which is 13}}. Dividing by the length gives a [[unit-vector|unit vector]], a pure direction: {{(3,4)/5=(0.6,0.8)|3, 4 over 5 equals 0.6, 0.8}}. The distance between two points is the length of their difference.` },
          ],
        },
        {
          id: 'data',
          title: 'Vectors as data',
          blocks: [
            { type: 'p', text: 'A patient described by (age, weight, blood pressure) is a vector in 3D. An image of 28 × 28 pixels is a vector in 784 dimensions. "Similar" data points are nearby vectors, so lengths, distances and angles become tools for comparing data.' },
            { type: 'note', kind: 'pitfall', text: 'Adding vectors only makes sense when their components mean the same things in the same units. (Age + weight) is not a meaningful number.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: linear combinations tip to tail, the dot product as a shadow, and the cross product in 3D (drag to rotate).', anims: [comboAnim(), projAnim(), crossAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-len', prompt: R`What is {{|(6,8)|\,|the length of 6, 8}}?`, answer: { kind: 'numeric', value: 10, absTol: 1e-9 }, explain: R`{{\sqrt{36+64}=10|root of 36 plus 64, which is 10}}.` },
        { id: 'rc-add', prompt: R`What is the second component of {{2(1,3)-(4,1)|2 times 1, 3 minus 4, 1}}?`, answer: { kind: 'numeric', value: 5, absTol: 1e-9 }, explain: R`{{(2,6)-(4,1)=(-2,5)|2, 6 minus 4, 1 equals minus 2, 5}}.` },
        { id: 'rc-unit', prompt: R`Which is a unit vector?`, answer: { kind: 'mc', options: ['(1, 1)', '(0.6, 0.8)', '(0.5, 0.5)', '(2, 0)'], correct: 1 }, explain: R`{{0.36+0.64=1|0.36 plus 0.64 equals 1}}.` },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: dot and cross products',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'dot',
          title: 'The dot product',
          blocks: [
            { type: 'p', text: R`Multiply matching components and add: {{(1,2,3)\cdot(4,-5,6)=4-10+18=12|1, 2, 3 dot 4, minus 5, 6 equals 12}}. The result is a scalar. Geometrically it is the length of {{\mathbf u|u}} times the signed length of {{\mathbf v|v}}’s shadow on it:` },
            { type: 'eq', eq: { tex: R`\mathbf u\cdot\mathbf v=|\mathbf u|\,|\mathbf v|\cos\theta`, say: 'u dot v equals length u times length v times cos theta', label: 'geometric form' } },
            { type: 'p', text: R`So {{\mathbf v\cdot\mathbf v=|\mathbf v|^2|v dot v is the length squared}}, and the angle between two vectors is {{\cos\theta=\frac{\mathbf u\cdot\mathbf v}{|\mathbf u||\mathbf v|}|cos theta equals u dot v over the product of lengths}}. That ratio is the [[cosine-similarity|cosine similarity]] used to compare documents and embeddings.` },
          ],
        },
        {
          id: 'orth',
          title: 'Orthogonality',
          blocks: [
            { type: 'p', text: R`Vectors are [[orthogonal]] when {{\mathbf u\cdot\mathbf v=0|u dot v equals 0}}: perpendicular, in any dimension. {{(1,2,-1)|1, 2, minus 1}} and {{(3,-1,1)|3, minus 1, 1}} are orthogonal because {{3-2-1=0|3 minus 2 minus 1 equals 0}}.` },
            { type: 'p', text: 'Orthogonal directions are independent in a strong sense: moving along one doesn’t move you at all along the other. Topic 2.6 builds whole coordinate systems from them.' },
          ],
        },
        {
          id: 'proj',
          title: 'Projection',
          blocks: [
            { type: 'p', text: R`The [[projection|projection]] of {{\mathbf v|v}} onto the line through {{\mathbf u|u}} is its shadow: the closest point to {{\mathbf v|v}} on that line.` },
            { type: 'eq', eq: { tex: R`\operatorname{proj}_{\mathbf u}\mathbf v=\frac{\mathbf u\cdot\mathbf v}{\mathbf u\cdot\mathbf u}\,\mathbf u`, say: 'the projection of v onto u equals u dot v over u dot u, times u', label: 'projection' } },
            { type: 'p', text: R`What is left, {{\mathbf v-\operatorname{proj}_{\mathbf u}\mathbf v|v minus its projection}}, is orthogonal to {{\mathbf u|u}}. Splitting a vector into "along" and "across" parts like this is the idea behind least squares (2.6).` },
          ],
        },
        {
          id: 'cross',
          title: 'The cross product (3D only)',
          blocks: [
            { type: 'p', text: R`For 3D vectors, the [[cross-product|cross product]] {{\mathbf u\times\mathbf v|u cross v}} is a vector perpendicular to both, with length {{|\mathbf u||\mathbf v|\sin\theta|length u times length v times sine theta}}, the area of their parallelogram. Its direction follows the right-hand rule.` },
            { type: 'eq', eq: { tex: R`\mathbf u\times\mathbf v=(u_2v_3-u_3v_2,\ u_3v_1-u_1v_3,\ u_1v_2-u_2v_1)`, say: 'u cross v equals u 2 v 3 minus u 3 v 2, u 3 v 1 minus u 1 v 3, u 1 v 2 minus u 2 v 1', label: 'components' } },
            { type: 'p', text: R`It gives normals to surfaces (for lighting in graphics), torque {{\boldsymbol\tau=\mathbf r\times\mathbf F|tau equals r cross F}}, and the magnetic force on a moving charge. Note {{\mathbf v\times\mathbf u=-\mathbf u\times\mathbf v|v cross u equals minus u cross v}}.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: vecLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Pick two random directions in 1000-dimensional space (each component an independent bell-curve number). What is the angle between them, typically?',
      answer: { kind: 'mc', options: ['Anything from 0° to 180°, evenly', 'Close to 0°', 'Close to 90°', 'Close to 180°'], correct: 2 },
      reveal: angleReveal(),
      explain: R`The dot product is a sum of 1000 random terms of both signs, which mostly cancel: it grows like {{\sqrt{1000}|root 1000}}, while the lengths multiply to about 1000. So {{\cos\theta\approx\pm1/\sqrt{1000}\approx\pm0.03|cos theta is about plus or minus 0.03}}, within 2° of perpendicular. Intuition from 2D and 3D misleads in high dimensions; trust the algebra.`,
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
            { type: 'p', text: R`A dot product or norm of {{n|n}}-vectors costs about {{2n|2 n}} operations. That is cheap, but it is done billions of times, so libraries use vectorised hardware instructions (BLAS).` },
            { type: 'p', text: R`Squaring can overflow: {{|(10^{200},10^{200})|\,|the length of 10 to the 200, 10 to the 200}} overflows if computed naively, though the answer is fine. Library norms (np.linalg.norm, math.hypot) rescale to avoid this.` },
            { type: 'p', text: R`Angles from {{\arccos|arc cos}} are inaccurate for nearly parallel vectors, because {{\cos\theta\approx1-\theta^2/2|cos theta is about 1 minus theta squared over 2}} and the small part is lost to rounding. Use {{\theta=\operatorname{atan2}(|\mathbf u\times\mathbf v|,\ \mathbf u\cdot\mathbf v)|theta equals atan2 of the cross length and the dot product}} instead.` },
            { type: 'note', kind: 'compsci', text: 'The 1-norm (sum of absolute values) and the max-norm are also common: the 1-norm in sparse regression, the max-norm for "worst error anywhere" in simulations.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nu = np.array([1.0, 2.0, 2.0])\nv = np.array([2.0, -1.0, 2.0])\nprint(u + v, 3 * u)                  # [3. 1. 4.] [3. 6. 6.]\nprint(u @ v, np.dot(u, v))            # 4.0 4.0\nprint(np.linalg.norm(u))              # 3.0\nprint(np.degrees(np.arccos(u @ v / (np.linalg.norm(u) * np.linalg.norm(v)))))  # 63.61...\nprint(np.cross(u, v))                 # [ 6.  2. -5.]\nprint(np.linalg.norm([3, 4], 1), np.linalg.norm([3, 4], np.inf))  # 7.0 4.0", say: 'numpy arrays add and scale component by component. The at sign and np dot give the dot product, 4. The norm of 1, 2, 2 is 3. The angle is about 63.6 degrees. np cross gives 6, 2, minus 5. The 1-norm of 3, 4 is 7 and the max-norm is 4.' },
            { type: 'note', kind: 'python', text: 'Use np.array, not Python lists: [1, 2] + [3, 4] concatenates lists into [1, 2, 3, 4], while arrays add.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Adding Python lists and getting concatenation instead of a sum.',
                'Forgetting to normalise before using a vector as a direction.',
                'Projecting with u·v / |u| (that is the shadow’s length) when the projected vector is wanted.',
                'Expecting a cross product in 2D or in 10 dimensions: it is a 3D tool.',
                'Trusting 2D intuition about angles and distances in high dimensions.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Physics engines store positions, velocities and forces as 3D vectors, and update them every time step with vector arithmetic.' },
            { type: 'p', text: 'Search engines and language models represent words and documents as vectors; similar meanings have high cosine similarity.' },
            { type: 'p', text: 'Graphics pipelines use dot products for lighting (brightness ∝ normal · light direction) and cross products to compute surface normals.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A vector is a list of numbers and an arrow; add and scale component by component.',
                R`Length {{|\mathbf v|=\sqrt{\mathbf v\cdot\mathbf v}|length v equals root of v dot v}}; divide by it to get a unit vector.`,
                R`{{\mathbf u\cdot\mathbf v=|\mathbf u||\mathbf v|\cos\theta|u dot v equals lengths times cos theta}}; zero means orthogonal.`,
                'Projection splits a vector into a part along u and a part orthogonal to u.',
                'The cross product (3D) is perpendicular to both, with length equal to the parallelogram area.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Find the angle between {{\mathbf u=(1,2,2)|u equals 1, 2, 2}} and {{\mathbf v=(2,-1,2)|v equals 2, minus 1, 2}}, and the projection of {{\mathbf v|v}} onto {{\mathbf u|u}}.`,
      lines: [
        { tex: R`\mathbf u\cdot\mathbf v=2-2+4=4`, say: 'u dot v equals 2 minus 2 plus 4, which is 4', why: 'Multiply matching components and add.' },
        { tex: R`|\mathbf u|=\sqrt{1+4+4}=3,\quad|\mathbf v|=\sqrt{4+1+4}=3`, say: 'both lengths are 3', why: 'Pythagoras in 3D.' },
        { tex: R`\cos\theta=\frac{4}{3\cdot3}=\frac49\ \Rightarrow\ \theta\approx63.6^\circ`, say: 'cos theta equals 4 ninths, so theta is about 63.6 degrees', why: 'Geometric form of the dot product.' },
        { tex: R`\operatorname{proj}_{\mathbf u}\mathbf v=\frac49(1,2,2)=\Big(\tfrac49,\tfrac89,\tfrac89\Big)`, say: 'the projection equals 4 ninths times 1, 2, 2', why: 'u·v / u·u = 4/9.' },
      ],
      takeaway: 'Dot product first; it gives both the angle (with the lengths) and the projection (divided by u·u).',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-norm',
          prompt: R`What is the length of {{(3,4,12)|3, 4, 12}}?`,
          answer: { kind: 'numeric', value: 13, absTol: 1e-9 },
          hints: ['Square each component.', R`{{9+16+144|9 plus 16 plus 144}}.`, R`{{\sqrt{169}|root 169}}.`],
          solution: [{ tex: R`\sqrt{9+16+144}=\sqrt{169}=13`, say: 'root 169, which is 13', why: 'Pythagoras in 3D.' }],
          solutionFinal: '13',
          truth: 'sqrt(3**2 + 4**2 + 12**2)',
        },
        {
          id: 'yt-dot',
          prompt: R`Compute {{(1,2,3)\cdot(4,-5,6)|1, 2, 3 dot 4, minus 5, 6}}.`,
          answer: { kind: 'numeric', value: 12, absTol: 1e-9 },
          hints: ['Multiply matching components.', '4, −10, 18.', 'Add them.'],
          solution: [{ tex: R`4-10+18=12`, say: '4 minus 10 plus 18, which is 12', why: 'Sum of products.' }],
          solutionFinal: '12',
          truth: '1*4 + 2*(-5) + 3*6',
        },
        {
          id: 'yt-angle',
          prompt: R`What is the angle between {{(1,0)|1, 0}} and {{(1,1)|1, 1}}, in degrees?`,
          answer: { kind: 'numeric', value: 45, absTol: 1e-6 },
          hints: [R`Dot product: 1.`, R`Lengths: 1 and {{\sqrt2|root 2}}.`, R`{{\cos\theta=1/\sqrt2|cos theta equals 1 over root 2}}.`],
          solution: [{ tex: R`\cos\theta=\frac{1}{1\cdot\sqrt2}\Rightarrow\theta=45^\circ`, say: 'cos theta equals 1 over root 2, so theta is 45 degrees', why: 'cos 45° = √2/2.' }],
          solutionFinal: '45',
          truth: 'acos(1/sqrt(2)) * 180 / pi',
        },
        {
          id: 'yt-shadow',
          prompt: R`What is the length of the projection (shadow) of {{(3,4)|3, 4}} onto the direction {{(1,1)|1, 1}}?`,
          answer: { kind: 'numeric', value: 7 / Math.SQRT2, relTol: 1e-6 },
          hints: [R`Shadow length {{=\frac{\mathbf u\cdot\mathbf v}{|\mathbf u|}|equals u dot v over the length of u}}.`, R`{{(1,1)\cdot(3,4)=7|1, 1 dot 3, 4 equals 7}}.`, R`Divide by {{\sqrt2|root 2}}.`],
          solution: [{ tex: R`\frac{7}{\sqrt2}\approx4.950`, say: '7 over root 2, about 4.950', why: 'Dot product divided by the length of the direction vector.' }],
          solutionFinal: '7/sqrt(2)',
          truth: '(1*3 + 1*4) / sqrt(2)',
        },
        {
          id: 'yt-area',
          prompt: R`What is the area of the parallelogram spanned by {{(1,2,0)|1, 2, 0}} and {{(3,1,0)|3, 1, 0}}?`,
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['It is the length of the cross product.', R`Both lie in the xy-plane, so the cross product is {{(0,0,u_1v_2-u_2v_1)|0, 0, u 1 v 2 minus u 2 v 1}}.`, R`{{1\cdot1-2\cdot3=-5|1 times 1 minus 2 times 3 equals minus 5}}.`],
          solution: [{ tex: R`\mathbf u\times\mathbf v=(0,0,-5),\ \ |\mathbf u\times\mathbf v|=5`, say: 'u cross v equals 0, 0, minus 5, with length 5', why: 'The sign only says the turn from u to v is clockwise.' }],
          solutionFinal: '5',
          truth: 'Abs(1*1 - 2*3)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-project',
        title: 'Projection onto a line',
        prompt: 'Write `project(v, u)` returning the projection of `v` onto the line through `u`, as a list of floats. Both are lists of the same length. Raise `ValueError` if u is the zero vector.',
        starter: 'def project(v, u):\n    d = sum(a * b for a, b in zip(u, v))\n    return [d * a for a in u]\n',
        solution: 'def project(v, u):\n    uu = sum(a * a for a in u)\n    if uu == 0:\n        raise ValueError("zero direction")\n    c = sum(a * b for a, b in zip(u, v)) / uu\n    return [c * a for a in u]\n',
        tests: [
          'def close(a, b):',
          '    return all(abs(x - y) < 1e-12 for x, y in zip(a, b))',
          'def test_simple():',
          '    assert close(project([2, 3], [1, 0]), [2, 0])',
          'def test_3d():',
          '    assert close(project([2, -1, 2], [1, 2, 2]), [4 / 9, 8 / 9, 8 / 9])',
          'def test_residual_orthogonal():',
          '    v, u = [3.0, 1.0, -2.0], [1.0, 1.0, 1.0]',
          '    p = project(v, u)',
          '    r = [a - b for a, b in zip(v, p)]',
          '    assert abs(sum(a * b for a, b in zip(r, u))) < 1e-12',
          'def test_zero():',
          '    try:',
          '        project([1, 2], [0, 0])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['The coefficient is (u·v)/(u·u), not just u·v.', 'Check u·u == 0 before dividing.', 'Multiply u by the coefficient.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in a cosine-similarity function with NumPy.',
      template: 'import numpy as np\n\ndef cosine(u, v):\n    return np.⟦dot⟧(u, v) / (np.linalg.⟦norm⟧(u) * np.linalg.norm(v))\n',
      blanks: [
        { id: 'dot', answers: ['dot', 'inner', 'vdot'], check: 'exact', width: 5, hint: 'Sum of products of matching components.' },
        { id: 'norm', answers: ['norm'], check: 'exact', width: 5, hint: 'The length of a vector.' },
      ],
      tests: ['def test_values():', '    assert abs(cosine(np.array([1.0, 0.0]), np.array([1.0, 1.0])) - 2 ** -0.5) < 1e-12', '    assert abs(cosine(np.array([1.0, 2.0]), np.array([-2.0, 1.0]))) < 1e-12', '    assert abs(cosine(np.array([1.0, 2.0, 3.0]), np.array([2.0, 4.0, 6.0])) - 1) < 1e-12'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Physics engines', title: 'State as vectors', text: 'Positions, velocities and forces of every body are 3D vectors updated each time step.' },
        { field: 'Search and language models', title: 'Embeddings', text: 'Documents and words become vectors; the closest ones by cosine similarity are returned as matches.' },
        { field: 'Computer graphics', title: 'Lighting', text: 'Brightness of a surface is proportional to the dot product of its normal with the light direction; normals come from cross products.' },
        { field: 'Robotics', title: 'Torque and work', text: 'Torque is r × F and work is F · d: the two products appear in every mechanics calculation.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-norms',
          title: 'Three norms',
          difficulty: 'easy',
          prompt: 'Write `norm(v, p)` for p = 1 (sum of absolute values), p = 2 (Euclidean) and p = "inf" (largest absolute value).',
          starter: 'def norm(v, p):\n    return sum(v)\n',
          solution: 'import math\n\ndef norm(v, p):\n    if p == 1:\n        return sum(abs(x) for x in v)\n    if p == 2:\n        return math.sqrt(sum(x * x for x in v))\n    if p == "inf":\n        return max(abs(x) for x in v)\n    raise ValueError(p)\n',
          tests: ['def test_values():', '    assert norm([3, -4], 1) == 7', '    assert norm([3, -4], 2) == 5', '    assert norm([3, -4], "inf") == 4'].join('\n'),
          hints: ['Use abs() for the 1-norm and the max-norm.', 'The 2-norm is the square root of the sum of squares.', 'Return a different formula for each p.'],
        },
        {
          id: 'pb-cross',
          title: 'Cross product',
          difficulty: 'easy',
          prompt: 'Write `cross(u, v)` for 3D vectors given as lists, returning a list.',
          starter: 'def cross(u, v):\n    return [0, 0, 0]\n',
          solution: 'def cross(u, v):\n    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]\n',
          tests: ['def test_axes():', '    assert cross([1, 0, 0], [0, 1, 0]) == [0, 0, 1]', 'def test_general():', '    assert cross([1, 2, 2], [2, -1, 2]) == [6, 2, -5]', 'def test_anti():', '    assert cross([2, -1, 2], [1, 2, 2]) == [-6, -2, 5]'].join('\n'),
          hints: ['Use the component formula from the lesson.', 'Each component skips its own index.', 'Check: x × y should be z.'],
        },
        {
          id: 'pb-angle',
          title: 'An accurate angle',
          difficulty: 'medium',
          prompt: 'Write `angle(u, v)` for 3D vectors returning the angle in radians, accurate even for nearly parallel vectors. Use atan2(|u × v|, u · v) rather than acos.',
          starter: 'import math\n\ndef angle(u, v):\n    d = sum(a * b for a, b in zip(u, v))\n    nu = math.sqrt(sum(a * a for a in u)); nv = math.sqrt(sum(b * b for b in v))\n    return math.acos(max(-1.0, min(1.0, d / (nu * nv))))\n',
          solution: 'import math\n\ndef angle(u, v):\n    c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]\n    d = sum(a * b for a, b in zip(u, v))\n    return math.atan2(math.sqrt(sum(x * x for x in c)), d)\n',
          tests: ['import math', 'def test_right():', '    assert abs(angle([1, 0, 0], [0, 2, 0]) - math.pi / 2) < 1e-15', 'def test_tiny():', '    a = angle([1.0, 0.0, 0.0], [1.0, 1e-9, 0.0])', '    assert abs(a - 1e-9) < 1e-18, a', 'def test_opposite():', '    assert abs(angle([1, 1, 0], [-2, -2, 0]) - math.pi) < 1e-15'].join('\n'),
          hints: ['acos(0.9999999999999999…) loses the tiny angle completely.', '|u × v| = |u||v| sin θ and u · v = |u||v| cos θ.', 'atan2(sin-part, cos-part) is accurate everywhere.'],
        },
      ],
      outside: [
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 1 "Vectors, what even are they?", chapter 9 "Dot products and duality", chapter 10 "Cross products"', why: 'The geometric pictures behind this topic.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Vectors and spaces": vectors, linear combinations and spans, dot and cross products', why: 'Practice exercises with hints.' },
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Introduction to Linear Algebra, chapter 1 "Introduction to Vectors" and its problem sets', why: 'Classic problems with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a vector, what does the dot product measure, and how do you project one vector onto another? Use the words "length", "orthogonal" and "shadow".',
      quiz: [
        { id: 'qz-orth', prompt: R`For which {{k|k}} are {{(2,k)|2, k}} and {{(3,-6)|3, minus 6}} orthogonal?`, answer: { kind: 'numeric', value: 1, absTol: 1e-9 }, explain: R`{{6-6k=0|6 minus 6 k equals 0}}, so {{k=1|k equals 1}}.` },
        { id: 'qz-sign', prompt: 'The dot product of two vectors is negative. The angle between them is…', answer: { kind: 'mc', options: ['Less than 90°', 'Exactly 90°', 'More than 90°', 'Exactly 180°'], correct: 2 }, explain: 'cos θ < 0 means θ is between 90° and 180°.' },
        { id: 'qz-cross', prompt: 'u × v is…', answer: { kind: 'mc', options: ['A scalar', 'Perpendicular to both u and v', 'Parallel to u', 'Equal to v × u'], correct: 1 }, explain: 'It is a vector perpendicular to both; v × u = −(u × v).' },
      ],
    },
  ],
};

export default topic;
