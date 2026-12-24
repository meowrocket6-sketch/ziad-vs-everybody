import { INK, clipped, ellipse, line, shape, type Ctx } from '../../core/ink.ts';
import type { RivalArt } from '../../core/types.ts';
import { blink, dots, drop, eye, flat, ink, puff, squeeze, trim, type Path } from './kit.ts';

/** Protein Pete. The neck arrived first and the head was delivered later, in a smaller size. */
const SKIN = '#d9925f', SKIN_D = '#a8602f', HAIR = '#4a2a1a';

const headP: Path = (c) => {
  c.moveTo(-38, -116); c.lineTo(-45, -44); c.quadraticCurveTo(-48, -6, -24, -2); c.lineTo(26, -2); c.quadraticCurveTo(50, -6, 47, -44); c.lineTo(42, -116);
  c.bezierCurveTo(40, -160, -36, -160, -38, -116); c.closePath();
};
const mullet: Path = (c) => { // business up front, drapes at the back
  c.moveTo(-34, -128); c.bezierCurveTo(-56, -112, -50, -72, -62, -44); c.bezierCurveTo(-70, -26, -82, -26, -88, -18); c.bezierCurveTo(-70, -8, -50, -12, -38, -26); c.lineTo(-30, -100); c.closePath();
};
const quiff: Path = (c) => { c.moveTo(-36, -128); c.bezierCurveTo(-52, -150, -34, -172, -18, -162); c.bezierCurveTo(-12, -182, 16, -182, 20, -164); c.bezierCurveTo(38, -174, 54, -148, 40, -128); c.closePath(); };

/** shoulders and traps, one continuous mountain */
const body: Path = (c) => {
  c.moveTo(-63, -70); c.bezierCurveTo(-60, -34, -76, -20, -84, 16); c.bezierCurveTo(-86, 42, -76, 66, -71, 88); c.lineTo(-49, 150); c.lineTo(-52, 176);
  c.lineTo(52, 176); c.lineTo(49, 150); c.lineTo(71, 88); c.bezierCurveTo(76, 66, 86, 42, 84, 16); c.bezierCurveTo(76, -20, 60, -34, 63, -70); c.bezierCurveTo(60, -106, -60, -106, -63, -70); c.closePath();
};
const tank: Path = (c) => {
  c.moveTo(-78, -18); c.lineTo(-58, -40); c.bezierCurveTo(-44, 36, -28, 64, 0, 64); c.bezierCurveTo(28, 64, 44, 36, 58, -40); c.lineTo(78, -18);
  c.bezierCurveTo(56, 26, 60, 62, 72, 90); c.lineTo(49, 150); c.lineTo(53, 178); c.lineTo(-53, 178); c.lineTo(-49, 150); c.lineTo(-72, 90); c.bezierCurveTo(-60, 62, -56, 26, -78, -18); c.closePath();
};

