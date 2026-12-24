/** Ziad's wardrobe: everything between the chin and the pavement. Torso space unless noted. */
import { INK, burst, clipped, ellipse, halftone, line, poly, rrect, shape, type Ctx } from '../core/ink.ts';
import { torsoPath } from '../core/rig.ts';
import type { Limb, OutfitArt } from '../core/types.ts';

type Path = (c: Ctx) => void;
const JEANS: Limb = { color: '#474851', shade: '#33343c' };

/** One cut-out garment: flat fill, one halftone shade down the right flank, optional inner print, then the outline on top. */
function garment(c: Ctx, fill: string, path: Path, dots: string, density = 0.3, edge = 20, inner?: Path) {
  shape(c, fill, path, 0);
  clipped(c, path, (c) => {
    inner?.(c);
    c.beginPath(); c.moveTo(edge + 6, -60); c.quadraticCurveTo(edge - 16, 90, edge + 10, 330); c.lineTo(170, 330); c.lineTo(170, -60); c.closePath();
    c.fillStyle = halftone(c, dots, density, 9); c.fill();
  });
  shape(c, null, path);
}

/** Five fat petals (one closed path, so a whole bunch prints in one go). */
function petals(c: Ctx, x: number, y: number, r: number, rot: number) {
  const k = r * 0.34, R = r * 1.42;
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5, b = a + (Math.PI * 2) / 5;
    if (!i) c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    c.bezierCurveTo(x + Math.cos(a - 0.08) * R, y + Math.sin(a - 0.08) * R, x + Math.cos(b + 0.08) * R, y + Math.sin(b + 0.08) * R, x + Math.cos(b) * k, y + Math.sin(b) * k);
  }
  c.closePath();
}
type Bloom = [x: number, y: number, r: number, rot: number];
function hibiscus(c: Ctx, fill: string, eye: string, blooms: Bloom[]) {
  shape(c, fill, (c) => { for (const b of blooms) petals(c, ...b); }, 3);
  shape(c, eye, (c) => { for (const [x, y, r] of blooms) ellipse(c, x, y, r * 0.24); }, 2.5);
}
function leaf(c: Ctx, x: number, y: number, len: number, rot: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0); c.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0); c.restore();
}

