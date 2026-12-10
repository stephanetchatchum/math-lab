/**
 * Small complex-number helpers for Course 5 (pairs [re, im]).
 */
import type { Pt } from './types';
import { fmt } from './lib';

export type C = [number, number];
export const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const csub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cconj = (a: C): C => [a[0], -a[1]];
export const cabs = (a: C) => Math.hypot(a[0], a[1]);
export const carg = (a: C) => Math.atan2(a[1], a[0]);
export const cdiv = (a: C, b: C): C => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const cexp = (a: C): C => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; };
export const polar = (r: number, th: number): C => [r * Math.cos(th), r * Math.sin(th)];
export const cpow = (a: C, n: number): C => polar(cabs(a) ** n, n * carg(a));
const snap = (v: number) => (Math.abs(v) < 5e-13 ? 0 : v);
/** Plain-text complex number, e.g. "2 − 3i". */
export function fmtC(a: C, sig = 3): string {
  const re = snap(a[0]), im = snap(a[1]);
  if (im === 0) return fmt(re, sig);
  const ims = Math.abs(im) === 1 ? 'i' : `${fmt(Math.abs(im), sig)}i`;
  if (re === 0) return im < 0 ? `−${ims}` : ims;
  return `${fmt(re, sig)} ${im < 0 ? '−' : '+'} ${ims}`;
}
/** Spoken form, e.g. "2 minus 3 i". */
export function sayC(a: C, sig = 3): string {
  return fmtC(a, sig).replace('−', 'minus ').replace(' + ', ' plus ').replace(/(\d)i/, '$1 i').replace(/ - /, ' minus ').replace(/minus +/g, 'minus ');
}
export const toPt = (a: C): Pt => [a[0], a[1]];
/** Discrete Fourier transform (naive O(N²)), used only for small teaching examples. */
export function dft(x: number[]): C[] {
  const N = x.length;
  return Array.from({ length: N }, (_, k) => {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) { const t = (-2 * Math.PI * k * n) / N; re += x[n] * Math.cos(t); im += x[n] * Math.sin(t); }
    return [re, im] as C;
  });
}
