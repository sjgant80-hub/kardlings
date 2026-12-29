// game/main.js — the page's one entry: opens the board on the glass, runs the clock, and turns presses into plays.
// One control scheme: drag a card to a lane. A tap and a tap, or two keys, do the same.
//
// The I/O shell (a canvas, a clock, a pointer), so not mutation-gated; tools/play-check.mjs plays it in Chrome.
import { pace, PACE, LEAST } from '../src/ladder.mjs';
import { E, boot, seen, play, work, machine } from './engine.js';
import { createScene } from './scene.js';
import { createGL } from './gl.js';
import { createC2D } from './c2d.js';
import { createArt } from './art.js';
import { createSound } from './sound.js';
import { createMatch, infos } from './match.js';
import { createPanels } from './panels.js';
import { nameOf, deptOf, ruleOf } from './words.js';
import { $, sureTaps, cover } from './dom.js';

const ask = new URLSearchParams(location.search), body = document.body, root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || ask.has('calm');
const sound = createSound();

// ── the glass: the graphics card where there is one, a plain canvas where there is not ───────────────────────────────
let glass = null, stage = null, losses = 0;
/** a canvas nothing has been drawn on, in the place of the last one */
function anew() { const c = $('#crystal'), n = c.cloneNode(); n.style.transform = ''; c.replaceWith(n); return n; }
function card() { if (ask.has('canvas')) return; try { glass = createGL($('#crystal'), (m) => work('letters', m), ask.has('gl')); if (!glass) game.why = 'no graphics card to draw with'; } catch (e) { game.why = String(e.message || e); } }
function plain() { glass = createC2D(anew()); }
function glaze() { card(); if (!glass) plain(); hands(); }
/** the card was taken away: a driver started again, or the machine slept. It is asked for again, twice; then the plain canvas plays on */
function again() { glass = null; if (losses++ < 2) { anew(); card(); } if (!glass) plain(); hands(); glass.letters(); }
function hands() { stage = $('#crystal'); game.glass = glass; lit = 0; asked = ask.has('gl'); scene.still = glass.kind === 'canvas'; hold(stage); rung = null; size(); }

const art = createArt({ work: (op, m) => import('./engine.js').then((x) => x.work(op, m)), factsOf: (id) => panels.factsOf(id), infoOf: (id) => infos.get(id) || panels.infoOf(id), makers: () => [E.me.pub, E.man.maker] });
const scene = createScene({ art, sound, calm });
const match = createMatch({ scene, sound, art, over: (r) => (r.attract ? attract() : r.watch ? panels.show('rerun', r.opts.receipt) : panels.over(r)), last: (m) => panels.last(m) });
const panels = createPanels({ scene, sound, art, match, start, home });
const game = { E, scene, match, panels, art, sound, glass, why: '', start, home, times: { boot: performance.now() }, get sharp() { return tempo.sharp; }, get rung() { return rung; } };
window.kardlings = game;                                          // for the console, and for the checks that play it

// ── size, and how sharp to draw: sharpness gives way before smoothness does, and only while that helps (src/ladder.mjs) ─
let tempo = PACE, rung = null, lit = 0, asked = false, dotted = 0, even = false;
/** The board is as many dots as its box on the screen really has: at 125% a window is rarely a whole number of points. Without a
 *  graphics card the browser itself puts the page together dot by dot, and a board that is not one dot for one dot costs it
 *  nearly three times as much. So there it is drawn even with the screen, and stays so: fewer dots would only be slower */
