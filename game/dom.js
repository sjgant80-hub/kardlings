// game/dom.js — the few helpers every panel uses. Text is always set as text, never as markup, so nothing a card, a file
// or a sheet carries can become part of the page.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v === true ? '' : v); }
  return add(e, ...kids);
}
export function add(e, ...kids) { for (const k of kids.flat(3)) if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k))); return e; }
export const fill = (e, ...kids) => { e.replaceChildren(); return add(e, ...kids); };
/** hand a file to the player */
export function download(bytes, name, type = 'application/octet-stream') { const a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
export const btn = (label, on, more = {}) => el('button', { type: 'button', class: 'b' + (more.class ? ' ' + more.class : ''), onclick: on, ...Object.fromEntries(Object.entries(more).filter(([k]) => k !== 'class')) }, label);
export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** something slow, with its seconds counted where the player is looking. → what it came to */
export async function busy(out, label, job) {
  const t0 = performance.now(), p = el('p', { class: 'wait' }, label + '…'); fill(out, p); const t = setInterval(() => { p.textContent = label + ' · ' + Math.round((performance.now() - t0) / 1000) + ' s'; }, 500);
  try { return await job; } finally { clearInterval(t); }
}
