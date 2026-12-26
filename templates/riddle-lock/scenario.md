---
source_sha256: 532ea54774b429c17b6e6368f391db24d3bfb862c811667358a08a0c2ec05bbf
manual: todo
---

# Riddle lock: manual scenario

The browser test proves that answers are checked and places are kept. These steps judge what it cannot: look, feel, wording and fun.

## Setup

1. `node tests/fixtures.js riddle-lock` starts the page and its server code with no solvers and prints the addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You remember a riddle and a closed lock, and you know where the answer goes. Unlock is the only filled button. | |
| 2 | Type "piano" and press Unlock. | The lock shakes. The reply stands right below the field and sounds friendly. The Unlock button keeps its width while it checks. Your answer is selected, so the next one replaces it. | |
| 3 | Type "it's a keybord" and press Enter. | It feels warmer than step 2: the lock nearly opens instead of shaking, and "So close! Check the spelling." has a colour of its own. | |
| 4 | Type "computer" and press Enter. | A hint appears under the reply. It helps, but does not give the answer away. The card may grow, the field stays under your finger. | |
| 5 | Empty the field and press Unlock. | "Type an answer first." takes the place of the old reply, the hint stays, nothing moves, and the cursor is in the field. Your tries stay at 3. | |
| 6 | Type "key" without sending it, then reload. | "key" is still in the field, the hint you earned and your 3 tries are still there. | |
| 7 | Type "it's a key board", in two words, and press Unlock. | A key slides in and turns, then the lock opens with confetti, all within two seconds. The number of solvers changes with the lock, not before. "Unlocked!" and your place are the first things you read. | |
| 8 | Reload. | The lock is open at once, without key and confetti. Your place, the answer and the line about the server are still there. The number of solvers and your 4 tries come together, and nothing moves when they arrive. | |
| 9 | Become a second visitor and solve it at the first try. | You are #2 from the first moment, and a small "+1" rises beside the number of solvers, clear of every text, without moving anything. | |
| 10 | Become the author and solve it too. Press Remove on your own row, the top one, and wait five seconds. Then go offline, press Remove and "Sure?". Go online and do the same again. | The strip at the top and the block "Solvers" clearly do not belong to the visitors' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of solvers drops by exactly one and your own lock is closed again. | |
| 11 | Become a new visitor and open the "Framed" address. | At 375 px the riddle, the field and Unlock are visible without scrolling, and nothing looks squeezed. | |
