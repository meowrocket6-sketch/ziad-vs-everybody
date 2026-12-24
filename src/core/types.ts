import type { Ctx } from './ink.ts';

/* ───────────── stats & vibes ───────────── */
export type Stat = 'height' | 'jaw' | 'guns' | 'drip' | 'aura';
export const STATS: Stat[] = ['height', 'jaw', 'guns', 'drip', 'aura'];
export type Stats = Record<Stat, number>; // 0..100ish
export type Vibe = 'money' | 'street' | 'cosmic' | 'royal' | 'beach';
export type Slot = 'outfit' | 'eyewear' | 'hat' | 'neck' | 'prop' | 'backdrop';
export const SLOTS: Slot[] = ['outfit', 'hat', 'eyewear', 'neck', 'prop', 'backdrop'];
export type HeadId = 'side' | 'smile' | 'grin';

/* ───────────── rig spaces ─────────────
 * HEAD SPACE   origin = bottom-centre of the chin, +y DOWN (so the face is at negative y).
 *              Eye line is at y = -100. Hair top is around y = -190. Ears about x = ±70, y = -95..-52.
 * TORSO SPACE  origin = centre of the collar (base of neck), +y DOWN.
 *              Shoulders at (±62, 14). Waist at y = 150 (half-width 44). Hips at y = 168 (half-width 48).
 * HAND SPACE   origin = centre of the glove/fist, +y DOWN, unrotated (upright). Glove radius ~ 26.
 * FOOT SPACE   origin = ankle, +y DOWN, toe points to +x. Sole at y = 24. Shoe about 62 long.
 * Units are abstract; a fighter is ~480 units tall before the Leg Jack gets involved.
 */
export interface HeadSpec {
  id: string;
  eyeL: [number, number]; eyeR: [number, number]; // pupil centres, L = viewer's left
  /** where a hat's brim centre sits, its tilt, and the head width there */
  hat: { x: number; y: number; rot: number; w: number };
  /** Jaw outline, viewer's left ear-lobe -> chin -> right ear-lobe, as x,y pairs in head space */
  jaw: number[];
  mouth: [number, number];
  /** three-quarter view turning to +x: far lens should be narrower */
  turned?: boolean;
}

export interface Limb { color: string; shade?: string; stripe?: string; cuff?: string; /** 0..1 how much of the arm the sleeve covers */ len?: number; /** extra sleeve thickness (puffer!) */ bulk?: number; /** sleeve never rips when the guns get big */ tough?: boolean }

export interface OutfitArt {
  /** Draw torso garment, neck hole at origin, down to y≈172. Must fully cover x ±62 at shoulders → ±48 at hips. */
  torso(c: Ctx, t: number): void;
  /** Optional layer drawn IN FRONT of the head's chin/neck (lapels, scarf, collar points). Torso space. */
  front?(c: Ctx, t: number): void;
  /** Optional layer drawn behind the whole body (cape, coat tails). Torso space. */
  back?(c: Ctx, t: number): void;
  sleeve: Limb;
  pants: Limb;
  shoe(c: Ctx, t: number): void; // FOOT SPACE
}

/** Accessory drawings. `h` describes the current head so items fit all of them (including rivals). */
export interface EyewearArt { draw(c: Ctx, h: HeadSpec, t: number): void }          // HEAD SPACE
export interface HatArt { draw(c: Ctx, h: HeadSpec, t: number): void; back?(c: Ctx, h: HeadSpec, t: number): void } // HEAD SPACE
export interface NeckArt { draw(c: Ctx, t: number): void }                            // TORSO SPACE, on top of outfit
export interface PropArt { draw(c: Ctx, t: number): void; /** 'hand' = HAND SPACE front hand; 'side' = ground space next to the feet, origin on the ground */ at: 'hand' | 'side' }
export interface BackdropArt {
  /**
   * World space: ground line y = 0, +y down, x = 0 is centre stage. The camera may show x ∈ [-1300, 1300], y ∈ [-1500, 420].
   * `far` and `near` are rasterised ONCE to a cached canvas (expensive detail is fine). far moves slower (parallax).
   */
  far(c: Ctx): void;
  near(c: Ctx): void;
  /** cheap per-frame life (blinking lights, steam, birds...). Keep under ~60 path ops. */
  live?(c: Ctx, t: number): void;
  /** colour at the very top, used to continue the sky upwards; and ground colour continued downwards */
  skyTop: string; ground: string;
}

/** A rival's drawn head + default body dressing, on the same rig as Ziad. */
export interface RivalArt {
  spec: HeadSpec;
  skin: string; skinDark: string;
  /** mood: 'idle' | 'attack' | 'hurt' | 'mogged' (defeated) */
  head(c: Ctx, mood: Mood, t: number): void; // HEAD SPACE
  outfit: OutfitArt;
  /** glove colour */
  glove: string;
  /** optional always-on extra drawn around the body, torso space (steam, screen glow, aura...) */
  extra?(c: Ctx, t: number): void;
}
export type Mood = 'idle' | 'attack' | 'hurt' | 'mogged';

/** Everything needed to draw Ziad (serialisable → posters, share links, hall of fame) */
export interface Look {
  head: HeadId;
  outfit: string; eyewear: string; hat: string; neck: string; prop: string; backdrop: string; // item ids, '' = none
  height: number; jaw: number; guns: number; aura: number; // 0..100
}
