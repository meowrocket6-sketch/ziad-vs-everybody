// Audio engine for ZIAD VS EVERYBODY. Everything is synthesised with WebAudio at runtime.
// Nothing here touches the browser until unlock() is called from a user gesture.

export type Sfx =
  | 'tap' | 'select' | 'back' | 'bell' | 'bell3' | 'snip' | 'camera' | 'chisel' | 'clunk'
  | 'pump' | 'pop' | 'creak' | 'timber' | 'spark' | 'good' | 'perfect' | 'miss'
  | 'hit1' | 'hit2' | 'hit3' | 'block' | 'whoosh' | 'charge' | 'mog'
  | 'ooh' | 'cheer' | 'gasp' | 'whistle' | 'buzz' | 'match' | 'win' | 'lose' | 'stamp';
export type Track = 'title' | 'booth' | 'fight' | 'boss' | 'none';

type HumKind = 'rise' | 'air' | 'light';
type TrackName = Exclude<Track, 'none'>;

const MUTE_KEY = 'zve.muted';
const LOOKAHEAD = 0.12;
const TICK_MS = 25;
const XFADE = 0.4;
const MUSIC_LEVEL = 0.19;
const MAX_SFX_VOICES = 20;
const MAX_MUSIC_VOICES = 48;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0);
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

interface Rig {
  ctx: AudioContext;
  noise: AudioBuffer;
  sfx: GainNode;
  musicIn: GainNode;
  musicLP: BiquadFilterNode;
  musicDuck: GainNode;
  reverb: GainNode;
  out: GainNode;
  sfxVoices: Set<Voice>;
  musicVoices: Set<Voice>;
}

function softClipCurve(): Float32Array<ArrayBuffer> {
  // Linear up to 0.7, then eases into a ceiling below 0.97, so output can never reach 0 dBFS.
  const n = 2048;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27);
    c[i] = Math.sign(x) * y;
  }
  return c;
}

function driveCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(k * ((i / (n - 1)) * 2 - 1)) / Math.tanh(k);
  return c;
}

function buildRig(ctx: AudioContext): Rig {
  const sr = ctx.sampleRate;
  const noise = ctx.createBuffer(1, sr * 2, sr);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const out = ctx.createGain();
  const clip = ctx.createWaveShaper();
  clip.curve = softClipCurve();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 8;
  comp.ratio.value = 10;
  comp.attack.value = 0.003;
  comp.release.value = 0.18;
  const master = ctx.createGain();
  master.gain.value = 0.82;
  master.connect(comp).connect(clip).connect(out).connect(ctx.destination);

  const sfx = ctx.createGain();
  sfx.connect(master);

  const musicIn = ctx.createGain();
  const musicLP = ctx.createBiquadFilter();
  musicLP.type = 'lowpass';
  musicLP.frequency.value = 18000;
  musicLP.Q.value = 0.5;
  const musicDuck = ctx.createGain();
  const musicLevel = ctx.createGain();
  musicLevel.gain.value = MUSIC_LEVEL;
  musicIn.connect(musicLP).connect(musicDuck).connect(musicLevel).connect(master);

  // Small synthetic hall shared by bell, crowd and lead.
  const len = Math.floor(sr * 1.3);
  const ir = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp += 0.45 * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.pow(1 - i / len, 2.6);
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const reverb = ctx.createGain();
  reverb.gain.value = 0.5;
  reverb.connect(conv).connect(master);

  return { ctx, noise, sfx, musicIn, musicLP, musicDuck, reverb, out, sfxVoices: new Set(), musicVoices: new Set() };
}

// ---------------------------------------------------------------------------
// Voice: a group of nodes that disconnects itself when its last source ends
// ---------------------------------------------------------------------------

interface ToneOpts {
  type?: OscillatorType;
  f: number;
  /** glide target, reached after `glide` seconds (default: whole note) */
  f1?: number;
  glide?: number;
  t: number;
  a?: number;
  d: number;
  g: number;
  /** hold at peak before decaying */
  hold?: number;
  dest?: AudioNode;
}
interface NoiseOpts {
  t: number;
  a?: number;
  d: number;
  g: number;
  hold?: number;
  type?: BiquadFilterType;
  f?: number;
  f1?: number;
  q?: number;
  dest?: AudioNode;
}

class Voice {
  readonly out: GainNode;
  private nodes: AudioNode[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private live = 0;
  private rig: Rig;
  private pool: Set<Voice>;
  /** frequency multiplier */
  p: number;

  constructor(rig: Rig, pool: Set<Voice>, dest: AudioNode, gain = 1, pitch = 1) {
    this.rig = rig;
    this.pool = pool;
    this.p = pitch;
    this.out = this.gain(gain);
    this.out.connect(dest);
    pool.add(this);
  }

  send(amount: number): void {
    const s = this.gain(amount);
    this.out.connect(s).connect(this.rig.reverb);
  }

  gain(v: number): GainNode {
    const g = this.rig.ctx.createGain();
    g.gain.value = v;
    this.nodes.push(g);
    return g;
  }

  filter(type: BiquadFilterType, f: number, q = 0.7, dest?: AudioNode): BiquadFilterNode {
    const n = this.rig.ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = Math.min(f * this.p, 20000);
    n.Q.value = q;
    this.nodes.push(n);
    if (dest) n.connect(dest);
    return n;
  }

  shaper(k: number, dest: AudioNode): WaveShaperNode {
    const n = this.rig.ctx.createWaveShaper();
    n.curve = driveCurve(k);
    this.nodes.push(n);
    n.connect(dest);
    return n;
  }

  private track(src: AudioScheduledSourceNode, t: number, end: number, offset?: number): void {
    this.nodes.push(src);
    this.sources.push(src);
    this.live++;
    src.onended = () => {
      if (--this.live === 0) this.dispose();
    };
    if (offset === undefined) src.start(t);
    else (src as AudioBufferSourceNode).start(t, offset);
    src.stop(end);
  }

  osc(type: OscillatorType, f: number, t: number, dur: number): OscillatorNode {
    const o = this.rig.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f * this.p, t);
    this.track(o, t, t + dur);
    return o;
  }

  noiseSrc(t: number, dur: number): AudioBufferSourceNode {
    const s = this.rig.ctx.createBufferSource();
    s.buffer = this.rig.noise;
    s.loop = true;
    this.track(s, t, t + dur, Math.random() * 1.8);
    return s;
  }

  /** vibrato / tremolo / FM */
  lfo(rate: number, depth: number, target: AudioParam, t: number, dur: number): OscillatorNode {
    const o = this.rig.ctx.createOscillator();
    o.frequency.value = rate;
    const g = this.gain(depth);
    o.connect(g).connect(target);
    this.track(o, t, t + dur);
    return o;
  }

  env(t: number, a: number, hold: number, d: number, peak: number, dest: AudioNode = this.out): GainNode {
    const g = this.gain(0);
    const p = g.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    if (hold > 0) p.setValueAtTime(peak, t + a + hold);
    p.exponentialRampToValueAtTime(Math.max(peak * 0.001, 1e-5), t + a + hold + d);
    p.linearRampToValueAtTime(0, t + a + hold + d + 0.008);
    g.connect(dest);
    return g;
  }

  tone(o: ToneOpts): OscillatorNode {
    const a = o.a ?? 0.003;
    const hold = o.hold ?? 0;
    const dur = a + hold + o.d + 0.02;
    const osc = this.osc(o.type ?? 'sine', o.f, o.t, dur);
    if (o.f1 !== undefined) osc.frequency.exponentialRampToValueAtTime(o.f1 * this.p, o.t + (o.glide ?? dur));
    osc.connect(this.env(o.t, a, hold, o.d, o.g, o.dest));
    return osc;
  }

  noise(o: NoiseOpts): BiquadFilterNode {
    const a = o.a ?? 0.002;
    const hold = o.hold ?? 0;
    const dur = a + hold + o.d + 0.02;
    const src = this.noiseSrc(o.t, dur);
    const f = this.filter(o.type ?? 'bandpass', o.f ?? 1000, o.q ?? 0.8);
    if (o.f1 !== undefined) {
      f.frequency.setValueAtTime(f.frequency.value, o.t);
      f.frequency.exponentialRampToValueAtTime(Math.min(o.f1 * this.p, 20000), o.t + dur);
    }
    src.connect(f).connect(this.env(o.t, a, hold, o.d, o.g, o.dest));
    return f;
  }

