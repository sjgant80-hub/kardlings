// game/scene.js — THE BOARD IN MOTION: where every card, lane, mote and spark is, frame by frame, as one list to draw.
// Weight comes from springs, landings from arcs; nothing here decides anything. What it shows it was told: the numbers are
// the match worker's measurements, the dots on a lane are that lane's 96 held-out cases in the order the team put them.
//
// Part of the I/O shell (a clock and a pointer live here), so not mutation-gated; tools/play-check.mjs plays it in Chrome.
import { camera, project, pick, corners, inside, faces } from './cam.js';
import { pts, diff, step } from './words.js';

const TEAL = [0.286, 0.91, 0.784], CORAL = [1, 0.42, 0.42], GOLD = [1, 0.812, 0.416], INK = [0.914, 0.949, 0.965], MUTE = [0.44, 0.53, 0.6], PALE = [0.5, 0.62, 0.7], DARK = [0.008, 0.02, 0.035];
export const COLOURS = { TEAL, CORAL, GOLD, INK, MUTE };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - (1 - t) ** 3, inout = (t) => t * t * (3 - 2 * t);
const WIN = [16 / 384, 48 / 560, 352 / 384, 304 / 560], TOKEN = [67 / 384, 48 / 560, 250 / 384, 304 / 560];
/** a spring that cannot blow up, whatever the frame rate: [place, speed] */
function spring(x, v, to, w, z, dt) { const f = 1 + 2 * dt * w * z, h = dt * w * w, d = 1 / (f + dt * h); return [(f * x + dt * v + dt * h * to) * d, (v + h * (to - x)) * d]; }
const AXES = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's', 'f'];

/** tall: a phone held upright. low: a phone on its side, wider than it is high: its lanes grow into the width, up to the turn
 *  button that stands `room` in from the edge, a notch included. u: the unit the hand is measured in, v: the lanes and what is in them */
export function layout(W, H, room = 12) {
  const tall = H > W * 1.02, low = !tall && H < 480, u = tall ? Math.min(W / 390, H / 720) : Math.min(W / (low ? 1800 : 1600), H / 900);
  if (tall) {
    // a taller phone gives the lanes the room: a wider crowd between bigger cards
    const more = Math.max(0, Math.min(540, H / u - 300) - 372), lane = { w: 122 * u, h: (372 + more) * u, gap: 5 * u, band: (92 + more * 0.42) * u }, y = -H / 2 + 54 * u + lane.h / 2, th = 65 + more * 0.05, near = th / 2 + 4.5;
    return { tall, low, u, v: u, W, H, lane, laneY: y, laneX: (i) => (i - 1) * (lane.w + lane.gap), token: { w: 55 * u, h: th * u },
      slot: (k, me) => [[-29, 29, 0][k] * u, (me ? 1 : -1) * (lane.band / 2 + [near, near, near + th + 3][k] * u)], card: { w: 104 * u, h: 151.7 * u }, handY: H / 2 - 92 * u, spread: Math.min(56 * u, W / 7.4), lift: 1.9, pick: 1.9, foe: { w: 20 * u, h: 29.2 * u },
      deck: [W / 2 + 60 * u, H / 2 - 120 * u], foeDeck: [W / 2 + 60 * u, -H / 2 + 20 * u], strip: { x: 0, w: lane.w * 0.88, dy: (13 + more * 0.066) * u }, big: (25 + more * 0.03) * u, numX: 0, numY: (33 + more * 0.17) * u, numAlign: 'center', dot: (1.9 + more * 0.003) * u };
  }
  const v = low ? u * clamp((W - 2 * (room + 88)) / (1252 * u), 1, 1.17) : u, lane = { w: 400 * v, h: 476 * v, gap: 26 * v, band: 96 * v }, y = -50 * u;
  return { tall, low, u, v, W, H, lane, laneY: y, laneX: (i) => (i - 1) * (lane.w + lane.gap), token: { w: 112 * v, h: 137 * v },
    slot: (k, me) => [(k - 1) * 123 * v, (me ? 1 : -1) * (lane.band / 2 + 82 * v)], card: { w: 160 * u, h: 233.3 * u }, handY: H / 2 - 96 * u, spread: 148 * u, lift: low ? 2.4 : 1.72, pick: low ? 1.45 : 1.4, foe: { w: 78 * u, h: 113.7 * u },
    deck: [W / 2 - 74 * u, H / 2 - 40 * u], foeDeck: [W / 2 - 74 * u, -H / 2 + 34 * u], strip: { x: 58 * v, w: 262 * v, dy: 23 * v }, big: 46 * v, numX: -186 * v, numY: 24 * v, numAlign: 'left', dot: 3.7 * v };
}

