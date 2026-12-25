---
source_sha256: e3efd1c6b9859c24109ad0c05309bef13efc97f7ec55f7c53a4d4f6f500e84d3
manual: passed
---

# Movie club: manual scenario

The browser test proves that marks and ratings are saved, shared and added up. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js movie-club` starts the page with no marks and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what it is (the film list of a club) and what is wanted from you (your name, then a mark on the films you have seen). The sign looks like the front of a cinema, each film like a ticket with a stub to tear off. | A cinema sign "Movie club: our film list", a field "Your name", films like tickets with a stub. |
| 2 | Scroll to Coco, the last film, and press "Seen it" without having typed a name. | You notice at once what is missing: the cursor stands in the name field, which is in view, and the line under it says that your mark is saved after the name. Type a name and press "Seen it" on Arrival without Enter: both films are marked, nothing moved away under the finger. Take the mark off Arrival again. | The cursor stood in the name field, in view, with "Add your name first, then your mark is saved." below. After the name both films were marked. |
| 3 | Press "Seen it" on Arrival and keep your eyes on the card. | The card answers where you pressed: the ring fills, a chip with your name and "seen" appears below. The card stays in its place, and the cards above it do not move. | The ring filled and the chip "Ada (you) seen" appeared below. The card did not move. |
| 4 | On the same card pick 8 under "Your rating", with the thumb at 375 px, with the keyboard at 1280 px. | The stub fills, and the dash on it turns into 8.0 with "1 rating" under it, your chip says 8/10. You can tell your own rating (the control) from the rating of the group (the stub). | The stub filled with 8.0 and "1 rating", the chip said 8/10. |
| 5 | Change the 8 to a 6. | A small "changed" passes over the number and is gone within a second. The film keeps its place. "By rating" stays marked and gets a small second line "↻ sort again" inside the button: the ratings changed, a press sorts again. | "changed" passed over the number for 0.9 s. The film kept its place and By rating got the line "sort again". |
| 6 | Press "Not seen by me", then "By year", then go back to "All films" and "By rating". | It is always clear which of each pair is on, and neither pair is louder than the films. Arrival goes, the order changes at once, and at the end Arrival stands at the top. | The chosen one of each pair has a border. Arrival went, the order changed at once, and at the end Arrival stood at the top. |
| 7 | Become a second visitor with a name of 40 letters and rate Arrival 10. | The stub says 8.0 and "2 ratings". Both chips stay inside the card, the long name too, and your own chip tells apart from the other one, in dark as easily as in light. | 8.0 and "2 ratings". The name of 40 letters stayed inside the card, and the own chip was yellow with "(you)". |
| 8 | Read the lines under the name field and at the bottom of the page as a new member. | You know that the others will see your name and your marks, and you find the button below the films that removes them without help. Press it: a question opens below, "Keep them" closes it, "Yes, remove them" takes everything away, the name too, and the page stays at the last film. The "−1" rises beside the count and covers nothing. | The lines say that name and marks are shown on the cards. "Keep them" closed the question, "Yes, remove them" took marks and name, and the last film stayed in view. The count with its "−1" was above the window by then, so it covered nothing. |
| 9 | Mark a film again, become the author, find the marks of the member with the long name, press Remove, wait, press it again and confirm. | You find the row by the name. The button turns into "Sure?", clearly a question, and back again when you do nothing. The strip at the top and the block "Members' marks" clearly do not belong to the visitors' page. The row goes, "Removed." stands in the block, the chip of that person is gone from the cards. | The row was found by the long name. "Sure?" went back by itself after 3 s. Then the row and the chip were gone and the block said "Removed." |
| 10 | Open the "Framed" address. | At 375 px the sign, the name field and the first film are visible without scrolling. Nothing looks squeezed, and it is clear that the list goes on below. | At 375 px the sign, the name field and the first film were in the frame, and the list went on below. |
