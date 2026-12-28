// tools/shots.mjs — THE PICTURES IN THE PAPERS AND ON A SHARED LINK, taken of the game itself in Google Chrome: a real
// match at the moment a combo lands, a mind grown from a made-up sheet, a campaign four stops in, a card, the phone, the title.
// Nothing is drawn for the picture; each is one frame of the game being played.
//
//   node tools/shots.mjs            → docs/shots/*.jpg and icon-*.png
//   node tools/shots.mjs --only board,phone
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openChrome, serve, ROOT, sleep } from './chrome.mjs';
import { quotes, asCsv } from './quotes.mjs';

const i = process.argv.indexOf('--only'), only = i < 0 ? null : process.argv[i + 1].split(','), wants = (k) => !only || only.includes(k), OUT = join(ROOT, 'docs/shots'); mkdirSync(OUT, { recursive: true });
const GPU = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'], srv = await serve(), chrome = await openChrome({ width: 1920, height: 1080, args: GPU }), files = mkdtempSync(join(tmpdir(), 'kardlings-shots-'));
const INSIDE = `window.shoot = { wait: (ms) => new Promise((g) => setTimeout(g, ms)),
  async to(turn) { const M = kardlings.match, S = kardlings.scene, w = shoot.wait, quick = setInterval(() => S.fast(6), 30), t0 = performance.now();
    while (M.live && performance.now() - t0 < 90000) { if (S.busy || (S.phase !== 'keep' && S.phase !== 'play')) { await w(20); continue; } if (S.phase === 'keep') { await M.keep([]); continue; } if (M.turn === turn) break;
      for (let k = 0; k < 60 && !Object.keys(M.peeks).length && S.hand.length; k++) await w(20); const b = M.best3(); if (b && b.up > 0) { M.put(b.id, b.lane); await M.queue; } else await M.end(); }
    clearInterval(quick); S.fast(1); for (let k = 0; k < 90 && !Object.keys(M.peeks).length; k++) await w(20); await Promise.all([...M.combos.values()]); await w(4200);
    const b = M.best3(); if (!b) return 'null'; const a = S.screenOf(b.id), l = S.laneBox(b.lane); return JSON.stringify({ ...b, from: [a.x + a.w / 2, a.y + a.h / 2], to: [l.x + l.w / 2, l.y + l.h * 0.72] }); },
  /** a campaign played for real until so many stops are behind it: the hint's play, and at every choice the card that leaves the party highest */
  async run(stops) { const K = kardlings, P = K.panels, M = K.match, S = K.scene, w = shoot.wait, q = (s) => document.querySelector('.panel.show ' + s), all = (s) => [...document.querySelectorAll('.panel.show ' + s)], by = (re) => all('button').find((b) => re.test(b.innerText)), said = () => (document.querySelector('.panel.show') || {}).innerText || ''; let runs = 0;
    const begin = async () => { await P.show('campaign'); for (let k = 0; k < 90 && !by(/Phone company/); k++) await w(60); by(/Phone company/).click(); runs++; await w(400); }; await begin();
    for (let k = 0; k < 4000; k++) { await w(60); if (M.live && !M.attract) { if (S.busy || (S.phase !== 'keep' && S.phase !== 'play')) continue; S.fast(6); if (S.phase === 'keep') { await M.keep([]); continue; } for (let n = 0; n < 60 && !Object.keys(M.peeks).length && S.hand.length; n++) await w(20); const b = M.best3(); if (b && b.up > 0) { M.put(b.id, b.lane); await M.queue; } else await M.end(); continue; }
      S.fast(1); const t = said(); if (P.open === 'over') { const b = q('.row .b.go'); if (P.next2 && b) { b.click(); await w(500); } } else if (/Take one, signed over/.test(t)) { if (/party …/.test(t) || q('.tiles.three.done')) continue; const xs = all('.tiles.three .tile'), n = xs.map((x) => +(/party ([\\d.]+)/.exec(x.innerText) || [])[1]); if (n.length) { xs[n.indexOf(Math.max(...n))].click(); await w(700); } } else if (by(/^Move on/)) { by(/^Move on/).click(); await w(300); } else if (by(/^Play stop/)) { by(/^Play stop/).click(); await w(500); } else if (by(/^Next run/)) { by(/^Next run/).click(); await w(400); await begin(); } else if (all('.node.go').length) { if (all('.node.been').length >= stops) { if (/Your party [\\d.]+/.test(t)) return runs; } else { all('.node.go')[0].click(); await w(400); } } }
    return 0; } };`;
