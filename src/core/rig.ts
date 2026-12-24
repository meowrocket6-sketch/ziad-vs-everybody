import { INK, LW, burst, clamp, clipped, ellipse, halftone, lerp, line, poly, shape, type Ctx } from './ink.ts';
import type { EyewearArt, HatArt, HeadId, HeadSpec, Limb, Look, Mood, NeckArt, OutfitArt, PropArt, RivalArt } from './types.ts';
import { HEAD_SPECS, drawZiadHead } from '../art/heads.ts';

/* ───────────── poses ───────────── */
/** Hands are relative to their own shoulder. L/R are viewer's left/right with the fighter facing +x. */
export interface Pose {
  lx: number; ly: number; lb: number; // left hand + elbow bend (px sideways)
  rx: number; ry: number; rb: number;
  lean: number; head: number; hx: number; hy: number; // torso lean, head rotation, head offset
  squash: number; sway: number; spread: number;
}
const P = (o: Partial<Pose>): Pose => ({ lx: -34, ly: 104, lb: -16, rx: 34, ry: 104, rb: 16, lean: 0, head: 0, hx: 0, hy: 0, squash: 1, sway: 0, spread: 1, ...o });
export const POSES = {
  idle: P({}),
  guard: P({ lx: 62, ly: 20, lb: -26, rx: 62, ry: -4, rb: 6, lean: 0.05 }),
  flex: P({ lx: -66, ly: -62, lb: -44, rx: 66, ry: -62, rb: 44, spread: 1.2, hy: -4 }),
  tower: P({ lx: -26, ly: 92, lb: -44, rx: 26, ry: 92, rb: 44, lean: 0.14, head: 0.26, hx: 14, hy: 4 }),
  jaw: P({ lx: -30, ly: 90, lb: -34, rx: 26, ry: -34, rb: 38, lean: 0.06, head: -0.16, hx: 10 }),
  stare: P({ lx: 26, ly: 74, lb: -34, rx: -26, ry: 74, rb: 34, lean: 0.08, head: 0.05, hx: 14 }),
  fit: P({ lx: -14, ly: 88, lb: -58, rx: 78, ry: -30, rb: 18, lean: -0.08, head: 0.1, sway: 10, spread: 1.15 }),
  humble: P({ lx: 48, ly: 62, lb: -26, rx: -48, ry: 62, rb: 26, head: 0.14, hy: 6 }),
  punch: P({ lx: -20, ly: 50, lb: -40, rx: 150, ry: 4, rb: 4, lean: 0.2, head: -0.04, hx: 12, spread: 1.4 }),
  windup: P({ lx: 60, ly: 10, lb: -20, rx: 6, ry: 30, rb: 46, lean: -0.2, head: -0.08, squash: 0.95, spread: 1.3 }),
  hurt: P({ lx: -70, ly: -10, lb: -10, rx: 70, ry: 10, rb: 14, lean: -0.24, head: -0.24, hx: -10, squash: 0.96 }),
  mogged: P({ lx: -14, ly: 116, lb: -6, rx: 14, ry: 116, rb: 6, lean: 0.1, head: 0.34, hx: 10, hy: 18, squash: 0.86, spread: 0.7 }),
  win: P({ lx: -52, ly: -104, lb: -20, rx: 52, ry: -104, rb: 20, head: -0.08, hy: -6, spread: 1.3 }),
  present: P({ lx: -30, ly: 100, lb: -30, rx: 84, ry: 12, rb: 14, head: 0.05, lean: -0.03 }),
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

const KEYS = Object.keys(POSES.idle) as (keyof Pose)[];
/** Springy pose follower. */
export class PoseSpring {
  v: Pose = { ...POSES.idle }; private s = Object.fromEntries(KEYS.map((k) => [k, 0])) as unknown as Pose;
  target: Pose = POSES.idle; k = 190; d = 17;
  set(p: PoseName, snap = false) { this.target = POSES[p]; if (snap) { this.v = { ...this.target }; for (const k of KEYS) this.s[k] = 0; } }
  kick(k: keyof Pose, by: number) { this.s[k] += by; }
  step(dt: number) {
    let left = Math.min(dt, 0.05);
    while (left > 0) {
      const h = Math.min(left, 1 / 120); left -= h;
      for (const k of KEYS) { this.s[k] += ((this.target[k] - this.v[k]) * this.k - this.s[k] * this.d) * h; this.v[k] += this.s[k] * h; }
    }
  }
}

/* ───────────── registry (filled by art modules) ───────────── */
export const ART = {
  outfit: {} as Record<string, OutfitArt>, eyewear: {} as Record<string, EyewearArt>, hat: {} as Record<string, HatArt>,
  neck: {} as Record<string, NeckArt>, prop: {} as Record<string, PropArt>, rival: {} as Record<string, RivalArt>,
};

/* ───────────── limbs ───────────── */
type Pt = [number, number];
function quad(a: Pt, b: Pt, m: Pt, n = 18): Pt[] {
  const o: Pt[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]); }
  return o;
}
/** shoulder -> elbow -> hand with a rounded elbow; s = 0.5 is the elbow */
function armPts(a: Pt, e: Pt, b: Pt): Pt[] {
  const p1: Pt = [lerp(a[0], e[0], 0.62), lerp(a[1], e[1], 0.62)], p2: Pt = [lerp(e[0], b[0], 0.38), lerp(e[1], b[1], 0.38)], o: Pt[] = [];
  for (let i = 0; i < 7; i++) o.push([lerp(a[0], p1[0], i / 7), lerp(a[1], p1[1], i / 7)]);
  o.push(...quad(p1, p2, e, 8));
  for (let i = 1; i <= 7; i++) o.push([lerp(p2[0], b[0], i / 7), lerp(p2[1], b[1], i / 7)]);
  return o;
}
/** Variable-width tube along a polyline. r1/r2 are the radii of the two sides; `torn` zigzags the far end. */
function tube(c: Ctx, pts: Pt[], r1: (s: number) => number, r2: (s: number) => number, fill: string, from = 0, to = 1, lw = LW, torn = false) {
  const n = pts.length - 1, i0 = Math.round(from * n), i1 = Math.round(to * n);
  if (i1 <= i0) return;
  const L: Pt[] = [], R: Pt[] = []; let ex = 0, ey = 0;
  for (let i = i0; i <= i1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; ex = dx; ey = dy;
    const u = r1(i / n), v = r2(i / n); L.push([pts[i][0] - dy * u, pts[i][1] + dx * u]); R.push([pts[i][0] + dy * v, pts[i][1] - dx * v]);
  }
  shape(c, fill, (c) => {
    c.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < L.length; i++) c.lineTo(L[i][0], L[i][1]);
    if (torn) { const A = L[L.length - 1], B = R[R.length - 1]; for (let k = 1; k < 6; k++) { const z = k % 2 ? 9 : -3; c.lineTo(lerp(A[0], B[0], k / 6) + ex * z, lerp(A[1], B[1], k / 6) + ey * z); } }
    for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath();
  }, lw);
}
function strokePts(c: Ctx, pts: Pt[], w: number, col: string, off = 0) {
  c.beginPath();
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const x = p[0] - (dy / l) * off, y = p[1] + (dx / l) * off; i ? c.lineTo(x, y) : c.moveTo(x, y);
  });
  c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke();
}

