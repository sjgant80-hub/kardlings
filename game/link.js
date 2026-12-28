// game/link.js — A MATCH, OR A GUILD, IN AN ADDRESS. The code stands after the #, the part of an address a browser never
// sends to any server: what is in it passes only between the person who sends the link and the person who opens it.
//
// Part of the I/O shell (it asks a worker, copies and shares), so not mutation-gated. The code itself is src/link.mjs.
import { work } from './engine.js';
import { el, wait } from './dom.js';

/** what the game signed, as an address that opens it → { ok, url } | why not */
export async function addressOf(kind, value) { const r = await work('code', { value }); return r.ok ? { ok: true, url: location.origin + location.pathname + '#' + kind + '=' + r.code } : r; }
/** what an address, or a whole message round one, carries → { ok, value } | why not */
export const inside = (text) => work('uncode', { code: text });

/**
 * Hand over a line of words and its address: to a phone's own share sheet, else to the clipboard, else, where the browser
 * allows neither, as a box of text in place of the button, marked and ready to copy. → 'sent' | 'kept' | 'copied' | 'shown'
 */
export async function handOver(button, words, url) {
  const line = (words + ' ' + url).trim();
  if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { return await Promise.race([navigator.share({ text: words, url }).then(() => 'sent'), wait(60000).then(() => 'kept')]); } catch (e) { if (e.name === 'AbortError') return 'kept'; } }   // some phones never say that the sheet was put away
  try { await navigator.clipboard.writeText(line); return 'copied'; } catch { const box = el('input', { type: 'text', class: 'in', readonly: true, value: line, 'aria-label': 'Copy this line' }); button.replaceWith(box); box.focus({ preventScroll: true }); box.select(); return 'shown'; }
}
