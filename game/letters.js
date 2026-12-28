// game/letters.js — THE BOARD'S LETTERS: each face cut into one sheet of glyphs, at two sizes, so small words stay sharp.
// Cut in a worker as soon as the page's faces have loaded: the first touch of a face costs up to a quarter of a second,
// and the board waits for nothing. Where a worker cannot do it, game/gl.js cuts the same sheet itself.
export const FONTS = { mono: '700 1px "JetBrains Mono"', sans: '600 1px "Hanken Grotesk"', display: 'italic 500 1px "Fraunces"' };
const CHARS = Array.from({ length: 95 }, (_, k) => String.fromCharCode(32 + k)).join('') + '\u2212\u00b7\u2665\u25b2\u25bc\u2605\u2265\u2264\u2019\u2026\u00d7\u2192\u25cf';
const HOUSE = '../vendor/house/fonts/', FILES = { mono: ['JetBrains Mono', 'jetbrains-mono/files/jetbrains-mono-latin-wght-normal', '100 800', 'normal'], sans: ['Hanken Grotesk', 'hanken-grotesk/files/hanken-grotesk-latin-wght-normal', '100 900', 'normal'], display: ['Fraunces', 'fraunces/files/fraunces-latin-full-italic', '100 900', 'italic'] };

/** one sheet: { font, size } → { size, cell, w, h, glyphs: [[letter, x, y, width, advance]], px: one byte a dot } */
export function cut({ font, size, big }, canvas) {
  const c = canvas(big ? 2048 : 1024, 8), g = c.getContext('2d', { willReadFrequently: true }), spec = FONTS[font].replace('1px', size + 'px'), cell = Math.ceil(size * 1.42), glyphs = []; let x = 2, y = 2;
  g.font = spec; for (const ch of CHARS) { const a = g.measureText(ch).width, w = Math.ceil(a) + 8; if (x + w > c.width) { x = 2; y += cell; } glyphs.push([ch, x, y, w, a / size]); x += w; }
  c.height = 2 ** Math.ceil(Math.log2(y + cell)); g.font = spec; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; for (const [ch, gx, gy] of glyphs) g.fillText(ch, gx + 4, gy + size * 1.02);
  const img = g.getImageData(0, 0, c.width, c.height).data, px = new Uint8Array(c.width * c.height); for (let k = 0; k < px.length; k++) px[k] = img[k * 4 + 3];
  return { size, cell, w: c.width, h: c.height, glyphs, px };
}

const held = {};
/** the same, in a worker, which holds none of the page's faces: it opens the file of the one it needs */
export async function cutHere(m) {
  const [name, file, weight, style] = FILES[m.font];
  await (held[m.font] ||= new FontFace(name, 'url(' + new URL(HOUSE + file + '.woff2', import.meta.url).href + ')', { weight, style }).load().then((f) => self.fonts.add(f)));
  return cut(m, (w, h) => new OffscreenCanvas(w, h));
}
