import { describe, expect, it } from 'vitest';
import { emptyProgress } from '../../src/engine/progress';
import { estimate, isDue, learningPath, level, recordAttempt } from '../../src/engine/mastery';

const run = (oks: boolean[]) => oks.reduce((r, ok) => recordAttempt(r, ok, 'practice', '2026-01-01'), undefined as ReturnType<typeof recordAttempt> | undefined);

describe('mastery levels', () => {
  it('starts unknown and needs several correct answers to be mastered', () => {
    expect(level(undefined)).toBe('unknown');
    expect(level(run([true]))).toBe('shaky');
    expect(level(run([true, true]))).toBe('shaky');
    expect(level(run([true, true, true]))).toBe('mastered');
  });
  it('treats mostly wrong as weak and recent recovery as progress', () => {
    expect(level(run([false, false]))).toBe('weak');
    const r = run([false, false, true, true, true, true]);
    expect(estimate(r)!).toBeGreaterThan(0.6);
    expect(level(r)).toBe('mastered');
  });
  it('a recent miss stops mastery', () => {
    expect(level(run([true, true, true, true, false]))).toBe('shaky');
  });
  it('schedules a review once mastered', () => {
    const r = run([true, true, true]);
    expect(r!.reviewDue).toBe('2026-01-04');
    expect(isDue(r, '2026-01-03')).toBe(false);
    expect(isDue(r, '2026-01-04')).toBe(true);
  });
});

describe('learning path', () => {
  const skills = [{ id: 'a' }, { id: 'b', prereqs: ['a'] }, { id: 'c' }, { id: 'd' }];
  it('puts weak first, holds back skills whose prerequisite is shaky, hides mastered', () => {
    const d = emptyProgress();
    d.skills.a = run([true, false])!; // shaky
    d.skills.b = run([false, false])!; // weak but blocked by a
    d.skills.c = run([false, false, false])!; // weak
    d.skills.d = run([true, true, true])!; // mastered, not due
    const p = learningPath(d, skills, '2026-01-02');
    expect(p.map((x) => x.skill)).toEqual(['c', 'a']);
    expect(p[0].reason).toBe('weak');
  });
  it('brings back mastered skills when due', () => {
    const d = emptyProgress();
    d.skills.d = run([true, true, true])!;
    expect(learningPath(d, skills, '2026-02-01').find((x) => x.skill === 'd')?.reason).toBe('review');
  });
});
