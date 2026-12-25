---
source_sha256: 864612cf40f6def5a967cc1bbaabc5326cb406d8d9915014b5bd7850dfda19f3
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
| 1 | Open the page, look for three seconds, look away. | You can say what you get (half an hour of somebody's time), on which three days of which week, and what to press. Book is the only filled button. | "Half an hour, one person at a time", Monday, Wednesday and Friday of next week from December 28, three times under each. Book is the only filled button. |
| 2 | Pick a time with your thumb, then another one on another day. | The whole chip fills with colour at once and the earlier one lets go. No chip is so close to the next that you hit the wrong one. | The whole chip filled at once and the first one let go. The chips are 40 px high and 8 px apart, and no tap went to a neighbour. |
| 3 | Press Book without a name. | The message stands right under the name field, not only in the notice at the top, and the cursor is already in the field. Your time is still picked. | "Enter your name, up to 60 characters." stood 8 px under the field with the cursor in it. Wednesday, 10:00 was still picked. |
| 4 | Before you type your name, say who will read it. | The line under the field answers it in one reading: the author reads it, other visitors only see that the time is taken. | "Your name goes only to this page's author. Everyone else just sees that the time is taken." |
| 5 | Type a name and press Book. | "Booking..." shows at the top, then a green card takes the place of the form. The time you booked is the largest text on it; with the date and the time zone below it you could write it into a calendar. | "Booking..." and then "Booked." at the top. A green card took the place of the form, with "Wednesday, 10:00" as its largest line and "December 30, UTC" below it. |
| 6 | Reload the page, then press Book another time and look for the time you got. | The green card is there again after the reload. Among the times yours is found at a glance: green, "Yours" below it. The free times still look like something to press. | The green card was there after the reload. Among the times 10:00 on Wednesday was green with "Yours" below it, the other eight looked as before, and the count said "8 of 9 free". |
| 7 | Become a second visitor and try to pick the taken time, then a free one. | The taken chip is dashed, struck through, says "Taken" and does not react at all; the free one does. The count beside "Pick a time" agrees with the chips you can press. | The taken time was dashed, struck through and marked "Taken", and could not be pressed. A free one on Friday could be picked at once. "8 of 9 free" agreed with the eight chips that react. |
| 8 | Become the author, find the bookings, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, the answer says the time is free again, and its chip above is whole again. | The strip and the framed block "Only you" with "Booked times". "Sure?" was filled and went away by itself. Offline "Couldn't reach BrewPage. Check your connection and try again." stood in the pressed row, in sight. Online the row went, "Removed. The time is free again." stood there, and the chip was whole. |
| 9 | Read the message about a booking on the "Visitor" page as if it came to your phone. | One line is enough to know who comes, on which date and when. | "Ann Lee, Wednesday, 10:00, December 30": who, when and on which date in one line. |
| 10 | Open the "Framed" address. | At 375 px all nine times, the name field and Book are visible without scrolling, and nothing looks squeezed. | At 375 px all nine times, the name field and Book were whole in the frame, with the usual gaps between the chips. |
