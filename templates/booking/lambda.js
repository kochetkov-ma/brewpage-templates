// Booking server code: gives each time to one person and messages the page's author.
// Your own times: edit SLOTS here and the same times in the page (ids: letters, numbers, - and _).
const SLOTS = new Map([
  ["mon-10", "Monday, 10:00"], ["mon-13", "Monday, 13:00"], ["mon-16", "Monday, 16:00"],
  ["wed-10", "Wednesday, 10:00"], ["wed-13", "Wednesday, 13:00"], ["wed-16", "Wednesday, 16:00"],
  ["fri-10", "Friday, 10:00"], ["fri-13", "Friday, 13:00"], ["fri-16", "Friday, 16:00"],
]);

export const endpoints = {
  async book(req, bp) {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const time = SLOTS.get(b.slot);
    const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
    if (!time) return { ok: false, say: "Pick a time from the list." };
    if (!name || [...name].length > 60) return { ok: false, say: "Enter your name, up to 60 characters." };
    // create() is atomic: of two people pressing at once, one gets the time and the other gets null.
    if (!(await bp.data.create("slots", b.slot, { taken: true }))) return { ok: false, taken: true, say: "Just taken. Pick another time." };
    // The name goes only into the message: every visitor can read the list. A failed message keeps the booking.
    try {
      await bp.notify.owner({ title: "New booking", text: name + ", " + time, link: req.page.url, channels: ["telegram", "email"] });
    } catch (e) {
      console.warn("Booked, but the message was not sent: " + e.message);
    }
    return { ok: true, time };
  },
};
