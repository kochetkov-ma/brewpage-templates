---
source_sha256: 97492121002ee0e1d001acdc5563bd82666f27a1bbed460c19c03cd5c38d03dd
manual: passed
---

# Book a time: manual scenario

The browser test proves that each time goes to one person and the author gets a message. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js booking` starts the page with every time free and prints its addresses. "Visitor" is the page where you become somebody else or the author, and where you read the messages sent to the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what you get (half an hour of somebody's time), on which three days of which week, and what to press. Book is the only filled button. | "Book a time", "Half an hour, one person at a time." and nine chips under Monday, Wednesday and Friday, above them "Next week, from Monday, December 28." Only Book was filled. The whole form stood on the first screen at both widths, light and dark. |
| 2 | Pick a time with your thumb, then another one on another day. | The whole chip fills with colour at once and the earlier one lets go. No chip is so close to the next that you hit the wrong one. | Monday 10:00 filled with teal under the finger, light blue in the dark, and was empty again when Wednesday 13:00 filled. The chips were 90 by 40 at 375 px and 157 by 40 at 1280 px, 8 px apart from top to bottom and 12 px from side to side. |
| 3 | Press Book without a name. | The message stands right under the name field, not only in the notice at the top, and the cursor is already in the field. Your time is still picked. | "Enter your name, up to 60 characters." stood on a yellow strip right under the field, brown in the dark, and in the notice at the top. The field had the cursor and a ring; Wednesday 13:00 was still filled. |
| 4 | Before you type your name, say who will read it. | The line under the field answers it in one reading: the author reads it, other visitors only see that the time is taken. | "Your name goes only to this page's author. Everyone else just sees that the time is taken." Read once, both questions were answered. |
| 5 | Type a name and press Book. | "Booking..." shows at the top, then a green card takes the place of the form. The time you booked is the largest text on it; with the date and the time zone below it you could write it into a calendar. | "Booking..." stood at the top and Book turned pale; a second quick press booked nothing more. Then a green card, deep green in the dark: "Booked for you", largest "Wednesday, 13:00", below it "December 30, UTC". |
| 6 | Reload the page, then press Book another time and look for the time you got. | The green card is there again after the reload. Among the times yours is found at a glance: green, "Yours" below it. The free times still look like something to press. | The same green card stood there after the reload. Behind Book another time Wednesday 13:00 was the one green chip with "Yours" below it, the other eight still had their full frames, "8 of 9 free", and the name was still in the field. |
| 7 | Become a second visitor and try to pick the taken time, then a free one. | The taken chip is dashed, struck through, says "Taken" and does not react at all; the free one does. The count beside "Pick a time" agrees with the chips you can press. | Wednesday 13:00 was dashed and struck through with "Taken" below it, and a press on it picked nothing; Friday 10:00 filled at once. "8 of 9 free", and eight chips could be pressed. |
| 8 | Become the author, find the bookings, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, the answer says the time is free again, and its chip above is whole again. | A filled strip "Author view" at the top and a framed block "Only you" with two bookings. "Sure?" was the only filled button of the block and turned back into Remove after 4 seconds. Offline "Couldn't reach BrewPage. Check your connection and try again." stood in the pressed row, in sight. Online the row went, "Removed. The time is free again." came, and Wednesday 13:00 was a whole chip again. |
| 9 | Read the message about a booking on the "Visitor" page as if it came to your phone. | One line is enough to know who comes, on which date and when. | "New booking: Ada, Wednesday, 13:00, December 30". Who, which date and what time are in that one line. |
| 10 | Open the "Framed" address. | At 375 px all nine times, the name field and Book are visible without scrolling, and nothing looks squeezed. | At 375 px the last row of times ended at 401 and the name field with Book at 482 of 640 px, the line about the name fitted below them, nothing was squeezed. At 1280 px the whole form fitted as well. |
