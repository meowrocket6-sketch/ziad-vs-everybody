import { INK } from '../core/ink.ts';
import { ART } from '../core/rig.ts';
import { HEAD_SPECS } from '../art/heads.ts';
import { BACKDROPS } from '../art/index.ts';
import type { Stat, Vibe } from '../core/types.ts';
import { ITEM, type Item } from '../game/data.ts';

export const STAT_NAME: Record<Stat, string> = { height: 'Height', jaw: 'Jaw', guns: 'Guns', drip: 'Drip', aura: 'Aura' };
const svg = (inner: string, cls = 'ico', vb = '0 0 24 24') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = inner; return s; };
const ICON: Record<Stat, string> = {
  height: '<path d="M12 1l6 7h-4v8h4l-6 7-6-7h4V8H6z"/>',
  jaw: '<path d="M3 4h4v5l3 4h4l3-4V4h4v9l-5 8-4-2-4 2-5-8z"/>',
  guns: '<path d="M4 3h7l1 5-4 2v2c3-3 9-3 12 1 2 4 0 8-4 8H8c-4 0-6-3-6-7z"/>',
  drip: '<path d="M8 2c1 2 7 2 8 0l7 4-3 6-3-1v11H7V11l-3 1-3-6z"/>',
  aura: '<path d="M12 1l2 5 4-3-1 5 6 0-4 4 4 4-6 0 1 5-4-3-2 5-2-5-4 3 1-5-6 0 4-4-4-4 6 0-1-5 4 3z"/>',
};
export const statIcon = (s: Stat) => svg(ICON[s], `ico i-${s}`);
export const icon = {
  sound: () => svg('<path d="M3 9v6h4l6 5V4L7 9z"/><path class="wave" d="M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  close: () => svg('<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'),
  film: () => svg('<path fill-rule="evenodd" d="M2 4h20v16H2zM4 6v2h2V6zm0 5v2h2v-2zm0 5v2h2v-2zM18 6v2h2V6zm0 5v2h2v-2zm0 5v2h2v-2zM8 6v12h8V6z"/>'),
  scissors: () => svg('<g fill="none" stroke="#17120e" stroke-width="2.2"><circle cx="5" cy="6" r="3" fill="#e23a26"/><circle cx="5" cy="18" r="3" fill="#e23a26"/><path d="M7.5 8L22 17M7.5 16L22 7" stroke-linecap="round"/></g>', 'scissors'),
  brush: () => svg('<path d="M20 1l3 3-10 11-4-4zM8 12l4 4c0 4-3 7-10 7 2-2 1-3 2-6 .6-3 2-5 4-5z"/>'),
  hit: () => svg('<path d="M12 0l2.6 6.2L20.5 3l-2 6.3L24 12l-5.500 2.700 2 6.300-5.900-3.200L12 24l-2.600-6.200L3.500 21l2-6.300L0 12l5.500-2.700L3.500 3l5.900 3.200z"/>'),
  bolt: () => svg('<path d="M14 0L3 14h7l-2 10L21 9h-8z"/>'),
  eye: () => svg('<path fill-rule="evenodd" d="M12 4C6 4 2 9 0 12c2 3 6 8 12 8s10-5 12-8c-2-3-6-8-12-8zm0 3.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z"/>'),
  star: () => svg('<path d="M12 1l3 8h8l-6 5 2 9-7-5-7 5 2-9-6-5h8z"/>', 'star'),
};
export const VIBE_COL: Record<Vibe, string> = { money: '#1c5c3a', street: '#a82315', cosmic: '#2451c7', royal: '#8a5a05', beach: '#b0452f' };

/* item thumbnails: draw big, find the ink, fit to the frame */
const cache = new Map<string, HTMLCanvasElement>();
function render(it: Item): HTMLCanvasElement {
  const S = 176, out = document.createElement('canvas'); out.width = out.height = S; const o = out.getContext('2d')!;
  if (it.slot === 'backdrop') { const B = BACKDROPS[it.id]; if (B) { o.fillStyle = B.skyTop; o.fillRect(0, 0, S, S); const z = S / 1500; o.translate(S / 2, S * 0.84); o.scale(z, z); B.far(o); B.near(o); } return out; }
  const T = 440, tmp = document.createElement('canvas'); tmp.width = tmp.height = T; const c = tmp.getContext('2d', { willReadFrequently: true })!, h = HEAD_SPECS.smile;
  c.translate(T / 2, T / 2);
  if (it.slot === 'outfit') { const a = ART.outfit[it.id]; c.translate(0, -90); a?.back?.(c, 0); a?.torso(c, 0); a?.front?.(c, 0); }
  if (it.slot === 'hat') { const a = ART.hat[it.id]; c.translate(0, 130); a?.back?.(c, h, 0); a?.draw(c, h, 0); }
  if (it.slot === 'eyewear') { c.translate(0, 100); ART.eyewear[it.id]?.draw(c, h, 0); }
  if (it.slot === 'neck') { c.translate(0, -40); ART.neck[it.id]?.draw(c, 0); }
  if (it.slot === 'prop') { const p = ART.prop[it.id]; if (p?.at === 'side') c.translate(0, 170); c.scale(0.8, 0.8); p?.draw(c, 0); }
  const d = c.getImageData(0, 0, T, T).data; let x0 = T, y0 = T, x1 = 0, y1 = 0; for (let y = 0; y < T; y += 2) for (let x = 0; x < T; x += 2) if (d[(y * T + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 > x0) { const w = x1 - x0 + 4, hh = y1 - y0 + 4, k = Math.min((S - 22) / w, (S - 22) / hh, 1.9); o.drawImage(tmp, x0 - 2, y0 - 2, w, hh, (S - w * k) / 2, (S - hh * k) / 2, w * k, hh * k); }
  return out;
}
export function thumb(id: string): HTMLCanvasElement {
  let k = cache.get(id); if (!k) { k = render(ITEM[id]); cache.set(id, k); }
  const v = document.createElement('canvas'); v.width = v.height = 176; v.className = 'thumb'; v.setAttribute('aria-hidden', 'true'); v.getContext('2d')!.drawImage(k, 0, 0); return v;
}
export const BG = INK;