function size() {
  const { width: w, height: h } = $('#crystal').getBoundingClientRect(), bare = Boolean(glass) && glass.kind === 'canvas'; dotted = devicePixelRatio; rung = machine(!bare); const dots = bare ? Math.min(rung.dots, dotted) : rung.dots; even = bare && dots === dotted;
  if (even) tempo = PACE; if (glass) glass.resize(w, h, dots, tempo.sharp); scene.resize(w, h, parseFloat(getComputedStyle($('.side')).right));
  root.style.setProperty('--u', scene.L.u.toFixed(4)); root.style.setProperty('--wide', scene.L.lane.w * 3 + scene.L.lane.gap * 2 + 'px'); const turned = body.classList.contains('tall') !== scene.L.tall; body.classList.toggle('tall', scene.L.tall); body.classList.toggle('low', scene.L.low); match.hud(); match.sized(); if (turned) panels.turned();
}
addEventListener('resize', size);
/** what one whole picture takes the graphics card, in milliseconds. Its own stopwatch says, where the browser lends it; a phone's card draws in tiles, and there its stopwatch is not asked. By the
 *  clock on the wall a processor busy with other work counts too: then a picture is drawn and waited for, twice, and the quicker of the two stands */
const timed = () => (rung.rung === 'laptop' ? glass.spent : undefined);
function toll() { const own = timed(); if (own) return own; const v = scene.list(), one = () => { glass.finish(); const t0 = performance.now(); glass.frame(v); glass.finish(); return performance.now() - t0; }; return Math.min(one(), one()); }
/** A graphics card is asked once, a second and a half in, how long a picture takes it: a slow one gets a softer board at once, and
 *  one that crawls gives way to the plain canvas, which paints only what has changed. A second later the pictures themselves begin
 *  to say. They come late for other reasons too, and a machine busy with other work draws no sooner for a softer board: so the card
 *  is asked again before each step down. A card that is the cause is at work for half the time between two pictures or more, by its
 *  own stopwatch; by the clock on the wall a picture has to FIT between two of the screen's. If not, the board stays as sharp as it is */
const FITS = 13, SLOW = 28, CRAWL = 60;
function govern(dt) {
  if (even || (lit += Math.min(0.25, dt)) < 1.5) return;
  if (!asked) {
    if (timed() === null && lit < 4) return; asked = true; const ms = glass.kind === 'webgl2' ? toll() : 0; game.times.picture = ms;
    if (ms > CRAWL) { game.why = 'a graphics card that takes ' + Math.round(ms) + ' ms a picture'; plain(); hands(); return; }
    if (ms > SLOW) { tempo = { ...PACE, sharp: Math.max(LEAST, Math.sqrt(FITS / ms)) }; return size(); }
  }
  const own = timed(); if (own && tempo.sharp < 1 && own < FITS * 0.6 * tempo.sharp ** 2) { tempo = PACE; return size(); }   // the card has time for every dot again
  if (lit < 2.5 || dt > 0.25) return; const was = tempo, next = pace(was, dt * 1000);                        // a hidden tab and a held one say nothing
  const idle = () => (own ? own * 2 < (was.spent + dt * 1000) / (was.seen + 1) : glass.kind === 'webgl2' && toll() < FITS);
  tempo = next.sharp < was.sharp && idle() ? { ...was, seen: 0, late: 0, spent: 0 } : next; if (tempo.sharp !== was.sharp) size();
}
let last = 0;
/** on an upright phone a card held large lies over the energy, or over End turn: what it covers steps aside while it is read. End turn is back the moment the card is let go or picked */
function aside() {
  const b = scene.L.tall && match.live && scene.phase === 'play' && !scene.drag && scene.hand.includes(scene.hover) ? scene.screenOf(scene.hover) : null, big = b && b.w > scene.L.card.w * 1.4;
  body.classList.toggle('over-power', Boolean(big && b.x < 100 * scene.L.u)); body.classList.toggle('over-end', Boolean(big && !match.held && b.x + b.w > innerWidth - 126));
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || E.away) { last = now; return; } if (dotted !== devicePixelRatio) size();                                      // moved to another screen
  const dt = last ? (now - last) / 1000 : 1 / 60; last = now;
  scene.step(dt); match.tick(); govern(dt); aside();
  if (glass.lost) again();
  try { glass.frame(scene.list()); } catch (e) { if (glass.kind !== 'webgl2' || glass.live) throw e; game.why = String(e.message || e); plain(); hands(); }
  if (glass.live !== false) { game.frames = (game.frames || 0) + 1; if (!game.times.glass) { game.times.glass = performance.now(); body.classList.add('lit'); } }
}

