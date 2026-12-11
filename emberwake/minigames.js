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

root.MINI = { forge, lock, stage };
})(this);
