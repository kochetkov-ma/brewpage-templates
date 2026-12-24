<!-- gen:head -->
# Potluck sign up sheet

Pick what you bring or add your own, and see who brings what.

Tags: event, food, shared

[Open](https://brewpage.app/templates/bring-list) · [Code](index.html)
<!-- /gen:head -->

## What it does

A list for a picnic where everybody says what they bring.
Type your name, press "I'll bring it" beside a thing, or add something of your own; Remove takes it off again.
Everybody sees who brings what and what is still needed. One visitor can add up to five things.
The page's author can remove any entry.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/bring-list. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fbring-list.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `items` shared, 5 per visitor, item: Salad/Bread/Drinks/Fruit/Dessert/Plates and cups. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `items` | made by `add()`, one per thing | `{ item, name }` | everybody, names too; the totals by `item` |

`demo.json` = the same list as private: visitors then see "2 bringing" instead of names.

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, author role, totals, list, own name; enables the buttons last |
| `render()` | names into the rows of `#wanted`, everything else into `#extra` |
| `paint(st)` | counts, "Still needed", marks; reads the list again when others changed it or its last reading failed (`stale`), then `follow()` the author's |
| `bring(item, btn)`, `drop(d, what, btn)` | `items.add()`, each thing once per visitor; `items.remove(d.key)`; after it the row next to it has the focus, after the last row the title above, the page stays where it is |
| submit of `#other-form` | a wanted thing typed by hand goes to its own row |
| `showNote()` | no saving here: the list stays readable, all controls go |
| `keep()` | unsent name and thing in `sessionStorage`, survive a reload |
| `showOwner()`, `ownerRow()` | `#owner-box`: all entries, 50 at a time |
| `ask()` | Remove asks "Sure?" for 4 seconds, the second press removes; `gone` lets a double press count once |
| `follow()` | reads the author's list again, never under a resting mouse or while a question stands |
| second script | notice, error line `oops()`, marks `bump()` |

Traps:
- One wanted thing = two places, spelled alike: `choices` in the settings block and `data-item` of its row.
- A thing outside `choices` is saved too and counted as `other`.
- The name is stored with each entry; a new name does not change older ones.
- The limit of five is `maxDocsPerVisitor`; the server says when it is reached.
- `busy` stops `paint()` from reading the list while the page's own change is under way.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Guestbook](../guestbook/README.md) · [Wedding guest book](../wedding-guestbook/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
