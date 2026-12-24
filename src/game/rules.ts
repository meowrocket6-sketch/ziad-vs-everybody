/** Pure game logic: no DOM, no audio. The UI and the balance simulator both run on this. */
import type { HeadId, Look, Slot, Stat, Stats, Vibe } from '../core/types.ts';
import { SLOTS, STATS } from '../core/types.ts';
import { HEADS, ITEM, ITEMS, PERKS, RIVALS, VIBES, type Item, type Perk, type RivalDef } from './data.ts';

export type Quality = 'miss' | 'good' | 'perfect';
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ───────────── run state ───────────── */
export type Equip = Record<Slot, string>;
export interface Run {
  head: HeadId; base: Stats; // drip here is always 0: it comes from clothes
  equip: Equip; owned: string[]; perks: string[];
  sus: number; bout: number; losses: number; matches: number; film: number; wins: number;
  shots: Partial<Record<Stat, number>>; // edits made per stat this run (tools get touchier)
  seed: number;
  /** a win whose reward hasn't been taken yet (survives reloads) */
  pending?: { lines: [string, number][]; rival: string; champ: boolean } | null;
}
export const FILM = 3;
/** losing on the main card costs matches, never the run; title defences are sudden death */
export const REMATCH_COST = 30, REMATCH_FILM = 2, COUNTER = 0.75;
export function rematch(r: Run) { r.losses++; r.matches = Math.max(0, r.matches - REMATCH_COST); r.film += REMATCH_FILM; r.sus = Math.max(0, r.sus - 25); }
export function newRun(head: HeadId, seed = (Math.random() * 1e9) | 0): Run {
  const h = HEADS.find((x) => x.id === head)!;
  return {
    head, base: { height: 4, jaw: 2, guns: 4, drip: 0, aura: 2, ...Object.fromEntries(Object.entries(h.start).map(([k, v]) => [k, v! + 3])) } as Stats,
    equip: { outfit: head === 'side' ? 'tee' : 'fleece', hat: '', eyewear: '', neck: '', prop: '', backdrop: 'studio' },
    owned: ITEMS.filter((i) => i.starter).map((i) => i.id), perks: [], sus: 0, bout: 0, losses: 0, matches: 0, film: FILM + 1, wins: 0, shots: {}, seed,
  };
}
export const has = (r: Run, p: string) => r.perks.includes(p);
export const filmPerBout = (r: Run) => FILM + (has(r, 'rolls') ? 1 : 0);

/* ───────────── drip ───────────── */
export interface DripInfo { total: number; base: number; set: { vibe: Vibe; count: number; bonus: number; name: string } | null; crowd: number }
export function drip(equip: Equip, crowd?: Vibe | null): DripInfo {
  const items = SLOTS.map((s) => ITEM[equip[s]]).filter(Boolean) as Item[];
  const base = items.reduce((a, i) => a + i.drip, 0);
  const n: Partial<Record<Vibe, number>> = {}; for (const i of items) if (i.vibe) n[i.vibe] = (n[i.vibe] ?? 0) + 1;
  const top = (Object.entries(n) as [Vibe, number][]).sort((a, b) => b[1] - a[1])[0];
  const set = top && top[1] >= 3 ? { vibe: top[0], count: top[1], bonus: [0, 0, 0, 8, 15, 24, 36][top[1]], name: VIBES[top[0]].set } : null;
  const crowdPts = crowd ? items.filter((i) => i.vibe === crowd).reduce((a, i) => a + i.drip, 0) : 0;
  return { total: base + (set?.bonus ?? 0) + Math.round(crowdPts * 0.6), base, set, crowd: Math.round(crowdPts * 0.6) };
}
export const statsOf = (r: Run, crowd?: Vibe | null): Stats => ({ ...r.base, drip: drip(r.equip, crowd).total });
export const lookOf = (r: Run): Look => ({ head: r.head, ...r.equip, height: r.base.height, jaw: r.base.jaw, guns: r.base.guns, aura: r.base.aura });

