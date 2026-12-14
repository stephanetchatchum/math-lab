import { useState } from 'react';
import { Link } from 'react-router-dom';
import { askTeacher, loadAi, photoToBase64, type TeacherReply } from '../../engine/ai';
import { recordAttempt } from '../../engine/mastery';
import { SKILL_BY_ID, skillsOfTopic } from '../../practice';
import type { Exercise, Skill } from '../../practice/types';
import { useProgress } from '../state';
import type { ExerciseResult } from './ExerciseCard';

/** Strip RichText markup to plain text with TeX for the teacher prompt. */
const plain = (s: string) => s.replace(/\{\{([^|}]*)\|[^}]*\}\}/g, '$$$1$$').replace(/\[\[([^|\]]*)\|?([^\]]*)\]\]/g, (_, a, b) => b || a);

/** “Check my written working”: sends typed working or a photo to the AI teacher chosen in Settings. */
export function TeacherPanel({ skill, exercise, result }: { skill: Skill; exercise: Exercise; result: ExerciseResult | null }) {
  const { update } = useProgress();
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [reply, setReply] = useState<TeacherReply | null>(null);
  const ai = loadAi();

  const send = async () => {
    setBusy(true);
    setErr('');
    setReply(null);
    try {
      const image = photo ? await photoToBase64(photo) : undefined;
      const a = exercise.answer;
      const expected = a.kind === 'mc' ? plain(a.options[a.correct]) : exercise.expectedTex || exercise.typed;
      const rep = await askTeacher(ai, {
        problem: plain(exercise.prompt) + (a.kind === 'mc' ? `\nOptions: ${a.options.map((o, i) => `(${String.fromCharCode(65 + i)}) ${plain(o)}`).join('  ')}` : ''),
        expected,
        solution: exercise.solution.map((l) => `${l.tex}   [${l.why}]`).join('\n'),
        working,
        image,
        skills: skillsOfTopic(skill.topic).map((s) => ({ id: s.id, name: s.name })),
      });
      setReply(rep);
      if (rep.verdict !== 'correct' && rep.verdict !== 'unreadable')
        update((d) => {
          for (const w of rep.weakSkills) if (w !== skill.id) d.skills[w] = recordAttempt(d.skills[w], false, 'ai');
        });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="teacher" data-testid="teacher">
      <button className="btn small ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        🧑‍🏫 {open ? 'Hide' : 'Check my written working'}
      </button>
      {open && (
        <div className="teacher-body">
          {ai.provider === 'none' ? (
            <p className="small">
              To get step-by-step feedback on your written working, choose an AI teacher in <Link to="/settings">Settings</Link> (Gemini online, or a model on your own
              computer with Ollama).
            </p>
          ) : (
            <>
              <p className="faint small">
                Type your steps (one per line) or upload a photo of your handwritten work. {result ? '' : 'You can send it before or after entering your answer.'} Sent to{' '}
                {ai.provider === 'gemini' ? `Gemini (${ai.geminiModel})` : `Ollama (${ai.ollamaModel})`}.
              </p>
              <textarea
                className="working"
                rows={5}
                value={working}
                onChange={(e) => setWorking(e.target.value)}
                placeholder={'e.g.\nf(x) = (3x+1)^4\nf\'(x) = 4(3x+1)^3\n…'}
                aria-label="Your working"
                data-testid="working"
              />
              <div className="row">
                <label className="btn small">
                  📷 {photo ? photo.name : 'Add a photo'}
                  <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                </label>
                {photo && (
                  <button className="btn small ghost" onClick={() => setPhoto(null)}>
                    Remove photo
                  </button>
                )}
                <button className="btn primary small" disabled={busy || (!working.trim() && !photo)} onClick={() => void send()} data-testid="teacher-send">
                  {busy ? 'Marking…' : 'Send to the teacher'}
                </button>
              </div>
            </>
          )}
          {err && <div className="verdict bad">{err}</div>}
          {reply && (
            <div className="teacher-reply" data-testid="teacher-reply">
              <div className={`verdict ${reply.verdict === 'correct' ? 'ok' : reply.verdict === 'partly' ? 'info' : 'bad'}`}>
                <b>{{ correct: 'Correct working.', partly: 'Partly right.', incorrect: 'There is an error.', unreadable: 'I couldn’t read the working.' }[reply.verdict]}</b> {reply.summary}
              </div>
              {reply.steps.length > 0 && (
                <ol className="teacher-steps">
                  {reply.steps.map((s, i) => (
                    <li key={i} className={`ts-${s.status}`}>
                      <span className="mono">{s.text}</span>
                      <span className="ts-mark">{s.status === 'ok' ? '✓' : s.status === 'error' ? '✗' : '?'}</span>
                      {s.comment && <div className="small">{s.comment}</div>}
                    </li>
                  ))}
                </ol>
              )}
              {reply.advice && (
                <p className="small">
                  <b>Next:</b> {reply.advice}
                </p>
              )}
              {reply.weakSkills.length > 0 && (
                <p className="small">
                  Added to your path:{' '}
                  {reply.weakSkills.map((w) => (
                    <Link key={w} className="btn small" to={`/practice/go/${w}`}>
                      {SKILL_BY_ID.get(w)?.name ?? w}
                    </Link>
                  ))}
                </p>
              )}
              <p className="faint small">AI feedback can be wrong, especially on handwriting. The automatic answer check and the worked solution are the reference.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
