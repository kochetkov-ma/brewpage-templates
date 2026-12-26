<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/blog-post"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/blog-post-still.webp"><img src="../../media/hero/blog-post.webp" width="560" alt="Blog post: Read a short illustrated post, with comments where they are switched on."></picture></a>

# Blog post

Read a short illustrated post, with comments where they are switched on.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/blog-post)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A short post about growing tomatoes on a balcony: title, author, a drawing with a caption, a quote.
Readers write nothing into the page. Comments are a BrewPage setting: when they are on, a round button in the corner opens them.
On your own copy they start switched off; with a free BrewPage profile you can switch them on.

## Make it yours

- Your own story or travel note, with one drawing or photo.
- News from a club, a shop or a building site.
- A recipe or a how-to that people can comment on once you switch comments on.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/blog-post), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html as the start of my own page.
Ask me for my content first.
Keep the layout and the footer.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/blog-post
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html and make one change: [describe it].
Change nothing else.
Keep the layout and the footer.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the layout and the footer.
Do not publish a new page.
```

</details>

## More templates

<a href="../link-page/README.md"><img src="../../media/hero/link-page-card.webp" width="135" alt="Link page on your domain"></a> <a href="../booking/README.md"><img src="../../media/hero/booking-card.webp" width="135" alt="Book a time"></a> <a href="../riddle-lock/README.md"><img src="../../media/hero/riddle-lock-card.webp" width="135" alt="Riddle lock"></a> <a href="../quiz/README.md"><img src="../../media/hero/quiz-card.webp" width="135" alt="Quiz with answers"></a>

[Link page on your domain](../link-page/README.md) · [Book a time](../booking/README.md) · [Riddle lock](../riddle-lock/README.md) · [Quiz with answers](../quiz/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: comments, no-data

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: none, the page saves nothing.
<!-- /gen:state -->

No list, no key, no form, no SDK. The one script marks the page as framed (`html.framed`).

| Part | What it is |
|---|---|
| `.kicker`, `h1`, `.byline` | blog name, title, initials with name and reading time |
| `.lede` | first paragraph, larger; a drop cap from 1200 px on |
| `figure svg` | drawing of 640 x 300; `#leaf`, `#truss`, `#pot` are drawn once and reused by `<use>` |
| `.sky` to `.shine` | its colours, nearly all from the variables at the top, so dark is the same balcony by night |
| `:where(.framed)` rules | the same post, tighter, in a frame below 760 px |

Traps:
- New post: change `<title>`, `meta description`, the blog name in `.kicker`, `h1`, the author's name, initials (`.avatar`) and reading time in `.byline`, and the drawing with its `aria-label` and caption.
- The footer sentence about the round button is true with and without comments. Keep it so: the page cannot know whether they are on.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
