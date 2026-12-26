'use strict';
// AI BORED MEETING: a 16-bit office brawler-platformer.
// Art comes from Aseprite (art/), frame data from assets.js, levels from levels.js,
// music from music.js, story text from story.js. Dev URL options: ?level=2  ?god=1  ?mute=1

const W = 384, H = 216, T = 16, FLOOR = 168;
const A = window.ASSETS;
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const PARAMS = new URLSearchParams(location.search);
const GOD = PARAMS.has('god');
// Phones and tablets get on-screen controls (touch.js) and tap prompts.
const TOUCH = PARAMS.has('touch') || matchMedia('(pointer: coarse)').matches;
if (TOUCH) document.body.classList.add('touch');
// ?future=1 slots the two prepared levels (levels.js FUTURE_LEVELS) in before the final level.
if (PARAMS.has('future') && window.FUTURE_LEVELS) LEVELS.splice(LEVELS.length - 1, 0, ...FUTURE_LEVELS);
const PROMPT = TOUCH ? 'TAP TO CONTINUE' : 'PRESS ENTER';

// ------------------------------------------------------------ util
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const rand = (a, b) => a + Math.random() * (b - a);
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 1000 / 1000;
}

// ------------------------------------------------------------ assets
const IMG = {};
function loadImages(done) {
  const list = { hero: A.hero.image, robot: A.robot.image, manager: A.manager.image, boss: A.boss.image,
                 ceo: A.ceo.image, intern: A.intern.image, clone: A.clone.image, tiles: A.tiles.image };
  let left = Object.keys(list).length;
  for (const [k, src] of Object.entries(list)) {
    const im = new Image();
    im.onload = () => { if (--left === 0) done(); };
    im.onerror = () => { document.body.textContent = 'Could not load ' + src; };
    im.src = src;
    IMG[k] = im;
  }
}
const piece = name => A.tiles.pieces[name];
function drawPiece(g, name, x, y, flip) {
  const p = piece(name);
  if (!p) { if (!drawPiece.warned) console.warn('missing tile piece:', name); drawPiece.warned = true; return; } // stale assets: skip, don't crash
  if (!flip) { g.drawImage(IMG.tiles, p.x, p.y, p.w, p.h, Math.round(x), Math.round(y), p.w, p.h); return; }
  g.save(); g.translate(Math.round(x) + p.w, 0); g.scale(-1, 1);
  g.drawImage(IMG.tiles, p.x, p.y, p.w, p.h, 0, Math.round(y), p.w, p.h);
  g.restore();
}
// Frame of an animation at time ms; loops or holds the last frame.
function frameAt(frames, ms, loop) {
  const total = frames.reduce((s, f) => s + f.d, 0);
  let t = loop ? ms % total : Math.min(ms, total - 1);
  for (const f of frames) { if (t < f.d) return f; t -= f.d; }
  return frames[frames.length - 1];
}
// Hit flash: redraw a sprite additively so it reads as a bright white pop for a few frames.
function flashSprite(draw) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85;
  draw();
  ctx.restore();
}
// Sprite anchors: (ax, gy) = the cell pixel that sits on the entity's (x, feet y).
const ANCHOR = { hero: [31, 61], robot: [31, 61], manager: [31, 61], intern: [31, 61], boss: [48, 93], ceo: [31, 61], clone: [31, 61] };
function drawSprite(key, f, x, y, face) {
  const s = A[key], [ax, gy] = ANCHOR[key];
  const sx = Math.round(x), sy = Math.round(y) - gy;
  if (face >= 0) { ctx.drawImage(IMG[key], f.x, f.y, s.w, s.h, sx - ax, sy, s.w, s.h); return; }
  ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1);
  ctx.drawImage(IMG[key], f.x, f.y, s.w, s.h, -(ax + 1), sy, s.w, s.h);
  ctx.restore();
}

// ------------------------------------------------------------ bitmap font (3x5)
const GLYPHS = {
  A: '.#./#.#/###/#.#/#.#', B: '##./#.#/##./#.#/##.', C: '.##/#../#../#../.##', D: '##./#.#/#.#/#.#/##.',
  E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '.##/#../#.#/#.#/.##', H: '#.#/#.#/###/#.#/#.#',
  I: '###/.#./.#./.#./###', J: '..#/..#/..#/#.#/.#.', K: '#.#/#.#/##./#.#/#.#', L: '#../#../#../#../###',
  M: '#...#/##.##/#.#.#/#...#/#...#', N: '##./#.#/#.#/#.#/#.#', O: '.#./#.#/#.#/#.#/.#.', P: '##./#.#/##./#../#..',
  Q: '.#./#.#/#.#/##./.##', R: '##./#.#/##./#.#/#.#', S: '.##/#../.#./..#/##.', T: '###/.#./.#./.#./.#.',
  U: '#.#/#.#/#.#/#.#/###', V: '#.#/#.#/#.#/#.#/.#.', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#.#/#.#/.#./#.#/#.#',
  Y: '#.#/#.#/.#./.#./.#.', Z: '###/..#/.#./#../###',
  0: '###/#.#/#.#/#.#/###', 1: '.#./##./.#./.#./###', 2: '##./..#/.#./#../###', 3: '##./..#/.#./..#/##.',
  4: '#.#/#.#/###/..#/..#', 5: '###/#../##./..#/##.', 6: '.##/#../###/#.#/###', 7: '###/..#/.#./.#./.#.',
  8: '###/#.#/###/#.#/###', 9: '###/#.#/###/..#/##.',
  '!': '.#./.#./.#./.../.#.', '.': '.../.../.../.../.#.', ':': '.../.#./.../.#./...', '-': '.../.../###/.../...',
  '?': '##./..#/.#./.../.#.', "'": '.#./.#./.../.../...', '/': '..#/..#/.#./#../#..', '+': '.../.#./###/.#./...',
  ',': '.../.../.../.#./#..', '<': '..#/.#./#../.#./..#', '>': '#../.#./..#/.#./#..',
};
for (const k in GLYPHS) GLYPHS[k] = GLYPHS[k].split('/');
// Glyphs are 3 pixels wide except M and W, which need 5 to read properly; spaces between letters are 1.
const glyphWidth = ch => (GLYPHS[ch] ? GLYPHS[ch][0].length : 3) + 1;
function measureText(str, s) {
  let w = 0;
  for (const ch of str) w += glyphWidth(ch);
  return (w - 1) * s;
}
function drawText(str, x, y, color, s, g = ctx) {
  g.fillStyle = color;
  let cx = 0;
  for (const ch of str) {
    const gl = GLYPHS[ch];
    if (gl) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < gl[r].length; c++) {
          if (gl[r][c] === '#') g.fillRect(x + (cx + c) * s, y + r * s, s, s);
        }
      }
    }
    cx += glyphWidth(ch);
  }
}
function text(str, x, y, color = '#fffaf2', s = 1, align = 'left', shadow = '#111d35') {
  str = String(str).toUpperCase();
  const w = measureText(str, s);
  if (align === 'center') x -= Math.floor(w / 2);
  else if (align === 'right') x -= w;
  if (shadow) drawText(str, x + s, y + s, shadow, s);
  drawText(str, x, y, color, s);
}

// ------------------------------------------------------------ input (keyboard + gamepad)
const keys = {}, pressed = {};
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
addEventListener('keydown', e => {
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  audioInit();
  if (AC && AC.state === 'suspended') AC.resume(); // phones suspend audio until a touch
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('keydown', e => { if (mode === 'entry' && !entry.confirm) typeChar(e); });
// Gamepad buttons are mapped onto virtual key codes so the rest of the game sees one input.
const PAD_MAP = { 0: 'Space', 1: 'KeyX', 2: 'KeyZ', 3: 'KeyX', 4: 'KeyV', 5: 'KeyV', 9: 'Enter', 8: 'KeyM', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
const padHeld = {};
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = [...pads].find(p => p);
  if (!pad) return;
  const want = {};
  for (const [b, code] of Object.entries(PAD_MAP)) if (pad.buttons[b] && pad.buttons[b].pressed) want[code] = true;
  if (pad.axes[0] < -0.4) want.ArrowLeft = true;
  if (pad.axes[0] > 0.4) want.ArrowRight = true;
  if (pad.axes[1] > 0.5) want.ArrowDown = true;
  if (pad.axes[1] < -0.6) want.ArrowUp = true;
  for (const code of new Set([...Object.keys(want), ...Object.keys(padHeld)])) {
    if (want[code] && !padHeld[code]) { pressed[code] = true; keys[code] = true; audioInit(); }
    if (!want[code] && padHeld[code]) keys[code] = false;
    padHeld[code] = !!want[code];
  }
}
const held = (...c) => c.some(k => keys[k]);
const tapped = (...c) => c.some(k => pressed[k]);
const IN = {
  left: () => held('ArrowLeft', 'KeyA'),
  right: () => held('ArrowRight', 'KeyD'),
  down: () => held('ArrowDown', 'KeyS'),
  up: () => tapped('ArrowUp', 'KeyW'),
  jumpHeld: () => held('Space', 'ArrowUp', 'KeyW', 'KeyC'),
  jump: () => tapped('Space', 'ArrowUp', 'KeyW', 'KeyC'),
  punch: () => tapped('KeyZ', 'KeyJ'),
  kick: () => tapped('KeyX', 'KeyK'),
  rage: () => tapped('KeyV', 'KeyL', 'ShiftLeft', 'ShiftRight'),
  start: () => tapped('Enter', 'Space'),
  pause: () => tapped('KeyP', 'Escape'),
  mute: () => tapped('KeyM'),
};

// ------------------------------------------------------------ audio
// Settings (music / sound effect volume, 0-10) are saved in this browser.
const SET_KEY = 'aiBoredMeeting.settings';
const settings = (() => {
  const d = { music: 8, sfx: 8 };
  try { Object.assign(d, JSON.parse(localStorage.getItem(SET_KEY)) || {}); } catch (e) { /* defaults */ }
  return d;
})();
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ } }
const sfxVol = () => settings.sfx / 10;

let AC = null;
function audioInit() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return; }
  MUSIC.init(AC);
  MUSIC.setVolume(settings.music / 10);
  if (PARAMS.has('mute')) MUSIC.toggleMute();
  MUSIC.play(musicFor());
}
function beep(freq, dur, type = 'square', vol = 0.06, slide = 0, delay = 0) {
  if (!AC || MUSIC.muted) return;
  const t0 = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol * sfxVol() + 0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(AC.destination);
  o.start(t0); o.stop(t0 + dur);
}
function crunch(dur, vol) {
  if (!AC || MUSIC.muted) return;
  const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = buf; g.gain.value = vol * sfxVol();
  s.connect(g).connect(AC.destination);
  s.start();
}
const SFX = {
  tick: () => beep(880, 0.03, 'square', 0.03),
  jump: () => beep(260, 0.12, 'square', 0.05, 320),
  swing: () => crunch(0.05, 0.06),
  hit: () => { beep(180, 0.09, 'square', 0.07, -120); crunch(0.08, 0.12); },
  zap: () => beep(1200, 0.18, 'sawtooth', 0.03, -900),
  hurt: () => beep(320, 0.28, 'triangle', 0.1, -260),
  boom: () => { crunch(0.35, 0.16); beep(90, 0.3, 'square', 0.06, -50); },
  pickup: () => { beep(660, 0.08, 'square', 0.05); beep(990, 0.12, 'square', 0.05, 0, 0.07); },
  denied: () => beep(110, 0.2, 'square', 0.06),
  laser: () => beep(140, 0.9, 'sawtooth', 0.05, 60),
  charge: () => beep(200, 0.8, 'square', 0.03, 800),
  win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.18, 'square', 0.05, 0, i * 0.12)),
  // level clear: elevator ding-dong, a rising power arpeggio over a bass hit, then a big held chord with a cymbal crash
  levelClear: () => {
    beep(1319, 0.6, 'triangle', 0.08); beep(1047, 0.9, 'triangle', 0.08, 0, 0.28);          // ding... dong
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.12, 'square', 0.045, 0, 0.62 + i * 0.065));
    beep(131, 0.5, 'sawtooth', 0.06, -40, 0.62); beep(196, 0.5, 'sawtooth', 0.04, 0, 0.62); // bass hit
    beep(220, 0.45, 'sawtooth', 0.025, 1000, 0.62);                                          // whoosh up
    [523, 659, 784, 1047].forEach(f => { beep(f, 1.1, 'square', 0.03, 0, 1.05); beep(f * 1.005, 1.1, 'square', 0.02, 0, 1.05); });
    beep(65, 1.0, 'triangle', 0.08, 0, 1.05);                                                // low boom under the chord
    setTimeout(() => crunch(0.6, 0.07), 1050);                                               // cymbal
  },
  shock: () => { beep(70, 0.6, 'sawtooth', 0.07); beep(1400, 0.4, 'square', 0.02, -1200); crunch(0.3, 0.1); },
  victory: () => {
    [[523, 659, 784], [587, 740, 880], [659, 830, 988], [784, 988, 1175, 1568]].forEach((chord, i) =>
      chord.forEach(f => beep(f, i === 3 ? 1.2 : 0.3, 'square', 0.04, 0, i * 0.28)));
    crunch(0.5, 0.18);
  },
  glitch: () => { beep(80, 0.3, 'sawtooth', 0.06, 900); beep(1800, 0.2, 'square', 0.02, -1500, 0.05); },
  fired: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.25, 'triangle', 0.08, 0, i * 0.2)),
};

// ------------------------------------------------------------ level building
let level, levelIdx = 0, LW, solids, animDecor, hazards, pickups, robots, memos, exitZone, bg, bgFar, bgSky = null, farF = 1, boss, arena, scoreAtStart = 0;

let skyGrad = null;
function skyGradient(g) {
  if (!skyGrad) {
    skyGrad = g.createLinearGradient(0, 0, 0, FLOOR);
    skyGrad.addColorStop(0, '#4aa4ec'); skyGrad.addColorStop(0.6, '#8ed0fa'); skyGrad.addColorStop(1, '#d4f0ff');
  }
  return skyGrad;
}
// Solid things (anything you stand on or must jump over) are drawn after the backdrop is
// dimmed, with a dark outline and a floor shadow, so they read as foreground.
const PARALLAX_FAR = 0.8; // back wall scroll speed relative to the play area
const FLOOR_TOPS = { sewer: 'sewer_floor_top', bathroom: 'bath_floor_top', mainframe: 'mf_floor_top', rooftop: 'roof_top',
                     cafeteria: 'cafe_floor_top', ai: 'circuit_floor_top', board: 'red_carpet_top' };
const BACKDROP_HAZE = 'rgba(150, 162, 190, 0.28)';
const SILHOUETTES = {};
function silhouette(name, color = '#0b0f1c') {
  const key = name + color;
  if (SILHOUETTES[key]) return SILHOUETTES[key];
  const p = piece(name), c = document.createElement('canvas');
  c.width = p.w; c.height = p.h;
  const g = c.getContext('2d');
  g.drawImage(IMG.tiles, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, p.w, p.h);
  return (SILHOUETTES[key] = c);
}
// A thick dark outline around anything solid so it reads against the hazy backdrop.
function outlinePiece(g, name, x, y) {
  const sil = silhouette(name);
  x = Math.round(x); y = Math.round(y);
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(sil, x + dx, y + dy);
}
function solidPiece(g, name, x, y) {
  const p = piece(name);
  if (y + p.h >= FLOOR - 1) { g.fillStyle = 'rgba(6, 8, 20, 0.4)'; g.fillRect(x - 3, FLOOR - 2, p.w + 6, 4); }
  outlinePiece(g, name, x, y);
  drawPiece(g, name, x, y);
}

