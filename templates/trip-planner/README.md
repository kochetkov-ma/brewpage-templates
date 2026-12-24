<!-- gen:head -->
# Trip planner

Add stops, join in, note what you paid and see who owes whom.

Tags: travel, money, shared

[Open](https://brewpage.app/templates/trip-planner) · [Code](index.html)
<!-- /gen:head -->

## What it does

A page for planning a trip together: write your name, press Join, then say "I'm in" at a stop or add your own.
Write down what you paid and for whom, also for people you added who have no phone: the page works out who pays whom, to the cent.
It opens with an example weekend. The example people and costs go away with the first real cost, the example stops when you hide them in Edit trip.
On your copy everybody with the link shares one trip. The page's author can remove any entry.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/trip-planner/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/trip-planner. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Ftrip-planner.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `trip` shared, 1 per visitor, tick: 0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/20/21/22/23/24/25/26/27/28/29/30/31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `trip` | `me`, one per person; the entry id is the person | `{ name, plus[3], stops[{id,d,t,x}], in[stop id], paid[{id,x,a,w,p}], about, tick, v }` | everybody (in the public demo only the visitor and the author) |

`a` = whole cents (minor units), `w` = who shares it: entry ids, a guest is `<entry id>+<slot>`; `me` = the entry itself. `p` = who paid: 0 or absent = the entry itself, 1 to 3 = the person in `plus[p - 1]`. `about` = `{ title, start, days, clear, at }`, the trip itself.

| Code | What it does |
|---|---|
| `#trip` block | the author's plan: title, first day, days, currency, stops; `people`, `costs`, `in` are example only |
| third inline script | no page in it: readers of saved values, `balances()`, `settle()`, `amountOf()`, `tripOf(plan, entries)` = everything on screen |
| `render()`, `rows()` | paint `tripOf()`; a row keeps its element by `key`, so focus and an open form survive |
| `FILL`, `SAVE`, `submit()` | one function per form; `act()` saves and says so; a form corrected during its save stays open |
| `put()`, `write()` | a change is a function of the entry: shown at once, then run again on the entries read right before the save |
| `sync()`, `moved()` | read all entries; again when the totals by `tick` differ |
| `ask()`, `meant()` | every Remove asks "Sure?"; only a second press after half a second counts |
| `local()`, `carry()`, `merge()` | no saving here: keeps the trip in `localStorage`; once saving is back, the copy joins the entry and goes when that is saved |
| `drafts`, `resume()` | a form closed by another one keeps what was typed; after a reload the tab, the open form and these drafts come back |
| `solo()` | a private list: tells visitors that they see only their own entries |
| `showOwner()`, `follow()`, `ownerRow()` | `#owner-box`: one row per person; the first 50 follow the others by themselves, never under a resting mouse |

Traps:
- For a real plan set `"example": false`. Never reuse a stop id: `in` points to it.
- The newest `about` wins and is copied into every later save, so the trip outlives the person who changed it.
- Edit trip and Change my name save only the fields that were changed: another person or tab may have saved meanwhile.
- A cost for just one other person than its payer is money paid back: it moves the debts but is not in the total. A person who paid or shares a cost cannot be taken off.
- Never use floats for money. The first people of a split take the odd cents.
- `tick` must change with every save, else open pages do not notice it.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Movie club](../movie-club/README.md) · [Event RSVP](../rsvp/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
