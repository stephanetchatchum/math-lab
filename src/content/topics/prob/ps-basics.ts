/**
 * Probability and statistics 4.1 — Probability basics.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { rng } from '../../prob';

const R = String.raw;

const circle = (c: Pt, r: number): Pt[] => range(0, 2 * Math.PI, 97).map((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);

/** 1000 people as a 40 × 25 grid of squares; `kind(i)` gives each a role and opacity. */
function peopleGrid(kind: (i: number) => { role: 'error' | 'q-a' | 'q-x' | 'muted' | 'done'; op: number }): SceneItem[] {
  const out: SceneItem[] = [];
  for (let i = 0; i < 1000; i++) {
    const col = i % 40, row = Math.floor(i / 40);
    const k = kind(i);
    out.push({ kind: 'rect', x: col + 0.1, y: 24 - row + 0.1, w: 0.8, h: 0.8, role: k.role, opacity: k.op, stroke: false });
  }
  return out;
}
/** Counts for a screening test on 1000 people. */
function screen(prev: number, sens: number, spec: number) {
  const sick = Math.round(1000 * prev);
  const tp = Math.round(sick * sens);
  const fp = Math.round((1000 - sick) * (1 - spec));
  const post = (prev * sens) / (prev * sens + (1 - prev) * (1 - spec));
  return { sick, tp, fp, post };
}
/** Layout: true positives first, then other sick, then false positives, then the rest. */
const screenGrid = (sick: number, tp: number, fp: number, show: 'all' | 'sick' | 'tests' | 'positives') =>
  peopleGrid((i) => {
    if (i < tp) return { role: 'error', op: show === 'all' ? 0.25 : 0.95 };
    if (i < sick) return { role: 'error', op: show === 'all' ? 0.25 : show === 'positives' ? 0.15 : 0.6 };
    if (i < sick + fp) return { role: 'q-a', op: show === 'tests' || show === 'positives' ? 0.95 : 0.25 };
    return { role: 'muted', op: show === 'positives' ? 0.08 : 0.25 };
  });

// ------------------------------------------------------------------ animations

function vennAnim(): AnimationDef {
  const A: Pt = [3.6, 3], B: Pt = [6, 3], r = 1.9;
  const box: SceneItem = { kind: 'polyline', points: [[0.5, 0.3], [9.5, 0.3], [9.5, 5.7], [0.5, 5.7]], role: 'muted', width: 2, closed: true };
  const cA = (fill: boolean): SceneItem => ({ kind: 'polyline', points: circle(A, r), role: 'q-x', width: 2.5, closed: true, fill });
  const cB = (fill: boolean): SceneItem => ({ kind: 'polyline', points: circle(B, r), role: 'q-a', width: 2.5, closed: true, fill });
  const lab = (at: Pt, text: string, role: 'q-x' | 'q-a' | 'ink' = 'ink'): SceneItem => ({ kind: 'label', at, text, role, size: 16 });
  const lens: Pt[] = [...circle(A, r).filter((p) => (p[0] - B[0]) ** 2 + (p[1] - B[1]) ** 2 <= r * r), ...circle(B, r).filter((p) => (p[0] - A[0]) ** 2 + (p[1] - A[1]) ** 2 <= r * r)];
  const lensSorted = lens.sort((p, q) => Math.atan2(p[1] - 3, p[0] - 4.8) - Math.atan2(q[1] - 3, q[0] - 4.8));
  const S = (items: SceneItem[], alt: string) => scene([0, 10], [0, 6], [box, ...items, lab([0.9, 5.3], 'Ω')], alt, { size: [560, 340], axes: false, grid: false });
  return anim(
    'venn',
    'Events as regions',
    [
      frame(S([cA(true), lab([2.6, 3], 'A', 'q-x')], 'A rectangle for all outcomes containing a circle A.'), 'The box is the sample space Omega, every possible outcome, with total probability 1. An event A is a region inside it; its probability is its share of the box. Here P of A equals 0.3.', { tex: R`0\le P(A)\le1,\quad P(\Omega)=1`, say: 'P of A is between 0 and 1, and P of Omega equals 1' }),
      frame(S([cA(false), cB(false), { kind: 'polyline', points: lensSorted, role: 'done', width: 2, closed: true, fill: true }, lab([2.6, 3], 'A', 'q-x'), lab([7, 3], 'B', 'q-a')], 'Two overlapping circles with the overlap shaded.'), 'A second event B with P of B equals 0.4. The overlap is A and B, both happening: P of A and B equals 0.12.'),
      frame(S([cA(true), cB(true), lab([2.6, 3], 'A', 'q-x'), lab([7, 3], 'B', 'q-a')], 'Both circles shaded: the union.'), 'A or B (at least one) covers both circles. Adding 0.3 and 0.4 counts the overlap twice, so subtract it once: 0.3 plus 0.4 minus 0.12 equals 0.58.', { tex: R`P(A\cup B)=P(A)+P(B)-P(A\cap B)`, say: 'P of A or B equals P of A plus P of B minus P of A and B' }),
      frame(S([{ kind: 'rect', x: 0.5, y: 0.3, w: 9, h: 5.4, role: 'muted', opacity: 0.35 }, { kind: 'polyline', points: circle(A, r), role: 'q-x', width: 2.5, closed: true }, lab([2.6, 3], 'A', 'q-x'), lab([8, 5.2], 'not A')], 'Everything outside circle A shaded.'), 'The complement, not A, is everything outside A: P of not A equals 1 minus 0.3, which is 0.7. Often the easiest way to find a probability is through its complement.', { tex: R`P(A^c)=1-P(A)`, say: 'P of not A equals 1 minus P of A' }),
    ],
  );
}

