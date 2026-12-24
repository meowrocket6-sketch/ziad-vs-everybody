/** Hats, eyewear, neckwear and props. Everything here is a paper cut-out pinned onto a photo, so: fat outlines, flat inks, no whispering. */
import { INK, LW, burst, clipped, ellipse, halftone, line, poly, rrect, shape, type Ctx } from '../core/ink.ts';
import type { EyewearArt, HatArt, HeadSpec, NeckArt, PropArt } from '../core/types.ts';

type Path = (c: Ctx) => void;
const GOLD_HI = '#ffd978';

/** Flat fill, optional print, one halftone shade area, outline on top. */
function cut(c: Ctx, fill: string, path: Path, dots: string, density: number, area: Path, print?: Path) {
  shape(c, fill, path, 0);
  clipped(c, path, (c) => { print?.(c); c.beginPath(); area(c); c.fillStyle = halftone(c, dots, density, 9); c.fill(); });
  shape(c, null, path);
}
/** Coloured line with an ink outline: cords, straps, stems. */
function rope(c: Ctx, path: Path, w: number, col: string, lw = 3) {
  c.beginPath(); path(c); c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = w + lw * 2; c.strokeStyle = INK.ink; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
}
function glint(c: Ctx, x: number, y: number, r: number) { if (r > 5) shape(c, INK.white, (c) => burst(c, x, y, r, r * 0.3, 4), 2.5); }
/** Twinkle radius: mostly off, now and then a flash. */
const twinkle = (t: number, r: number, off = 0) => r * Math.max(0, Math.sin(t * 2.1 + off)) ** 3;

/* ═════════════ HATS ═════════════ */
/** Hat frame: brim centre at the origin, tilted with the head, head width normalised to 146 (so hair spans x ±76, top about y -62). */
function onHead(c: Ctx, h: HeadSpec, draw: Path) {
  const k = h.hat.w / 146;
  c.save(); c.translate(h.hat.x, h.hat.y); c.rotate(h.hat.rot); c.scale(k, k); draw(c); c.restore();
}
const rightSide: Path = (c) => { c.moveTo(34, -240); c.quadraticCurveTo(52, -60, 26, 60); c.lineTo(200, 60); c.lineTo(200, -240); c.closePath(); };

const cap: HatArt = {
  back(c, h) {
    onHead(c, h, (c) => { // the peak, pointing at the past
      const r = h.turned ? 1 : 0.86;
      shape(c, INK.blue, (c) => { c.moveTo(-60, -22); c.bezierCurveTo(-110 * r, -26, -150 * r, 2, -152 * r, 26); c.quadraticCurveTo(-150 * r, 36, -138 * r, 34); c.bezierCurveTo(-112 * r, 26, -90, 28, -60, 34); c.closePath(); });
      line(c, [-84, 12, -108 * r, 11, -134 * r, 21], 3, INK.sky);
    });
  },
  draw(c, h) {
    onHead(c, h, (c) => {
      const x = h.turned ? 20 : 0;
      const dome: Path = (c) => {
        c.moveTo(-83, 10); c.bezierCurveTo(-92, -52, -56, -88, 0, -88); c.bezierCurveTo(56, -88, 92, -52, 83, 10); c.quadraticCurveTo(62, 16, x + 35, 17);
        c.bezierCurveTo(x + 36, -30, x - 36, -30, x - 35, 17); c.quadraticCurveTo(-62, 16, -83, 10); c.closePath();
      };
      cut(c, INK.red, dome, INK.redDark, 0.42, rightSide);
      c.beginPath(); c.moveTo(0, -88); c.quadraticCurveTo(x * 1.2, -60, x, -20); c.moveTo(-8, -87); c.quadraticCurveTo(-60, -66, -62, 13); c.moveTo(8, -87); c.quadraticCurveTo(62, -66, 64, 13); c.lineWidth = 3; c.strokeStyle = INK.ink; c.stroke();
      shape(c, INK.blue, (c) => { c.moveTo(-16, -87); c.quadraticCurveTo(0, -103, 16, -87); c.closePath(); });
      // snap strap across the gap
      shape(c, INK.blue, (c) => { c.moveTo(x - 40, 4); c.quadraticCurveTo(x, 10, x + 40, 4); c.lineTo(x + 40, 17); c.quadraticCurveTo(x, 24, x - 40, 17); c.closePath(); });
      c.beginPath(); for (const d of [-22, -8, 6, 20]) ellipse(c, x + d, 13, 3); c.fillStyle = INK.white; c.fill();
    });
  },
};

const STRAW = '#efcb73';
const straw: HatArt = {
  draw(c, h) {
    onHead(c, h, (c) => {
      const crown: Path = (c) => { c.moveTo(-79, 0); c.bezierCurveTo(-82, -56, -70, -98, -26, -96); c.quadraticCurveTo(0, -82, 26, -96); c.bezierCurveTo(70, -98, 82, -56, 79, 0); c.closePath(); };
      const weave = (c: Ctx, ys: number[], w: number, bow: number) => { c.beginPath(); for (const y of ys) { c.moveTo(-w, y); c.quadraticCurveTo(0, y + bow, w, y); } c.lineWidth = 2.5; c.strokeStyle = INK.goldDark; c.stroke(); };
      // frayed ends sticking out of the brim
      shape(c, STRAW, (c) => poly(c, [-116, -14, -144, -13, -137, -7, -150, -1, -137, 3, -143, 11, -112, 12]), 3.5);
      shape(c, STRAW, (c) => poly(c, [116, -14, 144, -14, 137, -8, 151, -3, 137, 2, 144, 10, 112, 12]), 3.5);
      cut(c, STRAW, crown, INK.goldDark, 0.3, rightSide, (c) => { weave(c, [-82, -68, -54], 90, 10); shape(c, INK.red, (c) => { c.moveTo(-90, -40); c.quadraticCurveTo(0, -28, 90, -40); c.lineTo(90, 0); c.lineTo(-90, 0); c.closePath(); }); });
      const brim: Path = (c) => { c.moveTo(-136, -4); c.bezierCurveTo(-120, -22, -60, -14, 0, -10); c.bezierCurveTo(60, -14, 120, -22, 136, -4); c.bezierCurveTo(110, 16, 50, 21, 0, 21); c.bezierCurveTo(-50, 21, -110, 16, -136, -4); c.closePath(); };
      shape(c, '#f7dc94', brim); clipped(c, brim, (c) => weave(c, [-6, 3], 134, 18));
    });
  },
};

