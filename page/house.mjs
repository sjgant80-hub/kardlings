// page/house.mjs — house.html's layer: the crystal (its faces are the sealed rules, cyan held, red failed) and the glass,
// which reads any part's sealed rules from its own record when a visitor asks. Every word from a record is set as text.
import CRYSTAL from '../vendor/house/crystal.js';
import { reveal, light, bindScroll } from '../vendor/house/house.js';

const $ = (id) => document.getElementById(id);
const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const cell = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };

async function show() {
  const k = Number($('organ-pick').value), out = $('organ-out');
  out.textContent = 'Reading part ' + k + '…';
  const [v, p] = await Promise.all([get('data/organ-' + k + '/verdict.json'), get('data/organ-' + k + '/prereg.json')]);
  if (!v || !Array.isArray(v.verdicts)) { out.textContent = 'This part\u2019s record could not be read.'; return; }
  const table = document.createElement('table');
  for (const x of v.verdicts) {
    const tr = document.createElement('tr');
    tr.append(cell('td', x.id), cell('td', x.claim), cell('td', x.pass ? 'held' : 'failed', x.pass ? 'ok' : 'no'));
    table.append(tr);
  }
  const head = cell('p', (p && p.organ ? 'Sealed as: ' + p.organ : 'Part ' + k) + ' \u00b7 ' + v.verdicts.filter((x) => x.pass).length + ' of ' + v.verdicts.length + ' held');
  out.replaceChildren(head, table);
}
$('organ-show').addEventListener('click', show);

const faces = [], labels = [];
for (let k = 1; k <= 18; k++) { const v = await get('data/organ-' + k + '/verdict.json'); if (v) for (const x of v.verdicts) { faces.push(x.pass === true); labels.push('part ' + k + ' \u00b7 ' + x.id + ' \u00b7 ' + (x.pass ? 'held' : 'failed, kept in view')); } }
const crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
if (crystal && faces.length) {
  crystal.setFaces(Array.from({ length: CRYSTAL.FACES }, (_, i) => (faces[i % faces.length] ? 1 : 3)));
  crystal.onHover((i) => { $('facet').textContent = labels[i % labels.length]; });
  bindScroll(crystal, 0.9);
}
reveal(document);
light(document);
