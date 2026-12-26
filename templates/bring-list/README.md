<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/bring-list"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/bring-list-still.webp"><img src="../../media/hero/bring-list.webp" width="560" alt="Potluck sign up sheet: Pick what you bring or add your own, and see who brings what."></picture></a>

# Potluck sign up sheet

Pick what you bring or add your own, and see who brings what.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/bring-list)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Bring list is a sign up sheet for a picnic where everybody says what they bring.
Type your name, press "I'll bring it" beside a thing, or add something of your own. Remove takes it off again.
One visitor can add up to five things, and everybody sees what is still needed.
On your copy the list also says who brings what; in the public demo it names only you and counts the others.
The page's author can take anything off the list.

## Make it yours

- A barbecue, a brunch or a street party with your own list of dishes.
- A moving day: boxes, tape, a van and strong arms instead of salad and bread.
- A class trip or a club camp: who brings the tent, the ball and the first aid kit.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/bring-list), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
The things to bring stand in the rows (data-item) and in "choices" of the settings block that goes out as "state": change them in both, spelled alike, or new things count as "other".
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/bring-list
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
The things to bring stand in the rows (data-item) and in "choices" of the settings block that goes out as "state": change them in both, spelled alike, or new things count as "other".
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/bring-list/index.html is its template.
The things to bring stand in the rows (data-item) and in "choices" of the settings block that goes out as "state": change them in both, spelled alike, or new things count as "other".
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../guestbook/README.md"><img src="../../media/hero/guestbook-card.webp" width="135" alt="Guestbook"></a> <a href="../wedding-guestbook/README.md"><img src="../../media/hero/wedding-guestbook-card.webp" width="135" alt="Wedding guest book"></a> <a href="../trip-planner/README.md"><img src="../../media/hero/trip-planner-card.webp" width="135" alt="Trip planner"></a> <a href="../movie-club/README.md"><img src="../../media/hero/movie-club-card.webp" width="135" alt="Movie club"></a>

[Guestbook](../guestbook/README.md) · [Wedding guest book](../wedding-guestbook/README.md) · [Trip planner](../trip-planner/README.md) · [Movie club](../movie-club/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: event, food, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `items` shared, 5 per visitor, item: Salad, Bread, Drinks, Fruit, Dessert, Plates and cups. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `items` | made by `add()`, one per thing | `{ item, name }` | everybody, names too; the totals by `item` |

`demo.json` = the same list as private: visitors then see "2 bringing" instead of other people's names.

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, author role, totals, list, own name; enables the buttons last |
| `render()` | names into the rows of `#wanted`, everything else into `#extra` |
| `paint(totals)` | counts and "Still needed"; reads the list again when others changed it or its last reading failed (`stale`) |
| `bring(item, btn)`, `drop(d, what, btn)` | `items.add()`, each thing once per visitor; `items.remove(d.key)`, then the focus goes to the row beside it |
| submit of `#other-form` | a wanted thing typed by hand goes to its own row |
| `showNote()` | no saving here: the list stays readable, all controls go |
| `keep()` | unsent name and thing in `sessionStorage` |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all entries, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` |

Traps:
- One wanted thing = two places, spelled alike: `choices` in the settings block and `data-item` of its row. A thing outside `choices` is saved too and counted as `other`.
- The name is stored with each entry; a new name does not change older ones.
- The limit of five is `maxDocsPerVisitor`; the server says when it is reached.
- `busy` stops `paint()` from reading the list while the page's own change is under way.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
