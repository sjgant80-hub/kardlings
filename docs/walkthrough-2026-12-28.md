# The game, read and played cold, 28 December 2026

Two walks before release: one by looking, pressing and measuring; one by eight readers who had never seen it.

## Found by looking at every screen

`tools/play-check.mjs` presses the game in Chrome at 1280 × 720 and 1280 × 590, on a tablet of 768 × 1024, on phones of 390 × 844, 390 × 664 and 360 × 640, and on their
side at 844 × 390, 667 × 375 and 780 × 304. Its pictures were then looked at one by one.

| Found | Now |
|---|---|
| The hand that shows a move waved on after you had moved, and over open panels | It goes the moment you do anything of your own |
| The same hand pointed at the old place after the window changed size | It goes, and comes back where things are |
| A refusal could be written behind the panel that caused it | Messages stand in front of everything |
| The end of a match was cut off on a small phone | It fits every size, and the check measures it |
| Nothing on the board said how you win | “Hold 2 of 3 lanes to win”, under the question, all match |
| The end table said “64.5 → 59.2” and not what that was | Its head says: on the card → here |
| It showed six of seven cards and did not say so | “6 of your 7 cards” |
| A card levelled or kitted in mid-match changed its number in your hand | The match keeps the card it was dealt, and says so |
| A collection of one card sat in a panel made for twelve | The panel takes the width its cards need |
| Four things the old page could do had no button | Shrink kit, Level all up, strikes inside the guild’s code, Install |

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

Then the new game was played on a second day, on a second device, in a second tab, by two people in one browser, and a card
of a player’s own sheet was given to a friend. Each of these lost something, and each was run again on the repair. The check
does all of them now (`tools/play-check.mjs --only stays,release`).

| What a player does | What happened | Now |
|---|---|---|
| Saves the key file on a later day | The key was kept locked, so a new one was made and every card signed over to it. The kit and the app were gone, and each card was one entry nearer the 40 its life can hold | The same key and the same file. Saving signs nothing |
| Does it with a card whose life is full | Refused half way: two of six cards already belonged to a key nobody had | New skins stop ten entries short, the last entry is kept for a gift, and nothing can stop half way |
| Closes the tab in the middle of it | 7 of 12 cards were left | Every card is there |
| Opens the file on a new device | 5 of 6 cards, no kit, no app, no hero, none of 41 matches. The card of their own sheet was refused, because its sheet was elsewhere | All six and all the rest. That card shows the number its player signed, scores sheets, and wakes when its sheet is dropped there, at the same number |
| Opens it where somebody has already played | That player’s three cards vanished | Both are kept. Go on as either, or sign the cards of one over to the other |
| Is given a card signed to the key they had on the first day | It opened for nobody | It is theirs |
| Has the game open in two tabs | One wrote over the other: two of four cards and a campaign gone | One tab plays, the one you look at. The other stands still, says so, and reads what was won before it goes on |
| Gives a friend a levelled card of their own sheet | Refused by the friend’s game, with its rows and without, when it had already left the giver | With its rows it is the friend’s to play. Without them it scores sheets, at the number its giver signed |
| Loses the picture of a card they gave away | Nobody could make it again | “Given away”, on the cards page, saves it again |
| Comes back after a release, on a slow line | The offline copy handed old files to the new page, and the game did not start | A page and its files are always of one version. The browser refuses any other, and the page opens itself again |
| Keeps another app of the same address for offline use | Each release of this game cleared it away | It clears its own older copies only |

## Found while answering them

