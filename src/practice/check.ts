/** Matching a wrong answer against the exercise's list of typical mistakes. */
import type { Answer } from '../content/types';
import { checkAnswer } from '../engine/checker';
import type { Exercise, Mistake } from './types';

export async function matchMistake(ex: Exercise, input: unknown): Promise<Mistake | undefined> {
  for (const mk of ex.mistakes ?? []) {
    if (ex.answer.kind === 'mc') {
      if (mk.option === input) return mk;
      continue;
    }
    let probe: Answer | null = null;
    if (ex.answer.kind === 'numeric' && mk.value !== undefined) probe = { kind: 'numeric', value: mk.value, relTol: 1e-6, absTol: 1e-9 };
    if (ex.answer.kind === 'expr' && mk.expr !== undefined) probe = { kind: 'expr', expr: mk.expr, vars: ex.answer.vars };
    if (!probe) continue;
    try {
      const v = await checkAnswer(probe, String(input));
      if (v.ok) return mk;
    } catch {
      /* unreadable input: no match */
    }
  }
  return undefined;
}

/** A fresh seed for a new exercise. */
export const freshSeed = () => Math.floor(Math.random() * 1e9) + 1;