function conditionAnim(): AnimationDef {
  const A: Pt = [3.6, 3], B: Pt = [6, 3], r = 1.9;
  const box: SceneItem = { kind: 'polyline', points: [[0.5, 0.3], [9.5, 0.3], [9.5, 5.7], [0.5, 5.7]], role: 'muted', width: 2, closed: true };
  const lens: Pt[] = [...circle(A, r).filter((p) => (p[0] - B[0]) ** 2 + (p[1] - B[1]) ** 2 <= r * r), ...circle(B, r).filter((p) => (p[0] - A[0]) ** 2 + (p[1] - A[1]) ** 2 <= r * r)].sort((p, q) => Math.atan2(p[1] - 3, p[0] - 4.8) - Math.atan2(q[1] - 3, q[0] - 4.8));
  const S = (items: SceneItem[], alt: string) => scene([0, 10], [0, 6], items, alt, { size: [560, 340], axes: false, grid: false });
  return anim(
    'conditioning',
    'Conditioning shrinks the world',
    [
      frame(S([box, { kind: 'polyline', points: circle(A, r), role: 'q-x', width: 2, closed: true }, { kind: 'polyline', points: circle(B, r), role: 'q-a', width: 2.5, closed: true, fill: true }, { kind: 'label', at: [7, 3], text: 'B', role: 'q-a', size: 16 }], 'B shaded inside the sample space.'), 'You learn that B happened. Every outcome outside B is now impossible: B becomes the whole world.'),
      frame(S([{ kind: 'polyline', points: circle(B, r), role: 'q-a', width: 3, closed: true }, { kind: 'polyline', points: lens, role: 'q-x', width: 2, closed: true, fill: true }, { kind: 'label', at: [7, 3], text: 'B', role: 'q-a', size: 16 }], 'Only B remains, with the part inside A shaded.'), 'Inside this new world, A can only happen in the overlap. Its new probability is the overlap’s share of B: 0.12 over 0.4, which is 0.3.', { tex: R`P(A\mid B)=\frac{P(A\cap B)}{P(B)}`, say: 'P of A given B equals P of A and B over P of B' }),
      frame(S([box, { kind: 'polyline', points: circle(A, r), role: 'q-x', width: 2.5, closed: true, fill: true }, { kind: 'polyline', points: circle(B, r), role: 'q-a', width: 2, closed: true }], 'A shaded in the full sample space for comparison.'), 'Here P of A given B equals 0.3, the same as P of A. Learning B changed nothing about A: A and B are independent, and P of A and B equals 0.3 times 0.4.', { tex: R`\text{independent}\iff P(A\cap B)=P(A)P(B)`, say: 'independent exactly when P of A and B equals P of A times P of B' }),
    ],
  );
}

function bayesAnim(): AnimationDef {
  const { sick, tp, fp, post } = screen(0.01, 0.9, 0.95);
  const S = (show: 'all' | 'sick' | 'tests' | 'positives', alt: string) => scene([0, 40], [0, 25], screenGrid(sick, tp, fp, show), alt, { size: [560, 360], axes: false, grid: false });
  return anim(
    'natural-frequencies',
    'Bayes with 1000 people',
    [
      frame(S('all', 'A grid of 1000 squares, one per person.'), 'A disease affects 1 percent of people. A test catches 90 percent of the sick and wrongly flags 5 percent of the healthy. You test positive. How worried should you be? Picture 1000 people.'),
      frame(S('sick', 'Ten red squares mark the sick people.'), `1 percent are sick: ${sick} people (red). The test catches ${tp} of them.`),
      frame(S('tests', 'Red sick squares and many yellow false-positive squares.'), `Of the 990 healthy people, 5 percent test positive anyway: about ${fp} false positives (yellow). They swamp the ${tp} true positives.`),
      frame(S('positives', 'Only the positive tests are bright.'), `Only ${tp} of the ${tp + fp} positives are sick: P of sick given positive is about ${fmt(post, 2)}. A positive test raises the chance from 1 percent to about 15 percent, not 90.`, { tex: R`P(S\mid +)=\frac{P(+\mid S)P(S)}{P(+\mid S)P(S)+P(+\mid H)P(H)}`, say: 'P of sick given positive equals P of positive given sick times P of sick, over that plus P of positive given healthy times P of healthy' }),
    ],
  );
}

