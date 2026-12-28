// tools/papers/print.mjs — ONE PAPER, TWO FILES. A paper is written once, as pages of blocks; from it come the Markdown
// and the dark A4 landscape sheets a PDF is printed from. The browser sets each page in the largest type that fits it, and
// checks it: a page that runs over its foot, or a table that runs out of its column, is an error, not a cut-off line. A
// long table runs over as many pages as it needs.
//
// The I/O shell of tools/make-docs.mjs. Nothing here holds a number: every one is handed in by tools/papers/facts.mjs.

// ── the blocks ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const ul = (...items) => ({ t: 'ul', items: items.flat().filter(Boolean) });
export const ol = (...items) => ({ t: 'ol', items: items.flat().filter(Boolean) });
/** head: column names · rows: cells · o: { right: [column, …] set to the right, whole: [column, …] never broken over lines, red: [row, …], small } */
export const tb = (head, rows, o = {}) => ({ t: 'tb', head, rows, ...o });
/** rows: { label, value, say, foe (it failed), dim (only there to compare with) } · o: { max, unit, mark: { at, say }, head: [what, how much] } */
export const bars = (rows, o = {}) => ({ t: 'bars', rows, ...o });
export const tiles = (...items) => ({ t: 'tiles', items });
/** a picture; part: [left, top, width, height] of it, as shares, when only a piece of a 16:9 screen is wanted on the sheet */
export const fig = (src, alt, cap = '', part = null) => ({ t: 'fig', src, alt, cap, part });
/** a drawing, and the same thing said as lines for the Markdown */
export const draw = (svg, say) => ({ t: 'draw', svg, say });
export const h = (text) => ({ t: 'h', text });
export const note = (text) => ({ t: 'note', text });
/** a page: each column a list of blocks, or one made with share(), so many parts wide, or wide(), across the whole sheet */
export const page = (title, sub, ...cols) => ({ title, sub, cols: cols.map((c) => (Array.isArray(c) ? share(1, ...c) : c)) });
export const share = (parts, ...of) => ({ parts, of });
export const wide = (...of) => share(0, ...of);
/** a table that runs over pages; a row of one cell is a heading inside it */
export const long = (title, sub, table) => ({ title, sub, long: table });

// ── Markdown ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const bar = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (b) => [`| ${b.head.map(bar).join(' | ')} |`, `| ${b.head.map((_, k) => ((b.right || []).includes(k) ? '---:' : '---')).join(' | ')} |`, ...b.rows.map((r) => (r.length === 1 ? `| **${bar(r[0])}** |${' |'.repeat(b.head.length - 1)}` : `| ${r.map(bar).join(' | ')} |`))].join('\n');
const MD = {
  ul: (b) => b.items.map((x) => '- ' + x).join('\n'), ol: (b) => b.items.map((x, k) => k + 1 + '. ' + x).join('\n'), tb: table, h: (b) => '### ' + b.text, note: (b) => '*' + b.text + '*',
  bars: (b) => table({ head: b.head, right: [1], rows: [...b.rows.map((r) => [r.label, r.say]), ...(b.mark ? [['*' + b.mark.say + '*', '']] : [])] }),
  tiles: (b) => b.items.map(([n, l]) => `- **${n}** ${l}`).join('\n'), fig: (b) => `![${b.alt}](${b.src})` + (b.cap ? '\n\n*' + b.cap + '*' : ''), draw: (b) => b.say.map((x, k) => k + 1 + '. ' + x).join('\n'),
};
export function md(p) {
  const out = [`# ${p.title}: ${p.name}`, `*${p.sub}*`, `**Live: [${p.live.replace(/^https:\/\//, '')}](${p.live})** · ${p.when}`, MD.tiles({ items: p.tiles })];
  for (const x of p.pages) { out.push('## ' + x.title); if (x.sub) out.push('*' + x.sub + '*'); for (const b of x.long ? [x.long] : x.cols.flatMap((c) => c.of)) out.push(MD[b.t](b)); }
  return out.join('\n\n') + '\n';
}