// [top edge, slab] colors for the floor in each theme
const FLOOR_COLORS = {
  office: ['#5a6178', '#262b3c'], glitch: ['#5a6178', '#262b3c'], ai: ['#3cffe0', '#121828'],
  board: ['#8a3a44', '#2c161c'], cafeteria: ['#8a7a68', '#2e2824'], rooftop: ['#6a6e7a', '#24262e'],
  sewer: ['#5e7a52', '#1c241c'], bathroom: ['#c8ccd8', '#30343f'], mainframe: ['#3cffe0', '#0e1322'],
};
// Washroom wall, drawn per 16px column so nothing repeats: crown molding, big cream marble panels with
// their own veins, a gold rail, then dark green marble below.
function marbleWall(g, x) {
  const vein = (xx, y, px0, py0, seed) => {
    const amp = 0.6 + hash(seed, 5) * 2.6, per = 3 + hash(seed, 6) * 7;
    const vx = px0 + (y - py0) * (hash(seed, 1) - 0.5) * 2.2 + Math.sin((y + seed * 7) / per) * amp;
    return Math.abs(xx - vx) < 0.6 ? 2 : Math.abs(xx - vx - 1) < 0.6 ? 1 : 0;
  };
  g.fillStyle = '#2a2430'; g.fillRect(x, 0, T, 16);                            // crown molding
  for (let i = 0; i < T; i += 4) { g.fillStyle = '#3e3646'; g.fillRect(x + i, 7, 2, 3); }
  g.fillStyle = '#fff0a0'; g.fillRect(x, 12, T, 1);
  g.fillStyle = '#d8b048'; g.fillRect(x, 13, T, 2);
  g.fillStyle = '#7a5a1c'; g.fillRect(x, 15, T, 1);
  const bands = [[16, 112, 32, ['#f4efe6', '#efe8dc', '#f8f4ec'], '#dcd2c2', '#e8e1d4', '#d8cebe'],
                 [116, FLOOR, 26, ['#1f3a36', '#234440', '#1b332f'], '#3a6458', '#2a4c46', '#11241f']];
  for (const [y0, y1, ph, bases, v1, v2, grout] of bands) {
    for (let xx = x; xx < x + T; xx++) {
      const pc = Math.floor(xx / 32);
      for (let y = y0; y < y1; y++) {
        const pr = Math.floor((y - y0) / ph), py0 = y0 + pr * ph, seed = pc * 31 + pr * 7 + y0;
        let col = bases[Math.floor(hash(pc, pr + y0) * 3)];
        const v = vein(xx, y, pc * 32 + 4 + hash(seed, 2) * 24, py0, seed) * (hash(seed, 8) < 0.75) || vein(xx, y, pc * 32 + 6 + hash(seed, 3) * 20, py0, seed + 50) * (hash(seed, 4) < 0.4);
        if (v === 2) col = v1; else if (v === 1) col = v2;
        if (xx % 32 === 0 || y === py0) col = grout;
        if (y === py0 + 1 && xx % 32 !== 0) col = y0 === 16 ? '#ffffff' : '#2e5650';
        g.fillStyle = col; g.fillRect(xx, y, 1, 1);
      }
    }
  }
  g.fillStyle = '#7a5a1c'; g.fillRect(x, 112, T, 1);                            // gold rail
  g.fillStyle = '#fff0a0'; g.fillRect(x, 113, T, 1);
  g.fillStyle = '#d8b048'; g.fillRect(x, 114, T, 2);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 116, T, 2);                  // rail shadow
}
// Sewer grime on top of the stone: slime runs of different lengths, a wet band near the water line,
// and shadow under the ceiling.
function sewerGrime(g, x, fc) {
  const top = g.createLinearGradient(0, 30, 0, 70);
  top.addColorStop(0, 'rgba(6,10,8,0.45)'); top.addColorStop(1, 'rgba(6,10,8,0)');
  g.fillStyle = top; g.fillRect(x, 30, T, 40);
  const wet = g.createLinearGradient(0, FLOOR - 34, 0, FLOOR);
  wet.addColorStop(0, 'rgba(10,22,14,0)'); wet.addColorStop(1, 'rgba(10,22,14,0.55)');
  g.fillStyle = wet; g.fillRect(x, FLOOR - 34, T, 34);
  for (let i = 0; i < T; i += 2) if (hash(fc * 16 + i, 77) < 0.6) { g.fillStyle = '#5e8a4a'; g.fillRect(x + i, FLOOR - 30, 1, 1); }
  for (let i = 0; i < T; i++) {
    const xx = fc * 16 + i;
    if (hash(xx, 13) > 0.16) continue;
    const len = 6 + Math.floor(hash(xx, 14) * 46), y0 = 32 + Math.floor(hash(xx, 15) * 8);
    g.fillStyle = '#3e5a32'; g.fillRect(x + i, y0, 1, len);
    if (hash(xx, 16) < 0.5) { g.fillStyle = '#4a6a3a'; g.fillRect(x + i + 1, y0, 1, Math.floor(len * 0.6)); }
    g.fillStyle = '#8ac060'; g.fillRect(x + i, y0 + len, 1, 2);
  }
}
// Sky and city seen through the windows: the slowest parallax layer.
const SKY_F = 0.3;
function buildSky(day, seed) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(SKY_F * (LW - W) + W) + 64; c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 20, 0, FLOOR);
  if (day) { grad.addColorStop(0, '#4aa6ec'); grad.addColorStop(1, '#c4e8ff'); }
  else { grad.addColorStop(0, '#0a0f2c'); grad.addColorStop(1, '#2c3060'); }
  g.fillStyle = grad; g.fillRect(0, 0, c.width, H);
  if (day) {
    g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(W * 0.75, 52, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W * 0.75, 52, 4.5, 0, Math.PI * 2); g.fill();
    for (let x = 10; x < c.width; x += 70 + hash(x, seed) * 50) { // puffy clouds
      const cy = 40 + hash(x, seed + 1) * 30;
      g.fillStyle = '#ffffff';
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 7, cy - (k % 2) * 3, 5 + (k % 2) * 2, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#dcefff'; g.fillRect(x - 4, cy + 3, 30, 2);
    }
  } else {
    for (let i = 0; i < 160; i++) { g.fillStyle = i % 5 ? '#8a92c0' : '#ffffff'; g.fillRect(Math.floor(hash(i, seed) * c.width), 20 + Math.floor(hash(i, seed + 3) * 70), 1, 1); }
    g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(W * 0.7, 48, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0a0f2c'; g.beginPath(); g.arc(W * 0.7 + 3, 46, 5, 0, Math.PI * 2); g.fill();
  }
  // two rows of skyline: far and pale, then nearer and darker with lit windows
  const rows = day ? [['#a6c8e4', 88, 0], ['#7a9cc0', 100, 1]] : [['#1e2448', 84, 0], ['#141a36', 98, 1]];
  for (const [col, base, near] of rows) {
    for (let x = -10; x < c.width; ) {
      const w = 14 + Math.floor(hash(x, seed + 7 + near) * 22), top = base - Math.floor(hash(x, seed + 9 + near) * 30);
      g.fillStyle = col; g.fillRect(x, top, w - 2, FLOOR - top);
      if (near) for (let wy = top + 4; wy < FLOOR - 4; wy += 5) for (let wxp = x + 3; wxp < x + w - 4; wxp += 4) {
        if (hash(wxp, wy + seed) < (day ? 0.5 : 0.35)) { g.fillStyle = day ? '#cfe4f6' : '#ffd86a'; g.fillRect(wxp, wy, 2, 2); }
      }
      if (hash(x, seed + 11) < 0.2) { g.fillStyle = col; g.fillRect(x + Math.floor(w / 2) - 1, top - 8, 2, 8); } // antenna
      x += w;
    }
  }
  return c;
}
// Where the elevator is in world space right now: it sits on the slower far layer, so it shifts with the camera.
function syncExit() {
  if (exitZone) exitZone.x = exitZone.u - Math.round(cam * farF) + cam;
}
function themeAt(tx) {
  let th = 'office';
  for (const [from, name] of level.zones) if (tx >= from) th = name;
  return th;
}

function buildLevel(idx) {
  levelIdx = idx;
  level = LEVELS[idx];
  LW = level.width * T;
  solids = [{ x: -16, y: 0, w: 16, h: H }, { x: LW, y: 0, w: 16, h: H }, { x: 0, y: FLOOR, w: LW, h: 64 }];
  animDecor = []; hazards = []; pickups = []; robots = []; memos = []; boss = null; arena = null; exitZone = null;
  bg = document.createElement('canvas');
  bg.width = LW; bg.height = H;
  const g = bg.getContext('2d');
  const put = (name, x, y, flip) => drawPiece(g, name, x, y, flip);
  // Parallax: the back wall and its decorations live on a far layer that scrolls slower than the
  // play area. Far things are placed so they line up with their spot in the level when it is centered.
  farF = level.boss ? 1 : PARALLAX_FAR;
  bgFar = document.createElement('canvas');
  bgFar.width = Math.ceil(farF * (LW - W) + W) + T; bgFar.height = H;
  const gf = bgFar.getContext('2d');
  const fx = x => Math.round(W / 2 + farF * (x - W / 2));
  const fput = (name, x, y, flip) => drawPiece(gf, name, fx(x), y, flip);
  const onFloor = (name, x, flip) => fput(name, x, FLOOR - piece(name).h, flip);
  const solid = (name, x, y) => solidPiece(g, name, x, y);
  const solidFloor = (name, x) => solid(name, x, FLOOR - piece(name).h);
  const L = level;

  for (let fc = 0; fc * T < bgFar.width; fc++) {
    const x = fc * T, c = clamp(Math.floor(((x + T / 2 - W / 2) / farF + W / 2) / T), 0, L.width - 1), th = themeAt(c);
    const put = (name, px, py, flip) => drawPiece(gf, name, px, py, flip); // wall tiles go on the far layer
    const g = gf;
    if (!['rooftop', 'sewer', 'mainframe', 'bathroom'].includes(th)) put(c % 6 === 2 ? 'ceiling_light_l' : c % 6 === 3 ? 'ceiling_light_r' : c % 6 === 5 ? 'ceiling_vent' : 'ceiling', x, 0);
    if (th === 'sewer') {
      put('sewer_wall_top', x, 0); put('sewer_wall_top', x, 16);
      for (let y = 32; y < FLOOR; y += 16) put('sewer_wall', x, y);
      sewerGrime(gf, x, fc);
    } else if (th === 'bathroom') {
      marbleWall(gf, x);
    } else if (th === 'mainframe') {
      put('mf_ceiling', x, 0); put('mf_wall_top', x, 16);
      for (let y = 32; y < FLOOR; y += 16) put(hash(c, y) < 0.12 ? 'mf_wall_glow' : 'mf_wall', x, y);
    } else if (th === 'rooftop') {
      g.fillStyle = skyGradient(g); g.fillRect(x, 0, T, FLOOR);
      if (c % 4 === 0) put('skyline', x, FLOOR - 24 - 52);
      put('railing', x, FLOOR - 24);
    } else if (th === 'cafeteria') {
      for (let y = 16; y < 112; y += 16) put('cafe_wall', x, y);
      put('cafe_band', x, 112); put('cafe_band', x, 128); put('cafe_band', x, 144);
    } else if (th === 'ai') {
      for (let y = 16; y < FLOOR; y += 16) put(hash(c, y) < 0.15 ? 'circuit_wall_glow' : 'circuit_wall', x, y);
    } else if (th === 'board') {
      put('wood_panel_top', x, 16);
      for (let y = 32; y < 112; y += 16) put('wood_panel', x, y);
      put('wood_rail', x, 112); put('wood_wainscot', x, 128); put('wood_panel', x, 152);
    } else {
      put('wall_top', x, 16);
      for (let y = 32; y < 112; y += 16) put(th === 'glitch' && hash(c, y) < 0.12 ? 'wall_crack' : 'wall', x, y);
      put('rail', x, 112); put('wainscot', x, 128); put('baseboard', x, 152);
    }
  }
  // floor (main layer): the carpet strip, then a plain slab with a light top edge so it doesn't fight the backdrop
  for (let c = 0; c < L.width; c++) {
    const x = c * T, th = themeAt(c);
    put(FLOOR_TOPS[th] || 'floor_top', x, FLOOR - 4);
    const [edge, slab] = FLOOR_COLORS[th] || FLOOR_COLORS.office;
    g.fillStyle = slab; g.fillRect(x, FLOOR, T, H - FLOOR);
    g.fillStyle = edge; g.fillRect(x, FLOOR, T, 1);
  }
  g.fillStyle = BACKDROP_HAZE; g.fillRect(0, FLOOR - 4, LW, 4);
  // light cones under the fluorescent panels
  for (let c = 2; c < L.width; c += 6) {
    const th = themeAt(c);
    if (['rooftop', 'sewer', 'mainframe'].includes(th)) continue;
    gf.fillStyle = th === 'ai' ? 'rgba(60,255,224,0.06)' : th === 'board' ? 'rgba(255,210,140,0.07)' : 'rgba(255,248,220,0.08)';
    const cx = fx(c * T);
    gf.beginPath();
    gf.moveTo(cx + 4, 12); gf.lineTo(cx + 28, 12); gf.lineTo(cx + 56, FLOOR); gf.lineTo(cx - 24, FLOOR);
    gf.fill();
  }
  for (const [tx, n, y] of L.windows || []) {
    fput(n, tx * T, y);
    if (!n.startsWith('window') && n !== 'panorama') continue;
    // clear the painted glass so the sky layer shows through, then put the frame bars / blinds back
    const wx = fx(tx * T), p = piece(n), src = (sx, sy, w, h) => gf.drawImage(IMG.tiles, p.x + sx, p.y + sy, w, h, wx + sx, y + sy, w, h);
    if (n === 'panorama') { // floor-to-ceiling glass: clear it, keep the centre mullion
      gf.clearRect(wx + 3, y + 3, 58, 82); src(31, 3, 2, 82);
      gf.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 20; i++) { gf.fillRect(wx + 6 + i, y + 40 - i, 1, 1); gf.fillRect(wx + 36 + i, y + 78 - i, 1, 1); }
      continue;
    }
    gf.clearRect(wx + 3, y + 3, 42, 50);
    if (n.includes('blinds')) { // blinds pulled half way up
      for (let sy = 3; sy < 26; sy += 3) src(3, sy, 42, 2);
      src(41, 3, 1, 40); src(40, 43, 3, 3);
    } else { src(23, 3, 2, 50); src(3, 27, 42, 2); }
    gf.fillStyle = 'rgba(255,255,255,0.18)'; // a glint on the glass
    for (let i = 0; i < 12; i++) gf.fillRect(wx + 8 + i, y + 22 - i, 1, 1);
  }
  bgSky = !(L.windows || []).some(([, n]) => n.startsWith('window') || n === 'panorama') ? null
        : buildSky((L.windows || []).some(([, n]) => n.includes('_day')), idx);
  for (const [n, tx, y] of L.wallDecor || []) fput(n, tx * T, y);
  for (const [tx, y] of L.screens || []) animDecor.push({ a: 'board_screen_a', b: 'board_screen_b', x: fx(tx * T), y, period: 500, dim: true });
  for (const tx of L.pillars || []) {
    fput('pillar_top', tx * T, 16);
    for (let y = 32; y < 152; y += 16) fput('pillar', tx * T, y);
    fput('pillar_base', tx * T, 152);
  }
  (L.racks || []).forEach((tx, i) => animDecor.push({ a: 'mf_rack_a', b: 'mf_rack_b', x: fx(tx * T), y: FLOOR - piece('mf_rack_a').h, period: 200 + (i % 4) * 70, dim: true }));
  (L.servers || []).forEach((tx, i) => animDecor.push({ a: 'server_a', b: 'server_b', x: fx(tx * T), y: FLOOR - piece('server_a').h, period: 260 + (i % 3) * 90, dim: true }));
  for (const [tx, n] of L.cubicles || []) {
    for (let i = 0; i < n; i++) onFloor(i === 0 ? 'cubicle_l' : i === n - 1 ? 'cubicle_r' : 'cubicle_m', (tx + i) * T);
  }
  for (const [n, tx] of L.props || []) {
    if (n === 'sewer_ladder') { // a steel ladder from the floor up to a manhole in the ceiling
      for (let y = FLOOR - 56; y > 8; y -= 56) fput(n, tx * T, y);
      fput(n, tx * T, 8);
      gf.fillStyle = '#0a0f0e'; gf.fillRect(fx(tx * T) - 4, 2, 24, 6);
      gf.fillStyle = '#6a7a80'; gf.fillRect(fx(tx * T) - 5, 8, 26, 2);
      continue;
    }
    onFloor(n, tx * T, n === 'exec_chair' && tx > (L.boss ? L.boss.tx : 1e9) - 4);
  }
  // everything above is backdrop: a light haze pushes it back so the solid foreground stands out
  gf.fillStyle = BACKDROP_HAZE;
  gf.fillRect(0, 0, bgFar.width, FLOOR); // all the way down so doors and props are shaded evenly to their bottoms
  for (const [tx, mon] of L.desks || []) {
    solidFloor('desk', tx * T); put(mon, tx * T + 10, FLOOR - 28 - piece(mon).h);
    g.fillStyle = 'rgba(6, 8, 20, 0.55)'; g.fillRect(tx * T + 50, FLOOR - 1, 22, 2); // wheels' shadow on the carpet
    put('chair', tx * T + 50, FLOOR - piece('chair').h + 1); // wheels sit on the floor line like Thom's shoes
    solids.push({ x: tx * T, y: FLOOR - 28, w: 48, h: 4, oneWay: true });
  }
  for (const tx of L.tables || []) {
    solidFloor('conference_table', tx * T);
    solids.push({ x: tx * T, y: FLOOR - 30, w: 112, h: 4, oneWay: true });
  }
  for (const tx of L.filing || []) { solidFloor('filing_cabinet', tx * T); solids.push({ x: tx * T, y: FLOOR - 44, w: 20, h: 44 }); }
  for (const tx of L.copiers || []) { solidFloor('copier', tx * T); solids.push({ x: tx * T + 1, y: FLOOR - 32, w: 42, h: 32 }); }
  // generic props: solid blocks you can stand on, or furniture with a jump-through top
  for (const [n, tx] of L.solidProps || []) {
    const p = piece(n); solidFloor(n, tx * T);
    solids.push({ x: tx * T + 2, y: FLOOR - p.h + 4, w: p.w - 4, h: p.h - 4 });
  }
  for (const [n, tx] of L.ledgeProps || []) {
    const p = piece(n); solidFloor(n, tx * T);
    solids.push({ x: tx * T, y: FLOOR - p.h, w: p.w, h: 4, oneWay: true });
  }
  for (const [tx, n] of L.crates || []) {
    for (let i = 1; i <= n; i++) solid('metal_crate', tx * T, FLOOR - i * 32);
    solids.push({ x: tx * T, y: FLOOR - n * 32, w: 32, h: n * 32 });
  }
  for (const [tx, n] of L.hazardBlocks || []) {
    for (let i = 1; i <= n; i++) solid('hazard_block', tx * T, FLOOR - i * T);
    solids.push({ x: tx * T, y: FLOOR - n * T, w: T, h: n * T });
  }
  for (const [tx, n, y] of L.ducts || []) {
    const part = i => i === 0 ? 'duct_l' : i === n - 1 ? 'duct_r' : 'duct_m';
    for (let i = 0; i < n; i++) outlinePiece(g, part(i), (tx + i) * T, y); // outline first so tiles join seamlessly
    for (let i = 0; i < n; i++) put(part(i), (tx + i) * T, y);
    solids.push({ x: tx * T, y, w: n * T, h: 4, oneWay: true });
  }
  // a bright lip along every surface you can stand on
  for (const sd of solids) {
    if (sd.y <= 0 || sd.h >= 64) continue; // level walls and the floor itself
    g.fillStyle = sd.oneWay ? 'rgba(255, 236, 160, 0.9)' : 'rgba(255, 248, 220, 0.8)';
    g.fillRect(sd.x, sd.y, sd.w, 1);
  }
  if (L.exit) {
    // the elevator is part of the back wall (far layer, drawn after the haze so it stays easy to spot);
    // exitZone.x follows it on screen, see syncExit()
    exitZone = { x: L.exit.tx * T, y: FLOOR - 92, w: 52, h: 92, u: fx(L.exit.tx * T) };
    fput('elevator', L.exit.tx * T, exitZone.y);
  }
  // sewage pits: you have to jump them
  for (const [tx, n] of L.sludge || []) {
    for (let i = 0; i < n; i++) animDecor.push({ a: 'sludge_a', b: 'sludge_b', x: (tx + i) * T, y: FLOOR - 4, period: 300 });
    hazards.push({ x: tx * T + 3, y: FLOOR - 6, w: n * T - 6, h: 6, kind: 'poison' });
  }
  for (const tx of L.sparks || []) {
    animDecor.push({ a: 'spark_a', b: 'spark_b', x: tx * T - 4, y: FLOOR - 16, period: 90 });
    hazards.push({ x: tx * T + 2, y: FLOOR - 12, w: 14, h: 12 });
  }
  for (const [tx, y] of L.coffee || []) pickups.push({ kind: ['sewer', 'bathroom'].includes(themeAt(tx)) ? 'wipes' : 'coffee', x: tx * T, y, phase: Math.random() * 6 });
  if (L.keycard) pickups.push({ kind: 'keycard', x: L.keycard[0] * T, y: L.keycard[1], phase: 0 });
  for (const [tx, kind] of L.enemies || []) robots.push(new Robot(tx * T + 8, kind));
  if (L.boss) arena = { x0: L.boss.arena[0] * T, x1: L.boss.arena[1] * T, locked: false, bossTx: L.boss.tx, type: L.boss.type };
  drips = []; rainSeed = idx;
  placeBreakables(L); placeCheckpoint(L);
}

