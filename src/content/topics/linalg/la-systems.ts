/**
 * Linear algebra 2.3 — Solving linear systems.
 */
import type { AnimationDef, Item3D, P3, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, sayNum, scene } from '../../lib';
import { arrow, eliminationSteps, texMat } from '../../linalg';

const R = String.raw;
const SQ = { size: [440, 440] as [number, number] };

/** The line a x + b y = c as a scene item (vertical lines handled). */
function lineItem(a: number, b: number, c: number, role: SceneItem['role'], width = 3): SceneItem {
  if (Math.abs(b) > 1e-12) return { kind: 'line', through: [0, c / b], slope: -a / b, role, width };
  if (Math.abs(a) > 1e-12) return { kind: 'vline', x: c / a, role };
  return { kind: 'label', at: [0, 0], text: '0 = ' + fmt(c, 3), role };
}

// ------------------------------------------------------------------ animations

function casesAnim(): AnimationDef {
  const cases: [number[], number[], string, string][] = [
    [[1, 1, 4], [1, -1, 0], 'Two lines that cross: exactly one point (2, 2) is on both. One solution.', 'Lines x plus y equals 4 and x minus y equals 0 crossing at 2, 2.'],
    [[1, 1, 4], [1, 1, 1], 'Same slope, different heights: the lines are parallel and never meet. No solution.', 'Parallel lines x plus y equals 4 and x plus y equals 1.'],
    [[1, 1, 4], [2, 2, 8], 'The second equation is twice the first: the same line. Every point on it is a solution: infinitely many.', 'The lines x plus y equals 4 and 2 x plus 2 y equals 8, which coincide.'],
  ];
  return anim(
    'three-cases',
    'One, none, or infinitely many',
    cases.map(([e1, e2, cap, alt], k) =>
      frame(
        scene([-1, 5], [-1, 5], [lineItem(e1[0], e1[1], e1[2], 'q-x', 4), lineItem(e2[0], e2[1], e2[2], 'q-t', k === 2 ? 2 : 3), ...(k === 0 ? [{ kind: 'point' as const, at: [2, 2] as Pt, role: 'result' as const, r: 7 }] : [])], alt, SQ),
        cap,
        { tex: R`\begin{cases}${e1[0] === 1 ? '' : e1[0]}x${e1[1] < 0 ? '-' : '+'}${Math.abs(e1[1]) === 1 ? '' : Math.abs(e1[1])}y=${e1[2]}\\${e2[0] === 1 ? '' : e2[0]}x${e2[1] < 0 ? '-' : '+'}${Math.abs(e2[1]) === 1 ? '' : Math.abs(e2[1])}y=${e2[2]}\end{cases}`, say: k === 0 ? 'x plus y equals 4 and x minus y equals 0' : k === 1 ? 'x plus y equals 4 and x plus y equals 1' : 'x plus y equals 4 and 2 x plus 2 y equals 8' },
      ),
    ),
  );
}

function eliminateAnim(): AnimationDef {
  // 2x + y = 5 ; 4x - y = 7  ->  solution (2, 1)
  return anim(
    'eliminate-2d',
    'Elimination keeps the crossing point',
    [
      frame(
        scene([-1, 4], [-2, 4], [lineItem(2, 1, 5, 'q-x'), lineItem(4, -1, 7, 'q-t'), { kind: 'point', at: [2, 1], role: 'result', r: 6 }], 'Lines 2 x plus y equals 5 and 4 x minus y equals 7 crossing at 2, 1.', SQ),
        'Two equations, two lines, crossing at (2, 1).',
        { tex: R`\left(\begin{array}{cc|c}2&1&5\\4&-1&7\end{array}\right)`, say: 'the augmented matrix 2, 1, 5; 4, minus 1, 7' },
      ),
      frame(
        scene([-1, 4], [-2, 4], [lineItem(2, 1, 5, 'q-x'), lineItem(4, -1, 7, 'muted', 1.5), lineItem(0, -3, -3, 'q-t'), { kind: 'point', at: [2, 1], role: 'result', r: 6 }], 'The second line replaced by the horizontal line y equals 1.', SQ),
        'Subtract 2 times row 1 from row 2. The new second equation, minus 3 y equals minus 3, has no x: its line is horizontal. It still passes through (2, 1), because both old equations hold there.',
        { tex: R`\left(\begin{array}{cc|c}2&1&5\\0&-3&-3\end{array}\right)`, say: 'the augmented matrix 2, 1, 5; 0, minus 3, minus 3' },
      ),
      frame(
        scene([-1, 4], [-2, 4], [lineItem(2, 1, 5, 'muted', 1.5), lineItem(1, 0, 2, 'q-x'), lineItem(0, -3, -3, 'q-t'), { kind: 'point', at: [2, 1], role: 'result', r: 6 }], 'The vertical line x equals 2 and horizontal line y equals 1.', SQ),
        'Back substitution: y equals 1 from the last row, then 2 x plus 1 equals 5 gives x equals 2. Each row operation changed the lines but never the solution.',
        { tex: R`y=1,\quad x=\frac{5-1}{2}=2`, say: 'y equals 1, and x equals 5 minus 1 over 2, which is 2' },
      ),
    ],
  );
}

