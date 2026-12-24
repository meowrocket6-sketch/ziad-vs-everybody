// node tools/shot.mjs <url> <out.png> [w] [h] [waitMs]   - screenshots a page with system Chrome (full page)
import { chromium } from 'playwright';
const [url, out, w = 1280, h = 800, wait = 400] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text())); p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto(url); await p.waitForFunction(() => window.ready === true, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(+wait);
await p.screenshot({ path: out, fullPage: true }); await b.close();
