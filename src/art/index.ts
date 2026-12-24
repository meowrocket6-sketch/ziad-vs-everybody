/** Registers every art module on the rig. */
import { ART } from '../core/rig.ts';
import type { BackdropArt } from '../core/types.ts';
const mods = import.meta.glob(['./outfits.ts', './accessories.ts', './rivals.ts', './backdrops.ts'], { eager: true }) as Record<string, Record<string, unknown>>;
export const BACKDROPS: Record<string, BackdropArt> = {};
for (const m of Object.values(mods)) {
  if (m.OUTFITS) Object.assign(ART.outfit, m.OUTFITS); if (m.HATS) Object.assign(ART.hat, m.HATS); if (m.EYEWEAR) Object.assign(ART.eyewear, m.EYEWEAR);
  if (m.NECKS) Object.assign(ART.neck, m.NECKS); if (m.PROPS) Object.assign(ART.prop, m.PROPS); if (m.RIVAL_ART) Object.assign(ART.rival, m.RIVAL_ART);
  if (m.BACKDROPS) Object.assign(BACKDROPS, m.BACKDROPS);
}
