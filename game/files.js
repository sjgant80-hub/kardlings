// game/files.js — the game's own files, asked for by their path in the repository. A file that does not come is refused in
// plain words, never read as if it had: an error page hashed as a record would say the record had been changed.
//
// Part of the I/O shell: it fetches, it decides nothing.
const at = (p) => new URL('../' + p, import.meta.url), HOSPITAL = 'data/diabetic_data.csv';

async function got(p) {
  let r = null; try { r = await fetch(at(p)); } catch { /* the line is down */ }
  if (r && r.ok) return r;
  throw new Error(p === HOSPITAL ? 'The hospital’s 19 MB of records come the first time you raid there, and that needs a connection' : 'This part of the game did not load (' + p + '). Try again with a connection');
}
export const json = async (p) => (await got(p)).json();
export const bytesOf = async (p) => new Uint8Array(await (await got(p)).arrayBuffer());