  kill(): void {
    const now = this.rig.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, now, 0.012);
    for (const s of this.sources) {
      try { s.stop(now + 0.07); } catch { /* already stopped */ }
    }
    this.pool.delete(this);
  }

  private dispose(): void {
    for (const n of this.nodes) n.disconnect();
    this.nodes.length = 0;
    this.sources.length = 0;
    this.pool.delete(this);
  }
}

// ---------------------------------------------------------------------------
// Sound-design building blocks
// ---------------------------------------------------------------------------

function bellStrike(v: Voice, t: number, f: number, g: number, len: number): void {
  // ratio, level, decay. Inharmonic partials, the low ones doubled slightly off for beating.
  const partials: [number, number, number][] = [
    [0.5, 0.22, 1], [1, 1, 0.95], [1.006, 0.55, 0.9], [1.19, 0.4, 0.7], [1.56, 0.34, 0.55],
    [2.0, 0.42, 0.5], [2.01, 0.2, 0.45], [2.66, 0.3, 0.33], [3.76, 0.2, 0.2], [5.1, 0.12, 0.12],
  ];
  for (const [r, lv, dc] of partials) v.tone({ f: f * r, t, a: 0.001, d: len * dc, g: g * lv });
  v.noise({ t, d: 0.03, g: g * 1.2, type: 'highpass', f: 3000 });
}

const VOWELS = {
  oo: [[330, 6, 1], [800, 8, 0.45], [2300, 9, 0.08]],
  oh: [[500, 5, 1], [900, 7, 0.7], [2500, 9, 0.12]],
  ah: [[750, 5, 1], [1200, 7, 0.75], [2700, 9, 0.25]],
  eh: [[550, 5, 1], [1800, 8, 0.6], [2600, 9, 0.25]],
} satisfies Record<string, [number, number, number][]>;

interface CrowdOpts {
  t: number;
  dur: number;
  g: number;
  vowel: keyof typeof VOWELS;
  /** vowel the mouths drift towards */
  to?: keyof typeof VOWELS;
  voices: number;
  /** pitch contour as multipliers: start, peak (at 35%), end */
  contour: [number, number, number];
  attack?: number;
  breath?: number;
}

function crowd(v: Voice, o: CrowdOpts): void {
  const { t, dur } = o;
  const attack = o.attack ?? 0.12;
  const env = v.env(t, attack, dur * 0.4, Math.max(0.05, dur * 0.6 - attack), o.g);
  const mouth = v.gain(1);
  VOWELS[o.vowel].forEach(([f, q, lv], i) => {
    const bp = v.filter('bandpass', f, q);
    if (o.to) {
      bp.frequency.setValueAtTime(f * v.p, t);
      bp.frequency.linearRampToValueAtTime(VOWELS[o.to][i][0] * v.p, t + dur);
    }
    const lg = v.gain(lv * 2.2);
    mouth.connect(bp).connect(lg).connect(env);
  });
  const [c0, c1, c2] = o.contour;
  for (let i = 0; i < o.voices; i++) {
    const base = (i % 3 === 0 ? rnd(105, 160) : i % 3 === 1 ? rnd(170, 250) : rnd(250, 340)) * v.p;
    const st = t + rnd(0, 0.09);
    const osc = v.osc('sawtooth', base / v.p, st, dur);
    osc.frequency.setValueAtTime(base * c0, st);
    osc.frequency.linearRampToValueAtTime(base * c1 * rnd(0.97, 1.03), st + dur * 0.35);
    osc.frequency.linearRampToValueAtTime(base * c2 * rnd(0.96, 1.04), st + dur);
    v.lfo(rnd(4, 7), base * 0.018, osc.frequency, st, dur);
    const lv = v.gain(0.55 / Math.sqrt(o.voices));
    osc.connect(lv).connect(mouth);
  }
  const n = v.noiseSrc(t, dur + 0.05);
  const ng = v.gain(o.breath ?? 0.25);
  n.connect(ng).connect(mouth);
}

