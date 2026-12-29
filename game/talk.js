// game/talk.js — TALKING TO YOUR HERO, on a page of its own: its card's rules answer first, then what it remembers of you,
// and only then your own AI key, inside the limit your signed pass sets.
//
// The I/O shell of talk.html, the one page allowed to reach an AI provider. The rules are src/hero.mjs and src/talker.mjs
// (mutation-gated); memory is fall-os's. Your key is held in this tab only: it is never written to this browser's storage
// or to a file, and it goes to the provider you chose and nowhere else. What is sent there is one fixed opening, the same
// bytes every question, so the provider can reuse the reading it already did. Your chat history is read here and dropped:
// only the facts found in it are kept, on this device. Like the board, this page stands still while the game is in another tab.
import { E, boot, seen, load, save, keepState, work, homeOf, lifeOf, heroNow, crownCard } from './engine.js';
import { nameOf, askOf, num, pts } from './words.js';
import { $, el, fill, btn, sureTaps, cover } from './dom.js';
import { MAX_TURNS, opening, route, kindsAsked, fromMemory, costOf, turns, usedOf, STEPS } from '../src/hero.mjs';
import { reply, sayRule, asks } from '../src/talker.mjs';
import { facts } from '../src/dossier.mjs';
import { SETS } from '../src/data.mjs';
import { gathered } from '../src/lane.mjs';
import { sayOutcome } from '../src/copy.mjs';
import { parseExport, extractFacts, dedupe, bucket, recall, BUCKETS } from '../vendor/fall-os/seed.mjs';

