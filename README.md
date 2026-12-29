# Kardlings

**Play it: https://sjgant80-hub.github.io/kardlings/**

The card game where every card is a real mind. Drag a card to a lane: that is the whole game.

- **Its numbers are measured.** In every other card game a 4/5 is a number someone typed. A Kardling carries a small model
  grown from public records, and its power is that model’s score on cases it never saw
- **Your own spreadsheet plays.** Drop in a CSV or an Excel file and a card grows from it, on your device. Nothing is uploaded
- **Then it works.** Give that card a new sheet and every row comes back ranked, with the reason in your own column names
- **It is yours.** A card is one picture. Open it on another machine, with the network off, and it is the same mind
- **It can be checked.** Send a match as a link: whoever opens it sees it played again, move for move, watches it, and plays the
  very same deal against you. A match, a campaign run and a duel each save as a file that does the same

No account, no server, no install. After one visit it runs offline, and it installs like an app if you want it to.

## The three papers

| | |
|---|---|
| [White paper](docs/kardlings-white-paper.pdf) ([Markdown](docs/kardlings-white-paper.md)) | the method, all 109 sealed predictions, and the 7 that failed |
| [Brochure](docs/kardlings-brochure.pdf) ([Markdown](docs/kardlings-brochure.md)) | what a business gets from it, by role, with the saving worked out |
| [Blueprint](docs/kardlings-blueprint.pdf) ([Markdown](docs/kardlings-blueprint.md)) | how it is built, organ by organ, traced through one real match |

Each is written from the records by `node tools/make-docs.mjs`; CI refuses a number that its record no longer gives.

## How it is built

- **45 rule files** in `src/` decide everything: facts in, numbers out, no screen, no clock. Every one is mutation-gated by
  witness v0.6 on GitHub’s runner on every push, with nothing set aside
- **The board** in `game/` draws what they return, in WebGL2, or on a plain canvas where there is none
- **Every measurement runs in a worker**, so a drag never waits for one
- **No build step, no packages.** The folder is the product: copy it to any HTTPS address and it runs

### The house standard is off for the board, on purpose

Every other page of this house opens on one shared layout. This one does not, on Simon Gant’s word of 28 December 2026:
*“ignore standard, needs to work as easy as Hearthstone.”* So the board is the first screen and the only screen. Its colours
and its three typefaces still dress the panels that open over it. Every other rule of the house applies and is checked by
`tools/page-check.mjs`: both credits word for word, nothing to pay on the page, no hedging, no wall of words, a stranger’s
own data in and their own file out. The standard’s seven measured rules hold as well, in the panels: a number on *Proof* opens
its record, and each line of *What failed* opens on what was sealed and what came of it.

## What was proven

Eighteen experiments (“organs”), each sealed before it was measured and judged by its sealed rules alone: **102 of 109 held.
Six failed predictions and one failed property are kept**, here and in the game under *How it works → What failed*. Organs 6
and 10 to 18 were not fully blind, and each says why in its own record. Git proves the order: `node tools/order.mjs --organ 1`.
Organ 12’s failed property (two cups that never named a champion) was fixed by organ 13, sealed first and measured:
`node tools/superseded.mjs --organ 12`.