/** Brass section note: detuned saws through an opening-then-closing low-pass. */
function brass(v: Voice, t: number, midi: number, dur: number, g: number, dest: AudioNode = v.out): void {
  const f = mtof(midi);
  const lp = v.filter('lowpass', 500, 1.4);
  lp.frequency.setValueAtTime(500 * v.p, t);
  lp.frequency.linearRampToValueAtTime(3800 * v.p, t + 0.05);
  lp.frequency.exponentialRampToValueAtTime(1100 * v.p, t + dur + 0.1);
  lp.connect(v.env(t, 0.02, dur * 0.55, dur * 0.45 + 0.08, g, dest));
  for (const det of [-9, 8]) {
    const o = v.osc('sawtooth', f, t, dur + 0.15);
    o.detune.value = det;
    o.frequency.setValueAtTime(f * v.p * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(f * v.p, t + 0.06);
    o.connect(lp);
  }
}

function dum(v: Voice, t: number, g: number, dest: AudioNode = v.out): void {
  v.tone({ f: 175, f1: 82, glide: 0.07, t, d: 0.34, g: g, dest });
  v.tone({ f: 262, f1: 150, glide: 0.06, t, d: 0.11, g: g * 0.4, dest });
  v.noise({ t, d: 0.025, g: g * 0.5, type: 'lowpass', f: 1800, dest });
}

function tek(v: Voice, t: number, g: number, dest: AudioNode = v.out): void {
  v.noise({ t, a: 0.001, d: 0.045, g: g * 0.9, type: 'bandpass', f: 4200, q: 0.9, dest });
  v.tone({ f: 940, t, a: 0.001, d: 0.07, g: g * 0.42, dest });
  v.tone({ f: 2270, t, a: 0.001, d: 0.05, g: g * 0.26, dest });
  v.tone({ f: 3560, t, a: 0.001, d: 0.035, g: g * 0.16, dest });
}

function ka(v: Voice, t: number, g: number, dest: AudioNode = v.out): void {
  v.noise({ t, a: 0.001, d: 0.028, g: g * 0.8, type: 'bandpass', f: 2900, q: 1.3, dest });
  v.tone({ f: 1350, t, a: 0.001, d: 0.028, g: g * 0.3, dest });
}

// ---------------------------------------------------------------------------
// Sound effects
// ---------------------------------------------------------------------------

/** [level, reverb send, recipe] */
type SfxDef = [number, number, (v: Voice, t: number) => void];

const SFX: Record<Sfx, SfxDef> = {
  tap: [1.9, 0, (v, t) => {
    v.noise({ t, d: 0.03, g: 0.7, f: 2300, q: 1.4 });
    v.tone({ f: 820, f1: 430, t, d: 0.045, g: 0.45 });
  }],
  select: [0.85, 0.05, (v, t) => {
    v.noise({ t, d: 0.025, g: 0.6, f: 2600, q: 1.4 });
    v.tone({ type: 'triangle', f: 587, t, d: 0.06, g: 0.4 });
    v.tone({ type: 'triangle', f: 880, t: t + 0.05, d: 0.11, g: 0.45 });
  }],
  back: [1.5, 0, (v, t) => {
    v.noise({ t, d: 0.03, g: 0.6, f: 1500, q: 1.3 });
    v.tone({ type: 'triangle', f: 587, f1: 370, t, d: 0.12, g: 0.45 });
  }],
  bell: [0.42, 0.25, (v, t) => bellStrike(v, t, 660, 0.42, 3.6)],
  bell3: [0.4, 0.22, (v, t) => {
    bellStrike(v, t, 660, 0.4, 0.8);
    bellStrike(v, t + 0.24, 660, 0.4, 0.8);
    bellStrike(v, t + 0.48, 660, 0.44, 2.8);
  }],
  snip: [0.6, 0.05, (v, t) => {
    v.noise({ t, a: 0.03, d: 0.04, g: 0.25, f: 3500, f1: 7000, q: 2 });
    for (const [dt, k] of [[0.055, 1], [0.15, 1.12]]) {
      v.noise({ t: t + dt, a: 0.001, d: 0.022, g: 0.9, type: 'highpass', f: 4500 });
      v.tone({ f: 3900 * k, t: t + dt, a: 0.001, d: 0.06, g: 0.2 });
      v.tone({ f: 5700 * k, t: t + dt, a: 0.001, d: 0.045, g: 0.14 });
    }
  }],
  camera: [0.8, 0.1, (v, t) => {
    v.noise({ t, a: 0.001, d: 0.028, g: 0.9, f: 3200, q: 0.8 });
    v.noise({ t: t + 0.075, a: 0.001, d: 0.045, g: 0.75, f: 1700, q: 0.9 });
    v.tone({ f: 170, f1: 90, t: t + 0.075, d: 0.05, g: 0.4 });
    v.noise({ t: t + 0.08, d: 0.16, g: 0.35, type: 'highpass', f: 2500 });
    v.tone({ f: 1500, f1: 7200, t: t + 0.13, a: 0.25, d: 0.6, g: 0.085 });
  }],
  chisel: [1.3, 0.18, (v, t) => {
    v.noise({ t, a: 0.001, d: 0.025, g: 1, type: 'highpass', f: 2500 });
    v.tone({ f: 2140, t, a: 0.001, d: 0.3, g: 0.3 });
    v.tone({ f: 3370, t, a: 0.001, d: 0.22, g: 0.22 });
    v.tone({ f: 4910, t, a: 0.001, d: 0.13, g: 0.14 });
    v.tone({ f: 240, f1: 110, t, d: 0.08, g: 0.55 });
  }],
  clunk: [1.2, 0.05, (v, t) => {
    const lp = v.filter('lowpass', 700, 1, v.out);
    v.tone({ type: 'square', f: 150, f1: 68, t, d: 0.22, g: 0.45, dest: lp });
    v.tone({ f: 187, t, d: 0.13, g: 0.5 });
    v.tone({ f: 271, t, d: 0.08, g: 0.28 });
    v.noise({ t, d: 0.09, g: 0.7, type: 'lowpass', f: 550 });
  }],
  pump: [0.6, 0.05, (v, t) => {
    v.noise({ t, a: 0.07, d: 0.17, g: 0.75, f: 700, f1: 2600, q: 1.6 });
    v.tone({ type: 'triangle', f: 210, f1: 470, t, a: 0.04, d: 0.18, g: 0.28 });
    v.tone({ f: 120, f1: 65, t: t + 0.22, d: 0.08, g: 0.5 });
    v.noise({ t: t + 0.22, d: 0.03, g: 0.35, f: 900 });
  }],
  pop: [1.2, 0.3, (v, t) => {
    v.noise({ t, a: 0.001, d: 0.09, g: 1.1, type: 'lowpass', f: 9000 });
    v.tone({ type: 'triangle', f: 620, f1: 70, t, a: 0.001, d: 0.12, g: 0.9 });
    for (let i = 0; i < 5; i++) {
      v.noise({ t: t + 0.08 + i * 0.04 + rnd(0, 0.015), d: 0.025, g: 0.3 - i * 0.045, f: rnd(900, 2400), q: 3 });
    }
  }],
  creak: [0.75, 0.15, (v, t) => {
    // Stick-slip: a slow pulse train ringing a narrow resonance.
    const parts: [number, number, number, number, number][] = [
      [0, 0.38, 34, 62, 880], [0.45, 0.44, 58, 27, 640],
    ];
    for (const [dt, len, f0, f1, res] of parts) {
      const env = v.env(t + dt, 0.06, len * 0.5, len * 0.45, 0.9);
      const bp = v.filter('bandpass', res, 11, env);
      const bp2 = v.filter('bandpass', res * 2.3, 14, env);
      const o = v.osc('sawtooth', f0, t + dt, len + 0.1);
      o.frequency.linearRampToValueAtTime(f1 * v.p, t + dt + len);
      v.lfo(9, f0 * 0.12, o.frequency, t + dt, len);
      const drive = v.gain(3);
      o.connect(drive);
      drive.connect(bp);
      drive.connect(bp2);
    }
  }],
  timber: [0.65, 0.2, (v, t) => {
    const w = v.tone({ f: 1500, f1: 190, glide: 0.92, t, a: 0.05, hold: 0.7, d: 0.18, g: 0.34 });
    v.lfo(8, 24, w.frequency, t, 0.95);
    v.tone({ type: 'triangle', f: 3000, f1: 380, glide: 0.92, t, a: 0.05, hold: 0.7, d: 0.18, g: 0.05 });
    v.noise({ t, a: 0.05, hold: 0.7, d: 0.18, g: 0.12, f: 2600, f1: 500, q: 3 });
    const c = t + 0.95;
    v.tone({ f: 120, f1: 36, t: c, d: 0.45, g: 1 });
    v.noise({ t: c, d: 0.4, g: 0.85, type: 'lowpass', f: 3200, f1: 300 });
    for (let i = 0; i < 9; i++) {
      const at = c + rnd(0.01, 0.45);
      v.tone({ type: 'triangle', f: rnd(240, 900), t: at, a: 0.001, d: rnd(0.03, 0.09), g: rnd(0.12, 0.34) });
      v.noise({ t: at, d: 0.02, g: 0.3, f: rnd(1200, 3500), q: 2 });
    }
  }],
  spark: [0.65, 0.35, (v, t) => {
    [86, 90, 93, 98, 102].forEach((m, i) => {
      v.tone({ f: mtof(m), t: t + i * 0.035, a: 0.002, d: 0.28, g: 0.22 });
    });
    v.noise({ t, a: 0.08, d: 0.25, g: 0.2, type: 'highpass', f: 7500 });
  }],
  good: [0.75, 0.15, (v, t) => {
    v.tone({ type: 'triangle', f: mtof(74), t, d: 0.12, g: 0.55 });
    v.tone({ type: 'triangle', f: mtof(81), t: t + 0.08, d: 0.22, g: 0.55 });
    v.noise({ t, d: 0.025, g: 0.3, f: 2400, q: 1.5 });
  }],
  perfect: [0.7, 0.35, (v, t) => {
    [74, 78, 81, 86].forEach((m, i) => {
      v.tone({ type: 'triangle', f: mtof(m), t: t + i * 0.055, d: i === 3 ? 0.55 : 0.14, g: 0.45 });
      v.tone({ f: mtof(m + 12), t: t + i * 0.055, d: i === 3 ? 0.45 : 0.1, g: 0.18 });
    });
    bellStrike(v, t + 0.17, mtof(86), 0.12, 0.7);
    v.noise({ t: t + 0.17, a: 0.02, d: 0.4, g: 0.18, type: 'highpass', f: 7000 });
  }],
  miss: [0.6, 0.05, (v, t) => {
    const lp = v.filter('lowpass', 900, 3, v.out);
    lp.frequency.setValueAtTime(1100 * v.p, t);
    lp.frequency.exponentialRampToValueAtTime(260 * v.p, t + 0.36);
    v.tone({ type: 'sawtooth', f: mtof(53), t, a: 0.008, hold: 0.07, d: 0.06, g: 0.45, dest: lp });
    v.tone({ type: 'sawtooth', f: mtof(47), f1: mtof(44), t: t + 0.15, a: 0.008, hold: 0.1, d: 0.17, g: 0.5, dest: lp });
    v.tone({ type: 'square', f: mtof(35), f1: mtof(32), t: t + 0.15, d: 0.25, g: 0.16, dest: lp });
  }],
  hit1: [2.2, 0.05, (v, t) => {
    v.tone({ f: 230, f1: 80, t, a: 0.001, d: 0.1, g: 0.8 });
    v.noise({ t, a: 0.001, d: 0.05, g: 0.8, f: 1900, q: 0.8 });
  }],
  hit2: [1.8, 0.15, (v, t) => {
    v.tone({ f: 180, f1: 52, t, a: 0.001, d: 0.22, g: 1 });
    v.noise({ t, a: 0.001, d: 0.11, g: 0.9, type: 'lowpass', f: 3800, f1: 600 });
    v.tone({ type: 'triangle', f: 540, f1: 250, t, d: 0.14, g: 0.4 });
  }],
  hit3: [1, 0.3, (v, t) => {
    v.noise({ t, a: 0.001, d: 0.05, g: 1, type: 'highpass', f: 1800 });
    v.tone({ f: 140, f1: 34, glide: 0.45, t, a: 0.001, hold: 0.08, d: 0.75, g: 1.1 });
    v.noise({ t, a: 0.002, d: 0.45, g: 0.9, type: 'lowpass', f: 2600, f1: 140 });
    const dr = v.shaper(4, v.out);
    v.tone({ type: 'triangle', f: 210, f1: 48, t, d: 0.3, g: 0.5, dest: dr });
    const b = v.tone({ f: 420, f1: 130, t: t + 0.06, d: 0.4, g: 0.28 });
    v.lfo(17, 55, b.frequency, t + 0.06, 0.42);
  }],
  block: [1.2, 0.2, (v, t) => {
    v.noise({ t, a: 0.001, d: 0.035, g: 0.7, f: 1400, q: 0.7 });
    v.tone({ f: 1320, t, a: 0.001, d: 0.2, g: 0.28 });
    v.tone({ f: 1975, t, a: 0.001, d: 0.15, g: 0.2 });
    v.tone({ f: 310, f1: 360, t, d: 0.09, g: 0.45 });
  }],
  whoosh: [0.65, 0.1, (v, t) => {
    const f = v.noise({ t, a: 0.13, d: 0.2, g: 1.1, f: 320, q: 1.5 });
    f.frequency.setValueAtTime(320 * v.p, t);
    f.frequency.exponentialRampToValueAtTime(3800 * v.p, t + 0.15);
    f.frequency.exponentialRampToValueAtTime(600 * v.p, t + 0.34);
  }],
  charge: [0.55, 0.2, (v, t) => {
    const len = 0.9;
    const swell = v.gain(0);
    swell.gain.setValueAtTime(0.05, t);
    swell.gain.exponentialRampToValueAtTime(1, t + len - 0.04);
    swell.gain.linearRampToValueAtTime(0, t + len + 0.03);
    swell.connect(v.out);
    const trem = v.gain(0.7);
    trem.connect(swell);
    const l = v.lfo(7, 0.3, trem.gain, t, len + 0.05);
    l.frequency.linearRampToValueAtTime(34, t + len);
    const lp = v.filter('lowpass', 500, 4, trem);
    lp.frequency.exponentialRampToValueAtTime(6000 * v.p, t + len);
    for (const [f, det] of [[73.4, -8], [73.4, 9], [110, 0]]) {
      const o = v.osc('sawtooth', f, t, len + 0.05);
      o.detune.value = det;
      o.frequency.exponentialRampToValueAtTime(f * 6 * v.p, t + len);
      const g = v.gain(0.26);
      o.connect(g).connect(lp);
    }
    const n = v.noiseSrc(t, len + 0.05);
    const bp = v.filter('bandpass', 500, 1.2, trem);
    bp.frequency.exponentialRampToValueAtTime(7000 * v.p, t + len);
    n.connect(bp);
  }],
  mog: [0.95, 0.25, (v, t) => {
    // Impact
    v.noise({ t, a: 0.001, d: 0.07, g: 0.8, type: 'highpass', f: 1500 });
    v.noise({ t, a: 0.002, d: 0.7, g: 0.55, type: 'lowpass', f: 1800, f1: 90 });
    // Sub drop
    v.tone({ f: 150, f1: 36, glide: 0.35, t, a: 0.002, hold: 0.55, d: 1.3, g: 0.95 });
    v.tone({ f: 58, f1: 31, t, a: 0.01, hold: 0.3, d: 1.2, g: 0.4 });
    const dr = v.shaper(3, v.out);
    v.tone({ type: 'triangle', f: 147, f1: 72, glide: 0.3, t, d: 0.7, g: 0.26, dest: dr });
    // Brass stab
    for (const m of [50, 57, 62, 66, 69]) brass(v, t + 0.02, m, 0.34, 0.14);
    for (const m of [51, 58, 63, 67]) brass(v, t + 0.46, m, 0.1, 0.09);
    for (const m of [50, 57, 62, 66, 74]) brass(v, t + 0.62, m, 0.8, 0.12);
    // The room loses it
    crowd(v, { t: t + 0.16, dur: 1.9, g: 0.62, vowel: 'oh', to: 'oo', voices: 14, contour: [0.85, 1.2, 0.86], attack: 0.18, breath: 0.35 });
  }],
  ooh: [0.7, 0.35, (v, t) => {
    crowd(v, { t, dur: 1.2, g: 0.6, vowel: 'oo', to: 'oh', voices: 11, contour: [0.9, 1.18, 0.9], attack: 0.15 });
  }],
  cheer: [0.65, 0.35, (v, t) => {
    crowd(v, { t, dur: 2.1, g: 0.42, vowel: 'ah', to: 'eh', voices: 10, contour: [1, 1.45, 1.3], attack: 0.2, breath: 0.6 });
    crowd(v, { t: t + 0.12, dur: 1.8, g: 0.3, vowel: 'eh', to: 'ah', voices: 7, contour: [1.2, 1.7, 1.4], attack: 0.25, breath: 0.5 });
    v.noise({ t, a: 0.3, hold: 0.7, d: 1.1, g: 0.2, f: 2200, q: 0.5 });
    // Scattered claps
    for (let i = 0; i < 26; i++) {
      v.noise({ t: t + rnd(0.05, 1.8), a: 0.001, d: 0.02, g: rnd(0.12, 0.3), f: rnd(1000, 2600), q: 1.5 });
    }
  }],
  gasp: [0.8, 0.3, (v, t) => {
    crowd(v, { t, dur: 0.55, g: 0.4, vowel: 'eh', to: 'ah', voices: 7, contour: [1, 1.5, 1.75], attack: 0.3, breath: 1.4 });
    v.noise({ t, a: 0.32, d: 0.1, g: 0.55, f: 900, f1: 3600, q: 1.1 });
  }],
  whistle: [0.4, 0.15, (v, t) => {
    for (const [dt, hold] of [[0, 0.1], [0.19, 0.34]]) {
      for (const [f, g] of [[2350, 0.4], [2790, 0.2]]) {
        const o = v.tone({ f: f * 0.93, f1: f, glide: 0.04, t: t + dt, a: 0.012, hold, d: 0.07, g });
        v.lfo(34, 110, o.frequency, t + dt, hold + 0.1); // the pea
      }
      v.noise({ t: t + dt, a: 0.012, hold, d: 0.07, g: 0.16, f: 2500, q: 2 });
    }
  }],
  buzz: [0.6, 0, (v, t) => {
    for (const dt of [0, 0.34]) {
      const env = v.env(t + dt, 0.02, 0.19, 0.04, 0.6);
      const am = v.gain(0.65);
      am.connect(env);
      v.lfo(27, 0.35, am.gain, t + dt, 0.27);
      const lp = v.filter('lowpass', 750, 2, am);
      v.osc('square', 158, t + dt, 0.27).connect(lp);
      v.osc('sawtooth', 161, t + dt, 0.27).connect(lp);
    }
  }],
  match: [0.5, 0.35, (v, t) => {
    [[81, 0], [86, 0.13], [90, 0.26]].forEach(([m, dt], i) => {
      const d = i === 2 ? 0.8 : 0.3;
      v.tone({ f: mtof(m), t: t + dt, d, g: 0.45 });
      v.tone({ f: mtof(m) * 2.76, t: t + dt, d: d * 0.35, g: 0.1 });
      v.tone({ type: 'triangle', f: mtof(m - 12), t: t + dt, d: d * 0.6, g: 0.16 });
    });
  }],
  win: [0.6, 0.25, (v, t) => {
    const hits: [number, number[], number][] = [
      [0, [62, 66], 0.1], [0.16, [62, 66], 0.1], [0.32, [62, 69], 0.1], [0.48, [66, 69, 74], 0.34],
      [0.96, [67, 70, 75], 0.2], [1.22, [66, 69, 74], 0.2], [1.5, [50, 62, 66, 69, 74], 1.05],
    ];
    for (const [dt, notes, len] of hits) for (const m of notes) brass(v, t + dt, m, len, 0.42 / (notes.length + 1));
    for (const dt of [0, 0.48, 0.96, 1.5]) dum(v, t + dt, 0.55);
    for (const dt of [0.16, 0.32, 0.72, 1.1, 1.22, 1.36]) tek(v, t + dt, 0.36);
    v.noise({ t: t + 1.5, d: 1, g: 0.22, type: 'highpass', f: 6000 });
  }],
  lose: [0.6, 0.2, (v, t) => {
    const notes: [number, number, number][] = [[0, 58, 0.3], [0.4, 57, 0.3], [0.8, 56, 0.3], [1.2, 55, 1.15]];
    for (const [dt, m, len] of notes) {
      const env = v.env(t + dt, 0.03, len * 0.6, len * 0.4 + 0.06, 0.5);
      const wah = v.filter('lowpass', 300, 5, env);
      wah.frequency.setValueAtTime(280 * v.p, t + dt);
      wah.frequency.linearRampToValueAtTime(1500 * v.p, t + dt + 0.13);
      wah.frequency.exponentialRampToValueAtTime(350 * v.p, t + dt + len);
      for (const det of [-7, 7]) {
        const o = v.osc('sawtooth', mtof(m), t + dt, len + 0.12);
        o.detune.value = det;
        if (len > 1) {
          v.lfo(5.5, mtof(m) * 0.025, o.frequency, t + dt + 0.25, len - 0.2);
          o.frequency.setTargetAtTime(mtof(m - 2) * v.p, t + dt + 0.6, 0.3);
        }
        o.connect(wah);
      }
    }
    dum(v, t + 1.2, 0.4);
  }],
  stamp: [1.5, 0.12, (v, t) => {
    v.tone({ f: 135, f1: 52, t, a: 0.001, d: 0.17, g: 1 });
    v.noise({ t, a: 0.001, d: 0.07, g: 0.9, type: 'lowpass', f: 950 });
    v.noise({ t: t + 0.012, a: 0.001, d: 0.02, g: 0.45, f: 3000, q: 1 });
  }],
};

// ---------------------------------------------------------------------------
// Music: composition
// ---------------------------------------------------------------------------

/** D hijaz: D Eb F# G A Bb C. Degree 0 = D. */
const SCALE = [0, 1, 4, 5, 7, 8, 10];
function degToMidi(deg: number, root: number): number {
  return root + 12 * Math.floor(deg / 7) + SCALE[((deg % 7) + 7) % 7];
}

interface Note {
  step: number;
  deg: number;
  len: number;
  /** '' plain, '^' grace from above, '~' long with trill/vibrato */
  orn: string;
}

/** "step:degree:length[^~]" in sixteenths, one string per bar. */
function parse(bars: string[]): Note[][] {
  return bars.map((bar) =>
    bar.split(' ').filter(Boolean).map((tok) => {
      const orn = /[\^~]$/.test(tok) ? tok.slice(-1) : '';
      const [step, deg, len] = (orn ? tok.slice(0, -1) : tok).split(':').map(Number);
      return { step, deg, len, orn };
    }),
  );
}

interface Section {
  lead: Note[][] | null;
  /** bass root degree per bar */
  roots: number[];
}
interface Song {
  bpm: number;
  swing: number;
  form: Section[];
  bass: Note[][];
  voice: 'reed' | 'pluck';
  /** lead transposition in semitones, per section index */
  octave: number[];
  leadGain: number;
}

const TITLE_A = parse([
  '0:0:2 3:2:1 4:3:2 6:4:4^ 12:3:2 14:2:2',
  '0:3:3 4:2:2 6:1:2 8:0:6~',
  '0:1:2 3:3:1 4:4:2 6:5:4^ 12:4:2 14:3:2',
  '0:4:3 4:3:1 5:2:1 6:1:2 8:2:2 10:0:4',
  '0:3:2 2:4:2 4:5:2 6:6:2 8:7:6~',
  '0:7:2 3:6:1 4:5:2 6:4:4 12:5:2 14:4:2',
  '0:3:2 2:5:2 4:4:2 6:3:2 8:2:2 10:1:2 12:3:4^',
  '0:2:2 2:1:2 4:0:8~',
]);
const TITLE_B = parse([
  '0:7:3 3:7:1 4:6:2 6:5:2 8:4:6~',
  '0:5:2 2:4:2 4:3:4 8:4:2 10:5:2 12:4:4^',
  '0:4:2 3:2:1 4:4:2 6:7:4 12:6:2 14:5:2',
  '0:4:8~ 10:2:2 12:3:2 14:4:2',
  '0:6:3 3:5:1 4:4:2 6:3:2 8:6:4^',
  '0:5:2 2:6:2 4:5:2 6:4:2 8:3:6',
  '0:8:2 2:7:2 4:6:2 6:5:2 8:4:2 10:3:2 12:2:2 14:1:2',
  '0:0:4 6:4:2 8:7:6~',
]);
const BOOTH_A = parse([
  '0:4:2 6:3:2 8:2:4', '10:1:2 12:0:4', '0:-1:2 4:1:2 8:2:2 10:3:2', '0:1:6',
  '4:3:2 6:4:2 8:5:4 14:4:2', '0:3:2 2:2:2 4:1:4', '8:2:2 10:1:2 12:0:4', '',
]);
const BOOTH_B = parse([
  '0:7:4 8:5:2 10:4:2', '0:5:2 4:4:2 6:3:6', '0:4:2 2:2:2 8:4:6', '12:3:2 14:2:2',
  '0:1:2 4:3:2 8:5:2 12:4:4', '0:3:6', '0:2:2 3:1:1 4:0:6', '10:-3:2 12:-1:2 14:1:2',
]);
const FIGHT_A = parse([
  '0:0:2 2:0:1 3:2:1 4:3:2 6:4:2 10:4:2 12:5:2 14:4:2',
  '0:3:2 2:2:2 4:3:2 6:2:1 7:1:1 8:0:4',
  '0:1:2 2:1:1 3:3:1 4:4:2 6:5:2 10:5:2 12:6:2 14:5:2',
  '0:4:6~ 8:2:2 10:3:2 12:4:4^',
  '0:7:2 3:7:1 4:6:2 6:5:2 8:4:2 10:5:2 12:4:2 14:3:2',
  '0:2:2 2:3:2 4:4:4 8:3:2 10:2:2 12:1:4',
  '0:6:2 2:5:2 4:4:2 6:3:2 8:6:2 10:5:2 12:4:2 14:3:2',
  '0:2:2 2:1:2 4:0:4 12:0:1 13:0:1 14:4:2',
]);
const FIGHT_B = parse([
  '0:7:6^ 6:6:2 8:7:2 10:8:2 12:7:4',
  '0:6:2 2:5:2 4:6:2 6:5:2 8:4:8~',
  '0:9:4~ 4:8:2 6:7:2 8:6:2 10:7:2 12:4:4',
  '0:4:2 2:5:1 3:4:1 4:3:2 6:2:2 8:4:6',
  '0:8:2 3:8:1 4:7:2 6:6:2 8:5:4 12:6:4',
  '0:5:2 2:4:2 4:3:2 6:5:2 8:4:2 10:3:2 12:2:2 14:1:2',
  '0:0:2 2:2:2 4:4:2 6:7:2 8:9:2 10:8:2 12:7:4',
  '0:7:8~',
]);
const BOSS_A = parse([
  '0:0:6 6:1:2 8:0:8~',
  '0:2:4 4:1:4 8:0:4 14:-1:2',
  '0:0:6 6:1:2 8:2:2 10:3:2 12:4:4^',
  '0:5:6 6:4:2 8:3:4 12:1:4',
  '0:4:3 3:4:3 6:5:2 8:4:8~',
  '0:3:2 2:2:2 4:1:2 6:2:2 8:0:6',
  '0:-1:4 4:1:4 8:3:4 12:5:4',
  '0:5:2 2:4:2 4:3:2 6:2:2 8:1:8~',
]);
const BOSS_B = parse([
  '0:7:2 3:7:1 4:8:2 6:7:2 8:5:4 12:4:4',
  '0:5:2 2:4:2 4:5:2 6:8:2 8:7:8~',
  '0:4:2 3:4:1 4:5:2 6:4:2 8:3:2 10:2:2 12:1:4',
  '0:2:4 4:3:4 8:4:8^',
  '0:9:2 2:8:2 4:7:4 8:8:2 10:7:2 12:6:4',
  '0:6:2 2:5:2 4:4:4 8:5:2 10:4:2 12:3:4',
  '0:2:2 2:3:2 4:2:2 6:1:2 8:2:2 10:1:2 12:0:2 14:-1:2',
  '0:0:4 4:1:4 8:0:8~',
]);

const SONGS: Record<TrackName, Song> = {
  title: {
    bpm: 96, swing: 0.16, voice: 'reed', leadGain: 1, octave: [0, 0],
    form: [
      { lead: TITLE_A, roots: [0, 0, 1, 0, 3, 3, 1, 0] },
      { lead: TITLE_B, roots: [3, 3, 0, 0, 6, 6, 1, 0] },
    ],
    bass: parse(['0:0:6 7:0:1 8:0:3 12:4:2 14:7:2', '0:0:3 6:0:2 8:0:6']),
  },
  booth: {
    bpm: 88, swing: 0.2, voice: 'pluck', leadGain: 0.8, octave: [0, 0, 0, 0],
    form: [
      { lead: BOOTH_A, roots: [0, 0, 6, 6, 3, 1, 0, 0] },
      { lead: null, roots: [0, 0, 0, 0, 6, 6, 0, 0] },
      { lead: BOOTH_B, roots: [3, 3, 0, 0, 1, 1, 0, 0] },
      { lead: null, roots: [3, 3, 0, 0, 1, 1, 0, 0] },
    ],
    bass: parse(['0:0:7 8:0:6', '0:0:6 10:4:2 12:0:3']),
  },
  fight: {
    bpm: 118, swing: 0.08, voice: 'reed', leadGain: 0.95, octave: [0, 0, 0, 0],
    form: [
      { lead: FIGHT_A, roots: [0, 0, 1, 0, 0, 0, 6, 0] },
      { lead: FIGHT_A, roots: [0, 0, 1, 0, 0, 0, 6, 0] },
      { lead: FIGHT_B, roots: [3, 3, 0, 0, 1, 1, 0, 0] },
      { lead: null, roots: [0, 0, 1, 1, 0, 0, 6, 1] },
    ],
    bass: parse(['0:0:2 3:0:2 6:7:2 8:0:2 11:0:2 14:4:2', '0:0:2 3:0:2 6:7:2 8:0:4 12:1:2 14:0:2']),
  },
  boss: {
    bpm: 132, swing: 0.04, voice: 'reed', leadGain: 0.95, octave: [-12, 0, -12, 0],
    form: [
      { lead: BOSS_A, roots: [0, 0, 0, 1, 0, 0, 6, 1] },
      { lead: BOSS_B, roots: [0, 0, 1, 0, 3, 3, 1, 0] },
      { lead: BOSS_A, roots: [0, 0, 0, 1, 0, 0, 6, 1] },
      { lead: null, roots: [0, 0, 1, 1, 0, 0, 1, 1] },
    ],
    bass: parse(['0:0:3 3:0:3 6:1:2 8:0:3 11:0:3 14:1:2', '0:0:6 6:0:2 8:0:2 10:0:2 12:5:2 14:1:2']),
  },
};

// ---------------------------------------------------------------------------
// Music: playback
// ---------------------------------------------------------------------------

interface Player {
  name: TrackName;
  song: Song;
  step: number;
  next: number;
  stepDur: number;
  /** crossfade gain */
  out: GainNode;
  drums: GainNode;
  hats: GainNode;
  perc: GainNode;
  lead: GainNode;
  reedIn: GainNode;
  pluckIn: GainNode;
  bassIn: GainNode;
  nodes: AudioNode[];
  lastBass: number;
  /** stop scheduling at this time (set when fading out) */
  until: number;
}

const layerLevels = (v: number) => ({
  hats: clamp01((v - 0.15) / 0.3),
  lead: clamp01(v / 0.3),
  perc: clamp01((v - 0.5) / 0.3),
});

function createPlayer(rig: Rig, name: TrackName, at: number, intensity: number): Player {
  const { ctx } = rig;
  const nodes: AudioNode[] = [];
  const gain = (v: number, dest: AudioNode) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(dest);
    nodes.push(g);
    return g;
  };
  const filt = (type: BiquadFilterType, f: number, q: number, dest: AudioNode) => {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.connect(dest);
    nodes.push(n);
    return n;
  };
  const song = SONGS[name];
  const lv = layerLevels(intensity);
  const out = gain(1, rig.musicIn);
  const drums = gain(1, out);
  const hats = gain(lv.hats, out);
  const perc = gain(lv.perc, out);
  const lead = gain(lv.lead, out);
  // the reverb return skips the music level, so keep this send small
  lead.connect(gain(0.08, rig.reverb));

  // Reed formants: two resonances plus a little of the dulled raw tone.
  const reedIn = ctx.createGain();
  nodes.push(reedIn);
  reedIn.connect(filt('bandpass', 1150, 2.2, gain(1.5, lead)));
  reedIn.connect(filt('bandpass', 2700, 3.5, gain(0.8, lead)));
  reedIn.connect(filt('lowpass', 900, 0.7, gain(0.35, lead)));
  const pluckIn = gain(1, lead);

  const bassOut = gain(0.4, out);
  const shaper = ctx.createWaveShaper();
  shaper.curve = driveCurve(2.2);
  shaper.connect(filt('lowpass', 900, 0.7, bassOut));
  nodes.push(shaper);
  const bassIn = gain(1, shaper);

  return {
    name, song, step: 0, next: at, stepDur: 60 / song.bpm / 4,
    out, drums, hats, perc, lead, reedIn, pluckIn, bassIn, nodes,
    lastBass: 0, until: Infinity,
  };
}

