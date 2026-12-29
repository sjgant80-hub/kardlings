# Kardlings: Blueprint

*How it is built, organ by organ, and how to run every claim again. For whoever hosts it, checks it or changes it.*

**Live: [sjgant80-hub.github.io/kardlings/](https://sjgant80-hub.github.io/kardlings/)** · 28 December 2026

- **45** rule files decide everything. Facts in, numbers out
- **1,900 of 1,900** planted faults caught by their tests
- **0** servers, accounts, build steps and outside scripts
- **145** files is all a browser ever loads: 39 MB, the hospital’s records included

## The shape of it

*From a row in a sheet to a file that plays again. In green: the rule file that decides that step.*

1. **Records**: your sheet, or the six public ones (data · sheet · book)
2. **A search**: 968 minds tried, from a seed (mind)
3. **A mind**: up to six plain rules, judged on unseen rows (mind)
4. **A card**: sealed, signed, one picture (dossier · card)
5. **A deck**: twelve cards; cost is its place in the drop (deck)
6. **A lane**: 96 unseen cases, both sides on the same (lane)
7. **A match**: six turns, the rival thinks first (match · table · foe)
8. **A file, or a link**: signed; it plays again to the last digit (matchproof · link)

- **Seeds, not dice.** The same seed on the same bytes gives the same mind, the same deal, the same match
- **Bytes, not trust.** A record opens only if its SHA-256 is the published one

- **One join.** Cards add up by the same file in a lane, a kit, a party and a mesh
- **Refusals in words.** A step that cannot be done says why

## Six rules it is built by

### Rules decide, the page shows

- **45 rule files** in `src/`: facts in, numbers out. No screen, no clock, no network, no dice but a named seed
- The page plays back what they return. It never works out a number itself

### A drag never waits

- Every measurement runs in a worker
- Lift a card, and what each lane would hold is already worked out

### Nothing leaves

- The page may talk to one address: its own
- One separate page, `talk.html`, may also call the AI provider you pick, with your own key

### Old things still open

- Cards, key files and links from the page this game replaced

### A number has one home

- One file joins the cards of a lane, a kit, a party and a mesh
- A card’s power, its cost, its hearts and its hits all come from its rules and the records

### Refuse in words

- A damaged file, card, link or receipt is answered with a reason, never a crash
- Nothing that arrives in a file is run as code, or set as anything but text

## Where each part runs

*144 files are kept on a first visit, five of the six sets of records among them. The hospital’s come when a raid asks.*

1. **One web address** serves files, and nothing else. No server code runs
2. **The page** draws, hears presses and decides nothing
3. **The match worker** holds the table and its judge
4. **Two to four hands** grow, fuse and strike, as many as the machine has room for
5. **The painter** makes faces and letters
6. **This browser** keeps your key, cards, sheets and progress (IndexedDB), and the game’s files, so it runs with the network off

- **The page never measures.** So a drag is answered while a mind is still growing
- **A worker that fails** says so, and the board stays up

- **No answer, no guess.** What a worker has not returned is not shown
- **Closed tab, kept work.** Cards, runs and sheets are there when it opens again

## One match, organ by organ

*The deal “paper/1”, played again by the rule files each time this paper is printed: phone company, against a Regular.*

|  | What happened | Decided by | The number |
| --- | --- | --- | ---: |
| The deal | Three lanes of 96 customers from the 1,232 judged ones. Twelve cards a side | `table` · `deck` · `lane` | 32 left, 64 stayed |
| Turn 1 | Junbert, customer, into the right lane | `match` · `lane` | 50.0 → 67.2 |
| The rival | Settled before you moved, from its own seat: Elwyn, middle lane | `foe` | 50.0 → 58.5 |
| Turn 3 | Zanna meets Ivovi. Eight pairs of customers each; Ivovi alone was right on 4. Zanna falls | `lane` · `match` | 4 rules broken |
| Turn 5 | A combo: Rosla, account, joins Junbert, customer | `lane` | 67.2 → 83.7 |
| Turn 6 | A combo: Fendric, account, joins Yarla, services | `lane` | 69.3 → 81.5 |
| The end | 2 lanes to 1 | `match` | +12.2 over the three |
| The debrief | Zanna fell furthest short of its own number: 66.7 printed, 50.0 at the end | `debrief` | lost in trades |
| The file, and the link | The deal, the moves, the end and a signature | `matchproof` · `link` | 848 bytes, or 332 letters |

## Inside one lane

*The middle lane of that match, at its end. 96 customers, in the order each side’s cards put them.*

1. **You, 81.5**: how often your cards put someone who left above someone who stayed
2. **Your rival, 73.8**: the same 96 customers

- **Gold: the 32 who left.** Rings: the 64 who stayed. The further right the gold stands, the better the ranking
- **The number** counts pairs. 32 who left × 64 who stayed is 2,048. Your cards put 1,669 the right way round, a tie counting half: 81.5 in 100. Your rival’s, 1,512: 73.8
- **A team** is joined on 600 other customers, never on these
- **Dots in a pile** are customers the rules cannot tell apart

## The 45 rule files

*Broken on purpose, one comparison at a time, on GitHub’s own machine. Every fault was caught: [run 52471698718](https://github.com/sjgant80-hub/kardlings/actions/runs/52471698718).*

| File | What it decides | Faults planted | Caught |
| --- | --- | ---: | ---: |
| **The match** | | | |
| `data` | The records: checked to the byte, cut into FIT, GATE and TEST | 30 | 30 |
| `mind` | A card’s rules: grown, measured, asked about one case | 45 | 45 |
| `lane` | What a team of cards scores on 96 cases, and who wins a trade | 21 | 21 |
| `deck` | What a card costs, and the twelve each side brings | 18 | 18 |
| `match` | The turn machine: two sides, three lanes, six turns | 33 | 33 |
| `table` | A match laid out from a short setup, one move at a time | 19 | 19 |
| `foe` | The rival: three levels, seeing only its own hand | 7 | 7 |
| `debrief` | Which card fell short of its own number, and why | 8 | 8 |
| `matchproof` | A match as a signed file that plays again | 18 | 18 |
| `link` | The same file as a code short enough to be a link | 2 | 2 |
| **Your own sheet** | | | |
| `book` | The table inside an Excel file, as text | 17 | 17 |
| `sheet` | Any sheet read as measurements; which question, which columns, every new row scored | 48 | 48 |
| `carry` | The signed note a saved card carries, so it can score without your rows | 41 | 41 |
| **Cards** | | | |
| `card` | The picture that holds a whole card, and the refusal of one changed pixel | 41 | 41 |
| `dossier` | A card’s life: a chain of signed events | 77 | 77 |
| `drop` | The thousand cards of the drop, made the same way every time | 20 | 20 |
| `registry` | Who holds a card, so none is handed over twice | 32 | 32 |
| `wallet` | A player as one file, and two devices or tabs made one again | 47 | 47 |
| `breed` | Fusion: a child must beat both parents | 44 | 44 |
| `kit` | The cards and tools a card wears | 113 | 113 |
| `build` | Combos: what cards score together | 94 | 94 |
| `mesh` | Cards answering as one, and what each adds | 53 | 53 |
| `shrink` | A team pressed into one small card | 52 | 52 |
| **Ways to play** | | | |
| `run` | A campaign run: seven stops, the last a boss | 26 | 26 |
| `runproof` | A whole run as one signed file | 26 | 26 |
| `campaign` | The chapters, and a kit chosen by measurement | 25 | 25 |
| `season` | The monthly ladder, its fifteen rivals, the daily deal | 15 | 15 |
| `arena` | A duel on 64 cases that neither side picks | 61 | 61 |
| `replay` | A duel watched case by case | 19 | 19 |
| `tournament` | A bracket where every match is a duel | 64 | 64 |
| `raid` | Bosses nobody has beaten, struck one search at a time | 73 | 73 |
| `guild` | Keys standing together, by signature | 47 | 47 |
| `earn` | The record of everything you made | 55 | 55 |
| **Your hero** | | | |
| `hero` | One card crowned, and what you allow it | 100 | 100 |
| `talker` | A question in words, answered from its rules or not at all | 166 | 166 |
| `learn` | Ten missions in asking well | 44 | 44 |
| `gear` | A hundred tools, each a card only if its tests passed | 57 | 57 |
| `item` | Apps as cards, held and handed on | 55 | 55 |
| `sandbox` | A tool runs in a box with only what it was allowed | 23 | 23 |
| **The page and the business** | | | |
| `cost` | The same work by hand, rented, or on your own card | 17 | 17 |
| `teamcase` | The saving against what a team pays now | 25 | 25 |
| `claims` | What may be said about a card, and nothing more | 14 | 14 |
| `copy` | The words the page may never use | 12 | 12 |
| `evidence` | How old a check is, and how much it would have caught | 60 | 60 |
| `ladder` | What each device gets: workers, sharpness, what is fetched ahead | 36 | 36 |

## What draws it

*No rule lives in these files, so no fault in them can change a number. Size in KB.*

| File | What it does | KB |
| --- | --- | ---: |
| `game/main.js` | The one entry: the clock, the mouse, the finger, the keys | 16 |
| `game/door.js` | Keeps a press on PLAY made before the game has loaded. Opens the page again if a file is of an older version | 3 |
| `game/scene.js` | Where every card, dot and spark is, frame by frame | 30 |
| `game/gl.js` | Draws that list on the graphics card (WebGL2) | 27 |
| `game/c2d.js` | The same board without a graphics card: paints only what has changed | 16 |
| `game/cam.js` | One camera, for the picture and for the pointer | 3 |
| `game/art.js` | Card faces, painted ahead and kept | 8 |
| `game/letters.js` | Cuts the typefaces into glyphs, in a worker | 2 |
| `game/sound.js` | Every sound, made on the spot | 4 |
| `game/match.js` | Plays out what the match worker decided | 26 |
| `game/play.js` | The match worker: holds the table and its judge | 11 |
| `game/work.js` | The slow work: growing, fusing, raids, duels | 27 |
| `game/engine.js` | Your key, your cards, the workers, what the browser keeps | 47 |

| File | What it does | KB |
| --- | --- | ---: |
| `game/files.js` | Reads the game’s own files, and refuses a wrong one | 1 |
| `game/link.js` | Makes a link, opens one, hands it over | 2 |
| `game/panels.js` | What opens over the board | 29 |
| `game/modes.js` | Campaign, arena, raids, guild | 40 |
| `game/cards.js` | Your cards, the forge, saving and giving | 30 |
| `game/sheet.js` | Your spreadsheet becomes a card | 12 |
| `game/hero.js` | Your hero, its apps, your record | 13 |
| `game/codex.js` | The numbers inside the explaining panels | 7 |
| `game/talk.js` | Talking to your hero with your own AI key: talk.html alone | 22 |
| `game/words.js` | How a rule, a name and a score are said | 12 |
| `game/dom.js` | Text is set as text, never as code | 5 |
| `game/game.css` | The panels and the instruments | 37 |
| `sw.js` | Keeps the files, each one checked, so it runs with the network off. A page and its files are always of one version | 12 |

## What is kept, and where

*All of it in the one browser, on the one machine.*

| What | Where | When it leaves |
| --- | --- | --- |
| Your key, and any you had before it | IndexedDB | In a key file you save |
| Your cards: every signed event of their lives | IndexedDB | In a picture you save |
| Your sheets | IndexedDB | Only if you choose “Save with its rows” |
| Each own card’s rules and scale, as a signed note | IndexedDB | In that card’s picture |
| Kits, apps, runs, records, progress | IndexedDB | In a key file you save. A match or a run is a file or a link of its own |
| Your hero’s pass | IndexedDB | In a key file you save. It says what the hero may share |
| What your hero remembers of you | IndexedDB | Never by itself |
| The game’s files: 144 of them | The browser’s own cache | They came from there |
| Your own AI key, if you use one | That one tab’s memory | To the provider you picked, by talk.html alone. Gone when the tab closes |

## Inside a card’s picture

*A 384 × 576 PNG. The strip along its top is the card itself, in plain sight.*

![Card #0001, Fenix](../cards/0001.png)

*#0001, Fenix in the game. Decoder is the name its maker sealed on its face. The strip above it is its data.*

### The strip

- The card’s whole record, laid into the colours of the top sixteen rows
- The recipe of its mind, sealed by its maker
- Every event since: issued, handed on, levelled, re-skinned. Each is signed, and names the one before

### The face

- Painted from the record. Opening a card paints it again, and one pixel’s difference is refused

### Beside the picture

- Only on a card from your own sheet: a signed note of its rules, how to read a sheet, and the scale it ranks on
- The rows, if you chose to send them, tied to the note by their hash

### The files the game writes

- `kardlings.match.v1`: setup, moves, end. As a link, the same after `#match=`
- `kardlings.run.v1`: every step, match and strike of a run
- `kardlings.duel.v1`: both cards, both signatures
- `digi-card.wallet`: key, cards, kits, hero, progress
- `-scored.csv`: your sheet, ranked

## Reused, not rebuilt

*12 open-source parts of the same house, each copied from one commit and compared byte for byte on every change.*

| Part | Commit | Files | What it does here |
| --- | --- | ---: | --- |
| [`dex-frontier`](https://github.com/sjgant80-hub/dex-frontier) | `6846e9a6` | 24 | The search, the scorecards, the stacking, the seals and signatures |
| [`pixelwhisperer`](https://github.com/sjgant80-hub/pixelwhisperer) | `95ffeac3` | 13 | Every face, back, boss and sigil |
| [`mint-an-app`](https://github.com/sjgant80-hub/mint-an-app) | `6bd1c3d2` | 2 | The apps a hero can carry, and their test records |
| [`kcc-mesh`](https://github.com/sjgant80-hub/kcc-mesh) | `3282a92a` | 2 | The ledger your record is written in |
| [`fall-os`](https://github.com/sjgant80-hub/fall-os) | `f4f0927b` | 3 | The hero’s pass, its memory and its budget |
| [`kar-foldcycle`](https://github.com/sjgant80-hub/kar-foldcycle) | `f8faf8e1` | 1 | What a memory keeps when it is folded |
| [`fall-kit`](https://github.com/sjgant80-hub/fall-kit) | `4fd5e927` | 2 | The hundred tools behind the gear cards |
| [`sovereign-enterprise`](https://github.com/sjgant80-hub/sovereign-enterprise) | `003e4479` | 1 | The sourced figures behind the saving |
| [`house-standard`](https://github.com/sjgant80-hub/house-standard) | `d2e9b79d` | 12 | The typefaces and colours |
| [`fallkard-forge`](https://github.com/sjgant80-hub/fallkard-forge) | `ec44765a` | 2 | How a picture carries a payload |
| [`seed-laptop`](https://github.com/sjgant80-hub/seed-laptop) | `9fc69929` | 3 | Opening the zip and the XML inside an Excel file |
| [`konomi-tongue`](https://github.com/sjgant80-hub/konomi-tongue) | `0af3b4a3` | 5 | LIGHT: the codec that makes a match a link |

### An idea, not the code

- The three rungs a device stands on, a laptop, a phone, a node, are konomi-mesh’s. The ladder here is new code with its own tests

### Records

- Six public datasets, each opened only if its SHA-256 is the published one
- 209,376 rows in play

### Nothing else

- No package is installed, to run it or to test it
- Node runs the tools. Chrome runs the checks

## How it is checked

*All of it runs on GitHub on every change. A red step stops the release.*

| The check | What it would catch | Run it |
| --- | --- | --- |
| Tests | A rule file giving a wrong number, or crashing on junk | `node --test test/*.test.mjs` |
| The mutation gate | A test that would not notice a fault | `node witness-all.mjs` |
| A game played by a hand | A button that does nothing, a panel that runs over, a word in the console | `node tools/play-check.mjs` |
| The page | A missing credit, a dead link, a wall of words, an outside address | `node tools/page-check.mjs` |
| The drop | A card that does not regrow to its printed number | `node tools/drop-check.mjs` |
| The 18 sealed experiments | A prediction edited after its measurement, or a ruling that no longer follows | `node tools/judge-10.mjs --check` |
| Reused parts | One byte changed in a copied file | `node tools/vendor-check.mjs` |
| These papers | A number here that its record no longer gives | `node tools/make-docs.mjs --check` |

## Run it, host it, change it

### On your own machine

1. Copy the repository: `git clone https://github.com/sjgant80-hub/kardlings`
2. Serve it: `node tools/serve.mjs`, then open the address it prints

### On your own server

1. Copy the folder to any HTTPS address. It needs no settings
2. To forbid every outside address on every page, send the header `Content-Security-Policy: connect-src 'self'`

### Undoing it

- Delete the folder. Clear the site in each browser

### To change…

| This | Look here |
| --- | --- |
| The colours and type | The first lines of `index.html` |
| Which business a match uses | `SETS` in `src/data.mjs`, and its words in `data/vocab.json` |
| A rule of the game | `src/lane.mjs`, `src/match.mjs`. Then the tests, then the gate |
| A way to play | One view in `game/modes.js`, one rule file in `src/` |
| Any file the page loads | `node tools/shell-list.mjs` renews the offline list, and the SHA-256 the page names each file by. A browser refuses any other |

*A change to a rule file is not done until the gate has broken it and the tests have noticed.*

## Credits

### Credits

- **Powered by the Konomi architecture, created by Thomas Frumkin.**
- **DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.**
- Four of his papers stand behind the rules here: Dual-Map Ethical Reasoning, The Laws of Entropy-Time, Dream State Architecture, NEXUS
- Card faces, bosses and sigils: PixelWhisperer
- Made by [AI-Native Solutions](https://www.ai-nativesolutions.com). MIT licence

### The other two papers

- White paper: the method, all the results, and what failed
- Brochure: what a business gets from it

### Everything is public

- [github.com/sjgant80-hub/kardlings](https://github.com/sjgant80-hub/kardlings)
- Play: [sjgant80-hub.github.io/kardlings/](https://sjgant80-hub.github.io/kardlings/)
