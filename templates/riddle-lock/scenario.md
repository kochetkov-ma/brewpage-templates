---
source_sha256: 7c5d70e491e9bacab630134a00920aa02b27a9b8e4e5514e40c8d9096a740df7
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
| 1 | Open the page, look for three seconds, look away. | You remember a riddle and a closed lock, and you know where the answer goes. Unlock is the only filled button. | "Can you crack it?", a closed lock, the riddle in slanted letters and right below it the field "Your answer". Only Unlock was filled. At 1280 px faint keys, bulbs and puzzle pieces stood on both sides of the card; in the dark all of it in light violet on near black. |
| 2 | Type "piano" and press Unlock. | The lock shakes. The reply stands right below the field and sounds friendly. The Unlock button keeps its width while it checks. Your answer is selected, so the next one replaces it. | The lock jerked left and right between two small brown marks. "Not quite. Try again." stood right below the field. Unlock showed three dots in place of its key and stayed 121 px wide. "piano" was selected and the next word took its place. |
| 3 | Type "it's a keybord" and press Enter. | It feels warmer than step 2: the lock nearly opens instead of shaking, and "So close! Check the spelling." has a colour of its own. | The lock tilted and its shackle sprang up for a moment, then closed. "So close! Check the spelling." was bold and brown, amber in the dark, while the reply of step 2 had the plain text colour. |
| 4 | Type "computer" and press Enter. | A hint appears under the reply. It helps, but does not give the answer away. The card may grow, the field stays under your finger. | "Hint: you probably used one today." came below "Not quite. Try again." and points at the thing without naming it. The card grew by one line at its lower end, the field did not move. |
| 5 | Empty the field and press Unlock. | "Type an answer first." takes the place of the old reply, the hint stays, nothing moves, and the cursor is in the field. Your tries stay at 3. | "Type an answer first." on a yellow strip, brown in the dark, stood where the old reply was, the hint below it. Nothing moved, the cursor was in the empty field, "Your tries: 3" as before. |
| 6 | Type "key" without sending it, then reload. | "key" is still in the field, the hint you earned and your 3 tries are still there. | "key" was in the field, the hint below it and "Your tries: 3" beside "Nobody has cracked it yet". The old reply was gone, so the card was one line shorter. |
| 7 | Type "it's a key board", in two words, and press Unlock. | A key slides in and turns, then the lock opens with confetti, all within two seconds. The number of solvers changes with the lock, not before. "Unlocked!" and your place are the first things you read. | A key came in from the left and turned, the shackle sprang open, confetti flew and the card turned green, all in less than two seconds. "1 person cracked it" appeared together with the open lock. "Unlocked!" and a big "#1" caught the eye first. |
| 8 | Reload. | The lock is open at once, without key and confetti. Your place, the answer and the line about the server are still there. The number of solvers and your 4 tries come together, and nothing moves when they arrive. | The lock was open from the first picture, no key and no confetti. "#1", the answer and the line about the server were there. With the numbers held back, "1 person cracked it" and "Your tries: 4" came together later and nothing moved by a pixel. |
| 9 | Become a second visitor and solve it at the first try. | You are #2 from the first moment, and a small "+1" rises beside the number of solvers, clear of every text, without moving anything. | "You're #2 to crack it." from the first moment it could be read. A small green "+1" rose left of "2 people cracked it", in the empty part of the card, and faded; it touched no text and moved nothing. |
| 10 | Become the author and solve it too. Press Remove on your own row, the top one, and wait five seconds. Then go offline, press Remove and "Sure?". Go online and do the same again. | The strip at the top and the block "Solvers" clearly do not belong to the visitors' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of solvers drops by exactly one and your own lock is closed again. | A filled strip at the top and a framed block "Only you" with three solvers. Remove became a filled "Sure?" of the same width and was Remove again after 4 seconds. Offline "Couldn't reach BrewPage. Check your connection and try again." stood in the top row, in sight. Online the row went, 3 people became 2, the lock was closed with an empty field, and "Removed." stood below the list; at 1280 by 800 px one has to scroll a little to see it. |
| 11 | Become a new visitor and open the "Framed" address. | At 375 px the riddle, the field and Unlock are visible without scrolling, and nothing looks squeezed. | At 375 px the field and Unlock ended at 284 and the number of solvers at 340 of 640 px, nothing squeezed. At 1280 px the whole page fitted into the frame. Dark the same. |
