import { INK, clamp, halftone, poly, shape, type Ctx } from '../core/ink.ts';
import { ART, legFor, totalHeight, type PoseName } from '../core/rig.ts';
import { Actor, type Stage } from '../core/stage.ts';
import { SLOTS, STATS, type HeadId, type Look, type Slot, type Stat, type Vibe } from '../core/types.ts';
import { audio } from '../audio/audio.ts';
import { HEADS, ITEM, ITEMS, RIVALS, VIBES, feet, heightCm, type Item, type RivalDef } from '../game/data.ts';
import { runFight } from '../game/fight.ts';
import { CANCELLED, TOOLS, cancelTool, last, onToolStart, runBlender, runTool } from '../game/minigames.ts';
import { applyBlend, applyEdit, bestFit, blendResult, drip, editResult, has, REMATCH_COST, lookOf, newFight, newRun, nextBout, payout, rematch, rewardsFor, rivalFor, statsOf, takeReward, type Equip, type Fight, type Reward, type Run } from '../game/rules.ts';
import { cleanName, decodeLook, encodeLook, persist, save, type HallEntry } from '../game/state.ts';
import { STAT_NAME, VIBE_COL, icon, statIcon, thumb } from './bits.ts';
import { h, keepFocus, say, screen, wait } from './dom.ts';
import { photoUrl, renderPoster, sharePoster } from './poster.ts';

let stage: Stage; let quit = false; const wide = () => innerWidth >= 900 && innerHeight >= 560, short = () => !wide() && innerWidth > innerHeight && innerHeight < 560;
/** width of the side panel: desktop and phones on their side get one, upright phones get a bottom sheet */
const panel = (w = 430) => (wide() ? w : short() ? Math.round(innerWidth * 0.54) : 0);
const top = () => document.getElementById('top')!;
function topbar(leave: (() => void) | null, label = 'Leave') {
  const m = h('button', { 'aria-label': 'Sound', 'aria-pressed': String(!audio.muted), class: audio.muted ? 'muted' : '', onclick: () => { audio.unlock(); audio.setMuted(!audio.muted); m.classList.toggle('muted', audio.muted); m.setAttribute('aria-pressed', String(!audio.muted)); } }, icon.sound());
  top().replaceChildren(...(leave ? [h('button', { 'aria-label': label, onclick: () => { audio.play('back'); leave(); } }, icon.close())] : []), m);
}
const press = (fn: () => void) => () => { audio.unlock(); audio.play('tap'); fn(); };
const vibe = (v: Vibe) => h('span', { class: 'vibe', style: `--vc:${VIBE_COL[v]}` }, VIBES[v].name);
const tierBar = (v: number) => clamp(v / 110) * 100;