// ── the sheet ────────────────────────────────────────────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** **bold**, `code` and [a link](address), and nothing else */
const say = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
const cell = (b, tag) => (c, k) => `<${tag}${(b.right || []).includes(k) ? ' class="r"' : (b.whole || []).includes(k) ? ' class="w"' : ''}>${say(c)}</${tag}>`;
const HTML = {
  ul: (b) => `<ul>${b.items.map((x) => `<li>${say(x)}</li>`).join('')}</ul>`, ol: (b) => `<ol>${b.items.map((x) => `<li>${say(x)}</li>`).join('')}</ol>`, h: (b) => `<h3>${say(b.text)}</h3>`, note: (b) => `<p class="note">${say(b.text)}</p>`,
  tb: (b) => `<table class="${b.small ? 'small' : ''}"><thead><tr>${b.head.map(cell(b, 'th')).join('')}</tr></thead><tbody>${b.rows.map((r, i) => (r.length === 1 ? `<tr class="grp"><td colspan="${b.head.length}">${say(r[0])}</td></tr>` : `<tr${(b.red || []).includes(i) ? ' class="red"' : ''}>${r.map(cell(b, 'td')).join('')}</tr>`)).join('')}</tbody></table>`,
  bars: (b) => { const top = b.max || Math.max(...b.rows.map((r) => r.value)); return `<div class="bars" role="img" aria-label="${esc(b.rows.map((r) => r.label + ' ' + r.say).join('; '))}">${b.rows.map((r) => `<div class="bl">${say(r.label)}</div><div class="bt"><i class="${r.foe ? 'foe' : r.dim ? 'dim' : ''}" style="width:${Math.max(0.35, (100 * (r.value - (b.from || 0))) / (top - (b.from || 0))).toFixed(2)}%"></i>${b.mark ? `<u style="left:${((100 * (b.mark.at - (b.from || 0))) / (top - (b.from || 0))).toFixed(2)}%"></u>` : ''}</div><div class="bn">${say(r.say)}</div>`).join('')}</div>${b.mark ? `<p class="key"><u></u>${say(b.mark.say)}</p>` : ''}`; },
  tiles: (b) => `<div class="tiles">${b.items.map(([n, l, cls]) => `<div class="tile ${cls || ''}"><b>${say(n)}</b><span>${say(l)}</span></div>`).join('')}</div>`,
  fig: (b) => `<figure>${b.part ? `<div class="crop" style="aspect-ratio:${((16 * b.part[2]) / (9 * b.part[3])).toFixed(3)}"><img src="docs/${esc(b.src)}" alt="${esc(b.alt)}" style="width:${(100 / b.part[2]).toFixed(2)}%;left:${((-100 * b.part[0]) / b.part[2]).toFixed(2)}%;top:${((-100 * b.part[1]) / b.part[3]).toFixed(2)}%"></div>` : `<img src="docs/${esc(b.src)}" alt="${esc(b.alt)}">`}${b.cap ? `<figcaption>${say(b.cap)}</figcaption>` : ''}</figure>`, draw: (b) => `<div class="draw">${b.svg}</div>`,
};
const FACES = ['italic', 'normal'].map((s) => `@font-face{font-family:Fraunces;font-style:${s};font-weight:100 900;src:url(vendor/house/fonts/fraunces/files/fraunces-latin-full-${s}.woff2)}`).join('') + '@font-face{font-family:Hanken;font-weight:100 900;src:url(vendor/house/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2)}@font-face{font-family:Mono;font-weight:100 800;src:url(vendor/house/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2)}';
const STYLE = `${FACES}
@page{size:297mm 210mm;margin:0}*{box-sizing:border-box}
html,body{margin:0;background:#02070c;color:#d3dfe7;font:400 10.2pt/1.42 Hanken,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:297mm;height:210mm;position:relative;overflow:hidden;break-after:page;padding:10mm 15mm 10mm;display:flex;flex-direction:column;background:radial-gradient(130mm 90mm at 0 0,rgba(73,232,200,.075),rgba(73,232,200,0)),radial-gradient(140mm 90mm at 100% 100%,rgba(255,207,106,.05),rgba(255,207,106,0)),#02070c}
.page:last-child{break-after:auto}
.top{display:flex;justify-content:space-between;font:500 7.4pt Mono;letter-spacing:.12em;color:#7f95a6;text-transform:uppercase;border-bottom:.25mm solid rgba(73,232,200,.28);padding-bottom:2.4mm}
h2{font:italic 500 24pt/1.08 Fraunces;color:#f2f8fa;letter-spacing:-.01em;margin:6mm 0 1mm}h2 small{font:500 8pt Mono;color:#7f95a6;font-style:normal;margin-left:3mm}
.sub{color:#8ea5b5;margin:0 0 4.6mm;font-size:10.4pt}.cols{display:grid;gap:5mm 9mm;align-items:start}.wide{grid-column:1/-1}
h3{font:600 8pt Mono;letter-spacing:.1em;text-transform:uppercase;color:#ffcf6a;margin:4.4mm 0 1.8mm}.cols>div>h3:first-child{margin-top:0}.cols>div>*:last-child{margin-bottom:0}
ul,ol{margin:0 0 3.4mm;padding:0;list-style:none}li{position:relative;padding:0 0 1.55mm 5mm}ul>li:before{content:'';position:absolute;left:.6mm;top:2mm;width:1.7mm;height:1.7mm;border-radius:50%;background:#49e8c8}
ol{counter-reset:n}ol>li{counter-increment:n;padding-left:7mm}ol>li:before{content:counter(n);position:absolute;left:0;top:.35mm;font:700 8.4pt Mono;color:#49e8c8}
b{color:#fff;font-weight:650}code{font:500 .88em Mono;color:#9fe9da}a{color:#8fd8ff;text-decoration:none}
table{width:100%;border-collapse:collapse;margin:0 0 3.6mm;font-size:9.2pt;line-height:1.34}th{font:600 7.2pt Mono;letter-spacing:.06em;text-transform:uppercase;color:#7f95a6;text-align:left;padding:0 2.4mm 1.4mm 0;border-bottom:.25mm solid rgba(255,255,255,.24);vertical-align:bottom}
td{padding:1.25mm 2.4mm 1.25mm 0;border-bottom:.2mm solid rgba(255,255,255,.09);vertical-align:top}.r{text-align:right;font-variant-numeric:tabular-nums}.r,.w{white-space:nowrap}td:last-child,th:last-child{padding-right:0}
tr{break-inside:avoid}tr.red td{color:#ffd9d9}tr.red td:first-child{border-left:.9mm solid #ff6b6b;padding-left:2mm}tr.grp td{color:#ffcf6a;font:600 8.6pt Hanken;padding-top:2.6mm;border-bottom:.2mm solid rgba(255,207,106,.4)}
table.small{font-size:7.7pt;line-height:1.3}table.small td{padding-top:.85mm;padding-bottom:.85mm}table.small tr.grp td{font-size:8.4pt;padding-top:2.2mm}
.tiles{display:flex;flex-wrap:wrap;gap:3mm;margin:0 0 4.4mm}.tile{flex:1 1 34mm;min-width:min-content;border:.25mm solid rgba(73,232,200,.32);border-radius:2mm;background:rgba(8,19,32,.82);padding:2.8mm 3.2mm}.tile b{display:block;font:700 19pt/1.1 Mono;color:#49e8c8;letter-spacing:-.03em;white-space:nowrap}.tile span{display:block;font-size:8.6pt;line-height:1.3;color:#aebecb;margin-top:1mm}.tile.red{border-color:rgba(255,107,107,.5)}.tile.red b{color:#ff8585}.tile.gold{border-color:rgba(255,207,106,.45)}.tile.gold b{color:#ffcf6a}
.bars{display:grid;grid-template-columns:max-content minmax(26mm,1fr) max-content;gap:1.5mm 3mm;align-items:center;margin:0 0 2.4mm;font-size:9.2pt;line-height:1.25}.bt{position:relative;height:3.3mm;background:rgba(255,255,255,.055)}.bt i{position:absolute;left:0;top:0;bottom:0;background:#1fa98f;border-radius:0 1mm 1mm 0}.bt i.foe{background:#dd5252}.bt i.dim{background:#5d7487}.bt u,.key u{position:absolute;top:-.9mm;bottom:-.9mm;width:.45mm;background:#ffcf6a}.bn{font:600 8.6pt Mono;color:#f2f8fa;text-align:right}
.key{position:relative;font-size:8.4pt;color:#8ea5b5;margin:0 0 3.6mm;padding-left:3mm}.key u{left:0;top:.4mm;bottom:.4mm}.note{font-size:8.7pt;color:#8ea5b5;margin:0 0 3mm}
figure{margin:0 0 3.6mm}img{display:block;width:100%;border:.25mm solid rgba(73,232,200,.3);border-radius:2mm}.crop{position:relative;overflow:hidden;border:.25mm solid rgba(73,232,200,.3);border-radius:2mm}.crop img{position:absolute;border:0;border-radius:0}figcaption{font-size:8.5pt;color:#8ea5b5;margin-top:1.4mm}.draw svg{display:block;width:100%;height:auto;margin:0 0 3.6mm}.draw text{font-family:Hanken}
.cover{padding:0}.cover .shot{position:absolute;inset:0;background:url(docs/shots/combo.jpg) center/cover}.cover .veil{position:absolute;inset:0;background:linear-gradient(90deg,#02070c 0%,rgba(2,7,12,.93) 34%,rgba(2,7,12,.42) 66%,rgba(2,7,12,.62) 100%),linear-gradient(0deg,#02070c 0%,rgba(2,7,12,0) 42%)}
.cover .in{position:relative;height:100%;padding:17mm 18mm 13mm;display:flex;flex-direction:column}.cover .kick{font:600 9pt Mono;letter-spacing:.24em;text-transform:uppercase;color:#49e8c8;margin:0}.cover h1{font:italic 500 62pt/.98 Fraunces;color:#fff;letter-spacing:-.025em;margin:16mm 0 5mm}.cover .lead{font:500 16pt/1.34 Hanken;color:#dbe7ee;max-width:128mm;margin:0}
.cover .tiles{margin:auto 0 8mm;display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}.cover .tile{padding:4mm;background:rgba(4,12,20,.86)}.cover .tile b{font-size:23pt}.cover .cred{font:500 7.9pt/1.6 Mono;color:#9fb1bf;margin:0}`;

