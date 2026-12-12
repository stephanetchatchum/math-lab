/**
 * Exercise-first practice: skills with randomised exercise generators.
 *
 * Every skill belongs to one topic and has a generator that makes a fresh exercise from a seed,
 * so practice never runs out and diagnostics never repeat. `npm run verify` checks each generator
 * on many seeds: the answer must equal an independent sympy `truth`, the typed correct answer must
 * pass the browser checker, and every listed mistake must fail it.
 */
import type { Answer, RichText, WorkedLine } from '../content/types';
import type { Rand } from './rand';

export interface Mistake {
  /** A typical wrong answer: an expression (for expr answers), a number, or an option index. */
  expr?: string;
  value?: number;
  option?: number;
  /** Targeted feedback shown when the learner's answer matches this mistake. */
  say: RichText;
  /** Another skill this mistake points to (it gets a miss recorded too). */
  skill?: string;
}

export interface Exercise {
  prompt: RichText;
  answer: Answer;
  /** A correct answer as a learner would type it (checked by verify). For mc, the option index as a string. */
  typed: string;
  /** The correct answer shown in feedback (TeX). */
  expectedTex: string;
  hint: RichText;
  solution: WorkedLine[];
  mistakes?: Mistake[];
  /** Independent sympy expression equal to the answer (numeric value, or expression in the answer's variables). */
  truth?: string;
}

export interface Skill {
  id: string; // e.g. 'calc-rules.chain'
  topic: string; // topic id, e.g. 'calc-rules'
  name: string;
  /** Other skill ids that should be solid first. */
  prereqs?: string[];
  gen: (r: Rand) => Exercise;
}