/** the providers a hero can use your key with: the models offered, the one each starts on, and where a key comes from */
const PROVIDERS = {
  anthropic: { name: 'Anthropic (Claude)', models: ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'], get: 'platform.claude.com' },
  openai: { name: 'OpenAI', models: ['gpt-4.1-mini', 'gpt-4.1'], get: 'platform.openai.com' },
  google: { name: 'Google (Gemini)', models: ['gemini-2.5-flash', 'gemini-2.5-pro'], get: 'aistudio.google.com' },
  openrouter: { name: 'OpenRouter (many models)', models: ['openrouter/auto'], get: 'openrouter.ai' },
};
const MAX_OUT = 4000;   // the longest answer a key is asked for, its thinking included: part of every question's reckoning
const H = { now: null, ctx: null, memory: null, stats: null, key: '', provider: 'anthropic', model: 'claude-opus-5-6', page: [], pageOf: '', busy: false, spent: 0, tab: 'Talk' };
const log = el('div', { class: 'log', role: 'log', 'aria-live': 'polite' });
sureTaps();

// ── what it remembers ─────────────────────────────────────────────────────────────────────────────────────────────────
const allFacts = () => (H.memory ? BUCKETS.filter((b) => b !== 'skin').flatMap((b) => (Array.isArray(H.memory[b]) ? H.memory[b] : [])) : []);
function memoryLines() {
  const say = { identity: 'you are', preference: 'you prefer', dislike: 'you dislike', project: 'you are working on', correction: 'you corrected it that', person: 'you mentioned', entity: 'you often bring up' };
  return allFacts().filter((f) => f && typeof f.text === 'string').map((f) => ({ w: f.weight || 0, ts: f.ts || 0, line: (say[f.kind] || 'you noted') + ' ' + f.text })).sort((x, y) => y.w - x.w || y.ts - x.ts || (x.line < y.line ? -1 : 1)).map((x) => x.line);
}
/** what it remembers, kept beside the hero in this browser: nothing at all once it is forgotten */
const remember = () => { E.memory = H.memory ? { memory: H.memory, stats: H.stats } : null; return save('hero-memory', E.memory); };
async function addMemory(source, data, what, spot) {
  const p = parseExport(source, data); if (!p.ok) return fill(spot, el('p', { class: 'red' }, 'That could not be read: ' + p.why));
  const said = p.turns.map((t) => t.text).join('\n').toLowerCase(), whole = (f) => { const a = f.kind === 'identity' && ['a ', 'an ', 'the '].find((w) => said.includes(' ' + w + f.text.toLowerCase())); return a ? { ...f, text: a + f.text } : f; };   // "a plumber", as it was said
  const found = extractFacts(p.turns), d = dedupe([...allFacts(), ...found.facts.map(whole)]); H.memory = bucket(d.facts).memory; H.stats = { conversations: ((H.stats && H.stats.conversations) || 0) + new Set(p.turns.map((t) => t.conversationId)).size, turns: ((H.stats && H.stats.turns) || 0) + p.turns.length, facts: d.facts.length };
  await remember(); await head(); show('Memory', what + ': ' + num(p.turns.length) + ' lines read here, ' + num(found.facts.length) + ' facts found, ' + num(d.facts.length) + ' kept. The file itself is not kept');
}
async function memFile(file, spot) {
  let data; try { data = JSON.parse(await file.text()); } catch { return fill(spot, el('p', { class: 'red' }, 'That is not JSON. Unzip your export and choose conversations.json')); }
  const list = Array.isArray(data) ? data : data && Array.isArray(data.conversations) ? data.conversations : [], has = (f) => list.some((c) => c && typeof c === 'object' && f(c));
  const source = has((c) => c.mapping) ? 'chatgpt' : has((c) => Array.isArray(c.chat_messages) || Array.isArray(c.messages)) ? 'claude' : null;
  if (!source) return fill(spot, el('p', { class: 'red' }, 'That holds no conversations as ChatGPT or Claude writes them'));
  return addMemory(source, list, 'Your ' + (source === 'chatgpt' ? 'ChatGPT' : 'Claude') + ' history', spot);
}
/** an interview for the chat app you already use: what it writes back is lines this memory reads */
export const INTERVIEW = ['You are helping me introduce myself to my Kardlings hero, a small AI that runs on my own device. Ask me these questions one at a time, and wait for my answer after each:',
  '1) My first name and the work I do.', '2) Where I am based.', '3) What I am working on or building right now.', '4) How I like answers (short or detailed, plain or technical), and anything I cannot stand.', '5) The people I work with most: their first names and roles.',
  'Then write ONLY plain lines, one fact per line, each starting with exactly one of: "My name is", "I am a", "I work as", "I am based in", "I am working on", "I prefer", "I dislike", "My colleague is", "My boss is", "My partner is". No other text.'].join('\n');

// ── the question: rules, then memory, then your key, else a plain no ──────────────────────────────────────────────────
/** the opening a key gets: the same bytes for the same hero, card, memory and kit */
function openingNow() {
  const { v, set, ctx, now } = H, f = facts(v), lo = E.st.loadouts[v.id], rules = gathered(ctx.mind.organs.filter((o) => o && o.state === 'live').flatMap((o) => o.body.rules)).sort((x, y) => Math.abs(y.w) - Math.abs(x.w) || (x.feat < y.feat ? -1 : 1)).map((r) => sayRule(r, ctx.voc) + ', it leans ' + (r.w > 0 ? 'yes' : 'no'));
  return opening(now, { card: { title: f.title, department: f.department, rarity: f.rarity, stage: f.stage, gate: Number.isInteger(ctx.gate) ? ctx.gate : null, outcome: SETS[set] ? sayOutcome(set, SETS[set].outcome) : 'happened', rules }, memory: memoryLines(), gear: lo ? [lo.nodes.length + ' card(s) and ' + lo.tools.length + ' app(s) in its kit'] : [] });
}
const done = async (k) => { (E.st.heroActs[H.v.id] ||= { asked: 0, keyed: 0 })[k]++; keepState(); await head(); };
const put = (...kids) => { log.append(...kids); log.scrollTop = log.scrollHeight; };
function said(kind, from, text, how, receipt) {
  put(el('div', { class: 'a ' + kind }, el('span', { class: 'from' }, from), el('p', {}, text), how ? el('p', { class: 'how' }, how) : null, receipt ? el('details', {}, el('summary', { class: 'how' }, 'Receipt'), el('pre', { class: 'code' }, JSON.stringify(receipt, null, 1))) : null));
}
async function ask(q) {
  if (H.busy || !q) return; H.busy = true; put(el('p', { class: 'q' }, q));
  try {
    const { ctx } = H, r = reply(q, ctx), byWords = H.memory ? recall(H.memory, q, 3) : { ok: true, matched: 0, answer: '' }, rec = byWords.ok && byWords.matched ? byWords : fromMemory(q, allFacts());
    let o = null, cost = 0; if (H.key && H.now.caps.includes('key')) { o = openingNow(); if (o.hash !== H.pageOf) { H.page = []; H.pageOf = o.hash; } cost = costOf(o.text, H.page, q, MAX_OUT).cost; }
    const where = route(q, { rules: r.verdict, recalled: rec.ok ? rec.matched : 0, hero: E.hero, keyReady: Boolean(H.key), spent: H.spent, cost });
    if (!where.ok) return said('none', 'not asked', where.why);
    if (where.brain === 'rules') { said('rules', 'from its rules', r.text, null, r.receipt); return done('asked'); }
    if (where.brain === 'memory') { said('memory', 'from what it remembers of you', rec.answer); return done('asked'); }
    if (where.brain === 'none') return said('none', 'it cannot answer that here', kindsAsked(q).length && !allFacts().length ? 'It remembers nothing about you yet. Tell it in Memory' : r.verdict === 'ABSTAIN' ? r.text : 'Its rules and its memory hold no answer to that', where.why);
    const t = turns(H.page, q); if (!t.ok) return said('none', 'not asked', t.why); if (t.fresh) H.page = [];
    const wait = el('p', { class: 'how' }, 'Asking ' + PROVIDERS[H.provider].name + '…'); put(wait);
    const a = await askKey(H.provider, H.model, H.key, o.text, t.messages).finally(() => wait.remove()), u = usedOf(H.provider, a.usage || {});
    H.spent += u.total; await save('hero-spent:' + E.hero.hash, H.spent); if (!a.refused) H.page = [...t.messages, a.assistant];   // the page only grows; a declined answer adds nothing
    said(a.refused ? 'none' : 'key', a.refused ? 'the provider declined' : 'from your key: ' + H.model, a.refused ? 'Nothing was added to the page' : a.text, num(u.read) + ' tokens read, ' + (u.read ? Math.round((100 * u.recycled) / u.read) : 0) + '% reused · ' + num(u.out) + ' written · ' + num(Math.max(0, H.now.budget - H.spent)) + ' of ' + num(H.now.budget) + ' left', { provider: H.provider, model: H.model, opening: o.hash, used: u, page: H.page.length / 2 + ' of ' + MAX_TURNS });
    if (!a.refused) await done('keyed');
  } catch (e) { said('none', 'no answer', 'Your provider said: ' + String((e && e.message) || e).slice(0, 300)); } finally { H.busy = false; }
}

/** one question to your own key: the provider's own interface, nothing between */
async function askKey(provider, model, key, open, messages) {
  const post = async (url, headers, body) => {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }), j = await res.json().catch(() => null);
    if (!res.ok) throw new Error(res.status + ' ' + String((j && ((j.error && (j.error.message || j.error)) || j.message)) || res.statusText).slice(0, 240));
    return j;
  };
  const text = (m) => (typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content.filter((b) => b && b.type === 'text').map((b) => b.text).join('\n') : ''));
  if (provider === 'anthropic') {
    // the opening is marked for the provider's cache; Claude Haiku has no server-side fallback, the others fall back by default
    const fallback = !/haiku/.test(model);
    const j = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', ...(fallback ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
      { model, max_tokens: MAX_OUT, output_config: { effort: 'low' }, ...(fallback ? { fallbacks: 'default' } : {}), system: [{ type: 'text', text: open, cache_control: { type: 'ephemeral' } }], messages });
    const refused = j.stop_reason === 'refusal' || !Array.isArray(j.content);
    return { text: refused ? '' : text({ content: j.content }).trim(), refused, usage: j.usage, assistant: { role: 'assistant', content: j.content } };
  }
  if (provider === 'google') {
    const j = await post('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { 'x-goog-api-key': key },
      { systemInstruction: { parts: [{ text: open }] }, contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: text(m) }] })), generationConfig: { maxOutputTokens: MAX_OUT } });
    const c = j.candidates && j.candidates[0], words = c && c.content && Array.isArray(c.content.parts) ? c.content.parts.map((p) => p.text || '').join('').trim() : '';
    return { text: words, refused: !words, usage: j.usageMetadata, assistant: { role: 'assistant', content: words } };
  }
  const url = provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
  const j = await post(url, { Authorization: 'Bearer ' + key }, { model, ...(provider === 'openai' ? { max_completion_tokens: MAX_OUT } : { max_tokens: MAX_OUT }), messages: [{ role: 'system', content: open }, ...messages.map((m) => ({ role: m.role, content: text(m) }))] });
  const words = j.choices && j.choices[0] && j.choices[0].message && typeof j.choices[0].message.content === 'string' ? j.choices[0].message.content.trim() : '';
  return { text: words, refused: !words, usage: j.usage, assistant: { role: 'assistant', content: words } };
}

