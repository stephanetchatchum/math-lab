/**
 * Practice skills for Course 2: Linear algebra.
 */
import { choice, numeric } from '../build';
import { frac, m, n, wl } from '../fmt';
import type { Rand } from '../rand';
import type { Skill } from '../types';

const R = String.raw;
type M2 = [[number, number], [number, number]];
const tm = (A: number[][]) => R`\begin{pmatrix}${A.map((r) => r.join('&')).join(R`\\`)}\end{pmatrix}`;
const tv = (v: (number | string)[]) => R`\begin{pmatrix}${v.join(R`\\`)}\end{pmatrix}`;
const pyM = (A: number[][]) => `Matrix([${A.map((r) => `[${r.join(',')}]`).join(',')}])`;
const mat2 = (r: Rand, lo = -4, hi = 4): M2 => [[r.int(lo, hi), r.int(lo, hi)], [r.int(lo, hi), r.int(lo, hi)]];
const det2 = (A: M2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];

export const linalgSkills: Skill[] = [
  // ------------------------------------------------------------------ vectors
  {
    id: 'la-vectors.dot',
    topic: 'la-vectors',
    name: 'Dot product',
    gen: (r) => {
      const u = [r.int(-5, 5), r.int(-5, 5), r.int(-5, 5)], v = [r.int(-5, 5), r.int(-5, 5), r.int(-5, 5)];
      const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      return numeric({
        prompt: `Compute ${m(R`\mathbf u\cdot\mathbf v`)} for ${m(R`\mathbf u=${tv(u)}`)}, ${m(R`\mathbf v=${tv(v)}`)}.`,
        value: d,
        truth: `${pyM([u])}.dot(${pyM([v])})`,
        hint: 'Multiply matching entries and add.',
        solution: [wl(`${u.map((x, i) => `${n(x, true)}\\cdot${n(v[i], true)}`).join('+')}=${d}`, 'Sum of products of matching entries.')],
        mistakes: [{ value: u[0] * v[0], say: 'Add the products of all matching entries, not just the first.' }],
      });
    },
  },
  {
    id: 'la-vectors.length',
    topic: 'la-vectors',
    name: 'Length of a vector',
    gen: (r) => {
      const [a, b, c, L] = r.pick([[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [3, 4, 12, 13]] as const);
      const s = [r.sign() * a, r.sign() * b, r.sign() * c];
      return numeric({
        prompt: `Find the length ${m(R`\lVert\mathbf v\rVert`)} of ${m(R`\mathbf v=${tv(r.shuffle(s))}`)}.`,
        value: L,
        truth: `sqrt(${a * a}+${b * b}+${c * c})`,
        hint: R`{{\lVert\mathbf v\rVert=\sqrt{v_1^{2}+v_2^{2}+v_3^{2}}|the length is root of the sum of squares}}.`,
        solution: [wl(R`\sqrt{${a * a}+${b * b}+${c * c}}=\sqrt{${L * L}}=${L}`, 'Pythagoras in 3D.')],
        mistakes: [{ value: a + b + c, say: 'Square the entries, add, then take the square root.' }],
      });
    },
  },
  {
    id: 'la-vectors.angle',
    topic: 'la-vectors',
    name: 'Angle between vectors',
    prereqs: ['la-vectors.dot', 'la-vectors.length'],
    gen: (r) => {
      const c = r.pick([
        { u: [1, 0], v: [1, 1], ang: 45 },
        { u: [1, 1], v: [-1, 1], ang: 90 },
        { u: [1, 0], v: [-1, 1], ang: 135 },
        { u: [2, 0], v: [1, 1.7320508075688772], ang: 60 },
        { u: [3, 0], v: [-1, 0], ang: 180 },
        { u: [0, 2], v: [1, 1.7320508075688772], ang: 30 },
      ]);
      const vt = c.v.map((x) => (Math.abs(x - Math.sqrt(3)) < 1e-9 ? '\\sqrt3' : String(x)));
      const vp = c.v.map((x) => (Math.abs(x - Math.sqrt(3)) < 1e-9 ? 'sqrt(3)' : String(x)));
      return numeric({
        prompt: `Find the angle (in degrees) between ${m(R`\begin{pmatrix}${c.u.join(R`\\`)}\end{pmatrix}`)} and ${m(R`\begin{pmatrix}${vt.join(R`\\`)}\end{pmatrix}`)}.`,
        value: c.ang,
        truth: `acos((${c.u[0]}*${vp[0]} + ${c.u[1]}*${vp[1]})/(sqrt(${c.u[0]}**2+${c.u[1]}**2)*sqrt((${vp[0]})**2+(${vp[1]})**2)))*180/pi`,
        hint: R`{{\cos\theta=\frac{\mathbf u\cdot\mathbf v}{\lVert\mathbf u\rVert\lVert\mathbf v\rVert}|cosine theta equals u dot v over the product of lengths}}.`,
        solution: [wl(R`\cos\theta=\frac{\mathbf u\cdot\mathbf v}{\lVert\mathbf u\rVert\lVert\mathbf v\rVert}=${Math.cos((c.ang * Math.PI) / 180).toFixed(4)}`, 'Dot product over lengths.'), wl(R`\theta=${c.ang}^\circ`, 'Inverse cosine.')],
      });
    },
  },
  {
    id: 'la-vectors.projection',
    topic: 'la-vectors',
    name: 'Projection onto a vector',
    prereqs: ['la-vectors.dot'],
    gen: (r) => {
      const a = [r.nz(-3, 3), r.int(-3, 3)], b = [r.int(-5, 5), r.int(-5, 5)];
      const c = frac(a[0] * b[0] + a[1] * b[1], a[0] ** 2 + a[1] ** 2);
      return numeric({
        prompt: `The projection of ${m(R`\mathbf b=${tv(b)}`)} onto ${m(R`\mathbf a=${tv(a)}`)} is ${m(R`c\,\mathbf a`)}. Find c.`,
        value: c.value,
        typed: c.text,
        tex: c.tex,
        truth: `Rational(${a[0] * b[0] + a[1] * b[1]}, ${a[0] ** 2 + a[1] ** 2})`,
        hint: R`{{c=\frac{\mathbf a\cdot\mathbf b}{\mathbf a\cdot\mathbf a}|c equals a dot b over a dot a}}.`,
        solution: [wl(R`c=\frac{${a[0] * b[0] + a[1] * b[1]}}{${a[0] ** 2 + a[1] ** 2}}=${c.tex}`, 'a·b over a·a.')],
        mistakes: [{ value: (a[0] * b[0] + a[1] * b[1]) / Math.sqrt(a[0] ** 2 + a[1] ** 2), say: 'That is the length of the projection (dividing by ‖a‖ once). The multiplier of a divides by a·a = ‖a‖².' }],
      });
    },
  },
  {
    id: 'la-vectors.cross',
    topic: 'la-vectors',
    name: 'Cross product',
    gen: (r) => {
      const u = [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)], v = [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)];
      const k = r.int(0, 2);
      const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const name = ['first', 'second', 'third'][k];
      return numeric({
        prompt: `What is the ${name} entry of ${m(R`\mathbf u\times\mathbf v`)} for ${m(R`\mathbf u=${tv(u)}`)}, ${m(R`\mathbf v=${tv(v)}`)}?`,
        value: cr[k],
        truth: `${pyM([u])}.cross(${pyM([v])})[${k}]`,
        hint: R`{{\mathbf u\times\mathbf v=(u_2v_3-u_3v_2,\ u_3v_1-u_1v_3,\ u_1v_2-u_2v_1)|the cross product formula}}.`,
        solution: [wl(R`\mathbf u\times\mathbf v=${tv(cr)}`, 'Cyclic pattern of 2×2 determinants.')],
        mistakes: [{ value: -cr[k], say: 'Sign: the cross product is anticommutative, u × v = −(v × u). Check the order in each 2×2 determinant.' }],
      });
    },
  },
  // ------------------------------------------------------------------ transformations
  {
    id: 'la-transformations.matvec',
    topic: 'la-transformations',
    name: 'Matrix times vector',
    gen: (r) => {
      const A = mat2(r), x = [r.int(-4, 4), r.int(-4, 4)];
      const k = r.int(0, 1);
      const y = [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
      return numeric({
        prompt: `What is the ${k ? 'second' : 'first'} entry of ${m(`${tm(A)}${tv(x)}`)}?`,
        value: y[k],
        truth: `(${pyM(A)}*${pyM([[x[0]], [x[1]]])})[${k}]`,
        hint: 'Row times column: multiply the row of A by the vector and add.',
        solution: [wl(`${n(A[k][0], true)}\\cdot${n(x[0], true)}+${n(A[k][1], true)}\\cdot${n(x[1], true)}=${y[k]}`, `Row ${k + 1} of A dotted with x.`)],
        mistakes: [{ value: A[0][k] * x[0] + A[1][k] * x[1], say: 'You used a column of A instead of a row. Entry i of Ax is row i of A times x.' }],
      });
    },
  },
  {
    id: 'la-transformations.product',
    topic: 'la-transformations',
    name: 'Matrix multiplication',
    prereqs: ['la-transformations.matvec'],
    gen: (r) => {
      const A = mat2(r, -3, 3), B = mat2(r, -3, 3);
      const i = r.int(0, 1), j = r.int(0, 1);
      const v = A[i][0] * B[0][j] + A[i][1] * B[1][j];
      return numeric({
        prompt: `Find the entry in row ${i + 1}, column ${j + 1} of ${m(`AB`)} for ${m(`A=${tm(A)}`)}, ${m(`B=${tm(B)}`)}.`,
        value: v,
        truth: `(${pyM(A)}*${pyM(B)})[${i},${j}]`,
        hint: `Row ${i + 1} of A times column ${j + 1} of B.`,
        solution: [wl(`${n(A[i][0], true)}\\cdot${n(B[0][j], true)}+${n(A[i][1], true)}\\cdot${n(B[1][j], true)}=${v}`, 'Row times column.')],
        mistakes: [{ value: A[i][j] * B[i][j], say: 'Matrix multiplication is not entry by entry: use row i of A times column j of B.' }, { value: B[i][0] * A[0][j] + B[i][1] * A[1][j], say: 'That is (BA): order matters for matrices.' }],
      });
    },
  },
  {
    id: 'la-transformations.rotation',
    topic: 'la-transformations',
    name: 'Recognising rotations, reflections and shears',
    gen: (r) => {
      const c = r.pick([
        { A: [[0, -1], [1, 0]], right: 'Rotation by 90° anticlockwise' },
        { A: [[0, 1], [-1, 0]], right: 'Rotation by 90° clockwise' },
        { A: [[1, 0], [0, -1]], right: 'Reflection in the x-axis' },
        { A: [[0, 1], [1, 0]], right: 'Reflection in the line y = x' },
        { A: [[1, 2], [0, 1]], right: 'Shear' },
        { A: [[-1, 0], [0, -1]], right: 'Rotation by 180°' },
      ]);
      const all = ['Rotation by 90° anticlockwise', 'Rotation by 90° clockwise', 'Reflection in the x-axis', 'Reflection in the line y = x', 'Shear', 'Rotation by 180°'];
      return choice(r, {
        prompt: `Which transformation does ${m(tm(c.A))} perform?`,
        correct: c.right,
        wrong: r.sample(all.filter((x) => x !== c.right), 3),
        hint: 'The columns are where (1, 0) and (0, 1) go. Sketch them.',
        solution: [wl(tm(c.A), `Columns are the images of the basis vectors: ${c.right.toLowerCase()}.`)],
      });
    },
  },
  {
    id: 'la-transformations.inverse',
    topic: 'la-transformations',
    name: 'Inverse of a 2×2 matrix',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      let A = mat2(r);
      while (det2(A) === 0) A = mat2(r);
      const d = det2(A);
      const i = r.int(0, 1), j = r.int(0, 1);
      const adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]];
      const f = frac(adj[i][j], d);
      return numeric({
        prompt: `Find the entry in row ${i + 1}, column ${j + 1} of ${m(`A^{-1}`)} for ${m(`A=${tm(A)}`)}.`,
        value: f.value,
        typed: f.text,
        tex: f.tex,
        truth: `${pyM(A)}.inv()[${i},${j}]`,
        hint: R`{{\begin{pmatrix}a&b\\c&d\end{pmatrix}^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}|swap a and d, negate b and c, divide by the determinant}}.`,
        solution: [wl(`\\det A=${d}`, 'Determinant.'), wl(R`A^{-1}=\frac{1}{${d}}${tm(adj)}`, 'Swap the diagonal, negate the off-diagonal, divide.')],
        mistakes: A[i][j] === 0 ? [] : [{ value: 1 / A[i][j], say: 'The inverse is not the entry-wise reciprocal. Use the 2×2 formula with the determinant.' }],
      });
    },
  },
  // ------------------------------------------------------------------ systems
  {
    id: 'la-systems.solve2',
    topic: 'la-systems',
    name: 'Solving a 2×2 system',
    gen: (r) => {
      const x = r.int(-5, 5), y = r.int(-5, 5);
      let A = mat2(r, -4, 4);
      while (det2(A) === 0) A = mat2(r, -4, 4);
      const b = [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
      const ask = r.pick(['x', 'y'] as const);
      const row = (k: number) => `${n(A[k][0])}x${A[k][1] < 0 ? '-' : '+'}${Math.abs(A[k][1])}y=${b[k]}`;
      return numeric({
        prompt: `Solve ${m(R`\begin{cases}${row(0)}\\${row(1)}\end{cases}`)}. What is ${m(ask)}?`,
        value: ask === 'x' ? x : y,
        truth: `${pyM(A)}.solve(${pyM([[b[0]], [b[1]]])})[${ask === 'x' ? 0 : 1}]`,
        hint: 'Eliminate one variable: multiply one equation and subtract it from the other.',
        solution: [wl(`x=${x},\\ y=${y}`, `Elimination (or Cramer’s rule with det = ${det2(A)}).`), wl(`${row(0)}\\ \\checkmark`, 'Check in the first equation.')],
        mistakes: [{ value: ask === 'x' ? y : x, say: `You found the other unknown. The question asks for ${ask}.` }],
      });
    },
  },
  {
    id: 'la-systems.count',
    topic: 'la-systems',
    name: 'How many solutions?',
    prereqs: ['la-systems.solve2'],
    gen: (r) => {
      const a = r.nz(1, 4), b = r.nz(-4, 4), c = r.int(-6, 6), k = r.int(2, 3);
      const kind = r.pick(['unique', 'none', 'infinite'] as const);
      const second = kind === 'unique' ? [a * k, b * k + 1, c * k] : kind === 'none' ? [a * k, b * k, c * k + r.nz(1, 4)] : [a * k, b * k, c * k];
      const row = (p: number[]) => `${p[0]}x${p[1] < 0 ? '-' : '+'}${Math.abs(p[1])}y=${p[2]}`;
      const right = { unique: 'Exactly one solution', none: 'No solution', infinite: 'Infinitely many solutions' }[kind];
      return choice(r, {
        prompt: `How many solutions does ${m(R`\begin{cases}${row([a, b, c])}\\${row(second)}\end{cases}`)} have?`,
        correct: right,
        wrong: ['Exactly one solution', 'No solution', 'Infinitely many solutions'].filter((x) => x !== right),
        hint: 'Compare the second equation with a multiple of the first: same left side? same right side?',
        solution: [wl(row(second), kind === 'unique' ? 'Not a multiple of the first equation: the lines cross once.' : kind === 'none' ? 'Same left side as k times the first, different right side: parallel lines.' : 'Exactly k times the first: the same line.')],
      });
    },
  },
  {
    id: 'la-systems.multiplier',
    topic: 'la-systems',
    name: 'Elimination multipliers and pivots',
    gen: (r) => {
      const a = r.nz(1, 5), b = r.int(-5, 5), k = r.nz(-4, 4), d = r.int(-6, 6);
      const A = [[a, b], [a * k, d]];
      const piv = d - k * b;
      return numeric({
        prompt: `Eliminate below the first pivot of ${m(`A=${tm(A)}`)}. What is the second pivot?`,
        value: piv,
        truth: `${pyM(A)}.LUdecomposition()[1][1,1]`,
        hint: `The multiplier is ℓ = ${a * k}/${a} = ${k}. Subtract ℓ times row 1 from row 2.`,
        solution: [wl(`\\ell_{21}=\\frac{${a * k}}{${a}}=${k}`, 'Multiplier.'), wl(`${d}-${n(k, true)}\\cdot${n(b, true)}=${piv}`, 'New (2,2) entry: the second pivot.')],
        mistakes: [{ value: d + k * b, say: 'Subtract ℓ times row 1, don’t add it.' }],
      });
    },
  },
  // ------------------------------------------------------------------ determinants
  {
    id: 'la-determinants.det2',
    topic: 'la-determinants',
    name: '2×2 determinants',
    gen: (r) => {
      const A = mat2(r, -6, 6);
      return numeric({
        prompt: `Compute ${m(R`\det${tm(A)}`)}.`,
        value: det2(A),
        truth: `${pyM(A)}.det()`,
        hint: 'ad − bc.',
        solution: [wl(`${n(A[0][0], true)}\\cdot${n(A[1][1], true)}-${n(A[0][1], true)}\\cdot${n(A[1][0], true)}=${det2(A)}`, 'Main diagonal minus the other diagonal.')],
        mistakes: [{ value: A[0][0] * A[1][1] + A[0][1] * A[1][0], say: 'It is ad − bc (minus), not plus.' }],
      });
    },
  },
  {
    id: 'la-determinants.det3',
    topic: 'la-determinants',
    name: '3×3 determinants',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      const A = [[r.int(-3, 3), r.int(-3, 3), r.int(-3, 3)], [0, r.int(-3, 3), r.int(-3, 3)], [r.int(-3, 3), 0, r.int(-3, 3)]];
      const d = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
      return numeric({
        prompt: `Compute ${m(R`\det${tm(A)}`)}.`,
        value: d,
        truth: `${pyM(A)}.det()`,
        hint: 'Expand along the first row (signs + − +), or along a row/column with zeros.',
        solution: [wl(R`${n(A[0][0])}\det${tm([[A[1][1], A[1][2]], [A[2][1], A[2][2]]])}-${n(A[0][1], true)}\det${tm([[A[1][0], A[1][2]], [A[2][0], A[2][2]]])}+${n(A[0][2], true)}\det${tm([[A[1][0], A[1][1]], [A[2][0], A[2][1]]])}`, 'Cofactor expansion along row 1.'), wl(`=${d}`, 'Evaluate the 2×2 determinants.')],
      });
    },
  },
  {
    id: 'la-determinants.properties',
    topic: 'la-determinants',
    name: 'Properties of determinants',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      const d = r.nz(-5, 5), e = r.nz(-4, 4), k = r.int(2, 3), size = r.pick([2, 3]);
      const kind = r.pick(['scale', 'product', 'inverse', 'transpose'] as const);
      if (kind === 'scale')
        return numeric({ prompt: `A is ${size}×${size} with ${m(`\\det A=${d}`)}. Find ${m(`\\det(${k}A)`)}.`, value: k ** size * d, truth: `${k}**${size}*(${d})`, hint: `Each of the ${size} rows is multiplied by ${k}.`, solution: [wl(`\\det(${k}A)=${k}^{${size}}\\det A=${k ** size * d}`, 'Scaling an n×n matrix by k scales the determinant by kⁿ.')], mistakes: [{ value: k * d, say: `Every row is scaled, so the factor is ${k}^${size}, not ${k}.` }] });
      if (kind === 'product') return numeric({ prompt: `${m(`\\det A=${d}`)} and ${m(`\\det B=${e}`)}. Find ${m(`\\det(AB)`)}.`, value: d * e, truth: `(${d})*(${e})`, hint: 'Determinants multiply.', solution: [wl(`\\det(AB)=\\det A\\det B=${d * e}`, 'Volume scales compose.')], mistakes: [{ value: d + e, say: 'Determinants multiply under matrix products; they do not add.' }] });
      if (kind === 'inverse') {
        const f = frac(1, d);
        return numeric({ prompt: `${m(`\\det A=${d}`)}. Find ${m(`\\det(A^{-1})`)}.`, value: f.value, typed: f.text, tex: f.tex, truth: `Rational(1, ${d})`, hint: R`{{\det(A)\det(A^{-1})=\det I=1|det A times det A inverse equals 1}}.`, solution: [wl(`\\det(A^{-1})=\\frac{1}{${d}}`, 'The inverse undoes the volume scaling.')], mistakes: [{ value: -d, say: 'The determinant of the inverse is the reciprocal, 1/det A.' }] });
      }
      return numeric({ prompt: `${m(`\\det A=${d}`)}. Find ${m(R`\det(A^{\mathsf T})`)}.`, value: d, truth: `${d}`, hint: 'Transposing does not change the determinant.', solution: [wl(R`\det(A^{\mathsf T})=\det A=${d}`, 'Rows and columns play the same role.')], mistakes: [{ value: -d, say: 'Transposing keeps the determinant exactly; it does not change its sign.' }] });
    },
  },
  // ------------------------------------------------------------------ spaces
  {
    id: 'la-spaces.rank',
    topic: 'la-spaces',
    name: 'Rank of a matrix',
    prereqs: ['la-systems.multiplier'],
    gen: (r) => {
      const rk = r.int(1, 3);
      const u = [r.nz(-2, 2), r.int(-2, 2), r.int(-2, 2)], v = [0, r.nz(-2, 2), r.int(-2, 2)], w = [0, 0, r.nz(-2, 2)];
      const a = r.nz(-2, 2), b = r.int(-2, 2);
      const rows = rk === 3 ? [u, v, w] : rk === 2 ? [u, v, u.map((x, i) => a * x + b * v[i])] : [u, u.map((x) => a * x), u.map((x) => (a + 1 || 2) * x)];
      const A = r.shuffle(rows);
      return numeric({
        prompt: `What is the rank of ${m(tm(A))}?`,
        value: rk,
        truth: `${pyM(A)}.rank()`,
        hint: 'Eliminate to echelon form and count the non-zero rows (pivots), or look for rows that are combinations of others.',
        solution: [wl(`\\operatorname{rank}=${rk}`, rk === 3 ? 'The rows are independent.' : rk === 2 ? 'One row is a combination of the other two.' : 'All rows are multiples of one row.')],
        mistakes: [{ value: 3, say: 'Check for dependent rows: a row that is a combination of others adds no pivot.' }],
      });
    },
  },
  {
    id: 'la-spaces.nullity',
    topic: 'la-spaces',
    name: 'Rank–nullity',
    gen: (r) => {
      const mm = r.int(2, 6), nn = r.int(3, 8), rk = r.int(1, Math.min(mm, nn));
      return numeric({
        prompt: `A is a ${mm}×${nn} matrix of rank ${rk}. What is the dimension of its null space?`,
        value: nn - rk,
        truth: `${nn} - ${rk}`,
        hint: 'Rank + nullity = number of columns.',
        solution: [wl(`\\dim N(A)=n-r=${nn}-${rk}=${nn - rk}`, 'Each non-pivot column gives one free variable.')],
        mistakes: [{ value: mm - rk, say: 'Use the number of columns n (unknowns), not rows: nullity = n − r.' }],
      });
    },
  },
  {
    id: 'la-spaces.independence',
    topic: 'la-spaces',
    name: 'Linear independence',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      const a = [r.nz(-3, 3), r.int(-3, 3)], k = r.nz(-3, 3);
      const dep = r.u() < 0.5;
      const b = dep ? [k * a[0], k * a[1]] : [a[0] + r.nz(1, 2), a[1] - k];
      const isDep = a[0] * b[1] - a[1] * b[0] === 0;
      return choice(r, {
        prompt: `Are ${m(tv(a))} and ${m(tv(b))} linearly independent?`,
        correct: isDep ? 'No: one is a multiple of the other' : 'Yes',
        wrong: [isDep ? { text: 'Yes', say: 'Check: is one vector a multiple of the other (determinant 0)?' } : { text: 'No: one is a multiple of the other', say: 'The 2×2 determinant is not zero, so neither is a multiple of the other.' }],
        hint: 'Two vectors in the plane are dependent exactly when the determinant of the matrix with them as columns is 0.',
        solution: [wl(R`\det${tm([[a[0], b[0]], [a[1], b[1]]])}=${a[0] * b[1] - a[1] * b[0]}`, isDep ? 'Zero: dependent.' : 'Non-zero: independent.')],
      });
    },
  },
  // ------------------------------------------------------------------ orthogonality
  {
    id: 'la-orthogonality.orthogonal',
    topic: 'la-orthogonality',
    name: 'Orthogonal vectors',
    prereqs: ['la-vectors.dot'],
    gen: (r) => {
      const a = [r.nz(-4, 4), r.nz(-4, 4), r.nz(-3, 3)], b0 = r.int(-3, 3), b1 = r.int(-3, 3);
      const kk = frac(-(a[0] * b0 + a[1] * b1), a[2]);
      return numeric({
        prompt: `Find k so that ${m(tv(a))} and ${m(R`\begin{pmatrix}${b0}\\${b1}\\k\end{pmatrix}`)} are orthogonal.`,
        value: kk.value,
        typed: kk.text,
        tex: kk.tex,
        truth: `Rational(${-(a[0] * b0 + a[1] * b1)}, ${a[2]})`,
        hint: 'Orthogonal means the dot product is 0. Write it out and solve for k.',
        solution: [wl(`${a[0]}\\cdot${n(b0, true)}+${n(a[1], true)}\\cdot${n(b1, true)}+${n(a[2], true)}k=0`, 'Dot product equals zero.'), wl(`k=${kk.tex}`, 'Solve.')],
      });
    },
  },
  {
    id: 'la-orthogonality.leastsquares',
    topic: 'la-orthogonality',
    name: 'Least squares line through points',
    prereqs: ['la-orthogonality.orthogonal'],
    gen: (r) => {
      const b = r.int(-3, 3), c = r.int(-2, 4);
      const ys = [c + r.int(-1, 1), c + b + r.int(-1, 1), c + 2 * b + r.int(-1, 1)];
      const slope = frac(ys[2] - ys[0], 2);
      return numeric({
        prompt: `Fit the least-squares line ${m('y=C+Dt')} to the points ${m(`(0,${ys[0]}),\\ (1,${ys[1]}),\\ (2,${ys[2]})`)}. What is the slope D?`,
        value: slope.value,
        typed: slope.text,
        tex: slope.tex,
        truth: `(Matrix([[1,0],[1,1],[1,2]]).T*Matrix([[1,0],[1,1],[1,2]])).solve(Matrix([[1,0],[1,1],[1,2]]).T*Matrix([${ys.join(',')}]))[1]`,
        hint: R`Solve the normal equations {{A^{\mathsf T}A\hat x=A^{\mathsf T}b|A transpose A x hat equals A transpose b}} with rows (1, t).`,
        solution: [wl(R`A^{\mathsf T}A=\begin{pmatrix}3&3\\3&5\end{pmatrix},\ A^{\mathsf T}b=\begin{pmatrix}${ys[0] + ys[1] + ys[2]}\\${ys[1] + 2 * ys[2]}\end{pmatrix}`, 'Normal equations.'), wl(`D=${slope.tex}`, 'Solve the 2×2 system (with equally spaced t, D = (y₃ − y₁)/2).')],
        mistakes: [{ value: ys[1] - ys[0], say: 'That fits only the first two points. Least squares uses all of them.' }],
      });
    },
  },
  {
    id: 'la-orthogonality.gramschmidt',
    topic: 'la-orthogonality',
    name: 'Gram–Schmidt',
    prereqs: ['la-vectors.projection'],
    gen: (r) => {
      const a = [r.nz(-3, 3), r.int(-3, 3)], b = [r.int(-4, 4), r.int(-4, 4)];
      const c = (a[0] * b[0] + a[1] * b[1]) / (a[0] ** 2 + a[1] ** 2);
      const k = r.int(0, 1);
      const B = [b[0] - c * a[0], b[1] - c * a[1]];
      const f = frac(b[k] * (a[0] ** 2 + a[1] ** 2) - (a[0] * b[0] + a[1] * b[1]) * a[k], a[0] ** 2 + a[1] ** 2);
      return numeric({
        prompt: `Gram–Schmidt: from ${m(R`\mathbf a=${tv(a)}`)} and ${m(R`\mathbf b=${tv(b)}`)}, form ${m(R`\mathbf B=\mathbf b-\frac{\mathbf a\cdot\mathbf b}{\mathbf a\cdot\mathbf a}\mathbf a`)}. What is entry ${k + 1} of ${m(R`\mathbf B`)}?`,
        value: B[k],
        typed: f.text,
        tex: f.tex,
        truth: `(${pyM([[b[0]], [b[1]]])} - Rational(${a[0] * b[0] + a[1] * b[1]}, ${a[0] ** 2 + a[1] ** 2})*${pyM([[a[0]], [a[1]]])})[${k}]`,
        hint: 'Subtract the projection of b onto a from b.',
        solution: [wl(R`\frac{\mathbf a\cdot\mathbf b}{\mathbf a\cdot\mathbf a}=${frac(a[0] * b[0] + a[1] * b[1], a[0] ** 2 + a[1] ** 2).tex}`, 'Projection coefficient.'), wl(R`\mathbf B=${tv(B.map((x) => frac(Math.round(x * (a[0] ** 2 + a[1] ** 2)), a[0] ** 2 + a[1] ** 2).tex))}`, 'B is orthogonal to a.')],
      });
    },
  },
  // ------------------------------------------------------------------ eigen
  {
    id: 'la-eigen.values',
    topic: 'la-eigen',
    name: 'Eigenvalues of a 2×2 matrix',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      const l1 = r.int(-4, 5);
      let l2 = r.int(-4, 5);
      if (l2 === l1) l2 = l1 + 2;
      const p = r.nz(-2, 2);
      // A = S diag S^-1 with S = [[1,p],[0,1]] : upper triangular-ish with integer entries
      const A = [[l1, p * (l2 - l1)], [0, l2]];
      const big = Math.max(l1, l2);
      return numeric({
        prompt: `What is the larger eigenvalue of ${m(tm(r.u() < 0.5 ? A : [[A[1][1], 0], [A[0][1], A[0][0]]]))}?`,
        value: big,
        truth: `Max(*${pyM(A)}.eigenvals().keys())`,
        hint: R`Triangular matrix: the eigenvalues are on the diagonal. In general solve {{\det(A-\lambda I)=0|det of A minus lambda I equals 0}}.`,
        solution: [wl(R`\det(A-\lambda I)=(${l1}-\lambda)(${l2}-\lambda)`, 'Triangular: the determinant is the product of the diagonal.'), wl(`\\lambda=${l1},\\ ${l2}`, `Larger: ${big}.`)],
      });
    },
  },
  {
    id: 'la-eigen.tracedet',
    topic: 'la-eigen',
    name: 'Trace and determinant from eigenvalues',
    gen: (r) => {
      let A = mat2(r);
      while (A[0][0] + A[1][1] === 0) A = mat2(r);
      const askSum = r.u() < 0.5;
      return numeric({
        prompt: `For ${m(`A=${tm(A)}`)}, what is the ${askSum ? 'sum' : 'product'} of the eigenvalues?`,
        value: askSum ? A[0][0] + A[1][1] : det2(A),
        truth: askSum ? `${pyM(A)}.trace()` : `${pyM(A)}.det()`,
        hint: 'Sum of eigenvalues = trace; product = determinant. No need to find them.',
        solution: [wl(askSum ? R`\lambda_1+\lambda_2=\operatorname{tr}A=${A[0][0] + A[1][1]}` : R`\lambda_1\lambda_2=\det A=${det2(A)}`, 'From the characteristic polynomial λ² − (tr A)λ + det A.')],
        mistakes: [{ value: askSum ? det2(A) : A[0][0] + A[1][1], say: askSum ? 'The sum is the trace; the determinant is the product.' : 'The product is the determinant; the trace is the sum.' }],
      });
    },
  },
  {
    id: 'la-eigen.vector',
    topic: 'la-eigen',
    name: 'Finding an eigenvector',
    prereqs: ['la-eigen.values'],
    gen: (r) => {
      const l1 = r.int(-3, 4), mm = r.nz(-3, 3);
      let l2 = r.int(-3, 4);
      if (l2 === l1) l2 = l1 + 1;
      // A has eigenvector (1, mm) for l1 and (0, 1) for l2: A = [[l1, 0], [mm(l1 - l2), l2]]
      const A = [[l1, 0], [mm * (l1 - l2), l2]];
      return numeric({
        prompt: `${m(`A=${tm(A)}`)} has eigenvalue ${m(`\\lambda=${l1}`)} with an eigenvector ${m(R`\begin{pmatrix}1\\k\end{pmatrix}`)}. Find k.`,
        value: mm,
        truth: `solve(((${pyM(A)} - ${l1}*eye(2))*Matrix([1, Symbol('k')]))[1], Symbol('k'))[0]`,
        hint: R`Solve {{(A-\lambda I)\mathbf x=\mathbf 0|A minus lambda I times x equals 0}} with x = (1, k).`,
        solution: [wl(R`A-${n(l1, true)}I=${tm([[0, 0], [A[1][0], l2 - l1]])}`, 'Subtract λ on the diagonal.'), wl(`${A[1][0]}+${n(l2 - l1, true)}k=0\\Rightarrow k=${mm}`, 'Second row.')],
      });
    },
  },
  {
    id: 'la-eigen.powers',
    topic: 'la-eigen',
    name: 'Eigenvalues of powers and inverses',
    gen: (r) => {
      const l = r.pick([2, -2, 3, -3, 0.5]), kind = r.pick(['pow', 'inv', 'shift'] as const), k = r.int(2, 3), s = r.int(1, 5);
      const v = kind === 'pow' ? l ** k : kind === 'inv' ? 1 / l : l + s;
      const f = kind === 'inv' ? frac(l === 0.5 ? 2 : 1, l === 0.5 ? 1 : l) : null;
      return numeric({
        prompt: `A has an eigenvalue ${m(`\\lambda=${l}`)}. What is the corresponding eigenvalue of ${m(kind === 'pow' ? `A^{${k}}` : kind === 'inv' ? 'A^{-1}' : `A+${s}I`)}?`,
        value: v,
        typed: f ? f.text : String(v),
        tex: f ? f.tex : String(v),
        truth: kind === 'pow' ? `(${l})**${k}` : kind === 'inv' ? `1/(${l})` : `${l} + ${s}`,
        hint: R`If {{A\mathbf x=\lambda\mathbf x|A x equals lambda x}}, apply the operation to both sides.`,
        solution: [wl(kind === 'pow' ? R`A^{${k}}\mathbf x=\lambda^{${k}}\mathbf x` : kind === 'inv' ? R`A^{-1}\mathbf x=\tfrac1\lambda\mathbf x` : R`(A+${s}I)\mathbf x=(\lambda+${s})\mathbf x`, `Same eigenvector, eigenvalue ${v}.`)],
        mistakes: [{ value: kind === 'pow' ? l * k : kind === 'inv' ? -l : l * s, say: 'Apply the operation to λ itself: powers raise it, the inverse takes the reciprocal, a shift adds.' }],
      });
    },
  },
  // ------------------------------------------------------------------ symmetric
  {
    id: 'la-symmetric.posdef',
    topic: 'la-symmetric',
    name: 'Positive definite test',
    prereqs: ['la-determinants.det2'],
    gen: (r) => {
      const a = r.int(-2, 5), c = r.int(1, 6), b = r.int(-4, 4);
      const A = [[a, b], [b, c]];
      const pd = a > 0 && a * c - b * b > 0;
      return choice(r, {
        prompt: `Is ${m(tm(A))} positive definite?`,
        correct: pd ? 'Yes' : 'No',
        wrong: [{ text: pd ? 'No' : 'Yes', say: 'For a symmetric 2×2 matrix, positive definite ⇔ a > 0 and det > 0 (both leading minors positive).' }],
        hint: 'Check the leading minors: the top-left entry and the determinant.',
        solution: [wl(R`a=${a},\ \ \det=${a * c - b * b}`, pd ? 'Both positive: positive definite.' : 'Not both positive: not positive definite.')],
      });
    },
  },
  {
    id: 'la-symmetric.quadform',
    topic: 'la-symmetric',
    name: 'Quadratic forms',
    gen: (r) => {
      const A = [[r.int(1, 5), r.int(-3, 3)], [0, r.int(1, 5)]];
      A[1][0] = A[0][1];
      const x = [r.int(-3, 3), r.int(-3, 3)];
      const v = A[0][0] * x[0] ** 2 + 2 * A[0][1] * x[0] * x[1] + A[1][1] * x[1] ** 2;
      return numeric({
        prompt: `Compute ${m(R`\mathbf x^{\mathsf T}A\mathbf x`)} for ${m(`A=${tm(A)}`)} and ${m(R`\mathbf x=${tv(x)}`)}.`,
        value: v,
        truth: `(${pyM([x])}*${pyM(A)}*${pyM([[x[0]], [x[1]]])})[0]`,
        hint: R`{{\mathbf x^{\mathsf T}A\mathbf x=ax_1^{2}+2bx_1x_2+cx_2^{2}|a x 1 squared plus 2 b x 1 x 2 plus c x 2 squared}}.`,
        solution: [wl(`${A[0][0]}(${x[0]})^{2}+2(${A[0][1]})(${x[0]})(${x[1]})+${A[1][1]}(${x[1]})^{2}=${v}`, 'Expand the quadratic form.')],
        mistakes: [{ value: A[0][0] * x[0] ** 2 + A[0][1] * x[0] * x[1] + A[1][1] * x[1] ** 2, say: 'The off-diagonal entry appears twice (once as a₁₂, once as a₂₁): the cross term is 2b x₁x₂.' }],
      });
    },
  },
  {
    id: 'la-symmetric.cholesky',
    topic: 'la-symmetric',
    name: 'Cholesky factorisation',
    prereqs: ['la-symmetric.posdef'],
    gen: (r) => {
      const l11 = r.int(1, 4), l21 = r.int(-3, 3), l22 = r.int(1, 4);
      const A = [[l11 * l11, l11 * l21], [l11 * l21, l21 * l21 + l22 * l22]];
      const ask = r.pick(['l21', 'l22'] as const);
      return numeric({
        prompt: `${m(`A=${tm(A)}=LL^{\\mathsf T}`)} with L lower triangular and positive diagonal. Find ${m(ask === 'l21' ? 'L_{21}' : 'L_{22}')}.`,
        value: ask === 'l21' ? l21 : l22,
        truth: `${pyM(A)}.cholesky()[${ask === 'l21' ? '1,0' : '1,1'}]`,
        hint: R`{{L_{11}=\sqrt{a_{11}}|L 1 1 is root of a 1 1}}, {{L_{21}=a_{21}/L_{11}|L 2 1 equals a 2 1 over L 1 1}}, {{L_{22}=\sqrt{a_{22}-L_{21}^{2}}|L 2 2 is root of a 2 2 minus L 2 1 squared}}.`,
        solution: [wl(`L_{11}=\\sqrt{${A[0][0]}}=${l11},\\ L_{21}=\\frac{${A[1][0]}}{${l11}}=${l21}`, 'First column.'), wl(`L_{22}=\\sqrt{${A[1][1]}-${l21 * l21}}=${l22}`, 'Then the diagonal.')],
      });
    },
  },
  // ------------------------------------------------------------------ SVD
  {
    id: 'la-svd.singular',
    topic: 'la-svd',
    name: 'Singular values',
    prereqs: ['la-eigen.values'],
    gen: (r) => {
      const c = r.pick([
        { A: [[3, 0], [4, 5]], s: [3 * Math.sqrt(5), Math.sqrt(5)], st: ['3\\sqrt5', '\\sqrt5'], sp: ['3*sqrt(5)', 'sqrt(5)'] },
        { A: [[2, 0], [0, -3]], s: [3, 2], st: ['3', '2'], sp: ['3', '2'] },
        { A: [[0, 4], [-1, 0]], s: [4, 1], st: ['4', '1'], sp: ['4', '1'] },
        { A: [[1, 1], [1, 1]], s: [2, 0], st: ['2', '0'], sp: ['2', '0'] },
        { A: [[3, 4], [0, 0]], s: [5, 0], st: ['5', '0'], sp: ['5', '0'] },
      ]);
      const k = r.int(0, 1);
      return numeric({
        prompt: `What is the ${k ? 'smaller' : 'largest'} singular value of ${m(tm(c.A))}?`,
        value: c.s[k],
        typed: c.sp[k],
        tex: c.st[k],
        truth: `sqrt(${k ? 'Min' : 'Max'}(*(${pyM(c.A)}.T*${pyM(c.A)}).eigenvals().keys()))`,
        hint: R`Singular values are square roots of the eigenvalues of {{A^{\mathsf T}A|A transpose A}}.`,
        solution: [wl(R`A^{\mathsf T}A=${tm([[c.A[0][0] ** 2 + c.A[1][0] ** 2, c.A[0][0] * c.A[0][1] + c.A[1][0] * c.A[1][1]], [c.A[0][0] * c.A[0][1] + c.A[1][0] * c.A[1][1], c.A[0][1] ** 2 + c.A[1][1] ** 2]])}`, 'Form AᵀA.'), wl(R`\sigma=${c.st[0]},\ ${c.st[1]}`, 'Square roots of its eigenvalues.')],
      });
    },
  },
  {
    id: 'la-svd.lowrank',
    topic: 'la-svd',
    name: 'Low-rank approximation error',
    prereqs: ['la-svd.singular'],
    gen: (r) => {
      const s = [r.int(6, 12), r.int(3, 5), r.int(1, 2)];
      const k = r.int(1, 2);
      const err = s[k];
      return numeric({
        prompt: `A has singular values ${m(s.join(',\\ '))}. What is the smallest possible 2-norm error ${m(R`\lVert A-A_{${k}}\rVert_2`)} of a rank-${k} approximation?`,
        value: err,
        truth: `${s[k]}`,
        hint: 'Eckart–Young: truncating the SVD after k terms is optimal; the error is the next singular value.',
        solution: [wl(R`\lVert A-A_{${k}}\rVert_2=\sigma_{${k + 1}}=${err}`, 'The first singular value left out.')],
        mistakes: [{ value: s[k - 1], say: 'The error is the first singular value you drop (σ_{k+1}), not the last one you keep.' }],
      });
    },
  },
  {
    id: 'la-svd.condition',
    topic: 'la-svd',
    name: 'Condition number',
    prereqs: ['la-svd.singular'],
    gen: (r) => {
      const s1 = r.pick([10, 100, 1000, 50]), sn = r.pick([0.1, 1, 0.5, 2]);
      const k = s1 / sn;
      return numeric({
        prompt: `The largest and smallest singular values of A are ${s1} and ${sn}. What is its 2-norm condition number?`,
        value: k,
        truth: `Rational(${s1 * 10}, ${sn * 10})`,
        hint: R`{{\kappa=\sigma_{\max}/\sigma_{\min}|kappa equals sigma max over sigma min}}.`,
        solution: [wl(R`\kappa=\frac{${s1}}{${sn}}=${k}`, `You may lose about log₁₀ κ ≈ ${Math.log10(k).toFixed(1)} digits when solving Ax = b.`)],
        mistakes: [{ value: sn / s1, say: 'Largest over smallest: κ ≥ 1.' }],
      });
    },
  },
  // ------------------------------------------------------------------ computation
  {
    id: 'la-computation.flops',
    topic: 'la-computation',
    name: 'Cost of solving linear systems',
    gen: (r) => {
      const n0 = r.pick([100, 1000, 2000, 300]), f = r.pick([2, 10, 3]);
      return numeric({
        prompt: `Gaussian elimination costs about ${m(R`\tfrac23n^{3}`)} operations. By what factor does the cost grow if n goes from ${n0} to ${f * n0}?`,
        value: f ** 3,
        truth: `${f}**3`,
        hint: 'Cubic growth: multiply n by f, multiply the cost by f³.',
        solution: [wl(`(${f})^{3}=${f ** 3}`, 'The constant 2/3 cancels.')],
        mistakes: [{ value: f, say: 'Elimination is cubic in n, so the cost grows like f³, not f.' }, { value: f * f, say: 'Elimination is cubic, not quadratic.' }],
      });
    },
  },
  {
    id: 'la-computation.digits',
    topic: 'la-computation',
    name: 'Digits lost to conditioning',
    prereqs: ['la-svd.condition'],
    gen: (r) => {
      const e = r.int(2, 12);
      return numeric({
        prompt: `In double precision (about 16 significant digits), roughly how many correct digits can you expect in the solution of ${m(R`A\mathbf x=\mathbf b`)} if ${m(R`\kappa(A)\approx10^{${e}}`)}?`,
        value: 16 - e,
        truth: `16 - ${e}`,
        absTol: 1,
        hint: R`Rule of thumb: you lose about {{\log_{10}\kappa|log base 10 of kappa}} digits.`,
        solution: [wl(`16-${e}=${16 - e}`, 'Relative error ≈ κ × machine epsilon.')],
        mistakes: [{ value: e, say: 'That is how many digits are lost. The question asks how many remain.' }],
      });
    },
  },
  {
    id: 'la-computation.sparse',
    topic: 'la-computation',
    name: 'Sparse matrices',
    gen: (r) => {
      const nn = r.pick([100, 1000, 10000, 500]);
      return numeric({
        prompt: `An ${nn}×${nn} tridiagonal matrix (non-zeros only on the main diagonal and the two next to it) has how many non-zero entries?`,
        value: 3 * nn - 2,
        truth: `3*${nn} - 2`,
        hint: 'n on the main diagonal and n − 1 on each neighbouring diagonal.',
        solution: [wl(`${nn}+2(${nn}-1)=${3 * nn - 2}`, `Versus ${nn * nn} entries if stored densely.`)],
        mistakes: [{ value: nn * nn, say: 'That is the dense size. Count only the three diagonals.' }, { value: 3 * nn, say: 'The off-diagonals are one shorter: n − 1 entries each.' }],
      });
    },
  },
];
