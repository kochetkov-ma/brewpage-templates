---
source_sha256: 79cf21ab567307f61b3693b9a4c5e7ac3acce8a491b855997ad080cf51868a19
manual: passed
---

# Sign-up form: manual scenario

The browser test proves that sign-ups are saved and counted. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js lead-form` starts the page with no sign-ups and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is offered (a free workshop, your first web page), on which day, and what it wants from you (name, email, one of two times). Sign up is the only filled button. | "Free workshop", "Build your first web page" and "Two sessions on Saturday. Leave your name and email to save your place." Sign up was the only filled button. |
| 2 | Reload and watch the small drawing of a web page. | Its blocks drop into place one after another, in about a second, and then rest. The form below does not jump when the numbers arrive. | The blocks dropped one after another in 0.9 seconds, 1.25 with the fade-in of the page, and then rested. The form did not jump. |
| 3 | Fill in a name and an email and press Sign up, no time is marked yet. Then pick 15:00, then 10:00, then 15:00 again, pressing the time, not the circle. | The page asks for a session right under the two times. The whole tile answers at once: border, tint and the colour of the time move to it. "0 signed up" in the tile reads as a count of people, not as places left, and does not look like something to press. | "Pick a session first." stood right under the two times. Border, tint and the colour of the time moved to the pressed tile at once. "0 signed up" is a small pill in each tile. |
| 4 | Empty Name and press Sign up. Then type only spaces as the name and press again. Then a name and "ada@example" as the email. | Each time you know at once what is missing without searching for it. The second and third time the message stands right under the field, and you can type at once. | With the name empty the browser's own bubble pointed at the field. Then "Add your name first." stood under Name and "Add the end of your email, like .com." under Email, each time with the cursor in that field. |
| 5 | Complete the email and press Sign up. Watch the tile and the drawing. | The card turns green and a line with a tick comes in on top of it: fields, times and buttons move down together, once. A small +1 shows for a moment beside the count in your tile and covers no word, border or button, the calendar in the drawing gets a tick. | The card turned green and the line with the tick came in on top; fields, times and buttons moved down together, once. "+1" stood beside the count for 0.8 seconds and covered nothing. |
| 6 | Read the line with the tick as if somebody else had filled in the form. | It says who is in, on which day, at which time, and how to change or undo it, and the buttons it names are the ones you see. | "You're in, Ada: Saturday, 15:00. Change it below and press Update, or remove it." Update and Remove are the two buttons below. |
| 7 | Pick the other time, wait, reload, then press Update. | Until you press it the card is not green, the tick is gone and in its place stands that your change is not saved; nothing moves. After it a small −1 in the old tile and a +1 in the new one show what moved, both readable, and are gone within a second; the line names the new time. You never wonder whether you are signed up twice. | "Your change is not saved yet: press Update." took the place of the line, also after the reload, and nothing moved. Update showed "−1" and "+1" for 0.8 seconds, the line said 10:00, and it was still "1 signed up". |
| 8 | Press Remove. | The card loses its green, the tick leaves the calendar, the notice says your sign-up is removed. The way to sign up again is obvious. | The green went, "Your sign-up is removed." came at the top, and Sign up was back with name and email still filled in. |
| 9 | Sign up again, then become the author. Find the sign-up, press Remove, wait, then press it twice with a short pause. | The strip at the top and the block "Sign-ups" clearly do not belong to the visitors' page. Name, email, session and the moment of the entry are readable at a glance. The first press only asks "Sure?", and the question goes away by itself; after the second press the row goes and the notice at the top says "Removed." | The strip and the block "Sign-ups" stood apart from the page. A row says name, email, "Saturday, 15:00" and when it was saved. "Sure?" went away by itself after 3.5 seconds; the second press took the row, and the notice said "Removed." |
| 10 | Open the "Framed" address. | At 375 px the title, both fields, both times and Sign up are visible without scrolling, and nothing looks squeezed. | At 375 px the title, both fields, both times and Sign up ended at 436 of 640 px. Nothing was squeezed. |
