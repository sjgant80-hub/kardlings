# Kardlings — the hand-over

The game: https://sjgant80-hub.github.io/kardlings/ · repository sjgant80-hub/kardlings (renamed from digi-card on
2026-10-22). Upgraded in place on 2026-12-28 from a document with a game inside it to a full-screen game: the 29 rule files
that were here are unchanged but for the hero’s wording, 15 joined them, and the page is new. Everything here can be
checked from the repository itself.

## The gate — run before every push, all of it

| step | command | what it proves |
|---|---|---|
| tests | `node --test test/*.test.mjs` | every rule file, fuzzed; the words gate and the vocabulary run inside it |
| the game played | `node tools/play-check.mjs` | one Chrome, real presses, drags and touches: 20 acts, every way to play, every file saved and opened again on a second machine, nine screen sizes, a phone turned on its side in mid-match, the network off. `--url https://sjgant80-hub.github.io/kardlings/` plays the live page instead |
| the pages | `node tools/page-check.mjs` | words, credits, wiring, links, outside addresses, and every number against its record |
| the papers | `node tools/make-docs.mjs --check` | the Markdown is what the records say, each PDF was printed from it |
| offline | `node tools/shell-list.mjs --check` | the list of files the game keeps is the list it loads |
| vendoring | `node tools/vendor-check.mjs` · `node --test vendor/light/pin.test.mjs` | every reused file is byte for byte its source at its pinned commit |
| the drop | `node tools/drop-check.mjs` | the 1,000-card drop replays from nothing to its head through decoder #0001 |
| words | `node tools/copy-gate.mjs` | no word the game never says, on any surface |
| organs | `for k in 1..18: node tools/order.mjs --organ $k && (node tools/judge-$k.mjs --check \|\| node tools/superseded.mjs --organ $k)` | each organ sealed before measured, judged by its sealed rules only |
| mutation | `node witness-all.mjs` (or `node witness-all.mjs src/x.mjs`) | every rule file’s tests kill every mutant (PAIRS in witness-all.mjs) |

CI (`.github/workflows/gate.yml`) runs exactly these, in three jobs: `proof`, `played` and `witness`. A green run on GitHub’s runner is the
proof; Pages deploys `main`.

Traps:
- **The witness rewrites the file it gates, in place** (it leaves `src/x.mjs.witnessbak` while it runs). Never run tests,
  seal, measure or `git add` that file while a witness of it runs. Node processes that already loaded a module are safe.
- **The gate’s receipt comes from CI.** `tools/page-check.mjs` wants `data/witness/receipt.json` to judge every rule file.
  After adding one: push a branch, take that run’s `witness-receipt` artifact, commit it as it came, print the papers
  (`node tools/make-docs.mjs`) and build `house.html` (`node tools/build-house.mjs`) again, for they quote it, then move `main`.
- **After any change to a file the page loads** run `node tools/shell-list.mjs`: it renews the offline list in `sw.js`, the
  preloads in the two pages, and the SHA-256 each file is named by. Without it the browser refuses the changed file and the
  page does not start. The checks say so before they begin; `node tools/serve.mjs` hands the pages out renewed.
- **A page and its files are of one version.** `sw.js` hands out its own copy whole, or the network’s, never some of each; a
  release’s copy takes over at the word of a page of that release. A copy with a file missing hands out no page while the
  network can: a late page on a slow line, over a copy another app had half cleared, once ended at “Open again”.
  `game/door.js` opens the page again when the browser had an old file left over. `node tools/play-check.mjs --only release`
  plays through all of it.
- **All of the account’s Pages share one address**, so one browser store. A `sw.js` that clears every cache but its own wipes
  the offline copies of the other apps there. This one did until 29 December 2026; it clears only its own older ones now.
- **The play check serves the working tree.** Do not edit the game while it runs.
- **No carriage returns.** `.gitattributes` pins LF. `tools/order.mjs` `pin()` refuses a pinned file holding a CR. Text
  written by Windows Python in text mode gains CRLF: check `git ls-files --eol | grep w/crlf` before sealing.
