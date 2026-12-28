// tools/fps.mjs — FRAMES A SECOND AT EVERY BOARD SIZE, on this machine, in Google Chrome: with its graphics card, and in a
// Chrome that has none at all (--disable-gpu), where the page itself chooses the plain canvas.
//
// At each size a match is dealt and played to turn 5 at its own pace, so the lanes and the hand are full. Then:
//   rest    the board left alone for 5 s. The card draws it all the same, one picture a refresh, so 60 is the most.
//           Without a card nothing has changed, so nothing is drawn: `still` counts the pieces put down in 30 pictures
//           once the board has come to rest
//   carry   a card picked up and carried back and forth over the three lanes for 5 s, by a mouse or a finger
//   clash   a whole end of turn: the foe's cards, the trades, the lights, the lanes counting
//   burst   120 whole pictures of a card being carried, at full sharpness, back to back and waited for: the middle of three
//   sharp   how sharp the game was drawing (1 = every pixel; it lowers this before it lets a frame go late)
//
//   node tools/fps.mjs              → data/game/fps.json
//   node tools/fps.mjs --busy       only the rows of that record that began on a busy machine, measured again in their places
//   node tools/fps.mjs --only 1600x900 --dry
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { openChrome, serve, ROOT, sleep, CARD, NONE } from './chrome.mjs';

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] || ''; }, only = arg('only'), phone = { w: 390, h: 844, scale: 3, touch: true };
const SIZES = [
  { name: '1280 × 720', w: 1280, h: 720 }, { name: '1366 × 768', w: 1366, h: 768 }, { name: '1600 × 900', w: 1600, h: 900 }, { name: '1920 × 1080', w: 1920, h: 1080 }, { name: '2560 × 1440', w: 2560, h: 1440 }, { name: '390 × 844, a phone', ...phone },
  { name: '1366 × 768, no graphics card', w: 1366, h: 768, none: true }, { name: '1600 × 900, no graphics card', w: 1600, h: 900, none: true }, { name: '1920 × 1080, no graphics card', w: 1920, h: 1080, none: true }, { name: '390 × 844, a phone, no graphics card', ...phone, none: true },
].filter((s) => !only || only === s.w + 'x' + s.h);
const FILE = ROOT + 'data/game/fps.json', QUIET = 40, had = process.argv.includes('--busy') ? JSON.parse(readFileSync(FILE, 'utf8')).sizes : [], keep = (s) => had.find((x) => x.name === s.name && x.busy <= QUIET);
/** how much of the processor other work was using, over a second and a half; and a wait, ten minutes at most, for a burst of it to pass */
async function load() { const at = () => cpus().reduce((t, c) => [t[0] + c.times.idle, t[1] + Object.values(c.times).reduce((a, b) => a + b, 0)], [0, 0]), a = at(); await sleep(1500); const b = at(); return Math.round(100 - (100 * (b[0] - a[0])) / (b[1] - a[1])); }
async function quiet() { let busy = await load(); for (let k = 0; busy > QUIET && k < 120; k++) { await sleep(3500); busy = await load(); } return busy; }

