// tools/chrome.mjs — one driver for every check that plays the page: the installed Google Chrome over the DevTools
// protocol. Chrome only, never another browser; a throwaway profile deleted on close; the repository served on 127.0.0.1
// only; nothing downloaded. Adapted from the estate's own drivers (live-weights scripts/browser.mjs and konomi-colony
// scripts/chrome.mjs).   openChrome({ headless, args, width, height }) → { page(url, { width, height, scale, mobile, touch, fresh }), saves(folder), close() }
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer, get } from 'node:http';
import { connect } from 'node:net';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, existsSync, rmSync, statSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CANDIDATES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
export const browserPath = () => CANDIDATES.find((p) => existsSync(p) && /chrome/i.test(p) && !/edge/i.test(p)) || null;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.csv': 'text/csv', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml', '.pdf': 'application/pdf', '.md': 'text/markdown; charset=utf-8' };
/** three kinds of machine: with a graphics card, with none, and with none but the processor dressed as one (slow, and enough to
 * see whether every shader links and draws). The page is asked for with ?gl there, or it would refuse it */
export const SOFT = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], NONE = ['--disable-gpu'], CARD = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : null;
export const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); }), QUIET = 40;
/** how much of the processor other work was using, over a second and a half; and a wait, ten minutes at most, for a burst of it to pass */
export async function load() { const at = () => cpus().reduce((t, c) => [t[0] + c.times.idle, t[1] + Object.values(c.times).reduce((a, b) => a + b, 0)], [0, 0]), a = at(); await sleep(1500); const b = at(); return Math.round(100 - (100 * (b[0] - a[0])) / (b[1] - a[1])); }
export async function quiet() { let busy = await load(); for (let k = 0; busy > QUIET && k < 120; k++) { await sleep(3500); busy = await load(); } return busy; }

/** the repository on 127.0.0.1, as GitHub Pages serves it: a browser may keep a file for ten minutes, so the game's workers read
 * the page's own modules from it and do not fetch each one again. edit(file, bytes): other bytes for a file; late(file): how many
 * milliseconds it keeps a visitor waiting → { url, close } */
export async function serve(root = ROOT, port = 0, { edit = null, late = null } = {}) {
  if (normalize(root) === normalize(ROOT)) { const { stale } = await import('./shell-list.mjs'), old = stale(); if (old.length) throw new Error(old.join(', ') + ': made for other bytes than the game’s files have now, and a browser refuses those. Run node tools/shell-list.mjs'); }
  const srv = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = normalize(join(root, path));
    if (!f.startsWith(normalize(root)) || !existsSync(f)) { res.writeHead(404).end('not found'); return; }
    if (statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { res.writeHead(404).end('not found'); return; }
    const name = f.slice(normalize(join(root, '/')).length).replaceAll('\\', '/'); if (late) await sleep(late(name)); const read = readFileSync(f), bytes = edit ? edit(name, read) : read, kept = { etag: '"' + createHash('sha1').update(bytes).digest('hex') + '"', 'cache-control': 'max-age=600' }; if (req.headers['if-none-match'] === kept.etag) { res.writeHead(304, kept).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', ...kept }).end(bytes);
  });
  return new Promise((ok) => { srv.listen(port, '127.0.0.1', () => ok({ url: 'http://127.0.0.1:' + srv.address().port + '/', close: () => { srv.closeAllConnections?.(); srv.close(); } })); });
}

/** a live https address, reached through a small door on this machine. Shut it and nothing gets out, the page's service worker
 * included, which the browser's own "offline" does not promise → { url, args, close } */
export function door(url) {
  const held = new Set(), srv = createServer((req, res) => res.writeHead(403).end());
  srv.on('connect', (req, inside, head) => {
    const at = req.url.lastIndexOf(':'), out = connect(Number(req.url.slice(at + 1)), req.url.slice(0, at), () => { inside.write('HTTP/1.1 200 Connection established\r\n\r\n'); out.write(head); inside.pipe(out).pipe(inside); });
    const both = [inside, out], end = () => { for (const s of both) { held.delete(s); s.destroy(); } }; for (const s of both) { held.add(s); s.on('error', end); s.on('close', end); }
  });
  return new Promise((ok) => { srv.listen(0, '127.0.0.1', () => ok({ url, args: ['--proxy-server=http://127.0.0.1:' + srv.address().port], close: () => { for (const s of held) s.destroy(); srv.closeAllConnections?.(); srv.close(); } })); });
}