const HAT_BLACK = '#3a3444';
const tophat: HatArt = {
  draw(c, h) {
    onHead(c, h, (c) => {
      const crown: Path = (c) => { c.moveTo(-80, 2); c.quadraticCurveTo(-74, -80, -88, -160); c.quadraticCurveTo(0, -176, 88, -160); c.quadraticCurveTo(74, -80, 80, 2); c.closePath(); };
      cut(c, HAT_BLACK, crown, INK.ink, 0.5, rightSide, (c) => {
        shape(c, '#6a6280', (c) => { c.moveTo(-68, -166); c.quadraticCurveTo(-58, -80, -62, 10); c.lineTo(-46, 10); c.quadraticCurveTo(-42, -80, -48, -166); c.closePath(); }, 0);
        shape(c, INK.red, (c) => { c.moveTo(-90, -46); c.quadraticCurveTo(0, -34, 90, -46); c.lineTo(90, 4); c.lineTo(-90, 4); c.closePath(); });
      });
      shape(c, HAT_BLACK, (c) => { c.moveTo(-130, -26); c.bezierCurveTo(-112, -30, -96, -6, -70, -8); c.quadraticCurveTo(0, 2, 70, -8); c.bezierCurveTo(96, -6, 112, -30, 130, -26); c.bezierCurveTo(130, 4, 70, 20, 0, 20); c.bezierCurveTo(-70, 20, -130, 4, -130, -26); c.closePath(); });
      c.beginPath(); c.moveTo(-112, -8); c.quadraticCurveTo(-84, 9, -34, 11); c.lineWidth = 4; c.strokeStyle = '#6a6280'; c.stroke();
    });
  },
};

function daisy(c: Ctx, x: number, y: number, r: number, rot: number) {
  shape(c, INK.white, (c) => { for (let i = 0; i < 6; i++) { const a = rot + i * 1.0472, b = a + 1.0472, k = r * 0.4, R = r * 1.4; if (!i) c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); c.bezierCurveTo(x + Math.cos(a) * R, y + Math.sin(a) * R, x + Math.cos(b) * R, y + Math.sin(b) * R, x + Math.cos(b) * k, y + Math.sin(b) * k); } c.closePath(); }, 3);
  shape(c, INK.gold, (c) => ellipse(c, x, y, r * 0.32), 2.5);
}
const bucket: HatArt = {
  draw(c, h) {
    onHead(c, h, (c) => {
      const crown: Path = (c) => { c.moveTo(-84, -4); c.lineTo(-68, -74); c.quadraticCurveTo(-64, -88, -46, -89); c.quadraticCurveTo(0, -94, 46, -89); c.quadraticCurveTo(64, -88, 68, -74); c.lineTo(84, -4); c.closePath(); };
      cut(c, INK.green, crown, INK.greenDark, 0.5, rightSide);
      daisy(c, -44, -56, 17, 0.2); daisy(c, 6, -44, 19, 0.7); daisy(c, 52, -62, 15, 0.1);
      const brim: Path = (c) => { c.moveTo(-84, -20); c.quadraticCurveTo(0, -8, 84, -20); c.quadraticCurveTo(104, 0, 120, 26); c.quadraticCurveTo(60, 17, 0, 18); c.quadraticCurveTo(-60, 17, -120, 26); c.quadraticCurveTo(-104, 0, -84, -20); c.closePath(); };
      shape(c, '#3fa76d', brim);
      c.beginPath(); c.moveTo(-97, 4); c.quadraticCurveTo(0, 4, 97, 4); c.setLineDash([10, 7]); c.lineWidth = 3; c.strokeStyle = INK.paper; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]);
    });
  },
};

/** Moon position on the ring plane; negative y half goes behind the head. */
const moonAt = (t: number) => { const a = t * 1.1; return [Math.cos(a) * 138, -16 + Math.sin(a) * 26, Math.sin(a)] as const; };
function moon(c: Ctx, x: number, y: number, s: number) { shape(c, INK.white, (c) => ellipse(c, x, y, 12 + s * 2)); shape(c, INK.steel, (c) => ellipse(c, x + 3, y + 2, 3.5), 0); }
function ring(c: Ctx, from: number, to: number) { // half a ring; the cut ends stay open so front and back halves meet cleanly
  shape(c, INK.sky, (c) => { c.ellipse(0, -16, 152, 34, 0, from, to); c.ellipse(0, -16, 104, 15, 0, to, from, true); c.closePath(); }, 0);
  c.lineCap = 'butt'; c.beginPath(); c.ellipse(0, -16, 131, 25, 0, from, to); c.lineWidth = 7; c.strokeStyle = INK.white; c.stroke();
  c.beginPath(); c.ellipse(0, -16, 152, 34, 0, from, to); c.moveTo(from ? -104 : 104, -16); c.ellipse(0, -16, 104, 15, 0, from, to); c.lineWidth = LW; c.strokeStyle = INK.ink; c.stroke();
}
const saturn: HatArt = {
  back(c, h, t) { onHead(c, h, (c) => { c.rotate(-0.1); ring(c, Math.PI, Math.PI * 2); const [x, y, s] = moonAt(t); if (s < 0) moon(c, x, y, s); }); },
  draw(c, h, t) {
    onHead(c, h, (c) => {
      const globe: Path = (c) => { c.moveTo(-86, 2); c.bezierCurveTo(-96, -60, -54, -104, 0, -104); c.bezierCurveTo(54, -104, 96, -60, 86, 2); c.quadraticCurveTo(0, 18, -86, 2); c.closePath(); };
      cut(c, INK.gold, globe, INK.redDark, 0.3, rightSide, (c) => {
        const band = (y: number, w: number, col: string) => { c.beginPath(); c.moveTo(-100, y); c.quadraticCurveTo(0, y + 20, 100, y); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
        band(-92, 13, INK.goldDark); band(-66, 11, INK.paper); band(-46, 12, INK.goldDark); band(-28, 7, INK.paper);
      });
      c.rotate(-0.1); ring(c, 0, Math.PI);
      const [x, y, s] = moonAt(t); if (s >= 0) moon(c, x, y, s);
    });
  },
};

const crown: HatArt = {
  draw(c, h, t) {
    onHead(c, h, (c) => {
      // receipt first, so it hangs from under the rim
      c.save(); c.translate(80, -6); c.rotate(-0.12 + Math.sin(t * 2) * 0.1);
      shape(c, INK.white, (c) => poly(c, [-4, 0, 26, 0, 27, 66, 21, 60, 15, 67, 9, 60, 3, 67, -3, 61]), 3.5);
      c.beginPath(); for (const [y, w] of [[18, 16], [27, 12], [36, 16], [47, 9]]) { c.moveTo(3, y); c.lineTo(3 + w, y); } c.lineWidth = 3; c.strokeStyle = INK.ink; c.stroke(); c.restore();
      // velvet, then gold
      shape(c, INK.red, (c) => { c.moveTo(-82, -30); c.bezierCurveTo(-92, -104, -30, -98, 0, -92); c.bezierCurveTo(30, -98, 92, -104, 82, -30); c.closePath(); });
      const body: Path = (c) => { c.moveTo(-80, -2); poly2(c, [-96, -92, -58, -52, -48, -106, -20, -56, 0, -118, 20, -56, 48, -106, 58, -52, 96, -92, 80, -2]); c.quadraticCurveTo(0, 22, -80, -2); c.closePath(); };
      cut(c, INK.gold, body, INK.goldDark, 0.42, rightSide, (c) => line(c, [-72, -14, -84, -72], 8, GOLD_HI));
      c.beginPath(); c.moveTo(-82, -22); c.quadraticCurveTo(0, 2, 82, -22); c.lineWidth = LW; c.strokeStyle = INK.ink; c.stroke();
      for (const [x, y] of [[-96, -94], [-48, -108], [0, -121], [48, -108], [96, -94]]) shape(c, x % 96 ? INK.white : INK.gold, (c) => ellipse(c, x, y, 9));
      shape(c, INK.red, (c) => poly(c, [0, -46, 14, -28, 0, -12, -14, -28])); line(c, [-5, -29, 0, -36], 3, INK.white);
      for (const s of [-1, 1]) { shape(c, INK.blue, (c) => ellipse(c, s * 42, -33, 9, 10), 3.5); }
      for (const [x, y] of [[-60, -7], [-22, 0], [22, 0], [60, -7]]) shape(c, x % 4 ? INK.green : INK.white, (c) => ellipse(c, x, y, 4.5), 2.5);
      glint(c, -88, -66, twinkle(t, 22));
    });
  },
};
/** lineTo run, for mixing straight points into a curved path. */
function poly2(c: Ctx, pts: number[]) { for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); }

