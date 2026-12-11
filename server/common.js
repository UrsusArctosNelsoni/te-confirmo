import {slotIndex} from "../src/flow.js";
import { stageMessage } from "../src/journey.js";
import {
  templates,
  invitationText,
  customIndex,
  customError,
  details,
  mediaFor,
  seatLabel,
  greetingName,
} from "../src/model.js";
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
export { plan } from "../src/schedule.js";
function approvedCustom(w, stage, media = "none", text = w.customMessages?.[stage]) {
  if (customError(stage, text)) throw Error("Revisa el texto personalizado.");
  const entries = JSON.parse(process.env.META_CUSTOM_TEMPLATES || "[]");
  return entries.find(entry => entry.stage === stage && entry.text === text && entry.media === media)?.name;
}
export function payload(w, g, kind) {
  const generalEvent = w.eventType && w.eventType !== "Boda";
  const names = JSON.parse((generalEvent ? process.env.META_GENERAL_INVITE_TEMPLATES : process.env.META_TEMPLATE_NAMES) || "[]");
  const when = new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(w.date + "T12:00Z"));
  let name, values;
  const extras = [];
  if (kind === "invite") {
    const media = mediaFor(w);
    const variants = names[w.design];
    name =
      typeof variants === "string" && media.kind === "none"
        ? variants
        : variants?.[media.kind];
    if (w.templateText?.invite?.[w.design]) name = approvedCustom(w, "invite", media.kind, invitationText(w));
    if (w.design === customIndex) name = approvedCustom(w, "invite", media.kind);
    if (
      !templates[w.design] ||
      !["none", "image", "document"].includes(media.kind)
    )
      throw Error("Plantilla inválida.");
    if (media.kind !== "none") {
      const url = new URL(media.url);
      if (url.protocol !== "https:")
        throw Error("El archivo necesita una URL HTTPS.");
      extras.push({
        type: "header",
        parameters: [
          {
            type: media.kind,
            [media.kind]: {
              link: url.href,
              ...(media.kind === "document"
                ? { filename: media.name || "Invitación.pdf" }
                : {}),
            },
          },
        ],
      });
    }
    const fields = {
      nombre: greetingName(g),
      pareja: w.couple,
      fecha: when,
      lugares: seatLabel(g.seats),
    };
    values = Array.from(
      invitationText(w).matchAll(/\{(\w+)\}/g),
      (m) => fields[m[1]],
    );
    values.push(details(w));
  } else {
    const directions = kind === "directions";
    const second = kind === "reminder2" && (w.templateText?.followup2?.[slotIndex(w,"followup2")] || w.messageStyles?.followup2 !== undefined || w.flowVariants?.followup2 === undefined && !!process.env.META_FOLLOWUP2_TEMPLATES);
    const stage = directions ? "reminder" : second ? "followup2" : "followup";
    const index = slotIndex(w, directions ? "reminder" : kind.replace("reminder","followup"));
    const configured = second ? (generalEvent ? process.env.META_GENERAL_FOLLOWUP2_TEMPLATES : process.env.META_FOLLOWUP2_TEMPLATES) : generalEvent ? (directions ? process.env.META_GENERAL_REMINDER_TEMPLATES : process.env.META_GENERAL_FOLLOWUP_TEMPLATES) : directions ? process.env.META_EVENT_REMINDER_TEMPLATES : process.env.META_FOLLOWUP_TEMPLATES;
    const legacy = directions ? process.env.META_DIRECTIONS_TEMPLATE : process.env.META_REMINDER_TEMPLATE;
    name = JSON.parse(configured || "[]")[index] || (!second && !generalEvent && index === 0 ? legacy : undefined);
    if (w.templateText?.[stage]?.[index]) name = approvedCustom(w, stage, "none", w.templateText[stage][index]);
    if (index === customIndex) name = approvedCustom(w, stage);
    values = stageMessage(w, g, stage, index).values;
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
        ...extras,
        ...(values.length ? [{ type: "body", parameters: values.map((text) => ({ type: "text", text })) }] : []),
        ...(kind === "invite"
          ? ["yes", "no"].map((answer, i) => ({
              type: "button",
              sub_type: "quick_reply",
              index: String(i),
              parameters: [{ type: "payload", payload: "rsvp_" + answer }],
            }))
          : []),
      ],
    },
  };
}
