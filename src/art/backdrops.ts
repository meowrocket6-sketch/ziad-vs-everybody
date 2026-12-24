/**
 * Cut-paper backdrops. World space: feet at y = 0, centre stage x = 0.
 * far  = sky / walls (parallax), always painted across the whole bleed area.
 * near = floor and set dressing. live = a few cheap moving bits.
 * The middle (x ±500, y -700..0) is kept quiet for the figures.
 */
import { INK, shape, line, poly, ellipse, rrect, burst, clipped, halftone, lerp, type Ctx } from '../core/ink.ts';
import type { BackdropArt } from '../core/types.ts';

/* ───────────── helpers ───────────── */
const X0 = -1800, W = 3600, Y0 = -2000, Y1 = 900; // bleed, well past the camera range
const TAU = Math.PI * 2;

const mix = (a: string, b: string, t: number) => {
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasPattern) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const fill = (c: Ctx, color: string | CanvasPattern, pts: number[]) => { c.beginPath(); poly(c, pts); c.fillStyle = color; c.fill(); };
const cut = (c: Ctx, color: string, pts: number[], lw = 4, stroke: string = INK.ink) => shape(c, color, (k) => poly(k, pts), lw, stroke);
const disc = (c: Ctx, x: number, y: number, r: number, color: string | CanvasPattern, lw = 0, stroke: string = INK.ink) => shape(c, color, (k) => ellipse(k, x, y, r), lw, stroke);
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, color: string | CanvasPattern, lw = 0, stroke: string = INK.ink) => shape(c, color, (k) => ellipse(k, x, y, rx, ry), lw, stroke);
/** flat colour bands, top edge of each given */
const bands = (c: Ctx, list: [number, string][]) => { for (const [y, col] of list) box(c, X0, y, W, Y1 - y, col); };
/** dot screen over a rectangle */
const screen = (c: Ctx, x: number, y: number, w: number, h: number, color: string, d = 0.2, cell = 14) => box(c, x, y, w, h, halftone(c, color, d, cell));

/** dot screen that thins out in steps from y0 towards y1 */
const fade = (c: Ctx, y0: number, y1: number, color: string, d = 0.25, cell = 14) => {
  const n = 5, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) screen(c, X0, Math.min(y0 + i * h, y0 + (i + 1) * h), W, Math.abs(h), color, d * (1 - i / n), cell);
};

/** flat-bottomed scalloped cloud */
function cloud(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.beginPath();
  c.moveTo(x - w / 2, y);
  c.quadraticCurveTo(x - w * 0.52, y - h * 0.55, x - w * 0.25, y - h * 0.45);
  c.quadraticCurveTo(x - w * 0.18, y - h * 1.15, x + w * 0.08, y - h * 0.8);
  c.quadraticCurveTo(x + w * 0.3, y - h, x + w * 0.3, y - h * 0.45);
  c.quadraticCurveTo(x + w * 0.52, y - h * 0.5, x + w / 2, y);
  c.closePath();
  c.fillStyle = color; c.fill();
}

/** a full-width bank of bumps whose crest sits around y */
function bank(c: Ctx, y: number, color: string, seed: number, r: number, edge?: string) {
  const R = rng(seed);
  c.beginPath(); c.moveTo(X0, Y1); c.lineTo(X0, y);
  for (let x = X0; x < -X0;) {
    const w = r * (1 + R()), ny = y + (R() - 0.5) * r * 0.6;
    c.quadraticCurveTo(x + w / 2, ny - w * 0.6, x + w, ny);
    x += w;
  }
  c.lineTo(-X0 + r * 2, Y1); c.closePath();
  c.fillStyle = color; c.fill();
  if (edge) { c.lineWidth = 3; c.strokeStyle = edge; c.stroke(); }
}

/** floor lines running to a vanishing point, from the horizon downwards */
function rays(c: Ctx, hy: number, vy: number, step: number, color: string, lw: number) {
  c.beginPath();
  const k = (hy - vy) / (Y1 - vy);
  for (let x = -5200; x <= 5200; x += step) { c.moveTo(x * k, hy); c.lineTo(x, Y1); }
  c.strokeStyle = color; c.lineWidth = lw; c.stroke();
}


/* ═════════════ studio ═════════════ */
const PAPER = mix(INK.pink, INK.paper, 0.42);
const studio: BackdropArt = {
  skyTop: mix(INK.steelDark, INK.ink, 0.35), ground: mix(INK.goldDark, INK.ink, 0.5),
  far(c) {
    const wall = mix(INK.steelDark, INK.paperDark, 0.22);
    bands(c, [[Y0, mix(INK.steelDark, INK.ink, 0.35)], [-1420, mix(wall, INK.ink, 0.14)], [-1180, wall]]);
    // painted brickwork, very quiet
    const R = rng(3);
    for (let row = 0, y = -1180; y < 0; y += 62, row++) {
      for (let x = X0 + (row % 2) * 70; x < -X0; x += 140) if (R() < 0.22) box(c, x + 4, y + 4, 132, 54, mix(wall, INK.ink, 0.07));
      box(c, X0, y, W, 3, mix(wall, INK.paper, 0.12));
    }
    // a high window at each side
    for (const s of [-1, 1]) {
      const x = s * 1110;
      cut(c, mix(INK.sky, INK.paper, 0.45), [x - 150, -1060, x + 150, -1060, x + 150, -640, x - 150, -640], 6, mix(wall, INK.ink, 0.5));
      for (const dx of [-50, 50]) line(c, [x + dx, -1060, x + dx, -640], 6, mix(wall, INK.ink, 0.5));
      line(c, [x - 150, -850, x + 150, -850], 6, mix(wall, INK.ink, 0.5));
    }
    fade(c, -1500, -850, INK.ink, 0.13, 18);
  },
  near(c) {
    const wood = mix(INK.goldDark, INK.paperDark, 0.45);
    box(c, X0, -110, W, Y1 + 110, wood);
    rays(c, -110, -520, 190, mix(wood, INK.ink, 0.28), 3);
    line(c, [X0, -110, -X0, -110], 5);
    fade(c, 480, 180, mix(wood, INK.ink, 0.4), 0.3);
    // crossbar stands
    const pole = (x: number) => {
      for (const dx of [-95, 95]) line(c, [x, -130, x + dx, 30], 12);
      line(c, [x, -130, x, 4], 12);
      box(c, x - 9, -1150, 18, 1030, INK.ink); box(c, x - 4, -1146, 5, 1010, INK.steel);
    };
    pole(-650); pole(650);
    // seamless paper: hangs from the roll, sweeps out over the floor
    const sweep = (k: Ctx) => {
      k.moveTo(-590, -1110); k.lineTo(590, -1110); k.lineTo(590, -190);
      k.bezierCurveTo(590, -70, 640, -20, 760, 150);
      k.quadraticCurveTo(0, 190, -760, 150);
      k.bezierCurveTo(-640, -20, -590, -70, -590, -190); k.closePath();
    };
    shape(c, PAPER, sweep, 5);
    clipped(c, sweep, (k) => {
      const shade = mix(PAPER, INK.redDark, 0.16);
      fill(k, shade, [-600, -1110, -505, -1110, -505, -190, -650, 170, -790, 170, -600, -120]);
      fill(k, mix(PAPER, INK.white, 0.3), [590, -1110, 530, -1110, 530, -190, 660, 180, 780, 170, 600, -120]);
      // softbox spill behind the figure
      oval(k, 0, -520, 430, 470, mix(PAPER, INK.white, 0.22));
      oval(k, 0, -520, 300, 340, mix(PAPER, INK.white, 0.4));
      screen(k, -800, -1110, 1600, 250, mix(PAPER, INK.redDark, 0.35), 0.18);
      screen(k, -800, -150, 1600, 60, mix(PAPER, INK.redDark, 0.3), 0.2, 11);
    });
    // roll + bar
    shape(c, mix(PAPER, INK.redDark, 0.12), (k) => rrect(k, -625, -1162, 1250, 66, 30), 5);
    line(c, [-590, -1140, 590, -1140], 6, mix(PAPER, INK.white, 0.5));
    for (const x of [-625, 625]) { oval(c, x, -1129, 14, 33, INK.paperDark, 5); disc(c, x + Math.sign(x) * 22, -1129, 14, INK.steelDark, 4); }

    const tripod = (x: number, y: number, top: number, spread: number) => {
      line(c, [x - spread, y, x, top, x + spread, y], 11);
      line(c, [x, top, x + spread * 0.25, y + 26], 11);
    };
    // softboxes
    for (const s of [-1, 1]) {
      const x = s * 930;
      line(c, [x, -560, x, -60], 14); tripod(x, 70, -120, 110);
      const face = [x - s * 150, -900, x - s * 20, -840, x - s * 20, -520, x - s * 150, -470];
      cut(c, mix(INK.ink, INK.steelDark, 0.3), [x - s * 20, -840, x + s * 120, -740, x + s * 120, -620, x - s * 20, -520], 5);
      cut(c, INK.white, face, 9);
      cut(c, mix(INK.gold, INK.white, 0.72), [x - s * 130, -860, x - s * 42, -818, x - s * 42, -545, x - s * 130, -510], 0);
    }
    // umbrella, left edge
    line(c, [-1180, -10, -1140, -1010], 11); tripod(-1180, 120, -40, 100);
    const um = (k: Ctx) => { k.moveTo(-1330, -960); k.quadraticCurveTo(-1150, -1330, -930, -990); for (let i = 1; i <= 4; i++) k.quadraticCurveTo(-930 - i * 100 + 50, -990 + i * 7.5 - 55, -930 - i * 100, -990 + i * 7.5); k.closePath(); };
    shape(c, INK.paper, um, 6);
    for (const x of [-1230, -1130, -1030]) line(c, [-1137, -1142, x, -990], 3, INK.steelDark);
    // stool
    for (const [a, b] of [[-480, -505], [-380, -355]]) line(c, [a, -175, b, 55], 15);
    line(c, [-430, -175, -430, 30], 13); line(c, [-494, -45, -366, -45], 9);
    oval(c, -430, -180, 82, 24, INK.goldDark, 5); oval(c, -430, -190, 82, 22, INK.gold, 5);
    // camera on tripod
    tripod(790, 120, -250, 130);
    line(c, [790, -250, 790, -310], 16);
    shape(c, INK.ink, (k) => rrect(k, 730, -430, 170, 120, 16), 5);
    shape(c, INK.ink, (k) => rrect(k, 775, -462, 70, 38, 8), 4);
    cut(c, INK.steelDark, [732, -405, 660, -425, 660, -315, 732, -335], 5);
    oval(c, 660, -370, 18, 55, INK.blueDark, 6); oval(c, 655, -388, 6, 14, INK.sky);
    box(c, 730, -385, 170, 14, INK.red); disc(c, 868, -408, 11, INK.steel, 3);
    // cable
    c.beginPath(); c.moveTo(800, -180); c.bezierCurveTo(900, 60, 620, 230, 1000, 260); c.bezierCurveTo(1200, 280, 1250, 180, 1800, 250); c.strokeStyle = INK.ink; c.lineWidth = 7; c.stroke();
  },
  live(c, t) {
    const on = (t % 3.4) < 0.09;
    disc(c, 885, -445, 9, on ? INK.white : INK.redDark, 3);
    if (on) { c.beginPath(); burst(c, 660, -370, 70, 18, 8); c.fillStyle = INK.white; c.fill(); }
  },
};

