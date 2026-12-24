// Plays every practice level, and the whole story through its own screens, with real drags and taps.
// Answers are in tools/solutions.json. Serve the repo on port 8811 first.
// node tools/play.js [puzzle,puzzle | story | all] [device] [folder for story screenshots]
const { chromium, devices } = require('playwright'), SOL = require('./solutions.json'), LEVELS = require('../levels.js');
const want = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SOL), dev = process.argv[3] || 'Pixel 7', shots = process.argv[4];
const solve = async (p, id, s) => {
  const at = (f, ...a) => p.evaluate(([f, a]) => __gu.map(...__gu.G[f](...a)), [f, a]);
  const drag = async (a, z, n) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: n || 6 }); await p.mouse.up(); };
  if (id === 'gates') for (const [i, x, y] of s) { const c = (await p.evaluate(() => __gu.G.snap())).pos[i]; await drag(await at('at', i, ...c), await at('at', i, x, y), 14); }
  if (id === 'cars' || id === 'pipes') for (const i of s) await p.mouse.click(...await at('at', i));
  if (id === 'wires' || id === 'paint') for (const q of id === 'paint' ? [s] : s) { await p.mouse.move(...await at('at', q[0])); await p.mouse.down(); for (const c of q.slice(1)) await p.mouse.move(...await at('at', c)); await p.mouse.up(); }
  return p.waitForFunction(() => { const h = document.querySelector('.sheet h2'); return !document.querySelector('.sheet-wrap').hidden && h && h.textContent; }, null, { timeout: 5000 }).then(h => h.jsonValue()).catch(() => 'STUCK');
};
module.exports = { solve };
if (require.main === module) (async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(want.map(async id => {
    const p = await (await b.newContext({ ...devices[dev], deviceScaleFactor: 1 })).newPage(), errs = [], res = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8811/groundup/'); await p.waitForTimeout(300);
    if (id !== 'story') for (let n = 0; n < 10; n++) { await p.evaluate(([id, n]) => __gu.open(id, n), [id, n]); await p.waitForTimeout(60); const ok = await solve(p, id, SOL[id][n]); if (ok !== 'Clean finish') bad++; res.push(ok === 'Clean finish' ? 'ok' : ok); }
    else {
      const chat = async () => { for (let k = 0; k < 20 && await p.locator('.t-btns .main').isVisible(); k++) await p.click('.t-btns .main'); }, shot = n => shots && p.screenshot({ path: shots + '/story-' + n + '.png' });
      await p.click('[data-a=story]'); await p.fill('#nm', 'Tester'); await p.click('[data-a=name]'); await shot('open'); await chat();
      for (let j = 0; j < SOL.story.length; j++) {
        if (j === 9) { await p.reload(); await p.waitForTimeout(200); await p.click('[data-a=story]'); } // the save has to survive this
        await p.waitForSelector('[data-a=job]', { timeout: 9000 }); await shot('at' + (j + 1)); await p.click('[data-a=job]'); await chat(); if (await p.locator('[data-tin]').count()) { await shot('tins'); await p.click('[data-tin] >> nth=1'); }
        await p.waitForFunction(j => __gu.job === j, j, { timeout: 3000 }); await p.waitForTimeout(60); await shot('job' + (j + 1)); const ok = await solve(p, LEVELS.story[j].p, SOL.story[j]); if (ok !== 'Done properly') bad++; res.push(ok === 'Done properly' ? 'ok' : ok);
        await p.click('[data-a=take]'); if (j === 9) { await p.waitForTimeout(950); await shot('fix'); } await p.waitForSelector('.t-btns .main', { timeout: 6000 }); if (j === 2) await shot('talk'); await chat();
      }
      await p.waitForSelector('.talk', { timeout: 6000 }); await shot('house'); await chat(); await shot('end'); const S = await p.evaluate(() => __gu.S.story); res.push(JSON.stringify(S)); if (S.q.length !== SOL.story.length || !S.end || S.cash < 0) bad++;
    }
    console.log(id, res.join(' '), errs.length ? errs[0] : ''); if (errs.length) bad++;
  }));
  console.log(bad ? bad + ' problems' : 'all good'); await b.close();
})();
