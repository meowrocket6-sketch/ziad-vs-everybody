import { INK, clipped, ellipse, line, poly, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { dots, flat, ink, trim, type Path } from './kit.ts';

/** Marmoreo. 2,000 years undefeated, mostly by standing still. */
const MAR = '#eceae2', SH = '#c0c6c8', DK = '#7f898d', RAW = '#a9aeab';

const face: Path = (c) => {
  c.moveTo(-50, -150); c.lineTo(-53, -62); c.quadraticCurveTo(-53, -30, -38, -14); c.quadraticCurveTo(-24, 0, -6, 0); c.lineTo(28, 0);
  c.quadraticCurveTo(46, -4, 52, -22); c.quadraticCurveTo(59, -40, 58, -66); c.lineTo(58, -150); c.closePath();
};
/** carved snail curls: x, y, r, spin */
const CURLS = [[-54, -104, 17, 1], [-64, -132, 19, -1], [62, -146, 16, -1], [-58, -162, 20, 1], [54, -170, 18, 1], [-32, -186, 21, -1], [30, -190, 21, 1], [0, -200, 21, -1], [-26, -152, 17, 1], [38, -154, 15, -1], [6, -160, 19, 1]];
const LEAVES = [[-60, -116, -2.0], [-55, -136, -1.6], [-42, -152, -1.15], [-24, -162, -0.8], [42, -160, -2.3], [57, -146, -1.9], [63, -127, -1.4]];
const leaf = (c: Ctx, x: number, y: number, a: number, s = 1) => { const k = Math.cos(a), n = Math.sin(a), p = (u: number, v: number): [number, number] => [x + (u * k - v * n) * s, y + (u * n + v * k) * s]; c.moveTo(...p(-4, 0)); c.quadraticCurveTo(...p(8, -13), ...p(25, 0)); c.quadraticCurveTo(...p(8, 13), ...p(-4, 0)); };

function pigeon(c: Ctx, t: number, flap: boolean, sad: boolean) { // faces +x, feet at 0,0
  const bob = flap ? 0 : Math.max(0, Math.sin(t * 3.1)) * 3, look = !flap && Math.sin(t * 0.8) > 0.55 ? -1 : 1;
  line(c, [-4, 0, -4, -8, 5, -8, 5, 0], 4, INK.pink);
  shape(c, INK.steel, (c) => { c.moveTo(-36, -8); c.bezierCurveTo(-24, -26, -6, -32, 8, -30); c.bezierCurveTo(22, -24, 18, -6, 0, -5); c.bezierCurveTo(-12, -4, -22, -6, -36, -8); c.closePath(); }, 3.5);
  if (flap) shape(c, INK.steelDark, (c) => { const u = Math.sin(t * 22) * 14; c.moveTo(-14, -20); c.quadraticCurveTo(-34, -46 - u, -30, -54 - u); c.quadraticCurveTo(-6, -48 - u, 4, -22); c.closePath(); }, 3.5);
  else ink(c, (c) => { c.moveTo(-22, -10); c.quadraticCurveTo(-6, -8, 2, -20); }, 4, INK.steelDark);
  c.save(); c.translate(10 + bob, -36 + (sad ? 5 : 0)); c.scale(look, 1); if (sad) c.rotate(0.35);
  shape(c, INK.steelDark, (c) => { c.moveTo(-10, 14); c.bezierCurveTo(-13, -6, -9, -12, 0, -12); c.bezierCurveTo(11, -12, 11, 2, 7, 14); c.closePath(); }, 3.5);
  line(c, [-8, 10, 6, 10], 5, INK.green); shape(c, INK.ink, (c) => poly(c, [9, -4, 17, 1, 9, 3]), 2.5); flat(c, INK.gold, (c) => ellipse(c, 3, -3, 3.6)); flat(c, INK.ink, (c) => ellipse(c, 3, -3, 1.6));
  c.restore();
}

export const marmoreo: RivalArt = {
  skin: MAR, skinDark: SH, glove: '#a7aca6',
  spec: { id: 'marmoreo', eyeL: [-13, -98], eyeR: [36, -98], hat: { x: 2, y: -150, rot: 0, w: 140 }, mouth: [16, -36], turned: true,
    jaw: [-53, -66, -51, -34, -38, -14, -8, 0, 28, 0, 50, -18, 58, -50] },

  head(c, mood, t) {
    const atk = mood === 'attack', hurt = mood === 'hurt', down = mood === 'mogged';
    trim(c, (c) => { face(c); for (const [x, y, r] of CURLS) if (!down || x < 40) ellipse(c, x, y, r); });
    flat(c, MAR, face);
    clipped(c, face, (c) => {
      flat(c, SH, (c) => { c.moveTo(-70, -160); c.lineTo(-30, -160); c.bezierCurveTo(-42, -90, -36, -34, -4, 4); c.lineTo(-70, 6); c.closePath(); });
      flat(c, dots(c, DK, 0.3, 8), (c) => c.rect(-60, -160, 20, 170));
      flat(c, SH, (c) => { c.moveTo(3, -16); c.quadraticCurveTo(16, -26, 30, -16); c.quadraticCurveTo(16, -8, 3, -16); c.closePath(); }); // chin dimple plane
      ink(c, (c) => { c.moveTo(-22, -150); c.bezierCurveTo(-6, -126, -30, -96, -24, -60); c.moveTo(56, -84); c.bezierCurveTo(44, -70, 52, -52, 40, -40); }, 2.5, '#d3d6d3'); // veining
    });
    ink(c, face);

    // blank eyes under a carved brow
    const ey = -96, lidUp = atk ? 3 : 0;
    const almond = (x: number, w: number): Path => (c) => { c.moveTo(x - w, ey + 1); c.quadraticCurveTo(x, ey - (hurt || down ? 17 : 12) + lidUp * 2, x + w, ey + 1); c.quadraticCurveTo(x, ey + (down ? 13 : 10), x - w, ey + 1); c.closePath(); };
    if (hurt) line(c, [-29, -104, -2, -94, -27, -88], 5); else shape(c, '#fbfaf5', almond(-13, 17), 4);
    shape(c, '#fbfaf5', almond(37, 15), 4);
    ink(c, (c) => { if (!hurt) { c.moveTo(-26, ey + 13); c.quadraticCurveTo(-13, ey + 18, -2, ey + 13); } c.moveTo(27, ey + 13); c.quadraticCurveTo(38, ey + 18, 48, ey + 13); }, 3, DK);
    shape(c, SH, (c) => { // brow ridge
      if (down) { c.moveTo(-36, -108); c.lineTo(-2, -126); c.lineTo(0, -117); c.lineTo(-34, -101); c.closePath(); c.moveTo(24, -126); c.lineTo(56, -108); c.lineTo(54, -101); c.lineTo(22, -117); c.closePath(); }
      else { const i = atk ? -106 : -116, o = atk ? -128 : hurt ? -112 : -118; c.moveTo(-36, o); c.quadraticCurveTo(-16, o - 6, 2, i - 3); c.lineTo(0, i + 7); c.quadraticCurveTo(-16, o + 5, -34, o + 8); c.closePath(); c.moveTo(22, i - 3); c.quadraticCurveTo(40, o - 6, 57, o); c.lineTo(55, o + 8); c.quadraticCurveTo(40, o + 5, 24, i + 7); c.closePath(); }
    }, 3.5);
    // the nose. most of it.
    if (down) shape(c, RAW, (c) => poly(c, [8, -84, 18, -90, 27, -78, 34, -70, 30, -60, 16, -57, 6, -64, 11, -74]), 3.5);
    else {
      shape(c, MAR, (c) => { c.moveTo(6, -110); c.lineTo(20, -110); c.lineTo(35, -76); c.lineTo(28, -72); c.lineTo(31, -65); c.lineTo(22, -66); c.lineTo(18, -59); c.lineTo(6, -60); });
      shape(c, RAW, (c) => poly(c, [35, -76, 28, -72, 31, -65, 22, -66, 18, -59, 28, -58, 37, -64]), 3); // chipped tip
    }
    // mouth
    if (atk) { shape(c, SH, (c) => c.roundRect(-8, -46, 48, 24, 7)); ink(c, (c) => { c.moveTo(-6, -34); c.lineTo(38, -34); for (const x of [2, 13, 24]) { c.moveTo(x + 2, -45); c.lineTo(x + 2, -24); } }, 3); }
    else if (hurt) shape(c, '#565f63', (c) => poly(c, [0, -40, 14, -46, 32, -40, 34, -26, 18, -18, 2, -24]));
    else if (down) shape(c, '#565f63', (c) => { c.moveTo(-6, -20); c.bezierCurveTo(0, -46, 34, -48, 40, -22); c.bezierCurveTo(28, -30, 22, -20, 16, -26); c.bezierCurveTo(10, -32, 4, -22, -6, -20); c.closePath(); });
    else { shape(c, SH, (c) => { c.moveTo(-4, -37); c.quadraticCurveTo(8, -48, 16, -43); c.quadraticCurveTo(24, -48, 38, -39); c.quadraticCurveTo(18, -22, -4, -37); c.closePath(); }, 3.5); line(c, [-7, -36, 8, -37, 17, -35, 28, -37, 42, -41], 4); }

    // hair, laurel
    const crown = down ? CURLS.filter((k) => k[0] < 40) : CURLS;
    for (const [x, y, r] of crown) shape(c, x < -40 ? SH : MAR, (c) => ellipse(c, x, y, r));
    ink(c, (c) => { for (const [x, y, r, d] of crown) { c.moveTo(x + r * 0.62 * d, y + 2); c.bezierCurveTo(x + r * 0.5 * d, y - r * 0.8, x - r * 0.75 * d, y - r * 0.6, x - r * 0.45 * d, y + r * 0.15); c.quadraticCurveTo(x - r * 0.1 * d, y + r * 0.5, x + r * 0.1 * d, y); } }, 3, DK);
    if (down) shape(c, RAW, (c) => poly(c, [30, -204, 34, -190, 26, -178, 40, -168, 34, -154, 48, -144, 59, -128, 62, -146, 54, -160, 60, -174, 46, -184, 44, -198])); // missing piece
    c.save(); if (hurt) { c.translate(2, -10); c.rotate(-0.12); } if (down) { c.translate(-6, 10); c.rotate(-0.2); }
    shape(c, INK.gold, (c) => { for (const [x, y, a] of LEAVES) if (!down || x < 40) leaf(c, x, y, a, 1.05); }, 3.5);
    c.restore();

    // cracks: two is "patina", ten is "a Tuesday"
    ink(c, (c) => {
      c.moveTo(-48, -72); c.lineTo(-34, -64); c.lineTo(-38, -52); c.lineTo(-22, -42); c.moveTo(-34, -64); c.lineTo(-26, -70);
      if (atk || hurt || down) { c.moveTo(56, -84); c.lineTo(44, -78); c.lineTo(48, -64); c.lineTo(38, -52); }
      if (hurt || down) { c.moveTo(22, -148); c.lineTo(12, -134); c.lineTo(20, -124); c.lineTo(12, -112); c.moveTo(12, -134); c.lineTo(-4, -138); c.moveTo(-22, -42); c.lineTo(-24, -26); c.lineTo(-10, -14); c.lineTo(-14, -2); c.moveTo(38, -52); c.lineTo(46, -40); c.lineTo(40, -26); }
    }, 3.5, hurt || down ? INK.ink : DK);
    if (hurt) { // chips fly
      const k = (t * 1.5) % 1; shape(c, MAR, (c) => { for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.52, d = 74 + k * 58 + (i % 3) * 10, x = 6 + Math.cos(a) * d, y = -100 + Math.sin(a) * d + k * k * 30, s = 16 - (i % 3) * 3.5, r = t * 5 + i; poly(c, [x + Math.cos(r) * s, y + Math.sin(r) * s, x + Math.cos(r + 2) * s * 0.8, y + Math.sin(r + 2) * s * 0.8, x + Math.cos(r + 3.6) * s, y + Math.sin(r + 3.6) * s]); } }, 3);
    }
    if (down) { const k = (t * 0.7) % 1; shape(c, MAR, (c) => { poly(c, [66, -134 + k * 130, 82, -126 + k * 130, 68, -114 + k * 130]); }, 3); }
    // the resident pigeon
    if (hurt) shape(c, INK.steel, (c) => { for (let i = 0; i < 3; i++) leaf(c, -30 + i * 34 + Math.sin(t * 4 + i) * 5, -236 + ((t * 30 + i * 13) % 26), 0.6 + i * 1.1, 0.7); }, 3);
    else { c.save(); c.translate(down ? -22 : -2, down ? -205 : -219); pigeon(c, t, atk, down); c.restore(); }
  },

  outfit: {
    torso(c) {
      shape(c, MAR, torsoPath);
      clipped(c, torsoPath, (c) => {
        flat(c, SH, (c) => { c.moveTo(20, 96); c.quadraticCurveTo(40, 100, 60, 78); c.lineTo(70, 110); c.lineTo(20, 110); c.closePath(); });
        ink(c, (c) => { c.moveTo(4, 82); c.quadraticCurveTo(34, 96, 58, 70); c.moveTo(10, 30); c.lineTo(38, 22); }, 4, DK);
        shape(c, DK, (c) => ellipse(c, 38, 66, 3), 0);
        ink(c, (c) => { c.moveTo(58, 34); c.lineTo(46, 44); c.lineTo(50, 54); c.lineTo(40, 60); }, 3, DK);
      });
      // toga: hangs from the back shoulder, gathers at the front hip
      const toga: Path = (c) => { c.moveTo(-14, 4); c.quadraticCurveTo(-46, -8, -70, 16); c.lineTo(-62, 66); c.lineTo(-56, 150); c.lineTo(-68, 236); c.quadraticCurveTo(-52, 246, -36, 236); c.quadraticCurveTo(-18, 248, 0, 237); c.quadraticCurveTo(18, 248, 36, 236); c.quadraticCurveTo(52, 246, 66, 234); c.lineTo(54, 150); c.lineTo(56, 104); c.bezierCurveTo(30, 96, 2, 62, -14, 4); c.closePath(); };
      flat(c, '#fbfaf5', toga);
      clipped(c, toga, (c) => {
        flat(c, SH, (c) => { // carved fold planes, all falling from the shoulder
          poly(c, [-80, 0, -58, 4, -52, 90, -54, 150, -62, 250, -84, 250]);
          c.moveTo(-40, 0); c.quadraticCurveTo(-34, 60, 56, 128); c.lineTo(56, 116); c.quadraticCurveTo(-18, 64, -28, 0); c.closePath();
          c.moveTo(-50, 30); c.quadraticCurveTo(-34, 96, 54, 152); c.lineTo(54, 141); c.quadraticCurveTo(-22, 92, -40, 26); c.closePath();
          poly(c, [-22, 152, -26, 250, -44, 250]); poly(c, [10, 166, 14, 250, -8, 250]); poly(c, [42, 164, 52, 250, 30, 250]);
        });
        ink(c, (c) => {
          c.moveTo(-28, 0); c.quadraticCurveTo(-18, 64, 56, 116); c.moveTo(-40, 26); c.quadraticCurveTo(-22, 92, 54, 141); c.moveTo(-53, 74); c.quadraticCurveTo(-36, 128, 52, 162);
          c.moveTo(-22, 152); c.lineTo(-26, 250); c.moveTo(10, 166); c.lineTo(14, 250); c.moveTo(42, 164); c.lineTo(52, 250); c.moveTo(-46, 130); c.lineTo(-52, 250);
        }, 3.5);
        ink(c, (c) => { c.moveTo(-68, 228); c.quadraticCurveTo(-52, 238, -36, 228); c.quadraticCurveTo(-18, 240, 0, 229); c.quadraticCurveTo(18, 240, 36, 228); c.quadraticCurveTo(52, 238, 68, 226); }, 6, INK.goldDark);
      });
      ink(c, toga);
      shape(c, INK.gold, (c) => ellipse(c, -34, 20, 13)); ink(c, (c) => ellipse(c, -34, 20, 5), 3, INK.goldDark); // fibula
    },
    sleeve: { color: MAR, len: 0 },
    pants: { color: '#dddcd5', shade: SH },
    shoe(c: Ctx) { // each foot kept its own bit of plinth
      shape(c, MAR, (c) => { c.moveTo(-17, -10); c.lineTo(15, -10); c.quadraticCurveTo(20, 0, 38, 2); c.quadraticCurveTo(46, 5, 44, 12); c.lineTo(-18, 12); c.closePath(); });
      line(c, [-14, -4, 16, -4], 5, INK.goldDark); line(c, [20, 0, 12, 11], 5, INK.goldDark); line(c, [36, 3, 34, 9], 3);
      shape(c, SH, (c) => c.roundRect(-25, 11, 78, 14, 2)); line(c, [-18, 17, 6, 17], 3, DK);
    },
  },
};