export function drawGlove(c: Ctx, x: number, y: number, color: string, flip: number, scale = 1) {
  c.save(); c.translate(x, y); c.scale(flip * scale, scale);
  shape(c, INK.white, (c) => c.roundRect(-17, 12, 34, 17, 5));
  shape(c, color, (c) => { c.moveTo(-20, 14); c.bezierCurveTo(-32, -6, -24, -28, 2, -28); c.bezierCurveTo(26, -28, 32, -8, 22, 14); c.closePath(); });
  shape(c, color, (c) => { c.moveTo(-18, 6); c.bezierCurveTo(-34, 6, -34, -14, -22, -14); c.bezierCurveTo(-12, -14, -10, -4, -12, 4); }, 3);
  c.globalAlpha = 0.55; line(c, [0, -20, 9, -18, 15, -11], 4, INK.white); c.restore();
}

const G = (s: number, m: number, w: number) => Math.exp(-(((s - m) / w) ** 2));
function arm(c: Ctx, S: Pt, H: Pt, bend: number, guns: number, skin: string, shade: string, sleeve: Limb) {
  const E: Pt = [(S[0] + H[0]) / 2 + bend, (S[1] + H[1]) / 2 + Math.abs(bend) * 0.8];
  const pts = armPts(S, E, H), g = clamp(guns / 100, 0, 1.3), base = 12 + g * 4;
  // the biceps goes on the inside of the elbow
  const inner = (E[0] - S[0]) * (H[1] - E[1]) - (E[1] - S[1]) * (H[0] - E[0]) > 0 ? -1 : 1;
  const both = (s: number) => base + g * 15 * G(s, 0.04, 0.12) + g * 13 * G(s, 0.68, 0.11);
  const bi = (s: number) => both(s) + g * 46 * G(s, 0.27, 0.115), tri = (s: number) => both(s) + g * 15 * G(s, 0.27, 0.13);
  const r1 = inner > 0 ? tri : bi, r2 = inner > 0 ? bi : tri;
  tube(c, pts, r1, r2, skin);
  if (g > 0.14) {
    const p = pts[6], q = pts[3], a = Math.atan2(p[1] - q[1], p[0] - q[0]);
    c.save(); c.translate(q[0], q[1]); c.rotate(a); c.scale(1, -inner);
    c.beginPath(); c.arc(3, base * 0.4 + g * 12, 5 + g * 15, 0.3, 2.3); c.lineWidth = 3.5; c.strokeStyle = shade; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  let len = sleeve.len ?? 0.4; const burstAt = sleeve.tough ? 1 : lerp(1, 0.16, clamp((g - 0.36) / 0.2)); const torn = len > burstAt; len = Math.min(len, burstAt);
  if (len > 0) {
    const w = sleeve.bulk ?? 3; const s1 = (s: number) => r1(s) + w, s2 = (s: number) => r2(s) + w;
    tube(c, pts, s1, s2, sleeve.color, 0, len, LW, torn);
    if (sleeve.stripe) strokePts(c, pts.slice(0, Math.round(len * (pts.length - 1)) + 1), 5, sleeve.stripe, 0);
    if (sleeve.cuff && !torn) tube(c, pts, (s) => s1(s) + 2, (s) => s2(s) + 2, sleeve.cuff, Math.max(0, len - 0.1), len);
  }
}

/** legs: hips (y=0) down to ankles; `len` = drop, wobble = lateral noodle amplitude */
function legPts(x0: number, x1: number, len: number, t: number, wob: number, phase: number): Pt[] {
  const n = Math.max(10, Math.min(60, Math.round(len / 14))), o: Pt[] = [];
  const waves = Math.max(1, len / 230);
  for (let i = 0; i <= n; i++) { const s = i / n; o.push([lerp(x0, x1, s) + Math.sin(s * Math.PI * waves + t * 2 + phase) * wob * Math.sin(Math.PI * s), s * len]); }
  return o;
}

/* ───────────── jaw prop ───────────── */
export const JAW_TIERS = [
  { min: 10, name: 'Plywood', fill: '#c98d4f', hi: '#e6b47a', lo: '#8f5b2b' },
  { min: 26, name: 'Brick', fill: '#c4513a', hi: '#e08a6d', lo: '#8c2f1f' },
  { min: 44, name: 'Marble', fill: '#ece7dc', hi: '#ffffff', lo: '#b8b2a4' },
  { min: 64, name: 'Solid Gold', fill: '#f2b01e', hi: '#ffe08a', lo: '#b97a08' },
  { min: 84, name: 'Diamond', fill: '#a9dcf2', hi: '#f2fdff', lo: '#5da5cf' },
];
export const jawTier = (lv: number) => [...JAW_TIERS].reverse().find((j) => lv >= j.min) ?? null;

/** outer: [earL, angleL, chinL, cleft, chinR, angleR, earR]; inner runs back from right to left under the lip */
export function jawOutline(h: HeadSpec, level: number): { outer: Pt[]; inner: Pt[] } {
  const k = clamp(level / 100, 0, 1.25), n = h.jaw.length;
  const L: Pt = [h.jaw[0], h.jaw[1]], R: Pt = [h.jaw[n - 2], h.jaw[n - 1]];
  const cx = (L[0] + R[0]) / 2 + (h.turned ? 10 : 0), out = 4 + k * 50, drop = 6 + k * 52, m = h.mouth, far = h.turned ? 0.6 : 1;
  return {
    outer: [[L[0] - 3, L[1] - 8], [L[0] - out, L[1] + 18 + drop * 0.62], [cx - 24 - k * 16, 5 + drop], [cx, drop - 2], [cx + 24 + k * 16, 5 + drop], [R[0] + out * far, R[1] + 18 + drop * 0.62], [R[0] + 3, R[1] - 8]],
    inner: [[R[0] - (h.turned ? 5 : 7), R[1] + 8], [Math.min(m[0] + 30, R[0] - 9), m[1] + 17], [m[0], m[1] + 21], [m[0] - 30, m[1] + 17], [L[0] + 8, L[1] + 8]],
  };
}
export function drawJaw(c: Ctx, h: HeadSpec, level: number, t: number) {
  const tier = jawTier(level); if (!tier) return;
  const { outer: o, inner: n } = jawOutline(h, level), pp = (...p: Pt[]) => (c: Ctx) => poly(c, p.flat());
  const path = pp(...o, ...n);
  const strap = (e: Pt, d: number) => { const l = [e[0] - d * 2, e[1] + 4, e[0] + d * 4, e[1] - 28]; line(c, l, 9, INK.ink); line(c, l, 4, INK.red); };
  strap(o[0], -1); if (!h.turned) strap(o[6], 1);
  shape(c, tier.fill, path, 0);
  clipped(c, path, (c) => {
    shape(c, tier.hi, pp(o[0], o[1], o[2], n[3], n[4]), 0);
    shape(c, tier.lo, pp(o[5], o[4], n[1], n[0], o[6]), 0);
    c.globalAlpha = 0.8; line(c, [...o[2], ...n[3]], 3, tier.lo); line(c, [...o[4], ...n[1]], 3, tier.hi); c.globalAlpha = 1;
    if (tier.name === 'Brick') { c.globalAlpha = 0.75; for (let y = -66, r = 0; y < 90; y += 12, r++) { line(c, [-160, y, 160, y], 2, INK.paper); for (let x = -160 + (r & 1 ? 11 : 0); x < 160; x += 22) line(c, [x, y, x, y + 12], 2, INK.paper); } }
    if (tier.name === 'Plywood') { c.globalAlpha = 0.55; for (let y = -62; y < 70; y += 9) { c.beginPath(); c.moveTo(-140, y); c.bezierCurveTo(-40, y + 6, 40, y - 6, 140, y + 4); c.lineWidth = 1.8; c.strokeStyle = '#7a4a1f'; c.stroke(); } }
    if (tier.name === 'Marble') { c.globalAlpha = 0.7; line(c, [-90, -20, -46, 6, -30, 34, 4, 70], 2, tier.lo); line(c, [-46, 6, -64, 40], 1.6, tier.lo); line(c, [18, -30, 30, 10, 22, 40], 2, INK.white); }
    if (tier.name === 'Diamond') { c.globalAlpha = 0.95; line(c, [...o[1], ...n[3], ...o[2], ...n[2], ...o[3]], 2.5, INK.white); line(c, [...o[5], ...n[1], ...o[4], ...n[2]], 2.5, tier.hi); }
    c.globalAlpha = 1; c.fillStyle = halftone(c, INK.ink, 0.13, 8);
    c.beginPath(); pp(o[1], o[2], o[3], o[4], o[5], [o[4][0], o[4][1] - 15], [o[2][0], o[2][1] - 15])(c); c.fill();
    if (level >= 44) { const g = ((t * 0.35) % 1) * 460 - 230; c.globalAlpha = 0.6; shape(c, INK.white, (c) => poly(c, [g, -90, g + 16, -90, g - 34, 110, g - 50, 110]), 0); }
  });
  c.globalAlpha = 1; shape(c, null, path, LW + 0.5);
  line(c, [o[3][0], o[3][1], o[3][0], o[3][1] - 11 - level * 0.08], 3.5); // chin cleft
  if (level >= 64) { const s = 9 + Math.sin(t * 4) * 4, p = o[level >= 84 ? 5 : 1]; shape(c, INK.white, (c) => burst(c, p[0], p[1], s * 2, s * 0.5, 4, 0), 3); }
}

/* ───────────── aura ───────────── */
export function drawAura(c: Ctx, level: number, t: number, cols: [string, string] = [INK.gold, INK.red]) {
  const k = clamp(level / 100, 0, 1.2); if (k < 0.04) return;
  const n = 12, R = 150 + k * 260;
  c.save(); c.rotate(t * 0.18);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, w = (Math.PI / n) * (0.35 + 0.3 * k), r = R * (1 + 0.1 * Math.sin(t * 3 + i * 2.1));
    shape(c, i % 2 ? cols[0] : cols[1], (c) => { c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); c.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); c.closePath(); }, k > 0.3 ? 3 : 0);
  }
  c.restore();
  shape(c, cols[0], (c) => ellipse(c, 0, 0, 96 + k * 62), k > 0.3 ? 3 : 0);
  c.beginPath(); c.arc(0, 0, 96 + k * 62, 0, 7); c.fillStyle = halftone(c, cols[1], 0.28, 11); c.fill();
  if (k > 0.45) for (let i = 0; i < 6; i++) { const a = -t * 0.7 + (i / 6) * 6.283, r = 130 + k * 90, s = 8 + 5 * Math.sin(t * 5 + i * 1.7); shape(c, INK.white, (c) => burst(c, Math.cos(a) * r, Math.sin(a) * r * 0.92, s * 2, s * 0.5, 4), 2.5); }
  if (k > 0.8) for (let i = 0; i < 3; i++) { if (Math.sin(t * 9 + i * 2.4) < 0.2) continue; const a = i * 2.1 + Math.floor(t * 3) * 0.8, x = Math.cos(a) * 200, y = Math.sin(a) * 200; shape(c, INK.white, (c) => poly(c, [x, y - 50, x + 22, y - 6, x + 6, y - 4, x + 22, y + 46, x - 16, y + 4, x, y]), 3); }
}

