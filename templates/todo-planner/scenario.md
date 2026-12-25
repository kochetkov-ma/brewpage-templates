---
source_sha256: a67f28fd7c074553e8f37f8adb3b573cbc2b4d79381cc398115b40b603900600
manual: passed
---

# To-do planner: manual scenario

The browser test proves that tasks and ticks are kept and that the views sort them. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js todo-planner` starts the page with the untouched plan and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time. The tasks of the first view depend on the day of the week.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is to do today, how much of it is done and where a task of your own goes. It looks like a sheet of a paper planner. | "Today: 0 of 5 done" on a sheet with punched holes and ruled lines, today's two tasks and three for any time below it, and the field "Add a task" above. |
| 2 | Tick the first task by pressing its text, not the box. | A pencil tick lands in the box, the text is struck through, the bar grows and "+1" rises between the count and the bar. The task stays in its place. | A tick landed in the box, the text was struck through, the count said 1 of 5 and the bar grew to a fifth. "+1" stood between the count and the bar. The task kept its place. |
| 3 | Take the tick back. | The task looks as before, the bar shrinks, and the notice says that it is back on the list. | The task looked as before and the bar was empty again. The notice said "Back on the list: Plan a dinner with friends". |
| 4 | Type a task and press Add (Enter at 1280 px), then type a second one straight away. | The new task stands at the end of today and is lit up for about a second, so you find it without searching. The field is empty and ready for the next one. | "Buy oat milk" stood last among the tasks of today with a yellow tint. The field was empty at once and the second task went in the same way. |
| 5 | Stay in Today and add a task for another day. | Nothing new shows in the list, but the notice names the day and says "Press Week to see it." You can read it before it leaves. | The list of today stayed the same. The notice said "Added to Sunday. Press Week to see it." and stood for about two and a half seconds. |
| 6 | Press Week. | At 1280 px you find today at first glance. At 375 px it stands out as soon as it comes into view, late in the week one swipe down. The task of step 5 is under its day. Each day says how much of it is done. | At 1280 px the whole of Friday is tinted yellow and carries "Today". At 375 px it was one swipe below the edge and stood out by the same tint. "Water the garden" was under Sunday, and each day had its own count, such as "0 of 3 done". |
| 7 | Press All, then type a long task until the field takes no more letters, and add it. Press its bin, wait a second and press it again. | A line under the field names the limit of 80 characters. What is open and what is done are two clear parts, a small word at the right names the day. The day names stand in one column. The long task wraps inside its row. The bin first asks "Sure?" in a strong colour, easy to read and without moving the text; the next press deletes the task. | "A task holds 80 characters at most." stood under the field. "To do" and "Done" are two parts, the short day names stand in one column. The long task took two lines at 1280 px and three at 375 px. The bin turned into a filled "Sure?" without moving the text, and the next press deleted the task. |
| 8 | Tick one task of your own and one of the plan, press Clear done, read the question, then press Yes, clear. | You can tell before you press what will be deleted (your own done task) and what only loses its tick (the ready-made one), and that it counts for all days. Keep them is as easy to hit as Yes, clear. The notice says the same and the list shows it. | "Delete 1 done task of your own and untick 1 ready-made task, on all days?" with "Yes, clear" and "Keep them" side by side, both 40 px high. The notice repeated it as done: the own task was gone, the ready-made one was open again. |
| 9 | Type a task, go offline and press Add. Go online and press it again. | The reason stands under the field and your text is back in it, so the second press is enough. | "Your change was not saved. Couldn't reach BrewPage. Check your connection and try again." stood under the field with the text still in it. Online the second press was enough. |
| 10 | Become the author and find the lists, then remove one. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line says how far a visitor got this week, and the block says that the words are not shown. Remove first asks "Sure?" in a strong colour; the next press takes the row away and "Removed." stands below the list. | The strip "Author view" and the framed block "Only you" with "Lists in use". A row said "0 of 20 done · 3 own tasks", and the line above says that what was typed is not shown. Remove asked "Sure?" in full colour; the next press took the row away and "Removed." stood below the list. |
| 11 | Open the "Framed" address. | At 375 px the field for a new task, all tasks of today and the first ones of Anytime are visible without scrolling. | The field, both tasks of today and all three under Anytime were in sight without scrolling at 375 and at 1280 px. |
