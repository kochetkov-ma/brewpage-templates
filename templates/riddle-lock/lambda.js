// Riddle lock server code: the answer lives here, never in the page.
// New riddle: edit RIDDLE below and the riddle text in the page. A guess may hold an answer in a sentence, in the plural or with spaces in it.
const RIDDLE = {
  answers: ["keyboard"],
  reveal: "a keyboard",
  hints: [[3, "Hint: you probably used one today."], [6, "Hint: it starts with K."]],
};

// Any script: accents dropped, letters, numbers and their marks kept, the rest is a space.
const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u{300}-\u{36f}]/gu, "")
  .replace(/[^\p{L}\p{N}\p{M} ]+/gu, " ").replace(/\s+/g, " ").trim();
const ANS = RIDDLE.answers.map((a) => norm(a).replaceAll(" ", ""));

// Edit distance, stops early once it is over `max`.
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      low = Math.min(low, cur[j]);
    }
    if (low > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
// "key board" is as right as "keyboard", so a space may stand between any two letters.
const right = (g) => ANS.some((a) => new RegExp(`(^| )${[...a, "s?"].join(" ?")}( |$)`).test(g));
// Close: the whole guess or one word of it is at most two letters off.
const near = (g) => [g.replaceAll(" ", ""), ...g.split(" ")].some((w) => w.length >= 4 && ANS.some((a) => dist(w, a, 2) <= 2));

export const endpoints = {
  async guess(req, bp) {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const g = norm(typeof b.answer === "string" ? b.answer.slice(0, 80) : "");
    const tries = Number.isSafeInteger(b.tries) && b.tries > 0 ? Math.min(b.tries, 999) : 1;
    if (!g) return { ok: false, say: "Type an answer first." };
    if (!right(g)) {
      const hint = RIDDLE.hints.filter(([n]) => tries >= n).map(([, t]) => t).pop() || null;
      return near(g) ? { ok: false, close: true, say: "So close! Check the spelling.", hint }
        : { ok: false, say: "Not quite. Try again.", hint };
    }
    // One solve per visitor: create() is atomic and returns null when the key is taken.
    // Place = newest stored place + 1: removing an older solve frees no number, removing the newest one does.
    const key = "s-" + String((req.visitor && req.visitor.id) || "anon").replace(/[^A-Za-z0-9]/g, "");
    const { items } = await bp.data.list("solves", { order: "-createdAt", limit: 1 });
    const top = items && items[0] && items[0].value && Number.isSafeInteger(items[0].value.n) ? items[0].value.n : 0;
    const made = await bp.data.create("solves", key, { n: top + 1, tries });
    if (made) return { ok: true, first: true, rank: top + 1, answer: RIDDLE.reveal, say: "Unlocked!" };
    const was = await bp.data.get("solves", key);
    const rank = was && Number.isSafeInteger(was.n) ? was.n : top;
    return { ok: true, first: false, rank, answer: RIDDLE.reveal, say: "You cracked it before." };
  },
};
