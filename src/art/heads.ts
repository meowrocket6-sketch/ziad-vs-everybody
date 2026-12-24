import type { HeadId, HeadSpec } from '../core/types.ts';
import type { Ctx } from '../core/ink.ts';

/** Landmarks measured on the cutouts, in head space (chin at origin, eye line at -100). */
export const HEAD_SPECS: Record<HeadId, HeadSpec> = {
  smile: { id: 'smile', eyeL: [-30, -97], eyeR: [20, -102], hat: { x: 2, y: -143, rot: -0.06, w: 146 }, mouth: [0, -49],
    jaw: [-57, -52, -45, -27, -30, -10, -5, 0, 22, -6, 45, -27, 54, -47] },
  grin: { id: 'grin', eyeL: [-24, -99], eyeR: [26, -101], hat: { x: 0, y: -138, rot: -0.02, w: 142 }, mouth: [1, -48],
    jaw: [-57, -56, -49, -35, -37, -19, -16, -4, 4, 0, 24, -8, 40, -24, 50, -54] },
  side: { id: 'side', eyeL: [11, -100], eyeR: [48, -100], hat: { x: -3, y: -136, rot: 0.1, w: 158 }, mouth: [33, -48], turned: true,
    jaw: [-53, -53, -40, -36, -30, -21, -13, -8, 4, -1, 20, 1, 35, -1, 47, -10, 55, -36] },
};

const imgs = {} as Record<HeadId, HTMLImageElement>;
export function loadHeads(base: string): Promise<void> {
  return Promise.all((['side', 'smile', 'grin'] as HeadId[]).map((id) => {
    const im = new Image();
    im.src = `${base}ziad/head-${id}.webp`;
    imgs[id] = im;
    return im.decode().catch(() => new Promise<void>((ok) => { if (im.complete) ok(); else { im.onload = () => ok(); im.onerror = () => ok(); } }));
  })).then(() => undefined);
}
export function drawZiadHead(c: Ctx, id: HeadId) {
  const im = imgs[id];
  if (im?.complete && im.naturalWidth) c.drawImage(im, -112, -228, 224, 248);
}
