// Emberwake mini games: the forge (Bram) and lockpicking (Dace). Drawn in code on a full screen canvas.
// Built for one thumb and no sound: everything you need to feel is on screen (shake, glow, sparks), plus a buzz on Android.
(function (root) {
'use strict';
const AU = () => root.AUDIO || { sfx() {} };
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not on iPhone */ } };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// A full screen stage: canvas, a line of speech at the bottom, and a loop. Returns helpers.
function stage(cls, o0) {
  o0 = o0 || {};
  const o = document.createElement('div');
  o.className = 'mini ' + cls; o.id = 'mini';
  o.innerHTML = `<canvas></canvas><div class="mini-top"><div class="mini-title"></div><div class="mini-sub"></div></div>
    <div class="mini-say">${o0.face ? `<img src="${o0.face}" alt="">` : ''}<div><b></b><span></span></div></div><div class="mini-card" hidden></div><button class="mini-x" aria-label="Leave">✕</button>`;
  document.body.appendChild(o);
  const cv = o.querySelector('canvas'), g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const fit = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = o.clientWidth; H = o.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); window.addEventListener('resize', fit);
  let raf = 0, last = performance.now(), dead = false;
  const parts = [], rings = [];
  let bgImg = null;
  if (o0.bg) { const im = new Image(); im.onload = () => { bgImg = im; }; im.src = o0.bg; }
  const st = {
    // the painting of where you are, behind everything, darkened
    backdrop(dark) {
      if (!bgImg) return false;
      const k = Math.max(W / bgImg.width, H / bgImg.height), w = bgImg.width * k, h = bgImg.height * k;
      g.drawImage(bgImg, (W - w) / 2, (H - h) / 2, w, h);
      g.fillStyle = `rgba(8,4,2,${dark})`; g.fillRect(-20, -20, W + 40, H + 40);
      return true;
    },
    ring(x, y, col, max) { rings.push({ x, y, col, max: max || 220, t: 0 }); },
    drawRings(dt) {
      g.globalCompositeOperation = 'lighter';
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.t += dt;
        if (r.t > 0.5) { rings.splice(i, 1); continue; }
        const k = r.t / 0.5; g.strokeStyle = `rgba(${r.col},${0.8 * (1 - k)})`; g.lineWidth = 10 * (1 - k) + 1;
        g.beginPath(); g.ellipse(r.x, r.y, r.max * k, r.max * k * 0.35, 0, 0, 7); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    },
    vignette() { const v = g.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)'); g.fillStyle = v; g.fillRect(0, 0, W, H); },
    o, g, get W() { return W; }, get H() { return H; }, parts, shake: 0, flash: 0, flashCol: '255,240,200',
    title(t, s) { o.querySelector('.mini-title').textContent = t; o.querySelector('.mini-sub').textContent = s || ''; },
    say(who, text) { const b = o.querySelector('.mini-say'); b.querySelector('b').textContent = who; b.querySelector('span').textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); },
    card(html) { const c = o.querySelector('.mini-card'); c.innerHTML = html; c.hidden = false; return c; },
    loop(fn) { const step = t => { if (dead) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); },
    end() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', fit); o.remove(); },
    // sparks, steam and the like: additive glows that fall or rise
    burst(x, y, n, o2) {
      o2 = o2 || {};
      for (let i = 0; i < n; i++) {
        const a = o2.ang != null ? o2.ang + rnd(-o2.spread, o2.spread) : rnd(0, Math.PI * 2), v = rnd(o2.v0 || 120, o2.v1 || 520);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(o2.l0 || 0.4, o2.l1 || 1.1), t: 0, r: rnd(o2.r0 || 1.2, o2.r1 || 3), g: o2.grav == null ? 900 : o2.grav, col: o2.col || pick(['255,220,140', '255,170,60', '255,240,200', '255,120,40']), drag: o2.drag || 0.6, smoke: !!o2.smoke });
      }
    },
    drawParts(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.t += dt;
        if (p.t > p.life) { parts.splice(i, 1); continue; }
        p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const k = 1 - p.t / p.life;
        g.globalCompositeOperation = p.smoke ? 'source-over' : 'lighter';
        if (p.smoke) { g.fillStyle = `rgba(${p.col},${0.22 * k})`; g.beginPath(); g.arc(p.x, p.y, p.r * (2 - k), 0, 7); g.fill(); }
        else {
          g.strokeStyle = `rgba(${p.col},${k})`; g.lineWidth = p.r; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
        }
      }
      g.globalCompositeOperation = 'source-over';
    },
    // apply shake before drawing the scene, flash after
    pre(dt) { g.save(); if (st.shake > 0) { g.translate(rnd(-st.shake, st.shake), rnd(-st.shake, st.shake)); st.shake = Math.max(0, st.shake - 60 * dt); } },
    post(dt) { g.restore(); if (st.flash > 0) { g.fillStyle = `rgba(${st.flashCol},${st.flash})`; g.fillRect(0, 0, W, H); st.flash = Math.max(0, st.flash - 2.5 * dt); } },
    pop(text, col, x, y, size) { pops.push({ text, col, x, y, t: 0, size: size || 34 }); },
    drawPops(dt) {
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i]; p.t += dt;
        if (p.t > 1.1) { pops.splice(i, 1); continue; }
        const k = p.t < 0.12 ? p.t / 0.12 : 1, a = p.t > 0.7 ? 1 - (p.t - 0.7) / 0.4 : 1;
        g.save(); g.translate(p.x, p.y - p.t * 40); g.scale(0.6 + 0.4 * k + (p.t < 0.2 ? 0.25 * (1 - p.t / 0.2) : 0), 0.6 + 0.4 * k);
        g.font = `900 ${p.size}px Cinzel, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 6; g.strokeStyle = `rgba(20,8,0,${0.8 * a})`; g.strokeText(p.text, 0, 0);
        g.fillStyle = `rgba(${p.col},${a})`; g.fillText(p.text, 0, 0); g.restore();
      }
    },
  };
  const pops = [];
  o.querySelector('.mini-x').onclick = e => { e.stopPropagation(); if (st.onLeave) st.onLeave(); };
  return st;
}

// ---------- The forge ----------
// Five strikes while the iron cools, then the quench. Perfect strikes chain. Score out of 100.
const BRAM = {
  start: [['Right. You hold it, I\'ll... no, you hit it. Go on. Don\'t take my fucking thumb off.', 'Right. You hit it. Go on. Mind my thumb, you great lump.'],
    ['Watch the glow. Hit it when it\'s singing, not when it\'s sulking.', 'Watch the glow. Hit it when it\'s singing, not when it\'s sulking.']],
  perfect: [['THAT\'S IT! That\'s the fucking one!', 'THAT\'S IT! That\'s the one!'], ['Oh, you beauty.', 'Oh, you beauty.'],
    ['Me dad\'s crying in his grave. Happy tears.', 'Me dad\'s crying in his grave. Happy tears.'], ['Ring like a bell, that. Lovely.', 'Ring like a bell, that. Lovely.'],
    ['Again! Before I start fancying you.', 'Again! Before I start admiring you.']],
  good: [['Not bad. Not good. Not bad.', 'Not bad. Not good. Not bad.'], ['It\'ll do. It\'ll do for a pig.', 'It\'ll do. It\'ll do for a pig.'],
    ['Bit to the left, you daft bastard.', 'Bit to the left, you daft beggar.'], ['Closer. Like a drunk finding his door.', 'Closer. Like a drunk finding his door.']],
  miss: [['You\'ve hit the fucking anvil.', 'You\'ve hit the anvil. The ANVIL.'], ['That\'s my foot. That was my FOOT.', 'That\'s my foot. That was my FOOT.'],
    ['Did you close your eyes? Don\'t lie to me.', 'Did you close your eyes? Don\'t lie to me.'], ['Christ on a cart. Again.', 'Heavens above. Again.'],
    ['My nan hits harder. She\'s dead.', 'My nan hits harder. She\'s dead.']],
  quench: [['Now the water. Not too long or it\'ll crack like your mam\'s pots.', 'Now the water. Not too long or it\'ll crack like your mam\'s pots.']],
  quenchOk: [['Hear that hiss? That\'s it thanking you.', 'Hear that hiss? That\'s it thanking you.']],
  quenchBad: [['Too long! Pull it OUT, you wazzock!', 'Too long! Pull it OUT, you wazzock!'], ['That\'s barely wet. It\'s not a fucking baptism.', 'That\'s barely wet. It\'s not bath night.']],
  grade: {
    master: [['Masterwork. I\'m not saying it again so frame that.', 'Masterwork. I\'m not saying it again so frame that.']],
    fine: [['Good work. I\'ll tell people I did it.', 'Good work. I\'ll tell people I did it.']],
    rough: [['It\'s a weapon. Technically. Point the sharp end at them.', 'It\'s a weapon. Technically. Point the sharp end at them.']],
    botched: [['I\'ll fix it. I\'ll fix it tonight and we never speak of this.', 'I\'ll fix it. I\'ll fix it tonight and we never speak of this.']],
  },
};
function forge(o) {
  const st = stage('forge', o), g = st.g, mild = !!o.mild, who = o.smith || 'Bram';
  const motes = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(0.02, 0.07), r: rnd(0.8, 2.2), p: rnd(0, 6) }));
  const HEAT = [[0.7, 'White hot'], [0.45, 'Orange'], [0.25, 'Cherry red'], [0, 'Cooling']];
  const line = k => { const l = pick(Array.isArray(BRAM[k]) ? BRAM[k] : BRAM.grade[k]); st.say(who, mild ? l[1] : l[0]); };
  st.title('Work the iron', o.name + ' → +' + (o.plus + 1));
  line('start');
  const N = 5;
  let strike = 0, score = 0, chain = 0, phase = 'intro', pos = 0, dir = 1, heat = 1, swing = 0, hold = 0, quench = 0, best = 0, done = false, results = [];
  // the strike bar gets narrower and the marker quicker as the iron cools
  const zoneW = () => 0.30 - strike * 0.035, perfW = () => zoneW() * 0.36, speed = () => 0.75 + strike * 0.2 + o.plus * 0.04;
  let zoneC = rnd(0.35, 0.65);
  setTimeout(() => { phase = 'strike'; }, 900);
  const finish = () => {
    if (done) return; done = true;
    const pct = Math.round(clamp(score / 135 * 100, 0, 100));
    const grade = pct >= 85 ? 'master' : pct >= 60 ? 'fine' : pct >= 30 ? 'rough' : 'botched';
    line(grade);
    const NAMES = { master: 'Masterwork', fine: 'Fine work', rough: 'Rough work', botched: 'Botched' };
    const c = st.card(`<h2>${NAMES[grade]}</h2><div class="mini-score">${pct}</div><p class="small">${results.map(r => r === 'p' ? '<b class="mp">★</b>' : r === 'g' ? '<b class="mg">●</b>' : '<b class="mm">✕</b>').join(' ')}</p><p>${o.reward(grade)}</p><button class="big gold">Done</button>`);
    c.querySelector('button').onclick = () => { st.end(); o.onDone(grade, pct); };
  };
  st.onLeave = () => { if (phase === 'over') return; if (done) { st.end(); return; } finish(); };
  const strikeNow = () => {
    if (phase !== 'strike' || swing > 0) return;
    swing = 0.16;
    const d = Math.abs(pos - zoneC);
    let r;
    if (d < perfW() / 2) { r = 'p'; chain++; score += 20 + (chain > 1 ? 5 : 0); }
    else if (d < zoneW() / 2) { r = 'g'; chain = 0; score += 10; }
    else { r = 'm'; chain = 0; }
    results.push(r);
    setTimeout(() => {
      const ax = st.W * 0.5, ay = st.H * 0.64;
      if (r !== 'm') st.ring(ax, ay - 6, r === 'p' ? '255,210,120' : '255,180,90', r === 'p' ? 260 : 150);
      if (r === 'p') { st.burst(ax, ay, 70, { ang: -Math.PI / 2, spread: 1.4, v0: 250, v1: 900 }); st.shake = 16; st.flash = 0.55; st.pop(chain > 1 ? 'PERFECT x' + chain : 'PERFECT!', '255,215,90', ax, ay - 140, 40); buzz([30, 20, 50]); AU().sfx('crit'); line('perfect'); }
      else if (r === 'g') { st.burst(ax, ay, 25, { ang: -Math.PI / 2, spread: 1.2, v0: 150, v1: 500 }); st.shake = 7; st.flash = 0.2; st.pop('GOOD', '255,240,200', ax, ay - 140, 32); buzz(25); AU().sfx('hit'); line('good'); }
      else { st.burst(ax + rnd(-120, 120), ay + 20, 8, { col: '180,160,140', v0: 60, v1: 200 }); st.shake = 4; st.pop('MISS', '230,90,70', ax, ay - 140, 32); buzz(80); AU().sfx('hit'); line('miss'); }
      heat = Math.max(0.15, heat - 0.17);
      strike++;
      zoneC = rnd(0.25, 0.75);
      if (strike >= N) { phase = 'pause'; setTimeout(() => { phase = 'quench'; line('quench'); st.title('Quench it', 'Hold, then let go in the gold'); }, 900); }
    }, 110);
  };
  // quench: hold to lower it into the water; the gauge climbs, let go in the band
  const qBand = [rnd(0.55, 0.68), 0];
  qBand[1] = qBand[0] + 0.14;
  const down = e => { e.preventDefault(); if (phase === 'strike') strikeNow(); else if (phase === 'quench') { phase = 'hold'; hold = 0; } };
  const up = e => {
    if (phase !== 'hold') return;
    phase = 'over2';
    const mid = (qBand[0] + qBand[1]) / 2, d = Math.abs(quench - mid);
    const ax = st.W * 0.5, ay = st.H * 0.66;
    if (quench >= qBand[0] && quench <= qBand[1]) { score += d < 0.025 ? 15 : 10; st.pop(d < 0.025 ? 'PERFECT QUENCH' : 'GOOD QUENCH', '150,210,255', ax, ay - 160, 30); line('quenchOk'); buzz([20, 30, 20]); }
    else { st.pop(quench < qBand[0] ? 'TOO SHORT' : 'TOO LONG', '230,90,70', ax, ay - 160, 30); line('quenchBad'); buzz(90); }
    st.burst(ax, ay, 40, { smoke: true, col: '230,235,240', grav: -120, v0: 30, v1: 160, r0: 10, r1: 26, l0: 1, l1: 2.2, drag: 1.2 });
    AU().sfx('fire');
    setTimeout(finish, 1300);
  };
  st.o.addEventListener('pointerdown', down);
  st.o.addEventListener('pointerup', up);
  st.o.addEventListener('pointercancel', up);
  st.loop((dt, t) => {
    const W = st.W, H = st.H;
    if (phase === 'strike') { pos += dir * speed() * dt; if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } }
    if (phase === 'hold') { quench = Math.min(1, quench + dt * 0.45); if (Math.random() < 0.6) st.burst(W * 0.5 + rnd(-60, 60), H * 0.68, 1, { smoke: true, col: '230,235,240', grav: -100, v0: 10, v1: 60, r0: 8, r1: 18, l0: 0.8, l1: 1.6, drag: 1 }); if (quench >= 1) up(); }
    if (swing > 0) swing = Math.max(0, swing - dt);
    heat = Math.max(0.12, heat - dt * 0.01);
    st.pre(dt);
    // the smithy: the painting of the keep, darkened, with the forge glowing on the left
    if (!st.backdrop(0.78)) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#120a06'); bg.addColorStop(0.6, '#1d120b'); bg.addColorStop(1, '#0b0705'); g.fillStyle = bg; g.fillRect(-20, -20, W + 40, H + 40); }
    const fl = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1);
    let rg = g.createRadialGradient(W * 0.12, H * 0.6, 10, W * 0.12, H * 0.6, W * 1.1); rg.addColorStop(0, `rgba(255,140,40,${0.5 * fl})`); rg.addColorStop(0.35, `rgba(200,70,20,${0.2 * fl})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // brick forge with an arched mouth
    const fx = -W * 0.02, fy = H * 0.5, fw = W * 0.3, fh = H * 0.2;
    g.fillStyle = '#3a2218'; g.fillRect(fx, fy, fw, fh);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2;
    for (let yy = 0; yy < fh; yy += 16) { g.beginPath(); g.moveTo(fx, fy + yy); g.lineTo(fx + fw, fy + yy); g.stroke(); for (let xx = (yy / 16) % 2 ? 14 : 0; xx < fw; xx += 28) { g.beginPath(); g.moveTo(fx + xx, fy + yy); g.lineTo(fx + xx, fy + yy + 16); g.stroke(); } }
    const mx0 = fx + fw * 0.2, mw = fw * 0.62, my = fy + fh * 0.35, mh = fh * 0.5;
    g.fillStyle = '#120604'; g.beginPath(); g.moveTo(mx0, my + mh); g.lineTo(mx0, my + mw / 2); g.arc(mx0 + mw / 2, my + mw / 2, mw / 2, Math.PI, 0); g.lineTo(mx0 + mw, my + mh); g.closePath(); g.fill();
    g.save(); g.clip(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const px = mx0 + mw * (0.15 + i * 0.14), h0 = mh * (0.5 + 0.35 * Math.sin(t * (5 + i) + i * 2)); const fg = g.createLinearGradient(0, my + mh, 0, my + mh - h0); fg.addColorStop(0, 'rgba(255,220,120,0.95)'); fg.addColorStop(0.5, 'rgba(255,120,30,0.7)'); fg.addColorStop(1, 'rgba(180,30,0,0)');
      g.fillStyle = fg; g.beginPath(); g.moveTo(px - mw * 0.12, my + mh); g.quadraticCurveTo(px + Math.sin(t * 9 + i) * 8, my + mh - h0 * 1.2, px + mw * 0.12, my + mh); g.fill(); }
    g.restore();
    if (Math.random() < 0.25) st.burst(mx0 + mw / 2, my + mh * 0.4, 1, { ang: -Math.PI / 2, spread: 0.6, v0: 40, v1: 140, grav: -40, l0: 1, l1: 2.4, r0: 1, r1: 2 });
    // embers drifting in the air
    g.globalCompositeOperation = 'lighter';
    for (const m of motes) { m.y -= m.v * dt; if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); } const a = 0.35 + 0.35 * Math.sin(t * 2 + m.p); g.fillStyle = `rgba(255,170,70,${a})`; g.beginPath(); g.arc(m.x * W + Math.sin(t + m.p) * 10, m.y * H, m.r, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    // anvil, shaded steel
    const ax = W * 0.5, ay = H * 0.64, aw = Math.min(W * 0.66, 360);
    const ag = g.createLinearGradient(0, ay, 0, ay + 150); ag.addColorStop(0, '#5a5654'); ag.addColorStop(0.25, '#3a3634'); ag.addColorStop(1, '#1c1a19'); g.fillStyle = ag;
    g.beginPath(); g.moveTo(ax - aw / 2, ay); g.lineTo(ax + aw / 2 - 30, ay); g.quadraticCurveTo(ax + aw / 2 + 40, ay + 6, ax + aw / 2 + 50, ay - 4); g.lineTo(ax + aw / 2 + 20, ay + 26); g.lineTo(ax + aw / 2 - 40, ay + 34);
    g.lineTo(ax + aw * 0.2, ay + 90); g.lineTo(ax + aw * 0.32, ay + 150); g.lineTo(ax - aw * 0.32, ay + 150); g.lineTo(ax - aw * 0.2, ay + 90); g.lineTo(ax - aw / 2 + 20, ay + 34); g.closePath(); g.fill();
    g.fillStyle = `rgba(255,170,80,${0.25 + 0.3 * heat})`; g.fillRect(ax - aw / 2, ay, aw - 30, 3);
    g.fillStyle = '#2a1a10'; g.fillRect(ax - aw * 0.42, ay + 150, aw * 0.84, 40); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(ax - aw * 0.42, ay + 150, aw * 0.84, 6);
    // the iron, glowing by heat
    const hc = heat > 0.7 ? [255, 240, 190] : heat > 0.45 ? [255, 170, 60] : heat > 0.25 ? [220, 80, 30] : [120, 50, 30];
    g.save(); g.shadowColor = `rgb(${hc})`; g.shadowBlur = 30 * heat + 6; g.fillStyle = `rgb(${hc})`; g.beginPath(); g.moveTo(ax - aw * 0.32, ay); g.lineTo(ax + aw * 0.22, ay); g.lineTo(ax + aw * 0.3, ay - 6); g.lineTo(ax + aw * 0.22, ay - 12); g.lineTo(ax - aw * 0.32, ay - 12); g.closePath(); g.fill(); g.restore();
    rg = g.createRadialGradient(ax, ay - 6, 4, ax, ay - 6, 180); rg.addColorStop(0, `rgba(${hc},${0.4 * heat})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg; g.fillRect(ax - 220, ay - 220, 440, 330); g.globalCompositeOperation = 'source-over';
    // the hammer: swings from off the right edge and lands square on the iron
    const pvx = W * 1.02, pvy = ay - 42, hl = Math.hypot(pvx - ax, 0), downA = Math.PI, upA = Math.PI + 0.95;
    const up2 = swing > 0 ? swing / 0.16 : 1, idle = phase === 'strike' ? Math.sin(t * 6) * 0.03 : 0, ang = downA + (upA - downA) * up2 + idle;
    g.save(); g.translate(pvx, pvy); g.rotate(ang);
    g.fillStyle = '#6b4a2e'; g.fillRect(0, -7, hl, 14); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, -7, hl, 4);
    const hg = g.createLinearGradient(hl - 30, 0, hl + 30, 0); hg.addColorStop(0, '#2c2c30'); hg.addColorStop(0.5, '#6a6a72'); hg.addColorStop(1, '#2c2c30');
    g.fillStyle = hg; g.fillRect(hl - 26, -36, 52, 50); g.fillStyle = '#1a1a1c'; g.fillRect(hl - 26, 10, 52, 6);
    g.restore();
    // heat word over the iron
    g.font = '700 13px Cinzel, serif'; g.textAlign = 'center'; g.fillStyle = `rgba(${hc},0.9)`; g.fillText((HEAT.find(h => heat > h[0]) || HEAT[3])[1].toUpperCase(), ax, ay + 178);
    // strike bar
    if (phase === 'strike' || phase === 'intro' || phase === 'pause') {
      const bx = W * 0.1, bw = W * 0.8, by = H * 0.3, bh = 28;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
      const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#3a1408'); gr.addColorStop(0.5, '#5a2410'); gr.addColorStop(1, '#3a1408'); g.fillStyle = gr; g.fillRect(bx, by, bw, bh);
      g.fillStyle = 'rgba(255,170,60,0.55)'; g.fillRect(bx + bw * (zoneC - zoneW() / 2), by, bw * zoneW(), bh);
      g.fillStyle = 'rgba(255,240,170,0.95)'; g.fillRect(bx + bw * (zoneC - perfW() / 2), by, bw * perfW(), bh);
      const mx = bx + bw * pos;
      g.save(); g.shadowColor = '#fff'; g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillRect(mx - 3, by - 10, 6, bh + 20); g.restore();
      // strikes so far
      for (let i = 0; i < N; i++) { const r = results[i]; g.fillStyle = r === 'p' ? '#ffd75a' : r === 'g' ? '#e8d8b0' : r === 'm' ? '#c04a3a' : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(W / 2 + (i - 2) * 26, by + bh + 26, 8, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,230,190,0.8)'; g.font = '600 15px Alegreya, serif'; g.textAlign = 'center'; g.fillText(phase === 'intro' ? 'Tap anywhere when the white mark is in the gold' : 'Tap to strike', W / 2, by - 16);
    }
    // quench gauge
    if (phase === 'quench' || phase === 'hold' || phase === 'over2') {
      const gx = W * 0.82, gy = H * 0.2, gh = H * 0.36, gw = 26;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(gx - 4, gy - 4, gw + 8, gh + 8); g.fillStyle = '#10202a'; g.fillRect(gx, gy, gw, gh);
      g.fillStyle = 'rgba(255,215,90,0.75)'; g.fillRect(gx, gy + gh * (1 - qBand[1]), gw, gh * (qBand[1] - qBand[0]));
      const qc = g.createLinearGradient(0, gy + gh, 0, gy); qc.addColorStop(0, '#6ab4ff'); qc.addColorStop(1, '#e8f4ff'); g.fillStyle = qc; g.fillRect(gx + 4, gy + gh * (1 - quench), gw - 8, gh * quench);
      g.fillStyle = 'rgba(200,230,255,0.85)'; g.font = '600 15px Alegreya, serif'; g.textAlign = 'center'; g.fillText(phase === 'quench' ? 'Hold anywhere to quench' : phase === 'hold' ? 'Let go in the gold!' : '', W / 2, H * 0.24);
      // the water barrel
      g.fillStyle = '#2b1d12'; g.fillRect(W * 0.5 - 70, H * 0.66 + 40, 140, 90); g.fillStyle = '#1d3a4a'; g.fillRect(W * 0.5 - 62, H * 0.66 + 44, 124, 14);
    }
    st.drawRings(dt); st.drawParts(dt); st.drawPops(dt); st.vignette();
    st.post(dt);
  });
}

// ---------- Lockpicking ----------
// Find each pin's sweet spot by feel: drag the pick round the lock, and the closer you are the more it trembles and glows.
// Hold Turn to try it. Off the spot it strains the pick; strain too far and it snaps. Run out of picks and it jams.
const DACE = {
  start: [['Gently. Locks are like people: they open if you find the bit that\'s ticklish.', 'Gently. Locks are like people: they open if you find the bit that\'s ticklish.'],
    ['Feel for the shiver. No, don\'t look at me, look at the fucking lock.', 'Feel for the shiver. No, don\'t look at me, look at the lock.']],
  set: [['Click. Lovely.', 'Click. Lovely.'], ['There she goes.', 'There she goes.'], ['Ooh. You\'ve done this before, you dirty thief.', 'Ooh. You\'ve done this before, you sneaky thief.'], ['That\'s the one.', 'That\'s the one.']],
  strain: [['Easy. EASY. You\'re bending it.', 'Easy. EASY. You\'re bending it.'], ['That\'s not it. That\'s nowhere near it, love.', 'That\'s not it. That\'s nowhere near it, love.']],
  snap: [['And it\'s snapped. Brilliant. That was my good one.', 'And it\'s snapped. Brilliant. That was my good one.'], ['You absolute shitehawk.', 'You absolute muppet.'], ['Oh for fuck\'s sake.', 'Oh for goodness\' sake.']],
  win: [['Open. Don\'t tell anyone I taught you. I\'ve a reputation.', 'Open. Don\'t tell anyone I taught you. I\'ve a reputation.'], ['Lovely job. Now pretend you found it like that.', 'Lovely job. Now pretend you found it like that.']],
  jam: [['Jammed. It\'s jammed. We\'ll come back when it\'s forgotten what you did to it.', 'Jammed. It\'s jammed. We\'ll come back when it\'s forgotten what you did to it.']],
};
function lock(o) {
  const st = stage('lockpick', o), g = st.g, mild = !!o.mild, who = o.picker || 'Dace';
  const line = k => { const l = pick(DACE[k]); st.say(who, mild ? l[1] : l[0]); };
  const pins = o.pins || 3, sweet = o.sweet || 0.22; // radians either side that still turn it
  st.title(o.name || 'Pick the lock', `${pins} pins · ${o.picks || 3} picks`);
  line('start');
  let picks = o.picks || 3, pin = 0, ang = rnd(0, Math.PI * 2), target = rnd(0, Math.PI * 2), strain = 0, turn = 0, holding = false, dragging = false, done = false, setAt = [], clean = true, shiver = 0;
  const tol = () => sweet * (1 - pin * 0.08);
  if (o.debug) o.debug.get = () => ({ target, ang, pin });
  const diff = () => { let d = Math.abs(ang - target) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const close = () => clamp(1 - diff() / 1.2, 0, 1);
  const finish = won => {
    if (done) return; done = true;
    line(won ? 'win' : 'jam');
    if (won) { st.flash = 0.5; st.flashCol = '255,230,150'; buzz([40, 30, 80]); AU().sfx('tame'); } else { buzz(200); }
    const c = st.card(`<h2>${won ? (clean ? 'Clean pick' : 'Open') : 'Jammed'}</h2><p>${o.reward(won, clean, picks)}</p><button class="big gold">${won ? 'Take it' : 'Leave it'}</button>`);
    c.querySelector('button').onclick = () => { st.end(); o.onDone(won, clean, picks); };
  };
  st.onLeave = () => { if (!done) finish(false); else st.end(); };
  const btn = document.createElement('button'); btn.className = 'mini-turn'; btn.textContent = 'Hold to turn'; st.o.appendChild(btn);
  const cx = () => st.W / 2, cy = () => st.H * 0.44, R = () => Math.min(st.W, st.H) * 0.3;
  const toAng = e => Math.atan2(e.clientY - cy(), e.clientX - cx());
  st.o.addEventListener('pointerdown', e => { if (e.target === btn || done || e.target.closest('.mini-card,.mini-x')) return; dragging = true; ang = toAng(e); });
  st.o.addEventListener('pointermove', e => { if (dragging && !holding) ang = toAng(e); });
  st.o.addEventListener('pointerup', () => { dragging = false; });
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!done) holding = true; });
  const let_go = () => { holding = false; };
  btn.addEventListener('pointerup', let_go); btn.addEventListener('pointerleave', let_go); btn.addEventListener('pointercancel', let_go);
  let lastBuzz = 0;
  st.loop((dt, t) => {
    const W = st.W, H = st.H, x0 = cx(), y0 = cy(), r = R();
    const k = close();
    // feel: buzz in pulses that quicken as you get close (Android)
    if (!done && dragging && !holding && k > 0.35 && t - lastBuzz > 0.5 - k * 0.38) { lastBuzz = t; buzz(Math.round(8 + k * 22)); }
    shiver = k > 0.3 ? (k - 0.3) * 4.5 : 0;
    if (holding && !done) {
      const ok = diff() < tol();
      const can = ok ? 1 : clamp(k * 0.8, 0, 0.75);
      turn = Math.min(can, turn + dt * 1.6);
      if (!ok && turn >= can - 0.01) { strain += dt * (1.2 + pin * 0.25); if (Math.random() < 0.1) st.shake = 3; if (strain > 0.4 && Math.random() < 0.02) line('strain'); }
      if (ok && turn >= 0.99) {
        setAt.push(target); pin++; turn = 0; strain = 0; st.flash = 0.25; st.flashCol = '255,230,150'; st.pop('CLICK', '255,215,90', x0, y0 - r - 30, 30); line('set'); buzz([15, 40, 15]); AU().sfx('place');
        st.burst(x0 + Math.cos(ang) * r * 0.55, y0 + Math.sin(ang) * r * 0.55, 18, { v0: 60, v1: 260, col: '255,230,150' });
        holding = false; target = rnd(0, Math.PI * 2);
        if (pin >= pins) setTimeout(() => finish(true), 500);
      }
      if (strain >= 1) {
        picks--; clean = false; strain = 0; turn = 0; holding = false; st.shake = 12; st.pop('SNAP', '230,90,70', x0, y0 - r - 30, 34); line('snap'); buzz(150); AU().sfx('hit');
        st.burst(x0 + Math.cos(ang) * r * 0.5, y0 + Math.sin(ang) * r * 0.5, 14, { col: '200,200,210', v0: 100, v1: 380 });
        if (picks <= 0) setTimeout(() => finish(false), 600);
      }
    } else { turn = Math.max(0, turn - dt * 2.5); strain = Math.max(0, strain - dt * 0.3); }
    btn.classList.toggle('on', holding);
    st.title(o.name || 'Pick the lock', `Pin ${Math.min(pin + 1, pins)} of ${pins} · ${picks} pick${picks === 1 ? '' : 's'} left`);
    st.pre(dt);
    if (!st.backdrop(0.8)) { const bg = g.createRadialGradient(x0, y0, 10, x0, y0, Math.max(W, H)); bg.addColorStop(0, '#2a2118'); bg.addColorStop(1, '#090706'); g.fillStyle = bg; g.fillRect(-20, -20, W + 40, H + 40); }
    // the box itself: an iron-bound lid behind the lock
    g.fillStyle = '#2b1c10'; g.fillRect(x0 - r * 1.55, y0 - r * 1.25, r * 3.1, r * 2.5);
    g.fillStyle = '#4a4a50'; for (const yy of [-1.05, 0.95]) g.fillRect(x0 - r * 1.55, y0 + r * yy, r * 3.1, r * 0.16);
    g.fillStyle = '#7a7a84'; for (const xx of [-1.4, -0.7, 0.7, 1.4]) for (const yy of [-0.97, 1.03]) { g.beginPath(); g.arc(x0 + r * xx, y0 + r * yy, 4, 0, 7); g.fill(); }
    // a halo that warms as you near the spot (the only hint you get by eye)
    if (k > 0.2) { g.globalCompositeOperation = 'lighter'; const hg = g.createRadialGradient(x0, y0, r * 0.9, x0, y0, r * 1.5); hg.addColorStop(0, `rgba(255,190,90,${0.45 * (k - 0.2)})`); hg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = hg; g.fillRect(x0 - r * 1.6, y0 - r * 1.6, r * 3.2, r * 3.2); g.globalCompositeOperation = 'source-over'; }
    // the lock face: brass plate, trembling as you near the spot
    const sx = holding ? rnd(-1, 1) * 2 : rnd(-shiver, shiver), sy = rnd(-shiver, shiver);
    g.save(); g.translate(x0 + sx, y0 + sy);
    const plate = g.createRadialGradient(-r * 0.3, -r * 0.3, 10, 0, 0, r * 1.2); plate.addColorStop(0, '#d8b46a'); plate.addColorStop(0.6, '#9a7434'); plate.addColorStop(1, '#4a3416');
    g.fillStyle = plate; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#2a1c0a'; g.stroke();
    // engraving: two rings and rivets round the rim
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(60,40,10,0.6)'; g.beginPath(); g.arc(0, 0, r * 0.9, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.6, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = '#5a4018'; g.beginPath(); g.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 3, 0, 7); g.fill(); }
    // the glow of the sweet spot: faint warmth across the whole face as you get close (never shows where)
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,90,${0.28 * k * k})`; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    // pins already set, as studs round the rim
    for (let i = 0; i < pins; i++) { const a = -Math.PI / 2 + (i - (pins - 1) / 2) * 0.32; g.fillStyle = i < pin ? '#ffe08a' : '#2a1c0a'; g.beginPath(); g.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 7, 0, 7); g.fill(); }
    // the cylinder turns as you hold
    g.save(); g.rotate(turn * 1.2);
    g.fillStyle = '#3b2a12'; g.beginPath(); g.arc(0, 0, r * 0.42, 0, 7); g.fill();
    g.fillStyle = '#0c0805'; g.beginPath(); g.arc(0, -r * 0.08, r * 0.1, 0, 7); g.fill(); g.fillRect(-r * 0.04, -r * 0.08, r * 0.08, r * 0.28);
    // the tension wrench in the bottom of the keyway turns with the cylinder
    g.fillStyle = '#9a9aa4'; g.fillRect(-2, r * 0.16, 4, r * 0.55); g.fillRect(-2, r * 0.68, r * 0.45, 5);
    g.restore();
    // the pick
    const pr = r * 1.25;
    g.save(); g.rotate(ang);
    g.strokeStyle = strain > 0.6 ? `rgb(255,${Math.round(200 - strain * 150)},${Math.round(200 - strain * 150)})` : '#d9d9e0'; g.lineWidth = 4; g.lineCap = 'round';
    const bend = strain * 14;
    g.beginPath(); g.moveTo(pr, 0); g.quadraticCurveTo(r * 0.7, bend, r * 0.05, 0); g.stroke();
    g.fillStyle = '#6b4a2e'; g.fillRect(pr - 4, -7, 46, 14);
    g.restore();
    g.restore();
    // strain bar
    const bw = W * 0.6, bx = (W - bw) / 2, by = y0 + r + 36;
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(bx - 3, by - 3, bw + 6, 16); g.fillStyle = strain > 0.66 ? '#d04a3a' : strain > 0.33 ? '#e0a040' : '#7a9a5a'; g.fillRect(bx, by, bw * strain, 10);
    g.fillStyle = 'rgba(255,230,190,0.75)'; g.font = '600 14px Alegreya, serif'; g.textAlign = 'center';
    g.fillText(holding ? 'Turning...' : 'Drag the pick round. It shivers when you\'re close.', W / 2, by + 34);
    st.drawParts(dt); st.drawPops(dt); st.vignette();
    st.post(dt);
  });
}

