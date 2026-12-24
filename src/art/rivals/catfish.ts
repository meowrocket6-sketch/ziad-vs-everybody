import { INK, burst, clipped, ellipse, line, poly, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { blob, dots, drop, eye, flat, ink, ribbon, trim, type Path } from './kit.ts';

/** Catfish Carl. That's definitely him in the pictures. */
const FISH = '#7e9284', FISH_D = '#55695d', BELLY = '#e3dcb8', WET = '#9fb3a2';
const FACE = '#f6c79c', FACE_HAIR = '#6b3a20';

const skull: Path = (c) => blob(c, [8, 3, -40, -3, -76, -26, -91, -66, -86, -110, -58, -148, -14, -166, 34, -166, 74, -146, 98, -108, 102, -64, 88, -24, 52, -2]);
const fin: Path = (c) => { c.moveTo(-52, -140); c.bezierCurveTo(-56, -176, -44, -204, -28, -216); c.quadraticCurveTo(-22, -200, -8, -202); c.quadraticCurveTo(2, -188, 18, -190); c.quadraticCurveTo(26, -176, 40, -160); c.closePath(); };

let caught = false; // set by head(), so front() knows whether the mask is round his neck

/** The mask: a drawing of a man, cut out with kitchen scissors. Origin at its middle, about 122 x 150. */
function mask(c: Ctx) {
  shape(c, INK.white, (c) => poly(c, [-34, 76, -58, 40, -66, -20, -60, -58, -34, -80, 22, -84, 56, -64, 66, -22, 58, 38, 32, 78]));
  shape(c, FACE, (c) => { c.moveTo(-50, -44); c.lineTo(-51, 14); c.quadraticCurveTo(-50, 38, -30, 58); c.quadraticCurveTo(-20, 68, 0, 68); c.quadraticCurveTo(20, 68, 30, 58); c.quadraticCurveTo(50, 38, 51, 14); c.lineTo(50, -44); c.closePath(); }, 3, FACE_HAIR);
  flat(c, INK.pink, (c) => { ellipse(c, -36, 18, 9, 6); ellipse(c, 36, 18, 9, 6); });
  // eyes like a brochure
  shape(c, INK.white, (c) => { ellipse(c, -22, -10, 14, 15); ellipse(c, 23, -10, 14, 15); }, 3.5);
  flat(c, INK.blue, (c) => { ellipse(c, -20, -9, 9); ellipse(c, 24, -9, 9); });
  flat(c, INK.ink, (c) => { ellipse(c, -20, -9, 4.5); ellipse(c, 24, -9, 4.5); });
  flat(c, INK.white, (c) => { ellipse(c, -16, -14, 3.5); ellipse(c, 28, -14, 3.5); });
  ink(c, (c) => { c.moveTo(-38, -31); c.quadraticCurveTo(-24, -40, -8, -31); c.moveTo(9, -31); c.quadraticCurveTo(24, -40, 39, -31); }, 6, FACE_HAIR);
  ink(c, (c) => { c.moveTo(2, -4); c.lineTo(8, 14); c.lineTo(-2, 15); }, 3.5, FACE_HAIR);
  shape(c, INK.white, (c) => { c.moveTo(-28, 26); c.quadraticCurveTo(0, 34, 29, 25); c.quadraticCurveTo(22, 52, 0, 52); c.quadraticCurveTo(-22, 52, -28, 26); c.closePath(); }, 3.5);
  ink(c, (c) => { for (const x of [-14, 0, 14]) { c.moveTo(x, 31); c.lineTo(x * 0.9, 50); } }, 2);
  shape(c, FACE_HAIR, (c) => { c.moveTo(-54, -14); c.bezierCurveTo(-64, -52, -44, -76, -8, -76); c.bezierCurveTo(32, -82, 62, -62, 54, -14); c.quadraticCurveTo(48, -32, 38, -44); c.quadraticCurveTo(6, -34, -20, -52); c.quadraticCurveTo(-42, -44, -54, -14); c.closePath(); }, 3);
  ink(c, (c) => { c.moveTo(-34, -56); c.quadraticCurveTo(-8, -70, 24, -58); }, 4, '#a5653c');
}
const elastic = (c: Ctx, p: Path) => ribbon(c, p, 3.5, INK.white, 3);

export const catfish: RivalArt = {
  skin: FISH, skinDark: FISH_D, glove: INK.pink,
  spec: { id: 'catfish', eyeL: [-7, -98], eyeR: [33, -98], hat: { x: 8, y: -150, rot: 0, w: 140 }, mouth: [13, -56], turned: false,
    jaw: [-89, -72, -76, -26, -40, -3, 8, 3, 52, -2, 88, -24, 101, -72] },

  head(c, mood, t) {
    const atk = mood === 'attack', hurt = mood === 'hurt', down = mood === 'mogged', idle = mood === 'idle'; caught = down;
    const tw = Math.sin(t * 2.3) * 5 + (Math.sin(t * 1.1) > 0.92 ? Math.sin(t * 40) * 4 : 0); // whisker twitch
    // whiskers: calm S-curves, spikes when attacking, limp noodles when found out
    const barbs: Path = (c) => {
      const y1 = atk ? -84 : down ? 6 : -34, y2 = atk ? -110 : down ? 26 : -48;
      c.moveTo(-70, -52); c.bezierCurveTo(-100, -60, -112, y1 + 14, -136, y2 + tw); c.moveTo(84, -52); c.bezierCurveTo(112, -60, 122, y1 + 14, 146, y2 - tw);
    };
    const chinBarbs: Path = (c) => { const d = atk ? 8 : 30; c.moveTo(-26, -4); c.bezierCurveTo(-30, 14, -46, 12, -44 + tw * 0.5, d); c.moveTo(44, -4); c.bezierCurveTo(48, 14, 64, 12, 60 - tw * 0.5, d); };

    const ey = down ? -110 : -132, bulge: Path = (c) => { ellipse(c, -58, -132, 25); ellipse(c, 74, -132, 25); };
    trim(c, (c) => { skull(c); fin(c); if (!down) bulge(c); });
    shape(c, FISH_D, fin); ink(c, (c) => { c.moveTo(-28, -208); c.lineTo(-30, -160); c.moveTo(-8, -198); c.lineTo(-10, -164); c.moveTo(16, -186); c.lineTo(12, -166); }, 3.5);
    if (!down) shape(c, FISH, bulge); flat(c, FISH, skull);
    clipped(c, skull, (c) => {
      flat(c, dots(c, FISH_D, 0.42, 9), (c) => { c.moveTo(-100, -170); c.lineTo(-40, -170); c.quadraticCurveTo(-78, -80, -50, 6); c.lineTo(-100, 6); c.closePath(); });
      flat(c, BELLY, (c) => { c.moveTo(-70, 6); c.bezierCurveTo(-66, -34, 80, -40, 88, 6); c.closePath(); });
      flat(c, FISH_D, (c) => { ellipse(c, -30, -146, 9, 6, -0.4); ellipse(c, -6, -154, 6, 4); ellipse(c, 60, -144, 8, 5, 0.5); ellipse(c, -74, -84, 5, 8); });
      flat(c, WET, (c) => ellipse(c, 26, -154, 16, 4));
    });
    ink(c, skull);
    ink(c, (c) => { c.moveTo(-82, -52); c.quadraticCurveTo(-68, -40, -72, -20); c.moveTo(-70, -56); c.quadraticCurveTo(-56, -42, -60, -18); }, 3.5, FISH_D); // gills

    // Carl's own eyes: way out on the corners, always checking
    const shift = Math.sin(t * 0.9), r = hurt ? 21 : 18;
    if (!down) {
      const o = { white: INK.gold, px: hurt ? 0 : shift > 0.3 ? 6 : shift < -0.4 ? -6 : 0, py: 0, pr: hurt ? 6 : 8, lidFill: FISH, lid: hurt ? 0 : 0.2, lidRot: 0 };
      if (!hurt) eye(c, -60, ey - 1, r, r, o);
      eye(c, 76, ey - 1, r, r, o);
    } else {
      const px = shift * 7, o = { white: INK.gold, px, py: -2, pr: 12, lidFill: FISH, lid: 0.16 };
      eye(c, -46, ey, 23, 23, { ...o, lidRot: -0.35 }); eye(c, 62, ey, 23, 23, { ...o, lidRot: 0.35 });
      flat(c, INK.white, (c) => { ellipse(c, -42 + px, ey - 7, 4.5); ellipse(c, 66 + px, ey - 7, 4.5); ellipse(c, -50 + px, ey + 3, 2.5); ellipse(c, 58 + px, ey + 3, 2.5); }); // puppy-dog-fish
      ink(c, (c) => { c.moveTo(-66, -134); c.quadraticCurveTo(-52, -146, -36, -146); c.moveTo(52, -146); c.quadraticCurveTo(68, -146, 82, -134); }, 6);
    }
    // the mouth he was hoping you'd not notice
    if (atk) {
      shape(c, '#7a2a2a', (c) => { c.moveTo(-54, -50); c.bezierCurveTo(-20, -66, 44, -66, 70, -50); c.bezierCurveTo(78, -14, 46, 4, 8, 4); c.bezierCurveTo(-30, 4, -62, -14, -54, -50); c.closePath(); }, 5);
      shape(c, INK.pink, (c) => ellipse(c, 8, -12, 28, 11), 3);
    } else if (hurt) shape(c, '#7a2a2a', (c) => ellipse(c, 26, -30, 25, 20), 5);
    else if (down) {
      ink(c, (c) => { c.moveTo(-54, -46); c.bezierCurveTo(-34, -22, -18, -44, 4, -36); c.bezierCurveTo(26, -28, 44, -38, 70, -56); }, 6); // sheepish
      ink(c, (c) => { c.moveTo(64, -62); c.lineTo(76, -52); c.moveTo(-60, -52); c.lineTo(-48, -44); c.moveTo(-4, -72); c.lineTo(-2, -68); c.moveTo(18, -72); c.lineTo(16, -68); }, 4.5);
      flat(c, INK.pink, (c) => { ellipse(c, -58, -68, 15, 9); ellipse(c, 74, -72, 14, 9); });
    }
    ribbon(c, chinBarbs, 6, FISH_D, 3); ribbon(c, barbs, 7, FISH, 3.5);

    // the disguise
    if (idle) {
      elastic(c, (c) => { c.moveTo(-90, -74); c.lineTo(-38, -86); c.moveTo(64, -86); c.lineTo(102, -74); });
      c.save(); c.translate(13, -90 + Math.sin(t * 2.2) * 1.2); c.rotate(-0.05); c.scale(0.88, 0.88); mask(c); c.restore();
    } else if (atk) { // rides up when he shouts
      elastic(c, (c) => { c.moveTo(-89, -84); c.lineTo(-36, -116); c.moveTo(66, -120); c.lineTo(101, -84); });
      c.save(); c.translate(14, -128 + Math.sin(t * 24) * 2); c.rotate(0.06); c.scale(0.88, 0.86); mask(c); c.restore();
    } else if (hurt) { // twang
      elastic(c, (c) => { c.moveTo(4, -146); c.bezierCurveTo(28, -120, 70, -96, 101, -78); c.moveTo(-64, -60); c.lineTo(-84, -36); });
      c.save(); c.translate(-34, -106); c.rotate(-0.5); c.scale(0.92, 0.92); mask(c); c.restore();
      const s = 12 + Math.sin(t * 30) * 3; shape(c, INK.gold, (c) => burst(c, 108, -176, s * 1.5, s * 0.6, 7), 3);
    } else { // caught
      const k = (t * 24) % 46; drop(c, 112, -130 + k, 9); drop(c, -98, -134 + ((k + 22) % 46), 8);
    }
  },

  outfit: {
    back(c, t) { // it was right there the whole time
      const s = Math.sin(t * 3) * 10;
      const tail: Path = (c) => { c.moveTo(-20, 140); c.bezierCurveTo(-64, 170, -84, 200, -102, 206 + s * 0.4); c.bezierCurveTo(-120, 196 + s, -146, 178 + s, -160, 180 + s); c.quadraticCurveTo(-146, 210 + s, -152, 254 + s); c.bezierCurveTo(-132, 252 + s, -112, 236 + s, -98, 228 + s * 0.4); c.bezierCurveTo(-60, 226, -30, 214, 10, 180); c.closePath(); };
      shape(c, FISH, tail); ink(c, (c) => { c.moveTo(-116, 212 + s * 0.6); c.lineTo(-144, 200 + s); c.moveTo(-116, 219 + s * 0.6); c.lineTo(-142, 226 + s); }, 3.5, FISH_D);
    },
    torso(c, t) {
      shape(c, FISH, torsoPath);
      const chest: Path = (c) => poly(c, [-24, -4, 24, -4, 5, 104, -5, 104]);
      flat(c, BELLY, chest);
      ink(c, (c) => { for (let y = 34; y < 90; y += 15) for (let x = -14; x < 14; x += 14) { const o = ((y - 34) / 15) & 1 ? 0 : 7; c.moveTo(x + o - 6, y); c.quadraticCurveTo(x + o, y + 9, x + o + 6, y); } }, 2.5, FISH_D); // scales
      // shirt, open to a legally concerning depth
      shape(c, INK.white, (c) => { c.moveTo(-24, -4); c.lineTo(0, 100); c.lineTo(24, -4); c.lineTo(46, 0); c.lineTo(46, 178); c.lineTo(-46, 178); c.lineTo(-46, 0); c.closePath(); });
      line(c, [0, 100, 0, 166], 3); shape(c, '#8c4a26', (c) => c.rect(-46, 166, 92, 14)); shape(c, INK.gold, (c) => c.rect(-9, 164, 18, 16), 3);
      ink(c, (c) => { c.moveTo(-23, 16); c.quadraticCurveTo(0, 78, 23, 16); }, 9); ink(c, (c) => { c.moveTo(-23, 16); c.quadraticCurveTo(0, 78, 23, 16); }, 4.5, INK.gold);
      shape(c, INK.gold, (c) => { ellipse(c, -2, 56, 9, 6); poly(c, [5, 56, 15, 49, 15, 63]); }, 3); // fish medallion
      // blazer
      const blazer: Path = (c) => { for (const s of [-1, 1]) { c.moveTo(s * 26, -4); c.quadraticCurveTo(s * 52, 0, s * 68, 16); c.lineTo(s * 60, 62); c.lineTo(s * 49, 150); c.lineTo(s * 57, 188); c.lineTo(s * 14, 190); c.lineTo(s * 7, 112); c.closePath(); } };
      flat(c, INK.blue, blazer);
      clipped(c, blazer, (c) => { flat(c, dots(c, INK.ink, 0.26, 9), (c) => c.rect(-80, -10, 42, 210)); });
      ink(c, blazer);
      shape(c, '#3f6be0', (c) => { for (const s of [-1, 1]) { c.moveTo(s * 25, -4); c.lineTo(s * 47, 24); c.lineTo(s * 38, 38); c.lineTo(s * 50, 46); c.lineTo(s * 7, 114); c.closePath(); } });
      shape(c, INK.gold, (c) => { ellipse(c, 20, 126, 5); ellipse(c, 22, 150, 5); }, 3);
      shape(c, INK.pink, (c) => poly(c, [38, 78, 42, 62, 48, 72, 55, 62, 56, 78]), 3); line(c, [34, 79, 57, 77], 4);
    },
    front(c, t) { // big holiday collar
      shape(c, INK.white, (c) => { c.moveTo(-26, 0); c.lineTo(-54, 14); c.lineTo(-36, 40); c.lineTo(-17, 18); c.closePath(); c.moveTo(26, 0); c.lineTo(54, 14); c.lineTo(36, 40); c.lineTo(17, 18); c.closePath(); });
      if (caught) { // still smiling, bless it
        elastic(c, (c) => { c.moveTo(-34, 4); c.lineTo(-52, 58); c.moveTo(28, 6); c.lineTo(20, 46); });
        c.save(); c.translate(-6, 8); c.rotate(0.22 + Math.sin(t * 1.8) * 0.09); c.translate(-2, 86); c.scale(0.8, 0.8); mask(c); c.restore();
      }
    },
    sleeve: { color: INK.blue, cuff: INK.white, len: 0.84, tough: true },
    pants: { color: '#f2e2c4', shade: '#d8c199' },
    shoe(c: Ctx) { // boat shoes, no socks, obviously
      shape(c, FISH, (c) => c.rect(-14, -12, 28, 14)); 
      shape(c, '#8c4a26', (c) => { c.moveTo(-19, -2); c.lineTo(14, -2); c.quadraticCurveTo(26, 6, 42, 8); c.quadraticCurveTo(51, 11, 49, 19); c.lineTo(-20, 19); c.closePath(); });
      line(c, [12, 6, 28, 8], 3.5, INK.white); shape(c, INK.white, (c) => c.roundRect(-22, 16, 73, 9, 4), 3);
    },
  },
};
