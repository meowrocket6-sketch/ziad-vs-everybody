/** Dev-only: renders the favicon (screenshot the canvas). */
import '../src/art/index.ts'; import { ART } from '../src/core/rig.ts'; import { HEAD_SPECS, drawZiadHead, loadHeads } from '../src/art/heads.ts';
await loadHeads('../'); const c = (document.getElementById('i') as HTMLCanvasElement).getContext('2d')!; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fillStyle = '#e23a26'; c.fill(); c.clip(); c.translate(126, 240); c.scale(0.98, 0.98); drawZiadHead(c, 'grin'); ART.eyewear.blues.draw(c, HEAD_SPECS.grin, 0); ART.hat.crown.draw(c, HEAD_SPECS.grin, 0);
(window as unknown as { ready: boolean }).ready = true;
