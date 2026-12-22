// Ayaan's Crazy Battle! - a funny shoot-'em-up. Move: arrows/WASD, Jump: Space/Up, Shoot: X or mouse click.
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 960, H = 540, GY = 450;
const FONT = '"Comic Sans MS","Chalkboard SE","Marker Felt",cursive,sans-serif';
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- input ----------
const keys = {};
const mouse = { x: W / 2, y: 200, down: false, last: -99 };
function setKey(e, v) {
  keys[e.code] = v; keys[e.key] = v;
  if (e.key && e.key.length === 1) { keys['Key' + e.key.toUpperCase()] = v; if (e.key === ' ') keys.Space = v; }
}
addEventListener('keydown', e => {
  setKey(e, true);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  onPress(e.code);
});
addEventListener('keyup', e => setKey(e, false));
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function mpos(e) {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width; mouse.y = (e.clientY - r.top) * H / r.height; mouse.last = t;
}
cv.addEventListener('mousemove', mpos);
cv.addEventListener('mousedown', e => { mpos(e); mouse.down = true; onPress('Click'); });
addEventListener('mouseup', () => mouse.down = false);
function onPress(code) {
  const m = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (m) { const n = m[1] === '0' ? 10 : +m[1]; if (n <= LV.length) startAt(n - 1); return; }
  if (state !== 'play' && (code === 'Enter' || code === 'Click' || code === 'Space')) startGame();
}

// ---------- sound (made with the browser, no files) ----------
let ac;
function snd(type, f1, f2, dur, vol = .12) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f1, n); o.frequency.exponentialRampToValueAtTime(f2, n + dur);
    g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + dur);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(n + dur);
  } catch (e) {}
}
const sfx = {
  pew: () => snd('square', 900, 200, .1, .05),
  jump: () => snd('sine', 250, 650, .15, .1),
  boing: () => { snd('sine', 200, 900, .25, .15); },
  ouch: () => snd('square', 500, 80, .4, .12),
  fall: () => snd('sine', 900, 50, 1.4, .15),
  win: () => { snd('square', 400, 800, .2); setTimeout(() => snd('square', 600, 1200, .3), 180); setTimeout(() => snd('square', 800, 1600, .4), 380); },
};