/* ═════════════ palms: golden hour ═════════════ */
const HZ = -170;
const DUSK = mix(INK.redDark, INK.ink, 0.62);
function palm(c: Ctx, x: number, y: number, s: number, lean: number, color: string, seed: number) {
  const R = rng(seed), h = 930 * s * (0.94 + R() * 0.12), tx = x + lean * s, ty = y - h;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - 30 * s, y);
  c.quadraticCurveTo(x - 4 * s, y - h * 0.5, tx - 14 * s, ty);
  c.lineTo(tx + 14 * s, ty);
  c.quadraticCurveTo(x + 22 * s, y - h * 0.5, x + 30 * s, y);
  c.fill();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 1.12 + (i / 8) * Math.PI * 1.24 + (R() - 0.5) * 0.18;
    const L = (230 + R() * 60) * s, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.62 + L * 0.34;
    const mx = tx + Math.cos(a) * L * 0.6, my = ty + Math.sin(a) * L * 0.75 - 45 * s;
    c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo(mx, my - 26 * s, ex, ey);
    // ragged underside
    for (let j = 4; j >= 1; j--) {
      const u = j / 5, v = 1 - u;
      const px = v * v * tx + 2 * u * v * mx + u * u * ex, py = v * v * ty + 2 * u * v * my + u * u * ey;
      c.lineTo(px + 9 * s, py + 52 * s * (1 - u * 0.5));
      c.lineTo(px - Math.cos(a) * 18 * s, py + 8 * s);
    }
    c.closePath(); c.fill();
  }
  disc(c, tx, ty + 8 * s, 30 * s, color);
}

const palms: BackdropArt = {
  skyTop: mix(INK.redDark, INK.blueDark, 0.42), ground: mix(INK.goldDark, INK.redDark, 0.4),
  far(c) {
    const top = mix(INK.redDark, INK.blueDark, 0.42);
    bands(c, [
      [Y0, top], [-1330, mix(INK.redDark, INK.blueDark, 0.18)], [-1090, mix(INK.redDark, INK.pink, 0.15)],
      [-880, mix(INK.red, INK.pink, 0.35)], [-690, mix(INK.red, INK.gold, 0.45)], [-520, mix(INK.gold, INK.red, 0.18)],
      [-370, mix(INK.gold, INK.paper, 0.18)], [-270, mix(INK.gold, INK.paper, 0.45)],
    ]);
    screen(c, X0, -1330, W, 80, top, 0.3, 18);
    screen(c, X0, -880, W, 70, mix(INK.redDark, INK.pink, 0.15), 0.3, 18);
    screen(c, X0, -520, W, 60, mix(INK.red, INK.gold, 0.45), 0.3, 16);
    // sun, sliced
    const sunC = mix(INK.gold, INK.white, 0.55);
    disc(c, 0, HZ - 90, 340, mix(INK.gold, INK.paper, 0.2));
    disc(c, 0, HZ - 90, 275, sunC);
    for (let i = 0; i < 5; i++) box(c, -360, HZ - 250 + i * 38, 720, 5 + i * 3, i > 2 ? mix(INK.gold, INK.paper, 0.45) : mix(INK.gold, INK.paper, 0.18));
    for (const [x, y, w] of [[-820, -760, 420], [700, -930, 520], [930, -560, 330], [-540, -1120, 300]]) {
      shape(c, mix(INK.pink, INK.gold, 0.35), (k) => rrect(k, x - w / 2, y, w, 26, 13), 0);
      shape(c, mix(INK.pink, INK.gold, 0.35), (k) => rrect(k, x - w * 0.2, y - 22, w * 0.55, 24, 12), 0);
    }
    bank(c, HZ - 55, mix(INK.redDark, INK.gold, 0.42), 11, 150);
    bank(c, HZ - 8, mix(INK.redDark, INK.gold, 0.22), 12, 80);
  },
  near(c) {
    const paving = mix(INK.gold, INK.redDark, 0.3);
    box(c, X0, HZ, W, Y1 - HZ, paving);
    // world ground point → screen: scale s, y = HZ + 170s
    const gy = (s: number) => HZ - HZ * s;
    const strip = (x1: number, x2: number, s0: number, s1: number, color: string, lw = 0) =>
      cut(c, color, [x1 * s0, gy(s0), x2 * s0, gy(s0), x2 * s1, gy(s1), x1 * s1, gy(s1)], lw);
    // lawns
    for (const d of [-1, 1]) strip(d * 570, d * 4000, 0.02, 6, mix(INK.green, INK.gold, 0.28));
    // channel, stone rim then water
    const END = 0.86;
    strip(-400, 400, 0.02, END, mix(INK.paper, INK.gold, 0.3), 4);
    strip(-330, 330, 0.02, END - 0.05, mix(INK.blue, INK.sky, 0.45), 3);
    strip(-190, 190, 0.02, END - 0.05, mix(INK.sky, INK.gold, 0.5));
    strip(-90, 90, 0.02, END - 0.05, mix(INK.gold, INK.paper, 0.5));
    for (let s = 0.08; s < END; s *= 1.28) {
      line(c, [-400 * s, gy(s), -330 * s, gy(s)], 3 * s + 1, DUSK); line(c, [330 * s, gy(s), 400 * s, gy(s)], 3 * s + 1, DUSK);
    }
    // foreground tiles
    line(c, [X0, HZ, -X0, HZ], 3, DUSK);
    const grout = mix(paving, DUSK, 0.3);
    for (let s = END; s < 5; s *= 1.3) line(c, [-570 * s, gy(s), 570 * s, gy(s)], 3, grout);
    for (let x = -570; x <= 570; x += 190) line(c, [x * END, gy(END), x * 5, gy(5)], 3, grout);
    // hedges
    const hedge = mix(INK.greenDark, DUSK, 0.25);
    for (const d of [-1, 1]) {
      const a = 0.06, b = 4;
      cut(c, hedge, [d * 500 * a, gy(a), d * 500 * a, gy(a) - 85 * a, d * 500 * b, gy(b) - 85 * b, d * 500 * b, gy(b)], 3);
      cut(c, mix(INK.green, INK.gold, 0.15), [d * 500 * a, gy(a) - 85 * a, d * 570 * a, gy(a) - 85 * a, d * 570 * b, gy(b) - 85 * b, d * 500 * b, gy(b) - 85 * b], 3);
    }
    // the avenue, back to front
    [0.13, 0.19, 0.28, 0.41, 0.6, 0.88, 1.32].forEach((s, i) => {
      const col = mix(DUSK, mix(INK.red, INK.gold, 0.5), Math.max(0, 0.42 - s * 0.45));
      for (const d of [-1, 1]) palm(c, d * 790 * s, gy(s), s, d * 55, col, i * 7 + d + 20);
    });
  },
  live(c, t) {
    c.fillStyle = INK.white;
    for (let i = 0; i < 9; i++) {
      const s = 0.14 + ((i * 0.37) % 1) * 0.6, w = Math.max(0, Math.sin(t * 2 + i * 2.1)) * 110 * s;
      c.fillRect(Math.sin(i * 7.3) * 230 * s - w / 2, HZ - HZ * s, w, 2 + 5 * s);
    }
    c.strokeStyle = DUSK; c.lineWidth = 5; c.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = ((t * 26 + i * 70) % 3000) - 1500, y = -940 - i * 34 + (i % 2) * 50, f = Math.sin(t * 5 + i) * 10;
      c.moveTo(x - 24, y - f); c.quadraticCurveTo(x - 10, y - 8, x, y); c.quadraticCurveTo(x + 10, y - 8, x + 24, y - f);
    }
    c.stroke();
  },
};