// ------------------------------------------------------------ physics helpers
// Entities: x = center, y = feet. Box is w x h above the feet.
function bodyBox(e) { return { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h }; }
// Movement is swept in small steps (never more than STEP_PX per step), so fast falls and
// dashes can't tunnel through thin platforms or narrow walls, and each axis resolves separately.
const STEP_PX = 4;
function moveX(e, dx) {
  const n = Math.max(1, Math.ceil(Math.abs(dx) / STEP_PX)), step = dx / n;
  for (let i = 0; i < n; i++) {
    e.x += step;
    let hit = false;
    for (const s of solids) {
      if (s.oneWay || !overlap(bodyBox(e), s)) continue;
      if (step > 0) e.x = s.x - e.w / 2; else e.x = s.x + s.w + e.w / 2;
      hit = true;
    }
    if (hit) { e.vx = 0; return true; }
  }
  return false;
}
function moveY(e, dy, dropping) {
  const n = Math.max(1, Math.ceil(Math.abs(dy) / STEP_PX)), step = dy / n;
  e.onGround = false;
  for (let i = 0; i < n; i++) {
    const prevFeet = e.y;
    e.y += step;
    let stop = false;
    for (const s of solids) {
      if (!overlap(bodyBox(e), s)) continue;
      if (s.oneWay) {
        if (step > 0 && prevFeet <= s.y + 0.5 && !dropping) { e.y = s.y; e.vy = 0; e.onGround = true; stop = true; }
      } else if (step > 0) { e.y = s.y; e.vy = 0; e.onGround = true; stop = true; }
      else {
        // corner correction: when a jump clips a ceiling edge by a few pixels, slide around it
        const b = bodyBox(e), fromLeft = b.x + b.w - s.x, fromRight = s.x + s.w - b.x;
        if (e.cornerSlide && fromLeft <= 5) { e.x -= fromLeft; continue; }
        if (e.cornerSlide && fromRight <= 5) { e.x += fromRight; continue; }
        e.y = s.y + s.h + e.h; e.vy = 0; stop = true;
      }
    }
    if (stop) break;
  }
}
// Solid bodies: push Thom out of any robot he walks or falls into, so he never stands inside one.
function separateFromRobots() {
  for (const r of robots) {
    if (r.dead || ['down', 'grabbed', 'thrown'].includes(r.state)) continue;
    const rb = r.box(), pb = bodyBox(P);
    if (!overlap(rb, pb)) continue;
    const push = P.x < r.x ? rb.x - (pb.x + pb.w) : rb.x + rb.w - pb.x;
    if (Math.abs(push) <= 16) moveX(P, push);
  }
}
// ------------------------------------------------------------ grabs, throws and the dodge roll
// Walk into a reeling robot to grab it. Punch = knee (3 knees and it gets thrown), Kick or Jump = throw.
// A thrown robot tumbles through the air knocking down every robot it hits.
const GRAB_TIME = 1.6;
function tryGrab() {
  if (P.attack || P.grab || P.roll || !P.onGround || P.state !== 'normal') return;
  const dir = (IN.right() ? 1 : 0) - (IN.left() ? 1 : 0);
  if (!dir) return;
  for (const r of robots) {
    const reeling = r.state === 'hurt' || (clock - (r.lastHit || -9) < 0.9 && !['down', 'getup', 'thrown', 'grabbed'].includes(r.state));
    if (r.dead || !reeling || Math.sign(r.x - P.x) !== dir) continue;
    if (Math.abs(r.x - P.x) > P.w / 2 + r.w / 2 + 6 || Math.abs(r.y - P.y) > 10) continue;
    P.grab = { r, t: 0, knees: 0, kneeT: 0 }; P.face = dir; P.vx = 0; P.attack = null;
    r.state = 'grabbed'; r.t = 0;
    beep(220, 0.08, 'square', 0.05); beep(330, 0.06, 'square', 0.04, 0, 0.05);
    return;
  }
}
function updateGrab(dt) {
  const gr = P.grab, r = gr.r;
  gr.t += dt; gr.kneeT = Math.max(0, gr.kneeT - dt);
  P.vx = 0; P.vy = Math.min(P.vy + GRAV * dt, MAXFALL); moveY(P, P.vy * dt);
  P.anim = 'idle';
  if (r.dead || r.state !== 'grabbed') { P.grab = null; return; }
  if (IN.punch() && gr.kneeT <= 0) { // knee to the chassis
    gr.kneeT = 0.22; gr.knees++;
    r.hurt(P.face, 1, 0); addCombo(false); P.rage = Math.min(RAGE_MAX, P.rage + 3);
    hitstop = Math.max(hitstop, 0.06);
    spawnSparks(r.x - P.face * 4, r.y - 26, 10, ['#ffd23c', '#fffaf2']);
    if (r.dead) { P.grab = null; return; }
  }
  if (IN.kick() || IN.jump() || gr.knees >= 3) { throwRobot(r); return; }
  if (gr.t > GRAB_TIME) { P.grab = null; r.state = 'hurt'; r.t = 0; r.vx = P.face * 140; } // it wriggles free
}
function throwRobot(r) {
  P.grab = null; P.throwT = 0.3;
  r.state = 'thrown'; r.t = 0; r.ty = -18; r.vy = -230; r.vx = P.face * 300; r.hitSet = new Set();
  r.face = -P.face;
  beep(260, 0.18, 'sawtooth', 0.05, 500); SFX.swing();
  floatText('THROW!', P.x, P.y - 64, '#ffd23c');
}
function startRoll(dir) {
  P.roll = { t: 0, dir }; P.face = dir; P.attack = null; P.queued = null; P.crouch = false;
  beep(500, 0.12, 'triangle', 0.035, -300); // swish
}
function updateRoll(dt) {
  const rl = P.roll;
  rl.t += dt;
  P.inv = Math.max(P.inv, 0.08); // can't be hurt mid-roll
  P.vx = rl.dir * 230;
  P.vy = Math.min(P.vy + GRAV * dt, MAXFALL);
  moveX(P, P.vx * dt); moveY(P, P.vy * dt);
  if (Math.random() < 0.5) spawnSparks(P.x - rl.dir * 8, P.y - 2, 1, ['#a9b2cc'], true);
  if (rl.t > 0.36) { P.roll = null; P.vx = rl.dir * 60; }
}
function touchingWall(e, dir) {
  const b = bodyBox(e);
  b.x += dir;
  return solids.some(s => !s.oneWay && s.y > 0 && s.h < 64 && overlap(b, s));
}

// ------------------------------------------------------------ player
const RUN = 105, ACCEL = 1100, FRICTION = 1400, AIR_ACCEL = 800, GRAV = 1300, JUMP_V = 470, MAXFALL = 520;
const ATTACKS = {
  punch: { anim: 'punch', dur: 320, active: [60, 240], dmg: 1, box: p => ({ dx: 8, y: p.y - (p.crouch ? 26 : 38), w: 24, h: 12 }) },
  kick: { anim: 'kick', dur: 380, active: [80, 300], dmg: 1.5, box: p => ({ dx: 6, y: p.y - 30, w: 28, h: 16 }) },
  // flying side kick: kick in mid-air; lasts until he lands
  jumpkick: { anim: 'jumpkick', dur: 650, active: [60, 650], dmg: 3, knock: 320, air: true, box: p => ({ dx: 6, y: p.y - 36, w: 30, h: 18 }) },
  // punch in mid-air
  jumppunch: { anim: 'jumppunch', dur: 500, active: [60, 500], dmg: 2.5, knock: 280, air: true, box: p => ({ dx: 8, y: p.y - 40, w: 24, h: 14 }) },
  // low punch: punch while crouching, hits short robots
  crouchpunch: { anim: 'crouchpunch', dur: 270, active: [50, 190], dmg: 1, low: true, box: p => ({ dx: 8, y: p.y - 26, w: 26, h: 14 }) },
  // low sweep kick from the crouch
  crouchkick: { anim: 'crouchkick', dur: 300, active: [60, 220], dmg: 1.5, low: true, box: p => ({ dx: 6, y: p.y - 20, w: 32, h: 14 }) },
  // chain hits (Double Dragon style): 2nd press = rear-hand cross / rear-leg kick, 3rd = finisher
  punch2: { anim: 'punch2', dur: 320, active: [60, 240], dmg: 1, box: p => ({ dx: 8, y: p.y - 38, w: 24, h: 12 }) },
  kick2: { anim: 'kick2', dur: 380, active: [80, 300], dmg: 1.5, box: p => ({ dx: 6, y: p.y - 30, w: 28, h: 16 }) },
  // combo finishers: the 3rd punch / 3rd kick of a fast chain
  uppercut: { anim: 'uppercut', dur: 380, active: [70, 240], dmg: 2.5, knock: 240, finisher: true, box: p => ({ dx: 2, y: p.y - 60, w: 22, h: 38 }) },
  crescent: { anim: 'crescent', dur: 470, active: [80, 320], dmg: 2.5, knock: 300, finisher: true, box: p => ({ dx: -4, y: p.y - 56, w: 40, h: 40 }) },
  // rage move (half a rage bar): spinning high kick, the hardest single hit
  roundhouse: { anim: 'roundhouse', dur: 400, active: [80, 300], dmg: 4, knock: 380, box: p => ({ dx: 2, y: p.y - 46, w: 38, h: 26 }) },
};
let P;
function resetPlayer() {
  const keep = P ? { score: P.score, rage: P.rage || 0 } : { score: 0, rage: PARAMS.has('rage') ? (PARAMS.get('rage') === 'half' ? RAGE_MAX / 2 : RAGE_MAX) : 0 }; // ?rage=1 full bar, ?rage=half half bar (testing)
  P = { x: level.start * T + 8, y: FLOOR, vx: 0, vy: 0, w: 14, h: 46, face: 1, onGround: true, hp: 5, maxHp: 5,
        state: 'normal', anim: 'idle', at: 0, t: 0, inv: 0, coyote: 0, buffer: 0, crouch: false,
        wallLock: 0, dropT: 0, attack: null, keycard: false, score: keep.score, deniedT: 0,
        deathKind: 'ko', cornerSlide: true, combo: 0, comboT: 0, comboBest: 0,
        tapLog: [], queued: null, atkSpeed: 1, turnT: 0, lastAttack: null, rage: keep.rage, windmill: null };
}
function setAnim(e, name) { if (e.anim !== name) { e.anim = name; e.at = 0; } }

// Combos: hits landed within COMBO_WINDOW of each other chain together; from the second hit on,
// each hit pays a growing bonus. Getting hurt or waiting too long breaks the chain.
const COMBO_WINDOW = 1.4;
function addCombo(heavy) {
  P.combo = P.comboT > 0 ? P.combo + 1 : 1;
  P.comboT = COMBO_WINDOW;
  P.comboBest = Math.max(P.comboBest || 0, P.combo);
  if (P.combo >= 2) {
    const bonus = 25 * (P.combo - 1) * (heavy ? 2 : 1);
    P.score += bonus;
    floatText(P.combo + ' HIT COMBO +' + bonus, P.x, P.y - 66, P.combo >= 5 ? '#ff6f8e' : '#ffd23c');
    if (P.combo % 5 === 0) SFX.pickup();
  }
}

// kind: 'shock' (zaps, lasers, live wires), 'poison' (sewer sludge) or 'ko' (everything else) picks the death animation.
function playerHurt(dir, dmg = 1, kind = 'ko') {
  if (P.inv > 0 || P.state === 'dead' || GOD) return;
  P.hp -= dmg;
  P.inv = 1.2;
  P.combo = 0; P.comboT = 0;
  P.attack = null;
  P.vx = dir * 160; P.vy = -220;
  shake = 5;
  if (P.hp <= 0) {
    P.state = 'dead'; P.t = 0; P.deathKind = kind;
    if (kind === 'shock') { P.vx = 0; P.vy = 0; SFX.shock(); setAnim(P, 'shock'); }
    else if (kind === 'poison') { P.vx = 0; P.vy = 0; setAnim(P, 'poison'); beep(180, 0.5, 'sawtooth', 0.05, -120); beep(90, 0.8, 'triangle', 0.06, -40, 0.3); }
    else setAnim(P, 'ko');
    SFX.fired(); MUSIC.stop();
  } else {
    P.state = 'hurt'; P.t = 0; setAnim(P, 'hurt'); SFX.hurt();
    const was = P.rage; P.rage = Math.min(RAGE_MAX, P.rage + 34);
    if (was < RAGE_MAX && P.rage >= RAGE_MAX) floatText('RAGE FULL!', P.x, P.y - 64, '#ff9a3c');
  }
}

// ------------------------------------------------------------ rage + the WINDMILL ultimate
// Losing job security fills the rage bar (landing hits adds a little). When it's full, V / L / Shift
// (shoulder button, RAGE on phones) unleashes the windmill: Thom spins with his arms out for two
// seconds, can't be hurt, and smashes everything around him. You can steer while spinning.
const RAGE_MAX = 100, WINDMILL_TIME = 2;
function startRoundhouse() {
  P.rage -= RAGE_MAX / 2; P.crouch = false; P.h = 46;
  startAttack('roundhouse');
  SFX.swing(); setTimeout(() => SFX.swing(), 90);
  floatText('ROUNDHOUSE!', P.x, P.y - 66, '#ff9a3c');
}
function startWindmill() {
  P.windmill = { t: 0, hit: new Map() };
  P.rage = 0; P.attack = null; P.queued = null; P.crouch = false; P.h = 46;
  SFX.charge(); SFX.boom(); shake = 6; flashT = Math.max(flashT, 0.35);
  floatText('WINDMILL OF DOOM!', P.x, P.y - 66, '#ff9a3c');
}
function updateWindmill(dt) {
  const w = P.windmill;
  w.t += dt;
  P.inv = Math.max(P.inv, 0.2);
  const dir = (IN.right() ? 1 : 0) - (IN.left() ? 1 : 0);
  P.vx = dir * 95;
  P.vy = Math.min(P.vy + GRAV * dt, MAXFALL);
  moveX(P, P.vx * dt);
  moveY(P, P.vy * dt);
  P.face = Math.floor(w.t / 0.07) % 2 ? 1 : -1; // spinning
  P.anim = 'punch';
  shake = Math.max(shake, 1.5);
  if (Math.floor(w.t / 0.14) !== Math.floor((w.t - dt) / 0.14)) SFX.swing();
  if (Math.random() < 0.8) spawnSparks(P.x + rand(-30, 30), P.y - rand(16, 46), 2, ['#ff9a3c', '#ffd23c', '#ff3c5a']);
  const hb = { x: P.x - 36, y: P.y - 52, w: 72, h: 52 };
  for (const r of attackTargets()) {
    if (!overlap(hb, r.box()) || (w.hit.get(r) || 0) > w.t) continue;
    const isBoss = r === boss;
    w.hit.set(r, w.t + (isBoss ? 0.4 : 0.18));
    r.hurt(Math.sign(r.x - P.x) || 1, isBoss ? 1 : 3, 280);
    addCombo(true);
    spawnSparks(r.x, r.y - 30, 14, ['#ffd23c', '#fffaf2', '#ff9a3c']);
  }
  for (const m of memos) if (!m.dead && overlap(hb, m.box())) { m.dead = true; P.score += 25; spawnSparks(m.x, m.y, 8, ['#fffaf2', '#aab0c0']); }
  if (w.t >= WINDMILL_TIME) { P.windmill = null; P.inv = 0.5; P.anim = 'idle'; }
}
function drawWindmill() {
  const w = P.windmill, cx = Math.round(P.x - cam), cy = Math.round(P.y - 30);
  ctx.save();
  for (let k = 0; k < 3; k++) { // spinning streaks around him
    const a = w.t * 22 + k * (Math.PI * 2 / 3);
    ctx.strokeStyle = k === 0 ? 'rgba(255,210,60,0.85)' : 'rgba(255,154,60,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 30, a, a + 1.1); ctx.stroke();
  }
  ctx.restore();
  // spin cycle: side, front, other side, back (the side frame is mirrored for the far half of the turn)
  const an = A.hero.anims.windmill, step = Math.floor(w.t / 0.06) % 4;
  const f = [an[0], an[1], an[0], an[2]][step], face = step === 2 ? -1 : 1;
  const prev = [an[0], an[1], an[0], an[2]][(step + 3) % 4];
  ctx.save(); ctx.globalAlpha = 0.3; drawSprite('hero', prev, P.x - cam, P.y, step === 3 ? -1 : 1); ctx.restore(); // motion blur
  drawSprite('hero', f, P.x - cam, P.y, face);
}

// Chains: punch -> rear cross -> rising finisher, kick -> rear-leg kick -> arcing finisher.
const CHAIN_GAP = 0.75; // seconds allowed between the starts of chained attacks
function startAttack(type) {
  if (type === 'punch' || type === 'kick') {
    P.chainN = P.chainType === type && clock - (P.chainT || -9) < CHAIN_GAP ? (P.chainN || 0) + 1 : 1;
    P.chainType = type; P.chainT = clock;
    if (P.chainN === 2) { type = type === 'punch' ? 'punch2' : 'kick2'; beep(300, 0.1, 'sawtooth', 0.03, 400); } // whoosh
    else if (P.chainN >= 3) {
      P.chainN = 0;
      type = type === 'punch' ? 'uppercut' : 'crescent';
      beep(220, 0.18, 'sawtooth', 0.04, 600); // whoosh
    }
  } else P.chainN = 0;
  P.attack = { type, t: 0, hits: new Set() };
  P.anim = ATTACKS[type].anim; P.at = 0;
  P.queued = null;
  P.lastAttack = type; // the clone sub-boss copies your moves
  SFX.swing();
}

function attackTargets() {
  const list = robots.filter(r => !r.dead && r.state !== 'thrown' && r.state !== 'grabbed'); // flying / held robots are handled by the throw
  if (boss && !boss.dead && boss.state !== 'intro') list.push(boss);
  return list;
}

