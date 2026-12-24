// Ayaan: Edge of the Universe
// Explore each world on foot, find the wormhole, then fly a rocket to the next world.
// Move: arrows/WASD  Jump: Space/Up  Shoot (rocket): X, Space or click  Enter: continue
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 960, H = 540, GY = 450;
function fitCanvas() {   // always show the whole 16:9 game, centred, never cropped
  const de = document.documentElement || {}, vw = de.clientWidth || window.innerWidth || W, vh = de.clientHeight || window.innerHeight || H, w = Math.floor(Math.min(vw, vh * 16 / 9)), h = Math.floor(w * 9 / 16);
  if (!cv.style) return; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.style.left = Math.floor((vw - w) / 2) + 'px'; cv.style.top = Math.floor((vh - h) / 2) + 'px';
}
if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('resize', fitCanvas); fitCanvas(); }
const FONT = '"Comic Sans MS","Chalkboard SE","Marker Felt",cursive,sans-serif';
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- input ----------
const keys = {};
const mouse = { down: false };
function setKey(e, v) {
  keys[e.code] = v; keys[e.key] = v;
  if (e.key && e.key.length === 1) { keys['Key' + e.key.toUpperCase()] = v; if (e.key === ' ') keys.Space = v; }
}
addEventListener('keydown', e => {
  setKey(e, true);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!e.repeat) onPress(e.code);
});
addEventListener('keyup', e => setKey(e, false));
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; if (state === 'play' || state === 'fly' || state === 'dm') paused = true; });
function cvPos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
const inR = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const PB = { x: W / 2 + 90, y: 6, w: 46, h: 36 }, BTN_RESUME = { x: W / 2 - 110, y: 300, w: 220, h: 56 };
const BTN_CONT = { x: W / 2 - 250, y: 350, w: 240, h: 64 }, BTN_QUIT = { x: W / 2 + 10, y: 350, w: 240, h: 64 };
cv.addEventListener('wheel', e => { if (state === 'edge') { e.preventDefault(); edgeZoom(e.deltaY < 0 ? 1.16 : 1 / 1.16); } }, { passive: false });
let edgeDrag = null;
window.addEventListener('mousemove', e => {
  if (!edgeDrag || state !== 'edge') return; const [x, y] = cvPos(e), d = edgeDrag;
  if (!d.moved && Math.hypot(x - d.x, y - d.y) > 5) d.moved = true;
  if (d.moved) { ed.x = clamp(d.ox - (x - d.x) / ed.z, ED.x0, ED.x1); ed.y = clamp(d.oy - (y - d.y) / ed.z, ED.y0, ED.y1); ed.vx = ed.vy = 0; ed.sel = null; cv.style.cursor = 'grabbing'; }
});
cv.addEventListener('dblclick', e => {
  if (state !== 'edge') return; const [x, y] = cvPos(e);
  ed.x = clamp((x - W / 2) / ed.z + ed.cx, ED.x0, ED.x1); ed.y = clamp((y - H / 2) / ed.z + ed.cy, ED.y0, ED.y1); ed.vx = ed.vy = 0; edgeZoom(e.shiftKey ? 1 / 2.4 : 2.4);
});
window.addEventListener('mouseup', e => { if (!edgeDrag) return; const d = edgeDrag; edgeDrag = null; cv.style.cursor = ''; if (state === 'edge' && !d.moved) { const [x, y] = cvPos(e); edgeClick(x, y); } });
cv.addEventListener('mousedown', e => {
  const [x, y] = cvPos(e);
  if (state === 'edge') { edgeDrag = { x, y, ox: ed.x, oy: ed.y, moved: false }; return; }
  if (state === 'win') { if (winT > 2 && inR(x, y, WINBTN)) startEdge(); return; }
  if (paused) { if (inR(x, y, BTN_RESUME) || inR(x, y, PB)) paused = false; return; }
  if ((state === 'play' || state === 'fly' || state === 'dm') && inR(x, y, PB)) { paused = true; return; }
  if (state === 'gameover') { if (inR(x, y, BTN_CONT)) doContinue(); else if (inR(x, y, BTN_QUIT)) restartGame(); return; }
  mouse.down = true; onPress('Click');
});
addEventListener('mouseup', () => mouse.down = false);

function onPress(code) {
  if (state === 'edge') { if (code === 'Escape') state = 'title'; if (code === 'KeyH') { ed.x = -500; ed.y = 0; ed.tz = .06; } if (code === 'KeyF') toggleFull(); return; }
  if (paused) { if (code === 'KeyP' || code === 'Escape' || code === 'Enter') paused = false; return; }
  if ((state === 'play' || state === 'fly' || state === 'dm') && (code === 'KeyP' || code === 'Escape')) { paused = true; return; }
  if (state === 'gameover') { if (code === 'Enter' || code === 'Space') doContinue(); else if (code === 'Escape' || code === 'KeyN') restartGame(); return; }
  if (code === 'KeyG') atoms += 10;   // testing: more atoms
  const m = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (m && +m[1] >= 1 && +m[1] <= LEVELS.length) { startLevel(+m[1] - 1); return; }   // testing: jump to a world
  if (m && +m[1] === 9) { story.total = Math.max(story.total, 30); startDM(false); return; }   // testing: dark matter
  if (state === 'dm' && code === 'KeyB' && !dm.boss) startBoss();   // testing: skip to the guardian
  if (state === 'play') {
    if (code === 'KeyL') { // testing: teleport to the wormhole with everything collected
      items.forEach(i => i.got = true); collected = L.need; hero.x = L.wh.x - 130; hero.y = L.wh.y; hero.vy = 0;
    }
    if (code === 'KeyK') enterWormhole(); // testing: skip straight to the rocket flight
  }
  if (code === 'Enter' || code === 'Click' || (code === 'Space' && state !== 'play' && state !== 'fly' && state !== 'dm')) {
    if (state === 'title') showFact(0);
    else if (state === 'fact') startLevel(factIdx);
    else if (state === 'dmintro') startDM(false);
    else if (state === 'win') { if (winT > 2) startEdge(); } else if (state === 'end') state = 'title';
  }
}

// ---------- sound ----------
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
  pew: () => snd('square', 900, 200, .1, .05), jump: () => snd('sine', 250, 650, .15, .1), boing: () => snd('sine', 200, 900, .25, .15),
  ouch: () => snd('square', 500, 80, .4, .12), fall: () => snd('sine', 900, 50, 1.4, .15), coin: () => snd('sine', 800, 1500, .12, .1),
  atom: () => { snd('sine', 600, 1600, .14, .1); setTimeout(() => snd('sine', 900, 2000, .1, .06), 70); },
  flag: () => { snd('square', 500, 900, .15); setTimeout(() => snd('square', 700, 1200, .2), 120); },
  warp: () => snd('sawtooth', 80, 1400, 1, .1),
  warn: () => { snd('triangle', 700, 400, .25, .12); setTimeout(() => snd('triangle', 700, 400, .25, .12), 280); }, boom: () => snd('sawtooth', 200, 30, .4, .15),
  win: () => { snd('square', 400, 800, .2); setTimeout(() => snd('square', 600, 1200, .3), 180); setTimeout(() => snd('square', 800, 1600, .4), 380); },
};

// ---------- worlds ----------
const G = (x, y, w) => ({ x, y, w, h: H + 200 - y, mx: 0, my: 0, sp: 0, ph: 0 });            // solid ground
const F = (x, y, w, thick = 30) => ({ x, y, w, h: thick, mx: 0, my: 0, sp: 0, ph: 0 });       // floating platform
const M = (x, y, w, mx, my, sp, ph = 0) => ({ x, y, w, h: 28, mx, my, sp, ph });               // moving platform

const LEVELS = [
  { name: 'Mars', emoji: '🔴', gravityText: '38%', g: 900, jump: 650, width: 4230, need: 5, itemE: '🪨', itemName: 'red rocks', hazard: 'dust',
    sky: ['#e8935a', '#f7d6b0'], start: { x: 80, y: 450 }, wh: { x: 4000, y: 450 },
    plats: [G(0, 450, 800), G(900, 450, 500), F(1050, 340, 140), G(1500, 450, 450), F(1700, 330, 150), G(2150, 450, 260), F(2230, 340, 120),
      G(2630, 450, 380), F(2750, 300, 120), G(3210, 450, 260), F(3300, 330, 100), G(3620, 450, 610)],
    items: [[1120, 300], [1770, 290], [2290, 300], [2810, 260], [3350, 290]],
    enemies: [{ x: 1150, y: 450, r: 180, e: '👽' }, { x: 1720, y: 450, r: 160, e: '👽' }, { x: 2820, y: 450, r: 150, e: '👽' }, { x: 3900, y: 450, r: 200, e: '👽' },
      { x: 2400, y: 260, r: 160, e: '🛰️', fly: 1 }],
    cps: [{ x: 1550, y: 450 }, { x: 2680, y: 450 }, { x: 3650, y: 450 }],
    quips: ['I can jump so high here!', 'Mars is red like ketchup!', 'Whoa, dust storm!', 'Take me to your leader!'],
    facts: ['Mars looks red because its dust is full of rusty iron.', 'Gravity here is only 38% of Earth, so you can jump super high!', 'Olympus Mons, a volcano on Mars, is about 2.5 times taller than Mount Everest.'] },
  { name: 'Venus', emoji: '🟡', gravityText: '90%', g: 1700, jump: 760, width: 4600, need: 6, itemE: '💎', itemName: 'gas crystals', hazard: 'rain',
    sky: ['#c4801f', '#f6d98a'], start: { x: 80, y: 450 }, wh: { x: 4400, y: 450 },
    plats: [G(0, 450, 600), G(780, 450, 280), G(1260, 450, 300), F(1360, 330, 140), G(1760, 450, 250), F(1840, 320, 100), G(2230, 450, 300), F(2290, 330, 140),
      G(2730, 450, 200), G(3130, 450, 300), F(3200, 330, 140), G(3630, 450, 300), G(4130, 450, 470)],
    items: [[1430, 290], [1890, 280], [2360, 290], [2830, 410], [3270, 290], [3780, 410]],
    enemies: [{ x: 2380, y: 450, r: 110, e: '🦠' }, { x: 2830, y: 450, r: 60, e: '🦠' }, { x: 3780, y: 450, r: 110, e: '🦠' }, { x: 4350, y: 450, r: 100, e: '🦠' },
      { x: 1650, y: 250, r: 150, e: '👾', fly: 1 }, { x: 3000, y: 240, r: 150, e: '👾', fly: 1 }],
    vents: [{ x: 920, y: 450, per: 3, ph: 0 }, { x: 1960, y: 450, per: 3, ph: 1 }, { x: 2490, y: 450, per: 2.6, ph: 0 }, { x: 3390, y: 450, per: 2.8, ph: 1.2 }, { x: 4250, y: 450, per: 2.4, ph: .5 }],
    cps: [{ x: 1300, y: 450 }, { x: 2280, y: 450 }, { x: 3180, y: 450 }],
    quips: ['Ew, acid rain!', 'It\'s hotter than my oven!', 'I need an umbrella!', 'Stay under the platforms!'],
    facts: ['Venus is the hottest planet: about 465°C, hot enough to melt lead!', 'A day on Venus is longer than its year, and it spins backwards.', 'Its clouds are made of sulfuric acid, so bring an umbrella!'] },
  { name: 'Saturn', emoji: '🪐', gravityText: '107%', g: 1900, jump: 780, width: 4400, need: 6, itemE: '💠', itemName: 'ring crystals', hazard: 'rocks', hint: 'Press DOWN or S to crouch under the flying saucers!',
    sky: ['#02020f', '#2a1550'], start: { x: 80, y: 450 }, wh: { x: 4250, y: 420 },
    plats: [F(0, 450, 500, 60), F(640, 430, 160), F(930, 400, 140), M(1200, 380, 140, 0, 70, 1.3), F(1500, 350, 200), F(1850, 420, 160), M(2130, 420, 130, 100, 0, 1.2),
      F(2550, 380, 200), F(2900, 330, 140), F(3170, 380, 140), M(3450, 380, 130, 0, 80, 1.4), F(3750, 350, 200), F(4050, 420, 300, 60)],
    items: [[710, 390], [1000, 360], [1570, 310], [2620, 340], [2970, 290], [3820, 310]],
    enemies: [{ x: 2650, y: 380, r: 70, e: '🤖' }, { x: 4200, y: 420, r: 90, e: '🤖' }, { x: 1450, y: 240, r: 130, e: '🛸', fly: 1 },
      { x: 2350, y: 290, r: 130, e: '🛸', fly: 1 }, { x: 3300, y: 270, r: 130, e: '🛸', fly: 1 },
      { x: 1600, y: 270, r: 150, e: '🛸', fly: 1, low: 1 }, { x: 2650, y: 300, r: 140, e: '🛸', fly: 1, low: 1 }, { x: 3000, y: 250, r: 110, e: '🛸', fly: 1, low: 1 }, { x: 3850, y: 270, r: 140, e: '🛸', fly: 1, low: 1 }],
    cps: [{ x: 960, y: 400 }, { x: 1900, y: 420 }, { x: 2950, y: 330 }, { x: 3820, y: 350 }],
    quips: ['Rings, rings everywhere!', 'Don\'t look down!', 'Watch out for space rocks!', 'This is out of this world!'],
    facts: ['Saturn\'s rings are made of billions of chunks of ice and rock.', 'Saturn is so light it would float in a giant bathtub of water!', 'Saturn has over 140 moons. That\'s a lot of moons!'] },
  { name: 'Jupiter', bg: 'jupiter', emoji: '🟠', gravityText: '250%', g: 2600, jump: 900, width: 4400, need: 6, itemE: '⚡', itemName: 'storm sparks', hazard: 'bolt',
    sky: ['#4a2a1a', '#d9a066'], pc: ['#8a5a3a', '#e0b080'], chasm: ['#3a1c0c', '#050202'], start: { x: 80, y: 450 }, wh: { x: 4200, y: 450 }, fz: { x0: 1750, x1: 2540 },
    plats: [G(0, 450, 650), G(790, 450, 320), F(900, 330, 120), G(1250, 450, 500), F(1380, 320, 130),
      G(2540, 450, 240), F(2580, 320, 110), G(2920, 450, 300), G(3360, 450, 260), F(3440, 330, 120), G(3760, 450, 640)],
    items: [[960, 290], [1440, 280], [2150, 200], [2635, 280], [3500, 290], [3050, 410]],
    enemies: [{ x: 950, y: 450, r: 100, e: '🌪️' }, { x: 1400, y: 450, r: 100, e: '🌪️' }, { x: 1950, y: 330, r: 90, e: '⛈️', fly: 1 }, { x: 2200, y: 400, r: 90, e: '⛈️', fly: 1 }, { x: 2400, y: 220, r: 80, e: '⛈️', fly: 1 }, { x: 3070, y: 450, r: 110, e: '🌪️' },
      { x: 4000, y: 450, r: 150, e: '🌪️' }, { x: 1800, y: 250, r: 150, e: '⛈️', fly: 1 }, { x: 2950, y: 250, r: 150, e: '⛈️', fly: 1 }],
    cps: [{ x: 1300, y: 450 }, { x: 1700, y: 450 }, { x: 2600, y: 450 }, { x: 2980, y: 450 }, { x: 3800, y: 450 }],
    quips: ['I feel so heavy!', 'Zap! Lightning!', 'Giant storm, tiny Ayaan!', 'Don\'t get zapped!'],
    facts: ['Jupiter is the biggest planet: over 1,300 Earths could fit inside it!', 'Its Great Red Spot is a giant storm bigger than Earth, and it has raged for hundreds of years.', 'Gravity here is about 2.5 times Earth\'s, so you feel super heavy, and lightning strikes from the sky!'] },
  { name: 'The Sun', bg: 'sun', emoji: '☀️', gravityText: '2800%', g: 3000, jump: 950, width: 4400, need: 6, itemE: '🔆', itemName: 'sun shards', hazard: 'flare',
    sky: ['#ffcf4a', '#ff6a1a'], pc: ['#4a2a1a', '#ff9a1f'], chasm: ['#ff9a1f', '#7a1a00'], start: { x: 80, y: 450 }, wh: { x: 4200, y: 450 },
    plats: [G(0, 450, 700), G(840, 450, 300), F(940, 340, 110), G(1280, 450, 280), G(1700, 450, 260), F(1760, 340, 110), G(2100, 450, 260), G(2500, 450, 240), F(2540, 340, 110),
      G(2880, 450, 260), G(3280, 450, 260), F(3330, 340, 110), G(3680, 450, 720)],
    items: [[995, 300], [1815, 300], [2595, 300], [3385, 300], [1400, 410], [3000, 410]],
    enemies: [{ x: 990, y: 450, r: 90, e: '🔥' }, { x: 1830, y: 450, r: 80, e: '🔥' }, { x: 2620, y: 450, r: 80, e: '🔥' }, { x: 3410, y: 450, r: 80, e: '🔥' }, { x: 3900, y: 450, r: 200, e: '🔥' },
      { x: 1600, y: 250, r: 150, e: '🌞', fly: 1 }, { x: 3100, y: 250, r: 150, e: '🌞', fly: 1 }],
    cps: [{ x: 1350, y: 450 }, { x: 2150, y: 450 }, { x: 2950, y: 450 }, { x: 3750, y: 450 }],
    quips: ['It\'s a hot day!', 'I need sunscreen SPF a million!', 'Solar flares incoming!', 'Is it getting hot in here?'],
    facts: ['The Sun is a star: a giant ball of hot, glowing gas.', 'Its surface is about 5,500°C and its core is around 15 million°C!', 'About 1.3 million Earths could fit inside the Sun. Watch out for solar flares!'] },
  { name: 'UY Scuti', bg: 'uy', emoji: '🌟', gravityText: '10%', g: 1100, jump: 800, width: 4700, need: 6, itemE: '✨', itemName: 'star dust', hazard: 'dust rocks', windStart: 6, windSpeed: 190, windName: 'STELLAR WIND COMING!',
    sky: ['#2a0606', '#a8301c'], pc: ['#6a2018', '#d86a4a'], start: { x: 80, y: 450 }, wh: { x: 4400, y: 430 },
    plats: [F(0, 450, 600, 70), F(820, 420, 200), F(1240, 380, 180), F(1640, 430, 200), F(2060, 380, 160), F(2440, 330, 200), F(2860, 400, 180), F(3260, 350, 200), F(3680, 420, 220), F(4120, 430, 500)],
    items: [[920, 380], [1330, 340], [2140, 340], [2540, 290], [3360, 310], [3790, 380]],
    enemies: [{ x: 350, y: 450, r: 120, e: '🔥' }, { x: 4300, y: 430, r: 100, e: '🔥' }, { x: 1100, y: 300, r: 100, e: '☄️', fly: 1 }, { x: 1950, y: 300, r: 120, e: '☄️', fly: 1 },
      { x: 2750, y: 260, r: 120, e: '☄️', fly: 1 }, { x: 3600, y: 280, r: 100, e: '☄️', fly: 1 }],
    cps: [{ x: 1300, y: 380 }, { x: 2100, y: 380 }, { x: 2950, y: 400 }, { x: 3750, y: 420 }],
    quips: ['This star is HUGE!', 'So floaty!', 'Hold on to your helmet!', 'Red giants are so dramatic!'],
    facts: ['UY Scuti is a red hypergiant, one of the biggest stars we know.', 'It is over 1,000 times wider than our Sun!', 'It is about 9,500 light-years away. Stay low when the stellar wind blows!'] },
  { name: 'Stephenson 2-18', bg: 'steph', emoji: '⭐', gravityText: '15%', g: 1500, jump: 820, width: 4700, need: 7, itemE: '⭐', itemName: 'star dust', hazard: 'flare rocks',
    sky: ['#1a0600', '#c85a14'], pc: ['#5a2a10', '#ffb347'], start: { x: 80, y: 450 }, wh: { x: 4400, y: 430 },
    plats: [F(0, 450, 560, 70), F(740, 420, 160), M(1080, 400, 140, 0, 80, 1.2), F(1380, 340, 160), M(1700, 380, 130, 110, 0, 1.1), F(2080, 420, 170), F(2420, 360, 150),
      M(2750, 350, 130, 0, 90, 1.3), F(3090, 400, 160), M(3430, 380, 130, 120, 0, 1.2), F(3800, 420, 170), F(4130, 430, 500)],
    items: [[810, 380], [1450, 300], [2150, 380], [2490, 320], [3160, 360], [3880, 380], [4250, 390]],
    enemies: [{ x: 2165, y: 420, r: 60, e: '👹' }, { x: 4300, y: 430, r: 120, e: '👹' }, { x: 1250, y: 230, r: 120, e: '☄️', fly: 1 }, { x: 2300, y: 250, r: 140, e: '☄️', fly: 1 }, { x: 3300, y: 260, r: 140, e: '☄️', fly: 1 }],
    cps: [{ x: 800, y: 420 }, { x: 1450, y: 340 }, { x: 2480, y: 360 }, { x: 3150, y: 400 }, { x: 3850, y: 420 }],
    quips: ['This star is even bigger!', 'Light takes HOURS to go around it!', 'I\'m a tiny dot!', 'Fireballs! Run!'],
    facts: ['Stephenson 2-18 is a red supergiant, one of the largest stars ever found.', 'It is so big that light would need hours to travel once around it!', 'It lives in a star cluster about 19,000 light-years away. Dodge the flares!'] },
  { name: 'Sagittarius A*', bg: 'sgr', emoji: '🕳️', gravityText: 'PULLING', g: 1800, jump: 800, width: 4700, need: 7, itemE: '💫', itemName: 'light bits', hazard: 'pull rocks',
    sky: ['#000000', '#0a0418'], pc: ['#3a3350', '#9a8fcf'], start: { x: 80, y: 450 }, wh: { x: 4400, y: 430 },
    plats: [F(0, 450, 520, 70), F(700, 420, 150), F(1030, 390, 140), M(1350, 380, 130, 0, 80, 1.2), F(1650, 350, 150), F(1980, 400, 150), M(2340, 380, 130, 110, 0, 1.1),
      F(2700, 340, 150), F(3030, 390, 150), M(3360, 370, 130, 0, 90, 1.3), F(3660, 400, 160), F(4000, 430, 600)],
    items: [[775, 380], [1100, 350], [1725, 310], [2055, 360], [2775, 300], [3105, 350], [3740, 360]],
    enemies: [{ x: 300, y: 450, r: 120, e: '👾' }, { x: 3740, y: 400, r: 50, e: '👾' }, { x: 4300, y: 430, r: 120, e: '👾' }, { x: 1500, y: 230, r: 120, e: '🛸', fly: 1 },
      { x: 2500, y: 240, r: 150, e: '🛸', fly: 1 }, { x: 3500, y: 250, r: 150, e: '🛸', fly: 1 }],
    cps: [{ x: 760, y: 420 }, { x: 1090, y: 390 }, { x: 1700, y: 350 }, { x: 2760, y: 340 }, { x: 3720, y: 400 }],
    quips: ['Careful, black hole!', 'Spaghettification? No thanks!', 'The pull is strong!', 'Even light can\'t escape!'],
    facts: ['Sagittarius A* is the giant black hole at the center of our Milky Way galaxy.', 'It is about 4 million times heavier than our Sun!', 'Nothing, not even light, can escape a black hole once it gets too close. It will pull you left and right!'] },
];
// Low-flying enemies sweep across at head height: crouch (Down/S) or jump to dodge. [x, y (= platform top - 80), range, speed]
const LOWS = {
  'Jupiter': { e: '⛈️', list: [[400, 370, 150, 1], [1830, 370, 100, 1], [3070, 370, 110, 1.1], [4000, 370, 150, 1.1]] },
  'The Sun': { e: '☄️', list: [[500, 370, 130, 1.1], [1420, 370, 110, 1.15], [2230, 370, 100, 1.15], [3010, 370, 100, 1.2], [3900, 370, 150, 1.2]] },
  'UY Scuti': { e: '☄️', list: [[920, 340, 70, 1.2], [1740, 350, 70, 1.2], [2540, 250, 70, 1.25], [3360, 270, 70, 1.25], [4300, 350, 150, 1.3]] },
  'Stephenson 2-18': { e: '☄️', list: [[1460, 260, 50, 1.25], [2495, 280, 40, 1.3], [3170, 320, 50, 1.3], [3885, 340, 60, 1.3], [4300, 350, 140, 1.35]] },
  'Sagittarius A*': { e: '🛸', list: [[2775, 260, 40, 1.2], [3105, 310, 40, 1.2], [4300, 350, 150, 1.25]] },
};
for (const [n, d] of Object.entries(LOWS)) {
  const lv = LEVELS.find(l => l.name === n);
  for (const [x, y, r, sp] of d.list) lv.enemies.push({ x, y, r, e: d.e, fly: 1, low: sp });
  lv.hint = lv.hint || 'Crouch (Down or S) under the low flyers!';
}
// Sagittarius A*: pitch black. Previews flash the next danger for 2 seconds, then it goes dark again.
{
  const sg = LEVELS.find(l => l.name === 'Sagittarius A*');
  Object.assign(sg, { dark: true, hint: 'Pitch black! Watch the flashes: they show what is coming.',
    wells: [{ x: 1890, y: 470, r: 150 }, { x: 2940, y: 470, r: 150 }, { x: 3910, y: 470, r: 150 }], wellPull: 600, lightR: 175, pullAmp: 100, warpSlow: .65, rockRate: .3,
    warps: [{ x0: 1250, x1: 1650 }, { x0: 3300, x1: 3700 }] });
  sg.plats.forEach((p, i) => { if ((p.x === 1650 || p.x === 2700 || p.x === 3660) && !p.mx) p.van = { per: 4, ph: i * 1.3, on: .75 }; });
  for (const [x, y] of [[2400, 300], [3300, 280], [4200, 300]]) sg.enemies.push({ x, y, r: 100, e: '', fly: 1, eater: 1 });
}
// Jupiter has no ground: Ayaan flies through clouds, hold Space to rise. The Great Red Spot is the last big part.
const FLYING_JUPITER = false;   // set to true for the flying Jupiter (Great Red Spot) version
if (FLYING_JUPITER) {
  const jup = LEVELS.find(l => l.name === 'Jupiter');
  let seed = 20261221; const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, rr2 = (a, b) => a + R() * (b - a);
  const GRS0 = 9000, EYE0 = 11800, EYE1 = 12700, END = 15800;
  let peaks = [], foes = [], sparks = [], k = 0, x = 900;
  const cps = [{ x: 3200, y: 270 }, { x: 6800, y: 270 }, { x: GRS0, y: 270 }, { x: EYE0, y: 270 }, { x: EYE1 + 300, y: 270 }];
  while (x < END - 500) {
    if (x > EYE0 - 300 && x < EYE1 + 300) { x += 300; continue; }          // the calm eye: nothing in the way
    const sect = x < 5200 ? 0 : x < GRS0 ? 1 : x < EYE0 ? 2 : 3, gap = [260, 230, 215, 195][sect], cy = rr2(190, 350), kind = R();
    if (kind < .6) {                                                      // a gate: peak below + hanging cloud above, fly through the gap
      peaks.push({ x, w: 230, h: H - (cy + gap / 2), from: 'bottom' }, { x, w: 230, h: cy - gap / 2, from: 'top' });
      sparks.push([x, cy]);
    } else if (kind < .8) { for (let i = 0; i < 3; i++) peaks.push({ x: x + i * 150, w: 220, h: rr2(170, 300), from: 'bottom' }); }   // a mountain range
    else { for (let i = 0; i < 2; i++) peaks.push({ x: x + i * 170, w: 230, h: rr2(150, 270), from: 'top' }); }                       // hanging storm clouds
    if (sect >= 1 && R() < .65) foes.push({ x: x + rr2(260, 340), y: rr2(140, 400), r: 0, e: '⛈️', fly: 1 });
    x += rr2(450, 580) - sect * 40; k++;
  }
  for (let i = 0; i < 6; i++) sparks.push([EYE0 + 120 + i * 130, 270 + Math.sin(i * 1.7) * 90]);   // the eye is full of sparks
  const near = o => cps.some(c => o.x > c.x - 250 && o.x < c.x + 300);
  peaks = peaks.filter(o => !near(o)); foes = foes.filter(o => !near(o));
  const winds = [], dirs = [{ l: 'DOWNDRAFT ↓', ax: 0, ay: 650 }, { l: 'UPDRAFT ↑', ax: 0, ay: -650 }, { l: 'HEADWIND ←', ax: -120, ay: 0 }, { l: 'TAILWIND →', ax: 110, ay: 0 }];
  let wi = 0; for (let wx = GRS0 + 300; wx < EYE0 - 400; wx += 800) winds.push({ x0: wx, x1: wx + 450, label: dirs[wi % 4].l, ax: dirs[wi % 4].ax, ay: dirs[wi++ % 4].ay });
  for (let wx = EYE1 + 600; wx < END - 500; wx += 650) winds.push({ x0: wx, x1: wx + 400, label: dirs[wi % 4].l, ax: dirs[wi % 4].ax, ay: dirs[wi++ % 4].ay });
  Object.assign(jup, { flight: true, gravityText: 'FLYING', width: END + 500, need: 5, speed: 250, grs0: GRS0, eye0: EYE0, eye1: EYE1,
    start: { x: 150, y: 270 }, wh: { x: END, y: 345 }, plats: [], peaks, winds, items: sparks, enemies: foes, cps,
    hint: 'No ground here! Hold SPACE to fly up, let go to sink. LEFT to fly back, RIGHT to speed up. Collect 5 sparks!',
    quips: ['Whoa, I am flying!', 'Cloud mountains!', 'Is that the Great Red Spot?', 'Hold on tight!'],
    facts: jup.facts.slice(0, 2).concat(['Jupiter has no ground, only clouds. Ayaan has to FLY through its giant storm, the Great Red Spot!']) });
}
const PLANETS = ['Mars', 'Venus', 'Saturn', 'Jupiter', 'The Sun', 'UY Scuti', 'Stephenson 2-18', 'Sagittarius A*', 'Dark Matter'];

// ---------- state ----------
const START_ATOMS = 15, CONTINUE_COST = 5, CONTINUE_SECS = 10;
const GAMEOVER_RESTART = 'game';   // 'game' = back to Mars after Game Over; 'level' = restart the current level
let flightFail = 0, spots = [], darkCv = null, darkCtx = null, pickups = [], paused = false, atoms = START_ATOMS, go = null, showers = [], showerT = 2;
let state = 'title', lvl = 0, L = LEVELS[0], t = 0, shake = 0, deaths = 0, camX = 0, collected = 0, factIdx = 0, warp = 0, nextMsg = 0, msgT = 0, lt = 0;
let hero, plats = [], items = [], enemies = [], cps = [], cp = { x: 80, y: 450 }, drops = [], rocks = [], strikes = [], windDir = 1, parts = [], texts = [], bgd = {}, fly = null;

function newHero() {
  hero = { lightMul: 1, hh: 70, crouch: false, x: cp.x, y: cp.y, vx: 0, vy: 0, kb: 0, face: 1, hp: 3, inv: 0, dead: false, dt: 0, rot: 0, on: null, coy: 0, buf: 0, jp: false, jumping: false, walk: 0, say: '', sayT: 0 };
}
function showFact(i) { factIdx = i; state = 'fact'; sfx.win(); }
function startLevel(i) {
  lvl = i; L = LEVELS[i]; state = 'play';
  plats = L.plats.map(p => ({ ...p, bx: p.x, by: p.y, dx: 0, dy: 0 }));
  items = L.items.map(([x, y]) => ({ x, y, got: false, ph: rnd(0, 6) }));
  enemies = L.enemies.map(e => ({ ...e, ox: e.x, cx: e.x, cy: e.y, dead: false, ph: rnd(0, 6), vx: 0, vy: 0, rot: 0 }));
  cps = L.cps.map(c => ({ ...c, on: false })); cp = { x: L.start.x, y: L.start.y }; pickups = []; flightFail = 0; spots = L.dark ? buildSpots() : [];
  collected = 0; drops = []; rocks = []; strikes = []; showers = []; showerT = 2; parts = []; texts = []; camX = 0; warp = 0; nextMsg = 0; lt = 0;
  newHero(); genBG(); hero.inv = 1; say(L.hint || 'Press SPACE to jump over gaps!', 3.5);
}
function buildSpots() {
  const out = [], add = (x, y, r, kind) => out.push({ x, y, r, kind, seen: false, tp: 0 });
  for (const e of L.enemies) { if (e.low) add(e.x, e.y, e.r + 80, 'flyer'); else if (e.eater) add(e.x, e.y, 150, 'eater'); }
  for (const w of L.wells || []) add(w.x, w.y - 90, w.r + 30, 'well');
  for (const z of L.warps || []) add((z.x0 + z.x1) / 2, 330, (z.x1 - z.x0) / 2 + 40, 'warp');
  for (const q of plats) if (q.van) add(q.x + q.w / 2, q.y, q.w / 2 + 80, 'plat');
  const sp = plats.map(q => ({ a: q.bx - q.mx, b: q.bx + q.w + q.mx })).sort((u, v) => u.a - v.a); let reach = sp[0].b;
  for (const q of sp) { if (q.a > reach + 140) add((reach + q.a) / 2, GY - 40, (q.a - reach) / 2 + 70, 'gap'); reach = Math.max(reach, q.b); }
  return out.sort((u, v) => u.x - v.x);
}
function spawnAtoms(x, y, n) {
  for (let i = 0; i < n; i++) pickups.push({ x, y, vx: rnd(-220, 220), vy: rnd(-300, -80), age: 0, ph: rnd(0, 6) });
  burst(x, y, 14, ['#7df9ff', '#b57bff', '#fff']);
}
function say(s, d = 1.8) { hero.say = s; hero.sayT = d; }
function floatText(x, y, s, c = '#fff') { texts.push({ x, y, s, c, t: 0 }); }
function burst(x, y, n, cols) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = rnd(80, 380); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: rnd(.4, 1), size: rnd(4, 9), c: pick(cols), rot: 0, g: 800 }); }
}

