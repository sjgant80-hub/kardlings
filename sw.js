// sw.js — the game with the network off after one visit, and a page and its files always of one version.
//
// A first visit keeps every file the game needs. tools/shell-list.mjs cuts the list, each file's sum and the version from the
// files themselves; a file that is not the one named here is not kept. A release brings only what changed.
//
// The page itself is asked of the network, for 2.5 seconds at most. If it is the one this copy was made with, or no answer
// comes, the page and all its files come from this copy, at once. If it is a newer one, its files come from the network and
// never from here: one old file beside a new page stops the game. That version's own copy takes over when it is whole.
// And if anything is missing here, for another app at this address may clear it away, the network's page is waited for: a
// missing file could only come from there, and that may be the next version's by now.
const VERSION = '1f197530009b';
const CORE = [
  ['index.html', '14eeae94a7e1bd2a'],
  ['talk.html', '93c2c3732b6300dc'],
  ['game/game.css', 'b32a3448f73934e9'],
  ['game/door.js', 'd519a298f0ea18db'],
  ['icon.svg', '9073a1303bc5ca32'],
  ['manifest.webmanifest', '90b8ddc807e01e14'],
  ['game/main.js', '4e65a07df4777238'],
  ['src/ladder.mjs', 'ac454b10e2c5bda9'],
  ['game/engine.js', '418712f02330693c'],
  ['game/scene.js', 'a2ffc68abba781a7'],
  ['game/gl.js', 'a67c6a01733aa05c'],
  ['game/c2d.js', '55bba6eff798b5bc'],
  ['game/art.js', 'b67a880c40a1ee4e'],
  ['game/sound.js', '03a41e892f2127ef'],
  ['game/match.js', 'ab19dabf570144e1'],
  ['game/panels.js', '5cccff6761dcca45'],
  ['game/words.js', 'd4d18cb9a5e41951'],
  ['game/dom.js', '5c965c3d9f832d49'],
  ['src/dossier.mjs', '6b92bc74ec5450dc'],
  ['src/registry.mjs', 'c3794bdf297350dc'],
  ['src/mind.mjs', 'da33ec2cedd5b06a'],
  ['src/drop.mjs', 'ff9f4fd712c388d8'],
  ['src/deck.mjs', '71361b05e07706a2'],
  ['src/campaign.mjs', 'b1d1eb0cea7df4c8'],
  ['src/raid.mjs', '923678b0f5aeeb3a'],
  ['src/matchproof.mjs', 'eb8bea0767bc1d1d'],
  ['src/hero.mjs', '90a9b9a1ca0260d1'],
  ['src/item.mjs', '271623f5805c4495'],
  ['src/gear.mjs', '60f6c4a6bff3fb46'],
  ['src/copy.mjs', '038e69ec98a442e5'],
  ['src/sheet.mjs', 'a8ab1b343fa87cf4'],
  ['src/wallet.mjs', 'a049e099418bb36b'],
  ['vendor/dex-frontier/vendor/living-seed/src/genome.mjs', '45feb26823b80647'],
  ['vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs', '636969fdaaac7eab'],
  ['vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs', '6ebe4f961ff0a2ce'],
  ['vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs', '8ebd4260e8b79fbd'],
  ['src/talker.mjs', '7e8dcf0c8cc6dc8c'],
  ['game/files.js', '999ab472d6fe025f'],
  ['game/cam.js', 'a2ddb2e07b1fd0d0'],
  ['game/letters.js', 'bad504a4a47e1a3e'],
  ['src/run.mjs', '0395b005b6567cc7'],
  ['src/match.mjs', 'beac234ef0c4f148'],
  ['game/link.js', '0333d056e041abef'],
  ['src/season.mjs', '9f29a69300cc6958'],
  ['game/cards.js', 'f95a076260b1f55c'],
  ['game/sheet.js', '99ddec9a76492120'],
  ['game/modes.js', '84ac332d05842a2b'],
  ['game/hero.js', 'f8794be4ef90a524'],
  ['game/codex.js', '6da3c4a129161efe'],
  ['src/lane.mjs', 'eb47afdb420556bc'],
  ['vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs', 'f1904ed31b48794a'],
  ['vendor/dex-frontier/vendor/living-seed/src/germinate.mjs', '9ea0b23879a211c8'],
  ['vendor/dex-frontier/src/compose.mjs', '1e244b5f9f1b442c'],
  ['vendor/dex-frontier/src/select.mjs', 'ac739da0cccd8019'],
  ['src/data.mjs', 'e7964fc7d912bc1a'],
  ['src/tournament.mjs', '997a335171ed3886'],
  ['src/kit.mjs', 'dee8b6cd5040317f'],
  ['src/mesh.mjs', 'afe6dee22dbf4dab'],
  ['src/table.mjs', 'd93798729d005967'],
  ['src/foe.mjs', '861a428f4a946d52'],
  ['vendor/fall-os/kard.mjs', '7b918f0aa5321a90'],
  ['src/cost.mjs', '789ec292dba55d7f'],
  ['vendor/fall-kit/socket.mjs', 'e982344941691d7f'],
  ['vendor/dex-frontier/src/fresh.mjs', '280d702d33bb6917'],
  ['src/arena.mjs', 'cd9f19b0856a1a1b'],
  ['src/runproof.mjs', '63f97373233cd684'],
  ['src/replay.mjs', '086b125ca78ae220'],
  ['src/guild.mjs', 'ae84bff7dfa61e7e'],
  ['vendor/pixelwhisperer/kards/raid.mjs', '3a66b922cbbab7bb'],
  ['src/learn.mjs', '659bac328fe80435'],
  ['src/sandbox.mjs', 'c108f3ed85b522bd'],
  ['src/teamcase.mjs', '3dff95f22dfb0f62'],
  ['src/evidence.mjs', 'df13ae95c3706077'],
  ['vendor/dex-frontier/vendor/living-seed/src/baseline.mjs', 'b4f7ddb958edfa19'],
  ['vendor/dex-frontier/src/silos.mjs', '2de9959bacfdd2c9'],
  ['vendor/dex-frontier/src/fresh2.mjs', '87811bb14b93698d'],
  ['vendor/dex-frontier/src/stats.mjs', '688e483063a2327d'],
  ['vendor/fall-os/organs/estate.mjs', '80c5f6bd8deeabda'],
  ['vendor/pixelwhisperer/kards/estate.mjs', '2fe41054911d757f'],
  ['vendor/pixelwhisperer/kards/kardart.mjs', 'd724f417d4bfecde'],
  ['vendor/pixelwhisperer/kards/ui.mjs', 'b7f6e68fd12fa988'],
  ['game/talk.js', 'd30ee9f34f69b1dc'],
  ['vendor/fall-os/seed.mjs', '1521fddf567ff193'],
  ['game/play.js', 'ae3bd4bfbc15e226'],
  ['src/debrief.mjs', 'db7256ee5b4aae3a'],
  ['game/work.js', '1d3154fd53f17b05'],
  ['src/build.mjs', '257fb8b88c8f410a'],
  ['src/earn.mjs', 'd9ca375f433ecddf'],
  ['vendor/kcc-mesh/contrib.mjs', 'b275501705812dd6'],
  ['src/shrink.mjs', 'aea95562211bc0f6'],
  ['src/breed.mjs', 'd1eaac9e3f49f0c3'],
  ['src/card.mjs', '96e456059c3b9924'],
  ['src/carry.mjs', 'df65e1644dcc47db'],
  ['vendor/fallkard-forge/card.mjs', '736e857b1181cd1f'],
  ['src/book.mjs', 'f30a126b4696c709'],
  ['src/link.mjs', '4dc06c32d01ee51d'],
  ['vendor/pixelwhisperer/kards/back.mjs', 'fd4de3e1b8a2f202'],
  ['vendor/pixelwhisperer/kards/build.mjs', '7276d05514853fa0'],
  ['vendor/kcc-mesh/digi-gate.mjs', 'd6c5de3edaf0a780'],
  ['vendor/dex-frontier/vendor/living-seed/src/card.mjs', '60e2380c6544feb0'],
  ['vendor/seed-laptop/src/parse/zip.mjs', '9e77d5cf3a22d077'],
  ['vendor/seed-laptop/src/parse/xml.mjs', '09b26042f87beae8'],
  ['vendor/light/codec.mjs', '4f018272a05989fe'],
  ['vendor/house/fonts/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2', 'e9201eddf1d41d0b'],
  ['vendor/house/fonts/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', '18be452724bfdc23'],
  ['vendor/house/fonts/fraunces/files/fraunces-latin-full-italic.woff2', '04a14ea380db53a3'],
  ['drop/manifest.json', 'd9b3d94fa83f8cd5'],
  ['data/vocab.json', '3c6260f9d1502f09'],
  ['drop/admission.json', 'f6205cc55755f398'],
  ['drop/log.json', '219aff2880e7d2e4'],
  ['registry/log.json', '37517e5f3dc66819'],
  ['data/prices.lock.json', 'f14038c207961202'],
  ['data/witness/receipt.json', 'f042323f72bdb85c'],
  ['vendor/sovereign-enterprise/data/basis.json', '83e9c2effa2f8159'],
  ['vendor/mint-an-app/catalogue-data.json', '960a5abc576c834e'],
  ['vendor/mint-an-app/mint-data.json', 'ee2fb7b0d40d4668'],
  ['vendor/fall-kit/socket-kards.json', 'b265cdf13d4eb16e'],
  ['src/claims.mjs', '6819187ef731bade'],
  ['decoder/v1/src/card.mjs', '96e456059c3b9924'],
  ['decoder/v1/src/data.mjs', 'e7964fc7d912bc1a'],
  ['decoder/v1/src/dossier.mjs', '3c239143bdfa5e0b'],
  ['decoder/v1/src/drop.mjs', 'ff9f4fd712c388d8'],
  ['decoder/v1/src/mind.mjs', 'da33ec2cedd5b06a'],
  ['decoder/v1/src/registry.mjs', 'c3794bdf297350dc'],
  ['decoder/v1/vendor/dex-frontier/src/compose.mjs', '1e244b5f9f1b442c'],
  ['decoder/v1/vendor/dex-frontier/src/fresh.mjs', '280d702d33bb6917'],
  ['decoder/v1/vendor/dex-frontier/src/fresh2.mjs', '87811bb14b93698d'],
  ['decoder/v1/vendor/dex-frontier/src/select.mjs', 'ac739da0cccd8019'],
  ['decoder/v1/vendor/dex-frontier/src/silos.mjs', '2de9959bacfdd2c9'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/src/baseline.mjs', 'b4f7ddb958edfa19'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/src/card.mjs', '60e2380c6544feb0'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/src/genome.mjs', '45feb26823b80647'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/src/germinate.mjs', '9ea0b23879a211c8'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs', '6ebe4f961ff0a2ce'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs', '636969fdaaac7eab'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs', 'f1904ed31b48794a'],
  ['decoder/v1/vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs', '8ebd4260e8b79fbd'],
  ['decoder/v1/vendor/pixelwhisperer/kards/kardart.mjs', 'cbb00d3a522c82f9'],
  ['data/telco-churn.csv', '16320c9c1ec72448'],
  ['data/online_shoppers_intention.csv', 'd8e130ba51532985'],
];
const LATER = [
  ['data/credit-default.csv', '4edce6da569b2c30'],
  ['data/adult.data', '5b00264637dbfec3'],
  ['data/adult.test', 'a2a9044bc167a35b'],
  ['data/bank-additional-full.csv', '74adfc578bf77a7f'],
];
const CACHE = 'kardlings/' + VERSION, SLOW = 2500;
const bare = (url) => { const u = new URL(url, self.location.href); u.search = ''; u.hash = ''; if (u.pathname.endsWith('/')) u.pathname += 'index.html'; return u.href; };
const LIST = new Set([...CORE, ...LATER].map(([f]) => bare(f)));
const kept = async (url) => (await caches.open(CACHE)).match(url), put = async (url, r) => (await caches.open(CACHE)).put(url, r);
const whole = async () => { const here = new Set((await (await caches.open(CACHE)).keys()).map((r) => r.url)); return CORE.every(([f]) => here.has(bare(f))); };
const ask = (url, cache = 'no-cache') => fetch(url, { cache, credentials: 'same-origin' });
const sum = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
/** one file, kept: out of an older copy where its bytes are the same, or from the network */
async function keep([f, want]) {
  const url = bare(f); if (await kept(url)) return;
  for (const from of [() => caches.match(url), () => ask(url), () => ask(url, 'reload')]) { const r = await from().catch(() => null); if (r && r.ok && (await sum(r.clone())) === want) { await put(url, r); return; } }
  throw new Error(f + ' is not the file this version was made with');
}

self.addEventListener('install', (e) => e.waitUntil((async () => { const left = [...CORE]; await Promise.all(Array.from({ length: 8 }, async () => { while (left.length) await keep(left.shift()); })); })()));
// other apps live at this address too: only this game's own older copies are cleared away
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^(kardlings|digi-card)[-/]/.test(k) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => e.waitUntil((async () => {
  // a page of this very version says when: with an older page open beside it, that one would be handed newer files
  if (e.data === 'take over ' + VERSION && (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.url.startsWith(self.registration.scope)).length < 2) self.skipWaiting();
  // whatever has gone missing, for another app at this address may clear away what this one kept; and the larger records, once the game is up
  if (e.data === 'whole' || e.data === 'later') for (const f of e.data === 'later' ? LATER : CORE) await keep(f).catch(() => {});
})()));