function reedNote(v: Voice, t: number, midi: number, dur: number, g: number, orn: string, dest: AudioNode): void {
  const f = mtof(midi);
  const len = dur + 0.06;
  const env = v.env(t, 0.025, Math.max(0.01, dur - 0.05), 0.08, g, dest);
  for (const [type, det, lv] of [['sawtooth', -6, 0.6], ['square', 7, 0.35]] as const) {
    const o = v.osc(type, f, t, len + 0.06);
    o.detune.value = det;
    if (orn === '^') {
      o.frequency.setValueAtTime(mtof(midi + 2), t);
      o.frequency.setValueAtTime(mtof(midi + 2), t + 0.045);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.075);
    } else {
      o.frequency.setValueAtTime(f * 0.975, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    }
    if (orn === '~' && dur > 0.3) {
      // quick mordent, then vibrato
      o.frequency.setValueAtTime(f, t + 0.07);
      o.frequency.setValueAtTime(f * 1.07, t + 0.11);
      o.frequency.setValueAtTime(f, t + 0.15);
    }
    if (dur > 0.22) v.lfo(5.8, f * (orn === '~' ? 0.02 : 0.009), o.frequency, t + 0.16, len - 0.16);
    const og = v.gain(lv);
    o.connect(og).connect(env);
  }
}