/* Pharaoh Mode. Head space rather than hat space: it has to frame the jaw as well as the hair. */
const nemesBlue = (c: Ctx, path: Path, w: number) => { c.beginPath(); path(c); c.lineWidth = w; c.strokeStyle = INK.blue; c.lineCap = 'butt'; c.stroke(); };
const nemes: HatArt = {
  back(c, h) { // wings and lappets: over the shoulders, behind the face
    const x = h.turned ? 6 : h.hat.x;
    c.save(); c.translate(x, 0);
    for (const s of [-1, 1]) {
      const k = h.turned && s > 0 ? 0.9 : 1;
      c.save(); c.scale(s * k, 1);
      const cloth: Path = (c) => {
        c.moveTo(20, -180); c.lineTo(94, -150); c.bezierCurveTo(102, -104, 114, -62, 123, -26); c.quadraticCurveTo(127, 0, 106, 5); c.lineTo(90, 7);
        c.lineTo(88, 96); c.lineTo(44, 96); c.lineTo(38, 5); c.lineTo(12, -6); c.closePath();
      };
      shape(c, INK.gold, cloth, 0);
      clipped(c, cloth, (c) => {
        nemesBlue(c, (c) => { for (let y = -150; y < 0; y += 18) { c.moveTo(40, y); c.quadraticCurveTo(92, y + 4, 150, y + 34); } for (let y = 21; y < 84; y += 18) { c.moveTo(30, y); c.lineTo(100, y); } }, 9);
        shape(c, INK.gold, (c) => c.rect(30, 82, 70, 20));
        // shade where the cloth tucks in behind the face
        c.beginPath(); c.moveTo(20, -180); c.lineTo(66, -120); c.quadraticCurveTo(92, -40, 64, 100); c.lineTo(20, 100); c.closePath(); c.fillStyle = halftone(c, INK.blueDark, 0.34, 9); c.fill();
      });
      shape(c, null, cloth);
      c.restore();
    }
    c.restore();
  },
  draw(c, h, t) {
    // brow line: left end, middle, right end
    const [lx, ly, mx, my, rx, ry] = h.turned ? [-62, -94, 26, -131, 82, -103] : [h.hat.x - 71, -92, h.hat.x, -130, h.hat.x + 70, -93];
    const ox = h.turned ? 0 : h.hat.x;
    const brow = (c: Ctx, d: number) => { c.bezierCurveTo(lx + 10, ly - 26 - d, mx - 34, my - d, mx, my - d); c.bezierCurveTo(mx + 30, my - d, rx - 10, ry - 24 - d, rx, ry - d); };
    const dome: Path = (c) => {
      c.moveTo(lx, ly); brow(c, 0); c.lineTo(ox + 99, -122); c.bezierCurveTo(ox + 104, -186, ox + 56, -220, ox, -220); c.bezierCurveTo(ox - 56, -220, ox - 104, -186, ox - 99, -122); c.closePath();
    };
    shape(c, INK.gold, dome, 0);
    clipped(c, dome, (c) => {
      nemesBlue(c, (c) => { for (let i = 0; i < 5; i++) { const y = -124 - i * 19; c.moveTo(ox - 116, y + 22 + i * 3); c.bezierCurveTo(ox - 76, y - 20, ox + 76, y - 20, ox + 116, y + 22 + i * 3); } }, 9);
      c.beginPath(); c.moveTo(ox + 40, -230); c.quadraticCurveTo(ox + 76, -170, ox + 58, -80); c.lineTo(ox + 130, -80); c.lineTo(ox + 130, -230); c.closePath(); c.fillStyle = halftone(c, INK.blueDark, 0.34, 9); c.fill();
    });
    shape(c, null, dome);
    // gold frontlet
    shape(c, GOLD_HI, (c) => { c.moveTo(lx, ly + 3); brow(c, -3); c.lineTo(rx + 5, ry - 12); c.bezierCurveTo(rx - 8, ry - 38, mx + 32, my - 15, mx, my - 15); c.bezierCurveTo(mx - 36, my - 15, lx + 4, ly - 40, lx - 5, ly - 11); c.closePath(); });
    // uraeus: rearing cobra, hood open
    c.save(); c.translate(mx, my - 4); c.rotate(h.hat.rot * 0.6);
    shape(c, INK.gold, (c) => { c.moveTo(-9, 4); c.bezierCurveTo(-13, -8, -24, -18, -21, -36); c.bezierCurveTo(-19, -48, -12, -52, -10, -58); c.bezierCurveTo(-10, -74, 10, -74, 10, -58); c.bezierCurveTo(12, -52, 19, -48, 21, -36); c.bezierCurveTo(24, -18, 13, -8, 9, 4); c.closePath(); });
    shape(c, INK.blue, (c) => { c.moveTo(0, -2); c.bezierCurveTo(-16, -18, -14, -40, 0, -46); c.bezierCurveTo(14, -40, 16, -18, 0, -2); c.closePath(); }, 3);
    line(c, [-7, -30, 7, -30], 3.5, GOLD_HI); line(c, [-7, -20, 7, -20], 3.5, GOLD_HI);
    c.beginPath(); ellipse(c, -4.5, -60, 2.6); ellipse(c, 4.5, -60, 2.6); c.fillStyle = INK.redDark; c.fill();
    glint(c, 27, -58, twinkle(t, 17));
    c.restore();
  },
};

export const HATS: Record<string, HatArt> = { cap, straw, tophat, bucket, saturn, crown, nemes };

