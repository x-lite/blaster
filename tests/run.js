// Tests for blaster's game logic, run in Node: npm install, then npm test.
// The game files are transpiled with TypeScript and run against stand-ins for the micro:bit APIs
// and the display, with a fake clock that basic.pause() moves on.
const fs = require('fs');
const os = require('os');
const path = require('path');
const ts = require('typescript');
const dir = path.join(__dirname, '..');

const shims = `
function hex(s) { let t = s.raw ? s.raw[0] : s; return Uint8Array.from((t.match(/../g) || []).map(h => parseInt(h, 16))); }
let now = 0, joyX = 0, joyY = 0, shown = [], cleared = 0, renders = 0, handlers = {};
const input = { runningTime: () => now, onButtonPressed: (b, h) => { handlers[b] = h; } };
const Button = { A: 'A', B: 'B' };
const basic = { pause: ms => { now += ms; }, clearScreen: () => { cleared++; }, showLeds: (s) => { shown.push('leds'); } };
const led = { plot() {}, unplot() {} };
Math.idiv = (a, b) => (a / b) | 0;
const DISPLAY_HEIGHT = 24, DISPLAY_WIDTH = 32, MAX_X = 31, MAX_Y = 23;
let _BOUNDS = [0, 0, MAX_X, MAX_Y];
const Display = { gameOvers: 0, wins: 0, intros: 0, lastStep: -1, showGameOver() { this.gameOvers++; }, showWin() { this.wins++; }, showIntro(step) { this.intros++; this.lastStep = step; }, render(sprites) { renders++; sprites.forEach(s => s.getBitmap()); } };
const Joystick = { getX: () => joyX, getY: () => joyY };
let seed = 1;
function rand() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; }
function getRandomIntInclusive(min, max) { min = Math.ceil(min); max = Math.floor(max); return Math.floor(rand() * (max - min + 1) + min); }
`;
// display.ts and main.ts need the real hardware: the stand-ins above replace them
const files = ['bitmaps.ts', 'sprite.ts', 'spriteManager.ts', 'gameManager.ts', 'levels.ts', 'level1.ts', 'goodies.ts', 'baddies.ts'];
const src = shims + files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const js = ts.transpile(src, { target: ts.ScriptTarget.ES2019 });