/* ───────────── booth edits ───────────── */
/** score 0..1 from a minigame -> stat gain and SUS */
export function editResult(r: Run, stat: Stat, score: number): { gain: number; sus: number; grade: 'BOTCHED' | 'DECENT' | 'CLEAN' | 'FLAWLESS' } {
  const grade = score >= 0.92 ? 'FLAWLESS' : score >= 0.68 ? 'CLEAN' : score >= 0.35 ? 'DECENT' : 'BOTCHED';
  const lvl = r.base[stat]; const soft = 1 / (1 + lvl / 95);
  const gain = Math.max(2, Math.round((5 + 15 * score + (grade === 'FLAWLESS' ? 3 : 0)) * soft));
  const raw = { FLAWLESS: 2, CLEAN: 6, DECENT: 12, BOTCHED: 19 }[grade];
  return { gain, sus: Math.round(raw * (r.head === 'smile' ? 0.75 : 1)), grade };
}
export function applyEdit(r: Run, stat: Stat, e: { gain: number; sus: number }) {
  r.base[stat] = Math.min(120, r.base[stat] + e.gain); r.sus = Math.min(90, r.sus + e.sus); r.film--; r.shots[stat] = (r.shots[stat] ?? 0) + 1;
}

/** the Blender: spends an edit to take Sus away */
export function blendResult(score: number): { cut: number; grade: 'BOTCHED' | 'DECENT' | 'CLEAN' | 'FLAWLESS' } { return { cut: Math.round(12 + 38 * score), grade: score >= 0.98 ? 'FLAWLESS' : score >= 0.7 ? 'CLEAN' : score >= 0.35 ? 'DECENT' : 'BOTCHED' }; }
export function applyBlend(r: Run, cut: number) { r.sus = Math.max(0, r.sus - cut); r.film--; }

/* ───────────── rivals ───────────── */
/** After the main card, title defences reuse rivals with scaled numbers. */
export function rivalFor(bout: number): RivalDef {
  if (bout < RIVALS.length) return RIVALS[bout];
  const d = bout - RIVALS.length, b = RIVALS[(d * 3 + 1) % RIVALS.length], k = 1 + 0.12 * (d + 1);
  const add = 26 + d * 6;
  return { ...b, name: `${b.name} II`, nick: 'Back For It', ego: Math.round(230 * k), base: Math.round((20 + d * 1.5) * 10) / 10, stats: Object.fromEntries(STATS.map((s) => [s, Math.round(Math.max(b.stats[s], 40) + add)])) as Stats };
}

