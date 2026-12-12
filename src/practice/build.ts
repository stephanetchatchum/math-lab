/** Small constructors that keep generators short. */
import type { RichText, WorkedLine } from '../content/types';
import type { Exercise, Mistake } from './types';
import { mcOptions, type Rand } from './rand';

/** Numeric exercise. `typed` is what a learner would type (exact form when possible). */
export function numeric(o: {
  prompt: RichText;
  value: number;
  typed?: string;
  tex?: string;
  truth: string;
  hint: RichText;
  solution: WorkedLine[];
  mistakes?: Mistake[];
  relTol?: number;
  absTol?: number;
}): Exercise {
  const relTol = o.relTol ?? 1e-6, absTol = o.absTol ?? 1e-9;
  const tol = Math.max(absTol, relTol * Math.abs(o.value));
  // a "typical mistake" that happens to equal the answer for these numbers is dropped
  const mistakes = o.mistakes?.filter((mk) => mk.value === undefined || Math.abs(mk.value - o.value) > Math.max(tol, 1e-3 * Math.abs(o.value)));
  return {
    prompt: o.prompt,
    answer: { kind: 'numeric', value: o.value, relTol, absTol },
    typed: o.typed ?? String(o.value),
    expectedTex: o.tex ?? String(o.value),
    hint: o.hint,
    solution: o.solution,
    mistakes,
    truth: o.truth,
  };
}

/** Expression exercise in the given variables. */
export function expression(o: { prompt: RichText; expr: string; tex: string; vars?: string[]; truth: string; hint: RichText; solution: WorkedLine[]; mistakes?: Mistake[] }): Exercise {
  return {
    prompt: o.prompt,
    answer: { kind: 'expr', expr: o.expr, vars: o.vars ?? ['x'] },
    typed: o.expr,
    expectedTex: o.tex,
    hint: o.hint,
    solution: o.solution,
    mistakes: o.mistakes,
    truth: o.truth,
  };
}

/** Multiple choice: the correct option and distractors (each with optional feedback) are shuffled. */
export function choice(r: Rand, o: { prompt: RichText; correct: RichText; wrong: (RichText | { text: RichText; say: RichText; skill?: string })[]; hint: RichText; solution: WorkedLine[] }): Exercise {
  const wrong = o.wrong.map((w) => (typeof w === 'string' ? { text: w } : w));
  const { options, correct } = mcOptions(r, o.correct, wrong.map((w) => w.text));
  const mistakes: Mistake[] = [];
  options.forEach((opt, i) => {
    const w = wrong.find((x) => x.text === opt);
    if (w && 'say' in w && w.say) mistakes.push({ option: i, say: w.say, skill: w.skill });
  });
  return {
    prompt: o.prompt,
    answer: { kind: 'mc', options, correct },
    typed: String(correct),
    expectedTex: '',
    hint: o.hint,
    solution: o.solution,
    mistakes,
  };
}
