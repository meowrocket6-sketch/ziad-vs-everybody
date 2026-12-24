/** Turn loop, timing prompts and choreography for a mog-off. All numbers come from rules.ts. */
import { INK, burst, clamp, ellipse, lerp, poly, shape } from '../core/ink.ts';
import type { PoseName } from '../core/rig.ts';
import type { Actor, Stage } from '../core/stage.ts';
import type { Look, Stat } from '../core/types.ts';
import { audio, type Sfx } from '../audio/audio.ts';
import { Pad, h, say, screen, wait } from '../ui/dom.ts';
import { STAT_NAME, icon, statIcon } from '../ui/bits.ts';
import { drawRef } from '../art/extras.ts';
import { COUNTER, MOVES, edge, edgeLabel, hypeGain, intentOf, playerMove, previewDamage, rivalMove, ringUp, susCost, type Fight, type MoveId, type Quality } from './rules.ts';
import { tip } from './state.ts';

const POSE: Record<Stat, PoseName> = { height: 'tower', jaw: 'jaw', guns: 'flex', drip: 'fit', aura: 'stare' };
const WORDS: Record<Stat, string[]> = { height: ['LOOKED DOWN ON', 'HOW’S THE AIR?', 'SHORT!'], jaw: ['CHISELLED!', 'CUT!', 'JAW-DROPPED'], guns: ['BOOM!', 'KISSED!', 'SWOLE!'], drip: ['DRIPPED ON', 'TOO CLEAN', 'WHO DRESSED YOU?'], aura: ['STARED DOWN', '+AURA', 'BLINKED FIRST'] };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const Q: Record<Quality, { t: string; c: string; s: Sfx }> = { perfect: { t: 'PERFECT', c: INK.gold, s: 'perfect' }, good: { t: 'GOOD', c: INK.white, s: 'good' }, miss: { t: 'MISTIMED', c: INK.steel, s: 'miss' } };