/* ───────────── title ───────────── */
const G = '"League Gothic", Impact, sans-serif';
export async function title(s: Stage): Promise<void> {
  stage = s; for (;;) { const next = await titleOnce(); quit = false; if (next === 'new') await career(null); else if (next === 'continue') await career(save.run); else if (next === 'free') await freestyle(); else if (next === 'hall') await hall(); }
}
function titleOnce(): Promise<'new' | 'continue' | 'free' | 'hall'> {
  document.body.classList.remove('fighting'); topbar(null); const Z = stage.ziad; stage.rival.visible = false; Z.visible = true; Z.x = 0; Z.facing = 1; Z.scale = 1; Z.glitch = 0; stage.setBackdrop('poster'); audio.music('title'); audio.intensity(0.5);
  const fits: Partial<Look>[] = [{ outfit: 'fleece' }, { head: 'side', outfit: 'tux', neck: 'bowtie', hat: 'tophat', prop: 'cane', jaw: 55, guns: 30, aura: 20 }, { head: 'grin', outfit: 'tracksuit', neck: 'cuban', eyewear: 'pixel', prop: 'boombox', guns: 78, jaw: 30, aura: 35 }, { head: 'smile', outfit: 'robe', hat: 'nemes', neck: 'medal', prop: 'lion', jaw: 72, guns: 60, aura: 70 }, { head: 'side', outfit: 'moonsuit', eyewear: 'visor', hat: 'saturn', prop: 'ufo', jaw: 92, guns: 40, aura: 55 }, { head: 'grin', outfit: 'aloha', eyewear: 'blues', hat: 'straw', neck: 'shells', prop: 'surfboard', guns: 20, aura: 12, jaw: 14 }]; const poses: PoseName[] = ['idle', 'fit', 'flex', 'win', 'stare', 'present']; let i = 0;
  const wear = (n: number, snap = false) => { Z.setLook({ head: 'smile', outfit: 'tee', eyewear: '', hat: '', neck: '', prop: '', backdrop: 'studio', height: 0, jaw: 0, guns: 0, aura: 0, ...fits[n] }, snap); Z.pose.set(poses[n]); }; wear(0, true);
  const iv = setInterval(() => { i = (i + 1) % fits.length; wear(i); Z.pose.kick('squash', -2.2); stage.punch(0.5); const p = Z.headPos(); stage.emit('star', p.x, p.y, 10, { cols: [INK.gold, INK.red, INK.white] }); audio.play('camera', { gain: 0.35 }); }, 2600);
  const order: [string, number, number][] = [['chad', -292, 0.72], ['slim', 292, 0.72], ['pete', -500, 0.82], ['cologne', 498, 0.8], ['marmoreo', -716, 0.88], ['catfish', 712, 0.88], ['algorithm', 936, 0.95]];
  stage.extras = order.filter(([id]) => ART.rival[id]).map(([id, x, sc], n) => { const a = new Actor(); a.setRival(id, { ...RIVALS.find((r) => r.id === id)!.stats, height: 0, aura: 0 }); a.x = x; a.scale = sc; a.facing = x > 0 ? -1 : 1; a.pose.set((['fit', 'idle', 'flex', 'stare', 'jaw', 'idle', 'stare'] as PoseName[])[n], true); return a; });
  const layout = () => { const w = wide() || short(), b = (document.querySelector<HTMLElement>('.screen:not(.out) .menu')?.offsetHeight ?? 210) + 34; stage.setSafe(w ? { r: wide() ? Math.min(innerWidth * 0.36, 520) : innerWidth * 0.42, t: 10, b: 10 } : { b, t: 14 }, true); stage.frameRect(-318, -905, 318, 40, true); }; layout(); addEventListener('resize', layout);
  stage.under = (c) => {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `470px ${G}`; const m = c.measureText('ZIAD').width; c.translate(0, -418); c.scale(Math.min(1.1, 630 / m), 1); c.lineJoin = 'round'; c.fillStyle = INK.ink; c.fillText('ZIAD', 8, 9); c.fillStyle = INK.red; c.fillText('ZIAD', 0, 0); c.fillStyle = halftone(c, INK.redDark, 0.13, 13); c.fillText('ZIAD', 0, 0); c.restore();
    c.save(); c.textAlign = 'center'; c.direction = 'rtl'; c.font = '66px Lalezar, sans-serif'; c.fillStyle = INK.ink; c.fillText('زياد ضد الجميع', 0, -806); c.restore();
  };
  stage.over = (c: Ctx, t: number) => {
    c.save(); c.translate(0, -52); c.rotate(-0.045); shape(c, INK.ink, (c) => poly(c, [-330, -48, -356, 0, -330, 50, -290, 40, 290, 40, 330, 50, 356, 0, 330, -48]), 0); shape(c, INK.gold, (c) => poly(c, [-300, -54, 300, -58, 308, 46, -308, 50]), 5); c.fillStyle = halftone(c, INK.red, 0.1, 10); c.fillRect(-300, 14, 600, 32);
    c.font = `112px ${G}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText('VS EVERYBODY').width; c.save(); c.scale(Math.min(1.2, 560 / w), 1); c.fillStyle = INK.ink; c.fillText('VS EVERYBODY', 0, 2); c.restore(); void t; c.restore();
  };
  return new Promise((ok) => {
    const go = (v: 'new' | 'continue' | 'free' | 'hall') => press(() => { clearInterval(iv); removeEventListener('resize', layout); stage.under = stage.over = null; stage.extras = []; ok(v); }); const r = save.run;
    screen('title', h('h1', { class: 'sr' }, 'Ziad vs Everybody'), h('nav', { class: 'menu' }, !r && !save.best ? h('p', { class: 'pitch' }, 'Ziad’s dating photos need work. You’re the editor.') : null, r ? h('button', { class: 'btn main', onclick: go('continue') }, r.pending ? 'Collect your reward' : `Continue: bout ${r.bout + 1}`) : h('button', { class: 'btn main', onclick: go('new') }, 'Fix his photos'), r ? h('button', { class: 'btn alt sm', style: 'grid-column:1/-1', onclick: go('new') }, 'Start over') : null, h('button', { class: 'btn alt', onclick: go('free') }, 'Freestyle'), h('button', { class: 'btn alt', onclick: go('hall') }, 'Hall of Mogs'), save.best ? h('p', null, `Best run: ${save.best} matches`) : null)); layout();
  });
}

/* ───────────── pick a photo ───────────── */
function pick(heading = 'Pick the photo to fix'): Promise<HeadId | null> {
  return new Promise((ok) => {
    topbar(() => ok(null)); const prints = h('div', { class: 'prints' });
    for (const d of HEADS) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); line.setAttribute('viewBox', '0 0 100 125'); line.setAttribute('class', 'cutline'); const P = 'M50 12C70 10 76 30 74 48 73 64 62 74 50 75 38 74 27 64 26 48 24 30 30 10 50 12Z', o = { smile: 'translate(-1 0) scale(.72 .72) translate(17 8)', side: 'translate(6 54) scale(.86 .86) translate(2 0)', grin: 'translate(1 -3) scale(1 1)' }[d.id];
      line.innerHTML = `<defs><mask id="m-${d.id}"><path class="mask" d="${P}" style="fill:none;stroke:#fff;stroke-width:9"/></mask></defs><g transform="${o}"><path d="${P}" mask="url(#m-${d.id})"/><g class="snipper"><g transform="translate(-7 -7) scale(.6)"><g fill="none" stroke="#17120e" stroke-width="2.6"><circle cx="5" cy="6" r="3.4" fill="#e23a26"/><circle cx="5" cy="18" r="3.4" fill="#e23a26"/><path d="M7.5 8L24 17M7.5 16L24 7" stroke-linecap="round"/></g></g></g></g>`;
      const b = h('button', { class: 'print', onclick: async () => { if (prints.classList.contains('busy')) return; audio.unlock(); prints.classList.add('busy'); b.classList.add('cutting'); for (let i = 0; i < 5; i++) { audio.play('snip', { delay: i * 0.18, pitch: 0.95 + i * 0.03 }); } await wait(1020); audio.play('camera'); stage.flash(1); ok(d.id); } }, h('img', { src: photoUrl(d.id), alt: `Ziad, ${d.name}`, width: 640, height: 800, draggable: false }), line, h('h3', null, d.name), h('p', null, d.blurb), h('p', { class: 'perk' }, d.perk)); prints.append(b);
    }
    screen('pick', h('div', { class: 'profile' }, h('b', null, `Ziad, ${feet(heightCm(4))}`), h('span', null, '“Honest about my height.”'), h('em', null, '0 matches')), h('h2', null, heading), prints);
  });
}

/* ───────────── career ───────────── */
function present(run: Run, bout = run.bout) { const Z = stage.ziad; Z.visible = true; Z.scale = 1; Z.facing = 1; Z.x = 0; Z.y = 0; Z.setLook(lookOf(run)); Z.glitch = run.sus / 100; stage.rival.visible = false; void bout; }
async function career(existing: Run | null) {
  let run = existing; if (!run) { const id = await pick(); if (!id) return; run = newRun(id); save.run = run; persist(); present(run); stage.ziad.snap(); stage.setBackdrop(run.equip.backdrop); stage.ziad.pose.v.hy = -620; stage.ziad.pose.set('idle'); setTimeout(() => audio.play('pop', { pitch: 0.7 }), 260); }
  for (;;) {
    if (run.pending) { present(run); stage.ziad.snap(); if (!(await won(run))) return; continue; }
    const rv = rivalFor(run.bout); if (!(await tale(run, rv))) return;
    for (;;) { if (!(await booth(run, rv))) return; const f = newFight(run, rv), r = await arena(f); if (r === 'quit') return; if (r === 'win') { bank(run, f); break; } if (!(await lost(run, f))) return; }
  }
}
/** the win is saved once, before the reward screen, so reloading can neither lose nor repeat it */
function bank(run: Run, f: Fight) {
  const p = payout(f), champ = run.bout === RIVALS.length - 1; run.matches += p.matches; run.pending = { lines: p.lines, rival: f.rival.name, champ }; if (champ) save.champ++;
  save.hall.unshift({ look: lookOf(run), title: `Ziad vs ${f.rival.name}`, sub: champ ? 'Undisputed' : 'Winner by mogging', matches: p.matches, at: Date.now(), foe: f.rival.id }); save.hall.length = Math.min(save.hall.length, 24); save.best = Math.max(save.best, run.matches); persist();
}
async function arena(f: Fight, extra: { rivalLook?: Look; rivalName?: string } = {}): Promise<'win' | 'lose' | 'quit'> {
  quit = false; document.body.classList.add('fighting'); topbar(() => { quit = true; }, 'Leave the fight'); stage.setBackdrop(extra.rivalLook ? 'ring' : f.rival.venue); stage.ziad.setLook(lookOf(f.run), true); const r = await runFight(stage, f, { coach: true, quit: () => quit, ...extra }); document.body.classList.remove('fighting'); return r;
}

/* ───────────── tale of the tape ───────────── */
function tale(run: Run, rv: RivalDef): Promise<boolean> {
  const Z = stage.ziad, R = stage.rival; present(run); audio.music('booth'); stage.setBackdrop(rv.venue); Z.x = -165; R.x = 165; R.visible = true; R.setRival(rv.id, rv.stats); R.mood = 'idle'; Z.pose.set('stare'); R.pose.set('fit');
  const lay = () => { stage.setSafe(panel() ? { r: panel(470), t: 60, b: wide() ? 20 : 8 } : { b: Math.min(innerHeight * 0.52, 430), t: 126 }); stage.frameDuel(); }; lay(); addEventListener('resize', lay); audio.play('bell'); const my = statsOf(run, rv.crowd); const n = run.bout < RIVALS.length ? `Bout ${run.bout + 1} of ${RIVALS.length}` : `Title defence ${run.bout - RIVALS.length + 1}`;
  return new Promise((ok) => {
    const end = (v: boolean) => { removeEventListener('resize', lay); ok(v); }; topbar(() => end(false));
    const row = (s: Stat) => { const a = s === 'height' ? feet(heightCm(my[s])) : String(Math.round(my[s])), b = s === 'height' ? feet(heightCm(rv.stats[s])) : String(rv.stats[s]); return h('div', null, h('b', null, a), h('i', { class: 'l', style: `--v:${tierBar(my[s])}` }), h('span', null, STAT_NAME[s]), h('i', { class: 'r', style: `--v:${tierBar(rv.stats[s])}` }), h('b', null, b)); };
    screen('tape', h('blockquote', { class: 'quote' }, rv.lines.intro), h('div', { class: 'sheet' }, h('p', { style: 'font-weight:750;margin-bottom:6px' }, `${n}. From ${rv.from}.`), h('div', { class: 'names' }, h('b', null, 'Ziad'), h('i', null, 'VS'), h('b', null, rv.name)), h('div', { class: 'vs' }, STATS.map(row)), h('div', { class: 'facts' }, h('p', null, h('b', null, `${rv.gimmick.name}: `), rv.gimmick.text), h('p', null, 'Tonight’s crowd loves ', vibe(rv.crowd), '. Matching clothes count for 60% more Drip.')), h('button', { class: 'btn', style: 'width:100%', onclick: press(() => end(true)) }, 'To the booth')));
  });
}

/* ───────────── booth ───────────── */
function rack(slot: Slot, items: Item[], equip: Equip, onPick: (id: string) => void, crowd: Vibe | null) {
  const r = h('div', { class: 'rack' }); if (slot !== 'outfit' && slot !== 'backdrop') r.append(h('button', { class: 'item none', 'aria-pressed': String(!equip[slot]), onclick: () => onPick('') }, 'None'));
  for (const i of items.filter((i) => i.slot === slot).sort((a, b) => b.drip - a.drip)) r.append(h('button', { class: 'item', 'aria-pressed': String(equip[slot] === i.id), title: i.blurb, onclick: () => onPick(i.id) }, thumb(i.id), h('em', { style: i.vibe && i.vibe === crowd ? 'color:#a82315' : '' }, `+${i.drip}`), h('small', null, i.name))); return r;
}
const SLOT_NAME: Record<Slot, string> = { outfit: 'Outfit', hat: 'Hat', eyewear: 'Eyes', neck: 'Neck', prop: 'Prop', backdrop: 'Scene' };
function frameBooth(tight = false) { stage.setSafe(panel() ? { r: panel(), t: wide() ? 60 : 84, b: 16 } : { b: clamp(innerHeight * 0.49, 345, 424), t: 96 }); if (tight) stage.frameBust(stage.ziad); else stage.frameActor(stage.ziad, 60, 420); }

function booth(run: Run, rv: RivalDef): Promise<boolean> {
  present(run); stage.setBackdrop(run.equip.backdrop); stage.ziad.pose.set('idle'); audio.music('booth'); audio.intensity(0.2); let tab: 'edit' | 'wear' = run.film > 0 ? 'edit' : 'wear', slot: Slot = 'outfit', busy = false; const stylist = run.bout >= 2 || run.owned.length === ITEMS.length;
  /** a finished set deserves a moment */
  const dress = (change: () => void) => { const was = drip(run.equip, rv.crowd).set; change(); const now = drip(run.equip, rv.crowd).set, Z = stage.ziad; Z.setLook(lookOf(run)); stage.setBackdrop(run.equip.backdrop); if (now && (now.vibe !== was?.vibe || now.count > was.count)) { const y = -totalHeight(legFor(run.base.height)) * 0.45; Z.pose.set('present'); setTimeout(() => { if (!busy) Z.pose.set('idle'); }, 1500); stage.words = []; stage.word(now.name.toUpperCase(), 0, y, { style: 'stamp', size: 84, col: VIBE_COL[now.vibe], dur: 1.6, rot: -0.06 }); stage.word(`${now.count} of a kind: +${now.bonus} Drip`, 0, y + 88, { style: 'plain', size: 40, dur: 1.6, rot: 0 }); stage.confetti(50); audio.play('perfect'); audio.play('ooh', { delay: 0.1, gain: 0.7 }); } }; const lay = () => { if (!busy) frameBooth(tab === 'wear' && slot !== 'outfit' && slot !== 'backdrop' && slot !== 'prop'); };
  return new Promise((ok) => {
    let el: HTMLElement; const end = (v: boolean) => { hush(); removeEventListener('resize', lay); persist(); ok(v); }; addEventListener('resize', lay);
    const draw = (fresh = false) => {
      topbar(() => end(false)); lay(); stage.ziad.glitch = run.sus / 100; const my = statsOf(run, rv.crowd), d = drip(run.equip, rv.crowd), owned = run.owned.map((i) => ITEM[i]), film = h('div', { class: 'film', 'aria-label': `${run.film} edits left` }, `${run.film} ${run.film === 1 ? 'edit' : 'edits'} left`);
      const tb = (id: 'edit' | 'wear', t: string) => h('button', { 'aria-pressed': String(tab === id), onclick: press(() => { tab = id; draw(); }) }, t);
      const body = h('div', { class: 'body' });
      if (tab === 'edit') body.append(...(run.bout === 0 && run.film > 2 ? [h('p', { class: 'lesson' }, 'Good edits mog. Sloppy ones look fake.')] : []), h('div', { class: 'tools' }, TOOLS.map((t) => h('button', { class: 'tool', disabled: run.film <= 0, onclick: () => use(t.stat) }, h('h3', null, statIcon(t.stat), t.name), h('div', { class: 'cmp', style: `--v:${tierBar(my[t.stat])};--r:${tierBar(rv.stats[t.stat])}` }, h('i'), h('u')), h('div', { class: 'n' }, h('b', null, t.stat === 'height' ? feet(heightCm(my.height)) : `${t.short} ${Math.round(my[t.stat])}`), h('b', null, t.stat === 'height' ? feet(heightCm(rv.stats.height)) : String(rv.stats[t.stat]))))), h('button', { class: 'tool slim', disabled: run.film <= 0 || run.sus <= 0, onclick: blend }, h('h3', null, icon.brush(), 'The Blender'), h('p', null, run.sus > 0 ? 'Rub out the evidence. Costs an edit, cuts Sus.' : 'Nothing to hide yet.'))));
      else {
        const it = ITEM[run.equip[slot]], rk = rack(slot, owned, run.equip, (id) => { audio.play('select'); stage.ziad.pose.kick('squash', -1.6); dress(() => { run.equip[slot] = id; }); draw(); }, rv.crowd); const sl = h('div', { class: 'slots', role: 'group' }, SLOTS.map((s) => h('button', { 'aria-pressed': String(slot === s), onclick: press(() => { slot = s; draw(); }) }, SLOT_NAME[s])));
        body.append(sl, rk, h('p', { class: 'desc' }, it ? [h('b', null, `${it.name}. `), it.blurb, ' ', it.vibe ? vibe(it.vibe) : null] : 'Nothing on.'), h('p', { class: 'setline' }, h('span', null, `Drip ${d.total} vs ${rv.stats.drip}`), setPips(run.equip, d.set), d.crowd ? h('span', null, `Crowd +${d.crowd}`) : null));
      }
      const sus = h('div', { class: 'susbox' }, h('span', null, h('b', null, 'Sus'), h('b', null, run.sus < 25 ? 'Looks legit' : run.sus < 50 ? 'Zoomed in twice' : run.sus < 75 ? 'Reverse image searching' : 'The ref is squinting')), h('div', { class: `bar mini sus ${run.sus >= 70 ? 'hot' : ''}` }, h('i', { style: `width:${run.sus}%` })));
      const kids = [h('header', null, h('p', { class: 'bout' }, `vs ${rv.name}`, h('small', null, `${run.matches} ${run.matches === 1 ? 'match' : 'matches'}`)), sus), h('div', { class: 'sheet' }, h('div', { class: 'tabs', role: 'group' }, tb('edit', 'Edit'), tb('wear', 'Wardrobe'), film), body, h('div', { class: 'row' }, tab === 'wear' && stylist ? h('button', { class: 'btn alt', style: 'flex:.8', onclick: press(() => { stage.ziad.pose.kick('squash', -2); dress(() => { run.equip = bestFit(run, rv.crowd); }); draw(); }) }, 'Dress me') : null, h('button', { class: `btn ${run.film > 0 ? 'alt' : ''}`, onclick: press(() => end(true)) }, 'Fight')))];
      if (fresh || !el?.isConnected) el = screen('booth', ...kids); else { const sc = el.querySelector('.rack')?.scrollLeft ?? 0, st = el.querySelector('.body')?.scrollTop ?? 0; keepFocus(() => el.replaceChildren(...kids)); const r = el.querySelector('.rack'); if (r) r.scrollLeft = sc; const b = el.querySelector('.body'); if (b) b.scrollTop = st; }
    };
    const use = async (stat: Stat) => {
      if (busy || run.film <= 0) return; busy = true; hush(); audio.unlock(); audio.play('select'); const t = TOOLS.find((x) => x.stat === stat)!; topbar(cancelTool, 'Put the tool down'); onToolStart(() => topbar(null)); const how = screen('mini', h('p', { class: 'tiphow' }, h('b', null, `${t.name}. `), t.how, ' ', h('kbd', null, `(${t.keys})`))); stage.setSafe({ t: 60, b: 84 }); audio.intensity(0.6); say(t.how); await wait(260);
      const score = await runTool(stage, stat, run.base[stat], (has(run, 'steady') ? 1.3 : 1) * (run.head === 'grin' ? 1.2 : 1)); if (score === CANCELLED) { how.remove(); present(run); stage.ziad.pose.set('idle'); busy = false; draw(true); return; } const e = editResult(run, stat, score), was = run.base[stat]; applyEdit(run, stat, e); const got = EDIT_MATCHES[e.grade]; run.matches += got; save.best = Math.max(save.best, run.matches); persist(); how.remove(); const Z = stage.ziad; Z.setLook(lookOf(run)); Z.pose.set(stat === 'guns' ? 'flex' : stat === 'height' ? 'tower' : 'fit'); frameBooth(); const p = { x: 0, y: -totalHeight(legFor(run.base.height)) * 0.52 };
      audio.play('stamp'); stage.shake(0.35); stage.word(e.grade, p.x, p.y, { style: 'stamp', size: 104, col: { FLAWLESS: INK.goldDark, CLEAN: INK.green, DECENT: INK.blue, BOTCHED: INK.red }[e.grade], dur: 2, rot: -0.08 }); stage.word(stat === 'height' ? `${feet(heightCm(was))} → ${feet(heightCm(run.base.height))}` : `+${e.gain} ${STAT_NAME[stat]}`, p.x, p.y + 122, { style: 'plain', size: 56, col: INK.gold, dur: 2, rot: 0 }); stage.word(`+${e.sus} Sus`, p.x, p.y + 188, { style: 'plain', size: 44, col: '#c9a3e6', dur: 2, rot: 0 }); const why = screen('mini', h('p', { class: 'tiphow' }, last.note)); say(`${e.grade}. ${STAT_NAME[stat]} up ${e.gain}. Sus up ${e.sus}.`); if (e.grade === 'FLAWLESS') { stage.confetti(60); audio.play('ooh', { delay: 0.15 }); } audio.intensity(0.2); await wait(1650); why.remove(); Z.pose.set('idle'); busy = false; if (run.film <= 0) tab = 'wear'; draw(true); ping(lookOf(run), e.grade === 'BOTCHED', got);
    };
    const blend = async () => {
      if (busy || run.film <= 0) return; busy = true; hush(); audio.unlock(); audio.play('select'); topbar(cancelTool, 'Put the tool down'); onToolStart(() => topbar(null)); const how = screen('mini', h('p', { class: 'tiphow' }, h('b', null, 'The Blender. '), 'Rub out every glitch before time runs out. ', h('kbd', null, '(Tap space)'))); stage.setSafe({ t: 60, b: 84 }); audio.intensity(0.6); await wait(260);
      const rubbed = await runBlender(stage, has(run, 'steady') ? 1.3 : 1); if (rubbed === CANCELLED) { how.remove(); present(run); busy = false; draw(true); return; } const e = blendResult(rubbed), was = run.sus; applyBlend(run, e.cut); persist(); how.remove(); frameBooth(); const y = -totalHeight(legFor(run.base.height)) * 0.52; audio.play('stamp'); stage.word(e.grade, 0, y, { style: 'stamp', size: 104, col: e.cut > 30 ? INK.green : INK.blue, dur: 1.6, rot: 0.1 }); stage.word(`−${was - run.sus} Sus`, 0, y + 122, { style: 'plain', size: 56, col: '#c9a3e6', dur: 1.8, rot: 0 }); stage.ziad.glitch = run.sus / 100; const why = screen('mini', h('p', { class: 'tiphow' }, last.note)); say(`Sus down ${was - run.sus}.`); audio.intensity(0.2); await wait(1400); why.remove(); busy = false; if (run.film <= 0) tab = 'wear'; draw(true);
    };
    draw(true);
  });
}

/* ───────────── results ───────────── */
const FEED: [(l: Look) => boolean, string][] = [
  [(l) => l.height > 20, '“wait how tall ARE you”'], [(l) => l.height > 45, '“can you reach something for me”'], [(l) => l.height > 60, '“I can see you from my flat”'], [(l) => l.height > 30, '“do planes have to go round you”'],
  [(l) => l.jaw > 24, '“is that jaw structural?”'], [(l) => l.jaw > 44, '“do you moisturise the marble”'], [(l) => l.jaw > 10 && l.jaw < 26, '“is your chin… plywood”'], [(l) => l.jaw > 64, '“how much is the jaw worth”'],
  [(l) => l.guns > 36, '“what happened to your sleeves”'], [(l) => l.guns > 24, '“can you open this jar”'], [(l) => l.guns > 60, '“which one of you is the arms”'],
  [(l) => l.aura > 28, '“ok the lighting is insane”'], [(l) => l.aura > 50, '“why are there beams coming off you”'], [(l) => l.prop === 'lion', '“who is the lion”'], [(l) => l.prop === 'falcon', '“say hi to Kevin for me”'], [(l) => l.prop === 'ufo', '“is that thing registered”'], [(l) => l.prop === 'surfboard', '“that board is bone dry”'], [(l) => l.prop === 'boombox', '“I can hear this photo”'],
  [(l) => l.backdrop === 'yacht', '“whose boat is that”'], [(l) => l.backdrop === 'moon', '“says you’re 384,400 km away”'], [(l) => l.backdrop === 'palms', '“that sunset is working overtime”'], [(l) => l.hat === 'nemes', '“ok your majesty”'], [(l) => l.hat === 'crown', '“is the crown real”'], [(l) => l.outfit === 'puffer', '“is there a person in there”'], [(l) => l.outfit === 'fleece', '“nice quarter-zip”'], [(l) => l.eyewear === 'blues', '“the shades. THE SHADES.”'],
  [() => true, '“my mum wants to meet you”'], [() => true, '“I showed my group chat”'], [() => true, '“what filter is this. be honest”'],
];
/** what people say when an edit didn't quite land */
const DOUBTS = ['“why is the door behind you bent”', '“what filter is this. be honest”', '“your elbow is see-through”', '“is that wall supposed to curve”', '“did you use the free trial”', '“zoomed in. I have questions”'];
const EDIT_MATCHES = { FLAWLESS: 8, CLEAN: 5, DECENT: 2, BOTCHED: 0 }; const heard: string[] = [];
function pickLine(l: Look, doubt = false): string { const specific = FEED.slice(0, -3).filter(([ok]) => ok(l)).map((x) => x[1]), pool = (doubt ? DOUBTS : specific.length ? specific : FEED.slice(-3).map((x) => x[1])), fresh = pool.filter((t) => !heard.includes(t)), t = (fresh.length ? fresh : pool)[(Math.random() * (fresh.length || pool.length)) | 0]; heard.push(t); if (heard.length > 10) heard.shift(); return t; }
const hush = () => document.querySelector('.ping')?.remove();
/** a match slides into his messages after each edit */
function ping(l: Look, doubt: boolean, got: number) {
  hush(); const t = pickLine(l, doubt), n = NAMES[(Math.random() * NAMES.length) | 0], el = h('div', { class: 'ping' }, h('p', null, h('b', null, `${n} `), t), got ? h('em', null, `+${got} ${got === 1 ? 'match' : 'matches'}`) : null); document.body.append(el); audio.play('match', { gain: 0.7 }); say(`${n}: ${t}`); setTimeout(() => el.remove(), 4200);
}
/** progress towards a wardrobe set, as three pips */
function setPips(e: Equip, set: ReturnType<typeof drip>['set']) {
  if (set) return h('span', { class: 'pips on', style: `--vc:${VIBE_COL[set.vibe]}` }, h('i'), h('i'), h('i'), `${set.name} +${set.bonus}`); const n: Partial<Record<Vibe, number>> = {}; for (const s of SLOTS) { const v = ITEM[e[s]]?.vibe; if (v) n[v] = (n[v] ?? 0) + 1; }
  const top = (Object.entries(n) as [Vibe, number][]).sort((a, b) => b[1] - a[1])[0]; return top ? h('span', { class: 'pips', style: `--vc:${VIBE_COL[top[0]]}` }, [0, 1, 2].map((i) => h('i', { class: i < top[1] ? 'f' : '' })), `${VIBES[top[0]].name} ${top[1]} of 3`) : h('span', null, 'Wear 3 of one style for a set');
}
const NAMES = ['Nour', 'Sofia', 'Jess', 'Amira', 'Lena', 'Maya', 'Priya', 'Chloe', 'Salma', 'Ines'];
async function won(run: Run): Promise<boolean> {
  const pd = run.pending!, champ = pd.champ, rw = rewardsFor(run), entry: HallEntry = { look: lookOf(run), title: `Ziad vs ${pd.rival}`, sub: champ ? 'Undisputed' : 'Winner by mogging', matches: pd.lines.reduce((a, l) => a + l[1], 0), at: Date.now(), foe: RIVALS[run.bout]?.id ?? rivalFor(run.bout).id }; stage.ziad.glitch = 0; stage.words = []; audio.play('win'); audio.music('booth'); stage.setSafe({}); stage.frameActor(stage.ziad, 80, 500);
  const feed = [pickLine(entry.look), pickLine(entry.look)], nm = [...NAMES].sort(() => Math.random() - 0.5), total = h('span', null, String(run.matches - entry.matches));
  const w = await new Promise<Reward | null>((ok) => {
    topbar(() => ok(null)); const card = (r: Reward) => r.kind === 'item' ? h('button', { class: `rew ${r.item.rarity}`, onclick: press(() => ok(r)) }, thumb(r.item.id), h('h3', null, r.item.name), h('p', { class: 'r' }, `${SLOT_NAME[r.item.slot]}, +${r.item.drip} Drip`), h('p', null, r.item.vibe ? vibe(r.item.vibe) : null, r.item.rarity === 'legendary' ? ' Legendary' : '')) : r.kind === 'perk' ? h('button', { class: 'rew', onclick: press(() => ok(r)) }, h('div', { class: 'seal' }, icon.star()), h('h3', null, r.perk.name), h('p', null, r.perk.text)) : h('button', { class: 'rew', onclick: press(() => ok(r)) }, h('div', { class: 'seal' }, icon.film()), h('h3', null, 'Delete the evidence'), h('p', null, 'Sus back to zero.'));
    screen('result', h('div', { class: 'slip' }, h('h2', null, champ ? 'Everybody. Mogged.' : `${pd.rival}: mogged`), h('div', { class: 'tally' }, pd.lines.map((l, i) => h('div', { style: `--i:${i}` }, h('span', null, l[0]), h('b', null, `+${l[1]}`))), h('div', { class: 'tot', style: `--i:${pd.lines.length}` }, h('span', null, 'Matches'), total)), h('div', { class: 'feed' }, feed.map((t, i) => h('p', { style: `--i:${i}` }, h('b', null, `${nm[i]} `), t))), h('h3', { style: 'font-size:1.7rem' }, 'Take one'), h('div', { class: 'rewards' }, rw.map(card)))); audio.play('match', { delay: 0.6 }); audio.play('match', { delay: 0.95, pitch: 1.12 });
    const from = run.matches - entry.matches, t0 = performance.now(), iv = setInterval(() => { const p = clamp((performance.now() - t0 - 350) / 1100); total.textContent = String(Math.round(from + entry.matches * (1 - Math.pow(1 - p, 3)))); if (p >= 1 || !total.isConnected) clearInterval(iv); }, 40);
  });
  if (!w) return false; takeReward(run, w); if (w.kind === 'item') run.equip[w.item.slot] = w.item.id; run.pending = null; entry.look = lookOf(run); if (save.hall[0]?.title === entry.title) save.hall[0].look = entry.look; nextBout(run); persist(); audio.play('match');
  if (w.kind === 'item') await tryOn(run, w.item);
  return await posterScreen(entry, champ ? 'Undisputed' : null, champ ? 'Defend the title' : `Next: ${rivalFor(run.bout).name}`);
}
/** look at him now */
async function tryOn(run: Run, it: Item) {
  topbar(null); screen('mini', h('p', { class: 'tiphow big' }, h('b', null, `${it.name}. `), it.blurb)); const Z = stage.ziad; Z.setLook(lookOf(run)); Z.glitch = 0; Z.pose.set('present'); Z.pose.kick('squash', -2.6); stage.rival.visible = false; stage.setBackdrop(run.equip.backdrop); stage.setSafe({ t: 60, b: 90 }); stage.frameActor(Z, 60, 420); stage.punch(0.6); audio.play('camera'); const p = Z.headPos(); stage.emit('star', p.x, p.y + 120, 14, { cols: [INK.gold, INK.white, INK.red] }); await wait(1700);
}
async function posterScreen(e: HallEntry, heading: string | null, next: string, to?: string): Promise<boolean> {
  if (heading) { stage.confetti(220); audio.play('cheer'); audio.play('win'); } const cv = await renderPoster({ look: e.look, title: e.title.toUpperCase(), kicker: e.sub.toUpperCase(), pose: (e.pose as PoseName) ?? 'win', head: e.head ?? 'grin', foot: e.matches ? `${e.matches} new matches` : undefined, foe: e.foe, foeLook: e.foeLook });
  return new Promise((ok) => {
    topbar(() => ok(false)); const note = h('p', { class: 'note', role: 'status' }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Fight poster: ${e.title}`); audio.play('stamp', { delay: 0.15 });
    screen('result', h('div', { class: 'posterwrap' }, heading ? h('h2', null, heading) : null, cv, note, h('div', { class: 'row' }, h('button', { class: 'btn alt', onclick: press(async () => { const r = await sharePoster(cv, 'ziad-vs-everybody', shareLink(e.look)); note.textContent = r === 'saved' ? 'Poster saved.' : r === 'shared' ? 'Sent.' : r === 'cancelled' ? '' : 'That didn’t go through. Try again.'; }) }, 'Save poster'), h('button', { class: `btn ${to !== undefined ? '' : 'alt'}`, onclick: press(() => sign(e.look, note)) }, to !== undefined ? (to ? `Send it back to ${to}` : 'Send it back') : 'Challenge a friend')), h('div', { class: 'row' }, h('button', { class: `btn ${to !== undefined ? 'alt' : ''}`, onclick: press(() => ok(true)) }, next))));
  });
}
const shareLink = (l: Look) => ({ url: `${location.origin}${location.pathname}#vs=${encodeLook(l, save.me ?? '')}`, text: 'I fixed Ziad’s photo. Out-mog this:' });
/** ask who it's from, then send the link: the whole build lives in the URL */
function sign(l: Look, note: HTMLElement) {
  const old = document.querySelector<HTMLInputElement>('.sign input'); if (old) { old.focus(); return; }
  const inp = h('input', { type: 'text', maxlength: '16', value: save.me ?? '', placeholder: 'Your first name', autocomplete: 'given-name', 'aria-label': 'Your first name, shown to whoever opens the link' }), form = h('form', { class: 'sign' }, inp, h('button', { class: 'btn sm', type: 'submit' }, 'Send'));
  inp.onkeydown = (e) => e.stopPropagation(); form.onsubmit = (e) => { e.preventDefault(); audio.play('tap'); save.me = cleanName(inp.value); persist(); void send(l).then((t) => { note.textContent = t; if (t) form.remove(); }); }; note.textContent = ''; note.before(form); inp.focus();
}
async function send(l: Look): Promise<string> {
  const { url, text } = shareLink(l); if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ title: 'Ziad vs Ziad', text, url }); return 'Challenge sent.'; } catch (e) { if ((e as Error).name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(url); return 'Link copied. Whoever opens it fights this Ziad.'; } catch { prompt('Copy this challenge link', url); return ''; }
}
function lost(run: Run, f: Fight): Promise<boolean> {
  stage.words = []; audio.play('lose'); audio.music('booth'); const over = run.bout >= RIVALS.length, had = run.matches; if (over) save.run = null; else rematch(run); save.best = Math.max(save.best, had); persist(); stage.setSafe(panel() ? { r: panel(520), t: 40 } : { b: innerHeight * 0.42, t: 60 }); stage.frameDuel();
  const worst = STATS.reduce((a, s) => (f.rival.stats[s] - f.my[s] > f.rival.stats[a] - f.my[a] ? s : a), 'height' as Stat), paid = had - run.matches;
  return new Promise((ok) => { const go = (v: boolean) => ok(v); topbar(() => go(false)); screen('result aside', h('div', { class: 'slip lost' }, h('h2', null, over ? 'Dethroned' : 'Got mogged'), h('p', null, over ? `${run.bout - RIVALS.length} title ${run.bout - RIVALS.length === 1 ? 'defence' : 'defences'}. Final count: ${had} matches.` : `${f.rival.name} had ${Math.max(1, Math.round(f.rEgo))} ego left. Work on ${STAT_NAME[worst]}.`), h('button', { class: 'btn', onclick: press(() => go(!over)) }, over ? 'Back to the title' : 'Rematch, +2 edits'), over ? null : h('p', { style: 'font-weight:700' }, paid ? `${paid} people unmatched. ${run.matches} left.` : 'Nobody left to unmatch.'))); });
}