const take = async (p, name, w, h) => { const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }); writeFileSync(join(OUT, name + '.jpg'), Buffer.from(r.data, 'base64')); console.log('  ' + name + '.jpg'); };
const open = async (o, more = '') => { const p = await chrome.page(srv.url + '?nosw' + more, { fresh: true, first: INSIDE, ...o }); await p.until('window.kardlings && kardlings.times.ready', 60000, 30); return p; };
const deal = async (p, o, turn) => { await p.eval(`kardlings.start(${JSON.stringify(o)}).then(() => true)`, 60000); await p.until('kardlings.match.live && !kardlings.match.attract', 30000, 30); return JSON.parse(await p.eval(`shoot.to(${turn})`, 120000)); };

try {
  if (wants('combo')) {                                                                                                  // the hint's own play on turn 5 of this deal: a second card in the right-hand lane, 63.3 to 89.2, and its sigil
    const p = await open({ width: 1920, height: 1080 }), b = await deal(p, { set: 'telco', words: 'shots/35', level: 'regular' }, 5); if (!b) throw new Error('that deal has no play on turn 5 any more');
    await p.press(...b.from); for (let k = 1; k <= 14; k++) { await p.carry(b.from[0] + ((b.to[0] - b.from[0]) * k) / 14, b.from[1] + ((b.to[1] - b.from[1]) * k) / 14); await sleep(16); } await sleep(1500); await take(p, 'drag', 1920, 1080);
    await p.eval('(() => { const S = kardlings.scene, was = S.rune; S.rune = (r) => (window.rune = was(r)); return true; })()'); await p.release(...b.to); await p.until('window.rune && kardlings.scene.list().t - rune.a > 1.27 && (kardlings.scene.fast(0.0001), true)', 20000, 8); await take(p, 'combo', 1920, 1080); await p.close();   // by the board's own clock, and held there: the sigil is whole and its number has finished counting
  }
  if (wants('phone')) { const p = await open({ width: 390, height: 844, scale: 2, mobile: true, touch: true }), b = await deal(p, { set: 'shop', words: 'shots/2', level: 'rookie' }, 4); if (b) { p.eval(`kardlings.match.put(${JSON.stringify(b.id)}, ${b.lane}); true`); await sleep(1500); } await take(p, 'phone', 390, 844); await p.close(); }
  if (wants('sheet')) {
    const p = await open({ width: 1440, height: 810 }), q = quotes(), f = join(files, 'quotes.csv'); writeFileSync(f, asCsv(q.head, q.rows)); await p.drop('#file', [f]); await p.until('document.querySelector(".panel.show") && /8 of 8 minds/.test(document.querySelector(".panel.show").innerText)', 120000, 200); await sleep(700); await take(p, 'sheet', 1440, 810); await p.close();
  }
  if (wants('map') || wants('card')) {
    const p = await open({ width: 1440, height: 810 }); if (wants('card')) { await p.eval('(async () => { await kardlings.panels.show("card", kardlings.E.lines.keys().next().value); return true; })()', 30000); await p.until('document.querySelectorAll(".panel.show .rules li").length > 0', 30000, 60); await sleep(1500); await take(p, 'card', 1440, 810); }
    if (wants('map')) { if (!(await p.eval('shoot.run(4)', 400000))) throw new Error('no campaign got four stops in'); await sleep(1200); await take(p, 'map', 1440, 810); } await p.close();
  }
  if (wants('icon')) {                                                                                                   // the home-screen icons: icon.svg on the board's own dark, inside the circle a phone may cut
    const svg = 'data:image/svg+xml;base64,' + readFileSync(join(ROOT, 'icon.svg')).toString('base64');
    for (const s of [180, 192, 512]) { const p = await chrome.page('about:blank', { width: s, height: s }); await p.send('Page.navigate', { url: 'data:text/html,' + encodeURIComponent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,#0e3a40,#02070c 72%)"><img src="${svg}" style="width:66%;height:66%">`) }); await sleep(500); const r = await p.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: s, height: s, scale: 1 } }); writeFileSync(join(ROOT, 'icon-' + s + '.png'), Buffer.from(r.data, 'base64')); console.log('  icon-' + s + '.png'); await p.close(); }
  }
  if (wants('og')) { const p = await open({ width: 1200, height: 630 }); await sleep(6500); await take(p, 'og', 1200, 630); await p.close(); }
} finally { await chrome.close(); srv.close(); rmSync(files, { recursive: true, force: true }); }
