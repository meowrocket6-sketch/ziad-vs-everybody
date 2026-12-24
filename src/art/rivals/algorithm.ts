import { INK, clipped, ellipse, line, poly, shape, type Ctx } from '../../core/ink.ts';
import { torsoPath } from '../../core/rig.ts';
import type { RivalArt } from '../../core/types.ts';
import { dots, flat, heart, ink, ribbon, trim, type Path } from './kit.ts';

/** The Algorithm. It has decided. */
const CASE = '#3b3537', CASE_D = '#272224', KNIT = '#3f383b', KNIT_D = '#2a2427';
const SCREEN: Record<string, string> = { idle: INK.blueDark, attack: INK.red, hurt: INK.blue, mogged: INK.sky };

const slab: Path = (c) => c.roundRect(-62, -212, 138, 214, 20);
const side: Path = (c) => c.roundRect(-78, -206, 138, 212, 20);
const glass: Path = (c) => c.roundRect(-52, -196, 118, 178, 9);
/** cables: shoulder x, floor x, floor y, colour, plug? */
const CABLES: [number, number, number, string][] = [[-20, -58, 286, INK.steel], [16, 62, 288, INK.red], [-34, -92, 268, INK.gold], [30, 96, 270, INK.steel], [-46, -124, 278, INK.blue], [44, 128, 282, INK.gold], [-56, -152, 256, INK.red], [56, 156, 258, INK.blue]];

const thumb = (c: Ctx, x: number, y: number, s: number, up: 1 | -1) => {
  const p = (u: number, v: number): [number, number] => [x + u * s, y + v * s * up];
  c.moveTo(...p(-10, -2)); c.lineTo(...p(-4, -3)); c.lineTo(...p(1, -14)); c.quadraticCurveTo(...p(8, -14), ...p(5, -4)); c.lineTo(...p(12, -4)); c.quadraticCurveTo(...p(15, 3), ...p(10, 11)); c.lineTo(...p(-10, 11)); c.closePath();
};
/** chunky chart-line: ink casing, coloured core */
const chart = (c: Ctx, pts: number[], w: number, col: string) => { line(c, pts, w + 8); line(c, pts, w, col); };