/* ═════════════ rooftop, 2 a.m. ═════════════ */
const NIGHT = mix(INK.blueDark, INK.ink, 0.3);
const BULBS: [number, number][] = [];
const WIRES: number[][] = [[-1060, -930, 40, -600, 1120, -940]];
for (const [x0, y0, cx, cy, x1, y1] of WIRES) for (let i = 1; i < 22; i++) {
  const u = i / 22, v = 1 - u;
  BULBS.push([v * v * x0 + 2 * u * v * cx + u * u * x1, v * v * y0 + 2 * u * v * cy + u * u * y1 + 20]);
}

function skyline(c: Ctx, seed: number, base: number, hMin: number, hMax: number, color: string, lit: string, odds: number) {
  const R = rng(seed);
  for (let x = -1800; x < 1800;) {
    const w = 130 + R() * 150, calm = Math.abs(x + w / 2) < 520 ? 0.62 : 1, h = (hMin + R() * (hMax - hMin)) * calm, y = base - h;
    box(c, x, y, w, Y1 - y, color);
    const kind = R();
    if (kind < 0.25) box(c, x + w * 0.2, y - 36, w * 0.6, 40, color);
    else if (kind < 0.4) box(c, x + w * 0.5, y - 90, 7, 92, color);
    else if (kind < 0.5) fill(c, color, [x, y + 1, x + w / 2, y - 60, x + w, y + 1]);
    const dim = mix(color, INK.paper, 0.09);
    for (let wy = y + 26; wy < base - 20; wy += 46) for (let wx = x + 20; wx < x + w - 30; wx += 40) {
      const r = R();
      if (r < odds) box(c, wx, wy, 18, 24, lit); else if (r < odds + 0.3) box(c, wx, wy, 18, 24, dim);
    }
    x += w + 8;
  }
}

const rooftop: BackdropArt = {
  skyTop: NIGHT, ground: mix(INK.blueDark, INK.ink, 0.55),
  far(c) {
    bands(c, [[Y0, NIGHT], [-1150, mix(INK.blueDark, INK.ink, 0.12)], [-820, INK.blueDark], [-560, mix(INK.blueDark, INK.blue, 0.4)]]);
    screen(c, X0, -820, W, 80, INK.blueDark, 0.3, 18);
    const R = rng(21);
    for (let i = 0; i < 130; i++) disc(c, -1500 + R() * 3000, -1600 + R() * 1000, 2 + R() * 3, mix(INK.paper, NIGHT, R() * 0.4));
    // the moon
    const M = mix(INK.paper, INK.gold, 0.18);
    disc(c, 600, -930, 285, mix(INK.blueDark, INK.paper, 0.08));
    disc(c, 600, -930, 215, M);
    clipped(c, (k) => ellipse(k, 600, -930, 215), (k) => {
      disc(k, 690, -990, 240, halftone(k, mix(M, INK.goldDark, 0.4), 0.3, 16));
      disc(k, 540, -940, 215, M);
      for (const [x, y, r] of [[520, -1010, 42], [640, -860, 58], [480, -870, 24], [690, -1000, 30], [590, -940, 16]]) disc(k, x, y, r, mix(M, INK.goldDark, 0.2));
    });
    skyline(c, 5, -200, 260, 620, mix(INK.blueDark, INK.blue, 0.12), mix(INK.paper, INK.blue, 0.35), 0.14);
    skyline(c, 9, -80, 130, 430, mix(INK.blueDark, INK.ink, 0.42), mix(INK.gold, INK.blueDark, 0.22), 0.16);
  },
  near(c) {
    const deck = mix(INK.blueDark, INK.steelDark, 0.45), brick = mix(INK.redDark, INK.blueDark, 0.55);
    box(c, X0, -110, W, Y1 + 110, deck);
    rays(c, -110, -620, 330, mix(deck, INK.ink, 0.28), 4);
    for (const y of [-40, 70, 230, 450]) box(c, X0, y, W, 4, mix(deck, INK.ink, 0.28));
    fade(c, 480, 150, INK.ink, 0.16);
    // parapet
    box(c, X0, -215, W, 110, brick);
    for (let r = 0; r < 4; r++) for (let x = X0 + (r % 2) * 45; x < -X0; x += 90) box(c, x, -212 + r * 27, 84, 22, mix(brick, INK.ink, ((x * 7 + r * 13) % 5 + 5) % 5 * 0.035));
    line(c, [X0, -108, -X0, -108], 5);
    shape(c, mix(INK.steel, INK.blueDark, 0.45), (k) => rrect(k, X0, -242, W, 32, 4), 4);
    // water tower
    const wood = mix(INK.goldDark, INK.blueDark, 0.55), dark = mix(INK.ink, INK.blueDark, 0.2);
    for (const x of [-990, -760]) line(c, [x, -640, x + (x < -880 ? -35 : 35), -20], 22, dark);
    line(c, [-1000, -520, -738, -250], 9, dark); line(c, [-1010, -250, -750, -520], 9, dark); line(c, [-875, -640, -875, -40], 14, dark);
    cut(c, wood, [-1055, -990, -695, -990, -680, -630, -1070, -630], 5);
    for (let x = -1020; x < -700; x += 52) line(c, [x, -985, x - (x + 875) * -0.04, -635], 3, mix(wood, INK.ink, 0.45));
    fill(c, mix(wood, INK.ink, 0.3), [-800, -990, -695, -990, -680, -630, -790, -630]);
    for (const y of [-930, -810, -690]) line(c, [-1062, y, -688, y], 8, dark);
    cut(c, mix(wood, INK.ink, 0.45), [-1085, -990, -875, -1140, -665, -990], 5);
    disc(c, -875, -1142, 14, dark);
    // vents, AC, stair hut
    const metal = mix(INK.steelDark, INK.blueDark, 0.3);
    cut(c, mix(brick, INK.ink, 0.15), [890, -590, 1500, -640, 1500, -20, 890, -20], 5);
    cut(c, dark, [870, -590, 1500, -642, 1500, -674, 870, -620], 4);
    cut(c, mix(metal, INK.ink, 0.25), [950, -390, 1090, -396, 1090, -20, 950, -20], 5); disc(c, 1066, -200, 9, INK.gold, 3);
    shape(c, mix(INK.gold, INK.paper, 0.4), (k) => rrect(k, 990, -465, 62, 36, 6), 4);
    const ac = (x: number, y: number, w: number, h: number) => {
      shape(c, metal, (k) => rrect(k, x, y - h, w, h, 8), 5);
      box(c, x + 4, y - h + 4, w - 8, 14, mix(metal, INK.paper, 0.25));
      disc(c, x + w * 0.34, y - h * 0.46, h * 0.32, dark, 4);
      line(c, [x + w * 0.34 - h * 0.26, y - h * 0.46, x + w * 0.34 + h * 0.26, y - h * 0.46], 4, metal);
      for (let i = 0; i < 4; i++) line(c, [x + w * 0.64, y - h * 0.7 + i * 18, x + w - 16, y - h * 0.7 + i * 18], 5, dark);
    };
    ac(690, 0, 210, 140); ac(-700, -40, 150, 100);
    for (const [x, h] of [[570, 150], [630, 105]]) {
      shape(c, metal, (k) => rrect(k, x, -80 - h, 30, h, 5), 4);
      cut(c, metal, [x - 14, -78 - h, x + 15, -110 - h, x + 44, -78 - h], 4);
    }
    // string lights
    for (const x of [-1060, 1120]) line(c, [x, x < 0 ? -935 : -945, x, -20], 12, dark);
    line(c, [1120, -945, 1120, -1010], 6, dark);
    c.beginPath();
    for (const [x0, y0, cx, cy, x1, y1] of WIRES) { c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); }
    c.strokeStyle = INK.ink; c.lineWidth = 6; c.stroke();
    for (const [x, y] of BULBS) { box(c, x - 6, y - 24, 12, 16, INK.ink); oval(c, x, y, 12, 16, mix(INK.gold, INK.paper, 0.3), 3); }
  },
  live(c, t) {
    c.fillStyle = INK.white;
    c.beginPath();
    for (let i = 0; i < BULBS.length; i++) if (Math.sin(t * 2.4 + i * 1.9) > 0.45) { const [x, y] = BULBS[i]; c.moveTo(x + 8, y); c.arc(x, y, 8, 0, TAU); }
    c.fill();
    c.beginPath();
    for (let i = 0; i < 4; i++) { const r = 4 + 12 * Math.max(0, Math.sin(t * 1.6 + i * 2.3)); burst(c, -780 + i * 390 + (i % 3) * 40, -1330 + ((i * 137) % 260), r, r * 0.22, 4); }
    c.fill();
    disc(c, 1120, -1016, 11, Math.sin(t * 3) > 0 ? INK.red : INK.redDark);
  },
};