/* ───────────── shoes (FOOT SPACE) ───────────── */
/** Chunky running shoe: curved rocker sole, heel tab, one flash. */
function runner(upper: string, sole: string, flash: string, tab = flash) {
  return (c: Ctx) => {
    shape(c, upper, (c) => { c.moveTo(-19, -9); c.lineTo(15, -9); c.quadraticCurveTo(22, 5, 40, 7); c.quadraticCurveTo(50, 10, 49, 19); c.lineTo(-21, 19); c.quadraticCurveTo(-25, 4, -19, -9); c.closePath(); });
    shape(c, flash, (c) => poly(c, [-6, 14, 4, -3, 13, -3, 4, 14]), 0);
    shape(c, tab, (c) => rrect(c, -24, -8, 8, 15, 3), 2.5);
    shape(c, sole, (c) => { c.moveTo(-26, 13); c.lineTo(46, 13); c.quadraticCurveTo(56, 13, 52, 21); c.quadraticCurveTo(48, 26, 38, 26); c.lineTo(-20, 26); c.quadraticCurveTo(-30, 26, -26, 13); c.closePath(); }, 3.5);
  };
}
const flipFlop = (c: Ctx) => {
  shape(c, INK.skin, (c) => { c.moveTo(-17, -6); c.lineTo(15, -6); c.quadraticCurveTo(24, 6, 42, 8); c.quadraticCurveTo(52, 11, 48, 20); c.lineTo(-19, 20); c.closePath(); });
  line(c, [40, 9, 39, 16], 2.5, INK.skinDark);
  shape(c, INK.gold, (c) => poly(c, [2, 18, 14, -1, 22, 3, 32, 18]), 3.5);
  shape(c, INK.green, (c) => rrect(c, -24, 17, 77, 9, 4), 3.5);
};
const dressShoe = (c: Ctx) => {
  shape(c, '#2c2730', (c) => { c.moveTo(-18, -8); c.lineTo(14, -8); c.quadraticCurveTo(24, 6, 44, 10); c.quadraticCurveTo(57, 13, 55, 21); c.lineTo(-20, 21); c.closePath(); });
  shape(c, INK.ink, (c) => { c.rect(-22, 19, 78, 5); c.rect(-22, 19, 20, 7); }, 0);
  line(c, [22, 9, 34, 12, 43, 15], 4, INK.white);
};
const puffBoot = (c: Ctx) => {
  shape(c, INK.gold, (c) => { c.moveTo(-23, -26); c.quadraticCurveTo(0, -32, 22, -26); c.quadraticCurveTo(28, -14, 20, -6); c.quadraticCurveTo(28, 2, 46, 4); c.quadraticCurveTo(57, 8, 54, 20); c.lineTo(-24, 20); c.quadraticCurveTo(-32, 6, -24, -4); c.quadraticCurveTo(-32, -14, -23, -26); c.closePath(); });
  line(c, [-23, -5, 0, -1, 20, -6], 3.5);
  shape(c, INK.ink, (c) => rrect(c, -28, 16, 84, 10, 4), 0);
};
const moonBoot = (c: Ctx) => {
  shape(c, '#ece8dc', (c) => { c.moveTo(-23, -34); c.lineTo(23, -34); c.lineTo(23, -6); c.quadraticCurveTo(50, -6, 54, 16); c.lineTo(-26, 16); c.closePath(); });
  shape(c, INK.red, (c) => c.rect(-25, -27, 50, 9), 3);
  shape(c, INK.steelDark, (c) => { c.moveTo(-28, 11); c.lineTo(56, 11); c.lineTo(56, 26); for (let i = 0; i < 4; i++) { const x = 46 - i * 22; c.lineTo(x, 26); c.lineTo(x - 3, 20); c.lineTo(x - 9, 20); c.lineTo(x - 12, 26); } c.lineTo(-28, 26); c.closePath(); }, 3.5);
};
const boxingBoot = (c: Ctx) => {
  shape(c, INK.white, (c) => { c.moveTo(-22, -44); c.quadraticCurveTo(0, -50, 22, -44); c.lineTo(17, -10); c.quadraticCurveTo(26, 5, 42, 7); c.quadraticCurveTo(52, 10, 50, 20); c.lineTo(-21, 20); c.closePath(); });
  shape(c, INK.gold, (c) => poly(c, [-22, -44, 22, -44, 21, -35, -21, -35]), 3);
  shape(c, null, (c) => { c.moveTo(1, -26); c.lineTo(16, -26); c.moveTo(3, -15); c.lineTo(15, -15); c.moveTo(8, -4); c.lineTo(19, -4); }, 3.5, INK.red);
  shape(c, INK.gold, (c) => rrect(c, -25, 17, 78, 9, 4), 3.5);
};

/* ───────────── garments ───────────── */
/** Crew-neck rib. */
const rib: Path = (c) => { c.moveTo(-25, -3); c.quadraticCurveTo(0, 17, 25, -3); c.lineTo(34, 0); c.quadraticCurveTo(0, 34, -34, 0); c.closePath(); };

const tee: OutfitArt = {
  torso(c) {
    garment(c, INK.paper, torsoPath, INK.goldDark, 0.16);
    shape(c, '#eadcbd', rib, 3.5);
    line(c, [-45, 165, 45, 165], 3, '#cdb88c');
  },
  sleeve: { color: INK.paper, len: 0.42 }, pants: JEANS, shoe: runner('#322d2f', INK.white, INK.steelDark),
};

const FLEECE = '#b1a596', FLEECE_LO = '#8c8072';
const fleece: OutfitArt = {
  torso(c) {
    garment(c, FLEECE, torsoPath, '#6b6054', 0.3);
    shape(c, FLEECE_LO, (c) => poly(c, [-48.5, 160, 48.5, 160, 50, 176, -50, 176]));
    // black tee in the open neck, metal zip up both edges, collar folded out either side
    line(c, [0, 60, 0, 84], 10); line(c, [0, 60, 0, 84], 5, INK.steel);
    shape(c, '#322d2f', (c) => { c.moveTo(-25, -3); c.quadraticCurveTo(0, 17, 25, -3); c.lineTo(27, 14); c.lineTo(0, 62); c.lineTo(-27, 14); c.closePath(); }, 0);
    line(c, [-27, 12, 0, 62, 27, 12], 11); line(c, [-27, 12, 0, 62, 27, 12], 5, INK.steel);
    for (const s of [-1, 1]) shape(c, s < 0 ? '#c9bfb1' : '#bcb1a2', (c) => { c.moveTo(s * 23, -12); c.quadraticCurveTo(s * 48, -10, s * 58, 8); c.lineTo(s * 40, 42); c.lineTo(s * 24, 16); c.closePath(); });
    c.save(); c.translate(0, 64); c.rotate(0.25); shape(c, INK.white, (c) => rrect(c, -4, 0, 8, 17, 4), 3); c.restore();
  },
  sleeve: { color: FLEECE, cuff: FLEECE_LO, len: 0.84 }, pants: JEANS, shoe: runner('#322d2f', INK.white, INK.steelDark),
};