function updatePlayer(dt) {
  P.inv = Math.max(0, P.inv - dt);
  P.throwT = Math.max(0, (P.throwT || 0) - dt);
  P.comboT = Math.max(0, P.comboT - dt);
  P.turnT = Math.max(0, P.turnT - dt);
  // the walk cycle plays faster the faster he moves, so his feet don't slide
  P.at += dt * 1000 * (P.anim === 'walk' ? Math.max(0.5, Math.abs(P.vx) / RUN) * 1.6 : P.attack ? P.atkSpeed : 1);
  if (P.state === 'dead') {
    P.t += dt;
    P.vx *= 0.92;
    P.vy = Math.min(P.vy + GRAV * dt, MAXFALL);
    moveX(P, P.vx * dt); moveY(P, P.vy * dt);
    if (P.deathKind === 'shock' && P.t < 1.0) { // crackling the whole time he's being fried
      if (Math.random() < 0.7) spawnSparks(P.x + rand(-16, 16), P.y - rand(8, 54), 2, ['#5ac8ff', '#ffffff', '#ffd23c']);
      if (Math.floor(P.t * 12) !== Math.floor((P.t - dt) * 12)) { beep(rand(60, 140), 0.06, 'sawtooth', 0.04); shake = Math.max(shake, 2); }
    }
    if (P.deathKind === 'poison' && Math.random() < 0.25) spawnSparks(P.x + rand(-12, 12), P.y - rand(4, 40), 1, ['#8ac060', '#c8f090']);
    if (P.t > (P.deathKind === 'shock' ? 2.8 : P.deathKind === 'poison' ? 2.6 : 1.8)) {
      if (arena && arena.locked && boss instanceof Boss && !boss.dead) startEnding(false);
      else { mode = 'over'; modeT = 0; }
    }
    return;
  }
  if (P.state === 'hurt') { P.t += dt; if (P.t > 0.35) P.state = 'normal'; }
  if (!P.windmill && P.state === 'normal' && IN.rage()) {
    if (P.rage >= RAGE_MAX) startWindmill();                     // full bar: windmill
    else if (P.rage >= RAGE_MAX / 2 && !P.attack) startRoundhouse(); // half bar: roundhouse kick
  }
  if (P.windmill) { updateWindmill(dt); return; }
  // dodge roll: double-tap left or right on the ground
  if (P.state === 'normal' && !P.attack && !P.grab && !P.roll && P.onGround) {
    for (const [d, codes] of [[-1, ['ArrowLeft', 'KeyA']], [1, ['ArrowRight', 'KeyD']]]) {
      if (!tapped(...codes)) continue;
      if (P.lastTap && P.lastTap.d === d && clock - P.lastTap.t < 0.25) { startRoll(d); P.lastTap = null; }
      else P.lastTap = { d, t: clock };
    }
  }
  if (P.roll) { updateRoll(dt); return; }
  if (P.grab) { updateGrab(dt); return; }

  const dir = (IN.right() ? 1 : 0) - (IN.left() ? 1 : 0);
  const canAct = P.state === 'normal';
  P.crouch = canAct && P.onGround && ((IN.down() && !P.attack) || (P.attack && ATTACKS[P.attack.type].low));
  P.h = P.crouch ? 30 : 46;

  if (IN.jump()) P.buffer = 0.12;
  P.buffer = Math.max(0, P.buffer - dt);
  P.coyote = P.onGround ? 0.09 : Math.max(0, P.coyote - dt);
  P.wallLock = Math.max(0, P.wallLock - dt);

  // Rapid tapping: every press is logged; the more presses in the last second, the faster attacks
  // play (up to almost double speed). A press during an attack is queued and starts as soon as the
  // current hit has connected, so mashing chains punches and kicks together.
  if (canAct) {
    let type = null;
    // the same two buttons give standing, crouching (hold down) and mid-air versions
    if (IN.punch()) type = !P.onGround ? 'jumppunch' : IN.down() ? 'crouchpunch' : 'punch';
    else if (IN.kick()) type = !P.onGround ? 'jumpkick' : IN.down() ? 'crouchkick' : 'kick';
    if (type) {
      P.tapLog.push(clock);
      if (!P.attack) startAttack(type); else P.queued = type;
    }
  }
  P.tapLog = P.tapLog.filter(t => clock - t < 1);
  P.atkSpeed = 1 + clamp((P.tapLog.length - 2) * 0.18, 0, 0.9);
  if (P.attack) {
    const atk = ATTACKS[P.attack.type];
    P.attack.t += dt * 1000 * P.atkSpeed;
    if (P.attack.t >= atk.active[0] && P.attack.t <= atk.active[1]) {
      const b = atk.box(P);
      const hb = { x: P.face > 0 ? P.x + b.dx : P.x - b.dx - b.w, y: b.y, w: b.w, h: b.h };
      for (const r of attackTargets()) {
        if (!P.attack.hits.has(r) && overlap(hb, r.box())) {
          P.attack.hits.add(r);
          r.hurt(P.face, atk.dmg, atk.knock);
          addCombo(atk.air);
          P.rage = Math.min(RAGE_MAX, P.rage + 3);
          const hx = P.face > 0 ? hb.x + hb.w : hb.x, hy = hb.y + hb.h / 2;
          spawnSparks(hx, hy, 4 + Math.round(atk.dmg * 5), ['#ffd23c', '#fffaf2']); // bigger hits, bigger bursts
          if (atk.dmg >= 2) starBurst(hx, hy, atk.dmg);
          hitstop = Math.max(hitstop, 0.03 + atk.dmg * 0.018);
          if (atk.finisher) { // finishers land with weight: freeze frame, shake, a big burst
            hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 5);
            spawnSparks(r.x, r.y - 34, 22, ['#ffd23c', '#fffaf2', '#5ac8ff']);
            SFX.boom();
          }
        }
      }
      for (const b of breakables) {
        if (!b.broken && overlap(hb, breakBox(b))) smashBreakable(b);
      }
      for (const m of memos) {
        if (!m.dead && overlap(hb, m.box())) {
          m.dead = true; P.score += 25; SFX.hit();
          spawnSparks(m.x, m.y, 8, ['#fffaf2', '#aab0c0']); floatText('SHREDDED!', m.x, m.y - 10, '#fffaf2');
        }
      }
    }
    const cancelAt = atk.active[0] + (atk.active[1] - atk.active[0]) * 0.5;
    if (P.queued && P.attack.t >= cancelAt) startAttack(P.queued);
    else if (P.attack.t >= atk.dur) P.attack = null;
  }

  const grounded = P.onGround;
  const lockMove = (P.attack && grounded && !ATTACKS[P.attack.type].air) || P.crouch || P.state === 'hurt' || P.wallLock > 0;
  if (!lockMove && dir) {
    P.vx += dir * (grounded ? ACCEL : AIR_ACCEL) * dt;
    P.vx = clamp(P.vx, -RUN, RUN);
    if (!P.attack) {
      if (P.face !== dir && grounded) P.turnT = 0.09; // in-between frame while turning around
      P.face = dir;
    }
  } else if (grounded) {
    const f = FRICTION * dt;
    P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f;
  }

  const wallDir = !grounded && dir && touchingWall(P, dir) ? dir : 0;
  if (P.buffer > 0 && canAct) {
    if (grounded && IN.down()) {
      const under = solids.find(s => s.oneWay && Math.abs(s.y - P.y) < 1 && P.x > s.x && P.x < s.x + s.w);
      if (under) { P.dropT = 0.2; P.buffer = 0; }
    }
    if (P.buffer > 0 && (grounded || P.coyote > 0)) {
      P.vy = -JUMP_V; P.buffer = 0; P.coyote = 0; SFX.jump();
    } else if (P.buffer > 0 && wallDir) {
      P.vy = -430; P.vx = -wallDir * 180; P.face = -wallDir; P.wallLock = 0.16; P.buffer = 0; SFX.jump();
      spawnSparks(P.x + wallDir * 7, P.y - 20, 5, ['#c2c3c7']);
    }
  }
  P.dropT = Math.max(0, P.dropT - dt);

  let g = GRAV;
  if (P.vy < 0 && !IN.jumpHeld()) g *= 2.4;
  P.vy = Math.min(P.vy + g * dt, wallDir && P.vy > 0 ? 80 : MAXFALL);

  moveX(P, P.vx * dt);
  if (!P.roll) separateFromRobots();
  tryGrab();
  const wasAir = !P.onGround;
  moveY(P, P.vy * dt, P.dropT > 0);
  if (wasAir && P.onGround) {
    spawnSparks(P.x, P.y, 5, ['#a9b2cc'], true);
    if (P.attack && ATTACKS[P.attack.type].air) P.attack = null;
  }

  for (const hz of hazards) if (overlap(bodyBox(P), hz)) { playerHurt(-P.face, 1, hz.kind || 'shock'); if (hz.kind && P.state !== 'dead') P.vy = -380; }
  for (const pk of pickups) {
    if (pk.taken || !overlap(bodyBox(P), { x: pk.x + 2, y: pk.y + 2, w: 12, h: 12 })) continue;
    pk.taken = true;
    SFX.pickup();
    if (pk.kind === 'coffee') { P.hp = Math.min(P.maxHp, P.hp + 2); floatText('COFFEE BREAK!', pk.x + 8, pk.y, '#ffd23c'); }
    else if (pk.kind === 'wipes') { P.hp = Math.min(P.maxHp, P.hp + 2); floatText('SANITIZED!', pk.x + 8, pk.y, '#8ad8f0'); }
    else { P.keycard = true; P.score += 500; floatText('KEYCARD!', pk.x + 8, pk.y, '#7fd4ff'); }
  }
  syncExit();
  if (exitZone && overlap(bodyBox(P), exitZone) && IN.up()) {
    if (P.keycard || !level.keycard) { mode = 'clear'; modeT = 0; SFX.levelClear(); P.score += P.hp * 200; MUSIC.stop(); }
    else if (!P.deniedT) { floatText('NEED KEYCARD', exitZone.x + 26, exitZone.y - 4, '#ff3c5a'); SFX.denied(); P.deniedT = 1; }
  }
  P.deniedT = Math.max(0, P.deniedT - dt);

  if (P.state === 'dead') return; // killed this frame: keep the death animation playerHurt chose
  if (P.state === 'hurt') setAnim(P, 'hurt');
  else if (P.attack) setAnim(P, ATTACKS[P.attack.type].anim);
  else if (!P.onGround) setAnim(P, 'jump');
  else if (P.crouch) setAnim(P, 'crouch');
  else if (Math.abs(P.vx) > 10) setAnim(P, 'walk');
  else setAnim(P, 'idle');
}

function drawPlayer() {
  if (P.windmill) { drawWindmill(); return; }
  if (P.roll) { // tumbling dodge roll: the crouch pose spun through a full turn
    const a = (P.roll.t / 0.36) * Math.PI * 2 * P.roll.dir;
    ctx.save(); ctx.translate(Math.round(P.x - cam), Math.round(P.y - 14)); ctx.rotate(a);
    drawSprite('hero', A.hero.anims.crouch[0], 0, 14, P.face);
    ctx.restore();
    return;
  }
  if (P.grab) { // holding a robot: arms out, knee up when kneeing
    drawSprite('hero', P.grab.kneeT > 0 ? A.hero.anims.kick2[2] : A.hero.anims.punch2[5], P.x - cam, P.y, P.face);
    return;
  }
  if (P.throwT > 0) { drawSprite('hero', A.hero.anims.punch2[6], P.x - cam, P.y, P.face); return; }
  if (P.inv > 0 && P.state !== 'dead' && Math.floor(P.inv * 20) % 2) return;
  const frames = A.hero.anims[P.anim];
  let f = P.anim === 'jump' ? frames[P.vy < 0 ? 0 : 1] : frameAt(frames, P.at, P.anim === 'idle' || P.anim === 'walk');
  if (P.turnT > 0 && (P.anim === 'idle' || P.anim === 'walk')) f = A.hero.anims.turn[0];
  drawSprite('hero', f, P.x - cam, P.y, P.face);
}

// ------------------------------------------------------------ robots
// box: hurtbox {w, h, up} above the feet; zap: attack box {dx, up, w, h}; reach: distance that triggers an attack.
// Robots ride roller skates: they accelerate toward Thom (accel), glide, and slide far when hit.
const ROBOT_KINDS = {
  intern: { sheet: 'intern', hp: 1, accel: 120, speed: [30, 40], cd: [1.8, 2.6], windup: 0.45, score: 50,
            box: { w: 20, h: 38, up: 46 }, zap: { dx: 10, up: 38, w: 30, h: 16 }, reach: 44 }, // full-size coworker
  bot: { sheet: 'robot', hp: 2, accel: 200, speed: [50, 70], cd: [1.0, 1.6], windup: 0.28, score: 100,
         box: { w: 22, h: 38, up: 46 }, zap: { dx: 10, up: 38, w: 32, h: 16 }, reach: 46 },
  manager: { sheet: 'manager', hp: 4, accel: 260, speed: [65, 80], cd: [0.7, 1.1], windup: 0.22, score: 250,
             box: { w: 22, h: 38, up: 46 }, zap: { dx: 10, up: 38, w: 32, h: 16 }, reach: 46 },
};
class Robot {
  constructor(x, kind) {
    const k = ROBOT_KINDS[kind];
    Object.assign(this, { x, y: FLOOR, vx: 0, w: 20, h: 40, face: -1, kind, k, hp: k.hp, state: 'move', t: 0,
                          at: Math.random() * 1000, cd: rand(0.6, 1.2), speed: rand(...k.speed),
                          active: false, dead: false, gone: false, struck: false, flash: 0 });
  }
  box() { const b = this.k.box; return { x: this.x - b.w / 2, y: this.y + (this.ty || 0) - b.up, w: b.w, h: b.h }; }
  // normal hits shove a robot a little so combos can follow; heavy (jump) hits send it rolling
  hurt(dir, dmg, knock = 110, opt = {}) {
    if (this.dead) return;
    this.hp -= dmg; this.lastHit = clock; // stays grabbable for a moment after any hit
    if (this.state !== 'grabbed') this.vx = dir * knock;
    this.slide = knock > 200 ? 0.96 : 0.82;
    this.flash = 0.12;
    hitstop = knock > 200 ? 0.1 : 0.06; shake = knock > 200 ? 4 : 2;
    if (knock > 200) floatText('HEAVY HIT!', this.x, this.y - 70, '#ff9c40');
    SFX.hit();
    P.score += 10;
    if (this.hp <= 0) {
      this.dead = true; this.t = 0; SFX.boom(); P.score += this.k.score;
      floatText('+' + this.k.score, this.x, this.y - 54, '#3cffe0');
      spawnSparks(this.x, this.y - 28, 18, ['#ffd23c', '#fffaf2', '#3cffe0']);
      if (P.grab && P.grab.r === this) P.grab = null;
    } else if (this.state === 'grabbed') { this.t = 0; } // held: stays in Thom's grip
    else if (knock >= 260 || opt.knockdown || this.state === 'down') { // heavy hits knock robots flat
      this.t = this.state === 'down' ? Math.min(this.t, 0.3) : 0; this.state = 'down'; this.ty = 0;
    } else { this.state = 'hurt'; this.t = 0; }
  }
  acidBath() {
    beep(160, 0.4, 'sawtooth', 0.05, -100); beep(80, 0.6, 'triangle', 0.05, -30, 0.15); // gurgle
    this.dead = true; this.acid = true; this.t = 0; this.vx = 0; this.hp = 0;
    const bonus = this.k.score * 2;
    P.score += bonus; SFX.boom();
    floatText('ACID BATH! +' + bonus, this.x, this.y - 54, '#8ac060');
    spawnSparks(this.x, this.y - 6, 24, ['#8ac060', '#c8f090', '#3e6a2e']);
  }
  update(dt) {
    // wheels spin with speed, so the skating cycle matches how fast it rolls
    this.at += dt * 1000 * Math.max(0.35, Math.abs(this.vx) / 60);
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.dead) {
      if (this.acid) { this.y += 40 * dt; if (Math.random() < 0.5) spawnSparks(this.x + rand(-8, 8), FLOOR - 4, 2, ['#8ac060', '#c8f090']); }
      this.vx *= 0.94; moveX(this, this.vx * dt);
      if (this.t > 0.6) this.gone = true;
      return;
    }
    const dx = P.x - this.x, dist = Math.abs(dx);
    if (!this.active) { if (dist < 300) this.active = true; else return; }
    if (!['hurt', 'down', 'getup', 'grabbed', 'thrown'].includes(this.state)) {
      const want = Math.sign(dx) || this.face;
      if (want !== this.face) this.turnT = 0.1;
      this.face = want;
    }
    this.turnT = Math.max(0, (this.turnT || 0) - dt);
    const playerOk = P.state !== 'dead';
    switch (this.state) {
      case 'down': // knocked flat: slides, lies there a moment, then gets back up
        this.vx *= 0.9;
        if (this.t > 1.1) { this.state = 'getup'; this.t = 0; }
        break;
      case 'getup':
        this.vx = 0;
        if (this.t > 0.3) { this.state = 'move'; this.cd = rand(0.4, 0.9); }
        break;
      case 'grabbed': // held in front of Thom
        this.vx = 0; this.face = -P.face;
        this.x = P.x + P.face * (P.w / 2 + this.w / 2 - 3);
        if (!P.grab || P.grab.r !== this) { this.state = 'hurt'; this.t = 0; }
        break;
      case 'thrown': { // flying: knocks down every robot it hits, crashes down hard
        this.vy += GRAV * dt; this.ty += this.vy * dt;
        for (const o of robots) {
          if (o === this || o.dead || this.hitSet.has(o) || !overlap(this.box(), o.box())) continue;
          this.hitSet.add(o); o.hurt(Math.sign(this.vx), 2, 240, { knockdown: true }); addCombo(true);
          spawnSparks(o.x, o.y - 30, 16, ['#ffd23c', '#fffaf2']); P.score += 50;
        }
        if (this.ty >= 0) {
          this.ty = 0; shake = Math.max(shake, 5); SFX.boom();
          spawnSparks(this.x, this.y - 4, 14, ['#a9b2cc', '#fffaf2'], true);
          this.state = 'down'; this.t = 0; this.vx *= 0.4;
          this.hurt(Math.sign(this.vx) || 1, 2, 60, { knockdown: true });
        }
        break;
      }
      case 'move':
      {
        // steer toward Thom with momentum; brake when close
        const target = dist > 30 && playerOk ? this.face * this.speed : 0;
        const a = this.k.accel * dt;
        this.vx += clamp(target - this.vx, -a, a);
      }
        this.cd -= dt;
        if (playerOk && dist < this.k.reach && this.cd <= 0 && Math.abs(P.y - this.y) < 40) { this.state = 'windup'; this.t = 0; }
        break;
      case 'windup':
        this.vx *= 0.9; // skid to a stop before zapping
        if (this.t > this.k.windup) { this.state = 'strike'; this.t = 0; this.struck = false; SFX.zap(); }
        break;
      case 'strike': {
        const z = this.k.zap;
        const zap = { x: this.face > 0 ? this.x + z.dx : this.x - z.dx - z.w, y: this.y - z.up, w: z.w, h: z.h };
        if (!this.struck && overlap(zap, bodyBox(P))) { playerHurt(this.face, 1, 'shock'); this.struck = true; }
        if (this.t > 0.2) { this.state = 'move'; this.cd = rand(...this.k.cd); }
        break;
      }
      case 'hurt':
        this.vx *= this.slide;
        if (this.t > 0.28) this.state = 'move';
        break;
    }
    if (moveX(this, this.vx * dt)) this.vx = 0;
    // sludge pits: robots skate up to the edge and stop, but one knocked in while reeling dissolves
    for (const hz of hazards) {
      if (hz.kind !== 'poison') continue;
      const l = hz.x - 3 - this.w / 2, r = hz.x + hz.w + 3 + this.w / 2; // whole body clear of the pit (rect is inset 3px)
      if (this.x <= l || this.x >= r) continue;
      if (this.state === 'thrown' && this.ty < -4) continue; // flying over the pit
      if (['hurt', 'down', 'thrown'].includes(this.state) && this.x > hz.x && this.x < hz.x + hz.w) { this.acidBath(); return; }
      this.x = this.x < (l + r) / 2 ? l : r;
      if (this.state !== 'hurt') this.vx = 0;
    }
    // robots are solid to each other: overlapping pairs split apart and trade momentum like bumper cars
    for (const o of robots) {
      if (o === this || o.dead || ['grabbed', 'thrown'].includes(this.state) || ['grabbed', 'thrown'].includes(o.state)) continue;
      const a = this.box(), b = o.box();
      if (!overlap(a, b)) continue;
      const push = (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) / 2, side = this.x < o.x ? -1 : 1;
      this.x += side * push; o.x -= side * push;
      const avg = (this.vx + o.vx) / 2;
      this.vx = avg + side * 20; o.vx = avg - side * 20;
    }
    // and to Thom: a robot can't roll into him; it stops at his edge (unless it's flat, held, flying or he's rolling)
    if (P.state !== 'dead' && !P.roll && !['down', 'grabbed', 'thrown'].includes(this.state)) {
      const a = this.box(), b = bodyBox(P);
      if (overlap(a, b) && Math.abs(P.y - this.y) < 30) {
        const side = this.x < P.x ? -1 : 1;
        this.x = side < 0 ? b.x - a.w / 2 : b.x + b.w + a.w / 2;
        if (Math.sign(this.vx) === -side) this.vx = 0;
      }
    }
  }
  draw() {
    const an = A[this.k.sheet].anims;
    let f;
    if (this.dead) f = frameAt(an.dead, this.t * 1000, false);
    else if (this.state === 'down') f = an.dead[an.dead.length - 1];
    else if (this.state === 'getup') f = an.dead[0];
    else if (this.state === 'hurt' || this.state === 'grabbed') f = an.hurt[0];
    else if (this.state === 'thrown') { // tumbling through the air
      ctx.save(); ctx.translate(Math.round(this.x - cam), Math.round(this.y + this.ty - 24));
      ctx.rotate(this.t * 14 * Math.sign(this.vx || 1));
      drawSprite(this.k.sheet, an.hurt[0], 0, 24, this.face);
      ctx.restore();
      return;
    }
    else if (this.state === 'windup') f = an.attack[0];
    else if (this.state === 'strike') f = an.attack[1];
    else if (this.turnT > 0) f = an.turn[0];
    else f = frameAt(an.move, this.at, true);
    if (this.acid) { // sinking into the sludge: only the part above the surface shows, tinted green
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, FLOOR - 3); ctx.clip();
      drawSprite(this.k.sheet, an.hurt[0], this.x - cam, this.y, this.face);
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(120,200,80,0.45)'; ctx.fillRect(this.x - cam - 32, 0, 64, FLOOR);
      ctx.restore();
      return;
    }
    drawSprite(this.k.sheet, f, this.x - cam, this.y, this.face);
    if (this.flash > 0) flashSprite(() => drawSprite(this.k.sheet, f, this.x - cam, this.y, this.face));
  }
}