const PLANES: [number, number, number, number][] = [[1, 1, 1, 6], [2, 1, -1, 1], [1, -1, 2, 5]];
function planeQuad(p: [number, number, number, number], role: Item3D['role']): Item3D {
  const [a, b, c, d] = p;
  const z = (x: number, y: number) => (d - a * x - b * y) / c;
  const X = [-0.5, 3], Y = [0, 3.5];
  const P = (x: number, y: number): P3 => [x, y, z(x, y)];
  return { kind: 'quad', corners: [P(X[0], Y[0]), P(X[1], Y[0]), P(X[1], Y[1]), P(X[0], Y[1])], role, opacity: 0.4 };
}

function planesAnim(): AnimationDef {
  const line12: P3[] = [-0.9, 0.9].map((t) => [1 - 2 * t, 2 + 3 * t, 3 - t] as P3);
  const s3 = (items: Item3D[], alt: string): Scene => ({ ...scene([-0.5, 3], [0, 3.5], [], alt), view3d: { z: [-3, 9], items, azimuth: -35, elevation: 18 } });
  return anim(
    'planes',
    'Three equations, three planes',
    [
      frame(s3([planeQuad(PLANES[0], 'q-x')], 'The plane x plus y plus z equals 6.'), 'In 3D each equation is a plane. The first: x plus y plus z equals 6.'),
      frame(s3([planeQuad(PLANES[0], 'q-x'), planeQuad(PLANES[1], 'q-t'), { kind: 'curve', points: line12, role: 'active', width: 4 }], 'Two planes meeting in a line.'), 'Add the second equation. Two planes meet in a line (yellow): still infinitely many solutions.'),
      frame(s3([planeQuad(PLANES[0], 'q-x'), planeQuad(PLANES[1], 'q-t'), planeQuad(PLANES[2], 'q-h'), { kind: 'curve', points: line12, role: 'active', width: 3 }, { kind: 'point', at: [1, 2, 3], role: 'result', r: 8, label: '(1, 2, 3)' }], 'Three planes meeting at one point.'), 'The third plane cuts that line at a single point: (1, 2, 3). Drag to see it from other angles.'),
    ],
  );
}

