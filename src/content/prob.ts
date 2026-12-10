/**
 * Probability helpers for Course 4: seeded random numbers, densities, histograms.
 * Everything is deterministic (seeded) so animations and tests are reproducible.
 */
import type { Pt, QuantityClass, Role as BaseRole, SceneItem } from './types';

type Role = BaseRole | QuantityClass;

/** mulberry32: a small, fast seeded generator returning uniforms in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Standard normal sampler (Box–Muller) from a uniform source. */
export function normalSampler(u: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let a = u();
    while (a <= 1e-300) a = u();
    const r = Math.sqrt(-2 * Math.log(a)), th = 2 * Math.PI * u();
    spare = r * Math.sin(th);
    return r * Math.cos(th);
  };
}
export const expSample = (u: () => number, rate: number) => -Math.log(1 - u()) / rate;
export function poissonSample(u: () => number, lam: number): number {
  const L = Math.exp(-lam);
  let k = 0, p = 1;
  do { k++; p *= u(); } while (p > L);
  return k - 1;
}

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const variance = (xs: number[], ddof = 1) => { const m = mean(xs); return xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - ddof); };
export const sd = (xs: number[], ddof = 1) => Math.sqrt(variance(xs, ddof));

export function erf(x: number): number {
  // Abramowitz–Stegun 7.1.26 (|error| < 1.5e-7)
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
export const normPdf = (x: number, mu = 0, s = 1) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
export const normCdf = (x: number, mu = 0, s = 1) => 0.5 * (1 + erf((x - mu) / (s * Math.SQRT2)));
/** Inverse standard normal CDF (Acklam’s rational approximation, rel. error ~1e-9). */
export function normInv(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) return -normInv(1 - p);
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
export function lgamma(x: number): number {
  // Lanczos approximation
  const g = 7, cf = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let s = cf[0];
  for (let i = 1; i < g + 2; i++) s += cf[i] / (x + i);
  const t = x + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s);
}
export const choose = (n: number, k: number) => (k < 0 || k > n ? 0 : Math.round(Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1))));
export const binomPmf = (k: number, n: number, p: number) => (k < 0 || k > n ? 0 : Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p)));
export const poissonPmf = (k: number, lam: number) => (k < 0 ? 0 : Math.exp(k * Math.log(lam) - lam - lgamma(k + 1)));
/** Student t density with ν degrees of freedom. */
export const tPdf = (x: number, nu: number) => Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2)) / Math.sqrt(nu * Math.PI) * Math.pow(1 + (x * x) / nu, -(nu + 1) / 2);
export const betaPdf = (x: number, a: number, b: number) => (x <= 0 || x >= 1 ? 0 : Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)));

/** Histogram counts over [lo, hi) with `bins` equal bins. */
export function histogram(xs: number[], lo: number, hi: number, bins: number): number[] {
  const c = new Array(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const x of xs) { const i = Math.floor((x - lo) / w); if (i >= 0 && i < bins) c[i]++; }
  return c;
}
/** Density-scaled histogram as rect scene items (area 1 for all samples). */
export function histItems(xs: number[], lo: number, hi: number, bins: number, role: Role = 'q-x', opacity = 0.55): SceneItem[] {
  const c = histogram(xs, lo, hi, bins), w = (hi - lo) / bins;
  return c.flatMap((n, i) => (n > 0 ? [{ kind: 'rect' as const, x: lo + i * w, y: 0, w: w * 0.96, h: n / (xs.length * w), role, opacity }] : []));
}
/** Bars for a discrete pmf on integers k = k0..k1. */
export function pmfBars(p: (k: number) => number, k0: number, k1: number, role: Role = 'q-x', width = 0.7, opacity = 0.7): SceneItem[] {
  const out: SceneItem[] = [];
  for (let k = k0; k <= k1; k++) { const v = p(k); if (v > 1e-6) out.push({ kind: 'rect', x: k - width / 2, y: 0, w: width, h: v, role, opacity }); }
  return out;
}
/** A running list of points (i, value) for i = 1..n. */
export const runningMean = (xs: number[]): Pt[] => { let s = 0; return xs.map((x, i) => { s += x; return [i + 1, s / (i + 1)] as Pt; }); };

/** Student t CDF by Simpson integration of the density (adequate for teaching visuals). */
export function tCdf(x: number, nu: number): number {
  const a = Math.abs(x), n = 400, h = a / n;
  let s = tPdf(0, nu) + tPdf(a, nu);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * tPdf(i * h, nu);
  const half = (s * h) / 3;
  return x >= 0 ? 0.5 + half : 0.5 - half;
}
/** Student t quantile by bisection. */
export function tInv(p: number, nu: number): number {
  let lo = -50, hi = 50;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tCdf(m, nu) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