// ---------- levels: new world + new weapon each time ----------
const LV = [
  { name: 'Candy Land', sky: ['#ff8fd0', '#ffe3f4'], g1: '#ff6fb5', g2: '#ffd0ea', deco: 'candy',
    w: { name: 'Marshmallow Blaster', e: '🍡', rate: .2, speed: 650, size: 30, dmg: 1, grav: 0, count: 1, spread: .05 },
    en: ['🍩', '🧁', '🍪'], fl: ['🍬', '🍭'], boss: '🍰', bossName: 'Mega Cake',
    quips: ['Sweet shot!', 'Marshmallows for everyone!', 'Donut mess with me!', 'I am so sweet!'] },
  { name: 'Outer Space', sky: ['#05051f', '#3b1c72'], g1: '#6d7090', g2: '#9a9db8', deco: 'space',
    w: { name: 'Laser Pickle', e: '🥒', rate: .13, speed: 900, size: 30, dmg: 1, grav: 0, count: 1, spread: .04 },
    en: ['👽', '🤖'], fl: ['🛸'], boss: '👾', bossName: 'Space Blob',
    quips: ['Pickle power!', 'Take that, aliens!', 'No gravity, no problem!', 'Pew pew pickle!'] },
  { name: 'Jungle', sky: ['#58b368', '#d8f3c0'], g1: '#3f8f3f', g2: '#7bd36b', deco: 'jungle',
    w: { name: 'Coconut Cannon', e: '🥥', rate: .5, speed: 560, size: 44, dmg: 4, grav: 500, count: 1, spread: .02 },
    en: ['🐒', '🐍'], fl: ['🦜', '🦇'], boss: '🦍', bossName: 'King Kong Jr.',
    quips: ['Coconut bonk!', 'Ooh ooh ahh ahh!', 'Monkey business!', 'Bananas!'] },
  { name: 'Deep Ocean', sky: ['#0a5fa8', '#7fd8f0'], g1: '#e6c88a', g2: '#f4e2b4', deco: 'ocean',
    w: { name: 'Super Squirter', e: '💧', rate: .06, speed: 750, size: 20, dmg: .5, grav: 0, count: 1, spread: .1 },
    en: ['🦀', '🐡'], fl: ['🐟', '🦑'], boss: '🦈', bossName: 'Big Shark',
    quips: ['Splish splash!', 'I am all wet!', 'Blub blub!', 'Fish sticks!'] },
  { name: 'Pizza City', sky: ['#ff7b54', '#ffd8a8'], g1: '#555a6e', g2: '#7a8099', deco: 'city',
    w: { name: 'Pizza Frisbee', e: '🍕', rate: .35, speed: 680, size: 36, dmg: 2, grav: 0, count: 3, spread: .22 },
    en: ['🤖', '🚗'], fl: ['🚁', '🛩️'], boss: '🦖', bossName: 'Pizza-Eating T-Rex',
    quips: ['Pizza time!', 'Extra cheese!', 'Delivery for you!', 'Slice slice baby!'] },
  { name: 'Frozen Ice Land', sky: ['#9ad7ff', '#eaf8ff'], g1: '#dff4ff', g2: '#ffffff', deco: 'ice',
    w: { name: 'Snowflake Spray', e: '❄️', rate: .2, speed: 760, size: 28, dmg: 1, grav: 0, count: 2, spread: .14 },
    en: ['🐧', '🦭'], fl: ['🦅', '🦉'], boss: '🦣', bossName: 'Woolly Mammoth',
    quips: ['Chill out!', 'Let it go!', 'Brrr-illiant!', 'Ice to meet you!'] },
  { name: 'Volcano Island', sky: ['#3a0d0d', '#ff6a2b'], g1: '#4a2a22', g2: '#ff5a1f', deco: 'lava',
    w: { name: 'Hot Sauce Hose', e: '🌶️', rate: .09, speed: 820, size: 26, dmg: .7, grav: 0, count: 1, spread: .09 },
    en: ['🔥', '👹'], fl: ['🦇', '☄️'], boss: '🐉', bossName: 'Fire Dragon',
    quips: ['Spicy!', 'Too hot to handle!', 'Hot hot hot!', 'Pass the milk!'] },
  { name: 'Haunted Night', sky: ['#0d0630', '#4b2a7a'], g1: '#2e2a3d', g2: '#4d4668', deco: 'spooky',
    w: { name: 'Ghost-Busting Banana', e: '🍌', rate: .22, speed: 720, size: 34, dmg: 1.5, grav: 0, count: 1, spread: .04 },
    en: ['👻', '🧟'], fl: ['🦇', '🎃'], boss: '🧛', bossName: 'Count Sillycula',
    quips: ['Boo-nanas!', 'I ain\'t afraid of no ghost!', 'Peel out!', 'Spooky, but funny!'] },
  { name: 'Dino Land', sky: ['#f7b267', '#ffe9b8'], g1: '#a67c52', g2: '#c9a06f', deco: 'dino',
    w: { name: 'Bone Boomerang', e: '🦴', rate: .3, speed: 620, size: 36, dmg: 2.5, grav: 250, count: 1, spread: .03 },
    en: ['🦎', '🐊'], fl: ['🦅', '🦇'], boss: '🦕', bossName: 'Big Bronto',
    quips: ['Roar!', 'Dino-mite!', 'Bone appetit!', 'Rawr means hi!'] },
  { name: 'Rainbow Toy Land', sky: ['#7ee8fa', '#eec0c6'], g1: '#ff8fab', g2: '#ffc2d1', deco: 'toys',
    w: { name: 'Rainbow Cannon', e: '🌈', rate: .15, speed: 900, size: 34, dmg: 1, grav: 0, count: 3, spread: .15 },
    en: ['🧸', '🤡'], fl: ['🪁', '🎈'], boss: '🤖', bossName: 'Mega Robo-Toy',
    quips: ['Taste the rainbow!', 'Playtime is over!', 'Toy story, Ayaan story!', 'Final level, let\'s go!'] },
];
const POPS = ['SPLAT!', 'BOING!', 'POOF!', 'BONK!', 'WHOOPS!', 'KABLOOEY!', 'YEET!'];

// ---------- state ----------
let state = 'title', lvl = 0, lives = 3, kills = 0, need = 10, bossOn = false, winT = 0, spawnT = 0;
let t = 0, shake = 0, banner = { title: '', sub: '', t: 0 }, bg = {};
let hero, enemies = [], bullets = [], ebullets = [], parts = [], texts = [];

function newHero() {
  hero = { x: W / 2, y: GY, vx: 0, vy: 0, kb: 0, face: 1, aim: 0, hp: 3, inv: 0, dead: false, dt: 0, rot: 0, cd: 0, say: '', sayT: 0, walk: 0 };
}
function startAt(i) { lives = 3; newHero(); startLevel(i); state = 'play'; }
function startGame() { startAt(0); }
function startLevel(i) {
  lvl = i; lives = 3; kills = 0; need = Math.min(18, 8 + i * 2); bossOn = false; winT = 0; spawnT = 2.5;
  enemies = []; bullets = []; ebullets = []; genBG();
  const h = hero; h.hp = 3; h.x = W / 2; h.y = GY; h.vy = 0; h.inv = 2;
  const L = LV[i]; showBanner('LEVEL ' + (i + 1) + ': ' + L.name, 'New weapon: ' + L.w.e + ' ' + L.w.name + '!', 3.2);
  say('Let\'s go!', 1.5);
}
function showBanner(title, sub, dur) { banner = { title, sub, t: dur, dur }; }
function say(s, d = 1.6) { hero.say = s; hero.sayT = d; }

