/** Small shared toolbox for the drawn rivals. Light comes from stage left, so on a (mirrored) rival the shade sits on -x, the back of the head. */
import { INK, LW, clipped, ellipse, halftone, line, shape, type Ctx } from '../../core/ink.ts';
import type { Mood } from '../../core/types.ts';

export type Path = (c: Ctx) => void;
export type { Mood };

const pats = new Map<string, CanvasPattern>();
/** halftone() but the pattern object is kept, so nothing is allocated per frame. */
export function dots(c: Ctx, color: string, density = 0.3, cell = 9): CanvasPattern {
  const k = color + density + '|' + cell;
  let p = pats.get(k);
  if (!p) pats.set(k, (p = halftone(c, color, density, cell)));
  return p;
}

/** Cream scissor-cut trim around a head, matching the photo cutout edge on Ziad. Pass the whole silhouette. */
export function trim(c: Ctx, path: Path, w = 14) {
  c.beginPath(); path(c); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK.white; c.stroke();
}
/** Stroke-only path. */
export function ink(c: Ctx, path: Path, lw = LW, color: string = INK.ink) { shape(c, null, path, lw, color); }
/** Flat fill, no outline. */
export function flat(c: Ctx, fill: string | CanvasPattern, path: Path) { shape(c, fill, path, 0); }
/** A coloured ribbon with ink on both sides. */
export function ribbon(c: Ctx, path: Path, w: number, color: string, edge = 3.5) { ink(c, path, w + edge * 2); ink(c, path, w, color); }

/** Smooth curve through points (Catmull-Rom). Closed by default. */
export function blob(c: Ctx, p: number[], closed = true, k = 1) {
  const n = p.length / 2, ix = (i: number) => (closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i)));
  c.moveTo(p[0], p[1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = ix(i - 1) * 2, b = ix(i) * 2, d = ix(i + 1) * 2, e = ix(i + 2) * 2, s = k / 6;
    c.bezierCurveTo(p[b] + (p[d] - p[a]) * s, p[b + 1] + (p[d + 1] - p[a + 1]) * s, p[d] - (p[e] - p[b]) * s, p[d + 1] - (p[e + 1] - p[b + 1]) * s, p[d], p[d + 1]);
  }
  if (closed) c.closePath();
}

/** 0 = open, 1 = shut. */
export function blink(t: number, seed = 0, every = 3.7) { const p = (t + seed) % every; return p < 0.16 ? Math.sin((p / 0.16) * Math.PI) : 0; }