// ── the board behind the title: a real match, both sides played by the same rules ────────────────────────────────────
let rounds = 0;
function attract() { body.classList.remove('playing'); return match.deal({ set: 'telco', words: 'title/' + (Date.now() >> 14) + '/' + rounds++, level: 'sharp', edge: false, mine: [], guest: null, attract: true }); }
function home() { match.quit(); panels.close(); attract(); panels.guard(); }
/** open a match: { set, words, level, edge, mine, guest, rival, teach, mode } */
async function start(opts) {
  sound.start(); panels.close(); body.classList.add('playing'); game.times.press = performance.now();
  const r = await match.deal(opts); if (r === false) return r;                                                                       // another was chosen while this one was being dealt: the table is its own
  if (r !== true) { body.classList.remove('playing'); attract(); } else { game.times.dealt = performance.now(); panels.guard(); } return r;
}

// ── one hand on the board: press, drag, let go ───────────────────────────────────────────────────────────────────────
let down = null;
const where = (e) => { const x = e.clientX, y = e.clientY; scene.pointer = [x, y]; return [x, y]; };
const mine = () => match.live && match.hands && !panels.open, watching = () => match.live && Boolean(match.watch) && !panels.open;
function hold(stage) {
stage.addEventListener('pointerdown', (e) => {
  const [x, y] = where(e); sound.start(); if (e.button) return;
  if (panels.open) { panels.leave(); return; }
  if (watching()) { scene.fast(3.2); return; }                    // a match you watch runs faster while you hold the board
  if (!mine()) return;
  if (scene.busy) { scene.fast(3.2); return; }
  scene.touch = e.pointerType !== 'mouse'; const id = scene.handAt(x, y);
  if (scene.phase === 'keep') { if (id) match.choose(id); return; }
  if (scene.phase !== 'play') return;
  if (id) { down = { id, x, y, at: performance.now(), lifted: false }; stage.setPointerCapture(e.pointerId); if (scene.touch) scene.hover = id; else down.lifted = match.lift(id); return; }
  const lane = scene.laneAt(x, y); if (match.held && lane !== null) { match.toLane(lane); return; }
  const token = scene.tokenAt(x, y); if (token) panels.token(token); else if (match.held) { match.held = null; scene.hover = null; }
});
stage.addEventListener('pointermove', (e) => {
  const [x, y] = where(e); if (!mine()) { stage.style.cursor = ''; return; }
  if (down) {
    if (!down.lifted && scene.touch) {                            // along the hand a finger looks through it; up from it, or out of it, it takes the card. On its side a phone has the lanes close by, so there a shallow pull is a pull
      const h = scene.under(x, y), up = down.y - y, pull = up > Math.abs(down.x - x) * (scene.L.low ? 0.3 : 0.7);
      if (up > (scene.L.low && pull ? 16 : 26) && (pull || !h)) down.lifted = match.lift(scene.hover || down.id); else if (!pull && h && h !== down.id) { scene.hover = down.id = h; Object.assign(down, { x, y, moved: true }); }
    }
    if (down.lifted) match.over(scene.laneAt(x, y)); return;
  }
  const h = scene.busy ? null : scene.handAt(x, y), t = h ? null : scene.tokenAt(x, y);
  if (h && h !== scene.hover) sound.play('over'); if (!match.held || h) scene.hover = h || t; stage.style.cursor = h || t ? 'pointer' : '';
});
const release = (e) => {
  scene.fast(1); if (!down) return; const [x, y] = where(e), d = down; down = null;
  const still = !d.moved && Math.hypot(x - d.x, y - d.y) < 9 && performance.now() - d.at < 420;
  if (d.lifted) { if (still) { match.letGo(null); match.choose(d.id); } else match.letGo(scene.laneAt(x, y)); } else if (still) match.choose(d.id);
};
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', () => { scene.fast(1); if (down && down.lifted) match.letGo(null); down = null; });
stage.addEventListener('pointerleave', () => { if (!down && !match.held) scene.hover = null; });
stage.addEventListener('contextmenu', (e) => { e.preventDefault(); if (down && down.lifted) { match.letGo(null); down = null; } });
}

