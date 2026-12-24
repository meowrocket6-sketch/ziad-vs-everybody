/** Bits that belong to nobody's outfit: the editing glitches that show up as Sus rises, and the ref who spots them. */
import { INK, clipped, ellipse, line, poly, shape, type Ctx } from '../core/ink.ts';

/** a chunk of badly blended pixels */
export function glitchBlock(c: Ctx, x: number, y: number, t: number, seed: number, cell = 15, alpha = 1) {
  const j = Math.floor(t * 9 + seed) % 3, S = cell * 1.5, o = (j - 1) * 2; c.save(); c.globalAlpha *= alpha;
  for (let i = 0; i < 9; i++) { c.fillStyle = [INK.red, INK.white, INK.blue, INK.ink][(i * 5 + j + seed) % 4]; c.fillRect(x + (i % 3) * cell - S + o, y + Math.floor(i / 3) * cell - S, cell, cell); }
  c.lineWidth = 3.5; c.strokeStyle = INK.ink; c.strokeRect(x - S + o, y - S, S * 2, S * 2); c.restore();
}

/** The ref, from the belt up, popping into frame between the fighters. Faces stage left, where Ziad is. Origin: ground, centre. */
export function drawRef(c: Ctx, t: number) {
  const body = (c: Ctx) => { c.moveTo(-74, 120); c.bezierCurveTo(-88, 0, -86, -96, -52, -122); c.quadraticCurveTo(0, -142, 52, -122); c.bezierCurveTo(86, -96, 88, 0, 74, 120); c.closePath(); };
  const arm = (p: number[]) => { line(c, p, 34); line(c, p, 26, INK.white); };
  const wag = Math.sin(t * 9) * 5;
  // card arm
  arm([62, -84, 122, -96, 134, -168 + wag]); c.save(); c.translate(138, -226 + wag); c.rotate(0.12 + Math.sin(t * 9) * 0.05);
  shape(c, INK.red, (c) => c.roundRect(-31, -46, 62, 86, 6), 4.5); c.font = '34px "League Gothic", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK.white; c.fillText('FAKE', 0, -4); c.restore();
  shape(c, INK.white, (c) => ellipse(c, 134, -182 + wag, 20, 18), 4);
  // striped shirt
  shape(c, INK.white, body, 0); clipped(c, body, (c) => { c.fillStyle = INK.ink; for (let i = -4; i < 5; i++) c.fillRect(i * 32 - 8, -150, 16, 280); }); shape(c, null, body, 5);
  shape(c, INK.ink, (c) => poly(c, [-26, -132, 0, -104, 26, -132, 14, -146, -14, -146]), 3);
  // head
  const head = (c: Ctx) => { c.moveTo(-58, -196); c.bezierCurveTo(-64, -150, -36, -128, 0, -128); c.bezierCurveTo(38, -128, 62, -152, 58, -200); c.bezierCurveTo(56, -262, -56, -262, -58, -196); c.closePath(); };
  c.beginPath(); head(c); c.lineWidth = 15; c.strokeStyle = INK.white; c.lineJoin = 'round'; c.stroke(); shape(c, '#c98f63', head, 5); shape(c, '#c98f63', (c) => ellipse(c, 60, -190, 11, 15), 4);
  shape(c, INK.ink, (c) => { c.moveTo(-62, -214); c.bezierCurveTo(-60, -276, 58, -278, 62, -216); c.quadraticCurveTo(0, -238, -62, -214); c.closePath(); }, 4); shape(c, INK.ink, (c) => { c.moveTo(-54, -220); c.quadraticCurveTo(-104, -220, -112, -202); c.quadraticCurveTo(-70, -204, -34, -212); c.closePath(); }, 4); shape(c, INK.gold, (c) => ellipse(c, -8, -246, 11), 3);
  // one eye squints, one eye does not believe it
  shape(c, INK.white, (c) => ellipse(c, -30, -188, 20, 22), 4); shape(c, INK.ink, (c) => ellipse(c, -38, -186, 7), 0); line(c, [8, -186, 34, -190], 6); line(c, [4, -206, 36, -202], 7); line(c, [-54, -218, -14, -214], 7);
  shape(c, '#8a5a3a', (c) => ellipse(c, -14, -166, 13, 10), 3.5);
  // whistle, at full volume
  shape(c, INK.gold, (c) => { c.roundRect(-52, -154, 34, 15, 4); }, 3.5); shape(c, INK.gold, (c) => ellipse(c, -50, -142, 12), 3.5); for (let i = 0; i < 3; i++) { const a = 2.5 + i * 0.42, r = 24 + ((t * 60) % 14); line(c, [-54 + Math.cos(a) * r, -146 + Math.sin(a) * r, -54 + Math.cos(a) * (r + 13), -146 + Math.sin(a) * (r + 13)], 4); }
  // magnifying glass
  arm([-62, -84, -112, -70, -138, -116]); const mx = -168 + Math.sin(t * 5) * 7, my = -196 + Math.cos(t * 5) * 5; line(c, [-136, -124, mx + 28, my + 40], 17); line(c, [-136, -124, mx + 28, my + 40], 9, INK.goldDark); shape(c, INK.white, (c) => ellipse(c, -138, -122, 19, 18), 4);
  const lens = (c: Ctx) => ellipse(c, mx, my, 50); shape(c, '#d4ecf5', lens, 0); clipped(c, lens, (c) => { for (let i = 0; i < 4; i++) glitchBlock(c, mx - 28 + (i % 2) * 56, my - 28 + (i >> 1) * 56, t, i, 19); }); shape(c, null, lens, 15); shape(c, null, lens, 7, INK.steel);
}