export async function openChrome(opt = {}) { for (let i = 0; ; i++) { try { return await openOnce(opt); } catch (e) { if (i >= 2) throw e; } } }
async function openOnce(opt) {
  const exe = browserPath(); if (!exe) throw new Error('no Google Chrome on this machine (set CHROME)');
  const dir = mkdtempSync(join(tmpdir(), 'kardlings-chrome-')), W = opt.width || 1600, H = opt.height || 900;
  const args = [...(opt.headless === false ? [] : ['--headless=new']), '--user-data-dir=' + dir, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--hide-scrollbars', '--window-size=' + W + ',' + H, ...(process.platform === 'linux' ? ['--no-sandbox'] : []), ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : []), ...(opt.args || []), 'about:blank'];
  const proc = spawn(exe, args, { stdio: 'ignore', windowsHide: true });
  const kill = () => { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }).unref(); else { try { proc.kill('SIGKILL'); } catch { /* gone */ } } };
  let port = null;
  for (let i = 0; i < 600 && !port; i++) { await sleep(100); try { port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
  if (!port) { kill(); throw new Error('Chrome did not start'); }
  const ver = await new Promise((ok, no) => { get({ host: '127.0.0.1', port: +port, path: '/json/version', agent: false }, (r) => { let d = ''; r.on('data', (c) => (d += c)); r.on('end', () => ok(JSON.parse(d))); }).on('error', no); });
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0, into = null; const wait = new Map(), ears = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); } else if (m.method && ears.has(m.sessionId)) ears.get(m.sessionId)(m); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; wait.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const page = async (url, o = {}) => {
    const ctx = o.beside ? o.beside.ctx : o.fresh ? { browserContextId: (await send('Target.createBrowserContext', { disposeOnDetach: true })).browserContextId } : {}; if (o.fresh && into) await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: into, ...ctx });   // fresh: another machine, holding nothing. beside: a second tab next to that page, in the same browser; window: and in a window of its own, so both are seen
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', ...ctx, ...(o.window ? { newWindow: true } : {}) }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), log = [], S = (method, params) => send(method, params, sessionId);
    ears.set(sessionId, (m) => {
      if (o.hear) o.hear(m);
      if (m.method === 'Runtime.consoleAPICalled') log.push({ kind: m.params.type, text: m.params.args.map((a) => (a.value !== undefined ? String(a.value) : a.description || '')).join(' ') });
      else if (m.method === 'Runtime.exceptionThrown') log.push({ kind: 'exception', text: (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text });
      else if (m.method === 'Log.entryAdded') log.push({ kind: m.params.entry.level, text: m.params.entry.text + (m.params.entry.url ? ' ' + m.params.entry.url : '') });
      else if (m.method === 'Network.requestWillBeSent') log.push({ kind: 'request', text: m.params.request.url });
    });
    await S('Runtime.enable'); await S('Page.enable'); await S('Log.enable'); if (o.requests) await S('Network.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: o.width || W, height: o.height || H, deviceScaleFactor: o.scale || 1, mobile: Boolean(o.mobile) });
    if (o.touch) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (o.first) await S('Page.addScriptToEvaluateOnNewDocument', { source: o.first });
    await S('Page.navigate', { url });
    for (let i = 0; i < 400; i++) { const r = await S('Runtime.evaluate', { expression: 'document.readyState === "complete"', returnByValue: true }); if (r.result.value) break; await sleep(50); }
    const evaluate = async (expression, ms = 60000) => {
      let timer; const r = await Promise.race([S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout: ' + expression.slice(0, 90))), ms); })]).finally(() => clearTimeout(timer));
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
      return r.result.value;
    };
    const mouse = (type, x, y, extra = {}) => S('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse', ...extra });
    const touch = (type, pts) => S('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
    return {
      eval: evaluate, log, send: S, sleep, ctx,
      until: async (expression, ms = 30000, step = 60) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evaluate(expression)) return true; await sleep(step); } return false; },
      key: async (k) => { const code = k.length === 1 ? (/[0-9]/.test(k) ? 'Digit' + k : 'Key' + k.toUpperCase()) : k, n = { Enter: 13, Escape: 27, Tab: 9, ' ': 32 }[k] || (k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0), text = k.length === 1 ? k : k === 'Enter' ? '\r' : undefined; await S('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: n, text }); await S('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: n }); },
      move: (x, y) => mouse('mouseMoved', x, y, { buttons: 0, button: 'none' }), press: (x, y) => mouse('mousePressed', x, y), carry: (x, y) => mouse('mouseMoved', x, y), release: (x, y) => mouse('mouseReleased', x, y),
      click: async (x, y) => { await mouse('mouseMoved', x, y, { buttons: 0, button: 'none' }); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); },
      drag: async (x0, y0, x1, y1, steps = 10, ms = 12) => { await mouse('mouseMoved', x0, y0, { buttons: 0, button: 'none' }); await mouse('mousePressed', x0, y0); for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps); await sleep(ms); } await mouse('mouseReleased', x1, y1); },
      finger: async (x0, y0, x1, y1, steps = 10, ms = 14) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= steps; i++) { await touch('touchMove', [[x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]]); await sleep(ms); } await touch('touchEnd', []); },
      tap: async (x, y) => { await touch('touchStart', [[x, y]]); await sleep(40); await touch('touchEnd', []); },
      size: (w, h, mobile = false, scale = 1) => S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile }),
      shot: async (file) => { const r = await S('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
      pdf: async (file, p = {}) => { const r = await S('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, ...p }); writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
      drop: async (selector, files) => { const { root } = await S('DOM.getDocument'), { nodeId } = await S('DOM.querySelector', { nodeId: root.nodeId, selector }); await S('DOM.setFileInputFiles', { files, nodeId }); },
      offline: (on) => S('Network.enable').then(() => S('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })),
      close: () => send('Target.closeTarget', { targetId }),
    };
  };
  proc.unref();
  /** Chrome is asked to leave, and waited for: a profile it still holds cannot be cleared. One that stays is said, not hidden */
  const gone = new Promise((r) => { proc.once('exit', r); }), within = (ms) => Promise.race([gone.then(() => true), sleep(ms).then(() => false)]);
  const close = async () => {
    send('Browser.close').catch(() => {}); if (!(await within(8000))) { kill(); await within(4000); } try { ws.close(); } catch { /* it went with the browser */ }
    for (let k = 0; k < 24; k++) { try { rmSync(dir, { recursive: true, force: true }); return; } catch { await sleep(250); } } console.error('a throwaway profile could not be cleared: ' + dir);
  };
  /** Files the page saves land in this folder; saved(match) waits for the next one whose name fits, and moves it aside → its path. Aside, because
   *  Chrome marks a file once more after it is whole, and a second one of the same name would be taken for it */
  const saves = async (folder) => {
    into = normalize(folder); mkdirSync(into, { recursive: true }); await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: into }); const had = new Set(readdirSync(into)); let taken = 0;
    const look = (n) => { try { const s = statSync(join(into, n)); return s.isFile() && s.size ? s.size + '/' + s.mtimeMs : null; } catch { return null; } };
    return async (match, ms = 20000) => {
      for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(80)) {
        const f = readdirSync(into).find((n) => !/\.(crdownload|tmp)$/.test(n) && match.test(n) && !had.has(n)), one = f && look(f); if (!one) continue; await sleep(150); if (look(f) !== one) continue;
        const to = join(into, 'taken', String(taken + 1)); mkdirSync(to, { recursive: true }); try { renameSync(join(into, f), join(to, f)); } catch { continue; } taken++; return join(to, f);
      }
      return null;
    };
  };
  return { page, close, saves, version: ver.Browser };
}
