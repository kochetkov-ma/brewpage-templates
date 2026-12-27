<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/trip-planner"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/trip-planner-still.webp"><img src="../../media/hero/trip-planner.webp" width="520" alt="Trip planner: Add stops, join in, note what you paid and see who owes whom."></picture></a>

# Trip planner

Add stops, join in, note what you paid and see who owes whom.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/trip-planner)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A page for planning a trip together: write your name, press Join, then say "I'm in" at a stop or add your own.
Write down what you paid and for whom, also for people you added who have no phone: the page works out who pays whom, to the cent.
It opens with an example weekend. Its people and costs go away with the first real cost, its stops when you hide them in Edit trip.
On your copy everybody with the link shares one trip. The page's author can take a person out, with their stops and costs.

## Make it yours

- A hiking weekend, a city break or a festival with your stops and your dates.
- A shared flat: write down who paid for what and see who owes whom.
- A team outing or a ski week, costs in your own currency.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/trip-planner), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/trip-planner
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../movie-club/README.md"><img src="../../media/hero/movie-club-card.webp" width="135" alt="Movie club"></a> <a href="../rsvp/README.md"><img src="../../media/hero/rsvp-card.webp" width="135" alt="Event RSVP"></a> <a href="../bring-list/README.md"><img src="../../media/hero/bring-list-card.webp" width="135" alt="Potluck sign up sheet"></a> <a href="../guestbook/README.md"><img src="../../media/hero/guestbook-card.webp" width="135" alt="Guestbook"></a>

[Movie club](../movie-club/README.md) · [Event RSVP](../rsvp/README.md) · [Potluck sign up sheet](../bring-list/README.md) · [Guestbook](../guestbook/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: travel, money, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `trip` shared, 1 per visitor, tick: 0-31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `trip` | `me`, one per person; the entry id is the person | `{ name, plus[3], stops[{id,d,t,x}], in[stop id], paid[{id,x,a,w,p}], about, tick, v }` | everybody (in the public demo the visitor, and anyone who opens the Author view) |

`a` = whole cents (minor units), `w` = who shares it: entry ids, a guest is `<entry id>+<slot>`; `me` = the entry itself. `p` = who paid: 0 or absent = the entry itself, 1 to 3 = the person in `plus[p - 1]`. `about` = `{ title, start, days, clear, at }`, the trip itself.

| Code | What it does |
|---|---|
| `#trip` block | the author's plan: title, first day, days, currency, stops; `people`, `costs`, `in` are example only |
| third inline script | no page in it: readers of saved values, `balances()`, `settle()`, `amountOf()`, `tripOf(plan, entries)` = everything on screen |
| `render()`, `rows()` | paint `tripOf()`; a row keeps its element by `key`, so focus and an open form survive |
| `FILL`, `SAVE`, `submit()` | one function per form; `act()` saves and says so |
| `put()`, `write()` | a change is a function of the entry: shown at once, then run again on the entries read right before the save |
| `sync()`, `moved()` | read all entries; again when the totals by `tick` differ, so every save must change it |
| `ask()`, `meant()` | every Remove asks "Sure?" for 4 seconds |
| `local()`, `carry()`, `merge()` | no saving here: keeps the trip in `localStorage`; once saving is back, the copy joins the entry |
| `drafts`, `resume()`, `landed()` | what was typed in a closed form; after a reload the tab, the open form and these drafts come back; a new row whose save arrives late closes its form and takes the draft over; a name typed after a reload or a failed save starts another row, any other field corrects the same one |
| `solo()` | a private list: tells visitors that they see only their own entries |
| `showOwner()`, `follow()` | `#owner-box`: one row per person; the first 50 follow the others by themselves, not under a resting mouse or an open question |

Traps:
- For a real plan set `"example": false`. Never reuse a stop id: `in` points to it.
- The newest `about` wins and is copied into every later save, so the trip outlives the person who changed it.
- Edit trip and Change my name save only the fields that were changed: another person or tab may have saved meanwhile.
- A cost for just one other person than its payer is money paid back: it moves the debts but is not in the total. A person in `plus` who paid or shares a cost cannot be taken off; one who joined can leave and is "Someone who left" in the costs of others.
- Never use floats for money. The first people of a split take the odd cents.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
