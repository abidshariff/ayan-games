// Ayaan's Bottle Hop: hold to charge, release to flip the bottle and land it upright on the next table!
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 960, H = 540, UIF = '"Avenir Next","Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif', FAT = '"Arial Rounded MT Bold","Arial Black","Avenir Next Heavy",Impact,sans-serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
let resK = 1, frameMs = 16, resCap = 2;
function fitCanvas() { const de = document.documentElement, vw = de.clientWidth, vh = de.clientHeight, w = Math.floor(Math.min(vw, vh * 16 / 9)), h = Math.floor(w * 9 / 16); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.style.left = Math.floor((vw - w) / 2) + 'px'; cv.style.top = Math.floor((vh - h) / 2) + 'px'; }
addEventListener('resize', fitCanvas); fitCanvas();
function cvPos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
const SV = Object.assign({ coins: 0, skin: 0, own: [0], up: { lives: 0, jump: 0, steady: 0, meter: 0 }, done: [] }, JSON.parse(localStorage.getItem('ayaan-bottlehop2') || '{}'));
const saveSV = () => localStorage.setItem('ayaan-bottlehop2', JSON.stringify(SV));

// ---------- bottles ----------
const SKINS = [
  { n: 'Water Bottle', jumps: 2, price: 0, prof: [[0, 38], [5, 50], [14, 54], [150, 54], [180, 50], [212, 34], [232, 19], [250, 16], [262, 16]], cap: [19, 20, '#2f9bff'], liq: ['#9be0ff', '#3b9bea'], glass: [.12, 'rgba(210,238,255,'], f: .5, ribs: 1, label: ['#47a3ff', '#ffffff', ''] },
  { n: 'Cola', jumps: 3, price: 40, prof: [[0, 40], [6, 48], [30, 52], [60, 44], [85, 40], [120, 48], [165, 54], [195, 50], [222, 33], [244, 19], [262, 17]], cap: [20, 18, '#c8102e'], liq: ['#6a3216', '#2a1006'], glass: [.16, 'rgba(180,220,230,'], f: .6, label: ['#d6102c', '#fff', 'COLA'] },
  { n: 'Green Glass', jumps: 3, price: 80, prof: [[0, 36], [5, 44], [16, 48], [135, 48], [165, 42], [195, 28], [215, 17], [260, 14], [300, 14], [306, 17]], cap: [17, 10, '#d8b24a'], liq: ['#f0b030', '#b06a10'], glass: [.34, 'rgba(60,150,80,'], f: .5, label: ['#f3e7c4', '#7a3b0a', 'ALE'] },
  { n: 'Wine Bottle', jumps: 4, price: 140, prof: [[0, 36], [5, 44], [16, 47], [150, 47], [185, 40], [215, 24], [235, 16], [310, 14], [318, 17]], cap: [17, 14, '#5a1020'], liq: ['#8a1a3a', '#34081a'], glass: [.5, 'rgba(25,55,30,'], f: .45, label: ['#efe3c9', '#5a1020', ''] },
  { n: 'Magic Potion', jumps: 4, price: 220, prof: [[0, 30], [8, 52], [30, 72], [62, 80], [100, 72], [128, 52], [150, 28], [170, 18], [205, 16]], cap: [18, 24, '#8b5a2b', 'cork'], liq: ['#e08bff', '#6a2cf0'], glass: [.12, 'rgba(210,180,255,'], f: .5, glow: 'rgba(190,110,255,' },
  { n: 'Golden Bottle', jumps: 5, price: 350, prof: [[0, 38], [5, 50], [14, 54], [150, 54], [180, 50], [212, 34], [232, 19], [250, 16], [262, 16]], cap: [19, 22, '#f6c21a', 'crown'], liq: ['#fff2a0', '#e0a000'], glass: [.2, 'rgba(255,230,140,'], f: .55, glow: 'rgba(255,200,60,' },
];
const SC = .30;   // game scale of the bottle art
const skinGeo = sk => { const top = sk.prof[sk.prof.length - 1][0] + sk.cap[1], hw = Math.max(...sk.prof.map(p => p[1])); return { top, ch: top / 2, hh: top / 2 * SC, hw: hw * SC * .92 }; };
function bottlePath(prof, grow = 0) {
  const L = prof.map(([h, w]) => [-(w + grow), -h]), R = prof.map(([h, w]) => [w + grow, -h]).reverse(), pts = L.concat(R);
  ctx.beginPath(); ctx.moveTo((pts[pts.length - 1][0] + pts[0][0]) / 2, (pts[pts.length - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } ctx.closePath();
}
// centre of the bottle at (cx,cy), angle th, squash sq (-1..1), liquid surface tilt sa
function drawBottle(sk, cx, cy, th, sc, sq, sa, tt) {
  const prof = sk.prof, top = prof[prof.length - 1][0], g = skinGeo(sk);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(th); ctx.scale(sc * (1 + .12 * sq), sc * (1 - .16 * sq)); ctx.translate(0, g.ch);   // origin = bottle bottom; the centre of the bottle sits at (cx,cy)
  if (sk.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(0, -g.ch, 10, 0, -g.ch, 260); gg.addColorStop(0, sk.glow + '.4)'); gg.addColorStop(1, sk.glow + '0)'); ctx.fillStyle = gg; ctx.fillRect(-300, -g.ch - 300, 600, 600); ctx.restore(); }
  bottlePath(prof); const [ga, gc] = sk.glass, bg = ctx.createLinearGradient(-60, 0, 60, 0); bg.addColorStop(0, gc + (ga + .3) + ')'); bg.addColorStop(.5, gc + ga + ')'); bg.addColorStop(1, gc + (ga + .22) + ')'); ctx.fillStyle = bg; ctx.fill();
  // liquid (surface stays level with the world, with slosh)
  ctx.save(); bottlePath(prof, -2.5); ctx.clip(); ctx.translate(0, -g.ch); ctx.rotate(-th + sa);
  const L0 = (g.ch - top * (.38 + sk.f * .5)), lg = ctx.createLinearGradient(-70, 0, 70, 0); lg.addColorStop(0, sk.liq[1]); lg.addColorStop(.3, sk.liq[0]); lg.addColorStop(.65, sk.liq[0]); lg.addColorStop(1, sk.liq[1]);
  ctx.globalAlpha = .94; ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-200, 300); ctx.lineTo(-200, L0); for (let i = -200; i <= 200; i += 8) ctx.lineTo(i, L0 + Math.sin(i * .1 + tt * 6) * (1.2 + Math.abs(sa) * 14)); ctx.lineTo(200, 300); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = -200; i <= 200; i += 8) { const yy = L0 + Math.sin(i * .1 + tt * 6) * (1.2 + Math.abs(sa) * 14); i === -200 ? ctx.moveTo(i, yy) : ctx.lineTo(i, yy); } ctx.stroke();
  ctx.restore();
  if (sk.label) { ctx.save(); bottlePath(prof, -.5); ctx.clip(); const [bgc, fg, word] = sk.label, ly = -top * .3, lh = top * .27; ctx.fillStyle = bgc; ctx.fillRect(-90, ly - lh, 180, lh); const lg2 = ctx.createLinearGradient(-60, 0, 60, 0); lg2.addColorStop(0, 'rgba(0,0,0,.3)'); lg2.addColorStop(.35, 'rgba(255,255,255,.14)'); lg2.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = lg2; ctx.fillRect(-90, ly - lh, 180, lh); if (word) { ctx.fillStyle = fg; ctx.font = '800 ' + (lh * .27) + 'px ' + UIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(word, 0, ly - lh * .5); } ctx.restore(); }
  if (sk.ribs) { ctx.save(); bottlePath(prof, -.5); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2.4; for (const hy of [26, 44, 62, 138, 156, 174]) { ctx.beginPath(); ctx.moveTo(-60, -hy); ctx.quadraticCurveTo(0, -hy + 7, 60, -hy); ctx.stroke(); } ctx.restore(); }
  bottlePath(prof); ctx.strokeStyle = 'rgba(240,250,255,.55)'; ctx.lineWidth = 2.2; ctx.stroke(); bottlePath(prof, -3.5); ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); bottlePath(prof, -1); ctx.clip(); const hw = prof[2][1];
  let hg = ctx.createLinearGradient(-hw * .88, 0, -hw * .55, 0); hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(.4, 'rgba(255,255,255,.7)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.fillRect(-hw * .9, -top * .9, hw * .4, top * .8);
  hg = ctx.createLinearGradient(hw * .62, 0, hw * .86, 0); hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(.5, 'rgba(255,255,255,.34)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.fillRect(hw * .6, -top * .8, hw * .3, top * .68);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-90, -9, 180, 9); ctx.restore();
  const [cw, chh, cc, ck] = sk.cap; ctx.save(); ctx.translate(0, -top);
  if (ck === 'cork') { ctx.fillStyle = '#9a6a38'; ctx.beginPath(); ctx.rect(-cw + 2, -chh + 8, cw * 2 - 4, chh); ctx.fill(); }
  else { const cg = ctx.createLinearGradient(-cw, 0, cw, 0); cg.addColorStop(0, cc); cg.addColorStop(.35, 'rgba(255,255,255,.55)'); cg.addColorStop(.6, cc); cg.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = cc; ctx.beginPath(); ctx.rect(-cw, -chh + 14, cw * 2, chh); ctx.fill(); ctx.fillStyle = cg; ctx.beginPath(); ctx.rect(-cw, -chh + 14, cw * 2, chh); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let i = -cw + 4; i < cw - 2; i += 4) { ctx.beginPath(); ctx.moveTo(i, -chh + 16); ctx.lineTo(i, 10); ctx.stroke(); } if (ck === 'crown') { ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(-cw, -chh + 14); for (let i = 0; i < 5; i++) { ctx.lineTo(-cw + (i + .5) * cw * 2 / 5, -chh + 5); ctx.lineTo(-cw + (i + 1) * cw * 2 / 5, -chh + 14); } ctx.fill(); } }
  ctx.restore(); ctx.restore();
}

// ---------- sound engine (everything is synthesised, no audio files) ----------
let AC = null, master, sfxG, musG, noiseBuf, airSrc = null, chargeOsc = null, ambNodes = null, musicOn = true, nextNote = 0, noteIdx = 0, woofT = 3, tickT = 0, warnT = 0, crT = 0, dripT = 2;
const muted = () => !!SV.mute;
function audio() {
  if (!AC) { try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted() ? 0 : .9; master.connect(AC.destination);
    sfxG = AC.createGain(); sfxG.connect(master); musG = AC.createGain(); musG.gain.value = .1; musG.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; startAmbient();
  } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume(); return AC;
}
function tone(f, d, type = 'sine', v = .1, f2, delay = 0, dest) {
  if (!audio()) return; const T = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + d);
  g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + .005); g.gain.exponentialRampToValueAtTime(.0001, T + d); o.connect(g); g.connect(dest || sfxG); o.start(T); o.stop(T + d + .02);
}
function noise(d, v, o = {}) {   // filtered noise burst
  if (!audio()) return; const T = AC.currentTime + (o.delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loopStart = 0; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f0 || 1000, T); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, T + d);
  g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + (o.att || .004)); g.gain.exponentialRampToValueAtTime(.0001, T + d); s.connect(f); f.connect(g); g.connect(o.dest || sfxG); s.start(T, Math.random() * 1.5); s.stop(T + d + .02);
}
const bonk = (f = 210, v = .22, delay = 0) => { tone(f, .14, 'sine', v, f * .55, delay); noise(.05, v * .5, { f0: 900, q: 1.5, delay }); };   // hollow plastic knock
const slosh = (v = .12, delay = 0) => noise(.28, v, { f0: 1600, f1: 500, q: 2, delay, att: .03 });
const MAT = { shop: 'stone', office: 'stone', apt: 'stone', lounger: 'fabric', cooler: 'plastic', ball: 'plastic', umbrella: 'fabric', crab: 'plastic', castle: 'stone', surf: 'plastic', guard: 'wood', rock: 'stone', turtle: 'plastic', ring: 'plastic', dolphin: 'plastic', pier: 'wood', jelly: 'fabric', sail: 'wood', float: 'plastic', light: 'metal', raft: 'wood', dune: 'fabric', curb: 'wood', mailbox: 'metal', hydrant: 'metal', car: 'metal', bus: 'metal', tl: 'metal', bird: 'fabric', awning: 'fabric', booth: 'glass', drone: 'plastic', balloons: 'plastic', lamp: 'metal', truck: 'metal', patio: 'glass', chair: 'plastic', bbq: 'metal', barrow: 'metal', pots: 'clay', seesaw: 'wood', dog: 'wood', bench: 'wood', bath: 'stone', stump: 'wood', swing: 'wood', picnic: 'wood', post: 'wood', barrel: 'plastic', shed: 'metal', armL: 'fabric', armR: 'fabric', seat: 'fabric', coffee: 'glass', tv: 'wood', shelfbk: 'wood', frame: 'frame', side: 'wood', counter: 'stone', micro: 'metal', fridge: 'metal', clock: 'clock', island: 'wood', dining: 'wood', stool: 'metal' };
const SFX = {
  hop(p) { bonk(300, .14); noise(.4, .16, { f0: 300, f1: 2200, q: .8, att: .05 }); slosh(.1, .05); for (let i = 0; i < 4; i++) noise(.03, .07, { type: 'highpass', f0: 3000, delay: i * .035 }); tone(280, .2, 'sine', .05, 700); },
  air() { tone(360, .22, 'sine', .11, 980); noise(.3, .14, { f0: 500, f1: 2600, q: .8, att: .04 }); tone(740, .1, 'triangle', .06, 1480, .05); },
  land(kind, power = 1) {
    const v = clamp(power, .4, 1.2); bonk(200 + Math.random() * 30, .26 * v); slosh(.13 * v, .02); const m = MAT[kind] || 'wood';
    if (m === 'fabric') noise(.16, .3 * v, { type: 'lowpass', f0: 380, q: .7 }); else if (m === 'wood') { tone(150, .09, 'triangle', .22 * v, 95); noise(.04, .18 * v, { f0: 1400, q: 1.5 }); }
    else if (m === 'glass') { tone(2200, .3, 'sine', .08 * v); tone(3350, .22, 'sine', .05 * v); noise(.02, .1, { type: 'highpass', f0: 5000 }); }
    else if (m === 'metal') { tone(1210, .32, 'sine', .08 * v); tone(1810, .26, 'sine', .05 * v); tone(2630, .18, 'sine', .03 * v); noise(.03, .09, { type: 'highpass', f0: 3500 }); }
    else if (m === 'clay') { tone(520, .12, 'triangle', .14 * v, 380); noise(.05, .16 * v, { f0: 2200, q: 2 }); }
    else if (m === 'plastic') { tone(260, .12, 'sine', .14 * v, 170); noise(.06, .1 * v, { f0: 1800, q: 1 }); }
    else if (m === 'stone') { noise(.04, .2 * v, { type: 'highpass', f0: 2500 }); tone(820, .08, 'sine', .08 * v); }
    else if (m === 'frame') { tone(160, .08, 'triangle', .18, 100); for (let i = 0; i < 5; i++) noise(.025, .13 * (1 - i * .15), { f0: 2600, q: 3, delay: .05 + i * .055 }); }
    else if (m === 'clock') { tone(1900, .35, 'sine', .07); tone(2500, .28, 'sine', .05); noise(.03, .1, { type: 'highpass', f0: 4000 }); for (let i = 0; i < 3; i++) tone(2800, .03, 'square', .03, 0, .08 + i * .06); }
  },
  boing() { tone(260, .45, 'sine', .22, 1100); tone(520, .4, 'triangle', .1, 1500, .04); noise(.08, .12, { f0: 1800, q: 2 }); },
  perfect() { tone(1319, .2, 'triangle', .08, 0, .08); tone(1760, .28, 'triangle', .07, 0, .15); },
  checkpoint() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .1, 0, i * .07)); },
  coin() { tone(988, .1, 'square', .05); tone(1319, .3, 'square', .05, 0, .07); tone(2637, .25, 'sine', .04, 0, .07); },
  fail() { bonk(190, .3); noise(.25, .22, { type: 'lowpass', f0: 1200, f1: 200 }); tone(340, .5, 'sawtooth', .07, 150, .12); tone(260, .6, 'sawtooth', .06, 100, .35); },
  bounce(n) { bonk(220 - n * 25, .2); slosh(.07, .02); },
  floor() { tone(90, .15, 'triangle', .3, 55); bonk(180, .25); noise(.12, .15, { type: 'lowpass', f0: 800 }); },
  tip(kind) { if (kind === 'sand') { noise(.6, .3, { type: 'lowpass', f0: 1400, f1: 300 }); tone(120, .4, 'triangle', .12, 50); } else if (kind === 'wash') { noise(.9, .32, { f0: 500, f1: 2000, q: .6, att: .1 }); tone(300, .5, 'sine', .08, 100); } else if (kind === 'zap') { noise(.35, .3, { type: 'highpass', f0: 3000 }); tone(1800, .3, 'sawtooth', .1, 120); tone(90, .3, 'square', .1); } else if (kind === 'bbq') { noise(.5, .3, { type: 'highpass', f0: 5000 }); tone(500, .3, 'sine', .12, 1400); tone(900, .25, 'triangle', .08, 1800, .1); } else if (kind === 'frame' || kind === 'seesaw') { noise(.3, .3, { type: 'lowpass', f0: 1800, f1: 300 }); tone(130, .25, 'triangle', .2, 60); } else { for (let i = 0; i < 4; i++) tone(2600 - i * 150, .08, 'square', .05, 0, i * .05); noise(.25, .25, { type: 'lowpass', f0: 1500, f1: 250, delay: .15 }); tone(1500, .3, 'sine', .08, 700, .12); } },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .35, 'triangle', .1, 0, i * .1); tone(f * 2, .25, 'sine', .04, 0, i * .1); }); tone(1568, .8, 'triangle', .09, 0, .5); noise(.15, .35, { type: 'highpass', f0: 2500, delay: .02 }); tone(900, .6, 'sine', .1, 500, .02); tone(1330, .5, 'sine', .07, 780, .02); for (let i = 0; i < 6; i++) noise(.03, .12, { type: 'bandpass', f0: 3000 + i * 400, delay: .3 + i * .09, q: 4 }); },
  pop() { noise(.08, .35, { f0: 900, q: .8 }); tone(240, .12, 'sine', .2, 90); noise(.35, .12, { type: 'highpass', f0: 4000, f1: 2000, delay: .03 }); },
  cheer() { noise(1.8, .16, { f0: 1400, f1: 1900, q: .5, att: .5 }); noise(1.6, .1, { f0: 700, f1: 900, q: .4, att: .6 }); for (let i = 0; i < 10; i++) noise(.03, .12, { f0: 2500, q: 5, delay: .2 + i * .15 }); },
  burst() { tone(1500 + Math.random() * 800, .5, 'sine', .04, 400); noise(.12, .12, { type: 'highpass', f0: 3000 }); },
  click() { tone(660, .05, 'sine', .06, 440); },
  buy() { noise(.03, .12, { type: 'highpass', f0: 4000 }); tone(1568, .12, 'triangle', .07, 0, .03); tone(2093, .35, 'triangle', .07, 0, .1); },
  nope() { tone(150, .14, 'sawtooth', .06); tone(120, .16, 'sawtooth', .06, 0, .1); },
  heart() { tone(520, .15, 'triangle', .08, 260); },
};
function startAir() { if (!audio() || airSrc) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; f.frequency.value = 600; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxG); s.start(); airSrc = { s, f, g }; }
function stopAir() { if (!airSrc) return; const a = airSrc; airSrc = null; try { a.g.gain.setTargetAtTime(0, AC.currentTime, .05); a.s.stop(AC.currentTime + .3); } catch (e) { } }
function startCharge() { if (!audio() || chargeOsc) return; const o = AC.createOscillator(), g = AC.createGain(), lf = AC.createOscillator(), lg = AC.createGain(); o.type = 'sine'; o.frequency.value = 220; g.gain.value = 0.0001; g.gain.setTargetAtTime(.05, AC.currentTime, .05); lf.frequency.value = 7; lg.gain.value = 8; lf.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(sfxG); o.start(); lf.start(); chargeOsc = { o, g, lf }; }
function stopCharge() { if (!chargeOsc) return; const c = chargeOsc; chargeOsc = null; try { c.g.gain.setTargetAtTime(0, AC.currentTime, .03); c.o.stop(AC.currentTime + .2); c.lf.stop(AC.currentTime + .2); } catch (e) { } }
function startAmbient() {
  const mk = (type, f, q) => { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(); return g; };
  const hum = AC.createOscillator(), hg = AC.createGain(); hum.type = 'sawtooth'; hum.frequency.value = 55; const hf = AC.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 140; hg.gain.value = 0; hum.connect(hf); hf.connect(hg); hg.connect(sfxG); hum.start();
  ambNodes = { tv: mk('bandpass', 1800, .6), fridge: hg, room: mk('lowpass', 300, .5) };
}
function ambientUpdate(dt) {
  if (!AC || !ambNodes) return; const x = (state === 'play' || state === 'over' || state === 'win') ? B.x : -9999, T = AC.currentTime;
  const yard = lvl >= 1; ambNodes.tv.gain.setTargetAtTime(yard ? 0 : clamp(1 - Math.abs(x - 960) / 520, 0, 1) * .035, T, .15); ambNodes.fridge.gain.setTargetAtTime(yard ? 0 : clamp(1 - Math.abs(x - 2755) / 560, 0, 1) * .045, T, .15); ambNodes.room.gain.setTargetAtTime(state === 'play' ? (yard ? .02 : .012) : 0, T, .3);
  if (state === 'play' && !yard && Math.abs(x - 2150) < 420 && (dripT -= dt) < 0) { dripT = rnd(2, 4.5); tone(1400, .08, 'sine', .04, 700); tone(2100, .05, 'sine', .02, 0, .05); }
  if (state === 'play' && yard) { if ((dripT -= dt) < 0) { dripT = rnd(1.2, 3.4); const f0 = 2600 + Math.random() * 1400; if (lvl === 3) { tone(1700, .35, 'sawtooth', .02, 1100); tone(1900, .3, 'sawtooth', .016, 1300, .3); } else for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) tone(f0 + i * 120, .06, 'sine', .03, f0 * 1.4, i * .09); } if (lvl === 3) { hornT -= dt; if (hornT < 0) { hornT = rnd(3.5, 5.5); noise(2.6, .1, { f0: 400, f1: 1700, q: .6, att: .9 }); } const sw = surgeWarn(t); if (sw && !swPrev) { noise(2, .2, { type: 'lowpass', f0: 250, f1: 900, att: .6 }); tone(70, 2, 'sine', .15, 40); } swPrev = sw; }
  if (lvl === 2) { hornT -= dt; if (hornT < 0) { hornT = rnd(4, 9); const f = [330, 415, 392][Math.floor(rnd(0, 3))]; tone(f, .3, 'sawtooth', .04); tone(f * 1.26, .3, 'sawtooth', .035); } } woofT -= dt; if (lvl === 1 && woofT < 0 && Math.abs(x - 1675) < 520) { woofT = rnd(5, 9); noise(.12, .22, { f0: 500, f1: 300, q: 1.5 }); tone(260, .14, 'sawtooth', .1, 140); tone(300, .12, 'sawtooth', .09, 150, .22); noise(.1, .18, { f0: 500, f1: 300, q: 1.5, delay: .22 }); } }
  if (state === 'play' && B && B.mode === 'air' && airSrc) { const sp = Math.hypot(B.vx, B.vy); airSrc.g.gain.setTargetAtTime(clamp(sp / 900, 0, 1) * .1, T, .05); airSrc.f.frequency.setTargetAtTime(300 + sp * 1.4 + Math.abs(B.w) * 40, T, .05); }
}
// gentle looping music (ukulele-ish plucks over a soft bass)
const MEL = [0, 2, 4, 7, 4, 2, 4, 0, 5, 4, 2, 4, 7, 9, 7, 4], BASS = [0, 0, 5, 5, 7, 7, 0, 0], SCALE = [0, 2, 4, 5, 7, 9, 11];
function musicUpdate() {
  if (!AC || !musicOn || muted() || (state !== 'play' && state !== 'title' && state !== 'levels' && state !== 'shop')) { nextNote = 0; return; }
  const beat = .26; if (!nextNote || nextNote < AC.currentTime - .5) nextNote = AC.currentTime + .05;
  while (nextNote < AC.currentTime + .25) { const i = noteIdx++, m = MEL[i % 16], deg = SCALE[m % 7] + 12 * Math.floor(m / 7), f = 261.63 * Math.pow(2, (deg + (Math.floor(i / 32) % 2 ? 2 : 0)) / 12);
    if (i % 2 === 0 || i % 16 === 7) tone(f, .28, 'triangle', .5, 0, nextNote - AC.currentTime, musG); if (i % 4 === 0) tone(130.81 * Math.pow(2, BASS[(i / 4 | 0) % 8] / 12), .45, 'sine', .6, 0, nextNote - AC.currentTime, musG); if (i % 2 === 1) noise(.03, .12, { type: 'highpass', f0: 6000, dest: musG, delay: nextNote - AC.currentTime }); nextNote += beat; }
}
function toggleMute() { SV.mute = !SV.mute; saveSV(); if (master) master.gain.setTargetAtTime(muted() ? 0 : .9, AC.currentTime, .05); }

