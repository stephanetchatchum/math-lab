import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { META_BY_ID } from '../../content/curriculum';
import { learningPath, level, recordAttempt } from '../../engine/mastery';
import { freshSeed } from '../../practice/check';
import { SKILL_BY_ID } from '../../practice';
import { ExerciseCard, type ExerciseResult } from '../practice/ExerciseCard';
import { AttemptDots, LevelChip } from '../practice/levels';
import { TeacherPanel } from '../practice/TeacherPanel';
import { useProgress } from '../state';
import { scopeSkills, scopeTitle } from './DiagnosticPage';

/**
 * A practice session. For a course or topic it follows the learning path (weakest skill first);
 * for a single skill it keeps going until the skill is mastered.
 */
export default function PracticeSession() {
  const { scope = '' } = useParams();
  const { data, update } = useProgress();
  const skills = useMemo(() => scopeSkills(scope), [scope]);
  const single = SKILL_BY_ID.has(scope);
  const pick = () => (single ? scope : learningPath(data, skills)[0]?.skill);
  const [current, setCurrent] = useState<string | undefined>(pick);
  const [seed, setSeed] = useState(freshSeed);
  const [last, setLast] = useState<ExerciseResult | null>(null);
  const [tally, setTally] = useState({ right: 0, total: 0 });
  const [justMastered, setJustMastered] = useState(false);
  const [round, setRound] = useState(0);

  if (!skills.length) return <p>No practice skills for “{scope}” yet.</p>;
  const sk = current ? SKILL_BY_ID.get(current) : undefined;
  if (!sk)
    return (
      <div className="practice-session">
        <h1>All caught up</h1>
        <p>Every skill in {scopeTitle(scope)} is mastered and no reviews are due. Well done.</p>
        <Link className="btn" to="/practice">
          Back to practice
        </Link>
      </div>
    );

  const rec = data.skills[sk.id];
  const next = () => {
    setLast(null);
    setJustMastered(false);
    setSeed(freshSeed());
    setRound((k) => k + 1);
    setCurrent(pick());
  };

  return (
    <div className="practice-session">
      <p className="faint small">
        <Link to="/practice">Practice</Link> › {scopeTitle(single ? sk.topic : scope)}
      </p>
      <div className="session-head">
        <div>
          <h1>{sk.name}</h1>
          <p className="dim small">
            <LevelChip r={rec} /> <AttemptDots r={rec} /> · <Link to={`/topic/${sk.topic}`}>lesson {META_BY_ID[sk.topic]?.number} {META_BY_ID[sk.topic]?.title}</Link>
          </p>
        </div>
        <div className="stat">
          <b data-testid="session-tally">
            {tally.right}/{tally.total}
          </b>
          <span>this session</span>
        </div>
      </div>
      {justMastered && (
        <div className="verdict ok" data-testid="mastered">
          🎉 <b>{sk.name}</b> is now mastered. It will come back for a quick review in a few days.
        </div>
      )}
      <ExerciseCard
        key={`${sk.id}-${seed}-${round}`}
        skill={sk}
        seed={seed}
        mode="practice"
        onDone={(r) => {
          setLast(r);
          setTally((t) => ({ right: t.right + (r.ok ? 1 : 0), total: t.total + 1 }));
          const before = level(data.skills[sk.id]);
          update((d) => {
            d.skills[sk.id] = recordAttempt(d.skills[sk.id], r.ok, 'practice');
            const other = r.mistake?.skill;
            if (other && other !== sk.id) d.skills[other] = recordAttempt(d.skills[other], false, 'practice');
            if (r.ok && !d.solved[`practice:${sk.id}`]) d.solved[`practice:${sk.id}`] = new Date().toISOString().slice(0, 10);
          });
          if (before !== 'mastered' && level(recordAttempt(data.skills[sk.id], r.ok, 'practice')) === 'mastered') setJustMastered(true);
        }}
        extra={(ex, result) => <TeacherPanel skill={sk} exercise={ex} result={result} />}
      />
      {last && (
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={next} data-testid="practice-next">
            {single && justMastered ? 'Another one anyway →' : 'Next exercise →'}
          </button>
          {single && justMastered && (
            <Link className="btn" to={`/practice/go/${META_BY_ID[sk.topic]?.course}`}>
              Continue my path →
            </Link>
          )}
          {last.mistake?.skill && last.mistake.skill !== sk.id && (
            <Link className="btn ghost" to={`/practice/go/${last.mistake.skill}`}>
              Practise {SKILL_BY_ID.get(last.mistake.skill)?.name} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
