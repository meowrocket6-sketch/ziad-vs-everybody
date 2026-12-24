import { INK, burst, clamp, ellipse, halftone, lerp, line, shape, type Ctx } from './ink.ts';
import { Post, type Fx } from './post.ts';
import { ART, BASE_LEG, PoseSpring, drawFighter, headAnchor, legFor, totalHeight, type PoseName } from './rig.ts';
import type { HeadId, Look, Mood, Stats } from './types.ts';
import { BACKDROPS } from '../art/index.ts';
import { glitchBlock } from '../art/extras.ts';

const INDOOR = new Set(['studio', 'throne', 'ring']);
const mixHex = (a: string, b: string, t: number) => { const n = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16); return `rgb(${[1, 3, 5].map((i) => Math.round(lerp(n(a, i), n(b, i), t))).join()})`; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONT = { big: '"League Gothic", Impact, sans-serif', fat: '"Bowlby One", Impact, sans-serif' };

/** head room above the standard 196-unit head */
const EXTRA: Record<string, number> = { slim: 125, marmoreo: 75, algorithm: 40, catfish: 30, cologne: 30 };
/** One fighter on stage with springy, animated stat visuals. */
export class Actor {
  x = 0; y = 0; pose = new PoseSpring(); facing: 1 | -1 = 1; mood: Mood = 'idle'; visible = true; scale = 1; alpha = 1;
  look?: Look; head?: HeadId; rival?: string;
  leg = BASE_LEG; legT = BASE_LEG; legV = 0; jaw = 0; guns = 0; aura = 0; tJaw = 0; tGuns = 0; tAura = 0; auraBoost = 0;
  /** 0..1: how badly the edits show. Pixel blocks appear on the body, never the face. */ glitch = 0;
  tilt = 0; wobble = 0; shake = 0; hideProp = false; spinT = 0;
  setLook(l: Look, snap = false) { this.look = l; this.head = l.head; this.rival = undefined; this.legT = legFor(l.height); this.tJaw = l.jaw; this.tGuns = l.guns; this.tAura = l.aura; if (snap) this.snap(); }
  setRival(id: string, s: Stats) { this.rival = id; this.look = undefined; this.facing = -1; this.legT = legFor(s.height); this.tGuns = s.guns; this.tJaw = 0; this.tAura = s.aura > 55 ? s.aura * 0.6 : 0; this.snap(); }
  snap() { this.leg = this.legT; this.legV = 0; this.jaw = this.tJaw; this.guns = this.tGuns; this.aura = this.tAura; }
  step(dt: number) {
    this.pose.step(dt); const h = Math.min(dt, 0.033);
    this.legV += ((this.legT - this.leg) * 90 - this.legV * 11) * h; this.leg += this.legV * h;
    const k = 1 - Math.exp(-dt * 7); this.jaw += (this.tJaw - this.jaw) * k; this.guns += (this.tGuns - this.guns) * k; this.aura += (this.tAura + this.auraBoost - this.aura) * k;
    this.shake *= Math.exp(-dt * 7);
  }
  headPos() { const a = headAnchor(this.leg, this.pose.v); return { x: this.x + (a.x + Math.sin(this.tilt) * this.leg) * this.facing * this.scale, y: this.y + a.y * this.scale }; }
  /** standing height at the target leg length, hats and tall heads included */
  get tall() { return totalHeight(this.legT) + (this.rival ? EXTRA[this.rival] ?? 0 : this.look?.hat === 'tophat' ? 95 : this.look?.hat ? 40 : 0); }
  draw(c: Ctx, t: number, auraOnly = false) {
    if (!this.visible || (auraOnly && this.aura < 1)) return;
    c.save(); c.translate(this.x + (this.shake ? Math.sin(t * 90) * this.shake : 0), this.y); c.scale(this.scale, this.scale); c.globalAlpha = this.alpha;
    drawFighter(c, { pose: this.pose.v, t, facing: this.facing, leg: this.leg, guns: this.guns, jaw: this.jaw, aura: auraOnly ? this.aura : 0, auraOnly, cool: this.facing < 0, mood: this.mood, look: this.look, headId: this.head, rival: this.rival, tilt: this.tilt, wobble: this.wobble, hideProp: this.hideProp });
    if (this.glitch > 0.2 && !auraOnly) { const a = headAnchor(this.leg, this.pose.v), n = Math.min(7, Math.floor((this.glitch - 0.1) * 9)), L = this.leg, at = [[54, a.y + 176], [-16, -L * 0.42], [-58, a.y + 212], [22, -L * 0.7], [10, a.y + 148], [-20, -L * 0.14], [40, a.y + 246]]; for (let i = 0; i < n; i++) if ((t * 1.7 + i * 0.37) % 1 < 0.45 + this.glitch * 0.5) glitchBlock(c, (a.x * (i % 2 ? 0 : 1) + at[i][0]) * this.facing, at[i][1], t, i, 10 + (i % 3) * 2); }
    c.restore();
  }
}

