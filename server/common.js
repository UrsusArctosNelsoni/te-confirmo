import { createClient } from "@supabase/supabase-js";
export const admin = () =>
  createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
export const enabled = () =>
  process.env.LIVE_WHATSAPP === "true" &&
  process.env.META_ACCESS_TOKEN &&
  process.env.META_PHONE_NUMBER_ID &&
  process.env.META_GRAPH_VERSION &&
  process.env.CRON_SECRET &&
  process.env.META_APP_SECRET &&
  process.env.META_VERIFY_TOKEN;
export function checked(result) {
  if (result.error) throw result.error;
  return result.data;
}
export function plan(w, now = new Date()) {
  const start = +now;
  const deadline = Date.parse(w.deadline + "T23:59:59-06:00");
  const day = 86400000;
  const venue = Date.parse(w.date + "T10:00:00-06:00") - 10 * day;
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
      for (let i = 1; i <= w.rounds; i++)
        add("reminder" + i, start + ((deadline - start) * i) / (w.rounds + 1));
    }
    if (w.directions && (w.link || w.venue))
      add("directions", Math.max(venue, start));
  }
  return jobs;
}
export function payload(w, g, kind) {
  const names = JSON.parse(process.env.META_TEMPLATE_NAMES || "[]");
  const when = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(w.date + "T12:00Z"));
  let name, values;
  if (kind === "invite") {
    name = names[w.design];
    const fields = [g.name, w.couple, when, String(g.seats)];
    values =
      w.design === 2
        ? [fields[0], fields[1], fields[2], fields[3]]
        : w.design === 4
          ? [fields[1], fields[0], fields[2], fields[3]]
          : fields;
    values.push(
      [w.venue, w.link, w.attachment].filter(Boolean).join(" · ") ||
        "Consulta los detalles con la pareja.",
    );
  } else if (kind === "directions") {
    name = process.env.META_DIRECTIONS_TEMPLATE;
    values = [g.name, w.couple, [w.venue, w.link].filter(Boolean).join(" · ")];
  } else {
    name = process.env.META_REMINDER_TEMPLATE;
    values = [g.name, w.couple, String(g.seats), w.deadline];
  }
  if (!name) throw Error("Falta una plantilla aprobada.");
  return {
    messaging_product: "whatsapp",
    to: g.phone.replace("+", ""),
    type: "template",
    template: {
      name,
      language: { code: process.env.META_TEMPLATE_LANGUAGE || "es_MX" },
      components: [
        {
          type: "body",
          parameters: values.map((text) => ({ type: "text", text })),
        },
      ],
    },
  };
}
