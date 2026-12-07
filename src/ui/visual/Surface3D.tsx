/**
 * Hand-rolled 3D view: orthographic projection, painter's algorithm, drag (or arrow keys) to rotate.
 * The camera angle survives frame changes, so an animation can be turned and then played.
 */
import { useRef, useState, type ReactNode } from 'react';
import type { Item3D, P3, Scene } from '../../content/types';
import { colorVar } from '../../content/quantities';
import { contourSegments, makeProjector } from '../../content/geom3d';

interface Prim {
  depth: number;
  node: (k: number) => ReactNode;
}

export function Surface3D({ scene, testId }: { scene: Scene; testId?: string }) {
  const v = scene.view3d!;
  const [W, H] = scene.size ?? [640, 440];
  const [cam, setCam] = useState({ az: v.azimuth ?? -55, el: v.elevation ?? 28 });
  const drag = useRef<{ x: number; y: number; az: number; el: number } | null>(null);
  const proj = makeProjector(scene.x, scene.y, v.z, cam);
  // fits the whole box at any angle (box half-diagonal is at most √(1 + 1 + 0.75²) ≈ 1.6)
  const scale = (Math.min(W, H - 20) / 2 / 1.6) * 0.97;
  const S = (p: P3) => {
    const q = proj(p);
    return { x: W / 2 + q.sx * scale, y: (H - 20) / 2 - q.sy * scale + 4, d: q.depth };
  };
  const [x0, x1] = scene.x;
  const [y0, y1] = scene.y;
  const [z0, z1] = v.z;
  const clampZ = (z: number) => Math.max(z0, Math.min(z1, z));
  const prims: Prim[] = [];
  const lines: ReactNode[] = [];

  // floor box and axes (always behind the data)
  const floor: P3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
  const fl = floor.map(S);
  lines.push(<polygon key="floor" points={fl.map((p) => `${p.x},${p.y}`).join(' ')} className="floor3d" />);
  const axisEnds: [P3, P3, string][] = [
    [[x0, y0, z0], [x1, y0, z0], v.xLabel ?? 'x'],
    [[x0, y0, z0], [x0, y1, z0], v.yLabel ?? 'y'],
    [[x0, y0, z0], [x0, y0, z1], v.zLabel ?? 'z'],
  ];
  axisEnds.forEach(([a, b, lab], i) => {
    const A = S(a), B = S(b);
    lines.push(<line key={`ax${i}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="axis" />);
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    lines.push(
      <text key={`al${i}`} x={B.x + (dx / len) * 14} y={B.y + (dy / len) * 14 + 4} className="axlabel" textAnchor="middle">
        {lab}
      </text>,
    );
  });
  const tick = (p: P3, t: string, k: string) => {
    const P = S(p);
    lines.push(<text key={k} x={P.x} y={P.y + 14} className="tick" textAnchor="middle">{t}</text>);
  };
  const ft = (n: number) => String(+n.toPrecision(3));
  tick([x1, y0, z0], ft(x1), 'tx');
  tick([x0, y1, z0], ft(y1), 'ty');
  tick([x0, y0, z1], ft(z1), 'tz');

  const add = (it: Item3D, k: number) => {
    const col = colorVar(it.role);
    switch (it.kind) {
      case 'surface': {
        const n = it.n ?? 26;
        const xr = it.x ?? scene.x, yr = it.y ?? scene.y;
        const dx = (xr[1] - xr[0]) / n, dy = (yr[1] - yr[0]) / n;
        const grid: (P3 | null)[][] = [];
        for (let i = 0; i <= n; i++) {
          grid.push([]);
          for (let j = 0; j <= n; j++) {
            const x = xr[0] + i * dx, y = yr[0] + j * dy, z = it.f(x, y);
            grid[i].push(Number.isFinite(z) ? [x, y, clampZ(z)] : null);
          }
        }
        // light from the upper left, in screen space
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const c = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
            if (c.some((p) => !p)) continue;
            const P = (c as P3[]).map(S);
            const depth = P.reduce((s, p) => s + p.d, 0) / 4;
            // shade by the quad's slope relative to the box
            const sxz = ((c[1]![2] - c[0]![2]) / (z1 - z0)) / (dx / (x1 - x0));
            const syz = ((c[3]![2] - c[0]![2]) / (z1 - z0)) / (dy / (y1 - y0));
            const shade = Math.max(0.25, Math.min(0.95, 0.62 - 0.12 * sxz + 0.12 * syz + 0.25 * ((c[0]![2] - z0) / (z1 - z0) - 0.5)));
            const pts = P.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            prims.push({
              depth,
              node: (key) => <polygon key={key} points={pts} fill={col} fillOpacity={shade * (it.opacity ?? 1)} stroke={col} strokeOpacity={0.35} strokeWidth={0.6} />,
            });
          }
        break;
      }
      case 'contours': {
        it.levels.forEach((lev, li) => {
          contourSegments(it.f, scene.x, scene.y, lev, 40).forEach(([a, b], si) => {
            const z = it.onSurface ? clampZ(lev) : z0;
            const A = S([a[0], a[1], z]), B = S([b[0], b[1], z]);
            const draw = (key: number) => <line key={key} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={col} strokeWidth={1.6} />;
            if (it.onSurface) prims.push({ depth: (A.d + B.d) / 2 - 0.01, node: draw });
            else lines.push(draw(10000 + k * 1000 + li * 100 + si));
          });
        });
        break;
      }
      case 'curve': {
        for (let i = 0; i + 1 < it.points.length; i++) {
          const A = S(it.points[i]), B = S(it.points[i + 1]);
          prims.push({
            depth: (A.d + B.d) / 2 - 0.02,
            node: (key) => <line key={key} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={col} strokeWidth={it.width ?? 3} strokeLinecap="round" strokeDasharray={it.dash ? '6 5' : undefined} />,
          });
        }
        break;
      }
      case 'quad': {
        const P = it.corners.map(S);
        prims.push({
          depth: P.reduce((s, p) => s + p.d, 0) / 4 - 0.01,
          node: (key) => {
            const pts = P.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
            return (
              <g key={key}>
                <polygon points={pts} fill={col} fillOpacity={it.opacity ?? 0.45} stroke={it.solid ? 'var(--shadow)' : col} strokeOpacity={0.9} strokeWidth={1} strokeLinejoin="round" />
                {it.dark ? <polygon points={pts} fill="#000" fillOpacity={it.dark} stroke="none" /> : null}
              </g>
            );
          },
        });
        break;
      }
      case 'arrow': {
        const A = S(it.from), B = S(it.to);
        const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        const h = Math.min(12, len * 0.4);
        const head = `${B.x},${B.y} ${B.x - ux * h - uy * h * 0.5},${B.y - uy * h + ux * h * 0.5} ${B.x - ux * h + uy * h * 0.5},${B.y - uy * h - ux * h * 0.5}`;
        prims.push({
          depth: Math.min(A.d, B.d) - 0.05,
          node: (key) => (
            <g key={key}>
              <line x1={A.x} y1={A.y} x2={B.x - ux * h * 0.8} y2={B.y - uy * h * 0.8} stroke={col} strokeWidth={it.width ?? 3} strokeLinecap="round" />
              <polygon points={head} fill={col} />
              {it.label && (
                <text x={B.x + ux * 10} y={B.y + uy * 10 + 4} className="plabel" fill={col}>
                  {it.label}
                </text>
              )}
            </g>
          ),
        });
        break;
      }
      case 'point': {
        const P = S(it.at);
        prims.push({
          depth: P.d - 0.1,
          node: (key) => (
            <g key={key}>
              <circle cx={P.x} cy={P.y} r={it.r ?? 6} fill={col} stroke="var(--shadow)" strokeWidth={2} />
              {it.label && (
                <text x={P.x + 10} y={P.y - 8} className="plabel" fill={col}>
                  {it.label}
                </text>
              )}
            </g>
          ),
        });
        break;
      }
    }
  };
  v.items.forEach(add);
  prims.sort((a, b) => b.depth - a.depth);

  const rotate = (daz: number, del: number) => setCam((c) => ({ az: c.az + daz, el: Math.max(5, Math.min(85, c.el + del)) }));

  return (
    <svg
      className="scene scene3d"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${scene.alt} Drag or use the arrow keys to rotate.`}
      tabIndex={0}
      data-testid={testId ?? 'surface3d'}
      data-az={Math.round(cam.az)}
      data-el={Math.round(cam.el)}
      style={{ touchAction: 'none', cursor: 'grab' }}
      onPointerDown={(e) => {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, az: cam.az, el: cam.el };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        setCam({ az: d.az - (e.clientX - d.x) * 0.5, el: Math.max(5, Math.min(85, d.el + (e.clientY - d.y) * 0.4)) });
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const m: Record<string, [number, number]> = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] };
        const d = m[e.key];
        if (!d) return;
        e.preventDefault();
        rotate(d[0], d[1]);
      }}
    >
      {lines}
      {prims.map((p, i) => p.node(i))}
      <text x={W - 8} y={H - 8} className="tick" textAnchor="end">
        drag to rotate
      </text>
    </svg>
  );
}
