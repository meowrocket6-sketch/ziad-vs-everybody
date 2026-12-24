import { INK, burst, clipped, ellipse, halftone, line, shape, type Ctx } from '../core/ink.ts';
import { POSES, drawFighter, legFor, totalHeight, type PoseName } from '../core/rig.ts';
import type { HeadId, Look } from '../core/types.ts';
import { BACKDROPS } from '../art/index.ts';
import { drip } from '../game/rules.ts';
import { RIVAL, feet, heightCm } from '../game/data.ts';

const photos: Partial<Record<HeadId, HTMLImageElement>> = {};
export const photoUrl = (h: HeadId) => `${import.meta.env.BASE_URL}ziad/photo-${h}.webp`;
export async function loadPhoto(h: HeadId) { if (!photos[h]) { const i = new Image(); i.src = photoUrl(h); photos[h] = i; await i.decode().catch(() => undefined); } return photos[h]!; }
function fit(c: Ctx, s: string, font: string, maxW: number, maxPx: number) { c.font = `100px ${font}`; const px = Math.min(maxPx, (100 * maxW) / Math.max(1, c.measureText(s).width)); c.font = `${px}px ${font}`; return px; }

export interface PosterOpts { look: Look; title: string; kicker: string; foot?: string; pose?: PoseName; head?: HeadId; width?: number; /** the loser, drawn beside him at true scale */ foe?: string; foeLook?: Look | null }
/** 4:5 fight poster. Everything is drawn from the Look, so any saved build can be re-printed at any size. */
export async function renderPoster(o: PosterOpts): Promise<HTMLCanvasElement> {
  await document.fonts.ready; const ph = await loadPhoto(o.look.head); const W = 1080, H = 1350, k = (o.width ?? W) / W, cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d')!; c.scale(k, k);
  const G = '"League Gothic", Impact, sans-serif', look = o.look;
  c.fillStyle = INK.paper; c.fillRect(0, 0, W, H); c.fillStyle = halftone(c, INK.paperDark, 0.22, 16); c.fillRect(0, 0, W, H);
  c.lineWidth = 7; c.strokeStyle = INK.ink; c.strokeRect(26, 26, W - 52, H - 52); c.lineWidth = 2.5; c.strokeRect(40, 40, W - 80, H - 80);
  // kicker + headline
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = INK.ink; fit(c, o.kicker, G, 640, 50); c.fillText(o.kicker, W / 2, 106); const kw = c.measureText(o.kicker).width / 2; for (const s of [-1, 1]) shape(c, INK.red, (c) => burst(c, W / 2 + s * (kw + 40), 90, 17, 7, 5, -Math.PI / 2), 0);
  const px = fit(c, o.title, G, W - 130, 250); const ty = 120 + px * 0.86; c.fillStyle = INK.red; c.fillText(o.title, W / 2 + 4, ty + 4); c.fillStyle = INK.red; c.fillText(o.title, W / 2, ty); c.globalCompositeOperation = 'multiply'; c.fillStyle = halftone(c, INK.redDark, 0.1, 10); c.fillText(o.title, W / 2, ty); c.globalCompositeOperation = 'source-over';
  // picture window
  const y0 = ty + 26, y1 = H - 236, x0 = 62, x1 = W - 62, B = BACKDROPS[look.backdrop] ?? BACKDROPS.studio, leg = legFor(look.height), total = totalHeight(leg) + (look.hat === 'tophat' ? 100 : look.hat ? 60 : 24), z = Math.min((y1 - y0 - 6) / (total + 34), 1.35), box = (c: Ctx) => c.rect(x0, y0, x1 - x0, y1 - y0), duo = !!(o.foe || o.foeLook), gx = duo ? W * 0.42 : W / 2, gy = y1 - 44 * z;
  clipped(c, box, (c) => { c.fillStyle = B?.skyTop ?? INK.sky; c.fillRect(x0, y0, x1 - x0, y1 - y0); const bz = Math.max((x1 - x0) / 2560, (y1 - y0) / 1600, z * 0.62); c.save(); c.translate(gx, gy); c.scale(bz, bz); B?.far(c); B?.near(c); B?.live?.(c, 1.3); c.restore(); });
  shape(c, null, box, 6);
  const fig = (aura: number) => { c.translate(gx, gy); c.scale(z, z); drawFighter(c, { pose: POSES[o.pose ?? 'win'], t: 1.3, leg, guns: look.guns, jaw: look.jaw, aura, auraOnly: aura > 0, look, headId: o.head ?? look.head }); };
  if (look.aura > 0) clipped(c, (c) => c.rect(x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6), () => fig(look.aura));
  c.save(); c.beginPath(); c.rect(29, y0 - 56, W - 58, y1 - y0 + 53); c.clip(); fig(0); c.restore();
  if (duo) { const rv = o.foe ? RIVAL[o.foe] : null, fl = o.foeLook, fz = z; clipped(c, box, (c) => { c.translate(Math.min(W - 62 - 120 * fz, Math.max(W * 0.72, gx + 250 * fz)), gy); c.scale(fz, fz); drawFighter(c, { pose: POSES.mogged, t: 1.3, facing: -1, leg: Math.max(70, legFor(rv ? rv.stats.height : fl!.height) * 0.72), guns: rv ? rv.stats.guns : fl!.guns, jaw: rv ? 0 : fl!.jaw, aura: 0, mood: 'mogged', rival: rv?.id, look: rv ? undefined : fl!, headId: rv ? undefined : 'smile' }); }); }
  // "before" print, taped on
  if (ph.naturalWidth) { c.save(); if (duo) { c.translate(x0 + 112, y0 + 150); c.rotate(-0.08); } else { c.translate(W - 176, y1 - 128); c.rotate(0.09); } shape(c, INK.white, (c) => c.rect(-104, -132, 208, 262), 4); c.drawImage(ph, -92, -120, 184, 207); shape(c, null, (c) => c.rect(-92, -120, 184, 207), 2.5); c.fillStyle = INK.ink; c.font = `34px ${G}`; c.fillText('Before', 0, 120); c.globalAlpha = 0.85; shape(c, INK.gold, (c) => c.rect(-44, -148, 88, 30), 0); c.restore(); }
  // tale of the tape
  const d = drip(look as never).total, cells: [string, string][] = [['Height', feet(heightCm(look.height))], ['Jaw', String(Math.round(look.jaw))], ['Guns', String(Math.round(look.guns))], ['Drip', String(d)], ['Aura', String(Math.round(look.aura))]], cw = (x1 - x0) / 5;
  cells.forEach(([a, b], i) => { const x = x0 + cw * (i + 0.5); c.fillStyle = INK.ink; fit(c, b, G, cw - 24, 92); c.fillText(b, x, y1 + 92); c.fillStyle = INK.redDark; c.font = `32px ${G}`; c.fillText(a, x, y1 + 130); if (i) line(c, [x0 + cw * i, y1 + 24, x0 + cw * i, y1 + 132], 3); });
  line(c, [x0, y1 + 148, x1, y1 + 148], 4); c.fillStyle = INK.ink; const link = `${location.host}${location.pathname}`.replace(/\/(index\.html)?$/, ''); c.textAlign = 'center'; fit(c, link, G, 430, 36); c.fillText(link, W / 2 + 10, y1 + 190); c.textAlign = 'left'; fit(c, o.foot ?? 'Ziad vs Everybody', G, 240, 42); c.fillText(o.foot ?? 'Ziad vs Everybody', x0, y1 + 192); c.textAlign = 'right'; c.direction = 'rtl'; c.font = '40px Lalezar, sans-serif'; c.fillText('زياد ضد الجميع', x1, y1 + 192); c.direction = 'ltr';
  // press wear
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); c.globalAlpha = 0.5; for (let i = 0; i < 420; i++) { c.fillStyle = r() < 0.7 ? INK.paper : INK.ink; c.beginPath(); ellipse(c, r() * W, r() * H, 0.6 + r() * 1.5); c.fill(); }
  return cv;
}
export async function sharePoster(cv: HTMLCanvasElement, name: string, link: { text: string; url: string }): Promise<'shared' | 'saved' | 'failed' | 'cancelled'> {
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); if (!blob) return 'failed'; const file = new File([blob], `${name}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { const full = { files: [file], text: `${link.text} ${link.url}` }; try { await navigator.share(navigator.canShare(full) ? full : { files: [file] }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
}