/* ═════════════ somebody's yacht ═════════════ */
const SEA_Y = -330;
const yacht: BackdropArt = {
  skyTop: mix(INK.blue, INK.sky, 0.55), ground: mix(INK.goldDark, INK.paper, 0.35),
  far(c) {
    bands(c, [[Y0, mix(INK.blue, INK.sky, 0.55)], [-1200, mix(INK.blue, INK.sky, 0.75)], [-900, INK.sky], [-620, mix(INK.sky, INK.paper, 0.4)], [-450, mix(INK.sky, INK.paper, 0.68)]]);
    screen(c, X0, -900, W, 70, mix(INK.blue, INK.sky, 0.75), 0.3, 18);
    for (const [x, y, w, h] of [[-850, -860, 520, 180], [640, -1040, 420, 150], [1150, -640, 380, 120], [-240, -1270, 300, 100], [-1280, -560, 340, 100]]) cloud(c, x, y, w, h, INK.white);
    // sea
    bands(c, [[SEA_Y, mix(INK.blue, INK.sky, 0.42)], [-260, mix(INK.blue, INK.sky, 0.2)], [-170, INK.blue]]);
    // islands
    const isle = (x: number, w: number, h: number) => {
      const land = mix(INK.green, INK.sky, 0.38);
      c.beginPath(); c.moveTo(x - w / 2, SEA_Y + 4);
      c.bezierCurveTo(x - w * 0.3, SEA_Y - h * 0.5, x - w * 0.15, SEA_Y - h * 1.3, x + w * 0.08, SEA_Y - h * 0.8);
      c.bezierCurveTo(x + w * 0.2, SEA_Y - h, x + w * 0.35, SEA_Y - h * 0.3, x + w / 2, SEA_Y + 4);
      c.closePath(); c.fillStyle = land; c.fill();
      box(c, x - w * 0.56, SEA_Y - 2, w * 1.12, 12, mix(INK.paper, INK.gold, 0.25));
    };
    isle(-820, 560, 170); isle(-440, 230, 70); isle(780, 420, 120); isle(1300, 500, 200);
    const R = rng(31);
    for (let i = 0; i < 90; i++) { const y = -300 + R() * 190, w = 20 + R() * 60; box(c, -1600 + R() * 3200, y, w, 4, mix(INK.sky, INK.white, R())); }
  },
  near(c) {
    const teak = mix(INK.goldDark, INK.paper, 0.35), seam = mix(teak, INK.ink, 0.3), hull = INK.white, shade = mix(INK.white, INK.steel, 0.5);
    box(c, X0, -120, W, Y1 + 120, teak);
    rays(c, -120, -560, 105, seam, 3);
    fade(c, 480, 180, seam, 0.3);
    box(c, X0, -135, W, 30, hull); line(c, [X0, -105, -X0, -105], 5); line(c, [X0, -135, -X0, -135], 3);
    // rail
    for (let x = -1560; x <= 1560; x += 195) { box(c, x - 6, -285, 12, 155, mix(INK.steelDark, INK.ink, 0.2)); box(c, x - 3, -285, 4, 150, INK.white); }
    for (const y of [-235, -185]) line(c, [X0, y, -X0, y], 5, INK.steelDark);
    shape(c, mix(INK.goldDark, INK.redDark, 0.35), (k) => rrect(k, X0, -305, W, 26, 13), 4);
    // helipad on a raised deck, right
    cut(c, hull, [620, -500, 1500, -500, 1500, -105, 690, -105], 5);
    fill(c, shade, [650, -360, 1500, -360, 1500, -105, 690, -105]);
    for (let x = 760; x < 1450; x += 130) oval(c, x, -250, 34, 34, INK.blueDark, 6, INK.steel);
    oval(c, 1030, -505, 390, 52, INK.steelDark, 5); oval(c, 1030, -512, 330, 40, mix(INK.green, INK.steel, 0.4), 0);
    c.beginPath(); ellipse(c, 1030, -512, 250, 30); c.strokeStyle = INK.white; c.lineWidth = 8; c.stroke();
    // tiny helicopter
    const hx = 1000, hy = -590;
    line(c, [hx - 80, hy + 74, hx + 90, hy + 74], 9); line(c, [hx - 40, hy + 40, hx - 55, hy + 74], 8); line(c, [hx + 35, hy + 40, hx + 50, hy + 74], 8);
    cut(c, INK.red, [hx + 40, hy - 25, hx + 175, hy - 18, hx + 180, hy - 2, hx + 40, hy + 22], 5);
    cut(c, INK.red, [hx + 155, hy - 14, hx + 190, hy - 62, hx + 204, hy - 60, hx + 182, hy - 2], 4);
    disc(c, hx + 185, hy - 12, 26, shade, 4); line(c, [hx + 163, hy - 12, hx + 207, hy - 12], 5);
    oval(c, hx - 5, hy + 2, 88, 55, INK.red, 5);
    shape(c, mix(INK.sky, INK.white, 0.4), (k) => { k.moveTo(hx - 92, hy + 5); k.quadraticCurveTo(hx - 80, hy - 52, hx - 5, hy - 52); k.lineTo(hx - 5, hy + 8); k.closePath(); }, 5);
    line(c, [hx, hy - 52, hx, hy - 82], 10); line(c, [hx - 150, hy - 84, hx + 150, hy - 84], 9);
    // parasol and loungers, right foreground
    line(c, [880, 90, 880, -370], 12);
    const para = (k: Ctx) => { k.moveTo(660, -330); k.quadraticCurveTo(880, -560, 1100, -330); k.closePath(); };
    shape(c, INK.white, para, 5);
    clipped(c, para, (k) => { for (const dx of [-170, 0, 170]) fill(k, INK.red, [880, -450, 880 + dx - 45, -320, 880 + dx + 45, -320]); });
    shape(c, null, para, 5);
    const lounger = (x: number, y: number, d: number, col: string) => {
      for (const lx of [-90, 40, 170]) line(c, [x + d * lx, y - 55, x + d * lx, y], 12);
      cut(c, hull, [x - d * 130, y - 70, x + d * 200, y - 70, x + d * 200, y - 45, x - d * 130, y - 45], 5);
      cut(c, col, [x - d * 30, y - 96, x + d * 195, y - 96, x + d * 195, y - 70, x - d * 30, y - 70], 5);
      cut(c, col, [x - d * 30, y - 96, x - d * 135, y - 210, x - d * 165, y - 188, x - d * 75, y - 70, x - d * 30, y - 70], 5);
    };
    lounger(720, 90, 1, INK.blue); lounger(1120, 190, 1, INK.red);
    // champagne tower, far too tall
    const bx = -800, by = 40;
    box(c, bx - 300, by, 600, 20, INK.ink);
    cut(c, hull, [bx - 285, by + 18, bx + 285, by + 18, bx + 250, by + 130, bx - 250, by + 130], 5);
    const glass = mix(INK.sky, INK.white, 0.55), fizz = mix(INK.gold, INK.paper, 0.25);
    for (let row = 0; row < 8; row++) {
      const n = 8 - row, y = by - row * 78;
      for (let i = 0; i < n; i++) {
        const x = bx + (i - (n - 1) / 2) * 74;
        line(c, [x, y - 36, x, y - 4], 6); line(c, [x - 17, y - 3, x + 17, y - 3], 6);
        shape(c, glass, (k) => { k.moveTo(x - 35, y - 75); k.quadraticCurveTo(x - 30, y - 34, x, y - 34); k.quadraticCurveTo(x + 30, y - 34, x + 35, y - 75); k.closePath(); }, 4);
        fill(c, fizz, [x - 30, y - 65, x + 30, y - 65, x + 19, y - 45, x, y - 39, x - 19, y - 45]);
      }
    }
    // the bottle that fed it
    c.save(); c.translate(bx + 85, by - 700); c.rotate(-0.85);
    shape(c, INK.greenDark, (k) => rrect(k, -26, -150, 52, 130, 18), 5); shape(c, INK.greenDark, (k) => rrect(k, -11, -30, 22, 56, 5), 4);
    box(c, -26, -110, 52, 46, INK.paper); box(c, -12, 6, 24, 18, INK.gold);
    c.restore();
    line(c, [bx + 58, by - 682, bx + 20, by - 655, bx + 4, by - 625], 11, fizz);
  },
  live(c, t) {
    // rotor blur, sea glints, tower sparkle, a gull
    const w = 150 * Math.abs(Math.cos(t * 9));
    line(c, [1000 - w, -674, 1000 + w, -674], 9, INK.ink);
    c.fillStyle = INK.white;
    for (let i = 0; i < 12; i++) { const k = Math.max(0, Math.sin(t * 2.5 + i * 1.7)); c.fillRect(-560 + i * 100 - k * 20, -322 + ((i * 53) % 70) * 0.2, k * 40, 5); }
    c.beginPath();
    for (let i = 0; i < 4; i++) { const r = 26 * Math.max(0, Math.sin(t * 3 + i * 1.6)); burst(c, -800 + [-190, 110, -40, 230][i], [-150, -360, -520, -60][i], r, r * 0.2, 4); }
    c.fill();
    const gx = ((t * 40) % 2800) - 1400, f = Math.sin(t * 4) * 16;
    c.beginPath(); c.moveTo(gx - 40, -1100 - f); c.quadraticCurveTo(gx - 15, -1115, gx, -1100); c.quadraticCurveTo(gx + 15, -1115, gx + 40, -1100 - f);
    c.lineWidth = 7; c.strokeStyle = INK.ink; c.stroke();
  },
};

