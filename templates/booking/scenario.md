---
source_sha256: 162632de4167e252f43d96d232ed5e67cf31228a84e7475359c45efd04aa9f40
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
| 1 | Open the page, look for three seconds, look away. | You can say what you get (half an hour of somebody's time), on which three days of which week, and what to press. Book is the only filled button. | "Book a time", "Half an hour, one person at a time." and nine white chips under Monday, Wednesday and Friday, with "Next week, from Monday, December 28" above them. Book was the only filled button. The whole form fitted the first screen at both widths. |
| 2 | Pick a time with your thumb, then another one on another day. | The whole chip fills with colour at once and the earlier one lets go. No chip is so close to the next that you hit the wrong one. | Monday 10:00 filled with teal at once, light blue in the dark, and let go when Wednesday 13:00 was pressed. The chips were 90 by 40 at 375 px and 157 by 40 at 1280 px, with 8 px between two of them. |
| 3 | Press Book without a name. | The message stands right under the name field, not only in the notice at the top, and the cursor is already in the field. Your time is still picked. | "Enter your name, up to 60 characters." stood on a yellow strip right under the field, brown in the dark, and in the notice at the top. The field had the cursor and a ring, Wednesday 13:00 was still picked. |
| 4 | Before you type your name, say who will read it. | The line under the field answers it in one reading: the author reads it, other visitors only see that the time is taken. | "Your name goes only to this page's author. Everyone else just sees that the time is taken." One reading was enough. |
| 5 | Type a name and press Book. | "Booking..." shows at the top, then a green card takes the place of the form. The time you booked is the largest text on it; with the date and the time zone below it you could write it into a calendar. | "Booking..." stood at the top and Book turned pale, then came a green card: "Booked for you", "Wednesday, 13:00" as its largest text, "December 30, UTC" below it. Everything for a calendar was there. In the dark the card was deep green. |
| 6 | Reload the page, then press Book another time and look for the time you got. | The green card is there again after the reload. Among the times yours is found at a glance: green, "Yours" below it. The free times still look like something to press. | After the reload the card was there again. Book another time brought the chips back with 13:00 on Wednesday in green, "Yours" below it; the other eight looked as before and the count said "8 of 9 free". The name was still in the field. |
| 7 | Become a second visitor and try to pick the taken time, then a free one. | The taken chip is dashed, struck through, says "Taken" and does not react at all; the free one does. The count beside "Pick a time" agrees with the chips you can press. | Wednesday 13:00 was dashed, struck through, said "Taken" and took no press; Friday 10:00 filled with colour. "8 of 9 free" matched the eight chips that could be pressed. |
| 8 | Become the author, find the bookings, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, the answer says the time is free again, and its chip above is whole again. | A filled strip "Author view" at the top and a framed block "Only you" stood apart from the page. "Sure?" was the filled button of the row and was "Remove" again after 4 seconds. Offline "Couldn't reach BrewPage. Check your connection and try again." stood in the row pressed, in sight. Online the row went, "Removed. The time is free again." came, and Wednesday 13:00 was a whole chip again. |
| 9 | Read the message about a booking on the "Visitor" page as if it came to your phone. | One line is enough to know who comes, on which date and when. | "New booking: Ada, Wednesday, 13:00, December 30". The one line told who, on which date and when. |
| 10 | Open the "Framed" address. | At 375 px all nine times, the name field and Book are visible without scrolling, and nothing looks squeezed. | At 375 px the nine times ended at 401 and the name field with Book at 482 of 640, the line about the name below them; nothing was squeezed. At 1280 px the same with room to spare. |