- **A sealed judge carries what it was sealed with.** After the rename, `tools/judge-7.mjs` read the live `PAGE` from
  `src/claims.mjs` and drifted (CI red on 1624a9a); it now carries the page organ 7 was sealed with. After touching ANY
  file an organ pins (BASE in `tools/organ.mjs`: dossier, card, registry, data, mind, breed, mesh, claims, drop, cost,
  organ, order, data/SOURCES.json, vendor/SOURCES.json, drop/manifest.json, drop/log.json), run every organ’s judge.
- **A link is for ever.** `src/link.mjs` presses a match with LIGHT and a fixed text of its own, `SPOKEN`. Change one letter of
  it, or the codec under `vendor/light/`, and every link already sent stops opening. A new text needs a new mark (`K2`), with
  `K1` still read. Two tests hold both to their hash.
- **A rule never throws.** `calm()` in `src/lane.mjs` wraps each one and says what it answers to junk; `test/junk.test.mjs` puts
  junk in every seat of every function of every new rule file, and finds a new file by itself. A guard that `calm` made
  needless leaves a mutant alive: take the guard out.
- **A mind can hold one rule twice** (159 of the drop’s 1,000 do). `gathered()` in `src/lane.mjs` tells it as one line; `linesOf()` in
  `game/words.js` puts it in words. List rules through it, and count hearts from the rules themselves. How a rule is said is
  there too (`ruleOf`), and `test/words.test.mjs` says every cut of every column: a new column or a new wording starts there. The
  sealed talker (`src/talker.mjs`) keeps its own words. The credit records’ repayment codes 0 and −2 have no meaning in their
  source, so a cut below nought is told as a code.
- **A card’s face is set in ordinary memory** (`willReadFrequently` in `game/art.js`). On a canvas of the graphics card the first
  few faces held the picture still for a fifth of a second. Both boards copy a face once (`faceOf`) and never draw from it.
- **Never read the board’s own canvas back.** After two reads Chrome takes a 2D canvas off the graphics card for good. A check that
  must wait for a picture copies one pixel out first (`tools/fps.mjs`).
- **Chrome only.** `tools/chrome.mjs` starts Google Chrome with a throwaway profile, headless, and closes it.

## The game — how the page is put together

- **Rules decide, the page shows.** `src/` holds the 45 rule files: facts in, numbers out. `game/` holds no rule.
- **Three kinds of worker.** `game/play.js` holds the table and its judge; `game/work.js` does the slow work (two to four of
  them, and one of its own for a raid search); a painter makes faces. `game/engine.js` owns them, the key and what is kept.
- **The first turn comes first.** A worker starts with its first job, and until a match is on the table one hand does all there is
  to do (`allHands`): each loads the rules for itself, and six at once kept the first deal waiting for seconds on a busy machine.
  Your match is made ready before the one that plays itself behind the title, and the 1,000 cards are checked after that.
- **A boss has one number.** The campaign’s boss is the strongest card you do not hold (`bossOf` in `src/run.mjs`): what must be
  beaten is the number on its face, and nothing offers that card before it falls. A world boss is a whole business. Its bar was
  set by the searches that opened it (`worldBossesOf` in `src/raid.mjs`), and it wears PixelWhisperer’s crest, never a card.
- **A card has one number too: the one on its face** (`numberOf` in `src/table.mjs`). A fused card is born by a stricter, sealed
  join (`mindOf` in `src/mind.mjs`), which can land a tenth or two away. That one decides births and is never shown.
- **Five of your cards come to a match: your strongest, two of a cost at most** (`ownOf` in `src/deck.mjs`; pinned ones always). It was
  once the five strongest, which all cost 6: each card won made the next run harder, and the odds never showed it, because the player
  they measured began every run with nothing. `tools/balance.mjs` now also plays eight runs in a row with every card kept.
  The cards page puts a dot on each of them: `coming()` in `game/engine.js` asks `bring()`, the same call a match is dealt by.
- **A press is answered once.** `once()` in `game/dom.js` wraps every `onclick`: return the promise of what a press starts, and the
  button waits for it. `oneAtATime()` stops a second press in the same place from landing on what has just been drawn.
- **Two ways to close a panel.** `P.leave` is the player’s: with no match on the table it brings the title back. `P.close` is the
  game’s own, for a match about to start.
- **Back on a phone is a request to close** (`P.guard` in `game/panels.js`, the browser’s `CloseWatcher`): it closes the panel that is
  open, or opens the menu over a match. One for every press: a second Back with nothing pressed between them leaves the page,
  so nobody is held here. Esc is a key, and `game/main.js` answers it.
