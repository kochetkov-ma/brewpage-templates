---
source_sha256: 90921c2abd1dae786d816cab1b3fc5895a9ee2b79946b96be061acfd2c1f68fd
manual: passed
---

# Riddle lock: manual scenario

The browser test proves that answers are checked and places are kept. These steps judge what it cannot: look, feel, wording and fun.

## Setup

1. `node tests/fixtures.js riddle-lock` starts the page and its server code with no solvers and prints the addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You remember a riddle and a closed lock, and you know where the answer goes. Unlock is the only filled button. | 'Can you crack it?' above a closed lock and the riddle 'I have keys but open no locks...', the field 'Your answer' right below it. Unlock is the only filled button. At 1280 px faint keys, bulbs and puzzle pieces stand beside the card; dark the same in violet on near black. |
| 2 | Type "piano" and press Unlock. | The lock shakes. The reply stands right below the field and sounds friendly. The Unlock button keeps its width while it checks. Your answer is selected, so the next one replaces it. | The lock shook between two small marks. 'Not quite. Try again.' stood right under the field, Unlock kept its width, 'piano' stayed selected and the next word replaced it. 'Your tries: 1' appeared beside 'Nobody has cracked it yet'. |
| 3 | Type "it's a keybord" and press Enter. | It feels warmer than step 2: the lock nearly opens instead of shaking, and "So close! Check the spelling." has a colour of its own. | The shackle sprang up and fell back, without a shake. 'So close! Check the spelling.' stood in bold brown, in dark in amber, against the plain colour of step 2. |
| 4 | Type "computer" and press Enter. | A hint appears under the reply. It helps, but does not give the answer away. The card may grow, the field stays under your finger. | Below 'Not quite. Try again.' came 'Hint: you probably used one today.', which points at the thing without naming it. The card grew by one line at the bottom, the field stayed on the same spot. |
| 5 | Empty the field and press Unlock. | "Type an answer first." takes the place of the old reply, the hint stays, nothing moves, and the cursor is in the field. Your tries stay at 3. | 'Type an answer first.' in a yellow mark took the place of the old reply, the hint stayed, nothing moved to the pixel, the cursor stood in the empty field and it still said 'Your tries: 3'. |
| 6 | Type "key" without sending it, then reload. | "key" is still in the field, the hint you earned and your 3 tries are still there. | 'key' was still in the field, below it the hint alone and 'Your tries: 3'. The card is one line shorter than before, as the old reply is gone. |
| 7 | Type "it's a key board", in two words, and press Unlock. | A key slides in and turns, then the lock opens with confetti, all within two seconds. The number of solvers changes with the lock, not before. "Unlocked!" and your place are the first things you read. | The key slid into the lock from the left and turned, the shackle sprang open with confetti and the card turned green, all in about one and a half seconds. '1 person cracked it' came with the open lock and not before. 'Unlocked!' and a large '#1' are what the eye meets first. |
| 8 | Reload. | The lock is open at once, without key and confetti. Your place, the answer and the line about the server are still there. The number of solvers and your 4 tries come together, and nothing moves when they arrive. | Open lock at once, no key, no confetti. 'You're #1 to crack it.', 'The answer: a keyboard', '1 person cracked it', 'Your tries: 4' and 'Answers are checked on a server by Brew Lambda, not in this page's code.' were there, and the card did not move. |
| 9 | Become a second visitor and solve it at the first try. | You are #2 from the first moment, and a small "+1" rises beside the number of solvers, clear of every text, without moving anything. | 'You're #2 to crack it.' from the first moment. '+1' rose left of '2 people cracked it' in the empty part of the card, touched no text and moved nothing; 'Your tries: 1'. |
| 10 | Become the author and solve it too. Press Remove on your own row, the top one, and wait five seconds. Then go offline, press Remove and "Sure?". Go online and do the same again. | The strip at the top and the block "Solvers" clearly do not belong to the visitors' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of solvers drops by exactly one and your own lock is closed again. | The filled strip and the framed block 'Only you' stand apart from the riddle. Remove became a filled 'Sure?' of the same width and was Remove again after five seconds. Offline 'Couldn't reach BrewPage. Check your connection and try again.' stood in the pressed row. Online the row went, 3 people became 2, the lock was closed and the field empty. 'Removed.' stands below the list; at 1280 by 800 px that is just under the window edge. |
| 11 | Become a new visitor and open the "Framed" address. | At 375 px the riddle, the field and Unlock are visible without scrolling, and nothing looks squeezed. | At 375 px riddle, field and Unlock ended after 284 of 640 px and the number of solvers after 341, nothing cut or squeezed. At 1280 px the whole page fits the frame as well; dark the same. |
