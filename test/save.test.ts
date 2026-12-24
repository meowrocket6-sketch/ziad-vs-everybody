import { describe, expect, it } from 'vitest';
import { cleanSave } from '../src/game/state.ts';
import { applyBlend, blendResult, newRun } from '../src/game/rules.ts';

describe('saved data', () => {
  it('starts fresh on junk', () => { for (const j of [null, 3, 'x', [], {}, { v: 2 }]) { const s = cleanSave(j); expect(s.run).toBeNull(); expect(s.hall).toEqual([]); expect(s.tips).toEqual([]); } });
  it('drops unknown items and clamps numbers instead of crashing', () => {
    const s = cleanSave({ v: 1, best: 'lots', champ: -4, tips: 'no', hall: [null, { look: 5 }, { look: { height: 1e9 }, title: 'ok' }], run: { head: 'nope', base: { height: 9999, jaw: NaN }, equip: { hat: 'constructor', outfit: 'removed-item' }, owned: ['__proto__', 'crown', 'gone'], perks: ['fake'], losses: -4, film: -3, bout: 2.7 } });
    expect(s.best).toBe(0); expect(s.hall).toHaveLength(1); expect(s.hall[0].look.height).toBe(130);
    const r = s.run!; expect(r.head).toBe('smile'); expect(r.base.height).toBe(120); expect(r.base.jaw).toBe(0); expect(r.equip.hat).toBe(''); expect(r.equip.outfit).toBe('tee'); expect(r.owned).toContain('crown'); expect(r.owned).not.toContain('gone'); expect(r.perks).toEqual([]); expect(r.losses).toBe(0); expect(r.film).toBe(0); expect(r.bout).toBe(2);
  });
  it('round-trips a real run, including an unclaimed reward', () => {
    const run = newRun('side'); run.pending = { lines: [['Out-mogged', 80]], rival: 'Regular Chad', champ: false }; run.matches = 80;
    const back = cleanSave(JSON.parse(JSON.stringify({ v: 1, run, hall: [], best: 80, champ: 0, tips: ['f1'], free: null }))).run!;
    expect(back.pending).toEqual(run.pending); expect(back.base).toEqual(run.base); expect(back.equip).toEqual(run.equip); expect(back.film).toBe(run.film); expect(new Set(back.owned)).toEqual(new Set(run.owned));
  });
});
describe('the Blender', () => {
  it('always helps, more when done well, and costs one edit', () => {
    expect(blendResult(0).cut).toBeGreaterThan(0); expect(blendResult(1).cut).toBeGreaterThan(blendResult(0.4).cut);
    const r = newRun('smile'); r.sus = 20; const film = r.film; applyBlend(r, 50); expect(r.sus).toBe(0); expect(r.film).toBe(film - 1);
  });
});