- **Three shapes of screen** (`layout()` in `game/scene.js`): wide; `tall`, a phone upright; `low`, a phone on its side, less than
  480 points high, whose lanes grow into the width it has to spare. `u` is the unit of the hand, `v` of the lanes and what lies
  in them. `body.tall` and `body.low` dress the page to match.
- **A finger on the hand** looks through the cards as it slides, each found by where it rests (`under`), and takes one when it
  pulls up or leaves the hand. On its side a phone has its lanes beside the hand, so there a shallow pull is a pull too.
- **A card held large is on the screen whole.** `aim()` in `game/scene.js` stands it on the foot of the screen, inside both edges, by
  the camera’s own sums. Upright it lies over the energy, or over End turn: `aside()` in `game/main.js` takes what is covered off
  the board while the card is read.
- **Ahead of the hand.** The next match is laid out before PLAY is pressed, and what each lane would hold is worked out when
  a card is lifted, so a drag never waits.
- **One picture, two painters.** `game/scene.js` makes a display list each frame; `game/gl.js` (WebGL2) or `game/c2d.js`
  (plain canvas) draws it. `src/ladder.mjs` lowers the sharpness only while that makes frames arrive sooner.
- **The card is asked, not guessed at.** `glass.spent` is what a picture takes the card itself, by its own stopwatch
  (`EXT_disjoint_timer_query_webgl2`). Once, a second and a half in: a slow card gets a softer board at once, one that crawls gives
  way to the plain canvas. Then before each step down: pictures come late when the machine is busy with other work too, and a
  softer board does not help that. A card that is the cause is at work for half the time between two pictures or more. Phones, and
  browsers that lend no stopwatch, go by the clock on the wall (`toll()` in `game/main.js`): it counts a busy processor as well.
- **No graphics card.** Chrome on Windows offers a pretend one there, worked by the processor, at 8 to 20 pictures a second.
  `game/gl.js` refuses it (`failIfMajorPerformanceCaveat`); `?gl` takes it all the same, which the shader check needs. The plain
  canvas paints only what has changed: what goes by one `id` in the list (a card with its shadow and light, a lane) is kept as it
  was drawn, the floor and its dust are one sheet, every sheet is in ordinary memory, and a picture like the one already there is
  not drawn. `fresh()` forgets it all. The camera and the dust hang still (`scene.still`).
- **Dot for dot.** The board takes its size from its box on the screen, never from `innerWidth`: at 125% a window is rarely a
  whole number of points. A browser without a graphics card stretches a board that is one dot out, or drawn less finely, and
  that costs it nearly three times what leaving it alone does. So there the sharpness is never lowered (`even` in `game/main.js`).
- **A graphics card can be taken away**: a driver starts again, a machine sleeps. `again()` in `game/main.js` asks for it twice more
  on a new canvas, then plays on with the plain one.
- **Panels** are views in `game/panels.js`, `cards.js`, `sheet.js`, `modes.js`, `hero.js`, `codex.js`: a function that gives
  back elements. A new one needs a name, a button that opens it, a line in the play check’s `panels` act, and to fit without
  scrolling at every size in its `SIZES`: two laptops, a tablet, three phones upright, three on their side.
- **For checks and curiosity:** `window.kardlings`; `?canvas` (the plain canvas, drawn with whatever
  the machine has; for a machine without a graphics card start Chrome with `--disable-gpu`), `?calm` (no motion), `?nosw` (keep nothing).
- **Old links still land:** `P.link` in `game/panels.js` sends each section name of the old page to its panel now.
- **The house look is off the board**, on Simon Gant’s word (README). Its colours and faces dress the panels, and its seven
  measured rules still hold there: `tools/page-check.mjs` asks them (`.stat` with an `a.src`, `details.honest`, `.srow`).

## The page this replaced

Its client (`app.js`, `worker.js`, `ui/`) and its two checks left on 2026-12-28; the commit before holds them all. Every
rule file it used is still here. Where its rooms went:

| then | now |
|---|---|
| Fusion lab, Train it, Kit it for me, Shrink the build, Re-skin | a card’s own page: Level up, Kit it, Shrink kit, Fuse, New skin |
| Work overnight | Cards → Level all up: it searches whenever you are not in a match |
| Raids: copy my strikes, add a friend’s | the guild’s link carries each member’s best strikes, and every browser checks them on the records |
| Arena: fight a friend’s challenge code | Challenge, at the end of any match: a link. Your friend sees your match checked, then plays the same deal. Or drop a friend’s card on the board and press Fight it |
| The mesh, and its credits | a party at a world boss joins your cards by the same rule and credits each one’s share |
| Gear, hero, interview, own AI key | Hero, and `talk.html` for anything that leaves the machine |
| Base, estate, proof explorer | Your record |
| Eval runs | Ask it: ten things to learn, checked by the same rules |
| Builds: signed re-runs, build codes, the job board | gone from the screen. A saved match, run or duel does that job: anyone plays it again. `src/build.mjs` still measures every combo |

## What a player can carry away

| file | kind | what it holds |
|---|---|---|
| a card | PNG | the card’s whole signed life in its top sixteen rows; its face is painted again from it and compared |
| a card grown on your own sheet | PNG | and a signed note of its rules and how to read a sheet (`src/carry.mjs`); its rows only if you chose to send them |
| a match | `kardlings.match.v1` | setup, moves, end, signature: under 1.5 KB |
| a match, or a guild, as a link | `#match=K1…K` · `#guild=K1…K` | the same signed thing, pressed by LIGHT (`src/link.mjs`): about 330 letters for a match. It stands after the `#`, which a browser never sends to a server |
| a campaign run | `kardlings.run.v1` | every step, match and strike |
| a duel | `kardlings.duel.v1` | both cards and both signatures |
| a key file | `digi-card.wallet` | the player, whole (`src/wallet.mjs`): your key and those you had before it, your cards with the notes they carry, the ones you gave away, kits, apps, hero, progress. Your sheets’ rows only if you chose to send them. What your hero remembers of you never |

## The organs — sealed before measured, failures kept

Pattern (tools/organ.mjs): `node tools/seal-k.mjs` writes `data/organ-<k>/prereg.json` (the claims + every pinned file's
hash) → commit it → `node tools/measure-k.mjs` writes `record.json` (the only reader of TEST) → `node tools/judge-k.mjs
--write` → commit record + verdict → `node tools/order.mjs --organ k` proves the seal came first, the pins unchanged.
Dry runs before a seal use `SMALL=1` (and `DRY=1`: every TEST read replaced by 0) ON OTHER SEEDS, into
`dry-record.json`, reading properties only — and the seal's disclosure says so. A failed prediction is kept; a failed
property turns the organ RED, and a red organ passes CI only as SUPERSEDED (`tools/superseded.mjs`: its verdict exactly as
sealed, its failures exactly named, and a later organ, sealed first, holding every property — see organ 12 → 13).
Seal and record are pushed together (CI must never see a prereg without its verdict: the papers read it).

| k | organ (as sealed) | sealed in | record in | held | failed, kept | blind? |
|---|---|---|---|---|---|---|
| 1 | the card | 68c9987 | f27ab1d | 6/6 | none | blind · record carries timings |
| 2 | germination | 68c9987 | 0f232a3 | 6/7 | Q3 | blind |
| 3 | stage by receipt | 68c9987 | 6522475 | 5/6 | Q2 | blind |
| 4 | breeding | 68c9987 | c9ba7cd | 5/6 | Q1 | blind |
| 5 | trade and ownership | 68c9987 | 02bc6ef | 6/6 | none | blind · record carries timings |
| 6 | the mesh | 68c9987 | 1199d38 | 5/5 | none | not fully blind (its disclosure says how) |
| 7 | the drop | 68c9987 | 5fd42db | 3/3 | none | blind |
| 8 | scale | 68c9987 | 3ebcff7 | 5/5 | none | blind · record carries timings |
| 9 | the arena | 29c3633 | 4b7cfbf | 6/7 | Q3 | blind · record carries timings |
| 10 | the kit and the party | e5c690b | 9b8ed46 | 10/10 | none | not fully blind (its disclosure says how) · record carries timings |
| 11 | the campaign and kit it for me | 9eb9bb5 | 166c958 | 6/6 | none | not fully blind (its disclosure says how) · record carries timings |
| 12 | the arena watched and the tournament | 9eb9bb5 | bdb74be | 3/5 | P3 (property: RED, superseded by 13), Q2 | not fully blind (its disclosure says how) |
| 13 | the tie rule | ecb8d63 | d24c7c0 | 4/4 | none | not fully blind (its disclosure says how) |
| 14 | the talker | b185ff6 | 7710b6c | 5/5 | none | not fully blind (its disclosure says how) |
| 15 | the guild | a65f318 | f27eeea | 5/5 | none | not fully blind (its disclosure says how) · record carries timings |
| 16 | builds and combos, and the first training build (the shrink) | 6d3788a | 17940f3 | 8/9 | Q4 (the taught student matched the plain search on TEST in only 2 of 20) | not fully blind (GATE seen before the seal: its disclosure says how) · record carries timings |
| 17 | the hero: the signed pass, the router (rules, memory, key within its limit), the fixed opening and recycling | a77e1cb | 401494a | 7/7 | none | not fully blind (its disclosure says how) · record carries timings |
| 18 | the gear: the estate’s 100 builds as Hands cards made from the socket record; gear only when the kard checks and its own tests passed on GitHub | e01bda4 | 3e79e04 | 7/7 | none | not fully blind (its disclosure says how) |

