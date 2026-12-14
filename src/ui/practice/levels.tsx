import { estimate, level, type Level } from '../../engine/mastery';
import type { SkillRecord } from '../../engine/progress';

export const LEVEL_LABEL: Record<Level, string> = { unknown: 'not tested', weak: 'needs work', shaky: 'almost', mastered: 'mastered' };

/** A small coloured chip for a skill's level. */
export function LevelChip({ r }: { r: SkillRecord | undefined }) {
  const lv = level(r);
  const p = estimate(r);
  return (
    <span className={`lvl lvl-${lv}`} title={p === null ? 'No attempts yet' : `Estimated ${Math.round(p * 100)}% from ${r!.attempts.length} attempt(s)`}>
      {LEVEL_LABEL[lv]}
    </span>
  );
}

/** Last few attempts as ✓/✗ dots. */
export function AttemptDots({ r, max = 8 }: { r: SkillRecord | undefined; max?: number }) {
  const a = (r?.attempts ?? []).slice(-max);
  if (!a.length) return null;
  return (
    <span className="dots" aria-label={`Recent attempts: ${a.map((x) => (x.ok ? 'right' : 'wrong')).join(', ')}`}>
      {a.map((x, i) => (
        <i key={i} className={x.ok ? 'ok' : 'bad'} />
      ))}
    </span>
  );
}

/** A segmented bar of level counts. */
export function LevelBar({ counts }: { counts: Record<Level, number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const order: Level[] = ['mastered', 'shaky', 'weak', 'unknown'];
  return (
    <div className="lvlbar" role="img" aria-label={order.map((l) => `${counts[l]} ${LEVEL_LABEL[l]}`).join(', ')}>
      {order.map((l) => (counts[l] ? <i key={l} className={`lvl-${l}`} style={{ width: `${(100 * counts[l]) / total}%` }} /> : null))}
    </div>
  );
}
