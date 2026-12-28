// tools/fps.mjs — FRAMES A SECOND AT EVERY BOARD SIZE, on this machine's own graphics card, in Google Chrome.
//
// At each size a match is dealt and played to turn 5, so the lanes and the hand are full. Then:
//   loop    what the game's own loop holds over 5 s of the board at rest (one picture a refresh, so 60 is the most)
//   clash   the same over a whole end of turn: the foe's cards, the trades, the lights, the lanes counting
//   burst   120 whole pictures at full sharpness handed to the card back to back and waited for: the middle of three
//   sharp   how sharp the loop was drawing (1 = every pixel; the game lowers this before it lets a frame go late)
//
//   node tools/fps.mjs              → data/game/fps.json
//   node tools/fps.mjs --only 1600x900 --dry
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { openChrome, serve, ROOT, sleep } from './chrome.mjs';

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] || ''; }, only = arg('only');
const SIZES = [
  { name: '1280 × 720', w: 1280, h: 720 }, { name: '1366 × 768', w: 1366, h: 768 }, { name: '1600 × 900', w: 1600, h: 900 }, { name: '1920 × 1080', w: 1920, h: 1080 }, { name: '2560 × 1440', w: 2560, h: 1440 },
  { name: '390 × 844, a phone', w: 390, h: 844, scale: 3, touch: true }, { name: '1280 × 720, no graphics card', w: 1280, h: 720, canvas: true }, { name: '390 × 844, a phone, no graphics card', w: 390, h: 844, scale: 3, touch: true, canvas: true },
].filter((s) => !only || only === s.w + 'x' + s.h);
/** how much of the processor other work was using, over a second and a half */
async function load() { const at = () => cpus().reduce((t, c) => [t[0] + c.times.idle, t[1] + Object.values(c.times).reduce((a, b) => a + b, 0)], [0, 0]), a = at(); await sleep(1500); const b = at(); return Math.round(100 - (100 * (b[0] - a[0])) / (b[1] - a[1])); }

const INSIDE = `window.fps = {
  wait: (ms) => new Promise((g) => setTimeout(g, ms)),
  async play(to) { const K = kardlings, M = K.match, S = K.scene, t0 = performance.now(), quick = setInterval(() => S.fast(6), 30);
    while (M.live && !M.attract && performance.now() - t0 < 120000) { if (S.busy || (S.phase !== 'keep' && S.phase !== 'play')) { await fps.wait(25); continue; } if (S.phase === 'keep') { await M.keep([]); continue; }
      for (let k = 0; k < 60 && !Object.keys(M.peeks).length && S.hand.length; k++) await fps.wait(25); const b = M.best3(); if (M.turn === to && (!b || b.up <= 0 || M.board.lanes.every((l) => l.mine.length))) break; if (b && b.up > 0) { M.put(b.id, b.lane); await M.queue; } else await M.end(); }
    clearInterval(quick); S.fast(1); await fps.wait(1600); return M.turn; },
  watch(until) { return new Promise((done) => { const gaps = []; let last = 0, f0 = 0, t0 = 0; const tick = (now) => { if (last) gaps.push(now - last); else { f0 = kardlings.frames; t0 = now; } last = now; if (until(now - t0)) { const s = gaps.slice().sort((a, b) => a - b); done({ fps: +(((kardlings.frames - f0) * 1000) / (now - t0)).toFixed(1), seconds: +((now - t0) / 1000).toFixed(1), slow: gaps.filter((g) => g > 25).length, frames: gaps.length, worst: Math.round(s[s.length - 1] || 0) }); } else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); },
  burst() { const K = kardlings, c = document.querySelector('#crystal'), gl = K.glass.kind === 'webgl2' ? c.getContext('webgl2') : null, px = new Uint8Array(4), one = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), end = () => { if (gl) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } else { one.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); one.getImageData(0, 0, 1, 1); } }, runs = [];
    K.glass.resize(innerWidth, innerHeight, K.rung.dots, 1); const pixels = c.width + ' × ' + c.height;
    for (let r = 0; r < 4; r++) { end(); const t0 = performance.now(); for (let k = 0; k < 120; k++) { K.scene.step(1 / 60); K.glass.frame(K.scene.list()); } end(); runs.push((120 * 1000) / (performance.now() - t0)); }
    dispatchEvent(new Event('resize')); const s = runs.slice(1).sort((a, b) => a - b); return { burst: +s[1].toFixed(1), runs: runs.slice(1).map((x) => +x.toFixed(1)), pixels }; },
};`;

