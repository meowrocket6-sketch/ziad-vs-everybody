import { audio, type Sfx, type Track } from '../src/audio/audio';

const $ = (id: string) => document.getElementById(id)!;
const button = (parent: string, label: string, fn: () => void) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = () => {
    audio.unlock();
    fn();
  };
  $(parent).append(b);
  return b;
};

const sfx: Sfx[] = [
  'tap', 'select', 'back', 'bell', 'bell3', 'snip', 'camera', 'chisel', 'clunk', 'pump', 'pop', 'creak',
  'timber', 'spark', 'good', 'perfect', 'miss', 'hit1', 'hit2', 'hit3', 'block', 'whoosh', 'charge', 'mog',
  'ooh', 'cheer', 'gasp', 'whistle', 'buzz', 'match', 'win', 'lose', 'stamp',
];
const tracks: Track[] = ['title', 'booth', 'fight', 'boss', 'none'];

for (const t of tracks) button('music', t, () => audio.music(t));
for (const s of sfx) button('sfx', s, () => audio.play(s, { pitch: Number(($('pitch') as HTMLInputElement).value) }));
($('intensity') as HTMLInputElement).oninput = (e) => audio.intensity(Number((e.target as HTMLInputElement).value));

for (const kind of ['rise', 'air', 'light'] as const) {
  const l = document.createElement('label');
  l.textContent = `${kind} `;
  const r = document.createElement('input');
  Object.assign(r, { type: 'range', min: '0', max: '1', step: '0.01', value: '0' });
  r.onpointerdown = () => {
    audio.unlock();
    audio.hum(kind, Number(r.value));
  };
  r.oninput = () => audio.hum(kind, Number(r.value));
  r.onpointerup = r.onpointercancel = () => audio.hum(kind, null);
  l.append(r);
  $('hum').append(l);
}

button('other', 'duck', () => audio.duck());
const mute = button('other', '', () => {
  audio.setMuted(!audio.muted);
  mute.textContent = audio.muted ? 'unmute' : 'mute';
});
mute.textContent = audio.muted ? 'unmute' : 'mute';