// ---------- Ice fishing ----------
// Wait for the bite (nibbles are tricks: strike on one and it's gone), strike when the float goes under, then reel:
// hold to reel in and raise the tension, let go to ease it. Keep the tension in the green; red for too long snaps the line.
const FISHER = {
  start: [['Hole\'s cut. Drop it in and for God\'s sake keep still. Fish can hear you thinking.', 'Hole\'s cut. Drop it in and keep still. Fish can hear you thinking.']],
  nibble: [['Nibble. Don\'t you dare.', 'Nibble. Don\'t you dare.'], ['That\'s a tease. Leave it.', 'That\'s a tease. Leave it.']],
  bite: [['NOW! Strike!', 'NOW! Strike!']],
  spooked: [['You struck at a nibble. It\'s gone. It\'s told its mates and all.', 'You struck at a nibble. It\'s gone. It\'s told its mates and all.']],
  late: [['Too slow. It\'s eaten the bait and buggered off.', 'Too slow. It\'s eaten the bait and cleared off.']],
  reel: [['Easy... easy... let it run when it pulls!', 'Easy... easy... let it run when it pulls!'], ['Don\'t horse it, you\'ll snap it!', 'Don\'t horse it, you\'ll snap it!']],
  snap: [['SNAPPED. That was a big bastard and all.', 'SNAPPED. That was a big one and all.']],
  lost: [['Spat the hook. Clever fish. Cleverer than you.', 'Spat the hook. Clever fish. Cleverer than you.']],
  caught: [['Get in! Look at the size of it!', 'Get in! Look at the size of it!'], ['That\'s supper. That\'s supper sorted.', 'That\'s supper. That\'s supper sorted.']],
  boot: [['It\'s a boot. You\'ve caught a boot. I\'m telling everyone.', 'It\'s a boot. You\'ve caught a boot. I\'m telling everyone.']],
};
function fish(o) {
  const st = stage('fishing', o), g = st.g, mild = !!o.mild, who = o.who || 'Bram';
  const line = k => { const l = pick(FISHER[k]); st.say(who, mild ? l[1] : l[0]); };
  let casts = o.casts || 3, phase = 'cast', t0 = 0, biteAt = 0, nibbles = [], window0 = 0, F = null, tension = 0.3, prog = 0.25, red = 0, holding = false, surge = 0, catches = [], fx = 0.5, fdir = 1, now = 0;
  const NAMES = { cast: 'Ice fishing' };
  st.title(NAMES.cast, `${casts} cast${casts === 1 ? '' : 's'} left`);
  line('start');
  const newCast = () => {
    if (casts <= 0) return end();
    casts--; phase = 'wait'; t0 = now; biteAt = now + rnd(2.2, 6.5);
    nibbles = []; const k = Math.floor(rnd(0, 3)); for (let i = 0; i < k; i++) nibbles.push(rnd(t0 + 0.8, biteAt - 0.6));
    F = o.roll(); tension = 0.3; prog = 0.25; red = 0;
    st.title('Ice fishing', `${casts} cast${casts === 1 ? '' : 's'} left after this`);
  };
  const end = () => {
    phase = 'done';
    const c = st.card(`<h2>${catches.length ? 'A good haul' : 'Nothing doing'}</h2>${catches.map(x => `<p><b>${x.name}</b> <span class="muted small">${x.kg} kg</span><br><span class="small">${x.reward}</span></p>`).join('') || '<p>The fish win this time.</p>'}<button class="big gold">Done</button>`);
    c.querySelector('button').onclick = () => { st.end(); o.onDone(catches); };
  };
  st.onLeave = () => { if (phase !== 'done') { casts = 0; end(); } else st.end(); };
  const down = e => {
    if (e.target.closest('.mini-card,.mini-x')) return;
    e.preventDefault();
    if (phase === 'cast') { newCast(); return; }
    if (phase === 'wait') {
      if (nibbles.some(n => Math.abs(now - n) < 0.45)) { line('spooked'); buzz(60); phase = 'miss'; setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1300); }
      else { phase = 'miss'; line('spooked'); setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1300); }
      return;
    }
    if (phase === 'bite') { phase = 'reel'; holding = true; line('reel'); buzz([20, 20, 40]); st.shake = 6; st.burst(st.W / 2, st.H * 0.62, 26, { col: '200,230,255', v0: 80, v1: 300, grav: 500 }); return; }
    if (phase === 'reel') holding = true;
  };
  const up = () => { holding = false; };
  st.o.addEventListener('pointerdown', down); st.o.addEventListener('pointerup', up); st.o.addEventListener('pointercancel', up);
  if (o.debug) o.debug.get = () => ({ phase, tension, prog });
  st.loop((dt, t) => {
    now = t; const W = st.W, H = st.H, hx = W / 2, hy = H * 0.62;
    if (phase === 'wait' && now >= biteAt) { phase = 'bite'; window0 = now + (F.quick || 0.75); line('bite'); buzz([60, 30, 60]); st.flash = 0.2; st.flashCol = '200,230,255'; }
    if (phase === 'bite' && now > window0) { phase = 'miss'; line('late'); setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1300); }
    if (phase === 'reel') {
      if (Math.random() < dt * F.fight * 0.9) { surge = rnd(0.5, 1.1); if (Math.random() < 0.4) line('reel'); }
      surge = Math.max(0, surge - dt * 1.5);
      tension += (holding ? 0.55 : -0.5) * dt + surge * dt * F.fight * 1.1;
      tension = clamp(tension, 0, 1);
      const inGreen = tension > 0.25 && tension < 0.78;
      prog += (holding && inGreen ? 0.16 / F.weight : holding ? 0.06 / F.weight : 0) * dt - (surge > 0 ? 0.08 * F.fight : 0.025) * dt;
      if (tension >= 0.78) { red += dt; if (Math.random() < 0.3) st.shake = 3; if (red > 1.1) { phase = 'miss'; line('snap'); buzz(200); st.shake = 14; setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1500); } } else red = Math.max(0, red - dt);
      if (prog <= 0) { phase = 'miss'; line('lost'); setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1500); }
      if (prog >= 1) {
        phase = 'miss'; const kg = (F.kg[0] + Math.random() * (F.kg[1] - F.kg[0])).toFixed(1);
        catches.push({ id: F.id, name: F.name, kg, reward: F.rewardText || '' });
        line(F.id === 'boot' ? 'boot' : 'caught'); st.flash = 0.45; st.flashCol = '220,240,255'; buzz([40, 30, 90]); AU().sfx('tame');
        st.pop(F.name.toUpperCase(), '220,240,255', hx, hy - 150, 30); st.burst(hx, hy, 50, { col: '210,235,255', v0: 120, v1: 520, grav: 700 });
        setTimeout(() => { phase = casts > 0 ? 'cast' : 'done'; if (phase === 'done') end(); }, 1700);
      }
      fx += fdir * dt * (0.25 + surge * 0.8) * F.fight; if (fx > 0.85) fdir = -1; if (fx < 0.15) fdir = 1;
    }
    st.pre(dt);
    if (!st.backdrop(0.55)) { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#9fb6c8'); bg.addColorStop(1, '#2a3a48'); g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    // the ice sheet
    const ig = g.createLinearGradient(0, H * 0.42, 0, H); ig.addColorStop(0, 'rgba(210,230,245,0.75)'); ig.addColorStop(1, 'rgba(150,180,205,0.9)');
    g.fillStyle = ig; g.fillRect(0, H * 0.42, W, H * 0.58);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(W * (i / 7), H * 0.42); g.lineTo(W * (i / 7) + 60, H); g.stroke(); }
    // a fish's shadow under the ice when it's hooked
    if (phase === 'reel') { g.fillStyle = 'rgba(20,40,60,0.35)'; g.beginPath(); g.ellipse(W * fx, H * (0.85 - prog * 0.2), 40 * F.weight + 20, 12 + 6 * F.weight, Math.sin(t * 3) * 0.2, 0, 7); g.fill(); }
    // the hole
    g.fillStyle = '#0b2232'; g.beginPath(); g.ellipse(hx, hy, 70, 26, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.stroke();
    // float: bobs, twitches on a nibble, goes under on a bite
    let fy = hy - 4 + Math.sin(t * 2.2) * 2, under = false;
    if (phase === 'wait' && nibbles.some(n => Math.abs(now - n) < 0.25)) { fy += 6; if (Math.random() < 0.3) st.burst(hx, hy - 2, 2, { col: '200,230,255', v0: 20, v1: 80, grav: 400, l0: 0.3, l1: 0.6 }); }
    if (phase === 'bite') { under = true; if (Math.random() < 0.5) st.burst(hx + rnd(-20, 20), hy, 3, { col: '200,230,255', v0: 60, v1: 200, grav: 600, l0: 0.3, l1: 0.7 }); }
    g.strokeStyle = 'rgba(230,230,230,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx + 120, -10); g.quadraticCurveTo(hx + 60, H * 0.3, hx + (phase === 'reel' ? (fx - 0.5) * 60 : 0), under ? hy + 8 : fy); g.stroke();
    if (!under && phase !== 'reel') { g.fillStyle = '#d33'; g.beginPath(); g.arc(hx, fy, 8, Math.PI, 0); g.fill(); g.fillStyle = '#eee'; g.beginPath(); g.arc(hx, fy, 8, 0, Math.PI); g.fill(); }
    // prompts
    g.textAlign = 'center'; g.font = '600 16px Alegreya, serif'; g.fillStyle = 'rgba(20,30,40,0.85)';
    const tip = phase === 'cast' ? (casts > 0 ? 'Tap to drop the line' : '') : phase === 'wait' ? 'Wait for it... nibbles are tricks' : phase === 'bite' ? '' : phase === 'reel' ? (holding ? 'Reeling... let go if it goes red' : 'Hold to reel') : '';
    if (tip) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W / 2 - 150, H * 0.33 - 18, 300, 28); g.fillStyle = '#fff'; g.fillText(tip, W / 2, H * 0.33); }
    if (phase === 'bite') { g.font = '900 64px Cinzel, serif'; g.fillStyle = '#fff'; g.strokeStyle = '#123'; g.lineWidth = 6; g.strokeText('!', hx, hy - 60); g.fillText('!', hx, hy - 60); }
    // reel gauges: tension (left) and the catch coming up (right)
    if (phase === 'reel') {
      const gx = W * 0.08, gy = H * 0.2, gh = H * 0.34, gw = 22;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(gx - 3, gy - 3, gw + 6, gh + 6);
      g.fillStyle = '#6a2a22'; g.fillRect(gx, gy, gw, gh * 0.22); g.fillStyle = '#2f5a3a'; g.fillRect(gx, gy + gh * 0.22, gw, gh * 0.53); g.fillStyle = '#2a3a4a'; g.fillRect(gx, gy + gh * 0.75, gw, gh * 0.25);
      g.fillStyle = tension >= 0.78 ? '#ff5a4a' : '#fff'; g.fillRect(gx - 6, gy + gh * (1 - tension) - 3, gw + 12, 6);
      const px = W * 0.88;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(px - 3, gy - 3, gw + 6, gh + 6); g.fillStyle = '#9cd0ff'; g.fillRect(px, gy + gh * (1 - prog), gw, gh * prog);
      g.font = '700 11px Cinzel, serif'; g.fillStyle = '#fff'; g.fillText('TENSION', gx + gw / 2, gy + gh + 18); g.fillText('CATCH', px + gw / 2, gy + gh + 18);
    }
    st.drawParts(dt); st.drawPops(dt); st.vignette();
    st.post(dt);
  });
}