// ------------------------------------------------------------ memos (boss projectiles)
class Memo {
  constructor(x, y, vx) { Object.assign(this, { x, y, vx, dead: false, t: 0 }); }
  box() { return { x: this.x - 7, y: this.y - 5, w: 14, h: 9 }; }
  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    this.y += Math.sin(this.t * 10) * 12 * dt;
    if (overlap(this.box(), bodyBox(P))) { playerHurt(Math.sign(this.vx)); this.dead = true; }
    if (solids.some(s => !s.oneWay && s.h < 64 && overlap(this.box(), s))) this.dead = true;
    if (this.x < cam - 32 || this.x > cam + W + 32) this.dead = true;
  }
  draw() { drawPiece(ctx, 'memo', this.x - 8 - cam, this.y - 6, this.vx < 0); }
}

// ------------------------------------------------------------ boss: THE AI CONSULTANT
// Cycle: float -> memo barrage (duck high memos, jump low ones) | eye laser (stay grounded;
// it sweeps at head height of anyone on the table or mid-jump) | chair dash (jump over it,
// the table helps) | summon board-member bots. After a laser or a dash he is stunned and low.
const HOVER_Y = FLOOR - 58;
const BOSS_BLAST_AT = 1.8; // seconds after the final hit when the AI Consultant explodes
class Boss {
  constructor(x) {
    Object.assign(this, { x, y: FLOOR - 140, w: 44, h: 70, face: -1, hp: 30, maxHp: 30, state: 'intro', t: 0, at: 0,
                          dead: false, hurtT: 0, plan: 0, thrown: 0, tx: x, dashDir: 0, title: 'THE AI CONSULTANT' });
  }
  box() { return { x: this.x - 22, y: this.y - 84, w: 44, h: 70 }; }
  get phase2() { return this.hp <= this.maxHp / 2; }
  hurt(dir, dmg) {
    if (this.dead) return;
    if (dmg >= 2.5) floatText('HEAVY HIT!', this.x, this.y - 100, '#ff9c40');
    this.hp -= dmg;
    this.hurtT = 0.22;
    hitstop = 0.07; shake = 3;
    SFX.hit();
    P.score += 20;
    if (this.hp <= 0) {
      this.dead = true; this.state = 'dead'; this.t = 0; startVictory();
      robots.forEach(r => { if (!r.dead) r.hurt(0, 99); });
      memos = [];
    }
  }
  go(state) { this.state = state; this.t = 0; this.at = 0; }
  update(dt) {
    this.t += dt; this.at += dt * 1000;
    this.hurtT = Math.max(0, this.hurtT - dt);
    const speedUp = this.phase2 ? 1.35 : 1;
    const approach = (ty, rate) => { this.y += (ty - this.y) * Math.min(1, rate * dt); };
    if (this.state !== 'dash') this.face = P.x < this.x ? -1 : 1;
    switch (this.state) {
      case 'intro':
        approach(HOVER_Y, 2);
        if (this.t > 2.4) this.go('float');
        break;
      case 'float': {
        this.tx = P.x < (arena.x0 + arena.x1) / 2 ? arena.x1 - 60 : arena.x0 + 60;
        this.x += clamp(this.tx - this.x, -90 * dt * speedUp, 90 * dt * speedUp);
        approach(HOVER_Y, 3);
        if (this.t > 1.3 / speedUp) {
          const cycle = ['memos', 'laser', 'memos', 'dash', 'summon'];
          let next = cycle[this.plan++ % cycle.length];
          if (next === 'summon' && robots.filter(r => !r.dead).length >= 2) next = 'dash';
          this.go(next === 'laser' || next === 'dash' ? next + '_drop' : next);
          this.thrown = 0;
        }
        break;
      }
      case 'memos': {
        const count = this.phase2 ? 5 : 3, gap = 0.5 / speedUp;
        if (this.t > 0.3 + this.thrown * gap && this.thrown < count) {
          const high = this.thrown % 2 === 0;
          memos.push(new Memo(this.x + this.face * 24, high ? FLOOR - 40 : FLOOR - 10, this.face * 170 * speedUp));
          this.thrown++;
          SFX.swing();
        }
        if (this.t > 0.6 + count * gap) this.go('float');
        break;
      }
      case 'laser_drop':
        approach(FLOOR, 4);
        if (this.t > 0.6) { this.go('charge'); SFX.charge(); }
        break;
      case 'charge':
        approach(FLOOR, 4);
        if (this.t > 0.9 / speedUp) { this.go('laser'); SFX.laser(); shake = 3; }
        break;
      case 'laser':
        if (this.t < 0.9 && overlap(this.beamBox(), bodyBox(P))) playerHurt(this.face, 1, 'shock');
        if (this.t > 0.9) this.go('stunned');
        break;
      case 'dash_drop':
        approach(FLOOR, 5);
        this.x += Math.sin(this.t * 60) * 0.6;
        if (this.t > 0.7 / speedUp) { this.dashDir = this.face; this.go('dash'); SFX.charge(); }
        break;
      case 'dash':
        this.x += this.dashDir * 280 * speedUp * dt;
        if (this.t > 0.05 && overlap(this.box(), bodyBox(P))) playerHurt(this.dashDir, 1, 'ko');
        if (this.x < arena.x0 + 40 || this.x > arena.x1 - 40) {
          this.x = clamp(this.x, arena.x0 + 40, arena.x1 - 40);
          shake = 6; SFX.boom(); this.go('stunned');
        }
        break;
      case 'summon':
        if (this.t > 0.4 && this.thrown === 0) {
          const n = this.phase2 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const r = new Robot(i % 2 ? arena.x0 + 24 : arena.x1 - 24, this.phase2 && i === 1 ? 'manager' : 'bot');
            r.active = true; robots.push(r);
            spawnSparks(r.x, FLOOR - 30, 12, ['#3cffe0', '#fffaf2']);
          }
          this.thrown = 1;
          floatText('MOTION TO REPLACE YOU', this.x, this.y - 100, '#ff3c5a');
        }
        if (this.t > 1.0) this.go('float');
        break;
      case 'stunned':
        approach(FLOOR, 5);
        if (Math.random() < 0.3) particles.push({ x: this.x + rand(-14, 14), y: this.y - 86, vx: rand(-10, 10), vy: rand(-30, -15), life: 0.6, c: '#8890a6', g: 0 });
        if (this.t > 1.8 / speedUp) this.go('float');
        break;
      case 'dead':
        approach(FLOOR + 6, 1.5);
        if (!this.exploded) { // rattling and sparking, building up to the blast
          if (Math.random() < 0.4 + this.t * 0.25) spawnSparks(this.x + rand(-30, 30), this.y - rand(10, 80), 6, ['#ffd23c', '#ff3c5a', '#fffaf2']);
          if (Math.random() < 0.08 + this.t * 0.06) { SFX.boom(); shake = Math.max(shake, 3 + this.t * 2); }
          if (this.t > BOSS_BLAST_AT) { // KABOOM: flash, shockwave, debris, then he's gone
            this.exploded = true; flashT = 1; shake = 12; hitstop = 0.15;
            SFX.boom(); setTimeout(() => SFX.boom(), 120); setTimeout(() => SFX.boom(), 260);
            crunch(0.9, 0.12);
            spawnSparks(this.x, this.y - 50, 70, ['#ffffff', '#ffd23c', '#ff9a3c', '#ff3c5a']);
            for (let k = 0; k < 4; k++) fireworks(this.x + rand(-50, 50), this.y - rand(30, 100));
          }
        } else if (Math.random() < 0.3) spawnSparks(this.x + rand(-20, 20), this.y - rand(0, 30), 1, ['#6e6474', '#4a4250']); // smoke
        if (Math.random() < 0.12) fireworks(cam + rand(40, W - 40), rand(30, 100));
        if (this.t > 4.2) startTally();
        break;
    }
    this.x = clamp(this.x, arena.x0 + 30, arena.x1 - 30);
  }
  beamBox() {
    const ex = this.x + this.face * 10, ey = this.y - 71;
    return this.face > 0 ? { x: ex, y: ey - 4, w: arena.x1 - ex, h: 9 } : { x: arena.x0, y: ey - 4, w: ex - arena.x0, h: 9 };
  }
  draw() {
    const an = A.boss.anims;
    if (this.exploded) { // only the shockwave ring is left
      const r = (this.t - BOSS_BLAST_AT) * 260;
      if (r < 260) {
        ctx.save(); ctx.globalAlpha = clamp(1 - r / 260, 0, 1);
        ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(this.x - cam, this.y - 50, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.x - cam, this.y - 50, r * 0.7, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      return;
    }
    let f;
    if (this.state === 'dead') f = frameAt(an.dead, this.t * 1000, false);
    else if (this.hurtT > 0) f = an.hurt[0];
    else if (this.state === 'charge' || this.state === 'dash_drop') f = frameAt(an.charge, this.at, true);
    else if (this.state === 'laser') f = an.laser[0];
    else if (this.state === 'memos' || this.state === 'summon') f = frameAt(an.throw, this.at % 380, false);
    else f = frameAt(an.idle, this.at, true);
    const jit = this.state === 'dead' ? Math.round(rand(-1, 1) * (1 + this.t * 1.5)) : 0; // rattles harder as the blast nears
    drawSprite('boss', f, this.x - cam + jit, this.y, this.face);
    if (this.hurtT > 0.12 || (this.state === 'dead' && Math.floor(this.t * (6 + this.t * 6)) % 2)) flashSprite(() => drawSprite('boss', f, this.x - cam + jit, this.y, this.face));
    if (this.state === 'dead') return;
    const ey = Math.round(this.y - 71);
    if (this.state === 'charge' && Math.floor(this.t * 16) % 2) {
      const b = this.beamBox();
      ctx.fillStyle = 'rgba(255,60,90,0.5)';
      for (let x = b.x; x < b.x + b.w; x += 6) ctx.fillRect(Math.round(x - cam), ey, 3, 1);
    }
    if (this.state === 'laser') {
      const b = this.beamBox(), flick = Math.floor(this.t * 30) % 2;
      ctx.fillStyle = '#a81838'; ctx.fillRect(Math.round(b.x - cam), ey - 4, Math.round(b.w), 9);
      ctx.fillStyle = '#ff3c5a'; ctx.fillRect(Math.round(b.x - cam), ey - 3 + flick, Math.round(b.w), 6 - flick);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(b.x - cam), ey - 1, Math.round(b.w), 2);
    }
    if (this.state === 'stunned') text('ZZZ', this.x - cam + 18, this.y - 100 - Math.floor(this.t * 6) % 4, '#fffaf2');
  }
}

// ------------------------------------------------------------ sub-boss: THOM.EXE, the evil AI clone
// It walks and fights like Thom, copies the last move you used, and in its second phase glitches
// out and reappears behind you. Damage it like any enemy; it uses Thom's own attack hitboxes.
const CLONE_TAUNT = 'ALL YOUR BASE BELONG TO ME, THOM!';
class CloneBoss {
  constructor(x) {
    Object.assign(this, { x, y: FLOOR, vy: 0, vx: 0, w: 14, h: 46, face: -1, hp: 22, maxHp: 22, state: 'intro', t: 0,
                          at: 0, dead: false, hurtT: 0, cd: 1.2, turnT: 0, attack: null, title: 'THOM.EXE' });
  }
  get phase2() { return this.hp <= this.maxHp / 2; }
  box() { return { x: this.x - 7, y: this.y - 46, w: 14, h: 46 }; }
  hurt(dir, dmg, knock = 110) {
    if (this.dead || this.state === 'intro' || this.state === 'teleport') return;
    this.hp -= dmg;
    this.hurtT = 0.2; this.vx = dir * knock * 0.8; this.attack = null;
    hitstop = 0.07; shake = 3; SFX.hit(); P.score += 20;
    if (this.hp <= 0) {
      this.dead = true; this.state = 'dead'; this.t = 0; SFX.glitch(); SFX.boom(); MUSIC.stop(); P.score += 2500;
      floatText('THOM.EXE DELETED', this.x, this.y - 70, '#3cffe0');
      robots.forEach(r => { if (!r.dead) r.hurt(0, 99); });
    } else { this.state = 'stagger'; this.t = 0; }
  }
  go(state) { this.state = state; this.t = 0; }
  startAttack() {
    const dist = Math.abs(P.x - this.x);
    let type = P.lastAttack && Math.random() < 0.6 ? P.lastAttack : ['punch', 'kick', 'crouchkick', 'crouchpunch'][Math.floor(Math.random() * 4)];
    if (dist > 52) type = 'jumpkick';
    if (ATTACKS[type].air) { this.vy = -380; this.vx = this.face * 150; } else if (!['punch', 'kick', 'crouchkick', 'crouchpunch'].includes(type)) type = 'punch';
    this.attack = { type, t: 0, hit: false };
    this.go('attack'); SFX.swing();
  }
  update(dt) {
    this.t += dt; this.at += dt * 1000;
    this.hurtT = Math.max(0, this.hurtT - dt); this.turnT = Math.max(0, this.turnT - dt);
    const dx = P.x - this.x, dist = Math.abs(dx), speed = this.phase2 ? 95 : 72;
    if (this.state === 'stalk' || this.state === 'intro') {
      const want = Math.sign(dx) || this.face;
      if (want !== this.face) { this.face = want; this.turnT = 0.09; }
    }
    switch (this.state) {
      case 'intro':
        if (Math.random() < 0.3) spawnSparks(this.x + rand(-10, 10), this.y - rand(0, 50), 2, ['#ff3c5a', '#3cffe0']);
        if (this.t > 0.6 && Math.floor(this.t * 30) !== Math.floor((this.t - dt) * 30) && this.t < 0.6 + CLONE_TAUNT.length / 30) SFX.tick(); // typing blips
        if (this.t > 4) this.go('stalk');
        break;
      case 'stalk':
        this.vx = dist > 30 && P.state !== 'dead' ? this.face * speed : 0;
        this.cd -= dt;
        if (P.state !== 'dead' && this.cd <= 0 && dist < 120 && (dist < 44 || Math.random() < 0.02)) this.startAttack();
        if (this.phase2 && Math.random() < 0.006) { this.go('teleport'); SFX.glitch(); }
        break;
      case 'attack': {
        const atk = ATTACKS[this.attack.type];
        this.attack.t += dt * 1000 * (this.phase2 ? 1.25 : 1);
        if (!atk.air) this.vx *= 0.8;
        if (this.attack.t >= atk.active[0] && this.attack.t <= atk.active[1] && !this.attack.hit) {
          const b = atk.box(this), hb = { x: this.face > 0 ? this.x + b.dx : this.x - b.dx - b.w, y: b.y, w: b.w, h: b.h };
          if (overlap(hb, bodyBox(P))) { playerHurt(this.face, 1, 'ko'); this.attack.hit = true; }
        }
        if ((atk.air && this.y >= FLOOR && this.attack.t > 150) || (!atk.air && this.attack.t >= atk.dur)) {
          this.attack = null; this.cd = this.phase2 ? 0.45 : 0.85; this.go('stalk');
        }
        break;
      }
      case 'stagger':
        this.vx *= 0.85;
        if (this.t > 0.3) this.go('stalk');
        break;
      case 'teleport':
        this.vx = 0;
        if (this.t > 0.3 && !this.moved) {
          this.x = clamp(P.x - P.face * 44, arena.x0 + 24, arena.x1 - 24); this.moved = true;
          spawnSparks(this.x, this.y - 30, 14, ['#ff3c5a', '#3cffe0', '#fffaf2']);
        }
        if (this.t > 0.6) { this.moved = false; this.cd = 0.2; this.go('stalk'); }
        break;
      case 'dead':
        this.vx = 0;
        if (Math.random() < 0.5) spawnSparks(this.x + rand(-14, 14), this.y - rand(0, 50), 3, ['#ff3c5a', '#3cffe0', '#fffaf2']);
        if (this.t > 2.4 && mode === 'play') { mode = 'clear'; modeT = 0; SFX.levelClear(); P.score += P.hp * 200; }
        break;
    }
    // gravity for the flying kick, plus walls
    this.vy += GRAV * dt;
    this.y = Math.min(FLOOR, this.y + this.vy * dt);
    if (this.y >= FLOOR) this.vy = 0;
    moveX(this, this.vx * dt);
    this.x = clamp(this.x, arena.x0 + 20, arena.x1 - 20);
  }
  // speech bubble with the taunt, typed out letter by letter during the intro
  drawTaunt() {
    if (this.state !== 'intro' || this.t < 0.6) return;
    const msg = CLONE_TAUNT.slice(0, Math.floor((this.t - 0.6) * 30));
    const w = measureText(CLONE_TAUNT, 1) + 12, bx = clamp(Math.round(this.x - cam - w / 2), 4, W - w - 4), by = Math.round(this.y) - 84;
    ctx.fillStyle = '#05070d'; ctx.fillRect(bx, by, w, 15);
    ctx.fillStyle = '#ff3c5a'; ctx.fillRect(bx, by, w, 1); ctx.fillRect(bx, by + 14, w, 1); ctx.fillRect(bx, by, 1, 15); ctx.fillRect(bx + w - 1, by, 1, 15);
    const tx = clamp(Math.round(this.x - cam), bx + 4, bx + w - 6);
    ctx.fillStyle = '#ff3c5a'; ctx.fillRect(tx, by + 15, 3, 1); ctx.fillRect(tx + 1, by + 16, 1, 2); // tail
    text(msg, bx + 6, by + 5, '#3cffe0');
  }
  draw() {
    this.drawTaunt();
    const an = A.clone.anims;
    let f;
    if (this.state === 'dead') f = frameAt(an.shock, Math.min(this.t * 1000, 400), true);
    else if (this.hurtT > 0 || this.state === 'stagger') f = an.hurt[0];
    else if (this.state === 'attack') f = frameAt(an[ATTACKS[this.attack.type].anim], this.attack.t, false);
    else if (this.turnT > 0) f = an.turn[0];
    else if (Math.abs(this.vx) > 8) f = frameAt(an.walk, this.at * 1.2, true);
    else f = frameAt(an.idle, this.at, true);
    const glitchy = this.state === 'intro' || this.state === 'teleport' || (this.state === 'dead' && this.t > 1);
    if (glitchy) {
      // draw in horizontal slices with random offsets: a digital glitch
      const fade = this.state === 'dead' ? Math.max(0, 1 - (this.t - 1) / 1.4) : this.state === 'teleport' ? Math.abs(1 - this.t / 0.3) : Math.min(1, this.t / 1.6);
      ctx.save(); ctx.globalAlpha = clamp(fade, 0, 1);
      const sx = Math.round(this.x - cam), sy = Math.round(this.y) - 61;
      for (let band = 0; band < 64; band += 8) {
        const off = Math.round(rand(-4, 4));
        ctx.save(); ctx.beginPath(); ctx.rect(0, sy + band, W, 8); ctx.clip();
        drawSprite('clone', f, this.x - cam + off, this.y, this.face);
        ctx.restore();
      }
      ctx.restore();
      if (sx < -64) return;
      return;
    }
    drawSprite('clone', f, this.x - cam, this.y, this.face);
    if (this.hurtT > 0.1) flashSprite(() => drawSprite('clone', f, this.x - cam, this.y, this.face));
  }
}