/* ═════════════ EYEWEAR ═════════════ */
interface Eyes { /** lens centres on the eye line */ l: number; r: number; /** far-lens squeeze */ k: number; /** where the temple arms meet the ears */ earL: number; earR: number; turned: boolean }
/** Eye frame: origin between the pupils, x along the eye line. */
function onEyes(c: Ctx, h: HeadSpec, draw: (c: Ctx, e: Eyes) => void) {
  const [ax, ay] = h.eyeL, [bx, by] = h.eyeR, mx = (ax + bx) / 2, d = Math.hypot(bx - ax, by - ay) / 2, tn = !!h.turned, j = h.jaw;
  c.save(); c.translate(mx, (ay + by) / 2 + 2); c.rotate(Math.atan2(by - ay, bx - ax));
  draw(c, { l: -d, r: d, k: tn ? 0.5 : 1, earL: (tn ? -52 : j[0] - 5) - mx, earR: (tn ? 62 : j[j.length - 2] + 6) - mx, turned: tn });
  c.restore();
}
/** Place a lens path drawn with its OUTER side at +x; stroke weight stays even because only the path is scaled. */
const lens = (x: number, sx: number, p: Path, z = 1): Path => (c) => { c.save(); c.translate(x, 0); c.scale(sx * z, z); p(c); c.restore(); };
const both = (e: Eyes, p: Path, z = 1): Path => (c) => { lens(e.l, -1, p, z)(c); lens(e.r, e.k, p, z)(c); };
function temples(c: Ctx, e: Eyes, out: number, y: number, w: number, col: string) {
  rope(c, (c) => { c.moveTo(e.l - out, y); c.lineTo(e.earL, y - 1); if (!e.turned) { c.moveTo(e.r + out, y); c.lineTo(e.earR, y - 1); } }, w, col, 3);
}
/** Diagonal glare across both lenses. */
function glare(c: Ctx, e: Eyes, p: Path, col: string = INK.white, a = 0.85) {
  clipped(c, p, (c) => { c.globalAlpha = a; shape(c, col, (c) => { for (const [x, k] of [[e.l, 1], [e.r, e.k]]) { poly(c, [x - 3 * k, -22, x + 4 * k, -22, x - 12 * k, 24, x - 19 * k, 24]); poly(c, [x + 8 * k, -22, x + 11 * k, -22, x - 5 * k, 24, x - 8 * k, 24]); } }, 0); });
}

const wayfarer: Path = (c) => { c.moveTo(-21, -13); c.lineTo(22, -18); c.quadraticCurveTo(28, -18, 26, -9); c.bezierCurveTo(23, 14, 14, 19, 2, 19); c.bezierCurveTo(-14, 19, -20, 6, -21, -13); c.closePath(); };
const FRAME = '#4a4d55';
const blues: EyewearArt = {
  draw(c, h) {
    onEyes(c, h, (c, e) => {
      temples(c, e, 20, -11, 5, FRAME);
      rope(c, (c) => { c.moveTo(e.l + 18, -8); c.quadraticCurveTo((e.l + e.r) / 2, -14, e.r - 18 * e.k, -8); }, 6, FRAME);
      shape(c, FRAME, both(e, wayfarer));
      const glass = both(e, wayfarer, 0.77);
      shape(c, INK.blue, glass, 0);
      clipped(c, glass, (c) => { shape(c, '#4f86f0', (c) => { c.moveTo(-70, 18); c.lineTo(-70, 4); c.quadraticCurveTo(0, -4, 70, 4); c.lineTo(70, 18); c.closePath(); }, 0); });
      glare(c, e, glass, '#cfe6fb', 0.75);
      shape(c, null, glass, 2.5);
    });
  },
};

const teardrop: Path = (c) => { c.moveTo(-19, -14); c.quadraticCurveTo(2, -20, 22, -15); c.bezierCurveTo(31, 2, 20, 24, 6, 25); c.bezierCurveTo(-10, 26, -22, 6, -19, -14); c.closePath(); };
const aviators: EyewearArt = {
  draw(c, h) {
    onEyes(c, h, (c, e) => {
      temples(c, e, 21, -11, 3.5, INK.gold);
      const a = e.l + 16, b = e.r - 16 * e.k;
      rope(c, (c) => { c.moveTo(a, -15); c.lineTo(b, -15); c.moveTo(a, -4); c.quadraticCurveTo((a + b) / 2, -10, b, -4); }, 3.5, INK.gold);
      const g = both(e, teardrop);
      shape(c, '#4b5a45', g, 11); clipped(c, g, (c) => { c.fillStyle = halftone(c, INK.gold, 0.28, 6); c.fillRect(-70, 5, 140, 24); });
      glare(c, e, g, INK.paper, 0.5);
      shape(c, null, g, 5, INK.gold);
    });
  },
};

const pixel: EyewearArt = {
  draw(c, h) {
    onEyes(c, h, (c, e) => {
      const u = 6.5; // one very disrespectful pixel
      const blocks: Path = (c) => {
        c.rect(e.l - 4 * u, -2 * u, e.r - e.l + 4 * u + 4 * u * e.k, u);
        for (const [x, k] of [[e.l, 1], [e.r, e.k]]) { c.rect(x - 3.5 * u * k, -2 * u, 7 * u * k, 3 * u); c.rect(x - 2.5 * u * k, u - 0.5, 5 * u * k, u + 0.5); c.rect(x - 1.5 * u * k, 2 * u - 0.5, 3 * u * k, u + 0.5); }
        const n = e.l - 4 * u, L = n - e.earL; c.rect(e.earL, -2 * u - 0.2, L + 1, u); if (L > 14) c.rect(e.earL - u, -u, u * 1.5, u);
        if (!e.turned) c.rect(e.r + 4 * u - 1, -2 * u - 0.2, Math.max(2, e.earR - e.r - 4 * u), u);
      };
      shape(c, INK.white, blocks, 7, INK.white); shape(c, INK.ink, blocks, 0);
      c.beginPath(); for (const [x, k] of [[e.l, 1], [e.r, e.k]]) for (const [i, j] of [[-2.5, -1], [-1.5, 0], [-0.5, -1], [0.5, 0]]) c.rect(x + i * u * k, j * u, u * k, u); c.fillStyle = INK.white; c.fill();
    });
  },
};

const monocle: EyewearArt = {
  draw(c, h, t) {
    onEyes(c, h, (c, e) => {
      const x = e.l, s = Math.sin(t * 2) * 3, cx = e.earL - 6;
      rope(c, (c) => { c.moveTo(x - 20, 8); c.bezierCurveTo(cx - 6, 30, cx - 10 + s, 70, cx + 12 + s, 112); }, 3, INK.gold, 2.5);
      const g: Path = (c) => ellipse(c, x, 0, 23, 23);
      c.globalAlpha = 0.2; shape(c, INK.sky, g, 0); c.globalAlpha = 1;
      clipped(c, g, (c) => { c.globalAlpha = 0.55; shape(c, INK.white, (c) => { poly(c, [x - 6, -26, x, -26, x - 16, 18, x - 24, 18]); poly(c, [x + 24, -14, x + 24, -4, x + 8, 26, x + 2, 26]); }, 0); });
      shape(c, null, g, 13); shape(c, null, g, 6.5, INK.gold);
      shape(c, INK.gold, (c) => ellipse(c, x - 22, 9, 5.5), 3);
      glint(c, x + 17, -17, 8 + twinkle(t, 9));
    });
  },
};

const slab: Path = (c) => { c.moveTo(-22, -20); c.lineTo(26, -23); c.lineTo(31, -16); c.lineTo(27, 14); c.lineTo(17, 23); c.lineTo(-10, 23); c.lineTo(-20, 13); c.closePath(); };
const goldframes: EyewearArt = {
  draw(c, h, t) {
    onEyes(c, h, (c, e) => {
      temples(c, e, 23, -13, 9, INK.gold);
      shape(c, INK.gold, (c) => poly(c, [e.l + 14, -17, e.r - 14 * e.k, -17, e.r - 14 * e.k, -4, e.l + 14, -4]));
      shape(c, INK.gold, both(e, slab));
      clipped(c, both(e, slab), (c) => { c.fillStyle = halftone(c, INK.goldDark, 0.45, 7); c.fillRect(-70, 10, 140, 20); shape(c, GOLD_HI, (c) => c.rect(-70, -21, 140, 5), 0); });
      const g = both(e, slab, 0.58);
      shape(c, '#fdeec2', g, 0);
      c.globalAlpha = 0.9; glare(c, e, g, INK.white, 1); c.globalAlpha = 1;
      shape(c, null, g, 3.5);
      glint(c, e.l - 25, -19, 9 + twinkle(t, 14)); glint(c, e.r + 26 * e.k, 14, twinkle(t, 14, 2.4));
    });
  },
};

