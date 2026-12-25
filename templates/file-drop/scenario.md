---
source_sha256: ae4a5bfa7194313ba54750f2be1f91be86ebbbd1cfceb819de69b13659c16ff0
manual: todo
---

# Expense Sheet: manual scenario

The browser test proves the sums, the saved rows and the exported file. These steps judge what it cannot: look, feel and wording, and one upload to the real server.

## Setup

1. `node tests/fixtures.js file-drop` starts the page with no sheets and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do steps 1 to 8 at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.
3. Make `trip.csv` in a text editor: the line `Date,Description,Category,Amount`, then three expenses in three different categories, for example `2026-11-20,Train ticket,Travel,12.50`. Make `wrong.csv` with one amount written as `12.345` and `dates.csv` with the only date `05/11/2026`. Keep a photo of a receipt (JPEG or PNG) at hand.
4. Step 9 runs once, on a test copy: `index.html` published on BrewPage in the signed-in test profile. You need the link of the copy and a sign-in link for that profile. Without them write "not run" and leave the status at `todo`.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You remember a receipt and one big total. It is clear that the three rows are only an example, that you start with Import CSV, and from the arrows that a row opens. The text below the buttons says that nothing is sent before you press Save sheet, and the last line of the page agrees with it. | |
| 2 | Import `trip.csv` (at 1280 px drag it onto the dashed box). | While you drag, the box shows that it will take the file. Your rows replace the example in one go, and "Imported 3 expenses." stands inside the box you just used. Import CSV is only outlined now, Save sheet is the one filled button. | |
| 3 | Compare the thin coloured bar under the total with the rows. | Each category has one colour, the same in the bar and at its rows, and the longest part belongs to the biggest amount. The colours can be told apart in dark too. | |
| 4 | Import `wrong.csv`, then `dates.csv`. | Both messages look like an error at a glance, say that nothing was imported, name the row and show how to write the amount or the date, so you could repair the file without help. Your three rows stay as they were. | |
| 5 | Press the amount of an expense, write `12.345` and press Apply changes. Write `23,40` instead, choose a text file as receipt, then the photo, and apply. Open another expense, press Remove expense once, wait five seconds, then press it twice with a short pause. | The form opens below the sheet, whole and in sight, with the cursor in Description. Its title names the expense, and the row stays marked in the sheet. Each error stands right by its field or button. Afterwards you are back at the changed row: "Changes ready to save." stands right below it, the name of the photo under the expense with a paper clip, and the amount reads $23.40. The red "Yes, remove expense" says what the next press does and goes away by itself; the second press removes only this expense. A line in its old place names it, no other row looks changed, and the other categories keep their colours. | |
| 6 | Open a row, type another amount and reload the page. Apply, attach the photo again, press Save sheet and watch the receipt at the top. Then press Delete saved sheet once and wait. | After the reload the form is open with what you typed, and the notice names the photo to attach again and its expense. A round stamp with a tick lands on the receipt once. "Sheet saved." stands under the sheet, and it is clear from the text by the buttons who can read it now. One press on Delete only changes it to a red "Yes, delete saved sheet", and that goes away after a few seconds. | |
| 7 | Become a second visitor, press "Make it mine" and Save sheet, then become the author, open one sheet in "Submitted sheets". Go offline, press Remove on the sheet without the photo and then "Sure?", go online and do both again. | The strip "Author view" and the block marked "Only you" clearly do not belong to the visitors' page. A closed sheet shows number and sum, an open one its rows with the amounts in one column at the right; Remove never lies over the text. Offline the reason stands in the row you pressed, in sight; online the row goes and "Removed." appears by the list. | |
| 8 | Open the "Framed" address as a new visitor. | At 375 px the title, Import CSV and the total are visible without scrolling, and nothing looks squeezed. | |
| 9 | On the test copy: open its link in a private window, import `trip.csv`, attach the photo to one expense and press Save sheet. Reload and open the photo from its row. Then open the sign-in link in another browser, open the copy there and open the photo from "Submitted sheets". At last the author presses Remove at the sheet, then "Sure?"; reload the tab with the photo. | "Uploading receipt 1 of 1…" shows before "Sheet saved."; if a human check appears, it is understandable and does not lose your rows. Both times the photo opens, upright and readable, though it may be a smaller copy with another ending. After "Removed." the sheet is gone from the list, and the tab with the photo shows no picture any more, only a short technical text on an empty page: the address answers "not found" (404). Delete the test copy afterwards. | |