/* ───────────── the whole fighter ───────────── */
export const BASE_LEG = 118;
/** visual leg length for a height level; compressive so two fighters fit on one stage */
export const legFor = (level: number) => BASE_LEG + clamp(level, 0, 130) * 2.4 + (clamp(level, 0, 130) / 100) ** 2 * 200;
export interface DrawOpts {
  pose: Pose; t: number; facing?: 1 | -1; leg: number; guns: number; jaw: number; aura: number; mood?: Mood;
  /** Ziad */ look?: Look; headId?: HeadId; /** rival art id */ rival?: string;
  wobble?: number; tilt?: number; shadow?: boolean; hideProp?: boolean;
  /** draw just the aura (so it can sit behind every fighter); cool = rival colours */ auraOnly?: boolean; cool?: boolean;
}
export const totalHeight = (leg: number) => 24 + leg + 168 + 6 + 196;

/** Draws with feet at (0,0). Returns nothing; use headAnchor() for effects. */
export function drawFighter(c: Ctx, o: DrawOpts) {
  const { pose: p, t } = o, f = o.facing ?? 1;
  const rv = o.rival ? ART.rival[o.rival] : undefined;
  const outfit = rv?.outfit ?? ART.outfit[o.look?.outfit ?? ''] ?? FALLBACK_OUTFIT;
  const skin = rv?.skin ?? INK.skin, skinDark = rv?.skinDark ?? INK.skinDark, glove = rv?.glove ?? INK.red;
  const spec: HeadSpec = rv?.spec ?? HEAD_SPECS[o.headId ?? o.look?.head ?? 'smile'];
  const breathe = Math.sin(t * 2.2) * 2;
  const leg = o.leg * p.squash, hipY = -(24 + leg), wob = (o.wobble ?? 0) + Math.max(0, leg - 160) * 0.03;
  const prop = o.look && !o.hideProp ? ART.prop[o.look.prop] : undefined;

  if (o.shadow !== false && !o.auraOnly) { c.save(); c.globalAlpha = 0.28; c.beginPath(); c.ellipse(0, 2, 96, 13, 0, 0, 7); c.fillStyle = INK.ink; c.fill(); c.restore(); }
  c.save(); c.scale(f, 1);
  const tilt = o.tilt ?? 0; const hipX = p.sway + Math.sin(tilt) * leg;
  if (o.aura > 0) { c.save(); c.translate(hipX, hipY - 232); drawAura(c, o.aura, t, o.cool ? [INK.sky, INK.blue] : undefined); c.restore(); if (o.auraOnly) { c.restore(); return; } } else if (o.auraOnly) { c.restore(); return; }
  if (prop?.at === 'side') { c.save(); c.translate(-138, 0); c.scale(f, 1); prop.draw(c, t); c.restore(); }

  // legs
  const feet = [-26 * p.spread - 4, 24 * p.spread + 2];
  const torsoLean = p.lean + tilt * 0.6;
  c.save(); c.translate(hipX, hipY); c.rotate(torsoLean); c.translate(0, -168 + breathe * 0.4); outfit.back?.(c, t); c.restore();
  [0, 1].forEach((i) => {
    const hx = hipX + (i ? 21 : -21); c.save(); c.translate(0, hipY);
    const pts = legPts(hx, feet[i], leg, t, wob * (i ? 1 : 0.85), i * 0.7).map(([x, y], j, a) => [x, y - 10 * (1 - j / a.length)] as Pt);
    strokePts(c, pts, 42, INK.ink); strokePts(c, pts, 34, outfit.pants.color);
    if (outfit.pants.shade) strokePts(c, pts, 9, outfit.pants.shade, i ? 11 : 11);
    if (outfit.pants.stripe) strokePts(c, pts, 5, outfit.pants.stripe, i ? -10 : 10);
    if (leg > 260) for (let y = 130; y < leg - 40; y += 120) { const q = pts[Math.round((y / leg) * (pts.length - 1))]; if (q) line(c, [q[0] - 15, q[1], q[0], q[1] + 6, q[0] + 15, q[1]], 3, INK.ink); }
    c.restore();
    c.save(); c.translate(feet[i], -24); outfit.shoe(c, t); c.restore();
  });

  // upper body
  c.save(); c.translate(hipX, hipY); c.rotate(torsoLean); c.translate(0, -168 + breathe * 0.4);
  const sL: Pt = [-54, 24], sR: Pt = [54, 24];
  const hL: Pt = [sL[0] + p.lx, sL[1] + p.ly], hR: Pt = [sR[0] + p.rx, sR[1] + p.ry];
  const drawArm = (s: Pt, h: Pt, b: number, side: number) => arm(c, s, h, b, o.guns, skin, skinDark, outfit.sleeve);
  const crossL = p.lx > 10, crossR = p.rx < -10;
  if (!crossL) { drawArm(sL, hL, p.lb, -1); drawGlove(c, hL[0], hL[1], glove, -1, 1.05); }
  if (!crossR) drawArm(sR, hR, p.rb, 1);
  // neck
  shape(c, skin, (c) => { c.moveTo(-21, 12); c.lineTo(-19, -34); c.lineTo(19, -34); c.lineTo(21, 12); c.closePath(); });
  clipped(c, (c) => poly(c, [-21, 12, -19, -34, 19, -34, 21, 12]), (c) => { c.fillStyle = skinDark; c.beginPath(); c.ellipse(0, -18, 34, 18, 0, 0, 7); c.fill(); });
  outfit.torso(c, t);
  if (o.look) ART.neck[o.look.neck]?.draw(c, t);
  rv?.extra?.(c, t);
  if (crossL) { drawArm(sL, hL, p.lb, -1); drawGlove(c, hL[0], hL[1], glove, 1, 1.05); }
  if (crossR) drawArm(sR, hR, p.rb, 1);

  // head
  c.save(); c.translate(p.hx, -6 + p.hy + breathe * 0.5); c.rotate(p.head - torsoLean * 0.55);
  if (o.look) ART.hat[o.look.hat]?.back?.(c, spec, t);
  if (rv) rv.head(c, o.mood ?? 'idle', t); else drawZiadHead(c, (o.headId ?? o.look?.head ?? 'smile'));
  if (o.jaw > 0) drawJaw(c, spec, o.jaw, t);
  if (o.look) { ART.eyewear[o.look.eyewear]?.draw(c, spec, t); ART.hat[o.look.hat]?.draw(c, spec, t); }
  c.restore();
  outfit.front?.(c, t);

  // front hand (+ prop)
  if (prop?.at === 'hand') { c.save(); c.translate(hR[0], hR[1]); c.scale(f, 1); prop.draw(c, t); c.restore(); }
  drawGlove(c, hR[0], hR[1], glove, crossR ? -1 : 1, 1.12);
  c.restore();
  c.restore();
}
export const FALLBACK_OUTFIT: OutfitArt = {
  torso(c) { shape(c, INK.paper, torsoPath); clipped(c, torsoPath, (c) => { c.fillStyle = halftone(c, INK.goldDark, 0.18, 9); c.fillRect(10, 0, 80, 200); }); },
  sleeve: { color: INK.paper, len: 0.42 }, pants: { color: '#4a4a52', shade: '#36363d' }, shoe: basicShoe(INK.ink),
};
/** Standard torso silhouette; reuse for garments. */
export function torsoPath(c: Ctx) {
  c.moveTo(-24, -2); c.quadraticCurveTo(-52, 2, -66, 16); c.lineTo(-58, 60); c.lineTo(-47, 150); c.lineTo(-50, 176);
  c.lineTo(50, 176); c.lineTo(47, 150); c.lineTo(58, 60); c.lineTo(66, 16); c.quadraticCurveTo(52, 2, 24, -2); c.quadraticCurveTo(0, 16, -24, -2); c.closePath();
}
export function basicShoe(color: string, sole: string = INK.white, tick?: string) {
  return (c: Ctx) => {
    shape(c, color, (c) => { c.moveTo(-18, -6); c.lineTo(16, -6); c.quadraticCurveTo(24, 6, 42, 9); c.quadraticCurveTo(50, 12, 48, 19); c.lineTo(-20, 19); c.closePath(); });
    shape(c, sole, (c) => c.roundRect(-22, 16, 72, 9, 4), 3);
    if (tick) line(c, [-6, 10, 6, 13, 26, 3], 3.5, tick);
  };
}
/** Head centre in fighter-local coords (feet at 0,0) for camera work and effects. */
export function headAnchor(leg: number, pose: Pose = POSES.idle): { x: number; y: number } { return { x: pose.hx + pose.lean * 168 + pose.sway, y: -(24 + leg * pose.squash + 168 + 6 + 95) + pose.hy }; }