// ---------- game logic ----------
function shoot() {
  const w = LV[lvl].w, h = hero; h.cd = w.rate; sfx.pew();
  const ox = h.x + Math.cos(h.aim) * 32, oy = h.y - 45 + Math.sin(h.aim) * 32;
  for (let i = 0; i < w.count; i++) {
    const a = h.aim + (w.count > 1 ? (i - (w.count - 1) / 2) * w.spread : (Math.random() - .5) * w.spread);
    bullets.push({ x: ox, y: oy, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, r: 0, w });
  }
  if (Math.random() < .05) say(pick(LV[lvl].quips));
}
function spawn() {
  const L = LV[lvl], fly = Math.random() < .3, side = Math.random() < .5 ? -1 : 1;
  enemies.push({
    x: side < 0 ? -50 : W + 50, y: fly ? rnd(110, 300) : GY, base: 0, vx: -side * (rnd(60, 120) + lvl * 12), vy: 0,
    hp: fly ? 2 : 3, emoji: pick(fly ? L.fl : L.en), size: fly ? 58 : 66, fly, ph: Math.random() * 6, rot: 0, pop: 0,
  });
  enemies[enemies.length - 1].base = enemies[enemies.length - 1].y;
}
function spawnBoss() {
  const L = LV[lvl]; bossOn = true;
  enemies.push({ x: W / 2, y: 230, vx: 0, vy: 0, hp: 30 + lvl * 6, max: 30 + lvl * 6, emoji: L.boss, size: 170, boss: true, ph: 0, rot: 0, pop: 0, shootT: 2 });
  showBanner('BOSS FIGHT!', L.bossName + ' is here!', 2.6); sfx.boing(); say('Uh oh...', 2);
}
function burst(x, y, n, cols, emoji) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, s = rnd(80, 420);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, life: rnd(.4, 1), max: 1, size: rnd(4, 10), c: pick(cols), e: emoji, rot: 0, g: 900 });
  }
}
function confetti(n) {
  for (let i = 0; i < n; i++)
    parts.push({ x: rnd(0, W), y: -20, vx: rnd(-60, 60), vy: rnd(50, 200), life: rnd(2, 4), max: 1, size: rnd(5, 10), c: pick(['#ff4d6d', '#ffd93d', '#6bcb77', '#4d96ff', '#ff9f1c', '#c77dff']), rot: 0, g: 60 });
}
function floatText(x, y, s, c = '#fff') { texts.push({ x, y, s, c, t: 0 }); }

function hurt(fromX) {
  const h = hero;
  if (h.inv > 0 || h.dead || winT > 0) return;
  h.hp--; h.inv = 1.3; h.kb = (h.x < fromX ? -1 : 1) * 500; h.vy = -420; shake = 12; sfx.ouch();
  burst(h.x, h.y - 50, 10, ['#ff4d4d', '#ffd93d']);
  if (h.hp <= 0) die(); else say(pick(['Ouch!', 'My toes!', 'Hey, rude!', 'That tickles!']), 1);
}
function die() {
  const h = hero; h.dead = true; h.dt = 0; lives--; h.vy = -1100; h.vx = (h.x < W / 2 ? 1 : -1) * 420; h.kb = 0;
  shake = 20; sfx.fall(); say(pick(['NOOOOOOO!', 'I\'M DEAAAAD!', 'TELL MY MOM I LOVE HERRR!', 'AAAAAAAAH!']), 3);
}
function respawn() {
  newHero(); hero.inv = 2.5; enemies = enemies.filter(e => e.boss); ebullets = []; say('I\'m back!', 1.5);
}
function killEnemy(e, count = true) {
  e.dying = true; e.vy = -500; e.vx = rnd(-200, 200); sfx.boing();
  burst(e.x, e.y - e.size / 2, 12, ['#fff', '#ffd93d', '#ff9f1c', '#ff4d6d']);
  if (!count) return;
  floatText(e.x, e.y - e.size, pick(POPS), pick(['#ffd93d', '#ff4d6d', '#fff']));
  if (e.boss) {
    winT = 3.2; shake = 25; sfx.win(); confetti(150); ebullets = [];
    burst(e.x, e.y - 80, 60, ['#fff', '#ffd93d', '#ff9f1c', '#ff4d6d'], pick(['⭐', '💥', '✨']));
    enemies.forEach(o => { if (!o.dying) killEnemy(o, false); });
    showBanner('YOU DID IT!', LV[lvl].bossName + ' got flattened!', 3); say('I\'m the best!', 3);
  } else { kills++; if (Math.random() < .25) say(pick(LV[lvl].quips)); }
}