function pluckNote(v: Voice, t: number, midi: number, dur: number, g: number, orn: string, dest: AudioNode): void {
  const f = mtof(midi);
  const pluck = (at: number, fr: number, amp: number, decay: number) => {
    const lp = v.filter('lowpass', Math.min(fr * 10, 9000), 0.9);
    lp.frequency.setValueAtTime(Math.min(fr * 10, 9000), at);
    lp.frequency.exponentialRampToValueAtTime(fr * 1.5, at + decay * 0.6);
    lp.connect(v.env(at, 0.003, 0, decay, amp, dest));
    for (const det of [-5, 6]) {
      const o = v.osc('sawtooth', fr, at, decay + 0.03);
      o.detune.value = det;
      o.connect(lp);
    }
  };
  if (orn === '^') pluck(t - 0.001, mtof(midi + 2), g * 0.5, 0.07);
  pluck(orn === '^' ? t + 0.05 : t, f, g, Math.min(0.9, dur + 0.3));
  // qanun tremolo on long notes
  if (orn === '~') for (let at = 0.11, i = 0; at < dur - 0.05; at += 0.095, i++) pluck(t + at, f, g * (i % 2 ? 0.45 : 0.6), 0.2);
}

function bassNote(v: Voice, t: number, from: number, to: number, dur: number, g: number, dest: AudioNode): void {
  const o = v.osc('sine', to, t, dur + 0.14);
  if (from && from !== to) {
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + 0.07);
  } else {
    o.frequency.setValueAtTime(to * 1.9, t);
    o.frequency.exponentialRampToValueAtTime(to, t + 0.035);
  }
  const env = v.env(t, 0.006, dur * 0.45, dur * 0.55 + 0.08, g, dest);
  o.connect(env);
}