// ── the three tabs ────────────────────────────────────────────────────────────────────────────────────────────────────
const VIEWS = {
  Talk() {
    const box = el('input', { class: 'in', type: 'text', id: 'q', maxlength: '1000', autocomplete: 'off', placeholder: askOf(H.set).ask, 'aria-label': 'Your question' }), go = () => { const q = box.value.trim(); box.value = ''; ask(q); };
    box.onkeydown = (e) => { if (e.key === 'Enter') go(); }; const more = [...(allFacts().length ? ['What do I prefer?'] : []), ...(H.key && H.now.caps.includes('key') ? ['What should I do next in the game?'] : [])];
    return [log, el('div', { class: 'chips asks' }, [...more, ...asks(H.ctx)].slice(0, 6).map((q) => el('button', { type: 'button', class: 'chip', title: q, onclick: () => ask(q) }, q))), el('div', { class: 'askbar' }, box, btn('Ask', go, { class: 'go' }))];
  },
  Memory(told) {
    const spot = el('div', { role: 'status' }, told ? el('p', { class: 'teal' }, told) : null), lines = memoryLines(), note = el('textarea', { class: 'in', placeholder: 'I am a plumber in Leeds\nI prefer short answers', 'aria-label': 'Lines about you' }), pick = $('#file');
    pick.onchange = () => { const f = pick.files[0]; pick.value = ''; if (f) memFile(f, spot); };
    const keep = () => { const l = note.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40); return l.length ? addMemory('claude', [{ uuid: 'notes-' + Date.now(), name: 'what I told my hero', chat_messages: l.map((text) => ({ sender: 'human', text })) }], 'Your lines', spot) : fill(spot, el('p', { class: 'red' }, 'Write a line first')); };
    const interview = async () => { try { await navigator.clipboard.writeText(INTERVIEW); fill(spot, el('p', { class: 'teal' }, 'Copied. Paste it into your chat app, answer 5 questions, and bring its lines back here')); } catch { fill(spot, el('pre', { class: 'code' }, INTERVIEW)); } };
    const wipe = async () => { H.memory = null; H.stats = null; await remember(); await head(); show('Memory', 'Forgotten: it remembers nothing of you now'); };
    return [el('ul', { class: 'facts' }, el('li', {}, 'Kept in this browser. Never sent, unless you let it go with your key'), el('li', {}, 'A chat export is read here and dropped: only the facts stay')), note, el('div', { class: 'row' }, btn('Keep these lines', keep, { class: 'go' }), btn('Read my chat history', () => pick.click()), btn('Copy an interview for my chat app', interview), lines.length ? btn('Forget it all', wipe) : null), spot,
      lines.length ? el('ul', { class: 'facts' }, lines.slice(0, 8).map((l) => el('li', {}, l)), lines.length > 8 ? el('li', {}, 'and ' + num(lines.length - 8) + ' more') : null) : null];
  },
  'Your own AI'(told) {
    const spot = el('div', { role: 'status' }, told ? el('p', { class: 'teal' }, told) : null), who = el('select', { class: 'in', 'aria-label': 'Provider' }, Object.entries(PROVIDERS).map(([k, p]) => el('option', { value: k, selected: k === H.provider }, p.name))), list = el('datalist', { id: 'models' }), model = el('input', { class: 'in', list: 'models', value: H.model, autocomplete: 'off', 'aria-label': 'Model' }), get = el('b', {}, PROVIDERS[H.provider].get);
    const key = el('input', { class: 'in', type: 'password', autocomplete: 'off', placeholder: H.key ? 'held in this tab' : 'paste your key', 'aria-label': 'Your key' }), limit = el('input', { class: 'in', type: 'number', min: '1', max: '50000000', value: String(H.now.budget || 200000), 'aria-label': 'Limit in tokens' }), share = el('input', { type: 'checkbox', checked: H.now.caps.includes('remember') });
    const models = () => fill(list, PROVIDERS[who.value].models.map((m) => el('option', { value: m }))); models(); who.onchange = () => { model.value = PROVIDERS[who.value].models[0]; get.textContent = PROVIDERS[who.value].get; models(); };
    const grant = async () => {
      const k = key.value.trim() || H.key, m = model.value.trim(), n = Number(limit.value); if (!k) return fill(spot, el('p', { class: 'red' }, 'Paste your key first')); if (!/^[A-Za-z0-9._:/-]{1,120}$/.test(m)) return fill(spot, el('p', { class: 'red' }, 'Name the model as your provider writes it')); if (!Number.isInteger(n) || n < 1 || n > 50000000) return fill(spot, el('p', { class: 'red' }, 'Set a limit from 1 to 50,000,000 tokens'));
      const r = await crownCard(H.v.id, ['key', ...(share.checked ? ['remember'] : [])], n); if (!r.ok) return fill(spot, el('p', { class: 'red' }, r.why)); Object.assign(H, { key: k, provider: who.value, model: m, page: [], pageOf: '' }); try { localStorage.setItem('kardlings-hero-provider', JSON.stringify({ provider: H.provider, model: m })); } catch { /* the choice is a convenience: without it the first provider is offered again */ }
      await head(); return show('Your own AI', 'Signed: your hero may use ' + PROVIDERS[H.provider].name + ' up to ' + num(n) + ' tokens');
    };
    const drop = () => { Object.assign(H, { key: '', page: [], pageOf: '' }); show('Your own AI', 'Your key is gone from this tab'); };
    return [el('ul', { class: 'facts' }, el('li', {}, 'Asked only when its rules and its memory cannot answer'), el('li', {}, 'Your key stays in this tab: close it and the key is gone'), el('li', {}, 'You sign the limit. Your hero refuses to pass it'), el('li', {}, 'Keys come from ', get, '. A chat subscription is not a key')),
      el('div', { class: 'form' }, el('label', {}, 'PROVIDER', who), el('label', {}, 'MODEL', model, list), el('label', {}, 'YOUR KEY', key), el('label', {}, 'LIMIT, IN TOKENS', limit), el('label', { class: 'tick' }, share, 'Let it bring what it remembers of me')), el('div', { class: 'row' }, btn(H.key ? 'Sign it again' : 'Let it use my key', grant, { class: 'go' }), H.key ? btn('Forget the key', drop) : null), spot, H.now.caps.includes('key') ? el('p', { class: 'note' }, num(H.spent) + ' of ' + num(H.now.budget) + ' tokens used on this pass') : null];
  },
};
function show(tab, told) {
  H.tab = tab; fill($('#tabs'), Object.keys(VIEWS).map((t) => el('button', { type: 'button', class: 'chip', role: 'tab', 'aria-selected': String(t === tab), onclick: () => show(t) }, t))); fill($('#view'), VIEWS[tab](told)); const q = $('#q'); if (q) q.focus({ preventScroll: true });
}
const recollect = () => { const m = E.memory || {}; H.memory = m.memory || null; H.stats = m.stats || null; };
/** the game went to another tab, or came back to this one with what was done there */
E.moved = async (ids) => { cover(!ids, seen); if (ids && H.v) { recollect(); await head(); } };
/** who it is and how far it has come, read again after anything that can move it */
async function head() {
  H.now = await heroNow(); if (!H.now) return; H.spent = Number((await load('hero-spent:' + E.hero.hash)) || 0); const l = H.now.level;
  fill($('#who'), nameOf(H.now.card), el('small', {}, H.now.cls.title + (H.ctx && Number.isInteger(H.ctx.gate) ? ' · ' + pts(H.ctx.gate) + (((E.st.loadouts[H.now.card] || {}).nodes || []).length ? ' without its kit' : '') : ''))); fill($('#steps'), STEPS.map((s, k) => el('li', { class: l.lit[k] ? 'on' : '' }, s.title))); $('#next').textContent = 'Next: ' + l.next;
}

