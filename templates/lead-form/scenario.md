---
source_sha256: aae84d9b4756dfe62f5262c9f79e4ff82ebc3a0a1059ca89b6bc5af62674cd73
manual: todo
---

# Sign-up form: manual scenario

The browser test proves that sign-ups are saved and counted. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js lead-form` starts the page with no sign-ups and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is offered (a free workshop, your first web page), on which day, and what it wants from you (name, email, one of two times). Sign up is the only filled button. | |
| 2 | Reload and watch the small drawing of a web page. | Its blocks drop into place one after another, in about a second, and then rest. The form below does not jump when the numbers arrive. | |
| 3 | Fill in a name and an email and press Sign up, no time is marked yet. Then pick 15:00, then 10:00, then 15:00 again, pressing the time, not the circle. | The page asks for a session right under the two times. The whole tile answers at once: border, tint and the colour of the time move to it. "0 signed up" in the tile reads as a count of people, not as places left, and does not look like something to press. | |
| 4 | Empty Name and press Sign up. Then type only spaces as the name and press again. Then a name and "ada@example" as the email. | Each time you know at once what is missing without searching for it. The second and third time the message stands right under the field, and you can type at once. | |
| 5 | Complete the email and press Sign up. Watch the tile and the drawing. | The card turns green and a line with a tick comes in on top of it: fields, times and buttons move down together, once. A small +1 shows for a moment beside the count in your tile and covers no word, border or button, the calendar in the drawing gets a tick. | |
| 6 | Read the line with the tick as if somebody else had filled in the form. | It says who is in, on which day, at which time, and how to change or undo it, and the buttons it names are the ones you see. | |
| 7 | Pick the other time, wait, reload, then press Update. | Until you press it the card is not green, the tick is gone and in its place stands that your change is not saved; nothing moves. After it a small −1 in the old tile and a +1 in the new one show what moved, both readable, and are gone within a second; the line names the new time. You never wonder whether you are signed up twice. | |
| 8 | Press Remove. | The card loses its green, the tick leaves the calendar, the notice says your sign-up is removed. The way to sign up again is obvious. | |
| 9 | Sign up again, then become the author. Find the sign-up, press Remove, wait, then press it twice with a short pause. | The strip at the top and the block "Sign-ups" clearly do not belong to the visitors' page. Name, email, session and the moment of the entry are readable at a glance. The first press only asks "Sure?", and the question goes away by itself; after the second press the row goes and the notice at the top says "Removed." | |
| 10 | Open the "Framed" address. | At 375 px the title, both fields, both times and Sign up are visible without scrolling, and nothing looks squeezed. | |