/* ═════════════ the moon ═════════════ */
const SPACE = mix(INK.ink, INK.blueDark, 0.2);
const DUST = mix(INK.steel, INK.paperDark, 0.35);
function crater(c: Ctx, x: number, y: number, rx: number) {
  const ry = rx * 0.24;
  oval(c, x, y, rx * 1.18, ry * 1.3, mix(DUST, INK.white, 0.35), 0);
  oval(c, x, y, rx, ry, mix(DUST, INK.ink, 0.42), 3);
  clipped(c, (k) => ellipse(k, x, y, rx, ry), (k) => oval(k, x, y + ry * 0.55, rx, ry, mix(DUST, INK.ink, 0.16)));
}

const moon: BackdropArt = {
  skyTop: SPACE, ground: mix(DUST, INK.ink, 0.3),
  far(c) {
    box(c, X0, Y0, W, Y1 - Y0, SPACE);
    const R = rng(41);
    // a paper-dust milky way
    for (let i = 0; i < 260; i++) { const x = -1600 + R() * 3200; disc(c, x, -900 - x * 0.22 + (R() - 0.5) * 260, 1.5 + R() * 2, mix(SPACE, INK.paper, 0.25 + R() * 0.3)); }
    for (let i = 0; i < 170; i++) disc(c, -1600 + R() * 3200, -1700 + R() * 1550, 2 + R() * R() * 6, mix(INK.paper, SPACE, R() * 0.35));
    for (let i = 0; i < 9; i++) { c.beginPath(); burst(c, -1250 + R() * 2500, -1420 + R() * 800, 16 + R() * 14, 4, 4); c.fillStyle = INK.paper; c.fill(); }
    // the ringed planet
    const px = -610, py = -560, r = 270, rot = -0.3;
    const ring = (from: number, to: number, rad: number, w: number, col: string) => {
      c.beginPath(); c.ellipse(px, py, rad, rad * 0.24, rot, from, to); c.lineWidth = w; c.strokeStyle = col; c.stroke();
    };
    const rings = (from: number, to: number) => { ring(from, to, 450, 40, mix(INK.gold, SPACE, 0.25)); ring(from, to, 395, 30, mix(INK.paper, INK.pink, 0.4)); ring(from, to, 350, 14, mix(INK.redDark, SPACE, 0.2)); };
    rings(Math.PI, TAU);
    const body = (k: Ctx) => ellipse(k, px, py, r);
    shape(c, mix(INK.red, INK.pink, 0.45), body, 0);
    clipped(c, body, (k) => {
      k.save(); k.translate(px, py); k.rotate(rot);
      for (const [y, h, col] of [[-200, 60, mix(INK.gold, INK.paper, 0.35)], [-90, 34, INK.redDark], [-20, 70, mix(INK.pink, INK.paper, 0.35)], [110, 44, mix(INK.redDark, INK.pink, 0.3)], [190, 90, mix(INK.gold, INK.red, 0.4)]] as const) box(k, -r - 20, y, r * 2 + 40, h, col);
      k.restore();
      k.beginPath(); ellipse(k, px, py, r * 1.6); ellipse(k, px + 90, py - 70, r * 1.12);
      k.fillStyle = 'rgba(23,18,14,0.38)'; k.fill('evenodd');
    });
    rings(0, Math.PI);
    disc(c, 760, -1180, 62, mix(INK.sky, INK.paper, 0.3)); disc(c, 785, -1195, 50, mix(INK.sky, SPACE, 0.35));
    // distant ridges
    const ridge = (seed: number, y: number, amp: number, col: string) => {
      const S = rng(seed);
      c.beginPath(); c.moveTo(X0, Y1);
      for (let x = X0; x <= -X0 + 200; x += 150 + S() * 130) c.lineTo(x, y - S() * amp * (Math.abs(x) < 500 ? 0.45 : 1));
      c.lineTo(-X0 + 400, Y1); c.closePath(); c.fillStyle = col; c.fill();
    };
    ridge(42, -170, 210, mix(DUST, SPACE, 0.62));
    ridge(43, -110, 120, mix(DUST, SPACE, 0.42));
  },
  near(c) {
    c.beginPath(); c.moveTo(X0, Y1); c.lineTo(X0, -150); c.quadraticCurveTo(-900, -185, -350, -135); c.quadraticCurveTo(200, -105, 700, -150); c.quadraticCurveTo(1200, -190, -X0, -130); c.lineTo(-X0, Y1); c.closePath();
    c.fillStyle = DUST; c.fill(); c.lineWidth = 4; c.strokeStyle = INK.ink; c.stroke();
    fade(c, 480, 100, mix(DUST, INK.ink, 0.35), 0.34, 16);
    for (const [x, y, r] of [[-330, -92, 70], [210, -80, 46], [430, -35, 95], [-960, -30, 190], [1060, -70, 110], [-520, 190, 170], [620, 220, 230], [-1250, 250, 140], [60, 320, 90], [1300, 130, 90]]) crater(c, x, y, r);
    const R = rng(44);
    for (let i = 0; i < 70; i++) {
      const x = -1500 + R() * 3000, y = -90 + R() * 480, s = 5 + R() * 14 * (y + 150) / 450;
      if (Math.abs(x) < 330 && y > -40 && y < 90) continue;
      cut(c, mix(DUST, INK.ink, 0.25), [x - s, y, x - s * 0.4, y - s * 0.8, x + s * 0.6, y - s * 0.65, x + s, y], 3);
    }
    // footprints
    for (let i = 0; i < 9; i++) oval(c, -620 + i * 50 + (i % 2) * 8, 120 - i * 12 + (i % 2) * 30, 17 - i * 0.6, 7, mix(DUST, INK.ink, 0.3));
    // flag, proudly blank
    c.save(); c.translate(-150, 0);
    line(c, [-760, 20, -760, -520], 12); line(c, [-760, -510, -520, -510], 9);
    cut(c, INK.white, [-754, -506, -524, -506, -536, -440, -520, -360, -600, -372, -680, -350, -754, -366], 5);
    fill(c, mix(INK.white, INK.steel, 0.45), [-700, -504, -662, -504, -690, -356, -724, -361]);
    disc(c, -760, -526, 12, INK.gold, 4); oval(c, -760, 22, 40, 10, mix(DUST, INK.ink, 0.35));
    c.restore();
    // lander
    const gold = INK.gold, lx = 840;
    for (const d of [-1, 1]) {
      line(c, [lx + d * 80, -250, lx + d * 190, -15], 13); line(c, [lx + d * 110, -130, lx + d * 160, -76], 8);
      oval(c, lx + d * 193, -10, 42, 12, INK.steelDark, 4);
    }
    cut(c, INK.steelDark, [lx - 36, -140, lx + 36, -140, lx + 56, -80, lx - 56, -80], 5);
    cut(c, gold, [lx - 140, -300, lx + 140, -300, lx + 120, -140, lx - 120, -140], 5);
    for (const [a, b] of [[-140, -60], [-20, 50], [90, 120]]) fill(c, mix(gold, INK.goldDark, 0.7), [lx + a, -298, lx + b, -298, lx + a + 30, -143]);
    cut(c, INK.paper, [lx - 90, -300, lx - 110, -380, lx - 60, -460, lx + 60, -460, lx + 110, -380, lx + 90, -300], 5);
    fill(c, mix(INK.paper, INK.steel, 0.55), [lx + 20, -458, lx + 58, -458, lx + 106, -380, lx + 88, -303, lx + 30, -303]);
    disc(c, lx - 30, -385, 36, INK.blueDark, 7, INK.steel); oval(c, lx - 41, -397, 9, 13, INK.sky);
    line(c, [lx + 50, -460, lx + 85, -540], 7);
    c.save(); c.translate(lx + 92, -552); c.rotate(0.5); oval(c, 0, 0, 46, 18, INK.paper, 4); c.restore();
    line(c, [lx - 40, -460, lx - 40, -520], 6);
  },
  live(c, t) {
    c.fillStyle = INK.white; c.beginPath();
    for (let i = 0; i < 5; i++) { const r = 3 + 13 * Math.max(0, Math.sin(t * 1.4 + i * 2.6)); burst(c, -1150 + i * 520 + (i % 3) * 30, -1380 + ((i * 211) % 560), r, r * 0.2, 4); }
    c.fill();
    disc(c, 800, -525, 9, Math.sin(t * 4) > 0.3 ? INK.red : INK.redDark, 3);
    const u = (t % 7) / 1.1;
    if (u < 1) line(c, [-100 + u * 900, -1420 + u * 330, -240 + u * 900, -1369 + u * 330], 5, INK.paper);
  },
};

