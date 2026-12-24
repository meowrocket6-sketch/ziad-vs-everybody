type Kid = Node | string | number | null | undefined | false | Kid[];
type Props = Record<string, unknown> & { class?: string; onclick?: (e: MouseEvent) => void };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = String(v); else if (k === 'style') el.setAttribute('style', String(v));
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && typeof v !== 'string') (el as unknown as Record<string, unknown>)[k] = v; else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids); return el;
}
export function add(el: Node, kids: Kid[]) { for (const k of kids) { if (k == null || k === false) continue; if (Array.isArray(k)) add(el, k); else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k))); } }
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const ui = () => document.getElementById('ui')!;
let byKey = false; addEventListener('keydown', (e) => { if (['Tab', 'Enter', 'Space'].includes(e.code)) byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
/** swap the current screen; returns the element. Old screen animates out. The new one ignores taps for a moment, so a double tap can't fall through it. */
export function screen(cls: string, ...kids: Kid[]): HTMLElement {
  const root = ui(); for (const o of [...root.children] as HTMLElement[]) { if (o.classList.contains('out')) continue; o.classList.add('out'); o.inert = true; setTimeout(() => o.remove(), 240); }
  const el = h('section', { class: `screen ${cls}` }, ...kids); el.classList.add('fresh'); root.appendChild(el);
  setTimeout(() => { el.classList.remove('fresh'); if (byKey && el.isConnected && document.activeElement === document.body) (el.querySelector<HTMLElement>('.btn:not(.alt):not(:disabled)') ?? el.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true }); }, 320);
  return el;
}
export const say = (t: string) => { const l = document.getElementById('live'); if (l) l.textContent = t; };

/** re-render without dropping keyboard focus: re-finds the control with the same label */
export function keepFocus(fn: () => void) {
  const key = (e: Element) => `${e.tagName}|${e.getAttribute('aria-label') ?? e.textContent?.replace(/\s+/g, ' ').trim()}`, a = document.activeElement, was = a && a !== document.body ? key(a) : null; fn();
  if (was && !document.activeElement?.isConnected || (was && document.activeElement === document.body)) for (const b of document.querySelectorAll('.screen:not(.out) button, .screen:not(.out) input, #top button')) if (key(b) === was) { (b as HTMLElement).focus({ preventScroll: true }); break; }
}
/** Full-screen touch pad + keyboard for timing input. */
export class Pad {
  el = h('div', { class: 'pad' }); down = false; x = 0; y = 0; key = new Set<string>();
  private pid = -1;
  onDown: (() => void) | null = null; onUp: (() => void) | null = null; /** focus was lost mid-press: not the player letting go */ onCancel: (() => void) | null = null;
  private kd = (e: KeyboardEvent) => { if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } this.key.add(e.code); if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.down = true; this.onDown?.(); } };
  private ku = (e: KeyboardEvent) => { this.key.delete(e.code); if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.down = false; this.onUp?.(); } };
  private up = (e?: Event) => { if (e instanceof PointerEvent && e.pointerId !== this.pid) return; if (this.down) { this.down = false; this.onUp?.(); } };
  private lost = () => { if (!this.down) return; if (this.onCancel) { this.down = false; this.onCancel(); } else this.up(); };
  constructor() {
    this.el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pid = e.pointerId; this.x = e.clientX; this.y = e.clientY; this.down = true; this.onDown?.(); });
    this.el.addEventListener('pointermove', (e) => { if (this.down && e.pointerId !== this.pid) return; this.x = e.clientX; this.y = e.clientY; });
    addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up); addEventListener('blur', this.lost); addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    (document.activeElement as HTMLElement | null)?.blur?.(); document.body.appendChild(this.el);
  }
  dispose() { this.el.remove(); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); removeEventListener('blur', this.lost); removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); }
}