const tracksuit: OutfitArt = {
  torso(c) {
    garment(c, INK.green, torsoPath, INK.greenDark, 0.5, 20, (c) => {
      // three stripes, zero sport
      for (let i = 0; i < 3; i++) line(c, [-76, 44 + i * 17, 0, 76 + i * 17, 76, 44 + i * 17], 9, INK.paper);
    });
    shape(c, INK.greenDark, (c) => poly(c, [-48.5, 160, 48.5, 160, 50, 176, -50, 176]));
    line(c, [0, 14, 0, 160], 9); line(c, [0, 14, 0, 160], 4, INK.gold);
    for (const s of [-1, 1]) shape(c, INK.paper, (c) => { c.moveTo(s * 23, -12); c.quadraticCurveTo(s * 40, -8, s * 40, 6); c.quadraticCurveTo(s * 24, 20, s * 2, 24); c.lineTo(s * 2, 12); c.quadraticCurveTo(s * 18, 8, s * 23, -12); c.closePath(); });
    shape(c, INK.gold, (c) => rrect(c, -5, 24, 10, 18, 4), 3);
  },
  sleeve: { color: INK.green, stripe: INK.paper, cuff: INK.paper, len: 0.84 },
  pants: { color: INK.green, shade: INK.greenDark, stripe: INK.paper }, shoe: runner(INK.white, INK.paper, INK.green, INK.gold),
};

/** Boxy camp shirt: a touch wider than the torso so the hem swings. */
const campShirt: Path = (c) => {
  c.moveTo(-24, -2); c.quadraticCurveTo(-52, 2, -67, 16); c.lineTo(-61, 60); c.lineTo(-57, 178); c.lineTo(57, 178); c.lineTo(61, 60); c.lineTo(67, 16); c.quadraticCurveTo(52, 2, 24, -2); c.lineTo(0, 50); c.closePath();
};
const aloha: OutfitArt = {
  torso(c) {
    // swim shorts (drawn over the legs), then the shirt you can hear
    shape(c, INK.blue, (c) => poly(c, [-49, 166, 49, 166, 57, 226, 5, 229, 0, 200, -5, 229, -57, 226]));
    line(c, [-52, 214, -8, 217], 4, INK.sky); line(c, [52, 214, 8, 217], 4, INK.sky);
    shape(c, INK.skin, (c) => poly(c, [-24, -2, 24, -2, 0, 54]), 0);
    garment(c, INK.pink, campShirt, INK.redDark, 0.2, 26, (c) => {
      shape(c, INK.green, (c) => { leaf(c, -34, 74, 40, 0.75); leaf(c, -40, 52, 34, -1.9); leaf(c, 40, 100, 40, -2.5); leaf(c, 36, 126, 36, 2.2); leaf(c, -20, 150, 34, -0.7); leaf(c, 48, 40, 30, 2.4); }, 3);
      hibiscus(c, INK.gold, INK.red, [[-37, 66, 29, 0.3], [26, 176, 20, 0.2]]);
      hibiscus(c, INK.red, INK.gold, [[-31, 144, 27, 0], [50, 52, 22, 0.5]]);
      hibiscus(c, INK.white, INK.red, [[36, 116, 30, 0.9]]);
    });
    line(c, [0, 52, 0, 176], 4);
    for (const s of [-1, 1]) shape(c, '#f6a9a5', (c) => poly(c, [s * 23, -7, s * 46, 6, s * 35, 40, s * 23, 30, 0, 52]));
    shape(c, INK.white, (c) => { for (const y of [76, 112, 148]) ellipse(c, 0, y, 4.5); }, 2.5);
  },
  sleeve: { color: INK.pink, cuff: INK.gold, len: 0.44 }, pants: { color: INK.skin, shade: INK.skinDark }, shoe: flipFlop,
};

