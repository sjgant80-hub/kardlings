// game/gl.js — THE BOARD ON THE GRAPHICS CARD (WebGL2). Draws the list game/scene.js makes, and knows nothing of the game.
//
// What each effect stands for: foil is a card's place among its department (the strongest tenth shine most); a lane's
// seam sits where the two measured numbers put it and runs faster the wider the gap; every mote of dust is one held-out
// case; a halo is a card you can play now; bloom rises when a measured combo lands; the far edge softens like a lens.
//
// Renderer: part of the I/O shell, so not mutation-gated. If a graphics card cannot run it, game/c2d.js draws the same list.
import { frame, project } from './cam.js';
import { cut as cutOf } from './letters.js';

const HEAD = '#version 300 es\nprecision highp float;\n';
const QUAD = HEAD + `in vec2 p; uniform vec4 A, B, C; uniform vec2 pad; out vec2 q;
void main() { q = p * pad; gl_Position = C + q.x * A + q.y * B; }`;
const NOISE = `float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float box(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }`;
const CARD = HEAD + `in vec2 q; out vec4 o; uniform sampler2D face, back; uniform vec4 uv, win; uniform vec2 size, tilt; uniform vec3 rim; uniform float foil, alpha, dim, burn, flash, t, ring, flat_, radius, lit;
${NOISE}
void main() {
  vec2 px = q * size; float d = box(px, size * .5, radius), aa = fwidth(d) + .001, a = 1. - smoothstep(-aa, aa, d);
  if (a <= 0.) discard;
  vec2 u = uv.xy + (q + .5) * uv.zw; vec3 c = texture(face, u).rgb;
  vec2 st = (u - win.xy) / win.zw;
  vec2 g = u * vec2(384., 560.), hx = abs(g - 42.); float held = min(max(hx.x, hx.x * .5 + hx.y * .866) - 33.6, min(box(g - vec2(65., 326.), vec2(54.6, 31.6), 13.), length((g - vec2(338., 324.)) * vec2(.95, 1.)) - 35.));   // the cost and the power sit in front of the art
  if (flat_ < .5 && held > 0. && st.x > 0. && st.x < 1. && st.y > 0. && st.y < 1.) {   // the art window: the creature stands nearer than its sky
    vec2 near = clamp(st - tilt * vec2(.055, .04), 0., 1.), far = clamp(st + tilt * vec2(.03, .02), 0., 1.);
    float m = texture(back, near).a; c = mix(texture(back, far).rgb, texture(face, win.xy + near * win.zw).rgb, m);
    c += (1. - m) * .05 * (tilt.x + tilt.y);
  }
  if (foil > 0. && flat_ < .5) {                                                       // the strongest of a department shine
    float b = dot(q, vec2(.9, .62)) + tilt.x * 1.5 + tilt.y * 1.1, line = pow(max(0., 1. - abs(fract(b * .8 + .5) - .5) * 3.4), 2.);
    vec3 ir = .5 + .5 * cos(6.2831 * (b * 1.4 + q.y * .3 + vec3(0., .33, .67))); float l = dot(c, vec3(.3, .6, .1));
    c += ir * line * foil * (.16 + .5 * l) + ir * foil * .05;
  }
  float e = smoothstep(-ring - aa, -ring + aa, d);
  c = mix(c, rim * (1. + lit), e * step(.01, ring));
  c = mix(c, vec3(dot(c, vec3(.3, .6, .1))) * .5, dim); c += flash;
  if (burn > 0.) { float n = vn(q * 9. + 3.) * .7 + vn(q * 26.) * .3, k = burn * 1.15; if (n < k - .08) discard; c += vec3(1.9, .75, .25) * (1. - smoothstep(k - .04, k + .1, n)); }
  o = vec4(c, 1.) * a * alpha;
}`;
const SOFT = HEAD + `in vec2 q; out vec4 o; uniform vec2 size, body; uniform vec4 col; uniform float radius, blur, add, hollow;
${NOISE}
void main() { float d = box(q * size, body * .5, radius), k = clamp(1. - d / blur, 0., 1.); k = hollow > .5 ? 1. - smoothstep(.4, 1.6, abs(d)) : d < 0. ? 1. : k * k; o = vec4(col.rgb * col.a * k, col.a * k * (1. - add)); }`;
const LANE = HEAD + `in vec2 q; out vec4 o; uniform vec2 size; uniform float share, flow, hot, warn, t, seed, band, lead, seen; uniform vec3 mine, foe;
${NOISE}
void main() {
  vec2 p = q * size; float d = box(p, size * .5 - 2., 14.), aa = fwidth(d) + .001, a = 1. - smoothstep(-aa, aa, d);
  if (a <= 0.) discard;
  float seam = (.5 - share) * band * 2.4, w = (vn(vec2(p.x * .022 + seed, t * .7)) - .5) * (6. + flow * 22.) + (vn(vec2(p.x * .07 - t * 1.6, seed)) - .5) * (3. + flow * 9.);
  float y = p.y - seam - w, up = 1. - smoothstep(-4., 4., y);
  vec3 side = mix(mine, foe, up); float far = clamp(abs(p.y) / (size.y * .5), 0., 1.);
  vec3 c = vec3(.016, .036, .058) + side * (.02 + .05 * (1. - far)) + side * hot * (up < .5 ? .13 : .0) * (1. - far * .55);
  float ry = abs(fract((p.y + size.y * .5) / 34.) - .5), rx = abs(fract((p.x + size.x * .5) / 34.) - .5);
  c += side * .03 * (smoothstep(.485, .5, ry) + smoothstep(.485, .5, rx));
  float run = vn(vec2(p.x * .05 - t * (1.2 + flow * 5.) * sign(lead + .001), y * .05 + seed));
  float core = exp(-abs(y) * (.75 - flow * .3)), halo = exp(-abs(y) * .055);
  c += side * seen * (core * (1.2 + flow * 1.7) * (.55 + run) + halo * (.1 + flow * .3) * (.6 + run * .8));
  float e = 1. - smoothstep(.0, 2.2, abs(d + 1.6)); c += mix(vec3(.16, .27, .34) + side * .16, mix(side, vec3(1., .42, .42), warn), max(hot, warn)) * e * (.62 + 1.7 * max(hot, warn));
  o = vec4(c, 1.) * a * .94;
}`;
const FLOOR = HEAD + `in vec2 q; out vec4 o; uniform vec2 size; uniform float t; uniform vec3 mine, foe; uniform float lean;
${NOISE}
void main() {
  vec2 p = q * size / size.y; float r = length(p * vec2(.72, 1.)); vec3 c = mix(vec3(.026, .062, .094), vec3(.005, .014, .024), smoothstep(.0, .95, r));
  c += mine * .1 * exp(-length((p - vec2(0., .66)) * vec2(.75, 1.)) * 2.5) * (1. + lean) + foe * .085 * exp(-length((p - vec2(0., -.66)) * vec2(.75, 1.)) * 2.5) * (1. - lean);
  float s = vn(p * 2.2 + vec2(t * .02, -t * .015)) * .6 + vn(p * 5.1 - t * .02) * .4; c *= .7 + .6 * s;
  vec2 a = p - vec2(-.55, -1.1); float th = atan(a.x, a.y), ray = vn(vec2(th * 15. + t * .05, 1.7)) * vn(vec2(th * 34. - t * .08, 5.1)); c += vec3(.1, .2, .24) * pow(ray, 1.6) * exp(-length(a) * .95) * .9;   // light through the dust
  vec2 g = abs(fract(p * 9.) - .5); c += vec3(.024, .06, .075) * smoothstep(.49, .5, max(g.x, g.y)) * (1. - smoothstep(.2, 1., r));
  o = vec4(c, 1.);
}`;
const DOT_V = HEAD + `in vec3 p; in vec4 c; in float s; uniform vec4 X, Y, Z, W; uniform float px; out vec4 k; flat out float r;
void main() { gl_Position = X * p.x + Y * p.y + Z * p.z + W; r = max(1.2, s * px / gl_Position.w); gl_PointSize = r + 1.; k = c; }`;
const DOT_F = HEAD + `in vec4 k; flat in float r; out vec4 o; void main() { float d = length(gl_PointCoord - .5) * 2., a = 1. - smoothstep(max(0., 1. - 3. / r), 1.01, d); a = mix(a, exp(-d * d * 3.2), step(1.5, k.a)); float v = k.a > 1.5 ? k.a - 2. : k.a; o = vec4(k.rgb * a * v, a * v * step(k.a, 1.5)); }`;
const TEXT_V = HEAD + `in vec2 p; in vec2 u; in vec4 c; uniform vec2 res; out vec2 v; out vec4 k; void main() { gl_Position = vec4(p.x / res.x * 2. - 1., 1. - p.y / res.y * 2., 0., 1.); v = u; k = c; }`;
const TEXT_F = HEAD + `in vec2 v; in vec4 k; uniform sampler2D atlas; out vec4 o; void main() { float a = texture(atlas, v).r * k.a; o = vec4(k.rgb * a, min(1., a)); }`;
const RUNE = HEAD + `in vec2 q; out vec4 o; uniform sampler2D cells; uniform float go, fade; uniform vec3 ink, accent, edge;
void main() {
  vec2 g = (q + .5) * 16., i = floor(g), f = fract(g) - .5; vec4 c = texelFetch(cells, ivec2(clamp(i, 0., 15.)), 0); int k = int(c.r * 255. + .5);
  if (k == 0) discard;
  float born = c.g, on = smoothstep(born, born + .05, go), hot = on * smoothstep(born + .3, born, go); if (on <= 0.) discard;
  vec3 ch = k == 1 ? ink : k == 2 ? accent : edge; float b = 1. - smoothstep(.40, .47, max(abs(f.x), abs(f.y)));
  o = vec4(ch * (k == 3 ? .5 : 1.15) + hot * 2.4, 1.) * b * on * fade;
}`;
const RING = HEAD + `in vec2 q; out vec4 o; uniform vec4 col; uniform float go; void main() { float d = length(q) * 2., w = .16 * (1. - go) + .015, a = (1. - smoothstep(0., w, abs(d - go))) * (1. - go); o = vec4(col.rgb * a * col.a, 0.); }`;
const BEAM = HEAD + `in vec2 q; out vec4 o; uniform vec4 col; uniform float go, t; ${NOISE}
void main() { float x = q.x + .5, y = q.y * 2. + (vn(vec2(x * 9. - t * 14., t * 3.)) - .5) * .6 * sin(x * 3.1416), a = exp(-abs(y) * 9.) * smoothstep(go * 1.4 - .4, go * 1.4 - .1, 1. - abs(x - .5) * .6) * (1. - go); o = vec4(col.rgb * a * 2.6 * col.a, 0.); }`;
const FULL = HEAD + 'in vec2 p; out vec2 v; void main() { v = p + .5; gl_Position = vec4(p * 2., 0., 1.); }';
const DOWN = HEAD + `in vec2 v; out vec4 o; uniform sampler2D s; uniform vec2 px;
void main() { vec4 c = texture(s, v) * 4.; for (int i = 0; i < 4; i++) c += texture(s, v + vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.) * px); o = c / 8.; }`;
const UP = HEAD + `in vec2 v; out vec4 o; uniform sampler2D s; uniform vec2 px;
void main() { vec4 c = vec4(0.); c += texture(s, v + vec2(-2., 0.) * px) + texture(s, v + vec2(2., 0.) * px) + texture(s, v + vec2(0., 2.) * px) + texture(s, v + vec2(0., -2.) * px);
  c += 2. * (texture(s, v + vec2(-1., 1.) * px) + texture(s, v + vec2(1., 1.) * px) + texture(s, v + vec2(1., -1.) * px) + texture(s, v + vec2(-1., -1.) * px)); o = c / 12.; }`;
