<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/poll"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/poll-still.webp"><img src="../../media/hero/poll.webp" width="520" alt="Poll: Pick one choice, change it if you like and watch the totals."></picture></a>

# Poll

Pick one choice, change it if you like and watch the totals.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/poll)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A poll with one question: pick a place for lunch and press Vote.
The results show every option, with a tick on yours and "Top pick" on the leader.
Each visitor has one vote and can change or remove it later.
The page's author can look through the single votes and delete one.

## Make it yours

- A date for the next meeting: three days instead of three places.
- A name for the new product, the cat or the team.
- A favourite talk after a meetup, with the totals on the big screen.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/poll), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Each option stands in its row (.opt), its bar (.bar), NAMES and "choices" of the settings block that goes out as "state": use the same id in all four, or its votes are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/poll
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Each option stands in its row (.opt), its bar (.bar), NAMES and "choices" of the settings block that goes out as "state": use the same id in all four, or its votes are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html is its template.
Each option stands in its row (.opt), its bar (.bar), NAMES and "choices" of the settings block that goes out as "state": use the same id in all four, or its votes are not counted.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../lead-form/README.md"><img src="../../media/hero/lead-form-card.webp" width="135" alt="Simple form"></a> <a href="../advanced-form/README.md"><img src="../../media/hero/advanced-form-card.webp" width="135" alt="Advanced form"></a> <a href="../feedback/README.md"><img src="../../media/hero/feedback-card.webp" width="135" alt="Feedback with ratings"></a> <a href="../job-application/README.md"><img src="../../media/hero/job-application-card.webp" width="135" alt="Job application form"></a>

[Simple form](../lead-form/README.md) · [Advanced form](../advanced-form/README.md) · [Feedback with ratings](../feedback/README.md) · [Job application form](../job-application/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: vote, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `votes` private, choice: pizza, ramen, salad. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `votes` | `me`, one per visitor | `{ choice }` | the visitor their own, the author all; everybody the totals by `choice` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, totals, own vote; then Vote is enabled and the author role is asked for |
| `show()` | reads the own vote; the totals only if the SDK has no `onStats` |
| `paint(totals, grow)` | draws both views; no totals = the last ones; `grow` = bars start at zero |
| `go(view)` | swaps `vote` (choices) and `res` (bars), moves the focus along |
| submit of `#poll`, `#drop` | `votes.set("me", v)`, `votes.remove("me")`; `tabs` hands the vote to the visitor's other tabs |
| `keepPick()` | a pick not sent yet, in `sessionStorage` |
| `showNote()` | no saving here: hides the poll, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all votes, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- One option = four places: `choices` in the settings block, a `.opt` row, a `.bar` row, `NAMES`. A choice missing in the settings block is saved, but counted only as `other`, which the page does not show.
- Rename the label, not the id (`pizza`): votes saved under an old id drop out of the totals.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- The visible percent is drawn by CSS from `--p`; the text of `.pct` is transparent, for screen readers.
- After `go()` the new button row takes no press for half a second, so a double press does not reach it.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
