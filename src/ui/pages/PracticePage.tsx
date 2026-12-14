import { Link } from 'react-router-dom';
import { META_BY_ID } from '../../content/curriculum';
import { learningPath, levelCounts } from '../../engine/mastery';
import { PRACTICE_COURSES, SKILL_BY_ID, skillsOfCourse, skillsOfTopic } from '../../practice';
import { AttemptDots, LevelBar, LevelChip } from '../practice/levels';
import { useProgress } from '../state';

/** Practice home: diagnostics, the personal path, and every skill with its level. */
export default function PracticePage() {
  const { data } = useProgress();
  return (
    <div className="practice-page">
      <h1>Practice</h1>
      <p className="dim">
        Exercise first. Take a diagnostic to find what you already know; the app then builds a path through the skills you still need, with fresh exercises
        each time and feedback on every answer.
      </p>
      {PRACTICE_COURSES.map((c) => {
        const skills = skillsOfCourse(c.id);
        const counts = levelCounts(data, skills.map((s) => s.id));
        const path = learningPath(data, skills);
        const diag = data.diagnostics[c.id];
        return (
          <section key={c.id} className="card practice-course" data-testid={`practice-${c.id}`}>
            <div className="course-head">
              <h2>
                <span className="faint">{c.number}</span> {c.title}
              </h2>
              <span className="faint small">
                {counts.mastered} of {skills.length} skills mastered
              </span>
            </div>
            <LevelBar counts={counts} />
            <div className="row" style={{ marginTop: 10 }}>
              <Link className={`btn ${diag ? '' : 'primary'}`} to={`/practice/diagnostic/${c.id}`} data-testid={`diag-${c.id}`}>
                {diag ? 'Retake the diagnostic' : 'Take the diagnostic'}
              </Link>
              {diag && (
                <Link className="btn ghost" to={`/practice/report/${c.id}`}>
                  Last report ({diag.date})
                </Link>
              )}
              {path.length > 0 && (
                <Link className="btn primary" to={`/practice/go/${c.id}`} data-testid={`path-${c.id}`}>
                  {path[0].reason === 'new' ? 'Start practising' : 'Continue my path'} →
                </Link>
              )}
            </div>
            {path.length > 0 && path[0].reason !== 'new' && (
              <p className="small dim">
                Next up: <b>{SKILL_BY_ID.get(path[0].skill)?.name}</b> ({path[0].reason === 'review' ? 'review' : path[0].reason === 'weak' ? 'needs work' : 'almost there'})
                {path.length > 1 && <>, then {SKILL_BY_ID.get(path[1].skill)?.name}</>}.
              </p>
            )}
            <details className="skill-list">
              <summary>All {skills.length} skills</summary>
              {c.topics
                .filter((t) => skillsOfTopic(t.id).length)
                .map((t) => (
                  <div key={t.id} className="skill-topic">
                    <h3>
                      <span className="faint">{t.number}</span> {t.title}{' '}
                      <Link className="btn small ghost" to={`/practice/diagnostic/${t.id}`}>
                        check this topic
                      </Link>
                    </h3>
                    <ul>
                      {skillsOfTopic(t.id).map((s) => (
                        <li key={s.id}>
                          <Link to={`/practice/go/${s.id}`}>{s.name}</Link> <LevelChip r={data.skills[s.id]} /> <AttemptDots r={data.skills[s.id]} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </details>
          </section>
        );
      })}
      <p className="faint small">
        Practice is available for {PRACTICE_COURSES.map((c) => c.title).join(', ').replace(/, ([^,]*)$/, ' and $1')} so far; the other courses follow. Lessons for a skill’s topic are linked from
        each exercise ({Object.keys(META_BY_ID).length} topics in total).
      </p>
    </div>
  );
}