interface Part { x: number; y: number; vx: number; vy: number; g: number; r: number; vr: number; s: number; life: number; max: number; col: string; kind: 'paper' | 'chip' | 'star' | 'dust' | 'heart' | 'spark'; drag: number }
interface Word { text: string; x: number; y: number; t: number; dur: number; size: number; col: string; rot: number; style: 'burst' | 'plain' | 'stamp'; sub?: string; screen?: boolean }

export class Stage {
  private scene = document.createElement('canvas'); private c: Ctx; private post: Post;
  w = 0; h = 0; dpr = 1; t = 0; quality = 1; paused = false;
  cam = { x: 0, y: -260, z: 1 }; private camT = { x: 0, y: -260, z: 1 }; camK = 5; private trauma = 0;
  safe = { l: 0, t: 0, r: 0, b: 0 }; private safeT = { l: 0, t: 0, r: 0, b: 0 };
  ziad = new Actor(); rival = new Actor(); extras: Actor[] = [];
  backdrop = 'studio'; private raster = new Map<string, { far: HTMLCanvasElement; near: HTMLCanvasElement }>(); private prev: string | null = null; private wipe = 1;
  timeScale = 1; private stopT = 0; parts: Part[] = []; words: Word[] = []; lines = 0; linesCol: string = INK.ink;
  fx: Fx = { misreg: 0.7, duo: 0, flash: 0, vig: 0.42, zoom: 0, focus: [0.5, 0.5], shocks: [], inkA: [0.09, 0.07, 0.055], inkB: [0.89, 0.23, 0.15] };
  private kick = 0;
  /** per-frame hooks: `update` before drawing, `over` draws in world space after actors, `hud` in CSS px space */
  update: ((dt: number, t: number) => void) | null = null; over: ((c: Ctx, t: number) => void) | null = null; under: ((c: Ctx, t: number) => void) | null = null; hud: ((c: Ctx, t: number) => void) | null = null;
  private slow = 0; private frames = 0; private acc = 0;