// ------------------------------------------------------------ final victory: slow motion, flash, fireworks, tally
let slowmo = 0, flashT = 0, confetti = false, tally = null;
function startVictory() {
  slowmo = 1.6; flashT = 1; shake = 8; confetti = true;
  MUSIC.stop(); SFX.boom(); SFX.victory();
  memos = [];
  robots.forEach(r => { if (!r.dead) r.hurt(0, 99); });
}
function fireworks(x, y) {
  const c = ['#ffd23c', '#ff6f8e', '#3cffe0', '#7fd4ff', '#3cff8a'][Math.floor(Math.random() * 5)];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, v = rand(50, 90);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60, life: rand(0.6, 1.1), c });
  }
  beep(rand(300, 600), 0.15, 'square', 0.02, -200);
}
function startTally() {
  const best = P.comboBest || 0;
  tally = { t: 0, added: false, lines: [['BOSS DEFEATED', 5000], ['JOB SECURITY LEFT', P.hp * 500], ['BEST COMBO X' + best, best * 100]] };
  mode = 'tally'; modeT = 0;
}
function updateTally(dt) {
  tally.t += dt;
  const total = tally.lines.length * 0.6 + 1;
  if (!tally.added && (tally.t > total || IN.start())) {
    tally.added = true; tally.t = Math.max(tally.t, total);
    for (const [, v] of tally.lines) P.score += v;
    SFX.pickup();
  } else if (tally.added && (tally.t > total + 2.5 || (IN.start() && tally.t > total + 0.3))) {
    startRescue();
  }
}
function drawTally() {
  overlay(0.55);
  text('VICTORY!', W / 2, 30, ['#ffd23c', '#ff6f8e', '#3cffe0'][Math.floor(clock * 6) % 3], 4, 'center');
  tally.lines.forEach(([label, v], i) => {
    const k = clamp((tally.t - i * 0.6) / 0.6, 0, 1);
    if (k <= 0) return;
    text(label, W / 2 - 110, 76 + i * 16, '#fffaf2', 1);
    text('+' + String(Math.round(v * k)).padStart(6, '0'), W / 2 + 110, 76 + i * 16, '#ffd23c', 1, 'right');
  });
  text('SCORE ' + String(P.score).padStart(7, '0'), W / 2, 136, '#7fd4ff', 2, 'center');
}

// ------------------------------------------------------------ settings: volumes and level warp
let settingsFrom = 'title', settingsSel = 0, warpIdx = 0;
const SETTING_ROWS = ['MUSIC VOLUME', 'SOUND FX VOLUME', 'WARP TO LEVEL', 'BACK'];
function openSettings(from) { settingsFrom = from; settingsSel = 0; warpIdx = levelIdx || 0; mode = 'settings'; modeT = 0; }
function updateSettings() {
  if (tapped('ArrowDown')) settingsSel = (settingsSel + 1) % SETTING_ROWS.length;
  if (tapped('ArrowUp')) settingsSel = (settingsSel + SETTING_ROWS.length - 1) % SETTING_ROWS.length;
  const d = (tapped('ArrowRight') ? 1 : 0) - (tapped('ArrowLeft') ? 1 : 0);
  if (d && settingsSel === 0) { settings.music = clamp(settings.music + d, 0, 10); MUSIC.setVolume(settings.music / 10); saveSettings(); }
  if (d && settingsSel === 1) { settings.sfx = clamp(settings.sfx + d, 0, 10); saveSettings(); SFX.pickup(); }
  if (d && settingsSel === 2) warpIdx = (warpIdx + d + LEVELS.length) % LEVELS.length;
  const back = () => { mode = settingsFrom; modeT = 0; };
  if (tapped('Escape', 'KeyO')) back();
  if (IN.start() && modeT > 0.2) {
    if (settingsSel === 2) { P = null; enterLevel(warpIdx, true); }
    else if (settingsSel === 3) back();
  }
}
function drawSettings() {
  if (settingsFrom !== 'title') overlay(0.8);
  text('SETTINGS', W / 2, 26, '#ffd23c', 3, 'center');
  SETTING_ROWS.forEach((label, i) => {
    const y = 70 + i * 24, on = i === settingsSel;
    const c = on ? '#ffd23c' : '#a9b2cc';
    if (on) text('>', W / 2 - 150, y, '#ffd23c', 2);
    text(label, W / 2 - 132, y, c, 2);
    if (i < 2) {
      const v = i === 0 ? settings.music : settings.sfx;
      for (let k = 0; k < 10; k++) {
        ctx.fillStyle = k < v ? (on ? '#ffd23c' : '#7fd4ff') : '#2c3348';
        ctx.fillRect(W / 2 + 46 + k * 9, y, 7, 10);
      }
    } else if (i === 2) {
      const L = LEVELS[warpIdx];
      text('< ' + (L.world || (warpIdx + 1) + ' ' + L.title) + ' >', W / 2 + 46, y + 2, on ? '#fffaf2' : '#a9b2cc', 1);
    }
  });
  text(TOUCH ? 'PAD: CHOOSE AND ADJUST   TAP SCREEN: SELECT' : 'ARROWS: CHOOSE AND ADJUST   ENTER: SELECT   ESC: BACK',
       W / 2, 186, '#a9b2cc', 1, 'center');
}

// ------------------------------------------------------------ ambience: sewer drips, mainframe code rain
let drips = [], rainSeed = 0;
function updateDrips(dt) {
  if (themeAt(Math.floor((cam + W / 2) / T)) === 'sewer' && Math.random() < 0.08) {
    drips.push({ x: cam + rand(0, W), y: 20, vy: 0 });
  }
  for (const d of drips) {
    d.vy += 600 * dt; d.y += d.vy * dt;
    if (d.y >= FLOOR - 4) { d.gone = true; spawnSparks(d.x, FLOOR - 4, 3, ['#9ad070', '#c8f090'], true); }
  }
  drips = drips.filter(d => !d.gone);
}
// Perspective floor drawn every frame: rows of tiles get taller and wider toward the bottom of the screen,
// and the near rows slide faster than the far ones, so the floor reads as a surface stretching toward you.
// Each theme has its own material: [tile A, tile B, seam, shine].
const FLOOR_LOOK = {
  office: ['#3a4058', '#353b52', '#262b3e', 'rgba(255,255,255,0.05)'],
  glitch: ['#3a4058', '#353b52', '#262b3e', 'rgba(255,255,255,0.05)'],
  sewer: ['#3a463c', '#323e35', '#1e2620', 'rgba(170,230,190,0.10)'],
  bathroom: ['#e6e2da', '#2a2c38', '#9a968e', 'rgba(255,255,255,0.18)'],
  mainframe: ['#1a2236', '#161e30', '#2a8a86', 'rgba(60,255,224,0.10)'],
  ai: ['#1a2236', '#161e30', '#2a8a86', 'rgba(60,255,224,0.10)'],
  board: ['#6a2430', '#5e202a', '#3a1218', 'rgba(255,200,160,0.06)'],
  cafeteria: ['#6a5a4a', '#5e5042', '#3a3028', 'rgba(255,255,255,0.06)'],
  rooftop: ['#4a4c56', '#44464f', '#2e3038', 'rgba(255,255,255,0.05)'],
};
const FLOOR_ROWS = [5, 8, 11, 24]; // row heights, far to near (sum = H - FLOOR - 1 = 47 + overscan)
function drawFloorSeams() {
  const k = 1.6, tile = 32;
  const xs = (sx, t) => W / 2 + (sx - cam - W / 2) * (1 + (k - 1) * t); // screen x of a seam at depth t (0 far .. 1 near)
  let y = FLOOR + 1;
  FLOOR_ROWS.forEach((rh, row) => {
    const y1 = Math.min(H, y + rh), t0 = (y - FLOOR) / (H - FLOOR), t1 = (y1 - FLOOR) / (H - FLOOR);
    const first = Math.floor((cam - W) / tile) * tile;
    for (let sx = first; sx < cam + W * 1.5; sx += tile) {
      const look = FLOOR_LOOK[themeAt(clamp(Math.floor((sx + tile / 2) / T), 0, level.width - 1))] || FLOOR_LOOK.office;
      const a0 = xs(sx, t0), b0 = xs(sx + tile, t0), a1 = xs(sx, t1), b1 = xs(sx + tile, t1);
      if (Math.max(b0, b1) < 0 || Math.min(a0, a1) > W) continue;
      ctx.fillStyle = ((sx / tile) + row) % 2 ? look[1] : look[0];
      ctx.beginPath(); ctx.moveTo(a0, y); ctx.lineTo(b0, y); ctx.lineTo(b1, y1); ctx.lineTo(a1, y1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = look[2]; // seam on the left edge of the tile and along its far edge
      ctx.beginPath(); ctx.moveTo(a0, y); ctx.lineTo(a0 + 1, y); ctx.lineTo(a1 + 1, y1); ctx.lineTo(a1, y1); ctx.closePath(); ctx.fill();
      ctx.fillRect(Math.round(a0), y, Math.round(b0 - a0), 1);
      ctx.fillStyle = look[3]; // a glint near each tile's far corner
      ctx.fillRect(Math.round(a0 + (b0 - a0) * 0.25), y + 1, Math.max(2, Math.round((b0 - a0) * 0.2)), 1);
    }
    y = y1;
  });
  // depth: the strip right under the walking line is in shadow, and the floor darkens toward the bottom edge
  const shade = ctx.createLinearGradient(0, FLOOR + 1, 0, H);
  shade.addColorStop(0, 'rgba(6,8,18,0.45)'); shade.addColorStop(0.15, 'rgba(6,8,18,0.05)');
  shade.addColorStop(0.7, 'rgba(6,8,18,0.05)'); shade.addColorStop(1, 'rgba(6,8,18,0.35)');
  ctx.fillStyle = shade; ctx.fillRect(0, FLOOR + 1, W, H - FLOOR - 1);
}
function drawCodeRain(cam) {
  for (let col = Math.floor(cam / 8); col < (cam + W) / 8; col++) {
    if (themeAt(clamp(Math.floor(((col * 8 - W / 2) / farF + W / 2) / T), 0, level.width - 1)) !== 'mainframe') continue;
    const speed = 30 + hash(col, rainSeed) * 50, len = 6 + Math.floor(hash(col, 9) * 8);
    const head = ((clock * speed + hash(col, 3) * 300) % 200) + 10;
    for (let k = 0; k < len; k++) {
      const y = Math.round(head - k * 4);
      if (y < 20 || y > FLOOR - 10) continue;
      ctx.fillStyle = k === 0 ? 'rgba(200,255,240,0.55)' : `rgba(60,255,200,${(0.35 * (1 - k / len)).toFixed(2)})`;
      ctx.fillRect(Math.round(col * 8 - cam + 3), y, 1, 2);
    }
  }
}

// ------------------------------------------------------------ breakable office junk and checkpoints
// Boxes, bins and wet-floor signs sit around each level. Hit one: it smashes, sometimes dropping coffee
// (hand wipes in the sewer), otherwise points and a little rage.
let breakables = [], checkMark = null, checkpoint = null;
const BREAK_PIECE = { sewer: 'trash', bathroom: 'wet_floor', board: 'trash' };
function placeBreakables(L) {
  breakables = [];
  for (let tx = 14; tx < L.width - 10; tx += 19 + Math.floor(hash(tx, levelIdx) * 8)) {
    const name = BREAK_PIECE[themeAt(tx)] || 'cardboard_box', p = piece(name), x = tx * T;
    const box = { x, y: FLOOR - p.h, w: p.w, h: p.h };
    if (solids.some(sd => sd.y > 0 && sd.y < FLOOR && sd.h < H && overlap(box, { x: sd.x - 8, y: sd.y, w: sd.w + 16, h: sd.h + 4 }))) continue;
    if (hazards.some(hz => overlap(box, { x: hz.x - 12, y: hz.y - 20, w: hz.w + 24, h: hz.h + 24 }))) continue;
    if (arena && x > arena.x0 - 40) continue;
    if (exitZone && Math.abs(x - L.exit.tx * T) < 80) continue;
    breakables.push({ x, name, broken: false });
  }
}
function breakBox(b) { const p = piece(b.name); return { x: b.x, y: FLOOR - p.h, w: p.w, h: p.h }; }
function smashBreakable(b) {
  b.broken = true;
  const bx = breakBox(b);
  crunch(0.25, 0.08); beep(140, 0.12, 'square', 0.04, -60);
  spawnSparks(bx.x + bx.w / 2, bx.y + bx.h / 2, 18, ['#c08050', '#8a5a3a', '#fffaf2', '#a9b2cc']);
  if (Math.random() < 0.35) {
    pickups.push({ kind: themeAt(Math.floor(b.x / T)) === 'sewer' ? 'wipes' : 'coffee', x: bx.x + bx.w / 2 - 8, y: FLOOR - 22, phase: 0 });
  } else {
    P.score += 100; P.rage = Math.min(RAGE_MAX, P.rage + 8);
    floatText('+100', bx.x + bx.w / 2, bx.y - 6, '#fffaf2');
  }
}
function drawBreakables() {
  for (const b of breakables) {
    if (b.broken || b.x + 40 < cam || b.x > cam + W) continue;
    const p = piece(b.name);
    drawPiece(ctx, b.name, b.x - cam, FLOOR - p.h);
  }
}
// Checkpoint: an office punch clock halfway through each level. Clock in, and a game over restarts from here.
function placeCheckpoint(L) {
  checkMark = null;
  if (L.boss && L.boss.type !== 'clone') return; // the final boss room is short
  let x = Math.floor(L.width * 0.5) * T;
  if (arena && x > arena.x0 - 96) x = arena.x0 - 160;
  // slide along until the spot is open floor (no crates, cabinets, pits or sparks on it)
  const blocked = cx => solids.some(sd => sd.y > 0 && sd.y < FLOOR && sd.h < H && cx > sd.x - 24 && cx < sd.x + sd.w + 24)
                     || hazards.some(hz => cx > hz.x - 24 && cx < hz.x + hz.w + 24);
  for (let k = 0; k < 40 && blocked(x); k++) x += (k % 2 ? -1 : 1) * T * (k + 1); // search outward: +1, -2, +3...
  checkMark = { x, hit: false };
}
function updateCheckpoint() {
  if (!checkMark || checkMark.hit || P.x < checkMark.x) return;
  checkMark.hit = true;
  checkpoint = { level: levelIdx, x: checkMark.x + 8, score: P.score, keycard: P.keycard, rage: P.rage };
  floatText('CHECKPOINT', checkMark.x, FLOOR - 50, '#3cff8a');
  [523, 659, 784].forEach((f, i) => beep(f, 0.12, 'square', 0.04, 0, i * 0.08));
}
function drawCheckpoint() {
  if (!checkMark || checkMark.x + 20 < cam || checkMark.x - 20 > cam + W) return;
  const x = Math.round(checkMark.x - cam), y = FLOOR;
  ctx.fillStyle = '#3e465e'; ctx.fillRect(x - 1, y - 30, 3, 30);                        // post
  ctx.fillStyle = '#0e1424'; ctx.fillRect(x - 8, y - 46, 17, 18);                       // clock body
  ctx.fillStyle = '#a9b2cc'; ctx.fillRect(x - 7, y - 45, 15, 16);
  ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.arc(x + 0.5, y - 40, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0e1424'; ctx.fillRect(x, y - 44, 1, 4); ctx.fillRect(x, y - 40, 3, 1); // hands
  const on = checkMark.hit;
  ctx.fillStyle = on ? '#3cff8a' : (Math.floor(clock * 3) % 2 ? '#ff3c5a' : '#7a2a3a'); ctx.fillRect(x - 5, y - 33, 11, 3); // status light
  if (!on) text('CHECKPOINT', x, y - 56, '#a9b2cc', 1, 'center');
}

// ------------------------------------------------------------ effects
// A star of streaks for heavy hits.
function starBurst(x, y, power) {
  const n = 8 + Math.round(power * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, sp = 90 + power * 30;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.25, c: i % 2 ? '#fffaf2' : '#ffd23c', g: 0 });
  }
}
let particles = [], texts = [], shake = 0, hitstop = 0;
function spawnSparks(x, y, n, colors, dust) {
  for (let i = 0; i < n; i++) {
    particles.push({ x, y, vx: rand(-1, 1) * (dust ? 50 : 120), vy: dust ? rand(-25, -5) : rand(-150, -30),
                     life: rand(0.2, 0.45), c: colors[i % colors.length], g: dust ? 0 : 500 });
  }
}
function floatText(s, x, y, c) { texts.push({ s, x, y, c, life: 1.2 }); }
function updateEffects(dt) {
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
  for (const t of texts) { t.y -= 18 * dt; t.life -= dt; }
  texts = texts.filter(t => t.life > 0);
  shake = Math.max(0, shake - dt * 20);
}

