// game/art.js — THE FACES. Every creature, scene, frame and card back is drawn by the estate's own painter
// (vendor/pixelwhisperer/kards, integer-only, the engine a card's PNG is checked against); this file sets the game's
// facts over the foot of that face: the name, the two strongest rules, the measured number, the cost and the hearts.
import { linesOf } from './words.js';

const W = 384, H = 560;
const TINT = { up: '#ffcf6a', down: '#7fa3bd', ink: '#e9f2f6', soft: '#aebecb', mute: '#6f8698', teal: '#49e8c8', panel: '#050c16' };

export function createArt({ work, factsOf, infoOf, makers }) {
  // faces are set in ordinary memory: on a canvas of the graphics card the first few made Chrome build its own programs for
  // text and shadows, and the picture stood still for a fifth of a second just as the hand turned over
  const PLAIN = { willReadFrequently: true }, faces = new Map(), backs = [null, null], tmp = document.createElement('canvas'), tg = tmp.getContext('2d', PLAIN);
  tmp.width = 192; tmp.height = 280;
  const blank = (key) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', PLAIN); g.fillStyle = '#071220'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1b3042'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); return { key, stamp: 1, canvas: c, g, px: null, back: null, bw: 0, bh: 0, on: false, copies: new Set() }; };

  function fit(g, text, wide) { if (g.measureText(text).width <= wide) return text; let s = text; while (s.length > 2 && g.measureText(s + '…').width > wide) s = s.slice(0, -1); return s.trimEnd() + '…'; }
  function gem(g, x, y, r, value) {
    const k = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); k.addColorStop(0, '#fff0c4'); k.addColorStop(0.45, '#ffcf6a'); k.addColorStop(1, '#9a6512');
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.beginPath(); for (let q = 0; q < 6; q++) { const a = Math.PI / 6 + (q * Math.PI) / 3; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = k; g.fill(); g.restore(); g.lineWidth = 3; g.strokeStyle = '#2a1903'; g.stroke();
    g.fillStyle = '#1a0e02'; g.font = '700 ' + Math.round(r * 1.18) + 'px "JetBrains Mono"'; g.textAlign = 'center'; g.fillText(String(value), x, y + r * 0.42);
  }
  /** the measured number, on its own plate in the corner a fanned hand still shows */
  function badge(g, x, y, w, h, text, guest) {
    const k = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); k.addColorStop(0, guest ? '#e6d5ff' : '#b9fff0'); k.addColorStop(0.5, guest ? '#c39bff' : '#49e8c8'); k.addColorStop(1, guest ? '#7d52c4' : '#1b8d78');
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 12); g.fillStyle = k; g.fill(); g.restore(); g.lineWidth = 3; g.strokeStyle = '#021a16'; g.stroke();
    g.fillStyle = '#021310'; g.font = '700 41px "JetBrains Mono"'; g.textAlign = 'center'; g.fillText(text, x, y + 15);
  }
  /** one heart for every rule its mind reads by */
  function heart(g, x, y, n) {
    const k = g.createLinearGradient(0, y - 34, 0, y + 34); k.addColorStop(0, '#ffb3a8'); k.addColorStop(0.45, '#ff6b6b'); k.addColorStop(1, '#8f2230');
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.beginPath(); g.moveTo(x, y + 34); g.bezierCurveTo(x - 58, y - 4, x - 34, y - 44, x, y - 18); g.bezierCurveTo(x + 34, y - 44, x + 58, y - 4, x, y + 34); g.closePath(); g.fillStyle = k; g.fill(); g.restore(); g.lineWidth = 3; g.strokeStyle = '#2a0508'; g.stroke();
    g.fillStyle = '#fff'; g.font = '700 ' + (n > 9 ? 32 : 37) + 'px "JetBrains Mono"'; g.textAlign = 'center'; g.strokeStyle = 'rgba(60,5,10,.75)'; g.lineWidth = 5; g.strokeText(String(n), x, y + 12); g.fillText(String(n), x, y + 12);
  }
  /** the painter's face, then the game's facts over its foot */
  function compose(f) {
    const { g } = f, i = infoOf(f.key); if (!f.px) return;
    tg.putImageData(new ImageData(f.px, 192, 280), 0, 0); g.imageSmoothingEnabled = false; g.drawImage(tmp, 0, 0, W, H);
    const hue = i.guest ? '#c39bff' : TINT.teal, rules = linesOf(i.rules || []), room = rules.length > 5 ? 4 : 5, more = rules.slice(room).reduce((n, r) => n + r.at.length, 0);
    g.fillStyle = TINT.panel; g.fillRect(14, 354, 356, 194); g.fillStyle = hue; g.fillRect(14, 354, 356, 3);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = TINT.ink; g.font = '700 31px "Hanken Grotesk"'; g.fillText(fit(g, i.name, 210), 28, 393);
    g.textAlign = 'right'; g.fillStyle = i.guest ? hue : TINT.mute; g.font = '700 15px "JetBrains Mono"'; g.fillText(i.guest ? 'GUEST' : i.hearts ? i.hearts + (i.hearts === 1 ? ' RULE' : ' RULES') : '', 358, 390);
    // each heart is one rule the mind reads by; a rule that breaks in a lane is a heart gone
    g.textAlign = 'left'; rules.slice(0, room).forEach((r, k) => { const y = 426 + k * 26; g.fillStyle = r.up ? TINT.up : TINT.down; g.font = '700 15px "JetBrains Mono"'; g.fillText(r.up ? '▲' : '▼', 28, y); g.fillStyle = TINT.soft; g.font = '500 20px "Hanken Grotesk"'; if (g.measureText(r.one + r.times).width > 304) g.font = '500 18px "Hanken Grotesk"'; g.fillText(fit(g, r.one, 304 - g.measureText(r.times).width) + r.times, 50, y); });
    if (more) { g.fillStyle = TINT.mute; g.font = '500 18px "Hanken Grotesk"'; g.fillText('and ' + more + ' more', 50, 426 + room * 26); }
    if (i.gate !== null && i.gate !== undefined) badge(g, 65, 326, 106, 60, (i.gate / 10000).toFixed(1), i.guest);
    if (i.hearts) heart(g, 338, 326, i.hearts);
    if (i.cost) gem(g, 42, 42, 37, i.cost);
    f.on = true; f.stamp++; for (const c of f.copies) { const cv = c.of.deref(); if (!cv || (!cv.isConnected && performance.now() - c.at > 4000)) f.copies.delete(c); else copy(f, cv); }
  }
  /** a face on a page's own canvas. It follows: painted later, or painted again, it is there too */
  const copy = (f, cv) => { cv.width = W; cv.height = H; cv.getContext('2d').drawImage(f.canvas, 0, 0); };
  /** what a picture is painted from: a card's facts and its skin */
  const seen = (id) => { const { facts, theme } = factsOf(id); return { facts, theme, as: JSON.stringify([facts, theme]) }; };
  // one hand paints, two faces ahead of itself; a face somebody is looking at goes to the front of the line
  const line = []; let out = 0;
  function ask(f, first) { const at = line.indexOf(f); if (at >= 0) line.splice(at, 1); if (first) line.unshift(f); else line.push(f); next(); }
  function next() { while (out < 2 && line.length) { const f = line.shift(), { facts, theme, as } = seen(f.key); f.wants = as; out++; work('face', { facts, theme }).then((r) => { out--; next(); if (!r.ok || f.wants !== as) return; f.px = r.px; f.back = r.back; f.bw = r.bw; f.bh = r.bh; compose(f); for (const w of waiting.splice(0)) w(); }); } }
  const waiting = [];
  function face(id, first) { let f = faces.get(id); if (!f) { f = blank(id); faces.set(id, f); ask(f, first); } else if (first && line.includes(f)) ask(f, true); return f; }

  return {
    face,
    /** is this card's face painted? until it is, the card lies face down */
    on: (id) => face(id).on,
    /** start painting before a card is needed; resolves when all of them have faces (or after a while, if a worker is slow) */
    async ready(ids, ms = 4000) { const until = performance.now() + ms; ids.forEach(face); while (ids.some((id) => !faces.get(id).on) && performance.now() < until) await Promise.race([new Promise((r) => { waiting.push(r); }), new Promise((r) => { setTimeout(r, 120); })]); },
    back(side) {
      if (!backs[side]) { const f = blank('back/' + side); backs[side] = f; work('back', { maker: makers()[side], theme: side ? 'blockcraft-v1' : 'synthwave-v1' }).then((r) => { if (!r.ok) return; tg.putImageData(new ImageData(r.px, 192, 280), 0, 0); f.g.imageSmoothingEnabled = false; f.g.drawImage(tmp, 0, 0, W, H); f.stamp++; }); }
      return backs[side];
    },
    /** a card's facts have changed: set them again, and paint again when what it is painted from has */
    fresh(id) { const f = faces.get(id); if (!f) return; if (f.px && seen(id).as !== f.wants) ask(f, true); compose(f); },
    freshAll() { for (const f of faces.values()) if (f.px) compose(f); },
    /** a face on a page's own canvas, for the panels */
    onto(canvas, id) { const f = face(id, true); copy(f, canvas); f.copies.add({ of: new WeakRef(canvas), at: performance.now() }); return canvas; },
  };
}
