---
source_sha256: 4a9ae867b70dc3b0cc1c6b3b06ff62f4ccb4c6412fb20cf6b142d9d6f9fb1137
manual: todo
---

# Trip planner: manual scenario

The browser test proves that stops and costs are saved, shared and split to the cent. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js trip-planner` starts the page with the example trip and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say where the trip goes, when it starts and how long it lasts. Mia, Tomás and Priya and the stops are recognized as an example, not as people who really joined. | |
| 2 | Without typing a name press "I'm in" at the last stop, Train home. | You notice at once what is missing: the cursor stands in the name field, the field is in view, and "Add your name first." stands right under it. Join is the only filled button on the page. | |
| 3 | Type your name, press Join. Then press "I'm in" at Boat to the lighthouse and watch the row. | Join also marks Train home, the stop you had pressed, and brings it into view. At the boat the button changes its look and its circle is filled, your letter joins the others in a colour of its own, "+1" stands for a moment in place of the number. No other row moves. | |
| 4 | Press "Add a stop" and add one on day 2 without a time. | The form opens right under the button, days are offered with their dates. After saving the form is gone and the new stop, marked "Any time", stands last on day 2; a short tint shows you where, if you scroll there at once. | |
| 5 | On a narrow page open Costs. Read "Who pays whom" and Balances as if you had been on this trip. | Without calculating you can say who gives money to whom and how much. It is clear that these are example costs and what makes them go away. | |
| 6 | Press "Add a cost", write what it was for and €1 500, save. Follow the line under "Who pays whom" to share it with one person without a phone. Then this person gives you their share: follow the page's advice again. | It is taken as 1,500.00. Everybody is ticked already, so nothing else has to be decided, and while the form is open "Save cost" is the only filled button. The example costs are gone, and with only you in the bill you know, from the form and from the line under "Who pays whom", how to add people and share this cost with them. The money given back is entered without guessing, with "Who paid", and "All settled" stands there. | |
| 7 | Become a second visitor, join and add a cost of 40 for both. | You see at once that the other one owes you 20.00, without adding anything up. Edit and Remove stand only at your own cost, and it is clear who paid for what. | |
| 8 | Press "Edit trip", choose another first day and one day more, save. Watch the line beside "Day 4". | The dates in the picture and beside every day follow. The new day says "nothing planned yet". | |
| 9 | Become the author, find the entries, press Remove on the first one, twice, quickly. Wait until the question is gone, press Remove again and, a second later, "Sure?". | You find a person by the name they joined with. The strip at the top and the block "Everybody's entries" clearly do not belong to the visitors' page. The two quick presses only turn the button into "Sure?", which goes away by itself. After the answer one row goes, the other stays, "Removed." stands in the block, and the bill now names "Someone who left" instead of an empty place. | |
| 10 | Open the "Framed" address. | At 375 px the trip's name, the dates and the name field are visible without scrolling, nothing looks squeezed, and the cut lower edge tells you that the page goes on. | |