/* ───────────── the mog-off ───────────── */
export type MoveId = Stat | 'humble' | 'mog';
export interface MoveDef { id: MoveId; name: string; verb: string; power: number; sus: number; hype: number; timing: 'ring' | 'triple' | 'hold' | 'none' }
export const MOVES: Record<MoveId, MoveDef> = {
  height: { id: 'height', name: 'Look Down', verb: 'LOOKED DOWN ON', power: 17, sus: 11, hype: 17, timing: 'ring' },
  jaw: { id: 'jaw', name: 'Jawline', verb: 'JAWED', power: 21, sus: 17, hype: 17, timing: 'ring' },
  guns: { id: 'guns', name: 'Flex', verb: 'FLEXED ON', power: 19, sus: 13, hype: 18, timing: 'triple' },
  drip: { id: 'drip', name: 'Fit Check', verb: 'OUT-DRIPPED', power: 13, sus: 5, hype: 32, timing: 'ring' },
  aura: { id: 'aura', name: 'Stare Down', verb: 'STARED DOWN', power: 17, sus: 9, hype: 19, timing: 'hold' },
  humble: { id: 'humble', name: 'Act Natural', verb: 'ACTED NATURAL', power: 0, sus: -42, hype: 0, timing: 'none' },
  mog: { id: 'mog', name: 'MOG', verb: 'MOGGED', power: 46, sus: 0, hype: -100, timing: 'ring' },
};
export type Intent = Stat | 'special';
export interface Fight {
  run: Run; rival: RivalDef; my: Stats; their: Stats;
  ego: number; maxEgo: number; rEgo: number; rMaxEgo: number;
  hype: number; sus: number; turn: number; intentIdx: number; last: MoveId | null;
  weaken: number; // rival's next attack multiplier penalty (0..1)
  banned: MoveId | null; fogged: boolean; chug: boolean; busts: number; perfects: number; dealt: number;
}
export function newFight(run: Run, rival = rivalFor(run.bout)): Fight {
  const my = statsOf(run, rival.crowd), their = { ...rival.stats }, maxEgo = 100 + (has(run, 'thickskin') ? 25 : 0);
  const f: Fight = { run, rival, my, their, ego: maxEgo, maxEgo, rEgo: rival.ego, rMaxEgo: rival.ego, hype: (run.head === 'side' ? 30 : 0) + (has(run, 'warmup') ? 25 : 0), sus: Math.round(run.sus * 0.75),
    turn: 0, intentIdx: 0, last: null, weaken: 0, banned: null, fogged: false, chug: false, busts: 0, perfects: 0, dealt: 0 };
  if (rival.id === 'algorithm') f.banned = topStat(my);
  return f;
}
export const topStat = (s: Stats): Stat => [...STATS].sort((a, b) => s[b] - s[a])[0];
export const intentOf = (f: Fight): Intent => f.rival.plan[f.intentIdx % f.rival.plan.length];
const QM: Record<Quality, number> = { miss: 0.55, good: 1, perfect: 1.4 };
/** how much better/worse you are in a stat, as a multiplier */
export const edge = (mine: number, theirs: number) => clamp(Math.pow(2, (mine - theirs) / 34), 0.4, 1.95);
export type Edge = 'MOGS' | 'EVEN' | 'RISKY';
export const edgeLabel = (e: number): Edge => (e >= 1.2 ? 'MOGS' : e >= 0.8 ? 'EVEN' : 'RISKY');

