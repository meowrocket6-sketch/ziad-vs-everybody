import { INK, burst, clipped, ellipse, line, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { blink, dots, drop, eye, flat, ink, squeeze, trim, type Path } from './kit.ts';

/** Regular Chad. Everything about him is fine. */
const SKIN = '#f0c19b', SKIN_D = '#cf946b', HAIR = '#dba85c', HAIR_D = '#a8742f', SHIRT = '#bcd9ea';

const face: Path = (c) => {
  c.moveTo(-54, -154); c.lineTo(-57, -64); c.quadraticCurveTo(-57, -34, -43, -16); c.quadraticCurveTo(-31, 0, -12, 0);
  c.lineTo(24, 0); c.quadraticCurveTo(42, -2, 50, -18); c.quadraticCurveTo(60, -38, 60, -64); c.lineTo(58, -154); c.closePath();
};
const ear: Path = (c) => ellipse(c, -60, -84, 13, 18);
const hairUp: Path = (c) => {
  c.moveTo(-46, -78); c.lineTo(-63, -92); c.bezierCurveTo(-82, -130, -76, -176, -40, -188); c.bezierCurveTo(-10, -216, 54, -218, 80, -186);
  c.bezierCurveTo(94, -166, 86, -140, 60, -132); c.bezierCurveTo(62, -146, 50, -152, 38, -150); c.bezierCurveTo(16, -145, -14, -142, -34, -150);
  c.bezierCurveTo(-45, -138, -46, -116, -40, -100); c.closePath();
};
const hairFlop: Path = (c) => {
  c.moveTo(-46, -78); c.lineTo(-63, -90); c.bezierCurveTo(-80, -126, -74, -172, -34, -184); c.bezierCurveTo(4, -194, 50, -190, 66, -160);
  c.bezierCurveTo(74, -144, 74, -130, 72, -114); c.bezierCurveTo(62, -120, 56, -130, 52, -140); c.bezierCurveTo(46, -126, 30, -120, 14, -118);
  c.bezierCurveTo(18, -128, 14, -136, 8, -144); c.bezierCurveTo(-4, -132, -20, -126, -36, -126); c.bezierCurveTo(-42, -116, -44, -106, -40, -96); c.closePath();
};
/** cowlick, for emergencies */
const boing: Path = (c) => { c.moveTo(-34, -186); c.quadraticCurveTo(-44, -206, -62, -212); c.quadraticCurveTo(-38, -220, -22, -204); c.quadraticCurveTo(-24, -226, -36, -238); c.quadraticCurveTo(-8, -232, 0, -206); c.quadraticCurveTo(8, -222, 4, -234); c.quadraticCurveTo(26, -220, 22, -196); c.closePath(); };

export const chad: RivalArt = {
  skin: SKIN, skinDark: SKIN_D, glove: INK.blue,
  spec: { id: 'chad', eyeL: [-14, -98], eyeR: [35, -98], hat: { x: 4, y: -148, rot: -0.03, w: 142 }, mouth: [14, -40], turned: true,
    jaw: [-57, -64, -55, -36, -43, -16, -12, 0, 24, 0, 50, -18, 59, -46] },

  head(c, mood, t) {
    const down = mood === 'mogged', hair = down ? hairFlop : hairUp;
    trim(c, (c) => { face(c); ear(c); hair(c); if (mood === 'hurt') boing(c); });
    shape(c, SKIN, ear); ink(c, (c) => { c.moveTo(-65, -92); c.quadraticCurveTo(-52, -92, -58, -76); }, 3);
    flat(c, SKIN, face);
    clipped(c, face, (c) => { flat(c, dots(c, SKIN_D, 0.42, 8), (c) => { c.moveTo(-70, -160); c.lineTo(-34, -160); c.quadraticCurveTo(-46, -50, -8, 6); c.lineTo(-70, 10); c.closePath(); }); });
    ink(c, face);
    line(c, [9, -7, 9, -14], 3.5); // very normal chin

    // eyes
    const b = blink(t, 1), bh = Math.sin(t * 1.1) * 1.5;
    if (mood === 'hurt') { squeeze(c, -14, -98, 12, 1); squeeze(c, 35, -98, 12, -1); }
    else if (mood === 'attack') {
      ink(c, (c) => { c.moveTo(-28, -94); c.quadraticCurveTo(-14, -108, 0, -94); }, 6);
      eye(c, 35, -99, 12, 14, { px: 3, py: 0, pr: 7 });
    } else {
      const o = { px: down ? 4 : 3, py: down ? -5 : 1, pr: 7, lid: down ? 0.12 : b, lidFill: SKIN };
      eye(c, -14, -98, 12, 14, o); eye(c, 35, -98, 12, 14, o);
    }
    // brows: the only hard-working part of his face
    ink(c, (c) => {
      if (mood === 'hurt') { c.moveTo(-32, -124); c.lineTo(-4, -114); c.moveTo(24, -114); c.lineTo(50, -124); }
      else if (down) { c.moveTo(-32, -112); c.lineTo(-6, -122); c.moveTo(26, -122); c.lineTo(52, -112); }
      else if (mood === 'attack') { c.moveTo(-32, -112); c.quadraticCurveTo(-16, -122, 0, -112); c.moveTo(22, -126); c.quadraticCurveTo(38, -138, 54, -124); }
      else { c.moveTo(-30, -121 + bh); c.quadraticCurveTo(-16, -128 + bh, 0, -121 + bh); c.moveTo(22, -121 + bh); c.quadraticCurveTo(37, -128 + bh, 51, -120 + bh); }
    }, 7, HAIR_D);
    // nose
    ink(c, (c) => { c.moveTo(16, -92); c.quadraticCurveTo(34, -68, 27, -63); c.quadraticCurveTo(20, -59, 12, -63); });
    // mouth
    if (mood === 'attack') {
      shape(c, INK.white, (c) => { c.moveTo(-16, -47); c.quadraticCurveTo(14, -36, 46, -49); c.quadraticCurveTo(38, -16, 13, -16); c.quadraticCurveTo(-10, -17, -16, -47); c.closePath(); });
      const s = 13 + Math.sin(t * 9) * 4; shape(c, INK.white, (c) => burst(c, 54, -34, s, s * 0.28, 4), 3);
    } else if (mood === 'hurt') {
      shape(c, '#7c2a22', (c) => ellipse(c, 14, -34, 15, 12)); flat(c, INK.white, (c) => c.rect(4, -44, 20, 7));
    } else if (down) {
      ink(c, (c) => { c.moveTo(-10, -38); c.bezierCurveTo(0, -56, 8, -40, 16, -46); c.bezierCurveTo(24, -54, 32, -46, 38, -38); }, 5);
      drop(c, -30, -80 + ((t * 22) % 36), 8);
    } else {
      ink(c, (c) => { c.moveTo(-14, -45); c.quadraticCurveTo(14, -20, 43, -46); }, 5);
      ink(c, (c) => { c.moveTo(-20, -48); c.lineTo(-10, -48); c.moveTo(40, -51); c.lineTo(48, -46); }, 3.5);
    }

    // the hair (his best feature, by default)
    if (mood === 'hurt') shape(c, HAIR, boing);
    shape(c, HAIR, hair);
    ink(c, down
      ? (c) => { c.moveTo(-52, -146); c.bezierCurveTo(-24, -168, 24, -168, 50, -150); c.moveTo(-34, -140); c.quadraticCurveTo(-14, -146, 0, -154); }
      : (c) => { c.moveTo(-56, -146); c.bezierCurveTo(-34, -186, 22, -196, 62, -178); c.moveTo(-30, -160); c.bezierCurveTo(-6, -174, 26, -178, 48, -170); }, 4, HAIR_D);
  },

  outfit: {
    torso(c, t) {
      shape(c, SHIRT, torsoPath);
      clipped(c, torsoPath, (c) => {
        flat(c, dots(c, INK.blue, 0.16, 8), (c) => c.rect(-80, -10, 48, 200));
        flat(c, '#7a4a2a', (c) => c.rect(-60, 161, 120, 20)); line(c, [-60, 161, 60, 161]);
      });
      ink(c, torsoPath);
      shape(c, INK.gold, (c) => c.rect(-10, 161, 20, 14), 3);
      line(c, [0, 20, 0, 160], 3);
      line(c, [22, 46, 46, 46, 44, 68, 33, 74, 22, 68], 3, INK.ink, true); // chest pocket, empty
      // lanyard + ID badge (the photo is also perfectly fine)
      const sw = Math.sin(t * 1.7) * 2.5;
      ink(c, (c) => { c.moveTo(-25, 0); c.lineTo(sw - 2, 74); c.lineTo(25, 0); }, 12); ink(c, (c) => { c.moveTo(-25, 0); c.lineTo(sw - 2, 74); c.lineTo(25, 0); }, 6, INK.gold);
      c.save(); c.translate(sw - 2, 74); c.rotate(sw * 0.02);
      shape(c, INK.white, (c) => c.roundRect(-22, 0, 44, 58, 5));
      flat(c, INK.blue, (c) => c.rect(-20, 2, 40, 9));
      shape(c, SKIN, (c) => c.roundRect(-11, 18, 22, 24, 7), 3); shape(c, HAIR, (c) => { c.moveTo(-13, 26); c.quadraticCurveTo(-14, 12, 4, 13); c.quadraticCurveTo(18, 14, 13, 24); c.closePath(); }, 3);
      ink(c, (c) => { c.moveTo(-5, 34); c.quadraticCurveTo(0, 39, 6, 34); c.moveTo(-14, 50); c.lineTo(14, 50); }, 2.5);
      c.restore();
    },
    front(c) { // collar points hugging the chin
      shape(c, '#d8eaf4', (c) => { c.moveTo(-27, -6); c.lineTo(-36, 14); c.lineTo(-20, 32); c.lineTo(-2, 12); c.closePath(); c.moveTo(27, -6); c.lineTo(36, 14); c.lineTo(20, 32); c.lineTo(2, 12); c.closePath(); });
    },
    sleeve: { color: SHIRT, cuff: '#e4f1f8', len: 0.46 },
    pants: { color: '#c9a469', shade: '#a68149' },
    shoe(c: Ctx) {
      shape(c, '#8a4f2c', (c) => { c.moveTo(-18, -6); c.lineTo(14, -6); c.quadraticCurveTo(24, 4, 40, 7); c.quadraticCurveTo(51, 11, 49, 19); c.lineTo(-20, 19); c.closePath(); });
      line(c, [8, 4, 20, 9], 6, '#5e321a'); shape(c, '#5e321a', (c) => c.roundRect(-22, 17, 73, 7, 3), 3);
    },
  },
};
