---
source_sha256: 9e38b551c4566857a7725520aac10266419852ad723112c1769392d180a8aab6
manual: passed
---

# Feedback: manual scenario

The browser test proves that ratings are saved and averaged. These steps judge what it cannot: look, feel, wording and fun.

## Setup

1. `node tests/fixtures.js feedback` starts the page with no ratings and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is asked (how the workshop was) and that five stars wait for your answer. Send feedback is the only filled button, and the empty results do not look like an error. | A smiling star, "How was the workshop?" and five empty stars with "Pick a star". Send feedback was the only filled button; the results said "–" and "No ratings yet." Dark the same. |
| 2 | Pick one star, then two, up to five, with the thumb of one hand. | No star is missed or hit by mistake. All stars up to yours fill, yours pops, the word beside them goes from "Poor" to "Excellent" and nothing moves aside for it. | Every press hit its star, 40 px wide each. All stars up to the picked one filled, the last one grew, the word went Poor, Fair, Good, Very good, Excellent, and nothing moved. |
| 3 | Do the same again and watch the face of the big star. | Its mouth goes from sad through flat to a broad laugh, a different one for each rating. It makes you smile or at least look twice. | Five different mouths: turned down, a flat line, a small smile, a wide smile, an open laugh; the same in dark. |
| 4 | Open the page in a new tab, write a comment and press Send feedback without picking a star. | The message says what to do next and stands right under the stars. Your comment is still there. | "Pick from 1 to 5 stars first." stood right under the stars and once more as a notice. "More breaks, please." was still in the field. |
| 5 | Pick four stars and press Send feedback. | The card turns green, the big star jumps once, the bar of four stars grows and a small +1 shows between the bar and its number. Send feedback turns into Update my feedback and keeps its place. The line with the tick names exactly your number of stars. | Green card, one jump of the star, "+1" between bar and number for 0.8 s, "Saved: 4 stars.", Update my feedback in the same place. The notice "Thanks! Your feedback is saved." left the star free: at 375 px it stood over the title for a moment, at 1280 px between star and form. |
| 6 | Read the results as if you saw them for the first time. | The average is the loudest number, the small stars below it are filled as far as it says, and your own row is marked. | 4.0 was the largest thing in the block, four of the five small stars were filled, "from 1 rating" below; the own row was bold with its number on a green ground. |
| 7 | Become a second visitor, look at the results, then give two stars without a comment. | Nothing of the first visitor's comment is to be seen. The average falls to 3.0 with a small mark beside it that covers nothing, and you understand that a comment was not needed. | No word of the first comment was shown. The average fell from 4.0 to 3.0 with a small "−1" at its upper right for 0.8 s, clear of the number and the bars. "Saved: 2 stars." came without a comment. |
| 8 | Change your two stars to five, wait, reload, then press Update my feedback. | Until you press it the card is not green and says that your change is not saved, in the place of the line with the tick; nothing moves. After it a small −1 at two stars and a +1 at five stars show what moved, cover no bar or number and are gone within a second; the line with the tick names five stars. | "Your change is not saved yet: press Update my feedback." stood in the place of the tick line on a card that was not green, also after the reload, and nothing moved. Then "+1" at five stars, "−1" at two and "+1.5" at the average showed for 0.8 s and covered nothing; "Saved: 5 stars." |
| 9 | Become the author, find all feedback, press Remove on the one without words, wait, then press it twice with a short pause. | The strip at the top and the block "All feedback" clearly do not belong to the visitors' page. "(no comment)" reads as a remark, not as somebody's words. The first press only asks "Sure?", and the question goes away by itself. After the second press the row goes, the notice at the top says "Removed." and the average follows. | Strip and block had their own colour and "Only you". "(no comment)" stood under the five stars of that row. "Sure?" went back to "Remove" by itself; after two presses the row was gone, the notice said "Removed." and the average went from 4.5 to 4.0. At 375 px the notice lay over the upper half of the average until it left. |
| 10 | Open the "Framed" address. | At 375 px the question, the stars, the comment field and Send feedback are visible without scrolling, and nothing looks squeezed. | At 375 px question, stars, comment field and Send feedback were in the frame, with the average below them. At 1280 px the whole page fitted. |
