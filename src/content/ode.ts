/**
 * Helpers for the differential-equation topics: RK4 paths, slope fields, phase-plane fields.
 * Pure functions (verify runs them in Node).
 */
import type { Pt, SceneItem } from './types';

export type F1 = (t: number, y: number) => number;
export type FN = (t: number, y: number[]) => number[];

/** RK4 for a scalar ODE from (t0, y0) to t1 in n steps; returns points (t, y). Stops if y leaves ±limit. */
export function rk4Path(f: F1, t0: number, y0: number, t1: number, n = 200, limit = 1e6): Pt[] {
  const h = (t1 - t0) / n;
  const pts: Pt[] = [[t0, y0]];
  let t = t0, y = y0;
  for (let i = 0; i < n; i++) {
    const k1 = f(t, y), k2 = f(t + h / 2, y + (h / 2) * k1), k3 = f(t + h / 2, y + (h / 2) * k2), k4 = f(t + h, y + h * k3);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += h;
    if (!Number.isFinite(y) || Math.abs(y) > limit) break;
    pts.push([t, y]);
  }
  return pts;
}

/** RK4 for a system; returns the list of states (including the start). */
export function rk4Sys(f: FN, t0: number, y0: number[], t1: number, n = 400, limit = 1e6): number[][] {
  const h = (t1 - t0) / n;
  const out: number[][] = [y0.slice()];
  let t = t0, y = y0.slice();
  const add = (a: number[], b: number[], s: number) => a.map((v, i) => v + s * b[i]);
  for (let i = 0; i < n; i++) {
    const k1 = f(t, y), k2 = f(t + h / 2, add(y, k1, h / 2)), k3 = f(t + h / 2, add(y, k2, h / 2)), k4 = f(t + h, add(y, k3, h));
    y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    t += h;
    if (!y.every((v) => Number.isFinite(v) && Math.abs(v) < limit)) break;
    out.push(y.slice());
  }
  return out;
}

/** Euler path for a scalar ODE. */
export function eulerPath(f: F1, t0: number, y0: number, h: number, n: number): Pt[] {
  const pts: Pt[] = [[t0, y0]];
  let t = t0, y = y0;
  for (let i = 0; i < n; i++) {
    y += h * f(t, y);
    t += h;
    pts.push([t, y]);
  }
  return pts;
}

/**
 * Slope field: short segments of slope f(t, y) at grid points, all of the same on-screen length.
 * `aspect` = (y-range / x-range) of the scene, so segments look equally long.
 */
export function slopeField(f: F1, tr: [number, number], yr: [number, number], nt = 17, ny = 13, role: SceneItem['role'] = 'muted'): SceneItem[] {
  const out: SceneItem[] = [];
  const dt = (tr[1] - tr[0]) / nt, dy = (yr[1] - yr[0]) / ny;
  const sx = 1 / (tr[1] - tr[0]), sy = 1 / (yr[1] - yr[0]);
  for (let i = 0; i < nt; i++)
    for (let j = 0; j < ny; j++) {
      const t = tr[0] + (i + 0.5) * dt, y = yr[0] + (j + 0.5) * dy;
      const m = f(t, y);
      if (!Number.isFinite(m)) continue;
      // direction (1, m) in data units, normalised in screen-proportional units
      const ux = sx, uy = m * sy;
      const L = Math.hypot(ux, uy);
      const half = 0.36 / Math.max(nt, ny);
      const ex = ((ux / L) * half) / sx, ey = ((uy / L) * half) / sy;
      out.push({ kind: 'segment', a: [t - ex, y - ey], b: [t + ex, y + ey], role, width: 1.4 });
    }
  return out;
}

/** Phase-plane arrows for x' = F(x, y): fixed on-screen length, direction only. */
export function phaseField(F: (x: number, y: number) => Pt, xr: [number, number], yr: [number, number], n = 15, role: SceneItem['role'] = 'muted'): SceneItem[] {
  const out: SceneItem[] = [];
  const sx = 1 / (xr[1] - xr[0]), sy = 1 / (yr[1] - yr[0]);
  const len = 0.32 / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = xr[0] + ((i + 0.5) * (xr[1] - xr[0])) / n, y = yr[0] + ((j + 0.5) * (yr[1] - yr[0])) / n;
      const [u, v] = F(x, y);
      const L = Math.hypot(u * sx, v * sy);
      if (!(L > 1e-12)) continue;
      const ex = ((u * sx) / L) * len / sx, ey = ((v * sy) / L) * len / sy;
      out.push({ kind: 'segment', a: [x - ex, y - ey], b: [x + ex, y + ey], role, width: 1.4, arrow: true });
    }
  return out;
}