// ------------------------------------------------------------ high scores (saved in this browser)
const HS_KEY = 'aiBoredMeeting.highScores', HS_MAX = 10, NAME_LEN = 6;
const NAME_CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const DEFAULT_SCORES = [['THOM', 8000], ['CEO', 6000], ['INTERN', 4000], ['HR', 2500], ['AI', 1000]];
function loadScores() {
  try {
    const v = JSON.parse(localStorage.getItem(HS_KEY));
    if (Array.isArray(v) && v.length) return v;
  } catch (e) { /* storage blocked or corrupt: fall back to defaults */ }
  return DEFAULT_SCORES.map(([name, score]) => ({ name, score }));
}
function saveScores() {
  try { localStorage.setItem(HS_KEY, JSON.stringify(highScores)); } catch (e) { /* private mode */ }
}
let highScores = loadScores(), entry = null, newScoreIdx = -1;
const qualifies = score => score > 0 && (highScores.length < HS_MAX || score > highScores[highScores.length - 1].score);
// End of a run: enter a name if the score made the table, otherwise go straight to the table.
function finishRun() {
  MUSIC.stop();
  if (qualifies(P.score)) { entry = { chars: Array(NAME_LEN).fill(' '), cursor: 0 }; mode = 'entry'; }
  else { newScoreIdx = -1; mode = 'scores'; }
  modeT = 0;
}
function saveEntry() {
  const name = entry.chars.join('').trim() || 'THOM';
  highScores.push({ name, score: P.score, ending: endingGood ? 'GOOD' : '' });
  highScores.sort((a, b) => b.score - a.score);
  highScores = highScores.slice(0, HS_MAX);
  newScoreIdx = highScores.findIndex(h => h.name === name && h.score === P.score);
  saveScores();
  entry = null; mode = 'scores'; modeT = 0;
}
// Name entry: type letters on a keyboard, or use up/down to pick a letter and left/right to move.
function typeChar(e) {
  if (!entry) return;
  if (e.key === 'Backspace') {
    entry.cursor = Math.max(0, entry.cursor - (entry.chars[entry.cursor] === ' ' ? 1 : 0));
    entry.chars[entry.cursor] = ' ';
  } else if (e.key && e.key.length === 1 && NAME_CHARS.includes(e.key.toUpperCase()) && e.key !== ' ') {
    entry.chars[entry.cursor] = e.key.toUpperCase();
    entry.cursor = Math.min(NAME_LEN - 1, entry.cursor + 1);
  }
}
function updateEntry() {
  const cycle = d => {
    const i = NAME_CHARS.indexOf(entry.chars[entry.cursor]);
    entry.chars[entry.cursor] = NAME_CHARS[(i + d + NAME_CHARS.length) % NAME_CHARS.length];
  };
  if (tapped('ArrowUp')) cycle(1);
  if (tapped('ArrowDown')) cycle(-1);
  if (tapped('ArrowRight')) entry.cursor = Math.min(NAME_LEN - 1, entry.cursor + 1);
  if (tapped('ArrowLeft')) entry.cursor = Math.max(0, entry.cursor - 1);
  if (tapped('Enter') && modeT > 0.3) { entry.confirm = true; entry.yes = true; SFX.tick(); }
}
// "Are you sure?" after the name is entered: YES saves it, NO goes back to editing
function updateConfirm() {
  if (tapped('ArrowLeft') || tapped('ArrowRight') || tapped('ArrowUp') || tapped('ArrowDown')) { entry.yes = !entry.yes; SFX.tick(); }
  if (tapped('Escape')) { entry.confirm = false; return; }
  if (tapped('Enter')) { if (entry.yes) saveEntry(); else entry.confirm = false; }
}
function drawScoreTable(y0, highlight) {
  text('HIGH SCORES', W / 2, y0, '#ffd23c', 2, 'center');
  highScores.forEach((h, i) => {
    const y = y0 + 18 + i * 10, on = i === highlight && Math.floor(clock * 4) % 2 === 0;
    const c = on ? '#ffffff' : i === 0 ? '#ff6f8e' : '#a9b2cc';
    text(String(i + 1).padStart(2, ' ') + '.', W / 2 - 80, y, c);
    text(h.name, W / 2 - 60, y, c);
    text(String(h.score).padStart(7, '0'), W / 2 + 30, y, c);
    if (h.ending) text(h.ending, W / 2 + 64, y, '#3cff8a');
  });
}

// ------------------------------------------------------------ game flow
// modes: title -> crawl (level intro) -> play <-> pause -> clear -> crawl (next level) ...
//   play -> over (retry the level)
//   death in the boss arena -> crawl (bad ending) -> theend
//   boss defeated -> rescue (free the CEO) -> crawl (good ending) -> theend
let mode = 'title', modeT = 0, cam = 0, clock = 0, crawl = null, rescue = null, ceo = null, endingGood = false;
const startLevel = clamp((parseInt(PARAMS.get('level'), 10) || 1) - 1, 0, LEVELS.length - 1);

function musicFor() {
  if (mode === 'tally' || mode === 'rescue') return 'outro';
  if (mode === 'settings') return settingsFrom === 'title' ? 'title' : null;
  if (mode === 'title') return 'title';
  if (mode === 'crawl') return crawl.music;
  if (mode === 'theend' || mode === 'studio' || mode === 'credits' || mode === 'message' || mode === 'entry' || mode === 'scores') return 'outro';
  if (mode === 'play' || mode === 'pause') return arena && arena.locked && !(boss && boss.dead) ? 'boss' : level.music;
  return null;
}
const NUMBER_WORDS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];
function enterLevel(idx, withCrawl) {
  confetti = false; slowmo = 0; flashT = 0; tally = null; checkpoint = null;
  buildLevel(idx);
  resetPlayer();
  scoreAtStart = P.score;
  particles = []; texts = []; rescue = null;
  cam = 0;
  ceo = level.ceo ? { x: level.ceo * T + 8, anim: 'tied', at: 0, face: 1 } : null;
  MUSIC.stop();
  if (withCrawl && level.crawl) {
    showCrawl({ pre: idx === 0 ? STORY.opening : null, chapter: level.world || level.chapter || 'LEVEL ' + NUMBER_WORDS[idx], title: level.title,
                paras: level.crawl, music: 'crawl', onDone: () => { mode = 'play'; modeT = 0; } });
  } else { mode = 'play'; modeT = 0; }
}
function newGame() { P = null; buildLevel(startLevel); resetPlayer(); mode = 'howto'; modeT = 0; }
function startEnding(good) {
  endingGood = good;
  const e = good ? STORY.goodEnding : STORY.badEnding;
  MUSIC.stop();
  showCrawl({ chapter: e.chapter, title: e.title, paras: e.paras, music: good ? 'crawl' : 'title',
              onDone: () => { mode = 'studio'; modeT = 0; } });
}
// Credits roll after either ending, then the closing message, then THE END.
const CREDIT_STYLE = { t: [3, '#ec1846', 24], h: [1, '#ffd23c', 10], n: [2, '#fffaf2', 14] };
function creditsHeight() { return STORY.credits.reduce((sum, c) => sum + (c.length ? CREDIT_STYLE[c[0]][2] : 12), 0); }
function creditsDuration() { return (creditsHeight() + H + 20) / 20; }
function startRescue() {
  mode = 'rescue'; modeT = 0;
  rescue = { arrived: false, t: 0, line: -1 };
  robots = []; memos = [];
  Object.assign(P, { y: FLOOR, vy: 0, vx: 0, state: 'normal', attack: null, inv: 0 });
}