// ---------- world play ----------
const hit = (h, p) => h.x - 17 < p.x + p.w && h.x + 17 > p.x && h.y - (h.hh || 70) < p.y + p.h && h.y > p.y;

function hurt(fromX) {
  const h = hero;
  if (h.inv > 0 || h.dead || state !== 'play') return;
  h.hp--; h.inv = 1.4; h.kb = (h.x < fromX ? -1 : 1) * 380; h.vy = -380; shake = 10; sfx.ouch();
  burst(h.x, h.y - 40, 10, ['#ff4d4d', '#ffd93d']);
  if (h.hp <= 0) die(); else say(pick(['Ouch!', 'My toes!', 'Hey, rude!', 'That tickles!']), 1);
}
function die() {
  const h = hero; h.dead = true; h.dt = 0; deaths++; h.vy = -900; h.vx = (h.x - camX < W / 2 ? 1 : -1) * 350; h.kb = 0; shake = 18; sfx.fall();
  say(pick(['NOOOOOOO!', 'I\'M DEAAAAD!', 'TELL MY MOM I LOVE HERRR!', 'AAAAAAAAH!']), 2.4);
}
function respawn() {
  const h = hero; h.hp = 3; h.dead = false; h.x = cp.x; h.y = cp.y; h.vx = h.vy = h.kb = 0; h.rot = 0; h.inv = 2; h.on = null;
  drops = []; rocks = []; strikes = []; showers = []; showerT = 2; say('I\'m back!', 1.4);
  for (const sp of spots) if (sp.x > cp.x) { sp.seen = false; sp.tp = 0; }
}
function fallPit() {
  const h = hero; h.hp--; sfx.ouch(); shake = 8;
  if (h.hp <= 0) { deaths++; h.dead = true; h.vx = h.vy = 0; gameOver('world'); return; }
  h.x = cp.x; h.y = cp.y; h.vx = h.vy = h.kb = 0; h.inv = 1.5; say(pick(['Whoa!', 'Gravity, no thanks!', 'Oops!']), 1.2);
}
function gameOver(kind) { go = { kind, t: CONTINUE_SECS, msg: 0 }; state = 'gameover'; }
function doContinue() {
  if (!go) return;
  if (atoms < CONTINUE_COST) { go.msg = 1.2; sfx.ouch(); return; }
  atoms -= CONTINUE_COST; sfx.flag();
  if (go.kind === 'world') { state = 'play'; respawn(); } else if (go.kind === 'dm') { state = 'dm'; restartDM(); } else { state = 'fly'; restartFlight(); }
  go = null;
}
function restartFlight() { const f = fly; f.dead = false; f.hp = 3; f.p = f.ck * f.dur; f.objs = []; f.bul = []; f.inv = 2; f.x = 140; f.y = H / 2; f.spawn = 1.5; f.say = 'Okay, one more try!'; f.sayT = 2; }
function restartGame() { go = null; atoms = START_ATOMS; story = { total: 0, per: {} }; dm = null; deaths = 0; paused = false; if (GAMEOVER_RESTART === 'level') { startLevel(lvl); } else showFact(0); }
function enterWormhole() { if (state !== 'play') return; state = 'warp'; warp = 0; sfx.warp(); }

function updatePlay(dt) {
  const h = hero;
  const inWarp = (L.warps || []).some(z => h.x > z.x0 && h.x < z.x1), hdt = inWarp ? dt * (L.warpSlow || .5) : dt;   // time slows for Ayaan near the black hole
  for (const q of plats) if (q.van) { const c = (t + q.van.ph) % q.van.per; q.off = c > q.van.per * q.van.on; q.blink = !q.off && c > q.van.per * q.van.on - .8; }
  if (L.dark && !h.dead) for (const sp of spots) if (!sp.seen && h.x > sp.x - 560 && h.x < sp.x + 60) { sp.seen = true; sp.tp = .001; snd('sine', 300, 700, .25, .05); }
  for (const sp of spots) if (sp.tp > 0) { sp.tp += dt; if (sp.tp > 2) sp.tp = 0; }
  h.sayT -= dt; h.inv -= dt;
  for (const p of plats) if (p.mx || p.my) {
    const s = Math.sin(t * p.sp + p.ph), nx = p.bx + s * p.mx, ny = p.by + s * p.my; p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
  }
  // weather & hazards
  let wind = 0;
  const hz = L.hazard.split(' ');
  const zone = (L.zones || []).find(z => h.x >= z.x0 && h.x < z.x1) || L, gv = zone.g, jv = zone.j || L.jump;
  if (hz.includes('dust')) {
    const ws = L.windStart || 10, spd = L.windSpeed || 150, ph = lt < ws ? 0 : (lt - ws) % 9, cyc = Math.floor((lt - ws) / 9);
    if (lt >= ws && ph >= 5 && ph < 6 && !nextMsg) { nextMsg = 1; floatText(camX + W / 2, 140, L.windName || 'DUST STORM COMING!', '#fff'); sfx.ouch(); }
    if (ph < 5) nextMsg = 0;
    if (lt >= ws && ph >= 6) { wind = (cyc % 2 ? -1 : 1) * spd; windDir = cyc % 2 ? -1 : 1; }
    hero.windNow = lt >= ws && ph >= 6;
  }
  if (hz.includes('pull')) wind = Math.sin(lt * .9) * (L.pullAmp || 150);
  if (hz.includes('rain') && lt > 3) {
    showerT -= dt;
    if (showerT <= 0 && showers.length < 2) {
      showerT = 4.5; const cx = clamp(h.x + rnd(-150, 300), camX + 150, camX + W - 150);
      showers.push({ x0: cx - 140, x1: cx + 140, warn: 2, on: 0, dur: 3 }); sfx.warn();
    }
  }
  for (const sh of showers) {
    if (sh.warn > 0) sh.warn -= dt;
    else { sh.on += dt; if (Math.random() < dt * 30) drops.push({ x: rnd(sh.x0, sh.x1), y: -20, vy: 520 }); }
  }
  showers = showers.filter(sh => sh.on < sh.dur);
  if (hz.includes('rocks') && lt > 3 && Math.random() < dt * (L.rockRate || .55)) rocks.push({ x: rnd(camX + 40, camX + W - 40), y: -60, warn: 1, vy: 0, r: 26, rot: 0 });
  if (hz.includes('bolt') && lt > 3 && Math.random() < dt * .6) strikes.push({ type: 'bolt', x: clamp(h.x + rnd(-260, 260), 30, L.width - 30), y: GY, warn: .9, on: 0, dur: .3 });
  if (L.fz && hero.fly && Math.random() < dt * 1.3) strikes.push({ type: 'bolt', x: clamp(h.x + rnd(-200, 360), L.fz.x0, L.fz.x1), y: GY, warn: .9, on: 0, dur: .3 });
  if (hz.includes('flare') && lt > 3 && Math.random() < dt * .7) {
    const near = plats.filter(p => p.x < h.x + 320 && p.x + p.w > h.x - 320);
    if (near.length) { const p = pick(near), x = rnd(Math.max(p.x + 20, h.x - 320), Math.min(p.x + p.w - 20, h.x + 320)); if (x > p.x) strikes.push({ type: 'flare', x, y: p.y, warn: .9, on: 0, dur: .7, p }); }
  }
  if (!h.dead) {
    const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD, jump = keys.ArrowUp || keys.KeyW || keys.Space;
    const mx = (right ? 1 : 0) - (left ? 1 : 0);
    const down = keys.ArrowDown || keys.KeyS;
    if (down && (h.on || h.crouch)) h.crouch = true;
    else if (h.crouch) { h.hh = 70; if (!plats.some(p => !p.off && hit(h, p))) h.crouch = false; }   // only stand up if there is room
    h.hh = h.crouch ? 38 : 70;
    if (mx) { h.face = mx; h.walk += hdt * 14; }
    if (h.on && (h.on.dx || h.on.dy)) { h.x += h.on.dx; h.y += h.on.dy; }
    if (jump && !h.jp) h.buf = .12; h.jp = jump; h.buf -= hdt; h.coy -= hdt;
    const fz = L.fz && h.x > L.fz.x0 && h.x < L.fz.x1 && !h.dead; if (fz && !h.fly) { h.vy = Math.min(h.vy, 0); say('The Great Red Spot! Hold SPACE to fly!', 2.4); }
    h.fly = !!fz; if (fz) { h.coy = 0; h.buf = 0; h.crouch = false; h.jumping = false; }
    if (h.buf > 0 && h.coy > 0) { h.vy = -jv; h.buf = 0; h.coy = 0; h.jumping = true; sfx.jump(); }
    if (!fz && !jump && h.vy < -jv * .45 && h.jumping) h.vy = -jv * .45;
    if (fz) { h.vy = clamp(h.vy + ((jump ? -1700 : 900) + Math.sin(t * 1.3 + h.x * .004) * 450) * hdt, -380, 420); wind = Math.sin(t * .7) * 150; }
    else h.vy = Math.min(1100, h.vy + gv * hdt);
    for (const w of (L.wells || [])) {   // gravity wells pull Ayaan toward their centre
      const dx = w.x - h.x, dy = w.y - (h.y - 35), d = Math.hypot(dx, dy) || 1;
      if (d < w.r) { const f = (1 - d / w.r) * (L.wellPull || 1000); h.vy += dy / d * f * hdt; h.kb += dx / d * f * .35 * hdt; }
    }
    const vx = mx * (h.crouch ? 130 : 290) + h.kb + wind * (h.on ? .6 : 1); h.kb *= .9;
    h.x += vx * hdt;
    for (const p of plats) if (!p.off && hit(h, p)) { if (vx > 0 || (vx === 0 && h.x < p.x + p.w / 2)) h.x = p.x - 17; else h.x = p.x + p.w + 17; }
    h.y += h.vy * hdt; h.on = null;
    if (fz) { if (h.y < 90) { h.y = 90; h.vy = Math.max(0, h.vy); } if (h.y > H - 20) { h.y = H - 20; h.vy = Math.min(0, h.vy); } }
    for (const p of plats) if (!p.off && hit(h, p)) {
      if (h.vy >= 0) { h.y = p.y; h.vy = 0; h.on = p; h.coy = .1; h.jumping = false; } else { h.y = p.y + p.h + h.hh; h.vy = 0; }
    }
    h.x = clamp(h.x, 20, L.width - 20);
    if (h.y > H + 200) fallPit();
  } else {
    h.vy += 1500 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += dt * 10; h.dt += dt;
    if (h.dt > 2.4) gameOver('world');
  }
  // camera
  camX += (clamp(h.x - W * .4, 0, L.width - W) - camX) * Math.min(1, dt * 6);
  // checkpoints & items & wormhole
  for (const c of cps) if (!c.on && h.x > c.x && !h.dead) { c.on = true; cp = { x: c.x, y: c.y }; floatText(c.x, c.y - 120, 'Checkpoint!', '#7CFC00'); sfx.flag(); }
  for (const a of pickups) {
    a.age += dt;
    const dx = h.x - a.x, dy = (h.y - 40) - a.y, d = Math.hypot(dx, dy) || 1;
    if (a.age < .35) { a.x += a.vx * dt; a.y += a.vy * dt; a.vx *= .94; a.vy *= .94; }
    else if (!h.dead) { const sp = 380 + Math.max(0, 300 - d); a.x += dx / d * sp * dt; a.y += dy / d * sp * dt; }   // atoms zoom toward Ayaan
    if (!h.dead && d < 30 && a.age > .2) { a.got = true; atoms++; sfx.atom(); burst(a.x, a.y, 6, ['#7df9ff', '#fff', '#b57bff']); floatText(h.x, h.y - 110, '+1', '#7df9ff'); }
  }
  pickups = pickups.filter(a => !a.got);
  for (const it of items) if (!it.got && !h.dead && Math.hypot(it.x - h.x, it.y - (h.y - 35)) < 36) {
    it.got = true; collected++; addStory(); sfx.coin(); burst(it.x, it.y, 8, ['#fff', '#ffd93d']);
    floatText(it.x, it.y - 30, collected + '/' + L.need, '#ffd93d'); if (collected === L.need) { say('Wormhole unlocked!', 2.2); }
  }
  if (!h.dead && Math.abs(h.x - L.wh.x) < 55 && Math.abs(h.y - L.wh.y) < 100) {
    if (collected >= L.need) enterWormhole();
    else if (t - msgT > 1.5) { msgT = t; floatText(L.wh.x, L.wh.y - 170, 'Need ' + (L.need - collected) + ' more ' + L.itemName + '!', '#fff'); }
  }
  // enemies
  for (const e of enemies) {
    if (e.dead) { e.vy += 1500 * dt; e.cx += e.vx * dt; e.cy += e.vy * dt; e.rot += dt * 14; continue; }
    if (e.eater) {
      if (Math.abs(h.x - e.ox) < 520 && !h.dead) { e.cx += Math.sign(h.x - e.cx) * 85 * dt; e.cy = clamp(e.cy + ((h.y - 50) - e.cy) * Math.min(1, dt * .9), 120, 430); }
      else { e.cx += (e.ox - e.cx) * Math.min(1, dt); e.cy += (e.y - e.cy) * Math.min(1, dt); }
    } else { e.cx = e.ox + Math.sin(t * (e.low ? 1.4 * e.low : e.fly ? 1.1 : .9) + e.ph) * e.r; e.cy = e.fly ? e.y + Math.sin(t * 2 + e.ph) * (e.low ? 6 : 40) : e.y; }
    const cy = e.fly ? e.cy : e.cy - 28;
    if (!h.dead && Math.abs(h.x - e.cx) < 17 + 26 && h.y - h.hh < cy + 26 && h.y > cy - 26) {
      if (h.vy > 150 && h.y < cy + 5) { e.dead = true; e.vy = -500; e.vx = rnd(-200, 200); h.vy = -jv * .7; h.jumping = false; sfx.boing(); spawnAtoms(e.cx, cy, 2); floatText(e.cx, cy - 75, 'ATOMS!', '#7df9ff'); floatText(e.cx, cy - 40, pick(['BOING!', 'SPLAT!', 'BONK!', 'POOF!']), '#ffd93d'); burst(e.cx, cy, 10, ['#fff', '#ffd93d']); if (Math.random() < .3) say(pick(L.quips)); }
      else hurt(e.cx);
    }
  }
  let drain = 0;   // light-eaters shrink Ayaan's spotlight when they get close
  for (const e of enemies) if (e.eater && !e.dead) drain = Math.max(drain, clamp(1 - Math.hypot(h.x - e.cx, (h.y - 40) - e.cy) / 200, 0, 1));
  h.lightMul += ((1 - .6 * drain) - h.lightMul) * Math.min(1, dt * 4);
  // vents
  for (const v of (L.vents || [])) {
    const c = (t + v.ph) % v.per; v.on = c < v.per * .4; v.warn = !v.on && c > v.per * .4 + (v.per * .6 - .8);
    if (v.on && !h.dead && Math.abs(h.x - v.x) < 17 + 24 && h.y > v.y - 150 && h.y - h.hh < v.y) hurt(v.x);
  }
  // rain
  for (const d of drops) {
    d.y += d.vy * dt;
    for (const p of plats) if (d.x > p.x && d.x < p.x + p.w && d.y > p.y && d.y < p.y + p.h) { d.dead = true; if (p.y > 0) burst(d.x, p.y, 2, ['#b6ff3b']); break; }
    if (!h.dead && Math.abs(d.x - h.x) < 17 + 3 && d.y > h.y - h.hh && d.y < h.y) { d.dead = true; hurt(d.x); }
  }
  drops = drops.filter(d => !d.dead && d.y < H + 30 && d.x > camX - 80 && d.x < camX + W + 80);
  // falling space rocks
  for (const r of rocks) {
    r.rot += dt * 3;
    if (r.warn > 0) { r.warn -= dt; continue; }
    r.vy = Math.min(560, r.vy + 900 * dt); r.y += r.vy * dt;
    for (const p of plats) if (r.x > p.x - 10 && r.x < p.x + p.w + 10 && r.y + r.r > p.y && r.y - r.r < p.y + p.h) { r.dead = true; burst(r.x, r.y, 10, ['#b9a98f', '#8a7a64']); shake = Math.max(shake, 5); break; }
    if (!h.dead && Math.hypot(r.x - h.x, r.y - (h.y - 35)) < r.r + 20) { r.dead = true; hurt(r.x); }
  }
  rocks = rocks.filter(r => !r.dead && r.y < H + 80);
  for (const k of strikes) {
    if (k.p) k.y = k.p.y;
    if (k.warn > 0) { k.warn -= dt; if (k.warn <= 0) { sfx.boom(); shake = Math.max(shake, 4); } continue; }
    k.on += dt;
    const hitX = Math.abs(h.x - k.x) < (k.type === 'bolt' ? 39 : 43), inY = k.type === 'bolt' ? true : (h.y > k.y - 170 && h.y - h.hh < k.y);
    if (hitX && inY && !h.dead && k.on < k.dur) hurt(k.x);
  }
  strikes = strikes.filter(k => k.on < k.dur);
}

const windAt = x => (L.winds || []).find(z => x > z.x0 && x < z.x1) || null;
function peakTri(p) { return p.from === 'bottom' ? [p.x - p.w / 2, H + 6, p.x, H - p.h, p.x + p.w / 2, H + 6] : [p.x - p.w / 2, -6, p.x, p.h, p.x + p.w / 2, -6]; }
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, u = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return Math.hypot(px - (ax + u * dx), py - (ay + u * dy)); }
function circleHitsPeak(cx, cy, r, p) {
  if (Math.abs(cx - p.x) > p.w / 2 + r) return false;
  const [ax, ay, bx, by, qx, qy] = peakTri(p), sg = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = sg(cx, cy, ax, ay, bx, by), d2 = sg(cx, cy, bx, by, qx, qy), d3 = sg(cx, cy, qx, qy, ax, ay);
  const inside = !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  return inside || segDist(cx, cy, ax, ay, bx, by) < r || segDist(cx, cy, bx, by, qx, qy) < r || segDist(cx, cy, qx, qy, ax, ay) < r;
}
function updateFlight(dt) {   // Jupiter: Ayaan flies. Hold Space to rise, let go to sink. The level scrolls by itself.
  const h = hero, wz = windAt(h.x), calm = h.x > L.eye0 && h.x < L.eye1;
  h.sayT -= dt; h.inv -= dt;
  if (!h.dead) {
    const up = keys.Space || keys.ArrowUp || keys.KeyW;
    h.vy = clamp(h.vy + ((up ? -1800 : 1000) + (wz ? wz.ay : 0)) * dt, -400, 460); h.y += h.vy * dt;
    if (h.y < 34) { h.y = 34; h.vy = Math.max(0, h.vy); } if (h.y > H - 34) { h.y = H - 34; h.vy = Math.min(0, h.vy); }
    const bk = keys.ArrowLeft || keys.KeyA, fw = keys.ArrowRight || keys.KeyD;   // Left = fly back to grab a missed spark, Right = speed up
    h.x += (flightFail > 0 ? 0 : (bk ? -L.speed * .8 : fw ? L.speed * 1.4 : L.speed) + (wz ? wz.ax : 0)) * dt; h.x = Math.max(h.x, 100, camX + 40);
    if (h.inv <= 0) for (const pk of L.peaks) if (Math.abs(pk.x - h.x) < 200 && circleHitsPeak(h.x, h.y, 22, pk)) { hurt(pk.x); h.vy = pk.from === 'bottom' ? -420 : 420; break; }
  } else {
    h.vy += 1500 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += dt * 10; h.dt += dt;
    if (h.dt > 2.4) gameOver('world');
  }
  camX += (clamp(h.x - W * .28, 0, L.width - W) - camX) * Math.min(1, dt * 8);
  for (const c of cps) if (!c.on && h.x > c.x && !h.dead) { c.on = true; cp = { x: c.x, y: c.y }; floatText(c.x, 120, 'Checkpoint!', '#7CFC00'); sfx.flag(); if (c.x === L.eye0) floatText(c.x + 200, 190, 'The calm eye of the storm. Collect the sparks!', '#fff'); }
  for (const it of items) if (!it.got && !h.dead && Math.hypot(it.x - h.x, it.y - h.y) < 40) {
    it.got = true; collected++; addStory(); sfx.coin(); burst(it.x, it.y, 8, ['#fff', '#ffd93d']); floatText(it.x, it.y - 30, collected + '/' + L.need, '#ffd93d'); if (collected === L.need) say('Wormhole unlocked!', 2.2);
  }
  for (const a of pickups) {   // atoms zoom toward Ayaan
    a.age += dt; const dx = h.x - a.x, dy = h.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (a.age < .35) { a.x += a.vx * dt; a.y += a.vy * dt; a.vx *= .94; a.vy *= .94; } else if (!h.dead) { const sp = 380 + Math.max(0, 300 - d); a.x += dx / d * sp * dt; a.y += dy / d * sp * dt; }
    if (!h.dead && d < 30 && a.age > .2) { a.got = true; atoms++; sfx.atom(); burst(a.x, a.y, 6, ['#7df9ff', '#fff', '#b57bff']); floatText(h.x, h.y - 60, '+1', '#7df9ff'); }
  }
  pickups = pickups.filter(a => !a.got);
  for (const e of enemies) {   // storm clouds
    if (e.dead) { e.vy += 1500 * dt; e.cx += e.vx * dt; e.cy += e.vy * dt; e.rot += dt * 14; continue; }
    e.cx = e.ox + Math.sin(t * .9 + e.ph) * 40; e.cy = e.y + Math.sin(t * 1.6 + e.ph) * 60;
    if (!h.dead && Math.hypot(h.x - e.cx, h.y - e.cy) < 52) {
      if (h.vy > 80 && h.y < e.cy - 8) { e.dead = true; e.vy = -500; e.vx = rnd(-200, 200); h.vy = -380; sfx.boing(); spawnAtoms(e.cx, e.cy, 2); floatText(e.cx, e.cy - 60, 'ATOMS!', '#7df9ff'); }
      else hurt(e.cx);
    }
  }
  enemies = enemies.filter(e => !e.dead || e.cy < H + 200);
  if (h.x > 4000 && !calm && !h.dead && Math.random() < dt * (h.x > L.grs0 ? .9 : .55)) strikes.push({ type: 'bolt', x: h.x + rnd(260, 520), y: H, warn: 1, on: 0, dur: .3 });
  for (const k of strikes) { if (k.warn > 0) { k.warn -= dt; if (k.warn <= 0) { sfx.boom(); shake = Math.max(shake, 4); } continue; } k.on += dt; if (!h.dead && Math.abs(h.x - k.x) < 39 && k.on < k.dur) hurt(k.x); }
  strikes = strikes.filter(k => k.on < k.dur);
  if (!h.dead && h.x >= L.wh.x) {   // the storm gate at the end of the course
    if (collected >= L.need) enterWormhole();
    else if (flightFail <= 0) { flightFail = 2; floatText(h.x - 150, 200, 'Need ' + (L.need - collected) + ' more sparks! Going back a bit...', '#ffd93d'); }
  }
  if (flightFail > 0) { flightFail -= dt; if (flightFail <= 0) {   // go back to the last checkpoint and let the sparks from there on appear again
    h.x = cp.x; h.y = cp.y; h.vy = 0; camX = clamp(h.x - W * .28, 0, L.width - W); h.inv = 1.5;
    items.forEach(i => { if (i.x >= cp.x) i.got = false; }); collected = items.filter(i => i.got).length; strikes = [];
  } }
}
function updateWarp(dt) { warp += dt; if (warp > 1.4) { if (lvl === LEVELS.length - 1) startDMIntro(); else startFly(lvl); } }

// ---------- rocket flight ----------
function startFly(i) {
  state = 'fly'; parts = []; texts = [];
  fly = { from: i, to: i + 1, d: i, dur: Math.min(45, 20 + i * 3), p: 0, x: 140, y: H / 2, hp: 3, inv: 1.5, objs: [], bul: [], spawn: 1.2, atomT: 1.5, cd: 0, dead: false, dtm: 0, ck: 0, ex: 0, ey: 0, evx: 0, evy: 0, rot: 0, say: 'Hold on tight!', sayT: 2 };
  genBG();
}
function spawnObj() {
  const d = fly.d, r = Math.random(), sp = 260 + Math.min(d, 6) * 45;
  if (r < .6) { const rr = rnd(22, 44); fly.objs.push({ k: 'rock', x: W + 60, y: rnd(40, H - 40), vx: -sp * rnd(.8, 1.3), vy: rnd(-40, 40), r: rr, hp: rr > 34 ? 2 : 1, rot: 0, rv: rnd(-2, 2) }); }
  else if (r < .85) fly.objs.push({ k: 'comet', x: W + 60, y: rnd(40, H - 40), vx: -(520 + Math.min(d, 6) * 50), vy: rnd(-150, 150), r: 16, hp: 1, rot: 0, rv: 0 });
  else fly.objs.push({ k: 'junk', x: W + 60, y: rnd(80, H - 80), vx: -sp * .8, vy: 0, base: 0, r: 28, hp: 1, rot: 0, rv: 1, ph: rnd(0, 6) });
  const o = fly.objs[fly.objs.length - 1]; o.base = o.y;
}
function updateFly(dt) {
  const f = fly; f.sayT -= dt; f.inv -= dt;
  if (f.dead) {
    f.dtm += dt; f.evy += 1200 * dt; f.ex += f.evx * dt; f.ey += f.evy * dt; f.rot += dt * 12;
    if (f.dtm > 2.6) gameOver('fly');
    return;
  }
  f.p += dt;
  if (f.p >= f.dur) { sfx.win(); if (LEVELS[f.to]) showFact(f.to); else { state = 'end'; } return; }
  if (f.p > f.dur * .5 && f.ck < .5) { f.ck = .5; floatText(W / 2, 120, 'Checkpoint!', '#7CFC00'); sfx.flag(); }
  const mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), my = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  f.x = clamp(f.x + mx * 340 * dt, 60, 520); f.y = clamp(f.y + my * 340 * dt, 50, H - 50);
  f.cd -= dt; if ((keys.KeyX || keys.Space || mouse.down) && f.cd <= 0) { f.cd = .22; f.bul.push({ x: f.x + 50, y: f.y }); sfx.pew(); }
  f.atomT -= dt; if (f.atomT <= 0) { f.atomT = rnd(1.5, 2.6); f.objs.push({ k: 'atom', x: W + 40, y: rnd(60, H - 60), vx: -(200 + Math.min(f.d, 6) * 20), vy: 0, r: 16, hp: 1, rot: 0, rv: 0 }); }
  f.spawn -= dt; if (f.spawn <= 0) { spawnObj(); f.spawn = Math.max(.3, .95 - Math.min(f.d, 5) * .12) * rnd(.7, 1.2); }
  for (const b of f.bul) b.x += 800 * dt; f.bul = f.bul.filter(b => b.x < W + 40);
  for (const o of f.objs) {
    o.x += o.vx * dt; o.rot += o.rv * dt;
    if (o.k === 'junk') { o.ph += dt * 3; o.y = o.base + Math.sin(o.ph) * 60; } else o.y += o.vy * dt;
    if (o.k === 'atom') {
      if (!o.dead && Math.hypot(o.x - f.x, o.y - f.y) < o.r + 34) { o.dead = true; atoms++; sfx.atom(); burst(o.x, o.y, 6, ['#7df9ff', '#fff', '#b57bff']); floatText(o.x, o.y - 24, '+1', '#7df9ff'); }
      continue;
    }
    for (const b of f.bul) if (!b.dead && !o.dead && Math.hypot(b.x - o.x, b.y - o.y) < o.r + 8) {
      b.dead = true; o.hp--; burst(b.x, b.y, 4, ['#fff', '#ffd93d']);
      if (o.hp <= 0) { o.dead = true; sfx.boom(); burst(o.x, o.y, 14, ['#fff', '#ffd93d', '#ff9f1c']); floatText(o.x, o.y - 30, pick(['BOOM!', 'POW!', 'KABLOOEY!', 'ZAP!']), '#ffd93d'); }
    }
    if (!o.dead && f.inv <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < o.r * .85 + 26) {
      o.dead = true; f.hp--; f.inv = 1.3; shake = 12; sfx.ouch(); burst(f.x, f.y, 12, ['#ff4d4d', '#ffd93d']);
      if (f.hp <= 0) { f.dead = true; f.dtm = 0; deaths++; f.ex = f.x; f.ey = f.y; f.evx = 330; f.evy = -750; sfx.fall(); sfx.boom(); burst(f.x, f.y, 40, ['#fff', '#ffd93d', '#ff9f1c', '#ff4d4d']); f.say = pick(['NOOOOOO!', 'MY ROCKET!!', 'WAAAAAAH!']); f.sayT = 2.5; }
      else { f.say = pick(['Ouch!', 'Watch it!', 'Rude rock!']); f.sayT = 1; }
    }
  }
  f.bul = f.bul.filter(b => !b.dead); f.objs = f.objs.filter(o => !o.dead && o.x > -100);
}

