# The game, read and played cold, 28 December 2026

Two walks before release: one by looking, pressing and measuring; one by eight readers who had never seen it.

## Found by looking at every screen

`tools/play-check.mjs` presses the game in Chrome at 1280 × 720, 390 × 844, 390 × 664 and 360 × 640. Its pictures were then
looked at one by one.

| Found | Now |
|---|---|
| The hand that shows a move waved on after you had moved, and over open panels | It goes the moment you do anything of your own |
| The same hand pointed at the old place after the window changed size | It goes, and comes back where things are |
| A refusal could be written behind the panel that caused it | Messages stand in front of everything |
| The end of a match was cut off on a small phone | It fits all four sizes, and the check measures it |
| Nothing on the board said how you win | “Hold 2 of 3 lanes to win”, under the question, all match |
| The end table said “64.5 → 59.2” and not what that was | Its head says: on the card → here |
| It showed six of seven cards and did not say so | “6 of your 7 cards” |
| A card levelled or kitted in mid-match changed its number in your hand | The match keeps the card it was dealt, and says so |
| A collection of one card sat in a panel made for twelve | The panel takes the width its cards need |
| Four things the old page could do had no button | Shrink kit, Train all, strikes inside the guild’s code, Install |

## Eight readers

Each was given what 24 screens and the brochure say, and nothing else, and asked what was unclear and whether they would
use it. They are a small model running on this machine, one reader at a time. A small model misses what is in front of it,
so every point was checked against the page before anything was built.

| Reader | Points | What was real, and what was done |
|---|---|---|
| A card player | 4 | How to win was not on the board: it is now. The end table had no head: it has one. “Higher than 79 of every 100” said of what: reworded |
| A newcomer who does not play games | 6 | How to play was written for people who already knew: it is eight new lines, starting from the question |
| CEO | 8 | “Not fully blind” was never explained: the words are now a button that opens Proof, and Proof says what blind means. Seven were already answered |
| CFO | 4 | How rows are cleared, and what “the purpose” is in an impact assessment: both are steps now. Two were already answered |
| COO | 8 | Other places and other devices: “One card, a whole team”. Seven were already answered |
| CISO | 3 | How to stop using it, what a duel is won by, and what happens to a card someone has altered: all three are in plain words now |
| Data protection officer | 4 | Whose the 7,043 customers are, which nine characteristics are looked for, how “the middle card” is picked: all three are said. The fourth was the CISO’s |
| A salesperson with a sheet of quotes | 8 | What the big number is out of, what the arrows beside a rule mean, why a ready-made question says “over 30”, and what “62 of 67 searches” was: all four are said where they are shown. The other four were the same questions of other lines |

45 points; every one was checked. What they had in common: the page showed a number or a mark and trusted the reader to
know its scale.

## A player who comes back

The old page was visited and played in one Chrome until it held a key and two cards; then the new game was put at the same
address. It was up on the first open, with the same key and the same two cards. Its offline copy took over from the old one,
and with the network off it opened and played.

## Found while answering them

| Found | Now |
|---|---|
| How to play said “real people”. The phone company is IBM’s own sample, and [IBM calls the company fictional](https://community.ibm.com/community/user/businessanalytics/blogs/steven-macko/2019/07/11/telco-customer-churn-1113) | “Public records” and “cases” everywhere. The white paper says which five sets were recorded from life, and the brochure leans on those |
| The campaign was too hard. Played whole in Node, 200 runs a player, 22% were won by following every hint and 15% by playing the dearest card: near-even matches cost hearts, and cards were chosen by their own number when the boss asks for a joined one | A lost match is dealt again against a rival one level easier, the cards on offer get better with every stop, and every choice shows what your party would score with it. Over 300 runs each: 220 won (73%) with the hint, 158 (53%) with the dearest card (`data/game/balance.json`) |
| A tap on End turn could be lost. The finger went down and up on the button, and Chrome never sent the click: twice in about 360 taps | A press that starts and ends on a button counts, whether or not the browser says so, and counts once. The check loses a click on purpose, and delays another |
| The browser driver behind the checks left its throwaway profiles on the disk | It asks Chrome to leave, waits for it, clears the profile, and says so if it cannot |