function scheduleStep(rig: Rig, pl: Player, intensity: number): void {
  const { song, stepDur } = pl;
  const s = pl.step % 16;
  const barAll = Math.floor(pl.step / 16);
  const secAll = Math.floor(barAll / 8);
  const secIdx = secAll % song.form.length;
  const sec = song.form[secIdx];
  const cycle = Math.floor(secAll / song.form.length);
  const bar = barAll % 8;
  const name = pl.name;
  const t = pl.next + (s % 2 ? song.swing * stepDur : 0);
  const jt = () => t + rnd(0, 0.006);
  const vel = (x: number) => x * rnd(0.88, 1.1);
  const lv = layerLevels(intensity);

  if (rig.musicVoices.size >= MAX_MUSIC_VOICES) return;
  const v = new Voice(rig, rig.musicVoices, pl.out);
  let used = false;
  const use = () => ((used = true), v);
  const calm = name === 'booth';

  // Darbuka: maqsum, D T . T D . T .
  if (s === 0 || s === 8) {
    dum(use(), t, vel(calm ? 0.55 : 0.66), pl.drums);
  } else if (s === 2 || s === 6 || s === 12) {
    tek(use(), jt(), vel(calm ? 0.66 : 1), pl.drums);
  } else {
    // ghost ka
    const fill = bar === 7 && s >= 12;
    const often = s === 4 || s === 10 || s === 14;
    const chance = fill ? 1 : often ? (calm ? 0.55 : 0.95) : calm ? 0.1 : name === 'title' ? 0.3 : 0.55;
    if (Math.random() < chance) ka(use(), jt(), vel(fill ? 0.65 : often ? 0.45 : 0.24), pl.drums);
  }
  if (bar === 7 && s === 15 && !calm) tek(use(), t + stepDur * 0.5, vel(0.55), pl.drums);

  // Modern low end: kick under the dums (boss and fight add push)
  if (!calm) {
    const kicks = name === 'boss' ? [0, 4, 8, 12] : name === 'fight' ? [0, 8, 11] : [0, 8];
    if (kicks.includes(s)) use().tone({ f: 130, f1: 46, glide: 0.08, t, a: 0.001, d: 0.19, g: s === 11 ? 0.28 : 0.46, dest: pl.drums });
  }
  // Backbeat clap
  if ((name === 'fight' || name === 'boss') ? s === 4 || s === 12 : lv.perc > 0 && s === 12) {
    for (const d of [0, 0.011, 0.023]) {
      use().noise({ t: t + d, a: 0.001, d: d > 0.02 ? 0.12 : 0.012, g: 0.5, f: 1500, q: 1.1, dest: pl.drums });
    }
  }
  // Hats
  if (lv.hats > 0 && (calm ? s % 4 === 2 : s % 2 === 0 || name === 'fight' || name === 'boss')) {
    const open = s === 14 && bar % 2 === 1 && !calm;
    use().noise({
      t: jt(), a: 0.001, d: open ? 0.14 : 0.032, type: 'highpass', f: 8000,
      g: vel(s % 4 === 2 ? 0.34 : s % 2 ? 0.12 : 0.2), dest: pl.hats,
    });
  }
  // Extra percussion: riq jingles + low frame drum answers
  if (lv.perc > 0) {
    if (s % 2 === 0) use().noise({ t: jt(), a: 0.008, d: 0.07, g: vel(s % 4 === 2 ? 0.3 : 0.16), f: 6400, q: 2.5, dest: pl.perc });
    if (s === 7 || s === 15) use().tone({ f: 250, f1: 175, t, d: 0.12, g: vel(0.28), dest: pl.perc });
  }

  // 808 bass
  const root = sec.roots[bar];
  for (const n of song.bass[barAll % song.bass.length]) {
    if (n.step !== s) continue;
    // keep the sub between C2 and Bb2
    let midi = degToMidi(root + n.deg, 38);
    if (degToMidi(root, 38) > 46) midi -= 12;
    const f = mtof(midi);
    bassNote(use(), t, pl.lastBass, f, n.len * stepDur, calm ? 0.55 : 0.72, pl.bassIn);
    pl.lastBass = f;
  }

  // Lead
  if (sec.lead && lv.lead > 0) {
    // later loops of the title hand the first tune to the qanun
    const voice = name === 'title' && cycle % 2 === 1 && secIdx === 0 ? 'pluck' : song.voice;
    for (const n of sec.lead[bar]) {
      if (n.step !== s) continue;
      const midi = degToMidi(n.deg, 62) + song.octave[secIdx];
      const dur = n.len * stepDur * 0.92;
      if (voice === 'reed') reedNote(use(), t, midi, dur, vel(0.26 * song.leadGain), n.orn, pl.reedIn);
      else pluckNote(use(), t, midi, dur, vel(0.26 * song.leadGain), n.orn, pl.pluckIn);
    }
  } else if (!sec.lead && calm && lv.lead > 0 && bar % 4 === 3 && (s === 12 || s === 14)) {
    // booth breathing bars: a tiny qanun pickup
    pluckNote(use(), t, degToMidi(root + (s === 12 ? 4 : 2), 62), stepDur * 2, 0.13, '', pl.pluckIn);
  }

  // Breaks: brass stabs in fight, qanun ostinato and dark drone in boss
  if (name === 'fight' && !sec.lead && (s === 0 || s === 11) && bar % 2 === 0) {
    for (const d of [0, 4]) brass(use(), t, degToMidi(root + d, 50), stepDur * 2, 0.13, pl.lead);
  }
  if (name === 'boss') {
    if (s === 0) {
      const lp = use().filter('lowpass', 420, 2, pl.drums);
      const env = v.env(t, 0.08, stepDur * 12, stepDur * 4, 0.07, lp);
      for (const det of [-14, 13]) {
        const o = v.osc('sawtooth', mtof(degToMidi(root, 38)), t, stepDur * 16 + 0.15);
        o.detune.value = det;
        o.connect(env);
      }
    }
    if ((!sec.lead || lv.perc > 0.5) && s % 2 === 0) {
      const d = [0, 4, 1, 4, 0, 4, 2, 1][s / 2];
      pluckNote(use(), t, degToMidi(d, 50), stepDur, sec.lead ? 0.08 : 0.15, '', pl.pluckIn);
    }
  }

  if (!used) {
    v.out.disconnect();
    rig.musicVoices.delete(v);
  }
}

