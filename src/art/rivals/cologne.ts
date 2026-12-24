import { INK, burst, clipped, ellipse, line, poly, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { blink, dots, drop, eye, flat, ink, puff, squeeze, trim, wisp, type Path } from './kit.ts';

/** Count Cologne. You may inhale. */
const SKIN = '#dfe0c8', SKIN_D = '#a9b08f', HAIR = '#221d26', COAT = '#2c2530', LID = '#b98799';

const face: Path = (c) => {
  c.moveTo(-44, -172); c.bezierCurveTo(-52, -112, -50, -74, -41, -50); c.bezierCurveTo(-30, -24, -8, 0, 12, 0);
  c.bezierCurveTo(26, 0, 42, -24, 50, -52); c.bezierCurveTo(56, -76, 57, -118, 50, -174); c.closePath();
};
const ear: Path = (c) => { c.moveTo(-42, -66); c.bezierCurveTo(-62, -72, -66, -100, -82, -134); c.bezierCurveTo(-58, -124, -46, -112, -42, -96); c.closePath(); };
const slick: Path = (c) => {
  c.moveTo(-43, -72); c.lineTo(-52, -100); c.bezierCurveTo(-66, -124, -72, -146, -96, -160); c.bezierCurveTo(-78, -164, -70, -170, -60, -182);
  c.bezierCurveTo(-40, -206, 30, -212, 54, -184); c.bezierCurveTo(64, -172, 62, -152, 57, -134); c.bezierCurveTo(54, -152, 46, -164, 36, -166);
  c.bezierCurveTo(26, -156, 20, -140, 15, -124); c.bezierCurveTo(6, -142, -8, -160, -20, -160); c.bezierCurveTo(-34, -146, -36, -120, -36, -100); c.closePath();
};
/** what happens to the hair when the hold gives out */
const limp: Path = (c) => {
  c.moveTo(-42, -56); c.lineTo(-54, -98); c.bezierCurveTo(-66, -130, -60, -172, -26, -186); c.bezierCurveTo(10, -200, 50, -190, 60, -160); c.bezierCurveTo(68, -140, 72, -124, 72, -104);
  c.bezierCurveTo(58, -114, 54, -130, 48, -148); c.bezierCurveTo(44, -134, 34, -126, 26, -118); c.bezierCurveTo(22, -126, 16, -138, 12, -150); c.bezierCurveTo(6, -134, -12, -130, -20, -118);
  c.bezierCurveTo(-26, -116, -26, -130, -30, -134); c.bezierCurveTo(-38, -114, -34, -80, -42, -56); c.closePath();
};

const waistcoat: Path = (c) => { c.moveTo(-26, 4); c.lineTo(26, 4); c.lineTo(38, 70); c.lineTo(34, 160); c.lineTo(16, 178); c.lineTo(0, 164); c.lineTo(-16, 178); c.lineTo(-34, 160); c.lineTo(-38, 70); c.closePath(); };

/** hold: lost */
const sprung: Path = (c) => { c.moveTo(-36, -188); c.quadraticCurveTo(-50, -206, -68, -206); c.quadraticCurveTo(-42, -220, -22, -204); c.quadraticCurveTo(-26, -226, -40, -236); c.quadraticCurveTo(-8, -232, 2, -204); c.quadraticCurveTo(14, -224, 10, -238); c.quadraticCurveTo(36, -220, 34, -188); c.closePath(); };

export const cologne: RivalArt = {
  skin: SKIN, skinDark: SKIN_D, glove: INK.white,
  spec: { id: 'cologne', eyeL: [-11, -96], eyeR: [34, -96], hat: { x: 0, y: -158, rot: -0.04, w: 126 }, mouth: [18, -32], turned: true,
    jaw: [-45, -66, -40, -48, -26, -24, -6, -5, 12, 0, 26, -5, 42, -30, 52, -58] },

  head(c, mood, t) {
    const atk = mood === 'attack', hurt = mood === 'hurt', down = mood === 'mogged', hair = down ? limp : slick;
    trim(c, (c) => { face(c); ear(c); hair(c); if (hurt) sprung(c); });
    if (hurt) shape(c, HAIR, sprung);
    shape(c, SKIN, ear); ink(c, (c) => { c.moveTo(-68, -118); c.quadraticCurveTo(-56, -104, -52, -86); }, 3, SKIN_D);
    flat(c, SKIN, face);
    clipped(c, face, (c) => {
      flat(c, dots(c, SKIN_D, 0.42, 8), (c) => { c.moveTo(-70, -160); c.lineTo(-24, -160); c.bezierCurveTo(-36, -80, -30, -30, 16, 4); c.lineTo(-70, 6); c.closePath(); });
      flat(c, SKIN_D, (c) => { c.moveTo(-32, -62); c.lineTo(-12, -46); c.lineTo(-16, -22); c.closePath(); }); // cheekbone you could file a complaint with
    });
    ink(c, face);

    // eyes
    const b = blink(t, 0.4, 5);
    if (hurt) { squeeze(c, -12, -94, 13, 1); squeeze(c, 35, -94, 12, -1); }
    else {
      const o = atk ? { px: 3, py: 0, pr: 6, lid: 0.16, lidRot: 0.2 } : down ? { px: 4, py: -4, pr: 6.5, lid: 0.18, lidRot: -0.18 } : { px: 5, py: 3, pr: 6.5, lid: Math.max(0.5, b), lidRot: 0.05 };
      eye(c, -11, -96, 15, 13, { ...o, lidFill: LID, pupil: INK.redDark });
      eye(c, 34, -96, 14, 13, { ...o, lidRot: -o.lidRot, lidFill: LID, pupil: INK.redDark });
    }
    ink(c, (c) => {
      const w = Math.sin(t * 1.6) * 4;
      if (atk) { c.moveTo(-34, -126); c.quadraticCurveTo(-18, -122, 2, -108); c.moveTo(24, -108); c.quadraticCurveTo(40, -124, 52, -130); }
      else if (down) { c.moveTo(-30, -112); c.quadraticCurveTo(-14, -124, 0, -124); c.moveTo(24, -124); c.quadraticCurveTo(38, -124, 50, -112); }
      else if (hurt) { c.moveTo(-32, -120); c.lineTo(0, -112); c.moveTo(24, -112); c.lineTo(50, -122); }
      else { c.moveTo(-31, -112); c.quadraticCurveTo(-14, -118, 3, -112); c.moveTo(22, -120 + w); c.bezierCurveTo(28, -142 + w, 42, -146 + w, 53, -124 + w); }
    }, 6.5, HAIR);

    // the nose: instrument, weapon, heirloom
    shape(c, SKIN, (c) => { c.moveTo(14, -92); c.bezierCurveTo(26, -90, 42, -74, 53, -67); c.bezierCurveTo(56, -60, 46, -56, 40, -58); c.bezierCurveTo(34, -52, 22, -52, 16, -58); });
    ink(c, (c) => { c.moveTo(34, -62); c.lineTo(39, -60); }, 4);
    // mouth, then pencil moustache
    if (atk) {
      shape(c, '#5e1a22', (c) => { c.moveTo(-10, -38); c.quadraticCurveTo(18, -44, 42, -40); c.quadraticCurveTo(38, -10, 17, -10); c.quadraticCurveTo(-4, -12, -10, -38); c.closePath(); });
      shape(c, INK.white, (c) => { poly(c, [-3, -39, 9, -41, 4, -23]); poly(c, [25, -41, 36, -40, 30, -23]); }, 3); flat(c, INK.pink, (c) => ellipse(c, 17, -14, 11, 4));
    } else if (hurt) { shape(c, '#5e1a22', (c) => ellipse(c, 17, -28, 12, 10)); shape(c, INK.pink, (c) => { c.moveTo(12, -26); c.lineTo(24, -26); c.lineTo(23, -10); c.quadraticCurveTo(18, -4, 13, -10); c.closePath(); }, 3); }
    else if (down) ink(c, (c) => { c.moveTo(-2, -22); c.quadraticCurveTo(16, -40, 34, -23); }, 4.5);
    else { ink(c, (c) => { c.moveTo(0, -33); c.quadraticCurveTo(18, -26, 40, -40); }, 4.5); shape(c, INK.white, (c) => poly(c, [24, -34, 32, -36, 30, -24]), 2.5); }
    const my = atk ? -50 : -46, tip = down ? 14 : atk ? -14 : -9;
    ink(c, (c) => { c.moveTo(16, my); c.quadraticCurveTo(0, my - 2, -10, my + 4); c.quadraticCurveTo(-18, my + 6, -21, my + tip); c.moveTo(24, my); c.quadraticCurveTo(36, my - 2, 43, my + 3); c.quadraticCurveTo(50, my + 4, 53, my + tip - (hurt ? -16 : 0)); }, 5, HAIR);

    shape(c, HAIR, hair);
    if (down) { drop(c, -14, -70 + ((t * 20) % 30), 6.5); ink(c, (c) => { c.moveTo(-44, -140); c.quadraticCurveTo(-30, -166, 0, -174); }, 4, INK.steelDark); }
    else ink(c, (c) => { c.moveTo(-62, -152); c.bezierCurveTo(-42, -184, 2, -196, 34, -186); c.moveTo(-46, -140); c.bezierCurveTo(-36, -166, -14, -180, 8, -180); }, 4.5, INK.steelDark);
    if (hurt) { const k = (t * 1.6) % 1; c.save(); c.globalAlpha = 1 - k; flat(c, INK.green, (c) => { puff(c, 74 + k * 16, -20 - k * 14, 10 + k * 8); }); c.restore(); }
  },

  outfit: {
    back(c, t) { // cape, lining out
      const s = Math.sin(t * 1.5) * 6, u = Math.cos(t * 1.5) * 4;
      const cape: Path = (c) => {
        c.moveTo(-50, 4); c.bezierCurveTo(-96, 40, -112, 150, -128 + s, 262 + u); c.quadraticCurveTo(-104 + s, 246, -88 + s, 278); c.quadraticCurveTo(-60, 258, -40 + s, 284);
        c.quadraticCurveTo(0, 262, 40 + s, 284); c.quadraticCurveTo(62, 258, 88 + s, 278); c.quadraticCurveTo(106 + s, 246, 128 + s, 262 - u); c.bezierCurveTo(112, 150, 96, 40, 50, 4); c.closePath();
      };
      flat(c, INK.redDark, cape);
      clipped(c, cape, (c) => { flat(c, dots(c, INK.ink, 0.3, 10), (c) => c.rect(-140, 0, 78, 300)); ink(c, (c) => { c.moveTo(-66, 90); c.quadraticCurveTo(-80, 190, -88 + s, 278); c.moveTo(66, 90); c.quadraticCurveTo(80, 190, 88 + s, 278); }, 4); });
      ink(c, cape, 12, COAT); ink(c, cape, 4);
    },
    torso(c) {
      // collar wings, high enough to hide in
      shape(c, INK.redDark, (c) => { for (const s of [-1, 1]) { c.moveTo(s * 18, 14); c.lineTo(s * 66, 20); c.bezierCurveTo(s * 88, -8, s * 104, -56, s * 98, -112); c.bezierCurveTo(s * 80, -84, s * 48, -64, s * 22, -40); c.closePath(); } });
      ink(c, (c) => { for (const s of [-1, 1]) { c.moveTo(s * 66, 16); c.bezierCurveTo(s * 84, -12, s * 98, -56, s * 95, -96); } }, 7, COAT);
      ink(c, (c) => { for (const s of [-1, 1]) { c.moveTo(s * 66, 20); c.bezierCurveTo(s * 88, -8, s * 104, -56, s * 98, -112); } });
      shape(c, COAT, torsoPath);
      flat(c, INK.gold, waistcoat);
      clipped(c, waistcoat, (c) => {
        flat(c, INK.goldDark, (c) => { for (let y = 40; y < 180; y += 26) for (let x = -39; x < 45; x += 26) { const o = ((y - 40) / 26) & 1 ? 13 : 0; const X = x + o; c.moveTo(X, y - 9); c.quadraticCurveTo(X + 1, y - 1, X + 9, y); c.quadraticCurveTo(X + 1, y + 1, X, y + 9); c.quadraticCurveTo(X - 1, y + 1, X - 9, y); c.quadraticCurveTo(X - 1, y - 1, X, y - 9); } }); // brocade
        flat(c, dots(c, INK.redDark, 0.24, 8), (c) => c.rect(-44, 0, 26, 190));
      });
      ink(c, waistcoat); line(c, [0, 60, 0, 164], 3.5);
      shape(c, INK.white, (c) => { ellipse(c, 0, 84, 5); ellipse(c, 0, 112, 5); ellipse(c, 0, 140, 5); }, 3);
      // lapels
      shape(c, '#453a4c', (c) => { for (const s of [-1, 1]) { c.moveTo(s * 25, 0); c.lineTo(s * 52, 30); c.lineTo(s * 44, 48); c.lineTo(s * 54, 54); c.lineTo(s * 37, 104); c.lineTo(s * 26, 40); c.closePath(); } });
    },
    front(c) { // jabot + a brooch that is, of course, a tiny atomiser
      shape(c, INK.white, (c) => { c.moveTo(-24, -2); c.bezierCurveTo(-34, 14, -30, 30, -26, 46); c.quadraticCurveTo(-18, 38, -13, 54); c.quadraticCurveTo(-5, 42, 0, 60); c.quadraticCurveTo(5, 42, 13, 54); c.quadraticCurveTo(18, 38, 26, 46); c.bezierCurveTo(30, 30, 34, 14, 24, -2); c.closePath(); });
      ink(c, (c) => { c.moveTo(-12, 28); c.lineTo(-15, 42); c.moveTo(12, 28); c.lineTo(15, 42); }, 3);
      shape(c, INK.pink, (c) => { c.moveTo(0, 10); c.bezierCurveTo(17, 14, 15, 34, 0, 34); c.bezierCurveTo(-15, 34, -17, 14, 0, 10); c.closePath(); }, 3.5); shape(c, INK.gold, (c) => c.roundRect(-6, 1, 12, 10, 2), 3);
    },
    sleeve: { color: COAT, cuff: INK.white, len: 0.82, tough: true },
    pants: { color: '#3a3040', shade: '#241d29' },
    shoe(c: Ctx) { // spats
      shape(c, INK.ink, (c) => { c.moveTo(-18, 0); c.lineTo(18, -4); c.quadraticCurveTo(34, 6, 52, 10); c.quadraticCurveTo(57, 14, 52, 19); c.lineTo(-20, 19); c.closePath(); });
      shape(c, INK.white, (c) => { c.moveTo(-19, -10); c.lineTo(16, -10); c.quadraticCurveTo(22, 2, 26, 14); c.quadraticCurveTo(8, 6, -20, 14); c.closePath(); }, 3.5);
      shape(c, INK.ink, (c) => { ellipse(c, 6, -3, 1.5); ellipse(c, 10, 4, 1.5); }, 2); line(c, [-20, 21, 50, 21], 5);
    },
  },
  extra(c, t) { // the sillage
    const w = Math.sin(t * 1.4) * 6, dy = Math.sin(t * 0.9) * 5;
    shape(c, INK.pink, (c) => { wisp(c, -122 + w * 0.5, 44 + dy, 1.15, -1, t); wisp(c, 134 - w * 0.5, 40 - dy, 1.35, 1, t + 2); }, 3);
    shape(c, '#f9d3c8', (c) => { wisp(c, -150, -6 - dy, 0.8, -1, t + 1); wisp(c, 168, -30 + dy, 0.8, 1, t + 3); }, 3);
    const s = 9 + Math.sin(t * 5) * 3; shape(c, INK.white, (c) => { burst(c, -168, 46, s, s * 0.3, 4); burst(c, 126, -108, 16 - s * 0.6, 3, 4); }, 2.5);
  },
};
