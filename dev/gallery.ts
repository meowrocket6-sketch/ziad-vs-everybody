/** Dev-only contact sheets. ?kind=outfit|hat|eyewear|neck|prop|rival|backdrop|jaw|guns|aura|pose|height [&id=x] [&head=smile] [&t=1.2] [&cell=420] [&mood=attack] */
import { BACKDROPS } from '../src/art/index.ts';
import { loadHeads } from '../src/art/heads.ts';
import { ART, BASE_LEG, POSES, drawFighter, legFor, type DrawOpts, type PoseName } from '../src/core/rig.ts';
import { ITEMS, RIVALS } from '../src/game/data.ts';
import type { HeadId, Look, Mood } from '../src/core/types.ts';
const q = new URLSearchParams(location.search), kind = q.get('kind') ?? 'pose', t = +(q.get('t') ?? 1.2), id = q.get('id');
const cv = document.getElementById('c') as HTMLCanvasElement, c = cv.getContext('2d')!;
const look = (o: Partial<Look> = {}): Look => ({ head: (q.get('head') as HeadId) ?? 'smile', outfit: 'fleece', eyewear: '', hat: '', neck: '', prop: '', backdrop: 'studio', height: 0, jaw: 0, guns: 0, aura: 0, ...o });
type Cell = { label: string; o: Partial<DrawOpts>; h?: number };
let cells: Cell[] = []; const pose = (q.get('pose') as PoseName) ?? 'idle';
const slotKinds = ['outfit', 'hat', 'eyewear', 'neck', 'prop'];
if (slotKinds.includes(kind)) for (const it of ITEMS.filter((i) => i.slot === kind && (!id || i.id === id))) for (const h of (id || kind === 'hat' || kind === 'eyewear' ? ['smile', 'grin', 'side'] : ['smile']) as HeadId[]) cells.push({ label: it.id + ' ' + h, o: { look: look({ [kind]: it.id, head: h }) } });
if (kind === 'rival') for (const r of RIVALS.filter((r) => !id || r.id === id)) for (const m of (id ? ['idle', 'attack', 'hurt', 'mogged'] : [q.get('mood') ?? 'idle']) as Mood[]) cells.push({ label: r.id + ' ' + m, o: { rival: r.id, mood: m, facing: -1, guns: r.stats.guns, pose: POSES[m === 'attack' ? 'punch' : m] } });
if (kind === 'jaw') for (const j of [0, 12, 30, 50, 70, 90]) for (const h of ['smile', 'side'] as HeadId[]) cells.push({ label: 'jaw ' + j, o: { jaw: j, look: look({ head: h }) } });
if (kind === 'guns') for (const g of [0, 20, 40, 60, 80, 100]) cells.push({ label: 'guns ' + g, o: { guns: g, pose: POSES.flex, look: look() } });
if (kind === 'aura') for (const g of [10, 30, 50, 70, 90]) cells.push({ label: 'aura ' + g, o: { aura: g, look: look({ head: 'side' }) } });
if (kind === 'pose') for (const p of Object.keys(POSES) as PoseName[]) cells.push({ label: p, o: { pose: POSES[p], look: look({ head: 'side' }), guns: 30 } });
if (kind === 'height') for (const g of [0, 25, 50, 75, 100]) cells.push({ label: 'height ' + g, o: { leg: legFor(g), look: look() } });
await Promise.race([loadHeads('../'), new Promise((r) => setTimeout(r, 3000))]);
if (kind === 'backdrop') {
  const ids = Object.keys(BACKDROPS).filter((b) => !id || b === id), W = id ? 1300 : 760, H = id ? 960 : 560; const cols = id ? 1 : 2;
  cv.width = W * cols; cv.height = H * Math.ceil(ids.length / cols);
  ids.forEach((b, i) => { c.save(); c.translate((i % cols) * W, Math.floor(i / cols) * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); const B = BACKDROPS[b], z = W / 2600; c.fillStyle = B.skyTop; c.fillRect(0, 0, W, H); c.translate(W / 2, H * 0.78); c.scale(z, z); B.far(c); B.near(c); B.live?.(c, t);
    c.translate(-260, 60); c.scale(1.5, 1.5); drawFighter(c, { pose: POSES.idle, t, leg: BASE_LEG, guns: 20, jaw: 0, aura: 0, look: look() }); c.restore(); });
} else {
  const S = +(q.get('cell') ?? (cells.length > 12 ? 300 : 400)), cols = Math.min(cells.length, Math.floor(1700 / S)); cv.width = S * cols; const RH = kind === 'height' ? 900 : S * 1.45; cv.height = RH * Math.ceil(cells.length / cols);
  cells.forEach((k, i) => { c.save(); c.translate((i % cols) * S + S / 2, (Math.floor(i / cols) + 1) * RH - 34); const z = kind === 'height' ? 0.95 : S / 440; c.save(); c.scale(z, z); drawFighter(c, { pose: POSES[pose], t, leg: BASE_LEG, guns: 10, jaw: 0, aura: 0, ...k.o }); c.restore(); c.fillStyle = '#17120e'; c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText(k.label, 0, 28); c.restore(); });
}
(window as unknown as { ready: boolean }).ready = true;