export interface EyeOpts { px?: number; py?: number; pr?: number; /** 0..1 top lid */ lid?: number; lidFill?: string; lidRot?: number; white?: string; pupil?: string; /** bottom lid */ low?: number; lw?: number }
/** Cartoon eyeball. px/py shift the pupil in units. */
export function eye(c: Ctx, x: number, y: number, rx: number, ry: number, o: EyeOpts = {}) {
  const p: Path = (c) => ellipse(c, x, y, rx, ry), lid = o.lid ?? 0;
  if (lid > 0.92) { flat(c, o.lidFill ?? INK.white, p); ink(c, (c) => { c.moveTo(x - rx, y); c.quadraticCurveTo(x, y + ry * 0.9, x + rx, y); }, LW); return; }
  flat(c, o.white ?? INK.white, p);
  clipped(c, p, (c) => {
    flat(c, o.pupil ?? INK.ink, (c) => ellipse(c, x + (o.px ?? 0), y + (o.py ?? 0), o.pr ?? rx * 0.5));
    if (lid > 0 || o.low) {
      c.save(); c.translate(x, y); c.rotate(o.lidRot ?? 0);
      const f = o.lidFill ?? INK.skinDark;
      if (lid > 0) { const ly = -ry + 2 * ry * lid; shape(c, f, (c) => c.rect(-rx * 2, -ry * 3, rx * 4, ry * 3 + ly), 3.5); }
      if (o.low) shape(c, f, (c) => c.rect(-rx * 2, ry - 2 * ry * o.low!, rx * 4, ry * 3), 3);
      c.restore();
    }
  });
  ink(c, p, o.lw ?? LW);
}
/** Squeezed-shut cartoon eye: > or < */
export function squeeze(c: Ctx, x: number, y: number, s: number, dir: 1 | -1, lw = 5.5) { line(c, [x - s * dir, y - s * 0.75, x + s * 0.8 * dir, y, x - s * dir, y + s * 0.75], lw); }
/** Teardrop / sweat bead, point up. */
export function drop(c: Ctx, x: number, y: number, s: number, fill: string = INK.sky, lw = 3) {
  shape(c, fill, (c) => { c.moveTo(x, y - s * 1.5); c.bezierCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.2, x + s, y + s * 0.3); c.arc(x, y + s * 0.3, s, 0, Math.PI); c.bezierCurveTo(x - s, y - s * 0.2, x - s * 0.4, y - s * 0.6, x, y - s * 1.5); }, lw);
}
/** Little four-lobed puff of steam / dust. */
export const puff = (c: Ctx, x: number, y: number, r: number) => blob(c, [x - r, y, x - r * 0.7, y - r * 0.7, x, y - r, x + r * 0.8, y - r * 0.6, x + r, y + r * 0.1, x + r * 0.5, y + r * 0.7, x - r * 0.4, y + r * 0.7]);
/** Heart centred on x,y, s = half-width. */
export function heart(c: Ctx, x: number, y: number, s: number) {
  c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.5, y - s * 0.05, x - s * 1.05, y - s * 1.15, x, y - s * 0.42); c.bezierCurveTo(x + s * 1.05, y - s * 1.15, x + s * 1.5, y - s * 0.05, x, y + s); c.closePath();
}

/** Tapered scent curl rising from x,y. One closed subpath, so many can share a fill. */
export function wisp(c: Ctx, x: number, y: number, s: number, dir: number, t: number, w = 5.5) {
  const N = 36, X: number[] = [], Y: number[] = [], L: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    if (u < 0.4) { const v = u / 0.4; X.push(16 * Math.sin(v * 4.712) + Math.sin(t * 1.8 + v * 3) * 5 * (1 - v)); Y.push(-74 * v); }
    else { const v = (u - 0.4) / 0.6, a = Math.PI + v * 8.2, r = 19 * (1 - v * 0.82); X.push(3 + Math.cos(a) * r); Y.push(-74 + Math.sin(a) * r); }
  }
  for (let i = 0; i <= N; i++) {
    const a = Math.max(0, i - 1), b = Math.min(N, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1, k = w * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * (i / N))), 0.7);
    const px = x + (X[i] - (dy / l) * k) * s * dir, py = y + (Y[i] + (dx / l) * k) * s; i ? c.lineTo(px, py) : c.moveTo(px, py);
    L.push(x + (X[i] + (dy / l) * k) * s * dir, y + (Y[i] - (dx / l) * k) * s);
  }
  for (let i = N; i >= 0; i--) c.lineTo(L[i * 2], L[i * 2 + 1]);
  c.closePath();
}

/** Lets head() know where the collar is (the rig moves them separately): mark() in torso(), read in head(). */
export function neckLink() {
  let m: DOMMatrix | null = null;
  return {
    mark(c: Ctx) { m = c.getTransform(); },
    /** maps torso-space points into head space, plus the head's tilt relative to the torso */
    read(c: Ctx): { at: (x: number, y: number) => [number, number]; rot: number } {
      const r = m && c.getTransform().inverse().multiply(m); m = null;
      if (!r || Math.abs(Math.hypot(r.a, r.b) - 1) > 0.05 || Math.hypot(r.e, r.f) > 90) return { at: (x, y) => [x, y + 6], rot: 0 };
      return { at: (x, y) => [r.a * x + r.c * y + r.e, r.b * x + r.d * y + r.f], rot: -Math.atan2(r.b, r.a) };
    },
  };
}
