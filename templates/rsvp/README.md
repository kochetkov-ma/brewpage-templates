<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/rsvp"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/rsvp-still.webp"><img src="../../media/hero/rsvp.webp" width="520" alt="Event RSVP: Answer yes, maybe or no and say who comes with you."></picture></a>

# Event RSVP

Answer yes, maybe or no and say who comes with you.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/rsvp)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

An invitation to a rooftop party with a short form: your name, Yes, Maybe or Can't come, and how many people come with you.
After Send reply the page repeats your answer, and you can change it later.
Everybody sees how many replies say yes, maybe and can't, but no names.
The page's author also gets the guest list with the number of people coming and can remove a reply.

## Make it yours

- A birthday, a housewarming or a garden party with your date and place.
- A company dinner where you need the number of guests.
- A school play or a parents' evening with yes, maybe and no.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/rsvp), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Each answer stands in its button (name="coming"), its part of .totals, ANSWERS and "choices" of the settings block that goes out as "state": use the same id in all four, or its replies are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/rsvp
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Each answer stands in its button (name="coming"), its part of .totals, ANSWERS and "choices" of the settings block that goes out as "state": use the same id in all four, or its replies are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html is its template.
Each answer stands in its button (name="coming"), its part of .totals, ANSWERS and "choices" of the settings block that goes out as "state": use the same id in all four, or its replies are not counted.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../bring-list/README.md"><img src="../../media/hero/bring-list-card.webp" width="135" alt="Potluck sign up sheet"></a> <a href="../guestbook/README.md"><img src="../../media/hero/guestbook-card.webp" width="135" alt="Guestbook"></a> <a href="../wedding-guestbook/README.md"><img src="../../media/hero/wedding-guestbook-card.webp" width="135" alt="Wedding guest book"></a> <a href="../trip-planner/README.md"><img src="../../media/hero/trip-planner-card.webp" width="135" alt="Trip planner"></a>

[Potluck sign up sheet](../bring-list/README.md) · [Guestbook](../guestbook/README.md) · [Wedding guest book](../wedding-guestbook/README.md) · [Trip planner](../trip-planner/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: event, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `rsvps` private, coming: yes, maybe, no. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `rsvps` | `me`, one per visitor | `{ name, coming: yes/maybe/no, guests: 0-5 }` | the visitor their own, the author all; everybody the totals by `coming` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, totals, own reply, author role; enables Send last |
| submit of `#rsvp` | reads the own reply if that failed before, checks name and answer, `rsvps.set("me", v)`, `cheer()` after a Yes |
| `showMine(v)` | fills the form with the saved reply (a field changed since the last save stays); `null` = no reply |
| `entry()`, `agree()` | what a press would save; the green card shows only while that is saved, else `#unsaved` |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and in the visitor's other tabs; reads again if another tab saved since turn `was` |
| `paintTotals(st)` | the three totals of replies, marks what moved |
| `syncGuests()` | "Can't come" switches off "People with you" |
| `keep()` | what is not sent yet, in `sessionStorage` (`unsent:` + path) |
| `showNote()` | no saving, for good (`never`) or for now: hides form and totals, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all replies, 50 at a time; all open pages are read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- Totals count replies, only the author's "People coming" (`countPeople()`) counts people: a yes = 1 + `guests`. It covers the loaded rows; with more to load it says "so far".
- One answer = four places: `choices` in the settings block, a radio button, a `.totals` part, `ANSWERS`.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- `#hint`, `#done` and `#unsaved` take turns under the button at the same height: a longer confirmation moves the totals.
- Until the totals are read their places stay empty: never write a zero into the HTML.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