export function createScene({ art, sound, calm = false }) {
  let W = 1, H = 1, L = layout(1600, 900), cam = camera(1600, 900), t = 0, speed = 1;
  const cards = new Map(), timers = [], sparks = [], rings = [], beams = [], floats = [], runes = [];
  const lanes = [0, 1, 2].map((k) => ({ k, power: [500000, 500000], shown: [500000, 500000], crowd: [null, null], hot: 0, warn: 0, ghost: null, seen: 0, flash: 0, dots: [0, 1].map(() => Array.from({ length: 96 }, () => ({ x: 0, y: 0, tx: 0, ty: 0, wait: 0, d: Math.random() }))), won: null }));
  const S = { cards, lanes, hover: null, drag: null, hand: [], foeHand: 0, energy: 0, phase: 'title', pointer: [0, 0], shake: 0, bloom: 0.5, dof: 0, dofTo: 0, hush: 0, hushTo: 0, banner: null, target: null, hint: null, busy: false, swap: new Set(), calm, dust: null, faded: 0, still: false };   // still: no graphics card. The camera does not sway and the dust hangs where it is

  // ── time: every wait is counted in the board's own seconds, so skipping ahead skips all of it ──────────────────────
  S.sleep = (ms) => new Promise((done) => { timers.push({ at: t + ms / 1000, done }); });
  S.fast = (k) => { speed = k; };
  const tween = (ms, step, done) => { const a = t, b = ms / 1000; const run = { live: true, tick() { const k = clamp((t - a) / b, 0, 1); step(k); if (k >= 1) { run.live = false; if (done) done(); } } }; tweens.push(run); return run; };
  const tweens = [];

  S.resize = (w, h, room) => { const same = w === W && h === H; W = w; H = h; L = layout(w, h, room); const { rx, ry } = cam; cam = camera(w, h); cam.rx = rx; cam.ry = ry; S.L = L; for (const l of lanes) sort(l, 0, true), sort(l, 1, true); if (S.dust && !same) { S.dust.fit(); S.dust.look = ''; } };
  S.L = L; S.cam = () => cam; S.at = (x, y, z) => project(cam, x, y, z);

  // ── the cards ───────────────────────────────────────────────────────────────────────────────────────────────────────
  S.card = (id, more = {}) => {
    if (!cards.has(id)) cards.set(id, { id, side: 0, zone: 'deck', lane: 0, slot: 0, kept: 0, hearts: 0, gate: 0, foil: 0, x: 0, y: 0, z: 0, rx: 0, ry: Math.PI, rz: 0, s: 1, f: 0, v: Object.fromEntries(AXES.map((a) => [a, 0])), path: null, flash: 0, burn: 0, dim: 0, halo: 0, alpha: 1, kick: [0, 0], lit: 0, key: id, ...more });
    return Object.assign(cards.get(id), more);
  };
  const put = (c, p) => { for (const a of AXES) if (p[a] !== undefined) { c[a] = p[a]; c.v[a] = 0; } };
  S.put = put;
  S.remove = (id) => cards.delete(id);
  S.clear = () => { cards.clear(); sparks.length = rings.length = beams.length = floats.length = runes.length = 0; S.hand = []; S.foeHand = 0; S.hover = S.drag = S.banner = S.hint = null; S.swap.clear(); for (const l of lanes) { Object.assign(l, { power: [500000, 500000], shown: [500000, 500000], crowd: [null, null], ghost: null, seen: 0, won: null, hot: 0 }); sort(l, 0); sort(l, 1); } };

  const dims = (c) => { const a = c.side === 1 && c.zone === 'foe' ? L.foe : L.card; return { w: mix(a.w, L.token.w, c.f), h: mix(a.h, L.token.h, c.f) }; };
  /** where the opponent holds card k of n: a fan along the top; on a phone a small row between the question and the buttons */
  S.foeAt = (k, n) => { if (L.tall) return [...pick(cam, W - 104 - (n - 1 - k) * Math.min(12, 36 / Math.max(1, n - 1)) * L.u, 43, 10).slice(0, 2), 0]; const off = k - (n - 1) / 2; return [off * 46 * L.u, -H / 2 + 2 * L.u - Math.abs(off) * 2, off * -0.03]; };
  /** where a card wants to be */
  function aim(c, k, n) {
    if (c.zone === 'hand') {
      const m = (n - 1) / 2, spread = Math.min(L.spread, (W * (L.tall ? 0.8 : 0.62)) / Math.max(1, n)), snug = L.tall ? 1 : Math.min(1, spread / (L.card.w * 0.9)), over = S.hover === c.id && !S.drag, h = S.hand.indexOf(S.hover), push = over || h < 0 || S.drag ? 0 : clamp(1 - (Math.abs(k - h) - 1) * 0.45, 0, 1) * Math.sign(k - h) * L.card.w * (L.tall ? 0.34 : 0.3), a = (k - m) * (L.tall ? 0.055 : 0.045);
      const down = art.on(c.id) ? 0 : Math.PI;                       // a face still being painted lies face down, then turns over
      if (S.phase === 'keep') { const gap = Math.min(L.card.w * (L.low ? 2.2 : 1.75), (W * 0.94) / n); return { x: (k - m) * gap, y: (L.tall ? 10 : L.low ? -46 : -12) * L.u, z: 60, rx: -cam.rx, ry: down, rz: 0, s: Math.min(L.tall ? 0.86 : L.low ? 2 : 1.5, (gap * 0.93) / L.card.w), f: 0 }; }
      if (over && !down) {                                           // read large, and whole: it stands on the foot of the screen, inside both edges. Once picked, no larger than leaves the lanes in sight, and on an upright phone clear of End turn
        const held = S.picked && S.picked() === c.id, s = held ? L.pick : L.lift, near = project(cam, 0, H / 4, 90)[2], w = (L.card.w * s) / 2, h = (L.card.h * s * near) / 2, side = (W / 2 - 8) / near - w;
        return { x: clamp((k - m) * spread, -side, held && L.tall ? (W / 2 - 132) / near - w : side), y: pick(cam, W / 2, H - (L.tall ? 14 : 5) - h, 90)[1], z: 90, rx: -cam.rx, ry: (S.pointer[0] - W / 2 - c.x) / W * 0.9, rz: 0, s, f: 0 };
      }
      return { x: (k - m) * spread + push, y: L.handY + (k - m) ** 2 * 3.4 * L.u, z: 24 + k * 0.6, rx: -cam.rx, ry: down, rz: a, s: snug, f: 0 };
    }
    if (c.zone === 'drag') {
      const [x, y] = pick(cam, S.pointer[0], S.pointer[1], 90), s = S.target === null ? 1.12 : 0.8;
      return { x, y: y - (S.touch ? L.card.h * 0.42 : 0), z: 90, rx: clamp(c.v.y / -5200, -0.5, 0.5) - cam.rx, ry: clamp(c.v.x / 4200, -0.6, 0.6), rz: clamp(c.v.x / 9000, -0.16, 0.16), s, f: 0 };
    }
    if (c.zone === 'board') { const [dx, dy] = L.slot(c.slot, c.side === 0), h = S.hover === c.id; return { x: L.laneX(c.lane) + dx + c.kick[0], y: L.laneY + dy + c.kick[1], z: h ? 34 : 5, rx: 0, ry: h ? (S.pointer[0] - W / 2 - c.x) / W : 0, rz: 0, s: h ? 1.09 : 1, f: 1 }; }
    if (c.zone === 'foe') { const [x, y, rz] = S.foeAt(k, n); return { x, y, z: 10 + k, rx: 0, ry: Math.PI, rz, s: 1, f: 0 }; }
    if (c.zone === 'show') return c.to;
    const d = c.side ? L.foeDeck : L.deck; return { x: d[0], y: d[1], z: 0, rx: 0, ry: Math.PI, rz: 0, s: 0.62, f: 0 };
  }
  /** a card thrown on an arc to where it will stand; lands with its weight */
  S.throwTo = (c, to, ms, lift, land) => { const from = Object.fromEntries(AXES.map((a) => [a, c[a]])); c.path = { a: t, ms, from, to, lift, land }; };
  S.landing = (c) => { const [dx, dy] = L.slot(c.slot, c.side === 0); return { x: L.laneX(c.lane) + dx, y: L.laneY + dy, z: 5, rx: 0, ry: 0, rz: 0, s: 1, f: 1 }; };

  // ── a lane’s crowd: each dot one held-out case, placed left to right as the team there orders them ─────────────────
  function spot(l, side) { return [L.laneX(l.k) + L.strip.x, L.laneY + (side ? -1 : 1) * L.strip.dy]; }
  function sort(l, side, now = false) {
    const places = l.crowd[side], [cx, cy] = spot(l, side), list = l.dots[side], w = L.strip.w, at = new Map();
    list.forEach((d, k) => { const p = places ? places[k] : 1 + 190 * ((k * 61 + 17 * l.k) % 96) / 95; if (!at.has(p)) at.set(p, []); at.get(p).push(k); });
    for (const [p, ks] of at) { const gap = Math.min(L.dot * 0.98, (L.strip.dy * 1.62) / ks.length); ks.sort((a, b) => a - b).forEach((k, n) => { const d = list[k]; d.tx = cx + (p / 192 - 0.5) * w; d.ty = cy + (places ? (n - (ks.length - 1) / 2) * gap : (d.d - 0.5) * L.strip.dy * 0.9); d.wait = now ? 0 : d.d * 0.22; if (now) { d.x = d.tx; d.y = d.ty; } }); }
  }
  S.setLane = (k, side, power, crowd, quiet) => { const l = lanes[k], was = l.power[side]; l.power[side] = power; if (crowd !== undefined) { l.crowd[side] = crowd; sort(l, side); } if (!quiet && power !== was) { l.flash = 1; S.float(step(was, power), L.laneX(k) + (L.tall ? 30 * L.u : L.numX + 178 * L.u), L.laneY + (side ? -1 : 1) * (L.numY + (L.tall ? 16 : 0) * L.u) + (L.tall ? 0 : 12 * L.u), power > was ? (side ? CORAL : TEAL) : PALE, (L.tall ? 15 : 30) * L.u); } };
  S.preview = (k, ghost) => { for (const l of lanes) { const g = l.k === k ? ghost : null; if (l.ghost === g) continue; const had = l.ghost; l.ghost = g; if (g && g.crowd) { const keep = l.crowd[0]; l.crowd[0] = g.crowd; sort(l, 0); l.crowd[0] = keep; } else if (had) sort(l, 0); } };

  // ── sparks, rings, beams, words that rise ───────────────────────────────────────────────────────────────────────────
  S.burst = (x, y, z, n, col, power = 1) => { const m = calm ? 0.3 : 1; for (let k = 0; k < n * m && sparks.length < 900; k++) { const a = Math.random() * 6.283, v = (60 + Math.random() * 380) * power * L.u; sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 60 + Math.random() * 260 * power, life: 1, die: 1.1 + Math.random() * 1.6, size: (1.6 + Math.random() * 3) * L.u + 0.6, col }); } };
  S.ring = (x, y, size, col, ms = 520) => rings.push({ x, y, size, col, a: t, ms });
  S.beam = (a, b, col, ms = 380) => beams.push({ a, b, col, at: t, ms });
  S.float = (s, x, y, col, size, ms = 1200) => floats.push({ s, x, y, col, size, a: t, ms });
  S.quake = (n) => { if (!calm) S.shake = Math.max(S.shake, n); };
  S.say = (s, col = INK, ms = 1300, sub = '') => { S.banner = { s, sub, col, a: t, ms }; };
  S.rune = (r) => { const o = { ...r, a: t }; runes.push(o); S.bloom = calm ? 0.7 : 1.7; return o; };

  // ── the dust: one mote for every held-out case of the business on the table; gold for each that happened ─────────────
  S.fillDust = (rows, yes) => {
    const n = Math.min(rows, 8200), data = new Float32Array(n * 8), p = new Float32Array(n * 7), share = yes / rows;
    const fit = () => { for (let k = 0; k < n; k++) { p[k * 7] = (Math.random() - 0.5) * W * 1.5; p[k * 7 + 1] = (Math.random() - 0.5) * H * 1.5; p[k * 7 + 2] = -330 + Math.random() * 560; } };
    for (let k = 0; k < n; k++) { p[k * 7 + 3] = Math.random() * 6.28; p[k * 7 + 4] = 0.3 + Math.random() * 0.8; p[k * 7 + 5] = 0.9 + Math.random() ** 3 * 2.4; p[k * 7 + 6] = k < n * share ? 1 : 0; }
    fit(); S.dust = { n, rows, yes, data, p, fit, born: t };
  };
  function dustList() {
    const { n, data, p, born } = S.dust, up = clamp((t - born) / 2.2, 0, 1), many = Math.sqrt(1600 / Math.max(1600, n)), lead = lanes.map((l) => clamp((l.power[0] - l.power[1]) / 120000, -1, 1) * l.seen), at = S.still ? 0 : t;
    if (S.still) { const look = [up, ...lead].map((v) => Math.round(v * 6)).join(); if (look === S.dust.look) return S.dust; S.dust.look = look; }
    for (let k = 0; k < n; k++) {
      const i = k * 7, o = k * 8, a = p[i + 3], v = p[i + 4], x = p[i] + Math.sin(at * 0.09 * v + a) * 46, y = p[i + 1] + Math.cos(at * 0.07 * v + a * 1.7) * 38 - ((at * 5 * v) % 60) * 0.4, z = p[i + 2], j = clamp(Math.round(x / (L.lane.w + L.lane.gap)) + 1, 0, 2), g = lead[j], near = Math.exp(-(((y - L.laneY) / (L.lane.h * 0.42)) ** 2)) * Math.abs(g), gold = p[i + 6], tw = 0.6 + 0.4 * Math.sin(at * v + a * 9);
      data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = (p[i + 5] * 1.25 + Math.abs(z - 20) * 0.016) * (L.tall ? 0.8 : 1);
      const c = g > 0 ? TEAL : CORAL, r = gold ? GOLD : PALE; data[o + 4] = mix(r[0], c[0], near * 0.6); data[o + 5] = mix(r[1], c[1], near * 0.6); data[o + 6] = mix(r[2], c[2], near * 0.6);
      data[o + 7] = 2 + (gold ? 0.8 : 0.42) * tw * up * many * (1 + near * 1.3) / (1 + Math.abs(z - 20) * 0.004);
    }
    return S.dust;
  }

  // ── one step of the clock ───────────────────────────────────────────────────────────────────────────────────────────
  // It keeps up with the player's: where pictures come slowly, the time between two of them is taken in several steps
  S.step = (real) => { for (let left = Math.min(0.25, real); left > 0.0005; left -= 0.05) tick(Math.min(0.05, left) * speed); };
  const tick = (dt) => {
    t += dt; S.t = t;
    for (let k = timers.length - 1; k >= 0; k--) if (timers[k].at <= t) timers.splice(k, 1)[0].done();
    for (let k = tweens.length - 1; k >= 0; k--) { tweens[k].tick(); if (!tweens[k].live) tweens.splice(k, 1); }
    const px = (S.pointer[0] / W - 0.5) || 0, py = (S.pointer[1] / H - 0.5) || 0; cam.ry += ((calm || S.still ? 0 : px * 0.05) - cam.ry) * (1 - Math.exp(-dt * 5)); cam.rx += (0.12 - (calm || S.still ? 0 : py * 0.035) - cam.rx) * (1 - Math.exp(-dt * 5));
    S.shake *= Math.exp(-dt * 9); cam.sx = Math.sin(t * 71) * S.shake; cam.sy = Math.cos(t * 83) * S.shake; S.bloom += ((S.busy ? 0.75 : 0.55) - S.bloom) * (1 - Math.exp(-dt * 1.6)); S.dof += (S.dofTo - S.dof) * (1 - Math.exp(-dt * 7)); S.hush += (S.hushTo - S.hush) * (1 - Math.exp(-dt * 6));
    const foes = [...cards.values()].filter((c) => c.zone === 'foe');
    for (const c of cards.values()) {
      if (c.path) {
        const p = c.path, k = clamp(((t - p.a) * 1000) / p.ms, 0, 1), e = p.ms > 300 ? inout(k) : ease(k); for (const a of AXES) c[a] = mix(p.from[a], p.to[a], e); c.z += Math.sin(k * Math.PI) * p.lift; c.s *= 1 + Math.sin(k * Math.PI) * 0.12;
        if (k >= 1) { c.path = null; for (const a of AXES) { c[a] = p.to[a]; c.v[a] = 0; } if (p.land) p.land(c); }
      } else {
        const list = c.zone === 'hand' ? S.hand : foes, k = c.zone === 'hand' ? S.hand.indexOf(c.id) : foes.indexOf(c), to = aim(c, k, list.length), w = c.zone === 'drag' ? 34 : c.zone === 'board' ? 20 : 15;
        for (const a of AXES) [c[a], c.v[a]] = spring(c[a], c.v[a], to[a], w, a === 'x' || a === 'y' ? 0.86 : 1, dt);
      }
      c.flash *= Math.exp(-dt * 7); c.kick[0] *= Math.exp(-dt * 11); c.kick[1] *= Math.exp(-dt * 11);
      const can = c.zone === 'hand' && S.phase === 'play' && !S.busy && c.cost <= S.energy; c.halo += ((can || c.id === S.hint || (S.phase === 'keep' && S.swap.has(c.id)) ? 1 : 0) - c.halo) * (1 - Math.exp(-dt * 9)); c.dim += ((c.zone === 'hand' && S.phase === 'play' && !can && !S.busy ? 0.42 : S.phase === 'keep' && S.swap.has(c.id) ? 0.5 : 0) - c.dim) * (1 - Math.exp(-dt * 9));
    }
    for (const l of lanes) {
      const tgt = l.ghost ? [l.ghost.power, l.power[1]] : l.power; for (const i of [0, 1]) l.shown[i] += (tgt[i] - l.shown[i]) * (1 - Math.exp(-dt * 9)); l.hot += ((S.target === l.k ? 1 : 0) - l.hot) * (1 - Math.exp(-dt * 14)); l.warn += ((S.target === l.k && S.refuse ? 1 : 0) - l.warn) * (1 - Math.exp(-dt * 14)); l.flash *= Math.exp(-dt * 3);
      l.seen += ((S.phase === 'title' && !S.attract ? 0 : 1) - l.seen) * (1 - Math.exp(-dt * 2.4));
      for (const side of l.dots) for (const d of side) { if (d.wait > 0) { d.wait -= dt; continue; } const k = 1 - Math.exp(-dt * 8.5); d.x += (d.tx - d.x) * k; d.y += (d.ty - d.y) * k; }
    }
    for (let k = sparks.length - 1; k >= 0; k--) { const p = sparks[k]; p.life -= dt * p.die; if (p.life <= 0) { sparks[k] = sparks[sparks.length - 1]; sparks.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(2, p.z + p.vz * dt); p.vz -= 620 * dt; const g = Math.exp(-dt * 2.6); p.vx *= g; p.vy *= g; }
    const live = (list) => { for (let k = list.length - 1; k >= 0; k--) if ((t - (list[k].a ?? list[k].at)) * 1000 > list[k].ms) list.splice(k, 1); };
    live(rings); live(floats); for (let k = beams.length - 1; k >= 0; k--) if ((t - beams[k].at) * 1000 > beams[k].ms) beams.splice(k, 1); for (let k = runes.length - 1; k >= 0; k--) if (t - runes[k].a > 2.5) runes.splice(k, 1); if (S.banner && (t - S.banner.a) * 1000 > S.banner.ms) S.banner = null;
  };

  // ── the list to draw ────────────────────────────────────────────────────────────────────────────────────────────────
  const crowdData = new Float32Array(576 * 8), sparkData = new Float32Array(900 * 8);
  function crowdList() {
    let o = 0; const size = L.dot * 1.08;
    for (const l of lanes) for (const side of [0, 1]) l.dots[side].forEach((d, k) => { const yes = k < 32, c = yes ? GOLD : PALE, on = (l.crowd[side] || (side === 0 && l.ghost) ? 1 : 0.42) * l.seen; crowdData[o++] = d.x; crowdData[o++] = d.y; crowdData[o++] = 2; crowdData[o++] = size * (yes ? 1.15 : 0.95); crowdData[o++] = c[0]; crowdData[o++] = c[1]; crowdData[o++] = c[2]; crowdData[o++] = (yes ? 1 : 0.72) * on; });
    return { data: crowdData, n: o / 8 };
  }
  function sparkList() { sparks.forEach((p, k) => { const o = k * 8; sparkData[o] = p.x; sparkData[o + 1] = p.y; sparkData[o + 2] = p.z; sparkData[o + 3] = p.size * (0.5 + p.life); sparkData[o + 4] = p.col[0]; sparkData[o + 5] = p.col[1]; sparkData[o + 6] = p.col[2]; sparkData[o + 7] = 2 + p.life; }); return { data: sparkData, n: sparks.length }; }
  function cardItems(c, out) {
    const { w, h } = dims(c), o = { id: c.id, x: c.x, y: c.y, z: c.z, rx: c.rx, ry: c.ry, rz: c.rz, s: c.s, w, h }, q = corners(cam, o), front = faces(q), r = mix(11, 9, c.f) * (w / 160) * (c.f > 0.5 ? 1.5 : 1), high = clamp(c.z / 90, 0, 1.6);
    if (c.burn < 0.4) out.push(['soft', { ...o, x: c.x + high * 6 * L.u, y: c.y + (5 + high * 20) * L.u, z: Math.min(c.z, 1), rx: 0, ry: 0, radius: r, blur: (9 + high * 26) * L.u + 2, col: [0, 0, 0, 0.62 - high * 0.2], add: false }]);
    if (c.halo > 0.02) out.push(['soft', { ...o, z: c.z - 0.5, radius: r, blur: 17 * L.u + 3, col: [...(c.id === S.hint || S.phase === 'keep' ? GOLD : TEAL), c.halo * (c.id === S.hint ? 0.5 + 0.35 * Math.sin(t * 5) : 0.42)], add: true }]);
    const f = c.f, uv = front ? WIN.map((_, k) => mix([0, 0, 1, 1][k], TOKEN[k], f)) : [0, 0, 1, 1], face = front ? art.face(c.id) : art.back(c.side);
    out.push(['card', { ...o, face, uv, win: WIN, mirror: !front, flat: !front || f > 0.98 && false, tilt: [c.ry * 1.4 + cam.ry * 5 + (c.x / W) * 0.5, c.rx + (cam.rx - 0.12) * 6 + (c.y / H) * 0.3], rim: c.side ? CORAL : TEAL, ring: front ? f * Math.max(1.4, 2.6 * L.u) : 0, lit: c.lit + c.flash, radius: r, foil: front ? c.foil : 0, alpha: c.alpha, dim: front ? c.dim : 0, burn: c.burn, flash: c.flash * 0.8 }]);
  }
  /** a card on the board: its measured number and its rules still standing, on two plates along its foot */
  function plates(list, boxes, words) {
    for (const c of list) {
      if (c.f < 0.75 || c.burn > 0.2) continue; const { w, h } = dims(c), k = clamp((c.f - 0.75) * 4, 0, 1) * c.alpha, y = c.y + (h * c.s) / 2 - (L.tall ? 7 : 15) * L.v, size = (L.tall ? 11.5 : 21) * L.v * c.s, hurt = c.kept < c.hearts;
      boxes.push(['soft', { x: c.x, y, z: c.z + 1, rx: 0, ry: 0, rz: 0, s: 1, w: w * c.s - 6 * L.u, h: size * 1.32, radius: 5 * L.u, blur: 2, col: [...DARK, 0.86 * k], add: false }]);
      words.push({ s: pts(c.gate), x: c.x - (w * c.s) / 2 + 7 * L.u, y, z: c.z + 2, size, col: c.side ? CORAL : TEAL, align: 'left', alpha: k }, { s: '\u2665' + c.kept, x: c.x + (w * c.s) / 2 - 7 * L.u, y, z: c.z + 2, size: size * (1 + c.flash * 0.5), col: hurt ? [1, 0.62, 0.5] : INK, align: 'right', alpha: k });
    }
  }
  S.list = () => {
    const board = [], over = [], lean = clamp(lanes.reduce((s, l) => s + (l.power[0] - l.power[1]) * l.seen, 0) / 300000, -1, 1), words = [];
    board.push(['floor', { t, mine: TEAL, foe: CORAL, lean }]);
    if (S.dust) board.push(['dust', dustList()]);
    for (const l of lanes) {
      const gap = Math.abs(l.shown[0] - l.shown[1]), share = clamp(0.5 + (l.shown[0] - l.shown[1]) / 520000, 0.1, 0.9);
      if (l.seen > 0.01) board.push(['lane', { id: 'lane ' + l.k, x: L.laneX(l.k), y: L.laneY, z: 0, rx: 0, ry: 0, rz: 0, s: 1, w: L.lane.w, h: L.lane.h, share, flow: clamp(gap / 150000, 0, 1), hot: Math.max(l.hot, l.won === null ? 0 : 0.5), warn: l.warn, t, seed: l.k * 7.3 + 1, band: L.lane.band, lead: l.shown[0] - l.shown[1], seen: l.seen, mine: l.won === 1 ? CORAL : TEAL, foe: l.won === 0 ? TEAL : CORAL }]);
    }
    // where a card can still stand: three a side
    if (S.phase === 'play' && !S.attract) for (const l of lanes) { const n = [...cards.values()].filter((c) => c.zone === 'board' && c.side === 0 && c.lane === l.k).length, can = S.drag !== null; for (let k = n; k < 3; k++) { const [dx, dy] = L.slot(k, true); board.push(['soft', { x: L.laneX(l.k) + dx, y: L.laneY + dy, z: 1, rx: 0, ry: 0, rz: 0, s: 1, w: L.token.w, h: L.token.h, radius: 13 * L.u, blur: 3, hollow: true, add: true, col: [...(S.target === l.k && !S.refuse ? TEAL : PALE), (can ? 0.5 : 0.2) * (k === n && S.target === l.k ? 1.9 : 1)] }]); } }
    board.push(['dots', crowdList()]);
    for (const l of lanes) for (const i of [0, 1]) {
      const lead = l.shown[i] >= l.shown[1 - i], x = L.laneX(l.k) + L.numX, y = L.laneY + (i ? -1 : 1) * L.numY, col = i === 0 && l.ghost ? GOLD : i ? CORAL : TEAL;
      if (l.seen > 0.05) words.push({ s: pts(l.shown[i]), x, y, z: 3, size: L.big * (lead ? 1 : 0.86), col, alpha: (lead ? 1 : 0.6) * l.seen, align: L.numAlign, glow: lead ? 0.25 + l.flash * 1.2 : 0 });
    }
    board.push(['texts', { list: words }]);
    const all = [...cards.values()], stand = all.filter((c) => c.zone === 'board' && !c.path).sort((a, b) => a.z - b.z), air = all.filter((c) => c.path || c.zone === 'show').sort((a, b) => a.z - b.z), boxes = [], marks = [];
    for (const c of all.filter((c) => (c.zone === 'foe' || c.zone === 'deck') && !c.path)) if (c.zone === 'foe' || Math.abs(c.v.x) > 4) cardItems(c, board);
    for (const c of stand) cardItems(c, board);
    plates(stand, boxes, marks); board.push(...boxes, ['texts', { list: marks }]);
    for (const r of rings) board.push(['ring', { x: r.x, y: r.y, z: 4, rx: 0, ry: 0, rz: 0, s: 1, w: r.size, h: r.size, col: [...r.col, 0.9], go: clamp(((t - r.a) * 1000) / r.ms, 0, 1) }]);
    for (const b of beams) { const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, d = Math.hypot(dx, dy); board.push(['beam', { x: (b.a.x + b.b.x) / 2, y: (b.a.y + b.b.y) / 2, z: 40, rx: 0, ry: 0, rz: Math.atan2(dy, dx), s: 1, w: d, h: 60 * L.u, col: [...b.col, 1], go: clamp(((t - b.at) * 1000) / b.ms, 0, 1) }]); }
    board.push(['dots', sparkList()]);
    for (const c of air) cardItems(c, board);
    for (const r of runes) { const k = t - r.a, fade = 1 - clamp((k - 1.8) / 0.6, 0, 1), s = (0.72 + 0.28 * ease(clamp(k / 0.5, 0, 1))) * (L.tall ? 150 : 270) * L.u; board.push(['rune', { x: r.x, y: r.y, z: 60, rx: -cam.rx * 0.6, ry: 0, rz: 0, s: 1, w: s, h: s, rune: r, go: clamp(k / 0.9, 0, 1), fade, ink: r.ink, accent: r.accent, edge: r.edge }]); }
    const rise = []; for (const f of floats) { const k = ((t - f.a) * 1000) / f.ms; rise.push({ s: f.s, x: f.x, y: f.y - ease(k) * 34 * L.u, z: 50, size: f.size * (1 + 0.35 * (1 - ease(clamp(k * 5, 0, 1)))), col: f.col, alpha: 1 - clamp((k - 0.6) / 0.4, 0, 1), glow: 0.5 }); }
    for (const r of runes) { const k = t - r.a, up = ease(clamp((k - 0.35) / 0.9, 0, 1)), fade = 1 - clamp((k - 1.9) / 0.5, 0, 1); if (k > 0.35) rise.push({ s: r.head || '', x: r.x, y: r.y - (L.tall ? 92 : 168) * L.u, z: 62, size: (L.tall ? 13 : 24) * L.u, col: GOLD, alpha: fade, glow: 0.4, gap: 0.08 }, { s: diff(Math.round(r.lift * up)), x: r.x, y: r.y + (L.tall ? 92 : 170) * L.u, z: 62, size: (L.tall ? 34 : 62) * L.u, col: GOLD, alpha: fade, glow: 0.9 }); }
    board.push(['texts', { list: rise }]);
    // your own hand stands in front of the lens, always sharp, until a panel opens over it: then it falls out of focus with the board
    const front = S.dof > 0.02 ? board : over, hand = S.hand.map((id) => cards.get(id)).filter((c) => c && c.zone === 'hand' && !c.path).sort((a, b) => a.z - b.z); for (const c of hand) if (c.id !== S.hover) cardItems(c, front);
    for (const c of hand) if (c.id === S.hover) cardItems(c, front);
    for (const c of all) if (c.zone === 'drag') cardItems(c, over);
    if (S.banner) { const k = ((t - S.banner.a) * 1000) / S.banner.ms, a = clamp(k * 6, 0, 1) * (1 - clamp((k - 0.72) / 0.28, 0, 1)), y = H / 2 + L.laneY, size = Math.min((L.tall ? 46 : 96) * L.u, W / (S.banner.s.length * 0.52)); over.push(['soft', { x: 0, y: L.laneY + 6 * L.u, z: 0, rx: -cam.rx, ry: 0, rz: 0, s: 1, w: W * 1.2, h: size * (S.banner.sub ? 1.75 : 1.2), radius: 1, blur: size * 0.7, col: [...DARK, 0.8 * a], add: false }], ['texts', { list: [{ s: S.banner.s, x: W / 2, y: y - ease(clamp(k * 2, 0, 1)) * 10, size, col: S.banner.col, alpha: a, font: 'display', glow: 0.2 }, ...(S.banner.sub ? [{ s: S.banner.sub, x: W / 2, y: y + size * 0.78, size: (L.tall ? 12 : 19) * L.u, col: INK, alpha: a * 0.9, font: 'mono', gap: 0.06 }] : [])] }]); }
    return { cam, t, board, over, lens: { dof: S.dof, bloom: S.bloom, hush: S.hush, focus: L.tall ? [0.93, 1.25] : [0.8, 1.12] } };
  };

  // ── what is under the pointer ───────────────────────────────────────────────────────────────────────────────────────
  const boxOf = (c) => { const { w, h } = dims(c); return corners(cam, { x: c.x, y: c.y, z: c.z, rx: c.rx, ry: 0, rz: c.rz, s: c.s, w, h }); };
  /** the card of the hand at a place on the screen. A picked card is where it is going, not where it still is: a quick second press on a lane must not land on a card on its way back from being read */
  S.handAt = (x, y) => { const list = S.hand.map((id) => cards.get(id)).filter(Boolean).reverse(), h = list.find((c) => c.id === S.hover), at = h && S.picked && S.picked() === h.id ? { ...h, ...aim(h, S.hand.indexOf(h.id), S.hand.length) } : h; if (h && inside(boxOf(at), x, y)) return h.id; const c = list.find((q) => q.zone === 'hand' && inside(boxOf(q), x, y)); return c ? c.id : null; };
  /** the card a sliding finger stands over, by where the cards rest and not by the one held up large; null once it has left the hand */
  S.under = (x, y) => { const n = S.hand.length, m = (n - 1) / 2, spread = Math.min(L.spread, (W * (L.tall ? 0.8 : 0.62)) / Math.max(1, n)); if (!n || y < project(cam, 0, L.handY - L.card.h / 2, 24)[1]) return null; const far = (k) => Math.abs(project(cam, (k - m) * spread, L.handY, 24)[0] - x); return S.hand[S.hand.reduce((a, _, k) => (far(k) < far(a) ? k : a), 0)]; };
  S.tokenAt = (x, y) => { const c = [...cards.values()].find((q) => q.zone === 'board' && !q.path && inside(boxOf(q), x, y)); return c ? c.id : null; };
  S.laneAt = (x, y) => { const [wx, wy] = pick(cam, x, y, 0), k = [0, 1, 2].find((i) => Math.abs(wx - L.laneX(i)) < (L.lane.w + L.lane.gap) / 2); return k !== undefined && wy > L.laneY - L.lane.h / 2 - 10 && wy < L.laneY + L.lane.h / 2 + (L.tall ? 10 : 34) * L.u ? k : null; };
  S.screenOf = (id) => { const c = cards.get(id); if (!c) return null; const q = boxOf(c), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  S.laneBox = (k) => { const [a, b] = project(cam, L.laneX(k) - L.lane.w / 2, L.laneY - L.lane.h / 2), [c, d] = project(cam, L.laneX(k) + L.lane.w / 2, L.laneY + L.lane.h / 2); return { x: a, y: b, w: c - a, h: d - b }; };
  S.tween = tween;
  return S;
}