export const pete: RivalArt = {
  skin: SKIN, skinDark: SKIN_D, glove: INK.gold,
  spec: { id: 'pete', eyeL: [-6, -105], eyeR: [18, -105], hat: { x: 2, y: -137, rot: 0, w: 82 }, mouth: [8, -60], turned: true,
    jaw: [-37, -88, -40, -60, -33, -38, -20, -30, 23, -30, 35, -38, 41, -62] },

  head(c, mood, t) {
    const atk = mood === 'attack', hurt = mood === 'hurt', down = mood === 'mogged';
    if (atk) c.translate(Math.sin(t * 60) * 1.5, 0); // trembling with effort
    const skin = atk ? '#d8663f' : SKIN;
    if (atk) { // neck veins, load-bearing
      const v: Path = (c) => { for (const s of [-1, 1]) { c.moveTo(s * 53, -84); c.lineTo(s * 47, -66); c.lineTo(s * 55, -50); c.lineTo(s * 48, -34); c.moveTo(s * 24, -16); c.lineTo(s * 30, -4); c.lineTo(s * 20, 10); c.lineTo(s * 26, 24); c.moveTo(s * 30, -4); c.lineTo(s * 40, 6); } };
      ink(c, v, 5, '#9c4a24');
    }
    c.save(); c.translate(0, -28); c.scale(0.87, 0.87);
    trim(c, (c) => { mullet(c); headP(c); quiff(c); });
    shape(c, HAIR, mullet);
    ink(c, (c) => { c.moveTo(-46, -90); c.quadraticCurveTo(-46, -50, -66, -26); }, 3, '#7a4a30');
    shape(c, HAIR, quiff);
    flat(c, skin, headP);
    clipped(c, headP, (c) => {
      flat(c, dots(c, SKIN_D, 0.4, 8), (c) => c.rect(-60, -170, 34, 180));
      flat(c, atk ? '#b04e2c' : '#b97a50', (c) => { c.moveTo(-60, -40); c.quadraticCurveTo(8, -46, 60, -40); c.lineTo(60, 10); c.lineTo(-60, 10); c.closePath(); }); // 5 o'clock since 9 a.m.
    });
    ink(c, headP);
    shape(c, skin, (c) => ellipse(c, -45, -80, 8, 10), 3.5);
    ink(c, (c) => { c.moveTo(2, -10); c.quadraticCurveTo(8, -17, 14, -10); }, 3.5);

    const band = () => {
      c.save();
      if (hurt) { c.translate(2, -10); c.rotate(-0.1); } else if (down) { c.translate(0, -100); c.rotate(0.34); c.translate(-2, 121); }
      shape(c, INK.pink, (c) => { c.moveTo(-43, -132); c.quadraticCurveTo(2, -124, 46, -132); c.lineTo(48, -111); c.quadraticCurveTo(2, -102, -45, -111); c.closePath(); });
      ink(c, (c) => { c.moveTo(-41, -121); c.quadraticCurveTo(2, -113, 45, -121); }, 4, INK.white);
      c.restore();
    };
    if (!down) band();

    // very small eyes, one very large brow
    const b = blink(t, 2, 2.9);
    if (hurt) { squeeze(c, -8, -88, 8, 1, 5); squeeze(c, 22, -88, 8, -1, 5); }
    else { const o = { px: 2, py: down ? -3 : 0, pr: 4, lid: b, lidFill: skin, lw: 3 }; eye(c, -7, -88, 8, atk ? 6 : 9, o); eye(c, 21, -88, 8, atk ? 6 : 9, o); }
    ink(c, (c) => {
      if (down) { c.moveTo(-20, -93); c.lineTo(2, -102); c.moveTo(14, -102); c.lineTo(35, -93); }
      else if (atk) { c.moveTo(-20, -104); c.lineTo(7, -93); c.lineTo(35, -104); }
      else if (hurt) { c.moveTo(-20, -106); c.lineTo(7, -100); c.lineTo(35, -106); }
      else { const f = Math.sin(t * 2.6) * 2; c.moveTo(-20, -101 + f); c.quadraticCurveTo(7, -106, 35, -101 - f); }
    }, 8, HAIR);
    // button nose
    shape(c, skin, (c) => ellipse(c, 10, -73, 7, 6), 3.5);
    // mouth below, moustache above (it outranks him)
    if (atk) { shape(c, INK.white, (c) => c.roundRect(-14, -46, 46, 22, 6)); ink(c, (c) => { c.moveTo(-12, -35); c.lineTo(30, -35); for (const x of [-3, 8, 19]) { c.moveTo(x, -45); c.lineTo(x, -26); } }, 2.5); }
    else if (hurt) shape(c, '#6d2018', (c) => ellipse(c, 10, -32, 13, 11));
    else if (down) ink(c, (c) => { c.moveTo(-6, -26); c.bezierCurveTo(2, -38, 8, -24, 14, -32); c.quadraticCurveTo(20, -36, 24, -26); }, 4.5);
    else ink(c, (c) => { c.moveTo(-2, -38); c.quadraticCurveTo(9, -30, 20, -39); }, 4.5);
    c.save(); c.translate(9, -57); if (hurt) c.rotate(0.28);
    const cu = down ? 22 : atk ? -20 : -11 + Math.sin(t * 2.6) * 2;
    shape(c, HAIR, (c) => { c.moveTo(0, -7); c.bezierCurveTo(18, -18, 32, 2, 52, cu - 2); c.bezierCurveTo(54, cu + 22, 24, 22, 0, 9); c.bezierCurveTo(-24, 22, -54, cu + 22, -52, cu - 2); c.bezierCurveTo(-32, 2, -18, -18, 0, -7); c.closePath(); });
    c.restore();

    if (atk) { // the vein has its own membership
      const p = 1 + Math.sin(t * 14) * 0.08; c.save(); c.translate(-18, -128); c.scale(p, p);
      const v: Path = (c) => { c.moveTo(6, 26); c.lineTo(-7, 12); c.lineTo(6, -4); c.lineTo(-6, -22); c.moveTo(-7, 12); c.lineTo(-20, 18); c.moveTo(6, -4); c.lineTo(20, -12); };
      ink(c, v, 13); ink(c, v, 6, INK.red); c.restore();
      const k = (t * 1.8) % 1; // steam from the ears
      c.save(); c.globalAlpha = 1 - k * 0.7; shape(c, INK.white, (c) => { puff(c, -70 - k * 26, -90 - k * 14, 14 + k * 10); puff(c, 72 + k * 26, -90 - k * 14, 14 + k * 10); }, 4); c.restore();
    }
    if (down) { const k = (t * 26) % 34; band(); drop(c, -16, -72 + k, 6.5); drop(c, 34, -70 + ((k + 17) % 34), 6.5); }
    c.restore();
  },

  outfit: {
    torso(c, t) {
      shape(c, SKIN, body);
      clipped(c, body, (c) => { flat(c, dots(c, SKIN_D, 0.4, 8), (c) => { c.moveTo(-100, -90); c.lineTo(-40, -90); c.lineTo(-62, 20); c.lineTo(-60, 100); c.lineTo(-100, 100); c.closePath(); });
        flat(c, SKIN_D, (c) => ellipse(c, 2, -44, 48, 24)); }); // the head's shadow
      // neck cords and collarbones
      ink(c, (c) => { c.moveTo(-40, -28); c.quadraticCurveTo(-34, 6, -10, 26); c.moveTo(40, -28); c.quadraticCurveTo(34, 6, 10, 26); c.moveTo(-12, 30); c.lineTo(-34, 24); c.moveTo(12, 30); c.lineTo(34, 24); c.moveTo(0, 36); c.lineTo(0, 60); }, 3.5, SKIN_D);
      clipped(c, body, (c) => shape(c, INK.blue, tank));
      ink(c, body);
      clipped(c, tank, (c) => {
        flat(c, dots(c, INK.ink, 0.22, 8), (c) => { c.moveTo(-90, -40); c.lineTo(-54, -40); c.lineTo(-40, 60); c.lineTo(-32, 180); c.lineTo(-90, 180); c.closePath(); });
        // pecs doing their best to leave
        ink(c, (c) => { c.moveTo(-62, 84); c.quadraticCurveTo(-34, 112, 0, 90); c.quadraticCurveTo(34, 112, 62, 84); }, 4.5, INK.blueDark);
      });
      ink(c, (c) => { for (const s of [-1, 1]) { c.moveTo(s * 53, -2); c.lineTo(s * 62, -6); c.moveTo(s * 49, 16); c.lineTo(s * 58, 13); c.moveTo(s * 45, 34); c.lineTo(s * 54, 33); c.moveTo(s * 62, 74); c.lineTo(s * 48, 70); } }, 3);
      // dumbbell crest
      line(c, [-20, 122, 20, 122], 9); shape(c, INK.white, (c) => { c.roundRect(-34, 108, 12, 28, 3); c.roundRect(22, 108, 12, 28, 3); }, 3.5); line(c, [-20, 122, 20, 122], 3.5, INK.white);
      // lifting belt + shaker on a carabiner
      shape(c, '#7a3f1e', (c) => c.roundRect(-55, 150, 110, 24, 5)); shape(c, INK.gold, (c) => c.roundRect(4, 146, 28, 32, 5)); line(c, [18, 154, 18, 170], 4);
      c.save(); c.translate(-26, 168); c.rotate(Math.sin(t * 2.4) * 0.07 + 0.06);
      shape(c, '#fbd9d3', (c) => { c.moveTo(-18, 14); c.lineTo(18, 14); c.lineTo(14, 68); c.lineTo(-14, 68); c.closePath(); });
      flat(c, INK.pink, (c) => { const f = Math.sin(t * 2.4 + 1) * 3; c.moveTo(-15, 32 + f); c.lineTo(15, 32 - f); c.lineTo(12, 66); c.lineTo(-12, 66); c.closePath(); });
      line(c, [6, 40, 12, 40], 3); line(c, [5, 50, 11, 50], 3);
      shape(c, INK.ink, (c) => c.roundRect(-20, 2, 40, 14, 4), 3); shape(c, INK.red, (c) => c.roundRect(-7, -8, 14, 12, 3), 3);
      c.restore();
    },
    sleeve: { color: INK.blue, len: 0 },
    pants: { color: '#9aa2a8', shade: INK.steelDark },
    shoe(c: Ctx) {
      shape(c, INK.pink, (c) => { c.moveTo(-19, -10); c.lineTo(16, -10); c.quadraticCurveTo(24, 4, 42, 7); c.quadraticCurveTo(52, 11, 49, 19); c.lineTo(-20, 19); c.closePath(); });
      line(c, [4, 12, 22, 0], 4, INK.white); line(c, [14, 13, 30, 4], 4, INK.white); shape(c, INK.white, (c) => c.roundRect(-23, 15, 75, 10, 4), 3);
    },
  },
};