function montyReveal(): AnimationDef {
  const u = rng(4);
  const n = 1000;
  const stay: Pt[] = [], sw: Pt[] = [];
  let ws = 0, wsw = 0;
  for (let i = 1; i <= n; i++) {
    const car = Math.floor(u() * 3), pick = Math.floor(u() * 3);
    if (pick === car) ws++; else wsw++;
    stay.push([i, ws / i]);
    sw.push([i, wsw / i]);
  }
  const ns = [10, 100, 1000];
  return anim(
    'monty-hall-sim',
    'Simulating Monty Hall',
    ns.map((k) =>
      frame(
        scene([0, n], [0, 1], [
          { kind: 'hline', y: 2 / 3, role: 'q-a', dash: true, label: '2/3' },
          { kind: 'hline', y: 1 / 3, role: 'q-x', dash: true, label: '1/3' },
          { kind: 'polyline', points: sw.slice(0, k), role: 'q-a', width: 2.5 },
          { kind: 'polyline', points: stay.slice(0, k), role: 'q-x', width: 2.5 },
        ], `Running win rates after ${k} games.`, { xLabel: 'games played', yLabel: 'fraction won' }),
        k === 10
          ? `After 10 simulated games: switching has won ${fmt(sw[9][1], 2)} of the time, staying ${fmt(stay[9][1], 2)}. Too few games to tell.`
          : k === 1000
            ? `After 1000 games: switching wins ${fmt(sw[999][1], 3)}, staying ${fmt(stay[999][1], 3)}. Your first pick is right only 1 time in 3, and switching wins exactly when it was wrong.`
            : `After 100 games: switching ${fmt(sw[99][1], 2)}, staying ${fmt(stay[99][1], 2)}. The lines are settling.`,
      ),
    ),
  );
}

// ------------------------------------------------------------------ sandbox

const bayesLab: SandboxDef = {
  id: 'screening-lab',
  title: 'A screening test on 1000 people',
  intro: R`Set how common the condition is, how often the test catches it (sensitivity) and how often it correctly clears healthy people (specificity). Red: sick and positive. Faded red: sick but missed. Yellow: healthy but positive.`,
  sliders: [
    { id: 'prev', label: 'prevalence P(S)', min: 0.001, max: 0.5, step: 0.001, init: 0.01, role: 'error' },
    { id: 'sens', label: 'sensitivity P(+|S)', min: 0.5, max: 1, step: 0.01, init: 0.9, role: 'done' },
    { id: 'spec', label: 'specificity P(−|H)', min: 0.5, max: 0.999, step: 0.001, init: 0.95, role: 'q-a' },
  ],
  render: (s) => {
    const { prev, sens, spec } = s.values;
    const { sick, tp, fp, post } = screen(prev, sens, spec);
    const negPost = ((1 - prev) * spec) / ((1 - prev) * spec + prev * (1 - sens));
    const readouts: Readout[] = [
      { label: 'positives (of 1000)', value: `${tp + fp}`, role: 'q-a' },
      { label: 'P(sick | positive)', value: fmt(post, 3), role: 'error' },
      { label: 'P(healthy | negative)', value: fmt(negPost, 4), role: 'done' },
    ];
    return { scene: scene([0, 40], [0, 25], screenGrid(sick, tp, fp, 'tests'), `Screening ${sick} sick people among 1000.`, { size: [560, 360], axes: false, grid: false }), readouts };
  },
  tryThis: [
    'Keep the test the same and raise prevalence to 0.2: a positive now means much more.',
    'At prevalence 0.001, even 99.9% specificity leaves P(sick | positive) near one half.',
    'A negative result is very reassuring when the condition is rare. Why?',
  ],
};

// ------------------------------------------------------------------ topic

const hk = screen(0.01, 0.9, 0.95);
const hookScene: Scene = scene([0, 40], [0, 25], screenGrid(hk.sick, hk.tp, hk.fp, 'tests'), 'A grid of 1000 people: 9 sick people testing positive in red, about 50 healthy people testing positive in yellow.', { size: [560, 360], axes: false, grid: false });

