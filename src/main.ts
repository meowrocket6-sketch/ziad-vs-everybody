import '@fontsource/league-gothic/latin-400.css';
import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/lalezar/arabic-400.css';
import '@fontsource-variable/archivo/index.css';
import './style.css';
import { BACKDROPS } from './art/index.ts';
import { loadHeads } from './art/heads.ts';
import { INK, halftone } from './core/ink.ts';
import { Stage } from './core/stage.ts';
import { audio } from './audio/audio.ts';
import { challenge, title } from './ui/flow.ts';
import { wait } from './ui/dom.ts';

// flat paper with a printed sunburst, used behind the title
BACKDROPS.poster = {
  skyTop: INK.paper, ground: INK.paper,
  far(c) { c.fillStyle = INK.paper; c.fillRect(-1300, -1500, 2600, 1920); for (let i = 0; i < 28; i += 1) { const a = (i / 28) * 6.2832, w = Math.PI / 56; c.beginPath(); c.moveTo(0, -470); c.lineTo(Math.cos(a - w) * 2400, -470 + Math.sin(a - w) * 2400); c.lineTo(Math.cos(a + w) * 2400, -470 + Math.sin(a + w) * 2400); c.closePath(); c.fillStyle = '#f0cf86'; c.fill(); } c.fillStyle = halftone(c, INK.paperDark, 0.2, 14); c.fillRect(-1300, -1500, 2600, 1920); },
  near(c) { c.fillStyle = '#e4b65a'; c.fillRect(-1300, -14, 2600, 440); c.fillStyle = halftone(c, INK.goldDark, 0.24, 13); c.fillRect(-1300, -14, 2600, 440); c.fillStyle = INK.ink; c.fillRect(-1300, -18, 2600, 6); },
};
const boot = document.getElementById('boot')!;
await Promise.race([Promise.all([loadHeads(import.meta.env.BASE_URL), document.fonts.load('20px "League Gothic"'), document.fonts.load('20px "Bowlby One"'), document.fonts.load('20px Lalezar', 'ز')]), wait(6000)]);
const stage = new Stage(document.getElementById('stage') as HTMLCanvasElement);
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) (window as unknown as Record<string, unknown>).__zve = { stage, audio };
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => audio.unlock(), { passive: true, capture: true }); addEventListener('keydown', () => audio.unlock());
boot.classList.add('gone'); setTimeout(() => boot.remove(), 400);
const m = /^#vs=([\w-]+)$/.exec(location.hash);
if (m) { history.replaceState(null, '', location.pathname + location.search); await challenge(stage, m[1]); }
addEventListener('hashchange', () => { if (location.hash.startsWith('#vs=')) location.reload(); });
await title(stage);
