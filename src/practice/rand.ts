/** Seeded randomness for exercise generators. */
import { rng } from '../content/prob';

export interface Rand {
  /** Integer in [a, b]. */
  int(a: number, b: number): number;
  /** Non-zero integer in [a, b]. */
  nz(a: number, b: number): number;
  pick<T>(xs: readonly T[]): T;
  /** k distinct items. */
  sample<T>(xs: readonly T[], k: number): T[];
  sign(): 1 | -1;
  /** Shuffle and return the new position of index 0 too. */
  shuffle<T>(xs: T[]): T[];
  u(): number;
}

export function makeRand(seed: number): Rand {
  const u = rng(seed * 2654435761 + 12345);
  const int = (a: number, b: number) => a + Math.floor(u() * (b - a + 1));
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(u() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return {
    int,
    nz: (a, b) => {
      let v = 0;
      while (v === 0) v = int(a, b);
      return v;
    },
    pick: (xs) => xs[Math.floor(u() * xs.length)],
    sample: (xs, k) => shuffle([...xs]).slice(0, k),
    sign: () => (u() < 0.5 ? -1 : 1),
    shuffle,
    u,
  };
}

/** Put the correct option among distractors in a random position. Returns options and the correct index. */
export function mcOptions<T>(r: Rand, correct: T, wrong: T[], key: (t: T) => string = String): { options: T[]; correct: number } {
  const seen = new Set([key(correct)]);
  const ws = wrong.filter((w) => {
    const k = key(w);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const all = r.shuffle([correct, ...ws]);
  return { options: all, correct: all.findIndex((x) => key(x) === key(correct)) };
}
