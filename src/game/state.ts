import type { HeadId, Look, Slot } from '../core/types.ts';
import { HEADS, ITEM, ITEMS, PERKS, RIVALS } from './data.ts';
import type { Run } from './rules.ts';
export interface HallEntry { look: Look; title: string; sub: string; matches: number; at: number; pose?: string; head?: HeadId; /** who he beat: a rival id, or a friend's build */ foe?: string; foeLook?: Look | null }
export interface Save { v: 1; run: Run | null; hall: HallEntry[]; best: number; champ: number; tips: string[]; me?: string; free: Look | null }
const KEY = 'zve.save.v1'; const fresh = (): Save => ({ v: 1, run: null, hall: [], best: 0, champ: 0, tips: [], free: null });
const num = (v: unknown, lo: number, hi: number, d = lo) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const known = (id: unknown, slot?: Slot): id is string => typeof id === 'string' && Object.hasOwn(ITEM, id) && (!slot || ITEM[id].slot === slot);
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const headOk = (v: unknown): HeadId => (HEADS.some((h) => h.id === v) ? (v as HeadId) : 'smile');
function cleanLook(v: unknown): Look | null {
  const o = obj(v); if (!o) return null; const slot = (s: Slot) => (known(o[s], s) ? (o[s] as string) : s === 'outfit' ? 'tee' : s === 'backdrop' ? 'studio' : '');
  return { head: headOk(o.head), outfit: slot('outfit'), hat: slot('hat'), eyewear: slot('eyewear'), neck: slot('neck'), prop: slot('prop'), backdrop: slot('backdrop'), height: num(o.height, 0, 130), jaw: num(o.jaw, 0, 130), guns: num(o.guns, 0, 130), aura: num(o.aura, 0, 130) };
}
function cleanRun(v: unknown): Run | null {
  const o = obj(v), base = obj(o?.base), eq = cleanLook({ head: o?.head, ...obj(o?.equip) }); if (!o || !base || !eq || !Array.isArray(o.owned)) return null; const p = obj(o.pending);
  return { head: headOk(o.head), base: { height: num(base.height, 0, 120), jaw: num(base.jaw, 0, 120), guns: num(base.guns, 0, 120), drip: 0, aura: num(base.aura, 0, 120) },
    equip: { outfit: eq.outfit, hat: eq.hat, eyewear: eq.eyewear, neck: eq.neck, prop: eq.prop, backdrop: eq.backdrop }, owned: [...new Set([...ITEMS.filter((i) => i.starter).map((i) => i.id), ...o.owned.filter((i) => known(i))])] as string[],
    perks: (Array.isArray(o.perks) ? o.perks : []).filter((x) => PERKS.some((k) => k.id === x)) as string[], sus: num(o.sus, 0, 90), bout: Math.floor(num(o.bout, 0, 999)), losses: Math.floor(num(o.losses, 0, 999)), matches: Math.floor(num(o.matches, 0, 1e7)), film: Math.floor(num(o.film, 0, 20)), wins: Math.floor(num(o.wins, 0, 999)), shots: {}, seed: num(o.seed, 0, 2e9, 1),
    pending: p && Array.isArray(p.lines) ? { lines: p.lines.filter((l) => Array.isArray(l) && typeof l[0] === 'string' && typeof l[1] === 'number') as [string, number][], rival: String(p.rival ?? ''), champ: !!p.champ } : null };
}
export const cleanName = (v: unknown) => (typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .'’-]/gu, '').slice(0, 16).trim() : '');
export function cleanSave(raw: unknown): Save {
  const s = obj(raw); if (!s || s.v !== 1) return fresh();
  return { v: 1, run: cleanRun(s.run), best: num(s.best, 0, 1e7), champ: num(s.champ, 0, 1e6), tips: (Array.isArray(s.tips) ? s.tips : []).filter((t) => typeof t === 'string'), free: cleanLook(s.free), me: cleanName(s.me),
    hall: (Array.isArray(s.hall) ? s.hall : []).slice(0, 24).flatMap((e) => { const h = obj(e), look = cleanLook(h?.look); return h && look ? [{ look, title: String(h.title ?? 'Ziad').slice(0, 40), sub: String(h.sub ?? '').slice(0, 40), matches: num(h.matches, 0, 1e6), at: num(h.at, 0, 1e14), pose: typeof h.pose === 'string' && POSE_IDS.includes(h.pose) ? h.pose : undefined, head: h.head ? headOk(h.head) : undefined, foe: RIVALS.some((r) => r.id === h.foe) ? (h.foe as string) : undefined, foeLook: cleanLook(h.foeLook) ?? undefined }] : []; }) };
}
const POSE_IDS = ['idle', 'flex', 'win', 'fit', 'stare', 'tower', 'jaw', 'present', 'humble'];
export const save: Save = (() => { try { return cleanSave(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return fresh(); } })();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* full or blocked */ } }
export function tip(id: string): boolean { if (save.tips.includes(id)) return false; save.tips.push(id); persist(); return true; }

/* ── share links: the whole build fits in the URL, no server ── */
const LK: (keyof Look)[] = ['head', 'outfit', 'hat', 'eyewear', 'neck', 'prop', 'backdrop', 'height', 'jaw', 'guns', 'aura'];
export function encodeLook(l: Look, name: string): string {
  const raw = JSON.stringify([1, name.slice(0, 16), ...LK.map((k) => (typeof l[k] === 'number' ? Math.round(l[k] as number) : l[k]))]);
  return btoa(String.fromCharCode(...new TextEncoder().encode(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeLook(s: string): { look: Look; name: string } | null {
  try {
    if (s.length > 700) return null;
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); if (!Array.isArray(a) || a[0] !== 1) return null;
    const name = cleanName(a[1]), o = {} as Record<string, string | number>;
    LK.forEach((k, i) => { const v = a[i + 2]; if (i >= 7) o[k] = Math.min(110, Math.max(0, Number(v) || 0)); else if (k === 'head') o[k] = HEADS.some((h) => h.id === v) ? v : 'smile'; else o[k] = typeof v === 'string' && Object.hasOwn(ITEM, v) && ITEM[v].slot === k ? v : k === 'outfit' ? 'tee' : k === 'backdrop' ? 'studio' : ''; });
    return { look: o as unknown as Look, name };
  } catch { return null; }
}
