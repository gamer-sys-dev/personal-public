// Plays every practice level, and the whole story through its own screens, with real drags and taps.
// Answers are in tools/solutions.json. Serve the repo on port 8811 first.
// node tools/play.js [puzzle,puzzle | story | all] [device] [folder for story screenshots]
const { chromium, devices } = require('playwright'), SOL = require('./solutions.json'), LEVELS = require('../levels.js');
const want = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : [...Object.keys(SOL), 'house', 'house2'], dev = process.argv[3] || 'Pixel 7', shots = process.argv[4];
const solve = async (p, id, s, part) => {
  const at = (f, ...a) => p.evaluate(([f, a]) => __gu.map(...__gu.G[f](...a)), [f, a]);
  const drag = async (a, z, n) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: n || 6 }); await p.mouse.up(); };
  if (id === 'gates') for (const [i, x, y] of s) { const c = (await p.evaluate(() => __gu.G.snap())).pos[i]; await drag(await at('at', i, ...c), await at('at', i, x, y), 14); }
  if (id === 'cars' || id === 'pipes') for (const i of s) await p.mouse.click(...await at('at', i));
  if (id === 'wires' || id === 'paint') for (const q of id === 'paint' ? [s] : s) { await p.mouse.move(...await at('at', q[0])); await p.mouse.down(); for (const c of q.slice(1)) await p.mouse.move(...await at('at', c)); await p.mouse.up(); }
  if (part) return; return p.waitForFunction(() => { const h = document.querySelector('.sheet h2'); if (document.body.className === 'reveal') return document.querySelector('.r-a.on figcaption')?.textContent; return !document.querySelector('.sheet-wrap').hidden && h && h.textContent; }, null, { timeout: 5000 }).then(h => h.jsonValue()).catch(() => 'STUCK');
};
module.exports = { solve };
if (require.main === module) (async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(want.map(async id => {
    const p = await (await b.newContext({ ...devices[dev], deviceScaleFactor: 1 })).newPage(), errs = [], res = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8811/groundup/'); await p.waitForTimeout(300);
    if (!/story|house/.test(id)) for (let n = 0; n < 10; n++) { await p.evaluate(([id, n]) => __gu.open(id, n), [id, n]); await p.waitForTimeout(60); const ok = await solve(p, id, SOL[id][n]); if (ok !== 'Clean finish') bad++; res.push(ok === 'Clean finish' ? 'ok' : ok); }
    else {
      const hs = id !== 'story', two = id === 'house2', from = two ? 26 : hs ? 16 : 0, to = two ? SOL.story.length : hs ? 26 : 16, // the house in two halves
         pic = hs ? [16, 18, 20, 24, 28, 31, 36] : [0, 1, 7, 10, 12, 13, 15],
         shot = n => shots && p.screenshot({ path: shots + '/story-' + n + '.png' });
      if (hs) { await p.evaluate(n => localStorage.setItem('groundup.v1', JSON.stringify({ done: {}, notes: {}, seen: {}, story: { cash: 8, q: Array(n).fill(2), met: 3, paint: '#4f9fd6', end: 1, tries: {}, own: n > 16 ? 1 : 0 } })), from); await p.reload(); await p.waitForTimeout(200); }
      await p.click('[data-a=story]'); await p.waitForTimeout(300); if (hs && !two) { await shot('sale'); await p.click('[data-a=buy]'); } await shot('open');
      for (let j = from; j < to; j++) {
        if (j === 9 || j === 21 || j === 30) { await p.reload(); await p.waitForTimeout(200); await p.click('[data-a=story]'); } // the save has to survive this
        await p.waitForSelector('[data-a=job]', { timeout: 9000 }); if (shots && pic.includes(j)) { await p.waitForTimeout(2300); await shot('at' + (j + 1)); } await p.click('[data-a=job]'); if (await p.locator('[data-tin]').first().isVisible()) { await shot('tins'); await p.click('[data-tin] >> nth=1'); }
        await p.waitForFunction(j => __gu.job === j, j, { timeout: 3000 }); await p.waitForTimeout(60); const S = SOL.story[j], h = LEVELS.story[j].p === 'gates' && S.length >> 1; if (h) { await solve(p, 'gates', S.slice(0, h), 1); if (shots && pic.includes(j)) { await p.waitForTimeout(700); await shot('job' + (j + 1)); } } const ok = await solve(p, LEVELS.story[j].p, h ? S.slice(h) : S); if (ok !== 'Done properly') bad++; res.push(ok === 'Done properly' ? 'ok' : ok);
        if (pic.includes(j)) await shot('rev' + (j + 1)); await p.click('[data-a=seen]');
      }
      if (two) { await p.waitForSelector('[data-deal]', { timeout: 6000 }); await p.waitForTimeout(shots ? 2300 : 100); await shot('deal'); await p.click('[data-deal=sell]'); await p.waitForSelector('.r-a.on'); await p.waitForTimeout(300); await shot('sold'); await p.click('[data-a=seen]'); await p.waitForSelector('.s-panel .ask'); await shot('end'); } else await p.waitForSelector(hs ? '[data-a=job]' : '[data-a=buy]', { timeout: 6000 });
      const S = await p.evaluate(() => __gu.S.story); res.push(JSON.stringify(S)); if (S.q.filter(q => q === 2).length !== to || S.cash < 0) bad++;
    }
    console.log(id, res.join(' '), errs.length ? errs[0] : ''); if (errs.length) bad++;
  }));
  console.log(bad ? bad + ' problems' : 'all good'); await b.close();
})();
