import { beforeAll, describe, expect, it } from 'vitest';
import { ITEMS, ITEM, RIVALS, PERKS, heightCm, feet } from '../src/game/data.ts';
import { applyEdit, bestFit, drip, editResult, intentOf, newFight, newRun, nextBout, playerMove, previewDamage, rewardsFor, rivalFor, rivalMove, susCost, takeReward } from '../src/game/rules.ts';
import { SLOTS, STATS } from '../src/core/types.ts';

describe('data', () => {
  it('has unique ids and only valid slots, plans and crowds', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length); for (const i of ITEMS) expect(SLOTS).toContain(i.slot);
    for (const r of RIVALS) for (const p of r.plan) expect([...STATS, 'special']).toContain(p);
  });
  it('height only ever goes up, and reads as feet and inches', () => { for (let i = 1; i < 120; i++) expect(heightCm(i)).toBeGreaterThan(heightCm(i - 1)); expect(feet(182.88)).toBe('6′0″'); expect(feet(heightCm(100))).not.toContain('12″'); });
});
describe('booth', () => {
  it('better edits give more stat and less sus', () => { const r = newRun('side', 1); const a = editResult(r, 'jaw', 1), b = editResult(r, 'jaw', 0.1); expect(a.gain).toBeGreaterThan(b.gain); expect(a.sus).toBeLessThan(b.sus); });
  it('spends film and caps sus', () => { const r = newRun('smile', 1), f = r.film; for (let i = 0; i < 20; i++) applyEdit(r, 'jaw', { gain: 20, sus: 30 }); expect(r.film).toBe(f - 20); expect(r.sus).toBeLessThanOrEqual(90); expect(r.base.jaw).toBeLessThanOrEqual(120); });
  it('sets need three of a vibe', () => { const e = { outfit: 'robe', hat: 'crown', eyewear: '', neck: '', prop: '', backdrop: '' }; expect(drip(e).set).toBeNull(); expect(drip({ ...e, neck: 'medal' }).set?.vibe).toBe('royal'); });
  it('Dress me never makes the outfit worse and only uses owned items', () => { const r = newRun('grin', 5); r.owned = ITEMS.filter((_, i) => i % 2 === 0).map((i) => i.id); const b = bestFit(r, 'royal'); expect(drip(b, 'royal').total).toBeGreaterThanOrEqual(drip(r.equip, 'royal').total); for (const s of SLOTS) if (b[s]) { expect(r.owned).toContain(b[s]); expect(ITEM[b[s]].slot).toBe(s); } });
});
describe('fight', () => {
  const setup = (bout = 0) => { const r = newRun('side', 9); r.bout = bout; return newFight(r); };
  it('perfect beats good beats miss', () => { const f = setup(); expect(previewDamage(f, 'jaw', 'perfect')).toBeGreaterThan(previewDamage(f, 'jaw', 'good')); expect(previewDamage(f, 'jaw', 'good')).toBeGreaterThan(previewDamage(f, 'jaw', 'miss')); });
  it('repeating a move is weaker and more suspicious', () => { const f = setup(), d = previewDamage(f, 'guns'), s = susCost(f, 'guns'); playerMove(f, 'guns', 'good'); expect(previewDamage(f, 'guns')).toBeLessThan(d); expect(susCost(f, 'guns')).toBeGreaterThan(s); });
  it('the ref busts you at 100 sus, once, and resets it', () => { const f = setup(); f.sus = 95; f.rEgo = 999; const e = f.ego, r = playerMove(f, 'jaw', 'good'); expect(r.busted).toBe(true); expect(f.sus).toBe(45); expect(f.ego).toBe(e - 14); });
  it('a knockout beats the ref', () => { const f = setup(); f.sus = 99; f.rEgo = 1; const r = playerMove(f, 'jaw', 'good'); expect(r.ko).toBe(true); expect(r.busted).toBe(false); });
  it('answering with a better matching stat counters', () => { const f = setup(); f.my.jaw = 90; expect(intentOf(f)).toBe('jaw'); const r = playerMove(f, 'jaw', 'good'); expect(r.counter).toBe(true); const g = setup(); g.my.jaw = 90; playerMove(g, 'height', 'good'); expect(rivalMove(f, 'miss').damage).toBeLessThan(rivalMove(g, 'miss').damage); });
  it('every rival can act through its whole plan without breaking numbers', () => { for (let b = 0; b < 12; b++) { const f = setup(b); f.ego = f.maxEgo = 1e6; for (let i = 0; i < 20; i++) { rivalMove(f, 'good'); for (const v of [f.ego, f.rEgo, f.hype, f.sus, ...Object.values(f.their)]) expect(Number.isFinite(v)).toBe(true); expect(f.rEgo).toBeLessThanOrEqual(f.rMaxEgo); } } });
  it('the Algorithm always leaves you moves', () => { const f = setup(6); for (let i = 0; i < 30; i++) { rivalMove(f, 'perfect'); expect(['height', 'jaw', 'guns', 'drip', 'aura']).toContain(f.banned); } });
});
describe('rewards', () => {
  it('always offers three, never something owned, even with everything unlocked', () => { const r = newRun('smile', 3); for (let i = 0; i < 45; i++) { const w = rewardsFor(r); expect(w).toHaveLength(3); for (const x of w) { if (x.kind === 'item') expect(r.owned).not.toContain(x.item.id); if (x.kind === 'perk') expect(r.perks).not.toContain(x.perk.id); } takeReward(r, w[i % 3]); nextBout(r); } expect(r.perks.length).toBeLessThanOrEqual(PERKS.length); });
  it('title defences keep getting harder', () => { expect(rivalFor(20).ego).toBeGreaterThan(rivalFor(8).ego); });
});
describe('challenge links', () => {
  let S: typeof import('../src/game/state.ts'); beforeAll(async () => { S = await import('../src/game/state.ts'); });
  const look = { head: 'grin', outfit: 'tux', hat: 'nemes', eyewear: '', neck: 'medal', prop: 'lion', backdrop: 'moon', height: 88, jaw: 40, guns: 12, aura: 99 } as const;
  const enc = (v: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  it('round-trips', () => { const r = S.decodeLook(S.encodeLook({ ...look }, 'Zïad')); expect(r?.look).toEqual(look); expect(r?.name).toBe('Zïad'); });
  it('rejects or cleans hostile input', () => {
    for (const bad of ['', '!!!!', 'e30', 'x'.repeat(900), enc({ a: 1 }), enc([2]), enc(null)]) expect(S.decodeLook(bad)).toBeNull();
    const r = S.decodeLook(enc([1, '<img src=x onerror=alert(1)>', '__proto__', 'constructor', 'robe', {}, 5, null, 'nope', 1e9, -5, 'NaN', null]))!; expect(r.name).not.toMatch(/[<>=()]/); expect(r.look.head).toBe('smile'); expect(r.look.outfit).toBe('tee'); expect(r.look.hat).toBe(''); expect(r.look.backdrop).toBe('studio'); expect(r.look.height).toBe(110); expect(r.look.jaw).toBe(0); expect(r.look.guns).toBe(0);
  });
});