To re-verify any organ (fast, no measurement): `node tools/order.mjs --organ k` (the seal came first, every pinned file
unchanged between seal and record) then `node tools/judge-k.mjs --check` (the committed verdict is exactly what the sealed
rules give over the committed record); organ 12 passes as `node tools/superseded.mjs --organ 12`.

To regenerate a record: `node tools/measure-k.mjs` writes over `data/organ-<k>/record.json` — then `git diff` it against the
committed one and `git checkout` it back. Every measurement is seeded (samplers from fixed seeds, demo keys from public
phrases), so a record without timing fields should come back byte for byte; the records of organs 1, 5, 8, 9, 10, 11, 15
and 16 carry timings (ms) that differ run to run. I have not regenerated every committed record since it was committed: do
one and diff it before relying on this. Organs 2 and 3 run their searches in worker threads (`tools/lib.mjs searchAll`);
organ 16 can run side by side: `ONLY=<business> node tools/measure-16.mjs` for each of adult, bank, credit, shop, telco,
then `MERGE=1 node tools/measure-16.mjs` (the parts are exactly what one run measures — checked on its dry run). Never
regenerate into the committed record and commit it: a record is measured once, after its seal.

## Vendoring

`vendor/SOURCES.json` lists every vendored source: repository, pinned commit, local checkout, and each file with its
`from` path and sha256. `node tools/revendor.mjs <owner/repo> <full 40-hex commit>` re-vendors one source byte for byte
from its local checkout; then `node tools/vendor-check.mjs`. **Never re-vendor while an organ’s record is still to be
committed**: SOURCES.json is in every organ’s BASE pins, so it would break that organ’s order proof. What each source is for
is in [NOTICE](../NOTICE).

## The drop, keys and the record

- `drop/manifest.json` + `drop/log.json`: the 1,000 genesis cards, sealed by the public maker key (phrase
  `digi-card/genesis/demo-maker`), replayed by `tools/drop-check.mjs` and by the game’s Proof panel. `drop/admission.json`:
  every department’s genesis searches: which were admitted (the drop’s cards), which were not (the raid bosses; a whole
  business is a world boss).
- `registry/log.json`: the public registry continuing the genesis chain (the first recorded give wins).
- Keys in the organs come from public phrases (`tools/lib.mjs owner()`), so every signature re-runs.
- **A player’s key** is made by the browser’s WebCrypto, kept in IndexedDB, and leaves it only in a key file. Saving one
  signs nothing and changes nothing, on any day. (Until 28 December 2026 the key lived in the tab alone, and a closed tab
  lost every card. That day it was kept locked, so a save on a later day had to make a new key: kits and apps went, and a
  card whose life was full went with them. A key stored locked that day is renewed once, the first time its file is saved.)
- **One player is one record**, and nothing in it is lost (`game/engine.js`, ruled by `src/wallet.mjs`): `key`, `keys` (those
  before it, so a gift signed to one still arrives), `game`, `tail` (the latest life of each card), `owns`, `notes`, `hero`,
  `hero-memory`. Others who have played in the browser are kept whole under `was`: go on as them, or bring their cards over.