  constructor(public cv: HTMLCanvasElement) {
    this.c = this.scene.getContext('2d', { alpha: false })!; this.post = new Post(cv);
    this.rival.facing = -1; this.rival.visible = false;
    addEventListener('resize', () => this.resize()); this.resize();
    let last = performance.now();
    const tick = (now: number) => { requestAnimationFrame(tick); const raw = Math.min(0.1, (now - last) / 1000); last = now; if (document.hidden || this.paused) return; this.frame(raw); };
    requestAnimationFrame(tick);
  }
  resize() {
    this.w = innerWidth; this.h = innerHeight; const cap = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / Math.max(1, this.w * this.h)));
    this.dpr = Math.max(0.6, cap * this.quality); for (const k of [this.cv, this.scene]) { k.width = Math.round(this.w * this.dpr); k.height = Math.round(this.h * this.dpr); }
  }
  setSafe(s: Partial<{ l: number; t: number; r: number; b: number }>, snap = false) { this.safeT = { l: 0, t: 0, r: 0, b: 0, ...s }; if (snap) this.safe = { ...this.safeT }; }
  setBackdrop(id: string) { if (id === this.backdrop || !BACKDROPS[id]) return; const first = this.t < 0.5; this.prev = first ? null : this.backdrop; this.backdrop = id; this.wipe = first ? 1 : 0; this.bake(id); }

  /* camera: frame a world rect inside the safe area */
  frameRect(x0: number, y0: number, x1: number, y1: number, snap = false, k = 5) {
    const W = Math.max(80, this.w - this.safeT.l - this.safeT.r), H = Math.max(80, this.h - this.safeT.t - this.safeT.b);
    const z = Math.min(W / (x1 - x0), H / (y1 - y0)); this.camT = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z }; this.camK = k; if (snap) { this.cam = { ...this.camT }; this.safe = { ...this.safeT }; }
  }
  frameActor(a: Actor, pad = 60, wide = 330, snap = false) { const H = a.tall; const g = 1 + a.tGuns / 260; this.frameRect(a.x - (wide / 2) * g, -H - pad, a.x + (wide / 2) * g, 46, snap); }
  frameBust(a: Actor, snap = false) { const H = totalHeight(a.legT); this.frameRect(a.x - 210, -H - 60, a.x + 210, -H + 380, snap); }
  frameDuel(snap = false, k = 4) { const a = this.ziad, b = this.rival, H = Math.max(a.tall, b.tall); this.frameRect(a.x - 170, -H - 40, b.x + 170, 60, snap, k); }
  frameHead(a: Actor, size = 340, k = 7) { const p = a.headPos(); this.frameRect(p.x - size / 2, p.y - size / 2, p.x + size / 2, p.y + size / 2, false, k); }
  toScreen(x: number, y: number) { const ox = (this.safe.l + this.w - this.safe.r) / 2, oy = (this.safe.t + this.h - this.safe.b) / 2; return { x: ox + (x - this.cam.x) * this.cam.z, y: oy + (y - this.cam.y) * this.cam.z }; }

  /* juice */
  shake(v: number) { if (!reduced()) this.trauma = Math.min(1, this.trauma + v); }
  hitstop(ms: number) { this.stopT = Math.max(this.stopT, ms / 1000); }
  flash(v = 0.8) { this.fx.flash = reduced() ? Math.min(v, 0.25) : v; }
  punch(v = 1) { if (!reduced()) this.kick = Math.max(this.kick, v); }
  shock(x: number, y: number, s = 1) { if (reduced()) return; const p = this.toScreen(x, y); this.fx.shocks.push({ x: p.x, y: p.y, r: 10, s }); if (this.fx.shocks.length > 3) this.fx.shocks.shift(); }
  word(text: string, x: number, y: number, o: Partial<Word> = {}) { this.words.push({ text, x, y, t: 0, dur: 0.95, size: 74, col: INK.gold, rot: (Math.random() - 0.5) * 0.24, style: 'burst', ...o }); if (this.words.length > 14) this.words.shift(); }
  emit(kind: Part['kind'], x: number, y: number, n: number, o: { speed?: number; up?: number; cols?: string[]; size?: number; g?: number; life?: number; spread?: number } = {}) {
    const cols = o.cols ?? [INK.red, INK.gold, INK.blue, INK.white]; if (this.parts.length > 340) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (o.speed ?? 420) * (0.35 + Math.random() * 0.65), sp = o.spread ?? 0; this.parts.push({ x: x + (Math.random() - 0.5) * sp, y: y + (Math.random() - 0.5) * sp * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 200), g: o.g ?? 900, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, s: (o.size ?? 13) * (0.6 + Math.random() * 0.8), life: 0, max: (o.life ?? 1.2) * (0.7 + Math.random() * 0.6), col: cols[(Math.random() * cols.length) | 0], kind, drag: kind === 'paper' ? 2.2 : 0.6 }); }
  }
  confetti(n = 120) { const x = this.cam.x, w = this.w / this.cam.z, y = this.cam.y - this.h / this.cam.z / 2 - 40; this.emit('paper', x, y, n, { speed: 260, up: -120, g: 340, life: 3.4, spread: w * 1.1, size: 15 }); }

  private bake(id: string) {
    let r = this.raster.get(id); if (r) { this.raster.delete(id); this.raster.set(id, r); return r; }
    const B = BACKDROPS[id], S = Math.min(1, 1.35 * Math.max(0.6, Math.min(1, this.dpr * 0.75))), mk = (f: (c: Ctx) => void) => { const k = document.createElement('canvas'); k.width = 2600 * S; k.height = 1920 * S; const g = k.getContext('2d')!; g.scale(S, S); g.translate(1300, 1500); f(g); return k; };
    r = { far: mk((c) => B.far(c)), near: mk((c) => B.near(c)) }; this.raster.set(id, r);
    while (this.raster.size > 3) { const k = this.raster.keys().next().value!; const o = this.raster.get(k)!; o.far.width = o.near.width = 0; this.raster.delete(k); }
    return r;
  }
  private drawBackdrop(c: Ctx, id: string) {
    const B = BACKDROPS[id]; if (!B) { c.fillStyle = INK.paperDark; c.fillRect(-9000, -9000, 18000, 18000); return; }
    const r = this.bake(id), px = this.cam.x * 0.22; const vh = this.h / this.cam.z, vw = this.w / this.cam.z, X = this.cam.x - vw, Y = this.cam.y - vh;
    c.fillStyle = B.skyTop; c.fillRect(X, Y, vw * 2, vh * 2); c.fillStyle = B.ground; c.fillRect(X, 400, vw * 2, vh * 2 + 2000);
    // wide views: continue the set with mirrored sheets either side
    const half = vw / 2 + 60, tile = (im: HTMLCanvasElement, off: number) => { for (let i = -3; i <= 3; i++) { const cx = off + i * 2600; if (Math.abs(cx - this.cam.x) > half + 1300) continue; if (i & 1) { c.save(); c.translate(cx, 0); c.scale(-1, 1); c.drawImage(im, -1301, -1500, 2602, 1920); c.restore(); } else c.drawImage(im, cx - 1301, -1500, 2602, 1920); if (off === 0) c.drawImage(im, 0, im.height - 26, im.width, 24, cx - 1301, 417, 2602, 1500); } };
    tile(r.far, px); tile(r.near, 0); B.live?.(c, this.t);
    if (this.cam.y - vh / 2 < -1450) this.altitude(c, 1);
  }
  /** things you meet on the way up */
  private altitude(c: Ctx, need: number) {
    const t = this.t, top = this.cam.y - this.h / this.cam.z, bot = this.cam.y + this.h / this.cam.z, k = clamp((-this.cam.y - 2600) / 3200);
    if (k > 0) { c.save(); c.globalAlpha = k; c.fillStyle = INK.blueDark; c.fillRect(this.cam.x - 6000, top - 400, 12000, bot - top + 800); c.restore(); }
    if (INDOOR.has(this.backdrop)) { // straight through the roof
      const y = -1440 * need, X = 1300 * need; c.fillStyle = k > 0.02 ? mixHex(INK.sky, INK.blueDark, k) : INK.sky; c.beginPath(); c.moveTo(-9000, top - 500); c.lineTo(9000, top - 500); c.lineTo(9000, y); c.lineTo(X, y);
      for (let i = 0; i <= 26; i++) { const x = X - (i / 26) * X * 2, near = Math.abs(x) < 260 * need; c.lineTo(x, y + (near ? (i % 2 ? 120 : 30) : i % 2 ? 6 : 0)); } c.lineTo(-9000, y); c.closePath(); c.fill(); c.lineWidth = 7; c.strokeStyle = INK.ink; c.stroke();
    }
    c.save(); const cloud = (x: number, y: number, s: number) => { if (y < top - 200 || y > bot + 200) return; shape(c, INK.white, (c) => { ellipse(c, x, y, 90 * s, 34 * s); }, 0); shape(c, INK.white, (c) => { ellipse(c, x - 40 * s, y - 18 * s, 46 * s, 34 * s); }, 0); shape(c, INK.white, (c) => ellipse(c, x + 26 * s, y - 30 * s, 56 * s, 44 * s), 0); };
    for (let i = 0; i < 26; i++) cloud(((i * 397) % 1500) - 750 + Math.sin(t * 0.2 + i) * 30, -1650 * need - i * 105 - ((i * 57) % 60), 0.7 + ((i * 7) % 5) * 0.22);
    for (let i = 0; i < 5; i++) { const y = -1900 - i * 160, x = ((t * 70 + i * 331) % 1800) - 900, f = Math.sin(t * 9 + i) * 10; if (y > top && y < bot) line(c, [x - 22, y - f, x, y, x + 22, y - f], 5); }
    { const y = -3300, x = ((t * 160) % 2600) - 1300; if (y > top - 100 && y < bot + 100) { shape(c, INK.white, (c) => c.roundRect(x - 90, y - 16, 170, 32, 16)); shape(c, INK.red, (c) => { c.moveTo(x - 84, y - 10); c.lineTo(x - 108, y - 52); c.lineTo(x - 78, y - 52); c.lineTo(x - 48, y - 14); c.closePath(); }); shape(c, INK.steel, (c) => { c.moveTo(x - 10, y + 4); c.lineTo(x - 50, y + 48); c.lineTo(x - 22, y + 48); c.lineTo(x + 36, y + 6); c.closePath(); }); } }
    if (k > 0.2) for (let i = 0; i < 40; i++) { const y = -4300 - ((i * 331) % 3800), x = ((i * 617) % 1700) - 850; if (y > top && y < bot) shape(c, INK.white, (c) => burst(c, x, y, 7 + (i % 3) * 5, 2.5, 4), 0); }
    { const y = -6700; if (y > top - 500) { shape(c, INK.paper, (c) => ellipse(c, 330, y, 230), 5); for (const [a, b, r] of [[260, y - 70, 46], [410, y + 30, 60], [270, y + 90, 30], [380, y - 120, 24]]) shape(c, INK.paperDark, (c) => ellipse(c, a, b, r), 3); } }
    c.restore();
  }

  private frame(raw: number) {
    // adaptive resolution: step down only when really struggling (30 fps low-power mode is fine)
    this.acc += raw; if (++this.frames >= 90) { const fps = this.frames / this.acc; this.frames = 0; this.acc = 0; this.slow = fps < 25 ? this.slow + 1 : 0; if (this.slow >= 2 && this.quality > 0.7) { this.slow = 0; this.quality -= 0.15; this.resize(); } }
    if (this.stopT > 0) this.stopT -= raw; const dt = this.stopT > 0 ? raw * 0.04 : raw * this.timeScale; this.t += dt;
    this.update?.(dt, this.t);
    this.ziad.step(dt); this.rival.step(dt); for (const e of this.extras) e.step(dt);
    const k = 1 - Math.exp(-raw * this.camK); for (const a of ['x', 'y'] as const) this.cam[a] += (this.camT[a] - this.cam[a]) * k; this.cam.z *= Math.pow(this.camT.z / this.cam.z, k);
    const ks = 1 - Math.exp(-raw * 9); for (const a of ['l', 't', 'r', 'b'] as const) this.safe[a] += (this.safeT[a] - this.safe[a]) * ks;
    this.trauma = Math.max(0, this.trauma - raw * 1.7); this.fx.flash = Math.max(0, this.fx.flash - raw * 3.4); this.kick = Math.max(0, this.kick - raw * 2.6);
    this.fx.misreg = 0.7 + this.kick * 4.2; this.wipe = Math.min(1, this.wipe + raw * 2.2);
    for (const s of this.fx.shocks) { s.r += raw * 1300; s.s *= Math.exp(-raw * 4.2); } this.fx.shocks = this.fx.shocks.filter((s) => s.s > 0.02);
    for (const p of this.parts) { p.life += dt; p.vy += p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt + (p.kind === 'paper' ? Math.sin(p.life * 5 + p.r) * 40 * dt : 0); p.y += p.vy * dt; p.r += p.vr * dt; } this.parts = this.parts.filter((p) => p.life < p.max);
    for (const w of this.words) w.t += raw * (this.stopT > 0 ? 0.3 : 1); this.words = this.words.filter((w) => w.t < w.dur);
    this.draw();
  }
  private draw() {
    const c = this.c, D = this.dpr, tr = this.trauma * this.trauma, t = this.t;
    c.setTransform(D, 0, 0, D, 0, 0); const o = this.toScreen(0, 0);
    const world = () => { c.setTransform(D, 0, 0, D, 0, 0); c.translate(o.x + Math.sin(t * 71) * 20 * tr, o.y + Math.cos(t * 83) * 20 * tr); c.rotate(Math.sin(t * 57) * 0.02 * tr); c.scale(this.cam.z, this.cam.z); };
    world();
    if (this.wipe < 1 && this.prev) { this.drawBackdrop(c, this.prev); c.save(); c.setTransform(D, 0, 0, D, 0, 0); const e = this.wipe * this.wipe * (3 - 2 * this.wipe); c.beginPath(); const X = lerp(-0.25, 1.1, e) * this.w; c.moveTo(-10, -10); c.lineTo(X + this.w * 0.15, -10); for (let i = 0; i <= 14; i++) c.lineTo(X + this.w * 0.15 * (1 - i / 14) + (i % 2 ? 9 : -7), (this.h * i) / 14); c.lineTo(-10, this.h + 10); c.closePath(); c.clip(); world(); this.drawBackdrop(c, this.backdrop); c.restore(); world(); } else this.drawBackdrop(c, this.backdrop);
    if (this.lines > 0.01) this.speedLines(c);
    this.under?.(c, t); this.rival.draw(c, t, true); this.ziad.draw(c, t, true); for (const e of this.extras) if (Math.abs((e.x - this.cam.x) * this.cam.z) < this.w / 2 + 130 * e.scale * this.cam.z) e.draw(c, t); this.rival.draw(c, t); this.ziad.draw(c, t);
    for (const p of this.parts) this.part(c, p);
    this.over?.(c, t);
    for (const w of this.words) this.wordDraw(c, w);
    c.setTransform(D, 0, 0, D, 0, 0); this.hud?.(c, t);
    if (this.post.ok) this.post.render(this.scene, D, t, this.fx);
    else if (this.fx.flash > 0) { c.globalAlpha = this.fx.flash; c.fillStyle = INK.white; c.fillRect(0, 0, this.w, this.h); c.globalAlpha = 1; }
    // no WebGL (or context lost): show the 2D canvas itself
    if (this.post.ok === this.scene.isConnected) { if (this.post.ok) this.scene.remove(); else { this.scene.className = 'stage2d'; this.scene.setAttribute('aria-hidden', 'true'); this.cv.after(this.scene); } }
  }
  private speedLines(c: Ctx) {
    c.save(); const R = (this.w + this.h) / this.cam.z, x = this.cam.x, y = this.cam.y, j = Math.floor(this.t * 14); c.globalAlpha = Math.min(1, this.lines); c.fillStyle = this.linesCol; c.beginPath();
    for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + ((i * 13 + j * 7) % 10) * 0.012, w = 0.012 + ((i * 7 + j * 3) % 9) * 0.004, r0 = R * (0.3 + ((i * 11 + j * 5) % 12) * 0.016) * (1.25 - this.lines * 0.35); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a - w) * R * 1.3, y + Math.sin(a - w) * R * 1.3); c.lineTo(x + Math.cos(a + w) * R * 1.3, y + Math.sin(a + w) * R * 1.3); c.closePath(); }
    c.fill(); c.restore();
  }
  private part(c: Ctx, p: Part) {
    const a = clamp((p.max - p.life) * 4); c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = a; const s = p.s;
    if (p.kind === 'paper') { c.scale(1, Math.cos(p.life * 9 + p.r)); c.fillStyle = p.col; c.fillRect(-s / 2, -s / 3, s, s * 0.66); }
    else if (p.kind === 'chip') shape(c, p.col, (c) => { c.moveTo(-s / 2, -s / 3); c.lineTo(s / 2, -s / 2); c.lineTo(s / 3, s / 2); c.lineTo(-s / 3, s / 3); c.closePath(); }, 2.5);
    else if (p.kind === 'star' || p.kind === 'spark') shape(c, p.col, (c) => burst(c, 0, 0, s, s * 0.35, p.kind === 'star' ? 5 : 4), p.kind === 'star' ? 2.5 : 0);
    else if (p.kind === 'heart') { c.rotate(-p.r + Math.sin(p.life * 4) * 0.2); shape(c, p.col, (c) => { c.moveTo(0, s * 0.8); c.bezierCurveTo(-s * 1.3, -s * 0.2, -s * 0.6, -s, 0, -s * 0.3); c.bezierCurveTo(s * 0.6, -s, s * 1.3, -s * 0.2, 0, s * 0.8); c.closePath(); }, 2.5); }
    else { c.fillStyle = p.col; c.beginPath(); c.arc(0, 0, s * (0.5 + p.life), 0, 7); c.fill(); }
    c.restore();
  }
  private wordDraw(c: Ctx, w: Word) {
    const p = w.t / w.dur, inn = clamp(w.t / 0.13), s = (w.style === 'stamp' ? lerp(2.6, 1, inn) : lerp(0.3, 1, inn) * (1 + 0.16 * Math.max(0, 1 - Math.abs(w.t - 0.13) / 0.09))), out = clamp((1 - p) * 5);
    c.font = `${w.size}px ${w.style === 'stamp' ? FONT.big : FONT.fat}`; const m = c.measureText(w.text).width;
    const half = m / 2 + w.size * (w.style === 'burst' ? 0.95 : 0.3), z = this.cam.z, fitK = Math.min(1, (this.w - 16) / (half * 2 * z)), sp = this.toScreen(w.x, w.y - (w.style === 'plain' ? p * 46 : 0)), hx = half * z * fitK, hy = w.size * 0.8 * z * fitK;
    const L = Math.min(this.safe.l, this.w * 0.5), Rr = Math.min(this.safe.r, this.w * 0.5), cx = clamp(sp.x, Math.min(L + hx + 6, (L + this.w - Rr) / 2), Math.max(this.w - Rr - hx - 6, (L + this.w - Rr) / 2)), cy = clamp(sp.y, this.safe.t + hy, this.h - 20 - hy);
    c.save(); c.translate(w.x + (cx - sp.x) / z, w.y - (w.style === 'plain' ? p * 46 : 0) + (cy - sp.y) / z); c.scale(fitK, fitK); c.rotate(w.rot); c.scale(s, s); c.globalAlpha = Math.min(inn * 2, out); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (w.style === 'burst') { c.save(); c.scale(1, clamp((w.size * 2.1) / (m + w.size), 0.34, 1)); shape(c, w.col, (c) => burst(c, 0, 0, m * 0.5 + w.size * 0.95, m * 0.5 + w.size * 0.42, 13, 0.1), 5); c.beginPath(); burst(c, 0, 0, m * 0.5 + w.size * 0.95, m * 0.5 + w.size * 0.42, 13, 0.1); c.fillStyle = halftone(c, INK.red, 0.14, 12); c.fill(); c.restore(); c.lineWidth = w.size * 0.16; c.strokeStyle = INK.ink; c.strokeText(w.text, 0, 0); c.fillStyle = INK.white; c.fillText(w.text, 0, 0); }
    else if (w.style === 'stamp') { const H = w.size * 1.02; c.lineWidth = w.size * 0.07; c.strokeStyle = w.col; c.fillStyle = INK.paper; c.beginPath(); c.roundRect(-m / 2 - w.size * 0.26, -H * 0.58, m + w.size * 0.52, H * 1.1, 6); c.fill(); c.stroke(); c.fillStyle = w.col; c.fillText(w.text, 0, w.size * 0.03); }
    else { c.lineWidth = w.size * 0.18; c.strokeStyle = INK.ink; c.strokeText(w.text, 0, 0); c.fillStyle = w.col; c.fillText(w.text, 0, 0); }
    c.restore();
  }
}
export { ART };
