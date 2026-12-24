import type { AnchorRect, Point } from '../types';

export function frameAround(rect: AnchorRect, u: number, gap = 9): Point {
  const x = rect.x - gap,
    y = rect.y - gap;
  const w = rect.w + 2 * gap,
    h = rect.h + 2 * gap;
  const r = Math.min(40, rect.radius + gap);
  const a = w - 2 * r,
    b = h - 2 * r,
    q = (r * Math.PI) / 2;
  let d = u * (2 * a + 2 * b + 4 * q);
  function corner(cx: number, cy: number, start: number): Point {
    const angle = start + (r ? d / r : 0);
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  }
  if (d < a) return [x + r + d, y];
  d -= a;
  if (d < q) return corner(x + w - r, y + r, -Math.PI / 2);
  d -= q;
  if (d < b) return [x + w, y + r + d];
  d -= b;
  if (d < q) return corner(x + w - r, y + h - r, 0);
  d -= q;
  if (d < a) return [x + w - r - d, y + h];
  d -= a;
  if (d < q) return corner(x + r, y + h - r, Math.PI / 2);
  d -= q;
  if (d < b) return [x, y + h - r - d];
  d -= b;
  return corner(x + r, y + r, Math.PI);
}