- **One tab writes**, the one being looked at: its id is `tab` in the store, asked again inside every write. A tab that is
  come back to reads the player first, and what it had found meanwhile is signed then.
- **A card’s life has room for 40 entries.** New skins stop ten short of that, and the last is kept for a gift.
- **A card of your own sheet, away from its sheet**, shows the number its holder signed, scores sheets, and wakes when that sheet
  is dropped again: the same rows asked the same question have the same seal.
- Progress lives in IndexedDB `digi-card`, version 1, store `kv`. **Keep that name and version**: it holds every player’s cards.
- The old Pages address /digi-card/ answers 404 (GitHub redirects repository URLs after a rename, not Pages). Do not make
  a repository named digi-card: it would end the rename redirect other repositories’ CI checkouts ride on.
- Words: `src/copy.mjs` is the words gate. KCC words, money words and “alive/living” never appear on a public surface.

## The hero (organ 17)

`src/hero.mjs` (the pass a crowning signs, as fall-os’s kard; the fixed opening; the router: rules, then memory, then key
inside the limit; the page that only grows; every provider’s usage read one way), `game/hero.js` (crowning, missions, apps,
the record) and `game/talk.js` with `talk.html` (talking to it). Traps:
- **The AI key is never stored**: not in IndexedDB, not in localStorage, not in the key file. The provider and model names
  are kept in localStorage (not secret).
- **Only talk.html may reach a provider**, and its CSP allows exactly four addresses; `tools/page-check.mjs` refuses any
  other there, and any at all in the game. To forbid them too on your own server, send `Content-Security-Policy: connect-src
  'self'` as a header.
- **A key page only grows**: Anthropic’s assistant turns are kept as returned (thinking blocks included) and appended,
  never edited, so earlier thinking stays valid and the cache stays warm; a page starts fresh after 20 questions or when
  the opening changes. A declined answer adds nothing to the page.
- **The play check stands every provider in**: it answers for all four inside the page, so no key and no question leaves the
  machine, and reads every request back (fixed opening, cache marker, fallback header, key in the header and never in the body).
- The memory keeps only facts (fall-os’s buckets), never the export it read; the twelve heaviest go to a provider only
  when the pass allows ‘remember’.

## The gear (organ 18)

`src/gear.mjs` makes a card from each row of fall-kit’s socket record; it is gear exactly when the row’s kard checks with the
socket’s own checker and `verdictOf` its runs is green, worked out again here. Shown under *Hero → Apps* (`game/hero.js`). Traps:
- **The record is a snapshot.** To refresh: in fall-kit, `node socket-snapshot.mjs` (needs `gh`), commit, push; then here
  `node tools/revendor.mjs sjgant80-hub/fall-kit <sha>` and `node tools/vendor-check.mjs`. Organ 18 pins the record it
  measured, so a refresh after its record is committed changes nothing it claims.
- **Gear is never taken from the record’s own `verdict`**: the rule file works it out again from the runs.
- **Brand names stay off the game’s pages**: the rule file drops anything in brackets.

## Builds and combos (organ 16)

`src/build.mjs` (jobs, recipes, measure, combo/anti/plain at ±0.005, signed re-runs, proof by two distinct keys) and
`src/shrink.mjs` (a team teaches one small card on FIT; kept by +0.002 over its best source on GATE). In the game a combo is
what two cards of yours score together on every held-out case, measured while you drag; its sigil is PixelWhisperer’s.

## Questions a later organ could ask

Each would be sealed before it runs. None is owed by the game.
- **Soft teaching for the shrink** (organ 16 Q4 failed: hard yes/no from the teacher misleads the search, median −0.010 on
  GATE against the same search on the true answers): the teacher’s scores as weights, or its answers only where it is sure,
  against the plain search as the control.
- **Anti-combos.** None arose in 80 builds of the drop’s single-department cards. They need overlapping knowledge: a
  population of fused cards would measure them.
- **Does the match reward skill?** The balance of 3,000 matches and 1,080 campaign runs (`data/game/balance.json`) says
  the hint’s play beats every level; the record of people playing would say how fast they learn it.

## Simon’s doors

The FallWorld banner (and its money side’s removal) on his go; the Facebook page token needs pages_manage_posts and
pages_read_engagement before the rail can post; Stripe is his account and his keys.