export function previewDamage(f: Fight, id: MoveId, q: Quality = 'good'): number {
  const m = MOVES[id]; if (!m.power) return 0;
  let e: number;
  if (id === 'mog') { const t = topStat(f.my); e = clamp(0.8 + f.my[t] / 100, 0.9, 1.9) * (has(f.run, 'cheese') ? 1.35 : 1); } else e = edge(f.my[id as Stat], f.their[id as Stat]);
  let d = m.power * e * QM[q];
  if (f.last === id && id !== 'mog') d *= 0.7; // the crowd has seen it
  if (f.rival.id === 'slim' && id === 'height' && f.my.height <= f.their.height) d *= 0.5;
  if (f.chug) d *= 1.4;
  if (f.rival.id === 'marmoreo') d = Math.max(3, d - 4);
  return Math.max(1, Math.round(d));
}
/** Hype a move will add on a good hit, for the move cards */
export const hypeGain = (f: Fight, id: MoveId) => Math.round(MOVES[id].hype + (id === intentOf(f) && f.my[id as Stat] >= f.their[id as Stat] ? 10 : 0));
export function susCost(f: Fight, id: MoveId): number {
  const m = MOVES[id]; if (m.sus <= 0) return m.sus;
  let s = m.sus * (f.last === id ? 1.5 : 1);
  if (has(f.run, 'lighting')) s *= 0.8; if (f.run.head === 'smile') s *= 0.75; if (f.rival.id === 'catfish') s *= 1.3;
  return Math.round(s);
}
export interface PlayerResult { move: MoveId; quality: Quality; damage: number; heal: number; busted: boolean; counter: boolean; ko: boolean }
export function playerMove(f: Fight, id: MoveId, q: Quality): PlayerResult {
  const res: PlayerResult = { move: id, quality: q, damage: 0, heal: 0, busted: false, counter: false, ko: false };
  const m = MOVES[id];
  if (id === 'humble') { res.heal = Math.min(12, f.maxEgo - f.ego); f.ego += res.heal; f.sus = Math.max(0, f.sus + m.sus); f.last = id; return res; }
  res.damage = previewDamage(f, id, q);
  if (id !== 'mog' && intentOf(f) === id && f.my[id as Stat] >= f.their[id as Stat] && q !== 'miss') { res.counter = true; f.weaken = Math.max(f.weaken, COUNTER); }
  if (id === 'height' && q === 'perfect') f.weaken = Math.max(f.weaken, 0.3);
  if (id === 'aura' && q === 'perfect') f.weaken = Math.max(f.weaken, 0.35);
  f.sus += susCost(f, id) + (q === 'miss' ? 5 : 0);
  f.hype = clamp(id === 'mog' ? 0 : f.hype + m.hype * (q === 'perfect' ? 1.35 : q === 'miss' ? 0.4 : 1) + (q === 'perfect' && has(f.run, 'encore') ? 8 : 0) + (res.counter ? 10 : 0), 0, 100);
  if (q === 'perfect') f.perfects++;
  f.rEgo = Math.max(0, f.rEgo - res.damage); f.dealt += res.damage; f.last = id;
  res.ko = f.rEgo <= 0;
  if (!res.ko && f.sus >= 100) { res.busted = true; f.busts++; f.sus = 45; f.ego = Math.max(0, f.ego - 14); f.hype = Math.max(0, f.hype - 25); }
  return res;
}
export interface RivalResult { intent: Intent; damage: number; heal: number; note: string; ko: boolean; blocked: Quality }
/** q = the player's dodge timing */
export function rivalMove(f: Fight, q: Quality): RivalResult {
  const intent = intentOf(f), r = f.rival, res: RivalResult = { intent, damage: 0, heal: 0, note: '', ko: false, blocked: q };
  f.chug = false; f.fogged = false;
  const hit = (s: Stat, k = 1) => {
    const block = { miss: 1, good: 0.55, perfect: 0.12 }[q];
    res.damage = Math.max(0, Math.round(r.base * k * clamp(Math.pow(2, (f.their[s] - f.my[s]) / 40), 0.55, 2.1) * block * (1 - f.weaken)));
  };
  if (intent !== 'special') hit(intent);
  else if (r.id === 'pete') { res.heal = Math.min(16, f.rMaxEgo - f.rEgo); f.rEgo += res.heal; f.their.guns += 4; f.chug = true; res.note = 'SHAKE BREAK'; }
  else if (r.id === 'cologne') { f.fogged = true; hit('drip', 0.6); res.note = 'EIGHT SPRAYS'; }
  else if (r.id === 'catfish') { const t = topStat(f.my); f.their[t] = Math.max(f.their[t], f.my[t] + 4); hit(t, 0.7); res.note = `STOLE YOUR ${t.toUpperCase()}`; }
  else if (r.id === 'algorithm') { const pool = (['height', 'jaw', 'guns', 'drip', 'aura'] as Stat[]).filter((s) => s !== f.banned); f.banned = pool[(f.turn * 7 + f.run.seed) % pool.length]; hit('aura', 0.6); res.note = 'SHADOWBAN'; }
  else if (r.id === 'slim') { hit('height', 1.35); res.note = 'WEATHER REPORT'; }
  else if (r.id === 'marmoreo') { hit('jaw', 1.3); res.note = 'STONE COLD'; }
  else hit('jaw');
  if (q === 'perfect' && has(f.run, 'unbothered')) f.ego = Math.min(f.maxEgo, f.ego + 7);
  if (q === 'perfect') f.hype = Math.min(100, f.hype + 6);
  f.ego = Math.max(0, f.ego - res.damage); f.weaken = 0; f.intentIdx++; f.turn++;
  res.ko = f.ego <= 0; return res;
}
export const ringUp = (f: Fight): MoveId[] => (['height', 'jaw', 'guns', 'drip', 'aura', 'humble'] as MoveId[]);

