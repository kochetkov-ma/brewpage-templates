---
source_sha256: 864612cf40f6def5a967cc1bbaabc5326cb406d8d9915014b5bd7850dfda19f3
manual: todo
---

# Book a time: manual scenario

The browser test proves that each time goes to one person and the author gets a message. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js booking` starts the page with every time free and prints its addresses. "Visitor" is the page where you become somebody else or the author, and where you read the messages sent to the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what you get (half an hour of somebody's time), on which three days of which week, and what to press. Book is the only filled button. | |
| 2 | Pick a time with your thumb, then another one on another day. | The whole chip fills with colour at once and the earlier one lets go. No chip is so close to the next that you hit the wrong one. | |
| 3 | Press Book without a name. | The message stands right under the name field, not only in the notice at the top, and the cursor is already in the field. Your time is still picked. | |
| 4 | Before you type your name, say who will read it. | The line under the field answers it in one reading: the author reads it, other visitors only see that the time is taken. | |
| 5 | Type a name and press Book. | "Booking..." shows at the top, then a green card takes the place of the form. The time you booked is the largest text on it; with the date and the time zone below it you could write it into a calendar. | |
| 6 | Reload the page, then press Book another time and look for the time you got. | The green card is there again after the reload. Among the times yours is found at a glance: green, "Yours" below it. The free times still look like something to press. | |
| 7 | Become a second visitor and try to pick the taken time, then a free one. | The taken chip is dashed, struck through, says "Taken" and does not react at all; the free one does. The count beside "Pick a time" agrees with the chips you can press. | |
| 8 | Become the author, find the bookings, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, the answer says the time is free again, and its chip above is whole again. | |
| 9 | Read the message about a booking on the "Visitor" page as if it came to your phone. | One line is enough to know who comes, on which date and when. | |
| 10 | Open the "Framed" address. | At 375 px all nine times, the name field and Book are visible without scrolling, and nothing looks squeezed. | |