// ---------- level 1: the house ----------
const FY = 620, G = 1500;
const UP = { lives: { n: 'Extra Life', d: 'Start with one more chance.', cost: [20, 40], icon: '❤️' }, jump: { n: 'Extra Air Jump', d: 'One more jump in the air.', cost: [30, 60], icon: '🦘' }, steady: { n: 'Steady Hands', d: 'Wobbly things take longer to tip.', cost: [15, 30, 45], icon: '🤲' }, meter: { n: 'Slow Meter', d: 'The power bar moves slower.', cost: [15, 30], icon: '⏱️' } };
const LV = [{ name: 'The House', sub: 'Hop all the way to the trash can!' }, { name: 'The Backyard', sub: 'Hot grills, seesaws and swings!' }, { name: 'The Road', sub: 'Cars, birds, drones and traffic lights!' }, { name: 'The Beach', sub: 'Tides, waves, gulls and bouncy floats!' }, ...['The School', 'The Space Station'].map(n => ({ name: n, sub: 'Coming soon', soon: 1 }))];
const P = (k, x0, x1, h, o = {}) => Object.assign({ k, x0, x1, top: FY - h, h, t: 0, a: 0, kick: 0 }, o);
function buildHouse() {
  return [
    P('armL', 60, 170, 120, { cp: 1 }), P('seat', 190, 320, 70), P('armR', 330, 420, 120),
    P('coffee', 540, 740, 95), P('tv', 860, 1060, 150, { cp: 1 }),
    P('shelfbk', 1180, 1350, 260), P('frame', 1480, 1570, 340, { sens: { safe: 1.7 } }), P('side', 1740, 1860, 150),
    P('counter', 2030, 2560, 210, { cp: 1 }), P('micro', 2400, 2520, 320), P('fridge', 2680, 2830, 430, { cp: 1 }),
    P('clock', 3000, 3070, 400, { sens: { safe: 1.5 } }), P('island', 3250, 3420, 250, { cp: 1 }), P('dining', 3560, 3780, 200), P('stool', 3950, 4040, 170),
  ];
}
const BIN1 = { x0: 4210, x1: 4360, mx0: 4240, mx1: 4330, top: FY - 130 }, BIN2 = { x0: 4230, x1: 4380, mx0: 4260, mx1: 4350, top: FY - 130 };
let BIN = BIN1, lvl = 0;
let conf = [], sparks = [], fwT = 0, popped = 0, plats = [], coins = [], state = 'title', t = 0, B = null, camX = 0, camY = 120, lives = 3, maxLives = 3, cpIdx = 0, charge = 0, charging = false, chDir = 1, parts = [], floats = [], shake = 0, deadT = 0, rays = 0, bok = [], btns = [], gained = 0, winT = 0, lostLife = false, shopMsg = '';
const sk = () => SKINS[SV.skin], jumpsTotal = () => sk().jumps + SV.up.jump;
function skinGeoNow() { return skinGeo(sk()); }
// ---------- level 2: the backyard ----------
function buildYard() {
  const L = [P('patio', 60, 200, 110, { cp: 1 }), P('chair', 290, 380, 75), P('bbq', 500, 650, 150, { cp: 1, sens: { safe: 1.5 }, fling: 1 }), P('barrow', 790, 910, 90), P('pots', 1060, 1140, 165),
    P('seesaw', 1290, 1420, 130, { cp: 1, sens: { safe: 1.7 }, pv: 14 }), P('dog', 1590, 1760, 210), P('bench', 1930, 2130, 100), P('bath', 2280, 2350, 200), P('stump', 2500, 2610, 130, { cp: 1 }),
    P('swing', 2760, 2860, 140, { mx: 34 }), P('picnic', 3000, 3220, 120, { cp: 1 }), P('post', 3380, 3440, 240), P('barrel', 3600, 3720, 200, { cp: 1 }), P('shed', 3880, 4060, 260)];
  L.forEach(p => { if (p.mx) { p.bx0 = p.x0; p.bx1 = p.x1; } }); return L;
}
function cloud(x, y, s) { ctx.fillStyle = 'rgba(255,255,255,.92)'; for (const [dx, dy, r] of [[0, 0, 30], [32, -10, 38], [70, 0, 32], [36, 10, 30], [-24, 8, 22], [96, 8, 22]]) { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.2, r * s * .8, 0, 0, 7); ctx.fill(); } }
function drawYardBG() {
  const top = camY - 20, bot = camY + H + 20, L = camX - 10, Wd = W + 20;
  const sg = ctx.createLinearGradient(0, top, 0, FY); sg.addColorStop(0, '#4fa9ec'); sg.addColorStop(.65, '#aedcf8'); sg.addColorStop(1, '#e6f6ff'); ctx.fillStyle = sg; ctx.fillRect(L, top, Wd, FY - top);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sx = camX + W * .82, sy = Math.max(top, FY - 520) + 40, sgr = ctx.createRadialGradient(sx, sy, 10, sx, sy, 300); sgr.addColorStop(0, 'rgba(255,248,200,.95)'); sgr.addColorStop(.12, 'rgba(255,240,170,.55)'); sgr.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = sgr; ctx.fillRect(sx - 300, sy - 300, 600, 600); ctx.restore();
  for (let i = 0; i < 9; i++) { const x = ((i * 560 - camX * .22 - t * 6) % 5000 + 5000) % 5000 - 300 + camX; cloud(x, FY - 440 - (i * 53) % 150, .8 + (i % 3) * .3); }
  // far hills + trees (parallax)
  for (const [par, col, amp, base] of [[.3, '#9bd0a0', 50, 170], [.5, '#7dbb7e', 70, 110]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(L, FY); for (let x = L; x <= L + Wd + 20; x += 20) ctx.lineTo(x, FY - base - Math.sin((x + camX * par) * .004 + par * 9) * amp - Math.sin((x + camX * par) * .011) * amp * .3); ctx.lineTo(L + Wd, FY); ctx.fill(); }
  for (let i = 0; i < 24; i++) { const x = ((i * 330 + 120 - camX * .62) % 8000 + 8000) % 8000 - 400 + camX, h = 120 + (i * 47) % 90; ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 6, FY - 60 - h * .55, 12, h * .55); for (const [dx, dy, r, c] of [[0, 0, 56, '#3d9a4a'], [-32, 18, 40, '#46a853'], [34, 16, 42, '#35903f']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, FY - 60 - h * .55 + dy - 20, r, 0, 7); ctx.fill(); } }
  // house back wall at the start
  if (camX < 700) { ctx.fillStyle = lin(0, FY - 520, 0, FY, ['#f4e6bd', '#e4d29a']); ctx.fillRect(-400, FY - 520, 800, 520); ctx.strokeStyle = 'rgba(120,95,50,.25)'; ctx.lineWidth = 2; for (let y = FY - 520; y < FY; y += 20) { ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(400, y); ctx.stroke(); } ctx.fillStyle = '#9a3b2e'; ctx.fillRect(-400, FY - 540, 800, 22); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-400, FY - 518, 800, 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(226, FY - 400, 144, 170); ctx.fillStyle = lin(0, FY - 390, 0, FY - 240, ['#8fd0ff', '#d6efff']); ctx.fillRect(234, FY - 392, 128, 154); ctx.fillStyle = '#fff'; ctx.fillRect(294, FY - 392, 8, 154); ctx.fillRect(234, FY - 320, 128, 8); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(234, FY - 392); ctx.lineTo(280, FY - 392); ctx.lineTo(234, FY - 340); ctx.fill(); ctx.fillStyle = '#e8503a'; ctx.fillRect(214, FY - 236, 168, 12);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-60, FY - 330, 110, 330); ctx.fillStyle = lin(0, FY - 320, 0, FY, ['#9a6232', '#7a4c24']); ctx.fillRect(-52, FY - 322, 94, 322); ctx.fillStyle = 'rgba(160,215,255,.55)'; ctx.fillRect(-36, FY - 300, 62, 120); ctx.fillStyle = '#e6c07a'; ctx.beginPath(); ctx.arc(28, FY - 150, 6, 0, 7); ctx.fill(); }
  // picket fence
  ctx.fillStyle = '#d9cfb4'; ctx.fillRect(L, FY - 120, Wd, 10); ctx.fillRect(L, FY - 52, Wd, 10);
  for (let x = Math.floor(L / 44) * 44; x < L + Wd + 44; x += 44) { const g = lin(x, 0, x + 34, 0, ['#fff7e0', '#e9dfc4', '#cfc4a6']); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, FY); ctx.lineTo(x, FY - 164); ctx.lineTo(x + 17, FY - 184); ctx.lineTo(x + 34, FY - 164); ctx.lineTo(x + 34, FY); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(x + 28, FY - 160, 6, 160); }
  // lawn
  const gg = ctx.createLinearGradient(0, FY, 0, FY + 220); gg.addColorStop(0, '#62c04c'); gg.addColorStop(.25, '#3f9a36'); gg.addColorStop(1, '#245c22'); ctx.fillStyle = gg; ctx.fillRect(L, FY, Wd, bot - FY + 200); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(L, FY, Wd, 3);
  ctx.strokeStyle = 'rgba(30,100,30,.55)'; ctx.lineWidth = 2; for (let x = Math.floor(L / 16) * 16; x < L + Wd + 16; x += 16) { const h = 6 + (x * 7 % 11); ctx.beginPath(); ctx.moveTo(x, FY + 2); ctx.lineTo(x + Math.sin(x + t) * 2 - 3, FY - h); ctx.stroke(); }
  for (let x = Math.floor(L / 110) * 110; x < L + Wd + 110; x += 110) { const c = ['#ff6b8a', '#ffd93d', '#fff', '#c77dff'][((x / 110) | 0) % 4]; ctx.strokeStyle = '#2f8a2f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 40, FY + 16); ctx.lineTo(x + 40, FY - 20); ctx.stroke(); ctx.fillStyle = c; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + 40 + Math.cos(i * 1.256) * 6, FY - 22 + Math.sin(i * 1.256) * 6, 4, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(x + 40, FY - 22, 3, 0, 7); ctx.fill(); }
}
function yardDecor() {
  const wood = (x0, x1) => lin(x0, 0, x1, 0, ['#c98a4b', '#a8672f', '#8a5424']);
  // patio table + umbrella
  shadowUnder(40, 200); ctx.fillStyle = '#7d8790'; ctx.fillRect(126, FY - 110, 8, 110); ctx.fillRect(98, FY - 6, 64, 6); ctx.fillStyle = 'rgba(190,230,245,.7)'; rr(46, FY - 118, 168, 10, 5); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#9aa3aa'; ctx.fillRect(48, FY - 108, 164, 5);
  ctx.fillStyle = '#9aa3aa'; ctx.fillRect(127, FY - 420, 6, 310); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#ff6b6b'; ctx.beginPath(); ctx.moveTo(130, FY - 440); ctx.lineTo(-30 + i * 53, FY - 368); ctx.lineTo(-30 + (i + 1) * 53, FY - 368); ctx.fill(); }
  // plastic chair
  shadowUnder(290, 100); ctx.fillStyle = '#f1f1ee'; rr(290, FY - 80, 90, 14, 5); ctx.fill(); ctx.fillStyle = '#d8d8d2'; ctx.fillRect(298, FY - 66, 8, 66); ctx.fillRect(366, FY - 66, 8, 66); ctx.fillStyle = '#f1f1ee'; rr(366, FY - 175, 14, 100, 6); ctx.fill(); ctx.fillStyle = '#dcdcd6'; for (let i = 0; i < 4; i++) ctx.fillRect(368, FY - 168 + i * 22, 10, 4);
  // gas grill
  shadowUnder(500, 150); ctx.fillStyle = '#2a2f36'; ctx.fillRect(512, FY - 92, 8, 92); ctx.fillRect(630, FY - 92, 8, 92); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(516, FY - 4, 8, 0, 7); ctx.arc(634, FY - 4, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#3a6f9a'; rr(594, FY - 96, 34, 90, 12); ctx.fill();
  ctx.fillStyle = lin(0, FY - 150, 0, FY - 90, ['#4a525c', '#22272d']); rr(500, FY - 150, 150, 62, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(504, FY - 150, 142, 3); ctx.fillStyle = '#cfd4d9'; ctx.fillRect(500, FY - 132, 150, 4); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(528 + i * 30, FY - 108, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#c33'; ctx.fillRect(527 + i * 30, FY - 114, 2, 7); }
  // wheelbarrow
  shadowUnder(790, 150); ctx.fillStyle = '#7a4c24'; ctx.beginPath(); ctx.moveTo(760, FY - 54); ctx.lineTo(800, FY - 54); ctx.lineTo(800, FY - 48); ctx.lineTo(758, FY - 48); ctx.fill(); ctx.fillStyle = '#7a4c24'; ctx.fillRect(796, FY - 50, 8, 50); ctx.fillStyle = '#2e2e2e'; ctx.beginPath(); ctx.arc(924, FY - 26, 26, 0, 7); ctx.fill(); ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.arc(924, FY - 26, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#3a7a3a'; ctx.beginPath(); ctx.moveTo(790, FY - 90); ctx.lineTo(920, FY - 90); ctx.lineTo(896, FY - 36); ctx.lineTo(816, FY - 36); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(792, FY - 90, 128, 4); ctx.fillStyle = '#5a3818'; ctx.beginPath(); ctx.ellipse(855, FY - 90, 62, 7, 0, 0, 7); ctx.fill();
  // stacked pots
  shadowUnder(1040, 120); for (const [w, y0, y1] of [[96, 0, 58], [88, 58, 112], [80, 112, 165]]) { const cx = 1100, g = lin(cx - w / 2, 0, cx + w / 2, 0, ['#e8895a', '#d0663a', '#a84a26']); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w / 2 + 6, FY - y0); ctx.lineTo(cx + w / 2 - 6, FY - y0); ctx.lineTo(cx + w / 2, FY - y1 + 14); ctx.lineTo(cx - w / 2, FY - y1 + 14); ctx.fill(); ctx.fillStyle = '#e0774a'; rr(cx - w / 2 - 4, FY - y1, w + 8, 16, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(cx - w / 2, FY - y1 + 1, w, 3); }
  // seesaw trestle
  shadowUnder(1310, 90); ctx.fillStyle = '#7a4c24'; ctx.beginPath(); ctx.moveTo(1321, FY - 116); ctx.lineTo(1389, FY - 116); ctx.lineTo(1406, FY); ctx.lineTo(1304, FY); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(1325, FY - 112, 6, 110);
  // doghouse
  shadowUnder(1580, 190); ctx.fillStyle = lin(1595, 0, 1755, 0, ['#c4552f', '#a8401f']); ctx.fillRect(1598, FY - 176, 154, 176); ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = FY - 170; y < FY; y += 14) ctx.fillRect(1598, y, 154, 2); ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.moveTo(1640, FY); ctx.lineTo(1640, FY - 90); ctx.arc(1675, FY - 90, 35, Math.PI, 0); ctx.lineTo(1710, FY); ctx.fill();
  const bob = Math.sin(t * 2) * 2; ctx.fillStyle = '#b07a42'; ctx.beginPath(); ctx.ellipse(1675, FY - 64 + bob, 24, 22, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5a2e'; ctx.beginPath(); ctx.ellipse(1654, FY - 78 + bob, 8, 15, .3, 0, 7); ctx.ellipse(1696, FY - 78 + bob, 8, 15, -.3, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1666, FY - 68 + bob, 4.5, 0, 7); ctx.arc(1684, FY - 68 + bob, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(1667, FY - 67 + bob, 2.5, 0, 7); ctx.arc(1685, FY - 67 + bob, 2.5, 0, 7); ctx.arc(1675, FY - 58 + bob, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.ellipse(1675, FY - 49 + bob, 5, 6 + Math.sin(t * 6) * 2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = lin(0, FY - 214, 0, FY - 174, ['#5a3a28', '#3a2418']); rr(1584, FY - 212, 182, 38, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(1588, FY - 212, 174, 3); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; for (let x = 1620; x < 1760; x += 34) { ctx.beginPath(); ctx.moveTo(x, FY - 212); ctx.lineTo(x, FY - 174); ctx.stroke(); }
  // bench
  shadowUnder(1930, 200); ctx.fillStyle = '#2b2f36'; ctx.fillRect(1950, FY - 96, 8, 96); ctx.fillRect(2102, FY - 96, 8, 96); ctx.fillStyle = wood(1930, 2130); ctx.fillRect(1936, FY - 188, 188, 12); ctx.fillRect(1936, FY - 160, 188, 12); ctx.fillRect(1936, FY - 132, 188, 12); rr(1930, FY - 104, 200, 14, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(1934, FY - 104, 192, 2);
  // bird bath
  shadowUnder(2260, 110); ctx.fillStyle = lin(2300, 0, 2330, 0, ['#c9ccd0', '#eef0f2', '#a8acb2']); ctx.beginPath(); ctx.moveTo(2302, FY - 170); ctx.lineTo(2328, FY - 170); ctx.lineTo(2336, FY - 18); ctx.lineTo(2294, FY - 18); ctx.fill(); ctx.fillStyle = '#b4b8be'; rr(2272, FY - 20, 86, 20, 8); ctx.fill(); ctx.fillStyle = lin(2280, 0, 2350, 0, ['#c9ccd0', '#f4f5f6', '#a8acb2']); ctx.beginPath(); ctx.moveTo(2276, FY - 200); ctx.lineTo(2354, FY - 200); ctx.lineTo(2338, FY - 166); ctx.lineTo(2292, FY - 166); ctx.fill(); ctx.fillStyle = 'rgba(120,190,240,.6)'; ctx.fillRect(2284, FY - 200, 62, 4); const bp = Math.sin(t * 3) * 1.2; ctx.fillStyle = '#e8503a'; ctx.beginPath(); ctx.ellipse(2276, FY - 212 + bp, 9, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f2a33a'; ctx.beginPath(); ctx.moveTo(2267, FY - 213 + bp); ctx.lineTo(2259, FY - 211 + bp); ctx.lineTo(2267, FY - 210 + bp); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(2272, FY - 214 + bp, 1.5, 0, 7); ctx.fill();
  // stump
  shadowUnder(2490, 130); ctx.fillStyle = lin(2500, 0, 2610, 0, ['#5a3a1c', '#8a5a2e', '#4a2f16']); ctx.fillRect(2500, FY - 130, 110, 130); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 8; i++) ctx.fillRect(2506 + i * 14, FY - 124, 2, 118); ctx.fillStyle = '#e0b878'; ctx.beginPath(); ctx.ellipse(2555, FY - 130, 55, 9, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(140,90,40,.6)'; ctx.lineWidth = 1.5; for (const r of [.7, .45, .2]) { ctx.beginPath(); ctx.ellipse(2555, FY - 130, 55 * r, 9 * r, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#3fae4a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(2512 + i * 8, FY - 6, 5, 12, -.3 + i * .2, 0, 7); ctx.fill(); }
  // swing set
  const sw = plats.find(p => p.k === 'swing'), scx = (sw.x0 + sw.x1) / 2; ctx.strokeStyle = '#7a4c24'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2690, FY); ctx.lineTo(2760, FY - 400); ctx.lineTo(2860, FY - 400); ctx.lineTo(2940, FY); ctx.moveTo(2810, FY - 400); ctx.lineTo(2810, FY - 400); ctx.stroke(); ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(2740, FY - 400); ctx.lineTo(2880, FY - 400); ctx.stroke();
  ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(2790, FY - 400); ctx.lineTo(sw.x0 + 8, sw.top + 4); ctx.moveTo(2830, FY - 400); ctx.lineTo(sw.x1 - 8, sw.top + 4); ctx.stroke(); ctx.fillStyle = '#d9402f'; rr(sw.x0 - 4, sw.top, sw.x1 - sw.x0 + 8, 12, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(sw.x0 - 2, sw.top, sw.x1 - sw.x0 + 4, 2);
  // picnic table
  shadowUnder(2980, 270); ctx.fillStyle = '#8a5424'; for (const x of [3030, 3170]) { ctx.beginPath(); ctx.moveTo(x - 24, FY); ctx.lineTo(x - 4, FY - 112); ctx.lineTo(x + 8, FY - 112); ctx.lineTo(x - 10, FY); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 24, FY); ctx.lineTo(x + 6, FY - 112); ctx.lineTo(x - 6, FY - 112); ctx.lineTo(x + 10, FY); ctx.fill(); } ctx.fillStyle = wood(2990, 3250); rr(2990, FY - 58, 70, 10, 3); ctx.fill(); rr(3140, FY - 58, 70, 10, 3); ctx.fill();
  ctx.fillStyle = '#f2f0ea'; rr(2992, FY - 124, 236, 12, 4); ctx.fill(); ctx.fillStyle = '#d9402f'; for (let x = 2992; x < 3228; x += 24) ctx.fillRect(x, FY - 124, 12, 12); for (let x = 2992; x < 3228; x += 24) { ctx.fillStyle = '#d9402f'; ctx.fillRect(x, FY - 112, 12, 22); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 12, FY - 112, 12, 22); }
  // fence post w/ cap and ivy
  ctx.fillStyle = lin(3380, 0, 3440, 0, ['#e9dfc4', '#fff7e0', '#bfb394']); ctx.fillRect(3384, FY - 236, 52, 236); ctx.fillStyle = '#505860'; rr(3376, FY - 246, 68, 14, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(3380, FY - 246, 60, 3); ctx.fillStyle = '#3fae4a'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(3384 + (i * 7) % 20, FY - 60 - i * 18, 8, 5, i, 0, 7); ctx.fill(); }
  // rain barrel + downspout
  ctx.fillStyle = '#9aa3aa'; ctx.fillRect(3702, FY - 420, 10, 220); ctx.fillStyle = lin(3600, 0, 3720, 0, ['#1d5fa8', '#3b8ae0', '#174a85']); rr(3600, FY - 196, 120, 196, 14); ctx.fill(); ctx.fillStyle = '#10345e'; ctx.fillRect(3600, FY - 150, 120, 8); ctx.fillRect(3600, FY - 60, 120, 8); ctx.fillStyle = '#153f72'; rr(3594, FY - 204, 132, 14, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(3612, FY - 190, 10, 180); ctx.fillStyle = '#c8cdd2'; ctx.fillRect(3650, FY - 40, 22, 10); ctx.fillRect(3640, FY - 36, 12, 4);
  // shed
  shadowUnder(3870, 200); ctx.fillStyle = lin(3890, 0, 4050, 0, ['#c4452f', '#a8341f']); ctx.fillRect(3890, FY - 244, 160, 244); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 3890; x < 4050; x += 16) ctx.fillRect(x, FY - 244, 2, 244); ctx.fillStyle = '#fff'; ctx.fillRect(3890, FY - 244, 6, 244); ctx.fillRect(4044, FY - 244, 6, 244); ctx.fillStyle = '#6b4a2a'; ctx.fillRect(3920, FY - 150, 70, 150); ctx.fillStyle = '#7a5a36'; ctx.fillRect(3926, FY - 144, 58, 144); ctx.fillStyle = '#e6c07a'; ctx.beginPath(); ctx.arc(3976, FY - 72, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(4006, FY - 190, 34, 34); ctx.fillStyle = '#9ad0f0'; ctx.fillRect(4010, FY - 186, 26, 26);
  ctx.fillStyle = lin(0, FY - 270, 0, FY - 242, ['#4a4f58', '#2e3238']); rr(3868, FY - 270, 204, 28, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(3872, FY - 270, 196, 3);
  // wheelie bin + flag (goal)
  shadowUnder(BIN2.x0 - 6, 162); const bgr = lin(BIN2.x0, 0, BIN2.x1, 0, ['#1f6b34', '#3ea85c', '#1a5a2c']); ctx.fillStyle = bgr; ctx.beginPath(); ctx.moveTo(BIN2.x0 + 6, BIN2.top + 4); ctx.lineTo(BIN2.x1 - 6, BIN2.top + 4); ctx.lineTo(BIN2.x1 - 16, FY - 10); ctx.lineTo(BIN2.x0 + 16, FY - 10); ctx.fill(); ctx.fillStyle = '#10161c'; ctx.beginPath(); ctx.ellipse((BIN2.x0 + BIN2.x1) / 2, BIN2.top + 4, 70, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#17803a'; rr(BIN2.x0 - 2, BIN2.top - 8, 154, 12, 5); ctx.fill(); ctx.fillStyle = '#1a5a2c'; ctx.beginPath(); ctx.moveTo(BIN2.x0 + 4, BIN2.top - 4); ctx.lineTo(BIN2.x0 + 22, BIN2.top - 62); ctx.lineTo(BIN2.x0 + 62, BIN2.top - 70); ctx.lineTo(BIN2.x0 + 52, BIN2.top - 4); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(BIN2.x0 + 36, FY - 8, 14, 0, 7); ctx.arc(BIN2.x1 - 36, FY - 8, 14, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '900 40px ' + UIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♻', (BIN2.x0 + BIN2.x1) / 2, BIN2.top + 62);
  const fx = (BIN2.x0 + BIN2.x1) / 2 + 36; ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, BIN2.top + 6); ctx.lineTo(fx, BIN2.top - 120); ctx.stroke(); ctx.fillStyle = '#2fd16a'; ctx.beginPath(); ctx.moveTo(fx, BIN2.top - 118); for (let i = 0; i <= 10; i++) ctx.lineTo(fx + i * 5, BIN2.top - 118 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); for (let i = 10; i >= 0; i--) ctx.lineTo(fx + i * 5, BIN2.top - 84 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); ctx.fill(); etx('GOAL', fx + 26, BIN2.top - 101, 12, '#fff', 'center', 900, 1);
  // butterflies
  for (let i = 0; i < 5; i++) { const bx = 300 + i * 900 + Math.sin(t * .7 + i) * 120, by = FY - 260 - Math.sin(t * 1.3 + i * 2) * 50, fl = Math.abs(Math.sin(t * 9 + i)); ctx.fillStyle = ['#ff9ad0', '#ffd93d', '#8ad0ff', '#ffa05a', '#c79dff'][i]; ctx.beginPath(); ctx.ellipse(bx - 5, by, 6 * fl + 1, 8, -.4, 0, 7); ctx.ellipse(bx + 5, by, 6 * fl + 1, 8, .4, 0, 7); ctx.fill(); }
}

// ---------- level 3: the road ----------
const BIN3 = { x0: 5810, x1: 5960, mx0: 5840, mx1: 5930, top: FY - 130 };
let hz = [], hornT = 4, swPrev = false;
function pAt(p, tt) {
  if (p.mv) { const [dx, dy] = p.mv(tt); return [p.bx0 + dx, p.bx1 + dx, p.btop + dy]; }
  if (p.mx) { const o = Math.sin(tt * 1.5) * p.mx; return [p.bx0 + o, p.bx1 + o, p.top]; }
  return [p.x0, p.x1, p.top];
}
function lightPhase(p) { const u = ((((t + p.off) % p.cyc) + p.cyc) % p.cyc) / p.cyc; return u < .5 ? 'green' : u < .62 ? 'yellow' : 'red'; }
function buildRoad() {
  const M = (k, x0, x1, h, mv, o = {}) => { const p = P(k, x0, x1, h, o); p.bx0 = x0; p.bx1 = x1; p.btop = p.top; p.mv = mv; return p; };
  const sn = (A, s, ph) => tt => [Math.sin(tt * s + ph) * A, 0];
  const fl = (A, B2, s1, s2, ph) => tt => [Math.sin(tt * s1 + ph) * A, Math.sin(tt * s2 + ph * 1.7) * B2];
  return [
    P('curb', 60, 190, 90, { cp: 1 }), P('mailbox', 330, 400, 130), P('hydrant', 540, 600, 70),
    M('car', 760, 850, 100, sn(120, 1.3, 0), { sp: 1.3, ph: 0, col: '#d9402f' }),
    P('tl', 1080, 1140, 170, { sens: { safe: 1.1 }, cyc: 5, off: 0, fling: 1 }),
    M('bird', 1330, 1400, 250, fl(60, 30, 1.7, 2.6, 0), { sens: { safe: 2 }, fling: 1, sp: 1.7, ph: 0 }),
    P('shop', 1590, 1780, 210, { cp: 1 }),
    M('bus', 1980, 2240, 150, sn(110, 1.1, 1), { sp: 1.1, ph: 1, col: '#f2b01e' }),
    P('office', 2380, 2520, 190, { cp: 1 }),
    M('drone', 2710, 2800, 230, fl(40, 55, .9, 1.5, 0), { ph: 0 }),
    M('balloons', 3020, 3130, 290, fl(30, 45, .8, 1.1, 2), { ph: 2 }),
    P('tl', 3350, 3410, 200, { cp: 1, sens: { safe: 1.1 }, cyc: 4.5, off: 1.5, fling: 1 }),
    M('bus', 3560, 3820, 150, sn(100, 1.2, 2.5), { sp: 1.2, ph: 2.5, col: '#3a8de0' }),
    M('car', 4070, 4160, 100, sn(110, 1.5, 4), { sp: 1.5, ph: 4, col: '#f2d21e', taxi: 1 }),
    M('bird', 4360, 4430, 240, fl(60, 35, 1.9, 2.9, 3), { sens: { safe: 1.7 }, fling: 1, sp: 1.9, ph: 3 }),
    P('apt', 4610, 4750, 230, { cp: 1 }),
    M('drone', 4900, 4990, 270, fl(45, 70, 1.1, 1.9, 1), { ph: 1 }),
    P('tl', 5190, 5250, 220, { sens: { safe: 1.0 }, cyc: 4, off: 0, fling: 1 }),
    P('truck', 5440, 5640, 150, { cp: 1 })];
}

function roadNight() {
  ctx.fillStyle = 'rgba(8,14,56,.34)'; ctx.fillRect(camX - 10, camY - 20, W + 20, H + 40);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { const gx = 250 + i * 520 + 29, gy = FY - 224; if (gx < camX - 200 || gx > camX + W + 200) continue; const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 180); g.addColorStop(0, 'rgba(255,225,150,.6)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 180, gy - 180, 360, 360); ctx.fillStyle = 'rgba(255,240,190,.9)'; ctx.beginPath(); ctx.ellipse(gx, gy + 2, 11, 4, 0, 0, 7); ctx.fill(); }
  for (const p of plats) if (p.k === 'car' || p.k === 'bus') { const dir = Math.cos(t * p.sp + p.ph) >= 0 ? 1 : -1, cx = (p.x0 + p.x1) / 2, fx = cx + dir * (p.k === 'bus' ? (p.x1 - p.x0) / 2 : 118), fy = FY - (p.k === 'bus' ? 44 : 34); const g = ctx.createLinearGradient(fx, 0, fx + dir * 220, 0); g.addColorStop(0, 'rgba(255,240,190,.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx, fy - 6); ctx.lineTo(fx + dir * 220, fy - 40); ctx.lineTo(fx + dir * 220, fy + 40); ctx.lineTo(fx, fy + 6); ctx.fill(); }
  for (const p of plats) { if (p.gone) continue; const w = p.x1 - p.x0; const g = ctx.createLinearGradient(0, p.top - 12, 0, p.top + 2); g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(1, 'rgba(120,210,255,.38)'); ctx.fillStyle = g; ctx.fillRect(p.x0 - 4, p.top - 12, w + 8, 14); }
  ctx.restore();
  for (const p of plats) { if (p.gone) continue; ctx.fillStyle = 'rgba(210,240,255,.95)'; ctx.fillRect(p.x0, p.top - 1, p.x1 - p.x0, 3); }
  if (state === 'play' && B && !B.dead) { const idx = plats.indexOf(B.pl), nx = plats[idx + 1], tx = nx ? (nx.x0 + nx.x1) / 2 : (BIN.mx0 + BIN.mx1) / 2, ty = (nx ? nx.top : BIN.top) - 70 + Math.sin(t * 5) * 6; ctx.fillStyle = '#6dff9a'; ctx.strokeStyle = '#0c4a24'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(tx - 15, ty - 16); ctx.lineTo(tx + 15, ty - 16); ctx.lineTo(tx, ty + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
function roadHaz() {
  return [{ x: 1685, k: 'pot', cyc: 3.6, off: .5, warn: 1 }, { x: 2450, k: 'brick', cyc: 3.4, off: 1.4, warn: 1 }, { x: 4680, k: 'anvil', cyc: 3.0, off: 2.1, warn: .9 }];
}
function hazCalc(h) { h.ty = FY; for (const p of plats) if (h.x > p.x0 && h.x < p.x1) h.ty = Math.min(h.ty, p.top); h.fh = Math.sqrt(2 * (h.ty - 16 + 420) / G); }
function hazUpdate(dt) {
  const g = skinGeoNow();
  for (const h of hz) {
    if (h.k === 'gull') { gullHit(h, g); continue; }
    hazCalc(h); const u = (t + h.off) % h.cyc, f = u - h.warn, near = Math.abs(h.x - B.x) < 760;
    if (h.lu !== undefined && near) { if (u < h.lu) { tone(1175, .09, 'square', .04); tone(1175, .09, 'square', .04, 0, .14); } if (h.lu < h.warn && u >= h.warn) tone(1500, .9, 'sine', .05, 300); if (h.lu - h.warn < h.fh && f >= h.fh) { noise(.18, .3, { f0: 900, q: .8 }); tone(160, .15, 'triangle', .2, 70); if (h.k === 'pot') noise(.12, .2, { type: 'highpass', f0: 3000 }); } }
    h.lu = u;
    if (f >= 0 && f < h.fh && state === 'play' && !B.dead) { const yc = -420 + .5 * G * f * f; if (Math.abs(h.x - B.x) < g.hw + 16 && yc + 16 > B.y - g.hh && yc - 16 < B.y + g.hh) { B.mode = 'fall'; B.vx = rnd(-140, 140); B.vy = -120; B.w = rnd(-5, 5); fail(); SFX.fail(); splash(B.x, B.y, 8); } }
  }
}
// --- scene ---
const rr1 = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
function drawRoadBG() {
  const top = camY - 20, bot = camY + H + 20, L = camX - 10, Wd = W + 20, hor = FY;
  const sg = ctx.createLinearGradient(0, top, 0, FY); sg.addColorStop(0, '#060b26'); sg.addColorStop(.45, '#142066'); sg.addColorStop(.8, '#4a3a88'); sg.addColorStop(1, '#c4688a'); ctx.fillStyle = sg; ctx.fillRect(L, top, Wd, FY - top);
  for (let i = 0; i < 90; i++) { const x = L + rr1(i * 3 + 1) * Wd, y = top + rr1(i * 5 + 2) * (FY - top) * .62, a = .35 + .65 * Math.abs(Math.sin(t * (.8 + rr1(i) * 1.5) + i)); ctx.fillStyle = 'rgba(255,255,240,' + a + ')'; ctx.fillRect(x, y, 2 + (i % 3 === 0), 2 + (i % 3 === 0)); }
  const mx = camX + W * .2, my = Math.max(top, FY - 560) + 70; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const mg = ctx.createRadialGradient(mx, my, 20, mx, my, 260); mg.addColorStop(0, 'rgba(200,220,255,.5)'); mg.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - 260, my - 260, 520, 520); ctx.restore();
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(mx, my, 40, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(150,165,210,.55)'; for (const [dx, dy, r] of [[-12, -8, 9], [10, 10, 12], [14, -16, 6], [-16, 14, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }
  ctx.save(); ctx.globalAlpha = .16; for (let i = 0; i < 8; i++) { const x = ((i * 700 - camX * .15 - t * 5) % 6400 + 6400) % 6400 - 300 + camX; cloud(x, FY - 470 - (i * 61) % 150, 1 + (i % 3) * .3); } ctx.restore();
  // far skyline
  for (const [par, w0, hmin, hr, col] of [[.22, 70, 160, 230, '#18224c'], [.45, 110, 200, 260, '#1e2a5c']]) {
    const gw = w0 + 40, i0 = Math.floor((camX * par - 40) / gw) - 1; for (let i = i0; i < i0 + Math.ceil(Wd / gw) + 3; i++) { const bw = w0 - 10 + rr1(i + par * 9) * 50, bh = hmin + rr1(i * 3 + par * 5) * hr, x = i * gw - camX * par + camX; ctx.fillStyle = col; ctx.fillRect(x, FY - bh, bw, bh); for (let wy = FY - bh + 14, r = 0; wy < FY - 20; wy += 24, r++) for (let wx = x + 8, c = 0; wx < x + bw - 12; wx += 20, c++) if (rr1(c * 3.7 + r * 5.3 + i * 11.1 + par * 7) > .62) { ctx.fillStyle = 'rgba(255,226,150,.55)'; ctx.fillRect(wx, wy, 9, 12); } if (rr1(i * 7) > .6) { ctx.fillStyle = col; ctx.fillRect(x + bw * .4, FY - bh - 26, 4, 26); ctx.fillStyle = '#ff4a4a'; ctx.globalAlpha = .5 + .5 * Math.sin(t * 3 + i); ctx.fillRect(x + bw * .4 - 1, FY - bh - 30, 6, 5); ctx.globalAlpha = 1; } } }
  // near buildings
  const pal = ['#2a3158', '#323a6c', '#2c2a52', '#3a3460', '#27345c'];
  const gw = 250, i0 = Math.floor((camX * .72 - 40) / gw) - 1;
  for (let i = i0; i < i0 + Math.ceil(Wd / gw) + 3; i++) { const bw = 190 + rr1(i * 2) * 40, bh = 260 + rr1(i * 5 + 1) * 190, x = i * gw - camX * .72 + camX, col = pal[Math.floor(rr1(i * 11) * pal.length)];
    ctx.fillStyle = col; ctx.fillRect(x, FY - bh, bw, bh); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + bw - 14, FY - bh, 14, bh); ctx.fillStyle = 'rgba(160,180,255,.12)'; ctx.fillRect(x, FY - bh, bw, 5); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 4, FY - bh - 10, bw + 8, 12);
    for (let wy = FY - bh + 26, r = 0; wy < FY - 130; wy += 52, r++) for (let wx = x + 18, c = 0; wx < x + bw - 40; wx += 42, c++) { const on = rr1(c * 4.1 + r * 6.7 + i * 13.3) > .45; if (on) { ctx.fillStyle = lin(0, wy, 0, wy + 32, ['#ffe9a6', '#ffbe5a']); ctx.fillRect(wx, wy, 26, 32); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(wx + 12, wy, 2, 32); } else { ctx.fillStyle = '#141a3a'; ctx.fillRect(wx, wy, 26, 32); ctx.fillStyle = 'rgba(140,170,255,.12)'; ctx.fillRect(wx, wy, 26, 3); } }
    const sc = ['#ff4fa8', '#35e0ff', '#7dff6a', '#ffb02e'][Math.floor(rr1(i * 13) * 4)]; ctx.fillStyle = '#0f1430'; ctx.fillRect(x + 12, FY - 112, bw - 40, 112); ctx.fillStyle = lin(0, FY - 108, 0, FY, ['rgba(255,214,130,.75)', 'rgba(230,150,70,.7)']); ctx.fillRect(x + 20, FY - 104, bw - 56, 96);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = sc; ctx.globalAlpha = .55 + .15 * Math.sin(t * 5 + i); ctx.fillRect(x + 12, FY - 126, bw - 40, 14); const ng = ctx.createRadialGradient(x + bw / 2, FY - 118, 4, x + bw / 2, FY - 118, 90); ng.addColorStop(0, sc); ng.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .22; ctx.fillStyle = ng; ctx.fillRect(x - 40, FY - 210, bw + 80, 180); ctx.restore(); }
  for (let i = 0; i < 10; i++) { const wx = i * 640 + 460; if (wx < camX - 100 || wx > camX + W + 100) continue; ctx.fillStyle = '#1b1410'; ctx.fillRect(wx - 7, FY - 190, 14, 190); for (const [dx, dy, r, c] of [[0, -230, 56, '#143a28'], [-36, -204, 42, '#1a4630'], [36, -206, 44, '#113224'], [0, -262, 36, '#1c4a32']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + dx, FY + dy, r, 0, 7); ctx.fill(); } }
  // street
  const gg = ctx.createLinearGradient(0, FY, 0, FY + 220); gg.addColorStop(0, '#3a3d4a'); gg.addColorStop(.25, '#23252f'); gg.addColorStop(1, '#101218'); ctx.fillStyle = gg; ctx.fillRect(L, FY, Wd, bot - FY + 200);
  ctx.fillStyle = '#7c8090'; ctx.fillRect(L, FY - 4, Wd, 8); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(L, FY - 4, Wd, 2); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(L, FY + 4, Wd, 3);
  ctx.fillStyle = '#e0c64a'; for (let x = Math.floor(L / 120) * 120; x < L + Wd + 120; x += 120) ctx.fillRect(x, FY + 40, 70, 5);
  ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const p of plats) if (p.k === 'tl') { const cx = p.bx0 !== undefined ? p.bx0 + 30 : p.x0 + 30; for (let k = 0; k < 9; k++) ctx.fillRect(cx - 190 + k * 44, FY + 12, 22, 70); }
}
function vehicle(p) {
  const rw = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2, top = p.top, bus = p.k === 'bus', dir = p.sp ? (Math.cos(t * p.sp + p.ph) >= 0 ? 1 : -1) : 1;
  ctx.save(); ctx.translate(cx, 0); ctx.scale(dir, 1);
  const L = bus ? rw : 240, hx = -L / 2;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, FY + 5, L / 2 + 10, 7, 0, 0, 7); ctx.fill();
  const wheel = (wx, r) => { ctx.fillStyle = '#07080a'; ctx.beginPath(); ctx.arc(wx, FY - r, r, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2d33'; ctx.beginPath(); ctx.arc(wx, FY - r, r * .66, 0, 7); ctx.fill(); ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(wx, FY - r, r * .4, 0, 7); ctx.fill(); ctx.save(); ctx.translate(wx, FY - r); ctx.rotate(t * 7 * dir); ctx.strokeStyle = '#6d737b'; ctx.lineWidth = 3; for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * .6); ctx.stroke(); } ctx.restore(); ctx.fillStyle = '#e8eaee'; ctx.beginPath(); ctx.arc(wx, FY - r, 3, 0, 7); ctx.fill(); };
  if (bus) {
    const bh = FY - top; ctx.fillStyle = lin(0, top, 0, FY, [p.col, p.col, '#00000055']); rr(hx, top, L, bh - 14, 14); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(hx + 8, top + 2, L - 16, 4); ctx.fillStyle = '#0d1018'; rr(hx + 8, top + 14, L - 16, 46, 6); ctx.fill();
    const n = 6, ww = (L - 40) / n; for (let k = 0; k < n; k++) { ctx.fillStyle = lin(0, top + 17, 0, top + 57, ['#ffe9a6', '#ffcf6a']); ctx.fillRect(hx + 12 + k * ww, top + 17, ww - 6, 40); ctx.fillStyle = 'rgba(30,20,0,.5)'; ctx.fillRect(hx + 12 + k * ww + (ww - 6) * .35, top + 17 + 14, 7, 12); }
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(hx, top + 70, L, 7); ctx.fillStyle = '#0d1018'; ctx.fillRect(L / 2 - 66, top + 64, 4, 74); ctx.fillStyle = lin(0, top + 62, 0, top + 134, ['#ffe9a6', '#ffcf6a']); ctx.fillRect(L / 2 - 61, top + 64, 40, 70); ctx.fillStyle = '#0d1018'; ctx.fillRect(L / 2 - 41, top + 64, 3, 70); ctx.fillStyle = '#10161c'; ctx.fillRect(L / 2 - 58, top + 6, 40, 9); ctx.fillStyle = '#ffb02e'; ctx.fillRect(L / 2 - 56, top + 8, 36, 5);
    ctx.fillStyle = '#ffeab0'; rr(L / 2 - 10, FY - 52, 10, 14, 4); ctx.fill(); ctx.fillStyle = '#ff3b30'; rr(hx + 1, FY - 52, 8, 14, 3); ctx.fill(); ctx.fillStyle = '#1a1d22'; ctx.fillRect(hx - 2, FY - 22, L + 4, 10);
    wheel(hx + L * .2, 24); wheel(hx + L * .78, 24);
  } else {
    const belt = top + 44, bb = FY - 10;
    ctx.fillStyle = lin(0, belt, 0, bb, [p.col, p.col, '#00000066']); ctx.beginPath(); ctx.moveTo(hx + 8, bb); ctx.quadraticCurveTo(hx - 4, bb - 4, hx, belt + 10); ctx.quadraticCurveTo(hx + 4, belt + 2, hx + 26, belt); ctx.lineTo(hx + L - 70, belt); ctx.quadraticCurveTo(hx + L - 24, belt + 4, hx + L - 6, belt + 22); ctx.quadraticCurveTo(hx + L + 2, bb - 6, hx + L - 8, bb); ctx.closePath(); ctx.fill();
    const cr = rw / 2; ctx.fillStyle = lin(0, top, 0, belt, [p.col, p.col, '#00000040']); ctx.beginPath(); ctx.moveTo(-cr - 34, belt + 1); ctx.quadraticCurveTo(-cr - 14, top + 4, -cr, top); ctx.lineTo(cr, top); ctx.quadraticCurveTo(cr + 18, top + 6, cr + 46, belt + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-cr, top, rw, 3);
    ctx.fillStyle = lin(0, top + 5, 0, belt, ['#7fa8d8', '#1a2a4a']); ctx.beginPath(); ctx.moveTo(-cr - 22, belt - 2); ctx.quadraticCurveTo(-cr - 8, top + 9, -cr + 2, top + 7); ctx.lineTo(-4, top + 7); ctx.lineTo(-4, belt - 2); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, belt - 2); ctx.lineTo(6, top + 7); ctx.lineTo(cr - 2, top + 7); ctx.quadraticCurveTo(cr + 12, top + 11, cr + 32, belt - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(-cr + 4, top + 8); ctx.lineTo(-cr + 24, top + 8); ctx.lineTo(-cr - 8, belt - 2); ctx.lineTo(-cr - 20, belt - 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(hx + 28, belt + 1, L - 100, 3); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, belt); ctx.lineTo(-4, bb - 6); ctx.moveTo(-cr - 22, belt + 4); ctx.lineTo(-cr - 22, bb - 6); ctx.moveTo(cr + 36, belt + 4); ctx.lineTo(cr + 24, bb - 6); ctx.stroke(); ctx.fillStyle = '#d8dce2'; ctx.fillRect(-18, belt + 12, 14, 4); ctx.fillRect(10, belt + 12, 14, 4);
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(cr + 34, belt - 6, 8, 5, .3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffeab0'; rr(hx + L - 22, belt + 12, 18, 12, 5); ctx.fill(); ctx.fillStyle = '#ff2a20'; rr(hx + 2, belt + 14, 12, 12, 4); ctx.fill(); ctx.fillStyle = '#c8ccd2'; ctx.fillRect(hx - 2, bb - 8, 14, 7); ctx.fillRect(hx + L - 12, bb - 8, 14, 7);
    ctx.fillStyle = '#07080a'; ctx.fillRect(hx + 10, bb - 2, L - 20, 4);
    if (p.taxi) { ctx.fillStyle = '#10141a'; for (let k = 0; k < 10; k++) if (k % 2 === 0) ctx.fillRect(hx + 28 + k * 14, belt + 2, 9, 8); ctx.fillStyle = '#10141a'; rr(cr - 30, top - 14, 28, 14, 3); ctx.fill(); ctx.fillStyle = '#ffe45c'; ctx.fillRect(cr - 27, top - 11, 22, 8); etx('TAXI', cr - 16, top - 3, 7, '#10141a', 'center', 900); }
    wheel(hx + 54, 22); wheel(hx + L - 56, 22);
      }
  ctx.restore();
}
function bldg(p, style) {
  const x0 = p.x0 - 16, x1 = p.x1 + 16, w = x1 - x0, top = p.top, cx = (p.x0 + p.x1) / 2;
  const cols = { shop: ['#6a3a3a', '#8a4a44'], office: ['#2e4a7a', '#3e62a0'], apt: ['#6a5a44', '#8a7456'] }[style];
  ctx.fillStyle = lin(x0, 0, x1, 0, [cols[0], cols[1], cols[0]]); ctx.fillRect(x0, top, w, FY - top);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x1 - 12, top, 12, FY - top);
  ctx.fillStyle = '#9aa0b4'; rr(x0 - 4, top, w + 8, 12, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x0 - 2, top, w + 4, 2);
  ctx.fillStyle = '#4a4f62'; ctx.fillRect(x1 - 6, top - 52, 4, 52); ctx.fillRect(x1 - 18, top - 34, 28, 3); ctx.fillStyle = '#ff4a4a'; ctx.globalAlpha = .5 + .5 * Math.sin(t * 3 + x0); ctx.fillRect(x1 - 7, top - 56, 6, 5); ctx.globalAlpha = 1;
  const rows = Math.floor((FY - top - 130) / 46);
  for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++) { const wx = x0 + 14 + c * (w - 28) / 3, wy = top + 26 + r * 46, ww = (w - 28) / 3 - 10, on = rr1(wx * .21 + wy * .11 + x0) > .35; ctx.fillStyle = on ? lin(0, wy, 0, wy + 30, ['#ffe9a6', '#ffbe5a']) : '#141a3a'; ctx.fillRect(wx, wy, ww, 30); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(wx + ww / 2 - 1, wy, 2, 30); ctx.fillRect(wx, wy + 14, ww, 2); if (style === 'apt' && r % 2 === 0) { ctx.fillStyle = '#2a2420'; ctx.fillRect(wx - 4, wy + 30, ww + 8, 5); ctx.fillStyle = '#2f9a4a'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(wx + 6 + k * (ww / 3), wy + 28, 5, 0, 7); ctx.fill(); } } }
  const doorY = FY - 96; ctx.fillStyle = '#10141f'; ctx.fillRect(x0 + 10, doorY, w - 20, 96); ctx.fillStyle = lin(0, doorY, 0, FY, ['rgba(255,214,130,.9)', 'rgba(230,150,70,.85)']); ctx.fillRect(x0 + 16, doorY + 8, w - 60, 80); ctx.fillStyle = '#3a2a22'; ctx.fillRect(x1 - 38, doorY + 8, 24, 88);
  const sc = style === 'shop' ? '#ff4fa8' : style === 'office' ? '#35e0ff' : '#7dff6a', nm = style === 'shop' ? 'CAFE' : style === 'office' ? 'OFFICE' : 'HOTEL';
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const ng = ctx.createRadialGradient(cx, doorY - 14, 4, cx, doorY - 14, 90); ng.addColorStop(0, sc); ng.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .3; ctx.fillStyle = ng; ctx.fillRect(cx - 90, doorY - 100, 180, 170); ctx.restore();
  etx(nm, cx, doorY - 8, 20, sc, 'center', 900, 3, sc);
}
function drawHazard(h) {
  if (h.k === 'gull') return drawGull(h);
  const u = (t + h.off) % h.cyc, f = u - h.warn;
  if (f < h.fh + .5) {
    const warn = u < h.warn + .25 || (f >= 0 && f < h.fh);
    if (warn) { const pul = .5 + .5 * Math.sin(t * 14); ctx.fillStyle = 'rgba(255,40,30,' + (.25 + .35 * pul) + ')'; ctx.beginPath(); ctx.ellipse(h.x, h.ty + 1, 30, 6, 0, 0, 7); ctx.fill(); const sy = h.ty - 70 + Math.sin(t * 8) * 3; ctx.fillStyle = '#ffd11a'; ctx.strokeStyle = '#b02a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.x, sy - 20); ctx.lineTo(h.x + 20, sy + 14); ctx.lineTo(h.x - 20, sy + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); etx('!', h.x, sy + 8, 20, '#b02a1a', 'center', 900); }
  }
  if (f >= 0 && f < h.fh) { const y = -420 + .5 * G * f * f; ctx.save(); ctx.translate(h.x, y); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-2, -140, 4, 120); drawObj(h.k, f); ctx.restore(); }
  else if (f >= h.fh && f < h.fh + .5) { const s = f - h.fh; ctx.save(); ctx.translate(h.x, h.ty); const col = h.k === 'pot' ? '#d0663a' : h.k === 'brick' ? '#b5482e' : '#444'; ctx.fillStyle = col; for (let i = 0; i < 7; i++) { const a = -Math.PI * (.1 + i * .13), v = 160 + (i * 37) % 120; ctx.save(); ctx.translate(Math.cos(a) * v * s, Math.sin(a) * v * s + 450 * s * s); ctx.rotate(s * 9 + i); ctx.globalAlpha = 1 - s * 2; ctx.fillRect(-5, -4, 10, 8); ctx.restore(); } ctx.restore(); }
}
function drawObj(k, f) {
  if (k === 'pot') { ctx.rotate(Math.sin(f * 7) * .2); ctx.fillStyle = lin(-16, 0, 16, 0, ['#e8895a', '#d0663a', '#a84a26']); ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(16, -12); ctx.lineTo(11, 16); ctx.lineTo(-11, 16); ctx.fill(); ctx.fillStyle = '#e0774a'; rr(-18, -16, 36, 8, 3); ctx.fill(); ctx.fillStyle = '#3fae4a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-8 + i * 8, -22, 5, 10, -.4 + i * .4, 0, 7); ctx.fill(); } ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.arc(0, -30, 6, 0, 7); ctx.fill(); }
  else if (k === 'brick') { ctx.rotate(f * 6); ctx.fillStyle = '#b5482e'; ctx.fillRect(-18, -9, 36, 18); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-18, -9, 36, 3); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-18, 5, 36, 4); ctx.fillStyle = '#d98a6e'; ctx.fillRect(-14, -4, 6, 4); ctx.fillRect(2, 0, 8, 4); }
  else { ctx.fillStyle = lin(0, -16, 0, 16, ['#6a6f77', '#2a2d32']); ctx.beginPath(); ctx.moveTo(-18, -16); ctx.lineTo(18, -16); ctx.lineTo(10, -4); ctx.lineTo(14, 10); ctx.lineTo(24, 16); ctx.lineTo(-24, 16); ctx.lineTo(-14, 10); ctx.lineTo(-10, -4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-16, -16, 32, 3); etx('16T', 0, 12, 8, '#ddd', 'center', 900); }
}
function roadDecor() {
  // static scenery
  for (let i = 0; i < 12; i++) { const lx = 250 + i * 520; if (plats.some(p => p.k === 'lamp' && Math.abs(lx - p.x0) < 120)) continue; ctx.fillStyle = '#3d444c'; ctx.fillRect(lx - 4, FY - 230, 8, 230); ctx.fillRect(lx - 4, FY - 230, 34, 7); ctx.fillStyle = '#ffe9a6'; rr(lx + 18, FY - 224, 22, 9, 4); ctx.fill(); }
  for (const p of plats) {
    const x0 = p.x0, x1 = p.x1, w = x1 - x0, cx = (x0 + x1) / 2, top = p.top;
    shadowUnder(x0 - 10, w + 20, FY);
    if (p.k === 'curb') { ctx.fillStyle = '#2f6fb0'; rr(x0 + 16, top - 150, 8, 150, 3); ctx.fill(); ctx.fillStyle = '#2f6fb0'; rr(x1 - 40, top - 150, 8, 150, 3); ctx.fill(); ctx.fillStyle = '#e8f3ff'; rr(x0 - 4, top - 160, w + 8, 12, 4); ctx.fill(); ctx.fillStyle = '#9ac8ee'; ctx.fillRect(x0 + 24, top - 148, w - 66, 90); ctx.fillStyle = '#2f6fb0'; ctx.fillRect(x0 + 24, top - 148, w - 66, 6); etx('BUS', cx - 6, top - 106, 15, '#2f6fb0', 'center', 900); etx('STOP', cx - 6, top - 88, 11, '#2f6fb0', 'center', 900);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x0 + 8, top + 6, 8, 84); ctx.fillRect(x1 - 16, top + 6, 8, 84); ctx.fillStyle = lin(x0, 0, x1, 0, ['#c98a4b', '#a8672f']); rr(x0 - 4, top, w + 8, 14, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x0 - 2, top, w + 4, 2); }
    else if (p.k === 'mailbox') { ctx.fillStyle = '#6a6f77'; ctx.fillRect(cx - 5, top + 50, 10, 80); ctx.fillStyle = lin(x0, 0, x1, 0, ['#2a6fc0', '#3d8ae8', '#1f5aa0']); rr(x0, top, w, 56, 10); ctx.fill(); ctx.fillStyle = '#10161c'; ctx.fillRect(x0 + 12, top + 18, w - 24, 5); ctx.fillStyle = '#e8c45a'; ctx.fillRect(x0 + 10, top + 34, w - 20, 8); ctx.fillStyle = '#d9402f'; ctx.fillRect(x1 + 2, top + 14, 4, 30); ctx.fillRect(x1 + 2, top + 12, 18, 10); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x0 + 3, top, w - 6, 3); }
    else if (p.k === 'hydrant') { const g = lin(x0, 0, x1, 0, ['#c42a1c', '#f0503c', '#9a1e12']); ctx.fillStyle = g; ctx.fillRect(x0 + 8, top, w - 16, 70); rr(x0 + 4, top + 10, w - 8, 16, 5); ctx.fill(); ctx.fillRect(x0 - 8, top + 36, w + 16, 12); ctx.fillStyle = '#e0e0e0'; ctx.beginPath(); ctx.arc(x0 - 8, top + 42, 7, 0, 7); ctx.arc(x1 + 8, top + 42, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#9a1e12'; ctx.fillRect(x0 + 2, FY - 12, w - 4, 12); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0 + 10, top, 6, 70); }
    else if (p.k === 'car' || p.k === 'bus') vehicle(p);
    else if (p.k === 'tl') { const ph = lightPhase(p), hot = p.t > 0 && ph === 'red'; ctx.fillStyle = '#4a525c'; ctx.fillRect(cx - 5, top + 100, 10, FY - top - 100); ctx.fillStyle = '#2b3036'; rr(cx - 22, top, 44, 108, 9); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(cx - 18, top, 36, 3); ctx.fillStyle = '#1b1f23'; ctx.fillRect(cx - 26, top + 14, 6, 30); ctx.fillRect(cx + 20, top + 14, 6, 30);
      [['red', '#ff3b30', top + 24], ['yellow', '#ffcc1a', top + 54], ['green', '#2fe066', top + 84]].forEach(([n, c, y]) => { const on = ph === n; ctx.fillStyle = on ? c : '#15191c'; ctx.beginPath(); ctx.arc(cx, y, 11, 0, 7); ctx.fill(); if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(cx, y, 2, cx, y, 40); gr.addColorStop(0, c + 'aa'); gr.addColorStop(1, c + '00'); ctx.fillStyle = gr; ctx.fillRect(cx - 40, y - 40, 80, 80); ctx.restore(); } });
      if (hot) { ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); let px = cx - 20, py = top - 2; ctx.moveTo(px, py); for (let s = 0; s < 4; s++) { px += 10; py = top - 2 - Math.random() * 12; ctx.lineTo(px, py); } ctx.stroke(); } } }
    else if (p.k === 'bird') { const fl = Math.sin(t * 16 + p.ph) , dir = Math.cos(t * p.sp + p.ph) >= 0 ? 1 : -1; ctx.save(); ctx.translate(cx, top + 18); ctx.scale(dir, 1); ctx.fillStyle = '#7d8a9a'; ctx.beginPath(); ctx.moveTo(-34, 6); ctx.lineTo(-52, -2 + fl * 4); ctx.lineTo(-52, 14 + fl * 4); ctx.lineTo(-30, 14); ctx.fill(); ctx.fillStyle = lin(0, -16, 0, 22, ['#aab6c4', '#7d8a9a']); ctx.beginPath(); ctx.ellipse(0, 4, 36, 18, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#58b5a0'; ctx.beginPath(); ctx.ellipse(18, -4, 12, 7, .3, 0, 7); ctx.fill(); ctx.fillStyle = '#b0bcc9'; ctx.beginPath(); ctx.arc(34, -2, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(38, -5, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = '#f2a020'; ctx.beginPath(); ctx.moveTo(44, -3); ctx.lineTo(55, 1); ctx.lineTo(44, 3); ctx.fill();
      ctx.fillStyle = '#6b7888'; ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-30, 20 + fl * 34, -46, 12 + fl * 30); ctx.quadraticCurveTo(-20, 8, 8, 10); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-26, -10, 50, 3); ctx.restore(); if (p.t > 0 && p.t > p.sens.safe * .6) etx('!', cx, top - 14, 22, '#ff5a4a', 'center', 900); }
    else if (p.k === 'shop' || p.k === 'office' || p.k === 'apt') bldg(p, p.k);
    else if (p.k === 'drone') { const spin = t * 40; ctx.fillStyle = '#2b3036'; rr(cx - 20, top + 28, 40, 14, 6); ctx.fill(); ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(cx, top + 44, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b3036'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 20, top + 34); ctx.lineTo(x0 - 18, top + 10); ctx.moveTo(cx + 20, top + 34); ctx.lineTo(x1 + 18, top + 10); ctx.stroke();
      for (const rx of [x0 - 18, x1 + 18]) { ctx.fillStyle = '#2b3036'; ctx.fillRect(rx - 3, top + 4, 6, 8); ctx.fillStyle = 'rgba(160,190,220,.5)'; ctx.beginPath(); ctx.ellipse(rx, top + 3, 24 * Math.abs(Math.cos(spin)) + 8, 4, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = lin(0, top, 0, top + 32, ['#d9a864', '#a8742f']); ctx.fillRect(x0, top, w, 30); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x0, top, w, 3); ctx.fillStyle = '#e8d3a0'; ctx.fillRect(cx - 5, top, 10, 30); ctx.fillStyle = '#2a8ae8'; ctx.beginPath(); ctx.arc(x1 - 14, top + 16, 6, 0, 7); ctx.fill(); }
    else if (p.k === 'balloons') { const cols = ['#ff4d6d', '#ffd93d', '#4dd0ff', '#6df08a', '#c77dff', '#ff9a3d']; ctx.strokeStyle = 'rgba(60,60,60,.7)'; ctx.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const bx = cx - 50 + k * 20 + Math.sin(t * 1.4 + k) * 4, by = top - 150 - (k % 3) * 22; ctx.beginPath(); ctx.moveTo(bx, by + 28); ctx.lineTo(k < 3 ? x0 + 6 : x1 - 6, top + 2); ctx.stroke(); }
      for (let k = 0; k < 6; k++) { const bx = cx - 50 + k * 20 + Math.sin(t * 1.4 + k) * 4, by = top - 150 - (k % 3) * 22; ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.ellipse(bx, by, 18, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(bx - 6, by - 8, 4, 8, .4, 0, 7); ctx.fill(); ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.moveTo(bx - 4, by + 24); ctx.lineTo(bx + 4, by + 24); ctx.lineTo(bx, by + 30); ctx.fill(); }
      ctx.fillStyle = lin(0, top, 0, top + 34, ['#f7e3a8', '#d8b86a']); rr(x0, top, w, 34, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x0 + 3, top, w - 6, 3); etx('SALE!', cx, top + 26, 18, '#d9402f', 'center', 900, 1); }
    else if (p.k === 'truck') { ctx.fillStyle = lin(0, top, 0, FY, ['#f4f4f0', '#d4d4ce']); rr(x0, top, w, FY - top - 14, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x0 + 4, top, w - 8, 4); ctx.fillStyle = '#2fae5a'; ctx.fillRect(x0, top + 40, w, 26); etx('FRESH FRUIT', cx, top + 60, 18, '#fff', 'center', 900, 2); ctx.fillStyle = '#2b8ae0'; ctx.beginPath(); ctx.moveTo(x1, FY - 14 - 100); ctx.lineTo(x1 + 36, FY - 14 - 100); ctx.lineTo(x1 + 62, FY - 14 - 54); ctx.lineTo(x1 + 62, FY - 14); ctx.lineTo(x1, FY - 14); ctx.fill(); ctx.fillStyle = lin(0, FY - 114, 0, FY - 64, ['#bfe8ff', '#6aa7d0']); ctx.beginPath(); ctx.moveTo(x1 + 6, FY - 108); ctx.lineTo(x1 + 32, FY - 108); ctx.lineTo(x1 + 52, FY - 66); ctx.lineTo(x1 + 6, FY - 66); ctx.fill(); ctx.fillStyle = '#15171a'; for (const wx of [x0 + 34, x0 + 56, x1 + 30]) { ctx.beginPath(); ctx.arc(wx, FY - 12, 16, 0, 7); ctx.fill(); ctx.fillStyle = '#c3c8ce'; ctx.beginPath(); ctx.arc(wx, FY - 12, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#15171a'; } ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0, FY - 22, w + 60, 8); }
  }
  for (const h of hz) drawHazard(h);
  // recycling bin (goal) + flag
  shadowUnder(BIN3.x0 - 6, 162); ctx.fillStyle = lin(BIN3.x0, 0, BIN3.x1, 0, ['#1a5aa0', '#3a8ae0', '#124a88']); ctx.beginPath(); ctx.moveTo(BIN3.x0 + 6, BIN3.top + 4); ctx.lineTo(BIN3.x1 - 6, BIN3.top + 4); ctx.lineTo(BIN3.x1 - 14, FY - 8); ctx.lineTo(BIN3.x0 + 14, FY - 8); ctx.fill(); ctx.fillStyle = '#10161c'; ctx.beginPath(); ctx.ellipse((BIN3.x0 + BIN3.x1) / 2, BIN3.top + 4, 70, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#0e3a6e'; rr(BIN3.x0 - 4, BIN3.top - 4, 150 + 8, 10, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(BIN3.x0 + 12, BIN3.top + 14, 6, 100);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc((BIN3.x0 + BIN3.x1) / 2, BIN3.top + 70, 22, 0, 7); ctx.fill(); etx('♻', (BIN3.x0 + BIN3.x1) / 2, BIN3.top + 82, 34, '#1a7a3a', 'center', 900);
  ctx.fillStyle = '#15171a'; ctx.beginPath(); ctx.arc(BIN3.x0 + 28, FY - 6, 8, 0, 7); ctx.arc(BIN3.x1 - 28, FY - 6, 8, 0, 7); ctx.fill();
  const fx = (BIN3.x0 + BIN3.x1) / 2 + 36; ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, BIN3.top + 6); ctx.lineTo(fx, BIN3.top - 120); ctx.stroke(); ctx.fillStyle = '#2fd16a'; ctx.beginPath(); ctx.moveTo(fx, BIN3.top - 118); for (let i = 0; i <= 10; i++) ctx.lineTo(fx + i * 5, BIN3.top - 118 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); for (let i = 10; i >= 0; i--) ctx.lineTo(fx + i * 5, BIN3.top - 92 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); ctx.fill();
  roadNight();
}

// ---------- level 4: the beach ----------
const BIN4 = { x0: 5800, x1: 5950, mx0: 5830, mx1: 5920, top: FY - 130 }, SEA0 = 2340, SEA1 = 5580;
function tideH(tt) { const k = (((tt - 9) % 12) + 12) % 12, s = k < 2.6 ? Math.sin(Math.PI * k / 2.6) : 0; return 30 + 20 * Math.sin(tt * .45 + 1) + 55 * s * s; }
const surgeWarn = tt => (((tt - 9) % 12) + 12) % 12 > 10.2;
function buildBeach() {
  const M = (k, x0, x1, h, mv, o = {}) => { const p = P(k, x0, x1, h, o); p.bx0 = x0; p.bx1 = x1; p.btop = p.top; p.mv = mv; return p; };
  const C = (k, x0, x1, h, o) => { const p = P(k, x0, x1, h, o); p.btop = p.top; return p; };
  const sn = (A, s, ph) => tt => [Math.sin(tt * s + ph) * A, 0];
  const fl = (A, s, ph, bob) => tt => [Math.sin(tt * s + ph) * A, -tideH(tt) + Math.sin(tt * 1.7 + ph * 2) * bob];
  const dol = off => tt => { const u = (((tt + off) % 3.6) + 3.6) % 3.6 / 3.6, s = Math.sin(Math.PI * u); return [(u - .5) * 100, -s * 170]; };
  const rock = (x0, x1, h, o) => { const p = P('rock', x0, x1, h, o); p.vis = tt => tideH(tt) < h - 2; return p; };
  const dolp = M('dolphin', 3470, 3570, 20, dol(0), { ph: 0 }); dolp.vis = tt => { const u = (((tt) % 3.6) + 3.6) % 3.6 / 3.6, s = Math.sin(Math.PI * u); return 170 * s + 20 > tideH(tt) + 34 && s > .3; };
  const pier = P('pier', 3800, 3880, 120, { cp: 1 }); pier.vis = tt => tideH(tt) < 116;
  return [
    P('lounger', 60, 200, 70, { cp: 1 }), P('cooler', 330, 420, 90), P('ball', 560, 630, 80, { bounce: 1 }),
    P('umbrella', 765, 905, 240, { cp: 1 }),
    M('crab', 1240, 1330, 62, sn(110, 1.6, 0), { sp: 1.6, ph: 0 }),
    C('castle', 1600, 1700, 120, { sens: { safe: 1.4 }, crumb: 1 }),
    P('surf', 1910, 1966, 210), P('guard', 2160, 2300, 180, { cp: 1 }),
    rock(2540, 2630, 48), M('turtle', 2850, 2950, 40, fl(30, .8, 0, 6), { sp: .8, ph: 0 }),
    M('ring', 3150, 3240, 46, fl(24, 1.1, 2, 8), { ph: 2 }), dolp, pier,
    M('jelly', 4060, 4140, 44, fl(22, .9, 1, 10), { sens: { safe: 1.6 }, fling: 1, ph: 1 }),
    M('sail', 4340, 4460, 64, fl(70, .7, 3, 5), { sp: .7, ph: 3 }),
    M('float', 4670, 4760, 40, fl(20, 1, 4, 6), { bounce: 1, ph: 4 }),
    P('light', 4900, 4990, 250, { cp: 1 }),
    M('raft', 5290, 5390, 52, fl(60, .9, 5, 6), { sp: .9, ph: 5 }),
    C('dune', 5520, 5640, 96, { cp: 1, sens: { safe: 1.2 }, crumb: 1 })];
}
function beachHaz() { return [{ k: 'gull', x: 2230, y: FY - 250, cyc: 5.2, off: 1, warn: 1.1, dur: 1.9, dir: 1 }, { k: 'gull', x: 1650, y: FY - 190, cyc: 6, off: 3, warn: 1.1, dur: 1.9, dir: -1 }, { k: 'gull', x: 3840, y: FY - 175, cyc: 5.6, off: 2, warn: 1.1, dur: 1.8, dir: 1 }, { k: 'gull', x: 5340, y: FY - 135, cyc: 5, off: 0, warn: 1.1, dur: 1.8, dir: -1 }]; }
function gullHit(h, g) {
  const u = (t + h.off) % h.cyc, s = (u - h.warn) / h.dur; if (h.lu !== undefined && u < h.lu && Math.abs(h.x - B.x) < 800) { tone(1700, .2, 'sawtooth', .035, 1100); tone(1900, .18, 'sawtooth', .03, 1250, .22); } h.lu = u;
  if (s >= 0 && s < 1) { h.gx = h.x + h.dir * (-400 + 800 * s); h.gy = h.y + Math.sin(s * TAU) * 45; if (state === 'play' && !B.dead && Math.abs(h.gx - B.x) < g.hw + 26 && Math.abs(h.gy - B.y) < g.hh + 20) { B.mode = 'fall'; B.vx = h.dir * 140; B.vy = -160; B.w = rnd(-5, 5); fail(); SFX.fail(); puff(B.x, B.y, 8); floats.push({ x: B.x, y: B.y - 30, s: 'SQUAWK!', a: 0, c: '#fff' }); } } else h.gx = null;
}
function drawGull(h) {
  const u = (t + h.off) % h.cyc;
  if (u < h.warn + .2) { const sy = h.y - 40 + Math.sin(t * 9) * 3; ctx.fillStyle = '#ffd11a'; ctx.strokeStyle = '#b02a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.x, sy - 20); ctx.lineTo(h.x + 20, sy + 14); ctx.lineTo(h.x - 20, sy + 14); ctx.closePath(); ctx.fill(); ctx.stroke(); etx('!', h.x, sy + 8, 20, '#b02a1a', 'center', 900); }
  if (h.gx != null) { const f = Math.sin(t * 15 + h.off); ctx.save(); ctx.translate(h.gx, h.gy); ctx.scale(h.dir, 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 28, 11, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(26, -4, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#f2a020'; ctx.beginPath(); ctx.moveTo(32, -5); ctx.lineTo(44, -2); ctx.lineTo(32, 0); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(29, -6, 2, 0, 7); ctx.fill(); ctx.fillStyle = '#9aa7b4'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-8, -34 * f - 6, -40, -26 * f - 4); ctx.quadraticCurveTo(-16, -6, 8, -2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-4, 26 * f + 6, -36, 20 * f + 4); ctx.quadraticCurveTo(-16, 6, 8, 2); ctx.fill(); ctx.restore(); }
}
function seaY(x, tt) { const e = clamp((x - SEA0) / 200, 0, 1) * clamp((SEA1 - x) / 200, 0, 1), s = e * e * (3 - 2 * e); return FY - tideH(tt) * s; }
function drawBeachBG() {
  const top = camY - 20, bot = camY + H + 20, L = camX - 10, Wd = W + 20, hor = FY - 290;
  const sg = ctx.createLinearGradient(0, top, 0, hor); sg.addColorStop(0, '#3a9de6'); sg.addColorStop(.7, '#9fdcf5'); sg.addColorStop(1, '#fff3d6'); ctx.fillStyle = sg; ctx.fillRect(L, top, Wd, hor - top + 2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sx = camX + W * .72, sy = Math.max(top, hor - 230) + 40, sgr = ctx.createRadialGradient(sx, sy, 10, sx, sy, 340); sgr.addColorStop(0, 'rgba(255,250,210,1)'); sgr.addColorStop(.1, 'rgba(255,236,160,.6)'); sgr.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = sgr; ctx.fillRect(sx - 340, sy - 340, 680, 680); ctx.restore();
  for (let i = 0; i < 10; i++) { const x = ((i * 600 - camX * .18 - t * 7) % 6400 + 6400) % 6400 - 300 + camX; cloud(x, hor - 150 - (i * 47) % 130, .8 + (i % 3) * .3); }
  const og = ctx.createLinearGradient(0, hor, 0, FY); og.addColorStop(0, '#2a8fd0'); og.addColorStop(.5, '#34b3d8'); og.addColorStop(1, '#6fd6e0'); ctx.fillStyle = og; ctx.fillRect(L, hor, Wd, FY - hor + 2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(L, hor, Wd, 2);
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = hor + 16 + (i * 29) % (FY - hor - 20), x = ((i * 233 + t * (10 + i % 4 * 4) - camX * .3) % 1400 + 1400) % 1400 - 200 + camX; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y - 5, x + 40, y); ctx.quadraticCurveTo(x + 60, y + 5, x + 80, y); ctx.stroke(); }
  // distant island + boats
  const ix = 900 - camX * .12 + camX; ctx.fillStyle = '#6fa088'; ctx.beginPath(); ctx.moveTo(ix, hor + 2); for (let k = 0; k <= 12; k++) ctx.lineTo(ix + k * 43, hor + 2 - Math.sin(k / 12 * Math.PI) * (50 + (k % 3) * 8)); ctx.fill();
  for (let i = 0; i < 4; i++) { const bx = ((i * 900 + t * 9 - camX * .25) % 4000 + 4000) % 4000 - 300 + camX, by = hor + 14 + (i % 2) * 22; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx, by - 34); ctx.lineTo(bx + 20, by - 2); ctx.lineTo(bx, by - 2); ctx.fill(); ctx.fillStyle = '#f5f5f0'; ctx.beginPath(); ctx.moveTo(bx - 2, by - 28); ctx.lineTo(bx - 16, by - 2); ctx.lineTo(bx - 2, by - 2); ctx.fill(); ctx.fillStyle = '#d9402f'; ctx.fillRect(bx - 18, by - 2, 42, 6); }
  // sand ground
  const gg = ctx.createLinearGradient(0, FY, 0, FY + 220); gg.addColorStop(0, '#f2dfa4'); gg.addColorStop(.3, '#e3c985'); gg.addColorStop(1, '#bfa264'); ctx.fillStyle = gg; ctx.fillRect(L, FY - 6, Wd, bot - FY + 206); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(L, FY - 6, Wd, 3);
  ctx.fillStyle = 'rgba(150,115,60,.25)'; for (let x = Math.floor(L / 37) * 37; x < L + Wd + 37; x += 37) { ctx.beginPath(); ctx.arc(x + (x * 7 % 13), FY + 8 + (x * 13 % 40), 1.8, 0, 7); ctx.fill(); }
  // palms (sand zones)
  for (let i = 0; i < 14; i++) { const wx = i * 460 + 200; if (wx > SEA0 - 150 && wx < SEA1 + 50) continue; if (wx < camX - 200 || wx > camX + W + 200) continue; const lean = (i % 2 ? 1 : -1) * 22; ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wx, FY); ctx.quadraticCurveTo(wx + lean, FY - 150, wx + lean * 1.8, FY - 270); ctx.stroke(); const px = wx + lean * 1.8, py = FY - 270; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .55 + Math.sin(t * 1.2 + k + i) * .05; ctx.strokeStyle = k % 2 ? '#2f9a4a' : '#3dae58'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * 50, py + Math.sin(a) * 50 - 18, px + Math.cos(a) * 100, py + Math.sin(a) * 90 + 28); ctx.stroke(); } ctx.fillStyle = '#6a4a22'; ctx.beginPath(); ctx.arc(px - 5, py + 6, 6, 0, 7); ctx.arc(px + 6, py + 8, 6, 0, 7); ctx.fill(); }
  // sea body (back layer)
  const x0 = Math.max(L, SEA0 - 140), x1 = Math.min(L + Wd, SEA1 + 140);
  if (x1 > x0) { const wg = ctx.createLinearGradient(0, FY - 120, 0, FY + 200); wg.addColorStop(0, 'rgba(70,200,225,.9)'); wg.addColorStop(.35, 'rgba(24,150,205,.95)'); wg.addColorStop(1, 'rgba(8,70,140,1)'); ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(x0, FY - 6); for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, seaY(x, t) + Math.sin(x * .03 + t * 2) * 3); ctx.lineTo(x1, FY - 6); ctx.lineTo(x1 - 120, bot + 10); ctx.lineTo(x0 + 140, bot + 10); ctx.fill(); }
}
function drawBeachFront() {
  const L = camX - 10, Wd = W + 20, x0 = Math.max(L, SEA0 - 140), x1 = Math.min(L + Wd, SEA1 + 140), bot = camY + H + 20;
  if (x1 > x0) { ctx.fillStyle = 'rgba(40,175,215,.42)'; ctx.beginPath(); ctx.moveTo(x0, FY - 6); for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, seaY(x, t) + 4 + Math.sin(x * .035 - t * 2.4) * 4); ctx.lineTo(x1, FY - 6); ctx.lineTo(x1 - 120, bot + 10); ctx.lineTo(x0 + 140, bot + 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = x0; x <= x1; x += 12) { const y = seaY(x, t) + Math.sin(x * .035 - t * 2.4) * 4 + 4; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) { const y = seaY(x, t) + Math.sin(x * .035 - t * 2.4) * 4 + 4; if (y > FY - 3) continue; ctx.beginPath(); ctx.ellipse(x + Math.sin(t + x) * 5, y + 3, 9, 3, 0, 0, 7); ctx.fill(); } }
  if (surgeWarn(t) && state === 'play') { ctx.globalAlpha = .55 + .45 * Math.sin(t * 14); etx('BIG WAVE COMING!', camX + W / 2, camY + 120, 30, '#fff', 'center', 900, 2, 'rgba(0,60,140,.8)'); ctx.globalAlpha = 1; }
}
function beachDecor() {
  for (let i = 0; i < 16; i++) { const x = 140 + i * 370; if (x > SEA0 - 60 && x < SEA1 + 60) continue; ctx.fillStyle = i % 2 ? '#ff8aa0' : '#fff3e0'; ctx.beginPath(); ctx.ellipse(x, FY + 22 + (i * 17) % 24, 9, 6, .3, 0, 7); ctx.fill(); }
  for (const p of plats) {
    const x0 = p.x0, x1 = p.x1, w = x1 - x0, cx = (x0 + x1) / 2, top = p.top, k = p.k;
    if (p.xg) continue; if (p.gone && k !== 'dolphin' && k !== 'rock' && k !== 'pier') continue;
    if (!p.mv && (x1 < SEA0 - 20 || x0 > SEA1 - 100)) shadowUnder(x0 - 8, w + 16, FY);
    if (k === 'lounger') { ctx.fillStyle = '#7a5a34'; ctx.fillRect(x0 + 6, top + 12, 8, 58); ctx.fillRect(x1 - 14, top + 12, 8, 58); ctx.fillStyle = lin(0, top, 0, top + 14, ['#fff', '#cfe8ff']); rr(x0, top, w, 14, 6); ctx.fill(); ctx.fillStyle = '#2f8fe8'; for (let x = x0 + 4; x < x1 - 8; x += 24) ctx.fillRect(x, top, 12, 14); ctx.save(); ctx.translate(x0 + 4, top + 2); ctx.rotate(-.9); ctx.fillStyle = '#2f8fe8'; rr(-6, -60, 22, 64, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-6, -48, 22, 8); ctx.fillRect(-6, -26, 22, 8); ctx.restore(); }
    else if (k === 'cooler') { ctx.fillStyle = lin(x0, 0, x1, 0, ['#d9402f', '#f0604a', '#a8301f']); rr(x0, top, w, 90, 8); ctx.fill(); ctx.fillStyle = '#f4f4f0'; rr(x0 - 3, top, w + 6, 24, 6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 - 3, top + 22, w + 6, 3); ctx.fillStyle = '#c8ccd0'; rr(cx - 16, top - 8, 32, 8, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0 + 4, top + 28, 5, 54); }
    else if (k === 'ball') { const r = 40, cy2 = top + r; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy2, r, 0, 7); ctx.clip(); ctx.translate(cx, cy2); ctx.rotate(t * .2); const cols = ['#ff4d6d', '#ffd93d', '#2f8fe8', '#fff', '#37d46c', '#ff9a3d']; for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r + 2, i * TAU / 6, (i + 1) * TAU / 6); ctx.fill(); } ctx.restore(); const bg = ctx.createRadialGradient(cx - 14, cy2 - 16, 4, cx, cy2, r); bg.addColorStop(0, 'rgba(255,255,255,.55)'); bg.addColorStop(.5, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.25)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy2, r, 0, 7); ctx.fill(); ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(cx, top + 1, 6, 0, 7); ctx.fill(); etx('BOING!', cx, top - 14, 12, '#ff4d6d', 'center', 900, 1); }
    else if (k === 'umbrella') { ctx.fillStyle = '#d8d8d8'; ctx.fillRect(cx - 4, top, 8, FY - top); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#ff4d6d'; ctx.beginPath(); ctx.moveTo(x0 + i * w / 6, top + 2); ctx.lineTo(x0 + (i + 1) * w / 6, top + 2); ctx.lineTo(x0 - 40 + (i + 1) * (w + 80) / 6, top + 34); ctx.lineTo(x0 - 40 + i * (w + 80) / 6, top + 34); ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x0, top, w, 3); ctx.fillStyle = '#ffd93d'; for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.arc(x0 - 40 + i * (w + 80) / 6, top + 34, 5, 0, 7); ctx.fill(); } ctx.fillStyle = '#e8d9b0'; ctx.beginPath(); ctx.ellipse(cx + 20, FY + 6, 56, 10, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f0604a'; ctx.beginPath(); ctx.ellipse(cx + 20, FY + 4, 44, 7, 0, 0, 7); ctx.fill(); }
    else if (k === 'crab') { const dir = Math.cos(t * p.sp + p.ph) >= 0 ? 1 : -1, leg = Math.sin(t * 18); ctx.save(); ctx.translate(cx, top); ctx.strokeStyle = '#c4402a'; ctx.lineWidth = 4; for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 20, 28); ctx.lineTo(s * (34 + i * 6), 40 + leg * 3 * (i % 2 ? 1 : -1)); ctx.lineTo(s * (38 + i * 6), 58); ctx.stroke(); } ctx.fillStyle = lin(0, 0, 0, 40, ['#ff7a5a', '#d9402f']); ctx.beginPath(); ctx.ellipse(0, 22, 44, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-30, 0, 60, 3); for (const s of [-1, 1]) { ctx.strokeStyle = '#d9402f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 38, 22); ctx.lineTo(s * 56, 6 - Math.abs(leg) * 4); ctx.stroke(); ctx.fillStyle = '#d9402f'; ctx.beginPath(); ctx.arc(s * 60, 2 - Math.abs(leg) * 4, 10, .4, Math.PI * 2 - .4); ctx.fill(); ctx.strokeStyle = '#ff7a5a'; ctx.beginPath(); ctx.moveTo(s * 12, 0); ctx.lineTo(s * 12, -12); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 12, -14, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 12 + dir * 2, -14, 3, 0, 7); ctx.fill(); } ctx.restore(); }
    else if (k === 'castle') { ctx.fillStyle = lin(0, top, 0, FY, ['#f0d48a', '#d8b86a']); ctx.beginPath(); ctx.moveTo(x0 - 40, FY); ctx.lineTo(x0 - 6, top + 40); ctx.lineTo(x1 + 6, top + 40); ctx.lineTo(x1 + 40, FY); ctx.fill(); ctx.fillRect(x0, top + 6, w, FY - top); for (let i = 0; i < 4; i++) ctx.fillRect(x0 + i * w / 4 + 2, top - 10, w / 4 - 8, 16); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(cx - 14, FY - 40, 28, 40); ctx.beginPath(); ctx.arc(cx, FY - 40, 14, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0, top + 6, w, 3); ctx.strokeStyle = '#c8a860'; ctx.lineWidth = 2; for (let y = top + 30; y < FY; y += 24) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); } if (p.t > 0) { ctx.fillStyle = 'rgba(200,170,100,.8)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x0 - 6 + (i * 37 + t * 40) % (w + 12), top + 40 + ((t * 70 + i * 30) % 60), 2.5, 0, 7); ctx.fill(); } } }
    else if (k === 'surf') { ctx.fillStyle = lin(x0, 0, x1, 0, ['#ff9a3d', '#ffd93d', '#ff9a3d']); ctx.beginPath(); ctx.moveTo(x0, FY); ctx.lineTo(x0, top + 30); ctx.quadraticCurveTo(cx, top - 26, x1, top + 30); ctx.lineTo(x1, FY); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 3, top + 10, 6, FY - top - 10); ctx.fillStyle = '#2f8fe8'; ctx.fillRect(x0, top + 70, w, 18); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0 + 4, top + 6, 6, FY - top - 20); }
    else if (k === 'guard') { ctx.fillStyle = '#8a5a2e'; for (const x of [x0 + 10, x1 - 22]) ctx.fillRect(x, top + 70, 12, FY - top - 70); ctx.strokeStyle = '#6a4220'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + 16, FY); ctx.lineTo(x1 - 16, top + 80); ctx.moveTo(x1 - 16, FY); ctx.lineTo(x0 + 16, top + 80); ctx.stroke(); ctx.fillStyle = lin(0, top + 20, 0, top + 80, ['#fff', '#e8ece8']); ctx.fillRect(x0 + 4, top + 20, w - 8, 66); ctx.fillStyle = '#d9402f'; ctx.fillRect(x0 + 4, top + 56, w - 8, 12); etx('LIFEGUARD', cx, top + 50, 12, '#d9402f', 'center', 900, 1); ctx.fillStyle = lin(0, top, 0, top + 20, ['#e8503a', '#b8301f']); rr(x0 - 8, top, w + 16, 22, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x0 - 6, top, w + 12, 3); ctx.fillStyle = '#8fd0f0'; ctx.fillRect(x0 + 14, top + 28, 34, 26); ctx.fillRect(x1 - 48, top + 28, 34, 26); ctx.strokeStyle = '#6a4220'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 14, FY); ctx.lineTo(x0 + 4, top + 88); ctx.moveTo(x0 + 16, FY); ctx.lineTo(x0 + 20, top + 88); ctx.stroke(); for (let y = FY - 20; y > top + 90; y -= 22) { ctx.beginPath(); ctx.moveTo(x0 - 12 + (FY - y) * .02, y); ctx.lineTo(x0 + 18, y); ctx.stroke(); } }
    else if (k === 'rock') { ctx.fillStyle = lin(0, top, 0, FY, ['#8a9098', '#4a4f56']); ctx.beginPath(); ctx.moveTo(x0 - 30, FY + 10); ctx.quadraticCurveTo(x0 - 6, top + 14, x0 + 6, top + 4); ctx.lineTo(x1 - 6, top); ctx.quadraticCurveTo(x1 + 8, top + 14, x1 + 34, FY + 10); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x0 + 8, top, w - 16, 3); ctx.fillStyle = '#3f8a4a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x0 + 10 + i * 20, top + 30 + (i % 2) * 8, 6, 9, .3, 0, 7); ctx.fill(); } }
    else if (k === 'turtle') { const fl = Math.sin(t * 3); ctx.save(); ctx.translate(cx, top); ctx.fillStyle = '#6a9a3a'; ctx.beginPath(); ctx.ellipse(-52, 26, 18, 9, .5 + fl * .3, 0, 7); ctx.ellipse(46, 36, 22, 8, .6 - fl * .3, 0, 7); ctx.fill(); ctx.fillStyle = '#8ab84a'; ctx.beginPath(); ctx.ellipse(w / 2 + 14, 14, 20, 15, .1, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(w / 2 + 22, 10, 3, 0, 7); ctx.fill(); ctx.fillStyle = lin(0, 0, 0, 36, ['#5a8a3a', '#2f5a24']); ctx.beginPath(); ctx.moveTo(-w / 2 - 6, 30); ctx.quadraticCurveTo(-w / 2, 4, -w / 2 + 14, 0); ctx.lineTo(w / 2 - 14, 0); ctx.quadraticCurveTo(w / 2, 4, w / 2 + 6, 30); ctx.fill(); ctx.strokeStyle = 'rgba(20,50,10,.5)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 18, 2); ctx.lineTo(i * 20, 28); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-w / 2 + 12, 0, w - 24, 3); ctx.restore(); }
    else if (k === 'ring') { ctx.save(); ctx.translate(cx, top + 22); ctx.rotate(Math.sin(t * 1.3 + p.ph) * .04); ctx.fillStyle = lin(0, -22, 0, 26, ['#ff9ac0', '#ff4d8a']); ctx.beginPath(); ctx.ellipse(0, 0, 52, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#1b9ac8'; ctx.beginPath(); ctx.ellipse(0, 2, 24, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * TAU / 8) * 38, Math.sin(i * TAU / 8) * 15, 6, 3.5, 0, 0, 7); ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-20, -14, 14, 4, -.2, 0, 7); ctx.fill(); ctx.restore(); }
    else if (k === 'dolphin') { if (p.gone) continue; const u = (((t) % 3.6) + 3.6) % 3.6 / 3.6, ang = Math.cos(Math.PI * u) * .7; ctx.save(); ctx.translate(cx, top + 14); ctx.rotate(ang * .8); ctx.fillStyle = lin(0, -14, 0, 30, ['#6f8aa0', '#4a6580']); ctx.beginPath(); ctx.moveTo(-70, 14); ctx.quadraticCurveTo(-50, -14, -10, -12); ctx.lineTo(w / 2 - 20, -10); ctx.quadraticCurveTo(w / 2 + 30, -8, w / 2 + 68, 12); ctx.quadraticCurveTo(w / 2 + 30, 24, w / 2 - 10, 20); ctx.quadraticCurveTo(-30, 30, -70, 14); ctx.fill(); ctx.fillStyle = '#e8f0f6'; ctx.beginPath(); ctx.moveTo(-40, 20); ctx.quadraticCurveTo(0, 30, w / 2 + 10, 20); ctx.lineTo(w / 2 + 10, 14); ctx.quadraticCurveTo(0, 22, -40, 14); ctx.fill(); ctx.fillStyle = '#4a6580'; ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-20, -34); ctx.lineTo(18, -12); ctx.fill(); ctx.beginPath(); ctx.moveTo(-70, 14); ctx.lineTo(-96, -2); ctx.lineTo(-88, 14); ctx.lineTo(-96, 30); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(w / 2 + 40, 6, 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-20, -12, w - 10, 3); ctx.restore(); }
    else if (k === 'pier') { ctx.fillStyle = '#5a3a1c'; for (const x of [x0 + 8, x1 - 20]) ctx.fillRect(x, top + 14, 12, FY - top + 40); ctx.fillStyle = lin(0, top, 0, top + 16, ['#c99a62', '#8a5f30']); rr(x0 - 20, top, w + 40, 16, 3); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; for (let x = x0 - 12; x < x1 + 20; x += 20) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + 16); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x0 - 18, top, w + 36, 2); ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 - 14, top - 30); ctx.lineTo(x1 + 14, top - 30); ctx.stroke(); ctx.fillStyle = '#6a4220'; ctx.fillRect(x0 - 16, top - 36, 8, 36); ctx.fillRect(x1 + 8, top - 36, 8, 36); }
    else if (k === 'jelly') { const pul = Math.sin(t * 4) * 3, hot = p.t > 0; ctx.save(); ctx.translate(cx, top); ctx.fillStyle = 'rgba(255,150,210,.28)'; ctx.beginPath(); ctx.ellipse(0, 20, 60, 36, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,220,.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 12, 30); for (let s = 1; s <= 5; s++) ctx.lineTo(i * 12 + Math.sin(t * 3 + s + i) * 6, 30 + s * 14 + pul); ctx.stroke(); } ctx.fillStyle = lin(0, 0, 0, 36, ['#ffb8e0', '#ff7ac0']); ctx.beginPath(); ctx.moveTo(-w / 2 - 8, 32 + pul * .3); ctx.quadraticCurveTo(-w / 2 - 6, 2, -w / 2 + 12, 0); ctx.lineTo(w / 2 - 12, 0); ctx.quadraticCurveTo(w / 2 + 6, 2, w / 2 + 8, 32 + pul * .3); ctx.quadraticCurveTo(0, 22, -w / 2 - 8, 32 + pul * .3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-w / 2 + 12, 0, w - 24, 3); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 14, 14, 3, 0, 7); ctx.fill(); } if (hot) { ctx.strokeStyle = '#fff36a'; ctx.lineWidth = 2; for (let q = 0; q < 3; q++) { ctx.beginPath(); let px = -24, py = -2; ctx.moveTo(px, py); for (let s = 0; s < 4; s++) { px += 12; py = -2 - Math.random() * 12; ctx.lineTo(px, py); } ctx.stroke(); } } ctx.restore(); }
    else if (k === 'sail') { ctx.save(); ctx.translate(cx, top + 4); ctx.rotate(Math.sin(t * 1.6 + p.ph) * .05); ctx.fillStyle = '#f2e6d0'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 0); ctx.lineTo(w / 2 + 10, 0); ctx.lineTo(w / 2 - 10, 42); ctx.lineTo(-w / 2 + 14, 42); ctx.fill(); ctx.fillStyle = '#d9402f'; ctx.fillRect(-w / 2 - 6, 8, w + 12, 8); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-w / 2 - 10, 0, w + 20, 3); ctx.fillStyle = '#6a4220'; ctx.fillRect(-3, -150, 6, 150); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(6, -146); ctx.quadraticCurveTo(70, -90 + Math.sin(t * 2) * 4, 52, -10); ctx.lineTo(6, -10); ctx.fill(); ctx.fillStyle = '#e8f0f6'; ctx.beginPath(); ctx.moveTo(-6, -130); ctx.lineTo(-48, -14); ctx.lineTo(-6, -14); ctx.fill(); ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(-3, -150); ctx.lineTo(24, -142 + Math.sin(t * 6) * 2); ctx.lineTo(-3, -134); ctx.fill(); ctx.restore(); }
    else if (k === 'float') { ctx.save(); ctx.translate(cx, top); ctx.scale(1, 1 + Math.sin(t * 6) * .02); ctx.fillStyle = lin(0, 0, 0, 40, ['#ffe45c', '#f0b020']); rr(-w / 2 - 14, 0, w + 28, 34, 15); ctx.fill(); ctx.fillStyle = '#2f8fe8'; rr(-w / 2 + 4, 6, w - 8, 12, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-w / 2 + 6, 3, w - 12, 3); etx('BOING!', 0, 14, 11, '#fff', 'center', 900, 1); ctx.restore(); }
    else if (k === 'light') { ctx.fillStyle = lin(x0, 0, x1, 0, ['#c8301f', '#ff6a4a', '#9a2214']); ctx.beginPath(); ctx.moveTo(x0 + 6, top + 14); ctx.lineTo(x1 - 6, top + 14); ctx.lineTo(x1 + 24, FY); ctx.lineTo(x0 - 24, FY); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 4; i++) { const y0 = top + 40 + i * 46; ctx.beginPath(); ctx.moveTo(x0 + 4 - i * 5, y0); ctx.lineTo(x1 - 4 + i * 5, y0); ctx.lineTo(x1 - 6 + i * 5 + 2, y0 + 20); ctx.lineTo(x0 + 6 - i * 5 - 2, y0 + 20); ctx.fill(); } ctx.fillStyle = '#ffe9a6'; ctx.fillRect(x0 + 8, top - 28, w - 16, 28); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x0 + 12, top - 24, 6, 20); ctx.fillStyle = '#2b3036'; ctx.fillRect(x0 + 4, top - 32, w - 8, 6); ctx.beginPath(); ctx.moveTo(x0 + 10, top - 32); ctx.lineTo(cx, top - 54); ctx.lineTo(x1 - 10, top - 32); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const bx = cx + Math.cos(t * 1.4) * 360, bm = ctx.createLinearGradient(cx, 0, bx, 0); bm.addColorStop(0, 'rgba(255,240,170,.45)'); bm.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(cx, top - 14); ctx.lineTo(bx, top - 50); ctx.lineTo(bx, top + 20); ctx.fill(); ctx.restore(); ctx.fillStyle = '#2b3036'; rr(x0 - 14, top, w + 28, 14, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x0 - 12, top, w + 24, 2); }
    else if (k === 'raft') { ctx.save(); ctx.translate(cx, top + 2); ctx.rotate(Math.sin(t * 1.5 + p.ph) * .04); ctx.fillStyle = '#3a6fb0'; for (const x of [-w / 2 + 14, w / 2 - 14]) { ctx.beginPath(); ctx.ellipse(x, 30, 14, 16, 0, 0, 7); ctx.fill(); } for (let i = 0; i < 5; i++) { ctx.fillStyle = lin(0, 0, 0, 14, ['#c99a62', '#8a5f30']); ctx.fillRect(-w / 2 + i * w / 5, 0, w / 5 - 3, 16); } ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w / 2, 0, w, 2); ctx.restore(); }
    else if (k === 'dune') { ctx.fillStyle = lin(0, top, 0, FY, ['#f4e0a0', '#d8b86a']); ctx.beginPath(); ctx.moveTo(x0 - 80, FY + 4); ctx.quadraticCurveTo(x0 - 20, top + 10, x0 + 16, top); ctx.lineTo(x1 - 16, top); ctx.quadraticCurveTo(x1 + 20, top + 10, x1 + 80, FY + 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x0 + 16, top, w - 32, 3); ctx.strokeStyle = 'rgba(160,125,60,.4)'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + 10 + i * 20, top + 20 + i * 8); ctx.quadraticCurveTo(x0 + 40 + i * 20, top + 14 + i * 8, x0 + 90 + i * 18, top + 26 + i * 8); ctx.stroke(); } ctx.fillStyle = '#2f9a4a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x0 - 40 + i * 6, FY - 6, 4, 16, -.4 + i * .2, 0, 7); ctx.fill(); } }
  }
  for (const h of hz) drawHazard(h);
  // sand bucket goal + flag
  const bcx = (BIN4.x0 + BIN4.x1) / 2; shadowUnder(BIN4.x0 - 6, 162); ctx.fillStyle = lin(BIN4.x0, 0, BIN4.x1, 0, ['#c8301f', '#ff5a3a', '#9a2214']); ctx.beginPath(); ctx.moveTo(BIN4.x0, BIN4.top + 4); ctx.lineTo(BIN4.x1, BIN4.top + 4); ctx.lineTo(BIN4.x1 - 20, FY - 4); ctx.lineTo(BIN4.x0 + 20, FY - 4); ctx.fill(); ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.moveTo(BIN4.x0 + 6, BIN4.top + 50); ctx.lineTo(BIN4.x1 - 6, BIN4.top + 50); ctx.lineTo(BIN4.x1 - 10, BIN4.top + 66); ctx.lineTo(BIN4.x0 + 10, BIN4.top + 66); ctx.fill(); ctx.fillStyle = '#10161c'; ctx.beginPath(); ctx.ellipse(bcx, BIN4.top + 4, 75, 11, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(bcx, BIN4.top + 4, 75, 11, 0, 0, 7); ctx.stroke(); etx('★', bcx, BIN4.top + 100, 36, '#ffd93d', 'center', 900); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(BIN4.x0 + 14, BIN4.top + 12, 6, 30);
  const fx = bcx + 40; ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, BIN4.top + 6); ctx.lineTo(fx, BIN4.top - 120); ctx.stroke(); ctx.fillStyle = '#2fd16a'; ctx.beginPath(); ctx.moveTo(fx, BIN4.top - 118); for (let i = 0; i <= 10; i++) ctx.lineTo(fx + i * 5, BIN4.top - 118 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); for (let i = 10; i >= 0; i--) ctx.lineTo(fx + i * 5, BIN4.top - 92 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); ctx.fill();
  drawBeachFront();
}