/* ───────────── freestyle ───────────── */
const PNAMES: [PoseName, string][] = [['idle', 'Casual'], ['flex', 'Flex'], ['win', 'Victory'], ['fit', 'Fit check'], ['stare', 'Stare'], ['tower', 'Look down'], ['jaw', 'Jawline'], ['present', 'Ta-da'], ['humble', 'Humble']];
async function freestyle() {
  const blank: Look = { head: 'smile', outfit: 'fleece', eyewear: '', hat: '', neck: '', prop: '', backdrop: 'studio', height: 0, jaw: 0, guns: 0, aura: 0 }; const L: Look = save.free ?? { ...blank }; stage.ziad.glitch = 0; let tab: 'body' | 'wear' | 'pose' = 'body', slot: Slot = 'outfit', pose: PoseName = 'idle', head = 'Ziad', el: HTMLElement; const Z = stage.ziad; stage.rival.visible = false; Z.visible = true; Z.x = 0; Z.scale = 1; Z.facing = 1; Z.setLook(L); Z.pose.set(pose); stage.setBackdrop(L.backdrop); audio.music('booth'); audio.intensity(0.5);
  const pick1 = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
  const shuffle = () => { L.head = pick1(HEADS).id; for (const s of SLOTS) { const o = ITEMS.filter((i) => i.slot === s); L[s] = s !== 'outfit' && s !== 'backdrop' && Math.random() < 0.2 ? '' : pick1(o).id; } for (const k of ['height', 'jaw', 'guns', 'aura'] as const) L[k] = Math.round(Math.pow(Math.random(), 1.3) * 105); pose = pick1(PNAMES)[0]; Z.pose.set(pose); };
  if (!save.free) shuffle();
  await new Promise<void>((ok) => {
    const lay = () => frameBooth(tab === 'wear' && ['hat', 'eyewear', 'neck'].includes(slot)); addEventListener('resize', lay); const end = () => { gone = true; removeEventListener('resize', lay); save.free = L; persist(); ok(); };
    const draw = () => {
      save.free = L; persist(); topbar(end, 'Back to title'); Z.setLook(L); stage.setBackdrop(L.backdrop); lay(); const body = h('div', { class: 'body' }), eq = L as unknown as Equip; const tb = (id: typeof tab, t: string) => h('button', { 'aria-pressed': String(tab === id), onclick: press(() => { tab = id; draw(); }) }, t);
      if (tab === 'body') body.append(h('div', { class: 'sliders' }, (['height', 'jaw', 'guns', 'aura'] as const).map((s) => { const out = h('output', null, s === 'height' ? feet(heightCm(L.height)) : String(L[s])), inp = h('input', { type: 'range', min: '0', max: '110', value: String(L[s]), 'aria-label': STAT_NAME[s], style: `--p:${L[s] / 1.1}` }); inp.oninput = () => { L[s] = +inp.value; inp.style.setProperty('--p', String(L[s] / 1.1)); out.textContent = s === 'height' ? feet(heightCm(L.height)) : inp.value; Z.setLook(L); lay(); }; inp.onchange = () => persist(); return h('label', null, STAT_NAME[s], inp, out); })), h('div', { class: 'chips three', role: 'group', 'aria-label': 'Photo' }, HEADS.map((d) => h('button', { 'aria-pressed': String(L.head === d.id), onclick: press(() => { L.head = d.id; draw(); Z.pose.kick('head', 6); }) }, { smile: 'Smile', side: 'Side-eye', grin: 'Grin' }[d.id]))));
      else if (tab === 'wear') { const it = ITEM[L[slot]], d = drip(eq); body.append(h('div', { class: 'slots', role: 'group' }, SLOTS.map((s) => h('button', { 'aria-pressed': String(slot === s), onclick: press(() => { slot = s; draw(); }) }, SLOT_NAME[s]))), rack(slot, ITEMS, eq, (id) => { L[slot] = id; audio.play('select'); Z.pose.kick('squash', -1.6); draw(); }, null), h('p', { class: 'desc' }, it ? [h('b', null, `${it.name}. `), it.blurb] : 'Nothing on.'), h('p', { class: 'setline' }, `Drip ${d.total}`, d.set ? h('span', null, `${d.set.name} set +${d.set.bonus}`) : null)); }
      else { const inp = h('input', { type: 'text', maxlength: '22', value: head, 'aria-label': 'Poster headline' }); inp.oninput = () => { head = inp.value; }; inp.onkeydown = (e) => e.stopPropagation(); body.append(h('label', { class: 'field' }, 'Poster headline', inp), h('div', { class: 'chips' }, PNAMES.map(([p, n]) => h('button', { 'aria-pressed': String(pose === p), onclick: press(() => { pose = p; Z.pose.set(p); draw(); }) }, n)))); }
      const kids = [h('div', { class: 'sheet' }, h('div', { class: 'tabs', role: 'group' }, tb('body', 'Body'), tb('wear', 'Wardrobe'), tb('pose', 'Poster')), body, h('div', { class: 'row' }, h('button', { class: 'btn alt', onclick: press(() => { shuffle(); Z.pose.kick('squash', -2.4); stage.punch(0.6); audio.play('camera'); draw(); }) }, 'Shuffle'), h('button', { class: 'btn', onclick: press(print) }, 'Print poster')))];
      if (!el?.isConnected || el.classList.contains('out')) el = screen('booth free', ...kids); else { const sc = el.querySelector('.rack')?.scrollLeft ?? 0; keepFocus(() => el.replaceChildren(...kids)); const r = el.querySelector('.rack'); if (r) r.scrollLeft = sc; }
    };
    let printing = false, gone = false; const print = async () => { if (printing) return; printing = true; save.free = L; const e: HallEntry = { look: { ...L }, title: (head.trim() || 'Ziad').slice(0, 22), sub: 'One night only', matches: 0, at: Date.now(), pose, head: L.head }; const cv = await renderPoster({ look: e.look, title: e.title.toUpperCase(), kicker: e.sub.toUpperCase(), pose }); printing = false; if (gone) return; let hung = false; topbar(draw); const note = h('p', { class: 'note', role: 'status' }); audio.play('stamp'); screen('result', h('div', { class: 'posterwrap' }, cv, note, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: press(async () => { const r = await sharePoster(cv, 'ziad-poster', shareLink(L)); note.textContent = r === 'saved' ? 'Poster saved.' : r === 'shared' ? 'Sent.' : r === 'cancelled' ? '' : 'That didn’t go through. Try again.'; }) }, 'Save poster'), h('button', { class: 'btn alt', onclick: press(() => sign({ ...L }, note)) }, 'Challenge a friend')), h('div', { class: 'row' }, h('button', { class: 'btn alt', onclick: press(() => { if (hung) return; hung = true; save.hall.unshift(e); save.hall.length = Math.min(24, save.hall.length); persist(); note.textContent = 'Hung in the Hall of Mogs.'; }) }, 'Hang it up'), h('button', { class: 'btn alt', onclick: press(draw) }, 'Keep editing')))); };
    draw();
  });
}