const LENS = HEAD + `in vec2 v; out vec4 o; uniform sampler2D s, b, wide; uniform float dof, bloom, hush, knee; uniform vec2 focus;
void main() {
  float far = smoothstep(focus.x, focus.y, v.y), k = clamp(max(far * .85, dof), 0., 1.); vec3 c = mix(texture(s, v).rgb, texture(b, v).rgb, k);
  vec3 g = texture(b, v).rgb * .55 + texture(wide, v).rgb * .75; c += max(g - knee, 0.) * bloom;
  vec2 e = v - .5; c *= 1. - dot(e, e) * .62; c *= 1. - hush; o = vec4(c, 1.);
}`;

/** cutter: cuts a sheet of letters somewhere else (game/letters.js in a worker) → a promise of it. any: true takes a graphics
 * card that is not one too. Where a machine has none, Chrome on Windows offers the processor dressed as one; it drew this
 * board 8 to 20 times a second. It is refused, and the plain canvas (game/c2d.js) takes over */
export function createGL(canvas, cutter = null, any = false) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !any });
  if (!gl) return null;
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const slant = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;   // asked once: the answer stops the page until everything already sent is drawn
  let W = 1, H = 1, dpr = 1, scale = 1, lost = false;
  // the card's own stopwatch, where the browser lends it: the first seven pictures it can, then one in eight, are timed on the card itself
  const watch = gl.getExtension('EXT_disjoint_timer_query_webgl2'), LAPS = 7, laps = []; let lap = null, nth = 0;
  const forget = () => { if (lap) gl.deleteQuery(lap); lap = null; laps.length = 0; };
  const start = () => {
    if (lap) { if (!gl.getQueryParameter(lap, gl.QUERY_RESULT_AVAILABLE)) return false; const ms = gl.getQueryParameter(lap, gl.QUERY_RESULT) / 1e6; if (!gl.getParameter(watch.GPU_DISJOINT_EXT) && ms > 0 && laps.push(ms) > LAPS) laps.shift(); gl.deleteQuery(lap); lap = null; }
    if (!watch || (laps.length === LAPS && ++nth % 8)) return false; lap = gl.createQuery(); gl.beginQuery(watch.TIME_ELAPSED_EXT, lap); return true;
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  // the twelve programs are handed over together and linked side by side; the first frame waits for them, the page does not
  const late = gl.getExtension('KHR_parallel_shader_compile');
  const program = (vs, fs, name) => { const p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, vs), b = shader(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, name, u: {}, at: (k) => gl.getAttribLocation(p, k) }; };
  const P = { card: program(QUAD, CARD, 'card'), soft: program(QUAD, SOFT, 'soft'), lane: program(QUAD, LANE, 'lane'), floor: program(QUAD, FLOOR, 'floor'), rune: program(QUAD, RUNE, 'rune'), ring: program(QUAD, RING, 'ring'), beam: program(QUAD, BEAM, 'beam'),
    dot: program(DOT_V, DOT_F, 'dot'), text: program(TEXT_V, TEXT_F, 'text'), down: program(FULL, DOWN, 'down'), up: program(FULL, UP, 'up'), lens: program(FULL, LENS, 'lens') };

  // one unit quad for everything square
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  let live = false, cut = false, sheets, dots, words; const lay = () => new Map(Object.values(P).filter((x) => x !== P.dot && x !== P.text).map((x) => { const v = gl.createVertexArray(), a = x.at('p'); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); return [x, v]; }));
  const stream = (x, fields, stride) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [n, size, off] of fields) { const a = x.at(n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, stride * 4, off * 4); } return { v, b, stride }; };
  /** true once every program is linked; a program that will not link is an error, and the plain canvas takes over */
  function open() {
    const all = Object.values(P); if (late && all.some((x) => !gl.getProgramParameter(x.p, late.COMPLETION_STATUS_KHR))) return false;
    for (const x of all) {
      if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error(x.name + ': ' + (gl.getShaderInfoLog(x.a) || '') + (gl.getShaderInfoLog(x.b) || '') + (gl.getProgramInfoLog(x.p) || ''));
      const n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); for (let k = 0; k < n; k++) { const i = gl.getActiveUniform(x.p, k); x.u[i.name] = gl.getUniformLocation(x.p, i.name); }
    }
    sheets = lay(); dots = stream(P.dot, [['p', 3, 0], ['s', 1, 3], ['c', 4, 4]], 8); words = stream(P.text, [['p', 2, 0], ['u', 2, 2], ['c', 4, 4]], 8);
    return (live = true);
  }

  // ── textures ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const texture = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const blank = texture(gl.NEAREST, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 22, 34, 0]));
  const faces = new Map(), runes = new Map();
  /** a face the art room has finished or changed (its stamp moves on): put it on the graphics card */
  function faceOf(f) {
    let t = faces.get(f.key);
    if (!t) { t = { face: texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR), back: blank, stamp: -1, used: 0 }; faces.set(f.key, t); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, slant); }
    if (t.stamp !== f.stamp) {
      t.stamp = f.stamp; gl.bindTexture(gl.TEXTURE_2D, t.face); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.canvas); gl.generateMipmap(gl.TEXTURE_2D);
      if (f.back && t.back === blank) { t.back = texture(gl.NEAREST, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.bw, f.bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(f.back.buffer, f.back.byteOffset, f.back.byteLength)); }
    }
    t.used = now; return t;
  }
  let now = 0;
  function tidy() { if (faces.size < 90) return; for (const [k, t] of [...faces].sort((a, b) => a[1].used - b[1].used).slice(0, 30)) { gl.deleteTexture(t.face); if (t.back !== blank) gl.deleteTexture(t.back); faces.delete(k); } }
  function runeOf(r) {
    if (runes.has(r)) return runes.get(r);
    const t = texture(gl.NEAREST, gl.NEAREST), px = new Uint8Array(1024), on = [...r.cells].map((c, k) => [k, Math.hypot((k % 16) - 7.5, Math.floor(k / 16) - 7.5) + (Math.atan2(Math.floor(k / 16) - 7.5, (k % 16) - 7.5) + 3.1416) * 0.9]).sort((a, b) => a[1] - b[1]);
    on.forEach(([k], n) => { px[k * 4] = r.cells[k]; px[k * 4 + 1] = Math.round((n / 256) * 190); px[k * 4 + 3] = 255; });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 16, 16, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); runes.set(r, t); return t;
  }

  // ── letters: each face at two sizes, so small words stay sharp ──────────────────────────────────────────────────────
  const atlases = new Map(); let round = 0;
  function sheetIn(key, x) {
    const t = texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, x.w, x.h, 0, gl.RED, gl.UNSIGNED_BYTE, x.px); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    const a = { t, size: x.size, cell: x.cell, glyphs: new Map(x.glyphs.map(([ch, gx, gy, w, adv]) => [ch, { x: gx, y: gy, w, a: adv }])), w: x.w, h: x.h }; atlases.set(key, a); return a;
  }
  /** a face's sheet of letters; nothing while a worker is still cutting it */
  function atlasOf(font, big) {
    const key = font + (big ? '+' : ''); if (atlases.has(key)) return atlases.get(key);
    const m = { font, big, size: Math.round((big ? 84 : 30) * Math.min(2, dpr)) }, here = () => sheetIn(key, cutOf(m, (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }));
    if (!cutter) return here();
    atlases.set(key, null); const mine = round; cutter(m).then((x) => { if (mine === round && !lost) { if (x && x.px) sheetIn(key, x); else here(); } }); return null;
  }

  // ── the lens: the scene is drawn once, softened down a ladder of sizes, and put back together ────────────────────────
  let T = [];
  const target = (w, h) => { const t = texture(gl.LINEAR, gl.LINEAR); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  function resize(w, h, ratio, s = scale) {
    W = w; H = h; dpr = ratio; scale = s; const pw = Math.max(2, Math.round(w * dpr * scale)), ph = Math.max(2, Math.round(h * dpr * scale));
    if (canvas.width === pw && canvas.height === ph && T.length) return;
    forget(); canvas.width = pw; canvas.height = ph; for (const x of T) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    T = [0, 1, 2, 3, 4].map((k) => target(Math.max(1, pw >> k), Math.max(1, ph >> k)));
  }
  const use = (x) => { gl.useProgram(x.p); gl.bindVertexArray(sheets.get(x)); return x.u; };
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
  const strip = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  /** a flat thing in the world, as the three vectors its corners are made of */
  function place(u, cam, o, px = 1, py = 1) {
    const f = frame(cam, o), kx = (2 * cam.D) / cam.W, ky = (-2 * cam.D) / cam.H, ox = (2 * cam.sx) / cam.W, oy = (-2 * cam.sy) / cam.H, set = (l, v, w) => { const d = w - v[2]; gl.uniform4f(l, v[0] * kx + d * ox, v[1] * ky + d * oy, 0, d); };
    set(u.A, f.ex, 0); set(u.B, f.ey, 0); set(u.C, f.at, cam.D); gl.uniform2f(u.pad, px, py);
    return f;
  }
  const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const draw = {
    floor(cam, o) { const u = use(P.floor); gl.uniform4f(u.A, 2, 0, 0, 0); gl.uniform4f(u.B, 0, -2, 0, 0); gl.uniform4f(u.C, 0, 0, 0, 1); gl.uniform2f(u.pad, 1, 1); gl.uniform2f(u.size, cam.W, cam.H); gl.uniform1f(u.t, o.t); gl.uniform3fv(u.mine, o.mine); gl.uniform3fv(u.foe, o.foe); gl.uniform1f(u.lean, o.lean); strip(); },
    lane(cam, o) {
      const u = use(P.lane); place(u, cam, o); gl.uniform2f(u.size, o.w, o.h); gl.uniform3fv(u.mine, o.mine); gl.uniform3fv(u.foe, o.foe);
      for (const k of ['share', 'flow', 'hot', 'warn', 't', 'seed', 'band', 'lead', 'seen']) gl.uniform1f(u[k], o[k]);
      strip();
    },
    soft(cam, o) { const u = use(P.soft), b = o.blur, w = o.w + 2 * b, h = o.h + 2 * b; place(u, cam, o, w / o.w, h / o.h); gl.uniform2f(u.size, o.w, o.h); gl.uniform2f(u.body, o.w, o.h); gl.uniform4fv(u.col, o.col); gl.uniform1f(u.radius, o.radius); gl.uniform1f(u.blur, b); gl.uniform1f(u.add, o.add ? 1 : 0); gl.uniform1f(u.hollow, o.hollow ? 1 : 0); strip(); },
    card(cam, o) {
      const t = faceOf(o.face), u = use(P.card), pad = 1 + 3 / (o.w * o.s); place(u, cam, o, pad, pad); bind(0, t.face, u.face); bind(1, t.back, u.back);
      const [x, y, w, h] = o.uv; gl.uniform4f(u.uv, o.mirror ? x + w : x, y, o.mirror ? -w : w, h); gl.uniform4fv(u.win, o.win); gl.uniform2f(u.size, o.w, o.h); gl.uniform2f(u.tilt, o.tilt[0], o.tilt[1]); gl.uniform3fv(u.rim, o.rim);
      gl.uniform1f(u.flat_, o.flat || t.back === blank ? 1 : 0); gl.uniform1f(u.t, now); for (const k of ['foil', 'alpha', 'dim', 'burn', 'flash', 'ring', 'radius', 'lit']) gl.uniform1f(u[k], o[k]);
      strip();
    },
    rune(cam, o) { const u = use(P.rune); place(u, cam, o); bind(0, runeOf(o.rune), u.cells); gl.uniform1f(u.go, o.go); gl.uniform1f(u.fade, o.fade); gl.uniform3fv(u.ink, o.ink); gl.uniform3fv(u.accent, o.accent); gl.uniform3fv(u.edge, o.edge); strip(); },
    ring(cam, o) { const u = use(P.ring); place(u, cam, o); gl.uniform4fv(u.col, o.col); gl.uniform1f(u.go, o.go); strip(); },
    beam(cam, o) { const u = use(P.beam); place(u, cam, o); gl.uniform4fv(u.col, o.col); gl.uniform1f(u.go, o.go); gl.uniform1f(u.t, now); strip(); },
    /** motes and sparks: { data: Float32Array of x y z size r g b a, n } — an alpha over 2 is a soft light, added */
    dots(cam, o) {
      if (!o.n) return;
      gl.useProgram(P.dot.p); gl.bindVertexArray(dots.v); gl.bindBuffer(gl.ARRAY_BUFFER, dots.b); gl.bufferData(gl.ARRAY_BUFFER, o.data.subarray(0, o.n * 8), gl.DYNAMIC_DRAW);
      const kx = (2 * cam.D) / cam.W, ky = (-2 * cam.D) / cam.H, ox = (2 * cam.sx) / cam.W, oy = (-2 * cam.sy) / cam.H, u = P.dot.u, a = Math.cos(cam.rx), b = Math.sin(cam.rx), c = Math.cos(cam.ry), d = Math.sin(cam.ry);
      const set = (l, x, y, z, w) => { const q = w - z; gl.uniform4f(l, x * kx + q * ox, y * ky + q * oy, 0, q); };
      set(u.X, c, 0, -d, 0); set(u.Y, b * d, a, b * c, 0); set(u.Z, a * d, -b, a * c, 0); set(u.W, 0, 0, 0, cam.D); gl.uniform1f(u.px, dpr * scale * cam.D);
      gl.drawArrays(gl.POINTS, 0, o.n);
    },
    /** words: every line of the list in one go for each size of each face */
    texts(cam, o) {
      if (!cut) return; const by = new Map();
      for (const w of o.list) { const [x, y, s] = w.z === undefined ? [w.x, w.y, 1] : project(cam, w.x, w.y, w.z), size = w.size * s, a = atlasOf(w.font || 'mono', size > 20); if (!a) continue; if (!by.has(a)) by.set(a, []); by.get(a).push([w, x, y, size]); }
      gl.useProgram(P.text.p); gl.bindVertexArray(words.v); gl.uniform2f(P.text.u.res, W, H);
      for (const [a, list] of by) {
        const out = [];
        for (const [w, x, y, size] of list) {
          const k = size / a.size, chars = [...String(w.s)].map((ch) => a.glyphs.get(ch) || a.glyphs.get(' ')), gap = (w.gap || 0) * size, width = chars.reduce((s, g) => s + g.a * size + gap, -gap); let px = x - (w.align === 'left' ? 0 : w.align === 'right' ? width : width / 2);
          const top = y - size * 0.38 - size * 1.02 + size * 0.74, [r, g2, b] = w.col, al = w.alpha === undefined ? 1 : w.alpha, up = 1 + (w.glow || 0);
          for (const g of chars) {
            const x0 = px - 4 * k, x1 = x0 + g.w * k, y0 = top, y1 = top + a.cell * k, u0 = g.x / a.w, u1 = (g.x + g.w) / a.w, v0 = g.y / a.h, v1 = (g.y + a.cell) / a.h, c = [r * up, g2 * up, b * up, al];
            out.push(x0, y0, u0, v0, ...c, x1, y0, u1, v0, ...c, x0, y1, u0, v1, ...c, x1, y0, u1, v0, ...c, x1, y1, u1, v1, ...c, x0, y1, u0, v1, ...c); px += g.a * size + gap;
          }
        }
        bind(0, a.t, P.text.u.atlas); gl.bindBuffer(gl.ARRAY_BUFFER, words.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, out.length / 8);
      }
    },
  };
  draw.dust = draw.dots;

  function pass(x, from, to, extra) { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); const u = use(x); bind(0, from.t, u.s); if (u.px) gl.uniform2f(u.px, 0.5 / from.w, 0.5 / from.h); if (extra) extra(u); strip(); }

  return {
    kind: 'webgl2', resize,
    get scale() { return scale; },
    get lost() { return lost; },
    get live() { return live; },
    /** what a picture takes the card itself, in milliseconds: the middle one of the last seven it timed. null: it has not timed three yet. undefined: this browser lends no stopwatch */
    get spent() { return !watch ? undefined : laps.length < 3 ? null : [...laps].sort((a, b) => a - b)[laps.length >> 1]; },
    /** the page's faces have loaded: cut every sheet the board writes with, before it is needed */
    letters() { cut = true; round++; for (const a of atlases.values()) if (a) gl.deleteTexture(a.t); atlases.clear(); if (cutter) for (const [f, big] of [['mono', true], ['mono', false], ['display', true], ['sans', false], ['sans', true]]) atlasOf(f, big); },
    /** one picture: { cam, t, board: [[what, item]], over: [[what, item]], lens: { dof, bloom, hush, focus } } */
    frame(v) { if (lost || (!live && !open())) return; const timed = start(); try { picture(v); } finally { if (timed) gl.endQuery(watch.TIME_ELAPSED_EXT); } },
    finish() { const b = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; },
  };

  function picture(v) {
    now = v.t; tidy(); gl.enable(gl.BLEND); over();
    gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].f); gl.viewport(0, 0, T[0].w, T[0].h);
    for (const [what, o] of v.board) draw[what](v.cam, o);
    gl.disable(gl.BLEND);
    for (let k = 1; k < T.length; k++) pass(P.down, T[k - 1], T[k]);
    const wide = T[3]; pass(P.up, T[4], T[3]); pass(P.up, T[3], T[2]); pass(P.up, T[2], T[1]);
    pass(P.lens, T[0], null, (u) => { bind(1, T[1].t, u.b); bind(2, wide.t, u.wide); gl.uniform1f(u.dof, v.lens.dof); gl.uniform1f(u.bloom, v.lens.bloom); gl.uniform1f(u.hush, v.lens.hush); gl.uniform1f(u.knee, half ? 0.86 : 0.6); gl.uniform2f(u.focus, v.lens.focus[0], v.lens.focus[1]); });
    gl.enable(gl.BLEND); over();
    for (const [what, o] of v.over) draw[what](v.cam, o);
  }
}