// ------------------------------------------------------------ crawl (Star Wars style)
const CRAWL_SPEED = 16, CRAWL_ROWS = 190, CRAWL_HORIZON = 30, CRAWL_COLS = 26;
const STARS = Array.from({ length: 110 }, (_, i) => [Math.floor(hash(i, 1) * W), Math.floor(hash(i, 2) * H), hash(i, 3)]);
function wrapWords(str, n) {
  const lines = [];
  let line = '';
  for (const w of str.split(/\s+/)) {
    if (line && (line + ' ' + w).length > n) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  return lines;
}
function showCrawl(c) {
  const lines = [];
  for (const p of c.paras) { lines.push(...wrapWords(p.toUpperCase(), CRAWL_COLS)); lines.push(''); }
  const cv = document.createElement('canvas');
  cv.width = CRAWL_COLS * 10; cv.height = lines.length * 14 + 8;
  const g = cv.getContext('2d');
  lines.forEach((ln, i) => drawText(ln, Math.floor((cv.width - measureText(ln, 2)) / 2), i * 14, '#ffd23c', 2, g));
  crawl = Object.assign({ t: 0, canvas: cv }, c);
  mode = 'crawl'; modeT = 0;
}
function crawlTimes() { const pre = crawl.pre ? 4.5 : 0; return { pre, title: pre + 4 }; }
function updateCrawl(dt) {
  crawl.t += dt;
  const { title } = crawlTimes();
  if (IN.start()) { if (crawl.t < title) crawl.t = title; else { crawl.onDone(); return; } }
  const scroll = (crawl.t - title) * CRAWL_SPEED;
  if (crawl.t > title && scroll > crawl.canvas.height + CRAWL_ROWS * 2.6) crawl.onDone();
}
function drawStars() {
  ctx.fillStyle = '#04050b'; ctx.fillRect(0, 0, W, H);
  for (const [x, y, b] of STARS) {
    ctx.fillStyle = b > 0.85 ? '#ffffff' : b > 0.5 ? '#aab0c0' : '#4a5068';
    ctx.fillRect(x, y, 1, 1);
  }
}
function drawCrawl() {
  drawStars();
  const c = crawl, { pre, title } = crawlTimes();
  if (c.t < pre) {
    ctx.globalAlpha = clamp(Math.min(c.t, pre - c.t), 0, 1);
    c.pre.forEach((ln, i) => text(ln, W / 2, 90 + i * 12, '#4fc3ff', 1, 'center', null));
    ctx.globalAlpha = 1;
    return;
  }
  if (c.t < title) {
    // the title starts big and recedes into the stars
    const k = (c.t - pre) / (title - pre);
    const s = Math.max(1, Math.round(4 - k * 3.4));
    ctx.globalAlpha = clamp((1 - k) * 2.5, 0, 1);
    text(c.chapter, W / 2, H / 2 - 7 * s, '#ffd23c', s, 'center', null);
    text(c.title, W / 2, H / 2 + s, '#ffd23c', s, 'center', null);
    ctx.globalAlpha = 1;
    return;
  }
  // perspective scroll: each screen row samples one row of the pre-rendered text,
  // squeezed narrower and further back the closer it is to the horizon
  const scroll = (c.t - title) * CRAWL_SPEED, cw = c.canvas.width;
  ctx.imageSmoothingEnabled = true; // blend squeezed rows so distant text stays readable
  for (let y = CRAWL_HORIZON + 1; y < H; y++) {
    const z = (H - CRAWL_HORIZON) / (y - CRAWL_HORIZON);
    const sy = Math.floor(scroll - (z - 1) * CRAWL_ROWS);
    if (sy < 0 || sy >= c.canvas.height) continue;
    const w = Math.round(cw * 1.6 / z);
    ctx.globalAlpha = clamp((3.4 - z) / 1.4, 0, 1);
    if (ctx.globalAlpha <= 0) continue;
    ctx.drawImage(c.canvas, 0, sy, cw, 1, Math.round(W / 2 - w / 2), y, w, 1);
  }
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  text(TOUCH ? 'TAP: SKIP' : 'ENTER: SKIP', W - 6, H - 10, '#4a5068', 1, 'right', null);
}

// ------------------------------------------------------------ rescue scene
function updateRescue(dt) {
  updateEffects(dt);
  ceo.at += dt * 1000;
  if (!rescue.arrived) {
    const target = ceo.x + (P.x >= ceo.x ? 30 : -30), d = target - P.x;
    if (Math.abs(d) > 1.5) {
      P.face = Math.sign(d);
      P.x += Math.sign(d) * Math.min(Math.abs(d), 80 * dt);
      setAnim(P, 'walk'); P.at += dt * 1000 * 1.3;
    } else {
      rescue.arrived = true;
      P.face = ceo.x > P.x ? 1 : -1; ceo.face = -P.face;
      setAnim(P, 'idle');
      ceo.anim = 'freed'; ceo.at = 0;
      SFX.pickup();
      spawnSparks(ceo.x, FLOOR - 28, 16, ['#d8a868', '#8a6236']);
    }
    return;
  }
  P.at += dt * 1000;
  const LINE = 3, n = STORY.rescue.length;
  rescue.t += dt;
  if (IN.start() && rescue.t > 0.4) rescue.t = (Math.floor(rescue.t / LINE) + 1) * LINE;
  rescue.line = Math.min(n - 1, Math.floor(rescue.t / LINE));
  if (rescue.line === n - 1 && ceo.anim !== 'cheer') { ceo.anim = 'cheer'; ceo.at = 0; SFX.win(); }
  if (rescue.t >= n * LINE) startEnding(true);
}

function update(dt) {
  flashT = Math.max(0, flashT - dt * 1.4);
  if (confetti && Math.random() < (mode === 'rescue' ? 0.25 : 0.8)) {
    particles.push({ x: cam + rand(0, W), y: -2, vx: rand(-20, 20), vy: rand(25, 60), g: 20, life: 4, size: 2,
                     c: ['#ffd23c', '#ff6f8e', '#3cffe0', '#7fd4ff', '#fffaf2', '#3cff8a'][Math.floor(Math.random() * 6)] });
  }
  clock += dt;
  modeT += dt;
  pollGamepad();
  if (IN.mute()) MUSIC.toggleMute();
  const want = musicFor();
  if (want && MUSIC.current !== want) MUSIC.play(want);

  switch (mode) {
    case 'title':
      P.at += dt * 1000;
      if (tapped('KeyO')) openSettings('title');
      else if (IN.start()) newGame();
      return;
    case 'crawl':
      updateCrawl(dt);
      return;
    case 'pause':
      if (tapped('KeyO')) { openSettings('pause'); return; }
      if (IN.pause() || IN.start()) mode = 'play';
      return;
    case 'settings':
      updateSettings();
      return;
    case 'tally':
      updateEffects(dt);
      updateTally(dt);
      return;
    case 'over':
      if (IN.pause() && modeT > 0.6) { finishRun(); return; } // give up: record the score
      if (IN.start() && modeT > 0.6) {
        const s = scoreAtStart, cp = checkpoint;
        enterLevel(levelIdx, false); P.score = s;
        if (cp && cp.level === levelIdx) { // back to the punch clock
          checkpoint = cp; checkMark.hit = true;
          P.x = cp.x; P.score = cp.score; P.keycard = cp.keycard; P.rage = cp.rage;
          robots = robots.filter(r => r.x > cp.x + 80);
          breakables = breakables.filter(b => b.x > cp.x);
          if (cp.keycard) pickups = pickups.filter(pk => pk.kind !== 'keycard');
          cam = clamp(Math.round(P.x - W * 0.42), 0, LW - W);
          floatText('BACK TO WORK', P.x, P.y - 60, '#3cff8a');
        }
      }
      return;
    case 'clear':
      updateEffects(dt);
      if (modeT > 2.5 || (IN.start() && modeT > 0.8)) {
        const s = P.score;
        enterLevel(Math.min(levelIdx + 1, LEVELS.length - 1), true);
        P.score = s; scoreAtStart = s;
      }
      return;
    case 'rescue':
      updateRescue(dt);
      return;
    case 'studio':
      if ((IN.start() && modeT > 1) || modeT > STUDIO_TIME) { mode = 'credits'; modeT = 0; }
      return;
    case 'howto':
      if (IN.start() && modeT > 0.4) enterLevel(startLevel, true);
      return;
    case 'credits':
      if ((IN.start() && modeT > 0.5) || modeT > creditsDuration()) { mode = 'message'; modeT = 0; }
      return;
    case 'message':
      if ((IN.start() && modeT > 1.5) || modeT > 7) { mode = 'theend'; modeT = 0; }
      return;
    case 'theend':
      if (IN.start() && modeT > 1.5) finishRun();
      return;
    case 'entry':
      if (entry.confirm) updateConfirm(); else updateEntry();
      return;
    case 'scores':
      if (IN.start() && modeT > 0.8) { mode = 'title'; confetti = false; buildLevel(0); resetPlayer(); cam = 0; ceo = null; }
      return;
  }
  // play
  if (IN.pause()) { mode = 'pause'; return; }
  if (slowmo > 0) { slowmo -= dt; dt *= 0.35; } // the final blow plays in slow motion
  if (hitstop > 0) { hitstop -= dt; return; }
  updateDrips(dt);
  if (ceo) ceo.at += dt * 1000;
  updatePlayer(dt);
  updateCheckpoint();
  for (const r of robots) r.update(dt);
  robots = robots.filter(r => !r.gone);
  for (const m of memos) m.update(dt);
  memos = memos.filter(m => !m.dead);
  if (arena && !arena.locked && P.x > arena.x0 + 40) {
    arena.locked = true;
    solids.push({ x: arena.x0 - 16, y: 0, w: 16, h: H });
    if (arena.type === 'clone') {
      boss = new CloneBoss(arena.bossTx * T);
      floatText('ACCESS GRANTED: THOM.EXE', arena.x0 + W / 2, 60, '#ff3c5a');
    } else {
      boss = new Boss(arena.bossTx * T);
      floatText('THE AI CONSULTANT WILL SEE YOU NOW', arena.x0 + W / 2, 60, '#ffd23c');
    }
  }
  if (boss) boss.update(dt);
  updateEffects(dt);
  cam = arena && arena.locked ? arena.x0 : clamp(Math.round(P.x - W * 0.42), 0, LW - W);
}

// ------------------------------------------------------------ rendering
function drawHUD() {
  ctx.fillStyle = 'rgba(14,20,36,0.82)';
  ctx.fillRect(4, 4, 86, 31);
  text('JOB SECURITY', 8, 7, '#fffaf2');
  // rage fills as job security drains; half = roundhouse ready, full = windmill ready
  const full = P.rage >= RAGE_MAX, half = P.rage >= RAGE_MAX / 2, blink = Math.floor(clock * 6) % 2 === 0;
  text('RAGE', 8, 24, full && blink ? '#ffd23c' : '#ff9a3c');
  ctx.fillStyle = '#3e465e'; ctx.fillRect(28, 25, 58, 5);
  ctx.fillStyle = full ? (blink ? '#ffd23c' : '#ff3c5a') : '#ff9a3c';
  ctx.fillRect(28, 25, Math.round(58 * P.rage / RAGE_MAX), 5);
  ctx.fillStyle = '#fffaf2'; ctx.fillRect(28 + 29, 24, 1, 7); // half-way mark: roundhouse
  if (full && mode === 'play' && !P.windmill) text(TOUCH ? 'TAP RAGE: WINDMILL!' : 'PRESS V: WINDMILL!', 8, 38, blink ? '#ffd23c' : '#ff9a3c');
  else if (half && mode === 'play' && !P.windmill) text(TOUCH ? 'TAP RAGE: ROUNDHOUSE' : 'PRESS V: ROUNDHOUSE', 8, 38, '#ff9a3c');
  for (let i = 0; i < P.maxHp; i++) {
    ctx.fillStyle = i < P.hp ? '#ec1846' : '#3e465e';
    ctx.fillRect(8 + i * 16, 15, 14, 5);
    if (i < P.hp) { ctx.fillStyle = '#ff6f8e'; ctx.fillRect(8 + i * 16, 15, 14, 1); }
  }
  if (P.keycard) drawPiece(ctx, 'pickup_keycard', 92, 6);
  ctx.fillStyle = 'rgba(14,20,36,0.82)';
  ctx.fillRect(W - 90, 4, 86, 20);
  text(level.world || level.name, W - 8, 7, '#7fd4ff', 1, 'right');
  text(String(P.score).padStart(7, '0'), W - 8, 15, '#ffd23c', 1, 'right');
  if (boss && !boss.dead && boss.state !== 'intro') {
    ctx.fillStyle = 'rgba(14,20,36,0.85)';
    ctx.fillRect(W / 2 - 92, H - 22, 184, 16);
    text(boss.title, W / 2, H - 19, '#ffd23c', 1, 'center');
    ctx.fillStyle = '#3e465e'; ctx.fillRect(W / 2 - 86, H - 12, 172, 4);
    ctx.fillStyle = boss.phase2 ? '#ff3c5a' : '#ec1846'; ctx.fillRect(W / 2 - 86, H - 12, Math.round(172 * boss.hp / boss.maxHp), 4);
  }
  if (MUSIC.muted) text('MUTED', W - 8, 28, '#a9b2cc', 1, 'right');
  if (P.combo >= 2 && P.comboT > 0) {
    const s = P.combo >= 10 ? 3 : 2;
    text(P.combo + ' HITS', 8, 48, P.combo >= 5 ? '#ff6f8e' : '#ffd23c', s);
    ctx.fillStyle = '#3e465e'; ctx.fillRect(8, 50 + s * 6, 40, 2);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(8, 50 + s * 6, Math.round(40 * P.comboT / COMBO_WINDOW), 2);
  }
}

function drawWorld() {
  const farCam = Math.round(cam * farF), tick = clock * 1000;
  if (bgSky) ctx.drawImage(bgSky, Math.round(cam * SKY_F), 0, W, H, 0, 0, W, H);
  ctx.drawImage(bgFar, farCam, 0, W, H, 0, 0, W, H);
  drawCodeRain(farCam);
  for (const d of animDecor) { // far-layer animations (the dim ones belong to the back wall)
    if (!d.dim || d.x + 96 < farCam || d.x > farCam + W) continue;
    const p = piece(d.a);
    let [fa, fb] = [d.a, d.b];
    if (fa === 'board_screen_a' && boss && boss.dead && boss.t > 0.8) [fa, fb] = ['board_screen_sad_a', 'board_screen_sad_b']; // the AI is sad now
    drawPiece(ctx, Math.floor(tick / d.period) % 2 ? fb : fa, d.x - farCam, d.y);
    ctx.fillStyle = BACKDROP_HAZE; ctx.fillRect(d.x - farCam, d.y, p.w, p.h);
  }
  ctx.drawImage(bg, cam, 0, W, H, 0, 0, W, H);
  drawFloorSeams();
  for (const d of animDecor) {
    if (d.dim || d.x + 96 < cam || d.x > cam + W) continue;
    drawPiece(ctx, Math.floor(tick / d.period) % 2 ? d.b : d.a, d.x - cam, d.y);
  }
  drawCheckpoint();
  drawBreakables();
  for (const pk of pickups) {
    if (pk.taken) continue;
    drawPiece(ctx, 'pickup_' + pk.kind, pk.x - cam, pk.y + Math.round(Math.sin(clock * 4 + pk.phase) * 2));
  }
}

function overlay(alpha) { ctx.fillStyle = `rgba(11,15,28,${alpha})`; ctx.fillRect(0, 0, W, H); }

// "A KEITH JETER GAME" then the GREYVOTH STUDIOS card, before the credits roll.
const STUDIO_TIME = 7.4;
function drawStudio() {
  drawStars();
  const fade = (t0, t1) => clamp(Math.min((modeT - t0) / 0.7, (t1 - modeT) / 0.7), 0, 1);
  let a = fade(0.3, 3.4);
  if (a > 0) {
    ctx.save(); ctx.globalAlpha = a;
    text('A KEITH JETER GAME', W / 2, H / 2 - 6, '#fffaf2', 2, 'center', null);
    ctx.restore();
  }
  a = fade(3.8, STUDIO_TIME);
  if (a > 0) {
    ctx.save(); ctx.globalAlpha = a;
    const cx = W / 2, cy = H / 2 - 30;
    ctx.fillStyle = '#ec1846'; // emblem: a red diamond with a G
    ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx + 22, cy); ctx.lineTo(cx, cy + 22); ctx.lineTo(cx - 22, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b0f1c';
    ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.lineTo(cx + 18, cy); ctx.lineTo(cx, cy + 18); ctx.lineTo(cx - 18, cy); ctx.closePath(); ctx.fill();
    text('G', cx + 1, cy - 9, '#ffd23c', 3, 'center', null);
    text('GREYVOTH STUDIOS', cx, cy + 34, '#fffaf2', 2, 'center', null);
    ctx.restore();
  }
}
// How to play, shown before Office World.
function drawHowTo() {
  drawStars();
  text('HOW TO PLAY', W / 2, 14, '#ffd23c', 2, 'center', null);
  const rows = TOUCH ? [
    ['MOVE', 'D-PAD'], ['JUMP', 'JUMP'], ['PUNCH  X3 FOR A COMBO', 'PUNCH'], ['KICK   X3 FOR A COMBO', 'KICK'],
    ['CROUCH / LOW ATTACKS', 'D-PAD DOWN'], ['DODGE ROLL', 'DOUBLE-TAP LEFT/RIGHT'],
    ['GRAB A REELING ROBOT', 'WALK INTO IT'], ['  KNEE / THROW', 'PUNCH / KICK'],
    ['RAGE  HALF / FULL BAR', 'RAGE: ROUNDHOUSE / WINDMILL'], ['TAKE THE ELEVATOR', 'D-PAD UP'],
  ] : [
    ['MOVE', 'ARROWS'], ['JUMP', 'SPACE'], ['PUNCH  X3 FOR A COMBO', 'Z'], ['KICK   X3 FOR A COMBO', 'X'],
    ['CROUCH / LOW ATTACKS', 'DOWN'], ['DODGE ROLL', 'DOUBLE-TAP LEFT/RIGHT'],
    ['GRAB A REELING ROBOT', 'WALK INTO IT'], ['  KNEE / THROW', 'Z / X'],
    ['RAGE  HALF / FULL BAR', 'V: ROUNDHOUSE / WINDMILL'], ['TAKE THE ELEVATOR', 'UP'],
  ];
  rows.forEach(([what, key], i) => {
    const y = 42 + i * 14;
    text(what, 30, y, '#a9b2cc', 1, 'left', null);
    text(key, W - 30, y, '#fffaf2', 1, 'right', null);
  });
  text('CLOCK IN AT THE PUNCH CLOCK: IT IS YOUR CHECKPOINT', W / 2, 186, '#3cff8a', 1, 'center', null);
  if (Math.floor(clock * 2) % 2 === 0) text(TOUCH ? 'TAP TO START' : 'PRESS ENTER', W / 2, 202, '#ffd23c', 1, 'center', null);
}
function render() {
  if (mode === 'crawl') { drawCrawl(); return; }
  if (mode === 'studio') { drawStudio(); return; }
  if (mode === 'howto') { drawHowTo(); return; }
  if (mode === 'credits') {
    drawStars();
    let y = Math.round(H + 10 - modeT * 20);
    for (const c of STORY.credits) {
      if (!c.length) { y += 12; continue; }
      const [scale, color, h] = CREDIT_STYLE[c[0]];
      if (y > -20 && y < H + 20) text(c[1], W / 2, y, color, scale, 'center', null);
      y += h;
    }
    text(TOUCH ? 'TAP: SKIP' : 'ENTER: SKIP', W - 6, H - 10, '#4a5068', 1, 'right', null);
    return;
  }
  if (mode === 'message') {
    drawStars();
    ctx.globalAlpha = clamp(modeT / 1.5, 0, 1);
    const lines = wrapWords(STORY.finalMessage.toUpperCase(), 22);
    lines.forEach((ln, i) => text(ln, W / 2, H / 2 - lines.length * 9 + i * 18, '#fffaf2', 2, 'center', null));
    ctx.globalAlpha = 1;
    return;
  }
  if (mode === 'entry') {
    drawStars();
    text('NEW HIGH SCORE!', W / 2, 30, '#ffd23c', 3, 'center', null);
    text(String(P.score).padStart(7, '0'), W / 2, 62, '#7fd4ff', 2, 'center', null);
    text('ENTER YOUR NAME', W / 2, 92, '#fffaf2', 1, 'center', null);
    const x0 = W / 2 - NAME_LEN * 10;
    entry.chars.forEach((ch, i) => {
      const x = x0 + i * 20;
      ctx.fillStyle = i === entry.cursor && Math.floor(clock * 4) % 2 === 0 ? '#ffd23c' : '#3e465e';
      ctx.fillRect(x, 128, 14, 2);
      text(ch, x + 2, 110, '#fffaf2', 3, 'left', null);
    });
    text(TOUCH ? 'PAD: PICK LETTERS   TAP SCREEN: DONE' : 'TYPE YOUR NAME (OR USE ARROWS)   ENTER: DONE', W / 2, 150, '#a9b2cc', 1, 'center', null);
    if (entry.confirm) {
      const name = entry.chars.join('').trim() || 'THOM';
      ctx.fillStyle = 'rgba(5,7,13,0.92)'; ctx.fillRect(W / 2 - 100, 70, 200, 76);
      ctx.fillStyle = '#ffd23c'; ctx.fillRect(W / 2 - 100, 70, 200, 1); ctx.fillRect(W / 2 - 100, 145, 200, 1);
      ctx.fillRect(W / 2 - 100, 70, 1, 76); ctx.fillRect(W / 2 + 99, 70, 1, 76);
      text('ARE YOU SURE?', W / 2, 80, '#ffd23c', 2, 'center', null);
      text(name, W / 2, 100, '#fffaf2', 2, 'center', null);
      text((entry.yes ? '> YES <' : '  YES  ') + '      ' + (entry.yes ? '  NO  ' : '> NO <'), W / 2, 124, '#fffaf2', 1, 'center', null);
      text(TOUCH ? 'PAD: CHOOSE   TAP SCREEN: OK' : 'ARROWS: CHOOSE   ENTER: OK', W / 2, 136, '#a9b2cc', 1, 'center', null);
    }
    return;
  }
  if (mode === 'scores') {
    drawStars();
    drawScoreTable(30, newScoreIdx);
    if (modeT > 0.8) text(PROMPT, W / 2, 196, '#fffaf2', 1, 'center', null);
    return;
  }
  if (mode === 'theend') {
    drawStars();
    text('THE END', W / 2, 54, '#ffd23c', 4, 'center', null);
    text(endingGood ? 'GOOD ENDING' : 'BAD ENDING', W / 2, 96, endingGood ? '#3cff8a' : '#ff3c5a', 2, 'center', null);
    text('FINAL SCORE ' + String(P.score).padStart(7, '0'), W / 2, 124, '#7fd4ff', 1, 'center', null);
    if (!endingGood) text('BEAT THE AI CONSULTANT TO SAVE EVERYONE.', W / 2, 140, '#a9b2cc', 1, 'center', null);
    if (modeT > 1.5) text(PROMPT, W / 2, 170, '#fffaf2', 1, 'center', null);
    return;
  }
  ctx.save();
  if (shake > 0) ctx.translate(Math.round(rand(-shake, shake)), Math.round(rand(-shake, shake)));
  drawWorld();
  if (mode !== 'title') {
    if (ceo) drawSprite('ceo', frameAt(A.ceo.anims[ceo.anim], ceo.at, true), ceo.x - cam, FLOOR, ceo.face);
    if (boss) boss.draw();
    for (const r of robots) r.draw();
    drawPlayer();
    for (const m of memos) m.draw();
  }
  for (const p of particles) { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - cam), Math.round(p.y), p.size || 1, p.size || 1); }
  for (const d of drips) { ctx.fillStyle = '#9ad070'; ctx.fillRect(Math.round(d.x - cam), Math.round(d.y), 1, 2); }
  if (mode === 'play' && boss && boss.dead && boss instanceof Boss && boss.t > 0.6) {
    const k = Math.min(1, (boss.t - 0.6) * 2), colors = ['#ffd23c', '#ff6f8e', '#3cffe0', '#fffaf2'];
    text('MEETING ADJOURNED!', W / 2 + Math.round((1 - k) * W), 56, colors[Math.floor(clock * 8) % 4], 3, 'center');
  }
  for (const t of texts) text(t.s, Math.round(t.x - cam), Math.round(t.y), t.c, 1, 'center');
  syncExit();
  if (mode === 'play' && exitZone && overlap(bodyBox(P), exitZone)) {
    text(P.keycard || !level.keycard ? 'UP: TAKE ELEVATOR' : 'LOCKED - FIND THE KEYCARD', exitZone.x + 26 - cam, exitZone.y - 12, '#fffaf2', 1, 'center');
  }
  ctx.restore();

  if (mode === 'settings' && settingsFrom === 'title') { overlay(0.85); drawSettings(); return; }
  if (mode === 'title' && Math.floor(clock / 7) % 3 === 2) {
    overlay(0.8);
    drawScoreTable(26, -1);
    if (Math.floor(clock * 2) % 2 === 0) text(PROMPT, W / 2, 196, '#ffd23c', 1, 'center');
    return;
  }
  if (mode === 'title') {
    ctx.fillStyle = 'rgba(11,15,28,0.55)'; ctx.fillRect(0, 0, W, FLOOR); // must end where the level's backdrop haze ends
    text('HI SCORE: ' + highScores[0].name + ' ' + String(highScores[0].score).padStart(7, '0'), W - 8, 8, '#ffd23c', 1, 'right');
    text('AI BORED', W / 2, 34, '#fffaf2', 5, 'center');
    text('MEETING', W / 2, 64, '#ec1846', 5, 'center');
    text('THE AI IS TAKING YOUR JOB. TAKE IT BACK.', W / 2, 100, '#7fd4ff', 1, 'center');
    drawSprite('hero', frameAt(A.hero.anims.idle, P.at, true), W / 2 - 34, FLOOR, 1);
    drawSprite('robot', frameAt(A.robot.anims.move, P.at, true), W / 2 + 34, FLOOR, -1);
    if (Math.floor(clock * 2) % 2 === 0) text(PROMPT, W / 2, 176, '#ffd23c', 1, 'center');
    const help1 = TOUCH ? 'D-PAD TO MOVE    TAP JUMP, PUNCH AND KICK' : 'ARROWS MOVE  Z PUNCH  X KICK  SPACE JUMP  P PAUSE  M MUTE';
    const help2 = TOUCH ? 'GEAR BUTTON: SETTINGS AND LEVEL WARP' : 'O: SETTINGS AND LEVEL WARP';
    const pw = Math.max(measureText(help1, 1), measureText(help2, 1)) + 16; // black panel with padding behind the directions
    ctx.fillStyle = '#05070d'; ctx.fillRect(Math.round(W / 2 - pw / 2), 190, Math.round(pw), 24);
    text(help1, W / 2, 196, '#ffffff', 1, 'center');
    text(help2, W / 2, 206, '#a9b2cc', 1, 'center');
    return;
  }
  drawHUD();
  if (mode === 'play' && modeT < 4 && levelIdx === 0 && P.x < 260) {
    text('GET THE KEYCARD. REACH THE ELEVATOR.', W / 2, 190, '#fffaf2', 1, 'center');
  }
  if (mode === 'tally') drawTally();
  if (mode === 'settings') drawSettings();
  if (flashT > 0) { ctx.fillStyle = `rgba(255,255,255,${flashT.toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
  if (mode === 'rescue' && rescue.arrived && rescue.line >= 0) {
    const [who, line] = STORY.rescue[rescue.line];
    ctx.fillStyle = 'rgba(11,15,28,0.9)'; ctx.fillRect(8, H - 46, W - 16, 38);
    ctx.fillStyle = '#3e465e'; ctx.fillRect(8, H - 46, W - 16, 1);
    text(who, 16, H - 40, who === 'THOM' ? '#7fd4ff' : '#ffd23c');
    wrapWords(line, 86).forEach((ln, i) => text(ln, 16, H - 30 + i * 9, '#fffaf2'));
  }
  if (mode === 'pause') {
    overlay(0.6);
    text('PAUSED', W / 2, 80, '#fffaf2', 3, 'center');
    text(TOUCH ? 'TAP TO RESUME    GEAR BUTTON: SETTINGS' : 'P OR ENTER TO RESUME   O: SETTINGS   M: MUTE', W / 2, 110, '#a9b2cc', 1, 'center');
  }
  if (mode === 'over') {
    overlay(0.65);
    text('WE NEED TO DISCUSS', W / 2, 62, '#ec1846', 3, 'center');
    text('YOUR PERFORMANCE.', W / 2, 86, '#ec1846', 3, 'center');
    text(TOUCH ? 'TAP TO TRY AGAIN    PAUSE BUTTON TO GIVE UP' : 'ENTER: TRY AGAIN    ESC: GIVE UP AND SAVE SCORE', W / 2, 124, '#fffaf2', 1, 'center');
  }
  if (mode === 'clear') {
    overlay(0.5);
    text((level.world || level.name) + ' CLEARED', W / 2, 80, '#ffd23c', (level.world || level.name).length > 12 ? 2 : 3, 'center');
    text('GOING UP...', W / 2, 110, '#fffaf2', 1, 'center');
  }
}

function resize() {
  // desktop: crisp whole-number scaling; touch: fill the screen
  let s = TOUCH ? Math.min(innerWidth / W, innerHeight / H) : Math.min((innerWidth - 16) / W, (innerHeight - 60) / H);
  if (!TOUCH) s = Math.max(1, Math.floor(s));
  canvas.style.width = Math.round(W * s) + 'px';
  canvas.style.height = Math.round(H * s) + 'px';
}
addEventListener('resize', resize);

let last = 0, acc = 0;
const STEP = 1 / 60;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  while (acc >= STEP) {
    update(STEP);
    for (const k in pressed) delete pressed[k];
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}

loadImages(() => {
  resize();
  buildLevel(0);
  resetPlayer();
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
});
