/**
 * Complex numbers and Fourier analysis 5.1 — Complex numbers.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { arrow } from '../../linalg';
import { type C, cabs, carg, cconj, cdiv, cmul, cpow, fmtC, polar, sayC, toPt } from '../../complex';

const R = String.raw;
const deg = (r: number) => (r * 180) / Math.PI;
const unit: SceneItem = { kind: 'polyline', points: range(0, 2 * Math.PI, 121).map((t) => [Math.cos(t), Math.sin(t)] as Pt), role: 'muted', width: 1.2, dash: true, closed: true };
const plane = (r: number, items: SceneItem[], alt: string) => scene([-r, r], [-r, r], items, alt, { size: [420, 420], xLabel: 'Re', yLabel: 'Im' });

// ------------------------------------------------------------------ animations

function rotateAnim(): AnimationDef {
  const z: C = [2, 1];
  const pts: C[] = [z, cmul([0, 1], z), cmul([-1, 0], z), cmul([0, -1], z)];
  const names = ['z', 'iz', 'i²z', 'i³z'];
  const roles = ['q-x', 'q-a', 'error', 'q-t'] as const;
  return anim(
    'times-i',
    'Multiplying by i is a quarter turn',
    [0, 1, 2, 3].map((k) =>
      frame(
        plane(3, [...pts.slice(0, k + 1).flatMap((p, j) => [arrow([0, 0], toPt(p), roles[j]), { kind: 'point' as const, at: toPt(p), role: roles[j], r: 4, label: names[j], labelDir: 'ne' as const }]), { kind: 'polyline', points: range(0, 2 * Math.PI, 121).map((t) => [Math.sqrt(5) * Math.cos(t), Math.sqrt(5) * Math.sin(t)] as Pt), role: 'muted', width: 1, dash: true, closed: true }], `The point ${names[k]} in the complex plane.`),
        k === 0
          ? 'The complex number z equals 2 plus i is the point 2, 1 in the plane: real part across, imaginary part up.'
          : k === 1
            ? 'Multiply by i: i times 2 plus i equals 2 i plus i squared, which is minus 1 plus 2 i. The arrow has turned 90 degrees anticlockwise, same length.'
            : k === 2
              ? 'Multiply by i again: minus 2 minus i. Two quarter turns make a half turn, which is multiplying by minus 1. That is why i squared equals minus 1.'
              : 'A third time: 1 minus 2 i. A fourth would bring us back to z, since i to the fourth equals 1.',
        k === 0 ? { tex: R`i^2=-1,\quad z=a+bi`, say: 'i squared equals minus 1, and z equals a plus b i' } : undefined,
      ),
    ),
  );
}

function productAnim(): AnimationDef {
  const z = polar(1.5, (20 * Math.PI) / 180), w = polar(1.3, (50 * Math.PI) / 180);
  const zw = cmul(z, w);
  const arc = (r: number, a0: number, a1: number, role: 'q-x' | 'q-a' | 'error'): SceneItem => ({ kind: 'polyline', points: range(a0, a1, 30).map((t) => [r * Math.cos(t), r * Math.sin(t)] as Pt), role, width: 2 });
  return anim(
    'complex-product',
    'Lengths multiply, angles add',
    [
      frame(plane(2.5, [unit, arrow([0, 0], toPt(z), 'q-x'), arrow([0, 0], toPt(w), 'q-a'), arc(0.5, 0, carg(z), 'q-x'), arc(0.7, 0, carg(w), 'q-a'), { kind: 'label', at: toPt(z), text: 'z', role: 'q-x', size: 15 }, { kind: 'label', at: toPt(w), text: 'w', role: 'q-a', size: 15 }], 'Two arrows z and w from the origin with their angles marked.'), 'Two complex numbers in polar form: z has length 1.5 at 20 degrees, w has length 1.3 at 50 degrees.', { tex: R`z=r e^{i\theta}=r(\cos\theta+i\sin\theta)`, say: 'z equals r e to the i theta, which is r times cosine theta plus i sine theta' }),
      frame(plane(2.5, [unit, arrow([0, 0], toPt(z), 'q-x', 2), arrow([0, 0], toPt(w), 'q-a', 2), arrow([0, 0], toPt(zw), 'error'), arc(0.45, 0, carg(zw), 'error'), { kind: 'label', at: toPt(zw), text: 'zw', role: 'error', size: 15 }], 'The product arrow zw at a larger angle and length.'), `Their product has length 1.5 times 1.3, which is ${fmt(cabs(zw), 3)}, at angle 20 plus 50, which is ${fmt(deg(carg(zw)), 3)} degrees. Multiplying complex numbers scales and rotates.`, { tex: R`r_1e^{i\theta_1}\cdot r_2e^{i\theta_2}=r_1r_2\,e^{i(\theta_1+\theta_2)}`, say: 'r 1 e to the i theta 1 times r 2 e to the i theta 2 equals r 1 r 2 e to the i theta 1 plus theta 2' }),
      frame(plane(2.5, [unit, arrow([0, 0], toPt(z), 'q-x', 2), arrow([0, 0], toPt(cconj(z)), 'q-t'), { kind: 'segment', a: toPt(z), b: toPt(cconj(z)), role: 'muted', dash: true }, { kind: 'label', at: toPt(cconj(z)), text: 'z̄', role: 'q-t', size: 15 }], 'z and its mirror image below the real axis.'), `The conjugate z bar flips the sign of the imaginary part: a mirror image in the real axis, angle minus 20 degrees. z times z bar equals the length squared, ${fmt(cabs(z) ** 2, 3)}, a real number: the trick behind division.`, { tex: R`z\bar z=\lvert z\rvert^2,\qquad\frac1z=\frac{\bar z}{\lvert z\rvert^2}`, say: 'z times z bar equals the modulus squared, and 1 over z equals z bar over the modulus squared' }),
    ],
  );
}

function rootsAnim(): AnimationDef {
  return anim(
    'roots-of-unity',
    'Roots of unity',
    [3, 5, 8].map((n) => {
      const pts: Pt[] = Array.from({ length: n }, (_, k) => toPt(polar(1, (2 * Math.PI * k) / n)));
      return frame(
        plane(1.5, [unit, { kind: 'polyline', points: pts, role: 'q-a', width: 2, closed: true }, ...pts.map((p, k) => ({ kind: 'point' as const, at: p, role: (k === 0 ? 'error' : 'q-a') as 'error' | 'q-a', r: 5 }))], `The ${n} solutions of z to the ${n} equals 1, evenly spaced on the unit circle.`),
        n === 3
          ? 'The equation z cubed equals 1 has three solutions, not one: 1 and two complex numbers at 120 and 240 degrees. Cubing each one triples its angle to a whole turn.'
          : n === 8
            ? 'Eight eighth roots, 45 degrees apart. These numbers, e to the 2 pi i k over N, are exactly the frequencies the discrete Fourier transform uses (5.5).'
            : 'The five fifth roots of unity form a regular pentagon. In general the n-th roots are e to the 2 pi i k over n for k from 0 to n minus 1.',
        n === 3 ? { tex: R`z^n=1\iff z=e^{2\pi ik/n},\ k=0,\dots,n-1`, say: 'z to the n equals 1 exactly when z equals e to the 2 pi i k over n, for k from 0 to n minus 1' } : undefined,
      );
    }),
  );
}

function spiralReveal(): AnimationDef {
  const w: C = [1, 1];
  const pows = range(0, 8, 9).map((k) => cpow(w, k));
  return anim(
    'powers-spiral',
    'Powers of 1 + i',
    [2, 4, 8].map((n) => {
      const pts = pows.slice(0, n + 1).map(toPt);
      return frame(
        scene([-18, 18], [-18, 18], [{ kind: 'polyline', points: pts, role: 'q-a', width: 2 }, ...pts.map((p, k) => ({ kind: 'point' as const, at: p, role: (k === n ? 'error' : 'q-a') as 'error' | 'q-a', r: 4 }))], `Powers of 1 plus i up to the power ${n}.`, { size: [420, 420], xLabel: 'Re', yLabel: 'Im' }),
        n === 8
          ? `By the 8th power the points have gone once round, and the length is root 2 to the 8, which is 16: indeed 1 plus i to the 8 equals ${sayC(pows[8])}. An outward spiral.`
          : `Powers 0 to ${n}: each step turns 45 degrees and stretches by root 2. 1 plus i to the ${n} equals ${sayC(pows[n])}.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const complexLab: SandboxDef = {
  id: 'complex-lab',
  title: 'Complex arithmetic by dragging',
  intro: R`Drag z (blue) and w (yellow). The red arrow shows the chosen result. Watch lengths and angles: addition is vector addition, multiplication multiplies lengths and adds angles.`,
  points: [
    { id: 'z', label: 'z', init: [1.5, 0.5], role: 'q-x', constrain: (p) => [Math.max(-3, Math.min(3, p[0])), Math.max(-3, Math.min(3, p[1]))] },
    { id: 'w', label: 'w', init: [0.5, 1], role: 'q-a', constrain: (p) => [Math.max(-3, Math.min(3, p[0])), Math.max(-3, Math.min(3, p[1]))] },
  ],
  choices: [{ id: 'op', label: 'Show', init: 'mul', options: [{ value: 'add', label: 'z + w' }, { value: 'mul', label: 'z · w' }, { value: 'div', label: 'z / w' }, { value: 'conj', label: 'z̄ (conjugate)' }, { value: 'sq', label: 'z²' }] }],
  render: (s) => {
    const z: C = [s.points.z[0], s.points.z[1]], w: C = [s.points.w[0], s.points.w[1]];
    const op = s.choices.op;
    const res: C = op === 'add' ? [z[0] + w[0], z[1] + w[1]] : op === 'mul' ? cmul(z, w) : op === 'div' ? (cabs(w) > 1e-9 ? cdiv(z, w) : [0, 0]) : op === 'conj' ? cconj(z) : cmul(z, z);
    const clip = (c: C): Pt => [Math.max(-6, Math.min(6, c[0])), Math.max(-6, Math.min(6, c[1]))];
    const items: SceneItem[] = [unit, arrow([0, 0], toPt(z), 'q-x', 2.5), ...(op === 'conj' || op === 'sq' ? [] : [arrow([0, 0], toPt(w), 'q-a', 2.5)]), arrow([0, 0], clip(res), 'error'), ...(op === 'add' ? [{ kind: 'segment' as const, a: toPt(z), b: clip(res), role: 'q-a' as const, dash: true }, { kind: 'segment' as const, a: toPt(w), b: clip(res), role: 'q-x' as const, dash: true }] : [])];
    const readouts: Readout[] = [
      { label: 'z', value: `${fmtC(z)}  (|z| ${fmt(cabs(z), 3)}, ${fmt(deg(carg(z)), 3)}°)`, role: 'q-x' },
      ...(op === 'conj' || op === 'sq' ? [] : [{ label: 'w', value: `${fmtC(w)}  (|w| ${fmt(cabs(w), 3)}, ${fmt(deg(carg(w)), 3)}°)`, role: 'q-a' as const }]),
      { label: 'result', value: `${fmtC(res)}  (|·| ${fmt(cabs(res), 3)}, ${fmt(deg(carg(res)), 3)}°)`, role: 'error' },
    ];
    return { scene: scene([-6, 6], [-6, 6], items, 'Complex numbers z, w and the result as arrows.', { size: [440, 440], xLabel: 'Re', yLabel: 'Im' }), readouts };
  },
  tryThis: [
    'Product: put w on the unit circle. The result is z rotated by w’s angle, same length.',
    'Product: put w at i (0, 1). The result is z turned 90°.',
    'Check that the product’s angle is the sum of the two angles (up to 360°).',
    'z²: drag z around the unit circle once; z² goes round twice.',
  ],
};

// ------------------------------------------------------------------ topic

const th = (55 * Math.PI) / 180;
const hookScene = plane(1.5, [unit, arrow([0, 0], [Math.cos(th), Math.sin(th)], 'error'), { kind: 'segment', a: [0, 0], b: [Math.cos(th), 0], role: 'q-x', width: 3 }, { kind: 'segment', a: [Math.cos(th), 0], b: [Math.cos(th), Math.sin(th)], role: 'q-a', width: 3 }, { kind: 'label', at: [Math.cos(th) / 2, -0.12], text: 'cos θ', role: 'q-x', size: 14 }, { kind: 'label', at: [Math.cos(th) + 0.22, Math.sin(th) / 2], text: 'i sin θ', role: 'q-a', size: 14 }, { kind: 'label', at: [Math.cos(th) + 0.1, Math.sin(th) + 0.12], text: 'e^(iθ)', role: 'error', size: 15 }], 'A unit circle with an arrow at angle theta split into cosine across and sine up.');

const topic: Topic = {
  id: 'fo-complex',
  course: 'fourier',
  number: '5.1',
  title: 'Complex numbers',
  blurb: 'The plane, polar form, Euler’s formula.',
  icon: 'i',
  prereqs: ['f-trig', 'f-explog'],
  glossary: [
    { id: 'imaginary-unit', term: 'Imaginary unit i', def: 'A number with {{i^2=-1|i squared equals minus 1}}. Geometrically, multiplying by i turns the plane a quarter turn anticlockwise.' },
    { id: 'complex-number', term: 'Complex number', def: '{{z=a+bi|z equals a plus b i}} with real part a and imaginary part b; a point (a, b) in the plane.' },
    { id: 'complex-plane', term: 'Complex plane', def: 'The plane with the real part along the horizontal axis and the imaginary part up: every complex number is a point or an arrow from 0.' },
    { id: 'modulus', term: 'Modulus |z|', def: 'The length {{\\lvert z\\rvert=\\sqrt{a^2+b^2}|the modulus is root a squared plus b squared}}: the distance from 0.' },
    { id: 'complex-argument', term: 'Argument arg z', def: 'The angle of z from the positive real axis (in radians), defined up to multiples of 2π. Computed with atan2(b, a).' },
    { id: 'complex-conjugate', term: 'Complex conjugate', def: '{{\\bar z=a-bi|z bar equals a minus b i}}: the mirror image in the real axis. {{z\\bar z=\\lvert z\\rvert^2|z z bar equals the modulus squared}}.' },
    { id: 'polar-form', term: 'Polar form', def: '{{z=re^{i\\theta}=r(\\cos\\theta+i\\sin\\theta)|z equals r e to the i theta}} with r = |z| and θ = arg z. Best for multiplying, dividing and powers.' },
    { id: 'euler-formula', term: 'Euler’s formula', def: '{{e^{i\\theta}=\\cos\\theta+i\\sin\\theta|e to the i theta equals cosine theta plus i sine theta}}: the point at angle θ on the unit circle.' },
    { id: 'de-moivre', term: 'De Moivre’s formula', def: '{{(re^{i\\theta})^n=r^ne^{in\\theta}|r e to the i theta, to the n, equals r to the n e to the i n theta}}: raise the length to the n and multiply the angle by n.' },
    { id: 'roots-of-unity', term: 'Roots of unity', def: 'The n solutions of {{z^n=1|z to the n equals 1}}: {{e^{2\\pi ik/n}|e to the 2 pi i k over n}}, the corners of a regular n-gon on the unit circle.' },
    { id: 'fundamental-theorem-algebra', term: 'Fundamental theorem of algebra', def: 'Every polynomial of degree n ≥ 1 has exactly n complex roots, counted with multiplicity.' },
  ],
  formulas: [
    { name: 'Arithmetic', tex: R`(a+bi)(c+di)=(ac-bd)+(ad+bc)i`, say: 'a plus b i times c plus d i equals a c minus b d, plus a d plus b c times i' },
    { name: 'Modulus and conjugate', tex: R`\lvert z\rvert=\sqrt{a^2+b^2},\quad\bar z=a-bi,\quad z\bar z=\lvert z\rvert^2`, say: 'the modulus is root a squared plus b squared, the conjugate is a minus b i, and z z bar is the modulus squared' },
    { name: 'Division', tex: R`\frac zw=\frac{z\bar w}{\lvert w\rvert^2}`, say: 'z over w equals z w bar over the modulus of w squared' },
    { name: 'Euler', tex: R`e^{i\theta}=\cos\theta+i\sin\theta,\qquad e^{i\pi}+1=0`, say: 'e to the i theta equals cosine theta plus i sine theta; e to the i pi plus 1 equals 0' },
    { name: 'Polar multiplication', tex: R`r_1e^{i\theta_1}\,r_2e^{i\theta_2}=r_1r_2e^{i(\theta_1+\theta_2)}`, say: 'lengths multiply and angles add' },
    { name: 'Cosine and sine', tex: R`\cos\theta=\frac{e^{i\theta}+e^{-i\theta}}2,\quad\sin\theta=\frac{e^{i\theta}-e^{-i\theta}}{2i}`, say: 'cosine theta is e to the i theta plus e to the minus i theta over 2; sine theta is their difference over 2 i' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'Rotations, oscillations and waves are everywhere in science, and trigonometry makes them messy. Is there a number system where turning is just multiplying?',
      scene: hookScene,
      teaser: R`Yes: the complex numbers. Points of the plane become numbers, and multiplying by {{e^{i\theta}|e to the i theta}} rotates by θ. Euler’s formula {{e^{i\theta}=\cos\theta+i\sin\theta|e to the i theta equals cosine theta plus i sine theta}} ties exponentials to the unit circle (drawn here). Every topic in this course, from AC circuits to the FFT, runs on this one idea.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: numbers in the plane',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'You need trigonometry (0.4) and exponentials (0.3). Complex numbers already appeared as eigenvalues of rotations (2.7) and as the roots behind oscillating ODE solutions (3.3–3.4). Here they become a tool of their own; phasors (5.2), Fourier series (5.3) and the FFT (5.5) build on them.' },
          ],
        },
        {
          id: 'what',
          title: 'What a complex number is',
          blocks: [
            { type: 'p', text: R`Invent a number [[imaginary-unit|i]] with {{i^2=-1|i squared equals minus 1}} and allow {{z=a+bi|z equals a plus b i}}: a [[complex-number|complex number]] with real part a and imaginary part b. Draw it as the point (a, b) in the [[complex-plane|complex plane]].` },
            { type: 'p', text: R`Add and subtract part by part, like vectors. Multiply by expanding and using {{i^2=-1|i squared equals minus 1}}: {{(1+2i)(3-i)=3-i+6i-2i^2=5+5i|1 plus 2 i times 3 minus i equals 5 plus 5 i}}. All the usual algebra rules still hold.` },
          ],
        },
        {
          id: 'size',
          title: 'Length, angle and conjugate',
          blocks: [
            { type: 'p', text: R`The [[modulus]] {{\lvert z\rvert=\sqrt{a^2+b^2}|the modulus is root a squared plus b squared}} is the distance from 0; the [[complex-argument|argument]] θ is the angle from the positive real axis, computed with atan2(b, a) so the quadrant is right.` },
            { type: 'p', text: R`The [[complex-conjugate|conjugate]] {{\bar z=a-bi|z bar equals a minus b i}} mirrors z in the real axis, and {{z\bar z=a^2+b^2=\lvert z\rvert^2|z times z bar equals the modulus squared}} is real. To divide, multiply top and bottom by the conjugate of the bottom: {{\frac{1}{1+i}=\frac{1-i}{2}|1 over 1 plus i equals 1 minus i over 2}}.` },
          ],
        },
        {
          id: 'why',
          title: 'Why bother?',
          blocks: [
            { type: 'p', text: R`With complex numbers every polynomial factors completely: {{x^2+1=(x-i)(x+i)|x squared plus 1 equals x minus i times x plus i}}. This is the [[fundamental-theorem-algebra|fundamental theorem of algebra]]: degree n means exactly n roots. Real polynomials have complex roots in conjugate pairs, which is why oscillating ODEs (3.3) have pairs {{\alpha\pm i\omega|alpha plus or minus i omega}}.` },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: multiplying by i as a quarter turn, multiplication as “lengths multiply, angles add”, and the roots of unity.', anims: [rotateAnim(), productAnim(), rootsAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-mod', prompt: 'What is |−3 + 4i|?', answer: { kind: 'mc', options: ['1', '5', '7', '−5'], correct: 1 }, explain: '√(9 + 16).' },
        { id: 'rc-i', prompt: 'Multiplying a complex number by i…', answer: { kind: 'mc', options: ['Doubles it', 'Reflects it in the real axis', 'Rotates it 90° anticlockwise', 'Makes it real'], correct: 2 }, explain: 'i = e^(iπ/2): length 1, angle 90°.' },
        { id: 'rc-conj', prompt: 'z z̄ is always…', answer: { kind: 'mc', options: ['Zero', 'A non-negative real number', 'Purely imaginary', 'Equal to z²'], correct: 1 }, explain: 'It equals |z|².' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: polar form and Euler’s formula',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'euler',
          title: 'Euler’s formula',
          blocks: [
            { type: 'p', text: R`Put {{i\theta|i theta}} into the exponential series (1.7): {{e^{i\theta}=1+i\theta-\frac{\theta^2}{2!}-i\frac{\theta^3}{3!}+\dots|the series for e to the i theta}}. The real terms are the cosine series and the imaginary ones the sine series, so [[euler-formula|Euler’s formula]]: {{e^{i\theta}=\cos\theta+i\sin\theta|e to the i theta equals cosine theta plus i sine theta}}. It is the point at angle θ on the unit circle. With θ = π: {{e^{i\pi}+1=0|e to the i pi plus 1 equals 0}}.` },
          ],
        },
        {
          id: 'polar',
          title: 'Polar form',
          blocks: [
            { type: 'p', text: R`Every z can be written in [[polar-form|polar form]] {{z=re^{i\theta}|z equals r e to the i theta}} with r = |z| and θ = arg z. The exponent rule {{e^{i\alpha}e^{i\beta}=e^{i(\alpha+\beta)}|e to the i alpha times e to the i beta equals e to the i alpha plus beta}} makes multiplication geometric: lengths multiply, angles add. Dividing divides lengths and subtracts angles.` },
            { type: 'p', text: R`Powers: [[de-moivre|De Moivre]] {{(re^{i\theta})^n=r^ne^{in\theta}|r e to the i theta to the n equals r to the n e to the i n theta}}. Comparing real and imaginary parts of {{(e^{i\theta})^2|e to the i theta squared}} gives {{\cos2\theta=\cos^2\theta-\sin^2\theta|cosine 2 theta equals cosine squared minus sine squared}} and {{\sin2\theta=2\sin\theta\cos\theta|sine 2 theta equals 2 sine theta cosine theta}} for free.` },
          ],
        },
        {
          id: 'roots',
          title: 'Roots',
          blocks: [
            { type: 'p', text: R`{{z^n=1|z to the n equals 1}} has n solutions, the [[roots-of-unity|roots of unity]] {{e^{2\pi ik/n}|e to the 2 pi i k over n}}, evenly spaced on the unit circle; they sum to 0. Any {{z^n=w|z to the n equals w}} has n roots: take the n-th root of |w| and divide the angle (plus multiples of 2π) by n.` },
            { type: 'p', text: R`Writing {{\cos\theta=\frac{e^{i\theta}+e^{-i\theta}}2|cosine theta equals e to the i theta plus e to the minus i theta over 2}} turns every trigonometric identity into exponential algebra. Fourier analysis (5.3–5.5) uses this constantly.` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: complexLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Start at 1 and keep multiplying by 1 + i. Where do the points go?',
      answer: { kind: 'mc', options: ['Along a straight line', 'Round the unit circle', 'An outward spiral', 'They jump back and forth on the real axis'], correct: 2 },
      reveal: spiralReveal(),
      explain: R`{{1+i=\sqrt2\,e^{i\pi/4}|1 plus i equals root 2 e to the i pi over 4}}: each multiplication turns by 45° and stretches by {{\sqrt2|root 2}}. After 8 steps the turn is complete and the length is {{\sqrt2^{\,8}=16|root 2 to the 8, which is 16}}: {{(1+i)^8=16|1 plus i to the 8 equals 16}}. Length below 1 would spiral inwards; exactly 1 stays on the circle.`,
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
          title: 'Complex numbers on a computer',
          blocks: [
            { type: 'p', text: 'A complex number is stored as two floats. Python and NumPy handle complex arithmetic natively (write 3 + 4j: engineers use j for i). Many algorithms (eigenvalues, FFT, root finding) return complex results even for real input.' },
            { type: 'p', text: R`Use atan2 (np.angle, cmath.phase) for the argument; plain {{\arctan(b/a)|arc tangent of b over a}} gets the quadrant wrong. Arguments jump by 2π across the negative real axis; np.unwrap smooths a sequence of phases. |z| should be computed as hypot(a, b) to avoid overflow for huge a, b.` },
            { type: 'p', text: 'Floating-point results that should be real often carry a tiny imaginary part (like 1e-17j). Check it is negligible, then take .real.' },
            { type: 'note', kind: 'compsci', text: 'Fractals such as the Mandelbrot set come from iterating z → z² + c on complex numbers and checking whether |z| escapes past 2.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import cmath\nimport numpy as np\n\nz = 3 + 4j\nw = 1 - 2j\nprint(z * w, z / w)                    # (11-2j) (-1+2j)\nprint(abs(z), cmath.phase(z))          # 5.0 0.927 (radians)\nr, th = cmath.polar(z)\nprint(cmath.rect(r, th))               # back to (3+4j), up to rounding\nprint(cmath.exp(1j * np.pi) + 1)       # about 1.2e-16j: Euler's identity\n\nroots = np.exp(2j * np.pi * np.arange(5) / 5)   # fifth roots of unity\nprint(np.allclose(roots**5, 1), abs(roots.sum()) < 1e-12)\nprint(np.roots([1, 0, 1]))             # x^2 + 1: [0+1j, 0-1j]", say: 'Python complex numbers use j. 3 plus 4 j times 1 minus 2 j is 11 minus 2 j; dividing gives minus 1 plus 2 j. abs gives the modulus 5, phase the angle 0.927 radians; polar and rect convert back and forth. e to the i pi plus 1 is zero up to rounding. The fifth roots of unity from NumPy raise to 1 and sum to 0, and np.roots finds plus and minus i as the roots of x squared plus 1.' },
            { type: 'note', kind: 'python', text: 'np.real, np.imag, np.abs, np.angle and np.conj work element-wise on complex arrays.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Using arctan(b/a) instead of atan2(b, a) for the angle.',
                'Forgetting i² = −1 when expanding products.',
                'Taking only one n-th root when there are n.',
                'Mixing degrees and radians in e^(iθ).',
                'Treating a tiny imaginary rounding residue as meaningful.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Electrical engineering: impedances and AC currents are complex numbers (5.2).' },
            { type: 'p', text: 'Quantum mechanics: wavefunctions are complex-valued; probabilities are |ψ|² (Course 7).' },
            { type: 'p', text: 'Signal processing: every FFT works with complex numbers (5.5).' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'z = a + bi is a point in the plane; i² = −1.',
                'Modulus |z|, argument (atan2), conjugate z̄ with z z̄ = |z|²; divide via the conjugate.',
                'Euler: e^(iθ) = cos θ + i sin θ; polar form z = re^(iθ).',
                'Multiplying: lengths multiply, angles add; powers by De Moivre.',
                'z^n = 1 has n roots, evenly spaced on the unit circle; every polynomial has a full set of complex roots.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Compute {{\frac{2+i}{1-i}|2 plus i over 1 minus i}}, and write {{-1+i|minus 1 plus i}} in polar form.`,
      lines: [
        { tex: R`\frac{2+i}{1-i}\cdot\frac{1+i}{1+i}=\frac{2+2i+i+i^2}{1-i^2}`, say: 'multiply top and bottom by the conjugate 1 plus i', why: 'Make the denominator real.' },
        { tex: R`=\frac{1+3i}{2}=0.5+1.5i`, say: 'equals 1 plus 3 i over 2, which is 0.5 plus 1.5 i', why: 'i² = −1 on top; 1 − i² = 2 below.' },
        { tex: R`\lvert-1+i\rvert=\sqrt2,\quad\arg(-1+i)=\tfrac{3\pi}4`, say: 'the modulus is root 2 and the argument is 3 pi over 4', why: 'Second quadrant: atan2(1, −1) = 135°.' },
        { tex: R`-1+i=\sqrt2\,e^{3\pi i/4}`, say: 'minus 1 plus i equals root 2 e to the 3 pi i over 4', why: 'Check: √2(cos 135° + i sin 135°) = −1 + i.' },
      ],
      takeaway: 'Divide by multiplying by the conjugate. For polar form, find the length and use the quadrant to get the angle.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-mod',
          prompt: R`Find {{\lvert3+4i\rvert|the modulus of 3 plus 4 i}}.`,
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: [R`{{\sqrt{a^2+b^2}|root a squared plus b squared}}.`, '9 + 16 = 25.', '√25.'],
          solution: [{ tex: R`\sqrt{9+16}=5`, say: 'root 25 is 5', why: 'A 3–4–5 triangle.' }],
          solutionFinal: '5',
          truth: 'Abs(3 + 4*I)',
        },
        {
          id: 'yt-prod',
          prompt: R`What is the real part of {{(1+2i)(3-i)|1 plus 2 i times 3 minus i}}?`,
          answer: { kind: 'numeric', value: 5, absTol: 1e-9 },
          hints: ['Expand: 3 − i + 6i − 2i².', 'i² = −1, so −2i² = +2.', 'Real part 3 + 2.'],
          solution: [{ tex: R`(1+2i)(3-i)=5+5i`, say: 'the product is 5 plus 5 i', why: 'Real part 5.' }],
          solutionFinal: '5',
          truth: 're(expand((1 + 2*I)*(3 - I)))',
        },
        {
          id: 'yt-arg',
          prompt: R`What is the argument of {{-1+i|minus 1 plus i}}, in degrees?`,
          answer: { kind: 'numeric', value: 135, absTol: 1e-6 },
          hints: ['It lies in the second quadrant.', 'The reference angle is 45°.', '180° − 45°.'],
          solution: [{ tex: R`\operatorname{atan2}(1,-1)=135^\circ`, say: 'atan2 of 1 and minus 1 is 135 degrees', why: 'arctan(−1) would wrongly give −45°.' }],
          solutionFinal: '135',
          truth: 'arg(-1 + I) * 180 / pi',
        },
        {
          id: 'yt-euler',
          prompt: R`What is {{e^{i\pi}|e to the i pi}}?`,
          answer: { kind: 'numeric', value: -1, absTol: 1e-9 },
          hints: ['cos π + i sin π.', 'cos π = −1, sin π = 0.', '−1.'],
          solution: [{ tex: R`e^{i\pi}=-1`, say: 'e to the i pi equals minus 1', why: 'Half a turn round the unit circle.' }],
          solutionFinal: '-1',
          truth: 'exp(I*pi)',
        },
        {
          id: 'yt-pow',
          prompt: R`Compute {{(1+i)^8|1 plus i to the 8}}.`,
          answer: { kind: 'numeric', value: 16, absTol: 1e-9 },
          hints: [R`{{1+i=\sqrt2e^{i\pi/4}|root 2 e to the i pi over 4}}.`, 'Length √2⁸ = 16, angle 8 × 45° = 360°.', '16.'],
          solution: [{ tex: R`(\sqrt2)^8e^{2\pi i}=16`, say: 'root 2 to the 8 times e to the 2 pi i equals 16', why: 'De Moivre beats expanding eight brackets.' }],
          solutionFinal: '16',
          truth: 'expand((1 + I)**8)',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-roots',
        title: 'n-th roots',
        prompt: 'Write `nth_roots(w, n)` returning a NumPy array of all n complex solutions of zⁿ = w (w complex, n ≥ 1), using polar form.',
        starter: 'import numpy as np\n\ndef nth_roots(w, n):\n    return np.array([complex(w) ** (1 / n)])\n',
        solution: 'import numpy as np\n\ndef nth_roots(w, n):\n    r, th = abs(w), np.angle(w)\n    k = np.arange(n)\n    return r ** (1 / n) * np.exp(1j * (th + 2 * np.pi * k) / n)\n',
        tests: [
          'import numpy as np',
          'def test_unity():',
          '    z = nth_roots(1, 6)',
          '    assert len(z) == 6 and np.allclose(z**6, 1) and abs(z.sum()) < 1e-12',
          'def test_general():',
          '    w = -8 + 0j',
          '    z = nth_roots(w, 3)',
          '    assert np.allclose(z**3, w)',
          '    assert len(set(np.round(z, 9))) == 3',
          '    assert np.any(np.isclose(z, -2))',
        ].join('\n'),
        hints: ['r = |w|, θ = arg w (np.angle).', 'Roots have length r^(1/n).', 'Angles (θ + 2πk)/n for k = 0..n−1.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to convert between rectangular and polar form with cmath.',
      template: "import cmath\nz = -1 + 1j\nr, th = cmath.⟦a⟧(z)\nback = cmath.⟦b⟧(r, th)\nw = r * cmath.exp(⟦c⟧ * th)\n",
      blanks: [
        { id: 'a', answers: ['polar'], check: 'exact', width: 6, hint: 'Rectangular to (r, θ).' },
        { id: 'b', answers: ['rect'], check: 'exact', width: 5, hint: '(r, θ) back to a + bi.' },
        { id: 'c', answers: ['1j', '1J'], check: 'exact', width: 3, hint: 'Euler: r e^(iθ).' },
      ],
      tests: ['def test_polar():', '    assert abs(r - 2 ** 0.5) < 1e-12 and abs(th - 3 * cmath.pi / 4) < 1e-12', '    assert abs(back - z) < 1e-12 and abs(w - z) < 1e-12'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Electrical engineering', title: 'AC circuits', text: 'Voltages and currents as complex phasors turn differential equations into algebra.' },
        { field: 'Quantum physics', title: 'Wavefunctions', text: 'Quantum amplitudes are complex; interference comes from adding them.' },
        { field: 'Control', title: 'Stability', text: 'Poles of a system in the complex plane decide whether it oscillates or decays.' },
        { field: 'Graphics', title: 'Rotations and fractals', text: '2D rotations as multiplication by e^(iθ); the Mandelbrot set from z² + c.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-polar',
          title: 'To polar form',
          difficulty: 'easy',
          prompt: 'Write `to_polar(a, b)` returning (r, theta) for a + bi, with theta in (−π, π]. Use math.hypot and math.atan2.',
          starter: 'import math\n\ndef to_polar(a, b):\n    return a + b, math.atan(b / a)\n',
          solution: 'import math\n\ndef to_polar(a, b):\n    return math.hypot(a, b), math.atan2(b, a)\n',
          tests: ['import math', 'def test_values():', '    r, t = to_polar(-1, 1)', '    assert abs(r - math.sqrt(2)) < 1e-12 and abs(t - 3 * math.pi / 4) < 1e-12', '    r, t = to_polar(0, -2)', '    assert r == 2 and abs(t + math.pi / 2) < 1e-12'].join('\n'),
          hints: ['r = hypot(a, b).', 'θ = atan2(b, a): note the order.', 'atan2 handles all quadrants and a = 0.'],
        },
        {
          id: 'pb-mult',
          title: 'Multiply by hand',
          difficulty: 'easy',
          prompt: 'Write `cmul(a, b, c, d)` returning the (real, imaginary) parts of (a + bi)(c + di) without using Python’s complex type.',
          starter: 'def cmul(a, b, c, d):\n    return a * c, b * d\n',
          solution: 'def cmul(a, b, c, d):\n    return a * c - b * d, a * d + b * c\n',
          tests: ['def test_values():', '    assert cmul(1, 2, 3, -1) == (5, 5)', '    assert cmul(0, 1, 0, 1) == (-1, 0)', '    assert cmul(2, 0, 3, 0) == (6, 0)'].join('\n'),
          hints: ['Expand (a + bi)(c + di).', 'bi · di = bd i² = −bd.', 'Collect real and imaginary parts.'],
        },
        {
          id: 'pb-mandel',
          title: 'Mandelbrot escape time',
          difficulty: 'medium',
          prompt: 'Write `escape_time(c, max_iter=100)` iterating z ← z² + c from z = 0 and returning the number of iterations until |z| > 2, or max_iter if it never escapes.',
          starter: 'def escape_time(c, max_iter=100):\n    return 0\n',
          solution: 'def escape_time(c, max_iter=100):\n    z = 0j\n    for k in range(max_iter):\n        z = z * z + c\n        if abs(z) > 2:\n            return k + 1\n    return max_iter\n',
          tests: ['def test_inside():', '    assert escape_time(0) == 100 and escape_time(-1) == 100 and escape_time(1j) == 100', 'def test_outside():', '    assert escape_time(1) == 3', '    assert escape_time(2 + 2j) == 1', 'def test_edge():', '    assert 5 < escape_time(-0.75 + 0.1j, 1000) < 1000'].join('\n'),
          hints: ['Start with z = 0j.', 'Update z = z*z + c, then check abs(z) > 2.', 'Return the step count when it escapes.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Precalculus → “Complex numbers”: The complex plane, Distance and midpoint, Multiplying and dividing in polar form, Powers of complex numbers, Complex number equations', why: 'Graded practice on every skill here.' },
        { source: '3Blue1Brown (YouTube)', item: '“e^(iπ) in 3.14 minutes, using dynamics” and “Euler’s formula with introductory group theory”', why: 'Why e^(iθ) is rotation, visually.' },
        { source: 'Paul’s Online Math Notes', item: 'Algebra → Preliminaries “Complex Numbers” and Calculus II appendix “Complex Number Primer” practice problems', why: 'Arithmetic, polar form and roots with solutions.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is a complex number, how do polar form and Euler’s formula make multiplication geometric, and what are the roots of unity? Use the words "modulus", "argument" and "rotate".',
      quiz: [
        { id: 'qz-div', prompt: 'To divide by w you can multiply by…', answer: { kind: 'mc', options: ['w̄', 'w̄ / |w|²', '−w', '1/|w|'], correct: 1 }, explain: '1/w = w̄/|w|².' },
        { id: 'qz-angle', prompt: 'arg(zw) equals…', answer: { kind: 'mc', options: ['arg z · arg w', 'arg z + arg w (mod 2π)', 'arg z − arg w', '|z| arg w'], correct: 1 }, explain: 'Angles add.' },
        { id: 'qz-roots', prompt: 'How many complex solutions does z⁵ = 32 have?', answer: { kind: 'mc', options: ['1', '2', '5', '32'], correct: 2 }, explain: 'Five, evenly spaced on the circle of radius 2.' },
      ],
    },
  ],
};

export default topic;
