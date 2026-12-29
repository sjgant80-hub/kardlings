# Kardlings: White paper

*A card game where the number on a card is measured, not typed. The method, every result, and what failed.*

**Live: [sjgant80-hub.github.io/kardlings/](https://sjgant80-hub.github.io/kardlings/)** · 28 December 2026

- **102 of 109** predictions held. Each was sealed before it was measured
- **1,000 of 1,000** cards of the drop beat a coin toss on sealed rows
- **244 of 298** duels won with a kit, 133 of 272 without (not fully blind: dry-run before the seal; see Proof)
- **7** predictions failed. Every one is in here, with its cause

## What is claimed

*Each line carries its number. The records behind them are at the back.*

- **A card is a mind.** Up to six plain rules, grown on public records
- **Its number is a measurement**: how well it ranks cases it never grew on
- **1,000 of 1,000** drop cards beat a coin toss on rows sealed away from everything here. The middle card lost 0.2 points
- **Kits are real combos.** Kitted cards won 244 of 298 duels (81.9%), alone 133 of 272 (48.9%) (not fully blind: dry-run before the seal; see Proof)
- **Two departments beat one.** 40 of 40 fusions across departments beat both parents on sealed rows
- **Combos hold.** 61 of 68 found on judged rows also beat their best card on sealed rows
- **A match is arithmetic.** Save it, and anyone can play it again to the last digit
- **Nothing leaves the machine.** No account, no upload, no key

### What failed

- **Organ 2, Q3.** Shop-context cards: 0.567 on sealed rows, against the 0.600 we set
- **Organ 3, Q2.** A level adds 0.0010 on sealed rows, low bound −0.0018. Not shown to carry
- **Organ 4, Q1.** Fusion inside one department: 12 of 26 beat both parents
- **Organ 9, Q3.** The middle duel took 277.7 ms, against the 250 we set
- **Organ 12, P3.** Two of five cups never named a champion
- **Organ 12, Q2.** The higher card won 58.6% of cup matches, against the 60% we set
- **Organ 16, Q4.** A card taught by its team: 2 of 20 matched the same search on true answers

*Causes, and what the game does now, on their own page.*

## The records

*Six public datasets, shipped with the game. A file opens only if its SHA-256 is the published one.*

| Business | The question | Rows | Judged on | It happened | Dataset | Licence |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Phone company | Which customers leave? | 7,043 | 1,232 | 327 | IBM Telco Customer Churn | Apache-2.0 |
| Online shop | Which visitors place an order? | 12,330 | 1,901 | 233 | Online Shoppers Purchasing Intention, DOI 10.24432/C5F88Q | CC BY 4.0 |
| Bank | Which calls win a customer? | 41,188 | 7,208 | 812 | Bank Marketing, UCI, DOI 10.24432/C5K306 | CC BY 4.0 |
| Census | Who has an income over 50K? | 48,842 | 8,140 | 1,960 | Adult, UCI, DOI 10.24432/C5XW20 | CC BY 4.0 |
| Hospital | Who is back within 30 days? | 69,973 | 12,245 | 1,098 | Diabetes 130-US Hospitals for Years 1999–2008, UCI, DOI 10.24432/C5230J | CC BY 4.0 |
| Credit cards | Which clients miss a payment? | 30,000 | 5,249 | 1,161 | Default of Credit Card Clients, UCI, DOI 10.24432/C55S3H | CC BY 4.0 |

- **Departments.** Each business is cut into the records one team keeps, 3 to 5 of them, 23 in all. A mind reads one department
- **Five were recorded from life**: visits to a shop, a bank’s calls, the 1994 census, 130 hospitals, a card issuer in Taiwan. The phone company is IBM’s own sample, and IBM calls the company fictional
- **The hospital is a boss, never a deck.** No search took any of its five departments past the bar, so the drop holds no card of it
- **Protected columns are named.** A card that reads age, sex, race or marriage says so on its face

## Three piles of rows

*Cut once by a fixed seed, before any mind was grown. Here, the phone company’s 7,043.*

1. FIT, 3,699 rows of the phone company: where a mind grows
2. GATE, 1,232 rows: where it is judged, and where matches are played
3. TEST, 2,112 rows: sealed. The game never reads it

| Business | FIT | GATE | TEST |
| --- | ---: | ---: | ---: |
| Phone company | 3,699 | 1,232 | 2,112 |
| Online shop | 5,704 | 1,901 | 4,725 |
| Bank | 21,624 | 7,208 | 12,356 |
| Census | 24,421 | 8,140 | 16,281 |
| Hospital | 36,737 | 12,245 | 20,991 |
| Credit cards | 15,752 | 5,249 | 8,999 |

### What each pile is for

- **FIT.** Rules are found here, and nowhere else
- **GATE.** A card’s printed number is its score here. Costs, lanes, levels, bosses: all GATE
- **TEST.** Read by the sealed experiments only, to see whether a GATE number holds up
- **TEST** is 30% of the rows at random for four of them. The shop’s is November and December. The census keeps the test file it was published with
- **GATE** is a quarter of what is left
- **The hospital** counts each patient’s first stay only

### Why it matters

- A score on rows a mind grew on says nothing
- A score used to choose between minds is a little lucky. TEST measures how lucky: **0.2 points** for the middle card

## A mind, in full

*Card #0001, Fenix: online shop, analytics.*

| Rule | Adds |
| --- | ---: |
| page value ≤ 28.8 dollars | −0.25 |
| exit rate ≤ 0.07 | +1 |
| bounce rate > 0.01 | −0.25 |
| page value ≤ 11.96 dollars | −0.5 |
| page value > 0 dollars | +2 |
| bounce rate ≤ 0 | +0.5 |

- **That is all of it.** A case scores the sum of the rules it meets
- **Highest first.** Cases are put in order by that sum
- **No black box.** Every answer comes with the rules that counted
- **A few dozen bytes.** The picture carries the shape of each rule; the cut-offs are read off the records where it regrows

- **92.3** its number, measured on 1,901 visits it never grew on

### How to read the number

- Take one visitor who placed an order and one who only looked
- This mind puts them the right way round **92.3 times in 100**
- **50 is a coin toss.** 100 is never wrong
- It is the area under the ROC curve, times 100

### What it is not

- Not a language model, not a neural network
- Not a cause: it says what goes together
- It ranks. A person decides

## How a mind is found

*A search, from a seed anyone can run again.*

1. **40 minds** start from a seed: a few rules each, at random
2. Each is scored on a third of FIT held out from it
3. The best **8** are kept. The rest are made by crossing winners, half of them changed once
4. **30 rounds.** The best mind is judged once, on GATE
5. At **60 or more** it can be a card. Below that it is cut, and says nothing

- The same seed on the same bytes finds the same mind, bit for bit: **50 of 50** run again from nothing
- **8 searches** opened each department. It got in when at least 4 of them cleared the bar
- **15 of 23** got in. The other 8 are the raid bosses

| Best of 8 searches, by department | GATE |
| --- | ---: |
| Online shop, analytics | 92.2 |
| Phone company, account | 81.8 |
| Census, person | 80.8 |
| Bank, economy | 77.1 |
| Phone company, services | 76.9 |
| Census, work | 75.8 |
| Credit cards, collections | 73.9 |
| Bank, campaign | 68.7 |
| Online shop, browsing | 67.8 |
| Phone company, customer | 67.7 |
| Credit cards, payments | 64.8 |
| Credit cards, customer | 63.8 |
| Census, tax | 63.2 |
| Online shop, context | 62.6 |
| Bank, profile | 62.3 |
| Hospital, discharge | 58.1 |
| Census, employer | 57.2 |
| Bank, credit | 56.9 |
| Hospital, clinical | 56.6 |
| Hospital, history | 56.3 |
| Credit cards, billing | 55.3 |
| Hospital, admissions | 54.7 |
| Hospital, pharmacy | 53.9 |
| *The bar, 60. In red: the departments no search took past it* |  |

## Teams

*Two cards that see different things add up. This was measured before it was ever called a combo.*

| Duels won |  |
| --- | ---: |
| With a kit | 244 of 298 |
| The same cards, alone | 133 of 272 |
| *Half. Organ 10 (not fully blind: dry-run before the seal; see Proof)* |  |

| Together | Measured | Organ |
| --- | --- | --- |
| Kits that lifted the judged score | 88 of 88 also lifted the sealed one | 10 |
| Combos of 2 or 3 cards | 61 of 68 beat their best card on sealed rows | 16 |
| Fusion across departments | 40 of 40 beat both parents on sealed rows | 4 |
| Fusion inside one department | 12 of 26: failed | 4 |
| The mesh against its best member | 5 of 5 businesses, on sealed rows (not blind) | 6 |
| A kit chosen by measurement | 83 of 99 at least matched a random one | 11 |
| World bosses beaten by a full party | 3 of 5 | 10 |

### How two minds become one

- Each member scores a case. The scores are joined with weights that are never negative
- The weights are learned on rows no member is judged on
- **Only scores cross.** A member never sees another department’s records
- **A share is a measurement**: what the team loses without that member. Shares add up to the whole, exactly
- It is stacked regression, and one file joins a lane, a kit, a party and a mesh

## The board

*One control: drag a card to a lane.*

![A card held over the right-hand lane, with the number that lane would hold](shots/drag.jpg)

*Turn 5 of a real match. A card is held over the right-hand lane: 63.3 would become 89.2. Nothing has been let go yet.*

1. Three lanes. Each is **96 cases** no card has seen: 32 it happened to, 64 it did not
2. Your cards in a lane rank them. **The better ranking holds the lane**
3. Turn 1 gives 1 energy, turn 6 gives 6. Six turns
4. A card costs 1 to 6: its place among the drop, by its own measured number
5. Turn over: cards that face each other call **8 pairs**. A call one side alone gets right is a hit
6. A hit breaks a rule. A card’s hearts are its rules, and it scores without the broken ones
7. **Hold 2 of 3 lanes** at the end

- **Both sides are judged on the same cases**
- **No number is typed.** Power, cost, hearts, hits and combos all come from the minds
- The team in a lane is joined on 600 other cases, never on the lane’s own

## One real match, turn by turn

*Deal “paper/1”: phone company, against a Regular. Played by the hint’s rule. Worked out again each time this paper is printed.*

| Turn | You play | The foe plays | Trades | Lanes after it, you v foe |
| --- | --- | --- | --- | --- |
| 1 | Junbert 64.2, right: 50.0 → **67.2** | Elwyn 65.6, middle: 50.0 → **58.5** | level | 50.0 v 50.0 · 50.0 v 58.5 · 67.2 v 50.0 |
| 2 | Zanna 66.7, left: 50.0 → **63.3** | Linmo 66.7, right: 50.0 → **70.0** | level | 63.3 v 50.0 · 50.0 v 58.5 · 67.2 v 70.0 |
| 3 | Yarla 72.2, middle: 50.0 → **69.3** | Ivovi 72.9, left: 50.0 → **78.3** | Zanna 0, Ivovi 4. Yarla 4, Elwyn 1. **Zanna falls** | 50.0 v 78.3 · 69.3 v 55.2 · 67.2 v 70.0 |
| 4 | Orito 76.9, left: 50.0 → **81.8** | Mirzo 74.5, middle: 55.2 → **74.9** | Orito 0, Ivovi 1. Yarla 4, Elwyn 2 | 81.0 v 78.3 · 69.3 v 73.9 · 67.2 v 70.0 |
| 5 | Rosla 79.5, right: 67.2 → **83.7** | Delmund 80.4, left: 78.3 → **76.6** | Yarla 4, Elwyn 1. **Elwyn falls** | 81.0 v 76.6 · 69.3 v 73.8 · 83.7 v 70.0 |
| 6 | Fendric 79.6, middle: 69.3 → **81.5** | Zantin 80.2, right: 70.0 → **86.5**. Halnor 64.5, left: 76.6 → **75.6** | Orito 2, Ivovi 0. Rosla 2, Zantin 1 | 81.0 v 74.7 · 81.5 v 73.8 · 83.7 v 85.5 |

*The end: 2 lanes to 1, +12.2 points over the three. left 81.0 v 74.7 · middle 81.5 v 73.8 · right 83.7 v 85.5*

## Is it a fair fight?

*3,000 whole matches, played out by the same code the board runs: 100 deals for each business, level and player.*

### Matches won by following the hint

| Matches won by following the hint |  |
| --- | ---: |
| v a Rookie | 462 of 500 |
| v a Regular | 290 of 500 |
| v a Sharp | 269 of 500 |
| *Half the matches* |  |

### Matches won by playing the dearest card

| Matches won by playing the dearest card |  |
| --- | ---: |
| v a Rookie | 402 of 500 |
| v a Regular | 256 of 500 |
| v a Sharp | 205 of 500 |
| *Half the matches* |  |

- **A stranger wins the first ones.** The hint shows the best play until you know better
- **Reading the lanes matters.** Measuring before you play beats playing the dearest card, at every level of foe
- **A Sharp is your equal.** It sees what you see, and plays as well as the hint

| Won with the hint | Rookie | Regular | Sharp |
| --- | ---: | ---: | ---: |
| Phone company | 94 of 100 | 59 of 100 | 48 of 100 |
| Online shop | 97 of 100 | 57 of 100 | 52 of 100 |
| Credit cards | 93 of 100 | 61 of 100 | 55 of 100 |
| Census | 89 of 100 | 53 of 100 | 58 of 100 |
| Bank | 89 of 100 | 60 of 100 | 56 of 100 |

### How a deal is kept even

- Twelve cards a side: two of every cost, from one shuffle, never the same card twice
- Of your own cards, your five strongest come, two of a cost at most: each takes the place of a dealt one
- The first four always hold a card you can play on turn 1
- The foe settles its turn before you play, from its own seat
- Quick matches: Rookies for two wins, Regulars to six, then Sharps

## A campaign, start to finish

*Seven stops, the last a boss. 1,080 whole runs, played out by the same code.*

![A campaign map: seven stops in a row, four of them done, with the party’s number beside the boss’s](shots/map.jpg)

*A run being played. Four stops are done, and the party’s number is measured after each.*

| Campaign runs won |  |
| --- | ---: |
| Playing the hint | 211 of 300 |
| Playing the dearest card | 148 of 300 |
| *Half the runs* |  |

*Both pick their stops blindly and take the card that leaves their party highest, as the screen shows it. Neither fuses, trains or brings a card from outside: a player can do all three. 5.2 matches a run.*

### Run after run, every card kept

| Their run | 1st | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Won, of 60 | 45 | 51 | 48 | 46 | 49 | 52 | 47 | 42 |

*60 players of the hint. First runs: 45 of 60 won. Later ones: 335 of 420, with the cards of the earlier ones in the deck and in the party.*

### The rules

- **Four stops are a choice of two**: a match, a gift or a forge
- **Win a match, choose one of three cards.** The further in, the stronger they are
- **Lose one, and a heart of three is gone.** The same stop is dealt again, against a rival one level easier
- **The boss is the strongest card you do not hold.** Your cards are joined into one score, and must beat the number on it. Beat it, and you can take it
- **The crown** is for a score that also clears the bar of that business’s world boss
- Every choice shows what your party would score with it, on the rows the boss is met on

| Runs won | With the hint | Dearest card | Crowned, with the hint |
| --- | ---: | ---: | ---: |
| Phone company | 46 of 60 | 25 of 60 | 45 |
| Online shop | 42 of 60 | 39 of 60 | 1 |
| Credit cards | 47 of 60 | 25 of 60 | 47 |
| Census | 40 of 60 | 34 of 60 | 40 |
| Bank | 36 of 60 | 25 of 60 | 0 |

- **359 of the 377** parties that reached the boss beat it. Runs end on lost matches

## Your own sheet

*A CSV or an Excel file becomes a card, in the page.*

![A mind grown from a sheet of 900 made-up quotes, with its power and its rules](shots/sheet.jpg)

*A sheet of 900 quotes, made up for this picture. The rules are in the sheet’s own words.*

1. **Drop the file.** Nothing is uploaded: the page can only talk to its own address
2. **It asks the likeliest question** and offers others: any column with two answers
3. **8 searches** grow a mind on part of the rows. Its number is its score on the rest
4. **It plays**, in your hand, beside the drop
5. **It works.** Score a new sheet: every row gets a rank, a yes or no, and the rules that counted

- Measured: 900 rows, a first number in **0.2 s**, all 8 minds in **0.9 s**, power **76.3**
- Dates, percentages, currency signs, blanks and columns of words are all read
- Left out, each with its reason: free text, references, and any column that gives the answer away
- Up to 8 MB and 200,000 rows. A long sheet is dealt 8,000 of them at random
- At least 12 rows of each answer

## Every result is a file, and a match is a link

*Drop a file on the board, or open a link. It is checked, then played or measured again. One changed digit is refused.*

| File | What it holds | What opening it does |
| --- | --- | --- |
| A card, `.png` | Its face, its recipe, its seals and every signed event of its life | Every seal checked, the face drawn again pixel for pixel, the mind regrown |
| A card from your sheet | The same, and a signed note of its rules. Not one row, unless you choose “with its rows” | Scores a sheet anywhere. With its rows, it is measured again and plays |
| A match, `.json` | The deal, your moves, the end, your signature | Played again move for move: 848 bytes, 0.05 s |
| A match, as a link | The same, in 332 letters after the `#` of the page’s address, which a browser never sends to a server | Checked in 0.89 s on a machine that has never seen the game. Then watch it, or play the same deal |
| A campaign run | Every step, every match and every strike | 20 steps and 6 matches played again in 4.9 s; 17 KB |
| A duel | Both cards, the batch both owners signed, the result | Fought again on the same 64 cases |
| A scored sheet, `.csv` | Your sheet with a rank, a call and the rules that counted | Opens in Excel |
| Your key file | Your key, cards, kits, apps, hero and progress. Not one row of a sheet, unless you choose | You go on from there on any machine. Somebody else who has played on it is kept too |

- **Signatures** are Ed25519, made in the browser. **Hashes** are SHA-256
- **1,000 of 1,000** duels and **300 of 300** kit duels ran again to the same receipt
- **Forgeries refused:** 1,200 of 1,200 on cards, 345 of 345 on levels, 240 of 240 on duels, 240 of 240 on kits, 300 of 300 double hand-overs

## Speed

*Measured on 12th Gen Intel Core i7-1255U with its built-in graphics, in Google Chrome. Other work was using up to 79% of the processor.*

| Board, pictures a second | Carrying a card | In a clash | Left alone | Late | Most it could draw |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1280 × 720 | 60 | 60 | 60 | 0 of 729 | 261 |
| 1366 × 768 | 60 | 60 | 60 | 0 of 730 | 222 |
| 1600 × 900 | 60 | 60 | 60 | 0 of 713 | 185 |
| 1920 × 1080 | 60 | 60 | 60 | 0 of 730 | 132 |
| 2560 × 1440 | 60 | 60 | 60 | 0 of 727 | 63 |
| 390 × 844, a phone | 60 | 60 | 60 | 0 of 728 | 177 |
| 1366 × 768, no graphics card | 60 | 59 | none needed | 2 of 408 | 213 |
| 1600 × 900, no graphics card | 59 | 55 | none needed | 16 of 436 | 123 |
| 1920 × 1080, no graphics card | 54 | 45 | none needed | 71 of 397 | 70 |
| 390 × 844, a phone, no graphics card | 60 | 60 | none needed | 0 of 424 | 83 |

*60 is the most a 60 Hz screen shows. Late: more than 25 ms after the picture before. No graphics card: a Chrome started without one. Nothing moves on a board left alone there, so nothing is drawn. Most it could draw: whole pictures of a card being carried, at full sharpness, back to back.*

- **3.4 s** from landing to a first card played
- **64 ms** slowest answer to a press, of 36

- **60 a second at every size** with a graphics card, 1280 × 720 to 2560 × 1440

- **Every measurement runs in a worker.** The board never waits for one
- **Lanes are measured before you ask.** Lift a card, and each lane already knows what it would hold
- **Smoothness first.** If a graphics card falls behind, the board is drawn a little less finely, and only while that helps
- **No graphics card?** The same game on a plain canvas, dot for dot with the screen. Only what has changed is painted: 54 a second or better while a card is carried
- **Offline** after one visit. All 1,000 cards of the drop can be replayed with the network off

## The seven that failed

*Sealed first, measured, kept.*

| Predicted | Measured | Why | What the game does |
| --- | --- | --- | --- |
| **2·Q3** Every department’s middle card scores 0.600 on sealed rows | shop-context: 0.567 | The shop’s sealed rows are November and December. What a visit’s day, browser and region say in the other months does not carry into the holidays | The number on a card is its judged score and says so. When the season turns, grow again on the new rows |
| **3·Q2** A level adds on sealed rows, beyond doubt | +0.0010, low bound −0.0018 | A level is the best of several searches, so part of what it adds is luck on the judged rows | A level is shown as judged points only. The forge says how often a search succeeds before you press |
| **4·Q1** Half the fusions inside a department beat both parents | 12 of 26 | Two minds of one department read the same columns, so a child has little new to learn | Fusion offers a partner from another department first: 40 of 40 of those beat both parents |
| **9·Q3** A middle duel takes 250 ms at most | 277.7 ms | A duel checks two signatures and grows both minds each time | A match grows its minds once, before it is dealt, so a card is measured in a lane in about 2 ms |
| **12·P3** Every cup names a champion | 3 of 5 | Evenly matched cards drew every time, so two cups had no end | The tie rule. Measured again as organ 13: 35 of 35 matches settled by a duel, 5 of 5 cups with a champion |
| **12·Q2** The higher card wins 60% of cup matches | 17 of 29, 58.6% | 64 cases cannot separate two close cards, and there were 29 matches | Made again and sealed again as organ 13: the higher score won 25 of 35, 71.4% |
| **16·Q4** Half the shrunk cards match the same search on true answers | 2 of 20 | The teacher hands over a plain yes or no. Its ranking is lost, and the search follows its mistakes | A shrunk card is kept only if it beats every card it came from. It is not offered as a better way to grow one |

## What was not blind

*8 of the 18 organs were sealed blind. The other 10 say what had been seen first.*

| Organ | What had been seen before the seal |
| --- | --- |
| **6** Cards of one business answer together | The tool was tried on an early drop of 693 cards and read the sealed rows. The rules were committed before that and never changed. Q1 and Q2 are checks, not blind predictions |
| **10** Kits and parties | Tried on one kit, one duel and two parties a business, with every sealed row blanked. One message printed the two scores of one of the 300 duels |
| **11** The campaign, and a kit chosen by measurement | Tried on 2 cards a business with every sealed row blanked. Only its properties were read |
| **12** A duel watched case by case; cups | Tried on 2 duels a business and cups of 4. Only its properties were read; no winner and no tally |
| **13** The tie rule | Written after reading why organ 12 failed, so its rule was built to make P2 true. Its cups had never been played before the seal |
| **14** Asked in words, a card answers from its rules or not at all | Its words were tested before the seal, and a try on other seeds found a length limit, which was raised |
| **15** Guilds stand exactly as their members signed | The kernel was gated before the seal. Tried twice on other seeds |
| **16** Combos, and a team shrunk into one card | Tried on the judged rows first: 52 of 60 were combos. That shaped what was predicted about the sealed rows, which were not read |
| **17** The hero: rules first, memory next, your own key last | The time saved by a repeated opening had been measured before on one model. The timings are from one laptop |
| **18** A hundred tools, each a card only if its tests passed | The count of 75 had been seen on screen before the seal. Q3 and Q4 had not been worked out |

## The 109 rulings, word for word

*Quoted from the sealed records. The names of two models on the maker’s machine are given in brackets. P: a property. Q: a prediction.*

|  | Predicted, before it was measured |  | Measured |
| --- | --- | --- | --- |
| **Organ 1. A card is one picture that carries its whole life: 6 of 6 held** | | | |
| P1 | Every genesis card, written as a PNG with the real art engine and read back, returns exactly its dossier (canonical bytes equal), with its facts. | held | 1000 of 1000 cards read back exactly |
| P2 | Every genesis card written twice is byte-identical: the same life makes the same card. | held | 1000 of 1000 written twice were byte-identical |
| P3 | On every tenth genesis card, each of 12 forgeries — a face pixel flipped, a byte after the dossier, another card’s face, a changed owner, a changed serial, a changed genome byte, a re-wrapped dossier, a cut-short file, a damaged chunk, the wrong size, an event signed by a stranger, the magic removed — is refused, every one. | held | a face pixel flipped 100/100; a byte after the dossier 100/100; another card’s face 100/100; a changed owner 100/100; a changed serial 100/100; a changed genome byte 100/100; a re-wrapped dossier 100/100; a cut-short file 100/100; a damaged chunk 100/100; the wrong size 100/100; an event signed by a stranger 100/100; the magic removed 100/100 |
| P4 | Reading a card touches no network: every read on the sampled cards runs with the network trapped and never reaches for it. | held | 100 of 100 read with the network trapped; 0 reached for it |
| P5 | A level signed into a card by its own owner with made-up numbers still reads (a card proves what it is), and is refused by the registry, which re-runs every level before recording it — on every sampled card. | held | 100 of 100 faked cards read; 100 refused by the registry |
| Q1 | The median time to read and fully check a card (CRCs, seals, signatures, redrawn face) is at most 250 ms on the measuring machine. | held | median 84 ms, 90th percentile 100 ms (win32 x64 node v25.7.0) |
| **Organ 2. A card grows its own mind on your device: 6 of 7 held** | | | |
| P1 | Every genesis card’s mind, expressed from the recipe it carries on the published bytes, scores exactly the GATE AUC the drop manifest declares, to the millionth. | held | 1000 of 1000 minds scored exactly their declared GATE |
| P2 | Every one of those expressions runs with the network trapped and never reaches for it. | held | 1000 of 1000 expressed with the network trapped; 0 reached for it |
| P3 | On every twentieth genesis card, the search the manifest names, run again from nothing, finds exactly the mind the card carries. | held | 50 of 50 searches, re-run from nothing, found the very same mind |
| P4 | For each bundled set, a file with one byte changed is refused before a row of it is read. | held | telco: data/telco-churn.csv is not the published bytes; shop: data/online_shoppers_intention.csv is not the published bytes; bank: data/bank-additional-full.csv is not the published bytes; adult: data/adult.data is not the published bytes; hospital: data/diabetic_data.csv is not the published bytes; credit: data/credit-default.csv is not the published bytes |
| Q1 | At least 99% of genesis cards score above a coin (AUC > 0.5) on TEST, cases nothing in the build ever fitted or selected on. | held | 1000 of 1000 above a coin on TEST |
| Q2 | The median drop from a genesis card’s GATE AUC to its TEST AUC is at most 0.020 (cards were admitted on GATE, so some drop is expected). | held | median GATE − TEST: 0.002 |
| Q3 | For every department in the drop, the median TEST AUC of its genesis cards is at least 0.600. | **FAILED** | shop-analytics 0.816; telco-customer 0.628; telco-services 0.760; telco-account 0.806; shop-browsing 0.673; shop-context 0.567; bank-profile 0.618; bank-campaign 0.694; bank-economy 0.760; adult-person 0.805; adult-work 0.750; adult-tax 0.626; credit-customer 0.607; credit-collections 0.733; credit-payments 0.637 |
| **Organ 3. A level is a gain anyone can re-run: 5 of 6 held** | | | |
| P1 | Every level earned re-runs exactly (both minds re-expressed on the same bytes give the receipt’s numbers) and deeply (the search it names, run again, finds the very mind it carries). | held | 69 of 69 levels re-ran exactly, 69 deeply |
| P2 | Five forgeries of every level — a raised score, a lowered start, another ground, another mind, another search — are each refused by the re-run. | held | 345 of 345 forgeries refused |
| P3 | Every leveled card is recorded by a registry only with the re-runner; without it, the registry refuses the level. | held | 69 recorded with the re-runner; 69 refused without it, of 69 |
| Q1 | Levels earned on GATE hold on TEST: in at least 60% of levels, the new mind’s TEST AUC is above the old mind’s. | held | 42 of 69 levels rose on TEST |
| Q2 | Across all levels, the mean TEST gain is above zero, with its bootstrap 95% lower bound above zero. | **FAILED** | mean TEST gain 0.0010, bootstrap 95% lower bound -0.0018 |
| Q3 | At least 25% of the sampled cards earn a level within their three searches. | held | 69 of 100 cards earned a level in three searches |
| **Organ 4. Fusion: a child must beat both parents: 5 of 6 held** | | | |
| P1 | Every child born beats both parents on GATE, re-run by birthCheck on the ground. | held | 66 of 66 children beat both parents on GATE when re-run |
| P2 | Every child names both parents in its seal, is sealed by its breeder, carries the higher of their bars, and is issued at generation one. | held | 66 of 66 carry both parents, their breeder, the higher bar and generation one |
| P3 | Every pair that bore no child says why with the numbers: the best child seen against the parent it had to beat, and how many crossings were tried. | held | 59 pairs bore none, each saying why with its numbers |
| Q1 | Within a department, at least 50% of children born score above both parents on TEST. | **FAILED** | 12 of 26 same-department children above both parents on TEST |
| Q2 | Across departments, at least 80% of children born score above both parents on TEST. | held | 40 of 40 cross-department children above both parents on TEST |
| Q3 | At least 30% of same-department pairs bear a child within 12 crossings. | held | 26 of 75 same-department pairs bore a child |
| **Organ 5. A card changes hands by signature, once: 6 of 6 held** | | | |
| P1 | Every honest give — the hand-out and every trade — is recorded, and afterwards each card’s owner in the registry is the last buyer it was given to. | held | 3037 of 3037 honest gives recorded; 999 of 999 cards owned by their last buyer |
| P2 | Every attempted double sale is refused, naming the event where the second chain parts from the first recorded one; the first buyer keeps the card. | held | 300 of 300 double sales refused; the first buyer kept the card 300 times |
| P3 | Every give signed by someone who does not own the card is refused. | held | 100 of 100 gives signed by a non-owner refused |
| P4 | The whole registry log, replayed from nothing, gives the very same cards, owners and head. | held | 4037 entries replayed from nothing: the very same registry |
| P5 | The mind goes with the card: for 50 traded cards, the mind their new owner expresses scores exactly the GATE the drop declared. | held | 50 of 50 traded cards’ minds scored their declared GATE for their new owner |
| Q1 | Replaying the whole log from nothing takes at most 120 seconds on the measuring machine. | held | 4037 entries in 18.4 s |
| **Organ 6. Cards of one business answer together: 5 of 5 held** | | | |
| P1 | No card joins without its owner’s consent for its current life: on every mesh, a card with no consent, one whose consent was for an earlier life (it has been sold since), and one whose consent is signed by someone else are all left out, each with its reason. | held | telco: out/out/out; shop: out/out/out; bank: out/out/out; adult: out/out/out; credit: out/out/out |
| P2 | On every mesh the fielded members’ shares sum to exactly 1,000,000, and a ledger of 100 jobs replays with every credit exactly cases × share. | held | telco shares 1000000, ledger replays; shop shares 1000000, ledger replays; bank shares 1000000, ledger replays; adult shares 1000000, ledger replays; credit shares 1000000, ledger replays |
| P3 | On every mesh, only scores cross between members: the coupling is learned from the members’ scores on GATE and nothing else. | held | 5 of 5 couplings re-learned from GATE scores alone, weight for weight |
| Q1 | The mesh beats its best single fielded member on TEST with a paired-bootstrap 95% lower bound above zero, on at least 3 of the sets (on all of them, if fewer than 3 have two departments). | held | telco 0.828 vs 0.807 (bound 0.012525); shop 0.827 vs 0.815 (bound 0.008185); bank 0.778 vs 0.767 (bound 0.007033); adult 0.890 vs 0.814 (bound 0.071274); credit 0.760 vs 0.738 (bound 0.013622) |
| Q2 | Of the members with a positive share, at least 70% also add to the mesh on TEST (its TEST AUC with them, minus without them, coupling re-learned on GATE, is above zero). | held | 13 of 14 members with a positive share add to the mesh on TEST |
| **Organ 7. The whole drop re-runs from card #0001: 3 of 3 held** | | | |
| P1 | Decoder #0001’s drop receipt re-runs: the genesis log replays from nothing to its head, every card of one maker, and the frozen decoder v1 files hash to the decoder it names. | held | the drop log replays to #0001’s head over 999 cards; decoder v1 hashes to the one it names |
| P2 | Every drafted post passes the claim gate with checkers that re-run each of its claims now; and each of twelve drafts that overreach (self-aware, conscious, alive, AGI, a price, a currency sign, investment, a guarantee, the moon, an unvouched number, no link, no re-run) is refused, for its own reason. | held | 5 of 5 drafts pass; 12 of 12 overreaching drafts refused for their own reason |
| P3 | In 100 "card me" claims, the maker’s give to a fresh key makes a card that reads on the claimant’s side, records in a registry the claimant replays from the drop, names the claimant as owner, and grows a mind with the network trapped that scores exactly its declared GATE. | held | claimed 100, read 100, recorded 100, owned 100, grown to the declared GATE 100, offline 100 |
| **Organ 8. More cards, and the record still replays: 5 of 5 held** | | | |
| P1 | A registry of the drop and 9,000 trades replays from nothing to the very same cards, owners and head. | held | 10000 entries (5.7 MB, 633 owners) replayed from nothing: the very same registry |
| P2 | At every step of every mesh’s growth, the shares of its fielded cards sum to exactly 1,000,000. | held | telco 1000000/1000000/1000000; shop 1000000/1000000/1000000; bank 1000000/1000000/1000000; adult 1000000/1000000/1000000; credit 1000000/1000000/1000000 |
| Q1 | On every set, the mesh with all its departments scores above its first department alone on TEST. | held | telco 0.625 → 0.828; shop 0.672 → 0.827; bank 0.627 → 0.778; adult 0.814 → 0.892; credit 0.612 → 0.760 |
| Q2 | On every set, the mesh’s TEST AUC never falls by more than 0.005 as a department joins. | held | telco 0.625 → 0.790 → 0.828; shop 0.672 → 0.820 → 0.827; bank 0.627 → 0.722 → 0.778; adult 0.814 → 0.874 → 0.892; credit 0.612 → 0.748 → 0.760 |
| Q3 | The registry of about 10,000 entries replays from nothing in at most 300 seconds on the measuring machine. | held | 10000 entries in 36.8 s |
| **Organ 9. Two cards duel on one sealed batch: 6 of 7 held** | | | |
| P1 | Every one of the 1,000 duels re-runs, from its receipt, its two cards, the ground and the two signed records, to the very same receipt. | held | 1000 of 1000 duels re-ran to the same receipt |
| P2 | Every duel’s batch is 64 distinct GATE rows of its ground, and no duel reads a TEST row. | held | 1000 of 1000 batches were 64 distinct GATE rows with no TEST row |
| P3 | All 240 forgeries are refused: an edited challenge, a challenge or acceptance signed by a stranger, an acceptance for another challenge, a stale challenge or acceptance after a give, an edited score, winner or self-play flag in a receipt, a ground of another business, a card fighting itself, an acceptance with an extra field. | held | 240 of 240 forgeries refused |
| P4 | The ratings of all the duels, computed twice in their order, are identical, and their total is exactly 1,000 points times the number of rated cards. | held | ratings identical twice; total 341000 over 341 cards |
| Q1 | In at least 60% of the pairs a majority of five duels decides, the winner is the card with the higher TEST AUC. | held | 156 of 199 decided pairs (78.4%): the majority winner had the higher TEST AUC |
| Q2 | At least 10% of the decided duels are won by the card with the lower GATE AUC: a duel is a fight, not a lookup of the two scores. | held | 261 of 994 decided duels (26.3%) were won by the card with the lower GATE AUC |
| Q3 | The median duel takes at most 250 milliseconds on the measuring machine, signatures included. | **FAILED** | median duel 277.7 ms |
| **Organ 10. Kits and parties: 10 of 10 held** | | | |
| P1 | Every kit measured twice gives the very same numbers, every slot’s worth is the kitted GATE AUC with it less without it, and every one of the 300 kit duels re-runs from its receipt to the very same receipt. | held | 100 of 100 kits measured twice the same, every worth exact, the loadout checking; 300 of 300 kit duels re-ran to the same receipt |
| P2 | All 240 forgeries are refused: a loadout signed by a stranger, a loadout for the card before a give, a node handed on since it was equipped, a node another key holds, a node of another business, more nodes than the slots, the same node twice, a challenge naming another kit, an edited duel score, a flipped winner, a side fielding nodes with no loadout, and a tool another key holds. | held | 240 of 240 forgeries refused |
| P3 | Every party strike re-runs to the very same receipt, its fielded members’ shares sum to exactly 1,000,000, and its bar is the world boss’s: the best lone genesis search on that business plus 0.010. | held | 55 of 55 party strikes re-ran to the same receipt, their shares a million, their bar the world boss’s |
| P4 | A tool never moves a score: in every duel a kit carrying a tool fights, its AUC on the batch is exactly that of the same nodes with no tool. | held | 100 of 100 duels with a tool scored exactly as the same nodes with none |
| P5 | Every one of the 337 app items verifies against mint-an-app’s records, handed on once it still verifies, and every one of the 1,685 forged bodies (another commit, run, tier, licence or page) is refused. | held | 337 of 337 items verified, 337 handed on and still verifying; 1685 of 1685 forged bodies refused |
| Q1 | Of the kits whose nodes lift the DIGI by at least 0.005 on GATE (out of fold), at least 80% also lift it on TEST, the kit coupled on GATE and judged on cases nothing here selects on. | held | 88 of 88 kits that lifted GATE by 0.005 or more (100%) also lifted TEST |
| Q2 | Across all kits, the median lift on TEST is at least 0.8 of the median lift on GATE: the kit is not mostly fitted to the cases that chose it. | held | median lift on GATE 0.092670, on TEST 0.082279 (89% of GATE’s) |
| Q3 | In at least 70% of the decided kit duels, the kitted DIGI beats the card of its own department that fights alone. | held | kitted, the DIGI won 244 of 298 decided duels (81.9%); alone against the same cards it won 133 of 272 (48.9%) |
| Q4 | At least 3 of the 5 world bosses fall to the full party of their business’s best genesis cards. | held | 3 of 5 world bosses fell to their best-card party: telco 0.840751 ≥ 0.828213, shop 0.924174 < 0.931634, bank 0.778161 < 0.780582, adult 0.890793 ≥ 0.817504, credit 0.774217 ≥ 0.748587 |
| Q5 | Of all the parties that clear their world boss on GATE, at least 80% score within 0.03 of their GATE AUC on TEST. | held | 25 of 26 parties that cleared on GATE (96.2%) scored within 0.03 of it on TEST |
| **Organ 11. The campaign, and a kit chosen by measurement: 6 of 6 held** | | | |
| P1 | Every one of the 100 auto-kits is the very same kit with the very same numbers when run twice with its collection in either order; every step lifts the kitted GATE AUC; at every step the node chosen scores the highest kitted GATE of every candidate that joins, ties to the lower card id; and in all 20 foreign pools no auto-kit picks a card another key holds, a card of another business, or the DIGI itself. | held | 100 of 100 auto-kits the same twice in either order, every step lifting and the best of what joins; 20 of 20 foreign pools never picked another key’s card, another business’s or the DIGI itself |
| P2 | Every raid boss and every world boss of the drop’s admission record stands in exactly one chapter, the chapters in order of what they have left; and across 1,000 seeded receipt sets every chapter reads as cleared exactly when every boss in it has fallen, the chapter to play is the first not cleared, and the campaign reads the same with its receipts in either order. | held | 6 chapters holding 8 raid bosses and 6 world bosses, each once, least left first; 1000 of 1000 receipt sets read exactly as their bosses fell, 1000 the same in either order |
| P3 | Every auto-kit measures again exactly what it says: the DIGI kitted with the nodes it hands over scores its stated GATE, and alone its stated starting GATE. | held | 100 of 100 auto-kits measure again exactly what they said |
| Q1 | Of the auto-kits that lift their DIGI by at least 0.005 on GATE (out of fold), at least 80% also lift it on TEST, the cases nothing here selects on. | held | 97 of 97 auto-kits that lifted GATE by 0.005 or more also lifted TEST (100%) |
| Q2 | Over the auto-kits of two nodes or more, the median TEST lift with every node is at least the median TEST lift with its first node alone: the nodes chosen after the first do not, typically, give back on TEST what the first one gained. | held | 76 auto-kits of two nodes or more: median TEST lift 0.080748 with every node, 0.075464 with the first alone |
| Q3 | At least 70% of the auto-kits score at least as well on TEST as a seeded random kit of the same size from the same collection: the kit is chosen by measurement, not luck. | held | 83 of 99 auto-kits scored at least a seeded random kit of the same size on TEST (83.8%) |
| **Organ 12. A duel watched case by case; cups: 3 of 5 held** | | | |
| P1 | Every one of the 100 duels replays to the very same receipt; its cases, laid out, give back the receipt’s two AUCs exactly; and each side calls exactly as many yeses as the batch holds real yeses. | held | 100 of 100 duels replayed to the very same receipt, their cases giving back its AUCs, each side calling exactly as many yeses as the batch held |
| P2 | On every case of every replayed duel, each fielded mind’s read-back gives the very score the duel used for it, and for every mind of one department the weights of its rules that fired sum to that score. | held | 19584 of 19584 read-backs gave the very score the duel used; 19584 of 19584 minds of one department had their fired rules sum to it |
| P3 | Across the 1,000 receipt sets every bracket plays out the same however its entrants are listed; every decided match is decided by the first receipt, in order, naming exactly its two cards that is not a draw; no match is decided while a side of it is open; a champion is named exactly when the final is decided, its title practice exactly when a deciding duel was one owner against itself; and all 5 real brackets play out to a champion that is no practice champion. | **FAILED** | 1000 of 1000 receipt sets played out the same however entered; 1000 decided every match only by the first decisive receipt of exactly its two cards; 1000 never decided a match with a side open; 1000 named a champion exactly when the final was decided; 3 of 5 real brackets played to a champion |
| Q1 | In at least 80% of the decided duels whose sides called different numbers of cases right, the side that called more right also has the higher AUC: the watched-back tally agrees with the receipt. | held | 63 of 73 decided duels whose sides called different numbers of cases right were won by the side with more right (86.3%) |
| Q2 | In the 5 real brackets, the card with the higher declared GATE AUC wins at least 60% of the matches between cards of different declared AUC: the arena’s 64 cases reflect the score a card was proven on. | **FAILED** | 17 of 29 bracket matches were won by the card with the higher declared GATE AUC (58.6%) |
| **Organ 13. The tie rule: 4 of 4 held** | | | |
| P1 | Across the 1,000 receipt sets every bracket plays out the same however its entrants are listed; every decided match is decided by the first receipt, in order, naming exactly its two cards that is not a draw when it comes before their third draw, and otherwise by the tie rule at their third draw, for the higher seed; no match is decided while a side of it is open; a champion is named exactly when the final is decided; and the tie rule settles at least one match. | held | 1000 of 1000 receipt sets played out the same however entered; 1000 decided every match by its first decisive receipt before the third draw, or by the tie rule at the third draw to the higher seed; 1000 never decided a match with a side open; 1000 named a champion exactly when the final was decided; the tie rule settled 201 of 976 decided matches |
| P2 | All 5 real brackets play out to a champion that is no practice champion, every decided match by that rule, and no match needing more than 3 duels. | held | 5 of 5 real brackets played out to a champion that is no practice champion, every match by the rule and within 3 duels |
| Q1 | At least 80% of the matches in the 5 real brackets are decided by a duel rather than the tie rule: the arena tells most cards apart, and the tie rule is the exception. | held | 35 of 35 real matches were decided by a duel, not the tie rule (100%) |
| Q2 | In the 5 real brackets, the card with the higher declared GATE AUC wins at least 60% of the matches between cards of different declared AUC (organ 12 made this prediction and missed at 58.6%; it is made again here on new brackets, not dropped). | held | 25 of 35 bracket matches were won by the card with the higher declared GATE AUC (71.4%) |
| **Organ 14. Asked in words, a card answers from its rules or not at all: 5 of 5 held** | | | |
| P1 | Every one of the 30 GATE rows said in words, asked of each of the 10 cards of every business, is answered from the rules: read back exactly on every column the rules read, and answered with the very label, score and fired rules the mind itself gives for that row. Nothing is added and nothing is changed. | held | 1500 of 1500 GATE rows said in words, asked of 50 cards of 5 businesses, were read back exactly on every column the rules read and answered with the mind’s own label, score and fired rules |
| P2 | Every question with a value its rules read left out abstains, naming exactly the columns missing; every question with one of them said twice differently abstains; and every one of the 25 off-topic questions abstains. None of them gets a yes or a no. | held | 1500 of 1500 questions with a value its rules read left out abstained naming exactly what was missing; 1500 of 1500 with one said twice differently abstained; 1250 of 1250 off-topic questions abstained |
| P3 | Every question asked twice gets the very same receipt, and every question a card offers to be asked is answered. | held | 1500 of 1500 questions asked twice gave the very same receipt; 150 of 150 of the questions each card offers were answered |
| Q1 | At least 99% of the rows said with other words (any of a column’s phrases, any of a level’s) in another order are still read back exactly and answered as P1. | held | 1500 of 1500 rows said with other words in another order were read back exactly (100%) |
| Q2 | At least 95% of the questions that only name a column (what is it, tell me about it) abstain: naming a column is not asking about a case. | held | 1800 of 1800 questions that only name a column abstained (100%) |
| **Organ 15. Guilds stand exactly as their members signed: 5 of 5 held** | | | |
| P1 | Every guild of at most twelve standing members holds exactly the keys whose highest clean-numbered statement is a join (a number signed two different ways is clean for neither), in the order of their keys, and refuses every attack with its reason; every guild with more than twelve standing is refused, saying how many stand. | held | 379 of 379 guilds stood exactly as the keys signed, every one of their 1895 attacks refused with its reason; 21 of 21 guilds past twelve were refused |
| P2 | Every guild is the very same in three orders of its statements. | held | 379 of 379 guilds were the very same in three orders of their statements |
| P3 | Every member’s estate in every guild draws to exactly the picture of the estate it signed; every honest member’s drop cards match the drop; and every member who signed a drop card with a wrong department is caught by the drop. | held | 379 of 379 guilds drew every member’s estate exactly as it signed it; 379 had every honest member’s drop cards match the drop; 274 of 274 members who signed a drop card wrongly were caught by the drop |
| Q1 | A guild of twelve members is read, every signature checked, in a median under 2,000 ms on the machine that measures it. | held | a guild of twelve was read in a median 16 ms (24 guilds of twelve timed) |
| Q2 | A member with twenty drop cards signs a join whose code, as a player copies it, is under 6,000 characters. | held | a member with twenty drop cards signs a code of at most 3512 characters (20 codes) |
| **Organ 16. Combos, and a team shrunk into one card: 8 of 9 held** | | | |
| P1 | Every one of the 80 builds measures, and measures again to the very same receipt by a second key’s signed re-run with its cards in reverse order and a card of another business among them, and by a third; its fielding keeps the rule: one part per set of departments, the best GATE fielding it (ties to the lower card id), every benched part named with its reason. | held | 80 of 80 builds measured again to the very same receipt by two keys (once reversed, with a card of another business among them), every fielding by the rule |
| P2 | Every receipt says exactly what its fielded parts give, worked out again in the measuring tool: its GATE is the out-of-fold judge over the fielded parts’ GATE columns, its best part the largest of their own, its lift the difference, its verdict the sealed cut (a combo at +0.005, an anti-combo at −0.005, one fielded part plain), its name the fielded titles in field order, every part’s contribution the build with it less without it. | held | 80 of 80 receipts say exactly what their fielded parts give, worked out again apart from the kernel: GATE, best part, lift, verdict, name, every part’s contribution |
| P3 | Every one of the 80 receipts is proven by its two keys’ signed re-runs, the first named as finder; and for every one, a set of re-runs holding the first key twice, a forged signature and two re-runs of another receipt proves nothing, each named. | held | 80 of 80 proven by the two keys, the first named the finder; 80 of 80 attack sets (a key twice, a forged signature, two re-runs of another receipt) proved nothing and were each named |
| P4 | Every one of the 20 shrinks checks deeply here (the search re-run on the teacher’s answers finds the student it carries), its student scores its stated GATE re-expressed on the true answers, it is kept exactly when its GATE is at least 0.002 above its best source’s, its control is the very same search seed, and every kept student at or over 0.6 is a card’s genome. | held | 20 of 20 shrinks checked deeply (the search on the teacher’s answers finds the student), the student scoring its stated GATE, kept exactly by the 0.002 rule, its control the very same seed, and a kept student a card’s genome |
| Q1 | Of the builds that are combos on GATE, at least 80% also beat their best part on TEST, the cases nothing here selects on. | held | 61 of 68 combos found on GATE also beat their best part on TEST (89.7%) |
| Q2 | Over the combos, the median TEST lift is at least half the median GATE lift: a combo keeps most of what it shows on GATE. | held | 68 combos: median lift 0.028471 on GATE, 0.015616 on TEST |
| Q3 | Of the kept students, at least 70% also beat their best source on TEST. | held | 3 of 4 kept students also beat their best source on TEST (75%) |
| Q4 | In at least half of the shrinks, the student taught by its build scores at least as well on TEST as the very same search run on the true answers. | **FAILED** | 2 of 20 students taught by their build scored at least the same search on the true answers on TEST (10%) |
| Q5 | At least one shrink in five keeps its student. | held | 4 of 20 shrinks kept their student (20%) |
| **Organ 17. The hero: rules first, memory next, your own key last: 7 of 7 held** | | | |
| P1 | All 120 heroes are crowned and check, each saying exactly the owner, card, business, theme, what it may do (talk first, in order) and limit it was crowned with; and every one of each hero’s 15 tampered copies (six fields each changed and left stale, the same six changed, rehashed and signed by another key in the owner’s name, the signature dropped, one signature character changed, the kind changed) is refused: 1,800 of 1,800. | held | 120 of 120 heroes crowned, 120 checked exactly as crowned; 1800 of 1800 tampered copies refused |
| P2 | For every hero, its opening is the very same bytes built three times; built with another memory it changes exactly when its pass lets it share what it remembers; and a page grown with turns() keeps every earlier message, the very same objects, at each of 20 questions, and starts a fresh page on the 21st. | held | 120 of 120 heroes: the same opening three times, moved by memory exactly when shared (60 share), a page that only grew for 20 questions and started fresh on the 21st |
| P3 | For every hero, a pass that may use a key with a seeded limit, walked with 50 seeded question costs: every question goes to the key exactly when the total so far plus its cost stays within the limit (worked out again in the measuring tool, apart from the kernel), and is refused otherwise; the total never passes the limit. | held | 120 of 120 limit walls: every one of 50 questions routed to the key exactly when it fit, the total never past the limit (0 mismatches) |
| P4 | For every hero, every question its card’s talker offers and answers from its rules is routed to the rules, never to the key, even with a key ready and its limit untouched; and each of five questions off every business (the weather, a poem, a recipe, a leaking tap, a world cup) is not answered by the rules and is routed to the key. | held | 120 of 120 heroes: 360 of 360 questions their rules answer routed to the rules; 600 of 600 off-business questions routed to the key |
| Q1 | On [a 7B model] on this machine, reading a hero’s opening again with another question (warm) takes at least 75% less time than reading it the first time (cold), at the median of the 10 heroes’ two warm reads against their cold reads; the 10 controls (an opening never read before) save less than 25% against cold; and kar-foldcycle’s verdict kernel says WIN. | held | [a 7B model]: cold 108465.5 ms, warm 2833 ms (97% less), controls 110034 ms (-1% against cold); kar-foldcycle says WIN |
| Q2 | The same on [a 1B model]: warm at least 75% faster than cold at the median, controls under 25%, and WIN. | held | [a 1B model]: cold 25871 ms, warm 786.5 ms (97% less), controls 27025 ms (-4% against cold); kar-foldcycle says WIN |
| Q3 | Every one of the 120 openings is at least 512 tokens by the game’s own counter (characters ÷ 4), the least Anthropic’s newest models cache; and every timed cold read (an opening and a short question) is at least 512 prompt tokens on [a 7B model]’s own tokenizer. | held | 120 of 120 openings at least 512 tokens by the game’s counter (smallest 656); cold reads on [a 7B model]: 664, 748, 718, 771, 691, 729, 689, 708, 672, 703 tokens |
| **Organ 18. A hundred tools, each a card only if its tests passed: 7 of 7 held** | | | |
| P1 | All 100 builds of the socket record are Hands cards; every card’s live page is https://sjgant80-hub.github.io/ and its own name, and answered 200 in the record; every card’s line is said in the game’s words (worked out again the same, no bracket left, no word the copy gate refuses); and PixelWhisperer paints every card’s face, without a refusal, in every one of its themes. | held | 100 of 100 builds made cards; 100 live pages at their own address answered 200; 100 lines in the game’s words; 100 faces painted in all 5 themes |
| P2 | A card is gear exactly when its kard checks with the socket’s own checker and its tests passed on GitHub: for all 100 cards the kernel’s answer equals the measuring tool’s own reading of the runs (written apart from the kernel and the socket), and the tests’ verdict equals the record’s own; every gear card’s proof is a run of its own commit that succeeded, and no other card carries a proof. | held | 100 of 100 cards gear exactly as this tool reads the runs; 100 verdicts as the record’s own; 100 proofs right (a run of its own that succeeded on every gear card, none on the rest) |
| P3 | Every card holds against six tampered copies of its row: a failed run added, or its runs emptied, leaves it not gear and says why; another build’s kard, its kard with fits flipped, its live page moved off the estate, or a line that is only a brand is refused: 600 of 600. | held | 600 of 600 tampered rows held: a failed run added 100, runs emptied 100, another build’s kard 100, fits flipped 100, page moved 100, a line only a brand 100 |
| Q1 | At least 70 of the 100 cards are gear. | held | 75 of 100 cards are gear |
| Q2 | Every one of the 11 kinds of tool holds at least one gear card. | held | 11 kinds of tool; AI you own 7/10; CRM and sales 2/7; Accounting and tax 11/13; Legal 11/14; Health and care 9/9; Insurance, mortgages and advice 7/10; HR and recruitment 8/8; Property and trades 4/5; Office, notes and design 7/9; Files, identity and security 5/8; Bookings, forms and marketing 4/7 |
| Q3 | Of the builds among the 100 that mint-an-app’s records of 10 October list as tested apps (mintable, works or proven), at least 90% are gear in the socket record of 25 October. | held | 47 of the 48 builds mint-an-app’s records of 10 October list as tested apps are gear on 25 October (98%) |
| Q4 | Every card that fits all five studs is gear. | held | 63 of the 63 cards that fit every stud are gear |

## The gate

*Tests prove nothing until something breaks them. The gate breaks every rule file on purpose.*

- **1,900 of 1,900** planted faults caught
- **45** rule files, every one clean
- **0** faults let through or excused

- **How.** One comparison, one and, one plus-one at a time is turned round, and the tests must fail
- **Where.** On GitHub’s machines, on the very bytes this game runs
- **The run.** [52471698718](https://github.com/sjgant80-hub/kardlings/actions/runs/52471698718), finished 29 December 2026
- **The gate itself** is pinned to one commit of a public repository, byte for byte
- **Junk.** A damaged file, card or receipt is refused in words. In the 15 newest rule files, every function is handed junk in every seat and must answer

### Order of work

1. The prediction and the measuring code are committed
2. The measurement runs and its record is committed
3. A judge, sealed in step 1, reads the record and rules
4. GitHub checks the order from the history, and judges again, on every change

### Limits

- **One narrow job each.** A card answers one yes-or-no question about one kind of record
- **Yesterday’s records.** A card knows what its rows knew. New rows can differ: score them and see
- **Small minds.** Six rules cannot say everything. That is why teams win
- **The arena’s rivals are played by the page**, and it says so
- **One laptop.** The timings are from one machine

## Sources and credits

### Credits

- **Powered by the Konomi architecture, created by Thomas Frumkin.**
- **DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.**
- Four of his papers stand behind the rules here: Dual-Map Ethical Reasoning, The Laws of Entropy-Time, Dream State Architecture, NEXUS
- Card faces, bosses and sigils: PixelWhisperer
- Made by AI-Native Solutions. MIT licence

### Records

- IBM Telco Customer Churn sample. Apache-2.0
- Online Shoppers Purchasing Intention, DOI 10.24432/C5F88Q. CC BY 4.0
- Bank Marketing, UCI Machine Learning Repository, DOI 10.24432/C5K306. CC BY 4.0
- Adult, UCI Machine Learning Repository, DOI 10.24432/C5XW20. CC BY 4.0
- Diabetes 130-US Hospitals for Years 1999–2008, UCI Machine Learning Repository, DOI 10.24432/C5230J. CC BY 4.0
- Default of Credit Card Clients, UCI Machine Learning Repository, DOI 10.24432/C55S3H. CC BY 4.0

### Method

- Area under the ROC curve: Hanley and McNeil, Radiology 143, 1982
- Stacked regressions, with weights that are never negative: Breiman, Machine Learning 24, 1996
- Mutation testing: DeMillo, Lipton and Sayward, Computer 11, 1978
- Ratings: Elo’s rule, as src/arena.mjs applies it

### Check it yourself

- Play: [sjgant80-hub.github.io/kardlings/](https://sjgant80-hub.github.io/kardlings/)
- Code, records and seals: [github.com/sjgant80-hub/kardlings](https://github.com/sjgant80-hub/kardlings)
- The tests: `node --test test/*.test.mjs`
- One organ: `node tools/judge-10.mjs --check`
- The gate: `node witness-all.mjs`
- This paper: `node tools/make-docs.mjs --check`
