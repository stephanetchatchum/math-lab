/**
 * Pure geometry helpers for 3D views and contour plots. No DOM, so verify can use them.
 */
import type { P3, Pt } from './types';

export interface Camera {
  az: number; // degrees
  el: number; // degrees
}

/** Box-normalising orthographic projection. Returns screen coords in [-1, 1]-ish and a depth (larger = further). */
export function makeProjector(x: [number, number], y: [number, number], z: [number, number], cam: Camera) {
  const cx = (x[0] + x[1]) / 2, hx = (x[1] - x[0]) / 2 || 1;
  const cy = (y[0] + y[1]) / 2, hy = (y[1] - y[0]) / 2 || 1;
  const cz = (z[0] + z[1]) / 2, hz = (z[1] - z[0]) / 2 || 1;
  const th = (cam.az * Math.PI) / 180;
  const ph = (cam.el * Math.PI) / 180;
  const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  return (p: P3): { sx: number; sy: number; depth: number } => {
    const u = (p[0] - cx) / hx;
    const v = (p[1] - cy) / hy;
    const w = ((p[2] - cz) / hz) * 0.75;
    const a = u * ct - v * st;
    const b = u * st + v * ct;
    return { sx: a, sy: w * cp + b * sp, depth: b * cp - w * sp };
  };
}

/** Marching squares: line segments where f = level on an n×n grid. */
export function contourSegments(f: (x: number, y: number) => number, xr: [number, number], yr: [number, number], level: number, n = 48): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  const dx = (xr[1] - xr[0]) / n;
  const dy = (yr[1] - yr[0]) / n;
  const val: number[][] = [];
  for (let i = 0; i <= n; i++) {
    val.push([]);
    for (let j = 0; j <= n; j++) val[i].push(f(xr[0] + i * dx, yr[0] + j * dy) - level);
  }
  const lerp = (p: Pt, q: Pt, a: number, b: number): Pt => {
    const t = a / (a - b);
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const c: Pt[] = [
        [xr[0] + i * dx, yr[0] + j * dy],
        [xr[0] + (i + 1) * dx, yr[0] + j * dy],
        [xr[0] + (i + 1) * dx, yr[0] + (j + 1) * dy],
        [xr[0] + i * dx, yr[0] + (j + 1) * dy],
      ];
      const v = [val[i][j], val[i + 1][j], val[i + 1][j + 1], val[i][j + 1]];
      if (!v.every(Number.isFinite)) continue;
      const cross: Pt[] = [];
      for (let e = 0; e < 4; e++) {
        const a = v[e], b = v[(e + 1) % 4];
        if ((a < 0 && b >= 0) || (a >= 0 && b < 0)) cross.push(lerp(c[e], c[(e + 1) % 4], a, b));
      }
      if (cross.length === 2) out.push([cross[0], cross[1]]);
      else if (cross.length === 4) out.push([cross[0], cross[1]], [cross[2], cross[3]]);
    }
  }
  return out;
}
