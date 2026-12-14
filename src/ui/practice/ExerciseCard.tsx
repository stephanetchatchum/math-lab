import { useMemo, useState, type ReactNode } from 'react';
import { META_BY_ID } from '../../content/curriculum';
import { matchMistake } from '../../practice/check';
import { makeRand } from '../../practice/rand';
import type { Exercise, Mistake, Skill } from '../../practice/types';
import { Rich } from '../Rich';
import { Tex } from '../Tex';
import { AnswerBox, WorkedLines } from '../steps/answers';

export interface ExerciseResult {
  ok: boolean;
  input: string;
  mistake?: Mistake;
  exercise: Exercise;
}

/**
 * One generated exercise. The first submitted answer counts; then the card locks and shows
 * targeted feedback, the correct answer and the worked solution.
 */
export function ExerciseCard({
  skill,
  seed,
  mode,
  onDone,
  extra,
  n,
}: {
  skill: Skill;
  seed: number;
  mode: 'diag' | 'practice';
  onDone: (r: ExerciseResult) => void;
  /** Rendered under the feedback (e.g. the AI teacher panel). */
  extra?: (ex: Exercise, result: ExerciseResult | null) => ReactNode;
  n?: number;
}) {
  const ex = useMemo(() => skill.gen(makeRand(seed)), [skill, seed]);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const [hint, setHint] = useState(false);
  const [showSol, setShowSol] = useState(mode === 'practice');
  const id = `${skill.id}-${seed}`;

  const finish = async (ok: boolean, input: unknown) => {
    const mistake = ok ? undefined : await matchMistake(ex, input);
    const r: ExerciseResult = { ok, input: input === undefined ? '' : String(input), mistake, exercise: ex };
    setResult(r);
    onDone(r);
  };

  const expected =
    ex.answer.kind === 'mc' ? <Rich text={ex.answer.options[ex.answer.correct]} /> : ex.expectedTex ? <Tex tex={ex.expectedTex} say="the expected answer" /> : <span>{ex.typed}</span>;

  return (
    <div className="card exercise" data-testid="exercise" data-skill={skill.id}>
      <div className="ex-head faint small">
        {n !== undefined && <span className="mono">Q{n}</span>} {skill.name} <span className="faint">· {META_BY_ID[skill.topic]?.number}</span>
      </div>
      <div className="prompt blk">
        <Rich text={ex.prompt} />
      </div>
      <AnswerBox
        key={id}
        id={id}
        answer={ex.answer}
        locked={!!result}
        submitLabel={mode === 'diag' ? 'Submit' : 'Check'}
        onResult={(v, input) => {
          if (!result) void finish(v.ok, input);
        }}
      />
      {!result && (
        <div className="row hints-row">
          {mode === 'practice' && !hint && (
            <button className="btn small" onClick={() => setHint(true)}>
              💡 Hint
            </button>
          )}
          {mode === 'diag' && (
            <button className="btn small ghost" data-testid="dont-know" onClick={() => void finish(false, '')}>
              I don’t know yet
            </button>
          )}
        </div>
      )}
      {hint && !result && (
        <div className="hint">
          <b>Hint.</b> <Rich text={ex.hint} />
        </div>
      )}
      {result && (
        <div className="feedback" data-testid="feedback">
          {!result.ok && result.mistake && (
            <div className="verdict bad" data-testid="mistake">
              <b>What went wrong: </b>
              <Rich text={result.mistake.say} />
            </div>
          )}
          {!result.ok && (
            <p className="expected">
              Correct answer: {expected}
            </p>
          )}
          <button className="btn small ghost" onClick={() => setShowSol((s) => !s)} aria-expanded={showSol}>
            {showSol ? 'Hide' : 'Show'} worked solution
          </button>
          {showSol && <WorkedLines lines={ex.solution} upto={ex.solution.length} />}
        </div>
      )}
      {extra?.(ex, result)}
    </div>
  );
}
