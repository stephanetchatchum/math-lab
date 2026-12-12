/**
 * Skill mastery: a small, explainable model.
 *
 * Each skill keeps its recent attempts. The estimate is a recency-weighted accuracy with a
 * weak prior (as if one half-right attempt had been seen), so one lucky answer is not "mastered".
 *
 *   level   unknown  : no attempts yet
 *           weak     : estimate < 0.5
 *           shaky    : 0.5 ≤ estimate < 0.7, or fewer than 3 attempts
 *           mastered : estimate ≥ 0.7, at least 3 attempts, the last 2 correct
 *
 * Mastered skills come back for review after 3, 7, 21, 60 days; a miss there drops them to shaky.
 */
import { addDays, today, type ProgressData, type SkillAttempt, type SkillRecord } from './progress';

export type Level = 'unknown' | 'weak' | 'shaky' | 'mastered';
export const MAX_ATTEMPTS = 20;
const DECAY = 0.8;
export const SKILL_REVIEW = [3, 7, 21, 60];

export function estimate(r: SkillRecord | undefined): number | null {
  const a = r?.attempts ?? [];
  if (!a.length) return null;
  let num = 0.5, den = 1;
  for (let i = 0; i < a.length; i++) {
    const w = DECAY ** (a.length - 1 - i);
    num += w * (a[i].ok ? 1 : 0);
    den += w;
  }
  return num / den;
}

export function level(r: SkillRecord | undefined): Level {
  const a = r?.attempts ?? [];
  const p = estimate(r);
  if (p === null) return 'unknown';
  if (p < 0.5) return 'weak';
  const lastTwo = a.length >= 2 && a[a.length - 1].ok && a[a.length - 2].ok;
  if (p >= 0.7 && a.length >= 3 && lastTwo) return 'mastered';
  return 'shaky';
}

/** Record one attempt and update the review schedule. Returns the new record. */
export function recordAttempt(r: SkillRecord | undefined, ok: boolean, src: SkillAttempt['src'], now = today()): SkillRecord {
  const before = level(r);
  const attempts = [...(r?.attempts ?? []), { date: now, ok, src }].slice(-MAX_ATTEMPTS);
  const next: SkillRecord = { attempts };
  const after = level(next);
  if (after === 'mastered') {
    // newly mastered: first review soon; a correct review pushes it further out
    const stage = before === 'mastered' ? Math.min((r?.reviewStage ?? 0) + 1, SKILL_REVIEW.length - 1) : 0;
    next.reviewStage = stage;
    next.reviewDue = addDays(now, SKILL_REVIEW[stage]);
  }
  return next;
}

export function isDue(r: SkillRecord | undefined, now = today()): boolean {
  return level(r) === 'mastered' && !!r?.reviewDue && r.reviewDue <= now;
}

export interface PathItem {
  skill: string;
  level: Level;
  estimate: number | null;
  reason: 'weak' | 'shaky' | 'review' | 'new';
}

/**
 * Rank skills for practice. Weak before shaky before due reviews before untested ones;
 * within a group, lower estimate first, then curriculum order. A weak skill whose prerequisite
 * skill is also not mastered is held back until the prerequisite is fixed.
 */
export function learningPath(data: ProgressData, skills: { id: string; prereqs?: string[] }[], now = today()): PathItem[] {
  const order = new Map(skills.map((s, i) => [s.id, i]));
  const rank = { weak: 0, shaky: 1, review: 2, new: 3 } as const;
  const items: PathItem[] = [];
  for (const s of skills) {
    const r = data.skills[s.id];
    const lv = level(r);
    const blocked = (s.prereqs ?? []).some((p) => order.has(p) && level(data.skills[p]) !== 'mastered' && level(data.skills[p]) !== 'unknown');
    if (lv === 'mastered' && !isDue(r, now)) continue;
    if (blocked && lv !== 'mastered') continue;
    const reason: PathItem['reason'] = lv === 'weak' ? 'weak' : lv === 'shaky' ? 'shaky' : lv === 'mastered' ? 'review' : 'new';
    items.push({ skill: s.id, level: lv, estimate: estimate(r), reason });
  }
  return items.sort((a, b) => rank[a.reason] - rank[b.reason] || (a.estimate ?? 1) - (b.estimate ?? 1) || order.get(a.skill)! - order.get(b.skill)!);
}

/** Share of skills at each level, for summaries. */
export function levelCounts(data: ProgressData, ids: string[]): Record<Level, number> {
  const c: Record<Level, number> = { unknown: 0, weak: 0, shaky: 0, mastered: 0 };
  for (const id of ids) c[level(data.skills[id])]++;
  return c;
}
