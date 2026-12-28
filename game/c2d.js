// game/c2d.js — THE SAME BOARD WITHOUT A GRAPHICS CARD: the list game/scene.js makes, drawn on a plain 2D canvas, so a
// phone or a locked-down office machine still plays. Same places, same numbers; the lens, the foil and the dissolve are
// drawn more simply.
import { frame, project } from './cam.js';
import { FONTS } from './letters.js';

const css = (c, a = 1) => 'rgba(' + c.slice(0, 3).map((v) => Math.round(Math.min(1, v) * 255)).join() + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
export function createC2D(canvas) {
  const g = canvas.getContext('2d', { alpha: false }); let W = 1, H = 1, k = 1, scale = 1;
  const put = (cam, o) => { const f = frame(cam, o), s = cam.D / Math.max(60, cam.D - f.at[2]); g.setTransform((f.ex[0] / o.w) * s * k, (f.ex[1] / o.w) * s * k, (f.ey[0] / o.h) * s * k, (f.ey[1] / o.h) * s * k, (cam.W / 2 + f.at[0] * s + cam.sx) * k, (cam.H / 2 + f.at[1] * s + cam.sy) * k); };
  const round = (w, h, r) => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
  const plain = () => g.setTransform(k, 0, 0, k, 0, 0);
  // a face is set in ordinary memory (game/art.js), and drawn from there every pixel of it is sent over again for every
  // picture. The board keeps a copy of its own, made anew only when the face's stamp moves on
  const faces = new Map(); let now = 0;
  function faceOf(f) {
    let t = faces.get(f.key); if (!t) { const c = document.createElement('canvas'); c.width = f.canvas.width; c.height = f.canvas.height; faces.set(f.key, (t = { canvas: c, g: c.getContext('2d', { alpha: false }), stamp: -1, used: 0 })); }
    if (t.stamp !== f.stamp) { t.stamp = f.stamp; t.g.drawImage(f.canvas, 0, 0); } t.used = now; return t.canvas;
  }
  function tidy() { if (faces.size < 60) return; for (const [key, t] of [...faces].sort((a, b) => a[1].used - b[1].used).slice(0, 20)) { t.canvas.width = 0; faces.delete(key); } }
  const tints = new Map(), fifth = (v) => Math.round(Math.max(0, Math.min(1, v)) * 31);
  const draw = {
    floor(cam, o) { plain(); const a = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75); a.addColorStop(0, '#0a1826'); a.addColorStop(1, '#02070c'); g.fillStyle = a; g.fillRect(0, 0, W, H); },
    // a dot is a case, and there are hundreds: those of one tint go down together, the tint set once
    dots(cam, o) {
      plain(); const few = o.n > 1500 ? Math.ceil(o.n / 700) : 1, d = o.data; if (tints.size > 600) tints.clear(); for (const l of tints.values()) l.length = 0;
      for (let q = 0; q < o.n * 8; q += few * 8) {
        const a = fifth(d[q + 7] > 1.5 ? d[q + 7] - 2 : d[q + 7]); if (!a) continue; const [x, y, s] = project(cam, d[q], d[q + 1], d[q + 2]), r = Math.max(1, d[q + 3] * s), key = (fifth(d[q + 4]) << 15) | (fifth(d[q + 5]) << 10) | (fifth(d[q + 6]) << 5) | a;
        let l = tints.get(key); if (!l) tints.set(key, (l = [])); l.push(x - r / 2, y - r / 2, r);
      }
      for (const [key, l] of tints) if (l.length) { g.fillStyle = css([(key >> 15) / 31, ((key >> 10) & 31) / 31, ((key >> 5) & 31) / 31], (key & 31) / 31); for (let j = 0; j < l.length; j += 3) g.fillRect(l[j], l[j + 1], l[j + 2], l[j + 2]); }
    },
    lane(cam, o) {
      put(cam, o); g.globalAlpha = o.seen; round(o.w - 4, o.h - 4, 14); const seam = Math.max(0.12, Math.min(0.88, 0.5 + ((0.5 - o.share) * o.band * 2.4) / o.h)), a = g.createLinearGradient(0, -o.h / 2, 0, o.h / 2);
      a.addColorStop(0, css(o.foe, 0.05)); a.addColorStop(Math.max(0, seam - 0.09), css(o.foe, 0.1 + o.flow * 0.16)); a.addColorStop(seam, css(o.lead >= 0 ? o.mine : o.foe, 0.8)); a.addColorStop(Math.min(1, seam + 0.09), css(o.mine, 0.1 + o.flow * 0.16 + o.hot * 0.2)); a.addColorStop(1, css(o.mine, 0.05 + o.hot * 0.12));
      g.fillStyle = 'rgba(6,16,26,.9)'; g.fill(); g.fillStyle = a; g.fill(); g.lineWidth = 1.5 + Math.max(o.hot, o.warn) * 2; g.strokeStyle = o.warn > 0.3 ? css([1, 0.42, 0.42], 0.9) : o.hot > 0.05 ? css(o.mine, 0.4 + o.hot * 0.6) : 'rgba(150,190,210,.22)'; g.stroke(); g.globalAlpha = 1;
    },
    soft(cam, o) { put(cam, o); if (o.hollow) { g.lineWidth = 1.5; g.strokeStyle = css(o.col, o.col[3]); round(o.w, o.h, o.radius); g.stroke(); return; } if (o.add) { g.lineWidth = o.blur * 0.55; g.strokeStyle = css(o.col, o.col[3]); round(o.w + o.blur * 0.4, o.h + o.blur * 0.4, o.radius + 2); g.stroke(); } else { g.fillStyle = css(o.col, o.col[3] * (o.blur > 4 ? 0.6 : 1)); round(o.w, o.h, o.radius); g.fill(); } },
    card(cam, o) {
      put(cam, o); g.globalAlpha = o.alpha * (1 - o.burn); g.save(); round(o.w, o.h, o.radius); g.clip(); const [x, y, w, h] = o.uv, C = faceOf(o.face); g.imageSmoothingEnabled = true; if (o.mirror) g.scale(-1, 1);
      g.drawImage(C, x * C.width, y * C.height, w * C.width, h * C.height, -o.w / 2, -o.h / 2, o.w, o.h);
      if (o.foil > 0.02) { const s = (o.tilt[0] * 1.5 + 10.5) % 1, a = g.createLinearGradient(-o.w / 2, -o.h / 2, o.w / 2, o.h / 2); a.addColorStop(Math.max(0, s - 0.16), 'rgba(255,255,255,0)'); a.addColorStop(s, 'rgba(190,255,240,' + (0.34 * o.foil).toFixed(3) + ')'); a.addColorStop(Math.min(1, s + 0.16), 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); }
      if (o.dim > 0.02) { g.fillStyle = 'rgba(2,7,12,' + (o.dim * 0.85).toFixed(3) + ')'; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); } if (o.flash > 0.03) { g.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, o.flash).toFixed(3) + ')'; g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); } g.restore();
      if (o.ring > 0.1) { put(cam, o); g.lineWidth = o.ring; g.strokeStyle = css(o.rim); round(o.w - o.ring, o.h - o.ring, o.radius); g.stroke(); } g.globalAlpha = 1;
    },
    rune(cam, o) { put(cam, o); const u = o.w / 16, n = o.go * 256; g.globalAlpha = o.fade; o.rune.cells.forEach((c, i) => { if (!c || (Math.hypot((i % 16) - 7.5, Math.floor(i / 16) - 7.5) / 10.6) * 200 > n) return; g.fillStyle = css(c === 1 ? o.ink : c === 2 ? o.accent : o.edge); g.fillRect(-o.w / 2 + (i % 16) * u + 0.5, -o.h / 2 + Math.floor(i / 16) * u + 0.5, u - 1, u - 1); }); g.globalAlpha = 1; },
    ring(cam, o) { put(cam, o); g.lineWidth = 1 + (1 - o.go) * 5; g.strokeStyle = css(o.col, (1 - o.go) * o.col[3]); g.beginPath(); g.arc(0, 0, (o.w / 2) * o.go, 0, 6.2832); g.stroke(); },
    beam(cam, o) { put(cam, o); g.lineWidth = (1 - o.go) * o.h * 0.14 + 1; g.strokeStyle = css(o.col, 1 - o.go); g.beginPath(); g.moveTo(-o.w / 2, 0); g.lineTo(o.w / 2, 0); g.stroke(); },
    texts(cam, o) { plain(); g.textBaseline = 'middle'; for (const w of o.list) { const [x, y, s] = w.z === undefined ? [w.x, w.y, 1] : project(cam, w.x, w.y, w.z); g.font = FONTS[w.font || 'mono'].replace('1px', (w.size * s).toFixed(1) + 'px'); g.textAlign = w.align || 'center'; g.fillStyle = css(w.col, w.alpha === undefined ? 1 : w.alpha); g.fillText(w.s, x, y); } },
  };
  return {
    kind: 'canvas', resize(w, h, dpr, s = scale) { W = w; H = h; scale = s; k = dpr * s; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); },
    get scale() { return scale; }, lost: false, letters() {},
    frame(v) { now++; tidy(); for (const [what, o] of v.board) draw[what](v.cam, o); if (v.lens.dof > 0.02 || v.lens.hush > 0.02) { plain(); g.fillStyle = 'rgba(2,7,12,' + Math.min(0.75, v.lens.dof * 0.5 + v.lens.hush).toFixed(3) + ')'; g.fillRect(0, 0, W, H); } for (const [what, o] of v.over) draw[what](v.cam, o); },
    finish() {},
  };
}
