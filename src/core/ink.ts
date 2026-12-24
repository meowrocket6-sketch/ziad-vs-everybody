/** Shared "printed fight poster" drawing kit. All art goes through these so everything looks like one print run. */
export type Ctx = CanvasRenderingContext2D;

/** The only inks on the press. Tints/shades of these are fine; new hues are not (skin/hair/material tones excepted). */
export const INK = {
  ink: '#17120e',
  paper: '#f4e9d2',
  paperDark: '#e2d2b0',
  white: '#fffaee',
  red: '#e23a26',
  redDark: '#a82315',
  gold: '#f2b01e',
  goldDark: '#c07c0a',
  blue: '#2451c7',
  blueDark: '#15307f',
  sky: '#8fc3e8',
  green: '#2f8f5b',
  greenDark: '#1c5c3a',
  pink: '#f08a8a',
  skin: '#dba583',
  skinDark: '#b97f5e',
  hair: '#231a18',
  steel: '#aeb6bd',
  steelDark: '#6d767e',
} as const;

export const LW = 4; // standard outline weight in rig units

/** Fill + ink outline a path. `path` must only issue path commands (beginPath is done for you). */
export function shape(c: Ctx, fill: string | CanvasGradient | CanvasPattern | null, path: (c: Ctx) => void, lw = LW, stroke: string = INK.ink) {
  c.beginPath();
  path(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw > 0) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}

/** Draw `inner` clipped to `path` - use for shading, stripes, dots inside a silhouette. */
export function clipped(c: Ctx, path: (c: Ctx) => void, inner: (c: Ctx) => void) {
  c.save(); c.beginPath(); path(c); c.clip(); inner(c); c.restore();
}

export function line(c: Ctx, pts: number[], lw = LW, stroke: string = INK.ink, close = false) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
  c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
}

export function poly(c: Ctx, pts: number[]) {
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry = rx, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) { c.roundRect(x, y, w, h, r); }

/** Star / burst path. */
export function burst(c: Ctx, x: number, y: number, r1: number, r2: number, n: number, rot = 0) {
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + (i * Math.PI) / n;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}

const dotCache = new Map<string, HTMLCanvasElement>();
/** Halftone dot pattern (45 degree screen). density 0..1 = dot size, cell = spacing in units. */
export function halftone(c: Ctx, color: string, density = 0.35, cell = 9): CanvasPattern {
  const key = `${color}|${density.toFixed(2)}|${cell}`;
  let t = dotCache.get(key);
  const S = 4;
  if (!t) {
    t = document.createElement('canvas'); t.width = t.height = cell * S;
    const g = t.getContext('2d')!; g.fillStyle = color;
    const r = Math.sqrt(density / Math.PI / 2) * cell * S * 1.15;
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { g.beginPath(); g.arc(x * t.width, y * t.height, r, 0, 7); g.fill(); }
    dotCache.set(key, t);
  }
  const p = c.createPattern(t, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(1 / S));
  return p;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  elastic: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};