/** a paper as one HTML page, to be served from the repository's root */
export function html(p) {
  const top = `<div class="top"><span>Kardlings · ${esc(p.name)}</span><span class="no"></span></div>`;
  const cover = `<section class="page cover"><div class="shot"></div><div class="veil"></div><div class="in"><p class="kick">${esc(p.name)} · ${esc(p.when)}</p><h1>${esc(p.title)}</h1><p class="lead">${say(p.sub)}</p>${HTML.tiles({ items: p.tiles })}<p class="cred">${p.credits.map(esc).join('<br>')}<br><a href="${p.live}">${esc(p.live.replace(/^https:\/\//, ''))}</a></p></div></section>`;
  const body = p.pages.map((x) => `<section class="page"${x.long ? ' data-long' : ''}>${top}<h2>${esc(x.title)}</h2><p class="sub">${say(x.sub || '')}</p>${x.long ? HTML.tb({ ...x.long, small: true }) : `<div class="cols" style="grid-template-columns:${x.cols.filter((c) => c.parts).map((c) => `minmax(0,${c.parts}fr)`).join(' ') || 'minmax(0,1fr)'}">${x.cols.map((c) => `<div${c.parts ? '' : ' class="wide"'}>${c.of.map((b) => HTML[b.t](b)).join('')}</div>`).join('')}</div>`}</section>`).join('\n');
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><base href="/"><title>${esc(p.title)}: ${esc(p.name.toLowerCase())}</title><style>${STYLE}${p.style || ''}</style></head><body>${cover}\n${body}</body></html>`;
}

/** run in the browser: long tables dealt over pages, every other page set as large as it will go (up to 1.4 times), pages
 *  numbered, and every page that still runs over its foot, or lets something out of its column, named */
export const LAY = `(async () => {
  await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => { throw new Error('no picture: ' + i.getAttribute('src')); })));
  const mm = document.querySelector('.page').getBoundingClientRect().height / 210, foot = (p) => p.getBoundingClientRect().bottom - 9 * mm;
  for (const first of [...document.querySelectorAll('.page[data-long]')]) for (let cur = first; ;) {
    const rows = [...cur.querySelectorAll('tbody tr')]; let k = rows.findIndex((r) => r.getBoundingClientRect().bottom > foot(cur)); if (k < 0) break; while (k > 1 && rows[k - 1].classList.contains('grp')) k--; if (k < 1) throw new Error('a row does not fit a page');
    const next = cur.cloneNode(true), copy = [...next.querySelectorAll('tbody tr')]; copy.slice(0, k).forEach((r) => r.remove()); rows.slice(k).forEach((r) => r.remove()); if (!next.querySelector('h2 small')) next.querySelector('h2').insertAdjacentHTML('beforeend', '<small>continued</small>'); cur.after(next); cur = next;
  }
  const seen = (root) => [...root.querySelectorAll('*')].filter((e) => (!e.closest('svg') || e.tagName === 'svg') && !e.matches('.crop img')), words = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  const fault = (p) => {
    for (const col of p.querySelectorAll('.cols>div, .page>table')) { const edge = col.getBoundingClientRect().right + 0.4 * mm; for (const e of [col, ...seen(col)]) { const r = e.getBoundingClientRect(); if (r.bottom > foot(p) + 1) return 'runs ' + Math.ceil((r.bottom - foot(p)) / mm) + ' mm over its foot'; if (r.right > edge) return 'lets “' + e.textContent.slice(0, 40) + '” out of its column'; } }
    for (const t of p.querySelectorAll('.tile')) if (words(t).right > t.getBoundingClientRect().right) return 'lets “' + t.textContent.slice(0, 30) + '” out of its tile';
    return '';
  };
  const pages = [...document.querySelectorAll('.page')], over = []; pages.forEach((p, k) => {
    const no = p.querySelector('.no'); if (no) no.textContent = (k + 1) + ' of ' + pages.length; const col = p.querySelector('.cols'); if (col) for (let z = 28; z >= 20; z--) { col.style.zoom = z / 20; p.dataset.size = z / 20; if (!fault(p)) break; }
    const bad = fault(p); if (bad) over.push((k + 1) + ' “' + (p.querySelector('h2') || p.querySelector('h1')).textContent + '” ' + bad); if (col) p.dataset.room = Math.round((foot(p) - Math.max(...seen(col).map((e) => e.getBoundingClientRect().bottom))) / mm);
  });
  return JSON.stringify({ pages: pages.length, over, room: pages.map((p) => (p.dataset.room ? p.dataset.room + ' at ×' + p.dataset.size : '-')).join(' · ') });
})()`;