// ---------- drawing helpers ----------
function circ(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function txt(s, x, y, size, col = '#fff', align = 'center', stroke = '#111') {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size / 5; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function emoji(e, x, y, size, rot = 0, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy);
  ctx.font = `${size}px ${EMO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(e, 0, 0); ctx.restore();
}
function wrap(s, x, y, maxW, lh, size, col = '#fff') {
  ctx.font = `bold ${size}px ${FONT}`; const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { const test = line + w + ' '; if (ctx.measureText(test).width > maxW && line) { txt(line.trim(), x, yy, size, col, 'center', 'rgba(0,0,0,.5)'); line = w + ' '; yy += lh; } else line = test; }
  txt(line.trim(), x, yy, size, col, 'center', 'rgba(0,0,0,.5)'); return yy;
}
function planetBody(name, x, y, r) {
  if (name === 'Sagittarius A*') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.35);
    const cols = ['rgba(255,120,30,.8)', 'rgba(255,170,60,.8)', 'rgba(255,220,140,.9)', 'rgba(255,255,255,.9)'];
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = cols[i]; ctx.lineWidth = r * (.22 - i * .04); ctx.beginPath(); ctx.ellipse(0, 0, r * (1.9 - i * .2), r * (.55 - i * .07), 0, 0, 7); ctx.stroke(); }
    ctx.restore(); circ(x, y, r * .75, '#000'); ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * .76, 0, 7); ctx.stroke(); return;
  }
  if (name === 'Edge of the Universe') {
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = ['#b57bff', '#7df9ff', '#fff'][i % 3]; ctx.globalAlpha = .8 - i * .1; ctx.lineWidth = r * .08; ctx.beginPath(); ctx.ellipse(x, y, r * (1.2 - i * .15), r * (.7 - i * .08), t * (i % 2 ? 1 : -1) + i, 0, 5.5); ctx.stroke(); }
    ctx.globalAlpha = 1; circ(x, y, r * .25, '#fff'); return;
  }
  const C = { Mars: ['#e8734a', '#5a1a0c'], Venus: ['#fbe08a', '#9a5a1c'], Saturn: ['#f2dca8', '#8a6a38'], Jupiter: ['#eab07a', '#7a4222'],
    'The Sun': ['#fff6b0', '#ff8a10'], 'UY Scuti': ['#ff8a68', '#7a1208'], 'Stephenson 2-18': ['#ffbe70', '#9a3208'] }[name] || ['#888', '#333'];
  const star = ['The Sun', 'UY Scuti', 'Stephenson 2-18'].includes(name);
  if (star) { mGlowAt(x, y, r * 2.2, 'rgba(255,190,90,.45)'); ctx.save(); ctx.translate(x, y); ctx.rotate(t * .04); ctx.fillStyle = 'rgba(255,200,100,.35)'; for (let i = 0; i < 14; i++) { ctx.rotate(.4488); ctx.beginPath(); ctx.moveTo(-r * .07, -r); ctx.lineTo(0, -r * (1.3 + .1 * Math.sin(t * 2 + i))); ctx.lineTo(r * .07, -r); ctx.fill(); } ctx.restore(); }
  else mGlowAt(x, y, r * 1.45, { Mars: 'rgba(255,140,90,.28)', Venus: 'rgba(255,220,120,.35)', Saturn: 'rgba(255,230,170,.2)', Jupiter: 'rgba(255,190,130,.25)' }[name] || 'rgba(160,200,255,.2)');
  if (name === 'Saturn') planetRing(x, y, r, false);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  const g = ctx.createRadialGradient(x - r * .4, y - r * .4, r * .05, x - r * .1, y - r * .1, r * 1.15); g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (name === 'Mars') {
    ctx.fillStyle = 'rgba(80,25,10,.35)'; for (const [dx, dy, rx, ry] of [[-.3, .15, .35, .16], [.25, -.1, .28, .12], [.05, .45, .3, .1], [-.5, -.2, .18, .1]]) { ctx.beginPath(); ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, .4, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x - r * .1, y - r * .93, r * .38, r * .14, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(60,15,5,.35)'; ctx.lineWidth = 1.5; for (const [dx, dy, cr] of [[.35, .3, .1], [-.4, -.35, .08], [.1, .6, .06]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, cr * r, 0, 7); ctx.stroke(); }
  } else if (['Venus', 'Saturn', 'Jupiter'].includes(name)) {
    const n = name === 'Venus' ? 14 : 11, cols = name === 'Venus' ? ['rgba(255,250,200,.22)', 'rgba(170,100,30,.2)'] : name === 'Saturn' ? ['rgba(255,245,215,.2)', 'rgba(150,110,60,.28)'] : ['rgba(255,235,205,.25)', 'rgba(150,70,40,.34)'];
    for (let i = 0; i < n; i++) { const yy = y - r + (i + .5) / n * 2 * r; ctx.fillStyle = cols[i % 2]; ctx.beginPath(); ctx.moveTo(x - r, yy); for (let q = 0; q <= 16; q++) ctx.lineTo(x - r + q / 16 * 2 * r, yy + Math.sin(q * .9 + i * 1.7 + t * (name === 'Venus' ? .5 : .2)) * r * .03); ctx.lineTo(x + r, yy + r * .09); ctx.lineTo(x - r, yy + r * .09); ctx.fill(); }
    if (name === 'Jupiter') { const sx = x + r * .3, sy = y + r * .3; ctx.fillStyle = 'rgba(175,50,28,.9)'; ctx.beginPath(); ctx.ellipse(sx, sy, r * .22, r * .13, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,170,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, r * .15, r * .08, t * .5, 0, 5); ctx.stroke(); }
  } else if (star) {
    for (let i = 0; i < 40; i++) { const a = i * 2.4, d = Math.sqrt((i * 37 % 100) / 100) * r * .95; ctx.fillStyle = i % 2 ? 'rgba(255,240,170,.18)' : 'rgba(120,20,0,.12)'; ctx.beginPath(); ctx.arc(x + Math.cos(a + t * .02) * d, y + Math.sin(a * 1.3 + t * .02) * d, r * (.03 + (i % 4) * .013), 0, 7); ctx.fill(); }
  }
  if (!star) { const sh = ctx.createRadialGradient(x - r * .45, y - r * .45, r * .55, x - r * .45, y - r * .45, r * 1.7); sh.addColorStop(0, 'rgba(0,0,10,0)'); sh.addColorStop(.62, 'rgba(0,0,10,.1)'); sh.addColorStop(1, 'rgba(0,0,12,.78)'); ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  else { const lim = ctx.createRadialGradient(x, y, r * .6, x, y, r); lim.addColorStop(0, 'rgba(255,255,255,0)'); lim.addColorStop(1, 'rgba(120,30,0,.35)'); ctx.fillStyle = lim; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.restore();
  if (!star) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r - 1, 3.5, 4.9); ctx.stroke(); }
  if (name === 'Saturn') planetRing(x, y, r, true);
}
function planetRing(x, y, r, front) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.3);
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = ['rgba(235,215,170,.9)', 'rgba(200,175,130,.85)', 'rgba(240,225,185,.9)', 'rgba(170,145,105,.8)', 'rgba(225,205,160,.8)'][i]; ctx.lineWidth = r * (.07 + (i % 2) * .03); ctx.beginPath(); ctx.ellipse(0, 0, r * (1.45 + i * .13), r * (.38 + i * .035), 0, front ? 0 : Math.PI, front ? Math.PI : 6.283); ctx.stroke(); }
  ctx.restore();
}
function genBG() {
  const mk = (n, w, hmin, hmax) => [...Array(n)].map((_, i) => ({ x: i * w * .8 + rnd(-20, 20), w: w * rnd(.9, 1.5), h: rnd(hmin, hmax) }));
  bgd = {
    stars: [...Array(120)].map(() => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(.8, 2.4), p: rnd(0, 6), l: Math.floor(rnd(0, 3)) })),
    far: mk(50, 220, 90, 190), near: mk(60, 180, 50, 130),
    rocks: [...Array(14)].map(() => ({ x: rnd(0, 3000), y: rnd(60, 420), r: rnd(8, 24) })),
    bands: [...Array(6)].map(() => ({ x: rnd(0, W), y: rnd(30, 330), w: rnd(200, 500), v: rnd(8, 22) })),
  };
}
function mountains(arr, f, base, color) {
  ctx.fillStyle = color;
  for (const m of arr) {
    const x = m.x - camX * f; if (x < -m.w || x > W) continue;
    ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + m.w / 2, base - m.h); ctx.lineTo(x + m.w, base); ctx.fill();
  }
}
function disc(x, y, r, c1, c2) { const g = ctx.createRadialGradient(x, y, r * .2, x, y, r); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function starsBG() { for (const s of bgd.stars) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 2 + s.p); circ(s.x, s.y, s.s, '#fff'); } ctx.globalAlpha = 1; }
function drawWorldBGOld() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const B = L.bg || L.name.toLowerCase();
  if (B === 'saturn') {
    starsBG(); planetBody('Saturn', 700 - camX * .03, 190, 115); circ(200 - camX * .05, 90, 18, '#cfd2dc'); circ(330 - camX * .06, 380, 10, '#b9a98f');
    for (const r of bgd.rocks) { const x = r.x - camX * .3; if (x > -30 && x < W + 30) circ(x, r.y, r.r, 'rgba(190,175,150,.35)'); }
  } else if (B === 'venus') {
    for (const b of bgd.bands) { b.x = (b.x + b.v * .016) % (W + 400); ctx.fillStyle = 'rgba(255,235,170,.25)'; ctx.beginPath(); ctx.ellipse(b.x - 200, b.y, b.w / 2, 18, 0, 0, 7); ctx.fill(); }
    const hz = ctx.createLinearGradient(0, GY - 160, 0, GY + 20); hz.addColorStop(0, 'rgba(255,90,20,0)'); hz.addColorStop(1, 'rgba(255,90,20,.5)'); ctx.fillStyle = hz; ctx.fillRect(0, GY - 160, W, 180);
    mountains(bgd.far, .15, GY + 20, '#8a4a14'); mountains(bgd.near, .4, GY + 20, '#b0661e');
  } else if (B === 'mars') {
    circ(780, 110, 34, 'rgba(255,245,215,.4)'); circ(780, 110, 24, '#fff3d6');
    mountains(bgd.far, .15, GY + 20, '#c4673f'); mountains(bgd.near, .4, GY + 20, '#a84e2c');
  } else if (B === 'jupiter') {
    for (const b of bgd.bands) { b.x = (b.x + b.v * .016) % (W + 400); ctx.fillStyle = 'rgba(240,210,160,.22)'; ctx.beginPath(); ctx.ellipse(b.x - 200, b.y, b.w, 22, 0, 0, 7); ctx.fill(); }
    disc(700 - camX * .04, 190, 150, 'rgba(210,80,50,.55)', 'rgba(120,30,20,0)');
    mountains(bgd.far, .15, GY + 20, '#6a3f24'); mountains(bgd.near, .4, GY + 20, '#8a5a3a');
    if (Math.sin(t * 3.1) * Math.sin(t * 1.3) > .96) { ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, 0, W, H); }
  } else if (B === 'sun') {
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,230,120,.55)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(250 + i * 300 - camX * .05 * (i + 1), GY + 40, 140, 150 + i * 40 + Math.sin(t * 1.5 + i) * 20, 0, Math.PI, 2 * Math.PI); ctx.stroke(); }
    mountains(bgd.far, .15, GY + 20, '#e8741a'); mountains(bgd.near, .4, GY + 20, '#c24e0c');
    for (let i = 0; i < 5; i++) circ(((i * 230 + 80) - camX * .25 + 2000 * W) % W, 200 + (i * 53) % 150, 22 + i * 4, 'rgba(70,20,0,.3)');
  } else if (B === 'uy' || B === 'steph') {
    starsBG(); const c = B === 'uy' ? ['#ff7a5a', '#7a1a10'] : ['#ffb060', '#8a3a08'];
    disc(620 - camX * .03, 270, B === 'uy' ? 360 : 300, c[0], c[1]);
    for (const b of bgd.bands) { b.x = (b.x + b.v * .016) % (W + 400); ctx.fillStyle = 'rgba(60,10,0,.18)'; ctx.beginPath(); ctx.ellipse(b.x - 200, b.y + 80, b.w / 2, 16, 0, 0, 7); ctx.fill(); }
    for (const r of bgd.rocks) { const x = r.x - camX * .3; if (x > -30 && x < W + 30) circ(x, r.y, r.r * .3, 'rgba(255,200,150,.5)'); }
  } else if (B === 'sgr') {
    starsBG(); planetBody('Sagittarius A*', 640 - camX * .04, 230, 100);
  } else if (B === 'edge') {
    starsBG();
    for (let i = 0; i < 5; i++) { const x = (i * 260 + 120) - camX * (.05 + i * .01); ctx.save(); ctx.translate(x, 100 + i * 70); ctx.rotate(i + t * .05); ctx.fillStyle = 'rgba(190,160,255,.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 90, 26, 0, 0, 7); ctx.fill(); ctx.rotate(1.2); ctx.beginPath(); ctx.ellipse(0, 0, 80, 22, 0, 0, 7); ctx.fill(); circ(0, 0, 10, 'rgba(255,255,255,.7)'); ctx.restore(); }
    disc(W - camX * .02, 270, 260, 'rgba(255,255,255,.35)', 'rgba(180,120,255,0)');
  }
}
// ============ richer scenery: layered skies, shooting stars, meteorites, real seas ============
let gfxT = 0, shoots = [], meteors = [], motes = [];
function gfxDt() { const dt = clamp(t - gfxT, 0, .05); gfxT = t; return dt; }
function ridgeY(wx, base, amp, seed) { return base - amp * (.55 + .28 * Math.sin(wx * .004 + seed) + .17 * Math.sin(wx * .011 + seed * 2.1) + .08 * Math.sin(wx * .029 + seed * 3.7)); }
function ridge(f, base, amp, c1, c2, seed, rim, snow) {
  const g = ctx.createLinearGradient(0, base - amp * 1.4, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
  const ys = [], N = Math.ceil((W + 12) / 6);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let i = 0; i <= N; i++) {
    const x = i * 6, wx = x + camX * f + seed * 977;
    let y = snow ? base - amp * (.12 + .6 * (1 - Math.abs(Math.sin(wx * .0045 + seed))) + .3 * (1 - Math.abs(Math.sin(wx * .012 + seed * 2)))) : ridgeY(wx, base, amp, seed);
    y += Math.sin(wx * .071 + seed) * amp * .018 + Math.sin(wx * .19 + seed * 2) * amp * .01 + Math.sin(wx * .43) * amp * .004;   // rocky edge
    ys.push(y); ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 12, H); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();   // light from the right: slopes facing away are shaded, slopes facing the light are lit
  for (let i = 0; i < N; i++) { const sl = ys[i + 1] - ys[i]; ctx.fillStyle = sl < 0 ? 'rgba(0,0,0,' + Math.min(.4, -sl * .09) + ')' : 'rgba(255,240,210,' + Math.min(.22, sl * .05) + ')'; ctx.fillRect(i * 6, ys[i] - 2, 6, Math.min(amp * 1.1, H - ys[i] + 2)); }
  ctx.strokeStyle = 'rgba(0,0,0,.10)'; ctx.lineWidth = 1.5; for (let i = 3; i < N; i += 7) { ctx.beginPath(); ctx.moveTo(i * 6, ys[i]); ctx.lineTo(i * 6 - 6 + (i % 3) * 3, ys[i] + 20 + (i * 13 % 50)); ctx.stroke(); }   // rock cracks and gullies
  const fog = ctx.createLinearGradient(0, base - amp * .3, 0, base + amp * .35); fog.addColorStop(0, 'rgba(255,220,190,0)'); fog.addColorStop(1, 'rgba(255,220,190,.16)'); ctx.fillStyle = fog; ctx.fillRect(0, base - amp * .3, W, amp);
  ctx.restore();
  if (snow) { ctx.fillStyle = snow; ctx.beginPath(); ys.forEach((y, i) => i ? ctx.lineTo(i * 6, y) : ctx.moveTo(0, y)); for (let i = ys.length - 1; i >= 0; i--) ctx.lineTo(i * 6, ys[i] + (ys[i] < base - amp * .6 ? 10 + (base - amp * .6 - ys[i]) * .35 + Math.sin(i * .9) * 5 : 0)); ctx.fill(); }
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 1.8; ctx.beginPath(); ys.forEach((y, i) => i ? ctx.lineTo(i * 6, y) : ctx.moveTo(0, y)); ctx.stroke(); }
}
// ---------- asteroids: pre-drawn rocky sprites (irregular, textured, no outlines) ----------
const astCache = {};
function asteroidSprite(v, cracked) {
  const key = v + (cracked ? 'c' : ''); if (astCache[key]) return astCache[key];
  const S = 180, c0 = S / 2, R0 = 58, cv2 = document.createElement('canvas'); cv2.width = S; cv2.height = S; const c = cv2.getContext('2d');
  let sd = 1234 + v * 7919; const R2 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ph = [R2() * 6, R2() * 6, R2() * 6, R2() * 6], N = 44, pts = [];
  for (let i = 0; i < N; i++) { const a = i / N * 6.2832; let r = 1 + .14 * Math.sin(2 * a + ph[0]) + .1 * Math.sin(3 * a + ph[1]) + .07 * Math.sin(5 * a + ph[2]) + .04 * Math.sin(9 * a + ph[3]) + (R2() - .5) * .07; if (i % 11 === 5) r *= .9; pts.push([c0 + Math.cos(a) * R0 * r * (1 + (v % 2) * .12), c0 + Math.sin(a) * R0 * r * (1 - (v % 2) * .12)]); }
  const path = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  path(); const bg = c.createLinearGradient(c0 - R0, c0 - R0, c0 + R0 * .9, c0 + R0 * .9); bg.addColorStop(0, '#b3a692'); bg.addColorStop(.35, '#7d7364'); bg.addColorStop(.75, '#403b36'); bg.addColorStop(1, '#17151a'); c.fillStyle = bg; c.fill();
  c.save(); path(); c.clip();
  for (let i = 0; i < 420; i++) { const x = c0 + (R2() - .5) * 2 * R0 * 1.2, y = c0 + (R2() - .5) * 2 * R0 * 1.2, r = .6 + R2() * 2.4; c.fillStyle = R2() > .5 ? 'rgba(0,0,0,.22)' : 'rgba(255,245,225,.2)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }   // grit
  c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const y = c0 - R0 + R2() * R0 * 2; c.beginPath(); c.moveTo(c0 - R0, y); c.bezierCurveTo(c0 - R0 * .3, y + (R2() - .5) * 20, c0 + R0 * .3, y + (R2() - .5) * 20, c0 + R0, y + (R2() - .5) * 14); c.stroke(); }   // rock strata
  for (let i = 0; i < 5 + (v % 3); i++) {   // craters: dark bowl, bright lower rim, shaded upper lip
    const a = R2() * 6.28, d = R2() * R0 * .62, cx2 = c0 + Math.cos(a) * d, cy2 = c0 + Math.sin(a) * d, cr = 4 + R2() * R2() * 17 * (1 - d / R0 * .4);
    const cg = c.createRadialGradient(cx2 + cr * .25, cy2 + cr * .25, cr * .1, cx2, cy2, cr); cg.addColorStop(0, 'rgba(25,22,26,.75)'); cg.addColorStop(.8, 'rgba(45,40,44,.45)'); cg.addColorStop(1, 'rgba(45,40,44,0)'); c.fillStyle = cg; c.beginPath(); c.arc(cx2, cy2, cr, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,245,225,.26)'; c.lineWidth = 1.3; c.beginPath(); c.arc(cx2, cy2, cr, .4, 2.6); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(cx2, cy2, cr, 3.6, 5.6); c.stroke();
  }
  if (cracked) { c.strokeStyle = '#ff8a1a'; c.lineWidth = 2.4; c.shadowColor = '#ff6a00'; c.shadowBlur = 8; for (let i = 0; i < 4; i++) { let x = c0 + (R2() - .5) * R0, y = c0 + (R2() - .5) * R0; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R2() - .5) * 26; y += (R2() - .3) * 20; c.lineTo(x, y); } c.stroke(); } c.shadowBlur = 0; }
  const ts = c.createRadialGradient(c0 - R0 * .45, c0 - R0 * .45, R0 * .3, c0 - R0 * .2, c0 - R0 * .2, R0 * 1.5); ts.addColorStop(0, 'rgba(0,0,12,0)'); ts.addColorStop(.5, 'rgba(0,0,12,.25)'); ts.addColorStop(1, 'rgba(0,0,12,.88)'); c.fillStyle = ts; c.fillRect(0, 0, S, S);   // night side
  c.strokeStyle = 'rgba(255,240,215,.13)'; c.lineWidth = 4; path(); c.stroke();   // faint rim light, only visible inside the clip
  c.restore();
  return astCache[key] = cv2;
}
function drawAsteroid(R, v, cracked) { const k = R / 52; ctx.drawImage(asteroidSprite(v % 5, cracked), -90 * k, -90 * k, 180 * k, 180 * k); }
function skyFX(dt, rs, rm, boost = 1) {   // shooting stars and burning meteorites
  if (Math.random() < dt * rs) shoots.push({ x: rnd(W * .25, W + 120), y: rnd(0, H * .42), vx: -rnd(650, 1000), vy: rnd(170, 330), life: 0, max: rnd(.5, .9) });
  if (Math.random() < dt * rm && meteors.length < 4) meteors.push({ x: rnd(W * .45, W + 260), y: -50, vx: -rnd(140, 280), vy: rnd(130, 230), r: rnd(7, 16), rot: rnd(0, 6) });
  for (const s of shoots) {
    s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; const a = 1 - s.life / s.max, L2 = .16, tx = s.x - s.vx * L2, ty = s.y - s.vy * L2;
    const g = ctx.createLinearGradient(s.x, s.y, tx, ty); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(160,200,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, 7); ctx.fill();
  }
  shoots = shoots.filter(s => s.life < s.max);
  for (const m of meteors) {
    m.x += m.vx * dt; m.y += m.vy * dt; m.rot += dt * 2; const sp = Math.hypot(m.vx, m.vy), tl = m.r * 11, tx = m.x - m.vx / sp * tl, ty = m.y - m.vy / sp * tl;
    const g = ctx.createLinearGradient(m.x, m.y, tx, ty); g.addColorStop(0, 'rgba(255,230,140,.95)'); g.addColorStop(.35, 'rgba(255,120,30,.6)'); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.strokeStyle = g; ctx.lineWidth = m.r * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.save(); ctx.translate(m.x, m.y); mGlow(m.r * 3.6, 'rgba(255,170,60,.65)'); ctx.fillStyle = 'rgba(255,140,30,.55)'; for (let q = 0; q < 3; q++) { const fa = Math.atan2(-m.vy, -m.vx) + (q - 1) * .45; ctx.beginPath(); ctx.moveTo(Math.cos(fa + 1.5) * m.r * .7, Math.sin(fa + 1.5) * m.r * .7); ctx.lineTo(Math.cos(fa) * m.r * (2.6 + Math.sin(t * 20 + q) * .5), Math.sin(fa) * m.r * (2.6 + Math.sin(t * 20 + q) * .5)); ctx.lineTo(Math.cos(fa - 1.5) * m.r * .7, Math.sin(fa - 1.5) * m.r * .7); ctx.fill(); } ctx.rotate(m.rot); drawAsteroid(m.r, Math.floor(m.r) % 5, false); ctx.globalCompositeOperation = 'lighter'; mGlow(m.r * 1.2, 'rgba(255,120,30,.5)'); ctx.globalCompositeOperation = 'source-over'; ctx.restore();
  }
  meteors = meteors.filter(m => m.y < GY - 10 && m.x > -80);
}
function sea(top, c) {   // an animated ocean: waves, glow, foam, bubbles
  const wave = (x, k) => Math.sin((x + camX * .9) * .018 + t * (1.3 + k * .4) + k * 2) * (5 - k * 1.2) + Math.sin((x + camX * .9) * .043 - t * 1.9 + k) * 2.5;
  const gl = ctx.createLinearGradient(0, top - 70, 0, top); gl.addColorStop(0, 'rgba(0,0,0,0)'); gl.addColorStop(1, c.glow); ctx.fillStyle = gl; ctx.fillRect(0, top - 70, W, 70);
  const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, c.a); g.addColorStop(1, c.b); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, top + wave(x, 0)); ctx.lineTo(W + 8, H); ctx.closePath(); ctx.fill();
  for (let k = 1; k < 3; k++) { ctx.strokeStyle = k === 1 ? c.foam : c.glow; ctx.lineWidth = 3 - k * .8; ctx.globalAlpha = .8 - k * .25; ctx.beginPath(); for (let x = 0; x <= W + 8; x += 8) { const y = top + 8 * k + wave(x, k); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); } ctx.globalAlpha = 1;
  ctx.strokeStyle = c.foam; ctx.lineWidth = 2.5; ctx.beginPath(); for (let x = 0; x <= W + 8; x += 8) { const y = top + wave(x, 0); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  for (let i = 0; i < 16; i++) { const bx = (i * 61 + Math.sin(t + i) * 8 - camX * .9 % W + W * 3) % W, by = H - ((t * (22 + i % 5 * 8) + i * 37) % (H - top)); ctx.strokeStyle = c.foam; ctx.globalAlpha = .55; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, 2 + i % 4, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
  if (c.fume) for (let i = 0; i < 6; i++) { const fx = (i * 170 + t * 14 - camX * .5 % W + W * 3) % (W + 200) - 100, fy = top - 20 - ((t * 20 + i * 40) % 60); ctx.fillStyle = c.fume; ctx.beginPath(); ctx.ellipse(fx, fy, 60, 16, 0, 0, 7); ctx.fill(); }
}
const SEAS = {
  Venus: { a: '#7bd62a', b: '#0f3a0a', glow: 'rgba(170,255,60,.45)', foam: '#e6ff9a', fume: 'rgba(200,255,120,.10)' },
  'The Sun': { a: '#ffb21a', b: '#a01800', glow: 'rgba(255,160,40,.55)', foam: '#fff2a0', fume: 'rgba(255,200,80,.10)' },
  Jupiter: { a: '#b9733f', b: '#3a1408', glow: 'rgba(255,170,100,.35)', foam: '#ffe2bd', fume: 'rgba(255,220,170,.10)' },
  Saturn: { a: '#2e5f86', b: '#06142a', glow: 'rgba(130,210,255,.35)', foam: '#d8f3ff', fume: null },
};
const cloudCache = {};
function cloudSprite(kind, v) {
  const key = kind + v; if (cloudCache[key]) return cloudCache[key];
  const [light, mid, dark] = { venus: ['#fff6d0', '#e8b45a', '#7a4010'], jup: ['#fff0dc', '#e0a878', '#6a3020'], sun: ['#fffbe0', '#ffd060', '#e07010'] }[kind];
  const cv2 = document.createElement('canvas'); cv2.width = 380; cv2.height = 170; const c = cv2.getContext('2d'); let sd = 7 + v * 31; const R2 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) {
    const px = 50 + R2() * 280, arch = Math.sin((px - 50) / 280 * Math.PI), r = 24 + R2() * 30 + arch * 22, py = 128 - arch * (28 + R2() * 40) - R2() * 8;
    const g = c.createRadialGradient(px - r * .25, py - r * .35, r * .1, px, py, r); g.addColorStop(0, light); g.addColorStop(.55, mid); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = .75; c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-atop'; const sg = c.createLinearGradient(0, 70, 0, 150); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, dark); c.fillStyle = sg; c.globalAlpha = .75; c.fillRect(0, 0, 380, 170);
  return cloudCache[key] = cv2;
}
function cloudSpr(kind, i, x, y, s, a) { ctx.globalAlpha = a; ctx.drawImage(cloudSprite(kind, i % 3), x - 190 * s, y - 100 * s, 380 * s, 170 * s); ctx.globalAlpha = 1; }
function cloudPuff(x, y, s, c) { ctx.fillStyle = c; ctx.beginPath(); for (const [dx, dy, r] of [[-1, .1, .55], [-.4, -.3, .7], [.3, -.2, .8], [1, .1, .55], [0, .2, .8]]) { ctx.moveTo(x + dx * s + r * s * .6, y + dy * s * .6); ctx.arc(x + dx * s, y + dy * s * .6, r * s * .6, 0, 7); } ctx.fill(); }
function bigStar(x, y, r, c1, c2, rays) {   // a boiling star with corona
  mGlowAt(x, y, r * 2.2, rays); ctx.save(); ctx.translate(x, y); ctx.rotate(t * .03); ctx.fillStyle = rays; for (let i = 0; i < 18; i++) { ctx.rotate(.349); ctx.beginPath(); ctx.moveTo(-r * .08, -r); ctx.lineTo(0, -r * (1.35 + .12 * Math.sin(t * 2 + i * 1.7))); ctx.lineTo(r * .08, -r); ctx.fill(); } ctx.restore();
  disc(x, y, r, c1, c2); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); for (let i = 0; i < 70; i++) { const a = i * 2.4, d = Math.sqrt((i * 37 % 100) / 100) * r * .95, cx = x + Math.cos(a + t * .015) * d, cy = y + Math.sin(a * 1.3 + t * .015) * d; ctx.fillStyle = i % 2 ? 'rgba(255,230,160,.10)' : 'rgba(80,0,0,.07)'; ctx.beginPath(); ctx.arc(cx, cy, r * (.03 + (i % 4) * .012), 0, 7); ctx.fill(); } ctx.restore();
}
function drawScene() {
  const dt = gfxDt(), B = L.bg || L.name.toLowerCase(), cx = camX;
  if (B === 'mars') {
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#2a1830'); g.addColorStop(.45, '#a8553f'); g.addColorStop(1, '#f2b384'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of bgd.stars) { ctx.globalAlpha = (.5 + .5 * Math.sin(t * 2 + s.p)) * (1 - s.y / 260); if (ctx.globalAlpha > 0) circ(s.x, s.y, s.s * .7, '#fff'); } ctx.globalAlpha = 1;
    skyFX(dt, .35, .07);
    mGlowAt(760, 130, 150, 'rgba(255,230,190,.45)'); circ(760, 130, 22, '#fff1d8');   // small, far sun
    circ(240 - cx * .02, 100, 15, '#cdb59a'); circ(236 - cx * .02, 97, 4, 'rgba(0,0,0,.2)'); circ(430 - cx * .03, 60, 8, '#b8a590');   // Phobos and Deimos
    const hz = ctx.createLinearGradient(0, GY - 200, 0, GY); hz.addColorStop(0, 'rgba(255,200,150,0)'); hz.addColorStop(1, 'rgba(255,190,140,.45)'); ctx.fillStyle = hz; ctx.fillRect(0, GY - 200, W, 200);
    ridge(.08, GY - 20, 190, '#a85a45', '#7a3a2c', 1, 'rgba(255,200,160,.35)'); ridge(.2, GY + 10, 150, '#a8452a', '#5a2012', 2.3, 'rgba(255,170,120,.3)'); ridge(.4, GY + 30, 100, '#8a3a22', '#3a140a', 4.1, 'rgba(255,150,100,.25)');
  } else if (B === 'venus') {
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#6a4a12'); g.addColorStop(.55, '#d8982a'); g.addColorStop(1, '#ffcf6a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) { const x = ((i * 260 + t * (6 + l * 5) - cx * (.02 + l * .03)) % (W + 500) + (W + 500)) % (W + 500) - 250; cloudSpr('venus', i + l, x, 90 + l * 70 + (i % 2) * 20, 1.1 - l * .15, .5 + l * .12); }
    const fl = Math.sin(t * 2.7) * Math.sin(t * 1.1) > .93; if (fl) { mGlowAt(200 + (Math.floor(t * 2.7) * 337) % 600, 80, 220, 'rgba(255,255,230,.45)'); }
    skyFX(dt, .1, .12);
    ridge(.1, GY - 10, 210, '#7a3c0e', '#3a1804', 1.7, 'rgba(255,120,30,.45)');
    { const vx = 600 - cx * .1; mGlowAt(vx, GY - 150, 130, 'rgba(255,90,20,.5)'); ctx.strokeStyle = 'rgba(255,90,20,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(vx, GY - 140); ctx.lineTo(vx - 12 + Math.sin(t) * 6, GY - 80); ctx.stroke(); }
    ridge(.28, GY + 15, 120, '#a8601a', '#4a2406', 3.3, 'rgba(255,200,100,.3)'); ridge(.45, GY + 32, 80, '#8a4a10', '#2a1204', 5.1);
  } else if (B === 'saturn') {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#020410'); g.addColorStop(.6, '#12203e'); g.addColorStop(1, '#2a4a6a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .5; for (let i = 0; i < 3; i++) { const ax = 200 + i * 300 - cx * .03; const ag = ctx.createLinearGradient(0, 40, 0, 220); ag.addColorStop(0, 'rgba(80,255,170,0)'); ag.addColorStop(.5, i % 2 ? 'rgba(150,100,255,.35)' : 'rgba(80,255,170,.35)'); ag.addColorStop(1, 'rgba(80,255,170,0)'); ctx.fillStyle = ag; ctx.beginPath(); ctx.moveTo(ax - 160, 220); for (let k = 0; k <= 8; k++) ctx.lineTo(ax - 160 + k * 40, 120 + Math.sin(t * .7 + k * .7 + i) * 40); ctx.lineTo(ax + 160, 220); ctx.fill(); } ctx.globalAlpha = 1;
    starsBG(); skyFX(dt, .5, .08);
    planetBody('Saturn', 690 - cx * .03, 170, 130); circ(190 - cx * .05, 90, 18, '#cfd2dc'); circ(185 - cx * .05, 86, 5, 'rgba(0,0,0,.18)'); circ(340 - cx * .06, 330, 9, '#b9a98f');
    ridge(.12, GY - 10, 170, '#6a8fb8', '#27425e', 1.2, 'rgba(230,248,255,.7)', 'rgba(240,250,255,.85)'); ridge(.3, GY + 20, 110, '#4a6f96', '#1a2f4a', 3.7, 'rgba(200,235,255,.5)', 'rgba(230,246,255,.6)');
  } else if (B === 'jupiter') {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1a14'); g.addColorStop(.4, '#a85a34'); g.addColorStop(1, '#e8b984'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const bands = [['rgba(255,230,190,.18)', 40, 40], ['rgba(190,90,50,.22)', 110, 30], ['rgba(255,240,210,.16)', 170, 46], ['rgba(150,60,40,.22)', 250, 34], ['rgba(255,225,180,.14)', 320, 50]];
    bands.forEach(([c, y, h], i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= W; x += 24) ctx.lineTo(x, y + Math.sin(x * .012 + t * .5 * (i % 2 ? 1 : -1) + i) * 10); ctx.lineTo(W, y + h); for (let x = W; x >= 0; x -= 24) ctx.lineTo(x, y + h + Math.sin(x * .01 + t * .4 + i) * 10); ctx.fill(); });
    { const sx = 640 - cx * .04, sy = 190; disc(sx, sy, 130, 'rgba(210,70,40,.7)', 'rgba(120,30,20,0)'); ctx.strokeStyle = 'rgba(255,200,160,.35)'; ctx.lineWidth = 5; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(sx, sy, 90 - k * 18, 56 - k * 11, t * .3 * (k % 2 ? 1 : -1), 0.3, 5.2); ctx.stroke(); } }
    skyFX(dt, .15, .05);
    const flash = Math.sin(t * 3.1) * Math.sin(t * 1.3) > .94; if (flash) { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(0, 0, W, H); }
    for (let l = 0; l < 2; l++) for (let i = 0; i < 7; i++) { const x = ((i * 240 - cx * (.1 + l * .15) + 3000) % (W + 400)) - 200; cloudSpr('jup', i + l, x, GY - 10 + l * 40 + (i % 3) * 8, 1.15 - l * .25, l ? .55 : .8); }
  } else if (B === 'sun') {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff4a8'); g.addColorStop(.5, '#ffaa1a'); g.addColorStop(1, '#d83a00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const x = ((i * 190 - cx * .05 + t * 6 + 4000) % (W + 400)) - 200, y = (i * 53) % 220 + 40; cloudSpr('sun', i, x, y, .7 + (i % 3) * .2, .45); }
    for (let i = 0; i < 3; i++) { const x = 250 + i * 320 - cx * .06 * (i + 1); ctx.strokeStyle = 'rgba(255,90,10,.7)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(x, GY + 40, 150, 170 + i * 30 + Math.sin(t * 1.5 + i) * 25, 0, Math.PI, 6.283); ctx.stroke(); ctx.strokeStyle = 'rgba(255,230,120,.9)'; ctx.lineWidth = 6; ctx.stroke(); }
    skyFX(dt, 0, .2);
    ridge(.15, GY - 5, 150, '#e8741a', '#7a1a00', 1.9, 'rgba(255,230,120,.6)'); ridge(.38, GY + 25, 100, '#b83a08', '#3a0a00', 4.2, 'rgba(255,160,40,.6)');
    for (let i = 0; i < 18; i++) { const x = (i * 71 + t * 10) % W, y = (H - ((t * 40 + i * 53) % 420)); ctx.globalAlpha = .5; circ(x + Math.sin(t + i) * 8, y, 1.5 + i % 3, '#ffe27a'); } ctx.globalAlpha = 1;
  } else if (B === 'uy' || B === 'steph') {
    const g = ctx.createLinearGradient(0, 0, 0, H); const red = B === 'uy'; g.addColorStop(0, red ? '#12020a' : '#120a02'); g.addColorStop(1, red ? '#3a0c10' : '#3a1a06'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    starsBG(); skyFX(dt, .4, .22);
    bigStar(560 - cx * .03, 260, red ? 250 : 210, red ? '#ffa080' : '#ffd090', red ? '#a02a18' : '#b8501a', red ? 'rgba(255,100,70,.25)' : 'rgba(255,170,80,.25)');
    for (const r of bgd.rocks) { const x = ((r.x - cx * .35) % 3000 + 3000) % 3000 - 100; if (x < W + 30) { ctx.save(); ctx.translate(x, r.y); ctx.rotate(r.x + t * .2); ctx.fillStyle = 'rgba(90,70,60,.8)'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, rr2 = r.r * (.7 + .3 * Math.sin(i * 2.7 + r.r)); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.fill(); ctx.restore(); } }
  } else if (B === 'sgr') {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); starsBG(); skyFX(dt, .35, .04);
    const bx = 640 - cx * .04, by = 230; ctx.save(); ctx.translate(bx, by); ctx.rotate(-.35);
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = ['rgba(255,90,20,.7)', 'rgba(255,150,50,.75)', 'rgba(255,200,110,.8)', 'rgba(255,240,190,.85)', 'rgba(255,255,255,.9)', 'rgba(150,200,255,.6)'][i]; ctx.lineWidth = 18 - i * 2.4; ctx.beginPath(); ctx.ellipse(0, 0, 190 - i * 14, 44 - i * 3, 0, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 40; i++) { const a = t * (.6 + (i % 5) * .15) + i * 1.9, rd = 80 + (i * 29) % 110; circ(Math.cos(a) * rd * 1.7, Math.sin(a) * rd * .4, 2.2, 'rgba(255,230,180,.9)'); } ctx.restore();
    circ(bx, by, 78, '#000'); ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bx, by, 80, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,200,120,.35)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(bx, by - 24, 100, 3.5, 5.9); ctx.stroke();
  } else drawWorldBGOld();
}
function drawFG() {   // foreground dust, embers, snow and acid vapour drifting past the camera
  const B = L.bg || L.name.toLowerCase(), cfg = { mars: ['rgba(255,200,150,.35)', 40, 1.6], venus: ['rgba(220,255,140,.3)', 24, 1.8], saturn: ['rgba(235,248,255,.7)', 50, 1.8], jupiter: ['rgba(255,230,200,.35)', 40, 1.6], sun: ['rgba(255,220,100,.7)', 36, 1.8] }[B];
  if (!cfg) return;
  ctx.fillStyle = cfg[0]; const [, n, s] = cfg;
  for (let i = 0; i < n; i++) { const sp = 30 + (i % 5) * 18, x = ((i * 97 - t * sp * (B === 'saturn' ? .4 : 1.6) - camX * .6) % W + W) % W, y = B === 'sun' || B === 'venus' ? (H - ((t * (20 + i % 4 * 10) + i * 41) % H)) : ((i * 53 + t * (B === 'saturn' ? 40 : 6) + Math.sin(t + i) * 12) % H); ctx.globalAlpha = .6; ctx.beginPath(); ctx.arc(x, y, s * (.6 + (i % 3) * .5), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function drawWorldBG() { drawScene(); }
function drawChasm() {
  if (SEAS[L.name]) { sea(GY + 30, SEAS[L.name]); return; }
  const cc = L.chasm || (L.name === 'Mars' ? ['#5a2410', '#0a0302'] : L.name === 'Venus' ? ['#4a2408', '#0a0302'] : null);
  if (!cc) return;
  const g = ctx.createLinearGradient(0, GY + 20, 0, H); g.addColorStop(0, cc[0]); g.addColorStop(1, cc[1]);
  ctx.fillStyle = g; ctx.fillRect(0, GY + 20, W, H - GY - 20);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 90 + 10, GY + 20); ctx.lineTo(i * 90 + 40, GY + 20); ctx.lineTo(i * 90 + 25, GY + 20 + 24 + (i % 3) * 14); ctx.fill(); }
}
function drawAtom(x, y, r = 16, ph = 0) {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, r * .2, 0, 0, r * 2.2); g.addColorStop(0, 'rgba(125,249,255,.55)'); g.addColorStop(1, 'rgba(125,249,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, 7); ctx.fill();                       // glow
  for (let i = 0; i < 3; i++) {                                                                       // three spinning orbits with electrons
    ctx.save(); ctx.rotate(i * Math.PI / 3 + t * .8 + ph);
    ctx.strokeStyle = ['rgba(125,249,255,.9)', 'rgba(181,123,255,.9)', 'rgba(255,255,255,.85)'][i]; ctx.lineWidth = Math.max(1.5, r * .1);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * .55, 0, 0, 7); ctx.stroke();
    const a = t * 4 + i * 2.1 + ph * 3; circ(Math.cos(a) * r * 1.5, Math.sin(a) * r * .55, Math.max(2, r * .17), ['#7df9ff', '#d9b3ff', '#fff'][i]);
    ctx.restore();
  }
  const pulse = 1 + Math.sin(t * 6 + ph) * .1;                                                        // pulsing nucleus
  circ(0, 0, r * .5 * pulse, '#ffd0d8'); circ(-r * .12, -r * .1, r * .22, '#ff5d7a'); circ(r * .14, r * .1, r * .2, '#4d96ff'); circ(r * .02, -r * .18, r * .15, '#ff5d7a');
  ctx.restore();
}
// ---------- monsters: hand-drawn, one look per creature type ----------
function mEye(x, y, r, look = 0, angry = 0, col = '#fff', pup = '#111') {
  circ(x, y, r, col); circ(x + look * r * .35, y + r * .08, r * .52, pup); circ(x + look * r * .35 - r * .15, y - r * .12, r * .16, '#fff');
}
function mBrow(x, y, r, dir) { ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2.5, r * .4); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 1.1, y - r * 1.2 - dir * r * .55); ctx.lineTo(x + r * 1.1, y - r * 1.2 + dir * r * .55); ctx.stroke(); }
function mTeeth(x, y, w, n, h = 6, col = '#fff') { ctx.fillStyle = col; const s = w / n; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * s, y); ctx.lineTo(x - w / 2 + i * s + s / 2, y + h * (i % 2 ? .7 : 1)); ctx.lineTo(x - w / 2 + (i + 1) * s, y); ctx.fill(); } }
function mGlow(r, c) { const g = ctx.createRadialGradient(0, 0, r * .3, 0, 0, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
function mBlob(rx, ry, c1, c2, wob) {
  const g = ctx.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
  ctx.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832, r = 1 + Math.sin(a * 5 + wob) * .05 + (Math.sin(a) > .5 ? Math.sin(a * 7 + wob * 2) * .06 : 0); ctx.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); } ctx.closePath(); ctx.fill();
}
const MON = {
  '👽'(w) {   // Mars alien: big green head, huge shiny eyes, wobbly antenna
    mGlow(46, 'rgba(120,255,120,.25)'); ctx.strokeStyle = '#3c9d3c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(Math.sin(w * 2) * 8, -38, Math.sin(w * 2) * 12, -42); ctx.stroke(); circ(Math.sin(w * 2) * 12, -43, 5, '#ffe14a');
    mBlob(26, 30, '#8cf06a', '#3ca83c', w); ctx.fillStyle = '#10301a';
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 11, -3); ctx.rotate(s * .45); ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, 7); ctx.fill(); circ(-s * 2, -4, 3, '#fff'); ctx.restore(); }
    ctx.fillStyle = '#1c5a22'; ctx.beginPath(); ctx.ellipse(0, 18, 7, 3 + Math.abs(Math.sin(w * 3)) * 2, 0, 0, 7); ctx.fill();
  },
  '🛰️'(w) {   // satellite drone
    ctx.fillStyle = '#2a4a8a'; for (const s of [-1, 1]) { ctx.fillRect(s * 20 - (s < 0 ? 22 : 0), -9, 22, 18); ctx.strokeStyle = '#7aa8ff'; ctx.lineWidth = 1; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 20 - (s < 0 ? 22 : 0) + i * 7, -9); ctx.lineTo(s * 20 - (s < 0 ? 22 : 0) + i * 7, 9); ctx.stroke(); } }
    rr(-15, -15, 30, 30, 8); ctx.fillStyle = '#c4cbd8'; ctx.fill(); ctx.strokeStyle = '#7a8296'; ctx.lineWidth = 3; ctx.stroke();
    circ(0, 0, 9, '#222'); circ(0, 0, 6, Math.sin(w * 5) > 0 ? '#ff3030' : '#a00'); circ(-2, -2, 2, '#fff'); ctx.strokeStyle = '#7a8296'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -26); ctx.stroke(); circ(0, -27, 3, '#ff3030');
  },
  '👾'(w) {   // slime monster
    mGlow(48, 'rgba(180,80,255,.28)'); const sq = Math.sin(w * 3) * 2; ctx.save(); ctx.translate(0, 2);
    mBlob(27, 24 + sq, '#c06bff', '#6a1fb8', w); ctx.restore();
    mEye(-10, -6, 8, Math.sin(w) * .5); mEye(9, -3, 6, Math.sin(w) * .5); mBrow(-10, -6, 8, 1); mBrow(9, -3, 6, 1);
    ctx.fillStyle = '#2a0840'; ctx.beginPath(); ctx.ellipse(0, 12, 14, 7, 0, 0, 7); ctx.fill(); mTeeth(0, 6, 22, 6, 7);
    ctx.fillStyle = '#c06bff'; const dp = (w * 40) % 14; ctx.beginPath(); ctx.ellipse(-16, 22 + dp * .6, 3, 4, 0, 0, 7); ctx.fill();
  },
  '🦠'(w) {   // germ with spikes and a tongue
    ctx.fillStyle = '#5fb82e'; for (let i = 0; i < 12; i++) { const a = i * .5236 + w * .4; ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(32, 0); ctx.lineTo(18, 4); ctx.fill(); ctx.restore(); }
    mBlob(22, 22, '#9bf04a', '#3f8f1c', w); circ(-12, 8, 3, 'rgba(0,80,0,.4)'); circ(12, 11, 4, 'rgba(0,80,0,.4)');
    mEye(-8, -4, 7, 0); mEye(8, -4, 7, 0); mBrow(-8, -4, 7, 1); mBrow(8, -4, 7, 1);
    ctx.fillStyle = '#2a0808'; ctx.beginPath(); ctx.arc(0, 8, 8, 0, 3.14); ctx.fill(); ctx.fillStyle = '#ff5a8a'; ctx.beginPath(); ctx.ellipse(0, 12 + Math.sin(w * 6) * 2, 4, 5, 0, 0, 7); ctx.fill();
  },
  '🛸'(w) {   // alien flying saucer with a little pilot
    mGlow(50, 'rgba(120,220,255,.25)'); circ(0, -8, 15, 'rgba(160,230,255,.65)'); circ(0, -4, 7, '#8cf06a'); circ(-2.5, -5, 1.8, '#111'); circ(2.5, -5, 1.8, '#111');
    const g = ctx.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, '#e1e6f0'); g.addColorStop(1, '#7a8296'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 6, 34, 11, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a5166'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = -2; i <= 2; i++) circ(i * 12, 8, 3, Math.floor(w * 4 + i) % 2 ? '#ffe14a' : '#ff5a5a');
  },
  '🤖'(w) {   // icy robot
    ctx.strokeStyle = '#8aa0b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -35); ctx.stroke(); circ(0, -37, 4, Math.sin(w * 6) > 0 ? '#ff5050' : '#702020');
    rr(-22, -26, 44, 40, 10); const g = ctx.createLinearGradient(0, -26, 0, 14); g.addColorStop(0, '#dff3ff'); g.addColorStop(1, '#7ab2d8'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#4a7a9a'; ctx.lineWidth = 3; ctx.stroke();
    rr(-17, -17, 34, 14, 6); ctx.fillStyle = '#10202e'; ctx.fill(); circ(-8, -10, 4, '#ff4040'); circ(8, -10, 4, '#ff4040'); ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -17); ctx.lineTo(-3, -13); ctx.moveTo(14, -17); ctx.lineTo(3, -13); ctx.stroke();
    ctx.fillStyle = '#10202e'; ctx.fillRect(-12, 3, 24, 7); ctx.strokeStyle = '#7ab2d8'; ctx.lineWidth = 1; for (let i = -9; i <= 9; i += 6) { ctx.beginPath(); ctx.moveTo(i, 3); ctx.lineTo(i, 10); ctx.stroke(); } circ(-18, 4, 2, '#4a7a9a'); circ(18, 4, 2, '#4a7a9a');
  },
  '🌪️'(w) {   // tornado
    for (let i = 0; i < 6; i++) { const y = -26 + i * 9, rw = 28 - i * 4, sx = Math.sin(w * 3 + i) * 3; ctx.fillStyle = i % 2 ? '#a9b2c4' : '#c8d0de'; ctx.beginPath(); ctx.ellipse(sx, y, rw, 6, 0, 0, 7); ctx.fill(); }
    mEye(-8, -22, 6, 0); mEye(8, -22, 6, 0); mBrow(-8, -22, 6, 1); mBrow(8, -22, 6, 1); ctx.fillStyle = '#334'; ctx.beginPath(); ctx.ellipse(0, -11, 5, 3, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) { const a = w * 4 + i * 1.6; circ(Math.cos(a) * 30, -10 + Math.sin(a * 1.3) * 14, 2.5, '#8a7a64'); }
  },
  '⛈️'(w) {   // angry storm cloud with lightning
    const f = Math.sin(w * 7) > .55; ctx.fillStyle = '#4b4f68'; for (const [x, y, r] of [[-20, 4, 15], [-6, -8, 19], [12, -4, 17], [24, 6, 13], [0, 8, 18]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#6b708c'; for (const [x, y, r] of [[-8, -12, 9], [12, -8, 8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    mEye(-8, 0, 6, 0); mEye(8, 0, 6, 0); mBrow(-8, 0, 6, 1); mBrow(8, 0, 6, 1); mTeeth(0, 10, 16, 4, 6);
    ctx.fillStyle = f ? '#fffbe0' : '#ffd93d'; ctx.beginPath(); ctx.moveTo(-3, 18); ctx.lineTo(8, 18); ctx.lineTo(1, 28); ctx.lineTo(9, 28); ctx.lineTo(-6, 42); ctx.lineTo(-1, 31); ctx.lineTo(-8, 31); ctx.closePath(); ctx.fill();
    if (f) { ctx.fillStyle = 'rgba(255,255,200,.25)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill(); }
  },
  '🔥'(w) {   // fire sprite
    mGlow(50, 'rgba(255,140,30,.35)'); const fl = (k) => Math.sin(w * 8 + k) * 3;
    ctx.fillStyle = '#ff5a1a'; ctx.beginPath(); ctx.moveTo(0, -36 + fl(0)); ctx.quadraticCurveTo(16, -16, 22, 4); ctx.quadraticCurveTo(24, 24, 0, 26); ctx.quadraticCurveTo(-24, 24, -22, 4); ctx.quadraticCurveTo(-16, -16, 0, -36 + fl(0)); ctx.fill();
    ctx.fillStyle = '#ffb21a'; ctx.beginPath(); ctx.moveTo(0, -20 + fl(1)); ctx.quadraticCurveTo(12, -4, 14, 8); ctx.quadraticCurveTo(14, 22, 0, 22); ctx.quadraticCurveTo(-14, 22, -14, 8); ctx.quadraticCurveTo(-12, -4, 0, -20 + fl(1)); ctx.fill();
    mEye(-7, 2, 5, 0); mEye(7, 2, 5, 0); mBrow(-7, 2, 5, 1); mBrow(7, 2, 5, 1); ctx.fillStyle = '#7a1a00'; ctx.beginPath(); ctx.arc(0, 11, 6, 0, 3.14); ctx.fill();
  },
  '🌞'(w) {   // angry sun
    mGlow(60, 'rgba(255,200,40,.4)'); ctx.save(); ctx.rotate(w * .8); ctx.fillStyle = '#ff9a1a'; for (let i = 0; i < 12; i++) { ctx.rotate(.5236); ctx.beginPath(); ctx.moveTo(-5, -26); ctx.lineTo(0, -40 - Math.sin(w * 6 + i) * 3); ctx.lineTo(5, -26); ctx.fill(); } ctx.restore();
    const g = ctx.createRadialGradient(-6, -8, 4, 0, 0, 28); g.addColorStop(0, '#fff6a0'); g.addColorStop(1, '#ffae1a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
    mEye(-9, -3, 6, 0); mEye(9, -3, 6, 0); mBrow(-9, -3, 6, 1); mBrow(9, -3, 6, 1); mTeeth(0, 9, 18, 5, 6, '#fff'); ctx.strokeStyle = '#a03000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 9); ctx.lineTo(9, 9); ctx.stroke(); circ(-17, 6, 4, 'rgba(255,80,40,.5)'); circ(17, 6, 4, 'rgba(255,80,40,.5)');
  },
  '☄️'(w) {   // comet creature with a flaming tail
    const g = ctx.createLinearGradient(40, -30, -4, 0); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(1, 'rgba(255,200,60,.95)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-2, -16); ctx.quadraticCurveTo(24 + Math.sin(w * 7) * 4, -24, 48, -34); ctx.quadraticCurveTo(26, -4, 48, 14); ctx.quadraticCurveTo(24, 20, -2, 18); ctx.fill();
    mBlob(21, 20, '#b8a48a', '#5a4a3a', w); circ(-8, 10, 4, 'rgba(0,0,0,.25)'); circ(8, 12, 3, 'rgba(0,0,0,.25)'); mEye(-7, -3, 6, -.5); mEye(7, -3, 6, -.5); mBrow(-7, -3, 6, 1); mBrow(7, -3, 6, 1); ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.ellipse(0, 9, 8, 4, 0, 0, 7); ctx.fill(); mTeeth(0, 6, 12, 4, 4);
  },
  '👹'(w) {   // red ogre with horns and tusks
    ctx.fillStyle = '#f2e6c0'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 12, -20); ctx.quadraticCurveTo(s * 26, -32, s * 22, -44); ctx.quadraticCurveTo(s * 14, -30, s * 6, -22); ctx.fill(); }
    mBlob(26, 26, '#ff6a5a', '#a01818', w * .5); mEye(-10, -4, 7, 0); mEye(10, -4, 7, 0); circ(-10, -4, 3.5, '#ffd93d'); circ(10, -4, 3.5, '#ffd93d'); circ(-10, -4, 1.6, '#111'); circ(10, -4, 1.6, '#111'); mBrow(-10, -4, 7, 1.4); mBrow(10, -4, 7, 1.4);
    ctx.fillStyle = '#2a0808'; ctx.beginPath(); ctx.ellipse(0, 12, 12, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, 8); ctx.lineTo(s * 11, -2 + Math.sin(w * 4) * 0); ctx.lineTo(s * 4, 8); ctx.fill(); }
  },
};
function drawMonster(kind, x, y, size = 56, rot = 0, ph = 0, dead = false) {
  const f = MON[kind]; if (!f) { emoji(kind, x, y, size, rot); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const k = size / 56; ctx.scale(k * (dead ? 1 : 1 + Math.sin(t * 9 + ph) * .04), k * (dead ? 1 : 1 - Math.sin(t * 9 + ph) * .04));
  if (dead) { ctx.globalAlpha = .9; }
  f(t + ph); ctx.restore();
}
function drawEater(e) {
  const wob = Math.sin(t * 6 + e.ph) * .08;
  ctx.save(); ctx.translate(e.cx, e.cy); if (e.dead) ctx.rotate(e.rot); ctx.scale(1 + wob, 1 - wob);
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 40); g.addColorStop(0, '#2a0b3d'); g.addColorStop(1, 'rgba(20,0,35,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill();
  circ(0, 0, 24, '#1b0a2b'); ctx.strokeStyle = '#1b0a2b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.lineTo(Math.cos(a + .4) * 36, Math.sin(a + .4) * 36); ctx.stroke(); }
  circ(-8, -4, 6, '#fff'); circ(8, -4, 6, '#fff'); circ(-8, -4, 3, '#a0f'); circ(8, -4, 3, '#a0f');
  ctx.restore();
}
function collectLights() {
  const h = hero, out = [{ x: h.x - camX, y: h.y - 40, r: (L.lightR || 100) * (h.lightMul || 1) }];
  for (const a of pickups) out.push({ x: a.x - camX, y: a.y, r: 55 });
  for (const it of items) if (!it.got) out.push({ x: it.x - camX, y: it.y, r: 50 });
  out.push({ x: L.wh.x - camX, y: L.wh.y - 75, r: 120 });
  for (const c of cps) out.push({ x: c.x - camX, y: c.y - 40, r: 50 });
  for (const sp of spots) if (sp.tp > 0) out.push({ x: sp.x - camX, y: sp.y, r: sp.r, a: clamp(Math.min(sp.tp / .2, (2 - sp.tp) / .5), 0, 1) });
  return out;
}
function drawDarkness() {
  if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = W; darkCv.height = H; darkCtx = darkCv.getContext('2d'); }
  const d = darkCtx; d.globalCompositeOperation = 'source-over'; d.fillStyle = 'rgba(0,0,6,.985)'; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'destination-out';
  for (const l of collectLights()) {
    const a = l.a === undefined ? 1 : l.a, g = d.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(.75, 'rgba(0,0,0,' + .97 * a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g; d.beginPath(); d.arc(l.x, l.y, l.r, 0, 7); d.fill();
  }
  ctx.drawImage(darkCv, 0, 0);
  { const l0 = collectLights()[0], gl = ctx.createRadialGradient(l0.x, l0.y, l0.r * .2, l0.x, l0.y, l0.r); gl.addColorStop(0, 'rgba(255,240,180,.0)'); gl.addColorStop(.8, 'rgba(255,230,150,.10)'); gl.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = gl; ctx.fillRect(l0.x - l0.r, l0.y - l0.r, l0.r * 2, l0.r * 2); }
  ctx.save(); ctx.translate(-camX, 0);   // things that must stay visible in the dark
  for (const r of rocks) if (r.warn > 0) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 20); txt('!', r.x, 40, 40, '#ff4d4d'); ctx.globalAlpha = 1; }
  for (const e of enemies) if (e.eater && !e.dead) for (const ex of [-8, 8]) { circ(e.cx + ex, e.cy - 4, 11, 'rgba(255,80,255,.25)'); circ(e.cx + ex, e.cy - 4, 5, '#ff7bff'); }
  for (const x of texts) { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 28, x.c); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawPlat(p) {
  if (p.x - camX > W + 20 || p.x + p.w - camX < -20) return;
  const x = p.x;   // already inside the camera translate
  if (p.van) ctx.globalAlpha = p.off ? .2 : p.blink ? .4 + .4 * Math.sin(t * 40) : 1;
  const C = L.pc || { Mars: ['#b5532f', '#e0814f'], Venus: ['#a8741f', '#e8b84a'], Saturn: ['#a99b80', '#efe2c8'] }[L.name];
  const ph2 = Math.min(p.h, H + 200 - p.y), pg = ctx.createLinearGradient(0, p.y, 0, p.y + Math.min(ph2, 120)); pg.addColorStop(0, C[0]); pg.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = C[0]; rr(x, p.y, p.w, ph2, 8); ctx.fill(); ctx.fillStyle = pg; rr(x, p.y, p.w, ph2, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2; for (let k = 1; k < 4 && 36 * k < ph2; k++) { ctx.beginPath(); ctx.moveTo(x + 4, p.y + 30 + k * 26); for (let q = 0; q <= p.w; q += 24) ctx.lineTo(x + q, p.y + 30 + k * 26 + Math.sin(q * .05 + k) * 4); ctx.stroke(); }
  if (L.name === 'The Sun') { ctx.strokeStyle = 'rgba(255,150,30,.8)'; ctx.lineWidth = 2; for (let q = 30; q < p.w - 20; q += 70) { ctx.beginPath(); ctx.moveTo(x + q, p.y + 14); ctx.lineTo(x + q + 10, p.y + 30); ctx.lineTo(x + q - 4, p.y + 48); ctx.stroke(); } }
  if (L.name === 'Saturn') { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let q = 18; q < p.w - 10; q += 52) { ctx.beginPath(); ctx.moveTo(x + q, p.y + 12); ctx.lineTo(x + q + 4, p.y + 30); ctx.lineTo(x + q + 9, p.y + 12); ctx.fill(); } }
  if (L.name === 'Venus') { ctx.fillStyle = '#9be03a'; for (let q = 25; q < p.w - 15; q += 90) { ctx.beginPath(); ctx.ellipse(x + q, p.y + 20 + Math.sin(t * 2 + q) * 4, 3, 6, 0, 0, 7); ctx.fill(); } }
  ctx.fillStyle = C[1]; rr(x, p.y, p.w, 12, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 6, p.y + 2, p.w - 12, 2);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 20; i < p.w - 10; i += 46) { ctx.beginPath(); ctx.ellipse(x + i, p.y + 28 + (i * 7 % 30), 9, 5, 0, 0, 7); ctx.fill(); }
  if (p.mx || p.my) { ctx.fillStyle = '#ffd93d'; ctx.fillRect(x + 6, p.y + 18, p.w - 12, 4); }
  ctx.globalAlpha = 1;
}

function suitLimb(x, y, a1, l1, a2, l2, w, col, edge) {   // a two-segment limb: returns the end point
  const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1, x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); return [x2, y2, a1 + a2];
}
function drawSuitAyaan(h, scale = 1) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(scale, scale);
  if (!h.dead) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 3, 24, 6, 0, 0, 7); ctx.fill(); if (h.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = .4; }
  else { ctx.translate(0, -40); ctx.rotate(h.rot); ctx.translate(0, 40); }
  if (h.crouch) ctx.scale(1.12, .62);
  ctx.scale(h.face, 1);
  const air = h.on === null && !h.dead && h.y < 449, moving = !air && Math.abs(Math.sin(h.walk * .5)) > 0 && h.walk !== (h._w0 || 0); h._w0 = h.walk;
  const ph = h.walk, sw = air ? 0 : Math.sin(ph), bob = air ? 0 : Math.abs(Math.cos(ph)) * (moving ? 2.5 : 0) + (moving ? 0 : Math.sin(t * 2) * .8);
  const SUIT = '#eef3f9', SH = '#b9c6d8', EDGE = '#6b7a90', BOOT = '#59647a';
  ctx.translate(0, -bob);
  // far limbs (darker)
  let la = air ? -.25 : -sw * .75, lk = air ? .7 : Math.max(0, sw) * .9 + .05;
  { const [fx, fy, fa] = suitLimb(-2, -28, la, 14, lk, 14, 12, SH, EDGE); ctx.save(); ctx.translate(fx, fy); ctx.rotate(-fa); ctx.fillStyle = '#3f485c'; rr(-6, -3, 17, 9, 4); ctx.fill(); ctx.restore(); }
  { const aa = air ? -2.5 : sw * .8; suitLimb(-2, -58, aa, 12, air ? .3 : .5 + Math.max(0, -sw) * .4, 12, 10, SH, EDGE); }
  // backpack with tubes
  const bp = ctx.createLinearGradient(-28, 0, -12, 0); bp.addColorStop(0, '#7e8aa0'); bp.addColorStop(1, '#a9b6c8'); ctx.fillStyle = bp; ctx.strokeStyle = EDGE; ctx.lineWidth = 2; rr(-27, -66, 16, 40, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff7a1a'; ctx.fillRect(-25, -60, 12, 4); circ(-19, -46, 2.5, Math.sin(t * 5) > 0 ? '#5dffa0' : '#2a7a4a'); ctx.strokeStyle = '#444c5e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -58); ctx.quadraticCurveTo(-6, -52, -2, -60); ctx.stroke();
  // torso
  const tg = ctx.createLinearGradient(-14, 0, 16, 0); tg.addColorStop(0, SH); tg.addColorStop(.35, SUIT); tg.addColorStop(1, '#dfe7f1'); ctx.fillStyle = tg; ctx.strokeStyle = EDGE; ctx.lineWidth = 2; rr(-14, -66, 30, 42, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff7a1a'; ctx.fillRect(-14, -41, 30, 5); ctx.fillStyle = '#39445a'; rr(2, -60, 11, 9, 2); ctx.fill(); circ(5, -57, 1.6, '#ff4040'); circ(9, -57, 1.6, '#5dffa0'); ctx.fillStyle = '#7df9ff'; ctx.fillRect(4, -54, 7, 2);
  circ(-6, -52, 6, '#ff3b3b'); txt('A', -6, -52, 9, '#fff', 'center', '#a00');
  // near leg + boot
  la = air ? .55 : sw * .75; lk = air ? 1.0 : Math.max(0, -sw) * .9 + .05;
  { const [fx, fy, fa] = suitLimb(2, -28, la, 14, lk, 14, 13, SUIT, EDGE); ctx.save(); ctx.translate(fx, fy); ctx.rotate(-fa); ctx.fillStyle = BOOT; rr(-6, -3, 19, 10, 4); ctx.fill(); ctx.fillStyle = '#8895ad'; ctx.fillRect(-6, 3, 19, 3); ctx.restore(); }
  // head: helmet shell, face in profile, visor
  ctx.save(); ctx.translate(0, -86);
  ctx.fillStyle = '#d2dbe8'; ctx.beginPath(); ctx.ellipse(0, 22, 14, 6, 0, 0, 7); ctx.fill();   // neck ring
  const hs = ctx.createRadialGradient(-6, -8, 4, 0, 0, 27); hs.addColorStop(0, '#ffffff'); hs.addColorStop(1, '#c4d0e0'); ctx.fillStyle = hs; ctx.strokeStyle = EDGE; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-2, 0, 25, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(-22, -29); ctx.stroke(); circ(-22, -30, 3, '#ff3b3b');
  ctx.save(); ctx.beginPath(); ctx.ellipse(7, 1, 19, 21, 0, 0, 7); ctx.clip();   // the visor opening
  const vg = ctx.createLinearGradient(-10, -20, 24, 20); vg.addColorStop(0, '#3a5a82'); vg.addColorStop(1, '#16283f'); ctx.fillStyle = vg; ctx.fillRect(-14, -24, 44, 48);
  ctx.fillStyle = '#f5c18c'; ctx.beginPath(); ctx.ellipse(8, 2, 13, 16, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e4a874'; ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(25, 5); ctx.lineTo(19, 8); ctx.fill();   // nose
  ctx.fillStyle = '#1e1a1a'; ctx.beginPath(); ctx.ellipse(6, -11, 14, 8, -.15, Math.PI, 0); ctx.fill();   // hair
  if (h.dead) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(18, 2); ctx.moveTo(18, -6); ctx.lineTo(10, 2); ctx.stroke(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(16, 11, 3, 4, 0, 0, 7); ctx.fill(); }
  else { const bl = (t % 3.2) < .12; if (bl) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(19, -2); ctx.stroke(); } else { circ(15, -2, 4.6, '#fff'); circ(17, -2, 2.5, '#1a1a2a'); circ(17.8, -2.8, .9, '#fff'); } ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(11, -7); ctx.lineTo(20, -7.5); ctx.stroke(); ctx.strokeStyle = '#a24a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(16, 6, 4.5, .15, 2.2); ctx.stroke(); circ(12, 6, 2.6, 'rgba(255,110,90,.35)'); }
  ctx.fillStyle = 'rgba(160,220,255,.20)'; ctx.fillRect(-14, -24, 44, 48); ctx.restore();
  ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(7, 1, 19, 21, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(7, 1, 14, 3.6, 4.5); ctx.stroke();   // glass glint
  ctx.restore();
  // near arm (in front of the body)
  { const aa = air ? 2.6 : -sw * .8, [hx, hy] = suitLimb(5, -58, aa, 12, air ? -.3 : .5 + Math.max(0, sw) * .4, 12, 11, SUIT, EDGE); circ(hx, hy, 6, '#ff9a3a'); ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function bubble(s, x, y) {
  ctx.font = `bold 20px ${FONT}`; const w = ctx.measureText(s).width + 28; x = clamp(x, w / 2 + 6, W - w / 2 - 6); y = Math.max(y, 30);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3; rr(x - w / 2, y - 18, w, 36, 14); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, y + 17); ctx.lineTo(x, y + 30); ctx.lineTo(x + 8, y + 17); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y + 1);
}
function drawRocket(x, y, scale = 1, rot = 0, flame = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(rot);
  if (flame) {   // engine plume: glow, a long outer flame, a hot core
    const fl = 30 + Math.random() * 18; mGlowAt(-48 - fl * .4, 0, 46, 'rgba(255,150,40,.5)');
    let fg = ctx.createLinearGradient(-42, 0, -42 - fl * 1.5, 0); fg.addColorStop(0, '#fff6c0'); fg.addColorStop(.35, '#ffb52a'); fg.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-42, -9); ctx.quadraticCurveTo(-42 - fl * .8, -6, -42 - fl * 1.5, 0); ctx.quadraticCurveTo(-42 - fl * .8, 6, -42, 9); ctx.fill();
    fg = ctx.createLinearGradient(-42, 0, -42 - fl, 0); fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-42, -4.5); ctx.lineTo(-42 - fl, 0); ctx.lineTo(-42, 4.5); ctx.fill();
  }
  const fin = (sgn) => { const fg2 = ctx.createLinearGradient(0, 0, 0, 34 * sgn); fg2.addColorStop(0, '#ff5a4a'); fg2.addColorStop(1, '#a01818'); ctx.fillStyle = fg2; ctx.strokeStyle = '#6a0e0e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-26, 9 * sgn); ctx.lineTo(-54, 36 * sgn); ctx.lineTo(-46, 6 * sgn); ctx.lineTo(-8, 13 * sgn); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  fin(-1); fin(1);
  ctx.fillStyle = '#5a6478'; ctx.beginPath(); ctx.moveTo(-44, -9); ctx.lineTo(-38, -12); ctx.lineTo(-38, 12); ctx.lineTo(-44, 9); ctx.fill();
  const bg = ctx.createLinearGradient(0, -20, 0, 20); bg.addColorStop(0, '#ffffff'); bg.addColorStop(.5, '#dfe7f2'); bg.addColorStop(1, '#8c9ab2'); ctx.fillStyle = bg; ctx.strokeStyle = '#5a6a84'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-40, -15); ctx.quadraticCurveTo(10, -24, 30, -12); ctx.quadraticCurveTo(52, 0, 30, 12); ctx.quadraticCurveTo(10, 24, -40, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
  const ng = ctx.createLinearGradient(0, -14, 0, 14); ng.addColorStop(0, '#ff6a5a'); ng.addColorStop(1, '#b01c1c'); ctx.fillStyle = ng; ctx.beginPath(); ctx.moveTo(26, -13); ctx.quadraticCurveTo(54, 0, 26, 13); ctx.quadraticCurveTo(34, 0, 26, -13); ctx.fill();
  ctx.fillStyle = '#e8402f'; ctx.fillRect(-20, -17, 6, 34); ctx.fillStyle = '#2a3550'; ctx.fillRect(-12, -17, 2, 34);
  ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.ellipse(-4, -12, 24, 2.5, -.04, 0, 7); ctx.fill();
  circ(6, -1, 12.5, '#9aa8c0'); circ(6, -1, 10.5, '#4a8ccf'); circ(6, -1, 8, '#f5c18c'); circ(8, -2, 2.2, '#fff'); circ(9, -2, 1.1, '#222'); ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(9, 2, 2.6, .2, 2.6); ctx.stroke(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(5, -4, 8, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(2, -7, 5, 2, -.6, 0, 7); ctx.fill();
  ctx.restore();
}
function drawSpaceBG(p) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#01010a'); g.addColorStop(.6, '#0a0620'); g.addColorStop(1, '#1a0f3a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const mv = state === 'fly' ? 1 : .15, sc = (state === 'fly' && fly ? fly.p : t) * 40 * mv;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-.5);   // the Milky Way: a soft dusty band
  const mw = ctx.createLinearGradient(0, -140, 0, 140); mw.addColorStop(0, 'rgba(120,100,200,0)'); mw.addColorStop(.5, 'rgba(190,170,255,.16)'); mw.addColorStop(1, 'rgba(120,100,200,0)'); ctx.fillStyle = mw; ctx.fillRect(-700, -140, 1400, 280);
  ctx.fillStyle = 'rgba(0,0,0,.10)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(((i * 190 - sc * .2) % 1400 + 1400) % 1400 - 700, Math.sin(i * 2.1) * 60, 90, 18, 0, 0, 7); ctx.fill(); } ctx.restore();
  for (const [nx, ny, nr, nc] of [[190, 120, 240, 'rgba(90,50,190,.22)'], [820, 420, 280, 'rgba(190,50,130,.16)'], [560, 60, 200, 'rgba(40,110,210,.14)']]) { const x = ((nx - sc * .1) % (W + 500) + W + 500) % (W + 500) - 250; mGlowAt(x, ny, nr, nc); }
  for (const s of bgd.stars) {
    const sp = (s.l + 1) * 140 * mv; s.x -= sp * .016 * (paused || state === 'gameover' ? 0 : 1); if (s.x < 0) { s.x = W; s.y = rnd(0, H); }
    const a = .45 + .45 * Math.sin(t * 2 + s.p), col = s.p > 4.6 ? '#bcd4ff' : s.p < 1.3 ? '#ffe6b0' : '#fff'; ctx.globalAlpha = a; circ(s.x, s.y, s.s * (s.l + 1) * .55, col);
    if (s.l === 2 && s.s > 1.7) { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.globalAlpha = a * .6; ctx.beginPath(); ctx.moveTo(s.x - 7, s.y); ctx.lineTo(s.x + 7, s.y); ctx.moveTo(s.x, s.y - 7); ctx.lineTo(s.x, s.y + 7); ctx.stroke(); }
  } ctx.globalAlpha = 1;
  skyFX(gfxDt(), state === 'fly' ? .5 : .25, 0);
}
function drawPeak(p) {
  const [ax, ay, bx, by, qx, qy] = peakTri(p), bottom = p.from === 'bottom', g = ctx.createLinearGradient(0, bottom ? by : 0, 0, bottom ? H : by);
  if (bottom) { g.addColorStop(0, '#f6e7cf'); g.addColorStop(.35, '#d9a770'); g.addColorStop(1, '#9a5f38'); } else { g.addColorStop(0, '#3a2c3c'); g.addColorStop(1, '#7a5d70'); }
  ctx.fillStyle = g; ctx.strokeStyle = bottom ? '#d9a770' : '#6a4f62'; ctx.lineWidth = 16; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(qx, qy); ctx.closePath(); ctx.fill(); ctx.stroke();
  const d = bottom ? 1 : -1, c1 = bottom ? 'rgba(255,248,235,.92)' : 'rgba(150,120,140,.9)';
  circ(bx, by + d * 12, 22, c1); circ(bx - 28, by + d * 36, 17, c1); circ(bx + 28, by + d * 36, 17, c1);
}
function drawFlyer(h) {
  ctx.save(); ctx.translate(h.x, h.y); if (!h.dead) ctx.rotate(clamp(h.vy / 900, -.4, .5));
  if (!h.dead && (keys.Space || keys.ArrowUp || keys.KeyW)) { const fl = 22 + Math.random() * 16; ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.moveTo(-26, 16); ctx.lineTo(-17, 16 + fl); ctx.lineTo(-8, 16); ctx.fill(); ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(-23, 16); ctx.lineTo(-17, 16 + fl * .6); ctx.lineTo(-11, 16); ctx.fill(); }
  const hh = { x: 0, y: 42, face: 1, dead: h.dead, rot: h.rot, inv: h.inv, walk: 0, on: null, crouch: false, hh: 70, hp: h.hp };
  drawSuitAyaan(hh); ctx.restore();
}
function drawFlightWorld() {
  const h = hero, grsK = ss(h.x, L.grs0 - 500, L.grs0 + 300), eyeK = Math.min(ss(h.x, L.eye0 - 250, L.eye0 + 150), 1 - ss(h.x, L.eye1 - 150, L.eye1 + 250)), storm = grsK * (1 - eyeK);
  ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix('#c98b55', '#4a0e0a', storm)); g.addColorStop(1, mix('#f0cc99', '#8a2418', storm)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,235,200,' + (.14 * (1 - storm * .7)) + ')'; ctx.fillRect(0, 30 + i * 90 + Math.sin(t * .2 + i) * 8, W, 26); }
  if (grsK > .02) {   // the Great Red Spot: a giant swirling storm behind everything
    ctx.save(); ctx.globalAlpha = .7 * grsK; ctx.translate(W * .55 - camX * .04, 270);
    for (let i = 0; i < 9; i++) { ctx.save(); ctx.rotate(t * .25 * (i % 2 ? 1 : -1) + i * .7); ctx.strokeStyle = i % 2 ? 'rgba(255,140,90,.5)' : 'rgba(255,220,180,.35)'; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(0, 0, 120 + i * 38, 70 + i * 22, 0, 0, 5.2); ctx.stroke(); ctx.restore(); }
    circ(0, 0, 70, eyeK > .5 ? 'rgba(255,240,200,.8)' : 'rgba(60,10,10,.7)'); ctx.restore();
  }
  mountains(bgd.far, .1, H + 10, mix('#c98b55', '#5a1a14', storm)); mountains(bgd.near, .25, H + 10, mix('#b0764a', '#3a0f0c', storm));
  ctx.save(); ctx.translate(-camX, 0);
  for (const z of (L.winds || [])) {
    if (z.x1 < camX - 50 || z.x0 > camX + W + 50) continue;
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(z.x0, 0, z.x1 - z.x0, H); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3; const wd = z.x1 - z.x0;
    for (let i = 0; i < 14; i++) {
      const px = z.x0 + ((((i * 97 + (z.ax ? t * 500 * Math.sign(z.ax) : 0)) % wd) + wd) % wd), py = (((i * 131 + (z.ay ? t * 600 * Math.sign(z.ay) : 0)) % H) + H) % H;
      ctx.beginPath(); ctx.moveTo(px, py); if (z.ay) ctx.lineTo(px, py + 40 * Math.sign(z.ay)); else ctx.lineTo(px + 50 * Math.sign(z.ax), py); ctx.stroke();
    }
    ctx.globalAlpha = .7 + .3 * Math.sin(t * 6); txt(z.label, (z.x0 + z.x1) / 2, 90, 28, '#fff'); ctx.globalAlpha = 1;
  }
  for (const c of cps) { ctx.strokeStyle = c.on ? 'rgba(124,252,0,.7)' : 'rgba(255,255,255,.45)'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(c.x, 0); ctx.lineTo(c.x, H); ctx.stroke(); ctx.setLineDash([]); emoji(c.on ? '🟢' : '🚩', c.x, 40, 34); }
  for (const p of L.peaks) if (p.x > camX - 200 && p.x < camX + W + 200) drawPeak(p);
  const open = collected >= L.need, wx = L.wh.x;
  for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(wx, 270); ctx.rotate(Math.sin(t + i) * .05); ctx.strokeStyle = open ? ['#7df9ff', '#b57bff', '#fff'][i % 3] : '#555a66'; ctx.lineWidth = 6; ctx.globalAlpha = .9 - i * .09; ctx.beginPath(); ctx.ellipse(0, 0, 46 - i * 5 + Math.sin(t * 3 + i) * 4, 250 - i * 28, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (!open) txt('🔒 needs ' + L.need + ' sparks', wx, 270, 24);
  for (const it of items) if (!it.got) emoji(L.itemE, it.x, it.y + Math.sin(t * 3 + it.ph) * 6, 40, Math.sin(t * 2 + it.ph) * .2);
  for (const e of enemies) drawMonster('⛈️', e.cx, e.cy, 70, e.dead ? e.rot : 0, e.ph, e.dead);
  for (const a of pickups) drawAtom(a.x, a.y, 13, a.ph);
  for (const k of strikes) {
    if (k.warn > 0) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 30); ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(k.x, 0); ctx.lineTo(k.x, H); ctx.stroke(); ctx.setLineDash([]); emoji('⚡', k.x, 36, 38); ctx.globalAlpha = 1; }
    else { ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(k.x, 0); for (let y = 40; y < H; y += 40) ctx.lineTo(k.x + Math.sin(y * 7 + k.on * 50) * 24, y); ctx.lineTo(k.x, H); ctx.strokeStyle = 'rgba(160,120,255,.4)'; ctx.lineWidth = 28; ctx.stroke(); ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 10; ctx.stroke(); }
  }
  drawFlyer(h);
  for (const p of parts) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); ctx.globalAlpha = 1; }
  for (const x of texts) { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 28 + Math.sin(x.t * 10) * 2, x.c); ctx.globalAlpha = 1; }
  ctx.restore();
  if (storm > .02) {   // red fog + heavy rain hide the view
    const fog = (.3 + .15 * Math.sin(t * 1.1)) * storm; ctx.fillStyle = 'rgba(90,15,10,' + fog + ')'; ctx.fillRect(0, 0, W, H);
    const fg = ctx.createLinearGradient(0, 0, W, 0); fg.addColorStop(0, 'rgba(60,10,8,0)'); fg.addColorStop(1, 'rgba(60,10,8,' + .5 * storm + ')'); ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(210,225,255,' + .5 * storm + ')'; ctx.lineWidth = 2;
    for (let i = 0; i < 110; i++) { const rx = ((i * 97 - t * 300) % W + W) % W, ry = (i * 61 + t * 900) % H; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 18, ry + 42); ctx.stroke(); }
  }
  if (eyeK > .02) { const eg = ctx.createRadialGradient(W / 2, 270, 40, W / 2, 270, 520); eg.addColorStop(0, 'rgba(255,250,220,' + .35 * eyeK + ')'); eg.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = eg; ctx.fillRect(0, 0, W, H); }
  if (hero.sayT > 0) bubble(hero.say, hero.x - camX, hero.y - (hero.dead ? 70 : 85));
  drawHUD(); ctx.restore();
}
function drawWorld() {
  if (L.flight) return drawFlightWorld();
  ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
  drawWorldBG();
  // far wormhole glow hint
  drawChasm();
  ctx.save(); ctx.translate(-camX, 0);
  plats.forEach(drawPlat);
  for (const z of L.warps || []) {   // time-warp zones
    const mx = (z.x0 + z.x1) / 2; ctx.fillStyle = 'rgba(150,100,255,.09)'; ctx.fillRect(z.x0, 0, z.x1 - z.x0, GY); ctx.strokeStyle = 'rgba(190,140,255,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(mx, 250, 40 + i * 50 + (t * 30 % 50), 20 + i * 25, 0, 0, 7); ctx.stroke(); }
    emoji('⏳', mx, 120, 50);
  }
  for (const w of L.wells || []) {   // gravity wells
    ctx.save(); ctx.translate(w.x, w.y);
    for (let i = 0; i < 4; i++) { ctx.rotate(t * (i % 2 ? 1 : -1) * .8); ctx.strokeStyle = 'rgba(181,123,255,' + (.8 - i * .15) + ')'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.arc(0, 0, w.r * (1 - i * .22), 0, 6); ctx.stroke(); }
    ctx.setLineDash([]); circ(0, 0, 14, '#000'); ctx.restore();
  }
  for (const v of (L.vents || [])) {
    circ(v.x, v.y - 3, 22, (v.on || v.warn) ? '#ff5a1f' : '#3a1c0a');
    if (v.warn) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 30); circ(v.x, v.y - 3, 14, '#ffd93d'); ctx.globalAlpha = 1; }
    if (v.on) { const gg = ctx.createLinearGradient(0, v.y - 150, 0, v.y); gg.addColorStop(0, 'rgba(255,200,40,0)'); gg.addColorStop(1, 'rgba(255,90,20,.9)'); ctx.fillStyle = gg; rr(v.x - 22, v.y - 150, 44, 150, 18); ctx.fill(); for (let i = 0; i < 3; i++) emoji('🔥', v.x + Math.sin(t * 20 + i) * 6, v.y - 30 - i * 45, 40); }
  }
  for (const c of cps) { ctx.fillStyle = '#ddd'; ctx.fillRect(c.x - 2, c.y - 70, 4, 70); emoji(c.on ? '🟢' : '🚩', c.x + 14, c.y - 62, 28); }
  // wormhole
  const wx = L.wh.x, wy = L.wh.y - 75, open = collected >= L.need;
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(wx, wy); ctx.rotate(t * (open ? 2.5 : .6) * (i % 2 ? 1 : -1) + i); ctx.strokeStyle = open ? ['#7df9ff', '#b57bff', '#fff'][i % 3] : '#555a66'; ctx.lineWidth = 5; ctx.globalAlpha = .9 - i * .1; ctx.beginPath(); ctx.ellipse(0, 0, 62 - i * 9, 36 - i * 5, i * .5, 0, 5.2); ctx.stroke(); ctx.restore(); }
  circ(wx, wy, 14, open ? '#fff' : '#222'); if (!open) txt('🔒', wx, wy - 6, 22);
  for (const a of pickups) drawAtom(a.x, a.y, 13, a.ph);
  for (const it of items) if (!it.got) { emoji(L.itemE, it.x, it.y + Math.sin(t * 3 + it.ph) * 6, 34, Math.sin(t * 2 + it.ph) * .2); }
  for (const e of enemies) {
    const cy = e.fly ? e.cy : e.cy - 28;
    if (!e.dead && !e.fly) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(e.cx, e.cy + 2, 22, 6, 0, 0, 7); ctx.fill(); }
    if (e.eater) drawEater(e); else drawMonster(e.e, e.cx, cy, e.big || 62, e.dead ? e.rot : 0, e.ph, e.dead);
  }
  for (const r of rocks) { if (r.warn > 0) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 20); txt('!', r.x, 40, 40, '#ff4d4d'); ctx.globalAlpha = 1; } else { ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot); circ(0, 0, r.r, '#8a7a64'); circ(-8, -6, 7, '#6e604d'); circ(9, 7, 5, '#6e604d'); ctx.restore(); } }
  for (const sh of showers) {
    const mid = (sh.x0 + sh.x1) / 2, a = sh.warn > 0 ? .1 + .08 * Math.sin(t * 12) : .13;
    ctx.fillStyle = 'rgba(182,255,59,' + a + ')'; ctx.fillRect(sh.x0, 0, sh.x1 - sh.x0, GY);
    ctx.strokeStyle = 'rgba(182,255,59,.8)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(sh.x0, 0); ctx.lineTo(sh.x0, GY); ctx.moveTo(sh.x1, 0); ctx.lineTo(sh.x1, GY); ctx.stroke(); ctx.setLineDash([]);
    emoji('🌧️', mid, 75 + Math.sin(t * 3) * 4, 60);
    txt(sh.warn > 0 ? 'ACID RAIN in ' + Math.ceil(sh.warn) + '...' : 'Hide under a platform!', mid, 125, sh.warn > 0 ? 26 : 20, '#e6ff9a');
  }
  for (const d of drops) { ctx.strokeStyle = '#b6ff3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x, d.y - 14); ctx.lineTo(d.x, d.y); ctx.stroke(); circ(d.x, d.y, 3, '#e6ff9a'); }
  for (const k of strikes) {
    if (k.warn > 0) {
      ctx.globalAlpha = .5 + .5 * Math.sin(t * 30);
      if (k.type === 'bolt') { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(k.x, 0); ctx.lineTo(k.x, GY); ctx.stroke(); ctx.setLineDash([]); emoji('⚡', k.x, 30, 36); }
      else { circ(k.x, k.y - 3, 22, '#ff9a1f'); circ(k.x, k.y - 3, 12, '#fff3a0'); }
      ctx.globalAlpha = 1;
    } else if (k.type === 'bolt') {
      ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(k.x, 0); for (let y = 40; y < GY; y += 40) ctx.lineTo(k.x + Math.sin(y * 7 + k.on * 50) * 24, y); ctx.lineTo(k.x, GY);
      ctx.strokeStyle = 'rgba(160,120,255,.4)'; ctx.lineWidth = 28; ctx.stroke(); ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 10; ctx.stroke();
    } else {
      const gg = ctx.createLinearGradient(0, k.y - 170, 0, k.y); gg.addColorStop(0, 'rgba(255,230,80,0)'); gg.addColorStop(1, 'rgba(255,90,20,.95)'); ctx.fillStyle = gg; rr(k.x - 26, k.y - 170, 52, 170, 22); ctx.fill();
      for (let i = 0; i < 3; i++) emoji('🔥', k.x + Math.sin(t * 20 + i) * 6, k.y - 30 - i * 50, 44);
    }
  }
  if (L.fz && hero.fly && (keys.Space || keys.ArrowUp || keys.KeyW)) { const fl = 22 + Math.random() * 16; ctx.save(); ctx.translate(hero.x - hero.face * 22, hero.y - 22); ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, fl); ctx.lineTo(8, 0); ctx.fill(); ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(0, fl * .6); ctx.lineTo(5, 0); ctx.fill(); ctx.restore(); }
  if (L.fz) for (const [gx, lab] of [[L.fz.x0, 'ENTER THE GREAT RED SPOT →'], [L.fz.x1, 'storm ends']]) { emoji('🪧', gx - 20, 410, 54); txt(lab, gx - 20, 360, 18, '#ffd0a0'); }
  drawSuitAyaan(hero);
  for (const p of parts) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); ctx.globalAlpha = 1; }
  for (const x of texts) { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 28 + Math.sin(x.t * 10) * 2, x.c); ctx.globalAlpha = 1; }
  ctx.restore();
  drawFG();
  if (L.dark) drawDarkness();
  // dust storm overlay
  if (L.hazard.includes('dust') && hero.windNow) {
    ctx.fillStyle = 'rgba(190,100,50,.28)'; ctx.fillRect(0, 0, W, H);
    const dir = windDir; ctx.strokeStyle = 'rgba(255,220,180,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = ((i * 97 + t * 700 * dir) % W + W) % W, y = (i * 53) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 40 * dir, y + 4); ctx.stroke(); }
    txt(dir > 0 ? 'Wind →' : '← Wind', W / 2, 100, 30, '#fff');
  }
  if (L.fz) {   // the Great Red Spot: red fog, heavy rain, thunder flashes
    const k = Math.min(clamp((hero.x - L.fz.x0 + 200) / 400, 0, 1), clamp((L.fz.x1 - hero.x + 200) / 400, 0, 1));
    if (k > .02) {
      ctx.fillStyle = 'rgba(90,15,10,' + (.35 + .1 * Math.sin(t * 1.1)) * k + ')'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(210,225,255,' + .5 * k + ')'; ctx.lineWidth = 2;
      for (let i = 0; i < 120; i++) { const rx = ((i * 97 - t * 260) % W + W) % W, ry = (i * 61 + t * 950) % H; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 18, ry + 42); ctx.stroke(); }
      if (Math.sin(t * 3.1) * Math.sin(t * 7.3) > .93) { ctx.fillStyle = 'rgba(255,255,255,' + .35 * k + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.globalAlpha = k; txt('🌀 THE GREAT RED SPOT 🌀', W / 2, 100, 30, '#ffd0a0'); txt('Hold SPACE to fly · grab the spark!', W / 2, 132, 18, '#fff'); ctx.globalAlpha = 1;
    }
  }
  if (hero.sayT > 0) bubble(hero.say, hero.x - camX, hero.y - (hero.dead ? 100 : 150));
  drawHUD(); ctx.restore();
}
function drawHUD() {
  ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(10, 10, 250, 96, 14); ctx.fill(); txt('🌌 Story collected: ' + story.total, 24, 92, 14, '#ffd0a0', 'left');
  for (let i = 0; i < 3; i++) emoji(i < hero.hp ? '❤️' : '🖤', 36 + i * 38, 34, 30);
  txt(L.emoji + ' ' + L.name + ' · gravity ' + L.gravityText, 24, 66, 16, '#fff', 'left');
  ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(W - 230, 10, 220, 50, 14); ctx.fill();
  emoji(L.itemE, W - 205, 35, 30); txt(collected + ' / ' + L.need + ' ' + L.itemName.split(' ')[1], W - 180, 35, 20, collected >= L.need ? '#7CFC00' : '#fff', 'left');
  if ((L.warps || []).some(z => hero.x > z.x0 && hero.x < z.x1)) txt('⏳ TIME SLOWED', W / 2, 110, 26, '#c9a0ff');
  if (collected >= L.need) txt('Find the wormhole! →', W - 120, 80, 18, '#7df9ff');
  drawTopBar();
  const i = LEVELS.indexOf(L); txt('Level ' + (i + 1) + ' of 9', W / 2, 22, 18, '#fff');
  const zn = (L.zones || []).find(z => hero.x >= z.x0 && hero.x < z.x1); if (zn) txt(zn.name, W / 2, 50, 22, zn.col);
  if (L.hazard.includes('pull') && !hero.dead) { const pw = Math.sin(lt * .9) * (L.pullAmp || 150); if (Math.abs(pw) > 40) txt(pw > 0 ? 'Black hole pull →' : '← Black hole pull', W / 2, 80, 24, '#ffb86b'); }
}
function drawTopBar() {
  ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(PB.x, PB.y, PB.w, PB.h, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(PB.x + 14, PB.y + 9, 6, 18); ctx.fillRect(PB.x + 26, PB.y + 9, 6, 18);
  drawAtom(W / 2 - 150, 24, 9, 0); txt(String(atoms), W / 2 - 75, 24, 22, '#7df9ff', 'right');
}
function drawPause() {
  ctx.fillStyle = 'rgba(0,0,20,.65)'; ctx.fillRect(0, 0, W, H);
  txt('PAUSED', W / 2, 190, 90, '#ffd93d');
  ctx.fillStyle = '#2ecc71'; rr(BTN_RESUME.x, BTN_RESUME.y, BTN_RESUME.w, BTN_RESUME.h, 16); ctx.fill(); txt('▶ Resume', W / 2, BTN_RESUME.y + 29, 30);
  txt('Press P, Esc or Enter to resume', W / 2, 400, 22);
  txt('Arrows/WASD move  ·  Space jump  ·  Down/S crouch', W / 2, 440, 20, '#9fb3c8');
}
function drawGameOver() {
  ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, 0, W, H);
  txt('GAME OVER', W / 2, 90, 84, '#ff4d6d');
  txt('Continue for ' + CONTINUE_COST + ' atoms?', W / 2, 165, 40);
  const secs = Math.max(0, Math.ceil(go.t)), low = go.t <= 3;
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(W / 2, 255, 50, 0, 7); ctx.stroke();
  ctx.strokeStyle = low ? '#ff4d6d' : '#7df9ff'; ctx.beginPath(); ctx.arc(W / 2, 255, 50, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, go.t / CONTINUE_SECS)); ctx.stroke();
  txt(String(secs), W / 2, 255, 56, low ? '#ff4d6d' : '#fff');
  const can = atoms >= CONTINUE_COST;
  ctx.fillStyle = can ? '#2ecc71' : '#555'; rr(BTN_CONT.x, BTN_CONT.y, BTN_CONT.w, BTN_CONT.h, 16); ctx.fill(); txt('Continue (Enter)', BTN_CONT.x + BTN_CONT.w / 2, BTN_CONT.y + 33, 26);
  ctx.fillStyle = '#c0392b'; rr(BTN_QUIT.x, BTN_QUIT.y, BTN_QUIT.w, BTN_QUIT.h, 16); ctx.fill(); txt('Give up (Esc)', BTN_QUIT.x + BTN_QUIT.w / 2, BTN_QUIT.y + 33, 26);
  drawAtom(W / 2 - 120, 450, 14, 0); txt('You have ' + atoms + ' atoms', W / 2 + 15, 450, 30, '#7df9ff');
  txt(can ? 'If time runs out, you go back to the start!' : 'Not enough atoms! Back to the start in ' + secs + '...', W / 2, 495, 20, can ? '#fff' : '#ff9a9a');
  if (go.msg > 0) txt('Need ' + CONTINUE_COST + ' atoms!', W / 2, 325 + Math.sin(t * 40) * 4, 30, '#ff4d6d');
}
function drawWarp() {
  drawWorld(); const k = Math.min(1, warp / 1.4);
  ctx.save(); ctx.translate(W / 2, H / 2); for (let i = 0; i < 12; i++) { ctx.rotate(warp * 3 + i * .5); ctx.strokeStyle = ['#7df9ff', '#b57bff', '#fff'][i % 3]; ctx.globalAlpha = k; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, 40 + k * 700 - i * 25), Math.max(1, (40 + k * 700 - i * 25) * .55), 0, 0, 5.5); ctx.stroke(); }
  ctx.restore(); ctx.globalAlpha = k * k; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  txt('WHOOOOOOSH!', W / 2, H / 2, 70, '#7df9ff');
}
function drawFly() {
  const f = fly; ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
  drawSpaceBG(); const k = f.p / f.dur;
  planetBody(PLANETS[f.to], W + 40 - k * 120, H / 2 - 20, 20 + k * 230);
  for (const o of f.objs) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
    if (o.k === 'rock') { if (o.v === undefined) o.v = Math.floor(Math.random() * 5); drawAsteroid(o.r, o.v, o.hp > 1); }
    else if (o.k === 'comet') { ctx.rotate(-o.rot); const tg2 = ctx.createLinearGradient(0, 0, 130, 0); tg2.addColorStop(0, 'rgba(190,235,255,.95)'); tg2.addColorStop(.4, 'rgba(110,190,255,.5)'); tg2.addColorStop(1, 'rgba(80,140,255,0)'); ctx.fillStyle = tg2; ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(70, -26 + Math.sin(t * 12) * 4, 135, 0); ctx.quadraticCurveTo(70, 26 - Math.sin(t * 12) * 4, 0, 15); ctx.fill(); mGlow(46, 'rgba(160,220,255,.55)'); ctx.save(); ctx.rotate(o.rot); drawAsteroid(15, 3, false); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; mGlow(24, 'rgba(160,220,255,.6)'); ctx.globalCompositeOperation = 'source-over'; }
    else if (o.k === 'atom') { ctx.restore(); drawAtom(o.x, o.y + Math.sin(t * 3 + o.x * .02) * 4, 16, o.x * .01); continue; }
    else { ctx.restore(); drawMonster('🛰️', o.x, o.y, 66, Math.sin(o.ph) * .3, o.ph); continue; }
    ctx.restore();
  }
  for (const b of f.bul) { mGlowAt(b.x, b.y, 22, 'rgba(125,249,255,.55)'); const lg = ctx.createLinearGradient(b.x - 20, 0, b.x + 14, 0); lg.addColorStop(0, 'rgba(125,249,255,0)'); lg.addColorStop(1, '#ffffff'); ctx.fillStyle = lg; rr(b.x - 20, b.y - 3, 34, 6, 3); ctx.fill(); }
  if (!f.dead) { if (f.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = .4; drawRocket(f.x, f.y, 1); ctx.globalAlpha = 1; }
  else { const hh = { x: f.ex, y: f.ey + 40, face: 1, dead: true, rot: f.rot, inv: 0, noCam: true, walk: 0, on: null }; drawSuitAyaan(hh); }
  for (const p of parts) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.size, p.size / 2); ctx.globalAlpha = 1; }
  for (const x of texts) { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 28, x.c); ctx.globalAlpha = 1; }
  if (f.sayT > 0) bubble(f.say, f.dead ? f.ex : f.x, (f.dead ? f.ey : f.y) - 70);
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(10, 10, 140, 50, 14); ctx.fill(); for (let i = 0; i < 3; i++) emoji(i < f.hp ? '❤️' : '🖤', 36 + i * 38, 34, 28);
  drawTopBar();
  ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(W / 2 - 200, H - 36, 400, 20, 10); ctx.fill(); ctx.fillStyle = '#7df9ff'; rr(W / 2 - 197, H - 33, 394 * k, 14, 7); ctx.fill();
  txt('Flying to ' + PLANETS[f.to] + '!  (arrows move, X shoots)', W / 2, H - 52, 18);
}
function drawCard(title, lines, foot) {
  ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(W / 2 - 400, 50, 800, 440, 24); ctx.fill(); ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 4; ctx.stroke();
  txt(title, W / 2, 100, 48, '#ffd93d'); let y = 170;
  for (const l of lines) { y = wrap(l, W / 2, y, 700, 28, 22) + 52; }
  txt(foot, W / 2, 460 + Math.sin(t * 5) * 4, 24, '#7df9ff');
}
function drawFact() {
  drawSpaceBG(); const n = PLANETS[factIdx]; planetBody(n, 150, 270, 90 + Math.sin(t) * 4); const Lx = LEVELS[factIdx];
  if (Lx) { drawCard('Welcome to ' + n + '!', [...Lx.facts, 'Mission: collect ' + Lx.need + ' ' + Lx.itemName + ' to open the wormhole!'], 'Press ENTER or click to land'); }
}
function drawEnd() {
  drawSpaceBG(); planetBody('Jupiter', 150, 270, 90);
  drawCard('You reached Jupiter!', ['Great job, Ayaan! You beat Mars, Venus and Saturn.', 'More worlds are coming: Jupiter, the Sun, UY Scuti, Stephenson 2-18 and the black hole!', 'Rocket crashes so far: ' + deaths], 'Press ENTER to explore the edge of the universe!');
}
let winT = 0, fws = [], wss = [];
const WINBTN = { x: W / 2 - 110, y: 400, w: 220, h: 60 };
function updateWin(dt) {
  winT += dt;
  if (Math.random() < dt * 2.2) { const x = rnd(120, W - 120), y = rnd(70, 260), hue = Math.floor(rnd(0, 360)), n = 46; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, sp = rnd(70, 190); fws.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(1.1, 1.8), age: 0, hue: hue + rnd(-20, 20) }); } }
  fws.forEach(f => { f.age += dt; f.vy += 90 * dt; f.vx *= 1 - dt * .8; f.vy *= 1 - dt * .8; f.x += f.vx * dt; f.y += f.vy * dt; }); fws = fws.filter(f => f.age < f.life);
  if (Math.random() < dt * 5) { const a = rnd(.35, 1.0), dir = Math.random() < .5 ? 1 : -1; wss.push({ x: dir > 0 ? rnd(-100, W * .6) : rnd(W * .4, W + 100), y: rnd(-30, H * .5), vx: dir * Math.cos(a) * rnd(600, 1000), vy: Math.sin(a) * rnd(600, 1000), age: 0, life: rnd(.6, 1.1), len: rnd(90, 190) }); }
  wss.forEach(m => { m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt; }); wss = wss.filter(m => m.age < m.life);
}
function drawWin() {
  drawSpaceBG();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const m of wss) { const L = Math.hypot(m.vx, m.vy), ux = m.vx / L, uy = m.vy / L, a = Math.min(1, (m.life - m.age) / .3), g = ctx.createLinearGradient(m.x, m.y, m.x - ux * m.len, m.y - uy * m.len); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.3, 'rgba(180,215,255,' + a * .6 + ')'); g.addColorStop(1, 'rgba(120,160,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - ux * m.len, m.y - uy * m.len); ctx.stroke(); mGlowAt(m.x, m.y, 9, 'rgba(255,255,255,' + a * .8 + ')'); }
  for (const f of fws) { const u = f.age / f.life, a = Math.pow(1 - u, 1.5); mGlowAt(f.x, f.y, 7 * (1 - u * .4), 'hsla(' + f.hue + ',100%,65%,' + a + ')'); }
  ctx.restore();
  const k = clamp(winT / 1.2, 0, 1), e = 1 - Math.pow(1 - k, 3);
  ctx.save(); ctx.globalAlpha = e; ctx.translate(W / 2, 150); ctx.scale(.8 + .2 * e, .8 + .2 * e);
  etx('✦  CONGRATULATIONS, AYAAN!  ✦', 0, -56, 20, '#ffe08a', 'center', 700, 4, 'rgba(255,190,80,.8)');
  etx('YOU HAVE UNLOCKED', 0, -6, 38, '#ffffff', 'center', 800, 6, 'rgba(120,200,255,.9)');
  etx('THE EDGE OF THE UNIVERSE', 0, 44, 46, '#fff3d0', 'center', 800, 4, 'rgba(255,170,80,.95)');
  ctx.restore();
  if (winT > 1.6) { ctx.globalAlpha = clamp((winT - 1.6) / .8, 0, 1); etx('You beat the Void Guardian. Now you can explore every galaxy, black hole and quasar out there!', W / 2, 300, 17, '#cfe3ff', 'center', 500, .5, 'rgba(100,170,255,.6)'); ctx.globalAlpha = 1; }
  if (winT > 2) { const b = WINBTN, pu = 1 + .04 * Math.sin(t * 5); ctx.globalAlpha = clamp((winT - 2) / .6, 0, 1); ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(pu, pu); ctx.translate(-b.w / 2, -b.h / 2); ctx.shadowColor = 'rgba(255,200,90,.9)'; ctx.shadowBlur = 28; const g = ctx.createLinearGradient(0, 0, 0, b.h); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ff9d3d'); rr(0, 0, b.w, b.h, 30); ctx.fillStyle = g; ctx.fill(); ctx.restore(); ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(pu, pu); etx('VIEW', 0, 2, 30, '#3a2200', 'center', 800, 6, null); ctx.restore(); etx('or press ENTER', W / 2, b.y + b.h + 24, 13, '#9fb3c8', 'center', 500, 1, null); ctx.globalAlpha = 1; }
  for (const p of parts) { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.size, p.size / 2); }
}
function drawTitle() {
  drawSpaceBG(); planetBody('Saturn', 780, 330, 80); planetBody('Mars', 120, 420, 40);
  ctx.save(); ctx.translate(W / 2, 110); ctx.rotate(Math.sin(t * 2) * .03); txt('AYAAN', 0, -22, 90, '#ffd93d'); txt('EDGE OF THE UNIVERSE', 0, 50, 48, '#7df9ff'); ctx.restore();
  drawRocket(W / 2 + Math.sin(t * 1.5) * 40, 300 + Math.cos(t * 2) * 15, 2);
  txt('Mars · Venus · Saturn · Jupiter · Sun · UY Scuti · Stephenson 2-18 · Black Hole · Dark Matter', W / 2, 395, 18, '#fff');
  txt('Press ENTER or click to start!', W / 2, 450 + Math.sin(t * 5) * 5, 34, '#fff');
  txt('Testing: keys 1-9 = jump to a world. In a world: L = go to wormhole, K = skip to the rocket flight, G = +10 atoms. Pause: P or Esc', W / 2, 515, 14, '#9fb3c8');
}

// ============ DARK MATTER: the final world ============
// Ayaan's collection from every world becomes ENERGY. Fly through the dark matter (arrows), shoot (X / Space),
// shield (Z / Shift, costs energy, reflects shots). Dodge quasar lights, shoot monsters when they appear, then beat the Void Guardian.
const DM_LEN = 70;
let story = { total: 0, per: {} }, dm = null;
function addStory() { story.total++; story.per[L.name] = (story.per[L.name] || 0) + 1; }
function startDMIntro() { state = 'dmintro'; genBG(); parts = []; texts = []; sfx.win(); }
function startDM(boss) {
  state = 'dm'; parts = []; texts = []; genBG();
  dm = { p: 0, x: 140, y: H / 2, hp: 3, inv: 1.5, e: Math.min(100, 45 + story.total), shield: false, cd: 0, bul: [], orbs: [], picks: [], mons: [], quas: [], tents: [],
    monT: 4, quaT: 7, pickT: 1, atomT: 2, boss: null, dead: false, dtm: 0, ex: 0, ey: 0, evx: 0, evy: 0, rot: 0, say: 'The dark matter opens...', sayT: 3, starve: 0, ck: 0, won: 0, sparkT: 0 };
  if (boss) startBoss();
}
function startBoss() {
  const d = dm; d.ck = 1; d.boss = { hp: 100, max: 100, ph: 1, t: 0, open: 0, closedT: 3, aim: 2.5, ring: 6, slam: 4, qua: 9, mon: 12, spiral: 0, spiralCd: 10, flash: 0, intro: 2.2, hpStage: 1 };
  d.mons = []; d.quas = []; d.orbs = []; d.picks = []; d.p = DM_LEN; floatText(W / 2, 150, 'THE VOID GUARDIAN!', '#ff6bd6'); sfx.boom(); shake = 20; d.say = 'It is bigger than the whole universe!'; d.sayT = 3;
}
function restartDM() {
  const d = dm; d.dead = false; d.hp = 3; d.inv = 2.5; d.x = 140; d.y = H / 2; d.e = Math.max(d.e, 60); d.orbs = []; d.quas = []; d.mons = []; d.tents = []; d.bul = []; d.picks = []; d.starve = 0; d.say = 'One more try!'; d.sayT = 2;
  if (d.ck === 1) { startBoss(); } else { d.p = 0; }
}
function hurtDM(amt = 1) {
  const d = dm; if (d.inv > 0 || d.dead || d.won) return;
  d.hp -= amt; d.inv = 1.4; shake = 12; sfx.ouch(); burst(d.x, d.y, 12, ['#ff4d4d', '#ffd93d']);
  if (d.hp <= 0) { d.dead = true; d.dtm = 0; deaths++; d.ex = d.x; d.ey = d.y; d.evx = 300; d.evy = -700; sfx.fall(); sfx.boom(); burst(d.x, d.y, 40, ['#fff', '#ffd93d', '#ff9f1c', '#ff4d4d']); d.say = pick(['NOOOOOO!', 'MY ROCKET!!', 'WAAAAAAH!']); d.sayT = 2.4; }
  else { d.say = pick(['Ouch!', 'Too bright!', 'Rude!']); d.sayT = 1; }
}
function quasar(sx, sy, tx, ty, warn, dur, sweep) { dm.quas.push({ sx, sy, ang: Math.atan2(ty - sy, tx - sx), warn, on: 0, dur, sw: sweep }); sfx.warn(); }
function quasarAngle(q) { return q.ang + q.sw * (q.on / q.dur - .5); }
function orb(x, y, ang, sp, r = 9, kind) { dm.orbs.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r, ref: false, k: kind || (Math.random() < .5 ? 'ast' : 'met'), rot: rnd(0, 6), rv: rnd(-4, 4), v: Math.floor(rnd(0, 5)), ph: Math.floor(rnd(0, 3)) }); }
function updateDM(dt) {
  const d = dm; d.sayT -= dt; d.inv -= dt; const b = d.boss;
  if (d.dead) { d.dtm += dt; d.evy += 1200 * dt; d.ex += d.evx * dt; d.ey += d.evy * dt; d.rot += dt * 12; if (d.dtm > 2.6) gameOver('dm'); return; }
  if (d.won) {   // the guardian falls
    d.won += dt; if (Math.random() < dt * 14) { burst(rnd(W - 500, W), rnd(40, H - 40), 16, ['#fff', '#ff6bd6', '#ffd93d', '#7df9ff']); sfx.boom(); shake = 14; }
    if (d.won > 4.5) { state = 'win'; winT = 0; fws = []; wss = []; sfx.win(); genBG(); parts = []; } return;
  }
  if (!b) { d.p += dt; if (d.p >= DM_LEN) startBoss(); }
  // ---- ship ----
  const mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), my = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  const sp = d.e > 0 ? 340 : 170; d.x = clamp(d.x + mx * sp * dt, 60, 520); d.y = clamp(d.y + my * sp * dt, 50, H - 50);
  if (b && b.ph === 3) { d.x = clamp(d.x + 60 * dt, 60, 520); }   // the guardian's pull
  d.shield = !!(keys.KeyZ || keys.ShiftLeft || keys.ShiftRight || keys.KeyC) && d.e > 0;
  d.e = clamp(d.e - (1.3 + (d.shield ? 7 : 0)) * dt, 0, 100);
  if (d.e <= 0) { d.starve += dt; if (d.starve > 3) { d.starve = 0; floatText(d.x, d.y - 50, 'OUT OF ENERGY!', '#ff6b6b'); hurtDM(); } } else d.starve = 0;
  d.cd -= dt; if ((keys.KeyX || keys.Space || mouse.down) && d.cd <= 0) { d.cd = .2; d.bul.push({ x: d.x + 50, y: d.y }); sfx.pew(); }
  for (const bl of d.bul) bl.x += 820 * dt; d.bul = d.bul.filter(bl => bl.x < W + 40 && !bl.dead);
  // ---- pickups ----
  d.pickT -= dt; if (d.pickT <= 0) { d.pickT = b ? rnd(5.5, 8) : rnd(2.8, 4); d.picks.push({ k: 'energy', x: W + 30, y: rnd(60, H - 60), vx: -210, ph: rnd(0, 6) }); }
  d.atomT -= dt; if (d.atomT <= 0) { d.atomT = rnd(6, 9); d.picks.push({ k: 'atom', x: W + 30, y: rnd(60, H - 60), vx: -220, ph: rnd(0, 6) }); }
  for (const k of d.picks) {
    k.x += k.vx * dt; if (Math.hypot(k.x - d.x, k.y - d.y) < 40) {
      k.dead = true; sfx.atom();
      if (k.k === 'energy') { d.e = Math.min(100, d.e + 12); floatText(k.x, k.y - 20, '+12 ENERGY', '#7df9ff'); burst(k.x, k.y, 8, ['#7df9ff', '#fff']); }
      else if (k.k === 'heart') { d.hp = Math.min(3, d.hp + 1); floatText(k.x, k.y - 20, '+1 HEART', '#ff6b8a'); }
      else { atoms++; d.e = Math.min(100, d.e + 3); floatText(k.x, k.y - 20, '+1', '#7df9ff'); }
    }
  }
  d.picks = d.picks.filter(k => !k.dead && k.x > -60);
  // ---- quasar lights (a warning glow first, then the beam sweeps across) ----
  if (!b) { d.quaT -= dt; if (d.p > 6 && d.quaT <= 0 && d.quas.length < 2) { d.quaT = Math.max(2.6, 7 - d.p / 16) * rnd(.8, 1.2); const side = Math.floor(rnd(0, 3)); let sx, sy; if (side === 0) { sx = rnd(300, 900); sy = -30; } else if (side === 1) { sx = rnd(300, 900); sy = H + 30; } else { sx = W + 30; sy = rnd(60, H - 60); } quasar(sx, sy, d.x + rnd(-60, 120), d.y + rnd(-60, 60), 1.6, 1.5, rnd(-.7, .7)); } }
  for (const q of d.quas) {
    if (q.warn > 0) { q.warn -= dt; if (q.warn <= 0) { sfx.boom(); shake = Math.max(shake, 6); } continue; }
    q.on += dt; const a = quasarAngle(q), ux = Math.cos(a), uy = Math.sin(a), vx = d.x - q.sx, vy = d.y - q.sy, along = vx * ux + vy * uy, perp = Math.abs(vx * uy - vy * ux);
    if (along > 0 && perp < 34) { if (d.shield) { d.e = Math.max(0, d.e - 12 * dt); if (Math.random() < dt * 20) burst(d.x + 30, d.y, 2, ['#fff', '#7df9ff']); } else hurtDM(); }
  }
  d.quas = d.quas.filter(q => q.on < q.dur);
  // ---- monsters: appear, shoot, vanish, reappear somewhere else ----
  if (!b) { d.monT -= dt; const mxn = 1 + Math.floor(d.p / 25); if (d.p > 4 && d.monT <= 0 && d.mons.length < mxn) { d.monT = 3.5; d.mons.push({ x: rnd(560, 900), y: rnd(80, 460), st: 'warn', tm: .9, hp: 3, cyc: 0, fired: false, a: 0, ph: rnd(0, 6) }); } }
  for (const m of d.mons) {
    m.tm -= dt;
    if (m.st === 'warn') { m.a = .15 + .12 * Math.sin(t * 30); if (m.tm <= 0) { m.st = 'vis'; m.tm = 1.8; m.fired = false; sfx.warn(); } }
    else if (m.st === 'vis') {
      m.a = Math.min(1, m.a + dt * 4);
      if (!m.fired && m.tm < 1.0) { m.fired = true; const base = Math.atan2(d.y - m.y, d.x - m.x), n = (d.p > 30 || b) && m.cyc >= 1 ? 3 : 1; for (let i = 0; i < n; i++) orb(m.x - 30, m.y, base + (i - (n - 1) / 2) * .28, 300, 10, 'plasma'); }
      if (m.tm <= 0) { m.st = 'fade'; m.tm = .4; }
    } else if (m.st === 'fade') { m.a = Math.max(0, m.tm / .4); if (m.tm <= 0) { m.cyc++; if (m.cyc >= 4) m.dead = true; else { m.st = 'hide'; m.tm = .6; } } }
    else if (m.st === 'hide') { m.a = 0; if (m.tm <= 0) { m.x = rnd(560, 900); m.y = rnd(80, 460); m.st = 'warn'; m.tm = .9; } }
    if (m.st === 'vis' && m.a > .9) for (const bl of d.bul) if (!bl.dead && Math.hypot(bl.x - m.x, bl.y - m.y) < 38) {
      bl.dead = true; m.hp--; burst(bl.x, bl.y, 4, ['#fff', '#ff6bd6']);
      if (m.hp <= 0) { m.dead = true; atoms += 2; d.e = Math.min(100, d.e + 5); sfx.boom(); burst(m.x, m.y, 16, ['#fff', '#ff6bd6', '#b57bff']); floatText(m.x, m.y - 40, 'ATOMS! +ENERGY', '#7df9ff'); break; }
    }
  }
  d.mons = d.mons.filter(m => !m.dead);
  // ---- enemy shots ----
  for (const o of d.orbs) {
    o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.rv * dt;
    if (!o.ref && !o.dead) {
      const dist = Math.hypot(o.x - d.x, o.y - d.y);
      if (d.shield && dist < 60) { o.ref = true; o.vx = Math.abs(o.vx) * 1.2 + 260; o.vy *= .3; d.e = Math.max(0, d.e - 3); sfx.boing(); burst(o.x, o.y, 6, ['#7df9ff', '#fff']); }
      else if (dist < o.r + 20) { o.dead = true; hurtDM(); }
    } else if (o.ref && !o.dead) {
      for (const m of d.mons) if (m.st === 'vis' && Math.hypot(o.x - m.x, o.y - m.y) < 40) { m.hp -= 2; o.dead = true; burst(o.x, o.y, 8, ['#7df9ff', '#fff']); if (m.hp <= 0) { m.dead = true; atoms += 2; sfx.boom(); floatText(m.x, m.y - 40, 'REFLECTED!', '#7df9ff'); } }
      if (b && !o.dead && Math.hypot(o.x - (W - 170), o.y - H / 2 - Math.sin(t * .8) * 14) < 105) { o.dead = true; hitBoss(3, 'REFLECTED! -3'); burst(o.x, o.y, 14, ['#7df9ff', '#fff']); d.e = Math.min(100, d.e + 1); }
    }
  }
  d.orbs = d.orbs.filter(o => !o.dead && o.x > -60 && o.x < W + 80 && o.y > -60 && o.y < H + 60);
  if (b) updateBoss(dt);
}
function hitBoss(n, label) {
  const b = dm.boss; if (!b || b.hp <= 0) return; b.hp = Math.max(0, b.hp - n); b.flash = .12; shake = Math.max(shake, 5); if (label) floatText(W - 250, H / 2 - 120, label, '#7df9ff');
  const st = b.hp > 66 ? 1 : b.hp > 33 ? 2 : 3;
  if (st > b.ph) { b.ph = st; dm.picks.push({ k: 'heart', x: W + 30, y: H / 2, vx: -200, ph: 0 }); floatText(W / 2, 140, st === 2 ? 'PHASE 2: it is getting angry!' : 'PHASE 3: FINAL RAGE!', '#ff6bd6'); sfx.boom(); shake = 22; b.open = 0; b.closedT = 3; dm.orbs = []; }
  if (b.hp <= 0) { dm.won = .001; dm.orbs = []; dm.quas = []; dm.tents = []; dm.mons = []; floatText(W / 2, 150, 'YOU BEAT THE VOID GUARDIAN!', '#ffd93d'); sfx.win(); }
}
function updateBoss(dt) {
  const d = dm, b = d.boss, ph = b.ph; b.t += dt; b.flash = Math.max(0, b.flash - dt); b.openK = (b.openK || 0) + ((b.open > 0 ? 1 : 0) - (b.openK || 0)) * Math.min(1, dt * 5);
  if (b.intro > 0) { b.intro -= dt; return; }
  const cx = W - 170, cy = H / 2 + Math.sin(t * .8) * 14;
  // the core opens for a short time: that is when bullets hurt it
  if (b.open > 0) { b.open -= dt; if (b.open <= 0) { b.closedT = [0, 5.5, 4.5, 3.8][ph]; } } else { b.closedT -= dt; if (b.closedT <= 0) { b.open = [0, 3.2, 2.8, 2.4][ph]; floatText(cx - 60, cy - 130, 'CORE OPEN! SHOOT!', '#ffd93d'); sfx.flag(); } }
  for (const bl of d.bul) if (!bl.dead && Math.hypot(bl.x - cx, bl.y - cy) < 100) { bl.dead = true; if (b.open > 0) hitBoss(1); else { burst(bl.x, bl.y, 3, ['#9aa', '#fff']); if (Math.random() < .15) floatText(bl.x, bl.y - 20, 'ARMOR!', '#aab'); } }
  b.aim -= dt; if (b.aim <= 0) { b.aim = [0, 1.7, 1.4, 1.1][ph]; const base = Math.atan2(d.y - cy, d.x - cx), sp = [0, 300, 340, 380][ph], n = ph === 1 ? 3 : 5; for (let i = 0; i < n; i++) orb(cx - 60, cy + rnd(-20, 20), base + (i - (n - 1) / 2) * .24, sp, 12); }
  b.slam -= dt; if (b.slam <= 0) { b.slam = [0, 5, 4, 3.2][ph]; d.tents.push({ y: clamp(d.y + rnd(-90, 90), 60, H - 60), warn: 1.1, on: 0, dur: 1.1 }); sfx.warn(); }
  for (const tn of d.tents) { if (tn.warn > 0) { tn.warn -= dt; continue; } tn.on += dt; const p = tn.on / tn.dur, hx = W + 80 - Math.sin(Math.min(1, p) * Math.PI) * (W + 260); if (d.x > hx - 20 && Math.abs(d.y - tn.y) < 46) hurtDM(); }
  d.tents = d.tents.filter(tn => tn.on < tn.dur);
  if (ph >= 2) {
    b.ring -= dt; if (b.ring <= 0) { b.ring = ph === 2 ? 4.5 : 3.6; const n = ph === 2 ? 14 : 18, o0 = rnd(0, 6); for (let i = 0; i < n; i++) orb(cx - 40, cy, o0 + i / n * 6.2832, 220, 10, 'plasma'); sfx.boom(); }
    b.qua -= dt; if (b.qua <= 0 && d.quas.length < 2) { b.qua = ph === 2 ? 7 : 5.5; quasar(cx - 80, cy, d.x, d.y, 1.3, 1.4, rnd(-.6, .6)); }
    b.mon -= dt; if (b.mon <= 0 && d.mons.length < 2) { b.mon = 9; d.mons.push({ x: rnd(560, 780), y: rnd(80, 460), st: 'warn', tm: .9, hp: 3, cyc: 0, fired: false, a: 0, ph: rnd(0, 6) }); }
  }
  if (ph === 3) { b.spiralCd -= dt; if (b.spiralCd <= 0) { b.spiral = 3; b.spiralCd = 9; } if (b.spiral > 0) { b.spiral -= dt; b.sp2 = (b.sp2 || 0) - dt; if (b.sp2 <= 0) { b.sp2 = .13; orb(cx - 40, cy, 3.14 + Math.sin(b.t * 3) * 1.1, 260, 9, 'plasma'); } } }
}
function drawDMBG() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05010f'); g.addColorStop(1, '#1a0630'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sc = (dm ? dm.p : 0) * 60;
  for (const s of bgd.stars) { const x = ((s.x - sc * (.1 + s.l * .12)) % W + W) % W; ctx.globalAlpha = .25 + .35 * Math.sin(t * 2 + s.p) ** 2; circ(x, s.y, s.s * .8, '#c9b8ff'); } ctx.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {   // drifting clots of dark matter
    const x = ((i * 190 - sc * .45 + 400) % (W + 400) + (W + 400)) % (W + 400) - 200, y = 60 + (i * 83) % 420, r = 90 + (i * 37) % 80;
    const gg = ctx.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(70,20,110,.5)'); gg.addColorStop(1, 'rgba(70,20,110,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  for (const [nx, ny, nr, nc] of [[220, 140, 260, 'rgba(120,40,200,.22)'], [700, 380, 300, 'rgba(200,40,140,.16)'], [520, 60, 220, 'rgba(40,90,220,.16)']]) { const x = ((nx - sc * .08) % (W + 600) + W + 600) % (W + 600) - 300; mGlowAt(x, ny, nr, nc); }
  nebulaCloud(((260 - sc * .06) % (W + 700) + W + 700) % (W + 700) - 350, 180, 380, ['rgba(130,60,230,A)', 'rgba(230,50,150,A)', 'rgba(50,130,255,A)'], 2, .55); nebulaCloud(((820 - sc * .1) % (W + 700) + W + 700) % (W + 700) - 350, 400, 320, ['rgba(40,160,255,A)', 'rgba(150,60,240,A)'], 5, .45);
  skyFX(gfxDt(), .6, .2);
  ctx.strokeStyle = 'rgba(140,90,220,.12)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 30) { const y = 90 + i * 90 + Math.sin(x * .01 + t * .6 + i) * 26; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
}
MON.shadow = function (w) {
  mGlow(54, 'rgba(255,60,200,.25)'); ctx.fillStyle = '#12041f'; mBlob(26, 26, '#2a0a44', '#0a0214', w);
  ctx.strokeStyle = '#1a0830'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + w * .8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.quadraticCurveTo(Math.cos(a + .5) * 34, Math.sin(a + .5) * 34, Math.cos(a + .2) * 44, Math.sin(a + .2) * 44); ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.fillStyle = '#ff3be0'; ctx.beginPath(); ctx.ellipse(s * 10, -4, 7, 5, s * .35, 0, 7); ctx.fill(); circ(s * 10, -4, 2.5, '#fff'); }
  ctx.fillStyle = '#ff3be0'; ctx.beginPath(); ctx.moveTo(-14, 10); for (let i = 0; i < 6; i++) ctx.lineTo(-14 + i * 5.6 + 2.8, i % 2 ? 10 : 17); ctx.lineTo(14, 10); ctx.fill();
};
// ============ the Void Guardian and its cosmic arsenal ============
const plateCache = {};
function plateSprite(v) {   // an asteroid darkened and tinted purple: the guardian's armor
  if (plateCache[v]) return plateCache[v];
  const src = asteroidSprite(v % 5, false), c = document.createElement('canvas'); c.width = 180; c.height = 180; const x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(28,8,52,.62)'; x.fillRect(0, 0, 180, 180);
  const g = x.createLinearGradient(0, 0, 180, 180); g.addColorStop(0, 'rgba(180,120,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(0, 0, 180, 180);
  return plateCache[v] = c;
}
function drawPlate(R, v) { const k = R / 52; ctx.drawImage(plateSprite(v), -90 * k, -90 * k, 180 * k, 180 * k); }
const nebCache = {};
function nebulaCloud(x, y, r, cols, seed, a = 1) {   // layered glowing gas: painted once into a sprite, then drawn cheaply
  const key = cols.join('|') + seed; let sp = nebCache[key];
  if (!sp) {
    sp = nebCache[key] = document.createElement('canvas'); sp.width = sp.height = 512; const c = sp.getContext('2d'); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const an = seed + i * 2.399, dd = 256 * (.12 + (i * .37 % 1) * .55), px = 256 + Math.cos(an) * dd, py = 256 + Math.sin(an) * dd * .8, rr2 = 256 * (.26 + (i * .53 % 1) * .3), col = cols[i % cols.length];
      const g = c.createRadialGradient(px, py, 0, px, py, rr2); g.addColorStop(0, col.replace('A', '.55')); g.addColorStop(.5, col.replace('A', '.2')); g.addColorStop(1, col.replace('A', '0')); c.fillStyle = g; c.beginPath(); c.arc(px, py, rr2, 0, 7); c.fill();
    }
    for (let i = 0; i < 40; i++) { const an = i * 2.1 + seed, dd = 256 * (i * .29 % 1) * .8; c.fillStyle = 'rgba(255,255,255,' + (.3 + (i % 4) * .15) + ')'; c.beginPath(); c.arc(256 + Math.cos(an) * dd, 256 + Math.sin(an) * dd * .8, .8 + (i % 3) * .6, 0, 7); c.fill(); }   // stars inside the gas
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.3); ctx.translate(x, y); ctx.rotate(Math.sin(t * .05 + seed) * .08); const k = r / 256; ctx.drawImage(sp, -256 * k, -256 * k * .8, 512 * k, 512 * k * .8 * 1.25); ctx.restore();
}
function drawOrb(o) {   // round pink energy bullets (cyan once reflected)
  mGlowAt(o.x, o.y, o.r * 3, o.ref ? 'rgba(125,249,255,.55)' : 'rgba(255,60,160,.5)'); circ(o.x, o.y, o.r, o.ref ? '#bff6ff' : '#ff4da6'); circ(o.x, o.y, o.r * .5, '#fff');
}
function drawQuasar(q) {
  const a = quasarAngle(q), ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, ex = q.sx + ux * 1800, ey = q.sy + uy * 1800;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (q.warn > 0) {
    const k = 1 - q.warn / 1.6; mGlowAt(q.sx, q.sy, 60 + k * 120, 'rgba(210,230,255,' + (.35 + .5 * k) + ')');
    ctx.strokeStyle = 'rgba(190,215,255,' + (.12 + .3 * Math.sin(t * 22) ** 2) + ')'; ctx.lineWidth = 3; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(q.sx, q.sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,' + (.2 + .5 * k) + ')'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const aa = a + (i - 2.5) * .12 + Math.sin(t * 3 + i) * .03; ctx.beginPath(); ctx.moveTo(q.sx, q.sy); ctx.lineTo(q.sx + Math.cos(aa) * (80 + 220 * k), q.sy + Math.sin(aa) * (80 + 220 * k)); ctx.stroke(); }
  } else {
    for (const [w, c] of [[130, 'rgba(60,100,255,.10)'], [84, 'rgba(110,160,255,.20)'], [48, 'rgba(190,220,255,.42)'], [20, 'rgba(255,255,255,.95)']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(q.sx, q.sy); ctx.lineTo(ex, ey); ctx.stroke(); }
    ctx.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const off = (i - 3) * 13 + Math.sin(t * 28 + i * 2) * 4; ctx.strokeStyle = 'rgba(255,255,255,' + (.25 + .2 * Math.sin(t * 40 + i)) + ')'; ctx.beginPath(); ctx.moveTo(q.sx + px * off, q.sy + py * off); ctx.lineTo(ex + px * off, ey + py * off); ctx.stroke(); }
    for (let i = 0; i < 22; i++) { const dd = (t * 1100 + i * 83) % 1700, o2 = Math.sin(i * 3.1 + t * 18) * 34; circ(q.sx + ux * dd + px * o2, q.sy + uy * dd + py * o2, 1.6 + (i % 3), 'rgba(255,255,255,.7)'); }
    mGlowAt(q.sx, q.sy, 280, 'rgba(220,235,255,.95)');
    for (const [len, rot2] of [[420, a + 1.5708], [300, a], [260, a + .6], [260, a - .6]]) { const gx = Math.cos(rot2), gy = Math.sin(rot2), lg = ctx.createLinearGradient(q.sx - gx * len, q.sy - gy * len, q.sx + gx * len, q.sy + gy * len); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = lg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.sx - gx * len, q.sy - gy * len); ctx.lineTo(q.sx + gx * len, q.sy + gy * len); ctx.stroke(); }
  }
  ctx.restore();
}
function drawBoss(b) {   // the Void Guardian: a giant black hole with a glowing accretion disc, like a real telescope image
  const cx = W - 170, cy = H / 2 + Math.sin(t * .8) * 14, R = 100, k = b.openK || 0, rage = b.ph === 3, fl = b.flash > 0;
  ctx.save();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; mGlowAt(cx, cy, R * 3.4, rage ? 'rgba(255,90,40,.3)' : 'rgba(255,150,70,.26)'); ctx.restore();
  const disc = (front) => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.rotate(-.12);
    for (let i = 0; i < 46; i++) {
      const f = i / 45, rx = R * 1.25 + f * R * 2.4, ry = rx * .17, a = Math.pow(1 - f, 1.4) * (1 + .12 * Math.sin(t * 3 + i * .7)), col = f < .22 ? '255,246,224' : f < .6 ? '255,190,110' : rage ? '255,70,40' : '255,120,50';
      ctx.strokeStyle = 'rgba(' + col + ',' + (.06 + .3 * a) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : 6.283); ctx.stroke();
    }
    ctx.restore();
  };
  disc(false);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.rotate(-.12);   // light from the far side of the disc, bent over the top and under the bottom
  for (let i = 0; i < 18; i++) { const f = i / 17, r = R * (1.05 + f * .75), a = Math.pow(1 - f, 1.6); ctx.strokeStyle = 'rgba(255,' + (200 - f * 70) + ',' + (130 - f * 60) + ',' + (.05 + .26 * a) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); ctx.strokeStyle = 'rgba(255,170,100,' + (.03 + .12 * a) + ')'; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * .06, Math.PI * .94); ctx.stroke(); }
  ctx.restore();
  circ(cx, cy, R, '#000');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ring = fl ? '255,255,255' : k > .02 ? '170,225,255' : '255,214,160';
  { const rg = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 1.7); rg.addColorStop(0, 'rgba(' + ring + ',' + (.3 + .3 * k) + ')'); rg.addColorStop(1, 'rgba(' + ring + ',0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.7, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(' + ring + ',.95)'; ctx.lineWidth = 2.5 + 4 * k; ctx.beginPath(); ctx.arc(cx, cy, R * 1.015, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(' + ring + ',.25)'; ctx.lineWidth = 9 + 8 * k; ctx.beginPath(); ctx.arc(cx, cy, R * 1.03, 0, 7); ctx.stroke();
  if (k > .02) mGlowAt(cx, cy, 70 + 20 * Math.sin(t * 8), 'rgba(190,230,255,' + .85 * k + ')');   // the core shows through when it is open
  ctx.restore();
  disc(true);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const fg = ctx.createLinearGradient(cx - 520, 0, cx + 520, 0); fg.addColorStop(0, 'rgba(255,200,140,0)'); fg.addColorStop(.5, 'rgba(255,230,200,.5)'); fg.addColorStop(1, 'rgba(255,200,140,0)'); ctx.fillStyle = fg; ctx.fillRect(cx - 520, cy - 1.5, 1040, 3); ctx.restore();   // a soft lens streak
  ctx.restore();
}
function mGlowAt(x, y, r, c) { ctx.save(); ctx.translate(x, y); mGlow(r, c); ctx.restore(); }
function drawDM() {
  const d = dm, b = d.boss; ctx.save(); if (shake > 0) ctx.translate(rnd(-shake, shake) * .5, rnd(-shake, shake) * .5);
  drawDMBG(); if (b) drawBoss(b);
  for (const tn of d.tents) {
    if (tn.warn > 0) { ctx.fillStyle = 'rgba(255,60,120,' + (.12 + .1 * Math.sin(t * 25)) + ')'; ctx.fillRect(0, tn.y - 46, W, 92); txt('!', W - 30, tn.y, 40, '#ff4d6d'); }
    else { const p = tn.on / tn.dur, hx = W + 80 - Math.sin(Math.min(1, p) * Math.PI) * (W + 260); ctx.strokeStyle = '#2a0a50'; ctx.lineWidth = 80; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W + 140, tn.y); ctx.lineTo(hx, tn.y + Math.sin(t * 20) * 3); ctx.stroke(); ctx.strokeStyle = '#b57bff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W + 140, tn.y - 28); ctx.lineTo(hx + 10, tn.y - 28); ctx.stroke(); }
  }
  for (const k of d.picks) {
    if (k.k === 'energy') { mGlowAt(k.x, k.y, 36, 'rgba(125,249,255,.5)'); emoji('⚡', k.x, k.y + Math.sin(t * 4 + k.ph) * 4, 34); }
    else if (k.k === 'heart') emoji('❤️', k.x, k.y + Math.sin(t * 4) * 5, 40); else drawAtom(k.x, k.y + Math.sin(t * 3 + k.ph) * 4, 15, k.ph);
  }
  for (const m of d.mons) { if (m.a <= .01) continue; ctx.globalAlpha = m.a; drawMonster('shadow', m.x, m.y, 74, 0, m.ph); ctx.globalAlpha = 1; if (m.st === 'warn') { ctx.strokeStyle = 'rgba(255,90,220,.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(m.x, m.y, 40 + Math.sin(t * 20) * 4, 0, 7); ctx.stroke(); ctx.setLineDash([]); } }
  for (const q of d.quas) drawQuasar(q);
  for (const o of d.orbs) drawOrb(o);
  for (const bl of d.bul) { mGlowAt(bl.x, bl.y, 22, 'rgba(125,249,255,.55)'); const lg = ctx.createLinearGradient(bl.x - 20, 0, bl.x + 14, 0); lg.addColorStop(0, 'rgba(125,249,255,0)'); lg.addColorStop(1, '#ffffff'); ctx.fillStyle = lg; rr(bl.x - 20, bl.y - 3, 34, 6, 3); ctx.fill(); }
  if (!d.dead) {
    if (d.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = .4; drawRocket(d.x, d.y, 1); ctx.globalAlpha = 1;
    if (d.shield) { mGlowAt(d.x, d.y, 70, 'rgba(125,249,255,.35)'); ctx.strokeStyle = 'rgba(160,250,255,' + (.6 + .3 * Math.sin(t * 20)) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(d.x + 8, d.y, 58, 0, 7); ctx.stroke(); }
  } else { const hh = { x: d.ex, y: d.ey + 40, face: 1, dead: true, rot: d.rot, inv: 0, noCam: true, walk: 0, on: null }; drawSuitAyaan(hh); }
  for (const p of parts) { ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.size, p.size / 2); ctx.globalAlpha = 1; }
  for (const x of texts) { ctx.globalAlpha = clamp(2 - x.t * 1.8, 0, 1); txt(x.s, x.x, x.y, 28, x.c); ctx.globalAlpha = 1; }
  if (d.sayT > 0) bubble(d.say, d.dead ? d.ex : d.x, (d.dead ? d.ey : d.y) - 70);
  if (d.quas.some(q => q.warn <= 0)) { ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  // (no HUD buttons: keys and wheel only)
  ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(10, 10, 270, 96, 14); ctx.fill(); for (let i = 0; i < 3; i++) emoji(i < d.hp ? '❤️' : '🖤', 36 + i * 38, 34, 28);
  txt('⚡ ENERGY', 24, 64, 14, '#7df9ff', 'left'); ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(100, 55, 168, 16, 8); ctx.fill(); ctx.fillStyle = d.e > 25 ? '#7df9ff' : '#ff6b6b'; rr(102, 57, 164 * d.e / 100, 12, 6); ctx.fill();
  txt('🌌 Story collected: ' + story.total, 24, 90, 14, '#ffd0a0', 'left');
  drawTopBar();
  if (b) { ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(W / 2 - 250, H - 40, 500, 22, 11); ctx.fill(); ctx.fillStyle = b.ph === 3 ? '#ff3b6b' : '#ff6bd6'; rr(W / 2 - 247, H - 37, 494 * b.hp / b.max, 16, 8); ctx.fill(); txt('VOID GUARDIAN', W / 2, H - 52, 16, '#fff'); if (b.open > 0) txt('CORE OPEN! SHOOT IT!', W / 2, 90, 26, '#ffd93d'); }
  else { ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(W / 2 - 200, H - 36, 400, 20, 10); ctx.fill(); ctx.fillStyle = '#b57bff'; rr(W / 2 - 197, H - 33, 394 * d.p / DM_LEN, 14, 7); ctx.fill(); txt('Crossing the dark matter to the edge...', W / 2, H - 52, 16); }
  txt('Arrows move · X shoot · Z shield (uses energy, bounces shots back)', W - 250, H - 14, 13, '#9fb3c8');
}
function drawDMIntro() {
  drawDMBG(); const per = Object.entries(story.per).map(([k, v]) => k + ' ' + v).join(' · ');
  drawCard('THE DARK MATTER OPENS!', ['Ayaan passed the black hole and a huge cloud of dark matter opened in front of him.', 'Everything he collected across every world turns into ENERGY: ' + story.total + ' items. You start with ' + Math.min(100, 45 + story.total) + ' energy.', 'Quasar lights sweep the dark: escape them or lose a heart. Monsters appear, shoot and vanish. The edge is beyond the Void Guardian!'], 'Press ENTER to fly in');
  if (per) txt(per, W / 2, 478, 13, '#9fb3c8');
}

// ============ THE EDGE OF THE UNIVERSE: a free-flying, zoomable universe to explore ============
const ED = { x0: -8000, x1: 7500, y0: -5000, y1: 5000, wall: 7000 };
const EDGE_OBJS = [
  { k: 'spiral', x: -6200, y: 300, s: 1500, tilt: .42, rot: -.3, seed: 1, name: 'The Milky Way', fact: 'This is home! Our galaxy has 100 to 400 billion stars, and our Sun is just one of them.' },
  { k: 'star', x: -6000, y: 430, s: 46, col: ['#fff6c0', '#ffb020'], name: 'Our Sun', fact: 'Our Sun is a medium-sized star. It is about 4.6 billion years old and it is more than a million times bigger than Earth in volume!' },
  { k: 'bh', x: -6190, y: 330, s: 30, name: 'Sagittarius A*', fact: 'The black hole at the center of the Milky Way. It is about 4 million times heavier than our Sun, but it is far away, so we are safe!' },
  { k: 'binary', x: -5900, y: 560, s: 40, name: 'Alpha Centauri', fact: 'The closest star system to us: three stars, about 4.4 light-years away. Light from here takes more than 4 years to reach Earth!' },
  { k: 'giant', x: -5700, y: -700, s: 120, col: ['#ffb080', '#b8300f'], name: 'Betelgeuse', fact: 'A red supergiant so huge that if it sat where our Sun is, it would swallow Mars and almost reach Jupiter. It will explode one day!' },
  { k: 'star', x: -5000, y: 900, s: 60, col: ['#e6f0ff', '#7aa8ff'], name: 'Sirius', fact: 'Sirius is the brightest star in our night sky. It is twice as heavy as the Sun and about 25 times brighter.' },
  { k: 'nebula', x: -5400, y: -1500, s: 650, cols: ['rgba(255,90,150,A)', 'rgba(110,80,255,A)', 'rgba(70,200,255,A)'], seed: 3, name: 'Orion Nebula', fact: 'A giant cloud of glowing gas where brand-new stars are being born, about 1,300 light-years from Earth. You can see it with just your eyes!' },
  { k: 'spiral', x: -3800, y: -1200, s: 1700, tilt: .3, rot: .5, seed: 2, name: 'Andromeda Galaxy', fact: 'Our nearest big galaxy neighbor, 2.5 million light-years away. In about 4.5 billion years it will crash into the Milky Way!' },
  { k: 'spiral', x: -4300, y: 1900, s: 700, tilt: .7, rot: 1, seed: 4, name: 'Triangulum Galaxy', fact: 'The third biggest galaxy in our local neighborhood, with about 40 billion stars.' },
  { k: 'nebula', x: -2200, y: 500, s: 520, cols: ['rgba(255,150,60,A)', 'rgba(255,90,40,A)', 'rgba(120,60,160,A)'], seed: 8, name: 'Pillars of Creation', fact: 'Towers of gas and dust, each several light-years tall, where new stars are forming inside. The Webb telescope took amazing pictures of them!' },
  { k: 'nebula', x: -3000, y: 3100, s: 460, cols: ['rgba(80,200,255,A)', 'rgba(255,110,90,A)', 'rgba(255,230,140,A)'], seed: 11, name: 'Crab Nebula', fact: 'What is left of a star that exploded in the year 1054. Chinese astronomers wrote about it, and they could see it in the daytime!' },
  { k: 'pulsar', x: -3000, y: 3100, s: 40, name: 'Crab Pulsar', fact: 'A neutron star in the middle of the Crab Nebula. It is only about 20 km wide, but it spins 30 times every second!' },
  { k: 'spiral', x: -1500, y: 1800, s: 950, tilt: .85, rot: .2, seed: 5, name: 'Whirlpool Galaxy', fact: 'A perfect spiral galaxy about 23 million light-years away. It is pulling on a smaller galaxy, like a cosmic dance.' },
  { k: 'giant', x: -1200, y: -1500, s: 180, col: ['#ff9a78', '#8a1a10'], name: 'UY Scuti', fact: 'One of the biggest stars we know. You could fit more than a billion Suns inside it!' },
  { k: 'pulsar', x: -800, y: 2800, s: 46, name: 'Vela Pulsar', fact: 'A pulsar is a spinning star that flashes like a lighthouse. This one spins about 11 times every second!' },
  { k: 'bh', x: -2600, y: -2600, s: 44, name: 'Cygnus X-1', fact: 'One of the first black holes ever found. It pulls gas off a nearby blue star, and the gas glows super hot before it falls in.' },
  { k: 'quasar', x: -900, y: -3000, s: 170, name: 'Quasar 3C 279', fact: 'A quasar is the super bright center of a faraway galaxy, powered by a giant black hole eating gas. Some outshine a trillion stars!' },
  { k: 'ellip', x: 800, y: 300, s: 950, seed: 6, name: 'Messier 87', fact: 'A giant elliptical galaxy with trillions of stars, 54 million light-years away. It shoots a jet of light 5,000 light-years long!' },
  { k: 'bh', x: 800, y: 300, s: 90, name: 'M87*', fact: 'The first black hole ever photographed (in 2019!). It is about 6.5 billion times heavier than the Sun.' },
  { k: 'nebula', x: 200, y: -3400, s: 400, cols: ['rgba(60,230,200,A)', 'rgba(100,140,255,A)', 'rgba(255,255,255,A)'], seed: 14, name: "Cat's Eye Nebula", fact: 'A dying star puffing out its outer layers in beautiful rings and shells of glowing gas.' },
  { k: 'spiral', x: 1400, y: -2100, s: 820, tilt: .17, rot: .1, seed: 7, name: 'Sombrero Galaxy', fact: 'It looks like a sombrero hat because we see it nearly edge-on, with a bright bulge and a dark ring of dust.' },
  { k: 'quasar', x: 2300, y: -800, s: 190, name: 'Quasar 3C 273', fact: 'The first quasar ever discovered. It is about 2.4 billion light-years away, yet bright enough to see with a backyard telescope!' },
  { k: 'nebula', x: 2600, y: 3300, s: 720, cols: ['rgba(255,110,60,A)', 'rgba(255,200,120,A)', 'rgba(130,90,230,A)'], seed: 17, name: 'Carina Nebula', fact: 'A huge, busy star nursery four times bigger than the Orion Nebula, with some of the hottest and biggest stars known.' },
  { k: 'binary', x: 2600, y: 3300, s: 54, name: 'Eta Carinae', fact: 'A pair of giant stars inside the Carina Nebula. The bigger one is about 100 times heavier than our Sun and could explode soon (in space time)!' },
  { k: 'spiral', x: 3300, y: 1700, s: 1050, tilt: .95, rot: -.4, seed: 9, name: 'Pinwheel Galaxy', fact: 'A big face-on spiral galaxy that really does look like a pinwheel. It has about a trillion stars!' },
  { k: 'bh', x: 4600, y: 2500, s: 280, name: 'TON 618', fact: 'One of the biggest black holes known: about 66 billion times heavier than the Sun. Its edge is wider than our whole Solar System many times over!' },
  { k: 'ellip', x: 5200, y: -1400, s: 1250, seed: 10, name: 'IC 1101', fact: 'One of the largest galaxies ever found, about 50 times wider than the Milky Way and home to maybe 100 trillion stars.' },
  { k: 'quasar', x: 5900, y: 2200, s: 210, name: 'Quasar J0313', fact: 'Its light took about 13 billion years to reach us, so we see it as it was when the universe was very young.' },
  { k: 'open', x: -4600, y: -2700, s: 170, name: 'Pleiades', fact: 'The Seven Sisters! A cluster of hot blue baby stars, only about 100 million years old, wrapped in a glowing blue dust cloud.' },
  { k: 'glob', x: -5200, y: 2600, s: 170, seed: 5, name: 'Omega Centauri', fact: 'A giant ball of about 10 million ancient stars all packed tightly together. It might be the left-over heart of a small galaxy!' },
  { k: 'trappist', x: -4500, y: -400, s: 130, name: 'TRAPPIST-1', fact: 'A tiny red star with SEVEN Earth-sized planets going around it. Some of them could have water. Their whole system would fit inside the orbit of Mercury!' },
  { k: 'probe', x0: -5800, y0: -260, x: -5800, y: -260, s: 44, name: 'Voyager 1', fact: 'A little robot spaceship launched in 1977. It is the farthest thing humans ever built, and it is still sending messages home!' },
  { k: 'nebula', x: -6000, y: -3300, s: 500, cols: ['rgba(255,70,90,A)', 'rgba(200,60,140,A)', 'rgba(255,150,120,A)'], seed: 21, name: 'Horsehead Nebula', fact: 'A dark cloud of dust shaped just like a horse head, in front of glowing red gas. It is about 1,500 light-years away.' },
  { k: 'ring', x: -3300, y: -3700, s: 220, cols: ['rgba(255,80,110,A)', 'rgba(90,230,210,A)', 'rgba(255,230,160,A)'], knots: 1, seed: 3, name: 'Cassiopeia A', fact: 'The shattered pieces of a star that blew up about 350 years ago. The glowing knots you see are bits of the star flying away!' },
  { k: 'ring', x: -1800, y: -3500, s: 300, cols: ['rgba(90,230,255,A)', 'rgba(130,120,255,A)', 'rgba(255,120,120,A)'], seed: 5, name: 'Helix Nebula', fact: 'Nicknamed the Eye of God. It is a dying star shedding its outer layers into a huge glowing ring.' },
  { k: 'ring', x: 3900, y: -300, s: 230, cols: ['rgba(120,170,255,A)', 'rgba(110,255,200,A)', 'rgba(255,140,120,A)'], seed: 9, name: 'Ring Nebula', fact: 'A smoke ring in space! A dying star blew out a glowing shell of gas that we see end-on, like a donut.' },
  { k: 'spiral', x: -7200, y: 2600, s: 620, tilt: .6, rot: .5, seed: 6, name: 'Large Magellanic Cloud', fact: 'A small galaxy that goes around the Milky Way, only about 160,000 light-years away. Explorers in the south saw it long ago!' },
  { k: 'spiral', x: -7500, y: 3350, s: 320, tilt: .5, rot: -.4, seed: 8, name: 'Small Magellanic Cloud', fact: 'Another little neighbor galaxy, with a few billion stars. It is slowly being stretched by our Milky Way.' },
  { k: 'nebula', x: -6300, y: 3700, s: 520, cols: ['rgba(255,140,70,A)', 'rgba(200,90,220,A)', 'rgba(90,150,255,A)'], seed: 23, name: 'Tarantula Nebula', fact: 'The most active star factory around us. It is so bright that if it were as close as Orion, it would cast shadows at night!' },
  { k: 'pulsar', mag: 1, x: -2000, y: 3900, s: 50, name: 'Magnetar SGR 1806-20', fact: 'A magnetar is a neutron star with the strongest magnets in the universe, a thousand trillion times stronger than a fridge magnet!' },
  { k: 'merger', x: 800, y: 3900, s: 170, name: 'Black Holes Colliding', fact: 'Two black holes spiral together and crash. The crash shakes space itself and makes ripples called gravitational waves. We felt them in 2015!' },
  { k: 'antennae', x: 300, y: 2400, s: 760, name: 'Antennae Galaxies', fact: 'Two galaxies crashing into each other right now! The long curvy tails are streams of stars thrown out by the collision. The Milky Way will do this one day.' },
  { k: 'gcl', x: 3000, y: -3600, s: 900, name: 'Virgo Cluster', fact: 'A city of about 1,300 galaxies all pulled together by gravity, around 54 million light-years away. M87 is one of its giants.' },
  { k: 'spiral', x: 4900, y: -3800, s: 800, tilt: .3, rot: -.2, seed: 3, name: 'Centaurus A', fact: 'A galaxy with a dark dust lane across the middle, because it ate a smaller galaxy. It has a monster black hole and jets of energy.' },
  { k: 'spiral', x: 6000, y: 3700, s: 640, tilt: .2, rot: -.7, seed: 4, name: 'Cigar Galaxy (M82)', fact: 'A galaxy making stars ten times faster than the Milky Way. It shoots huge red clouds of gas out of both ends!' },
  { k: 'rgal', x: 2000, y: 1000, s: 380, name: "Hoag's Object", fact: 'A very odd galaxy: a yellow ball in the middle and a perfect blue ring of stars around it, with a dark gap between. Nobody is sure how it formed.' },
  { k: 'rgal', spokes: 1, x: 5200, y: 700, s: 440, name: 'Cartwheel Galaxy', fact: 'A galaxy that was hit through the middle by a smaller one. The crash made ripples that spread outward like rings on a pond.' },
];
let ed = null, edgeStars = null;
function startEdge() {
  state = 'edge'; parts = []; texts = [];
  ed = { x: -500, y: 0, vx: 0, vy: 0, rot: 0, cx: -500, cy: 0, z: .06, tz: .06, sel: null, near: null, t0: 0, hintT: 9, boom: 0 };
  let sd = 99; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  edgeStars = [0, 1, 2].map(l => [...Array(380)].map(() => ({ x: R() * 3000, y: R() * 3000, s: .8 + R() * (1 + l * .5), c: R() < .15 ? '#bcd4ff' : R() < .15 ? '#ffe2b0' : '#fff', p: R() * 6 })));
  ed.decor = [...Array(340)].map(() => { const x = -7800 + R() * 14400, y = -4800 + R() * 9600; return { x, y, s: 50 + R() * R() * 280, k: R() < .35 ? 'ellip' : 'spiral', seed: 20 + Math.floor(R() * 4), tilt: .25 + R() * .7, rot: R() * 6, name: 'A distant galaxy', fact: 'Every little smudge out here is a whole galaxy with billions of stars. There may be 2 trillion galaxies in the universe!' }; });
  ed.seen = new Set(); ed.sn = []; ed.com = []; ed.ss = []; ed.grb = null; ed.tmr = { sn: 1, com: 4, ss: 1, grb: 14 }; ed.dust = [...Array(46)].map(() => ({ x: R() * W, y: R() * H, s: .6 + R() * 1.6, v: .4 + R() * 1.2, p: R() * 6 }));
  ed.hint = 'The whole universe! Drag to move around · scroll or double-click to zoom in · click anything to learn about it';
}
const galCache = {};
function galaxySprite(kind, seed) {
  const key = kind + seed; if (galCache[key]) return galCache[key];
  const S = 512, c0 = S / 2, cv2 = document.createElement('canvas'); cv2.width = S; cv2.height = S; const c = cv2.getContext('2d'); c.globalCompositeOperation = 'lighter';
  let sd = 77 + seed * 131; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, gauss = () => (R() + R() + R() - 1.5) / 1.5;
  const glow = (r, col, a) => { const g = c.createRadialGradient(c0, c0, 0, c0, c0, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', '0')); c.fillStyle = g; c.beginPath(); c.arc(c0, c0, r, 0, 7); c.fill(); };
  if (kind === 'spiral') {
    const arms = 2 + (seed % 2), warm = seed % 3 === 0;
    glow(240, warm ? 'rgba(255,200,140,A)' : 'rgba(150,170,255,A)', .22);
    const armPt = (arm, r, sp) => r2a(arm, r) + gauss() * sp;
    function r2a(arm, r) { return arm * 6.2832 / arms + 1.9 * Math.log(1 + r / 22); }
    for (let i = 0; i < 520; i++) { const f = Math.pow(R(), .8), r = 16 + f * 228, th = armPt(i % arms, r, .5 * (.4 + f)), rg = 8 + R() * 18; const x = c0 + Math.cos(th) * r, y = c0 + Math.sin(th) * r, g = c.createRadialGradient(x, y, 0, x, y, rg); g.addColorStop(0, 'rgba(' + (R() < .5 ? '150,180,255' : '190,200,255') + ',.07)'); g.addColorStop(1, 'rgba(150,180,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rg, 0, 7); c.fill(); }
    for (let i = 0; i < 13000; i++) {
      const arm = i % arms, f = Math.pow(R(), .85), r = 16 + f * 228, th = armPt(arm, r, .55 * (.4 + f));
      const x = c0 + Math.cos(th) * r, y = c0 + Math.sin(th) * r; const hot = R() < .07, col = r < 64 ? '255,225,170' : hot ? '255,120,190' : R() < .5 ? '190,215,255' : '255,255,255';
      c.fillStyle = 'rgba(' + col + ',' + (.18 + R() * .5) + ')'; c.beginPath(); c.arc(x, y, .45 + R() * (hot ? 2.2 : .9), 0, 7); c.fill();
    }
    glow(74, 'rgba(255,225,170,A)', .95); glow(28, 'rgba(255,255,255,A)', 1);
  } else {
    glow(240, 'rgba(255,205,150,A)', .5); glow(144, 'rgba(255,225,190,A)', .55); glow(48, 'rgba(255,245,230,A)', .95);
    for (let i = 0; i < 1500; i++) { const a = R() * 6.2832, r = Math.abs(gauss()) * 192; c.fillStyle = 'rgba(255,235,210,' + (.12 + R() * .4) + ')'; c.beginPath(); c.arc(c0 + Math.cos(a) * r, c0 + Math.sin(a) * r, .4 + R() * .6, 0, 7); c.fill(); }
  }
  return galCache[key] = cv2;
}
function edgeToScreen(wx, wy) { return [(wx - ed.cx) * ed.z + W / 2, (wy - ed.cy) * ed.z + H / 2]; }
function drawGalaxy(o, sx, sy, rad) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(o.rot || 0); ctx.scale(1, o.tilt || 1); if (o.k !== 'ellip') ctx.rotate(t * .035 * ((o.seed || 1) % 2 ? 1 : -1)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(1.25 - rad / 1400, .3, 1) * ctx.globalAlpha; ctx.drawImage(galaxySprite(o.k === 'ellip' ? 'ellip' : 'spiral', o.seed || 1), -rad, -rad, rad * 2, rad * 2); ctx.restore();
}
function drawBH(x, y, R, tilt, k, hot) {   // black hole with glowing accretion disc (cheaper version of the boss)
  if (R < 3) { mGlowAt(x, y, 10, 'rgba(255,190,120,.9)'); return; }
  const n = R > 30 ? 34 : 14;
  const disc = (front) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(tilt || -.12); for (let i = 0; i < n; i++) { const f = i / (n - 1), rx = R * 1.25 + f * R * 2.4, a = Math.pow(1 - f, 1.4) * (1 + .12 * Math.sin(t * 3 + i * .7)); ctx.strokeStyle = 'rgba(' + (f < .22 ? '255,246,224' : f < .6 ? '255,190,110' : hot ? '255,70,40' : '255,120,50') + ',' + (.06 + .3 * a) + ')'; ctx.lineWidth = Math.max(1, R * .04); ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * .17, 0, front ? 0 : Math.PI, front ? Math.PI : 6.283); ctx.stroke(); } ctx.restore(); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; mGlowAt(x, y, R * 3.4, 'rgba(255,150,70,.24)'); ctx.restore();
  disc(false);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(tilt || -.12); for (let i = 0; i < 10; i++) { const f = i / 9, r = R * (1.05 + f * .75); ctx.strokeStyle = 'rgba(255,180,110,' + (.05 + .22 * Math.pow(1 - f, 1.6)) + ')'; ctx.lineWidth = Math.max(1, R * .04); ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); } ctx.restore();
  circ(x, y, R, '#000'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,214,160,.95)'; ctx.lineWidth = Math.max(1.5, R * .03); ctx.beginPath(); ctx.arc(x, y, R * 1.015, 0, 7); ctx.stroke(); ctx.restore();
  disc(true);
  if (R > 10) { const a = t * 2.2, sy2 = Math.sin(a); if (sy2 > 0) { const rr2 = R * 1.9, hx = Math.cos(a) * rr2, hy = sy2 * rr2 * .17, c0 = Math.cos(tilt || -.12), s0 = Math.sin(tilt || -.12); ctx.save(); ctx.globalCompositeOperation = 'lighter'; mGlowAt(x + hx * c0 - hy * s0, y + hx * s0 + hy * c0, R * .35, 'rgba(255,240,200,' + sy2 * .9 + ')'); ctx.restore(); } }
}
function drawQuasarObj(x, y, R) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = -.5, pl = 1 + .12 * Math.sin(t * 3);
  for (const dir of [-1, 1]) { const ex = x + Math.cos(a) * R * 7 * pl * dir, ey = y + Math.sin(a) * R * 7 * pl * dir, g = ctx.createLinearGradient(x, y, ex, ey); g.addColorStop(0, 'rgba(190,220,255,.8)'); g.addColorStop(1, 'rgba(120,160,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = R * .35; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.lineWidth = R * .1; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); for (let b = 0; b < 3; b++) { const f = ((t * .6 + b / 3) % 1); mGlowAt(x + (ex - x) * f, y + (ey - y) * f, R * .5 * (1 - f * .6), 'rgba(220,235,255,' + .8 * (1 - f) + ')'); } }
  mGlowAt(x, y, R * (3.2 + .3 * Math.sin(t * 4)), 'rgba(210,230,255,.85)'); mGlowAt(x, y, R * 1.2, 'rgba(255,255,255,1)');
  for (const rot of [0, 1.5708, .8, -.8]) { const gx = Math.cos(rot), gy = Math.sin(rot), len = R * (rot === 0 || rot === 1.5708 ? 5 : 3), lg = ctx.createLinearGradient(x - gx * len, y - gy * len, x + gx * len, y + gy * len); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = lg; ctx.lineWidth = Math.max(1.5, R * .05); ctx.beginPath(); ctx.moveTo(x - gx * len, y - gy * len); ctx.lineTo(x + gx * len, y + gy * len); ctx.stroke(); }
  ctx.restore();
}
function drawEdgeObj(o, sx, sy, rad) {
  const k = o.k;
  if (k === 'spiral' || k === 'ellip') drawGalaxy(o, sx, sy, rad);
  else if (k === 'nebula') nebulaCloud(sx, sy, rad, o.cols, o.seed, .95);
  else if (k === 'bh') drawBH(sx, sy, rad, -.12, 0, o.name === 'TON 618');
  else if (k === 'quasar') drawQuasarObj(sx, sy, rad * .2);
  else if (k === 'giant' || (k === 'star' && rad > 14)) { if (rad > 12) bigStar(sx, sy, rad * .5, o.col[0], o.col[1], 'rgba(' + (k === 'giant' ? '255,120,80' : '255,210,120') + ',.25)'); else mGlowAt(sx, sy, 14, 'rgba(255,200,150,.9)'); }
  else if (k === 'star') { mGlowAt(sx, sy, Math.max(8, rad * 1.6), 'rgba(255,255,255,.7)'); circ(sx, sy, Math.max(1.5, rad * .25), o.col[0]); }
  else if (k === 'pulsar') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(sx, sy); ctx.rotate(t * (o.name === 'Crab Pulsar' ? 6 : 3.5));
    for (const dir of [-1, 1]) { const g = ctx.createLinearGradient(0, 0, dir * rad * 3.5, 0); g.addColorStop(0, 'rgba(160,220,255,.8)'); g.addColorStop(1, 'rgba(160,220,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -rad * .16); ctx.lineTo(dir * rad * 3.5, -rad * .5); ctx.lineTo(dir * rad * 3.5, rad * .5); ctx.lineTo(0, rad * .16); ctx.fill(); }
    ctx.restore(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; mGlowAt(sx, sy, rad * 1.3, 'rgba(180,230,255,.9)'); ctx.restore(); circ(sx, sy, Math.max(1.5, rad * .12), '#fff');
  } else if (k === 'binary') {
    const a = t * .9; for (const [d, c1, r2] of [[-1, '#ffe2a0', .5], [1, '#9ec8ff', .38]]) { const bx = sx + Math.cos(a) * rad * .45 * d, by = sy + Math.sin(a) * rad * .2 * d; ctx.save(); ctx.globalCompositeOperation = 'lighter'; mGlowAt(bx, by, rad * 1.1 * r2 * 2, 'rgba(255,255,255,.6)'); ctx.restore(); circ(bx, by, Math.max(1.5, rad * .22 * r2 * 2), c1); }
  }
}
function edgeObjs() { return EDGE_OBJS.concat(ed.decor); }
function edgeZoom(f) { if (!ed) return; ed.tz = clamp(ed.tz * f, .055, 3.6); }
const EBTN = { zin: { x: W - 62, y: 76, w: 46, h: 46 }, zout: { x: W - 62, y: 128, w: 46, h: 46 }, home: { x: W - 62, y: 180, w: 46, h: 46 }, exit: { x: W - 130, y: H - 44, w: 116, h: 32 } };
const EBT2 = { fs: { x: W - 100, y: 14, w: 38, h: 38 }, home: { x: W - 54, y: 14, w: 38, h: 38 } };
function toggleFull() { const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
const EMAP = { x: 14, y: H - 126, w: 200, h: 112 };
let cmbSprite = null;
function drawEdgeWall() {
  const [wx] = edgeToScreen(ED.wall, 0); if (wx > W + 400) return;
  if (!cmbSprite) {
    cmbSprite = document.createElement('canvas'); cmbSprite.width = cmbSprite.height = 512; const c = cmbSprite.getContext('2d'); let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#7a2a08'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const bx = R() * 512, by = R() * 512, r = 6 + R() * 26, hot = R(), col = hot < .35 ? '255,160,50' : hot < .7 ? '255,90,40' : hot < .85 ? '80,110,255' : '255,225,140', gp = [.35, 0]; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const x = bx + ox, y = by + oy; if (x < -r || x > 512 + r || y < -r || y > 512 + r) continue; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',.35)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
  }
  const g = ctx.createLinearGradient(wx - 600 * ed.z - 80, 0, wx, 0); g.addColorStop(0, 'rgba(255,160,70,0)'); g.addColorStop(1, 'rgba(255,200,120,.55)'); ctx.fillStyle = g; ctx.fillRect(wx - 600 * ed.z - 80, 0, 600 * ed.z + 80, H);
  ctx.save(); ctx.beginPath(); ctx.rect(wx, 0, W, H); ctx.clip(); const sz = 700 * Math.max(.5, ed.z); for (let x = wx; x < W + sz; x += sz) for (let y = ((H / 2 - ed.cy * ed.z) % sz + sz) % sz - sz; y < H; y += sz) ctx.drawImage(cmbSprite, x, y, sz, sz);
  const dg = ctx.createLinearGradient(wx, 0, wx + 300, 0); dg.addColorStop(0, 'rgba(255,220,160,.5)'); dg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = dg; ctx.fillRect(wx, 0, 300, H); ctx.restore();
}
const UIF = '"Avenir Next","Segoe UI","Helvetica Neue",Helvetica,Arial,sans-serif';
function etx(s, x, y, size, col = '#fff', align = 'center', wt = 600, sp = 0, glow = 'rgba(120,200,255,.6)') {   // clean glowing UI text
  ctx.save(); ctx.font = wt + ' ' + size + 'px ' + UIF; ctx.textAlign = align; ctx.textBaseline = 'middle'; if ('letterSpacing' in ctx) ctx.letterSpacing = sp + 'px';
  ctx.shadowColor = 'rgba(0,0,0,.95)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1; ctx.fillStyle = col; ctx.fillText(s, x, y);
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 16; ctx.shadowOffsetY = 0; ctx.fillText(s, x, y); }
  ctx.restore();
}
function ewrap(s, x, y, maxW, lh, size, col) {
  ctx.save(); ctx.font = '500 ' + size + 'px ' + UIF; const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  lines.push(line); ctx.restore(); lines.forEach((l, i) => etx(l, x, y + i * lh, size, col, 'left', 500, 0, null)); return lines.length;
}
function glass(x, y, w, h, r, edge = 'rgba(125,249,255,.55)') {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(34,48,96,.78)'); g.addColorStop(1, 'rgba(6,9,26,.82)');
  ctx.save(); ctx.shadowColor = 'rgba(80,160,255,.35)'; ctx.shadowBlur = 18; rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  rr(x, y, w, h, r); ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + r, y + 1.5); ctx.lineTo(x + w - r, y + 1.5); ctx.stroke(); ctx.restore();
}
const lit = f => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; f(); ctx.restore(); };
const EDT = { spiral: 'GALAXY', ellip: 'GALAXY', rgal: 'RING GALAXY', antennae: 'COLLIDING GALAXIES', gcl: 'GALAXY CLUSTER', nebula: 'NEBULA', ring: 'NEBULA', bh: 'BLACK HOLE', merger: 'BLACK HOLE MERGER', quasar: 'QUASAR', star: 'STAR', giant: 'SUPERGIANT STAR', pulsar: 'PULSAR', binary: 'DOUBLE STAR', open: 'STAR CLUSTER', glob: 'STAR CLUSTER', trappist: 'STAR + PLANETS', probe: 'SPACE PROBE' };
const BIGK = { spiral: 1, ellip: 1, nebula: 1, ring: 1, rgal: 1, antennae: 1, gcl: 1, glob: 1, open: 1 };
const edRad = (o, z) => o.k === 'spiral' || o.k === 'ellip' ? o.s * z * .6 : o.k === 'nebula' ? o.s * z : Math.max(o.k === 'bh' ? 1 : 3, o.s * z * .5);
function drawEdgeObj2(o, sx, sy, rad) {
  const k = o.k; let sd;
  const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (k === 'merger') {
    lit(() => { for (let i = 0; i < 5; i++) { const p = (t * .5 + i / 5) % 1, rr2 = rad * .3 + p * rad * 2.6; ctx.strokeStyle = 'rgba(150,200,255,' + .5 * (1 - p) + ')'; ctx.lineWidth = Math.max(1, rad * .05 * (1 - p)); ctx.beginPath(); ctx.ellipse(sx, sy, rr2, rr2 * .8, 0, 0, 7); ctx.stroke(); } mGlowAt(sx, sy, rad * 1.2, 'rgba(255,170,90,.5)'); });
    const a = t * 3.2, d = rad * .28; for (const s of [-1, 1]) { const bx = sx + Math.cos(a) * d * s, by = sy + Math.sin(a) * d * s * .6; lit(() => mGlowAt(bx, by, rad * .38, 'rgba(255,200,140,.7)')); circ(bx, by, Math.max(1.5, rad * .13), '#000'); ctx.strokeStyle = 'rgba(255,220,170,.9)'; ctx.lineWidth = Math.max(1, rad * .02); ctx.beginPath(); ctx.arc(bx, by, Math.max(1.5, rad * .13), 0, 7); ctx.stroke(); }
  } else if (k === 'trappist') {
    lit(() => mGlowAt(sx, sy, rad * .7, 'rgba(255,120,60,.8)')); circ(sx, sy, Math.max(2, rad * .2), '#ff9a60');
    for (let i = 0; i < 7; i++) { const orb = rad * (.55 + i * .26), a = t * (1.6 / Math.pow(i + 1, 1.3)) + i * 1.9; ctx.strokeStyle = 'rgba(160,190,255,.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx, sy, orb, orb * .36, 0, 0, 7); ctx.stroke(); const px = sx + Math.cos(a) * orb, py = sy + Math.sin(a) * orb * .36; circ(px, py, Math.max(1.3, rad * (.05 + (i % 3) * .01)), ['#9cc8ff', '#d9b38c', '#7fd6a0', '#e6d9a0', '#c4a8ff', '#ff9a9a', '#b8e0ff'][i]); }
  } else if (k === 'probe') {
    const u = Math.max(3, rad * .5); lit(() => { const g = ctx.createLinearGradient(sx - u * 10, sy, sx, sy); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(1, 'rgba(120,200,255,.5)'); ctx.fillStyle = g; ctx.fillRect(sx - u * 10, sy - u * .15, u * 10, u * .3); });
    ctx.fillStyle = '#c9ced6'; ctx.fillRect(sx - u * .5, sy - u * .35, u, u * .7); ctx.fillStyle = '#e8d27a'; ctx.beginPath(); ctx.ellipse(sx + u * .65, sy, u * .35, u * .8, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#aab'; ctx.lineWidth = Math.max(1, u * .08); ctx.beginPath(); ctx.moveTo(sx - u * .5, sy); ctx.lineTo(sx - u * 1.6, sy - u * .5); ctx.stroke();
    if (Math.sin(t * 5) > 0) lit(() => mGlowAt(sx - u * .1, sy - u * .35, u * .6, 'rgba(255,80,80,.9)'));
  } else if (k === 'open') {
    nebulaCloud(sx, sy, rad * 3, ['rgba(80,140,255,A)', 'rgba(120,180,255,A)', 'rgba(160,120,255,A)'], 31, .5);
    sd = 41; for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * rad * .9, bx = sx + Math.cos(a) * d, by = sy + Math.sin(a) * d, sz = rad * (.08 + R() * .1), tw = .75 + .25 * Math.sin(t * 2 + i * 1.7); lit(() => { mGlowAt(bx, by, sz * 2.2 * tw, 'rgba(150,190,255,.55)'); ctx.strokeStyle = 'rgba(210,230,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - sz * 2.4 * tw, by); ctx.lineTo(bx + sz * 2.4 * tw, by); ctx.moveTo(bx, by - sz * 2.4 * tw); ctx.lineTo(bx, by + sz * 2.4 * tw); ctx.stroke(); }); circ(bx, by, Math.max(1.3, sz * .35), '#fff'); }
  } else if (k === 'glob') {
    lit(() => { mGlowAt(sx, sy, rad * 1.5, 'rgba(255,225,170,.5)'); sd = 7 + (o.seed || 1); const a0 = t * .04; for (let i = 0; i < 380; i++) { const a = R() * 6.28 + a0, d = Math.pow(R(), 1.9) * rad * 1.1; ctx.fillStyle = 'rgba(255,' + (215 + R() * 40 | 0) + ',' + (170 + R() * 60 | 0) + ',' + (.45 + R() * .5) + ')'; const z = Math.max(1, rad * (.012 + R() * .02)); ctx.fillRect(sx + Math.cos(a) * d - z / 2, sy + Math.sin(a) * d - z / 2, z, z); } mGlowAt(sx, sy, rad * .35, 'rgba(255,250,230,.9)'); });
  } else if (k === 'gcl') {
    sd = 13; for (let i = 0; i < 18; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * rad * .95, sz = rad * (.12 + R() * .2); drawGalaxy({ k: i % 3 ? 'ellip' : 'spiral', seed: 1 + i % 4, tilt: .3 + R() * .6, rot: R() * 6 }, sx + Math.cos(a) * d, sy + Math.sin(a) * d * .8, sz); }
    lit(() => mGlowAt(sx, sy, rad * .6, 'rgba(255,190,130,.18)'));
  } else if (k === 'antennae') {
    lit(() => { for (const s of [-1, 1]) for (let j = 0; j < 160; j++) { const u = j / 160, tx = sx + s * (rad * .22 + u * rad * .95) * -1, ty = sy + s * (-rad * .08 - Math.sin(u * 2.6) * rad * .62); const tw = .5 + .5 * Math.sin(t * 2 + j); ctx.fillStyle = 'rgba(190,215,255,' + (.55 * (1 - u * .7) * (.5 + tw * .5)) + ')'; const z = Math.max(.8, rad * .008 * (1 - u * .5)); ctx.beginPath(); ctx.arc(tx + Math.sin(j * 7.3) * rad * .035, ty + Math.cos(j * 5.1) * rad * .035, z, 0, 7); ctx.fill(); } });
    drawGalaxy({ k: 'spiral', seed: 2, tilt: .7, rot: .4 }, sx - rad * .2, sy - rad * .06, rad * .52); drawGalaxy({ k: 'spiral', seed: 4, tilt: .55, rot: 2.2 }, sx + rad * .2, sy + rad * .08, rad * .45);
    lit(() => mGlowAt(sx, sy, rad * .25, 'rgba(255,150,200,.45)'));
  } else if (k === 'ring') {
    const cs = o.cols, tl = .82;
    lit(() => { mGlowAt(sx, sy, rad * 1.1, cs[0].replace('A', '.2')); ctx.save(); ctx.translate(sx, sy); ctx.rotate(.3); ctx.scale(1, tl); const pu = 1 + .03 * Math.sin(t * 1.3), rg = ctx.createRadialGradient(0, 0, rad * .3 * pu, 0, 0, rad * 1.15 * pu); rg.addColorStop(0, cs[0].replace('A', '0')); rg.addColorStop(.38, cs[0].replace('A', '.05')); rg.addColorStop(.58, cs[1].replace('A', '.42')); rg.addColorStop(.72, cs[0].replace('A', '.38')); rg.addColorStop(.86, cs[2].replace('A', '.18')); rg.addColorStop(1, cs[2].replace('A', '0')); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, rad * 1.15 * pu, 0, 7); ctx.fill(); ctx.restore(); if (o.knots) { sd = 5; for (let i = 0; i < 60; i++) { const a = R() * 6.28 + t * .03, d = rad * (.5 + R() * .45); mGlowAt(sx + Math.cos(a) * d, sy + Math.sin(a) * d * tl, rad * (.05 + R() * .06), cs[i % 3].replace('A', '.9')); } } mGlowAt(sx, sy, rad * .18, 'rgba(255,255,255,.95)'); });
  } else if (k === 'rgal') {
    lit(() => { mGlowAt(sx, sy, rad * .55, 'rgba(255,210,120,.85)'); ctx.save(); ctx.translate(sx, sy); ctx.rotate(.4); ctx.scale(1, .86); for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(120,170,255,' + (.35 - i * .1) + ')'; ctx.lineWidth = rad * (.16 - i * .04); ctx.beginPath(); ctx.arc(0, 0, rad * (.85 + i * .04), 0, 7); ctx.stroke(); } if (o.spokes) { ctx.strokeStyle = 'rgba(200,215,255,.3)'; ctx.lineWidth = Math.max(1, rad * .02); for (let i = 0; i < 8; i++) { const a = i * .785 + t * .05; ctx.beginPath(); ctx.moveTo(Math.cos(a) * rad * .2, Math.sin(a) * rad * .2); ctx.lineTo(Math.cos(a) * rad * .85, Math.sin(a) * rad * .85); ctx.stroke(); } ctx.strokeStyle = 'rgba(255,210,150,.3)'; ctx.lineWidth = rad * .06; ctx.beginPath(); ctx.arc(0, 0, rad * .4, 0, 7); ctx.stroke(); } sd = 9; for (let i = 0; i < 34; i++) { const a = R() * 6.28 + t * .04; mGlowAt(Math.cos(a) * rad * .86, Math.sin(a) * rad * .86, rad * (.03 + R() * .04), 'rgba(160,200,255,.9)'); } ctx.restore(); });
  }
  if (o.name === 'Horsehead Nebula') { const u = rad * .5; ctx.save(); ctx.globalAlpha = .88; ctx.fillStyle = '#07020c'; ctx.beginPath(); ctx.moveTo(sx - .18 * u, sy + .9 * u); ctx.lineTo(sx - .16 * u, sy - .1 * u); ctx.quadraticCurveTo(sx - .35 * u, sy - .35 * u, sx - .1 * u, sy - .55 * u); ctx.quadraticCurveTo(sx + .05 * u, sy - .85 * u, sx + .3 * u, sy - .62 * u); ctx.quadraticCurveTo(sx + .55 * u, sy - .4 * u, sx + .4 * u, sy - .15 * u); ctx.quadraticCurveTo(sx + .25 * u, sy + .1 * u, sx + .2 * u, sy + .9 * u); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (o.mag) lit(() => { ctx.strokeStyle = 'rgba(190,120,255,.5)'; ctx.lineWidth = Math.max(1, rad * .03); ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 3); for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, rad * (.5 + i * .5), rad * (.25 + i * .22), 0, 0, 7); ctx.stroke(); } ctx.restore(); });
}
function drawFlare(x, y, r, a) { lit(() => { ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); }); }
function drawEdgeStars() {
  const lay = [[.15, .25], [.4, .5], [.75, .8]];
  edgeStars.forEach((arr, l) => { const [pl, pz] = lay[l], zl = Math.pow(ed.z, pz), per = 3000 * zl; ctx.globalAlpha = .8;
    for (const s of arr) { const bx = (((s.x - ed.cx * pl) * zl) % per + per) % per, by = (((s.y - ed.cy * pl) * zl) % per + per) % per; ctx.fillStyle = s.c; const tw = .7 + .3 * Math.sin(t * 2 + s.p), sz = s.s * tw; for (let x = bx; x < W; x += per) { if (x < -2) continue; for (let y = by; y < H; y += per) { ctx.fillRect(x, y, sz, sz); if (s.s > 2.6 && tw > .93 && ed.z > .3) drawFlare(x + sz / 2, y + sz / 2, 4 + s.s * 2, .5); } } }
  }); ctx.globalAlpha = 1;
}
function edgeClick(mx, my) {
  if (inR(mx, my, EBT2.fs)) { toggleFull(); return; } if (inR(mx, my, EBT2.home)) { ed.x = -500; ed.y = 0; ed.tz = .06; return; }
  let best = null, bd = 1e9;
  for (const o of EDGE_OBJS.concat(ed.decor)) { const [sx, sy] = edgeToScreen(o.x, o.y), rad = Math.max(16, o.s * ed.z * .5), d = Math.hypot(mx - sx, my - sy) - rad; if (d >= 0) continue; const sc = BIGK[o.k] ? d : d - 1000; if (sc < bd) { best = o; bd = sc; } }
  ed.sel = best;
}
function updateEdge(dt) {
  const e = ed, mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), my = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (keys.Equal || keys.NumpadAdd || keys['+'] || keys.KeyE) edgeZoom(1 + 1.4 * dt); if (keys.Minus || keys.NumpadSubtract || keys['-'] || keys.KeyQ) edgeZoom(1 - 1.2 * dt);
  const boost = keys.ShiftLeft || keys.ShiftRight ? 2.6 : 1, sp = 460 * boost / e.z; e.vx += (mx * sp - e.vx) * Math.min(1, dt * 4); e.vy += (my * sp - e.vy) * Math.min(1, dt * 4);
  e.x = clamp(e.x + e.vx * dt, ED.x0, ED.x1); e.y = clamp(e.y + e.vy * dt, ED.y0, ED.y1);
  e.z += (e.tz - e.z) * Math.min(1, dt * 6); e.cx += (e.x - e.cx) * Math.min(1, dt * 5); e.cy += (e.y - e.cy) * Math.min(1, dt * 5); e.hintT -= dt;
  for (const o of EDGE_OBJS) if (o.k === 'probe') { o.x = o.x0 + (t * 14) % 1800; o.y = o.y0 - Math.sin(t * .05) * 40; }
  e.near = null; let bd = 1e9; for (const o of EDGE_OBJS) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < Math.max(o.s * .6, 80) && d < bd) { bd = d; e.near = o; } }
  const inf = e.sel || e.near; if (inf && inf.k !== undefined && EDGE_OBJS.includes(inf)) e.seen.add(inf.name);
  // ambient sky animations
  const T = e.tmr, vw = W / e.z, vh = H / e.z;
  if ((T.sn -= dt) < 0) { T.sn = rnd(1.8, 4.5); e.sn.push({ x: e.cx + rnd(-vw / 2, vw / 2) * .95, y: e.cy + rnd(-vh / 2, vh / 2) * .95, s: rnd(30, 80) / Math.pow(clamp(e.z, .15, 1.6), .75), a: 0, life: rnd(2.6, 3.8) }); }
  e.sn.forEach(s => s.a += dt); e.sn = e.sn.filter(s => s.a < s.life);
  if ((T.com -= dt) < 0) { T.com = rnd(6, 12); const a = rnd(.2, 1.2), dir = Math.random() < .5 ? 1 : -1, sp2 = rnd(170, 260); e.com.push({ x: dir > 0 ? -60 : W + 60, y: rnd(40, H * .6), vx: dir * Math.cos(a) * sp2, vy: Math.sin(a) * sp2 * .6, a: 0 }); }
  e.com.forEach(c => { c.x += c.vx * dt; c.y += c.vy * dt; c.a += dt; }); e.com = e.com.filter(c => c.a < 9 && c.x > -120 && c.x < W + 120 && c.y < H + 80);
  if ((T.ss -= dt) < 0) { T.ss = rnd(1.2, 3.5); const a = rnd(.3, 1.1), dir = Math.random() < .5 ? 1 : -1; e.ss.push({ x: rnd(0, W), y: rnd(-20, H * .5), vx: dir * Math.cos(a) * 900, vy: Math.sin(a) * 900, a: 0 }); }
  e.ss.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt; }); e.ss = e.ss.filter(s => s.a < .55);
  if ((T.grb -= dt) < 0) { T.grb = rnd(18, 32); const a = rnd(0, 3.14); e.grb = { x: rnd(120, W - 120), y: rnd(80, H - 80), a: a, t: 0 }; }
  if (e.grb) { e.grb.t += dt; if (e.grb.t > 1.6) e.grb = null; }
  const dv = -e.vx * e.z * .12; e.dust.forEach(d => { d.x += (dv - d.v * 6) * dt; d.y += (-e.vy * e.z * .12 + Math.sin(t + d.p) * 5) * dt; if (d.x < -4) d.x += W + 8; if (d.x > W + 4) d.x -= W + 8; if (d.y < -4) d.y += H + 8; if (d.y > H + 4) d.y -= H + 8; });
}
function drawAmbient() {
  const e = ed;
  for (const s of e.sn) { const [sx, sy] = edgeToScreen(s.x, s.y), u = s.a / s.life, r = s.s * e.z; lit(() => { mGlowAt(sx, sy, r * (.4 + u * 2.4), 'rgba(255,240,210,' + Math.pow(1 - u, 2) * .9 + ')'); ctx.strokeStyle = 'rgba(150,200,255,' + (1 - u) * .8 + ')'; ctx.lineWidth = Math.max(1, r * .08 * (1 - u)); ctx.beginPath(); ctx.arc(sx, sy, r * u * 3.2, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,170,110,' + (1 - u) * .5 + ')'; ctx.beginPath(); ctx.arc(sx, sy, r * u * 2.1, 0, 7); ctx.stroke(); if (u < .4) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - u / .4) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - r * 2, sy); ctx.lineTo(sx + r * 2, sy); ctx.moveTo(sx, sy - r * 2); ctx.lineTo(sx, sy + r * 2); ctx.stroke(); } }); }
  for (const c of e.com) { const L = Math.hypot(c.vx, c.vy), ux = c.vx / L, uy = c.vy / L; lit(() => { const g = ctx.createLinearGradient(c.x, c.y, c.x - ux * 150, c.y - uy * 150); g.addColorStop(0, 'rgba(180,230,255,.7)'); g.addColorStop(1, 'rgba(120,180,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x - ux * 150, c.y - uy * 150); ctx.stroke(); ctx.strokeStyle = 'rgba(255,230,200,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x - ux * 90 + uy * 14, c.y - uy * 90 - ux * 14); ctx.stroke(); mGlowAt(c.x, c.y, 14, 'rgba(230,245,255,.9)'); }); }
  for (const s of e.ss) { const L = Math.hypot(s.vx, s.vy), ux = s.vx / L, uy = s.vy / L, a = 1 - s.a / .55; lit(() => { const g = ctx.createLinearGradient(s.x, s.y, s.x - ux * 90, s.y - uy * 90); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(160,200,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - ux * 90, s.y - uy * 90); ctx.stroke(); }); }
  if (e.grb) { const g = e.grb, u = g.t / 1.6, a = Math.pow(1 - u, 2); lit(() => { for (const dir of [-1, 1]) { const ex = g.x + Math.cos(g.a) * 700 * dir, ey = g.y + Math.sin(g.a) * 700 * dir, gr = ctx.createLinearGradient(g.x, g.y, ex, ey); gr.addColorStop(0, 'rgba(190,150,255,' + a * .9 + ')'); gr.addColorStop(1, 'rgba(120,100,255,0)'); ctx.strokeStyle = gr; ctx.lineWidth = 6 * (1 - u) + 1; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(ex, ey); ctx.stroke(); } mGlowAt(g.x, g.y, 60 * (1 - u * .5), 'rgba(230,210,255,' + a + ')'); }); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const d of e.dust) { ctx.fillStyle = 'rgba(190,215,255,' + (.18 + .15 * Math.sin(t * 1.5 + d.p)) + ')'; ctx.fillRect(d.x, d.y, d.s, d.s); } ctx.restore();
}
function drawEdge() {
  const e = ed; ctx.fillStyle = '#01010a'; ctx.fillRect(0, 0, W, H);
  const bgG = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 700); bgG.addColorStop(0, 'rgba(34,22,70,.6)'); bgG.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
  drawEdgeStars();
  for (const o of e.decor) { const [sx, sy] = edgeToScreen(o.x, o.y), rad = o.s * e.z; if (rad < 2 || sx < -rad * 1.5 || sx > W + rad * 1.5 || sy < -rad * 1.5 || sy > H + rad * 1.5) continue; ctx.globalAlpha = .75; drawGalaxy(o, sx, sy, rad * .8); ctx.globalAlpha = 1; }
  drawEdgeWall();
  const order = { nebula: 0, ring: 0, spiral: 1, ellip: 1, rgal: 1, antennae: 1, gcl: 1, glob: 1, open: 1, quasar: 2, bh: 3, merger: 3 };
  for (const o of EDGE_OBJS.slice().sort((a, b) => (order[a.k] ?? 4) - (order[b.k] ?? 4))) {
    const [sx, sy] = edgeToScreen(o.x, o.y), rad = o.s * e.z * .5, dr = edRad(o, e.z), big = BIGK[o.k];
    if (sx < -dr * 4 - 200 || sx > W + dr * 4 + 200 || sy < -dr * 4 - 200 || sy > H + dr * 4 + 200) continue;
    if (o.k === 'ring' || o.k === 'rgal' || o.k === 'antennae' || o.k === 'gcl' || o.k === 'glob' || o.k === 'open' || o.k === 'merger' || o.k === 'trappist' || o.k === 'probe') drawEdgeObj2(o, sx, sy, Math.max(3, rad)); else drawEdgeObj(o, sx, sy, dr);
    if (o.name === 'Horsehead Nebula') drawEdgeObj2(o, sx, sy, Math.max(3, dr * .55)); if (o.mag) drawEdgeObj2(o, sx, sy, Math.max(3, rad));
    const sel = o === e.sel || o === e.near;
    if (sel || rad > 26 || (!big && rad > 6)) { ctx.globalAlpha = sel ? 1 : clamp(rad / 40, .4, .9); etx(o.name.toUpperCase(), sx, sy + Math.max(26, rad * (o.k === 'spiral' || o.k === 'ellip' ? .5 : 1.3) + 22), 12, sel ? '#ffe9a6' : '#cfe3ff', 'center', 600, 2, 'rgba(100,170,255,.7)'); ctx.globalAlpha = 1; }
  }
  drawAmbient();
  if (e.z < .25) { const [wx] = edgeToScreen(ED.wall, 0); if (wx > 60 && wx < W + 40) { etx('THE EDGE', wx - 70, H / 2 + 70, 20, '#fff3d0', 'right', 700, 4, 'rgba(255,170,80,.9)'); etx('of the observable universe', wx - 70, H / 2 + 94, 12, '#ffd9a0', 'right', 500, 1, 'rgba(255,150,60,.6)'); } }
  // info panel
  const info = e.sel || e.near;
  if (info) {
    const px0 = 232, pw = W - 232 - 150, py = H - 134, ph = 116; glass(px0, py, pw, ph, 18);
    const ty = EDT[info.k] || 'GALAXY'; ctx.save(); ctx.font = '700 11px ' + UIF; if ('letterSpacing' in ctx) ctx.letterSpacing = '2px'; const cw = ctx.measureText(ty).width + 22; ctx.restore();
    rr(px0 + 18, py + 14, cw, 20, 10); ctx.fillStyle = 'rgba(125,249,255,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(125,249,255,.7)'; ctx.lineWidth = 1; ctx.stroke(); etx(ty, px0 + 18 + cw / 2, py + 24.5, 11, '#9ff3ff', 'center', 700, 2, null);
    etx(info.name, px0 + 18 + cw + 14, py + 24, 24, '#ffe08a', 'left', 700, .5, 'rgba(255,190,80,.5)');
    ewrap(info.fact, px0 + 20, py + 54, pw - 40, 20, 15, '#e6efff');
  }
  if (e.x > ED.wall - 300) { const a = clamp((e.x - (ED.wall - 300)) / 500, 0, 1); ctx.globalAlpha = a; etx('THE EDGE OF THE OBSERVABLE UNIVERSE', W / 2, 150, 32, '#fff3d0', 'center', 700, 3, 'rgba(255,170,80,.8)'); etx('Light from out here has travelled for almost 14 billion years to reach us.', W / 2, 188, 16, '#ffd9a0', 'center', 500, .5, 'rgba(255,150,60,.5)'); ctx.globalAlpha = 1; }
  // HUD
  for (const [k, ic] of [['fs', '⛶'], ['home', '⌂']]) { const b = EBT2[k]; glass(b.x, b.y, b.w, b.h, 12); etx(ic, b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#fff', 'center', 500, 0, 'rgba(120,200,255,.6)'); }
  if (e.hintT > 0) { ctx.globalAlpha = clamp(e.hintT / 2, 0, 1); etx(e.hint, W / 2, 92, 17, '#fff', 'center', 500, .5, 'rgba(120,200,255,.6)'); ctx.globalAlpha = 1; }
}

// ---------- loop ----------
function update(dt) {
  if (paused) return;
  t += dt; shake = Math.max(0, shake - dt * 30);
  parts.forEach(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
  texts.forEach(x => { x.t += dt; x.y -= 50 * dt; }); texts = texts.filter(x => x.t < 1.1);
  if (state === 'win') updateWin(dt);
  if (state === 'win' && Math.random() < .6) parts.push({ x: rnd(0, W), y: -10, vx: rnd(-50, 50), vy: rnd(80, 220), life: 3, size: rnd(5, 10), c: pick(['#ff4d6d', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff']), rot: 0, g: 40 });
  if (state === 'play') { lt += dt; if (L.flight) updateFlight(dt); else updatePlay(dt); } else if (state === 'warp') updateWarp(dt); else if (state === 'fly') updateFly(dt); else if (state === 'dm') updateDM(dt); else if (state === 'edge') updateEdge(dt);
  else if (state === 'gameover') { go.t -= dt; go.msg = Math.max(0, go.msg - dt); if (go.t <= 0) restartGame(); }
}
function draw() {
  if (state === 'title') drawTitle();
  else if (state === 'play') drawWorld();
  else if (state === 'warp') drawWarp();
  else if (state === 'fly') drawFly();
  else if (state === 'dm') drawDM();
  else if (state === 'edge') drawEdge();
  else if (state === 'dmintro') drawDMIntro();
  else if (state === 'fact') drawFact();
  else if (state === 'end') drawEnd();
  else if (state === 'win') drawWin();
  else if (state === 'gameover') { if (go && go.kind === 'fly') drawFly(); else if (go && go.kind === 'dm') drawDM(); else drawWorld(); if (go) drawGameOver(); }
  if (paused) drawPause();
}
let last = performance.now();
let resK = 1, resCap = 2, frameMs = 16;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  frameMs += (Math.min(100, dt * 1000) - frameMs) * .03; if (frameMs > 30 && resCap > 1) { resCap = Math.max(1, resCap - .25); frameMs = 20; }
  const want = Math.round(clamp((cv.clientWidth || W) * (window.devicePixelRatio || 1) / W, 1, resCap) * 4) / 4;
  if (want !== resK) { resK = want; cv.width = Math.round(W * resK); cv.height = Math.round(H * resK); }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  try { update(dt); draw(); } catch (e) { console.error(e); }   // never let one error freeze the game
  requestAnimationFrame(frame);
}
genBG(); newHero();
if (typeof location !== 'undefined') { const q = +new URLSearchParams(location.search).get('level'); if (q >= 1 && q <= LEVELS.length) startLevel(q - 1); else if (q === 9) { story.total = 30; startDM(false); } { const up = new URLSearchParams(location.search); if (up.get('edge')) { startEdge(); if (up.get('ex')) { ed.x = ed.cx = +up.get('ex'); ed.y = ed.cy = +up.get('ey'); ed.z = ed.tz = +up.get('ez'); } } } if (new URLSearchParams(location.search).get('win')) { state = 'win'; winT = +new URLSearchParams(location.search).get('win'); } const fq = +new URLSearchParams(location.search).get('fly'); if (fq >= 1 && fq <= LEVELS.length) startFly(fq - 1); }
requestAnimationFrame(frame);
