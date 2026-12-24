// Plays every level in a real browser with real drags and taps, using tools/solutions.json.
// Serve the repo on port 8811 first. node tools/play.js [puzzle,puzzle] [device]
const { chromium, devices } = require('playwright'), SOL = require('./solutions.json');
const want = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SOL), dev = process.argv[3] || 'Pixel 7';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(want.map(async id => {
    const p = await (await b.newContext({ ...devices[dev], deviceScaleFactor: 1 })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8811/groundup/'); await p.waitForTimeout(300); const res = [];
    const at = (f, ...a) => p.evaluate(([f, a]) => __gu.map(...__gu.G[f](...a)), [f, a]), snap = () => p.evaluate(() => __gu.G.snap());
    const drag = async (a, z, n) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: n || 6 }); await p.mouse.up(); };
    for (let n = 0; n < 10; n++) {
      const s = SOL[id][n]; await p.evaluate(([id, n]) => __gu.open(id, n), [id, n]); await p.waitForTimeout(60);
      if (id === 'gates') for (const [i, x, y] of s) { const c = (await snap()).pos[i]; await drag(await at('at', i, ...c), await at('at', i, x, y), 14); }
      if (id === 'cars' || id === 'screws' || id === 'pipes') for (const i of s) await p.mouse.click(...await at('at', i));
      if (id === 'van') for (let i = 0; i < s.length; i++) { for (let k = 0; k < s[i][2]; k++) await p.mouse.click(...await at('slot', i)); await drag(await at('slot', i), await at('board', i, ...s[i])); }
      if (id === 'wires' || id === 'paint') for (const q of id === 'paint' ? [s] : s) { await p.mouse.move(...await at('at', q[0])); await p.mouse.down(); for (const c of q.slice(1)) await p.mouse.move(...await at('at', c)); await p.mouse.up(); }
      if (id === 'tangle') for (let i = 0; i < s.length; i++) { const z = await p.evaluate(q => __gu.map(...q), s[i]), a = await at('at', i); if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 1) await drag(a, z); }
      if (id === 'gears') for (let i = 0; i < s.length; i++) if (s[i] >= 0) await drag(await at('slot', i), await at('peg', s[i]));
      if (id === 'rooms') for (let i = 0; i < s.length; i++) await drag(await at('slot', i), await at('cell', s[i]));
      const ok = await p.waitForFunction(() => { const h = document.querySelector('.sheet h2'); return !document.querySelector('.sheet-wrap').hidden && h && h.textContent; }, null, { timeout: 5000 }).then(h => h.jsonValue()).catch(() => 'STUCK'); if (ok !== 'Clean finish') bad++; res.push(ok === 'Clean finish' ? 'ok' : ok);
    }
    console.log(id, res.join(' '), errs.length ? errs[0] : ''); if (errs.length) bad++;
  }));
  console.log(bad ? bad + ' problems' : 'all good'); await b.close();
})();