const MIDNIGHT = '#28315c', LAPEL = '#14162a';
const tux: OutfitArt = {
  back(c, t) { // tails
    const s = Math.sin(t * 2) * 2;
    shape(c, MIDNIGHT, (c) => { c.moveTo(-50, 150); c.lineTo(50, 150); c.lineTo(56 + s, 244); c.lineTo(34 + s, 262); c.lineTo(6, 190); c.lineTo(-6, 190); c.lineTo(-36 + s, 262); c.lineTo(-58 + s, 244); c.closePath(); });
  },
  torso(c, t) {
    garment(c, MIDNIGHT, torsoPath, LAPEL, 0.42, 30);
    // shirt front + studs
    shape(c, INK.white, (c) => { c.moveTo(-25, -3); c.quadraticCurveTo(0, 17, 25, -3); c.lineTo(30, 20); c.lineTo(0, 122); c.lineTo(-30, 20); c.closePath(); });
    shape(c, INK.ink, (c) => { for (const y of [48, 68, 88]) ellipse(c, 0, y, 4); }, 0);
    // cutaway front and peak lapels
    shape(c, INK.white, (c) => poly(c, [0, 122, 12, 176, -12, 176]), 3.5);
    for (const s of [-1, 1]) {
      shape(c, LAPEL, (c) => poly(c, [s * 25, -4, s * 40, 1, s * 52, 32, s * 63, 34, s * 1, 126, s * 22, 26]), 4);
      line(c, [s * 45, 38, s * 13, 92], 3, '#4c5792');
      shape(c, INK.white, (c) => poly(c, [s * 25, -9, s * 2, 11, s * 18, 27, s * 30, 5]), 3.5);
    }
    shape(c, INK.gold, (c) => ellipse(c, 0, 124, 6), 3);
    shape(c, INK.green, (c) => leaf(c, -37, 60, 20, 2.3), 3); shape(c, INK.red, (c) => ellipse(c, -36, 57, 10.5), 3.5); line(c, [-41, 56, -36, 52, -32, 57, -37, 61], 3, INK.redDark);
    shape(c, INK.white, (c) => poly(c, [34, 68, 33, 54, 40, 61, 46, 52, 51, 65]), 3);
    // the rental tag nobody needs to know about
    c.save(); c.translate(43, 160); c.rotate(-0.12 + Math.sin(t * 2.4) * 0.16);
    line(c, [0, 0, 0, 13], 3); shape(c, INK.gold, (c) => poly(c, [0, 10, 12, 19, 12, 44, -12, 44, -12, 19]), 3.5); shape(c, INK.ink, (c) => ellipse(c, 0, 20, 3), 0);
    line(c, [-6, 29, 6, 29], 3); line(c, [-6, 36, 6, 36], 3);
    c.restore();
  },
  sleeve: { color: MIDNIGHT, cuff: INK.white, len: 0.8 }, pants: { color: MIDNIGHT, shade: LAPEL, stripe: LAPEL }, shoe: dressShoe,
};