// ---------------------------------------------------------------------------
// Hum (continuous tone for hold minigames)
// ---------------------------------------------------------------------------

interface Hum {
  set(v: number): void;
  stop(): void;
}

function createHum(rig: Rig, kind: HumKind): Hum {
  const { ctx } = rig;
  const nodes: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];
  const now = ctx.currentTime;
  const gain = (v: number, dest?: AudioNode | AudioParam) => {
    const g = ctx.createGain();
    g.gain.value = v;
    if (dest) g.connect(dest as AudioNode);
    nodes.push(g);
    return g;
  };
  const osc = (type: OscillatorType, f: number, dest: AudioNode) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(dest);
    o.start();
    nodes.push(o);
    sources.push(o);
    return o;
  };
  const filt = (type: BiquadFilterType, f: number, q: number, dest: AudioNode) => {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.connect(dest);
    nodes.push(n);
    return n;
  };
  const master = gain(0, rig.sfx);
  master.gain.setValueAtTime(0, now);
  master.gain.setTargetAtTime(1, now, 0.04);
  const trem = gain(0.8, master);
  const lfo = osc('sine', 6, gain(0.2, trem.gain as unknown as AudioParam));

  const params: [AudioParam, (v: number) => number][] = [[lfo.frequency, (v) => 4 + v * 10]];
  const hz = (base: number, oct: number) => (v: number) => base * Math.pow(2, v * oct);

  if (kind === 'rise') {
    const lp = filt('lowpass', 400, 4, gain(0.16, trem));
    params.push([osc('sawtooth', 110, lp).frequency, hz(110, 2)]);
    params.push([osc('square', 110.8, lp).frequency, hz(110.8, 2)]);
    params.push([osc('sine', 220, gain(0.1, trem)).frequency, hz(220, 2)]);
    params.push([lp.frequency, hz(380, 3.5)]);
  } else if (kind === 'air') {
    const src = ctx.createBufferSource();
    src.buffer = rig.noise;
    src.loop = true;
    const bp = filt('bandpass', 500, 2.5, gain(0.6, trem));
    src.connect(bp);
    src.start();
    nodes.push(src);
    sources.push(src);
    params.push([bp.frequency, hz(450, 2.8)]);
    params.push([osc('triangle', 130, gain(0.09, trem)).frequency, hz(130, 1.8)]);
  } else {
    const out = gain(0.11, trem);
    params.push([osc('sine', mtof(74), out).frequency, hz(mtof(74), 1.3)]);
    params.push([osc('sine', mtof(81) + 3, gain(0.6, out)).frequency, hz(mtof(81) + 3, 1.3)]);
    params.push([osc('triangle', mtof(86) + 7, gain(0.25, out)).frequency, hz(mtof(86) + 7, 1.3)]);
  }

  return {
    set(v: number) {
      const x = clamp01(v);
      const t = ctx.currentTime;
      for (const [p, f] of params) p.setTargetAtTime(f(x), t, 0.04);
    },
    stop() {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(0, t, 0.025);
      sources[0].onended = () => nodes.forEach((n) => n.disconnect());
      for (const s of sources) s.stop(t + 0.18);
    },
  };
}

