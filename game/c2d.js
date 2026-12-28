// game/c2d.js — THE SAME BOARD WITHOUT A GRAPHICS CARD: the list game/scene.js makes, drawn on a plain 2D canvas, so a
// phone or a locked-down office machine still plays. Same places, same numbers; the lens, the foil and the dissolve are
// drawn more simply.
//
// Here the processor colours every dot of the picture, so it colours none twice without need:
//   the floor and its dust   are one sheet, put down whole
//   a card or a lane         is kept as it was drawn once it stands still, and put down whole. A card that slides is too, and
//                            is painted again only when it has turned, grown or dimmed by as much as would show
//   the whole picture        is not drawn at all when it would be the one already there
//   a shake                  moves the glass, not what is on it
// What has changed is told by a number, worked out from everything a thing is drawn with.
import { frame, project } from './cam.js';
import { FONTS } from './letters.js';

const css = (c, a = 1) => 'rgba(' + c.slice(0, 3).map((v) => Math.round(Math.min(1, v) * 255)).join() + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
// every sheet is the processor's own, the board too: a graphics card slow enough to be passed over is slow at this as well
const own = (canvas, alpha) => canvas.getContext('2d', { alpha, willReadFrequently: true });
const sheet = (alpha) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1; return { canvas, g: own(canvas, alpha) }; };
export function createC2D(canvas) {
  const G = own(canvas, false); let g = G, W = 1, H = 1, k = 1, scale = 1, ox = 0, oy = 0, now = 0;   // g, ox, oy: the sheet in hand, and where its corner lies on the board
  /** a flat thing in the world → the six numbers that lay it on the canvas */
  const place = (cam, o) => { const f = frame(cam, o), s = cam.D / Math.max(60, cam.D - f.at[2]), q = s * k; return [(f.ex[0] / o.w) * q, (f.ex[1] / o.w) * q, (f.ey[0] / o.h) * q, (f.ey[1] / o.h) * q, (cam.W / 2 + f.at[0] * s) * k, (cam.H / 2 + f.at[1] * s) * k]; };
  const put = (m) => g.setTransform(m[0], m[1], m[2], m[3], m[4] - ox, m[5] - oy), flat = () => g.setTransform(k, 0, 0, k, -ox, -oy), dots = () => g.setTransform(1, 0, 0, 1, 0, 0);
  const round = (w, h, r) => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };

  // ── a number for how a thing looks: the same number, the same picture ───────────────────────────────────────────────
  let n = 0, grain = 1; const names = new Map(), nameOf = (s) => { let v = names.get(s); if (!v) names.set(s, (v = names.size + 1)); return v; };
  const add = (v) => { n = Math.imul(n ^ v, 0x9e3779b1); n ^= n >>> 15; }, by = (q, ...list) => { for (const v of list) add(Math.round(v * q * grain)); }, word = (s) => { for (let i = 0; i < s.length; i++) add(s.charCodeAt(i)); };
  const look = {
    floor() {}, dust(o) { word(o.look || ''); }, veil(o) { by(255, o.a); },
    dots(o) { add(o.n); const d = o.data; for (let q = 0; q < o.n * 8; q += 8) { add(Math.round(d[q] * 8)); add(Math.round(d[q + 1] * 8)); add(Math.round(d[q + 2] * 8)); add(Math.round(d[q + 3] * 16)); add((Math.round(d[q + 4] * 31) << 15) | (Math.round(d[q + 5] * 31) << 10) | (Math.round(d[q + 6] * 31) << 5) | Math.round((d[q + 7] % 2) * 31)); } },
    lane(o) { by(8, o.w, o.h, o.band); by(1024, o.share); by(64, o.flow, o.hot, o.warn, o.seen); add(o.lead >= 0 ? 1 : 0); by(255, ...o.mine, ...o.foe); },
    soft(o) { by(8, o.w, o.h, o.radius, o.blur); add((o.hollow ? 2 : 0) + (o.add ? 1 : 0)); by(255, ...o.col); },
    card(o) { add(nameOf(o.face.key)); add(o.face.stamp); by(4096, ...o.uv); add(o.mirror ? 1 : 0); by(8, o.w, o.h, o.radius, o.ring); by(255, o.alpha * (1 - o.burn), o.dim, o.flash); if (o.ring > 0.1) by(255, ...o.rim); if (o.foil > 0.02) { by(64, o.foil); by(400, o.tilt[0]); } },
    rune(o) { by(1000, o.rune.a); by(256, o.go, o.fade); by(8, o.w); }, ring(o) { by(512, o.go); by(8, o.w); by(255, ...o.col); }, beam(o) { by(512, o.go); by(8, o.w, o.h); by(255, ...o.col); },
    texts(o) { for (const w of o.list) { word(String(w.s)); by(16, w.x, w.y, w.z === undefined ? -999 : w.z, w.size); by(255, ...w.col, w.alpha === undefined ? 1 : w.alpha); word((w.font || '') + (w.align || '')); } },
  };

  // a face is set in ordinary memory (game/art.js), and drawn from there every pixel of it is sent over again for every
  // picture. The board keeps a copy of its own, made anew only when the face's stamp moves on
  const faces = new Map();
  function faceOf(f) {
    let t = faces.get(f.key); if (!t) { t = { ...sheet(false), stamp: -1, used: 0 }; t.canvas.width = f.canvas.width; t.canvas.height = f.canvas.height; faces.set(f.key, t); }
    if (t.stamp !== f.stamp) { t.stamp = f.stamp; t.g.drawImage(f.canvas, 0, 0); } t.used = now; return t.canvas;
  }
  const tidy = (all, most) => { if (all.size > most) for (const [key, t] of [...all].sort((a, b) => a[1].used - b[1].used).slice(0, all.size - most + 12)) { t.canvas.width = 0; all.delete(key); } };

  // ── the floor and its dust ──────────────────────────────────────────────────────────────────────────────────────────
  const bare = sheet(false), ground = sheet(false); let under = '';
  function lay(cam, dust) {
    const w = canvas.width, h = canvas.height, is = [w, h, dust ? nameOf(dust) + dust.look : ''].join('/'); if (is === under) return; under = is;
    if (bare.canvas.width !== w || bare.canvas.height !== h) { for (const s of [bare, ground]) { s.canvas.width = w; s.canvas.height = h; } const a = bare.g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75); a.addColorStop(0, '#0a1826'); a.addColorStop(1, '#02070c'); bare.g.fillStyle = a; bare.g.fillRect(0, 0, w, h); }
    ground.g.setTransform(1, 0, 0, 1, 0, 0); ground.g.drawImage(bare.canvas, 0, 0); if (dust) { g = ground.g; draw.dots(cam, dust); g = G; }
  }

  const tints = new Map(), fifth = (v) => Math.round(Math.max(0, Math.min(1, v)) * 31), NIGHT = [6, 16, 26];
  const draw = {
    floor() { dots(); g.drawImage(ground.canvas, 0, 0); }, dust() {},
    veil(cam, o) { flat(); g.fillStyle = 'rgba(2,7,12,' + o.a.toFixed(3) + ')'; g.fillRect(0, 0, W, H); },
    // a dot is a case, and there are hundreds: those of one tint go down together, the tint set once
    dots(cam, o) {
      flat(); const few = o.n > 1500 ? Math.ceil(o.n / 700) : 1, d = o.data; if (tints.size > 600) tints.clear(); for (const l of tints.values()) l.length = 0;
      for (let q = 0; q < o.n * 8; q += few * 8) {
        const a = fifth(d[q + 7] > 1.5 ? d[q + 7] - 2 : d[q + 7]); if (!a) continue; const [x, y, s] = project(cam, d[q], d[q + 1], d[q + 2]), r = Math.max(1, d[q + 3] * s), key = (fifth(d[q + 4]) << 15) | (fifth(d[q + 5]) << 10) | (fifth(d[q + 6]) << 5) | a;
        let l = tints.get(key); if (!l) tints.set(key, (l = [])); l.push(x - r / 2, y - r / 2, r);
      }
      for (const [key, l] of tints) if (l.length) { g.fillStyle = css([(key >> 15) / 31, ((key >> 10) & 31) / 31, ((key >> 5) & 31) / 31], (key & 31) / 31); for (let j = 0; j < l.length; j += 3) g.fillRect(l[j], l[j + 1], l[j + 2], l[j + 2]); }
    },
    // a lane's colour changes from top to bottom and never across, so it goes down in level strips, one for each shade
    lane(cam, o, m) {
      const w = (o.w - 4) * m[0], h = (o.h - 4) * m[3], r = 14 * m[0], x = m[4] - ox - w / 2, y = m[5] - oy - h / 2, seam = Math.max(0.12, Math.min(0.88, 0.5 + ((0.5 - o.share) * o.band * 2.4) / o.h)), end = Math.round(y + h);
      const stops = [[0, o.foe, 0.05], [seam - 0.09, o.foe, 0.1 + o.flow * 0.16], [seam, o.lead >= 0 ? o.mine : o.foe, 0.8], [seam + 0.09, o.mine, 0.1 + o.flow * 0.16 + o.hot * 0.2], [1, o.mine, 0.05 + o.hot * 0.12]];
      let from = Math.round(y), shade = -1, cut = 0, i = 0; const down = (to) => { if (to > from && shade !== -1) { g.fillStyle = `rgba(${shade >>> 24},${(shade >>> 16) & 255},${(shade >>> 8) & 255},${((shade & 255) / 255).toFixed(3)})`; g.fillRect(x + cut, from, w - 2 * cut, to - from); } from = to; };
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      for (let v = from; v < end; v++) {
        const t = Math.max(0, Math.min(1, (v + 0.5 - y) / h)), rim = Math.max(0, Math.min(v + 0.5 - y, y + h - v - 0.5)), c = rim < r ? r - Math.sqrt(r * r - (r - rim) ** 2) : 0; while (i < 3 && t > stops[i + 1][0]) i++;
        const [t0, c0, a0] = stops[i], [t1, c1, a1] = stops[i + 1], f = Math.max(0, (t - t0) / (t1 - t0)), a = (a0 + (a1 - a0) * f) * o.seen, b = 0.9 * o.seen * (1 - a), all = a + b, of = (q) => Math.round(((c0[q] + (c1[q] - c0[q]) * f) * 255 * a + NIGHT[q] * b) / (all || 1));
        const s = ((of(0) << 24) | (of(1) << 16) | (of(2) << 8) | Math.round(all * 255)) | 0; if (s !== shade || c !== cut) { down(v); shade = s; cut = c; }
      }
      down(end); put(m); g.globalAlpha = o.seen; round(o.w - 4, o.h - 4, 14); g.lineWidth = 1.5 + Math.max(o.hot, o.warn) * 2; g.strokeStyle = o.warn > 0.3 ? css([1, 0.42, 0.42], 0.9) : o.hot > 0.05 ? css(o.mine, 0.4 + o.hot * 0.6) : 'rgba(150,190,210,.22)'; g.stroke(); g.globalAlpha = 1;
    },
    soft(cam, o, m) { put(m); if (o.hollow) { g.lineWidth = 1.5; g.strokeStyle = css(o.col, o.col[3]); round(o.w, o.h, o.radius); g.stroke(); return; } if (o.add) { g.lineWidth = o.blur * 0.55; g.strokeStyle = css(o.col, o.col[3]); round(o.w + o.blur * 0.4, o.h + o.blur * 0.4, o.radius + 2); g.stroke(); } else { g.fillStyle = css(o.col, o.col[3] * (o.blur > 4 ? 0.6 : 1)); round(o.w, o.h, o.radius); g.fill(); } },
    card(cam, o, m) {
      put(m); g.globalAlpha = o.alpha * (1 - o.burn); g.save(); round(o.w, o.h, o.radius); g.clip(); const [x, y, w, h] = o.uv, C = faceOf(o.face); g.imageSmoothingEnabled = true; if (o.mirror) g.scale(-1, 1);
      g.drawImage(C, x * C.width, y * C.height, w * C.width, h * C.height, -o.w / 2, -o.h / 2, o.w, o.h);
      if (o.foil > 0.02) { const s = (o.tilt[0] * 1.5 + 10.5) % 1, a = g.createLinearGradient(-o.w / 2, -o.h / 2, o.w / 2, o.h / 2); a.addColorStop(Math.max(0, s - 0.16), 'rgba(255,255,255,0)'); a.addColorStop(s, 'rgba(190,255,240,' + (0.34 * o.foil).toFixed(3) + ')'); a.addColorStop(Math.min(1, s + 0.16), 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); }
      if (o.dim > 0.02) { g.fillStyle = 'rgba(2,7,12,' + (o.dim * 0.85).toFixed(3) + ')'; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); } if (o.flash > 0.03) { g.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, o.flash).toFixed(3) + ')'; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); } g.restore();
      if (o.ring > 0.1) { put(m); g.lineWidth = o.ring; g.strokeStyle = css(o.rim); round(o.w - o.ring, o.h - o.ring, o.radius); g.stroke(); } g.globalAlpha = 1;
    },
    rune(cam, o, m) { put(m); const u = o.w / 16, upTo = o.go * 256; g.globalAlpha = o.fade; o.rune.cells.forEach((c, i) => { if (!c || (Math.hypot((i % 16) - 7.5, Math.floor(i / 16) - 7.5) / 10.6) * 200 > upTo) return; g.fillStyle = css(c === 1 ? o.ink : c === 2 ? o.accent : o.edge); g.fillRect(-o.w / 2 + (i % 16) * u + 0.5, -o.h / 2 + Math.floor(i / 16) * u + 0.5, u - 1, u - 1); }); g.globalAlpha = 1; },
    ring(cam, o, m) { put(m); g.lineWidth = 1 + (1 - o.go) * 5; g.strokeStyle = css(o.col, (1 - o.go) * o.col[3]); g.beginPath(); g.arc(0, 0, (o.w / 2) * o.go, 0, 6.2832); g.stroke(); },
    beam(cam, o, m) { put(m); g.lineWidth = (1 - o.go) * o.h * 0.14 + 1; g.strokeStyle = css(o.col, 1 - o.go); g.beginPath(); g.moveTo(-o.w / 2, 0); g.lineTo(o.w / 2, 0); g.stroke(); },
    texts(cam, o) { flat(); g.textBaseline = 'middle'; for (const w of o.list) { const [x, y, s] = w.z === undefined ? [w.x, w.y, 1] : project(cam, w.x, w.y, w.z); g.font = FONTS[w.font || 'mono'].replace('1px', (w.size * s).toFixed(1) + 'px'); g.textAlign = w.align || 'center'; g.fillStyle = css(w.col, w.alpha === undefined ? 1 : w.alpha); g.fillText(w.s, x, y); } },
  };
  const LAID = new Set(['lane', 'soft', 'card', 'rune', 'ring', 'beam']);

  // ── all that goes by one name (a card, its shadow, its light) is one picture, kept as it was drawn ──────────────────
  const kept = new Map(), COARSE = 1 / 16;
  /** the same number while a thing is nearly as it was, wherever it lies */
  function nearly(items, ms) { const [mx, my] = ms[ms.length - 1].slice(4); grain = COARSE; n = 7; items.forEach(([what, o], i) => { const m = ms[i]; word(what); by(4096, m[0], m[1], m[2], m[3]); by(16, m[4] - mx, m[5] - my); look[what](o); }); grain = 1; return n; }
  function thing(cam, name, items, ms, is) {
    let t = kept.get(name); if (!t) kept.set(name, (t = { ...sheet(true), was: 0, holds: 0, near: 0, like: 0, x: 0, y: 0, mx: 0, my: 0, none: false, used: 0 })); t.used = now;
    const all = () => items.forEach(([what, o], i) => draw[what](cam, o, ms[i])), [mx, my] = ms[ms.length - 1].slice(4), moved = t.was !== is; t.was = is; let paint = t.holds !== is;
    if (moved && paint) { if (items[0][0] === 'lane') { all(); return; } const like = nearly(items, ms), turning = t.like !== like; t.like = like; if (t.near === like) paint = false; else if (turning) { all(); return; } }      // turning or growing: straight onto the board
    if (paint) {
      let x0 = canvas.width, y0 = canvas.height, x1 = 0, y1 = 0; t.holds = is; t.near = nearly(items, ms); t.mx = mx; t.my = my;
      items.forEach(([, o], i) => { const m = ms[i], pad = 2 + (o.blur || 0) * 0.5, a = o.w / 2 + pad, b = o.h / 2 + pad, ex = Math.abs(m[0]) * a + Math.abs(m[2]) * b, ey = Math.abs(m[1]) * a + Math.abs(m[3]) * b; x0 = Math.min(x0, m[4] - ex); x1 = Math.max(x1, m[4] + ex); y0 = Math.min(y0, m[5] - ey); y1 = Math.max(y1, m[5] + ey); });
      x0 = Math.floor(x0); y0 = Math.floor(y0); const w = Math.ceil(x1) - x0, h = Math.ceil(y1) - y0; t.none = x1 < 0 || y1 < 0 || x0 > canvas.width || y0 > canvas.height; if (t.none) return;
      if (t.canvas.width !== w || t.canvas.height !== h) { t.canvas.width = w; t.canvas.height = h; } else { t.g.setTransform(1, 0, 0, 1, 0, 0); t.g.clearRect(0, 0, w, h); }
      t.x = x0; t.y = y0; g = t.g; ox = x0; oy = y0; all(); g = G; ox = oy = 0;
    }
    if (!t.none) { dots(); g.drawImage(t.canvas, t.x + Math.round(mx - t.mx), t.y + Math.round(my - t.my)); }
  }

  let there = null, jolt = '', gone = false;
  /** forget everything kept: the next picture is painted from nothing */
  function fresh() { there = null; under = ''; kept.clear(); faces.clear(); bare.canvas.width = ground.canvas.width = 1; }
  return {
    kind: 'canvas', get scale() { return scale; }, lost: false, letters() { there = null; },
    resize(w, h, dpr, s = scale) { W = w; H = h; scale = s; k = dpr * s; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); there = null; }, fresh,
    frame(v) {
      if (G.isContextLost && G.isContextLost()) { gone = true; return; } if (gone) { gone = false; fresh(); }                // what a browser had put on a graphics card went with it
      now++; tidy(faces, 60); tidy(kept, 60); const { sx, sy } = v.cam, cam = sx || sy ? { ...v.cam, sx: 0, sy: 0 } : v.cam, move = Math.abs(sx) + Math.abs(sy) > 0.6 ? `translate(${Math.round(sx)}px,${Math.round(sy)}px)` : ''; if (move !== jolt) canvas.style.transform = jolt = move;
      const a = Math.min(0.75, v.lens.dof * 0.5 + v.lens.hush), list = a > 0.01 ? [...v.board, ['veil', { a }], ...v.over] : [...v.board, ...v.over], ms = [], is = [];
      n = 7; by(1, W, H, cam.D); by(1e6, cam.rx, cam.ry, k); const seed = n; let dust = null;
      for (const [what, o] of list) { n = seed; word(what); const m = LAID.has(what) ? place(cam, o) : null; if (m) { by(4096, m[0], m[1], m[2], m[3]); by(16, m[4], m[5]); } if (what === 'dust') dust = o; look[what](o); ms.push(m); is.push(n); }
      n = seed; for (const x of is) add(x); if (n === there) return; there = n; lay(cam, dust);
      for (let i = 0; i < list.length;) {
        const [what, o] = list[i]; let j = i + 1; if (o.id === undefined) { draw[what](cam, o, ms[i]); i = j; continue; }
        while (j < list.length && list[j][1].id === o.id) j++; n = seed; for (let q = i; q < j; q++) add(is[q]); thing(cam, o.id, list.slice(i, j), ms.slice(i, j), n); i = j;
      }
    },
    finish() {},
  };
}