const PUFF_HI = '#5f86ea';
/** One stuffed baffle. */
const baffle = (y0: number, y1: number, w0: number, w1: number): Path => (c) => {
  const m = (y0 + y1) / 2, w = Math.max(w0, w1) + 13;
  c.moveTo(-w0, y0); c.quadraticCurveTo(0, y0 + 9, w0, y0); c.bezierCurveTo(w, y0 - 2, w + 2, m + 8, w1, y1);
  c.quadraticCurveTo(0, y1 + 10, -w1, y1); c.bezierCurveTo(-w - 2, m + 8, -w, y0 - 2, -w0, y0); c.closePath();
};
const puffer: OutfitArt = {
  torso(c, t) {
    const b = Math.sin(t * 2.2) * 1.5; // it breathes
    // snorkel collar: a stuffed ring the head sits down into
    shape(c, INK.blueDark, (c) => { c.moveTo(-60, 30); c.bezierCurveTo(-92, -26, -74, -52, -46, -44); c.lineTo(46, -44); c.bezierCurveTo(74, -52, 92, -26, 60, 30); c.closePath(); });
    const rows: [number, number, number, number][] = [[142, 176, 66, 56], [104, 146, 84 + b, 68], [62, 108, 98 + b, 86 + b], [20, 66, 88 + b, 98 + b]];
    for (const r of rows) shape(c, INK.blue, baffle(...r));
    clipped(c, (c) => { for (const r of rows) baffle(...r)(c); }, (c) => {
      c.fillStyle = halftone(c, INK.blueDark, 0.45, 9); c.beginPath(); c.moveTo(36, 0); c.quadraticCurveTo(14, 90, 34, 190); c.lineTo(140, 190); c.lineTo(140, 0); c.closePath(); c.fill();
    });
    // glossy highlights
    line(c, [-92, 36, -84, 30, -70, 27], 7, PUFF_HI); line(c, [-98, 82, -91, 75, -76, 72], 7, PUFF_HI); line(c, [-82, 122, -76, 116, -64, 113], 7, PUFF_HI);
    // storm flap, zip and the collar's front rolls
    shape(c, INK.gold, (c) => rrect(c, -7, 26, 14, 154, 5), 3.5);
    for (const s of [-1, 1]) shape(c, s < 0 ? PUFF_HI : INK.blue, (c) => { c.moveTo(s * 20, -20); c.bezierCurveTo(s * 50, -52, s * 104, -30, s * 90, 8); c.bezierCurveTo(s * 80, 36, s * 30, 40, s * 4, 28); c.bezierCurveTo(s * 18, 14, s * 24, 0, s * 20, -20); c.closePath(); });
  },
  sleeve: { color: INK.blue, stripe: PUFF_HI, cuff: INK.gold, len: 0.84, bulk: 17, tough: true }, pants: { color: '#474851', shade: '#33343c' }, shoe: puffBoot,
};

const SUIT = '#f3f0e6';
const moonsuit: OutfitArt = {
  back(c) { // life-support pack
    shape(c, INK.steel, (c) => rrect(c, -80, -30, 160, 150, 20));
    shape(c, INK.steelDark, (c) => { c.rect(-80, 26, 160, 12); }, 3);
  },
  torso(c, t) {
    garment(c, SUIT, torsoPath, INK.steelDark, 0.28, 24, (c) => {
      c.fillStyle = INK.red; c.fillRect(-80, 148, 160, 12);
    });
    line(c, [-49, 147, 49, 147], 3); line(c, [-49, 161, 49, 161], 3);
    // hoses
    for (const s of [-1, 1]) for (const [w, col] of [[13, INK.ink], [7, s < 0 ? INK.red : INK.blue]] as [number, string][]) { c.beginPath(); c.moveTo(s * 20, 116); c.bezierCurveTo(s * 60, 126, s * 54, 60, s * 42, 34); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke(); }
    // controls
    shape(c, INK.steel, (c) => rrect(c, -30, 90, 60, 46, 7));
    shape(c, INK.blueDark, (c) => rrect(c, -23, 97, 26, 16, 3), 3);
    const k = Math.sin(t * 3) * 5; line(c, [-19, 105, -13, 105 - k, -7, 105 + k, -1, 105], 2.5, INK.sky);
    shape(c, Math.sin(t * 5) > 0 ? INK.red : INK.redDark, (c) => ellipse(c, 17, 105, 7), 3);
    shape(c, INK.gold, (c) => rrect(c, -22, 119, 12, 10, 3), 2.5); shape(c, INK.green, (c) => rrect(c, -5, 119, 12, 10, 3), 2.5); shape(c, INK.white, (c) => rrect(c, 12, 119, 12, 10, 3), 2.5);
    // neck ring
    shape(c, INK.steel, (c) => { c.moveTo(-27, -8); c.quadraticCurveTo(0, 12, 27, -8); c.lineTo(46, -2); c.quadraticCurveTo(44, 14, 34, 19); c.quadraticCurveTo(0, 36, -34, 19); c.quadraticCurveTo(-44, 14, -46, -2); c.closePath(); });
    c.beginPath(); c.moveTo(-41, 3); c.quadraticCurveTo(0, 31, 41, 3); c.lineWidth = 4; c.strokeStyle = INK.white; c.stroke();
    for (const x of [-34, 34]) shape(c, INK.gold, (c) => ellipse(c, x, 11, 4.5), 2.5);
  },
  sleeve: { color: SUIT, stripe: INK.red, cuff: INK.steel, len: 0.82, bulk: 7, tough: true }, pants: { color: SUIT, shade: '#cfcabb', stripe: INK.red }, shoe: moonBoot,
};

