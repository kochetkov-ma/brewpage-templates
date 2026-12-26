---
source_sha256: 8e5869676a11e1d46c19303db0f38e7bdf1daf44a20460d218db5916e3131ba2
manual: todo
---

# Job application form: manual scenario

The browser test proves that applications and files are saved, replaced and removed, and that a reload keeps typed answers. These steps judge what it cannot: look, feel and wording, and one upload to the real server.

## Setup

1. `node tests/fixtures.js job-application` starts the page with no applications and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do steps 1 to 9 at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.
3. Keep two PDFs under 5 MB at hand, one of them with a name longer than 40 letters, and one picture.
4. Step 10 runs once, on a test copy: `index.html` published on BrewPage in the signed-in test profile. You need the link of the copy and a sign-in link for that profile. Without them write "not run" and leave the status at `todo`.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say who is hiring (Fernhill Studio), that there are two steps, and that you are on the first. Next is the only filled button. | |
| 2 | Press Next with nothing filled in, then type a name. | Both red lines stand right under their own field and say what to do. The cursor is in Full name, and its line goes while you type, the one under Email stays. | |
| 3 | Fill in name and email, press Next and watch the numbers above the form (left of it at 1280 px). | The 1 turns into a tick, the 2 fills with colour, the heading "Step 2 of 2: The role" and the first question are in sight. It is clear that nothing was sent yet. | |
| 4 | Choose the picture as your résumé, type a link and clear it, then choose the PDF with the long name. | The refusal says that only PDFs are taken and offers a link instead; it goes once a link stands there. The PDF's name wraps inside its box, its size stands behind it, and "Remove file" is easy to hit with a thumb. | |
| 5 | Reload the page, then choose the long-named PDF again. | You are still on step 2 and your answers are there. The red line under the box names the file to choose again and says how to go on without it; it goes once the file is chosen. | |
| 6 | Choose "Other" as the role, scroll down and press Send application. Then fill in the rest and press it again. Watch the picture at the top. | The refused send brings the question back into sight with its heading, and the notice covers neither. In the question about the role only the empty box "Which role?" is red; other unanswered questions are red too. Then a paper plane flies in once, for about a second, and the words that invite you to apply are gone. The green card reads like a receipt: every answer is there in your words, the file is a link, and nobody would send twice out of doubt. | |
| 7 | Press "Edit my application", go to step 2, choose the other PDF, press "Update my application". Then press "Remove my application" twice, quickly, and "Keep it". | Your answers are all still there. "Keep what I sent" is a clear way out, and "Update my application" is the strongest button. Afterwards a small "changed" rises beside the word Résumé only, covers nothing and is gone within a second; the plane does not fly again. The removal asks first, its question is in sight, and the quick second press removes nothing. | |
| 8 | Become a second visitor and apply with a link instead of a PDF, then become the author. Press Remove on the application with the link and wait five seconds. Then go offline, press Remove and "Sure?", go online and do both again. | Two applications can be told apart at a glance: name and role first, file or link in colour. The strip "Author view" and the block marked "Only you" clearly do not belong to the applicants' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." slides in at the top of the window and leaves by itself, the other row stays. | |
| 9 | Open the "Framed" address as a new visitor. | At 375 px the title, both step numbers and the first fields are visible without scrolling. Nothing looks squeezed, Next is reached with one short scroll at most. | |
| 10 | On the test copy: open its link in a private window and apply with a real PDF. Reload, open the file from the green card. Then open the sign-in link in another browser, open the copy there and open the file from the block "Applications". At last press Remove in that block, then "Sure?", and reload the tab with the file and the private window. | "Uploading your résumé..." shows before "Your application is sent."; if a human check appears, it is understandable and does not lose your answers. Both times the PDF opens and is the one you chose. After "Removed." the row is gone, the tab with the file shows no PDF any more, only a short technical text on an empty page: the address answers "not found" (404), and the private window shows the empty form. Delete the test copy afterwards. | |