const visor: EyewearArt = {
  draw(c, h, t) {
    onEyes(c, h, (c, e) => {
      const a = e.earL, b = e.turned ? e.earR + 2 : e.earR, m = e.turned ? 17 : 0;
      const zap = Math.sin(t * 1.7) > 0.55 && Math.sin(t * 40) > -0.6, gx = zap ? b - 14 : (a + b) / 2 + Math.sin(t * 2.6) * ((b - a) / 2 - 20);
      if (zap) { shape(c, INK.red, (c) => poly(c, [gx, -5, b + 130, -13, b + 130, 13, gx, 5])); line(c, [gx, 0, b + 128, 0], 6, INK.white); }
      shape(c, INK.steel, (c) => { c.moveTo(a, -13); c.quadraticCurveTo(m, -25, b, -14); c.lineTo(b + 3, 6); if (e.turned) c.quadraticCurveTo(b + 1, 13, b - 7, 13); else c.quadraticCurveTo(b - 16, 20, m + 12, 15); c.lineTo(m, 7); c.lineTo(m - 12, 15); c.quadraticCurveTo(a + 18, 20, a - 2, 6); c.closePath(); });
      const slit: Path = (c) => rrect(c, a + 9, -9, b - a - 15, 15, 7);
      shape(c, '#5e130b', slit, 0);
      clipped(c, slit, (c) => { shape(c, INK.red, (c) => ellipse(c, gx, -1, 30, 14), 0); shape(c, INK.pink, (c) => ellipse(c, gx, -1, 15, 8), 0); shape(c, INK.white, (c) => ellipse(c, gx, -1, 7, 5), 0); });
      shape(c, null, slit, 3.5);
      shape(c, INK.blueDark, (c) => rrect(c, a - 9, -15, 17, 24, 6)); shape(c, INK.gold, (c) => ellipse(c, a - 0.5, -3, 4), 2.5);
      if (!e.turned) shape(c, INK.blueDark, (c) => rrect(c, b - 7, -15, 17, 24, 6));
    });
  },
};

export const EYEWEAR: Record<string, EyewearArt> = { blues, aviators, pixel, monocle, goldframes, visor };

/* ═════════════ NECKWEAR ═════════════ */
type P4 = [number, number, number, number]; // half-width at the neck, top y, control half-width, control y
const loop = ([w, y, cw, cy]: P4): Path => (c) => { c.moveTo(-w, y); c.bezierCurveTo(-cw, cy, cw, cy, w, y); };
/** point + tangent angle on a loop */
function onLoop([w, y, cw, cy]: P4, s: number): [number, number, number] {
  const u = 1 - s, a = u * u * u, b = 3 * u * u * s, d = 3 * u * s * s, e = s * s * s;
  const dx = 3 * u * u * (w - cw) + 6 * u * s * (2 * cw) + 3 * s * s * (w - cw), dy = 3 * u * u * (cy - y) + 3 * s * s * (y - cy);
  return [w * (e - a) + cw * (d - b), y * (a + e) + cy * (b + d), Math.atan2(dy, dx)];
}

const chain: NeckArt = {
  draw(c, t) {
    const L: P4 = [29, -8, 32, 66], p = loop(L);
    rope(c, p, 5, INK.steel, 2.5);
    c.beginPath(); p(c); c.setLineDash([6, 4]); c.lineCap = 'butt'; c.lineWidth = 5; c.strokeStyle = INK.white; c.stroke(); c.setLineDash([]);
    const [x, y] = onLoop(L, 0.32 + 0.36 * (0.5 + 0.5 * Math.sin(t * 0.9))); glint(c, x, y, 7 + twinkle(t, 9));
  },
};

const shells: NeckArt = {
  draw(c, t) {
    const L: P4 = [32, -6, 38, 58]; rope(c, loop(L), 3, INK.goldDark, 2.5);
    for (const s of [0.1, 0.22, 0.34, 0.66, 0.78, 0.9]) {
      const [x, y, a] = onLoop(L, s); c.save(); c.translate(x, y); c.rotate(a);
      shape(c, INK.white, (c) => ellipse(c, 0, 0, 8.5, 7), 3); line(c, [-4, 0, 4, 0], 2.5, INK.goldDark); c.restore();
    }
    c.save(); c.translate(0, 40); c.rotate(Math.sin(t * 2) * 0.07);
    const rim = [[-22, 10], [-18, 24], [-7, 32], [7, 32], [18, 24], [22, 10]];
    shape(c, INK.pink, (c) => { c.moveTo(-6, -4); c.lineTo(rim[0][0], rim[0][1]); for (let i = 1; i < 6; i++) { const [x0, y0] = rim[i - 1], [x1, y1] = rim[i]; c.quadraticCurveTo((x0 + x1) * 0.68, (y0 + y1) * 0.62, x1, y1); } c.lineTo(6, -4); c.closePath(); }, 3.5);
    c.beginPath(); for (let i = 1; i < 5; i++) { c.moveTo(rim[i][0] * 0.3, 4); c.lineTo(rim[i][0] * 0.82, rim[i][1] * 0.8); } c.lineWidth = 2.5; c.strokeStyle = INK.redDark; c.stroke(); c.restore();
  },
};

const bowtie: NeckArt = {
  draw(c) {
    // the clip it definitely doesn't have
    shape(c, INK.steel, (c) => rrect(c, -7, 26, 14, 17, 3), 3); line(c, [-3, 38, 3, 38], 2.5);
    for (const s of [-1, 1]) {
      const wing: Path = (c) => { c.moveTo(s * 4, 14); c.bezierCurveTo(s * 18, 4, s * 32, -2, s * 42, 2); c.quadraticCurveTo(s * 47, 20, s * 42, 38); c.bezierCurveTo(s * 32, 42, s * 18, 36, s * 4, 26); c.closePath(); };
      shape(c, INK.red, wing, 0); clipped(c, wing, (c) => { c.beginPath(); for (const [x, y] of [[20, 14], [34, 10], [20, 28], [34, 30], [44, 20]]) ellipse(c, s * x, y, 3.6); c.fillStyle = INK.white; c.fill(); }); shape(c, null, wing);
    }
    shape(c, INK.redDark, (c) => rrect(c, -9, 9, 18, 22, 6));
  },
};

const cuban: NeckArt = {
  draw(c, t) {
    const L: P4 = [41, -14, 54, 86], n = 11;
    const link = (i: number) => { const [x, y, a] = onLoop(L, (i + 0.5) / n); c.save(); c.translate(x, y); c.rotate(a + 0.32); shape(c, i & 1 ? INK.gold : GOLD_HI, (c) => ellipse(c, 0, 0, 15.5, 11.5), 3.5); shape(c, INK.goldDark, (c) => ellipse(c, 0, 0, 6.5, 3), 2.5); c.restore(); };
    for (let i = 0; i < n; i += 2) link(i); for (let i = 1; i < n; i += 2) link(i);
    glint(c, -27, 46, 9 + twinkle(t, 14)); glint(c, 34, 34, twinkle(t, 14, 2));
  },
};