const SATIN_HI = '#f2664f';
const robeBody: Path = (c) => {
  c.moveTo(-24, -4); c.quadraticCurveTo(-54, 0, -70, 16); c.lineTo(-61, 62); c.lineTo(-50, 138); c.quadraticCurveTo(-62, 190, -76, 236); c.lineTo(-22, 246); c.lineTo(-7, 146); c.lineTo(7, 146); c.lineTo(22, 246); c.lineTo(76, 236);
  c.quadraticCurveTo(62, 190, 50, 138); c.lineTo(61, 62); c.lineTo(70, 16); c.quadraticCurveTo(54, 0, 24, -4); c.lineTo(0, 98); c.closePath();
};
const robe: OutfitArt = {
  back(c, t) { // the train
    const s = Math.sin(t * 1.8) * 5, u = Math.sin(t * 1.8 + 1.2) * 4;
    const hem: Path = (c) => { c.moveTo(-60, 20); c.lineTo(60, 20); c.quadraticCurveTo(84, 170, 104 + s, 290); c.quadraticCurveTo(66, 276 + u, 40, 294); c.quadraticCurveTo(6, 278 - u, -26, 298); c.quadraticCurveTo(-64, 284 + u, -126 + s, 306); c.quadraticCurveTo(-76, 262, -60, 20); c.closePath(); };
    shape(c, INK.redDark, hem, 0);
    clipped(c, hem, (c) => { c.beginPath(); c.moveTo(-136 + s, 306); c.quadraticCurveTo(-64, 282 + u, -26, 296); c.quadraticCurveTo(6, 276 - u, 40, 292); c.quadraticCurveTo(66, 274 + u, 118 + s, 288); c.lineWidth = 34; c.strokeStyle = INK.ink; c.stroke(); c.lineWidth = 26; c.strokeStyle = INK.gold; c.stroke(); });
    shape(c, null, hem);
  },
  torso(c, t) {
    // bare chest and champion's trunks underneath
    shape(c, INK.skin, (c) => poly(c, [-26, -4, 26, -4, 8, 110, -8, 110]), 0);
    line(c, [-10, 62, 0, 66, 10, 62], 3, INK.skinDark);
    shape(c, INK.white, (c) => poly(c, [-46, 134, 46, 134, 50, 214, 6, 216, 0, 186, -6, 216, -50, 214]));
    garment(c, INK.red, robeBody, INK.redDark, 0.42, 34, (c) => {
      shape(c, null, (c) => { c.moveTo(-52, 40); c.lineTo(-44, 128); c.moveTo(-54, 170); c.lineTo(-62, 226); }, 8, SATIN_HI);
    });
    for (const s of [-1, 1]) {
      // gold shawl collar running down into the front edges
      shape(c, INK.gold, (c) => { c.moveTo(s * 23, -9); c.quadraticCurveTo(s * 46, -6, s * 50, 12); c.quadraticCurveTo(s * 42, 70, s * 10, 134); c.lineTo(0, 134); c.lineTo(0, 98); c.quadraticCurveTo(s * 20, 50, s * 23, -9); c.closePath(); });
      shape(c, INK.gold, (c) => poly(c, [s * 7, 142, s * 20, 142, s * 32, 231, s * 74, 223, s * 78, 238, s * 22, 249]), 3.5);
    }
    // sash
    shape(c, INK.gold, (c) => { c.moveTo(-52, 126); c.quadraticCurveTo(0, 138, 52, 126); c.lineTo(51, 146); c.quadraticCurveTo(0, 158, -51, 146); c.closePath(); });
    c.save(); c.translate(-12, 142); c.rotate(Math.sin(t * 2) * 0.06);
    shape(c, INK.gold, (c) => poly(c, [-6, 0, 8, 0, 6, 56, -14, 52])); shape(c, INK.gold, (c) => poly(c, [0, 0, 14, 0, 26, 44, 9, 50])); c.restore();
    shape(c, INK.goldDark, (c) => rrect(c, -22, 128, 24, 25, 7));
    shape(c, INK.white, (c) => burst(c, -47, 30, 13, 5.5, 5, -Math.PI / 2), 3);
  },
  sleeve: { color: INK.red, stripe: SATIN_HI, cuff: INK.gold, len: 0.8, bulk: 7 }, pants: { color: INK.skin, shade: INK.skinDark }, shoe: boxingBoot,
};

export const OUTFITS: Record<string, OutfitArt> = { tee, fleece, tracksuit, aloha, tux, puffer, moonsuit, robe };