/* ═════════════ throne room ═════════════ */
const WALL = mix(INK.redDark, INK.ink, 0.28);
function sunburst(c: Ctx, x: number, y: number, r: number, color: string, core: string) {
  c.beginPath(); burst(c, x, y, r, r * 0.5, 14); c.fillStyle = color; c.fill();
  disc(c, x, y, r * 0.4, core); disc(c, x, y, r * 0.24, color);
}

const throne: BackdropArt = {
  skyTop: mix(INK.redDark, INK.ink, 0.6), ground: mix(INK.redDark, INK.ink, 0.45),
  far(c) {
    bands(c, [[Y0, mix(INK.redDark, INK.ink, 0.6)], [-1420, mix(INK.redDark, INK.ink, 0.45)], [-1230, WALL]]);
    for (let x = -1650; x <= 1650; x += 150) box(c, x - 30, -1230, 60, 1130, mix(WALL, INK.redDark, 0.45));
    // cornice
    box(c, X0, -1262, W, 34, mix(INK.goldDark, WALL, 0.35));
    for (let x = -1700; x < 1700; x += 70) disc(c, x, -1228, 20, mix(INK.goldDark, WALL, 0.35));
    // arched windows, pale evening
    for (const x of [-920, 920]) {
      const arch = (g: number) => (k: Ctx) => { k.moveTo(x - g, -140); k.lineTo(x - g, -820); k.arc(x, -820, g, Math.PI, TAU); k.lineTo(x + g, -140); k.closePath(); };
      shape(c, mix(INK.goldDark, WALL, 0.4), arch(150), 0);
      shape(c, mix(INK.gold, INK.paper, 0.35), arch(122), 0);
      for (const dx of [-42, 42]) box(c, x + dx - 4, -945, 8, 800, mix(INK.goldDark, WALL, 0.4));
      for (const y of [-820, -620, -420]) box(c, x - 122, y, 244, 8, mix(INK.goldDark, WALL, 0.4));
    }
    // halo behind the chair
    disc(c, 0, -700, 540, mix(WALL, INK.red, 0.25));
    disc(c, 0, -700, 430, mix(WALL, INK.red, 0.4));
    fade(c, -1228, -850, mix(INK.redDark, INK.ink, 0.6), 0.28, 18);
  },
  near(c) {
    const HY = -150, light = mix(INK.paper, INK.goldDark, 0.18), dark = mix(INK.redDark, INK.ink, 0.45);
    box(c, X0, HY, W, Y1 - HY, light);
    // chequered floor in true perspective: s = depth scale, y = vy + k*s
    const VY = -470, K = 470;
    let s = (HY - VY) / K;
    for (let row = 0; s < 3.2; row++) {
      const s2 = s * 1.17, T = 170;
      for (let i = -28; i < 28; i++) if (((i + row) % 2 + 2) % 2) fill(c, dark, [i * T * s, VY + K * s, (i + 1) * T * s, VY + K * s, (i + 1) * T * s2, VY + K * s2, i * T * s2, VY + K * s2]);
      s = s2;
    }
    line(c, [X0, HY, -X0, HY], 5);
    // columns with drapes
    const stone = mix(INK.paperDark, INK.redDark, 0.18), stoneD = mix(stone, INK.ink, 0.3);
    const column = (x: number, y: number, w: number) => {
      box(c, x - w / 2, -1500, w, y + 1500, stone);
      box(c, x + w * 0.16, -1500, w * 0.34, y + 1500, mix(stone, INK.ink, 0.16));
      for (const dx of [-0.26, -0.04, 0.3]) line(c, [x + dx * w, -1210, x + dx * w, y - 60], 5, stoneD);
      for (const d of [-0.5, 0.5]) line(c, [x + d * w, -1500, x + d * w, y], 4);
      cut(c, INK.goldDark, [x - w * 0.75, -1260, x + w * 0.75, -1260, x + w * 0.5, -1200, x - w * 0.5, -1200], 4);
      cut(c, stone, [x - w * 0.62, y - 62, x + w * 0.62, y - 62, x + w * 0.62, y - 34, x - w * 0.62, y - 34], 4);
      cut(c, stoneD, [x - w * 0.75, y - 34, x + w * 0.75, y - 34, x + w * 0.75, y + 10, x - w * 0.75, y + 10], 4);
    };
    for (const d of [-1, 1]) {
      column(d * 690, -105, 112);
      column(d * 1150, -40, 150);
      // swagged drape hanging between the two columns
      const drape = (k: Ctx) => {
        k.moveTo(d * 690, -1400); k.lineTo(d * 1600, -1400); k.lineTo(d * 1600, -1150);
        k.bezierCurveTo(d * 1400, -960, d * 1220, -1000, d * 1150, -1110);
        k.bezierCurveTo(d * 1040, -900, d * 780, -920, d * 690, -1180); k.closePath();
      };
      shape(c, INK.red, drape, 5);
      clipped(c, drape, (k) => {
        for (const o of [0, 75, 150]) { k.beginPath(); k.moveTo(d * 690, -1330 + o); k.bezierCurveTo(d * 800, -1100 + o, d * 1040, -1090 + o, d * 1150, -1280 + o); k.bezierCurveTo(d * 1250, -1150 + o, d * 1450, -1140 + o, d * 1600, -1300 + o); k.strokeStyle = INK.redDark; k.lineWidth = 22; k.stroke(); }
      });
      for (const x of [690, 1150]) { disc(c, d * x, x > 900 ? -1110 : -1180, 22, INK.gold, 4); line(c, [d * x, (x > 900 ? -1110 : -1180) + 20, d * x, -960], 7, INK.goldDark); cut(c, INK.gold, [d * x - 16, -965, d * x + 16, -965, d * x + 24, -915, d * x - 24, -915], 4); }
      // banner
      const bx = d * 465, ban = [bx - 85, -1330, bx + 85, -1330, bx + 85, -800, bx, -860, bx - 85, -800];
      line(c, [bx - 105, -1330, bx + 105, -1330], 14, INK.goldDark);
      cut(c, mix(INK.blueDark, WALL, 0.25), ban, 4);
      cut(c, mix(INK.blueDark, WALL, 0.25), [bx - 66, -1310, bx + 66, -1310, bx + 66, -840, bx, -886, bx - 66, -840], 4, INK.goldDark);
      sunburst(c, bx, -1110, 60, INK.gold, mix(INK.blueDark, WALL, 0.25));
    }
    // steps
    for (const [w, y] of [[560, -100], [480, -150], [400, -200]]) {
      cut(c, mix(stone, INK.ink, 0.22), [-w, y, w, y, w, y + 50, -w, y + 50], 4);
      cut(c, stone, [-w + 24, y - 16, w - 24, y - 16, w, y, -w, y], 4);
    }
    cut(c, mix(INK.red, INK.redDark, 0.45), [-150, -214, 150, -214, 205, -48, -205, -48], 4);
    for (const x of [-1, 1]) line(c, [x * 130, -214, x * 180, -50], 6, INK.goldDark);
    // the chair, far too big
    const gold = mix(INK.gold, INK.goldDark, 0.45), goldD = mix(INK.goldDark, WALL, 0.3), velvet = mix(INK.redDark, INK.ink, 0.12);
    const back = (k: Ctx) => { k.moveTo(-260, -360); k.lineTo(-260, -860); k.bezierCurveTo(-330, -930, -240, -1010, -180, -970); k.bezierCurveTo(-170, -1110, -80, -1160, 0, -1180); k.bezierCurveTo(80, -1160, 170, -1110, 180, -970); k.bezierCurveTo(240, -1010, 330, -930, 260, -860); k.lineTo(260, -360); k.closePath(); };
    shape(c, gold, back, 5);
    const pad = (k: Ctx) => { k.moveTo(-190, -380); k.lineTo(-190, -850); k.bezierCurveTo(-180, -1010, -80, -1060, 0, -1070); k.bezierCurveTo(80, -1060, 180, -1010, 190, -850); k.lineTo(190, -380); k.closePath(); };
    shape(c, velvet, pad, 4);
    clipped(c, pad, (k) => {
      for (let y = -1040, r = 0; y < -400; y += 90, r++) for (let x = -180 + (r % 2) * 45; x <= 180; x += 90) disc(k, x, y, 8, goldD);
    });
    sunburst(c, 0, -1185, 90, INK.gold, goldD);
    for (const d of [-1, 1]) {
      disc(c, d * 260, -905, 34, gold, 5);
      // arms and legs
      cut(c, gold, [d * 250, -470, d * 345, -470, d * 345, -225, d * 250, -225], 5);
      shape(c, gold, (k) => rrect(k, d * 300 - 80, -505, 160, 50, 25), 5);
      disc(c, d * 345, -480, 36, INK.gold, 5); disc(c, d * 345, -480, 14, goldD);
      cut(c, goldD, [d * 280, -300, d * 315, -300, d * 315, -240, d * 280, -240], 0);
    }
    cut(c, velvet, [-250, -395, 250, -395, 250, -325, -250, -325], 5);
    cut(c, gold, [-255, -325, 255, -325, 255, -270, -255, -270], 5);
    for (let x = -210; x <= 210; x += 70) disc(c, x, -298, 11, goldD, 3);
    for (const d of [-1, 1]) cut(c, gold, [d * 160, -270, d * 235, -270, d * 215, -218, d * 180, -218], 5);
    // braziers
    for (const d of [-1, 1]) {
      const x = d * 800;
      line(c, [x - 60, 50, x, -90, x + 60, 50], 12); line(c, [x, -250, x, 40], 16);
      cut(c, gold, [x - 80, -300, x + 80, -300, x + 45, -240, x - 45, -240], 5);
    }
  },
  live(c, t) {
    for (const x of [-800, 800]) {
      for (const [w, h, col] of [[64, 120, INK.red], [44, 90, INK.gold], [22, 52, INK.paper]] as const) {
        const sway = Math.sin(t * 7 + x + w) * w * 0.3, tall = h * (1 + 0.14 * Math.sin(t * 11 + h));
        c.beginPath(); c.moveTo(x - w, -302); c.quadraticCurveTo(x - w, -302 - tall * 0.5, x + sway, -302 - tall); c.quadraticCurveTo(x + w, -302 - tall * 0.5, x + w, -302); c.closePath();
        c.fillStyle = col; c.fill();
      }
    }
    c.fillStyle = INK.white; c.beginPath();
    for (let i = 0; i < 4; i++) { const r = 24 * Math.max(0, Math.sin(t * 2.2 + i * 1.9)); burst(c, [-345, 345, -90, 260][i], [-490, -490, -1150, -915][i], r, r * 0.18, 4); }
    c.fill();
  },
};

