<!-- gen:head -->
# Event RSVP

Answer yes, maybe or no and say who comes with you.

Tags: event, private

[Open](https://brewpage.app/templates/rsvp) · [Code](index.html)
<!-- /gen:head -->

## What it does

An invitation to a rooftop party with a short form: your name, Yes, Maybe or Can't come, and how many people come with you.
After Send reply the page repeats your answer, and you can change it later.
Everybody sees how many replies say yes, maybe and can't, but no names.
The page's author also gets the guest list with the number of people coming and can remove a reply.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/rsvp/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/rsvp. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Frsvp.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `rsvps` private, coming: yes/maybe/no. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `rsvps` | `me`, one per visitor | `{ name, coming: yes/maybe/no, guests: 0-5 }` | the visitor their own, the author all; everybody the totals by `coming` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, totals, own reply, author role; enables Send last |
| submit of `#rsvp`, `wait(on)` | reads the own reply if that failed before, checks name and answer, `rsvps.set("me", v)`, `cheer()` after a Yes; Send is off meanwhile |
| `showMine(v)` | fills the form with the saved reply (a field changed since the last save stays), button text; `null` = no reply |
| `entry()`, `agree()` | what a press would save; the green card and its line show only while that is what is saved, else `#unsaved` says that the change is not; a change taken back is none |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and at once in the visitor's other tabs, which then read the reply again; so does this one if another tab changed it since turn `was` |
| `paintTotals(st)` | the three totals of replies, marks what moved |
| `syncGuests()` | "Can't come" switches off "People with you" |
| `keep()` | what is typed or picked but not sent stays in `sessionStorage` (`unsent:` + path) for a reload of the tab and is back at once |
| `showNote()` | no saving, for good (`never`) or for now: hides form, totals and the request to reply, says why |
| `showOwner()`, `ownerRow()`, `countPeople()` | `#owner-box`: all replies, 50 at a time, Remove (`ask()`: the first press only asks "Sure?"), people coming; `follow()` reads all open pages again with each reading of the totals and after an own save |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about replies, keep as is |

Traps:
- Totals count replies ("yes"), only the author's "People coming" counts people: a yes = 1 + `guests`. Keep the two words apart.
- One answer = four places: `choices` in the settings block, a radio button, a `.totals` part, `ANSWERS`.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- `#hint`, `#done` and `#unsaved` take turns under the button at the same height, two lines: a longer confirmation moves the totals.
- "People coming" covers the loaded rows; with more to load it says "so far".
- Until the totals are read their places stay empty: never write a zero into the HTML.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Potluck sign up sheet](../bring-list/README.md) · [Guestbook](../guestbook/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