| Organ | Result |
|---|---|
| 1 · the card | 1,000/1,000 cards read back exactly; 1,200/1,200 forgeries in 12 classes refused; self-signed fake levels read but are never recorded; median full check 84 ms |
| 2 · germination | 1,000/1,000 minds re-grow offline to exactly their declared GATE; 50/50 searches re-run to the same mind; every card beats a coin on TEST, median GATE→TEST drop 0.002 — **failed:** shop-context's median TEST AUC 0.567 < 0.600 |
| 3 · levels | 69/100 cards levelled in three searches; every level re-runs exactly and deeply; 345/345 forgeries refused; 42/69 rose on TEST — **failed:** the mean TEST gain's lower bound is below zero |
| 4 · fusion (sealed as ‘breeding’) | 66/66 fused cards beat both parents on GATE; across departments 40/40 fused cards beat both parents on TEST — **failed:** within a department, 12/26 |
| 5 · trade | 3,037/3,037 honest gives recorded; 300/300 double sales and 100/100 forged gives refused; 4,037 entries replay identically |
| 6 · the mesh | beats its best single card on TEST in 5/5 businesses; shares sum to a million; ledgers replay (not blind: dry-run before its seal, disclosed) |
| 7 · the drop | decoder #0001 re-runs the genesis; 5/5 posts pass the claim gate, 12/12 overreaching drafts refused; 100/100 card-me claims work |
| 8 · scale | the mesh climbs as each department joins, in 5/5 businesses; a 10,000-entry registry replays identically in 36.8 s |
| 9 · the arena | 1,000/1,000 duels re-run to the same receipt; every batch 64 distinct GATE rows, no TEST row read; 240/240 forgeries refused; ratings replay and their total is conserved; the duel winner had the higher TEST AUC in 78.4% of decided pairs; 26.3% of duels were upsets — **failed:** the median duel took 278 ms, over the 250 predicted (measured while a local language model ran on the same laptop) |
| 10 · the kit and the party (not fully blind: dry-run before the seal; see Proof) | 100/100 kits measure the same twice, what every slot adds exact; 300/300 kit duels re-run; 240/240 forgeries refused; 55/55 party strikes re-run with shares a million; a tool never moved a score; 337/337 app items verify, 1,685/1,685 forged bodies refused · on TEST: 88 of 88 kits that lifted GATE also lifted TEST, the median TEST lift 89% of GATE's; kitted Kardlings won 81.9% of decided duels against their own department's cards alone (48.9% alone); 3 of 5 world bosses fell to a best-card party (telco, adult, credit); 25 of 26 clearing parties held within 0.03 on TEST |
| 11 · the campaign and Kit it for me (not fully blind: dry-run before the seal; see Proof) | 100/100 auto-kits the same twice in either order, every step lifting; 20/20 foreign pools never picked another key’s card; 6 chapters hold every boss once; 1,000/1,000 receipt sets read exactly as their bosses fell; 97/97 kits that lifted GATE by 0.005 or more also lifted TEST; 83.8% beat a seeded random kit of the same size on TEST |
| 12 · watch it back and the tournament (not fully blind: dry-run before the seal; see Proof) | 100/100 duels replay to the very same receipt, case by case; 19,584/19,584 read-backs give the very score the duel used — **failed:** 3 of 5 real brackets named a champion (two stalled on draws: the fix is organ 13), and the higher declared GATE AUC won 58.6% of matches, under the sealed 60% |
| 13 · the tie rule (not blind: written after organ 12) | 1,000/1,000 receipt sets decided only by the rule, the tie settling 201 of 976 matches; 5/5 real brackets named a champion within 3 duels a match; 35/35 real matches decided by a duel; the higher declared GATE AUC won 71.4% |
| 14 · the talker (not fully blind: hardened and dry-run before the seal; see Proof) | 1,500/1,500 GATE rows said in words read back exactly and answered with the mind’s own label, score and fired rules; 1,500/1,500 with a value left out, 1,500/1,500 with one said twice and 1,250/1,250 off-topic questions abstained; every receipt the same twice; 100% read back in other words and another order; 1,800/1,800 bare column names abstained |
| 15 · the guild (not fully blind: the kernel was gated before the seal; see Proof) | 379/379 guilds stood exactly as their keys signed, all 1,895 attacks refused with their reasons, 21/21 past twelve refused; the same in any order; every estate drawn exactly as signed; 274/274 members who signed a drop card wrongly caught by the drop; a guild of twelve read in a median 16 ms |
| 16 · builds and combos, and the shrink (not blind on GATE: smoke- and dry-run before the seal; see Proof) | 80/80 builds measured again to the very same receipt by two keys and worked out again apart from the kernel; 80/80 proven, 80/80 attack sets refused; 20/20 shrinks checked deeply. 61 of 68 combos found on GATE beat their best card on TEST (89.7%; median lift 0.028 on GATE, 0.016 on TEST); 3 of 4 kept students beat their best source on TEST; **failed, kept:** only 2 of 20 taught students matched the same search on the true answers on TEST |
| 17 · the hero (not fully blind: the kernel was gated and played before the seal; see Proof) | 120/120 heroes crowned and checked exactly; 1,800/1,800 tampered passes refused; the opening the same bytes every time and a page that only grows; the limit wall exact over 6,000 routed questions; 360/360 questions its rules answer kept on the rules, 600/600 off-business questions sent to the key; a repeated opening read 97% faster (controls: nothing saved) |
| 18 · the gear (not fully blind: the kernel was gated and the screen played on the very record before the seal; see Proof) | 100/100 builds of fall-kit’s socket record of 25 October made cards, 100/100 live pages answered 200, 100 faces painted in all 5 themes; gear exactly as the runs read, 100/100 proofs right; 600/600 tampered rows caught; 75 of 100 cards are gear, every one of 11 kinds of tool has gear; 47 of 48 of mint-an-app’s tested apps of 10 October still gear; 63/63 cards that fit every stud are gear |