const tests = `
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  (' + detail + ')' : '')); if (!ok) failures++; }
const tickAt = (delta, joyX) => ({ _delta: delta, _joystickData: { _x: joyX || 0, _y: 0, _aPressed: false, _bPressed: false }, _collisions: [] });
function tracker() { return new SpriteManager(); }
function spr(x, y, w, h, opts) {
  opts = opts || {};
  let img = []; for (let r = 0; r < h; r++) { let row = []; for (let c = 0; c < w; c++) row.push(1); img.push(row); }
  let t = opts.tracker || tracker();
  let s = opts.round ? new LazerRound('s', x, y, opts.vx || 0, img, opts.health || 5, opts.speed || 60, t)
                     : new Grafix.Sprite('s', x, y, opts.vx || 0, opts.vy || 0, img, img, opts.health || 5, opts.bounds || [0, 0, 31, 23], opts.speed || 60, t);
  t.newSprite(s);
  return s;
}
const gm0 = new GameManager();
const overlap = (a, b) => gm0.spritesOverlap(a, b);

// 1. Collisions
{
  let a = spr(0, 5, 3, 3), b = spr(3, 5, 3, 3);
  check('side by side, not touching pixels: no collision', !overlap(a, b));
  b._pX = 2; b._lastX = 2;
  check('sharing a column: collision', overlap(a, b));
  let c = spr(5, 0, 3, 3), d = spr(5, 3, 3, 3);
  check('one above the other: no collision', !overlap(c, d));
  let p = spr(10, 8, 1, 1), q = spr(11, 8, 1, 1);
  p._pX = 11; q._pX = 10;  // both moved one step towards each other
  check('bullets that swap places: collision', overlap(p, q));
  let r = spr(10, 8, 1, 1), u = spr(14, 8, 1, 1);
  r._pX = 11; u._pX = 13;
  check('bullets closing but not yet met: no collision', !overlap(r, u));
  let v = spr(10, 8, 1, 1), w = spr(11, 9, 1, 1);
  v._pX = 11; w._pX = 10;
  check('bullets that swap x on different rows: no collision', !overlap(v, w));
}

// 2. Bounce reaches the last column
{
  let s = spr(25, 5, 3, 3, { vx: 1 });
  let maxRight = 0;
  for (let i = 0; i < 20; i++) { s.doMove(null); maxRight = Math.max(maxRight, s._pX + s._width - 1); }
  check('bouncing sprite reaches column 31 and no further', maxRight == 31, 'rightmost pixel ' + maxRight);
  let t = spr(5, 18, 3, 3, { vy: 1 });
  let maxTop = 0;
  for (let i = 0; i < 20; i++) { t.doMove(null); maxTop = Math.max(maxTop, t._pY + t._height - 1); }
  check('bouncing sprite reaches row 23 and no further', maxTop == 23, 'top pixel ' + maxTop);
}

// 3. Hit flash is timed, not counted in renders
{
  now = 1000;
  let s = spr(5, 5, 3, 3, { health: 5 });
  s.boom(1);
  let flashing = true;
  for (let i = 0; i < 10; i++) flashing = flashing && s.getBitmap() === s._hitBitmap;
  check('hit bitmap survives any number of draws', flashing);
  now += 249; check('still flashing at 249 ms', s.getBitmap() === s._hitBitmap);
  now += 1;   check('back to normal at 250 ms', s.getBitmap() === s._bitmap);
  check('health went down by the hit', s._health == 4);
}

// 4. Dying: flash, then removed; no more collisions meanwhile
{
  now = 5000;
  let t = tracker();
  let s = spr(5, 5, 3, 3, { health: 1, tracker: t });
  let tick = { _delta: 0, _joystickData: null, _collisions: [] };
  s.boom(1);
  check('out of health: dying, not yet gone', s._isDying && s._isAlive && t.getAll().length == 1);
  check('dying sprite cannot collide', !s.canCollide());
  s.boom(1); check('a dying sprite ignores more hits', s._health == 0);
  now += 100; s.tick(tick);
  check('still there during the flash', s._isAlive && t.getAll().length == 1);
  now += 200; s.tick(tick);
  check('gone after the flash', !s._isAlive && t.getAll().length == 0);
  let r = spr(5, 5, 1, 1, { health: 1, round: true, tracker: t });
  r.boom(1);
  check('a spent bullet vanishes at once', !r._isAlive && t.getAll().length == 0);
}

// 5. Whole games
function play(bot, frames) {
  now = 0; shown = []; seed = bot.seed;
  let gm = new GameManager();
  handlers['A'](); gm.nextIteration();   // fire: leave the opening screen
  for (let f = 0; f < frames && !gm._endShown; f++) {
    bot.step(gm);
    gm.nextIteration();
  }
  let extra = shown.length;
  for (let f = 0; f < 50; f++) gm.nextIteration();
  return { gm, shown, frames: now / 50, extraFaces: shown.length - extra };
}
const idle = { seed: 7, step(gm) { joyX = 0; joyY = rand() < 0.3 ? (rand() < 0.5 ? 1 : -1) : 0; } };
let lost = play(idle, 40000);
check('a player who never fires loses', lost.gm._endShown, 'after ' + Math.round(lost.frames) + ' frames');
check('nothing on the micro:bit LEDs when lost', lost.shown.length == 0);
check('losing writes GAME OVER on the matrices once', Display.gameOvers == 1 && Display.wins == 0);
check('after losing, the level says failed', lost.gm._levelManager.getLevel().isFailed());

// Win path: knock out each enemy in turn (no bot skill needed), check the level moves on and ends with YOU WIN!
let won = (function () {
  now = 0; shown = []; seed = 3; joyX = 0; joyY = 0;
  let gm = new GameManager();
  handlers['A'](); gm.nextIteration();   // fire: leave the opening screen
  let stages = [];
  Display.gameOvers = 0;
  for (let f = 0; f < 2000 && !gm._endShown; f++) {
    let lvl = gm._levelManager.getLevel();
    lvl._goody._health = 100;               // keep the player alive
    if (lvl._baddy.canCollide()) lvl._baddy.boom(100);
    gm.nextIteration();
    if (stages[stages.length - 1] !== lvl._levelStage) stages.push(lvl._levelStage);
  }
  return { gm, shown, stages, kills: gm._levelManager.getLevel()._baddiesKilled };
})();
check('killing 5 raiders brings the Bomb Bomb, killing it wins', won.stages.join() == '1,2,3', 'stages ' + won.stages.join('>') + ', kills ' + won.kills);
for (let f = 0; f < 50; f++) won.gm.nextIteration();
check('winning writes YOU WIN! on the matrices once', Display.wins == 1 && Display.gameOvers == 0, Display.wins + ' wins, ' + Display.gameOvers + ' game overs');

// 6. Opening screen
{
  now = 0; Display.intros = 0;
  let gm = new GameManager();
  for (let f = 0; f < 100; f++) gm.nextIteration();
  let lvl = gm._levelManager.getLevel();
  check('the opening screen shows until fire is pressed', Display.intros == 100 && !gm._started && Display.lastStep == 99);
  check('nothing moves while it shows', lvl._baddy._pX == lvl._baddy._lastX && gm._goodyManager.getAll().length == 1);
  handlers['A'](); gm.nextIteration();
  check('fire starts the game', gm._started && Display.intros == 100);
  check('the start press does not fire a shot', gm._goodyManager.getAll().length == 1);
  handlers['A'](); gm.nextIteration();
  check('the next press fires', gm._goodyManager.getAll().length == 2);
}

// 7. B goes back to the opening screen
{
  won.gm._buttonBPressed = true;   // handlers[] now belong to the last GameManager built
  won.gm.nextIteration();
  let lvl = won.gm._levelManager.getLevel();
  check('B after the end resets the level', !lvl.isComplete() && !lvl.isFailed() && !won.gm._endShown);
  Display.intros = 0; won.gm.nextIteration();
  check('B after the end goes back to the opening screen', !won.gm._started && Display.intros == 1);
}

// 8. Speed is set in ms per step, whatever the frame time
{
  const kinds = [
    ['player bullet', () => new LazerRound('b', 0, 5, 1, bullet, 1, BULLET_MS_PER_STEP, tracker()), BULLET_MS_PER_STEP, 0],
    ['raider', () => new Raider('r', 20, 5, -1, 1, 5, 4, spr(0, 0, 1, 1), tracker()), RAIDER_MS_PER_STEP, 0],
    ['player ship', () => new PlayerShip(0, 5, 10, tracker()), PLAYER_MS_PER_STEP, 1],
    ['bar', () => new LazerRound('v', 31, 0, -1, vBar, 6, VBAR_MS_PER_STEP, tracker()), VBAR_MS_PER_STEP, 0],
  ];
  for (const [name, make, ms, joy] of kinds) {
    const rates = [];
    for (const frame of [40, 50, 60, 75, 100, 150]) {
      const s = make();
      s.canFire = () => false;
      let steps = 0; const move = s.doMove.bind(s); s.doMove = t => { steps++; move(t); };
      for (let t = 0; t < 1800; t += frame) s.tick(tickAt(frame, joy));
      rates.push(steps);
    }
    const want = 1800 / ms;
    check(name + ': ' + Math.round(1000 / ms * 10) / 10 + ' steps a second at any frame time (40 to 150 ms)',
      rates.every(n => Math.abs(n - want) <= 1), 'steps in 1.8 s: ' + rates.join(', ') + '; want ' + want);
  }
  // the same feel as before: at a 60 ms frame, bullets 1 step a frame, raiders every 2nd, the ship every 3rd
  check('at 60 ms frames: bullet, raider and ship step every 1, 2 and 3 frames',
    BULLET_MS_PER_STEP == 60 && RAIDER_MS_PER_STEP == 120 && PLAYER_MS_PER_STEP == 180);
  const s = spr(0, 5, 1, 1, { speed: 60 });
  let steps = 0; s.doMove = () => { steps++; };
  s.tick(tickAt(5000));
  check('a long stall moves a sprite at most ' + Grafix.MAX_STEPS_PER_FRAME + ' steps', steps == Grafix.MAX_STEPS_PER_FRAME, steps + ' steps');
  s.tick(tickAt(30));
  check('and drops the rest of the stall', steps == Grafix.MAX_STEPS_PER_FRAME, steps + ' steps');
}

console.log(failures ? failures + ' FAILED' : 'all passed');
process.exit(failures ? 1 : 0);
`;
const bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'blaster-')), 'bundle.js');
fs.writeFileSync(bundle, js + tests);
require(bundle);