/* ═════════════ the ring ═════════════ */
const HALL = mix(INK.greenDark, INK.ink, 0.55);
const ring: BackdropArt = {
  skyTop: mix(HALL, INK.ink, 0.45), ground: mix(INK.paperDark, INK.goldDark, 0.12),
  far(c) {
    bands(c, [[Y0, mix(HALL, INK.ink, 0.45)], [-1300, mix(HALL, INK.ink, 0.2)], [-1000, HALL]]);
    // gantry
    const steel = mix(HALL, INK.steel, 0.22);
    for (const y of [-1400, -1330]) box(c, X0, y, W, 12, steel);
    for (let x = -1700; x < 1700; x += 90) line(c, [x, -1392, x + 45, -1325, x + 90, -1392], 7, steel);
    // bunting
    for (let x = -1680, i = 0; x < 1680; x += 80, i++) {
      const y = -860 + Math.abs(Math.sin(x / 260)) * 60;
      fill(c, mix([INK.red, INK.paper, INK.gold][i % 3], HALL, 0.45), [x, y, x + 70, y + 6, x + 35, y + 70]);
    }
    // the crowd, back rows first
    const R = rng(51);
    for (let row = 0; row < 7; row++) {
      const y = -690 + row * 95, s = 0.7 + row * 0.07, col = mix(mix(INK.greenDark, INK.sky, 0.32), mix(HALL, INK.ink, 0.35), row / 6);
      box(c, X0, y + 50 * s, W, Y1, col);
      for (let x = -1700 + R() * 60; x < 1700; x += (100 + R() * 45) * s) {
        const dy = (R() - 0.5) * 34, hr = 30 * s * (0.85 + R() * 0.3), hy = y + dy;
        c.fillStyle = col;
        c.beginPath(); ellipse(c, x, hy, hr, hr * 1.15); c.fill();
        c.beginPath(); c.ellipse(x, hy + 100 * s, 62 * s, 68 * s, 0, Math.PI, TAU); c.fill();
        const k = R();
        if (k < 0.09) { line(c, [x - 40 * s, hy + 55 * s, x - 70 * s, hy - 45 * s], 17 * s, col); disc(c, x - 71 * s, hy - 52 * s, 14 * s, col); }
        else if (k < 0.18) { c.beginPath(); ellipse(c, x, hy - hr * 0.8, hr * 1.35, hr * 0.3); c.fill(); }
        // rim of light
        c.beginPath(); c.arc(x, hy, hr * 0.82, Math.PI * 1.15, Math.PI * 1.75); c.lineWidth = 4; c.strokeStyle = mix(col, INK.paper, 0.2); c.stroke();
      }
    }
    fade(c, -130, -740, mix(HALL, INK.ink, 0.5), 0.3, 15);
  },
  near(c) {
    const HY = -135, mat = mix(INK.paper, INK.paperDark, 0.6);
    box(c, X0, HY, W, Y1 - HY, mat);
    screen(c, X0, HY, W, 55, mix(mat, INK.goldDark, 0.5), 0.25, 11);
    fade(c, 480, 160, mix(mat, INK.goldDark, 0.55), 0.3, 16);
    // centre mark, painted flat on the canvas
    oval(c, 0, 25, 540, 125, mix(mat, INK.red, 0.55)); oval(c, 0, 25, 500, 112, mat);
    c.save(); c.translate(0, 25); c.scale(1, 0.23); c.beginPath(); burst(c, 0, 0, 420, 190, 8, Math.PI / 8); c.fillStyle = mix(mat, INK.greenDark, 0.2); c.fill(); c.restore();
    // scuffs
    const R = rng(52);
    for (let i = 0; i < 60; i++) { const x = -1400 + R() * 2800, y = -70 + R() * 450; line(c, [x, y, x + 15 + R() * 40, y + (R() - 0.5) * 8], 3, mix(mat, INK.ink, 0.14)); }
    line(c, [X0, HY, -X0, HY], 7);
    // ropes: back run, then sides coming forward
    const PX = 860, ropes: [number, string][] = [[-445, INK.red], [-355, INK.paper], [-265, INK.blue]];
    for (const [y, col] of ropes) {
      for (const d of [-1, 1]) {
        const pts = [d * PX, y, d * 1600, y + 470 - (y + 265) * 0.6];
        line(c, pts, 25); line(c, pts, 17, col);
      }
      line(c, [-PX, y, PX, y], 21); line(c, [-PX, y, PX, y], 13, col);
    }
    for (const x of [-430, 0, 430]) { line(c, [x, -445, x, -265], 9); line(c, [x, -445, x, -265], 4, INK.steel); }
    // corner posts
    ([[-PX, INK.red], [PX, INK.blue]] as const).forEach(([x, col]) => {
      shape(c, INK.steelDark, (k) => rrect(k, x - 25, -500, 50, 395, 10), 5);
      box(c, x - 13, -494, 9, 383, INK.steel);
      shape(c, INK.gold, (k) => ellipse(k, x, -505, 34, 18), 5);
      shape(c, col, (k) => rrect(k, x - 46, -470, 92, 232, 32), 5);
      line(c, [x - 20, -445, x - 20, -265], 9, mix(col, INK.white, 0.4));
      oval(c, x, -105, 55, 14, mix(mat, INK.ink, 0.45));
    });
    // stool and bucket in the corners
    for (const x of [-1010, -910]) line(c, [x, -80, x + (x < -960 ? -18 : 18), 80], 14);
    oval(c, -960, -85, 90, 28, INK.red, 5);
    cut(c, INK.steel, [920, -20, 1040, -20, 1022, 100, 938, 100], 5); oval(c, 980, -20, 60, 16, mix(INK.sky, INK.white, 0.3), 5);
    c.beginPath(); c.ellipse(980, -26, 56, 62, 0, Math.PI, TAU); c.lineWidth = 6; c.strokeStyle = INK.ink; c.stroke();
  },
  live(c, t) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 640, sw = Math.sin(t * 0.9 + i * 2) * 0.045, lx = x + sw * 420, ly = -1010;
      fill(c, 'rgba(255,250,238,0.07)', [lx - 70, ly, lx + 70, ly, lx + sw * 900 + 310, -140, lx + sw * 900 - 310, -140]);
      line(c, [x, -1330, lx, ly - 60], 7);
      cut(c, mix(INK.steelDark, INK.ink, 0.4), [lx - 34, ly - 70, lx + 34, ly - 70, lx + 90, ly, lx - 90, ly], 5);
      oval(c, lx, ly + 2, 78, 14, mix(INK.gold, INK.white, 0.65), 3);
    }
    // camera flashes
    const tick = Math.floor(t * 7);
    c.fillStyle = INK.white; c.beginPath();
    for (let i = 0; i < 2; i++) {
      const h = Math.abs(Math.sin((tick + i * 37) * 91.7));
      const h2 = Math.abs(Math.sin((tick + i * 53) * 47.3));
      burst(c, (h < 0.5 ? -1 : 1) * (380 + ((h * 7919) % 1) * 800), -700 + h2 * 200, 34, 7, 4);
    }
    c.fill();
  },
};

