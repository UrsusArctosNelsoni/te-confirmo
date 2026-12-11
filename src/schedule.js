import {flowSettings} from "./flow.js";
export function plan(w, now = new Date()) {
  const flow=flowSettings(w);
  const start = +now;
  const deadline = Date.parse(w.deadline + "T23:59:59-06:00");
  const day = 86400000;
  const venue = Date.parse(w.date + "T10:00:00-06:00") - flow.days * day;
  if (
    !Number.isFinite(deadline) ||
    !Number.isFinite(venue) ||
    deadline <= start ||
    w.deadline > w.date
  )
    throw Error("Revisa las fechas de la boda y del cierre.");
  const jobs = [];
  for (const g of w.guests) {
    if (g.status === "Declinado") continue;
    const add = (kind, due) =>
      jobs.push({
        wedding: w.id,
        guest: g.id,
        phone: g.phone,
        kind,
        due: new Date(due).toISOString(),
      });
    if (g.status === "Pendiente") {
      add("invite", start);
      for (let i = 1; i <= flow.rounds; i++)
        add("reminder" + i, start + ((deadline - start) * i) / (flow.rounds + 1));
    }
    if (flow.directions)
      add("directions", Math.max(venue, start));
  }
  return jobs;
}