function update(dt) {
  t += dt; shake = Math.max(0, shake - dt * 30);
  parts.forEach(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8; p.life -= dt; });
  parts = parts.filter(p => p.life > 0);
  texts.forEach(x => { x.t += dt; x.y -= 50 * dt; }); texts = texts.filter(x => x.t < 1.1);
  if (state === 'win') { if (Math.random() < .5) confetti(2); return; }
  if (state !== 'play') return;

  const L = LV[lvl], h = hero;
  banner.t = Math.max(0, banner.t - dt); h.sayT -= dt;
  if (!h.dead) {
    const mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    h.x += (mx * 300 + h.kb) * dt; h.kb *= .88; if (mx) h.walk += dt * 14;
    if ((keys.ArrowUp || keys.KeyW || keys.Space) && h.y >= GY) { h.vy = -760; sfx.jump(); }
    h.vy += 1900 * dt; h.y += h.vy * dt; if (h.y >= GY) { h.y = GY; h.vy = 0; }
    h.x = clamp(h.x, 30, W - 30);
    if (t - mouse.last < 3) { h.aim = Math.atan2(mouse.y - (h.y - 45), mouse.x - h.x); h.face = Math.cos(h.aim) >= 0 ? 1 : -1; }
    else { if (mx) h.face = mx; h.aim = h.face === 1 ? 0 : Math.PI; }
    h.cd -= dt; h.inv -= dt;
    if ((keys.KeyX || keys.KeyZ || keys.KeyJ || keys.ShiftLeft || keys.ShiftRight || mouse.down) && h.cd <= 0) shoot();
  } else {
    h.vy += 1500 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += dt * 10; h.dt += dt;
    if (h.dt > 2.4) { if (lives <= 0) state = 'gameover'; else respawn(); return; }
  }

  // spawning
  if (winT > 0) { winT -= dt; if (winT <= 0) { if (lvl + 1 < LV.length) startLevel(lvl + 1); else { state = 'win'; sfx.win(); } } }
  else if (!bossOn) {
    if (kills >= need) spawnBoss();
    else { spawnT -= dt; if (spawnT <= 0 && enemies.filter(e => !e.dying).length < 5) { spawn(); spawnT = Math.max(.6, 1.7 - lvl * .18); } }
  }

  // bullets
  for (const b of bullets) {
    b.vy += b.w.grav * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 14;
    for (const e of enemies) {
      if (e.dying || b.dead) continue;
      const ey = e.y - e.size / 2;
      if (Math.hypot(b.x - e.x, b.y - ey) < e.size * .42 + b.w.size * .3) {
        b.dead = true; e.hp -= b.w.dmg; e.pop = .12; burst(b.x, b.y, 4, ['#fff', '#ffd93d']);
        if (e.hp <= 0) killEnemy(e);
      }
    }
    if (b.x < -50 || b.x > W + 50 || b.y < -50 || b.y > GY + 15) { if (b.y > GY) burst(b.x, GY, 5, ['#fff', L.g2]); b.dead = true; }
  }
  bullets = bullets.filter(b => !b.dead);

  // enemies
  for (const e of enemies) {
    e.pop = Math.max(0, e.pop - dt);
    if (e.dying) { e.vy += 1500 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 14; continue; }
    if (e.boss) {
      e.ph += dt; e.x = W / 2 + Math.sin(e.ph * .8) * (W / 2 - 160); e.y = 250 + Math.sin(e.ph * 1.7) * 30;
      e.shootT -= dt;
      if (e.shootT <= 0 && !h.dead) {
        e.shootT = Math.max(.8, 1.9 - lvl * .2);
        const a = Math.atan2(h.y - 40 - (e.y - 80), h.x - e.x);
        ebullets.push({ x: e.x, y: e.y - 80, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 0 });
      }
    } else if (e.fly) { e.x += e.vx * dt; e.ph += dt * 3; e.y = e.base + Math.sin(e.ph) * 40; }
    else {
      e.x += e.vx * dt; e.vy += 1600 * dt; e.y += e.vy * dt;
      if (e.y >= GY) { e.y = GY; e.vy = 0; if (Math.random() < dt * .7) e.vy = -540; }
    }
    if (!e.boss && (e.x < -90 || e.x > W + 90)) e.gone = true;
    if (!h.dead && Math.hypot(h.x - e.x, (h.y - 40) - (e.y - e.size / 2)) < e.size * .38 + 20) hurt(e.x);
  }
  enemies = enemies.filter(e => !e.gone && e.y < H + 200);
  for (const b of ebullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 10;
    if (!h.dead && Math.hypot(b.x - h.x, b.y - (h.y - 40)) < 30) { b.dead = true; hurt(b.x); }
    if (b.x < -50 || b.x > W + 50 || b.y < -50 || b.y > H + 50) b.dead = true;
  }
  ebullets = ebullets.filter(b => !b.dead);
}