const INSIDE = `window.fps = {
  wait: (ms) => new Promise((g) => setTimeout(g, ms)),
  async play(to) { const K = kardlings, M = K.match, S = K.scene, t0 = performance.now();
    while (M.live && !M.attract && performance.now() - t0 < 120000) { if (S.busy || (S.phase !== 'keep' && S.phase !== 'play')) { await fps.wait(25); continue; } if (S.phase === 'keep') { await M.keep([]); continue; }
      for (let k = 0; k < 60 && !Object.keys(M.peeks).length && S.hand.length; k++) await fps.wait(25); const b = M.best3(); if (M.turn === to && (!b || b.up <= 0 || M.board.lanes.every((l) => l.mine.length))) break; if (b && b.up > 0) { M.put(b.id, b.lane); await M.queue; } else await M.end(); }
    await fps.wait(1600); return M.turn; },
  watch(until) { return new Promise((done) => { const gaps = []; let last = 0, f0 = 0, t0 = 0; const tick = (now) => { if (last) gaps.push(now - last); else { f0 = kardlings.frames; t0 = now; } last = now; if (until(now - t0)) { const s = gaps.slice().sort((a, b) => a - b); done({ fps: +(((kardlings.frames - f0) * 1000) / (now - t0)).toFixed(1), seconds: +((now - t0) / 1000).toFixed(1), slow: gaps.filter((g) => g > 25).length, frames: gaps.length, worst: Math.round(s[s.length - 1] || 0) }); } else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); },
  /** the first card in the hand and the way it is carried: x and y at any moment, over the three lanes and back in 2.4 s */
  way() { const S = kardlings.scene, a = S.screenOf(S.hand[0]), l = S.laneBox(0), r = S.laneBox(2); return JSON.stringify({ from: [a.x + a.w * 0.3, a.y + a.h * 0.4], left: l.x + l.w / 2, right: r.x + r.w / 2, y: l.y + l.h * 0.66 }); },
  still() { return new Promise((g) => { const G = CanvasRenderingContext2D.prototype, put = G.drawImage, to = kardlings.frames + 30; let n = 0; G.drawImage = function (...a) { if (this.canvas.id === 'crystal') n++; return put.apply(this, a); }; const look = () => { if (kardlings.frames < to) requestAnimationFrame(look); else { G.drawImage = put; g(n); } }; look(); }); },
  burst(way) { const K = kardlings, S = K.scene, c = document.querySelector('#crystal'), gl = K.glass.kind === 'webgl2' ? c.getContext('webgl2') : null, px = new Uint8Array(4), one = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), runs = [];
    const end = () => { if (gl) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } else { one.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); one.getImageData(0, 0, 1, 1); } };
    K.glass.resize(innerWidth, innerHeight, Math.min(K.rung.dots, devicePixelRatio), 1); const pixels = c.width + ' × ' + c.height; let k = 0;
    for (let r = 0; r < 4; r++) { end(); const t0 = performance.now(); for (let i = 0; i < 120; i++, k++) { const x = way.left + (way.right - way.left) * (0.5 - 0.5 * Math.cos((k / 60 / 2.4) * 2 * Math.PI)); S.pointer = [x, way.y]; K.match.over(S.laneAt(x, way.y)); S.step(1 / 60); K.glass.frame(S.list()); if (!gl) end(); } end(); runs.push((120 * 1000) / (performance.now() - t0)); }
    dispatchEvent(new Event('resize')); const s = runs.slice(1).sort((a, b) => a - b); return { burst: +s[1].toFixed(1), runs: runs.slice(1).map((x) => +x.toFixed(1)), pixels }; },
};`;

