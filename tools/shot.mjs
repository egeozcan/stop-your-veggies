// node tools/shot.mjs "<query>" out.png [WxH]   (needs `npx vite` on :5173)
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const jobs = []; for (let i = 2; i < process.argv.length; i += 3) jobs.push([process.argv[i], process.argv[i + 1], process.argv[i + 2]]);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const work = async () => { for (let j; (j = jobs.shift()); ) await one(j); }; const one = (async ([q, out, sz]) => { const [w, h, dpr = 1] = (sz || '1280x720').split('x').map(Number); const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|Automatic fallback/i.test(m.text())) console.log(out, m.text().slice(0, 900)); }); p.on('pageerror', (e) => { console.log('PE', e.message); p.evaluate('window.ready=1;window.err="PE"').catch(()=>{}); }); await p.goto('http://localhost:5173/viewer.html?' + q); await p.waitForFunction('window.ready', null, { timeout: 280000 }); const e = await p.evaluate('window.err'); if (e) console.log(e); await p.screenshot({ path: out }); console.log('ok', out); await p.close(); });
await Promise.all([work(), work(), work()]);
await b.close();