/* ───────────── payouts & rewards ───────────── */
export function payout(f: Fight): { matches: number; lines: [string, number][] } {
  const b = 40 + f.run.bout * 25; const lines: [string, number][] = [['Out-mogged ' + f.rival.name, b]];
  if (f.ego >= f.maxEgo * 0.7) lines.push(['Barely bothered', 25]);
  if (f.busts === 0) lines.push(['Ref never blinked', 20]);
  if (f.perfects) lines.push([`Perfect timing ×${f.perfects}`, f.perfects * 5]);
  if (f.turn <= 4) lines.push(['Quick work', 20]);
  return { matches: lines.reduce((a, l) => a + l[1], 0), lines };
}
export type Reward = { kind: 'item'; item: Item } | { kind: 'perk'; perk: Perk } | { kind: 'cool' };
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Two clothes + one coaching perk; one of the clothes always suits the next crowd if possible. */
export function rewardsFor(r: Run): Reward[] {
  const R = rng(r.seed + r.bout * 977), next = rivalFor(r.bout + 1), out: Reward[] = [];
  const w = (i: Item) => ({ common: Math.max(0.3, 3 - r.bout * 0.5), rare: 1 + r.bout * 0.5, legendary: r.bout >= 2 ? 0.25 + r.bout * 0.22 : 0 }[i.rarity]);
  const pick = (pool: Item[]) => { const tot = pool.reduce((a, i) => a + w(i), 0); let x = R() * tot; for (const i of pool) { x -= w(i); if (x <= 0) return i; } return pool[pool.length - 1]; };
  let pool = ITEMS.filter((i) => !r.owned.includes(i.id));
  const fits = pool.filter((i) => i.vibe === next.crowd && w(i) > 0); const a = fits.length ? pick(fits) : pool.length ? pick(pool) : null;
  if (a) out.push({ kind: 'item', item: a });
  pool = pool.filter((i) => i !== a && i.slot !== a?.slot && w(i) > 0); if (pool.length) out.push({ kind: 'item', item: pick(pool) });
  const pk = PERKS.filter((p) => !r.perks.includes(p.id)); if (pk.length) out.push({ kind: 'perk', perk: pk[Math.floor(R() * pk.length)] });
  while (out.length < 3) out.push({ kind: 'cool' });
  return out;
}
export function takeReward(r: Run, w: Reward) {
  if (w.kind === 'item') r.owned.push(w.item.id); else if (w.kind === 'perk') r.perks.push(w.perk.id); else r.sus = 0;
}
/** advance to the next bout after a win */
export function nextBout(r: Run) { r.bout++; r.wins++; r.film = filmPerBout(r); r.sus = Math.max(0, r.sus - 22); }
/** auto-equip best-for-crowd fit (used by the "Dress me" button and the simulator) */
export function bestFit(r: Run, crowd: Vibe | null): Equip {
  let best = r.equip, bs = -1;
  const opts = SLOTS.map((s) => r.owned.map((id) => ITEM[id]).filter((i) => i.slot === s));
  for (const v of ['money', 'street', 'cosmic', 'royal', 'beach'] as Vibe[]) for (let need = 0; need <= 6; need++) {
    const e = {} as Equip; let forced = 0;
    SLOTS.forEach((s, i) => { const o = opts[i]; if (!o.length) { e[s] = ''; return; } const val = (x: Item) => x.drip * (x.vibe === crowd ? 1.6 : 1); const inV = o.filter((x) => x.vibe === v).sort((a, b) => val(b) - val(a))[0]; const any = [...o].sort((a, b) => val(b) - val(a))[0]; if (inV && forced < need) { e[s] = inV.id; forced++; } else e[s] = any.id; });
    const t = drip(e, crowd).total; if (t > bs) { bs = t; best = e; }
  }
  return best;
}
