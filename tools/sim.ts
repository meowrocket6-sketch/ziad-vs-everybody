/** Monte-Carlo balance check: node --experimental-strip-types tools/sim.ts */
import { MOVES, applyEdit, bestFit, editResult, intentOf, newFight, newRun, nextBout, playerMove, previewDamage, rematch, rewardsFor, rivalFor, rivalMove, susCost, takeReward, type MoveId, type Quality, type Run } from '../src/game/rules.ts';
import { RIVALS } from '../src/game/data.ts';
import { STATS, type HeadId, type Stat } from '../src/core/types.ts';
type Skill = { name: string; perfect: number; good: number; edit: number; smart: boolean };
const SK: Skill[] = [{ name: 'button-masher', perfect: 0.1, good: 0.45, edit: 0.42, smart: false }, { name: 'casual', perfect: 0.25, good: 0.5, edit: 0.6, smart: true }, { name: 'decent', perfect: 0.42, good: 0.45, edit: 0.74, smart: true }, { name: 'sweaty', perfect: 0.72, good: 0.25, edit: 0.92, smart: true }];
const q = (s: Skill): Quality => { const r = Math.random(); return r < s.perfect ? 'perfect' : r < s.perfect + s.good ? 'good' : 'miss'; };
function edits(r: Run, s: Skill) {
  while (r.film > 0) {
    const rv = rivalFor(r.bout), ed = (['height', 'jaw', 'guns', 'aura'] as Stat[]);
    const pick = s.smart ? ed.map((k) => ({ k, v: -Math.abs(r.base[k] + 6 - rv.stats[k]) + (r.base[k] > rv.stats[k] + 30 ? -40 : 0) + r.base[k] * 0.4 })).sort((a, b) => b.v - a.v)[0].k : ed[(Math.random() * 4) | 0];
    applyEdit(r, pick, editResult(r, pick, Math.min(1, Math.max(0, s.edit + (Math.random() - 0.5) * 0.5))));
  }
  r.equip = bestFit(r, s.smart ? rivalFor(r.bout).crowd : null);
}
function fight(r: Run, s: Skill) {
  const f = newFight(r); let used: Record<string, number> = {};
  for (let n = 0; n < 60; n++) {
    let mv: MoveId; const opts = ([...STATS] as MoveId[]).filter((m) => m !== f.banned);
    if (f.hype >= 100) mv = 'mog';
    else if (!s.smart) mv = Math.random() < 0.15 ? 'humble' : opts[(Math.random() * opts.length) | 0];
    else { const val = (m: MoveId) => previewDamage(f, m) + (intentOf(f) === m && f.my[m as Stat] >= f.their[m as Stat] ? 9 : 0) + MOVES[m].hype * 0.3 - (f.sus + susCost(f, m) >= 100 ? 30 : 0); mv = [...opts].sort((a, b) => val(b) - val(a))[0]; if (val(mv) < 3 || (f.sus > 72 && f.rEgo > 25)) mv = 'humble'; }
    used[mv] = (used[mv] ?? 0) + 1;
    const p = playerMove(f, mv, mv === 'humble' ? 'good' : q(s)); if (p.ko) return { win: true, f, used }; if (f.ego <= 0) return { win: false, f, used };
    if (p.busted) { /* stunned: rival still acts */ }
    const v = rivalMove(f, q(s)); if (v.ko) return { win: false, f, used };
  }
  return { win: false, f, used };
}
for (const s of SK) {
  const N = 3000, reach = Array(12).fill(0), tries = Array(12).fill(0), wins = Array(12).fill(0), turns = Array(12).fill(0), ego = Array(12).fill(0); let champs = 0, lost = 0; const used: Record<string, number> = {}; let busts = 0, fights = 0; const st = Array.from({ length: 12 }, () => [0, 0, 0, 0, 0]);
  for (let i = 0; i < N; i++) {
    const r = newRun((['smile', 'side', 'grin'] as HeadId[])[i % 3], i * 31);
    while (r.bout < 10) {
      edits(r, s); const b = r.bout; reach[b]++; let ok = false;
      while (true) { tries[b]++; const x = fight(r, s); fights++; busts += x.f.busts; for (const k in x.used) used[k] = (used[k] ?? 0) + x.used[k]; STATS.forEach((k, j) => (st[b][j] += x.f.my[k])); turns[b] += x.f.turn; if (x.win) { ego[b] += x.f.ego; wins[b]++; ok = true; break; } if (b >= RIVALS.length || r.losses > 40) break; rematch(r); edits(r, s); }
      if (!ok) break; const w = rewardsFor(r); takeReward(r, w[(Math.random() * w.length) | 0]); nextBout(r); if (r.bout === RIVALS.length) { champs++; lost += r.losses; }
    }
  }
  console.log(`\n${s.name}: finishes ${(100 * champs / N).toFixed(0)}% with ${(lost / (champs || 1)).toFixed(1)} rematches  busts/fight ${(busts / fights).toFixed(2)}  ${Object.entries(used).map(([k, v]) => `${k} ${(v / fights).toFixed(2)}`).join('  ')}`);
  for (let b = 0; b < 10; b++) if (tries[b]) console.log(` ${b} ${rivalFor(b).id.padEnd(10)} reach ${(100 * reach[b] / N).toFixed(0).padStart(3)}%  win/try ${(100 * wins[b] / tries[b]).toFixed(0).padStart(3)}%  turns ${(turns[b] / tries[b]).toFixed(1)}  egoLeft ${(ego[b] / (wins[b] || 1)).toFixed(0)}  my[h j g d a] ${st[b].map((v) => (v / tries[b]).toFixed(0)).join(' ')}  vs ${STATS.map((k) => rivalFor(b).stats[k]).join(' ')}`);
}

// does choosing matter? perfect hands, random moves vs. smart moves
for (const s of [{ name: 'good hands, random moves', perfect: 0.42, good: 0.45, edit: 0.74, smart: false }, { name: 'good hands, smart moves', perfect: 0.42, good: 0.45, edit: 0.74, smart: true }] as Skill[]) { let l = 0; for (let i = 0; i < 1500; i++) { const r = newRun('side', i * 7); while (r.bout < RIVALS.length) { edits(r, s); while (!fight(r, s).win && r.losses < 60) { rematch(r); edits(r, s); } takeReward(r, rewardsFor(r)[0]); nextBout(r); } l += r.losses; } console.log(s.name, 'rematches per card', (l / 1500).toFixed(2)); }