const busy = await load(), srv = await serve(), GPU = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'], sizes = [];
let card = '', browser = '';
for (const s of SIZES) {
  const chrome = await openChrome({ width: s.w, height: s.h, args: GPU }); browser = chrome.version;                       // one window at a time, so no size pays for another
  try {
    const p = await chrome.page(srv.url + '?nosw' + (s.canvas ? '&canvas' : ''), { width: s.w, height: s.h, scale: s.scale || 1, mobile: Boolean(s.touch), touch: Boolean(s.touch), first: INSIDE });
    await p.until('window.kardlings && kardlings.times.ready', 60000, 40); const kind = await p.eval('kardlings.glass.kind');
    if (!s.canvas) card = await p.eval('(() => { const g = document.querySelector("#crystal").getContext("webgl2"), x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })()');
    await p.eval('kardlings.panels.play()'); await p.until('kardlings.match.live && !kardlings.match.attract', 30000, 40); const turn = await p.eval('fps.play(5)', 180000);
    await p.eval('fps.watch((t) => t > 2500)');                                                                             // the game settles how sharp it can draw here
    const loop = await p.eval('fps.watch((t) => t > 5000)', 60000), sharp = await p.eval('kardlings.sharp'), b = await p.eval('fps.burst()', 180000), cards = await p.eval('kardlings.match.board.lanes.reduce((t, l) => t + l.mine.length + l.foe.length, 0) + kardlings.scene.hand.length'); await sleep(500);
    const clash = await p.eval('(() => { const w = fps.watch((t) => t > 1200 && (!kardlings.match.live || (!kardlings.scene.busy && kardlings.scene.phase === "play")) || t > 20000); kardlings.match.end(); return w; })()', 60000);
    const row = { name: s.name, w: s.w, h: s.h, glass: kind, rung: await p.eval('kardlings.rung.rung'), turn, cards, loop, clash, sharp: +(+sharp).toFixed(2), sharpAfter: +(+(await p.eval('kardlings.sharp'))).toFixed(2), ...b }; sizes.push(row);
    console.log(`${s.name.padEnd(36)} ${kind.padEnd(8)} loop ${loop.fps.toFixed(1)} (${loop.slow} late of ${loop.frames}) · clash ${clash.fps.toFixed(1)} (${clash.slow} late of ${clash.frames}, longest ${clash.worst} ms) · burst ${b.burst.toFixed(1)} at ${b.pixels} · sharpness ${row.sharp} → ${row.sharpAfter} · ${cards} cards out`);
  } finally { await chrome.close(); await sleep(700); }
}
srv.close();
const out = { kind: 'kardlings.fps', v: 1, when: new Date().toISOString().slice(0, 10), machine: cpus()[0].model.trim(), cores: cpus().length, card, browser, busyBefore: busy, method: 'A match played to turn 5 at each size, one headless window at a time on the real graphics card. loop: pictures a second the game itself drew over 5 s (60 is the most a 60 Hz loop can draw). clash: the same over one whole end of turn. late: frames more than 25 ms after the one before. burst: 120 whole pictures at full sharpness, back to back, waited for; the middle of three. sharp: how sharp the loop was drawing, 1 is every pixel.', sizes };
if (!process.argv.includes('--dry') && !only) { mkdirSync(ROOT + 'data/game', { recursive: true }); writeFileSync(ROOT + 'data/game/fps.json', JSON.stringify(out, null, 1) + '\n'); console.log('wrote data/game/fps.json · the processor was ' + busy + '% busy with other work before the first window'); } else console.log(card + ' · ' + browser + ' · busy ' + busy + '%');