// ---------- drawing ----------
function circ(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function cloud(x, y, s, c) { circ(x, y, 24 * s, c); circ(x + 26 * s, y - 12 * s, 30 * s, c); circ(x + 56 * s, y, 24 * s, c); ctx.fillStyle = c; ctx.fillRect(x, y, 56 * s, 24 * s); }
function txt(s, x, y, size, col = '#fff', align = 'center', stroke = '#222') {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size / 5; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function emoji(e, x, y, size, rot = 0, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy);
  ctx.font = `${size}px ${EMO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(e, 0, 0); ctx.restore();
}
function genBG() {
  bg = {
    stars: [...Array(90)].map(() => ({ x: rnd(0, W), y: rnd(0, GY), s: rnd(1, 2.5), p: rnd(0, 6) })),
    clouds: [...Array(5)].map(() => ({ x: rnd(0, W), y: rnd(40, 170), s: rnd(.7, 1.5), v: rnd(8, 20) })),
    items: [...Array(10)].map((_, i) => ({ x: i * 110 + rnd(0, 50), h: rnd(90, 210), p: rnd(0, 6) })),
    bubbles: [...Array(30)].map(() => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(3, 11), v: rnd(20, 60) })),
  };
}
function drawBG(L, tt) {
  const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const d = L.deco;
  if (d === 'space') {
    for (const s of bg.stars) { ctx.globalAlpha = .5 + .5 * Math.sin(tt * 2 + s.p); circ(s.x, s.y, s.s, '#fff'); } ctx.globalAlpha = 1;
    circ(190, 150, 72, '#ff9a4d'); circ(165, 130, 18, 'rgba(160,60,0,.3)'); circ(215, 175, 12, 'rgba(160,60,0,.3)');
    ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(190, 150, 120, 24, -.3, 0, 7); ctx.stroke();
    circ(780, 110, 34, '#6ec6ff'); circ(768, 98, 11, 'rgba(255,255,255,.45)');
  } else {
    if (!['ocean', 'spooky', 'lava'].includes(d)) circ(W - 130, 95, 52, 'rgba(255,250,190,.95)');
    if (d === 'spooky') {
      for (const s of bg.stars) { ctx.globalAlpha = .4 + .4 * Math.sin(tt * 2 + s.p); circ(s.x, s.y * .7, s.s * .8, '#fff'); } ctx.globalAlpha = 1;
      circ(W - 150, 100, 56, '#f4f1d0'); circ(W - 170, 85, 12, 'rgba(0,0,0,.12)'); circ(W - 130, 115, 9, 'rgba(0,0,0,.12)');
    }
    const cc = d === 'ocean' ? 'rgba(255,255,255,.15)' : d === 'spooky' ? 'rgba(30,10,60,.55)' : d === 'lava' ? 'rgba(70,25,20,.55)' : 'rgba(255,255,255,.85)';
    for (const c of bg.clouds) { c.x = (c.x + c.v * .016) % (W + 150); cloud(c.x - 100, c.y, c.s, cc); }
  }
  if (d === 'candy') {
    circ(220, GY + 20, 190, '#ffb3de'); circ(700, GY + 40, 240, '#ffc8e8');
    bg.items.forEach((it, i) => {
      ctx.fillStyle = '#fff'; ctx.fillRect(it.x, GY - it.h, 6, it.h);
      const c = ['#ff4d6d', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'][i % 5];
      circ(it.x + 3, GY - it.h, 30, c); circ(it.x + 3, GY - it.h, 21, '#fff'); circ(it.x + 3, GY - it.h, 14, c); circ(it.x + 3, GY - it.h, 7, '#fff');
    });
  } else if (d === 'jungle') {
    bg.items.forEach(it => {
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(it.x, GY - it.h * .9, 18, it.h * .9);
      circ(it.x + 9, GY - it.h, 44, '#2f8f4a'); circ(it.x - 18, GY - it.h + 20, 32, '#3aa65a'); circ(it.x + 36, GY - it.h + 20, 32, '#3aa65a');
    });
  } else if (d === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(i * 230 + 40, 0); ctx.lineTo(i * 230 + 120, 0); ctx.lineTo(i * 230 - 40 + Math.sin(tt + i) * 30, GY); ctx.lineTo(i * 230 - 150 + Math.sin(tt + i) * 30, GY); ctx.fill(); }
    for (const b of bg.bubbles) { b.y -= b.v * .016; if (b.y < -20) { b.y = H + 20; b.x = rnd(0, W); } ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x + Math.sin(tt + b.r) * 6, b.y, b.r, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = '#2fbf71'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    bg.items.forEach(it => { ctx.beginPath(); ctx.moveTo(it.x, GY); ctx.quadraticCurveTo(it.x + Math.sin(tt * 2 + it.p) * 25, GY - it.h * .5, it.x + Math.sin(tt * 2 + it.p + 1) * 35, GY - it.h * .8); ctx.stroke(); });
  } else if (d === 'city') {
    bg.items.forEach((it, i) => {
      const bh = it.h + 70; ctx.fillStyle = i % 2 ? '#7a3b5a' : '#5e2f4d'; ctx.fillRect(it.x, GY - bh, 90, bh);
      for (let y = GY - bh + 14; y < GY - 20; y += 26) for (let x = it.x + 10; x < it.x + 80; x += 24) { ctx.fillStyle = Math.sin(x * y + i) > -.3 ? '#ffe27a' : '#3a1c33'; ctx.fillRect(x, y, 12, 14); }
    });
  }
  if (d === 'ice') {
    bg.items.forEach((it, i) => {
      ctx.fillStyle = i % 2 ? '#bfe6fb' : '#a5d8f5'; ctx.beginPath(); ctx.moveTo(it.x - 70, GY); ctx.lineTo(it.x + 10, GY - it.h - 40); ctx.lineTo(it.x + 90, GY); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(it.x - 18, GY - it.h * .7 - 12); ctx.lineTo(it.x + 10, GY - it.h - 40); ctx.lineTo(it.x + 38, GY - it.h * .7 - 12); ctx.fill();
    });
    for (const b of bg.bubbles) { b.y += b.v * .013; if (b.y > GY) { b.y = -10; b.x = rnd(0, W); } circ(b.x + Math.sin(tt + b.r) * 10, b.y, b.r * .35, '#fff'); }
  } else if (d === 'lava') {
    bg.items.forEach((it, i) => {
      if (i % 2) return;
      ctx.fillStyle = '#2b1612'; ctx.beginPath(); ctx.moveTo(it.x - 90, GY); ctx.lineTo(it.x - 25, GY - it.h - 30); ctx.lineTo(it.x + 35, GY - it.h - 30); ctx.lineTo(it.x + 100, GY); ctx.fill();
      ctx.fillStyle = '#ff6a2b'; ctx.beginPath(); ctx.ellipse(it.x + 5, GY - it.h - 30, 32, 8, 0, 0, 7); ctx.fill();
      circ(it.x + 5 + Math.sin(tt * 3 + it.p) * 8, GY - it.h - 50 - Math.abs(Math.sin(tt * 2 + it.p)) * 30, 9, '#ffb347');
    });
    for (const b of bg.bubbles) { b.y -= b.v * .024; if (b.y < -10) { b.y = GY; b.x = rnd(0, W); } circ(b.x, b.y, b.r * .3, '#ffb347'); }
  } else if (d === 'spooky') {
    bg.items.forEach((it, i) => {
      const k = (i % 3) * 14; ctx.fillStyle = '#6b6585'; rr(it.x, GY - 50 - k, 40, 50 + k, 14); ctx.fill();
      ctx.fillStyle = '#4a4565'; ctx.fillRect(it.x + 18, GY - 42 - k, 4, 24); ctx.fillRect(it.x + 11, GY - 34 - k, 18, 4);
    });
  } else if (d === 'dino') {
    bg.items.forEach((it, i) => { ctx.fillStyle = i % 2 ? '#d99a5b' : '#c4824a'; ctx.beginPath(); ctx.moveTo(it.x - 80, GY); ctx.lineTo(it.x - 10, GY - it.h - 20); ctx.lineTo(it.x + 80, GY); ctx.fill(); });
    bg.items.forEach((it, i) => {
      if (i % 3) return;
      ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(it.x + 30, GY); ctx.quadraticCurveTo(it.x + 36, GY - 70, it.x + 30, GY - 100); ctx.stroke();
      ctx.fillStyle = '#3f9a4a'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(it.x + 30 + k * 18, GY - 100 + Math.abs(k) * 8, 22, 7, k * .4, 0, 7); ctx.fill(); }
    });
  } else if (d === 'toys') {
    bg.items.forEach((it, i) => {
      ctx.fillStyle = ['#ff4d6d', '#ffd93d', '#4d96ff', '#6bcb77', '#c77dff'][i % 5]; rr(it.x, GY - 64, 64, 64, 8); ctx.fill(); txt('ABC'[i % 3], it.x + 32, GY - 32, 34, '#fff', 'center', 'rgba(0,0,0,.3)');
      if (i % 2) { ctx.fillStyle = '#ff9f1c'; rr(it.x + 10, GY - 116, 44, 52, 8); ctx.fill(); txt('XYZ'[i % 3], it.x + 32, GY - 90, 28, '#fff', 'center', 'rgba(0,0,0,.3)'); }
    });
  }
  // ground
  ctx.fillStyle = L.g1; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = L.g2; ctx.fillRect(0, GY, W, 12);
  if (d === 'candy') for (let x = 0; x < W + 40; x += 40) circ(x, GY + 2, 18, '#fff0f8');
  if (d === 'space') for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(70 + i * 170, GY + 45 + (i % 2) * 20, 45, 11, 0, 0, 7); ctx.fill(); }
  if (d === 'city') { ctx.fillStyle = '#ffd93d'; for (let x = 0; x < W; x += 80) ctx.fillRect(x, GY + 55, 40, 6); }
  if (d === 'jungle') { ctx.strokeStyle = '#2f7a2f'; ctx.lineWidth = 3; for (let x = 0; x < W; x += 16) { ctx.beginPath(); ctx.moveTo(x, GY + 1); ctx.lineTo(x + 3, GY - 9); ctx.stroke(); } }
}

function drawAyaan(h, scale = 1) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(scale, scale);
  if (!h.dead) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 4, 26, 7, 0, 0, 7); ctx.fill();
    if (h.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = .4;
  } else { ctx.translate(0, -45); ctx.rotate(h.rot); ctx.translate(0, 45); }
  ctx.save(); ctx.scale(h.face, 1);
  const air = h.y < GY - 2, sw = air ? 12 : Math.sin(h.walk) * 11;
  // legs + shoes
  ctx.fillStyle = '#2b4cff'; rr(-14 + sw, -24, 11, 24, 4); ctx.fill(); rr(3 - sw, -24, 11, 24, 4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-8 + sw + 3, -2, 11, 6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(9 - sw + 3, -2, 11, 6, 0, 0, 7); ctx.fill();
  // shirt with A
  ctx.fillStyle = '#ff3b3b'; rr(-18, -62, 36, 42, 12); ctx.fill();
  txt('A', 0, -41, 22, '#fff', 'center', '#a00');
  // head
  circ(0, -82, 22, '#f5c18c'); circ(-22, -82, 5, '#f5c18c'); circ(22, -82, 5, '#f5c18c');
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, -86, 23, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, -108); ctx.lineTo(0, -122); ctx.lineTo(8, -108); ctx.fill();
  circ(-11, -76, 4.5, 'rgba(255,120,120,.5)'); circ(13, -76, 4.5, 'rgba(255,120,120,.5)');
  if (h.dead) {
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    for (const ex of [-7, 9]) { ctx.beginPath(); ctx.moveTo(ex - 4, -90); ctx.lineTo(ex + 4, -82); ctx.moveTo(ex + 4, -90); ctx.lineTo(ex - 4, -82); ctx.stroke(); }
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(1, -69, 7, 8, 0, 0, 7); ctx.fill(); circ(1, -65, 4, '#ff6b81');
  } else {
    for (const ex of [-7, 9]) { circ(ex, -86, 6, '#fff'); circ(ex + 2, -85, 3, '#222'); }
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath();
    if (h.inv > .9 && h.hp < 3) ctx.ellipse(1, -70, 5, 6, 0, 0, 7); else ctx.arc(1, -74, 8, .2, Math.PI - .2);
    ctx.stroke();
  }
  ctx.restore();
  // weapon arm
  if (!h.dead) {
    ctx.save(); ctx.translate(0, -45); ctx.rotate(h.aim); if (Math.cos(h.aim) < 0) ctx.scale(1, -1);
    ctx.strokeStyle = '#f5c18c'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.restore();
    if (scale === 1) emoji(LV[lvl].w.e, Math.cos(h.aim) * 38, -45 + Math.sin(h.aim) * 38, 34, h.aim + (Math.cos(h.aim) < 0 ? Math.PI : 0));
  }
  ctx.restore();
}
function bubble(s, x, y) {
  ctx.font = `bold 20px ${FONT}`; const w = ctx.measureText(s).width + 28; x = clamp(x, w / 2 + 6, W - w / 2 - 6); y = Math.max(y, 30);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3; rr(x - w / 2, y - 18, w, 36, 14); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, y + 17); ctx.lineTo(x, y + 30); ctx.lineTo(x + 8, y + 17); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y + 1);
}
function drawEnemy(e) {
  ctx.save();
  if (!e.dying && !e.fly && !e.boss) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(e.x, GY + 5, e.size * .35, 7, 0, 0, 7); ctx.fill(); }
  const wob = Math.sin(t * 9 + e.ph * 3) * .06, pop = e.pop > 0 ? 1.18 : 1;
  emoji(e.emoji, e.x, e.y - e.size / 2, e.size, e.dying ? e.rot : wob * 1.5, (1 + wob) * pop, (1 - wob) * pop);
  if (e.dying) { emoji('💫', e.x, e.y - e.size, 30, t * 5); }
  ctx.restore();
}
function drawHUD() {
  const L = LV[lvl];
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(10, 10, 300, 74, 14); ctx.fill();
  for (let i = 0; i < 3; i++) emoji(i < hero.hp ? '❤️' : '🖤', 36 + i * 38, 34, 30);
  txt('Tries: ' + '😎'.repeat(Math.max(0, lives)), 24, 66, 20, '#fff', 'left');
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(W - 320, 10, 310, 74, 14); ctx.fill();
  emoji(L.w.e, W - 296, 33, 30); txt(L.w.name, W - 275, 33, 18, '#fff', 'left');
  const boss = enemies.find(e => e.boss && !e.dying);
  if (boss) {
    ctx.fillStyle = '#000a'; rr(W / 2 - 200, 20, 400, 24, 12); ctx.fill();
    ctx.fillStyle = '#ff3b3b'; rr(W / 2 - 197, 23, Math.max(0, 394 * boss.hp / boss.max), 18, 9); ctx.fill();
    txt(L.bossName, W / 2, 56, 18);
    ctx.fillStyle = '#0000';
  } else if (!bossOn) {
    ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(W - 310, 52, 290, 20, 10); ctx.fill();
    ctx.fillStyle = '#ffd93d'; rr(W - 307, 55, 284 * Math.min(1, kills / need), 14, 7); ctx.fill();
  }
}
function drawBanner() {
  if (banner.t <= 0) return;
  const a = Math.min(1, banner.t * 2, (banner.dur - banner.t) * 4), s = .85 + .15 * Math.min(1, (banner.dur - banner.t) * 5);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 200); ctx.scale(s, s);
  txt(banner.title, 0, 0, 54, '#ffd93d'); txt(banner.sub, 0, 55, 28, '#fff'); ctx.restore();
}

function draw() {
  const L = LV[state === 'title' || state === 'win' ? (state === 'win' ? LV.length - 1 : 0) : lvl];
  ctx.save();
  if (shake > 0) ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
  drawBG(L, t);
  if (state === 'title') return drawTitle();
  enemies.forEach(drawEnemy);
  ebullets.forEach(b => emoji('🍅', b.x, b.y, 38, b.r));
  if (state !== 'win') drawAyaan(hero);
  bullets.forEach(b => emoji(b.w.e, b.x, b.y, b.w.size * 1.5, b.r));
  parts.forEach(p => {
    ctx.globalAlpha = clamp(p.life * 2, 0, 1);
    if (p.e) emoji(p.e, p.x, p.y, 26, p.rot);
    else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
    ctx.globalAlpha = 1;
  });
  texts.forEach(x => { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 30 + Math.sin(x.t * 10) * 3, x.c); ctx.globalAlpha = 1; });
  if (state === 'play' || state === 'gameover') {
    if (!hero.dead && t - mouse.last < 3) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 14, 0, 7); ctx.moveTo(mouse.x - 20, mouse.y); ctx.lineTo(mouse.x + 20, mouse.y); ctx.moveTo(mouse.x, mouse.y - 20); ctx.lineTo(mouse.x, mouse.y + 20); ctx.stroke(); }
    if (hero.sayT > 0) bubble(hero.say, hero.x, hero.y - (hero.dead ? 90 : 150));
    if (state === 'play') { drawHUD(); drawBanner(); }
  }
  ctx.restore();
  if (state === 'gameover') {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
    txt('GAME OVER', W / 2, 190, 80, '#ff4d6d'); txt('Ayaan fell over very dramatically 😵', W / 2, 270, 30);
    txt('Press ENTER or click to try again!', W / 2, 340 + Math.sin(t * 5) * 5, 30, '#ffd93d');
  }
  if (state === 'win') {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, 0, W, H);
    hero.x = W / 2; hero.y = GY; hero.dead = false; hero.face = 1; hero.aim = 0; hero.hp = 3; hero.inv = 0; hero.y = GY - Math.abs(Math.sin(t * 5)) * 60;
    drawAyaan(hero, 1.6);
    txt('YOU WIN!', W / 2, 110, 90, '#ffd93d'); txt('Ayaan saved all the worlds! 🎉', W / 2, 190, 36);
    txt('Press ENTER or click to play again!', W / 2, 250 + Math.sin(t * 5) * 5, 26, '#fff');
    parts.forEach(p => { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.size, p.size / 2); });
  }
}
function drawTitle() {
  ctx.save(); ctx.translate(W / 2, 100); ctx.rotate(Math.sin(t * 2) * .03); ctx.scale(1 + Math.sin(t * 4) * .03, 1 + Math.sin(t * 4) * .03);
  txt("AYAAN'S", 0, -20, 90, '#ffd93d'); txt('CRAZY BATTLE!', 0, 55, 70, '#ff4d6d'); ctx.restore();
  const em = ['🍩', '👽', '🐒', '🦈', '🦖'];
  em.forEach((e, i) => emoji(e, 120 + i * 180, GY - 36 - Math.abs(Math.sin(t * 3 + i)) * 40, 70, Math.sin(t * 3 + i) * .2));
  const h = { x: W / 2, y: GY - Math.abs(Math.sin(t * 4)) * 30, face: 1, aim: 0, dead: false, inv: 0, hp: 3, walk: t * 10 };
  drawAyaan(h, 1.8);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(W / 2 - 330, 215, 660, 60, 14); ctx.fill();
  txt('Move: arrows / WASD    Jump: Space    Shoot: X or click!', W / 2, 245, 24);
  txt('Press ENTER or click to start!', W / 2, 300 + Math.sin(t * 5) * 5, 34, '#fff');
  txt('Testing: press 1-9 (0 = level 10) to jump to a level', W / 2, 520, 18, '#fff');
  ctx.restore();
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt); draw(); requestAnimationFrame(frame);
}
newHero(); genBG(); requestAnimationFrame(frame);
if (typeof location !== 'undefined') { const q = +new URLSearchParams(location.search).get('level'); if (q >= 1 && q <= LV.length) startAt(q - 1); }