function newLevel() {
  BIN = LEVELS[lvl].bin; plats = LEVELS[lvl].build(); hz = LEVELS[lvl].haz ? LEVELS[lvl].haz() : []; coins = [];
  for (let i = 0; i < plats.length - 1; i++) { const a = plats[i], b = plats[i + 1]; coins.push({ x: (a.x1 + b.x0) / 2, y: Math.min(a.top, b.top) - 110, got: false, p: Math.random() * 6 }); }
  coins.push({ x: (plats[plats.length - 1].x1 + BIN.x0) / 2, y: plats[plats.length - 1].top - 110, got: false, p: 1 });
  maxLives = 3 + SV.up.lives; lives = maxLives; cpIdx = 0; gained = 0; lostLife = false; parts = []; floats = []; camX = 0; charge = 0; charging = false; spawn(0);
}
function spawn(i) {
  const p = plats[i], g = skinGeoNow(), x = (p.x0 + p.x1) / 2; p.t = 0; p.a = 0; p.tipped = 0; for (const q of plats) { q.xg = 0; if (q.crumb) q.top = q.btop; }
  B = { x, y: p.top - g.hh, th: 0, w: 0, vx: 0, vy: 0, mode: 'stand', pl: p, wob: 0, wv: 0, sa: 0, sv: 0, sq: 0, jl: jumpsTotal() - 1, dead: false, bounces: 0 };
  camX = Math.max(0, x - W * .32);
}
function launch(p) { return { vx: 170 + p * 380, vy: 560 + p * 240 }; }
function predict(B0, th0) {   // hidden: when will this bottle reach a platform? returns time or null
  const g = skinGeoNow(); let x = B0.x, y = B0.y, vx = B0.vx, vy = B0.vy;
  for (let i = 0; i < 360; i++) { const py = y + g.hh; vy += G / 120; x += vx / 120; y += vy / 120; const by = y + g.hh;
    if (vy > 0) for (const p of plats) { const tt = t + (i + 1) / 120; if (p.xg || (p.vis && !p.vis(tt))) continue; const [a, b2, tp] = pAt(p, tt), pt = pAt(p, tt - 1 / 120)[2]; if (x > a + 6 && x < b2 - 6 && py <= pt + 1 && by >= tp) return (i + 1) / 120; } if (by > FY + 200) return null; }
  return null;
}
function spinFor(Tl, th, minTurn) {   // angular speed so the bottle ends upright after Tl seconds
  const target = Math.ceil((th - .05) / TAU) * TAU; let d = target - th; if (d < minTurn) d += TAU; return d / Tl;
}
function release() {
  if (!charging || state !== 'play' || B.mode !== 'stand') { charging = false; stopCharge(); return; }
  charging = false; const p = Math.max(.06, charge), v = launch(p); B.mode = 'air'; B.vx = v.vx; B.vy = -v.vy; B.th = B.wob; B.wob = 0; B.sq = -.2; B.pl.t = 0; B.pl.a = 0;
  const Tl = predict(B, B.th) || 2 * v.vy / G; B.w = spinFor(Tl, B.th, 3.2) * (1 + rnd(-.008, .008));
  puff(B.x, B.pl.top, 8); stopCharge(); SFX.hop(p); startAir();
}
function airJump() {
  if (B.mode !== 'air' || B.jl <= 0) return; B.jl--; B.vy = -520; B.vx = Math.max(B.vx, 150); B.sq = -.15;
  const Tl = predict(B, B.th) || 2 * 520 / G; B.w = spinFor(Tl, B.th, 1.5) * (1 + rnd(-.008, .008)); puff(B.x, B.y + 30, 10); floats.push({ x: B.x, y: B.y - 70, s: 'JUMP!', a: 0, c: '#ffffff' }); SFX.air();
}
function puff(x, y, n) { for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-14, 14), y, vx: rnd(-80, 80), vy: rnd(-120, -20), a: 0, life: rnd(.3, .6), r: rnd(2, 4.5), c: 'rgba(255,255,255,' }); }
function splash(x, y, n) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-170, 170), vy: rnd(-330, -90), a: 0, life: rnd(.5, 1), r: rnd(1.6, 3.4), c: 'rgba(170,225,255,', g: 1 }); }
function pressDown() {
  if (state === 'play') { if (!B.dead) { if (B.mode === 'stand') { charging = true; charge = 0; chDir = 1; startCharge(); } else if (B.mode === 'air') airJump(); } }
}
function lowest(Bx) {
  const g = skinGeoNow(), c = Math.cos(Bx.th), s = Math.sin(Bx.th); let best = null;
  for (const [lx, ly] of [[-g.hw, -g.hh], [g.hw, -g.hh], [-g.hw, g.hh], [g.hw, g.hh]]) { const x = Bx.x + lx * c - ly * s, y = Bx.y + lx * s + ly * c; if (!best || y > best.y) best = { x, y }; }
  return best;
}
function fail(dx = 0) {
  if (B.dead) return; B.dead = true; deadT = 0; if (B.mode === 'stand' || B.mode === 'air') { B.mode = 'fall'; } shake = 10; lostLife = true; lives--; stopAir(); stopCharge(); SFX.fail(); if (lives <= 0) setTimeout(() => SFX.heart(), 500);
  floats.push({ x: B.x, y: B.y - 80, s: lives > 0 ? 'OOPS!  ' + lives + (lives === 1 ? ' chance left' : ' chances left') : 'OUT OF CHANCES', a: 0, c: '#ff8a7a', long: 1 });
}
function land(p) {
  const g = skinGeoNow(), mid = (p.x0 + p.x1) / 2, idx = plats.indexOf(p);
  B.mode = 'stand'; B.pl = p; B.y = p.top - g.hh; B.wv = -B.w * .05; B.wob = 0; B.sa = 0; B.sv = B.w * .06; B.w = 0; B.vx = B.vy = 0; B.sq = .35; B.th = 0; shake = 4; B.jl = jumpsTotal() - 1; p.t = 0;
  if (p.sens) { p.kick = 1; p.a = .05; } if (p.cp && idx > cpIdx) { cpIdx = idx; floats.push({ x: B.x, y: B.y - 90, s: '⚑ CHECKPOINT!', a: 0, c: '#9bffb0' }); SFX.checkpoint(); } else floats.push({ x: B.x, y: B.y - 90, s: Math.abs(B.x - mid) < (p.x1 - p.x0) * .2 ? 'PERFECT!' : 'NICE!', a: 0, c: '#fff' });
  splash(B.x, p.top - 4, 12); stopAir(); SFX.land(p.k, clamp(B.impact / 900, .5, 1.2)); if (Math.abs(B.x - mid) < (p.x1 - p.x0) * .2 && !(p.cp && idx > cpIdx - 0 && false)) SFX.perfect();
  if (p.bounce) { B.mode = 'air'; B.vx = 260; B.vy = -860; B.th = 0; B.sq = -.3; B.sa = 0; const Tl = predict(B, 0) || 1.2; B.w = spinFor(Tl, 0, 3.2) * (1 + rnd(-.02, .02)); B.jl = jumpsTotal() - 1; startAir(); SFX.boing(); puff(B.x, p.top, 12); floats.push({ x: B.x, y: B.y - 110, s: 'BOING!', a: 0, c: '#ffe45c' }); }
}
function sensSound(p, u, dt) {
  if (p.crumb) { warnT -= dt; if (warnT < 0) { warnT = .12; noise(.08, .07 + u * .08, { type: 'lowpass', f0: 900 + Math.random() * 600 }); } return; }
  if (p.k === 'tl' || p.k === 'jelly') { warnT -= dt; if (warnT < 0) { warnT = .08; tone(110 + u * 90, .09, 'sawtooth', .03 + u * .04, 100); noise(.04, .05 + u * .08, { type: 'highpass', f0: 3000 }); } return; }
  if (p.k === 'bird') { warnT -= dt; if (warnT < 0) { warnT = .35 - u * .22; const f = 2400 + Math.random() * 900; tone(f, .07, 'sine', .04 + u * .03, f * 1.3); tone(f * 1.2, .06, 'sine', .03, f * .9, .08); noise(.05, .06, { f0: 3000, q: 2 }); } return; }
  if (p.k === 'bbq') { warnT -= dt; if (warnT < 0) { warnT = .09; noise(.1, .05 + u * .09, { type: 'highpass', f0: 4500 + Math.random() * 2000 }); if (u > .55) tone(900 + u * 600, .08, 'sine', .03 + u * .03, 1300); } return; }
  if (p.k === 'clock') { tickT -= dt; if (tickT < 0) { tickT = .5 - u * .3; noise(.025, .1, { type: 'highpass', f0: 4200 }); tone(u > .5 ? 2400 : 1500, .04, 'square', .03); } if (u > .6) { warnT -= dt; if (warnT < 0) { warnT = .12; tone(2300, .06, 'square', .045); } } }
  else { warnT -= dt; if (warnT < 0) { warnT = .45 - u * .3; tone(120 + u * 60, .16, 'sawtooth', .03 + u * .04, 80); if (u > .4) noise(.03, .08, { f0: 2400, q: 3 }); } }
}
function win() { state = 'win'; winT = 0; gained += 10; SV.coins += 10; if (!SV.done.includes(lvl)) SV.done.push(lvl); saveSV(); stopAir(); SFX.win(); conf = []; sparks = []; fwT = .3; popped = 0; SFX.pop(); setTimeout(() => SFX.cheer(), 250); for (let i = 0; i < 80; i++) parts.push({ x: BIN.x0 + 75, y: BIN.top - 20, vx: rnd(-300, 300), vy: rnd(-520, -150), a: 0, life: rnd(1, 2), r: rnd(2, 5), c: ['rgba(255,220,80,', 'rgba(120,230,150,', 'rgba(110,190,255,', 'rgba(255,130,150,'][Math.floor(rnd(0, 4))], g: 1 }); }
function update(dt) {
  t += dt; rays += dt * .05; shake = Math.max(0, shake - dt * 30); const g = skinGeoNow();
  if (state === 'title' || state === 'levels' || state === 'shop') { camX = 0; return; }
  if (charging && chargeOsc) { chargeOsc.o.frequency.setTargetAtTime(200 + charge * 520, AC.currentTime, .03); if ((crT -= dt) < 0) { crT = .16 - charge * .11; noise(.03, .06, { type: 'highpass', f0: 2500 + Math.random() * 2000 }); } }
  if (charging) { const sp = 1.15 - SV.up.meter * .25; charge += chDir * dt * sp; if (charge >= 1) { charge = 1; chDir = -1; } if (charge <= 0) { charge = 0; chDir = 1; } }
  if (state === 'play' || state === 'over' || state === 'win') {
    for (const p of plats) p.pt = p.top;
    for (const p of plats) if (p.mv) { const o = p.x0, [dx, dy] = p.mv(t); p.x0 = p.bx0 + dx; p.x1 = p.bx1 + dx; p.top = p.btop + dy; if (B.mode === 'stand' && B.pl === p) B.x += p.x0 - o; }
    for (const p of plats) if (p.mx) { const o = p.x0, off = Math.sin(t * 1.5) * p.mx; p.x0 = p.bx0 + off; p.x1 = p.bx1 + off; if (B.mode === 'stand' && B.pl === p) B.x += p.x0 - o; }
    for (const p of plats) p.gone = !!p.xg || !!(p.vis && !p.vis(t));
    for (const p of plats) { if (p.crumb && !p.xg && !(B.mode === 'stand' && B.pl === p)) p.top += (p.btop - p.top) * Math.min(1, dt * 3); if (p.heat) p.heat *= 1 - Math.min(1, dt * 3); if (p.sens) { p.kick = Math.max(0, p.kick - dt * 1.2); if (!(B.mode === 'stand' && B.pl === p) && !p.tipped) p.a *= 1 - Math.min(1, dt * 5); } }
    if (state === 'play' || state === 'over') {
      if (B.mode === 'stand') {
        const p = B.pl; if (p.gone && !B.dead) { B.mode = 'fall'; B.vx = 30; B.vy = 0; B.w = rnd(-2, 2); fail(); SFX.tip('wash'); } B.sq += ((charging ? charge * .45 : 0) - B.sq) * Math.min(1, dt * 14); B.wv += (-160 * B.wob - 9 * B.wv) * dt; B.wob += B.wv * dt; B.sv += (-120 * B.sa - 5 * B.sv) * dt; B.sa += B.sv * dt; B.y = p.top - g.hh;
        if (charging) B.wob += (-charge * .2 - B.wob) * Math.min(1, dt * 10);
        if (p.sens && !B.dead) { const safe = p.sens.safe + SV.up.steady * .5; if (p.cyc && lightPhase(p) !== 'red') p.t = Math.max(0, p.t - dt * 4); else p.t += dt; const u = p.t / safe; if (p.t > 0) sensSound(p, u, dt); if (p.fling || p.crumb) { p.heat = u; p.a = 0; if (p.crumb) p.top = p.btop + 16 * clamp(u, 0, 1); } else { p.a = (.05 + .12 * u * u) * Math.sin(p.t * (14 + u * 14)) * (1 + p.kick); B.wob += p.a * .05; }
          if (u >= 1) { if (p.crumb) { p.xg = 1; B.mode = 'fall'; B.vx = 0; B.vy = 0; B.w = rnd(-1.5, 1.5); fail(); SFX.tip('sand'); puff(B.x, p.top, 14); } else if (p.fling) { B.mode = 'fall'; B.vx = 150; B.vy = -460; B.w = 5; p.heat = 0; p.t = 0; fail(); SFX.tip(p.k === 'bbq' ? 'bbq' : 'zap'); } else { p.tipped = 1; B.mode = 'fall'; B.vx = 70; B.vy = -80; B.w = 3.5; fail(); SFX.tip(p.k); } } }
      } else if (B.mode === 'air') {
        const py = lowest(B).y; B.vy += G * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.th += B.w * dt; B.sq += (0 - B.sq) * Math.min(1, dt * 8); B.sa += (-B.w * .02 - B.sa * 5) * dt; B.sa = clamp(B.sa, -.7, .7);
        if (B.vy > 0) {
          const lo = lowest(B); B.impact = B.vy;
          if (lo.y >= BIN.top && py < BIN.top && lo.x > BIN.x0 - 10 && lo.x < BIN.x1 + 10) { if (B.x > BIN.mx0 + 8 && B.x < BIN.mx1 - 8) { B.mode = 'rest'; B.dead = true; B.y = BIN.top + 40; win(); } else { B.mode = 'fall'; B.vx = B.x < (BIN.x0 + BIN.x1) / 2 ? -90 : 90; B.vy = -140; B.w = rnd(-4, 4); fail(); } }
          else for (const p of plats) { if (p.gone || lo.x < p.x0 - 14 || lo.x > p.x1 + 14) continue;
            if (py <= (p.pt ?? p.top) + 1 && lo.y >= p.top) { const th = ((B.th % TAU) + TAU + Math.PI) % TAU - Math.PI; if (Math.abs(th) < 1.15 && B.x > p.x0 + 4 && B.x < p.x1 - 4) { B.th = th; land(p); B.wob = th * .55; B.wv = 0; } else { B.mode = 'fall'; B.w = (th > 0 ? 1 : -1) * rnd(3, 6); B.vx *= .35; B.vy = -rnd(120, 220); fail(); splash(B.x, p.top, 10); } break; }
            if (lo.y > p.top + 10 && B.x > p.x0 - 40 && B.x < p.x0 + 4 && py > p.top && B.vx > 0) { B.vx = -Math.abs(B.vx) * .4; B.w *= -.5; B.mode = 'fall'; fail(); break; } }
          if (B.mode === 'air' && lowest(B).y > FY) { B.mode = 'fall'; B.vy = -120; fail(); splash(B.x, FY, 10); }
        }
        for (const c of coins) if (!c.got && Math.hypot(c.x - B.x, c.y - B.y) < 34) { c.got = true; gained++; SV.coins++; floats.push({ x: c.x, y: c.y - 10, s: '+1', a: 0, c: '#ffe45c' }); SFX.coin(); }
      } else if (B.mode === 'fall') {
        B.vy += G * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.th += B.w * dt; B.sa += (-B.sa * 4) * dt; const lo = lowest(B);
        for (const p of plats) if (!p.tipped && !p.gone && lo.x > p.x0 && lo.x < p.x1 && lo.y > p.top && lo.y - B.vy * dt <= p.top + 4 && B.vy > 0) { B.y -= lo.y - p.top; B.vy = -B.vy * .3; B.vx *= .5; B.w *= .5; B.bounces++; splash(lo.x, p.top, 5); SFX.bounce(B.bounces); }
        if (lo.y > FY && B.vy > 0) { B.y -= lo.y - FY; B.vy = -B.vy * .3; B.vx *= .5; B.w *= .5; B.bounces++; splash(lo.x, FY, 6); SFX.floor(); if (B.bounces > 2 || Math.abs(B.vy) < 60) { B.vx = B.vy = B.w = 0; B.mode = 'rest'; B.th = Math.round(B.th / (Math.PI / 2)) * (Math.PI / 2); } }
      }
      if (hz.length && state === 'play') hazUpdate(dt);
      if (B.dead && state === 'play') { deadT += dt; if (deadT > 1.15) { if (lives > 0) { spawn(cpIdx); } else { state = 'over'; deadT = 0; } } }
      else if (state === 'over') deadT += dt;
    }
    if (state === 'win') {
      winT += dt;
      const cannon = (x, dir) => { for (let i = 0; i < 70; i++) { const a = -Math.PI / 2 + dir * rnd(.15, .9) + rnd(-.15, .15), sp = rnd(380, 900); conf.push({ x, y: H + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: rnd(0, 6), vr: rnd(-9, 9), w: rnd(7, 13), h: rnd(4, 8), c: ['#ff4d6d', '#ffd93d', '#4dd0ff', '#6df08a', '#c77dff', '#ff9a3d', '#ffffff'][Math.floor(rnd(0, 7))], ph: rnd(0, 6) }); } };
      if (popped === 0 && winT > .05) { popped = 1; cannon(70, 1); cannon(W - 70, -1); }
      if (popped === 1 && winT > .45) { popped = 2; cannon(200, 1); cannon(W - 200, -1); SFX.pop(); }
      if (winT < 7 && Math.random() < dt * 45) conf.push({ x: rnd(-20, W + 20), y: -14, vx: rnd(-40, 40), vy: rnd(90, 200), rot: rnd(0, 6), vr: rnd(-7, 7), w: rnd(7, 12), h: rnd(4, 8), c: ['#ff4d6d', '#ffd93d', '#4dd0ff', '#6df08a', '#c77dff', '#ff9a3d', '#ffffff'][Math.floor(rnd(0, 7))], ph: rnd(0, 6) });
      fwT -= dt; if (winT < 6 && fwT < 0) { fwT = rnd(.35, .7); const x = rnd(120, W - 120), y = rnd(70, 230), hue = Math.floor(rnd(0, 360)); SFX.burst(); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, sp = rnd(80, 210); sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: rnd(.9, 1.5), hue: hue + rnd(-18, 18) }); } }
    }
  }
  const tx = B.x - W * .32; camX += (tx - camX) * Math.min(1, dt * (B.mode === 'air' ? 3 : 4)); camX = clamp(camX, 0, Math.max(4000, BIN.x1 - 720));
  const ty = clamp(B.y - 330, -260, 140); camY += (ty - camY) * Math.min(1, dt * 3);
  conf.forEach(c => { c.vy += (c.vy < 0 ? 900 : 140) * dt; c.vx *= 1 - dt * (c.vy > 0 ? 1.4 : .5); c.x += (c.vx + Math.sin(t * 3 + c.ph) * 30) * dt; c.y += c.vy * dt; c.rot += c.vr * dt; }); conf = conf.filter(c => c.y < H + 30);
  sparks.forEach(p => { p.age += dt; p.vy += 80 * dt; p.vx *= 1 - dt * .9; p.vy *= 1 - dt * .9; p.x += p.vx * dt; p.y += p.vy * dt; }); sparks = sparks.filter(p => p.age < p.life);
  parts.forEach(p => { p.a += dt; if (p.g) p.vy += 700 * dt; else p.vy += 200 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter(p => p.a < p.life);
  floats.forEach(f => f.a += dt); floats = floats.filter(f => f.a < (f.long ? 2.4 : 1.3));
}

// ---------- drawing ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function etx(s, x, y, size, col = '#fff', align = 'center', wt = 700, sp = 0, glow = null, font = UIF) {
  ctx.save(); ctx.font = wt + ' ' + size + 'px ' + font; ctx.textAlign = align; ctx.textBaseline = 'middle'; if ('letterSpacing' in ctx) ctx.letterSpacing = sp + 'px';
  ctx.shadowColor = 'rgba(0,20,60,.7)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; ctx.fillStyle = col; ctx.fillText(s, x, y); if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 16; ctx.shadowOffsetY = 0; ctx.fillText(s, x, y); } ctx.restore();
}
function fatText(s, x, y, size, c1, c2, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = '900 ' + size + 'px ' + FAT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0d2147'; ctx.lineWidth = size * .22; ctx.strokeText(s, 0, size * .06); ctx.strokeStyle = '#fff'; ctx.lineWidth = size * .12; ctx.strokeText(s, 0, 0);
  const g = ctx.createLinearGradient(0, -size * .5, 0, size * .5); g.addColorStop(0, c1); g.addColorStop(.5, c1); g.addColorStop(.52, c2); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillText(s, 0, 0); ctx.restore();
}
function button(x, y, w, h, label, fn, o = {}) {
  btns.push({ x, y, w, h, fn }); const hov = hoverPt && hoverPt[0] >= x && hoverPt[0] <= x + w && hoverPt[1] >= y && hoverPt[1] <= y + h, c1 = o.c1 || '#ffd34d', c2 = o.c2 || '#ff9a1f';
  ctx.save(); ctx.shadowColor = 'rgba(0,20,70,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.off ? '#6b7f99' : c1); g.addColorStop(1, o.off ? '#4a5a70' : c2); rr(x, y, w, h, h / 2.2); ctx.fillStyle = g; ctx.fill(); ctx.restore(); rr(x, y, w, h, h / 2.2); ctx.strokeStyle = hov ? '#fff' : 'rgba(255,255,255,.65)'; ctx.lineWidth = hov ? 3 : 2; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(x + 4, y + 3, w - 8, h * .38, h / 4); ctx.fill();
  etx(label, x + w / 2, y + h / 2 + 1, o.size || Math.min(24, h * .46), o.tc || '#3a2200', 'center', 900, 1, null, FAT === 0 ? UIF : UIF);
}
function panel(x, y, w, h, r = 22) { ctx.save(); ctx.shadowColor = 'rgba(0,15,60,.5)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6; const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(24,62,128,.94)'); g.addColorStop(1, 'rgba(10,30,76,.95)'); rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.restore(); rr(x, y, w, h, r); ctx.strokeStyle = 'rgba(160,215,255,.55)'; ctx.lineWidth = 2; ctx.stroke(); }

