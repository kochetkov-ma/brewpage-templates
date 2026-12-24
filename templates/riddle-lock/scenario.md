---
source_sha256: e67129b6eb27f4d0f4918bc4653a16d136e6c646a8f00c598ae6d24af02a6121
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
| 1 | Open the page, look for three seconds, look away. | You remember a riddle and a closed lock, and you know where the answer goes. Unlock is the only filled button. | What stayed with me: a closed padlock, a riddle about keys, space and rooms, and "Your answer" with Unlock right beside it, the only filled button, violet in light and lilac in dark. At 1280 px pale keys, bulbs and puzzle pieces lie at the sides and stay in the background. |
| 2 | Type "piano" and press Unlock. | The lock shakes. The reply stands right below the field and sounds friendly. The Unlock button keeps its width while it checks. Your answer is selected, so the next one replaces it. | The lock jerked between two orange arcs for about 0.4 s. "Not quite. Try again." stood straight under the field, short and kind. While it checked, three dots took the place of the key on Unlock, 121 px wide before and after. "piano" was marked and the next word replaced it. |
| 3 | Type "it's a keybord" and press Enter. | It feels warmer than step 2: the lock nearly opens instead of shaking, and "So close! Check the spelling." has a colour of its own. | No arcs this time: the lock tilted, its shackle sprang open and fell shut. "So close! Check the spelling." is bold and brown, amber in dark, where the reply before was plain. Clearly warmer, I looked at my typing at once. |
| 4 | Type "computer" and press Enter. | A hint appears under the reply. It helps, but does not give the answer away. The card may grow, the field stays under your finger. | "Hint: you probably used one today." came small and grey under "Not quite. Try again."; it points at everyday things and names none. The card grew 23 px at its lower edge, field and button kept their pixels at both widths. |
| 5 | Empty the field and press Unlock. | "Type an answer first." takes the place of the old reply, the hint stays, nothing moves, and the cursor is in the field. Your tries stay at 3. | "Type an answer first." on a yellow patch (dark brown in dark) stood where "Not quite. Try again." had been. Hint, field, button and card did not move by a pixel, the cursor was in the field, "Your tries: 3" stayed. |
| 6 | Reload. | The hint you earned and your 3 tries are still there. | The field was empty again, "Hint: you probably used one today." and "Your tries: 3" were back under it in all four combinations. |
| 7 | Type "it's a key board", in two words, and press Unlock. | A key slides in and turns, then the lock opens with confetti, all within two seconds. The number of solvers changes with the lock, not before. "Unlocked!" and your place are the first things you read. | A key slid in from the left and turned, the lock sprang open after about 0.6 s, confetti flew out and had faded about 1.2 s after the press. Until then the card is blank below the riddle; "1 person cracked it" with its "+1" faded in together with the open lock. The eye goes to "Unlocked!" and the big "#1" first. |
| 8 | Reload. | The lock is open at once, without key and confetti. Your place, the answer and the line about the server are still there. The number of solvers and your 4 tries come together, and nothing moves when they arrive. | The green card with the open lock, "#1" and "a keyboard" was there at once, no key, no confetti; the line about the server faded in below it. "1 person cracked it" and "Your tries: 4" appeared in one moment, also when I made the number come 0.6 s late, and card, place and answer kept their pixels. |
| 9 | Become a second visitor and solve it at the first try. | You are #2 from the first moment, and a small "+1" rises beside the number of solvers, clear of every text, without moving anything. | "#2" was there from the moment the words faded in, with "Your tries: 1". A small green "+1" rose to the left of "2 people cracked it" in empty space and pushed nothing. |
| 10 | Become the author and solve it too. Go offline and press Remove on your own row, the top one. Go online and press it again at once. | The strip at the top and the block "Solvers" clearly do not belong to the visitors' page. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block and the number of solvers drops by exactly one. | A solid "Author view" strip on top, a framed and tinted "Only you" block at the bottom, neither looks like the riddle. Offline "Couldn't reach BrewPage. Check your connection and try again." stood whole in the row "Solver #3". Online, pressed at once: the row went, 3 people became 2 and stayed 2, "Removed." under the last row; at 1280 px in a window 800 px high I had to scroll to see that word. |
| 11 | Become a new visitor and open the "Framed" address. | At 375 px the riddle, the field and Unlock are visible without scrolling, and nothing looks squeezed. | At 375 px the riddle in three lines, the field, Unlock and "2 people cracked it" end at 341 of 640 px, the footer fits as well and nothing touches. At 1280 px the number of solvers ends at 480 px; the page is 1 px longer than the frame. Dark the same. |