const planets: NeckArt = {
  draw(c, t) {
    const L: P4 = [31, -8, 44, 62]; rope(c, loop(L), 3, INK.steel, 2.5);
    for (const [s, r, col] of [[0.1, 6, INK.steel], [0.22, 8, INK.red], [0.35, 9.5, INK.blue], [0.66, 10.5, INK.pink], [0.8, 8, INK.sky], [0.91, 6, INK.green]] as [number, number, string][]) { const [x, y] = onLoop(L, s); shape(c, col, (c) => ellipse(c, x, y, r), 3); }
    c.save(); c.translate(0, 58); c.rotate(-0.28 + Math.sin(t * 1.6) * 0.08);
    shape(c, INK.gold, (c) => ellipse(c, 0, 0, 16)); line(c, [-11, -7, 11, -7], 3.5, INK.goldDark);
    shape(c, INK.white, (c) => { c.ellipse(0, 0, 29, 9.5, 0, 0.12, Math.PI - 0.12); c.ellipse(0, -1, 17, 3.5, 0, Math.PI - 0.1, 0.1, true); c.closePath(); }, 3); c.restore();
  },
};

const medal: NeckArt = {
  draw(c, t) {
    for (const s of [1, -1]) { shape(c, INK.blue, (c) => poly(c, [s * 41, -8, s * 19, -12, s * -9, 60, s * 9, 64])); line(c, [s * 29, -5, 0, 58], 5, INK.white); }
    c.save(); c.translate(0, 78); c.rotate(Math.sin(t * 1.9) * 0.07);
    shape(c, INK.goldDark, (c) => rrect(c, -8, -32, 16, 12, 3), 3);
    shape(c, INK.gold, (c) => ellipse(c, 0, 0, 26)); shape(c, null, (c) => ellipse(c, 0, 0, 19.5), 3, INK.goldDark);
    shape(c, INK.white, (c) => burst(c, 0, 1, 15, 6.5, 5, -Math.PI / 2), 3); c.restore();
    glint(c, 19, 60, 7 + twinkle(t, 14));
  },
};

export const NECKS: Record<string, NeckArt> = { chain, shells, bowtie, cuban, planets, medal };

/* ═════════════ PROPS ═════════════ */
const phone: PropArt = {
  at: 'hand',
  draw(c, t) {
    c.save(); c.rotate(0.1); c.translate(0, -78);
    shape(c, HAT_BLACK, (c) => rrect(c, -31, -56, 62, 112, 11));
    const scr: Path = (c) => rrect(c, -24, -48, 48, 88, 5);
    shape(c, INK.gold, scr, 0);
    clipped(c, scr, (c) => { // live view: himself
      shape(c, INK.red, (c) => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 0.4; c.moveTo(0, -6); c.lineTo(Math.cos(a) * 80, -6 + Math.sin(a) * 80); c.lineTo(Math.cos(a + 0.5) * 80, -6 + Math.sin(a + 0.5) * 80); } }, 0);
      shape(c, INK.paper, (c) => rrect(c, -22, 18, 44, 40, 14), 3);
      shape(c, INK.skin, (c) => rrect(c, -14, -20, 28, 38, 13), 3);
      shape(c, INK.hair, (c) => { c.moveTo(-17, -6); for (const [x, y] of [[-19, -20], [-10, -29], [2, -31], [13, -27], [19, -17], [17, -6], [9, -11], [0, -9], [-9, -12], [-17, -6]]) c.quadraticCurveTo(x * 1.45, y * 1.05 - 3, x, y); c.closePath(); c.moveTo(-13, 6); c.quadraticCurveTo(0, 13, 13, 6); c.quadraticCurveTo(12, 21, 0, 21); c.quadraticCurveTo(-12, 21, -13, 6); c.closePath(); }, 0);
      shape(c, INK.blue, (c) => { rrect(c, -12, -7, 10, 8, 2); rrect(c, 2, -7, 10, 8, 2); }, 2.5);
      line(c, [-5, 9, 0, 11, 5, 8], 3, INK.white);
    });
    shape(c, null, scr, 3);
    shape(c, Math.sin(t * 6) > 0 ? INK.red : INK.white, (c) => ellipse(c, 17, -40, 4), 2);
    c.restore();
    const f = twinkle(t, 34, 0.6); if (f > 6) shape(c, INK.white, (c) => burst(c, 36, -134, f, f * 0.42, 8, t), 3);
  },
};

const surfboard: PropArt = {
  at: 'side',
  draw(c, t) {
    c.save(); c.translate(-10, 0); c.rotate(-0.07);
    const b: Path = (c) => { c.moveTo(0, -262); c.bezierCurveTo(40, -212, 46, -92, 27, -2); c.lineTo(-27, -2); c.bezierCurveTo(-46, -92, -40, -212, 0, -262); c.closePath(); };
    cut(c, INK.paper, b, INK.redDark, 0.24, (c) => { c.moveTo(12, -270); c.quadraticCurveTo(30, -130, 10, 0); c.lineTo(60, 0); c.lineTo(60, -270); c.closePath(); }, (c) => {
      shape(c, INK.gold, (c) => poly(c, [-60, -190, 60, -232, 60, -196, -60, -154])); shape(c, INK.red, (c) => poly(c, [-60, -154, 60, -196, 60, -160, -60, -118])); shape(c, INK.blue, (c) => poly(c, [-60, -118, 60, -160, 60, -134, -60, -92]));
      line(c, [0, -264, 0, 0], 3);
    });
    c.translate(0, -52);
    shape(c, INK.pink, (c) => { for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.2566, e = a + 1.2566; if (!i) c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.bezierCurveTo(Math.cos(a) * 27, Math.sin(a) * 27, Math.cos(e) * 27, Math.sin(e) * 27, Math.cos(e) * 6, Math.sin(e) * 6); } c.closePath(); }, 3); shape(c, INK.gold, (c) => ellipse(c, 0, 0, 5), 2.5);
    c.restore();
    glint(c, -36, -206, 12 + twinkle(t, 12)); glint(c, 18, -30, twinkle(t, 18, 2.4));
  },
};

const cane: PropArt = {
  at: 'hand',
  draw(c, t) {
    c.save(); c.rotate(-0.08);
    rope(c, (c) => { c.moveTo(0, -50); c.lineTo(0, 160); }, 9, HAT_BLACK, LW); line(c, [-2, 40, -2, 142], 2.5, '#6a6280');
    shape(c, INK.gold, (c) => poly(c, [-8, 148, 8, 148, 6, 178, -6, 178]));
    shape(c, INK.gold, (c) => rrect(c, -11, -58, 22, 16, 4));
    shape(c, INK.gold, (c) => ellipse(c, 0, -76, 21)); shape(c, null, (c) => { c.arc(0, -76, 13, 2.6, 4.2); }, 5, GOLD_HI);
    glint(c, 14, -90, 10 + twinkle(t, 14)); c.restore();
  },
};

