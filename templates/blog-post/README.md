<!-- gen:head -->
# Blog post

Read a short illustrated post, with comments where they are switched on.

Tags: comments, no-data

[Open](https://brewpage.app/templates/blog-post) · [Code](index.html)
<!-- /gen:head -->

## What it does

A short post about growing tomatoes on a balcony: title, author, a drawing with a caption, a quote.
Everything is in one file, the drawing too, and it reads well on a phone, on a wide screen and in the dark.
Readers write nothing into the page itself. Comments are a BrewPage setting: when they are on, a round button in the corner opens them.
On your own copy comments start switched off.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html. Ask me for my content first, then put it into the page. Keep the layout and the footer. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html. The change I want: [describe it]. Change nothing else. Keep the layout and the footer. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/blog-post/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the layout and the footer.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/blog-post. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fblog-post.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: none, the page saves nothing.
<!-- /gen:state -->

No list, no key, no form, no SDK. The one script marks the page as framed (`html.framed`).

| Part | What it is |
|---|---|
| `.kicker`, `h1`, `.byline` | blog name, title, initials with name and reading time |
| `.lede` | first paragraph, larger; a drop cap from 1200 px on |
| `figure svg` | drawing of 640 x 300; `#leaf`, `#truss`, `#pot` are drawn once and reused by `<use>` |
| `.sky` to `.shine` | its colours, all from the variables at the top, so dark is the same balcony by night |
| `blockquote` | pull quote; the mark sits on its upper line |
| `:where(.framed)` rules | the same post, tighter, inside a frame below 760 px |

Traps:
- New post: change `<title>`, `meta description`, `h1`, the initials in `.avatar`, the reading time (about 200 words a minute), and the drawing with its `aria-label` and caption.
- The footer sentence about the round button is true with and without comments. Keep it so: the page cannot know whether they are on, so ask readers for a reply only once you have switched them on.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Link page on your domain](../link-page/README.md) · [Book a time](../booking/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