const gone = () => new Response('This part of the game was not kept for offline play', { status: 503, headers: { 'content-type': 'text/plain' } });
/** a page newer than this copy is written down, and so are the workers it starts. The browser may stop this script between two requests, so it is not remembered but kept */
const NEWER = (id) => bare('newer/' + id), note = (id) => put(NEWER(id), new Response(''));
async function page(e, url) {
  const own = await kept(url), asked = ask(url).catch(() => null), fresh = await (own && (await whole()) ? Promise.race([asked, new Promise((go) => { setTimeout(go, SLOW); })]) : asked);
  if (own && (!fresh || !fresh.ok || (await fresh.clone().text()).includes(VERSION))) return own;
  if (own) await note(e.resultingClientId); return fresh || gone();
}
async function part(e, url) {
  const newer = Boolean(await kept(NEWER(e.clientId))); if (newer && e.request.destination === 'worker') await note(e.resultingClientId);
  const own = newer ? null : await kept(url); if (own && LIST.has(url)) return own;
  const r = await ask(url).catch(() => null); if (r && r.ok && !LIST.has(url)) { const copy = r.clone(); e.waitUntil(put(url, copy).catch(() => {})); }
  return r || own || gone();
}
self.addEventListener('fetch', (e) => {
  const url = bare(e.request.url); if (e.request.method !== 'GET' || new URL(url).origin !== self.location.origin) return;
  e.respondWith(e.request.mode === 'navigate' && LIST.has(url) ? page(e, url) : part(e, url));
});