// ---------------------------------------------------------------------------
// Engine state and public API
// ---------------------------------------------------------------------------

let rig: Rig | null = null;
let muted: boolean | null = null;
let unlockedAt = -1e9;
let listening = false;
let timer: ReturnType<typeof setInterval> | null = null;
let wanted: Track = 'none';
let players: Player[] = []; // fading-out players plus, last, the current one
let current: Player | null = null;
let level = 0.5;
const hums = new Map<HumKind, Hum>();

const isHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function isMuted(): boolean {
  if (muted === null) {
    try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { muted = false; }
  }
  return muted;
}

/** Audio can be scheduled right now (or is just about to resume after a gesture). */
function ready(): Rig | null {
  if (!rig || isHidden()) return null;
  if (rig.ctx.state !== 'running' && nowMs() - unlockedAt > 600) return null;
  return rig;
}

function resumeCtx(): void {
  if (rig && rig.ctx.state !== 'running') void rig.ctx.resume()?.catch(() => {});
}

function fadeOut(pl: Player, at: number): void {
  pl.out.gain.setValueAtTime(1, at);
  pl.out.gain.linearRampToValueAtTime(0, at + XFADE);
  pl.until = at + XFADE;
}

function startPlayer(r: Rig, name: TrackName, at: number, fadeFrom: number): void {
  const pl = createPlayer(r, name, at, level);
  pl.out.gain.setValueAtTime(fadeFrom, at);
  pl.out.gain.linearRampToValueAtTime(1, at + XFADE);
  players.push(pl);
  current = pl;
}

function tick(): void {
  const r = rig;
  if (!r) return;
  try {
    const now = r.ctx.currentTime;
    const horizon = now + LOOKAHEAD;
    for (const pl of [...players]) {
      if (now > pl.until + 0.6) {
        for (const n of pl.nodes) n.disconnect();
        players = players.filter((p) => p !== pl);
        continue;
      }
      // Fell behind (throttled timer): skip ahead silently, never burst the backlog.
      if (pl.next < now - 0.02) {
        const missed = Math.ceil((now - pl.next) / pl.stepDur);
        pl.step += missed;
        pl.next += missed * pl.stepDur;
      }
      while (pl.next < horizon && pl.next < pl.until) {
        if (pl === current && wanted !== pl.name && pl.step % 16 === 0) {
          // bar line: hand over
          fadeOut(pl, pl.next);
          current = null;
          if (wanted !== 'none') startPlayer(r, wanted, pl.next, 0.35);
        }
        scheduleStep(r, pl, level);
        pl.step++;
        pl.next += pl.stepDur;
      }
    }
    if (!players.length) stopTimer();
  } catch (e) {
    console.warn('audio scheduler', e);
  }
}

function startTimer(): void {
  if (timer === null && players.length && !isHidden()) timer = setInterval(tick, TICK_MS);
}
function stopTimer(): void {
  if (timer !== null) clearInterval(timer);
  timer = null;
}

function applyMusic(): void {
  const r = rig;
  if (!r) return;
  const now = r.ctx.currentTime;
  if (wanted === 'none') {
    if (current) fadeOut(current, now + 0.02);
    current = null;
  } else if (!current) {
    startPlayer(r, wanted, now + 0.06, 0);
  }
  // otherwise the scheduler swaps at the next bar line
  startTimer();
  tick();
}

function stopHums(): void {
  hums.forEach((h) => h.stop());
  hums.clear();
}

function onVisibility(): void {
  if (!rig) return;
  if (isHidden()) {
    stopTimer();
    stopHums();
    void rig.ctx.suspend()?.catch(() => {});
  } else {
    unlockedAt = nowMs();
    resumeCtx();
    startTimer();
  }
}

export const audio: {
  /** call from any user gesture; safe to call repeatedly; creates/resumes the AudioContext */
  unlock(): void;
  play(s: Sfx, opts?: { pitch?: number; gain?: number; delay?: number }): void;
  /** crossfade ~0.4s, switch on a bar line if something is already playing */
  music(t: Track): void;
  /** 0..1 adds layers live (hats, lead, extra percussion) */
  intensity(v: number): void;
  /** continuous tone for hold-type minigames: v 0..1 raises pitch/brightness. null stops it. kind picks the timbre */
  hum(kind: 'rise' | 'air' | 'light', v: number | null): void;
  /** briefly low-pass + duck the music (used on big hits) */
  duck(ms?: number): void;
  setMuted(m: boolean): void;
  readonly muted: boolean;
} = {
  unlock() {
    try {
      if (typeof window === 'undefined' || isHidden()) return;
      if (!rig || rig.ctx.state === 'closed') {
        const AC: typeof AudioContext | undefined =
          window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        stopTimer();
        players = [];
        current = null;
        hums.clear();
        rig = buildRig(new AC());
        rig.out.gain.value = isMuted() ? 0 : 1;
        // a silent blip inside the gesture wakes up iOS
        const b = rig.ctx.createBufferSource();
        b.buffer = rig.ctx.createBuffer(1, 1, rig.ctx.sampleRate);
        b.connect(rig.ctx.destination);
        b.onended = () => b.disconnect();
        b.start();
        unlockedAt = nowMs();
        resumeCtx();
        applyMusic();
      } else if (rig.ctx.state !== 'running') {
        unlockedAt = nowMs();
        resumeCtx();
        startTimer();
      }
      if (!listening && typeof document !== 'undefined') {
        listening = true;
        document.addEventListener('visibilitychange', onVisibility);
      }
    } catch (e) {
      console.warn('audio unavailable', e);
      rig = null;
    }
  },

  play(s, opts) {
    const r = ready();
    if (!r || isMuted()) return;
    const def = SFX[s];
    if (!def) return;
    try {
      while (r.sfxVoices.size >= MAX_SFX_VOICES) r.sfxVoices.values().next().value!.kill();
      const [lv, wet, recipe] = def;
      const pitch = opts?.pitch && opts.pitch > 0 ? opts.pitch : 1;
      const v = new Voice(r, r.sfxVoices, r.sfx, lv * (opts?.gain ?? 1), pitch);
      if (wet) v.send(wet);
      const t = r.ctx.currentTime + 0.005 + Math.max(0, opts?.delay ?? 0);
      recipe(v, t);
      if (s === 'mog') this.duck(1700 + (opts?.delay ?? 0) * 1000);
      else if (s === 'hit3') this.duck(500 + (opts?.delay ?? 0) * 1000);
    } catch (e) {
      console.warn('audio play', s, e);
    }
  },

  music(t) {
    if (t === wanted) return;
    wanted = t;
    try { applyMusic(); } catch (e) { console.warn('audio music', e); }
  },

  intensity(v) {
    level = clamp01(v);
    if (!rig) return;
    const lv = layerLevels(level);
    const t = rig.ctx.currentTime;
    for (const pl of players) {
      pl.hats.gain.setTargetAtTime(lv.hats, t, 0.08);
      pl.lead.gain.setTargetAtTime(lv.lead, t, 0.15);
      pl.perc.gain.setTargetAtTime(lv.perc, t, 0.08);
    }
  },

  hum(kind, v) {
    try {
      let h = hums.get(kind);
      if (v === null) {
        h?.stop();
        hums.delete(kind);
        return;
      }
      const r = ready();
      if (!r || isMuted()) return;
      if (!h) {
        h = createHum(r, kind);
        hums.set(kind, h);
      }
      h.set(v);
    } catch (e) {
      console.warn('audio hum', e);
    }
  },

  duck(ms = 350) {
    if (!rig) return;
    try {
      const t = rig.ctx.currentTime;
      const end = t + Math.max(0.05, ms / 1000);
      for (const [p, low, high] of [[rig.musicLP.frequency, 450, 18000], [rig.musicDuck.gain, 0.38, 1]] as const) {
        p.cancelScheduledValues(t);
        p.setTargetAtTime(low, t, 0.015);
        p.setTargetAtTime(high, end, 0.12);
      }
    } catch (e) {
      console.warn('audio duck', e);
    }
  },

  setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* private mode */ }
    if (!rig) return;
    if (muted) stopHums();
    rig.out.gain.setTargetAtTime(muted ? 0 : 1, rig.ctx.currentTime, 0.015);
  },

  get muted() {
    return isMuted();
  },
};
