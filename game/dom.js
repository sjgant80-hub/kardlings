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
/** what the arrows beside a card's rules mean */
export const legend = (yes) => el('p', { class: 'note legend' }, el('span', { class: 'up' }, '▲'), ' counts for “' + yes + '”  ', el('span', { class: 'down' }, '▼'), ' counts against');
export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
/**
 * A browser can swallow a tap: the finger goes down and up on a button, and its click never comes (Chrome did it twice in
 * about 360 taps while this game was tested). A press that starts and ends on a button is clicked here if the browser has
 * not done it within ms; its own click, should it still turn up, is not counted twice.
 */
export function sureTaps(ms = 90) {
  let down = null, given = null; const under = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t ? t.closest('button, a[href], summary') : null; };
  addEventListener('pointerdown', (e) => { given = null; down = e.pointerType === 'mouse' ? null : under(e); }, true);
  addEventListener('pointercancel', () => { down = null; }, true);
  addEventListener('pointerup', (e) => {
    const b = down, { clientX: x, clientY: y } = e; down = null; if (!b || b !== under(e)) return; let came = false; const hear = () => { came = true; };
    b.addEventListener('click', hear, { capture: true, once: true });
    setTimeout(() => { b.removeEventListener('click', hear, true); if (came || !b.isConnected || b.disabled) return; given = { x, y, t: performance.now() }; b.click(); }, ms);
  }, true);
  addEventListener('click', (e) => { if (!e.isTrusted || !given) return; const late = performance.now() - given.t < 700 && Math.hypot(e.clientX - given.x, e.clientY - given.y) < 30; given = null; if (late) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
/** something slow, with its seconds counted where the player is looking. → what it came to */
export async function busy(out, label, job) {
  const t0 = performance.now(), p = el('p', { class: 'wait' }, label + '…'); fill(out, p); const t = setInterval(() => { p.textContent = label + ' · ' + Math.round((performance.now() - t0) / 1000) + ' s'; }, 500);
  try { return await job; } finally { clearInterval(t); }
}
