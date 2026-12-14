import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COURSES, META_BY_ID } from '../../content/curriculum';
import { recordAttempt } from '../../engine/mastery';
import { today, type DiagnosticRecord } from '../../engine/progress';
import { freshSeed } from '../../practice/check';
import { m } from '../../practice/fmt';
import { SKILL_BY_ID, skillsOfCourse, skillsOfTopic } from '../../practice';
import type { Exercise, Skill } from '../../practice/types';
import { ExerciseCard, type ExerciseResult } from '../practice/ExerciseCard';
import { useProgress } from '../state';

export const scopeTitle = (scope: string) => COURSES.find((c) => c.id === scope)?.title ?? META_BY_ID[scope]?.title ?? scope;
export const scopeSkills = (scope: string): Skill[] => (COURSES.some((c) => c.id === scope) ? skillsOfCourse(scope) : SKILL_BY_ID.has(scope) ? [SKILL_BY_ID.get(scope)!] : skillsOfTopic(scope));

/** How a result is stored and shown: the learner's answer and the correct one, as RichText. */
export function describe(ex: Exercise, input: string): { input: string; expected: string } {
  if (ex.answer.kind === 'mc') {
    const i = Number(input);
    return { input: input === '' ? '—' : ex.answer.options[i] ?? '—', expected: ex.answer.options[ex.answer.correct] };
  }
  return { input: input.trim() ? input.replace(/[{}|]/g, ' ') : '—', expected: ex.expectedTex ? m(ex.expectedTex) : ex.typed };
}

/**
 * Diagnostic: one exercise per skill, in curriculum order. A wrong answer is double-checked with a second
 * exercise on the same skill; skills whose prerequisite was clearly failed are skipped.
 */
export default function DiagnosticPage() {
  const { scope = '' } = useParams();
  const { update } = useProgress();
  const nav = useNavigate();
  const skills = useMemo(() => scopeSkills(scope), [scope]);
  const [idx, setIdx] = useState(0);
  const [second, setSecond] = useState(false);
  const [seed, setSeed] = useState(freshSeed);
  const [items, setItems] = useState<DiagnosticRecord['items']>([]);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<ExerciseResult | null>(null);
  const [round, setRound] = useState(0);

  if (!skills.length) return <p>No practice skills for “{scope}” yet.</p>;

  const finish = (all: DiagnosticRecord['items']) => {
    update((d) => {
      d.diagnostics[scope] = { date: today(), items: all };
    });
    nav(`/practice/report/${scope}`);
  };

  const advance = (all: DiagnosticRecord['items'], failedNow: Set<string>) => {
    let j = idx + 1;
    while (j < skills.length && (skills[j].prereqs ?? []).some((p) => failedNow.has(p))) j++;
    setLast(null);
    setSecond(false);
    setSeed(freshSeed());
    setRound((k) => k + 1);
    if (j >= skills.length) finish(all);
    else setIdx(j);
  };

  const sk = skills[idx];
  const asked = items.length + (last ? 0 : 1);
  return (
    <div className="diagnostic">
      <p className="faint small">
        <Link to="/practice">Practice</Link> › Diagnostic
      </p>
      <h1>Diagnostic: {scopeTitle(scope)}</h1>
      <p className="dim">
        {skills.length} skills. One question each; a wrong answer gets a second chance with a new question, so one slip is not held against you. Answer
        honestly and use “I don’t know yet” rather than guessing. You get a full report at the end.
      </p>
      <div className="row diag-progress">
        <span className="bar grow" aria-label={`skill ${idx + 1} of ${skills.length}`}>
          <i style={{ width: `${(100 * idx) / skills.length}%` }} />
        </span>
        <span className="faint small">
          skill {idx + 1} / {skills.length}
        </span>
        <button className="btn small ghost" onClick={() => finish(items)} disabled={!items.length} data-testid="diag-finish">
          Finish now
        </button>
      </div>
      {second && <p className="small dim">Second question on this skill, to check.</p>}
      <ExerciseCard
        key={`${sk.id}-${seed}-${round}`}
        skill={sk}
        seed={seed}
        mode="diag"
        n={asked}
        onDone={(r) => {
          const d = describe(r.exercise, r.input);
          const all = [...items, { skill: sk.id, ok: r.ok, input: d.input, expected: d.expected }];
          setItems(all);
          setLast(r);
          update((dd) => {
            dd.skills[sk.id] = recordAttempt(dd.skills[sk.id], r.ok, 'diag');
          });
        }}
      />
      {last && (
        <div className="row" style={{ marginTop: 12 }}>
          <button
            className="btn primary"
            data-testid="diag-next"
            onClick={() => {
              if (!last.ok && !second) {
                setLast(null);
                setSecond(true);
                setSeed(freshSeed());
                setRound((k) => k + 1);
                return;
              }
              const prev = items[items.length - 2];
              const failedNow = new Set(failed);
              if (!last.ok && second && prev?.skill === sk.id && !prev.ok) failedNow.add(sk.id);
              setFailed(failedNow);
              advance(items, failedNow);
            }}
          >
            {!last.ok && !second ? 'Try another one on this skill →' : idx + 1 >= skills.length ? 'See my report →' : 'Next skill →'}
          </button>
        </div>
      )}
    </div>
  );
}