function costReveal(): AnimationDef {
  const ns = [250, 500, 1000, 2000];
  const ops = ns.map((n) => (2 * n ** 3) / 3);
  const bars = (k: number): SceneItem[] => {
    const out: SceneItem[] = [];
    for (let i = 0; i <= k; i++) {
      const h = (ops[i] / ops[3]) * 5.5;
      out.push({ kind: 'rect', x: i + 0.6, y: 0, w: 0.8, h, role: 'q-a', opacity: 0.6 });
      out.push({ kind: 'label', at: [i + 1, h + 0.25], text: `n=${ns[i]}`, role: 'muted', anchor: 'middle', size: 13 });
    }
    return out;
  };
  return anim(
    'cost',
    'Elimination cost grows like n³',
    ns.map((n, k) =>
      frame(
        scene([0, 4.5], [0, 6], bars(k), `Bar chart of elimination work for n up to ${n}.`, { axes: false, grid: false }),
        k === 0 ? `n equals 250: about ${sayNum(ops[0], 3)} operations.` : `n equals ${n}: about ${sayNum(ops[k], 3)} operations, 8 times the previous bar. Doubling n multiplies the work by 2 cubed.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const sysLab: SandboxDef = {
  id: 'system-lab',
  title: 'Two equations, two pictures',
  intro: R`The system {{a x+b y=e|a x plus b y equals e}}, {{c x+d y=f|c x plus d y equals f}}. The row picture draws each equation as a line; the column picture asks which mix {{x\,(a,c)+y\,(b,d)|x times a, c plus y times b, d}} reaches {{(e,f)|e, f}}.`,
  choices: [{ id: 'view', label: 'Picture', init: 'row', options: [{ value: 'row', label: 'Row picture (lines)' }, { value: 'col', label: 'Column picture (vectors)' }] }],
  sliders: [
    { id: 'a', label: 'a', min: -3, max: 3, step: 0.5, init: 2, role: 'q-x' },
    { id: 'b', label: 'b', min: -3, max: 3, step: 0.5, init: 1, role: 'q-t' },
    { id: 'c', label: 'c', min: -3, max: 3, step: 0.5, init: 1, role: 'q-x' },
    { id: 'd', label: 'd', min: -3, max: 3, step: 0.5, init: -1, role: 'q-t' },
    { id: 'e', label: 'e', min: -6, max: 6, step: 0.5, init: 4, role: 'result' },
    { id: 'f', label: 'f', min: -6, max: 6, step: 0.5, init: 1, role: 'result' },
  ],
  render: (s) => {
    const { a, b, c, d, e, f } = s.values;
    const det = a * d - b * c;
    let status = '';
    let sol: Pt | null = null;
    if (Math.abs(det) > 1e-12) {
      sol = [(e * d - b * f) / det, (a * f - e * c) / det];
      status = `one solution (${fmt(sol[0], 4)}, ${fmt(sol[1], 4)})`;
    } else {
      // consistent iff the augmented rank is 1
      const consistent = Math.abs(a * f - c * e) < 1e-12 && Math.abs(b * f - d * e) < 1e-12;
      status = consistent ? 'infinitely many solutions' : 'no solution';
    }
    let items: SceneItem[];
    if (s.choices.view === 'row') {
      items = [lineItem(a, b, e, 'q-x'), lineItem(c, d, f, 'q-t')];
      if (sol) items.push({ kind: 'point', at: sol, role: 'result', r: 6 });
    } else {
      items = [arrow([0, 0], [a, c], 'q-x'), arrow([0, 0], [b, d], 'q-t'), { kind: 'point', at: [e, f], role: 'result', r: 6, label: '(e, f)', labelDir: 'ne' }];
      if (sol) {
        const p: Pt = [sol[0] * a, sol[0] * c];
        items.push(arrow([0, 0], p, 'q-x', 1.5), arrow(p, [e, f], 'q-t', 1.5));
      }
    }
    const readouts: Readout[] = [
      { label: 'ad − bc', value: fmt(det, 4), role: Math.abs(det) < 1e-12 ? 'error' : 'muted' },
      { label: 'outcome', value: status, role: sol ? 'result' : 'error' },
    ];
    return { scene: scene([-6, 6], [-6, 6], items, `System with a ${a}, b ${b}, c ${c}, d ${d}, right side ${e}, ${f}: ${status}.`, SQ), readouts };
  },
  tryThis: [
    'Make the lines parallel (a/b = c/d). Then move e or f until the lines coincide.',
    'In the column picture, when ad − bc = 0 the two arrows are parallel. Which targets can they still reach?',
    'Find a system whose solution is (1, −2).',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([-1, 10], [-1, 9], [
  lineItem(2, 3, 21, 'q-x'),
  lineItem(1, 1, 8, 'q-t'),
  { kind: 'point', at: [3, 5], role: 'result', r: 7, label: '?', labelDir: 'ne' },
  { kind: 'label', at: [6.5, 7.5], text: '2a + 3c = 21', role: 'q-x', anchor: 'middle', size: 16 },
  { kind: 'label', at: [7.2, 1.5], text: 'a + c = 8', role: 'q-t', anchor: 'middle', size: 16 },
], 'Two lines for the ticket problem crossing at one point.', { ...SQ, xLabel: 'adults a', yLabel: 'children c' });

const steps = eliminationSteps([[1, 1, 1, 6], [2, 1, -1, 1], [1, -1, 2, 5]]);

const topic: Topic = {
  id: 'la-systems',
  course: 'linalg',
  number: '2.3',
  title: 'Solving linear systems',
  blurb: 'Gaussian elimination, rank, the solution space.',
  icon: '≡',
  prereqs: ['la-transformations'],
  glossary: [
    { id: 'linear-system', term: 'Linear system', def: 'Equations like {{2x+y=5|2 x plus y equals 5}} in which unknowns appear only multiplied by numbers and added. In matrix form {{A\\mathbf x=\\mathbf b|A x equals b}}.' },
    { id: 'augmented-matrix', term: 'Augmented matrix', def: 'The coefficients and right-hand side side by side, {{(A\\mid\\mathbf b)|A bar b}}: everything elimination needs.' },
    { id: 'row-operation', term: 'Row operation', def: 'Swapping two equations, scaling one by a non-zero number, or adding a multiple of one to another. None of them changes the solutions.' },
    { id: 'gaussian-elimination', term: 'Gaussian elimination', def: 'Using row operations to clear the entries below each pivot, column by column, until the system is triangular; then back substitution.' },
    { id: 'pivot', term: 'Pivot', def: 'The first non-zero entry of a row in echelon form, used to eliminate the entries below it.' },
    { id: 'echelon-form', term: 'Echelon form', def: 'A staircase shape: each row’s first non-zero entry lies to the right of the one above, with zeros below. Reduced echelon form also has pivots equal to 1 with zeros above them.' },
    { id: 'back-substitution', term: 'Back substitution', def: 'Solving a triangular system from the last equation up, substituting each value found into the rows above.' },
    { id: 'rank', term: 'Rank', def: 'The number of pivots: the number of truly independent equations, and the dimension of the column space.' },
    { id: 'free-variable', term: 'Free variable', def: 'An unknown whose column has no pivot. It can take any value, giving infinitely many solutions.' },
    { id: 'partial-pivoting', term: 'Partial pivoting', def: 'Swapping rows so that the pivot is the largest available entry in its column. It keeps elimination numerically stable.' },
  ],
  formulas: [
    { name: 'Matrix form', tex: R`A\mathbf x=\mathbf b`, say: 'A x equals b' },
    { name: 'Elimination multiplier', tex: R`\ell_{ij}=\frac{a_{ij}}{a_{jj}},\quad\text{row}_i\leftarrow\text{row}_i-\ell_{ij}\,\text{row}_j`, say: 'the multiplier l i j equals a i j over the pivot a j j; subtract l times row j from row i' },
    { name: 'Back substitution', tex: R`x_i=\frac{1}{u_{ii}}\Big(c_i-\sum_{j>i}u_{ij}x_j\Big)`, say: 'x i equals 1 over u i i times c i minus the sum over j greater than i of u i j x j' },
    { name: 'Counting', tex: R`\#\text{free variables}=n-r`, say: 'the number of free variables is n minus the rank r' },
    { name: 'Solution set', tex: R`\mathbf x=\mathbf x_p+\mathbf x_n,\quad A\mathbf x_n=\mathbf 0`, say: 'every solution is a particular solution plus a solution of A x equals zero' },
    { name: 'Cost', tex: R`\text{elimination}\approx\tfrac23n^3,\quad\text{back substitution}\approx n^2`, say: 'elimination costs about two thirds n cubed operations; back substitution about n squared' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A cinema sold 8 tickets for R21: adults cost R2 and children R3. How many of each?',
      scene: hookScene,
      teaser: R`3 adults and 5 children: the one point on both lines, {{2a+3c=21|2 a plus 3 c equals 21}} and {{a+c=8|a plus c equals 8}}. Two unknowns are easy. A bridge model has a million. The same systematic method, Gaussian elimination, solves both, and tells you when there is no answer or infinitely many.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: elimination',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Solving Ax = b asks: which input x does the transformation A send to b? It is the most common task in scientific computing; most simulations spend most of their time doing it.' },
            { type: 'p', text: 'It needs matrices (2.2). It leads to rank and the four subspaces (2.5), determinants (2.4), least squares (2.6), and the numerical methods of 6.8–6.9.' },
            { type: 'note', kind: 'compsci', text: 'Implicit ODE solvers, finite-element codes, circuit simulators and optimisation methods all solve a linear system at every step.' },
          ],
        },
        {
          id: 'pictures',
          title: 'Two pictures',
          blocks: [
            { type: 'p', text: R`A [[linear-system|linear system]] {{A\mathbf x=\mathbf b|A x equals b}} can be read by rows or by columns. **Row picture:** each equation is a line (in 2D) or a plane (in 3D); solutions are where they all meet. **Column picture:** find weights {{x_1,x_2,\dots|x 1, x 2 and so on}} so that {{x_1\mathbf a_1+x_2\mathbf a_2+\dots=\mathbf b|x 1 a 1 plus x 2 a 2 and so on equals b}}.` },
            { type: 'p', text: 'There are only three possible outcomes: exactly one solution, none, or infinitely many. Two lines either cross once, are parallel, or coincide; it is never "exactly two".' },
          ],
        },
        {
          id: 'ops',
          title: 'Row operations',
          blocks: [
            { type: 'p', text: R`Write the system as an [[augmented-matrix|augmented matrix]] {{(A\mid\mathbf b)|A bar b}}. Three [[row-operation|row operations]] never change the solutions: swap two rows; multiply a row by a non-zero number; add a multiple of one row to another.` },
            { type: 'p', text: 'They correspond to obviously safe moves on the equations: reorder them, scale one, or add a multiple of one equation to another.' },
          ],
        },
        {
          id: 'gauss',
          title: 'Gaussian elimination',
          blocks: [
            { type: 'p', text: R`[[gaussian-elimination|Gaussian elimination]]: use the first row’s leading entry, the [[pivot]], to make every entry below it zero. Move to the next column and the next row, and repeat. The result is in [[echelon-form|echelon form]]: a staircase of zeros below the pivots.` },
            { type: 'eq', eq: { tex: R`\left(\begin{array}{ccc|c}1&1&1&6\\2&1&-1&1\\1&-1&2&5\end{array}\right)\to\left(\begin{array}{ccc|c}1&1&1&6\\0&-1&-3&-11\\0&0&7&21\end{array}\right)`, say: 'the augmented matrix becomes 1, 1, 1, 6; 0, minus 1, minus 3, minus 11; 0, 0, 7, 21', label: 'elimination' } },
            { type: 'p', text: R`Then [[back-substitution|back substitution]] from the bottom: {{7z=21|7 z equals 21}} gives {{z=3|z equals 3}}; {{-y-9=-11|minus y minus 9 equals minus 11}} gives {{y=2|y equals 2}}; {{x+2+3=6|x plus 2 plus 3 equals 6}} gives {{x=1|x equals 1}}.` },
          ],
        },
        {
          id: 'trouble',
          title: 'When it goes wrong',
          blocks: [
            { type: 'p', text: R`If a pivot position is 0, swap with a row below that has a non-zero entry there. If the whole column below is 0, that column has no pivot. If you reach a row {{(0\ 0\ 0\mid c)|0, 0, 0 bar c}} with {{c\ne0|c not zero}}, it says {{0=c|0 equals c}}: there is no solution.` },
            { type: 'note', kind: 'pitfall', text: 'A row of all zeros, including the right-hand side, is not a contradiction: it was a redundant equation. It means fewer pivots, and possibly infinitely many solutions.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: the three possible outcomes, elimination as tilting lines without moving the solution, and three planes meeting at a point (drag to rotate).', anims: [casesAnim(), eliminateAnim(), planesAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-mult', prompt: R`To eliminate {{x|x}} from row 2 = {{(6,1\mid4)|6, 1, bar 4}} using row 1 = {{(2,3\mid5)|2, 3, bar 5}}, subtract what multiple of row 1?`, answer: { kind: 'numeric', value: 3, absTol: 1e-9 }, explain: R`Multiplier {{6/2=3|6 over 2 equals 3}}.` },
        { id: 'rc-none', prompt: R`Elimination produces the row {{(0\ 0\mid 5)|0, 0, bar 5}}. The system has…`, answer: { kind: 'mc', options: ['One solution', 'No solution', 'Infinitely many solutions', 'Exactly two solutions'], correct: 1 }, explain: 'That row says 0 = 5: impossible.' },
        { id: 'rc-op', prompt: 'Which is NOT a valid row operation?', answer: { kind: 'mc', options: ['Swap two rows', 'Multiply a row by 0', 'Add 3 times row 1 to row 2', 'Multiply a row by −2'], correct: 1 }, explain: 'Multiplying by 0 destroys an equation and can add solutions.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: rank and the shape of the solutions',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'rank',
          title: 'Rank',
          blocks: [
            { type: 'p', text: R`The [[rank]] {{r|r}} of a matrix is its number of pivots after elimination: the number of genuinely independent equations. {{\begin{pmatrix}1&2\\2&4\end{pmatrix}|1, 2; 2, 4}} has rank 1, because the second row is twice the first.` },
            { type: 'p', text: R`For a square {{n\times n|n by n}} matrix, rank {{n|n}} means every column has a pivot: {{A\mathbf x=\mathbf b|A x equals b}} has exactly one solution for every {{\mathbf b|b}}, and {{A|A}} is invertible.` },
          ],
        },
        {
          id: 'free',
          title: 'Free variables',
          blocks: [
            { type: 'p', text: R`A column without a pivot belongs to a [[free-variable|free variable]]: choose it freely, and the pivot variables follow. With {{n|n}} unknowns and rank {{r|r}}, a solvable system has {{n-r|n minus r}} free variables.` },
            { type: 'p', text: R`Example: {{x+2y+z=4|x plus 2 y plus z equals 4}}, {{z=1|z equals 1}}. Pivots in the x and z columns; {{y|y}} is free. Solutions: {{(3-2t,\ t,\ 1)|3 minus 2 t, t, 1}} for any {{t|t}}: a line of solutions.` },
          ],
        },
        {
          id: 'structure',
          title: 'Particular plus homogeneous',
          blocks: [
            { type: 'p', text: R`If {{\mathbf x_p|x p}} solves {{A\mathbf x=\mathbf b|A x equals b}} and {{A\mathbf x_n=\mathbf0|A x n equals zero}}, then {{A(\mathbf x_p+\mathbf x_n)=\mathbf b|A times x p plus x n equals b}} too. Every solution is one particular solution plus a solution of the homogeneous system {{A\mathbf x=\mathbf0|A x equals zero}}.` },
            { type: 'eq', eq: { tex: R`\mathbf x=\underbrace{\begin{pmatrix}3\\0\\1\end{pmatrix}}_{\mathbf x_p}+t\underbrace{\begin{pmatrix}-2\\1\\0\end{pmatrix}}_{\mathbf x_n}`, say: 'x equals 3, 0, 1 plus t times minus 2, 1, 0', label: 'the example’s solutions' } },
            { type: 'p', text: 'The homogeneous solutions form the null space, studied in 2.5. The same "particular plus homogeneous" structure reappears for linear differential equations (5.2–5.3).' },
          ],
        },
        {
          id: 'rref',
          title: 'Reduced echelon form and LU',
          blocks: [
            { type: 'p', text: 'Continuing elimination upward, and scaling pivots to 1, gives the reduced echelon form, from which solutions can be read directly. By hand it is convenient; on a computer, back substitution is cheaper.' },
            { type: 'p', text: R`Recording the multipliers of elimination gives a factorisation {{A=LU|A equals L U}}: {{L|L}} lower triangular with the multipliers, {{U|U}} the echelon form. Once you have it, each new right-hand side costs only two triangular solves. Topic 6.8 builds it in full.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: sysLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Solving a 1000 × 1000 system by elimination takes 0.02 s on some computer. About how long does a 2000 × 2000 system take?',
      answer: { kind: 'mc', options: ['0.04 s', '0.08 s', '0.16 s', '2 s'], correct: 2 },
      reveal: costReveal(),
      explain: R`Elimination costs about {{\frac23n^3|two thirds n cubed}} operations. Doubling {{n|n}} multiplies the work by {{2^3=8|2 cubed, which is 8}}: about 0.16 s. A 100 000 × 100 000 dense system would take 10⁶ times longer than 1000 × 1000; large problems survive only because their matrices are sparse (2.10).`,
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
          title: 'Pivoting and rounding',
          blocks: [
            { type: 'p', text: R`A tiny pivot is dangerous. In {{\begin{pmatrix}10^{-20}&1\\1&1\end{pmatrix}\mathbf x=\begin{pmatrix}1\\2\end{pmatrix}|10 to the minus 20, 1; 1, 1 times x equals 1, 2}} the answer is close to {{(1,1)|1, 1}}. Eliminating with the pivot {{10^{-20}|10 to the minus 20}} creates entries of size {{10^{20}|10 to the 20}}, the 1s and 2s are lost to rounding, and the computed {{x_1|x 1}} comes out as 0.` },
            { type: 'p', text: R`[[partial-pivoting|Partial pivoting]] fixes this: before eliminating each column, swap up the row with the largest entry in that column. Multipliers then stay at most 1 in size. Every serious library does this.` },
            { type: 'p', text: R`Cost: about {{\frac23n^3|two thirds n cubed}} for elimination plus {{n^2|n squared}} per right-hand side for the triangular solves. Never compute {{A^{-1}|A inverse}} to solve a system: it costs about three times more and is less accurate.` },
            { type: 'note', kind: 'compsci', text: 'Even with pivoting, some systems are inherently sensitive: tiny changes in b produce large changes in x. That is conditioning, the subject of 2.10.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy import linalg\n\nA = np.array([[1.0, 1, 1], [2, 1, -1], [1, -1, 2]])\nb = np.array([6.0, 1, 5])\nprint(np.linalg.solve(A, b))          # [1. 2. 3.]\nprint(np.linalg.matrix_rank(np.array([[1, 2], [2, 4]])))   # 1\n\nlu, piv = linalg.lu_factor(A)         # factor once...\nfor rhs in (b, np.array([3.0, 2, 2])):\n    print(linalg.lu_solve((lu, piv), rhs))   # ...solve many times cheaply", say: 'np linalg solve gives 1, 2, 3. matrix rank of 1, 2; 2, 4 is 1. scipy linalg lu factor factors A once, then lu solve handles each new right-hand side cheaply.' },
            { type: 'note', kind: 'python', text: 'np.linalg.solve raises LinAlgError for an exactly singular matrix, but for a nearly singular one it returns a (possibly meaningless) answer. Check the residual Ax − b, and the condition number (2.10).' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Forgetting to apply a row operation to the right-hand side.',
                'Reading a zero row (0 0 | 0) as "no solution".',
                'Using a tiny pivot without swapping rows.',
                'Computing inv(A) @ b instead of solve(A, b).',
                'Assuming a square system always has exactly one solution.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Finite-element and finite-difference methods turn a PDE into a linear system with one unknown per grid point: millions of unknowns, solved with sparse elimination or iterative methods (6.9).' },
            { type: 'p', text: 'Circuit simulators (SPICE) write Kirchhoff’s laws as a linear system at every time step.' },
            { type: 'p', text: 'Newton’s method for nonlinear systems (6.3) solves a linear system with the Jacobian matrix at each iteration.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'A linear system has one solution, none, or infinitely many.',
                'Row operations don’t change solutions; elimination makes the system triangular, then back substitution solves it.',
                'Rank = number of pivots; n − r free variables; solutions = particular + homogeneous.',
                'Pivot by the largest entry; never invert to solve.',
                R`Cost {{\approx\frac23n^3|about two thirds n cubed}}: doubling n costs 8 times more.`,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve {{x+y+z=6|x plus y plus z equals 6}}, {{2x+y-z=1|2 x plus y minus z equals 1}}, {{x-y+2z=5|x minus y plus 2 z equals 5}}.`,
      lines: [
        { tex: R`R_2-2R_1:\ (0,-1,-3\mid-11)`, say: 'row 2 minus 2 row 1 gives 0, minus 1, minus 3, bar minus 11', why: 'Clear x from row 2.' },
        { tex: R`R_3-R_1:\ (0,-2,1\mid-1)`, say: 'row 3 minus row 1 gives 0, minus 2, 1, bar minus 1', why: 'Clear x from row 3.' },
        { tex: R`R_3-2R_2:\ (0,0,7\mid21)`, say: 'row 3 minus 2 row 2 gives 0, 0, 7, bar 21', why: 'Clear y from row 3. Echelon form reached.' },
        { tex: R`z=3,\quad -y-9=-11\Rightarrow y=2,\quad x=6-2-3=1`, say: 'z equals 3, then y equals 2, then x equals 1', why: 'Back substitution.' },
        { tex: R`${texMat(steps[steps.length - 1].M.map((r) => r.map((v) => Math.round(v * 1000) / 1000)))}`, say: 'the final echelon form found with partial pivoting', why: 'A computer with pivoting reaches a different echelon form (rows swapped and rescaled) but the same solution (1, 2, 3).' },
      ],
      takeaway: 'Clear one column at a time below the pivot, apply every operation to the right-hand side too, then substitute from the bottom up. Check by plugging (1, 2, 3) back in.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-tickets',
          prompt: R`Solve {{2a+3c=21|2 a plus 3 c equals 21}}, {{a+c=8|a plus c equals 8}}. What is {{a|a}}?`,
          answer: { kind: 'numeric', value: 3, absTol: 1e-9 },
          hints: ['Eliminate a: subtract 2 times the second equation from the first.', R`{{c=21-16=5|c equals 21 minus 16, which is 5}}.`, R`{{a=8-c|a equals 8 minus c}}.`],
          solution: [
            { tex: R`(2a+3c)-2(a+c)=21-16\Rightarrow c=5`, say: 'subtracting gives c equals 5', why: 'Elimination.' },
            { tex: R`a=8-5=3`, say: 'a equals 3', why: 'Back substitution.' },
          ],
          solutionFinal: '3',
          truth: 'solve([2*a + 3*c - 21, a + c - 8], [a, c])[a]',
        },
        {
          id: 'yt-rank',
          prompt: R`What is the rank of {{\begin{pmatrix}1&2&3\\2&4&6\\1&0&1\end{pmatrix}|1, 2, 3; 2, 4, 6; 1, 0, 1}}?`,
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Row 2 is twice row 1.', 'Row 2 − 2·row 1 becomes all zeros.', 'Row 3 is not a multiple of row 1.'],
          solution: [{ tex: R`\to\begin{pmatrix}1&2&3\\0&-2&-2\\0&0&0\end{pmatrix}`, say: 'elimination leaves two non-zero rows', why: 'Two pivots: rank 2.' }],
          solutionFinal: '2',
          truth: 'Matrix([[1, 2, 3], [2, 4, 6], [1, 0, 1]]).rank()',
        },
        {
          id: 'yt-free',
          prompt: 'A system has 5 unknowns, it is consistent, and its coefficient matrix has rank 3. How many free variables does the general solution have?',
          answer: { kind: 'numeric', value: 2, absTol: 1e-9 },
          hints: ['Each pivot fixes one variable.', 'The rest are free.', 'n − r.'],
          solution: [{ tex: R`n-r=5-3=2`, say: '5 minus 3, which is 2', why: 'Two free parameters: a plane of solutions.' }],
          solutionFinal: '2',
          truth: '5 - 3',
        },
        {
          id: 'yt-parallel',
          prompt: R`How many solutions has {{x+2y=3|x plus 2 y equals 3}}, {{2x+4y=7|2 x plus 4 y equals 7}}?`,
          answer: { kind: 'mc', options: ['Exactly one', 'None', 'Infinitely many', 'Two'], correct: 1 },
          hints: ['Subtract 2 times row 1 from row 2.', R`Left side becomes {{0x+0y|0 x plus 0 y}}.`, R`Right side: {{7-6=1|7 minus 6 equals 1}}.`],
          solution: [{ tex: R`(0\ 0\mid1)\Rightarrow0=1`, say: 'a row 0, 0, bar 1, meaning 0 equals 1', why: 'Contradiction: parallel lines, no solution.' }],
          solutionFinal: '1',
        },
        {
          id: 'yt-x1',
          prompt: R`Solve {{\begin{pmatrix}2&1\\4&-1\end{pmatrix}\mathbf x=\begin{pmatrix}5\\7\end{pmatrix}|2, 1; 4, minus 1 times x equals 5, 7}}. What is {{x_2|x 2}}?`,
          answer: { kind: 'numeric', value: 1, absTol: 1e-9 },
          hints: ['Row 2 − 2·row 1.', R`{{-3x_2=-3|minus 3 x 2 equals minus 3}}.`, 'Divide.'],
          solution: [{ tex: R`-3x_2=7-10=-3\Rightarrow x_2=1`, say: 'minus 3 x 2 equals minus 3, so x 2 equals 1', why: 'Then x₁ = (5 − 1)/2 = 2.' }],
          solutionFinal: '1',
          truth: 'Matrix([[2, 1], [4, -1]]).solve(Matrix([5, 7]))[1]',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-solve',
        title: 'Gaussian elimination with partial pivoting',
        prompt: 'Write `solve(A, b)` for a square system given as lists. Use partial pivoting (swap up the row with the largest |entry| in the current column) and back substitution; return x as a list. Raise `ValueError` if a pivot is (numerically) zero, i.e. below 1e-14 times the largest entry of A.',
        starter:
          'def solve(A, b):\n    n = len(A)\n    A = [row[:] for row in A]; b = b[:]\n    for k in range(n):\n        for i in range(k + 1, n):\n            f = A[i][k] / A[k][k]\n            for j in range(k, n):\n                A[i][j] -= f * A[k][j]\n            b[i] -= f * b[k]\n    x = [0.0] * n\n    for i in range(n - 1, -1, -1):\n        x[i] = (b[i] - sum(A[i][j] * x[j] for j in range(i + 1, n))) / A[i][i]\n    return x\n',
        solution:
          'def solve(A, b):\n    n = len(A)\n    A = [list(map(float, row)) for row in A]; b = list(map(float, b))\n    scale = max(abs(v) for row in A for v in row) or 1.0\n    for k in range(n):\n        p = max(range(k, n), key=lambda i: abs(A[i][k]))\n        if abs(A[p][k]) < 1e-14 * scale:\n            raise ValueError("singular matrix")\n        A[k], A[p] = A[p], A[k]\n        b[k], b[p] = b[p], b[k]\n        for i in range(k + 1, n):\n            f = A[i][k] / A[k][k]\n            for j in range(k, n):\n                A[i][j] -= f * A[k][j]\n            b[i] -= f * b[k]\n    x = [0.0] * n\n    for i in range(n - 1, -1, -1):\n        x[i] = (b[i] - sum(A[i][j] * x[j] for j in range(i + 1, n))) / A[i][i]\n    return x\n',
        tests: [
          'def close(a, b, tol=1e-12):',
          '    return all(abs(x - y) < tol for x, y in zip(a, b))',
          'def test_3x3():',
          '    assert close(solve([[1, 1, 1], [2, 1, -1], [1, -1, 2]], [6, 1, 5]), [1, 2, 3])',
          'def test_tiny_pivot():',
          '    x = solve([[1e-20, 1], [1, 1]], [1, 2])',
          '    assert close(x, [1, 1], 1e-12), x',
          'def test_zero_pivot_needs_swap():',
          '    assert close(solve([[0, 1], [1, 0]], [2, 3]), [3, 2])',
          'def test_singular():',
          '    try:',
          '        solve([[1, 2], [2, 4]], [1, 2])',
          '    except ValueError:',
          '        return',
          '    assert False',
        ].join('\n'),
        hints: ['Before eliminating column k, find p = the row (from k down) with the largest |A[p][k]|.', 'Swap rows k and p in A and in b.', 'If that largest entry is (nearly) zero, the matrix is singular: raise ValueError.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps in back substitution for an upper-triangular U x = c.',
      template: 'def back_sub(U, c):\n    n = len(U)\n    x = [0.0] * n\n    for i in range(n - 1, -1, -1):\n        s = sum(U[i][j] * x[j] for j in range(⟦start⟧, n))\n        x[i] = (c[i] - s) / U[i][⟦diag⟧]\n    return x\n',
      blanks: [
        { id: 'start', answers: ['i + 1', 'i+1'], check: 'exact', width: 6, hint: 'Only the unknowns already found: those after x_i.' },
        { id: 'diag', answers: ['i'], check: 'exact', width: 3, hint: 'Divide by the diagonal entry of row i.' },
      ],
      tests: ['def test_tri():', '    assert back_sub([[1, 1, 1], [0, -1, -3], [0, 0, 7]], [6, -11, 21]) == [1.0, 2.0, 3.0]'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Structural engineering', title: 'Finite elements', text: 'Displacements of every node of a bridge model come from one large linear system K u = f.' },
        { field: 'Electronics', title: 'Circuit simulation', text: 'Kirchhoff’s laws give a linear system for node voltages, solved at every simulated instant.' },
        { field: 'Chemistry', title: 'Balancing reactions', text: 'Conservation of each element gives a homogeneous linear system; its null space gives the coefficients.' },
        { field: 'Numerical methods', title: 'Newton’s method', text: 'Each step of Newton’s method for many equations solves a linear system with the Jacobian.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-upper',
          title: 'Is it upper triangular?',
          difficulty: 'easy',
          prompt: 'Write `is_upper(A)` returning True if every entry below the diagonal of the square matrix A is zero.',
          starter: 'def is_upper(A):\n    return True\n',
          solution: 'def is_upper(A):\n    return all(A[i][j] == 0 for i in range(len(A)) for j in range(i))\n',
          tests: ['def test_cases():', '    assert is_upper([[1, 2], [0, 3]])', '    assert not is_upper([[1, 2], [1, 3]])', '    assert is_upper([[5]])'].join('\n'),
          hints: ['Below the diagonal means column j < row i.', 'Check them all.', 'Use all() over a generator.'],
        },
        {
          id: 'pb-resid',
          title: 'Residual check',
          difficulty: 'easy',
          prompt: 'Write `residual(A, x, b)` returning the largest |(Ax − b)_i|: the standard check that a computed solution really solves the system.',
          starter: 'def residual(A, x, b):\n    return 0.0\n',
          solution: 'def residual(A, x, b):\n    return max(abs(sum(a * xi for a, xi in zip(row, x)) - bi) for row, bi in zip(A, b))\n',
          tests: ['def test_exact():', '    assert residual([[1, 1], [1, -1]], [2, 2], [4, 0]) == 0', 'def test_off():', '    assert residual([[1, 1], [1, -1]], [2, 1], [4, 0]) == 1'].join('\n'),
          hints: ['Compute each row times x.', 'Subtract b_i and take abs.', 'Return the max.'],
        },
        {
          id: 'pb-rank',
          title: 'Rank by elimination',
          difficulty: 'medium',
          prompt: 'Write `rank(A, tol=1e-10)` for a (possibly rectangular) matrix given as lists, by Gaussian elimination with partial pivoting: count the pivots, treating entries below tol (times the largest |entry|) as zero.',
          starter: 'def rank(A, tol=1e-10):\n    return min(len(A), len(A[0]))\n',
          solution:
            'def rank(A, tol=1e-10):\n    M = [list(map(float, r)) for r in A]\n    m, n = len(M), len(M[0])\n    scale = max((abs(v) for r in M for v in r), default=0.0) or 1.0\n    r = 0\n    for c in range(n):\n        if r == m:\n            break\n        p = max(range(r, m), key=lambda i: abs(M[i][c]))\n        if abs(M[p][c]) <= tol * scale:\n            continue\n        M[r], M[p] = M[p], M[r]\n        for i in range(r + 1, m):\n            f = M[i][c] / M[r][c]\n            for j in range(c, n):\n                M[i][j] -= f * M[r][j]\n        r += 1\n    return r\n',
          tests: ['def test_cases():', '    assert rank([[1, 2], [2, 4]]) == 1', '    assert rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]]) == 2', '    assert rank([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) == 3', '    assert rank([[1, 2, 3, 4]]) == 1', '    assert rank([[0, 0], [0, 0]]) == 0'].join('\n'),
          hints: ['Go column by column, with a current pivot row r.', 'If the best entry in column c (rows r and below) is tiny, skip the column.', 'Otherwise swap, eliminate below, and move r down one.'],
        },
      ],
      outside: [
        { source: 'MIT OpenCourseWare 18.06 (Gilbert Strang)', item: 'Lecture 1 "The geometry of linear equations" and Lecture 2 "Elimination with matrices", with problem sets', why: 'Row and column pictures; elimination step by step.' },
        { source: 'Khan Academy', item: 'Linear algebra → "Solving linear systems with matrices" and "Reduced row echelon form"', why: 'Many practice systems with hints.' },
        { source: '3Blue1Brown, "Essence of linear algebra" (YouTube)', item: 'Chapter 7 "Inverse matrices, column space and null space"', why: 'Geometric meaning of solving Ax = b.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what does Gaussian elimination do, how do you tell whether a system has one, none or infinitely many solutions, and why do computers pivot? Use the words "pivot", "rank" and "back substitution".',
      quiz: [
        { id: 'qz-sol', prompt: R`Solve {{x+y=10|x plus y equals 10}}, {{x-y=4|x minus y equals 4}}. What is {{x|x}}?`, answer: { kind: 'numeric', value: 7, absTol: 1e-9 }, explain: 'Adding the equations: 2x = 14.' },
        { id: 'qz-inf', prompt: 'A 3 × 3 system is consistent and has rank 2. It has…', answer: { kind: 'mc', options: ['One solution', 'No solution', 'A line of solutions', 'A plane of solutions'], correct: 2 }, explain: '3 − 2 = 1 free variable: a line.' },
        { id: 'qz-inv', prompt: 'Which is the better way to solve Ax = b numerically?', answer: { kind: 'mc', options: ['x = inv(A) @ b', 'x = solve(A, b)', 'They are identical', 'x = A @ b'], correct: 1 }, explain: 'Solving directly is cheaper and more accurate than inverting.' },
      ],
    },
  ],
};

export default topic;