const srv = await serve(), sizes = []; let card = '', browser = '';
for (const s of SIZES) {
  if (keep(s)) { sizes.push(keep(s)); continue; }
  const busy = await quiet(), chrome = await openChrome({ width: s.w, height: s.h, args: s.none ? NONE : CARD || ['--ignore-gpu-blocklist'] }); browser = chrome.version;   // one window at a time, so no size pays for another
  try {
    const p = await chrome.page(srv.url + '?nosw', { width: s.w, height: s.h, scale: s.scale || 1, mobile: Boolean(s.touch), touch: Boolean(s.touch), first: INSIDE });
    await p.until('window.kardlings && kardlings.times.ready', 60000, 40); const kind = await p.eval('kardlings.glass.kind'); if (kind !== (s.none ? 'canvas' : 'webgl2')) throw new Error(s.name + ': the page drew with ' + kind + ' (' + (await p.eval('kardlings.why')) + ')');
    if (!s.none) card = await p.eval('(() => { const g = document.querySelector("#crystal").getContext("webgl2"), x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })()');
    await p.eval('kardlings.panels.play()'); await p.until('kardlings.match.live && !kardlings.match.attract', 30000, 40); const turn = await p.eval('fps.play(5)', 180000), cards = await p.eval('kardlings.match.board.lanes.reduce((t, l) => t + l.mine.length + l.foe.length, 0) + kardlings.scene.hand.length');
    // the hand that carries: a mouse, or a finger on a phone
    const way = JSON.parse(await p.eval('fps.way()')), at = (type, x, y) => (s.touch ? p.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type], touchPoints: type === 'up' ? [] : [{ x, y }] }) : type === 'down' ? p.press(x, y) : type === 'move' ? p.carry(x, y) : p.release(x, y));
    const glide = async (x0, y0, x1, y1) => { for (let k = 1; k <= 20; k++) { await at('move', x0 + ((x1 - x0) * k) / 20, y0 + ((y1 - y0) * k) / 20); await sleep(8); } }, carry = async (ms) => { const t0 = Date.now(); let x = way.left; while (Date.now() - t0 < ms) { x = way.left + (way.right - way.left) * (0.5 - 0.5 * Math.cos(((Date.now() - t0) / 2400) * 2 * Math.PI)); await at('move', x, way.y); await sleep(8); } return x; };
    if (!s.touch) await p.move(...way.from); await at('down', ...way.from); await glide(...way.from, way.left, way.y); if (!(await p.eval('Boolean(kardlings.scene.drag)'))) throw new Error(s.name + ': no card was picked up');
    await carry(3000);                                                                                                      // the game settles how sharp it can draw here
    const moved = p.eval('fps.watch((t) => t > 5000)', 60000), last = await carry(5200), held = await moved, sharp = await p.eval('kardlings.sharp'), b = await p.eval(`fps.burst(${JSON.stringify(way)})`, 180000);
    await glide(last, way.y, ...way.from); await at('up', ...way.from); if (await p.eval('Boolean(kardlings.scene.drag) || kardlings.panels.open')) throw new Error(s.name + ': the card was not put back'); await sleep(3500);
    const rest = await p.eval('fps.watch((t) => t > 5000)', 60000), looks = []; if (s.none) while (looks.length < 12 && looks[looks.length - 1] !== 0) looks.push(await p.eval('fps.still()', 60000)); const still = looks.pop();
    const clash = await p.eval('(() => { const w = fps.watch((t) => t > 1200 && (!kardlings.match.live || (!kardlings.scene.busy && kardlings.scene.phase === "play")) || t > 20000); kardlings.match.end(); return w; })()', 60000);
    const row = { name: s.name, w: s.w, h: s.h, busy, glass: kind, rung: await p.eval('kardlings.rung.rung'), turn, cards, rest, ...(s.none ? { still } : {}), carry: held, clash, sharp: +(+sharp).toFixed(2), sharpAfter: +(+(await p.eval('kardlings.sharp'))).toFixed(2), ...b }; sizes.push(row);
    const say = (x) => `${x.fps.toFixed(1)} (${x.slow} late of ${x.frames}, longest ${x.worst} ms)`; console.log(`${s.name.padEnd(36)} ${kind.padEnd(7)} rest ${s.none ? still + ' pieces drawn' : say(rest)} · carry ${say(held)} · clash ${say(clash)} · burst ${b.burst.toFixed(1)} at ${b.pixels} · sharpness ${row.sharp} → ${row.sharpAfter} · ${cards} cards out · other work ${busy}%`);
  } finally { await chrome.close(); await sleep(700); }
}
srv.close();
const method = 'A match played to turn 5 at its own pace at each size, one headless window at a time, begun when other work on the machine had fallen to 40% of the processor, or after ten minutes of waiting for that (busy: how much it did use): on the real graphics card, then in a Chrome started with none (--disable-gpu), where the page chose the plain canvas itself. rest: pictures a second over 5 s of the board left alone (60 is the most a 60 Hz loop can draw); without a card a board at rest is not drawn again, and still counts the pieces put down in 30 pictures once it has come to rest. carry: a card carried back and forth over the three lanes for 5 s. clash: one whole end of turn. slow: frames more than 25 ms after the one before. burst: 120 whole pictures of a card being carried, at full sharpness, back to back, each waited for; the middle of three. sharp: how sharp the game was drawing while the card was carried, 1 is every pixel.';
const out = { kind: 'kardlings.fps', v: 2, when: new Date().toISOString().slice(0, 10), machine: cpus()[0].model.trim(), cores: cpus().length, card: card || JSON.parse(readFileSync(FILE, 'utf8')).card, browser, busy: Math.max(...sizes.map((s) => s.busy)), method, sizes };
if (!process.argv.includes('--dry') && !only) { mkdirSync(ROOT + 'data/game', { recursive: true }); writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n'); console.log('wrote data/game/fps.json'); } else console.log(card + ' · ' + browser);