// --- house scenery (drawn in world coordinates) ---
function lin(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function drawRoomBG() {
  const top = camY - 20, bot = camY + H + 20;
  // living room wall: warm paint with soft vertical light; kitchen: tiles
  const lw = ctx.createLinearGradient(0, top, 0, FY); lw.addColorStop(0, '#d9c3a3'); lw.addColorStop(1, '#c9ab86'); ctx.fillStyle = lw; ctx.fillRect(camX - 10, top, W + 20, FY - top);
  // kitchen wall past x=1960
  const kx = 1960; if (camX + W > kx) { ctx.fillStyle = lin(0, top, 0, FY, ['#e8eef0', '#cfdadd']); ctx.fillRect(kx, top, 4600, FY - top); ctx.strokeStyle = 'rgba(120,150,160,.35)'; ctx.lineWidth = 1.5; for (let x = kx; x < 4600; x += 56) { ctx.beginPath(); ctx.moveTo(x, FY - 520); ctx.lineTo(x, FY); ctx.stroke(); } for (let y = FY - 520; y < FY; y += 56) { ctx.beginPath(); ctx.moveTo(kx, y); ctx.lineTo(4600, y); ctx.stroke(); } ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(kx - 6, top, 6, FY - top); }
  // wallpaper stripes (living)
  ctx.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 0; x < kx; x += 64) ctx.fillRect(x, top, 22, FY - top);
  // wainscot
  ctx.fillStyle = lin(0, FY - 140, 0, FY, ['#efe6d6', '#d8cab2']); ctx.fillRect(0, FY - 140, kx, 140); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(0, FY - 142, kx, 3); ctx.strokeStyle = 'rgba(90,70,40,.25)'; ctx.lineWidth = 2; for (let x = 20; x < kx; x += 130) { rr(x, FY - 126, 100, 100, 4); ctx.stroke(); }
  // floor
  const fg = ctx.createLinearGradient(0, FY, 0, FY + 200); fg.addColorStop(0, '#b57a43'); fg.addColorStop(1, '#6b4121'); ctx.fillStyle = fg; ctx.fillRect(camX - 10, FY, W + 20, bot - FY + 200); ctx.fillStyle = 'rgba(255,230,190,.25)'; ctx.fillRect(camX - 10, FY, W + 20, 3);
  ctx.strokeStyle = 'rgba(60,30,10,.35)'; ctx.lineWidth = 1.5; for (let x = Math.floor(camX / 140) * 140 - 140; x < camX + W + 140; x += 140) { ctx.beginPath(); ctx.moveTo(x, FY); ctx.lineTo(x - 60, bot + 200); ctx.stroke(); } for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(camX - 10, FY + i * i * 7); ctx.lineTo(camX + W + 10, FY + i * i * 7); ctx.stroke(); }
  ctx.fillStyle = '#f4eee2'; ctx.fillRect(camX - 10, FY - 14, W + 20, 14); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(camX - 10, FY - 3, W + 20, 3);
  // windows with sunlight
  function win(x, y, w, h) { ctx.fillStyle = '#6a4d33'; ctx.fillRect(x - 10, y - 10, w + 20, h + 20); const sg = ctx.createLinearGradient(0, y, 0, y + h); sg.addColorStop(0, '#7cc4ff'); sg.addColorStop(1, '#d9f0ff'); ctx.fillStyle = sg; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x + w * .3, y + h * .35, 30, 11, 0, 0, 7); ctx.ellipse(x + w * .6, y + h * .5, 38, 12, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#6a4d33'; ctx.fillRect(x + w / 2 - 4, y, 8, h); ctx.fillRect(x, y + h / 2 - 4, w, 8); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 14, y + h, w + 28, 8);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createLinearGradient(x, y, x + w * 1.2, FY); lg.addColorStop(0, 'rgba(255,240,190,.28)'); lg.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + w, y + 20); ctx.lineTo(x + w + 330, FY); ctx.lineTo(x + 190, FY); ctx.fill(); ctx.restore(); }
  win(610, FY - 520, 150, 190); win(2900, FY - 560, 150, 170); win(3330, FY - 560, 170, 190);
  // curtains
  ctx.fillStyle = lin(0, 0, 40, 0, ['#9a3b3b', '#c45a5a']); ctx.fillRect(570, FY - 540, 40, 270); ctx.fillRect(760, FY - 540, 40, 270);
  // wall art & decor
  function pic(x, y, w, h, c1, c2) { ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * .5, y); ctx.lineTo(x, y + h * .6); ctx.fill(); }
  pic(250, FY - 470, 120, 80, '#6aa7d8', '#2d6a9a'); ctx.fillStyle = 'rgba(30,70,40,.8)'; ctx.beginPath(); ctx.moveTo(250, FY - 390); ctx.lineTo(300, FY - 440); ctx.lineTo(340, FY - 400); ctx.lineTo(370, FY - 420); ctx.lineTo(370, FY - 390); ctx.fill();
  pic(1020, FY - 520, 90, 120, '#e8c27a', '#b9803c'); pic(1700, FY - 430, 140, 90, '#9ac8a0', '#4a8a63'); pic(2240, FY - 540, 100, 70, '#fff', '#ddd');
  // upper kitchen cabinets
  ctx.fillStyle = lin(0, FY - 580, 0, FY - 440, ['#d6b48a', '#b88b5c']); for (const [x, w] of [[2040, 250], [2300, 250]]) { rr(x, FY - 580, w, 150, 5); ctx.fill(); ctx.strokeStyle = 'rgba(70,40,15,.5)'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + w / 2, FY - 580); ctx.lineTo(x + w / 2, FY - 430); ctx.stroke(); ctx.fillStyle = '#e6e6e6'; ctx.fillRect(x + w / 2 - 12, FY - 470, 6, 28); ctx.fillRect(x + w / 2 + 6, FY - 470, 6, 28); ctx.fillStyle = lin(0, FY - 580, 0, FY - 440, ['#d6b48a', '#b88b5c']); }
  // rug
  ctx.fillStyle = '#7a2f3a'; ctx.beginPath(); ctx.ellipse(640, FY + 34, 260, 22, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#e6c98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(640, FY + 34, 238, 17, 0, 0, 7); ctx.stroke();
}
function shadowUnder(x, w, y = FY) { ctx.fillStyle = 'rgba(30,15,0,.28)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 4, w * .55, 9, 0, 0, 7); ctx.fill(); }
function drawFurniture() {
  // sofa
  shadowUnder(40, 400); const fab = lin(0, FY - 220, 0, FY - 70, ['#4c8a9a', '#2e6475']);
  ctx.fillStyle = fab; rr(60, FY - 200, 360, 130, 24); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(60, FY - 200, 360, 130, 24); ctx.fill();   // back
  for (const [x0, x1, h] of [[60, 170, 120], [330, 420, 120]]) { ctx.fillStyle = lin(x0, 0, x1, 0, ['#5aa0b2', '#3a7586', '#2e6475']); rr(x0, FY - h, x1 - x0, h - 10, 22); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; rr(x0 + 6, FY - h + 4, x1 - x0 - 12, 12, 6); ctx.fill(); }
  ctx.fillStyle = lin(0, FY - 90, 0, FY - 20, ['#5aa0b2', '#3a7586']); rr(170, FY - 78, 170, 62, 16); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(255, FY - 76); ctx.lineTo(255, FY - 20); ctx.stroke();
  ctx.fillStyle = '#e8b04a'; rr(112, FY - 190, 62, 62, 14); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(122, FY - 180, 42, 4); ctx.fillStyle = '#5a3a1e'; ctx.fillRect(72, FY - 12, 14, 12); ctx.fillRect(394, FY - 12, 14, 12);
  // coffee table (glass top)
  shadowUnder(540, 200); ctx.fillStyle = lin(540, 0, 740, 0, ['#8a5a2e', '#6b4220']); ctx.fillRect(560, FY - 90, 14, 90); ctx.fillRect(706, FY - 90, 14, 90); ctx.fillRect(552, FY - 40, 176, 8);
  ctx.fillStyle = 'rgba(190,230,245,.55)'; rr(540, FY - 99, 200, 12, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(552, FY - 97, 70, 3);
  // magazines & cup on table
  ctx.fillStyle = '#c8553d'; ctx.fillRect(660, FY - 104, 50, 5);
  // tv stand + tv
  shadowUnder(860, 200); ctx.fillStyle = lin(0, FY - 150, 0, FY, ['#8a5a30', '#5a3818']); rr(860, FY - 150, 200, 138, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(862, FY - 150, 196, 4); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.strokeRect(872, FY - 134, 82, 96); ctx.strokeRect(966, FY - 134, 82, 96); ctx.fillStyle = '#d8c090'; ctx.fillRect(950, FY - 90, 5, 20); ctx.fillRect(960, FY - 90, 5, 20);
  ctx.fillStyle = '#111'; ctx.fillRect(950, FY - 168, 60, 18); ctx.fillStyle = '#0b0b0e'; rr(878, FY - 292, 164, 124, 5); ctx.fill(); const sg = lin(0, FY - 284, 0, FY - 176, ['#3b7bff', '#8a4bd8', '#ff7a5c']); ctx.fillStyle = sg; ctx.fillRect(884, FY - 286, 152, 106); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(884, FY - 286); ctx.lineTo(950, FY - 286); ctx.lineTo(884, FY - 220); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const tg = ctx.createRadialGradient(960, FY - 230, 10, 960, FY - 230, 300); tg.addColorStop(0, 'rgba(120,150,255,' + (.14 + .04 * Math.sin(t * 4)) + ')'); tg.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = tg; ctx.fillRect(660, FY - 530, 600, 540); ctx.restore();
  // bookshelf
  shadowUnder(1180, 170); ctx.fillStyle = lin(1180, 0, 1350, 0, ['#8a5a30', '#6a4220']); ctx.fillRect(1180, FY - 260, 170, 260); ctx.fillStyle = '#3d2410'; ctx.fillRect(1190, FY - 250, 150, 240); const bc = ['#d94a4a', '#2f8fd8', '#e8b93a', '#3fae6a', '#8a55c8', '#e8803a'];
  for (let r = 0; r < 3; r++) { const y = FY - 250 + r * 80; ctx.fillStyle = '#7a4c24'; ctx.fillRect(1186, y + 78, 158, 6); let x = 1194; for (let i = 0; i < 9; i++) { const w = 10 + (i * 7 + r * 3) % 9, h = 46 + (i * 11 + r * 5) % 26; ctx.fillStyle = bc[(i + r * 2) % 6]; ctx.fillRect(x, y + 78 - h, w, h); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x + 2, y + 78 - h + 4, 2, h - 8); x += w + 2; if (x > 1330) break; } }
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(1176, FY - 266, 178, 8);
  // wall shelf + photo frame holder
  ctx.fillStyle = '#7a4c24'; rr(1440, FY - 252, 170, 12, 3); ctx.fill(); ctx.fillStyle = '#5a3818'; ctx.beginPath(); ctx.moveTo(1470, FY - 240); ctx.lineTo(1470, FY - 200); ctx.lineTo(1500, FY - 240); ctx.fill(); ctx.beginPath(); ctx.moveTo(1580, FY - 240); ctx.lineTo(1580, FY - 200); ctx.lineTo(1550, FY - 240); ctx.fill();
  // side table + plant
  shadowUnder(1740, 120); ctx.fillStyle = '#6b4220'; ctx.fillRect(1760, FY - 140, 10, 140); ctx.fillRect(1830, FY - 140, 10, 140); ctx.fillStyle = lin(0, FY - 150, 0, FY - 136, ['#c98a4b', '#8a5a2e']); rr(1740, FY - 150, 120, 14, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(1744, FY - 150, 112, 2);
  ctx.fillStyle = '#b5683a'; ctx.beginPath(); ctx.moveTo(1672, FY - 70); ctx.lineTo(1710, FY - 70); ctx.lineTo(1704, FY); ctx.lineTo(1678, FY); ctx.fill(); ctx.fillStyle = '#2f8a46'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(1691 + Math.sin(i * 2) * 20, FY - 100 - (i % 3) * 22, 10, 28, (i - 3) * .35 + Math.sin(t + i) * .05, 0, 7); ctx.fill(); }
  // kitchen counter
  shadowUnder(2030, 530); ctx.fillStyle = lin(0, FY - 210, 0, FY, ['#e8e2d6', '#cbc2b2']); ctx.fillRect(2030, FY - 200, 530, 200); ctx.fillStyle = '#3d3a40'; rr(2024, FY - 212, 542, 16, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(2028, FY - 212, 534, 3);
  ctx.strokeStyle = 'rgba(70,60,50,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.strokeRect(2044 + i * 128, FY - 184, 116, 156); ctx.fillStyle = '#b8b8b8'; ctx.fillRect(2154 + i * 128, FY - 120, 5, 30); }
  ctx.fillStyle = '#9aa3aa'; rr(2090, FY - 218, 90, 8, 3); ctx.fill(); ctx.fillStyle = '#7d8890'; ctx.fillRect(2160, FY - 250, 6, 34); ctx.fillRect(2130, FY - 252, 36, 5);
  // microwave
  ctx.fillStyle = lin(0, FY - 320, 0, FY - 212, ['#d8dde2', '#a8b0b8']); rr(2400, FY - 320, 120, 108, 7); ctx.fill(); ctx.fillStyle = '#16202a'; rr(2410, FY - 308, 70, 80, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(2412, FY - 306, 24, 76); ctx.fillStyle = '#3a4650'; ctx.fillRect(2488, FY - 306, 24, 80); ctx.fillStyle = '#7dff9a'; ctx.fillRect(2492, FY - 300, 16, 8); ctx.fillStyle = '#c7ced4'; for (let i = 0; i < 4; i++) ctx.fillRect(2493, FY - 282 + i * 14, 14, 8);
  // fridge
  shadowUnder(2680, 150); const fg = lin(2680, 0, 2830, 0, ['#c6ccd2', '#eef1f4', '#aab2ba']); ctx.fillStyle = fg; rr(2680, FY - 430, 150, 430, 8); ctx.fill(); ctx.strokeStyle = 'rgba(60,70,80,.55)'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(2680, FY - 270); ctx.lineTo(2830, FY - 270); ctx.stroke(); ctx.fillStyle = '#7d878f'; ctx.fillRect(2692, FY - 400, 7, 100); ctx.fillRect(2692, FY - 250, 7, 120); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(2704, FY - 420, 14, 380);
  for (const [x, y, c] of [[2740, FY - 380, '#e8503a'], [2775, FY - 350, '#3a8ae8'], [2750, FY - 320, '#f2c53a'], [2800, FY - 395, '#4ac26a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.fillRect(2745, FY - 370, 36, 28); ctx.fillStyle = '#ccc'; ctx.fillRect(2749, FY - 366, 28, 3);
  // wall shelf under clock
  ctx.fillStyle = '#7a4c24'; rr(2950, FY - 334, 170, 12, 3); ctx.fillStyle = '#5a3818'; ctx.beginPath(); ctx.moveTo(2980, FY - 322); ctx.lineTo(2980, FY - 285); ctx.lineTo(3010, FY - 322); ctx.fill(); ctx.beginPath(); ctx.moveTo(3090, FY - 322); ctx.lineTo(3090, FY - 285); ctx.lineTo(3060, FY - 322); ctx.fill();
  // island
  shadowUnder(3250, 170); ctx.fillStyle = lin(0, FY - 250, 0, FY, ['#c98a4b', '#9a6232']); ctx.fillRect(3250, FY - 248, 170, 248); ctx.fillStyle = '#e6d2a8'; rr(3240, FY - 262, 190, 18, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(3244, FY - 262, 182, 3); ctx.strokeStyle = 'rgba(60,30,10,.5)'; ctx.lineWidth = 2; ctx.strokeRect(3264, FY - 220, 142, 190);
  // dining table + chairs
  shadowUnder(3540, 270); ctx.fillStyle = '#6b4220'; ctx.fillRect(3580, FY - 190, 14, 190); ctx.fillRect(3746, FY - 190, 14, 190); ctx.fillStyle = lin(0, FY - 200, 0, FY - 184, ['#d29a5a', '#9a6232']); rr(3556, FY - 200, 248, 16, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(3560, FY - 200, 240, 2);
  for (const cx of [3500, 3830]) { ctx.fillStyle = '#7a4c24'; ctx.fillRect(cx, FY - 100, 8, 100); ctx.fillRect(cx + 44, FY - 100, 8, 100); ctx.fillStyle = '#a8703a'; rr(cx - 4, FY - 110, 60, 12, 3); ctx.fill(); ctx.fillStyle = '#7a4c24'; ctx.fillRect(cx + (cx < 3600 ? -4 : 48), FY - 210, 8, 100); ctx.fillStyle = '#a8703a'; rr(cx + (cx < 3600 ? -8 : 44), FY - 215, 16, 70, 4); ctx.fill(); }
  // stool
  shadowUnder(3950, 90); ctx.fillStyle = '#9aa3aa'; ctx.fillRect(3990 - 3, FY - 170, 6, 170); ctx.fillRect(3956, FY - 6, 78, 6); ctx.fillStyle = '#c8452f'; rr(3948, FY - 182, 98, 18, 9); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(3956, FY - 180, 80, 3);
  // trash can + flag
  shadowUnder(BIN.x0 - 6, 162); const bg = lin(BIN.x0, 0, BIN.x1, 0, ['#8d979f', '#e1e6ea', '#7b858d']); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(BIN.x0 + 8, BIN.top + 6); ctx.lineTo(BIN.x1 - 8, BIN.top + 6); ctx.lineTo(BIN.x1 - 20, FY); ctx.lineTo(BIN.x0 + 20, FY); ctx.fill(); ctx.strokeStyle = 'rgba(60,70,80,.4)'; ctx.lineWidth = 2; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(BIN.x0 + 20 + i * 24, BIN.top + 12); ctx.lineTo(BIN.x0 + 28 + i * 22, FY - 8); ctx.stroke(); }
  ctx.fillStyle = '#10161c'; ctx.beginPath(); ctx.ellipse((BIN.x0 + BIN.x1) / 2, BIN.top + 4, 70, 11, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#c4ccd2'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse((BIN.x0 + BIN.x1) / 2, BIN.top + 4, 72, 12, 0, 0, 7); ctx.stroke();
  const fx = (BIN.x0 + BIN.x1) / 2 + 36; ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, BIN.top + 6); ctx.lineTo(fx, BIN.top - 120); ctx.stroke(); ctx.fillStyle = '#2fd16a'; ctx.beginPath(); ctx.moveTo(fx, BIN.top - 118); for (let i = 0; i <= 10; i++) ctx.lineTo(fx + i * 5, BIN.top - 118 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); for (let i = 10; i >= 0; i--) ctx.lineTo(fx + i * 5, BIN.top - 84 + Math.sin(t * 6 + i * .6) * 4 + i * 1.2); ctx.fill(); etx('GOAL', fx + 26, BIN.top - 101, 12, '#fff', 'center', 900, 1);
}
function drawSens(p) {
  if (p.crumb || p.k === 'jelly') return;
  if (p.k === 'bird' || p.k === 'tl') return;
  if (p.k === 'bbq') { const h = clamp(p.heat || 0, 0, 1), x = p.x0, w = p.x1 - p.x0; ctx.save(); ctx.fillStyle = 'rgba(255,' + Math.round(110 - 70 * h) + ',30,' + (.15 + .6 * h) + ')'; ctx.fillRect(x, p.top, w, 8); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x + w / 2, p.top, 4, x + w / 2, p.top, 90); g.addColorStop(0, 'rgba(255,120,40,' + (.15 + .5 * h) + ')'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60, p.top - 100, w + 120, 130); ctx.globalCompositeOperation = 'source-over'; if (h > .05) { ctx.strokeStyle = 'rgba(255,255,255,' + (.2 + .4 * h) + ')'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 10; k++) { const yy = p.top - k * 9 - 8; const xx = x + 18 + i * (w - 36) / 3 + Math.sin(t * 6 + k * .8 + i) * 4; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); } } ctx.fillStyle = 'rgba(200,200,200,' + (.25 + .4 * h) + ')'; for (let i = 0; i < 3; i++) { const u = ((t * .5 + i / 3) % 1); ctx.beginPath(); ctx.arc(x + w * .3 + i * w * .2 + Math.sin(u * 6 + i) * 8, p.top - 20 - u * 110, 8 + u * 16, 0, 7); ctx.fill(); } ctx.restore(); return; }
  const pv = p.pv || (p.k === 'frame' ? 90 : 70);
  const w = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2, ang = p.tipped ? Math.min(1.4, p.a + (t - (p.tipT || (p.tipT = t))) * 2.4) : p.a;
  ctx.save(); ctx.translate(cx, p.top + pv); ctx.rotate(p.tipped ? ang : p.a * 1.4 + p.kick * Math.sin(t * 30) * .05 * p.kick);
  if (p.k === 'seesaw') { const hw = w / 2 + 70; ctx.fillStyle = lin(0, -14, 0, 0, ['#d29a5a', '#8a5424']); rr(-hw, -14, hw * 2, 14, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-hw + 3, -14, hw * 2 - 6, 2); ctx.fillStyle = '#d9402f'; ctx.fillRect(hw - 30, -28, 8, 14); ctx.fillRect(-hw + 22, -28, 8, 14); ctx.fillStyle = '#c0c0c0'; ctx.fillRect(hw - 32, -34, 12, 6); ctx.fillRect(-hw + 20, -34, 12, 6); }
  else if (p.k === 'frame') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2 + 4, -90 + 4, w, 90); ctx.fillStyle = lin(0, -90, 0, 0, ['#d6a85a', '#a8742c']); ctx.fillRect(-w / 2, -90, w, 90); ctx.fillStyle = '#f7f1e3'; ctx.fillRect(-w / 2 + 8, -82, w - 16, 74); const ph = lin(0, -78, 0, -12, ['#7fc4f2', '#bfe6a8']); ctx.fillStyle = ph; ctx.fillRect(-w / 2 + 12, -78, w - 24, 66); ctx.fillStyle = '#3f8a4a'; ctx.beginPath(); ctx.moveTo(-w / 2 + 12, -12); ctx.lineTo(-10, -52); ctx.lineTo(10, -30); ctx.lineTo(w / 2 - 12, -58); ctx.lineTo(w / 2 - 12, -12); ctx.fill(); ctx.fillStyle = '#ffe45c'; ctx.beginPath(); ctx.arc(-w / 2 + 28, -62, 7, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 12, -78); ctx.lineTo(0, -78); ctx.lineTo(-w / 2 + 12, -40); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(3, -28 + 4, 34, 36, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#d34a3a'; ctx.beginPath(); ctx.arc(-18, -72, 11, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(18, -72, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = lin(-34, -70, 34, 0, ['#f2dede', '#d34a3a', '#a8321f']); ctx.beginPath(); ctx.arc(0, -34, 34, 0, 7); ctx.fill(); ctx.fillStyle = '#fbf7ee'; ctx.beginPath(); ctx.arc(0, -34, 27, 0, 7); ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * .5236; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 22, -34 + Math.sin(a) * 22); ctx.lineTo(Math.cos(a) * 26, -34 + Math.sin(a) * 26); ctx.stroke(); } ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(Math.cos(t * 3) * 13, -34 + Math.sin(t * 3) * 13); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -52); ctx.stroke(); ctx.fillStyle = '#555'; ctx.fillRect(-26, -2, 8, 8); ctx.fillRect(18, -2, 8, 8); }
  ctx.restore();
}
function drawFlagFor(p) { if (!p.cp) return; const reached = plats.indexOf(p) <= cpIdx, x = p.x0 + 12; ctx.strokeStyle = '#ddd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, p.top); ctx.lineTo(x, p.top - 46); ctx.stroke(); ctx.fillStyle = reached ? '#37d46c' : '#8a95a2'; ctx.beginPath(); ctx.moveTo(x, p.top - 46); ctx.lineTo(x + 26 + Math.sin(t * 5) * 2, p.top - 38); ctx.lineTo(x, p.top - 28); ctx.fill(); }
function drawCoin(c) { if (c.got) return; const sx = Math.abs(Math.cos(t * 3 + c.p)), y = c.y + Math.sin(t * 2 + c.p) * 4; ctx.save(); ctx.translate(c.x, y); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26); g.addColorStop(0, 'rgba(255,220,90,.5)'); g.addColorStop(1, 'rgba(255,220,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.restore(); ctx.scale(Math.max(.15, sx), 1); const cg = lin(-14, -14, 14, 14, ['#fff3a0', '#f6c21a', '#b8860b']); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.strokeStyle = '#a8740a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = 'rgba(160,110,10,.7)'; ctx.font = '900 15px ' + UIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 1); ctx.restore(); }
function drawBGBlue() { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12307c'); g.addColorStop(.55, '#1b6fc0'); g.addColorStop(1, '#27c3e6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(W * .4, H * .42); ctx.rotate(rays); for (let i = 0; i < 24; i++) { ctx.rotate(TAU / 24); ctx.fillStyle = 'rgba(255,255,255,.055)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -60); ctx.lineTo(1400, 60); ctx.fill(); } ctx.restore(); const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 640); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,20,60,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); for (const b of bok) { const x = (b.x + Math.sin(t * .3 + b.ph) * 20), y = (b.y - t * b.v + 2000) % (H + 60) - 30; ctx.fillStyle = 'rgba(255,255,255,' + (.1 + .06 * Math.sin(t + b.ph)) + ')'; ctx.beginPath(); ctx.arc(x, y, b.r, 0, 7); ctx.fill(); } }
let hoverPt = null;
const LEVELS = [{ build: buildHouse, bin: BIN1, bg: drawRoomBG, decor: drawFurniture, name: 'THE HOUSE' }, { build: buildYard, bin: BIN2, bg: drawYardBG, decor: yardDecor, name: 'THE BACKYARD' }, { build: buildRoad, bin: BIN3, bg: drawRoadBG, decor: roadDecor, haz: roadHaz, name: 'THE ROAD' }, { build: buildBeach, bin: BIN4, bg: drawBeachBG, decor: beachDecor, haz: beachHaz, name: 'THE BEACH' }];
function drawWorld() {
  ctx.save(); ctx.translate(-Math.round(camX), -Math.round(camY)); LEVELS[lvl].bg(); LEVELS[lvl].decor();
  for (const p of plats) { drawFlagFor(p); if (p.sens) drawSens(p); }
  for (const c of coins) drawCoin(c);
  if (B) {
    if (B.mode === 'stand') { ctx.fillStyle = 'rgba(30,15,0,.3)'; ctx.beginPath(); ctx.ellipse(B.x, B.pl.top + 1, 13, 3, 0, 0, 7); ctx.fill(); }
    let cx = B.x, cy = B.y, th = B.th + (B.mode === 'stand' ? B.wob : 0);
    if (B.mode === 'stand') { const g = skinGeoNow(); cx = B.x + Math.sin(th) * g.hh; cy = B.pl.top - Math.cos(th) * g.hh; if (B.pl.sens) { const p = B.pl; ctx.save(); const pv2 = p.pv || 70; ctx.translate((p.x0 + p.x1) / 2, p.top + pv2); ctx.rotate(p.a * 1.4); ctx.translate(-(p.x0 + p.x1) / 2, -(p.top + pv2)); } }
    drawBottle(sk(), cx, cy, th, SC, B.mode === 'stand' ? B.sq : 0, B.sa, t);
    if (B.mode === 'stand' && B.pl.sens) ctx.restore();
    if (state === 'play' && B.mode === 'stand' && B.pl.sens && !B.dead && (B.pl.t > 0 || !B.pl.cyc)) { const p = B.pl, safe = p.sens.safe + SV.up.steady * .5, u = clamp(p.t / safe, 0, 1); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(B.x, B.y - 6, 36, -Math.PI / 2, Math.PI * 1.5); ctx.stroke(); ctx.strokeStyle = u < .5 ? '#6df08a' : u < .8 ? '#ffe45c' : '#ff5a4a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(B.x, B.y - 6, 36, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - u)); ctx.stroke(); if (u > .55) etx('HOP!', B.x, B.y - 82, 18, '#ff5a4a', 'center', 900, 1); }
  }
  for (const p of parts) { ctx.fillStyle = p.c + (1 - p.a / p.life) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  for (const f of floats) { ctx.globalAlpha = clamp(Math.min(1, (f.long ? 2.4 : 1.3) - f.a), 0, 1); etx(f.s, f.x, f.y - f.a * 36, f.long ? 17 : 22, f.c, 'center', 900, 1, 'rgba(0,40,120,.5)'); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawHUD() {
  for (let i = 0; i < maxLives; i++) { const x = 28 + i * 34; ctx.fillStyle = i < lives ? '#ff4d6d' : 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.moveTo(x, 34); ctx.bezierCurveTo(x - 16, 18, x - 12, 6, x, 16); ctx.bezierCurveTo(x + 12, 6, x + 16, 18, x, 34); ctx.fill(); if (i < lives) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(x - 6, 17, 3, 0, 7); ctx.fill(); } }
  ctx.fillStyle = 'rgba(0,20,60,.5)'; rr(W - 130, 12, 118, 34, 17); ctx.fill(); ctx.fillStyle = '#f6c21a'; ctx.beginPath(); ctx.arc(W - 108, 29, 11, 0, 7); ctx.fill(); etx(String(SV.coins), W - 88, 30, 20, '#fff', 'left', 900);
  const prog = clamp((B.x - 100) / (BIN.x0 - 100), 0, 1); ctx.fillStyle = 'rgba(0,20,60,.45)'; rr(W / 2 - 130, 16, 260, 12, 6); ctx.fill(); ctx.fillStyle = '#6df08a'; rr(W / 2 - 130, 16, 260 * prog, 12, 6); ctx.fill(); etx('🗑️', W / 2 + 142, 22, 16); etx('LEVEL ' + (lvl + 1) + ' · ' + LEVELS[lvl].name, W / 2, 44, 11, '#fff', 'center', 800, 2);
  const jt = jumpsTotal(); for (let i = 0; i < jt; i++) { const used = B.mode === 'air' ? i >= B.jl + 1 : false; ctx.fillStyle = used ? 'rgba(0,0,0,.35)' : '#fff'; ctx.beginPath(); ctx.arc(32 + i * 20, 58, 6, 0, 7); ctx.fill(); } etx('JUMPS', 32 + jt * 20 + 8, 58, 10, '#cfe9ff', 'left', 800, 1);
  if (state === 'play' && B.mode === 'stand' && !B.dead) { const bw = 280, bx = W / 2 - bw / 2, by = H - 40; ctx.fillStyle = 'rgba(0,30,90,.5)'; rr(bx, by, bw, 16, 8); ctx.fill(); const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#6df08a'); g.addColorStop(.6, '#ffe45c'); g.addColorStop(1, '#ff6a4a'); if (charge > .01) { ctx.save(); rr(bx, by, bw, 16, 8); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(bx, by, bw * charge, 16); ctx.restore(); } ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; rr(bx, by, bw, 16, 8); ctx.stroke(); if (!charging && cpIdx === 0 && B.pl === plats[0]) etx('HOLD to charge · RELEASE to hop · TAP again in the air to jump more!', W / 2, by - 20, 16, '#fff', 'center', 800, .3); }
}
function draw() {
  btns = []; const sh = shake ? [rnd(-shake, shake) * .4, rnd(-shake, shake) * .4] : [0, 0]; ctx.save(); ctx.translate(sh[0], sh[1]);
  if (state === 'play' || state === 'over' || state === 'win') { drawWorld(); drawHUD(); }
  else drawBGBlue();
  if (state === 'title') {
    ctx.fillStyle = 'rgba(0,20,70,.18)'; ctx.fillRect(0, 0, W, H); drawBottle(sk(), 220, 330, Math.sin(t * 1.3) * .12, 1.2, Math.sin(t * 2) * .05, Math.sin(t * 2) * .05, t); ctx.fillStyle = '#a8672f'; rr(70, 395, 300, 22, 5); ctx.fill(); ctx.fillStyle = '#6b4220'; ctx.fillRect(100, 417, 22, 110); ctx.fillRect(318, 417, 22, 110);
    fatText('BOTTLE', W * .68, 130, 104, '#5ec4ff', '#1d7de0', -.04); fatText('HOP', W * .68, 242, 112, '#ffcf3a', '#ff8a1a', .03);
    button(W * .68 - 120, 320, 240, 62, 'PLAY', () => state = 'levels', { size: 30 }); button(W * .68 - 120, 396, 240, 50, '🛒 SHOP', () => state = 'shop', { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 22 });
    etx('Your coins: ' + SV.coins, W * .68, 472, 16, '#fff', 'center', 800, 1);
    button(18, 18, 100, 38, SV.test ? '🔓 TEST' : '🔑 CODE', () => { const c = (window.prompt(SV.test ? 'Test mode is ON. Enter the code again to turn it off.' : 'Enter code:') || '').trim().toUpperCase(); if (c === 'TESTMODE') { SV.test = !SV.test; saveSV(); SFX.buy(); } else if (c) SFX.nope(); }, { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 14 });
    if (SV.test) etx('TEST MODE: all levels open', W * .68, 500, 13, '#9bffb0', 'center', 800, 1);
  }
  if (state === 'levels') {
    etx('CHOOSE A LEVEL', W / 2, 54, 36, '#fff', 'center', 900, 3, 'rgba(0,60,160,.7)', FAT); button(20, 18, 100, 38, '‹ BACK', () => state = 'title', { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 16 });
    LV.forEach((L, i) => { const x = 38 + i * 150, y = 130, open = !L.soon && (i === 0 || SV.test || SV.done.includes(i - 1)); panel(x, y, 140, 270, 20); ctx.save(); ctx.globalAlpha = open ? 1 : .45; etx(String(i + 1), x + 70, y + 52, 62, '#ffe45c', 'center', 900, 0, 'rgba(255,200,60,.5)', FAT); etx(L.name.toUpperCase(), x + 70, y + 110, 12, '#fff', 'center', 900, 1); ctx.restore();
      if (open) { etx(SV.done.includes(i) ? '★ COMPLETED' : 'NOT YET', x + 70, y + 140, 12, SV.done.includes(i) ? '#9bffb0' : '#cfe9ff', 'center', 800, 1); button(x + 15, y + 200, 110, 46, 'PLAY', () => { lvl = i; state = 'play'; newLevel(); }, { size: 22 }); }
      else { etx('🔒', x + 70, y + 170, 38); etx(L.soon ? 'COMING SOON' : 'FINISH LEVEL ' + i, x + 70, y + 225, 12, '#cfe9ff', 'center', 800, 1); } });
    etx('Beat a level to unlock the next one!', W / 2, 450, 16, '#cfe9ff', 'center', 700, .5);
  }
  if (state === 'shop') drawShop();
  if (state === 'win') drawCelebration();
  if (state === 'over' || state === 'win') drawResult();
  button(W - 50, H - 48, 38, 36, muted() ? '🔇' : '🔊', toggleMute, { c1: '#7fd0ff', c2: '#2f8fe8', size: 18 });
  ctx.restore();
}
function drawShop() {
  etx('SHOP', W / 2, 44, 36, '#fff', 'center', 900, 3, 'rgba(0,60,160,.7)', FAT); button(20, 18, 100, 38, '‹ BACK', () => state = 'title', { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 16 });
  ctx.fillStyle = 'rgba(0,20,60,.5)'; rr(W - 150, 16, 130, 34, 17); ctx.fill(); ctx.fillStyle = '#f6c21a'; ctx.beginPath(); ctx.arc(W - 128, 33, 11, 0, 7); ctx.fill(); etx(String(SV.coins), W - 108, 34, 20, '#fff', 'left', 900);
  panel(30, 80, 430, 430, 20); etx('UPGRADES', 50, 104, 15, '#ffe08a', 'left', 900, 3);
  Object.keys(UP).forEach((k, i) => { const u = UP[k], lv = SV.up[k], max = u.cost.length, y = 124 + i * 94, cst = u.cost[lv], can = cst !== undefined && SV.coins >= cst; ctx.fillStyle = 'rgba(255,255,255,.07)'; rr(46, y, 398, 84, 14); ctx.fill(); etx(u.icon, 72, y + 42, 32); etx(u.n, 108, y + 26, 17, '#fff', 'left', 800); etx(u.d, 108, y + 48, 12, '#b9d4f2', 'left', 600); for (let j = 0; j < max; j++) { ctx.fillStyle = j < lv ? '#6df08a' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(114 + j * 18, y + 68, 5, 0, 7); ctx.fill(); }
    if (cst === undefined) etx('MAX', 384, y + 42, 18, '#6df08a', 'center', 900); else button(334, y + 22, 100, 40, '🪙 ' + cst, () => { if (SV.coins >= cst) { SV.coins -= cst; SV.up[k]++; saveSV(); SFX.buy(); } else SFX.nope(); }, { off: !can, size: 18 }); });
  panel(480, 80, 450, 430, 20); etx('BOTTLES', 500, 104, 15, '#ffe08a', 'left', 900, 3);
  SKINS.forEach((s, i) => { const y = 120 + i * 63, own = SV.own.includes(i), sel = SV.skin === i; ctx.fillStyle = sel ? 'rgba(109,240,138,.18)' : 'rgba(255,255,255,.07)'; rr(494, y, 422, 57, 12); ctx.fill(); if (sel) { ctx.strokeStyle = '#6df08a'; ctx.lineWidth = 2; rr(494, y, 422, 57, 12); ctx.stroke(); }
    ctx.save(); ctx.beginPath(); ctx.rect(496, y + 1, 56, 55); ctx.clip(); drawBottle(Object.assign({}, s, { glow: null }), 522, y + 28, .5, .2, 0, 0, t); ctx.restore(); etx(s.n, 566, y + 20, 16, '#fff', 'left', 800); etx(s.jumps + ' jumps in a row (' + (s.jumps - 1) + ' in the air)', 566, y + 40, 12, '#b9d4f2', 'left', 600);
    if (own) button(804, y + 10, 100, 38, sel ? '✓ USING' : 'USE', () => { SV.skin = i; saveSV(); }, { off: sel, c1: '#6df08a', c2: '#2cb85a', tc: '#063a18', size: 15 }); else button(804, y + 10, 100, 38, '🪙 ' + s.price, () => { if (SV.coins >= s.price) { SV.coins -= s.price; SV.own.push(i); SV.skin = i; saveSV(); SFX.buy(); } else SFX.nope(); }, { off: SV.coins < s.price, size: 16 }); });
}
function drawCelebration() {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const p of sparks) { const u = p.age / p.life, a = Math.pow(1 - u, 1.4), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9); g.addColorStop(0, 'hsla(' + p.hue + ',100%,70%,' + a + ')'); g.addColorStop(1, 'hsla(' + p.hue + ',100%,60%,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill(); } ctx.restore();
  for (const c of conf) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(1, Math.cos(t * 6 + c.ph)); ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore(); }
  if (winT < 3.1) { const k = clamp((winT - .15) * 3.2, 0, 1), e = 1 - Math.pow(1 - k, 3), out = clamp((3.1 - winT) * 2.5, 0, 1); ctx.save(); ctx.globalAlpha = Math.min(1, e * 1.2) * out; ctx.translate(W / 2, H / 2 - 20); const sc = (.4 + .6 * e) * (1 + .03 * Math.sin(t * 8)); ctx.scale(sc, sc); ctx.rotate(Math.sin(t * 5) * .02); fatText('CONGRATULATIONS!', 0, -14, 76, '#ffe45c', '#ff9a1f'); etx('You got the bottle in the trash can! 🎉', 0, 52, 24, '#fff', 'center', 900, 1, 'rgba(255,200,60,.7)'); ctx.restore(); }
}
function drawResult() {
  const k = clamp(((state === 'win' ? winT : deadT) - (state === 'win' ? 3.0 : 0.1)) * 3, 0, 1); if (k <= 0) return; ctx.fillStyle = 'rgba(0,20,70,' + (state === 'win' ? .35 : .55) * k + ')'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); const sc = .85 + .15 * k; ctx.scale(sc, sc); ctx.globalAlpha = k; ctx.translate(-W / 2, -H / 2); panel(W / 2 - 220, H / 2 - 170, 440, 340, 26);
  if (state === 'win') { fatText('LEVEL COMPLETE!', W / 2, H / 2 - 120, 40, '#ffe45c', '#ff9a1f'); for (let i = 0; i < 3; i++) { const on = i === 0 || (i === 1 && lives >= maxLives - 1) || (i === 2 && !lostLife); etx('★', W / 2 - 64 + i * 64, H / 2 - 54, 56, on ? '#ffd34d' : 'rgba(255,255,255,.2)', 'center', 900, 0, on ? 'rgba(255,200,60,.8)' : null); } etx('Coins this run: +' + gained, W / 2, H / 2 + 12, 20, '#fff', 'center', 800); const nx = lvl + 1, has = nx < LEVELS.length; etx(has ? 'Next: ' + LV[nx].name : 'More levels coming soon!', W / 2, H / 2 + 42, 15, '#cfe9ff', 'center', 700);
    button(W / 2 - 190, H / 2 + 80, 120, 50, 'REPLAY', () => { state = 'play'; newLevel(); }, { size: 17 }); button(W / 2 - 60, H / 2 + 80, 120, 50, '🛒 SHOP', () => state = 'shop', { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 17 }); if (has) button(W / 2 + 70, H / 2 + 80, 120, 50, 'NEXT ▶', () => { lvl = nx; state = 'play'; newLevel(); }, { c1: '#6df08a', c2: '#2cb85a', tc: '#063a18', size: 17 }); else button(W / 2 + 70, H / 2 + 80, 120, 50, 'LEVELS', () => state = 'levels', { c1: '#6df08a', c2: '#2cb85a', tc: '#063a18', size: 17 }); }
  else { fatText('OUT OF CHANCES', W / 2, H / 2 - 110, 38, '#ff7a5c', '#ff3d4a'); etx('Coins you got: ' + gained, W / 2, H / 2 - 40, 20, '#fff', 'center', 800); etx('Spend them in the shop on upgrades!', W / 2, H / 2 - 12, 15, '#cfe9ff', 'center', 700); button(W / 2 - 190, H / 2 + 50, 120, 52, 'TRY AGAIN', () => { state = 'play'; newLevel(); }, { size: 15 }); button(W / 2 - 60, H / 2 + 50, 120, 52, '🛒 SHOP', () => state = 'shop', { c1: '#7fd0ff', c2: '#2f8fe8', tc: '#06264f', size: 17 }); button(W / 2 + 70, H / 2 + 50, 120, 52, 'LEVELS', () => state = 'levels', { c1: '#6df08a', c2: '#2cb85a', tc: '#063a18', size: 17 }); }
  ctx.restore();
}
bok = [...Array(26)].map(() => ({ x: rnd(0, W), y: rnd(0, H + 60), r: rnd(3, 14), v: rnd(4, 14), ph: rnd(0, 6) }));
// input
cv.addEventListener('pointerdown', e => { const [x, y] = cvPos(e); hoverPt = [x, y]; for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { audio(); b.fn(); SFX.click(); e.preventDefault(); return; } } if (state === 'play') { e.preventDefault(); pressDown(); } });
cv.addEventListener('pointermove', e => hoverPt = cvPos(e));
addEventListener('pointerup', release); addEventListener('pointercancel', release);
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (state === 'title') state = 'levels'; else if (state === 'play') pressDown(); } if (e.code === 'KeyM') toggleMute(); if (e.code === 'Escape' && state === 'play') { state = 'levels'; stopAir(); stopCharge(); } });
addEventListener('keyup', e => { if (e.code === 'Space') release(); });
let last = performance.now(); newLevel();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; frameMs += (dt * 1000 - frameMs) * .03; if (frameMs > 30 && resCap > 1) { resCap = Math.max(1, resCap - .25); frameMs = 20; }
  const want = Math.round(clamp((cv.clientWidth || W) * (devicePixelRatio || 1) / W, 1, resCap) * 4) / 4; if (want !== resK) { resK = want; cv.width = Math.round(W * resK); cv.height = Math.round(H * resK); }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); ctx.imageSmoothingQuality = 'high';
  try { update(dt); draw(); ambientUpdate(dt); musicUpdate(); } catch (e) { console.error(e); } if (q.get('win')) { state = 'play'; newLevel(); spawn(plats.length - 1); B.x = (BIN.x0 + BIN.x1) / 2; B.mode = 'rest'; B.dead = true; B.y = BIN.top + 40; camX = B.x - W * .32; win(); for (let i = 0; i < +q.get('win') * 60; i++) update(1 / 60); }
requestAnimationFrame(frame);
}
const q = new URLSearchParams(location.search); if (q.get('skin')) { SV.skin = +q.get('skin'); if (!SV.own.includes(SV.skin)) SV.own.push(SV.skin); } if (q.get('state')) state = q.get('state'); if (q.get('lvl')) lvl = +q.get('lvl'); if (q.get('play')) { state = 'play'; newLevel(); if (q.get('at')) { spawn(+q.get('at')); } if (q.get('air')) { B.mode = 'air'; B.y -= 150; B.th = +q.get('air'); B.w = 0; B.vx = B.vy = 0; B.sa = .25; } }
if (q.get('win')) { state = 'play'; newLevel(); spawn(14); B.x = (BIN.x0 + BIN.x1) / 2; B.mode = 'rest'; B.dead = true; B.y = BIN.top + 40; camX = B.x - W * .32; win(); }
requestAnimationFrame(frame);