## Run it

```
node tools/serve.mjs                  # the game on your own machine
node tools/play-check.mjs             # the whole game played by a hand in Chrome: every mode, file, screen size, and offline
node --test test/*.test.mjs           # every rule file, fuzzed
node witness-all.mjs                  # the mutation gate over every rule file
node tools/page-check.mjs             # the pages: words, credits, wiring, numbers against their records
node tools/make-docs.mjs --check      # the papers say what the records say
node tools/vendor-check.mjs           # reused code is byte for byte its source
node tools/drop-check.mjs             # all 1,000 cards of the drop grow again to their printed numbers
node tools/contract.mjs --check       # the shared build records, made again byte for byte
node tools/order.mjs --organ 1        # an organ was sealed before it was measured (1 to 18)
node tools/judge-1.mjs --check        # and its verdict is what the sealed rules give
node tools/fps.mjs                    # frames a second on this machine: six board sizes with its graphics card, four with none
```

## Give a card from the drop

The drop’s key-holder hands a card to a claimant’s key (they find it in the game under *Cards → My key*):

```
node tools/card-me.mjs --key <maker key file> --to <their 64-hex key>
node tools/posts.mjs                  # the drop’s posts, claim-gated, ready to paste: docs/posts.md
node tools/overnight.mjs wallet.json  # level an owner’s cards nightly on their own machine
```

`card-me` signs the give, adds it to `registry/log.json` (commit it: CI replays it, and so does every visitor’s game),
writes the claimant’s card to `out/`, and prints a claim-gated reply. The tools post nothing and send nothing: a person does.

## What is where

| | |
|---|---|
| `index.html` · `talk.html` | the game · the one page that may reach an AI provider, with your own key, when you ask it to |
| `game/` | what draws it and what you press |
| `src/` | the 45 rule files; the [blueprint](docs/kardlings-blueprint.md) says what each one decides |
| `test/` · `.witness/` | their tests · the mutation gate, pinned byte for byte |
| `tools/` | the checks, the papers, the experiments |
| `drop/` · `decoder/v1/` | the thousand cards and every search behind them · the exact files that read a card, frozen at the drop |
| `data/` | the six public datasets, their hashes and licences (`data/SOURCES.json`), and the eighteen organs’ records |
| `data/witness/receipt.json` | the mutation gate’s last receipt, as GitHub’s runner wrote it |
| `data/game/` | what was measured of the game itself: a whole play-through, frames a second, the balance of 3,000 matches and 1,080 campaign runs |
| `vendor/` | code of the same house, each part from one commit (`vendor/SOURCES.json`); `vendor/light/` is LIGHT, which makes a match small enough to be a link |

## Credits

- Powered by the Konomi architecture, created by Thomas Frumkin.
- DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.
- The papers of his that this stands on, and what each gave it: [NOTICE](NOTICE)
- Made by [AI-Native Solutions](https://www.ai-nativesolutions.com). MIT licence. Datasets and their licences: `data/SOURCES.json`