/* ───────────── hall ───────────── */
async function hall() {
  for (;;) {
    const e = await new Promise<HallEntry | null>((ok) => {
      topbar(() => ok(null), 'Back to title'); const wall = h('div', { class: 'wall' }); screen('hall', h('h2', null, 'Hall of Mogs'), h('p', null, save.hall.length ? `${save.hall.length} ${save.hall.length === 1 ? 'poster' : 'posters'}. Titles won: ${save.champ}.` : 'No posters yet. Win a fight or print one in Freestyle.'), wall, h('button', { class: 'btn alt', onclick: press(() => ok(null)) }, 'Back'));
      void (async () => { for (const x of save.hall) { const b = h('button', { 'aria-label': x.title, onclick: press(() => ok(x)) }); wall.append(b); try { b.append(await renderPoster({ look: x.look, title: x.title.toUpperCase(), kicker: x.sub.toUpperCase(), pose: (x.pose as PoseName) ?? 'win', head: x.head ?? 'grin', width: 380, foe: x.foe, foeLook: x.foeLook })); } catch { b.remove(); } if (!wall.isConnected) return; await wait(16); } })();
    });
    if (!e) return; if (!(await posterScreen(e, null, 'Back to the wall'))) return;
  }
}

/* ───────────── challenge links ───────────── */
function reveal(l: Look, name: string): Promise<boolean> {
  return new Promise((ok) => {
    const Z = stage.ziad; stage.rival.visible = false; Z.visible = true; Z.x = 0; Z.facing = 1; Z.scale = 1; Z.glitch = 0; Z.setLook(l, true); Z.pose.set('win'); stage.setBackdrop(l.backdrop); audio.music('booth'); const lay = () => { stage.setSafe(short() ? { r: panel(), t: 10, b: 10 } : wide() ? { t: 60, b: 190 } : { t: 70, b: 210 }, true); stage.frameActor(Z, 50, 430, true); }; lay(); addEventListener('resize', lay); const end = (v: boolean) => { removeEventListener('resize', lay); ok(v); }; topbar(() => end(false), 'Back to title');
    setTimeout(() => { stage.confetti(90); audio.play('camera'); }, 350); screen('reveal', h('div', { class: 'sheet' }, h('h2', null, name ? `${name} made this Ziad` : 'A friend made this Ziad'), h('p', null, `${feet(heightCm(l.height))}. Jaw ${l.jaw}. Guns ${l.guns}. Aura ${l.aura}. Think you can out-mog that?`), h('button', { class: 'btn', onclick: press(() => end(true)) }, 'Out-mog it')));
  });
}
export async function challenge(s: Stage, code: string): Promise<boolean> {
  stage = s; const c = decodeLook(code); if (!c) return false; const Z = stage.ziad; if (!(await reveal(c.look, c.name))) return true; const head = await pick('Now fix a better one'); if (!head) return true; const run = newRun(head); run.film = 6; run.owned = ITEMS.map((i) => i.id); for (const k of ['height', 'jaw', 'guns', 'aura'] as Stat[]) run.base[k] += 14;
  const their = { height: c.look.height, jaw: c.look.jaw, guns: c.look.guns, aura: c.look.aura, drip: drip(c.look as unknown as Equip).total }, sum = STATS.reduce((a, k) => a + their[k], 0), order = [...STATS].sort((a, b) => their[b] - their[a]);
  const rv: RivalDef = { id: 'challenger', name: c.name ? `${c.name}’s Ziad` : 'Their Ziad', nick: 'Uploaded from another phone', from: 'the group chat', stats: their, ego: Math.round(120 + sum * 0.22), base: 15 + Math.round(sum / 90), crowd: 'money', venue: 'ring', gimmick: { name: 'Mirror Match', text: 'He is also Ziad.' }, lines: { intro: '', win: '', lose: '' }, plan: [order[0], order[1], order[0], order[2], order[3]] };
  present(run); Z.snap(); Z.pose.v.hy = -620; for (;;) { if (!(await booth(run, rv))) return true; const f = newFight(run, rv), r = await arena(f, { rivalLook: c.look, rivalName: rv.name }); if (r === 'quit') return true; if (r === 'win') { const e: HallEntry = { look: lookOf(run), title: c.name ? `Ziad vs ${c.name}’s Ziad` : 'Ziad vs Ziad', sub: 'Winner by mogging', matches: 0, at: Date.now(), foeLook: c.look }; save.hall.unshift(e); save.hall.length = Math.min(24, save.hall.length); persist(); await posterScreen(e, 'Ziad beats Ziad', 'Back to the title', c.name); return true; }
    audio.play('lose'); const again = await new Promise<boolean>((ok) => { topbar(() => ok(false)); screen('result', h('div', { class: 'slip lost' }, h('h2', null, 'Out-Ziaded'), h('p', null, `${rv.name} had ${Math.max(1, Math.round(f.rEgo))} ego left.`), h('button', { class: 'btn', onclick: press(() => ok(true)) }, 'Rematch, +2 edits'))); }); if (!again) return true; run.film += 2; run.sus = 0; }
}

