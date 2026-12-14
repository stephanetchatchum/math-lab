/** Registry of practice skills. */
import { COURSES as CURRICULUM } from '../content/curriculum';
import type { Skill } from './types';
import { foundationsSkills } from './skills/foundations';
import { calculusSkills } from './skills/calculus';
import { linalgSkills } from './skills/linalg';
import { odeSkills } from './skills/odes';
import { probSkills } from './skills/prob';
import { fourierSkills } from './skills/fourier';

export const SKILLS: Skill[] = [...foundationsSkills, ...calculusSkills, ...linalgSkills, ...odeSkills, ...probSkills, ...fourierSkills];
export const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));

/** Skills of a topic, in teaching order. */
export const skillsOfTopic = (topic: string) => SKILLS.filter((s) => s.topic === topic);
/** Skills of a course, in curriculum order. */
export function skillsOfCourse(course: string): Skill[] {
  const c = CURRICULUM.find((x) => x.id === course);
  if (!c) return [];
  return c.topics.flatMap((t) => skillsOfTopic(t.id));
}
/** Courses that have practice skills. */
export const PRACTICE_COURSES = CURRICULUM.filter((c) => c.topics.some((t) => skillsOfTopic(t.id).length > 0));
