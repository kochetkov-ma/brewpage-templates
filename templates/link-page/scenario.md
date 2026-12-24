---
source_sha256: 32f8f5b85a3845c4f3f62505c879c8a2431b9c4adf2d66896610d34a0ef60f5f
manual: passed
---

# Link page: manual scenario

The browser test proves that links open and addresses are saved. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js link-page` starts the page with no subscribers and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time. The pages behind the links are outside, so here their tabs stay empty.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say who this is (Mina Costa, an illustrator) and that four places wait to be opened. The face is what you remember. | Mina Costa, "Illustrator. Plants, maps and small books.", and four framed rows from Portfolio to Write to me. The round face with the pencil in her hair was the largest and most colourful thing. At 1280 px she stood on the left, the rows beside her. |
| 2 | Reload and watch the twigs beside the face. | They grow outwards leaf by leaf in under a second and then rest. At 1280 px there is one twig, on the right. Nothing else moves. | The stem came first, then leaf after leaf, last the red berries; after about 0.8 seconds the page stood still. At 375 px a twig on each side, at 1280 px one, on the right. Nothing else moved. |
| 3 | Go through the four links with your eyes only. | Each says in its small line what you will find, its picture fits it, and no line at 375 px is cut or lonely with one word. | Map: "Book covers, maps and magazine work". Framed print: "Signed A4 and A3 prints". Notebook: "A new page from the studio every week". Envelope: "Commissions and school visits". Each one stayed on a single line at 375 px, none was cut. |
| 4 | Press Print shop, anywhere on its row, then come back. | The row gives way under your finger. A new tab opens and this page is where you left it. | Pressed near its lower left corner: the row shrank a little, turned pink, brown in the dark, and its picture tilted. A new tab opened, and the page behind it had not moved. |
| 5 | Go to the newsletter, type "mina" and press Join. | You are told that this is no email address, right at the field, in words you understand. The line below the field says who will see the address. | The browser's bubble at the field said "Please include an '@' in the email address. 'mina' is missing an '@'.", and the cursor stayed in the field. Below it stood "This page's author sees your email."; at 1280 px the bubble lay over that line until it went. |
| 6 | Type a real address and press Join. | The card turns green, a tick is stamped, "Be the first to join" becomes "1 subscriber". You know how to change the address and how to get off the list. | The card turned green with a tick, "+1" rose beside the number and "Be the first to join" became "1 subscriber". "You're on the list: mina@example.com. Use Update to change it." stood below the field, Leave beside it. The dark card was deep green. |
| 7 | Send another address, then press Leave, wait, press it again and then "Sure?". | Update fills with colour only while the field holds another address. The first is answered with "Your address is saved." Leave only asks, and the question goes away by itself; after "Sure?", beside the number a small −1 rises; it is gone within a second and crosses no word. It is clear that you never were on the list twice, and the field is empty again. | Update filled with orange once another address stood in the field and was an outline again after "Your address is saved."; the number stayed "1 subscriber". Leave became a filled "Sure?" and was Leave again after 4 seconds; a quick double press only asked. After "Sure?" a small −1 stood free to the right of "Be the first to join" and was gone after about 0.7 seconds; the field was empty. |
| 8 | Without the mouse: Tab to the field, join with Enter, go on to Leave, press it, wait a second and press "Sure?". | You always see where you are: on Update or in the field after joining, on Join after leaving. | The orange ring went over the four links into the field, stayed there after Enter, went on to Update and Leave, stayed on "Sure?" and stood on Join after leaving. |
| 9 | Join again, become a second visitor and join too. | You see how many joined, but no address other than your own. | The second visitor read "1 subscriber" before and "2 subscribers" after joining, and only "You're on the list: ben@example.org". The first address was nowhere on the page. |
| 10 | Become the author, press Copy emails, paste them into a note, then press Remove on one twice, quickly. Wait, press Remove again and then "Sure?". | The strip at the top and the block "Subscribers" clearly do not belong to the visitors' page. The note holds one address per line. The quick double press only asks "Sure?", and the question goes away by itself. After "Sure?" only that row goes and "Removed." stands in the block. | A filled strip "Author view" at the top and a framed block "Only you" stood apart from the page. The clipboard held two lines, one address each, and "Copied 2 emails." stood below. The quick double press only asked "Sure?", which was Remove again after 4 seconds. Then only that row went, "Removed." came and the number was "1 subscriber". |
| 11 | Open the "Framed" address. | At 375 px the face, the name and all four links are visible without scrolling, and nothing looks squeezed. | At 375 px the face, the name and the four links ended at 463 of 640, the newsletter with its button fitted below them too. At 1280 px everything was in view as well. Nothing was squeezed. |