/* ───────────── timing prompts ───────────── */
let bail: (() => boolean) | null = null; // leaving the fight ends any prompt at once
const autoQ = () => (globalThis as { __zveAuto?: Quality }).__zveAuto; // test hook, set from the console only
type XY = () => { x: number; y: number };
interface RingOpt { dur?: number; wide?: number; fog?: boolean; label?: string; delay?: number; quiet?: boolean; col?: string }
export async function ringTiming(stage: Stage, at: XY, o: RingOpt = {}): Promise<Quality> {
  if (autoQ()) { await wait(120); return autoQ()!; }
  const pad = new Pad(), dur = o.dur ?? 0.95, R0 = 150, R1 = 44, hit = dur * (1 - R1 / R0), W = o.wide ?? 1; let t = -(o.delay ?? 0), res: Quality | null = null, fade = 0;
  return new Promise((ok) => {
    const end = (q: Quality) => { if (res) return; res = q; if (!o.quiet) audio.play(Q[q].s); setTimeout(() => { stage.hud = null; stage.update = null; ok(q); }, 110); pad.dispose(); };
    pad.onDown = () => { if (t < 0.05) return; const d = Math.abs(t - hit); end(d < 0.062 * W ? 'perfect' : d < 0.15 * W ? 'good' : 'miss'); };
    let last = performance.now();
    stage.update = () => { const n = performance.now(); const dt = Math.min(0.05, (n - last) / 1000); last = n; if (res) { fade += dt * 8; return; } if (bail?.()) { o.quiet = true; end('miss'); return; } t += dt; if (t > hit + 0.16 * W) end('miss'); };
    stage.hud = (c) => {
      const p = at(), s = stage.toScreen(p.x, p.y), k = clamp(stage.w / 390, 0.9, 1.35); if (t < 0 && !res) return; const r = Math.max(2, R0 * (1 - Math.max(0, t) / dur)) * k; c.save(); c.globalAlpha = 1 - clamp(fade);
      c.beginPath(); c.arc(s.x, s.y, R1 * k, 0, 7); c.lineWidth = 17 * k; c.strokeStyle = INK.ink; c.stroke(); c.lineWidth = 10 * k; c.strokeStyle = res === 'perfect' ? INK.white : INK.gold; c.stroke();
      const near = Math.abs(t - hit) < 0.062 * W; if (!res) { c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.lineWidth = 11; c.strokeStyle = INK.ink; c.stroke(); c.lineWidth = 6; c.strokeStyle = near ? INK.white : o.col ?? INK.red; c.stroke(); } else shape(c, Q[res].c, (c) => burst(c, s.x, s.y, 30 * k + fade * 60, 12 * k, 8), 4);
      if (o.fog) for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.6, d = 26 + (i % 3) * 22; shape(c, i % 2 ? '#cbb6d9' : '#b99fcb', (c) => ellipse(c, s.x + Math.cos(a) * d * k, s.y + Math.sin(a) * d * 0.8 * k, (28 + (i % 4) * 7) * k), 3); }
      if (o.label && !res) { c.font = `34px "League Gothic", Impact, sans-serif`; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = INK.ink; const y = Math.min(stage.h - 60, s.y + 130 * k), hw = c.measureText(o.label).width / 2 + 12, lx = clamp(s.x, hw, stage.w - hw); c.strokeText(o.label, lx, y); c.fillStyle = INK.white; c.fillText(o.label, lx, y); } c.restore();
    };
  });
}
export async function holdTiming(stage: Stage, from: XY, to: XY, wide = 1, fog = false): Promise<Quality> {
  if (autoQ()) { await wait(120); return autoQ()!; }
  const pad = new Pad(); let v = 0, on = false, res: Quality | null = null, idle = 0; const Z = 0.84;
  return new Promise((ok) => {
    const end = (q: Quality) => { if (res) return; res = q; audio.hum('light', null); audio.play(Q[q].s); pad.dispose(); setTimeout(() => { stage.hud = null; stage.update = null; stage.over = null; stage.ziad.auraBoost = 0; ok(q); }, 120); };
    pad.onDown = () => { on = true; }; pad.onUp = () => { if (!on) return; const d = Math.abs(v - Z); end(d < 0.055 * wide ? 'perfect' : d < 0.14 * wide ? 'good' : 'miss'); };
    let last = performance.now();
    stage.update = () => { const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; if (res) return; if (bail?.()) { end('miss'); return; } if (on) { v += dt * (0.55 + v * 0.55); audio.hum('light', v); stage.ziad.auraBoost = v * 40; stage.rival.shake = v * 5; if (v > Z + 0.15 * wide) end('miss'); } else if ((idle += dt) > 6) end('miss'); };
    stage.over = (c, t) => { if (!on) return; const a = from(), b = to(); c.save(); c.globalAlpha = 0.85; const w = 4 + v * 26 + Math.sin(t * 40) * 3; shape(c, INK.gold, (c) => poly(c, [a.x, a.y - 3, lerp(a.x, b.x, v), lerp(a.y, b.y, v) - w, lerp(a.x, b.x, v), lerp(a.y, b.y, v) + w, a.x, a.y + 3]), 4); c.restore(); };
    stage.hud = (c) => {
      const W = Math.min(330, stage.w - 60), x = (stage.w - W) / 2, y = stage.h - Math.max(120, stage.safe.b * 0.6); shape(c, INK.paper, (c) => c.roundRect(x, y, W, 30, 15), 4); shape(c, '#9ccf86', (c) => c.rect(x + W * (Z - 0.14 * wide), y + 2, W * 0.28 * wide, 26), 0); shape(c, INK.gold, (c) => c.rect(x + W * (Z - 0.055 * wide), y + 2, W * 0.11 * wide, 26), 0);
      if (!fog || v < 0.5) shape(c, INK.red, (c) => poly(c, [x + W * Math.min(1, v), y + 32, x + W * Math.min(1, v) - 11, y - 12, x + W * Math.min(1, v) + 11, y - 12]), 3.5);
      c.font = `36px "League Gothic", Impact, sans-serif`; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = INK.ink; const s = on ? 'LET GO IN THE GOLD' : 'HOLD YOUR GAZE'; c.strokeText(s, stage.w / 2, y - 24); c.fillStyle = INK.white; c.fillText(s, stage.w / 2, y - 24);
    };
  });
}