| Found | Now |
|---|---|
| New skin changed the name of a card’s look and not its picture | It is painted again wherever it is shown. The check compares the two pictures |
| In the middle of a campaign the menu said “stop NaN of 7” | “Stop 1 of 7”, and the check reads it as the run goes on |
| A ranked match that began in one month and ended in the next was filed under the new month, against a rival of the old one, and the ladder left it out | It counts in its rival’s month. The check turns the month in the middle of a match |
| On a device whose clock is behind, the proof page called every rule file different from the gate’s | It compares them whatever the clock says: checked at today and two years slow |
| The cards page did not say which of your cards come to a match | ● marks them, five at most, and ★ those you pinned |
| How to play said “real people”. The phone company is IBM’s own sample, and [IBM calls the company fictional](https://community.ibm.com/community/user/businessanalytics/blogs/steven-macko/2019/07/11/telco-customer-churn-1113) | “Public records” and “cases” everywhere. The white paper says which five sets were recorded from life, and the brochure leans on those |
| The campaign was too hard. Played whole in Node, 200 runs a player, 22% were won by following every hint and 15% by playing the dearest card: near-even matches cost hearts, and cards were chosen by their own number when the boss asks for a joined one | A lost match is dealt again against a rival one level easier, the cards on offer get better with every stop, and every choice shows what your party would score with it. Over 300 runs each: 211 won (70%) with the hint, 148 (49%) with the dearest card (`data/game/balance.json`) |
| The more cards you had won, the more campaigns you lost. A match took your five strongest, which all cost 6, so the deck filled with cards you could not play early. 25 players through eight campaigns each on the phone company: 19 won their first, 5 their eighth. The odds above never showed it: that player began every run with no cards | Your strongest still come, two of a cost at most, so a deck keeps its shape, and the cards page says so. The same 25 players: 19 won their first, 20 their eighth, 168 of the 200 runs against 92. Over all five businesses, 45 of 60 first runs and 335 of 420 later ones |
| The campaign’s boss had two numbers: 82.0 on its card, 81.8 beside it. The card is the strongest of the drop; the other number was the best of the searches that opened that business | One number, the one on the card, and a party must beat it. A world boss wears the crest of its business and says how its bar was set. The check reads both |
| The boss’s own card could be offered on the way to it, and then stood in the party that struck it | The boss is the strongest card you do not hold. No stop and no prize offers it: beat it, and you can take it |
| A fused card had two numbers: announced at 82.2, with 82.3 on its face. Its birth is decided by one way of joining two minds, its face by another | The game shows the number on the face, everywhere. The sealed rule still decides what is born |
| A strike gave three cards “−0.0”, and said two more “added nothing”, which nobody had measured | It lists the cards that moved the score. Of the others it says what is so: a stronger card of their department went instead, or another card knows the same |
| One card striking alone scored 80.4 with 80.6 on its face, and no word of why | “A card striking alone lands a little under its own number”, where it shows |
| Many people press a button twice. The second press took a card they had never seen, or shut the panel that had just opened | A press is answered once, and a second one in the same place never lands on something new: not on a button, not on the board, not by holding Enter. The check presses everything twice |
| Closing the panel of a finished match left a table with nothing to press | The title comes back |
| On a small phone the cross of five panels stood on what was under it | It has its own room on every panel at every size, and the check measures it |
| On a phone held sideways the credits ran under a button, the rule ran into the first lane, and most panels had to be scrolled | A layout of its own: the lanes take the width there is to spare, the question sits in one strip above them, and every panel fits |
| There, a drag to a far lane was taken for looking through the hand: 9 of 15 lifted the card. A card picked by a tap covered the lane it was meant for | 15 of 15, at five sizes. A picked card stands back from the lanes |
| On any phone, sliding a finger along the hand skipped cards: 3 of 5 came up | All five do |
| Held large, the first and the last card of a hand ran off the edge of an upright phone, the first without its own number. On a laptop the last rule was cut off at the foot, by 12 to 21 points | A card you hold is on the screen whole, measured at eight sizes. The energy and End turn step aside while a card lies over them |
| In a laptop’s window 640 high the boss’s strike ran 21 points over the foot of the screen, and on an upright tablet the three cards of a duel ran off its side | The map gives way to the boss, and the cards take the width there is. Both sizes are in the check |
| With seventeen cards held, a phone on its side listed twelve where eight fit, and fusing offered the first twelve only | Eight to a page there, and the forge turns pages as the collection does, so every card can be chosen |
| A quick second press on a lane could land on the picked card, still on its way back from being read | A picked card is where it is going, not where it was |
| A hero with a long name pushed its question box off the foot of a phone | The talk takes whatever height is left, at every size |
| To a screen reader a card’s button said its number twice and never its name, which is painted on the face | It says the name, what stands under it and the power. The check asks every button in every panel for its words |
| “Now choose a lane” was written across the card you had just picked | It stands at the top edge of the lanes, where you look next |
| On a phone held sideways the hero’s page had its question box below the screen, and the eight failures were lines too thin for a finger | Who it is on the left, the talk and its box on the right. Every line that opens is 24 points high or more |
| Back on an Android phone left the page with a panel open, or in the middle of a match | It closes the panel, or opens the menu. Pressed again it leaves: nobody is held here |
| “Playing it again…” stayed up over a match that had been played, and a card just fused was shown with a blank face | The message goes when the work is done, and a card is painted before it is announced |
| Rules in the records’ own words, which nobody would say: “contacted on a mobile is telephone”, “internet is none or dsl”, “relationship in the household is not not in family”, “repayment status in September > 0 months late” | “Called on a landline”, “no internet, or DSL”, “family role is not ‘not in family’”, “late in September”. A test says every cut of every column and reads it back |
| On the face of a card nearly one rule in four was cut off at the edge: 979 of the 4,280 lines on the thousand cards | None is. The words are shorter, and a line that is still too long is written a little smaller |
| The live page, played through on its first day: the end of a match somebody had sent ran 17 points over the foot of a phone held sideways under its browser’s bars. How long that panel is depends on the match, and the check had only met short ones | Four of your cards are listed there, the one that fell furthest first. The longest end a match can have is built and measured at every size |
| Four cold readers on the finished build. The newcomer: “Which customers leave?” Leave what? The board never said whose records they are | It names the business beside its question: Phone company, Online shop, Bank, Census, Credit cards |
| The player, on How to play: what is the +2.0 beside a rule, and who is “It” in “It says: left”? | The column is headed “points”, and the card is called by its name: “Torvi says: left” |
| The seller: what does Train all do, which level is “A level needs 66.9”, and what coin? | Level all up, beside a card’s own Level up. “The next level needs 66.9”. A coin toss gets 50 |
| On an upright phone “Tap any card to swap it” lay across the energy and behind End turn, and a rival with five cards or more reached into the words | The line has the row to itself while cards may be swapped, and the rival’s hand closes up instead of growing. A check looks at every word, button and card at six phone sizes |
| On the victory screen the three cards to choose from were empty boxes for a moment | They are known from the deal, so they are painted while the last turn is still being played |
| “Your record” showed three dots until every new entry had been through its check: 23 seconds on a laptop with no memory to spare | What is on it is there at once, 0.09 seconds on that same laptop, and new entries are counted in as they pass. “Stop” answers in the same moment, and a page that takes its time counts its seconds |
| The live page in a Chrome in daily use, on a laptop busy with other work: the board had softened itself to 0.71, on a graphics card that was idle. It went by the clock on the wall, which counts a busy processor too: 6 to 15 ms a picture, where the card needed 2 | It asks the card’s own stopwatch, and draws less finely only when the card is at work for half the time or more. A page slowed to an eighth stays sharp; 2560×1440 still settles at 0.84 |
| On that same low screen How to play ran 10 points over, but only for a customer on whom five of the card’s six rules counted | It holds all six, and the check measures it with all six showing |
| A second match chosen while the first was still being dealt, which takes seconds on a busy machine, ended at the title | The later one is dealt, and stays. Leaving in the middle of a deal brings the title once. The check asks for two at once |
| A card chosen from a prize while the drop was still being checked waited with no word | “Checking the seals of 1,000 cards first”, and the card is yours when that is done. What cannot be had leaves the others to choose from |
| When a window had just changed size, the time a picture takes was read from the wrong sheet, and the console complained | It is read from the picture itself |
| A tap on End turn could be lost. The finger went down and up on the button, and Chrome never sent the click: twice in about 360 taps | A press that starts and ends on a button counts, whether or not the browser says so, and counts once. The check loses a click on purpose, and delays another |
| Handed junk on purpose, many functions of the new rule files threw an error, and two never came back: a score that is not a number set the judge counting for ever | Each answers junk with an answer or with words. A test puts junk in every seat of every function of every new rule file |
| A sheet with ten to twenty rare answers: a card of two minds could be left without a number (in 12 of 24 sheets at worst), and with exactly ten no match could be dealt at all | Twelve of each answer are asked for, and every fold is given both answers: 0 of 24, at every size |
| On a machine busy with other work, the first turn could take nine to fifteen seconds. Six workers were loading at once, and the match that plays itself behind the title was dealt before the player’s own | One worker starts, and deals the player’s match first; the rest start when it is on the table. Old and new in turn, seven times each beside other work: 9.3 seconds at worst became 5.5 |
| About two seconds after PLAY the picture stood still for a fifth of a second (187 to 252 ms, four runs in four). The first card faces were being set on canvases of the graphics card, and Chrome stopped to build its programs for them | Faces are set in ordinary memory: no such stop, four runs in four |
| On a machine with no graphics card, Chrome on Windows offers a pretend one, worked by the processor. The game took it and drew 8 to 20 pictures a second, and the plain canvas made for that machine was never used | The pretend card is refused. The plain canvas paints only what has changed: 54 to 60 a second while a card is carried, at four sizes (`data/game/fps.json`) |
| There, a board that fell behind was drawn less finely, and the browser then had to stretch it: 6.4 ms a picture of the browser’s own work became 17.9 | It stays dot for dot with the screen |
| Windows set to 125%: the board came out one dot too tall for its place, and every picture was stretched. 31 a second on that same machine | It takes its size from its place on the screen: 50 a second there |
| A burst of other work on the machine made the board softer, and it stayed so: 0.59 of its sharpness at 1920 × 1080, on a card that draws 126 whole pictures a second there | The card is asked how long a picture takes before the board is softened. It stays sharp with every core of the machine taken |
| A slow card was given half a minute of slow pictures before anything was done | It is asked a second and a half in, and gets a softer board, or the plain canvas, at once |
| A graphics driver that starts again, or a machine that slept, could leave an empty board | The card is asked for again, twice, and then the plain canvas plays on. The check takes the card away three times |
| On a machine that fell behind, the game ran in slow motion: its clock moved 50 ms a picture at most | It keeps the time, up to a quarter of a second a picture |
| “63.4 → 80.2 +16.9”: a change was worked out before it was rounded, and one in four did not add up | A change shown beside two numbers is the second less the first. The check reads every one |
| 159 of the 1,000 cards hold one rule twice, each time with a weight of its own, and showed it as two lines. On 46 of them one line counted for and the other against | One line, its weights added up: “no dependents ×2”. Both are still hearts, and the scored sheet gives it as one reason |
| On a phone, a line that began beside a card had its dot under the card’s edge | It starts beside the card, dot and all |
| The numbers on Proof had no way to their records, and What failed gave each failure one breath | An underlined number opens its record. Each failure is a line that opens on what was sealed, what came out and what was done |
| At the end of a match there was nothing to send but a file | Challenge copies a link. Whoever opens it sees the match checked, watches it, plays the same deal, and both results stand side by side |
| The browser driver behind the checks left its throwaway profiles on the disk | It asks Chrome to leave, waits for it, clears the profile, and says so if it cannot |