const boombox: PropArt = {
  at: 'side',
  draw(c, t) {
    const thump = Math.max(0, Math.sin(t * 8)) ** 2, hop = thump * 3;
    c.save(); c.translate(-6, -hop);
    rope(c, (c) => { c.moveTo(-52, -96); c.lineTo(-52, -118); c.lineTo(52, -118); c.lineTo(52, -96); }, 8, INK.steel, LW);
    line(c, [58, -96, 80, -150], 4); shape(c, INK.red, (c) => ellipse(c, 80, -151, 5), 3);
    cut(c, INK.red, (c) => rrect(c, -80, -100, 160, 96, 10), INK.redDark, 0.42, (c) => c.rect(-80, -24, 160, 24));
    for (const x of [-46, 46]) { const r = 27 + thump * 3; shape(c, INK.steel, (c) => ellipse(c, x, -44, 31)); shape(c, HAT_BLACK, (c) => ellipse(c, x, -44, r - 3), 3); shape(c, INK.gold, (c) => ellipse(c, x, -44, 9 + thump * 3), 3); }
    shape(c, INK.paper, (c) => rrect(c, -14, -62, 28, 30, 4), 3); c.beginPath(); ellipse(c, -6, -48, 3.5); ellipse(c, 6, -48, 3.5); c.fillStyle = INK.ink; c.fill();
    shape(c, INK.blueDark, (c) => rrect(c, -68, -93, 88, 14, 3), 3);
    c.beginPath(); for (let i = 0; i < 6; i++) { const k = 3 + 7 * Math.abs(Math.sin(t * 7 + i * 1.9)); c.rect(-63 + i * 13.5, -81 - k, 9, k); } c.fillStyle = INK.gold; c.fill();
    for (const x of [34, 50, 66]) shape(c, INK.white, (c) => rrect(c, x - 5, -92, 11, 12, 3), 2.5);
    c.restore();
    for (let i = 0; i < 2; i++) { // music notes float off
      const k = (t * 0.45 + i * 0.5) % 1, x = -58 + i * 46 + Math.sin(k * 7) * 8, y = -130 - k * 70, s = Math.min(1, k * 5, (1 - k) * 5);
      c.save(); c.translate(x, y); c.scale(s, s); shape(c, INK.gold, (c) => ellipse(c, 0, 0, 9, 7, -0.4), 3); line(c, [8, -2, 8, -28, 18, -20], 4.5); c.restore();
    }
  },
};

const ufo: PropArt = {
  at: 'side',
  draw(c, t) {
    const bob = Math.sin(t * 2.2) * 6;
    c.save(); c.translate(-20, 0); c.scale(1.16, 1.16);
    // tractor beam, on newspaper: house-trained
    shape(c, INK.white, (c) => poly(c, [-62, -10, 44, -14, 62, 2, -48, 8]), 3.5); line(c, [-42, -4, -8, -6], 3, INK.steelDark); line(c, [6, -6, 40, -8], 3, INK.steelDark); line(c, [-36, 2, 46, -2], 3, INK.steelDark);
    c.globalAlpha = 0.62 + 0.14 * Math.sin(t * 5); shape(c, GOLD_HI, (c) => poly(c, [-22, -82 + bob, 22, -82 + bob, 50, 0, -50, 0]), 0); c.globalAlpha = 1;
    c.save(); c.translate(0, -100 + bob); c.rotate(Math.sin(t * 1.5) * 0.08);
    // wagging antenna-tail
    const w = Math.sin(t * 9) * 12; c.beginPath(); c.moveTo(0, -44); c.quadraticCurveTo(2, -62, w, -72); c.lineWidth = 4; c.strokeStyle = INK.ink; c.stroke(); shape(c, INK.red, (c) => ellipse(c, w, -74, 7), 3.5);
    // dome with the pilot-pet
    const dome: Path = (c) => { c.moveTo(-36, -8); c.bezierCurveTo(-36, -58, 36, -58, 36, -8); c.closePath(); };
    shape(c, INK.sky, dome, 0);
    clipped(c, dome, (c) => { shape(c, INK.green, (c) => ellipse(c, 0, -14, 21, 22), 3.5); });
    const bl = Math.sin(t * 1.9) > 0.97 ? 0.15 : 1; shape(c, INK.white, (c) => { ellipse(c, -8, -20, 7, 8 * bl); ellipse(c, 8, -20, 7, 8 * bl); }, 3); c.beginPath(); ellipse(c, -5, -21, 3, 3.5 * bl); ellipse(c, 11, -21, 3, 3.5 * bl); c.fillStyle = INK.ink; c.fill();
    shape(c, null, dome); line(c, [-26, -22, -19, -35], 4.5, INK.white);
    // saucer
    const hull: Path = (c) => { c.moveTo(-68, 4); c.bezierCurveTo(-50, -20, 50, -20, 68, 4); c.bezierCurveTo(46, 28, -46, 28, -68, 4); c.closePath(); };
    cut(c, INK.steel, hull, INK.steelDark, 0.5, (c) => { c.moveTo(-70, 8); c.quadraticCurveTo(0, 22, 70, 8); c.lineTo(70, 40); c.lineTo(-70, 40); c.closePath(); });
    for (let i = 0; i < 5; i++) { const x = -44 + i * 22; shape(c, Math.floor(t * 4 + i) % 3 ? INK.gold : INK.red, (c) => ellipse(c, x, 5 - Math.abs(i - 2) * 1.5, 5.5), 3); }
    // collar and tag
    shape(c, INK.red, (c) => { c.moveTo(-38, -14); c.quadraticCurveTo(0, -3, 38, -14); c.lineTo(38, -5); c.quadraticCurveTo(0, 6, -38, -5); c.closePath(); }, 3);
    c.restore(); c.restore();
  },
};