addEventListener('keydown', (e) => {
  if (E.away) return; if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === 'escape') { e.preventDefault(); if (panels.open) panels.leave(); else if (match.held) { match.held = null; scene.hover = null; } else if (scene.drag) { match.letGo(null); down = null; } else panels.show('menu'); return; }
  if (k === 'm') { panels.sound(); return; }
  if (!mine()) { if ((k === 'enter' || k === ' ') && !panels.open && !watching() && e.target === body) $('#play').click(); return; }
  if (scene.phase === 'keep') { if (/^[1-9]$/.test(k) && scene.hand[k - 1]) match.choose(scene.hand[k - 1]); else if (k === 'e') $('#keep').click(); return; }
  if (k === 'e') match.end(); else if (k === 'h') { match.opts.teach = true; match.hint(); } else if (match.held && /^[1-3]$/.test(k)) match.toLane(+k - 1); else if (/^[1-9]$/.test(k) && scene.hand[k - 1]) match.choose(scene.hand[k - 1]);
});
sureTaps();
$('#end').addEventListener('click', () => match.end());
$('#keep').addEventListener('click', () => match.keep([...scene.swap]));

// ── open ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const wait = (ms) => new Promise((go) => { setTimeout(go, ms); });
const painted = Promise.race([new Promise((go) => { requestAnimationFrame(() => setTimeout(go)); }), wait(400)]);   // a tab opened behind another never draws
const fonts = Promise.all(['700 62px "JetBrains Mono"', '600 14px "JetBrains Mono"', '700 29px "Hanken Grotesk"', '500 19px "Hanken Grotesk"', 'italic 500 60px "Fraunces"'].map((f) => document.fonts.load(f))).catch(() => {});
E.tell = (s) => match.say(s, true); E.moved = (ids) => { cover(!ids, seen); if (ids) panels.moved(ids); };
game.ready = (async () => {
  play('warm', { set: 'telco' }); const opened = boot(); size();                    // the records and the state load while the title paints
  await painted; glaze(); sound.open(); requestAnimationFrame(frame); Promise.race([fonts, wait(1500)]).then(() => { glass.letters(); art.freshAll(); });
  await opened; sound.set(E.st.play.sound); panels.ready(); game.times.ready = performance.now(); body.classList.add('open');
  if (window.early) { body.classList.remove('early'); $('#play').textContent = 'PLAY'; if (!/^#(match|guild)/.test(location.hash)) { panels.play(); return true; } }   // PLAY was pressed before the game was here
  const mineFirst = panels.prepare(); if (!(await panels.link(location.hash))) { await mineFirst; if (!match.live) attract(); }   // your own match is made ready before the one that plays itself behind the title
  return true;
})();
game.ready.catch((e) => { game.failed = String(e.message || e); match.say(game.failed, true); });
/** Play with the network off after one visit: the files are kept once the board is up, the larger records a little later. After a release
 *  the new copy takes over when it is whole, and only at the word of a page of its own version (sw.js) */
async function keepOffline() {
  await game.ready; await wait(2000); const r = await navigator.serviceWorker.register('sw.js'), mine = $('meta[name="version"]').content; await r.update().catch(() => {});
  const next = r.installing || r.waiting; if (next) await new Promise((go, no) => { const on = () => { if (next.state === 'installed') next.postMessage('take over ' + mine); else if (next.state === 'activated') go(); else if (next.state === 'redundant') no(next.state); }; next.addEventListener('statechange', on); on(); });
  game.kept = true; r.active.postMessage('whole'); if (!rung.ahead) return; await wait(15000); r.active.postMessage('later');
}
if ('serviceWorker' in navigator && !ask.has('nosw')) keepOffline().catch(() => {});
export { nameOf, deptOf, ruleOf };