/* ═════════════ skyway: very tall now ═════════════ */
const HIGH = mix(INK.blue, INK.blueDark, 0.35);
const skyway: BackdropArt = {
  skyTop: HIGH, ground: INK.white,
  far(c) {
    bands(c, [
      [Y0, HIGH], [-1400, mix(INK.blue, INK.blueDark, 0.1)], [-1120, INK.blue], [-860, mix(INK.blue, INK.sky, 0.4)],
      [-620, mix(INK.blue, INK.sky, 0.72)], [-400, INK.sky], [-220, mix(INK.sky, INK.paper, 0.4)],
    ]);
    for (const [y, col] of [[-1400, HIGH], [-1120, mix(INK.blue, INK.blueDark, 0.1)], [-860, INK.blue], [-620, mix(INK.blue, INK.sky, 0.4)]] as const) screen(c, X0, y, W, 60, col, 0.3, 18);
    const R = rng(61);
    for (let i = 0; i < 40; i++) disc(c, -1600 + R() * 3200, -1800 + R() * 600, 2 + R() * 3, mix(INK.paper, HIGH, R() * 0.4));
    disc(c, 880, -1120, 130, mix(INK.gold, INK.paper, 0.55));
    disc(c, 880, -1120, 95, mix(INK.gold, INK.paper, 0.2));
    bank(c, -130, mix(INK.sky, INK.paper, 0.65), 62, 190);
    bank(c, -40, mix(INK.pink, INK.paper, 0.72), 63, 140);
  },
  near(c) {
    // taller puffs framing the sides, bases tucked behind the banks
    for (const d of [-1, 1]) {
      cloud(c, d * 1130, 150, 640, 420, mix(INK.paper, INK.sky, 0.3));
      cloud(c, d * 880, 170, 420, 240, mix(INK.paper, INK.sky, 0.15));
    }
    bank(c, 40, mix(INK.paper, INK.sky, 0.4), 64, 170, mix(INK.blue, INK.sky, 0.5));
    bank(c, 150, INK.paper, 65, 210, mix(INK.blue, INK.sky, 0.3));
    bank(c, 300, INK.white, 66, 260, mix(INK.blue, INK.sky, 0.3));
  },
  live(c, t) {
    const drift = (speed: number, phase: number) => ((t * speed + phase) % 3400) - 1700;
    cloud(c, drift(14, 620), -760, 380, 100, mix(INK.sky, INK.paper, 0.55));
    cloud(c, drift(22, 2500), -1020, 300, 80, mix(INK.sky, INK.paper, 0.7));
    cloud(c, drift(9, 1900), -420, 520, 110, mix(INK.sky, INK.paper, 0.45));
    // a small paper aeroplane, unimpressed
    const x = drift(70, 1000), y = -1230 + Math.sin(t * 1.3) * 20;
    cut(c, INK.white, [x + 60, y, x - 50, y - 30, x - 20, y], 4);
    cut(c, INK.paperDark, [x + 60, y, x - 20, y, x - 40, y + 24], 4);
  },
};

export const BACKDROPS: Record<string, BackdropArt> = { studio, palms, rooftop, yacht, moon, throne, ring, skyway };
