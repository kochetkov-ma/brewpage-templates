// Booking server code: gives each time of next week to one person and messages the page's author.
// Your own times: edit SLOTS here and the same times in the page (ids: the day as mon, tue, wed, thu, fri, sat or sun, then letters, numbers, - and _).
const SLOTS = new Map([
  ["mon-10", "Monday, 10:00"], ["mon-13", "Monday, 13:00"], ["mon-16", "Monday, 16:00"],
  ["wed-10", "Wednesday, 10:00"], ["wed-13", "Wednesday, 13:00"], ["wed-16", "Wednesday, 16:00"],
  ["fri-10", "Friday, 10:00"], ["fri-13", "Friday, 13:00"], ["fri-16", "Friday, 16:00"],
]);
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// Day `n` of next week, counted in UTC as in the page: 0 = its Monday.
function nextWeek(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 8 - (d.getUTCDay() || 7) + n);
  return d;
}

export const endpoints = {
  async book(req, bp) {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const time = SLOTS.get(b.slot);
    const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
    if (!time) return { ok: false, say: "Pick a time from the list." };
    if (!name || [...name].length > 60) return { ok: false, say: "Enter your name, up to 60 characters." };
    // Only next week can be booked: an old page, a wrong clock or a made-up week gets nothing.
    if (b.week !== nextWeek(0).toISOString().slice(0, 10)) return { ok: false, say: "These times are not for next week. Check the date on your device, then reload the page." };
    // create() is atomic: of two people pressing at once, one gets the time in that week and the other gets null.
    const made = await bp.data.create("slots", b.week + "_" + b.slot, { taken: true });
    if (!made) return { ok: false, taken: true, say: "Just taken. Pick another time." };
    // The name goes only into the message: every visitor can read the list. A failed message keeps the booking.
    const day = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", timeZone: "UTC" }).format(nextWeek(DAYS.indexOf(b.slot.slice(0, 3))));
    try {
      await bp.notify.owner({ title: "New booking", text: name + ", " + time + ", " + day, link: req.page.url, channels: ["telegram", "email"] });
    } catch (e) {
      console.warn("Booked, but the message was not sent: " + e.message);
      return { ok: true, id: made.id, time, say: "Your name did not get through. Please tell this page's author that this time is yours." };
    }
    // The entry's id tells this booking from a later one of the same time.
    return { ok: true, id: made.id, time };
  },
};
