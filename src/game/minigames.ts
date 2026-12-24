/** The booth's hands-on tools. Each resolves to a 0..1 score and leaves a reason in `last.note`. */
import { INK, burst, clamp, ellipse, halftone, lerp, line, poly, shape, type Ctx } from '../core/ink.ts';
import { jawOutline, legFor, totalHeight } from '../core/rig.ts';
import type { Stage } from '../core/stage.ts';
import type { Stat } from '../core/types.ts';
import { HEAD_SPECS } from '../art/heads.ts';
import { audio } from '../audio/audio.ts';
import { Pad, wait } from '../ui/dom.ts';
import { feet, heightCm } from './data.ts';
import { glitchBlock } from '../art/extras.ts';

/** why the last edit came out the way it did, in words */
export const last = { note: '' };

export interface ToolInfo { stat: Stat; name: string; short: string; how: string; keys: string }
export const TOOLS: ToolInfo[] = [
  { stat: 'height', name: 'The Leg Jack', short: 'Height', how: 'Hold to lift. When you reach the green, let go as the bubble crosses the middle.', keys: 'Hold space' },
  { stat: 'jaw', name: 'The Chisel', short: 'Jaw', how: 'Four strikes. Tap when the chisel reaches the red mark.', keys: 'Space' },
  { stat: 'guns', name: 'The Arm Pump', short: 'Guns', how: 'Keep tapping. Hold the needle in the green. Don’t pop him.', keys: 'Tap space' },
  { stat: 'aura', name: 'The Key Light', short: 'Aura', how: 'Drag the lamp round his head. Stay on the gold.', keys: '← →' },
];
const F = (px: number) => `${px}px "League Gothic", Impact, sans-serif`;
function label(c: Ctx, s: string, x: number, y: number, px: number, col: string = INK.white, w = 0.2) { c.font = F(px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = px * w; c.strokeStyle = INK.ink; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }

/** Until the first touch a tool can be backed out of for free. */
export const CANCELLED = -1; let cancel: (() => void) | null = null; let touched: (() => void) | null = null;
export const cancelTool = () => cancel?.(); export const onToolStart = (fn: (() => void) | null) => { touched = fn; };
function cancellable(pad: Pad, game: Promise<number>): Promise<number> {
  return new Promise((ok) => { const off = () => { cancel = null; removeEventListener('keydown', key); }, start = () => { off(); touched?.(); touched = null; }, key = (e: KeyboardEvent) => { if (e.code === 'Escape') cancel?.(); else if (['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) start(); }; cancel = () => { off(); ok(CANCELLED); }; pad.el.addEventListener('pointerdown', start, { once: true }); addEventListener('keydown', key); void game.then((v) => { off(); ok(v); }); });
}
export async function runTool(stage: Stage, stat: Stat, level: number, wide = 1): Promise<number> {
  const auto = (globalThis as { __zveAuto?: string }).__zveAuto; if (auto) { await wait(200); return auto === 'miss' ? 0.2 : auto === 'good' ? 0.75 : 1; }
  const pad = new Pad(); let score = 0;
  try { score = await cancellable(pad, ({ height: legJack, jaw: chisel, guns: pump, aura: keyLight } as Record<string, typeof legJack>)[stat](stage, pad, level, wide)); }
  finally { pad.dispose(); stage.update = null; stage.over = null; stage.hud = null; audio.hum('rise', null); stage.ziad.tilt = 0; stage.ziad.wobble = 0; stage.ziad.auraBoost = 0; stage.ziad.hideProp = false; }
  return score === CANCELLED ? score : clamp(score);
}

/** Scrub the give-away editing artefacts off him before the ref looks. Resolves 0..1. */
export async function runBlender(stage: Stage, wide = 1): Promise<number> {
  const auto = (globalThis as { __zveAuto?: string }).__zveAuto; if (auto) { await wait(200); return auto === 'miss' ? 0.2 : auto === 'good' ? 0.75 : 1; }
  const pad = new Pad(), z = stage.ziad, DUR = 6.5, H = totalHeight(z.legT); z.pose.set('idle'); z.glitch = 0; stage.frameRect(-200, -H - 40, 200, 60, false, 5); const hp = z.headPos(), torso = hp.y + 190;
  const spots = [[-62, hp.y - 20], [66, hp.y + 34], [-30, hp.y + 88], [78, torso - 40], [-84, torso + 10], [20, torso + 40], [-26, torso + 130], [34, Math.min(-60, torso + 190)], [-40, -34]].map(([x, y], i) => ({ x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 18, hp: 1, k: i % 3 })); let t0 = 0, started = false, lx = 0, ly = 0, was = false, sfx = 0;
  try {
    return await cancellable(pad, new Promise<number>((done) => {
      let over = false; const left = () => spots.filter((s) => s.hp > 0).length; const fin = async () => { over = true; const s = 1 - left() / spots.length; audio.hum('air', null); audio.play(s > 0.68 ? 'perfect' : 'good'); last.note = s === 1 ? 'Not a pixel out of place.' : `Missed ${left()} ${left() === 1 ? 'glitch' : 'glitches'}.`; stage.word(s === 1 ? 'SEAMLESS!' : s > 0.6 ? 'SMOOTH' : 'SMUDGY', z.x, hp.y + 200, { size: 52 }); await wait(620); done(s); };
      const zap = (s: (typeof spots)[0]) => { s.hp = 0; audio.play('spark', { pitch: 0.9 + (spots.length - left()) * 0.06 }); stage.emit('spark', s.x, s.y, 7, { speed: 220, cols: [INK.white, INK.gold, INK.sky], life: 0.5 }); };
      pad.onDown = () => { started = true; if (pad.key.has('Space') || pad.key.has('Enter')) { const s = spots.find((s) => s.hp > 0); if (s && (s.hp -= 0.5) <= 0) zap(s); } };
      stage.update = (dt) => {
        if (over) return; if (started) t0 += dt; const o = stage.toScreen(0, 0), x = (pad.x - o.x) / stage.cam.z, y = (pad.y - o.y) / stage.cam.z; const dragging = pad.down && !pad.key.has('Space');
        if (dragging) { const d = was ? Math.hypot(x - lx, y - ly) : 0; if ((sfx += d) > 90) { sfx = 0; audio.play('whoosh', { gain: 0.25, pitch: 1.5 }); } for (const s of spots) if (s.hp > 0 && Math.hypot(s.x - x, s.y - y) < 40 * wide) { s.hp -= d / 125; if (s.hp <= 0) zap(s); } } was = dragging; lx = x; ly = y; if (!left() || t0 >= DUR) void fin();
      };
      stage.over = (c, t) => { for (const s of spots) { if (s.hp <= 0) continue; glitchBlock(c, s.x, s.y, t, s.k, 15, 0.35 + s.hp * 0.65); } if (pad.down && !pad.key.has('Space')) shape(c, null, (c) => ellipse(c, lx, ly, 40 * wide), 5); };
      stage.hud = (c) => { const cx = (stage.safe.l + stage.w - stage.safe.r) / 2; label(c, started ? Math.max(0, DUR - t0).toFixed(1) : 'RUB OUT THE GLITCHES', cx, stage.h - stage.safe.b - 30, started ? 40 : 42, started ? INK.white : INK.gold); };
    }));
  } finally { pad.dispose(); stage.update = null; stage.over = null; stage.hud = null; }
}

function legJack(stage: Stage, pad: Pad, level: number, wide: number): Promise<number> {
  return new Promise((done) => {
    const z = stage.ziad, base = legFor(level), span = 1900 + level * 34; let ext = 0, ph = 0, state: 'ready' | 'hold' | 'end' = 'ready', creak = 0; z.hideProp = true; z.pose.set('idle'); const hat = z.tall - totalHeight(z.legT); stage.setSafe({ t: 168, b: 84 });
    const zone = () => clamp(0.46 * wide * (1 - ext * 0.2) / (1 + level / 260), 0.2, 0.6), bub = () => Math.sin(ph) * (0.35 + 0.65 * Math.min(1, ext * 1.6));
    const cam = (k = 9) => { const H = totalHeight(z.leg); stage.frameRect(-230, -H - hat - 40, 230, -H + 400, false, k); }; cam(6);
    const finish = async (topple: boolean) => {
      state = 'end'; audio.hum('rise', null); const b = Math.abs(bub()), q = topple ? 0 : b < zone() ? 1 : b < zone() * 1.9 ? 0.72 : 0.5; const s = topple ? 0.12 : clamp(ext / 0.88) * q; last.note = topple ? 'Too greedy. He went over.' : ext < 0.6 ? 'Let go too early. Hold until the green.' : q < 1 ? 'Right height, but off balance. Wait for the bubble.' : ext < 0.86 ? 'Balanced, but there was more leg in there.' : 'Perfectly level at the top.';
      const H = totalHeight(z.leg);
      if (topple) { stage.setSafe({ t: 60, b: 60 }); stage.frameRect(-H * 0.42, -H - 160, H * 0.42, 80, false, 9); audio.play('timber'); stage.shake(0.8); for (let i = 0; i < 26; i++) { z.tilt = Math.sin(i * 0.5) * 0.05 * i * 0.3; await wait(18); } } else { audio.play(q === 1 ? 'perfect' : 'good'); stage.punch(0.7); stage.word(q === 1 ? 'STEADY!' : 'WOBBLY', z.x, -H + 300, { size: 56 }); await wait(260); }
      stage.setSafe({ t: 60, b: 60 }); stage.frameRect(-H * 0.32, -H - 120, H * 0.32, 80, false, 6.5); await wait(900);
      z.tilt = 0; z.wobble = 0; z.legT = legFor(level); audio.play('whoosh'); stage.update = null; stage.emit('dust', 0, -10, 14, { speed: 260, up: 30, g: 0, cols: [INK.paperDark], size: 20, life: 0.7 }); await wait(260); done(s);
    };
    const reset = () => { state = 'ready'; ext = 0; ph = 0; z.tilt = 0; z.wobble = 0; z.legT = base; audio.hum('rise', null); };
    pad.onDown = () => { if (state === 'ready') { state = 'hold'; audio.play('creak'); } }; pad.onUp = () => { if (state !== 'hold') return; if (ext > 0.12) void finish(false); else reset(); }; pad.onCancel = () => { if (state === 'hold') reset(); }; // a stray tap or a lost window costs nothing
    stage.update = (dt) => {
      if (state !== 'hold') { if (state === 'ready') cam(6); return; }
      ext += dt * (0.2 + 0.2 * ext); ph += dt * (1.7 + ext * 1.7 + level / 110); const L = base + ext * span; z.leg = z.legT = L; z.legV = 0; z.wobble = 6 + ext * 26; z.tilt = (bub() * 0.09 * (0.3 + ext) * 500) / Math.max(500, L); audio.hum('rise', clamp(ext)); if ((creak += dt) > 0.75 - ext * 0.35) { creak = 0; audio.play('creak', { gain: 0.5, pitch: 1 + ext * 0.4 }); }
      stage.punch(ext > 0.95 ? 0.35 : 0); cam(11); if (ext > 1.14) void finish(true);
    };
    stage.hud = (c) => {
      if (state === 'end') return;
      const { l, r } = stage.safe, t = 34, cx = (l + stage.w - r) / 2, y = t + 48, W = Math.min(300, stage.w - l - r - 60), u = bub(), zn = zone();
      // spirit level
      shape(c, INK.gold, (c) => c.roundRect(cx - W / 2 - 14, y - 24, W + 28, 48, 10), 4); shape(c, '#cfe8a0', (c) => c.roundRect(cx - W / 2, y - 14, W, 28, 14), 3);
      shape(c, '#7fc46a', (c) => c.rect(cx - (W / 2) * zn, y - 13, W * zn, 26), 0); line(c, [cx - (W / 2) * zn, y - 14, cx - (W / 2) * zn, y + 14], 3); line(c, [cx + (W / 2) * zn, y - 14, cx + (W / 2) * zn, y + 14], 3);
      shape(c, INK.white, (c) => ellipse(c, cx + u * (W / 2 - 15), y, 15, 10), 3);
      // extension bar
      const bx = Math.max(l + 22, cx - 250), by = t + 110, bh = stage.h - stage.safe.b - by - 60; if (bh > 80) { shape(c, INK.paper, (c) => c.roundRect(bx - 9, by, 18, bh, 9), 3); const g0 = 0.86, k = (v: number) => by + bh * (1 - clamp(v / 1.14)); shape(c, INK.green, (c) => c.rect(bx - 8, k(1.03), 16, k(g0) - k(1.03)), 0); shape(c, INK.red, (c) => c.rect(bx - 8, by + 3, 16, k(1.03) - by - 3), 0); shape(c, INK.ink, (c) => poly(c, [bx + 10, k(ext), bx + 28, k(ext) - 10, bx + 28, k(ext) + 10]), 0); }
      label(c, feet(heightCm(level) * (1 + ext * (3 + level / 14))), cx, y + 58, 48, ext > 1.02 ? INK.red : INK.white);
      if (state === 'ready') label(c, 'HOLD', cx, stage.h - stage.safe.b - 44, 54, INK.gold); else if (state === 'hold' && ext > 0.86) { const go = Math.abs(u) < zn; label(c, go ? 'LET GO!' : 'STEADY…', cx, stage.h - stage.safe.b - 44, go ? 66 : 46, go ? INK.gold : INK.white); }
    };
  });
}

function chisel(stage: Stage, pad: Pad, level: number, wide: number): Promise<number> {
  return new Promise((done) => {
    const z = stage.ziad; z.pose.set('idle'); z.tJaw = Math.max(level, 11); stage.frameHead(z, 330, 5); let u = 0, dir = 1, n = 0, total = 0, target = 0.5, sw = 0, busy = false; const N = 4, tol = 0.085 * wide; const start = z.tJaw;
    const speed = () => 0.62 + n * 0.17 + level / 260; const nt = () => { let v; do v = 0.1 + Math.random() * 0.8; while (Math.abs(v - target) < 0.24); target = v; }; nt();
    const at = (v: number) => { const { outer: o } = jawOutline(HEAD_SPECS[z.head ?? 'smile'], z.jaw), p = o.slice(1, 6), f = clamp(v) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), k = f - i, a = z.pose.v; const x = lerp(p[i][0], p[i + 1][0], k), y = lerp(p[i][1], p[i + 1][1], k); const top = z.headPos(); return { x: top.x + x, y: top.y + 95 + y + a.hy * 0 }; };
    pad.onDown = async () => {
      if (busy) return; busy = true; sw = 1; const d = Math.abs(u - target), s = d < tol * 0.42 ? 1 : d < tol ? 0.75 : d < tol * 2 ? 0.32 : 0; total += s; const p = at(u);
      audio.play(s > 0.5 ? 'chisel' : 'clunk', { pitch: 1 + n * 0.06 }); stage.hitstop(s === 1 ? 90 : 45); stage.shake(0.18 + s * 0.3); stage.punch(s * 0.8); if (s > 0.5) stage.shock(p.x, p.y, 0.5 * s);
      stage.emit('chip', p.x, p.y, 5 + Math.round(s * 14), { speed: 340, cols: [INK.paper, INK.paperDark, INK.steel], size: 11 }); stage.word(s === 1 ? 'CRISP!' : s > 0.5 ? 'CLEAN' : s > 0 ? 'EHH' : 'OUCH', p.x, p.y + 78, { size: 34, col: s > 0.5 ? INK.gold : INK.steel, dur: 0.6 }); z.pose.kick('head', (u - 0.5) * 6); z.tJaw = start + (total / N) * 12; n++;
      await wait(330); if (n >= N) { stage.update = null; const k = total / N; last.note = k > 0.92 ? 'Every strike on the mark.' : k > 0.68 ? 'Good hands. One strike wandered.' : k > 0.35 ? 'Half of those missed the mark.' : 'Missed the marks. Watch the chisel, not the jaw.'; await wait(240); done(k); return; } nt(); busy = false;
    };
    stage.update = (dt) => { if (!busy) { u += dir * dt * speed(); if (u > 1) { u = 1; dir = -1; } if (u < 0) { u = 0; dir = 1; } } sw = Math.max(0, sw - dt * 6); };
    stage.over = (c, t) => {
      if (n >= N) return; const m = at(target), p = at(u), cx = z.headPos().x; const out = (q: { x: number; y: number }) => { const dx = (q.x - cx) * 0.9, dy = 60, l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
      const s = 1 + Math.sin(t * 12) * 0.12; shape(c, INK.red, (c) => ellipse(c, m.x, m.y, 15 * s), 3.5); shape(c, INK.white, (c) => ellipse(c, m.x, m.y, 7 * s), 0);
      const [dx, dy] = out(p), a = Math.atan2(dy, dx); c.save(); c.translate(p.x, p.y); c.rotate(a); c.translate((1 - sw) * 4, 0);
      shape(c, INK.steel, (c) => poly(c, [0, -3, 0, 3, 34, 8, 34, -8]), 3); shape(c, INK.goldDark, (c) => c.roundRect(33, -9, 26, 18, 4), 3); c.save(); c.translate(lerp(96, 64, sw), 0); shape(c, INK.steelDark, (c) => c.roundRect(0, -19, 26, 38, 5), 3.5); shape(c, '#b57a45', (c) => c.roundRect(8, 18, 11, 56, 4), 3); c.restore(); c.restore();
    };
    stage.hud = (c) => { const cx = (stage.safe.l + stage.w - stage.safe.r) / 2, y = stage.safe.t + 40; for (let i = 0; i < N; i++) shape(c, i < n ? INK.gold : INK.paper, (c) => burst(c, cx + (i - (N - 1) / 2) * 42, y, 16, 8, 6), 3); if (n === 0) label(c, 'TAP ON THE RED MARK', cx, stage.h - stage.safe.b - 40, 38, INK.gold); };
  });
}

function pump(stage: Stage, pad: Pad, level: number, wide: number): Promise<number> {
  return new Promise((done) => {
    const z = stage.ziad, DUR = 6.2; let p = 0.12, t0 = 0, inz = 0, started = false, over = false, tap = 0; z.hideProp = true; z.pose.set('flex'); const H = totalHeight(z.legT); stage.frameRect(-250, -H - 40, 250, -H + 420, false, 5);
    const half = 0.115 * wide / (1 + level / 300), mid = () => 0.62 + 0.13 * Math.sin(t0 * (1.15 + level / 130)) + 0.05 * Math.sin(t0 * 2.7);
    const end = async (pop: boolean) => {
      over = true; audio.hum('air', null); stage.update = null; const s = clamp(inz / (DUR * 0.8)) * (pop ? 0.45 : 1); const hp = z.headPos(); last.note = pop ? 'Popped him. Ease off before the red.' : s > 0.92 ? 'In the green nearly all the way.' : s > 0.68 ? 'Mostly in the green.' : p < 0.45 ? 'Too gentle. Tap faster.' : 'The needle kept leaving the green.';
      if (pop) { audio.play('pop'); z.tGuns = level; z.guns = level + 60; stage.flash(0.5); stage.shake(0.7); stage.emit('paper', z.x, hp.y + 110, 40, { cols: [INK.skin, INK.red, INK.white], spread: 260 }); stage.word('POP!', z.x, hp.y + 215, { size: 90, col: INK.red }); z.pose.set('hurt'); } else { audio.play(s > 0.68 ? 'perfect' : 'good'); z.pose.kick('hy', -260); stage.punch(0.6); stage.word(s > 0.92 ? 'ENORMOUS!' : s > 0.68 ? 'SWOLE!' : 'TONED-ISH', z.x, hp.y + 215, { size: 56 }); }
      await wait(720); done(s);
    };
    pad.onDown = () => { if (over) return; started = true; p += 0.135; tap = 1; audio.play('pump', { pitch: 0.8 + p * 0.5 }); z.pose.kick('squash', -1.4); z.pose.kick('ly', -160); z.pose.kick('ry', -160); if (p > 1) void end(true); };
    stage.update = (dt) => { tap = Math.max(0, tap - dt * 6); if (!started) { z.tGuns = level; return; } t0 += dt; p = Math.max(0, p - dt * (0.34 + p * 0.3)); const ok = Math.abs(p - mid()) < half; if (ok) { inz += dt; if (Math.random() < dt * 9) stage.emit('spark', z.x + (Math.random() < 0.5 ? -1 : 1) * (110 + p * 40), z.headPos().y + 110, 1, { speed: 130, cols: [INK.gold, INK.white], life: 0.5 }); } z.guns = z.tGuns = Math.max(0, level * 0.6 + p * 74); audio.hum('air', ok ? 0.7 : 0.25); if (t0 >= DUR) void end(false); };
    stage.hud = (c) => {
      const { l, r, t } = stage.safe, cx = (l + stage.w - r) / 2, R = Math.min(96, (stage.w - l - r) * 0.24), y = t + R + 26, A = (v: number) => Math.PI * (1.08 + clamp(v, 0, 1.05) * 0.84);
      shape(c, INK.paper, (c) => { c.arc(cx, y, R + 12, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); }, 4); const arc = (a: number, b: number, col: string, w: number) => { c.beginPath(); c.arc(cx, y, R - 8, A(a), A(b)); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke(); };
      arc(0, 1, INK.paperDark, 20); arc(0.93, 1.05, INK.red, 20); const m = mid(); arc(m - half, m + half, INK.green, 20); const a = A(p); line(c, [cx, y - 4, cx + Math.cos(a) * (R - 2), y - 4 + Math.sin(a) * (R - 2)], 6); shape(c, INK.red, (c) => ellipse(c, cx, y - 4, 10), 3);
      const W = R * 2; shape(c, INK.paper, (c) => c.roundRect(cx - W / 2, y + 10, W, 12, 6), 3); shape(c, INK.gold, (c) => c.roundRect(cx - W / 2 + 2, y + 12, (W - 4) * clamp(inz / (DUR * 0.8)), 8, 4), 0);
      if (!started) label(c, 'TAP TAP TAP', cx, stage.h - stage.safe.b - 40, 46, INK.gold); else label(c, Math.max(0, DUR - t0).toFixed(1), cx, y + 46, 34);
      // the pump itself
      const px = cx, py = stage.h - stage.safe.b - 26; if (started) { shape(c, INK.blue, (c) => c.roundRect(px - 15, py - 46, 30, 46, 5), 3.5); line(c, [px, py - 46, px, py - 66 + tap * 20], 6); line(c, [px - 26, py - 66 + tap * 20, px + 26, py - 66 + tap * 20], 9); }
    };
  });
}

function keyLight(stage: Stage, pad: Pad, level: number, wide: number): Promise<number> {
  return new Promise((done) => {
    const z = stage.ziad, DUR = 6.5, N = Math.PI * 2; let a = -2.2, ta = -1.1, t0 = 0, inz = 0, started = false, over = false, seen = false, px0 = pad.x, py0 = pad.y; z.pose.set('stare'); z.hideProp = true; const hp0 = z.headPos(); stage.frameRect(hp0.x - 235, hp0.y - 225, hp0.x + 235, hp0.y + 225, false, 5);
    const half = 0.36 * wide / (1 + level / 420), seed = Math.random() * 9; const diff = (x: number, y: number) => { let d = (x - y) % N; if (d > Math.PI) d -= N; if (d < -Math.PI) d += N; return d; };
    stage.update = (dt) => {
      if (over) return; const hp = z.headPos(), s = stage.toScreen(hp.x, hp.y); if (pad.x !== px0 || pad.y !== py0 || pad.down) { seen = true; px0 = pad.x; py0 = pad.y; const want = Math.atan2(pad.y - s.y, pad.x - s.x); a += diff(want, a) * (1 - Math.exp(-dt * 22)); if (pad.down) started = true; }
      const k = (pad.key.has('ArrowRight') || pad.key.has('KeyD') ? 1 : 0) - (pad.key.has('ArrowLeft') || pad.key.has('KeyA') ? 1 : 0); if (k) { started = true; a += k * dt * 3.4; }
      if (!started) return; t0 += dt; ta += dt * (1.05 + level / 90) * (Math.sin(t0 * 0.9 + seed) + 0.55 * Math.sin(t0 * 2.3 + seed * 2)) * 1.25; const ok = Math.abs(diff(a, ta)) < half; if (ok) { inz += dt; if (Math.random() < dt * 14) stage.emit('spark', hp.x, hp.y, 1, { speed: 330, up: 60, cols: [INK.gold, INK.white], life: 0.6 }); }
      audio.hum('light', clamp(inz / (DUR * 0.8)) * 0.8 + (ok ? 0.2 : 0)); z.auraBoost = clamp(inz / (DUR * 0.8)) * 34; if (t0 >= DUR) void fin();
    };
    const fin = async () => { over = true; audio.hum('light', null); const s = clamp(inz / (DUR * 0.8)); last.note = s > 0.92 ? 'Never left the gold.' : s > 0.68 ? 'Mostly in the good light.' : s > 0.35 ? 'The lamp kept slipping off the gold.' : 'Chase the gold arc with the lamp.'; audio.play(s > 0.68 ? 'perfect' : 'good'); stage.flash(0.4 + s * 0.4); stage.punch(s); const hp = z.headPos(); stage.shock(hp.x, hp.y, s); stage.word(s > 0.92 ? 'RADIANT!' : s > 0.68 ? 'GLOWING!' : s > 0.35 ? 'LIT-ISH' : 'DIM', hp.x, hp.y + 185, { size: 56 }); await wait(760); done(s); };
    stage.over = (c, t) => {
      const hp = z.headPos(), R = 176, ok = Math.abs(diff(a, ta)) < half;
      c.save(); c.translate(hp.x, hp.y); c.beginPath(); c.arc(0, 0, R, 0, 7); c.lineWidth = 24; c.strokeStyle = INK.ink; c.stroke(); c.lineWidth = 17; c.strokeStyle = INK.paper; c.stroke();
      c.beginPath(); c.arc(0, 0, R, ta - half, ta + half); c.lineWidth = 17; c.strokeStyle = ok ? INK.gold : INK.goldDark; c.stroke(); c.rotate(a); c.globalAlpha = ok ? 0.42 : 0.2; shape(c, INK.white, (c) => poly(c, [R - 8, -16, R - 8, 16, -40, 96, -40, -96]), 0); c.globalAlpha = 1; if (ok) { c.fillStyle = halftone(c, INK.gold, 0.2, 9); c.beginPath(); poly(c, [R - 8, -16, R - 8, 16, -40, 96, -40, -96]); c.fill(); }
      shape(c, INK.ink, (c) => poly(c, [R - 12, -17, R + 26, -32, R + 26, 32, R - 12, 17]), 4); shape(c, INK.white, (c) => c.rect(R - 15, -19, 9, 38), 3); shape(c, INK.red, (c) => c.roundRect(R + 26, -14, 20, 28, 5), 3.5); c.restore();
    };
    stage.hud = (c) => { const cx = (stage.safe.l + stage.w - stage.safe.r) / 2, y = stage.safe.t + 30, W = 200; shape(c, INK.paper, (c) => c.roundRect(cx - W / 2, y - 9, W, 18, 9), 3.5); shape(c, INK.gold, (c) => c.roundRect(cx - W / 2 + 3, y - 6, (W - 6) * clamp(inz / (DUR * 0.8)), 12, 6), 0); if (started) label(c, Math.max(0, DUR - t0).toFixed(1), cx, y + 34, 34); else label(c, seen ? 'HOLD AND DRAG' : 'DRAG THE LAMP', cx, stage.h - stage.safe.b - 40, 42, INK.gold); };
  });
}