const FEATHER = '#5b6b86';
const falcon: PropArt = {
  at: 'hand',
  draw(c, t) {
    const look = Math.sin(t * 1.3), tilt = Math.sign(look) * Math.min(1, Math.abs(look) * 3) * 0.2, blink = Math.sin(t * 2.3) > 0.96 ? 0.12 : 1;
    c.save(); c.translate(2, 0);
    // tail below the fist
    cut(c, FEATHER, (c) => poly(c, [-13, -40, 13, -40, 17, 66, 0, 74, -17, 66]), INK.ink, 0.3, (c) => c.rect(-20, 30, 40, 50));
    // breast, folded wings
    const breast: Path = (c) => { c.moveTo(-24, -106); c.bezierCurveTo(-38, -80, -32, -34, 0, -24); c.bezierCurveTo(32, -34, 38, -80, 24, -106); c.closePath(); };
    shape(c, INK.paper, breast);
    c.beginPath(); for (const [x, y] of [[-11, -82], [0, -76], [11, -82], [-6, -64], [6, -64], [-12, -52], [0, -50], [12, -52]]) { c.moveTo(x - 4, y); c.lineTo(x, y + 5); c.lineTo(x + 4, y); } c.lineWidth = 3; c.strokeStyle = INK.goldDark; c.lineCap = 'round'; c.stroke();
    for (const s of [-1, 1]) shape(c, FEATHER, (c) => { c.moveTo(s * 18, -112); c.bezierCurveTo(s * 50, -104, s * 50, -54, s * 26, 6); c.lineTo(s * 19, -14); c.bezierCurveTo(s * 24, -50, s * 24, -80, s * 14, -100); c.closePath(); });
    // head: hood, moustache, extremely serious eyes
    c.translate(0, -112); c.rotate(tilt);
    const head: Path = (c) => { c.moveTo(-28, 4); c.bezierCurveTo(-34, -42, 34, -42, 28, 4); c.quadraticCurveTo(0, 22, -28, 4); c.closePath(); };
    shape(c, INK.white, head, 0);
    clipped(c, head, (c) => { shape(c, FEATHER, (c) => { c.moveTo(-40, 6); c.lineTo(-40, -50); c.lineTo(40, -50); c.lineTo(40, 6); c.lineTo(25, 4); c.lineTo(20, 20); c.lineTo(11, -2); c.quadraticCurveTo(0, -20, -11, -2); c.lineTo(-20, 20); c.lineTo(-25, 4); c.closePath(); }, 3); });
    shape(c, null, head);
    shape(c, INK.gold, (c) => { ellipse(c, -13, -8, 8.5, 8.5 * blink); ellipse(c, 13, -8, 8.5, 8.5 * blink); }, 3);
    c.beginPath(); ellipse(c, -12, -8, 4.4, 4.4 * blink); ellipse(c, 14, -8, 4.4, 4.4 * blink); c.fillStyle = INK.ink; c.fill();
    line(c, [-24, -18, -6, -13], 4.5); line(c, [24, -18, 6, -13], 4.5);
    shape(c, INK.gold, (c) => { c.moveTo(-8, -2); c.quadraticCurveTo(0, -9, 8, -2); c.quadraticCurveTo(6, 8, 0, 16); c.quadraticCurveTo(-6, 8, -8, -2); c.closePath(); }, 3.5);
    c.restore();
    // jesses with a bell
    rope(c, (c) => { c.moveTo(-26, -20); c.quadraticCurveTo(-44, 4, -38, 28); }, 4, INK.red); shape(c, INK.gold, (c) => ellipse(c, -38, 34, 7), 3);
  },
};

const FUR = '#eeb04a', MANE = '#b3600f';
const lion: PropArt = {
  at: 'side',
  draw(c, t) {
    const w = Math.sin(t * 2.6), nod = Math.sin(t * 1.4) * 0.05;
    c.save(); c.translate(-20, 0);
    // tail
    const tx = -84 + w * 12, ty = -86 - Math.abs(w) * 6;
    rope(c, (c) => { c.moveTo(-44, -14); c.bezierCurveTo(-92, -4, -98, -50, tx, ty); }, 9, FUR, LW);
    shape(c, MANE, (c) => { c.moveTo(tx - 3, ty + 14); c.bezierCurveTo(tx - 24, ty, tx - 12, ty - 22, tx + 2 + w * 5, ty - 32); c.bezierCurveTo(tx + 16, ty - 18, tx + 18, ty + 2, tx - 3, ty + 14); c.closePath(); });
    // sitting body, haunch, front legs
    cut(c, FUR, (c) => { c.moveTo(18, -112); c.bezierCurveTo(-30, -104, -62, -62, -62, -22); c.quadraticCurveTo(-62, -2, -40, -2); c.lineTo(44, -2); c.lineTo(50, -96); c.closePath(); }, INK.goldDark, 0.4, (c) => { c.moveTo(-70, -34); c.quadraticCurveTo(-20, -20, 50, -36); c.lineTo(60, 10); c.lineTo(-70, 10); c.closePath(); });
    // the little vest and everything
    const vest: Path = (c) => { c.moveTo(-42, -80); c.quadraticCurveTo(-20, -106, 10, -110); c.lineTo(56, -98); c.lineTo(52, -46); c.quadraticCurveTo(10, -34, -30, -44); c.closePath(); };
    shape(c, INK.red, vest); clipped(c, vest, (c) => { c.beginPath(); c.moveTo(-36, -52); c.quadraticCurveTo(10, -42, 54, -54); c.lineWidth = 5; c.strokeStyle = INK.gold; c.stroke(); });
    shape(c, INK.white, (c) => ellipse(c, -21, -66, 13.5), 3); shape(c, INK.red, (c) => { c.moveTo(-21, -57); c.bezierCurveTo(-35, -66, -27, -78, -21, -71); c.bezierCurveTo(-15, -78, -7, -66, -21, -57); c.closePath(); }, 0);
    shape(c, FUR, (c) => { c.moveTo(-52, -2); c.bezierCurveTo(-62, -48, -14, -52, -14, -14); c.lineTo(-4, -12); c.quadraticCurveTo(4, -2, -4, -1); c.closePath(); });
    for (const x of [14, 38]) shape(c, FUR, (c) => { c.moveTo(x - 10, -48); c.lineTo(x - 9, -12); c.quadraticCurveTo(x - 10, 0, x, 0); c.lineTo(x + 13, 0); c.quadraticCurveTo(x + 20, -12, x + 9, -14); c.lineTo(x + 10, -48); });
    // head tipped back, gazing up at him
    c.translate(26, -104); c.rotate(-0.2 + nod);
    shape(c, MANE, (c) => { const n = 11; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; if (!i) c.moveTo(42, 0); c.quadraticCurveTo(Math.cos((a + b) / 2) * 63, Math.sin((a + b) / 2) * 63, Math.cos(b) * 42, Math.sin(b) * 42); } c.closePath(); });
    shape(c, FUR, (c) => { ellipse(c, -25, -29, 10); ellipse(c, 27, -29, 10); });
    shape(c, FUR, (c) => { c.moveTo(-28, -8); c.bezierCurveTo(-28, -38, 32, -38, 32, -8); c.bezierCurveTo(34, 20, 18, 32, 4, 32); c.bezierCurveTo(-14, 32, -28, 18, -28, -8); c.closePath(); });
    shape(c, INK.paper, (c) => { c.ellipse(-4, 14, 13, 11, 0, 0, 7); c.moveTo(27, 14); c.ellipse(14, 14, 13, 11, 0, 0, 7); }, 3);
    shape(c, INK.pink, (c) => rrect(c, -1, 19, 13, 14, 6), 3);
    shape(c, INK.ink, (c) => { c.moveTo(-6, 0); c.quadraticCurveTo(5, -4, 17, 0); c.quadraticCurveTo(12, 11, 5.5, 11); c.quadraticCurveTo(-1, 11, -6, 0); c.closePath(); }, 0);
    shape(c, INK.white, (c) => { ellipse(c, -11, -10, 9, 10); ellipse(c, 20, -10, 9, 10); }, 3.5);
    c.beginPath(); ellipse(c, -8, -13, 6, 6.5); ellipse(c, 23, -13, 6, 6.5); c.fillStyle = INK.ink; c.fill();
    c.beginPath(); ellipse(c, -6, -16, 2.4); ellipse(c, 25, -16, 2.4); c.fillStyle = INK.white; c.fill();
    c.restore();
  },
};

export const PROPS: Record<string, PropArt> = { phone, surfboard, cane, boombox, ufo, falcon, lion };