export const algorithm: RivalArt = {
  skin: KNIT, skinDark: KNIT_D, glove: INK.steel,
  spec: { id: 'algorithm', eyeL: [-20, -134], eyeR: [36, -134], hat: { x: 4, y: -206, rot: 0, w: 146 }, mouth: [8, -58], turned: false,
    jaw: [-68, -70, -68, -30, -62, -6, -44, 2, 58, 2, 74, -8, 76, -70] },

  head(c, mood, t) {
    const atk = mood === 'attack', hurt = mood === 'hurt', down = mood === 'mogged', idle = mood === 'idle';
    if (hurt) c.translate(Math.sin(t * 50) * 2.5, 0);
    // live reactions drifting off the back
    if (!down) shape(c, atk ? INK.gold : INK.pink, (c) => { for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; heart(c, -98 - Math.sin(k * 7 + i) * 9 - i * 5, -110 - k * 110, 4 + Math.sin(k * Math.PI) * 11); } }, 3.5);
    trim(c, (c) => { slab(c); side(c); });
    shape(c, CASE_D, side); line(c, [-78, -150, -78, -118], 6, INK.steelDark); line(c, [-78, -106, -78, -86], 6, INK.steelDark);
    shape(c, CASE, slab);
    ink(c, (c) => { c.moveTo(-52, -204); c.lineTo(56, -204); }, 3, INK.steelDark);
    flat(c, SCREEN[mood], glass);
    clipped(c, glass, (c) => {
      // the feed, scrolling behind the face
      if (!down) flat(c, dots(c, INK.ink, 0.24, 10), (c) => c.rect(-52, -196, 118, 178));
      const y0 = -((t * (hurt ? 400 : atk ? 150 : 34)) % 74);
      c.globalAlpha = down ? 0.35 : 0.55; flat(c, atk ? INK.redDark : down ? INK.steelDark : INK.blue, (c) => { for (let i = 0; i < 4; i++) { const y = -196 + y0 + i * 74; c.roundRect(-46, y + 6, 106, 60, 7); } });
      c.globalAlpha = 1;

      if (idle || atk) {
        // left eye: a heart. it loves you. it loves everyone. it has quotas.
        const p = 1 + Math.max(0, Math.sin(t * 5)) * 0.08;
        shape(c, atk ? INK.white : INK.red, (c) => heart(c, -20, -132, 25 * p));
        if (atk) flat(c, INK.ink, (c) => heart(c, -16, -131, 9)); else flat(c, INK.white, (c) => ellipse(c, -30, -142, 5, 6));
        // right eye: loading spinner
        shape(c, INK.white, (c) => ellipse(c, 36, -134, 24)); 
        const a = t * (atk ? 9 : 3.4);
        ink(c, (c) => { c.arc(36, -134, 14, a, a + 4.4); }, 8.5, atk ? INK.red : INK.blue);
        flat(c, INK.ink, (c) => ellipse(c, 38, -134, 5));
        // progress-bar brows
        const br = (x: number, y: number, r: number, f: number) => { c.save(); c.translate(x, y); c.rotate(r); shape(c, INK.white, (c) => c.roundRect(-26, -6, 52, 12, 5)); flat(c, INK.gold, (c) => c.roundRect(-24, -4, 48 * f, 8, 3)); c.restore(); };
        const lo = atk ? 0.42 : 0.2, f = 0.35 + 0.6 * ((t * 0.3) % 1);
        br(-21, atk ? -163 : -170, lo, f); br(37, atk ? -163 : -170, -lo, f);
        // play-button nose, pointing at the target
        shape(c, INK.gold, (c) => poly(c, [0, -108, 21, -96, 0, -84]));
      }
      if (idle) { // the smirk is up 14% this week
        const w = Math.sin(t * 2) * 2; chart(c, [-36, -58, -18, -46 + w, 0, -54, 18, -40 - w, 42, -66], 7, INK.white);
        shape(c, INK.white, (c) => poly(c, [31, -70, 54, -80, 50, -55]), 3.5);
      } else if (atk) { // bar-chart teeth
        shape(c, INK.ink, (c) => c.roundRect(-40, -76, 94, 50, 10));
        flat(c, INK.white, (c) => { for (let i = 0; i < 6; i++) { const x = -34 + i * 14.4, h = 11 + 8 * Math.abs(Math.sin(t * 6 + i * 1.9)); c.rect(x, -72, 10, h); c.rect(x, -30, 10, -(24 - h)); } });
      } else if (hurt) {
        for (const x of [-20, 36]) { chart(c, [x - 16, -152, x + 16, -120], 8, INK.white); chart(c, [x + 16, -152, x - 16, -120], 8, INK.white); }
        chart(c, [-60, -66, -30, -66, -18, -90, 0, -40, 14, -78, 26, -64, 74, -64], 7, INK.white);
        // torn scanlines
        const g = (Math.floor(t * 14) * 37) % 60;
        flat(c, INK.pink, (c) => { c.rect(-52, -190 + g, 74, 9); c.rect(6, -46 + g * 0.3, 66, 6); }); flat(c, INK.gold, (c) => { c.rect(-10, -181 + g, 76, 6); c.rect(-52, -38 + g * 0.2, 54, 7); });
      } else {
        // broken heart, stalled spinner, engagement in free fall
        c.save(); c.translate(-20, -138); c.rotate(-0.12); shape(c, INK.red, (c) => heart(c, 0, 0, 25)); line(c, [3, -13, -7, -4, 7, 5, -1, 24], 9); line(c, [3, -13, -7, -4, 7, 5, -1, 24], 4, INK.sky); c.restore();
        shape(c, INK.white, (c) => ellipse(c, 36, -138, 23)); ink(c, (c) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; c.moveTo(36 + Math.cos(a) * 8, -138 + Math.sin(a) * 8); c.lineTo(36 + Math.cos(a) * 15, -138 + Math.sin(a) * 15); } }, 5.5, INK.steelDark);
        line(c, [-46, -164, -8, -180], 9); line(c, [22, -180, 60, -164], 9);
        shape(c, INK.gold, (c) => poly(c, [2, -114, 19, -104, 2, -94]), 3.5);
        chart(c, [-34, -58, -20, -76, 0, -82, 20, -76, 38, -56], 8, INK.white); shape(c, INK.white, (c) => poly(c, [26, -56, 47, -66, 48, -40]), 3.5);
        const k = (t * 30) % 60; shape(c, INK.blue, (c) => { c.rect(-44, -108 + k, 11, 11); c.rect(-44, -124 + k, 11, 11); }, 3); // pixel tears
        const g = (Math.floor(t * 6) * 41) % 150; c.globalAlpha = 0.75; flat(c, INK.white, (c) => c.rect(-52, -190 + g, 118, 5)); c.globalAlpha = 1;
      }
      // glass glare
      c.globalAlpha = 0.16; flat(c, INK.white, (c) => poly(c, [30, -200, 66, -200, 66, -150, -8, -18, -44, -18])); c.globalAlpha = 1;
    });
    ink(c, glass);
    shape(c, INK.ink, (c) => c.roundRect(-14, -200, 42, 12, 6), 0); // notch
    line(c, [-10, -8, 24, -8], 4, INK.steelDark);
    if (hurt || down) { // cracked
      const cr: Path = (c) => { c.moveTo(76, -172); c.lineTo(58, -162); c.lineTo(62, -146); c.moveTo(58, -162); c.lineTo(38, -176); c.lineTo(30, -196); c.moveTo(38, -176); c.lineTo(18, -170); if (down) { c.moveTo(62, -146); c.lineTo(54, -112); c.lineTo(62, -84); c.moveTo(54, -112); c.lineTo(34, -98); c.moveTo(-62, -58); c.lineTo(-44, -50); c.lineTo(-38, -30); c.lineTo(-46, -14); c.moveTo(-38, -30); c.lineTo(-14, -34); } };
      ink(c, cr, 5.5); ink(c, cr, 2, INK.white);
      if (down) shape(c, CASE_D, (c) => poly(c, [78, -190, 60, -186, 54, -174, 62, -164, 78, -160]));
    }
    // notifications: you have some
    const n = down ? 1 : atk ? 3 : 1, pop = 1 + Math.max(0, Math.sin(t * 6)) * 0.14;
    for (let i = 0; i < n; i++) { const x = [74, 88, 54][i], y = [-206, -168, -226][i], r = [19, 13, 11][i] * (down ? 0.9 : pop); shape(c, down ? INK.steel : atk ? INK.gold : INK.red, (c) => ellipse(c, x, y, r)); flat(c, down ? INK.steelDark : atk ? INK.ink : INK.white, (c) => { c.roundRect(x - r * 0.16, y - r * 0.6, r * 0.32, r * 0.72, 2); ellipse(c, x, y + r * 0.44, r * 0.2); }); }
  },

  outfit: {
    back(c, t) { // a cape, if you squint; a fire hazard, if you don't
      CABLES.forEach(([x0, x1, y1, col], i) => {
        const s = Math.sin(t * 1.3 + i * 0.9) * 8, x = x1 + s;
        ribbon(c, (c) => { c.moveTo(x0, 8); c.bezierCurveTo(x0 * 1.9, 60, x1 * 1.25 - s, 150, x, y1 - 24); }, 9, col, 4);
        shape(c, i % 3 ? INK.ink : INK.white, (c) => { c.roundRect(x - 9, y1 - 28, 18, 20, 4); c.rect(x - 4.5, y1 - 8, 9, 9); }, 3.5);
      });
    },
    torso(c, t) {
      shape(c, KNIT, torsoPath);
      clipped(c, torsoPath, (c) => {
        flat(c, dots(c, INK.ink, 0.5, 9), (c) => { c.moveTo(-80, -10); c.lineTo(-26, -10); c.lineTo(-32, 190); c.lineTo(-80, 190); c.closePath(); });
        ink(c, (c) => { for (let x = -40; x <= 40; x += 10) { c.moveTo(x, 164); c.lineTo(x, 178); } }, 3);
      });
      line(c, [-48, 162, 48, 162], 3.5); ink(c, torsoPath);
      ink(c, (c) => { c.moveTo(-52, 46); c.quadraticCurveTo(-46, 90, -44, 140); c.moveTo(52, 46); c.quadraticCurveTo(46, 90, 44, 140); }, 3);
      // one tasteful follower-count medal: a thumb
      const p = 1 + Math.sin(t * 2.6) * 0.03;
      shape(c, INK.gold, (c) => ellipse(c, 0, 82, 27 * p)); ink(c, (c) => ellipse(c, 0, 82, 20 * p), 2.5, INK.goldDark); shape(c, INK.white, (c) => thumb(c, -1, 83, 1.05, 1), 3.5);
    },
    front(c) { // turtleneck, pulled right up to the charging port
      shape(c, KNIT, (c) => c.roundRect(-42, -10, 84, 30, 10)); ink(c, (c) => { for (let x = -28; x <= 28; x += 14) { c.moveTo(x, -4); c.lineTo(x, 14); } }, 3, KNIT_D);
    },
    sleeve: { color: KNIT, cuff: KNIT_D, len: 0.9, tough: true },
    pants: { color: '#4a4347', shade: '#332d30' },
    shoe(c: Ctx) {
      shape(c, INK.white, (c) => { c.moveTo(-19, -9); c.lineTo(16, -9); c.quadraticCurveTo(24, 5, 42, 8); c.quadraticCurveTo(51, 11, 49, 19); c.lineTo(-20, 19); c.closePath(); });
      line(c, [2, 4, 16, 1], 3.5, INK.steelDark); shape(c, INK.steel, (c) => c.roundRect(-23, 15, 75, 10, 4), 3);
    },
  },
};
