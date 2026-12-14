import { Link, useParams } from 'react-router-dom';
import { META_BY_ID } from '../../content/curriculum';
import { learningPath, level } from '../../engine/mastery';
import { SKILL_BY_ID } from '../../practice';
import { LevelChip } from '../practice/levels';
import { Rich } from '../Rich';
import { useProgress } from '../state';
import { scopeSkills, scopeTitle } from './DiagnosticPage';

/** Diagnostic report: score, every question with your answer and the right one, strengths, and where to start. */
export default function ReportPage() {
  const { scope = '' } = useParams();
  const { data } = useProgress();
  const rec = data.diagnostics[scope];
  if (!rec) return <p>No diagnostic yet. <Link to={`/practice/diagnostic/${scope}`}>Take it now</Link>.</p>;
  const skills = scopeSkills(scope);
  const right = rec.items.filter((i) => i.ok).length;
  const tested = [...new Set(rec.items.map((i) => i.skill))];
  const byTopic = new Map<string, typeof rec.items>();
  rec.items.forEach((it) => {
    const t = SKILL_BY_ID.get(it.skill)?.topic ?? '?';
    byTopic.set(t, [...(byTopic.get(t) ?? []), it]);
  });
  const strong = tested.filter((s) => rec.items.filter((i) => i.skill === s).every((i) => i.ok));
  const weak = tested.filter((s) => rec.items.filter((i) => i.skill === s).every((i) => !i.ok));
  const mixed = tested.filter((s) => !strong.includes(s) && !weak.includes(s));
  const skipped = skills.filter((s) => !tested.includes(s.id));
  const path = learningPath(data, skills).slice(0, 5);
  const name = (id: string) => SKILL_BY_ID.get(id)?.name ?? id;

  return (
    <div className="report" data-testid="report">
      <p className="faint small">
        <Link to="/practice">Practice</Link> › Report
      </p>
      <h1>Your diagnostic: {scopeTitle(scope)}</h1>
      <p className="dim">{rec.date}</p>
      <div className="stats">
        <div className="stat">
          <b data-testid="report-score">
            {right}/{rec.items.length}
          </b>
          <span>questions right</span>
        </div>
        <div className="stat">
          <b>{strong.length}</b>
          <span>skills solid</span>
        </div>
        <div className="stat">
          <b>{mixed.length}</b>
          <span>skills shaky</span>
        </div>
        <div className="stat">
          <b>{weak.length}</b>
          <span>skills to work on</span>
        </div>
      </div>

      <section className="card">
        <h2>What to do next</h2>
        {path.length ? (
          <>
            <p>Your path starts with these skills (weakest first, prerequisites before what depends on them):</p>
            <ol>
              {path.map((p) => (
                <li key={p.skill}>
                  <Link to={`/practice/go/${p.skill}`}>{name(p.skill)}</Link> <LevelChip r={data.skills[p.skill]} />{' '}
                  <Link className="faint small" to={`/topic/${SKILL_BY_ID.get(p.skill)?.topic}`}>
                    (lesson {META_BY_ID[SKILL_BY_ID.get(p.skill)?.topic ?? '']?.number})
                  </Link>
                </li>
              ))}
            </ol>
            <Link className="btn primary" to={`/practice/go/${scope}`} data-testid="report-start">
              Start my path →
            </Link>
          </>
        ) : (
          <p>Every skill here is mastered. Come back when reviews are due, or try the next course.</p>
        )}
      </section>

      {weak.length > 0 && (
        <p>
          <b>Needs work:</b> {weak.map(name).join(', ')}.
        </p>
      )}
      {mixed.length > 0 && (
        <p>
          <b>Almost there</b> (one right, one wrong): {mixed.map(name).join(', ')}.
        </p>
      )}
      {strong.length > 0 && (
        <p>
          <b>Solid:</b> {strong.map(name).join(', ')}.
        </p>
      )}
      {skipped.length > 0 && (
        <p className="faint small">
          Not tested ({skipped.length}): {skipped.map((s) => s.name).join(', ')}. These were skipped because an earlier skill they depend on needs work first, or
          you finished early.
        </p>
      )}

      <h2>Every question</h2>
      {[...byTopic.entries()].map(([t, its]) => (
        <section key={t} className="card report-topic">
          <h3>
            <span className="faint">{META_BY_ID[t]?.number}</span> {META_BY_ID[t]?.title}{' '}
            <span className="faint small">
              {its.filter((i) => i.ok).length}/{its.length}
            </span>
          </h3>
          <table className="report-table">
            <thead>
              <tr>
                <th>Skill</th>
                <th>Result</th>
                <th>Your answer</th>
                <th>Correct answer</th>
                <th>Level now</th>
              </tr>
            </thead>
            <tbody>
              {its.map((it, i) => (
                <tr key={i} className={it.ok ? 'ok' : 'bad'}>
                  <td>{name(it.skill)}</td>
                  <td>{it.ok ? '✓' : '✗'}</td>
                  <td>
                    <Rich text={it.input} />
                  </td>
                  <td>
                    <Rich text={it.expected} />
                  </td>
                  <td>{level(data.skills[it.skill]) ? <LevelChip r={data.skills[it.skill]} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
