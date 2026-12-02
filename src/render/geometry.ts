/** Small geometry helpers for procedural SVG paths. */

export interface Pt {
  x: number;
  y: number;
}

const f = (n: number): string => (Math.round(n * 100) / 100).toString();

/** Closed smooth path through points using Catmull-Rom → cubic Bézier. */
export function smoothClosedPath(points: readonly Pt[], tension = 1): string {
  const n = points.length;
  if (n < 3) return '';
  const p = (i: number): Pt => points[((i % n) + n) % n] as Pt;
  let d = `M${f(p(0).x)} ${f(p(0).y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d + 'Z';
}

export function polygonPath(points: readonly Pt[]): string {
  return points.map((pt, i) => `${i === 0 ? 'M' : 'L'}${f(pt.x)} ${f(pt.y)}`).join('') + 'Z';
}

export function fmt(n: number): string {
  return f(n);
}

export function starPoints(cx: number, cy: number, outer: number, inner: number, spikes = 5, rotation = -Math.PI / 2): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / spikes;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

export function heartPath(cx: number, cy: number, s: number): string {
  return (
    `M${f(cx)} ${f(cy + s * 0.9)}` +
    `C${f(cx - s * 1.4)} ${f(cy)} ${f(cx - s * 0.9)} ${f(cy - s * 1.1)} ${f(cx)} ${f(cy - s * 0.35)}` +
    `C${f(cx + s * 0.9)} ${f(cy - s * 1.1)} ${f(cx + s * 1.4)} ${f(cy)} ${f(cx)} ${f(cy + s * 0.9)}Z`
  );
}
