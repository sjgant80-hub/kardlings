// src/book.mjs — A WORKBOOK AS THE TABLE IN IT: an Excel file's first sheet that holds one, as the text a sheet is read from.
//
// The zip and the XML inside a workbook are opened by the estate's own readers, written for files a stranger hands you
// (vendor/seed-laptop/src/parse: every size capped, a zip bomb and a document type refused, each part's checksum read).
// This adds what a table needs from them: which sheet, which row is the heading (a report often has a title above it),
// where an empty cell stands, and a day written as a day instead of the number Excel keeps it as.
//
// Pure apart from the platform's own inflate. Total: a file that is no workbook is refused in words, never thrown.
import { entries, read } from '../vendor/seed-laptop/src/parse/zip.mjs';
import { tree, walk, textIn, local } from '../vendor/seed-laptop/src/parse/xml.mjs';
import { calm } from './lane.mjs';
import { pressed } from './carry.mjs';

export const TOP = 20;                 // a heading is looked for in the first twenty rows
export const EPOCH = 25569;            // the number Excel gives 1 January 1970
/** the cell formats Excel ships that show a day; any other is read from its own code */
export const DAYS = [14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 50, 51, 52, 53, 54, 55, 56, 57, 58];
const QUOTE = '\x22', no = (why) => ({ ok: false, why });
const quoted = (c) => (/[,\x22\r\n]/.test(c) ? QUOTE + c.replaceAll(QUOTE, QUOTE + QUOTE) + QUOTE : c);
const named = (n, name) => n.kids.filter((k) => local(k.name) === name);
const all = (root, name) => { const out = []; walk(root, (n) => { if (local(n.name) === name) out.push(n); }); return out; };
/** the text of a rich string: its own, and each run's; the reading guide over a word is not part of it */
const rich = (n) => n.kids.map((k) => ({ t: textIn, r: rich }[local(k.name)] || (() => ''))(k)).join('');

/** does a number format show a day? quoted text, colours and escaped letters in its code say nothing about that */
export const showsDay = calm((id, code) => DAYS.includes(id) || /[dy]/i.test(String(code || '').replace(/\x22[^\x22]*\x22|\[[^\]]*\]|\\./g, '')), () => false);

const column = (ref) => [.../^[A-Z]{1,3}/.exec(ref)[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
/** which column a cell stands in: A1 is 0, AA7 is 26; -1 for no cell. A workbook that names no cell is refused, so its reader asks the bare rule */
export const columnOf = calm(column, () => -1);

/** a cell as text: words, yes or no, a day, or the number as it is kept */
function said(c, shared, days) {
  const v = named(c, 'v').map(textIn).join(''), kind = c.attrs.t;
  const by = { s: () => shared[Number(v)] || '', inlineStr: () => named(c, 'is').map(rich).join(''), b: () => (v === '1' ? 'yes' : 'no'), str: () => v, e: () => '' };
  if (kind in by) return by[kind]();
  return v && days.has(c.attrs.s) ? new Date((Math.floor(Number(v)) - EPOCH) * 86400000).toISOString().slice(0, 10) : v;
}

const filled = (row) => row.filter((c) => c.trim()).length;
/** where the table starts: the first of the top rows with two cells or more, and at least half as full as the fullest */
export const headingAt = calm((rows) => {
  const top = rows.slice(0, TOP).map(filled), widest = Math.max(...top);
  return top.findIndex((n) => n >= 2 && 2 * n >= widest);
}, () => -1);

/** an Excel file's bytes → { ok, sheet: its name, text } | a refusal */
export async function bookOf(bytes) {
  try {
    const z = entries(bytes);
    if (!z.ok) return no('this is not an Excel workbook that opens: save it as .xlsx without a password, or as CSV');
    const by = new Map(z.entries.map((e) => [e.name, e]));
    const part = async (name) => {
      if (!by.has(name)) return { kids: [] };
      const r = await read(bytes, by.get(name), (b, most) => pressed(b, new DecompressionStream('deflate-raw'), most));
      if (!r.ok) throw new RangeError(r.why);
      const t = tree(new TextDecoder().decode(r.bytes));
      if (!t.ok) throw new RangeError(t.why);
      return t.root;
    };
    const book = await part('xl/workbook.xml'), styles = await part('xl/styles.xml'), shared = all(await part('xl/sharedStrings.xml'), 'si').map(rich);
    const at = new Map(all(await part('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [r.attrs.Id, r.attrs.Target]));
    const codes = new Map(all(styles, 'numFmt').map((f) => [f.attrs.numFmtId, f.attrs.formatCode]));
    const looks = all(styles, 'cellXfs').flatMap((x) => named(x, 'xf')).map((x) => x.attrs.numFmtId), days = new Set(looks.flatMap((id, k) => (showsDay(Number(id), codes.get(id)) ? [String(k)] : [])));
    for (const s of all(book, 'sheet')) {
      const target = String(at.get(s.attrs['r:id'])), cells = all(await part(target.startsWith('/') ? target.slice(1) : 'xl/' + target), 'row').map((r) => {
        const row = [];
        for (const c of named(r, 'c')) row[column(c.attrs.r)] = said(c, shared, days);
        return Array.from(row, (x) => x || '');
      }).filter(filled);
      const from = headingAt(cells), rows = cells.slice(from), wide = rows.length ? rows[0].length : 0;
      if (from === -1 || rows.length < 2) continue;
      return { ok: true, sheet: s.attrs.name, text: rows.map((r) => Array.from({ length: wide }, (_, k) => quoted(r[k] || '')).join(',')).join('\n') };
    }
    return no('no sheet in this workbook holds a heading with rows under it');
  } catch { return no('this workbook could not be read'); }
}

export default { TOP, EPOCH, DAYS, showsDay, columnOf, headingAt, bookOf };