try {
  await boot(); H.now = await heroNow();
  if (!H.now) { fill($('#view'), el('ul', { class: 'facts' }, el('li', {}, 'You have no hero yet'), el('li', {}, 'A hero is one of your cards, crowned')), el('div', { class: 'row' }, el('a', { class: 'b go', href: './#hero' }, 'Crown one'))); } else {
    const v = E.cards.get(H.now.card).v, set = homeOf(v).set; Object.assign(H, { v, set }); recollect();
    try { const p = JSON.parse(localStorage.getItem('kardlings-hero-provider') || 'null'); if (p && PROVIDERS[p.provider]) { H.provider = p.provider; H.model = typeof p.model === 'string' && p.model ? p.model : PROVIDERS[p.provider].models[0]; } } catch { /* an unreadable choice is no choice */ }
    await head(); work('face', { facts: facts(v), theme: v.theme }).then((r) => { if (!r.ok) return; const c = el('canvas', { width: 192, height: 280, role: 'img', 'aria-label': nameOf(v.id) }); c.getContext('2d').putImageData(new ImageData(r.px, 192, 280), 0, 0); c.style.imageRendering = 'pixelated'; fill($('#face'), c); });
    fill($('#view'), el('p', { class: 'note' }, 'Opening its rules…')); const t = await work('talk', { set, cards: [lifeOf(v.id)] }); if (!t.ok) throw new Error(t.why); H.ctx = t.ctx; await head();
    said('rules', 'from its rules', 'Ask me. My own rules answer first, word for word the same each time.'); show('Talk'); window.talk = { H, E, ask };
  }
} catch (e) { fill($('#view'), el('p', { class: 'red' }, 'This page could not open: ' + String((e && e.message) || e).slice(0, 300))); }
