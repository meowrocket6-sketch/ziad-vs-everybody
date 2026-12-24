import { INK, clamp, clipped, ellipse, line, poly, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { blink, blob, dots, eye, flat, ink, neckLink, trim, type Path } from './kit.ts';

/** Big Slim. Has his own weather. */
const SKIN = '#eccaa6', SKIN_D = '#c08e68', HAIR = '#a8502a';

const vest: Path = (c) => {
  c.moveTo(-50, 5); c.lineTo(-27, -3); c.quadraticCurveTo(-24, 42, 0, 44); c.quadraticCurveTo(24, 42, 27, -3); c.lineTo(50, 5);
  c.quadraticCurveTo(42, 46, 60, 66); c.lineTo(52, 150); c.lineTo(62, 232); c.lineTo(-62, 232); c.lineTo(-52, 150); c.lineTo(-60, 66); c.quadraticCurveTo(-42, 46, -50, 5); c.closePath();
};

const collar = neckLink();

export const slim: RivalArt = {
  skin: SKIN, skinDark: SKIN_D, glove: INK.green,
  spec: { id: 'slim', eyeL: [-11, -200], eyeR: [22, -200], hat: { x: 0, y: -240, rot: 0.02, w: 78 }, mouth: [10, -92], turned: true,
    jaw: [-38, -130, -37, -96, -30, -66, -12, -48, 6, -45, 22, -48, 34, -66, 40, -110] },

  head(c, mood, t) {
    const down = mood === 'mogged', hurt = mood === 'hurt', atk = mood === 'attack';
    // the whole noodle bends
    const bend = hurt ? -44 : down ? 26 : atk ? 20 : Math.sin(t * 1.2) * 4;
    const X = (y: number) => bend * Math.pow(clamp((-y - 30) / 230, 0, 1.2), 1.7);
    const P = (p: number[]) => p.map((v, i) => (i % 2 ? v : v + X(p[i + 1])));
    const at = (y: number, f: () => void) => { c.save(); c.translate(X(y), y); c.rotate(bend * 0.0042 * clamp((-y - 30) / 200)); f(); c.restore(); };
    const skull = P([4, -45, -18, -50, -33, -76, -39, -130, -39, -190, -36, -232, -18, -254, 4, -258, 26, -252, 37, -230, 40, -190, 41, -130, 35, -76, 22, -50]);
    const head: Path = (c) => blob(c, skull);
    const nk = collar.read(c), N = nk.at; // rubber neck: starts wherever the vest is
    const neckL: Path = (c) => { c.moveTo(...N(-23, 11)); c.lineTo(...N(-22, -32)); c.quadraticCurveTo(...N(-19, -46), -17, -76); }, up: Path = (c) => { c.quadraticCurveTo(...N(19, -46), ...N(22, -32)); c.lineTo(...N(23, 11)); }, neckR: Path = (c) => { c.moveTo(18, -76); up(c); };
    const neck: Path = (c) => { neckL(c); c.lineTo(18, -76); up(c); };

    // his personal cloud
    const cloud = (x: number, y: number, s: number, f: string) => shape(c, f, (c) => { c.moveTo(x - 38 * s, y + 14 * s); c.bezierCurveTo(x - 60 * s, y + 10 * s, x - 50 * s, y - 16 * s, x - 30 * s, y - 10 * s); c.bezierCurveTo(x - 28 * s, y - 34 * s, x + 6 * s, y - 34 * s, x + 10 * s, y - 14 * s); c.bezierCurveTo(x + 30 * s, y - 26 * s, x + 46 * s, y - 8 * s, x + 38 * s, y + 2 * s); c.bezierCurveTo(x + 50 * s, y + 8 * s, x + 44 * s, y + 14 * s, x + 36 * s, y + 14 * s); c.closePath(); });
    if (!down) cloud(-52 + Math.sin(t * 0.5) * 12, hurt ? -150 : -158, 1, INK.white);

    c.save(); c.beginPath(); c.rect(-300, -500, 600, 494); c.clip(); trim(c, (c) => { head(c); neckL(c); neckR(c); }); c.restore();
    flat(c, SKIN, neck); flat(c, SKIN_D, (c) => { c.moveTo(-17, -60); c.lineTo(18, -60); c.lineTo(17, -36); c.quadraticCurveTo(-2, -26, -17, -34); c.closePath(); }); ink(c, (c) => { neckL(c); neckR(c); });
    ink(c, (c) => { const [x, y] = N(12, -18); c.moveTo(x, y - 9); c.quadraticCurveTo(x + 9, y, x, y + 7); }, 3.5, SKIN_D);
    at(-184, () => { shape(c, SKIN, (c) => ellipse(c, -41, 0, 10, 15)); });
    flat(c, SKIN, head);
    clipped(c, head, (c) => {
      flat(c, dots(c, SKIN_D, 0.4, 8), (c) => { poly(c, P([-60, -270, -20, -270, -22, -180, -22, -100, 0, -40, -60, -30])); });
      // ginger fringe poking out under the hat
      shape(c, HAIR, (c) => poly(c, P([-50, -270, 50, -270, 46, -226, 34, -236, 26, -226, 14, -237, 4, -227, -8, -238, -18, -227, -27, -214, -30, -196, -48, -190])), 3.5);
    });
    ink(c, head);

    // eyes: heavy lids, permanently looking at something lower
    at(-200, () => {
      const b = blink(t, 0.6, 4.6);
      const o = hurt ? { px: 0, py: 0, pr: 4, lid: 0 } : down ? { px: 4, py: -7, pr: 6.5, lid: 0 } : { px: 5, py: 6, pr: 6.5, lid: Math.max(atk ? 0.42 : 0.56, b), lidFill: '#d9a580', lidRot: atk ? 0.2 : 0.06 };
      const r = hurt ? 17 : 15;
      eye(c, -11, 0, r, r, o); eye(c, 22, 0, r - 1, r, { ...o, lidRot: atk ? 0.2 : -0.04 });
      ink(c, (c) => {
        if (down) { c.moveTo(-26, -20); c.lineTo(-6, -28); c.moveTo(18, -28); c.lineTo(36, -20); }
        else if (hurt) { c.moveTo(-26, -24); c.quadraticCurveTo(-12, -36, 0, -26); c.moveTo(14, -26); c.quadraticCurveTo(26, -36, 36, -24); }
        else if (atk) { c.moveTo(-26, -24); c.lineTo(-1, -14); c.moveTo(14, -14); c.lineTo(36, -22); }
        else { c.moveTo(-26, -22); c.quadraticCurveTo(-12, -28, 0, -23); c.moveTo(14, -24); c.quadraticCurveTo(26, -30, 37, -23); }
      }, 6, HAIR);
    });
    // a nose with floors
    at(-160, () => {
      shape(c, SKIN, (c) => { c.moveTo(4, -24); c.bezierCurveTo(16, -4, 28, 18, 30, 28); c.bezierCurveTo(31, 40, 16, 42, 7, 36); c.bezierCurveTo(-3, 34, -4, 26, 2, 23); });
      flat(c, INK.pink, (c) => ellipse(c, 21, 30, 5, 4, -0.5));
    });
    at(-94, () => {
      if (hurt) { shape(c, '#6d2620', (c) => ellipse(c, 8, 8, 10, 21)); flat(c, INK.pink, (c) => ellipse(c, 8, 21, 6, 5)); }
      else if (atk) { shape(c, '#6d2620', (c) => { c.moveTo(-14, 6); c.quadraticCurveTo(10, -14, 32, 2); c.quadraticCurveTo(28, 24, 8, 24); c.quadraticCurveTo(-10, 22, -14, 6); c.closePath(); }); flat(c, INK.white, (c) => { c.moveTo(-8, 3); c.quadraticCurveTo(10, -9, 27, 1); c.lineTo(24, 7); c.lineTo(-6, 8); c.closePath(); }); }
      else if (down) ink(c, (c) => { c.moveTo(-8, 12); c.quadraticCurveTo(9, -8, 27, 12); }, 5);
      else ink(c, (c) => { c.moveTo(-10, 6); c.quadraticCurveTo(4, 0, 25, 1); c.moveTo(24, -4); c.lineTo(28, 5); }, 5);
      ink(c, (c) => { c.moveTo(2, 34); c.quadraticCurveTo(8, 38, 14, 34); }, 3);
    });
    // tiny beanie, miles up
    at(-250, () => {
      if (hurt) { c.translate(12, -22); c.rotate(0.5); }
      c.rotate(0.05);
      shape(c, INK.gold, (c) => { c.moveTo(-25, 0); c.bezierCurveTo(-26, -34, 28, -34, 29, 0); c.closePath(); });
      ink(c, (c) => { c.moveTo(-9, -24); c.lineTo(-10, -8); c.moveTo(3, -26); c.lineTo(3, -8); c.moveTo(15, -23); c.lineTo(17, -8); }, 3, INK.goldDark);
      shape(c, INK.goldDark, (c) => c.roundRect(-31, -8, 66, 14, 6)); shape(c, INK.white, (c) => ellipse(c, 3, -30, 8));
    });
    if (down) { // it rains on him now
      c.save(); c.translate(X(-250) + 2, -250); c.rotate(-nk.rot);
      const rain: Path = (c) => { for (let i = 0; i < 7; i++) { const x = -54 + i * 18, y = -8 + ((t * 130 + i * 61) % 128); c.moveTo(x, y); c.lineTo(x, y + 15); } };
      ink(c, rain, 9); ink(c, rain, 4, INK.sky);
      cloud(Math.sin(t) * 3, -40, 1.5, INK.steel); c.restore();
    }
  },

  outfit: {
    torso(c) {
      collar.mark(c);
      shape(c, SKIN, torsoPath);
      ink(c, (c) => { c.moveTo(-15, 25); c.quadraticCurveTo(-6, 30, -3, 24); c.moveTo(15, 25); c.quadraticCurveTo(6, 30, 3, 24); }, 3, SKIN_D);
      flat(c, INK.green, vest);
      clipped(c, vest, (c) => {
        flat(c, INK.greenDark, (c) => { c.moveTo(-70, 0); c.lineTo(-40, 60); c.lineTo(-36, 240); c.lineTo(-80, 240); c.closePath(); });
        ink(c, vest, 17, INK.gold); // trim follows every edge
      });
      ink(c, vest);
      // team crest: up
      shape(c, INK.white, (c) => poly(c, [0, 66, 30, 102, 13, 102, 13, 168, -13, 168, -13, 102, -30, 102]));
      line(c, [-13, 184, 13, 184], 9); line(c, [-13, 184, 13, 184], 4, INK.white);
    },
    sleeve: { color: INK.green, len: 0 },
    pants: { color: INK.blueDark, shade: '#0f2260', stripe: INK.gold },
    shoe(c: Ctx) { // boats
      shape(c, INK.white, (c) => { c.moveTo(-20, -20); c.lineTo(17, -20); c.lineTo(20, -4); c.quadraticCurveTo(34, 4, 54, 6); c.quadraticCurveTo(66, 9, 62, 19); c.lineTo(-22, 19); c.closePath(); });
      flat(c, INK.green, (c) => { c.moveTo(-18, -18); c.lineTo(-4, -18); c.lineTo(-4, 14); c.lineTo(-20, 16); c.closePath(); });
      line(c, [4, -10, 16, -10], 3); line(c, [8, -2, 22, -3], 3); shape(c, INK.gold, (c) => c.roundRect(-24, 16, 90, 9, 4), 3);
    },
  },
};