// ---------- Ice crossing ----------
// Slide across the ice: a step goes until it hits a rock or the edge. Reach the far bank. Par is the shortest way.
function slideGoal(grid, n, x, y, dx, dy) { while (true) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= n || ny >= n || grid[ny][nx] === 1) return [x, y]; x = nx; y = ny; if (grid[y][x] === 2) return [x, y]; } }
function solveIce(grid, n, sx, sy) {
  const key = (x, y) => y * n + x, seen = new Map([[key(sx, sy), 0]]), q = [[sx, sy]];
  while (q.length) { const [x, y] = q.shift(), d = seen.get(key(x, y)); if (grid[y][x] === 2) return d;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [nx, ny] = slideGoal(grid, n, x, y, dx, dy); if (!seen.has(key(nx, ny))) { seen.set(key(nx, ny), d + 1); q.push([nx, ny]); } } }
  return -1;
}
function makeIce(n, minPar, seed) {
  let s0 = seed || Math.floor(Math.random() * 1e9); const r = () => { s0 = (s0 * 48271) % 2147483647; return s0 / 2147483647; };
  for (let tries = 0; tries < 4000; tries++) {
    const grid = Array.from({ length: n }, () => Array(n).fill(0));
    const rocks = Math.floor(n * n * (0.13 + r() * 0.06));
    for (let i = 0; i < rocks; i++) grid[Math.floor(r() * n)][Math.floor(r() * n)] = 1;
    const sx = Math.floor(r() * n), ex = Math.floor(r() * n);
    grid[n - 1][sx] = 0; grid[0][ex] = 2;
    const par = solveIce(grid, n, sx, n - 1);
    if (par >= minPar) return { grid, n, sx, sy: n - 1, par };
  }
  return null;
}
function ice(o) {
  const st = stage('icecross', o), g = st.g, P = makeIce(o.n || 7, o.minPar || 5, o.seed);
  let x = P.sx, y = P.sy, ax = x, ay = y, moves = 0, done = false, anim = 0, trail = [];
  st.title(o.name || 'Ice crossing', `Par ${P.par}`);
  st.say(o.who || 'Wren', o.mild ? (o.lineSoft || o.line) : o.line);
  const btns = document.createElement('div'); btns.className = 'mini-pad';
  btns.innerHTML = '<button data-d="0,-1">▲</button><div><button data-d="-1,0">◀</button><button class="mini-reset" aria-label="Start again" title="Start again">↺</button><button data-d="1,0">▶</button></div><button data-d="0,1">▼</button>';
  st.o.appendChild(btns);
  const go = (dx, dy) => {
    if (done || anim > 0) return;
    const [nx, ny] = slideGoal(P.grid, P.n, x, y, dx, dy);
    if (nx === x && ny === y) { st.shake = 3; buzz(20); return; }
    trail.push([x, y]); ax = x; ay = y; x = nx; y = ny; moves++; anim = 1; buzz(10);
    st.title(o.name || 'Ice crossing', `Moves ${moves} · par ${P.par}`);
    if (P.grid[y][x] === 2) { done = true; setTimeout(() => {
      const under = moves <= P.par; st.flash = 0.4; st.flashCol = '220,240,255'; buzz([30, 30, 80]); AU().sfx('tame');
      const c = st.card(`<h2>${under ? 'Clean across' : 'Across'}</h2><p>${moves} moves, par ${P.par}.</p><p>${o.reward(moves, P.par)}</p><button class="big gold">Done</button>`);
      c.querySelector('button').onclick = () => { st.end(); o.onDone(true, moves, P.par); };
    }, 450); }
  };
  btns.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('mini-reset')) { if (done) return; x = P.sx; y = P.sy; ax = x; ay = y; moves = 0; trail = []; st.title(o.name || 'Ice crossing', `Par ${P.par}`); return; } const [dx, dy] = b.dataset.d.split(',').map(Number); go(dx, dy); });
  // swipes work too
  let sw = null;
  st.o.addEventListener('pointerdown', e => { if (!e.target.closest('button,.mini-card')) sw = [e.clientX, e.clientY]; });
  st.o.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; if (Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx), 0); else go(0, Math.sign(dy)); });
  st.onLeave = () => { st.end(); o.onDone(false, moves, P.par); };
  if (o.debug) o.debug.get = () => ({ P, x, y });
  const face = new Image(); if (o.token) face.src = o.token;
  st.loop((dt, t) => {
    const W = st.W, H = st.H, cs = Math.min((W - 24) / P.n, (H * 0.56) / P.n), ox = (W - cs * P.n) / 2, oy = H * 0.13;
    anim = Math.max(0, anim - dt * 4);
    st.pre(dt);
    if (!st.backdrop(0.5)) { g.fillStyle = '#1a2630'; g.fillRect(0, 0, W, H); }
    for (let j = 0; j < P.n; j++) for (let i = 0; i < P.n; i++) {
      const v = P.grid[j][i], px = ox + i * cs, py = oy + j * cs;
      const ig = g.createLinearGradient(px, py, px + cs, py + cs); ig.addColorStop(0, '#dff0fb'); ig.addColorStop(1, '#a9cfe6');
      g.fillStyle = ig; g.fillRect(px + 1, py + 1, cs - 2, cs - 2);
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px + cs * 0.2, py + cs * 0.3); g.lineTo(px + cs * 0.5, py + cs * 0.15); g.stroke();
      if (v === 1) { g.fillStyle = '#5a6068'; g.beginPath(); g.ellipse(px + cs / 2, py + cs * 0.58, cs * 0.42, cs * 0.34, 0, 0, 7); g.fill(); g.fillStyle = '#7d848c'; g.beginPath(); g.ellipse(px + cs * 0.44, py + cs * 0.48, cs * 0.28, cs * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#f4fbff'; g.fillRect(px + cs * 0.25, py + cs * 0.3, cs * 0.35, cs * 0.08); }
      if (v === 2) { const a = 0.5 + 0.3 * Math.sin(t * 3); g.fillStyle = `rgba(255,210,120,${a})`; g.fillRect(px + 2, py + 2, cs - 4, cs - 4); g.font = `${cs * 0.5}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a3a10'; g.fillText('⚑', px + cs / 2, py + cs / 2); }
    }
    g.fillStyle = 'rgba(120,160,190,0.35)'; for (const [tx, ty] of trail) { g.beginPath(); g.arc(ox + tx * cs + cs / 2, oy + ty * cs + cs / 2, cs * 0.12, 0, 7); g.fill(); }
    const e = 1 - anim * anim, cx = ox + (ax + (x - ax) * e) * cs + cs / 2, cy = oy + (ay + (y - ay) * e) * cs + cs / 2, rr = cs * 0.36;
    g.save(); g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.closePath(); g.fillStyle = '#2b1c10'; g.fill(); if (face.complete && face.naturalWidth) { g.clip(); g.drawImage(face, cx - rr, cy - rr * 1.2, rr * 2, rr * 2.6); } g.restore();
    g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke();
    st.drawParts(dt); st.drawPops(dt);
    st.post(dt);
  });
}

// ---------- Rune stones ----------
// Touch a rune and it flips, with the runes beside it. Light them all.
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
function runes(o) {
  const st = stage('runes', o), g = st.g, n = o.n || 4;
  let s0 = o.seed || Math.floor(Math.random() * 1e9); const r = () => { s0 = (s0 * 48271) % 2147483647; return s0 / 2147483647; };
  const lit = Array.from({ length: n }, () => Array(n).fill(true));
  const flip = (i, j) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < n && y < n) lit[y][x] = !lit[y][x]; } };
  const k = o.scramble || n + 2, pressed = new Set();
  while (pressed.size < k) { const i = Math.floor(r() * n), j = Math.floor(r() * n); if (!pressed.has(j * n + i)) { pressed.add(j * n + i); flip(i, j); } }
  const par = pressed.size;
  if (o.debug) o.debug.get = () => ({ pressed: [...pressed], n, geo: geo() });
  if (lit.every(row => row.every(Boolean))) flip(0, 0);
  const glyph = Array.from({ length: n * n }, (_, i) => RUNES[(i * 7 + Math.floor(r() * 5)) % RUNES.length]);
  let moves = 0, done = false; const pulse = Array.from({ length: n * n }, () => 0);
  st.title(o.name || 'Rune stones', `Light every rune · par ${par}`);
  st.say(o.who || 'Morwen', o.mild ? (o.lineSoft || o.line) : o.line);
  const reset = document.createElement('div'); reset.className = 'mini-pad'; reset.innerHTML = '<button class="sm mini-reset">Give up for now</button>'; st.o.appendChild(reset);
  reset.querySelector('button').onclick = () => { if (!done) { st.end(); o.onDone(false, moves, par); } };
  st.onLeave = () => { st.end(); o.onDone(false, moves, par); };
  const geo = () => { const W = st.W, H = st.H, cs = Math.min((W - 40) / n, (H * 0.5) / n); return { cs, ox: (W - cs * n) / 2, oy: H * 0.17 }; };
  st.o.addEventListener('pointerdown', e => {
    if (done || e.target.closest('button,.mini-card')) return;
    const { cs, ox, oy } = geo(), i = Math.floor((e.clientX - ox) / cs), j = Math.floor((e.clientY - oy) / cs);
    if (i < 0 || j < 0 || i >= n || j >= n) return;
    flip(i, j); moves++; buzz(12); AU().sfx('place');
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < n && y < n) pulse[y * n + x] = 1; }
    st.title(o.name || 'Rune stones', `Moves ${moves} · par ${par}`);
    if (lit.every(row => row.every(Boolean))) { done = true; setTimeout(() => {
      st.flash = 0.5; st.flashCol = '170,220,255'; buzz([30, 30, 90]); AU().sfx('magic');
      const c = st.card(`<h2>The stones wake</h2><p>${moves} touches, par ${par}.</p><p>${o.reward(moves, par)}</p><button class="big gold">Done</button>`);
      c.querySelector('button').onclick = () => { st.end(); o.onDone(true, moves, par); };
    }, 500); }
  });
  st.loop((dt, t) => {
    const W = st.W, H = st.H, { cs, ox, oy } = geo();
    st.pre(dt);
    if (!st.backdrop(0.72)) { g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const on = lit[j][i], px = ox + i * cs + cs / 2, py = oy + j * cs + cs / 2, p = pulse[j * n + i]; pulse[j * n + i] = Math.max(0, p - dt * 3);
      g.fillStyle = '#3a3f48'; g.beginPath(); g.ellipse(px, py, cs * 0.44, cs * 0.46, 0, 0, 7); g.fill();
      g.fillStyle = '#4c525c'; g.beginPath(); g.ellipse(px - cs * 0.04, py - cs * 0.05, cs * 0.38, cs * 0.38, 0, 0, 7); g.fill();
      if (on) { g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(px, py, 2, px, py, cs * 0.6); rg.addColorStop(0, `rgba(120,200,255,${0.55 + 0.15 * Math.sin(t * 3 + i + j)})`); rg.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = rg; g.fillRect(px - cs, py - cs, cs * 2, cs * 2); g.globalCompositeOperation = 'source-over'; }
      g.font = `${cs * 0.44}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#e8f6ff' : '#22262c';
      g.save(); g.translate(px, py); g.scale(1 + p * 0.15, 1 + p * 0.15); g.fillText(glyph[j * n + i], 0, 2); g.restore();
    }
    st.drawParts(dt); st.drawPops(dt); st.vignette();
    st.post(dt);
  });
}

// ---------- Kindling: dice at camp ----------
// Two dice, first to 40. Roll as often as you dare: the throw adds to the pot. Any 1 and the pot is gone.
// Double 1s loses the pot and 10 banked. Any other double counts twice and you must throw again. Bank to keep the pot.
// Each companion has a nerve (when they bank). Dace cheats: a seven turns up on his die now and then. Call it.
const DICE_SAY = {
  bram: { start: [['Dice? Oh, you poor bastard. Sit down.', 'Dice? Oh, you poor beggar. Sit down.']], bust: [['ONE?! Who made these? I\'ll fucking burn them.', 'ONE?! Who made these? I\'ll burn them.'], ['Every time. Every bloody time.', 'Every time. Every single time.']],
    you: [['Ha! Go on, cry about it.', 'Ha! Go on, cry about it.']], bank: [['Bank it? I\'m not a coward. ...Fine. Bank.', 'Bank it? I\'m not a coward. ...Fine. Bank.']], win: [['Get IN! Pay up, brother.', 'Get IN! Pay up, brother.']], lose: [['Best of three. Best of five. Sit DOWN.', 'Best of three. Best of five. Sit DOWN.']] },
  wren: { start: [['I\'ll play. Don\'t sulk when I take your money.', 'I\'ll play. Don\'t sulk when I take your money.']], bust: [['Oh, piss off.', 'Oh, get lost.'], ['That one\'s weighted. I\'m checking it.', 'That one\'s weighted. I\'m checking it.']],
    you: [['Oh no. Oh dear. Anyway.', 'Oh no. Oh dear. Anyway.']], bank: [['That\'ll do. I\'m not greedy. I\'m patient.', 'That\'ll do. I\'m not greedy. I\'m patient.']], win: [['Thanks for the coin, sunshine.', 'Thanks for the coin, sunshine.']], lose: [['You cheated. I don\'t know how. You cheated.', 'You cheated. I don\'t know how. You cheated.']] },
  isolde: { start: [['The odds of a one on two dice are eleven in thirty-six. I\'ve done the sums. I\'m going to win.', 'The odds of a one on two dice are eleven in thirty-six. I\'ve done the sums. I\'m going to win.']], bust: [['That is statistically rude.', 'That is statistically rude.']],
    you: [['Eleven in thirty-six. I did warn you.', 'Eleven in thirty-six. I did warn you.']], bank: [['Banking. The sums say bank.', 'Banking. The sums say bank.']], win: [['Mathematics. Not luck. Mathematics.', 'Mathematics. Not luck. Mathematics.']], lose: [['The sums were right. The dice were wrong.', 'The sums were right. The dice were wrong.']] },
  hesk: { start: [['My wolf plays better than you. She eats the dice, mind.', 'My wolf plays better than you. She eats the dice, mind.']], bust: [['Hm. The bones don\'t like me tonight.', 'Hm. The bones don\'t like me tonight.']],
    you: [['The bones bit you. They do that.', 'The bones bit you. They do that.']], bank: [['Enough. Never eat the whole kill.', 'Enough. Never eat the whole kill.']], win: [['Good hunt.', 'Good hunt.']], lose: [['You hunt well. For a townie.', 'You hunt well. For a townie.']] },
  dace: { start: [['A friendly game. Friendly. Why are you looking at my sleeves?', 'A friendly game. Friendly. Why are you looking at my sleeves?']], bust: [['Well that\'s just unkind.', 'Well that\'s just unkind.']],
    you: [['Shame. Real shame. Anyway, my go.', 'Shame. Real shame. Anyway, my go.']], bank: [['I\'ll take that, ta.', 'I\'ll take that, ta.']], win: [['Pleasure doing business.', 'Pleasure doing business.']], lose: [['You\'re a natural. I hate it.', 'You\'re a natural. I hate it.']],
    caught: [['That seven? That\'s... a smudge. It\'s a smudge. Fine. FINE.', 'That seven? That\'s... a smudge. It\'s a smudge. Fine. FINE.']], wrong: [['Calling me a cheat? Me? When I\'m not even cheating? That\'s five points, you suspicious git.', 'Calling me a cheat? Me? When I\'m not even cheating? That\'s five points, you suspicious git.']] },
  aldric: { start: [['I will play, though dice are a vice. A small one. I shall confess it later.', 'I will play, though dice are a vice. A small one. I shall confess it later.']], bust: [['Fortune humbles the proud. And me.', 'Fortune humbles the proud. And me.']],
    you: [['Take heart. Fortune is fickle.', 'Take heart. Fortune is fickle.']], bank: [['Prudence.', 'Prudence.']], win: [['Well played, both. Mostly me.', 'Well played, both. Mostly me.']], lose: [['A fair contest. I shall pray for better dice.', 'A fair contest. I shall pray for better dice.']] },
  morwen: { start: [['I don\'t gamble. I know how it ends. Roll.', 'I don\'t gamble. I know how it ends. Roll.']], bust: [['I saw that coming. I did it anyway. For the drama.', 'I saw that coming. I did it anyway. For the drama.']],
    you: [['The water told me you\'d do that.', 'The water told me you\'d do that.']], bank: [['Enough.', 'Enough.']], win: [['As foretold.', 'As foretold.']], lose: [['The water lied. I\'ll be having words with it.', 'The water lied. I\'ll be having words with it.']] },
};
const NERVE = { bram: 22, wren: 13, isolde: 16, hesk: 18, dace: 15, aldric: 10, morwen: 0 };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8] };
function dice(o) {
  const st = stage('dice', o), who = o.id, name = o.name, mild = !!o.mild, GOAL = 40;
  const say = (k, me) => { const L = (DICE_SAY[who] || DICE_SAY.bram)[k]; if (!L) return; const l = pick(L); st.say(me ? o.you : name, mild ? l[1] : l[0]); };
  st.title('Kindling', `First to ${GOAL}${o.stake ? ' · ' + o.stake + ' gold on it' : ''}`);
  const box = document.createElement('div'); box.className = 'dice-ui';
  box.innerHTML = `<div class="dice-scores"><div class="ds you"><b>${o.you}</b><span class="sc">0</span></div><div class="ds them"><b>${name}</b><span class="sc">0</span></div></div>
    <div class="dice-pot">Pot <b>0</b></div><div class="dice-row"><div class="die"></div><div class="die"></div></div><div class="dice-note"></div>
    <div class="dice-btns"><button class="big gold" data-k="roll">Roll</button><button class="big" data-k="bank">Bank</button></div><button class="big dice-call" data-k="call" hidden>Call it! That's a seven</button>`;
  st.o.appendChild(box);
  const $ = q => box.querySelector(q), dies = box.querySelectorAll('.die');
  const score = { you: 0, them: 0 };
  let pot = 0, turn = 'you', mustRoll = false, busy = false, over = false, cheatLive = false, cheatTimer = 0;
  const nerve = NERVE[who] != null ? NERVE[who] : 16;
  const draw = (a, b) => [a, b].forEach((v, i) => { dies[i].innerHTML = (PIPS[v] || []).map(p => `<i style="grid-area:${Math.floor(p / 3) + 1}/${p % 3 + 1}"></i>`).join(''); dies[i].classList.toggle('seven', v === 7); });
  const upd = () => {
    box.querySelector('.you .sc').textContent = score.you; box.querySelector('.them .sc').textContent = score.them;
    $('.dice-pot b').textContent = pot;
    box.querySelector('.you').classList.toggle('on', turn === 'you'); box.querySelector('.them').classList.toggle('on', turn === 'them');
    $('[data-k=roll]').disabled = turn !== 'you' || busy || over; $('[data-k=bank]').disabled = turn !== 'you' || busy || over || mustRoll || !pot;
  };
  const note = t => { $('.dice-note').innerHTML = t; };
  const finish = () => {
    over = true; upd();
    const won = score.you >= GOAL;
    say(won ? 'lose' : 'win');
    setTimeout(() => {
      const c = st.card(`<h2>${won ? 'You win' : name + ' wins'}</h2><p>${score.you} to ${score.them}</p><p>${o.reward(won)}</p><button class="big gold">Done</button>`);
      c.querySelector('button').onclick = () => { st.end(); o.onDone(won); };
    }, 900);
  };
  const pass = () => { pot = 0; mustRoll = false; turn = turn === 'you' ? 'them' : 'you'; upd(); if (turn === 'them') setTimeout(aiStep, 1000); };
  // one throw: tumble, then land
  const roll = (side, done) => {
    busy = true; upd();
    let n = 0; const iv = setInterval(() => { draw(1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)); dies.forEach(d => { d.style.rotate = (Math.random() * 40 - 20) + 'deg'; }); if (++n > 8) { clearInterval(iv); land(); } }, 70);
    const land = () => {
      let a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
      let cheat = false;
      if (side === 'them' && who === 'dace' && Math.random() < 0.18) { cheat = true; if (Math.random() < 0.5) a = 7; else b = 7; }
      draw(a, b); dies.forEach(d => { d.style.rotate = '0deg'; }); buzz(15); AU().sfx('place');
      busy = false;
      if (cheat) { cheatLive = true; $('.dice-call').hidden = false; clearTimeout(cheatTimer); cheatTimer = setTimeout(() => { cheatLive = false; $('.dice-call').hidden = true; }, 1600); }
      done(a, b, cheat);
    };
  };
  const result = (a, b, side) => {
    if (a === 1 && b === 1) { const lost = Math.min(10, score[side]); score[side] -= lost; note(`<b class="bad">Snake eyes!</b> Pot gone and ${lost} off the bank.`); st.shake = 10; return 'bust'; }
    if (a === 1 || b === 1) { note(`<b class="bad">A one.</b> The pot's gone.`); st.shake = 5; return 'bust'; }
    if (a === b) { pot += (a + b) * 2; mustRoll = true; note(`<b class="up">Doubles!</b> +${(a + b) * 2}, and you must throw again.`); return 'double'; }
    pot += a + b; mustRoll = false; note(`+${a + b}`); return 'ok';
  };
  const youRoll = () => {
    if (turn !== 'you' || busy || over) return;
    roll('you', (a, b) => {
      const r = result(a, b, 'you'); upd();
      if (r === 'bust') { say('you'); setTimeout(pass, 1100); }
      else if (score.you + pot >= GOAL && !mustRoll) { /* can bank to win */ }
    });
  };
  const youBank = () => {
    if (turn !== 'you' || busy || mustRoll || !pot || over) return;
    score.you += pot; note(`You bank ${pot}.`); pot = 0; upd();
    if (score.you >= GOAL) return finish();
    pass();
  };
  const aiStep = () => {
    if (over || turn !== 'them') return;
    const want = who === 'morwen' ? 8 + Math.floor(Math.random() * 18) : nerve;
    const behind = score.you - score.them;
    const target = Math.max(6, want + (behind > 12 ? 6 : 0));
    if (!mustRoll && pot > 0 && (pot >= target || score.them + pot >= GOAL)) {
      score.them += pot; note(`${name} banks ${pot}.`); say('bank'); pot = 0; upd();
      if (score.them >= GOAL) return finish();
      return setTimeout(pass, 1000);
    }
    roll('them', (a, b, cheat) => {
      const r = cheat ? (pot += 7 + (a === 7 ? b : a), mustRoll = false, note(`+${a + b}`), 'ok') : result(a, b, 'them');
      upd();
      if (r === 'bust') { say('bust'); return setTimeout(pass, 1300); }
      setTimeout(aiStep, cheat ? 1800 : 1000);
    });
  };
  const call = () => {
    if (over) return;
    $('.dice-call').hidden = true;
    if (cheatLive) { cheatLive = false; clearTimeout(cheatTimer); const lost = Math.min(10, score.them); score.them -= lost; pot = 0; note(`<b class="up">Caught!</b> Dace loses the pot and ${lost} points.`); say('caught'); st.flash = 0.3; upd(); turn = 'them'; setTimeout(pass, 300); }
    else { score.you = Math.max(0, score.you - 5); note('<b class="bad">He wasn\'t cheating.</b> -5.'); say('wrong'); upd(); }
  };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'roll') youRoll(); if (b.dataset.k === 'bank') youBank(); if (b.dataset.k === 'call') call(); });
  st.onLeave = () => { if (!over) { over = true; st.end(); o.onDone(false, true); } else st.end(); };
  say('start'); draw(5, 2); upd();
  note(`Roll to build the pot. A <b>1</b> loses it. Doubles count twice but you must roll again. Bank to keep it.${who === 'dace' ? ' Watch his dice.' : ''}`);
  // a quiet backdrop with the fire flickering
  st.loop((dt, t) => { const g = st.g, W = st.W, H = st.H; st.pre(dt); if (!st.backdrop(0.7)) { g.fillStyle = '#140c08'; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(W / 2, H, 10, W / 2, H, H * 0.7); rg.addColorStop(0, `rgba(255,140,50,${0.3 + 0.08 * Math.sin(t * 6) * Math.sin(t * 2.3)})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    if (Math.random() < 0.3) st.burst(W / 2 + rnd(-60, 60), H * 0.98, 1, { ang: -Math.PI / 2, spread: 0.4, v0: 60, v1: 160, grav: -30, l0: 1.2, l1: 2.6, r0: 1, r1: 2 });
    st.drawParts(dt); st.post(dt); });
}

root.MINI = { forge, lock, stage, fish, ice, runes, makeIce, solveIce, dice };
})(this);