/* ───────────── the fight ───────────── */
export interface FightOpts { rivalLook?: Look; rivalName?: string; coach?: boolean; quit: () => boolean }
export async function runFight(stage: Stage, f: Fight, o: FightOpts): Promise<'win' | 'lose' | 'quit'> {
  const Z = stage.ziad, R = stage.rival, run = f.run, W = run.head === 'grin' ? 1.2 : 1, name = o.rivalName ?? f.rival.name; const X = 158 + (f.my.guns + f.their.guns) * 0.28;
  Z.x = -X; R.x = X; Z.facing = 1; Z.visible = R.visible = true; Z.y = R.y = 0; Z.hideProp = false; if (o.rivalLook) { R.setLook(o.rivalLook, true); R.facing = -1; } else R.setRival(f.rival.id, f.their); R.mood = 'idle'; const home = Z.head!;
  const quitEv = { q: false }; bail = o.quit;

  /* HUD */
  const bar = (cls: string, label: string) => { const fill = h('i'), lag = h('u'), num = h('b'); const el = h('div', { class: `bar ${cls}`, role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100 }, lag, fill, num); return { el, set(v: number, max = 100, txt?: string) { const p = clamp(v / max) * 100; fill.style.width = lag.style.width = `${p}%`; num.textContent = txt ?? String(Math.round(v)); el.setAttribute('aria-valuenow', String(Math.round(p))); } }; };
  const ego = bar('ego me', 'Your ego'), rego = bar('ego them', `${name} ego`), hype = bar('mini hype', 'Hype'), sus = bar('mini sus', 'SUS');
  const bubble = h('div', { class: 'intent' }), tray = h('div', { class: 'tray' }), coach = h('p', { class: 'coach', hidden: true });
  const el = screen('fight', h('header', { class: 'hud' }, h('div', { class: 'side me' }, h('h2', null, 'Ziad'), ego.el, h('div', { class: 'minis' }, h('span', null, 'Hype'), hype.el, h('span', null, 'Sus'), sus.el)), h('div', { class: 'side them' }, h('h2', null, name), rego.el, h('p', { class: 'nick' }, f.rival.nick))), bubble, h('div', { class: 'dock' }, coach, tray));
  const sync = () => { ego.set(f.ego, f.maxEgo); rego.set(f.rEgo, f.rMaxEgo); hype.set(f.hype, 100, f.hype >= 100 ? 'MOG ready' : ''); sus.set(f.sus, 100, f.sus >= 70 ? 'Careful' : ''); sus.el.classList.toggle('hot', f.sus >= 70); Z.glitch = f.sus / 100; hype.el.classList.toggle('full', f.hype >= 100); };
  sync(); const duel = (snap = false, k = 4) => { stage.setSafe({ t: stage.h < 560 ? 90 : 148, b: stage.h < 560 ? 84 : stage.w >= 900 ? 140 : Math.min(250, stage.h * 0.31) }); stage.frameDuel(snap, k); };
  /** while the move tray is down the fighters get the whole screen */
  const action = () => stage.setSafe({ t: stage.h < 560 ? 90 : 148, b: 26 });
  const placeBubble = () => { const p = R.headPos(), s = stage.toScreen(p.x, p.y - 128 * 1); bubble.style.transform = `translate(${clamp(s.x, 70, stage.w - 70)}px, ${Math.max(stage.h < 560 ? 126 : 196, s.y)}px) translate(-50%,-100%)`; };
  const say2 = (t: string | null) => { coach.hidden = !t; if (t) { coach.textContent = t; say(t); } };

  /* choreography */
  const impact = async (who: Actor, dmg: number, q: Quality, words: string[], dir: 1 | -1) => {
    const p = who.headPos(), big = dmg >= 28 ? 3 : dmg >= 16 ? 2 : 1; audio.play(`hit${big}` as Sfx); if (big > 1) audio.duck(260); stage.hitstop(50 + big * 45); stage.shake(0.22 + big * 0.2); stage.punch(0.4 + big * 0.35); stage.shock(p.x, p.y + 60, 0.4 + big * 0.35);
    who.pose.set('hurt'); who.mood = 'hurt'; who.pose.kick('lean', dir * who.facing * (3 + big * 2)); who.pose.kick('head', dir * who.facing * 9); who.shake = 10 + big * 6; stage.emit('star', p.x, p.y, 4 + big * 5, { cols: [INK.gold, INK.white, INK.red], size: 13 });
    stage.word(q === 'miss' && who === R ? 'MEH' : pick(words), p.x + dir * 10, p.y + 186, { size: 40 + big * 12, col: q === 'perfect' ? INK.gold : q === 'good' ? INK.red : INK.steel }); stage.word(`−${dmg}`, p.x + dir * 40, p.y + 282, { size: 66, style: 'plain', col: INK.white, dur: 1.1, rot: 0 }); sync(); await wait(430);
  };
  const settle = () => { Z.pose.set('guard'); R.pose.set('guard'); R.mood = 'idle'; Z.head = home; Z.legT = lz; R.legT = lr; Z.auraBoost = R.auraBoost = 0; stage.lines = 0; }; const lz = Z.legT, lr = R.legT;
  const doMove = async (id: MoveId): Promise<Quality> => {
    action();
    const rh: XY = () => R.headPos(), zh: XY = () => Z.headPos(), fog = f.fogged; Z.head = id === 'humble' ? 'smile' : 'side';
    if (id === 'humble') { Z.pose.set('humble'); audio.play('spark'); stage.word('NOTHING TO SEE HERE', Z.x + 60, Z.headPos().y + 190, { size: 34, col: INK.sky }); await wait(620); return 'good'; }
    if (id === 'mog') return mogCinematic(fog);
    Z.pose.set(POSE[id]); audio.play('whoosh'); const lab = 'TAP';
    if (id === 'height') { Z.legT = lz + 170; stage.frameRect(-X - 190, -(Math.max(Z.legT, R.legT) + 470), X + 190, 60, false, 5); return ringTiming(stage, rh, { wide: W, fog, label: lab, dur: 1.0, delay: 0.25 }); }
    if (id === 'aura') { stage.frameRect(-X - 150, Math.min(zh().y, rh().y) - 170, X + 150, Math.max(zh().y, rh().y) + 200, false, 5); return holdTiming(stage, () => { const p = zh(); return { x: p.x + 34, y: p.y - 4 }; }, rh, W, fog); }
    if (id === 'guns') { const qs: Quality[] = []; stage.frameRect(-X - 210, Math.min(zh().y, rh().y) - 150, X + 180, Math.max(zh().y, rh().y) + 330, false, 5); const g = Z.tGuns; for (let i = 0; i < 3; i++) { Z.pose.set(i % 2 ? 'win' : 'flex'); const q = await ringTiming(stage, () => { const p = zh(); return { x: p.x + (i === 1 ? 0 : i ? 96 : -96), y: p.y + (i === 1 ? -110 : 40) }; }, { wide: W, fog, dur: 0.72, delay: i ? 0 : 0.2, label: i ? undefined : 'TAP ×3' }); qs.push(q); Z.guns = g + 26; if (q !== 'miss') { stage.punch(0.4); stage.emit('spark', zh().x + (i ? 90 : -90), zh().y + 60, 5); } } const pf = qs.filter((q) => q === 'perfect').length, ms = qs.filter((q) => q === 'miss').length; return ms >= 2 ? 'miss' : pf >= 2 && !ms ? 'perfect' : 'good'; }
    if (id === 'jaw') { stage.frameRect(zh().x - 200, zh().y - 200, rh().x + 120, zh().y + 260, false, 5); return ringTiming(stage, () => { const p = zh(); return { x: p.x + 20, y: p.y + 84 }; }, { wide: W, fog, dur: 0.85, delay: 0.2, label: lab }); }
    stage.frameRect(-X - 220, -(lz + 460), X + 170, 60, false, 5); for (let i = 0; i < 2; i++) setTimeout(() => { stage.flash(0.28); audio.play('camera'); }, 160 + i * 260); return ringTiming(stage, () => ({ x: Z.x, y: Z.headPos().y + 170 }), { wide: W, fog, dur: 1.05, delay: 0.2, label: lab });
  };
  const mogCinematic = async (fog: boolean): Promise<Quality> => {
    bubble.hidden = true; audio.play('charge'); audio.duck(1500); Z.pose.set('stare'); Z.auraBoost = 80; stage.linesCol = INK.ink; stage.lines = 0.7; const p = Z.headPos(); stage.frameRect(p.x - 150, p.y - 130, p.x + 150, p.y + 130, false, 6); stage.fx.duo = 0; const t0 = performance.now(); while (performance.now() - t0 < 900) { stage.fx.duo = clamp((performance.now() - t0) / 500) * 0.85; stage.shake(0.05); await wait(30); }
    stage.fx.duo = 0; stage.flash(0.9); Z.legT = lz + 420; Z.scale = 1.12; Z.pose.set('tower'); stage.linesCol = INK.gold; stage.frameRect(-X - 260, -(Z.legT + 520), X + 200, 60, false, 7); stage.word('THIS IS IT', 0, -(lz + 640), { size: 80, col: INK.red, dur: 1 }); return ringTiming(stage, () => R.headPos(), { wide: W * 1.1, fog, dur: 1.15, delay: 0.45, label: 'MOG' });
  };

  /* intro */
  audio.music(f.rival.id === 'algorithm' ? 'boss' : 'fight'); audio.intensity(0.35); Z.pose.set('guard'); R.pose.set('guard'); duel(true); const line = h('blockquote', { class: 'line' }, o.rivalLook ? `“I am you, but uploaded.”` : f.rival.lines.intro); el.append(line); bubble.hidden = true; tray.classList.add('off'); await wait(1150); line.remove(); audio.play('bell'); stage.word('DING DING', 0, -110, { size: 84, col: INK.red, dur: 0.9 }); await wait(640);

  /* loop */
  const choose = () => new Promise<MoveId | 'quit'>((ok) => {
    const n = (k: 'hit' | 'bolt' | 'eye', v: string | number, what: string) => h('span', { class: `n-${k}` }, icon[k](), String(v), h('span', { class: 'sr' }, ` ${what} `)); tray.replaceChildren(); const it = intentOf(f); bubble.hidden = false; bubble.replaceChildren(h('small', null, 'Next up'), it === 'special' ? h('b', null, f.rival.gimmick.name) : h('b', null, statIcon(it), STAT_NAME[it])); bubble.classList.toggle('special', it === 'special'); say(`${name} is about to use ${it === 'special' ? f.rival.gimmick.name : STAT_NAME[it]}`);
    const watch = setInterval(() => { if (o.quit()) { clearInterval(watch); removeEventListener('keydown', keys); ok('quit'); } }, 120), go = (id: MoveId) => { clearInterval(watch); audio.play('select'); tray.classList.add('off'); removeEventListener('keydown', keys); say2(null); ok(id); };
    const ids = ringUp(f); const keys = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const n = +e.key; if (n >= 1 && n <= 6 && f.banned !== ids[n - 1]) go(ids[n - 1]); if ((e.key === '7' || e.key === 'm') && f.hype >= 100) go('mog'); }; addEventListener('keydown', keys);
    if (f.hype >= 100) tray.append(h('button', { class: 'move mogbtn', onclick: () => go('mog') }, h('b', null, 'MOG'), h('span', null, 'Finish it. No Sus.'), h('span', { class: 'nums' }, n('hit', previewDamage(f, 'mog'), 'damage'))));
    ids.forEach((id, i) => {
      const m = MOVES[id]; if (id === 'humble') { tray.append(h('button', { class: 'move humble', onclick: () => go(id) }, h('b', null, m.name), h('span', { class: 'tag' }, 'Calm'), h('span', { class: 'nums' }, n('eye', '−42', 'Sus'), h('span', null, '+12 Ego')))); return; }
      const s = id as Stat, gap = Math.round(f.my[s] - f.their[s]), sg = `${gap < 0 ? '−' : '+'}${Math.abs(gap)}`, e = edgeLabel(edge(f.my[s], f.their[s])), ban = f.banned === id, ctr = it === id && f.my[s] >= f.their[s]; tray.append(h('button', { class: `move e-${e.toLowerCase()}`, disabled: ban, onclick: () => go(id), 'aria-keyshortcuts': String(i + 1) }, h('b', null, statIcon(s), m.name), h('span', { class: `tag ${ctr ? 'ctr' : ''}` }, ban ? 'Banned' : ctr ? `Blocks ${COUNTER * 100}%` : e === 'MOGS' ? `You mog ${sg}` : e === 'EVEN' ? `Close ${sg}` : `Behind ${sg}`), h('span', { class: 'nums' }, n('hit', previewDamage(f, id), 'damage'), n('bolt', hypeGain(f, id), 'Hype'), n('eye', susCost(f, id), f.last === id ? 'Sus, repeated move' : 'Sus'))));
    });
    tray.classList.remove('off');
    if (o.coach) { if (tip('f1')) say2('Gold means you out-mog them at that. Pick one, then tap when the rings meet.'); else if (f.turn === 1 && tip('f2')) say2('“Next up” is the rival’s next move. Beat them at that same stat to block 75% of it.'); else if (f.sus >= 55 && tip('f3')) say2('The edits are starting to show. At full Sus the ref calls Photoshop. Act Natural to cool off.'); }
    if (f.hype >= 100 && tip('f4')) say2('Hype is full. Hit MOG.');
  });
  const tickBubble = setInterval(placeBubble, 33); placeBubble();
  const done = () => { clearInterval(tickBubble); stage.hud = stage.over = stage.update = null; stage.lines = 0; stage.timeScale = 1; stage.fx.duo = 0; Z.scale = 1; Z.auraBoost = 0; Z.glitch = 0; Z.hideProp = false; };
  while (!quitEv.q) {
    duel(); audio.intensity(clamp(0.35 + 0.65 * (1 - Math.min(f.ego / f.maxEgo, f.rEgo / f.rMaxEgo)))); const id = await choose(); if (id === 'quit') { done(); return 'quit'; } bubble.hidden = true;
    const q = await doMove(id); if (o.quit()) { done(); return 'quit'; } const res = playerMove(f, id, q); if (id !== 'humble' && !(res.ko && q === 'miss')) { stage.word(Q[q].t, Z.x, Z.headPos().y - 165, { size: 38, style: 'plain', col: Q[q].c, rot: 0, dur: 0.8 }); }
    if (id === 'humble') { stage.word(`+${res.heal} EGO`, Z.x, Z.headPos().y + 270, { size: 44, style: 'plain', col: INK.green }); sync(); await wait(420); }
    else if (id === 'mog') { stage.lines = 0; audio.play('mog'); stage.flash(1); stage.hitstop(160); await impact(R, res.damage, res.ko || q !== 'miss' ? q === 'miss' ? 'good' : q : 'good', [res.ko || q !== 'miss' ? 'MOGGED!' : 'MOGGED-ISH'], 1); audio.play('ooh'); stage.shake(0.8); Z.scale = 1; await wait(380); }
    else { Z.pose.set(id === 'jaw' ? 'punch' : POSE[id]); if (id === 'jaw') Z.pose.kick('hx', 500); await impact(R, res.damage, res.ko && q === 'miss' ? 'good' : q, WORDS[id as Stat], 1); if (res.counter) { stage.word('BLOCKED', R.x, R.headPos().y + 200, { size: 40, col: INK.blue }); audio.play('gasp'); await wait(260); } else if (q === 'perfect') audio.play('ooh', { gain: 0.6 }); }
    if (res.ko) { await ko(true); done(); return 'win'; }
    if (res.busted) { await bust(); if (f.ego <= 0) { await ko(false); done(); return 'lose'; } }
    settle(); action(); stage.frameDuel(false, 5); sync(); await wait(200);

    /* rival's turn */
    const it = intentOf(f), sp = it === 'special'; R.mood = 'attack'; R.pose.set('windup'); audio.play('whoosh', { pitch: 0.8 }); if (sp) stage.word(f.rival.gimmick.name.toUpperCase(), R.x, R.headPos().y - 140, { size: 34, col: INK.sky, dur: 1.1 });
    if (it === 'height' || (sp && f.rival.id === 'slim')) R.legT = lr + 150; const passive = sp && f.rival.id === 'pete'; let dq: Quality = 'good';
    if (!passive) dq = await ringTiming(stage, () => { const p = Z.headPos(); return { x: p.x, y: p.y + 195 }; }, { wide: W, dur: 0.82 + Math.random() * 0.35, delay: 0.25 + Math.random() * 0.45, label: f.turn < 2 ? 'TAP TO STAY UNBOTHERED' : undefined, col: INK.blue, quiet: true }); else { await wait(700); audio.play('pump'); } if (o.quit()) { done(); return 'quit'; }
    const rr = rivalMove(f, dq); R.pose.set(sp ? (passive ? 'win' : 'present') : it === 'jaw' ? 'punch' : POSE[it as Stat]); R.pose.kick('hx', 260); if (rr.heal) { stage.word(`+${rr.heal}`, R.x, R.headPos().y - 40, { size: 60, style: 'plain', col: INK.green }); R.tGuns = f.their.guns; stage.emit('star', R.x, R.headPos().y, 8, { cols: [INK.green, INK.white] }); }
    if (rr.note) stage.word(rr.note, 0, stage.cam.y - 60, { style: 'stamp', size: 54, col: INK.blue, dur: 1.1, rot: 0.05 });
    if (rr.damage > 0 || !passive) { if (dq === 'perfect') { audio.play('block'); Z.pose.set('fit'); stage.punch(0.4); stage.word('UNBOTHERED', Z.x + 20, Z.headPos().y + 190, { size: 46, col: INK.blue }); if (rr.damage) stage.word(`−${rr.damage}`, Z.x + 20, Z.headPos().y + 270, { size: 44, style: 'plain', col: INK.white }); await wait(480); } else await impact(Z, rr.damage, dq === 'miss' ? 'perfect' : 'good', dq === 'miss' ? ['OOF!', 'RUDE!', 'OUCH'] : ['BOTHERED', 'STUNG', 'HMPH'], -1); }
    sync(); if (rr.ko) { await ko(false); done(); return 'lose'; } await wait(passive ? 500 : 160); settle();
  }
  done(); return 'quit';

  /** the ref pops up between them, glass first */
  async function bust() {
    stage.words = []; settle(); action(); stage.frameDuel(false, 6); audio.play('whistle'); stage.punch(1); stage.flash(0.6); Z.pose.set('hurt'); Z.mood = 'hurt'; Z.glitch = 1; const t0 = performance.now(), LEN = 2100, hgt = Math.min(R.tall, Z.tall);
    const k = clamp(hgt / 520, 0.85, 1.25); stage.over = (c, t) => { const p = (performance.now() - t0) / LEN, up = p < 0.16 ? 1 - Math.pow(1 - p / 0.16, 3) * 1.12 : p > 0.86 ? 1 - (p - 0.86) / 0.14 : 1; if (p >= 1) return; c.save(); c.translate(0, -34 + (1 - Math.min(1.04, up)) * 520); c.scale(k, k); drawRef(c, t); c.restore(); };
    await wait(260); stage.word('PHOTOSHOP!', 0, 6, { style: 'stamp', size: 104, col: INK.red, dur: 1.75, rot: -0.06 }); audio.play('stamp', { delay: 0.05 }); stage.shake(0.5); say('The ref called Photoshop. You lose 14 ego.'); await wait(560); stage.word('−14', Z.x - 20, Z.headPos().y + 200, { size: 62, style: 'plain', col: INK.white, dur: 1.1 }); audio.play('gasp'); sync(); await wait(1240); stage.over = null; Z.mood = 'idle'; settle(); sync();
  }
  async function ko(win: boolean) {
    const loser = win ? R : Z, winner = win ? Z : R; tray.classList.add('off'); bubble.hidden = true; stage.words = []; stage.timeScale = 0.3; stage.lines = 0; stage.fx.inkB = win ? [0.95, 0.69, 0.12] : [0.14, 0.32, 0.78]; const p = loser.headPos(); stage.frameRect(p.x - 230, p.y - 210, p.x + 230, p.y + 250, false, 9); stage.fx.duo = 1; audio.play('hit3'); if (win) audio.play('mog', { gain: 0.8 }); await wait(620); stage.fx.duo = 0; stage.timeScale = 1; stage.flash(0.8); settle(); Z.glitch = 0; loser.mood = 'mogged'; loser.pose.set('mogged'); loser.legT = Math.max(70, loser.legT * 0.72); if (loser === Z) Z.head = 'smile'; winner.pose.set('win'); if (winner === Z) Z.head = 'grin'; stage.setSafe({ t: 128, b: 96 }); stage.frameDuel(false, 6);
    if (win) audio.play('cheer', { delay: 0.1 }); await wait(620); // one clean look at both of them first
    audio.play('stamp'); stage.word(win ? 'MOGGED' : 'GOT MOGGED', 0, -62, { style: 'stamp', size: 150, col: win ? INK.red : INK.blue, dur: 2.3, rot: -0.07 }); stage.shake(0.6); audio.play('bell3', { delay: 0.35 }); if (win) stage.confetti(150); else audio.play('gasp', { delay: 0.2 }); el.append(h('blockquote', { class: `line ${win ? '' : 'them'}` }, o.rivalLook ? (win ? '“Fine. Your edit is better.”' : '“Better luck with the next filter.”') : win ? f.rival.lines.lose : f.rival.lines.win)); await wait(2300);
  }
}