const topic: Topic = {
  id: 'ps-basics',
  course: 'prob',
  number: '4.1',
  title: 'Probability basics',
  blurb: 'Events, conditioning and Bayes with pictures.',
  icon: '⚄',
  prereqs: ['f-logic'],
  glossary: [
    { id: 'sample-space', term: 'Sample space Ω', def: 'The set of all possible outcomes of an experiment, such as {1, …, 6} for a die.' },
    { id: 'event', term: 'Event', def: 'A set of outcomes, such as “the die shows an even number”. Its probability is a number from 0 to 1.' },
    { id: 'probability-axioms', term: 'Kolmogorov axioms', def: 'P(A) ≥ 0; P(Ω) = 1; for disjoint events, probabilities add. All of probability follows from these.' },
    { id: 'complement-rule', term: 'Complement rule', def: '{{P(A^c)=1-P(A)|P of not A equals 1 minus P of A}}. Often the easy way in: “at least one” is 1 − “none”.' },
    { id: 'inclusion-exclusion', term: 'Inclusion–exclusion', def: '{{P(A\\cup B)=P(A)+P(B)-P(A\\cap B)|P of A or B equals P of A plus P of B minus P of A and B}}: add, then remove the double count.' },
    { id: 'conditional-probability', term: 'Conditional probability', def: '{{P(A\\mid B)=P(A\\cap B)/P(B)|P of A given B equals P of A and B over P of B}}: the probability of A once B is known to have happened.' },
    { id: 'independent-events', term: 'Independent events', def: 'Events with {{P(A\\cap B)=P(A)P(B)|P of A and B equals P of A times P of B}}: knowing one does not change the other.' },
    { id: 'total-probability', term: 'Law of total probability', def: 'If {{B_1,\\dots,B_n|B 1 to B n}} split Ω, then {{P(A)=\\sum_iP(A\\mid B_i)P(B_i)|P of A equals the sum of P of A given B i times P of B i}}.' },
    { id: 'bayes-theorem', term: 'Bayes’ theorem', def: '{{P(B\\mid A)=P(A\\mid B)P(B)/P(A)|P of B given A equals P of A given B times P of B over P of A}}: turns “evidence given cause” into “cause given evidence”.' },
    { id: 'base-rate', term: 'Base rate', def: 'The prior probability of a condition before any evidence, such as a disease’s prevalence. Ignoring it is the base-rate fallacy.' },
  ],
  formulas: [
    { name: 'Equally likely outcomes', tex: R`P(A)=\frac{\lvert A\rvert}{\lvert\Omega\rvert}`, say: 'P of A equals the number of outcomes in A over the number in Omega' },
    { name: 'Complement', tex: R`P(A^c)=1-P(A)`, say: 'P of not A equals 1 minus P of A' },
    { name: 'Inclusion–exclusion', tex: R`P(A\cup B)=P(A)+P(B)-P(A\cap B)`, say: 'P of A or B equals P of A plus P of B minus P of A and B' },
    { name: 'Conditional', tex: R`P(A\mid B)=\frac{P(A\cap B)}{P(B)}`, say: 'P of A given B equals P of A and B over P of B' },
    { name: 'Total probability', tex: R`P(A)=\sum_iP(A\mid B_i)\,P(B_i)`, say: 'P of A equals the sum over i of P of A given B i times P of B i' },
    { name: 'Bayes', tex: R`P(B\mid A)=\frac{P(A\mid B)\,P(B)}{P(A)}`, say: 'P of B given A equals P of A given B times P of B, over P of A' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A disease affects 1% of people. A test catches 90% of cases and wrongly flags 5% of healthy people. You test positive. What is the chance you are sick?',
      scene: hookScene,
      teaser: R`About 15%, not 90%. Out of 1000 people, 10 are sick and 9 of them test positive (red), but about 50 of the 990 healthy people also test positive (yellow). Most positives are false alarms because the disease is rare. Doctors, juries and spam filters all face this question; Bayes’ theorem answers it.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: events and their probabilities',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'Every measurement has noise, every model has unknowns, and many algorithms use randomness on purpose. Probability is the language for all of this. It uses sets and logic from 0.6; integrals arrive in 4.2. Monte Carlo methods (6.15), Bayesian inference (4.9) and machine learning (Course 10) build on it.' },
          ],
        },
        {
          id: 'space',
          title: 'Sample spaces and events',
          blocks: [
            { type: 'p', text: R`An experiment has a [[sample-space|sample space]] Ω of possible outcomes: {{\{1,\dots,6\}|1 to 6}} for a die, 36 ordered pairs for two dice, the interval [0, 1] for a random number. An [[event]] is a set of outcomes, and set operations give new events: {{A\cap B|A and B}} (both), {{A\cup B|A or B}} (at least one), {{A^c|not A}}.` },
            { type: 'p', text: R`When all outcomes are equally likely, {{P(A)=\lvert A\rvert/\lvert\Omega\rvert|P of A equals the size of A over the size of Omega}}: count. Two dice summing to 7: six of 36 pairs, so 1/6. Counting carefully (ordered or not, with or without replacement) is half the work.` },
          ],
        },
        {
          id: 'axioms',
          title: 'The rules',
          blocks: [
            { type: 'p', text: R`The [[probability-axioms|axioms]]: probabilities are non-negative, {{P(\Omega)=1|P of Omega equals 1}}, and probabilities of disjoint events add. Everything else follows, for example the [[complement-rule|complement rule]] and [[inclusion-exclusion]].` },
            { type: 'p', text: R`Think of probability as area in a box of area 1 (the Venn picture in the animations). Overlaps are counted once, complements are what is left.` },
          ],
        },
        {
          id: 'meaning',
          title: 'What a probability means',
          blocks: [
            { type: 'p', text: 'Frequency view: the long-run fraction of times the event happens in repeated trials (made precise by the law of large numbers, 4.5). Belief view: a degree of confidence given what you know, updated by evidence (Bayesian, 4.9). The rules are the same either way.' },
            { type: 'note', kind: 'compsci', text: 'Simulation turns probability into counting: repeat the experiment a million times on a computer and count. This is the Monte Carlo method (6.15), and a great way to check an answer.' },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: events as regions, conditioning as shrinking the world, and Bayes’ theorem with 1000 people.', anims: [vennAnim(), conditionAnim(), bayesAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-union', prompt: 'P(A) = 0.5, P(B) = 0.3, P(A ∩ B) = 0.1. What is P(A ∪ B)?', answer: { kind: 'mc', options: ['0.8', '0.7', '0.15', '0.9'], correct: 1 }, explain: '0.5 + 0.3 − 0.1.' },
        { id: 'rc-cond', prompt: 'P(A ∩ B) = 0.12 and P(B) = 0.4. What is P(A | B)?', answer: { kind: 'mc', options: ['0.048', '0.3', '0.52', '0.12'], correct: 1 }, explain: '0.12 / 0.4.' },
        { id: 'rc-base', prompt: 'A rare disease and a good test: most positive results are…', answer: { kind: 'mc', options: ['True positives', 'False positives', 'Impossible to say', 'Half and half'], correct: 1 }, explain: 'The healthy group is so large that even a small false-positive rate produces more positives than the few sick people.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: conditioning and Bayes',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'cond',
          title: 'Conditional probability',
          blocks: [
            { type: 'p', text: R`[[conditional-probability|Conditional probability]] {{P(A\mid B)=P(A\cap B)/P(B)|P of A given B equals P of A and B over P of B}}: restrict to the outcomes where B happened and rescale. Rearranged, it is the multiplication rule {{P(A\cap B)=P(A\mid B)P(B)|P of A and B equals P of A given B times P of B}}, which is how you build probabilities of sequences step by step.` },
            { type: 'p', text: R`[[independent-events|Independence]] means {{P(A\mid B)=P(A)|P of A given B equals P of A}}, equivalently {{P(A\cap B)=P(A)P(B)|P of A and B equals P of A times P of B}}. Separate coin flips are independent; drawing cards without replacement is not.` },
          ],
        },
        {
          id: 'total',
          title: 'Total probability',
          blocks: [
            { type: 'p', text: R`Split the world into cases {{B_i|B i}} (sick or healthy). Then the [[total-probability|law of total probability]] says {{P(A)=\sum P(A\mid B_i)P(B_i)|P of A equals the sum of P of A given B i times P of B i}}. For the test: {{P(+)=0.9(0.01)+0.05(0.99)=0.0585|P of positive equals 0.9 times 0.01 plus 0.05 times 0.99, which is 0.0585}}.` },
          ],
        },
        {
          id: 'bayes',
          title: 'Bayes’ theorem',
          blocks: [
            { type: 'p', text: R`[[bayes-theorem|Bayes]] flips a conditional: {{P(S\mid +)=P(+\mid S)P(S)/P(+)|P of sick given positive equals P of positive given sick times P of sick, over P of positive}}. For the test, {{0.009/0.0585\approx0.154|0.009 over 0.0585, about 0.154}}.` },
            { type: 'p', text: R`In words: posterior is proportional to likelihood times prior. The [[base-rate|base rate]] P(S) matters enormously; ignoring it (the base-rate fallacy) is one of the most common reasoning errors, in medicine, law (the prosecutor’s fallacy) and security screening.` },
            { type: 'note', kind: 'intuition', text: 'Natural frequencies (“9 out of about 58 positives”) make Bayes easy. When stuck, imagine 1000 or 10 000 cases and count.' },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: bayesLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'Monty Hall: a car is behind one of three doors. You pick door 1. The host, who knows where the car is, opens door 3 to show a goat and offers a switch to door 2. Should you switch?',
      answer: { kind: 'mc', options: ['Switch: wins 2/3 of the time', 'Stay: wins 2/3 of the time', 'It makes no difference: 1/2 each', 'Switch: wins 1/2 of the time'], correct: 0 },
      reveal: montyReveal(),
      explain: R`Your first pick is right with probability 1/3, and that does not change when the host (who always shows a goat) opens a door. Switching wins exactly when the first pick was wrong: 2/3. The host’s choice carries information, because he could not open the car’s door.`,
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
          title: 'Exact counting and simulation',
          blocks: [
            { type: 'p', text: R`Exact answers often come from counting with {{\binom nk|n choose k}} and the complement rule. The birthday problem: the chance that 23 people all have different birthdays is {{\frac{365}{365}\cdot\frac{364}{365}\cdots\frac{343}{365}\approx0.49|365 over 365 times 364 over 365 and so on down to 343 over 365, about 0.49}}, so a shared birthday has probability about 0.51.` },
            { type: 'p', text: R`Simulation estimates a probability as a fraction of N trials; its error shrinks like {{1/\sqrt N|1 over root N}} (4.5). 10 000 trials give about two correct digits; each extra digit costs 100 times more. Use simulation to check formulas, and formulas when you need precision.` },
            { type: 'p', text: 'Very small probabilities underflow and lose precision: multiply many small numbers by adding their logarithms instead (log-probabilities), as every machine-learning library does.' },
            { type: 'note', kind: 'compsci', text: 'Computer “random” numbers are pseudo-random: a deterministic sequence from a seed. Fix the seed to make simulations reproducible.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\n\nrng = np.random.default_rng(0)\nN = 100_000\ncar = rng.integers(0, 3, N)\npick = rng.integers(0, 3, N)\nprint('stay wins  ', np.mean(pick == car))      # about 0.333\nprint('switch wins', np.mean(pick != car))      # about 0.667\n\n# exact birthday probability for 23 people\nk = 23\np_distinct = np.prod((365 - np.arange(k)) / 365)\nprint(1 - p_distinct)                          # 0.5073", say: 'Simulate 100 thousand Monty Hall games with NumPy’s random generator: staying wins about a third of the time and switching about two thirds, because switching wins exactly when the first pick was wrong. Then the exact birthday probability for 23 people: 1 minus the product of 365 minus k over 365, which is 0.5073.' },
            { type: 'note', kind: 'python', text: 'np.random.default_rng(seed) is the modern generator. Comparing arrays gives booleans, and np.mean of booleans is the fraction that are True.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Adding probabilities of overlapping events (forgetting to subtract the intersection).',
                'Confusing P(A | B) with P(B | A): P(positive | sick) is not P(sick | positive).',
                'Ignoring the base rate.',
                'Assuming independence without reason (for example, failures with a common cause).',
                'Confusing independent with disjoint: disjoint events with positive probability are never independent.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Spam filters and medical decision tools apply Bayes’ theorem to combine many pieces of evidence.' },
            { type: 'p', text: 'Reliability engineering multiplies component failure probabilities, and has to handle common-cause failures where independence breaks.' },
            { type: 'p', text: 'Randomised algorithms (hashing, sampling, Monte Carlo) rely on probability to bound their error.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                'Probability: a number from 0 to 1 for each event, following three axioms; think of it as area.',
                'Complement and inclusion–exclusion handle “not” and “or”.',
                'Conditioning restricts to what you know: P(A | B) = P(A ∩ B)/P(B). Independence: P(A ∩ B) = P(A)P(B).',
                'Bayes: posterior ∝ likelihood × prior; base rates matter.',
                'Simulate to check: the error falls like 1/√N.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Factory A makes 60% of the bolts and 2% of its bolts are faulty; factory B makes 40% and 5% of its bolts are faulty. A random bolt is faulty. What is the probability it came from B?`,
      lines: [
        { tex: R`P(F)=0.02(0.6)+0.05(0.4)=0.032`, say: 'P of faulty equals 0.02 times 0.6 plus 0.05 times 0.4, which is 0.032', why: 'Total probability over the two factories.' },
        { tex: R`P(B\mid F)=\frac{P(F\mid B)P(B)}{P(F)}=\frac{0.05(0.4)}{0.032}`, say: 'P of B given faulty equals 0.05 times 0.4 over 0.032', why: 'Bayes’ theorem.' },
        { tex: R`=\frac{0.020}{0.032}=0.625`, say: 'equals 0.020 over 0.032, which is 0.625', why: 'B makes fewer bolts but more of the faulty ones.' },
        { tex: R`\text{Check: per 1000 bolts, }12\text{ faulty from A},\ 20\text{ from B}`, say: 'check: per 1000 bolts, 12 faulty from A and 20 from B', why: '20 of 32 is 0.625: natural frequencies agree.' },
      ],
      takeaway: 'Find the total probability of the evidence first, then divide the one path you care about by it.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-dice',
          prompt: 'Two fair dice are rolled. What is the probability that they sum to 7?',
          answer: { kind: 'numeric', value: 1 / 6, relTol: 1e-6 },
          hints: ['36 equally likely ordered pairs.', 'Count pairs summing to 7: (1,6), (2,5), …', 'There are 6.'],
          solution: [{ tex: R`6/36=1/6`, say: '6 over 36 is one sixth', why: 'Seven is the most likely sum.' }],
          solutionFinal: '1/6',
          truth: 'Rational(6, 36)',
        },
        {
          id: 'yt-union',
          prompt: R`{{P(A)=0.5|P of A equals 0.5}}, {{P(B)=0.4|P of B equals 0.4}}, {{P(A\cap B)=0.2|P of A and B equals 0.2}}. Find {{P(A\cup B)|P of A or B}}.`,
          answer: { kind: 'numeric', value: 0.7, absTol: 1e-9 },
          hints: ['Inclusion–exclusion.', 'Add, then subtract the overlap.', '0.5 + 0.4 − 0.2.'],
          solution: [{ tex: R`0.5+0.4-0.2=0.7`, say: '0.5 plus 0.4 minus 0.2 equals 0.7', why: 'The overlap was counted twice.' }],
          solutionFinal: '0.7',
          truth: 'Rational(5,10) + Rational(4,10) - Rational(2,10)',
        },
        {
          id: 'yt-six',
          prompt: 'What is the probability of at least one six in four rolls of a fair die?',
          answer: { kind: 'numeric', value: 1 - (5 / 6) ** 4, relTol: 1e-4 },
          hints: ['Use the complement: no sixes at all.', 'P(no six in one roll) = 5/6; rolls are independent.', '1 − (5/6)⁴.'],
          solution: [{ tex: R`1-(5/6)^4\approx0.518`, say: '1 minus five sixths to the fourth, about 0.518', why: 'The bet that made the Chevalier de Méré money in the 1600s.' }],
          solutionFinal: '1 - (5/6)**4',
          truth: '1 - Rational(5,6)**4',
        },
        {
          id: 'yt-bayes',
          prompt: 'A condition has prevalence 2%. A test has sensitivity 95% and a false-positive rate of 10%. What is P(condition | positive)?',
          answer: { kind: 'numeric', value: 0.019 / (0.019 + 0.098), relTol: 1e-3 },
          hints: ['P(+) = 0.95(0.02) + 0.10(0.98).', 'That is 0.019 + 0.098 = 0.117.', 'Divide the true-positive part by P(+).'],
          solution: [{ tex: R`\frac{0.019}{0.117}\approx0.162`, say: '0.019 over 0.117, about 0.162', why: 'Still only about 1 in 6.' }],
          solutionFinal: '19/117',
          truth: 'Rational(19,1000) / (Rational(19,1000) + Rational(98,1000))',
        },
        {
          id: 'yt-indep',
          prompt: 'Two events have P(A) = 0.3, P(B) = 0.5 and P(A ∩ B) = 0.2. Are they independent?',
          answer: { kind: 'mc', options: ['Yes', 'No'], correct: 1 },
          hints: ['Independent means P(A ∩ B) = P(A)P(B).', 'P(A)P(B) = 0.15.', 'Compare with 0.2.'],
          solution: [{ tex: R`0.3\times0.5=0.15\ne0.2`, say: '0.3 times 0.5 is 0.15, not 0.2', why: 'They occur together more often than chance: positively associated.' }],
          solutionFinal: '1',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-bayes',
        title: 'Posterior from a test',
        prompt: 'Write `posterior(prior, sens, spec)` returning P(condition | positive) for a test with the given sensitivity P(+ | condition) and specificity P(− | no condition).',
        starter: 'def posterior(prior, sens, spec):\n    return sens\n',
        solution: 'def posterior(prior, sens, spec):\n    tp = sens * prior\n    fp = (1 - spec) * (1 - prior)\n    return tp / (tp + fp)\n',
        tests: ['def test_example():', '    assert abs(posterior(0.01, 0.9, 0.95) - 0.009 / 0.0585) < 1e-12', 'def test_perfect():', '    assert posterior(0.3, 0.8, 1.0) == 1.0', 'def test_monotone():', '    assert posterior(0.1, 0.9, 0.95) > posterior(0.01, 0.9, 0.95)'].join('\n'),
        hints: ['True positives: sens × prior.', 'False positives: (1 − spec) × (1 − prior).', 'Divide.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps to compute the birthday probability exactly and check it by simulation.',
      template: "import numpy as np\nk = 23\np_shared = 1 - np.prod((365 - np.arange(⟦k⟧)) / 365)\nrng = np.random.default_rng(1)\ndays = rng.integers(0, 365, size=(20000, k))\nhas_pair = np.array([len(set(row)) ⟦cmp⟧ k for row in days])\nestimate = has_pair.mean()\n",
      blanks: [
        { id: 'k', answers: ['k', '23'], check: 'exact', width: 3, hint: 'One factor per person.' },
        { id: 'cmp', answers: ['<'], check: 'exact', width: 2, hint: 'A repeat means fewer distinct days than people.' },
      ],
      tests: ['def test_values():', '    assert abs(p_shared - 0.5073) < 1e-3', '    assert abs(estimate - p_shared) < 0.02'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Medicine', title: 'Screening programmes', text: 'Positive predictive values decide whether mass screening helps or harms.' },
        { field: 'Computing', title: 'Spam filters', text: 'Naive Bayes classifiers combine word probabilities with Bayes’ theorem.' },
        { field: 'Engineering', title: 'Reliability', text: 'System failure probabilities from component probabilities, series and parallel.' },
        { field: 'Law', title: 'Forensic evidence', text: 'DNA match statistics must be read with Bayes to avoid the prosecutor’s fallacy.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-birthday',
          title: 'Birthday probability',
          difficulty: 'easy',
          prompt: 'Write `birthday(n, days=365)` returning the probability that at least two of n people share a birthday (exact, no simulation).',
          starter: 'def birthday(n, days=365):\n    return n / days\n',
          solution: 'def birthday(n, days=365):\n    p = 1.0\n    for i in range(n):\n        p *= (days - i) / days\n    return 1 - p\n',
          tests: ['def test_values():', '    assert abs(birthday(23) - 0.5072972) < 1e-6', '    assert birthday(1) == 0', '    assert abs(birthday(366) - 1) < 1e-12'].join('\n'),
          hints: ['Complement: all different.', 'Multiply (days − i)/days for i = 0..n−1.', 'Subtract from 1.'],
        },
        {
          id: 'pb-union3',
          title: 'Three-event union',
          difficulty: 'easy',
          prompt: 'Write `union3(a, b, c, ab, ac, bc, abc)` returning P(A ∪ B ∪ C) from the single, pairwise and triple intersection probabilities.',
          starter: 'def union3(a, b, c, ab, ac, bc, abc):\n    return a + b + c\n',
          solution: 'def union3(a, b, c, ab, ac, bc, abc):\n    return a + b + c - ab - ac - bc + abc\n',
          tests: ['def test_independent():', '    p = 0.5', '    assert abs(union3(p, p, p, p*p, p*p, p*p, p**3) - (1 - 0.5**3)) < 1e-12', 'def test_disjoint():', '    assert union3(0.1, 0.2, 0.3, 0, 0, 0, 0) == 0.6000000000000001 or abs(union3(0.1, 0.2, 0.3, 0, 0, 0, 0) - 0.6) < 1e-12'].join('\n'),
          hints: ['Add singles, subtract pairs, add back the triple.', 'Inclusion–exclusion alternates signs.', 'Check with independent events.'],
        },
        {
          id: 'pb-monty',
          title: 'Simulate Monty Hall',
          difficulty: 'medium',
          prompt: 'Write `monty(n, switch, seed=0)` simulating n games with NumPy (`np.random.default_rng(seed)`) and returning the fraction won. The host always opens a goat door you did not pick; if switch is True you take the remaining door.',
          starter: 'import numpy as np\n\ndef monty(n, switch, seed=0):\n    return 0.5\n',
          solution: 'import numpy as np\n\ndef monty(n, switch, seed=0):\n    rng = np.random.default_rng(seed)\n    car = rng.integers(0, 3, n)\n    pick = rng.integers(0, 3, n)\n    if switch:\n        return float(np.mean(pick != car))\n    return float(np.mean(pick == car))\n',
          tests: ['def test_switch():', '    assert abs(monty(40000, True) - 2 / 3) < 0.01', 'def test_stay():', '    assert abs(monty(40000, False) - 1 / 3) < 0.01', 'def test_sum():', '    assert abs(monty(1000, True, 3) + monty(1000, False, 3) - 1) < 1e-12'].join('\n'),
          hints: ['Draw the car and the first pick uniformly from 0, 1, 2.', 'Staying wins when pick == car.', 'Switching wins exactly when pick != car.'],
        },
      ],
      outside: [
        { source: 'Khan Academy', item: 'Statistics and probability → “Probability”: Basic theoretical probability, Addition rule, Multiplication rule for dependent events, Conditional probability and independence', why: 'Many short graded exercises.' },
        { source: 'Harvard Stat 110 (Joe Blitzstein, free online)', item: 'Strategic Practice and Homework 1–2 (counting, conditional probability, Bayes)', why: 'Excellent problems with full solutions.' },
        { source: 'Blitzstein & Hwang, “Introduction to Probability” (free PDF)', item: 'Chapter 2 “Conditional probability” exercises', why: 'Monty Hall, testing and many variations.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: what is conditional probability, when are events independent, and why can a positive result from an accurate test still mean you are probably healthy? Use the words "base rate", "Bayes" and "complement".',
      quiz: [
        { id: 'qz-disj', prompt: 'Two disjoint events, each with positive probability, are…', answer: { kind: 'mc', options: ['Always independent', 'Never independent', 'Sometimes independent', 'Equal'], correct: 1 }, explain: 'P(A ∩ B) = 0 but P(A)P(B) > 0.' },
        { id: 'qz-flip', prompt: 'P(positive | sick) = 0.99. Then P(sick | positive) is…', answer: { kind: 'mc', options: ['0.99', '0.01', 'Unknown without the base rate and false-positive rate', '0.5'], correct: 2 }, explain: 'Bayes needs the prior and P(positive | healthy).' },
        { id: 'qz-mc', prompt: 'To get one more correct digit from a simulation you need about how many times more trials?', answer: { kind: 'mc', options: ['10', '100', '2', '1000'], correct: 1 }, explain: 'Error ∝ 1/√N.' },
      ],
    },
  ],
};

export default topic;
