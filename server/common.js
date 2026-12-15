import {endingFor,defaultEnding,withEnding} from "../src/message-ending.js";
import {detailNotes,detailValues,detailError,detailMap} from "../src/event-details.js";
import {slotIndex} from "../src/flow.js";
import { stageCopy,stageMessage } from "../src/journey.js";
import {
  templates,
  invitationText,
  templateOverride,
  customError,
  details,
  mediaFor,
  messageFields,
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
function approvedCustom(w, stage, media = "none", text = w.customMessages?.[stage], closing) {
  if (customError(stage, text)) throw Error("Revisa el texto personalizado.");
  const entries = JSON.parse(process.env.META_CUSTOM_TEMPLATES || "[]");
  return entries.find(entry => entry.stage === stage && entry.text === text && entry.media === media && (closing === undefined ? entry.closing === undefined : entry.closing === closing))?.name;
}
export function payload(w, g, kind) {
  const generalEvent = w.eventType && w.eventType !== "Boda";
  const names = JSON.parse((generalEvent ? process.env.META_GENERAL_INVITE_TEMPLATES : process.env.META_TEMPLATE_NAMES) || "[]");
  let name, values;
  const extras = [];
  if (kind === "invite") {
    const media = mediaFor(w);
    const variants = names[w.design];
    name =
      typeof variants === "string" && media.kind === "none"
        ? variants
        : variants?.[media.kind];
    const ending=endingFor(w,"invite",w.design);
    const modified=ending!==defaultEnding("invite");
    const raw=modified?withEnding(invitationText(w),ending):invitationText(w);
    if(modified)name=approvedCustom(w,"invite",media.kind,raw,ending);
    else if (templateOverride(w,"invite",w.design)) name = approvedCustom(w, "invite", media.kind, invitationText(w));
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
    const fields = messageFields(w, g, "invite");
    values = Array.from(
      raw.matchAll(/\{(\w+)\}/g),
      (m) => fields[m[1]],
    );
    if(!modified)values.push(details(w));
  } else if (kind === "eventDetails") {
    const index = slotIndex(w,"eventDetails");
    const content = w.eventDetailContent?.[index] || {};
    const media = content.media || {kind:"none"};
    const address = content.address?.trim();
    const [transport,tips]=detailNotes(w,index);
    const logistics = [
      transport && "Transporte: "+transport,
      tips && "Recomendaciones: "+tips,
      address && address+" · https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(address)
    ].filter(Boolean).join(" · ");
    const key = media.kind + (logistics ? "_details" : "");
    const variants = JSON.parse(process.env.META_EVENT_DETAILS_TEMPLATES || "[]")[index];
    const edited = templateOverride(w,"eventDetails",index);
    const ending=endingFor(w,"eventDetails",index);
    if(detailError(stageCopy(w,"eventDetails",index),detailValues(w,index)))throw Error("Revisa los datos en Detalles del evento.");
    name = ending ? approvedCustom(w,"eventDetails",key,stageCopy(w,"eventDetails",index),ending) : edited ? approvedCustom(w,"eventDetails",key,edited) : variants?.[key];
    const message=stageMessage(w,g,"eventDetails",index);
    const map=detailMap(w,index,message.body);
    const buttons=JSON.parse(process.env.META_EVENT_MAP_BUTTONS || "{}")[name];
    values=message.values;
    if(map && buttons){
      const destination=new URL(map);
      const button=buttons.find(({prefix})=>destination.origin===new URL(prefix).origin && map.startsWith(prefix) && map.length>prefix.length);
      if(!button?.name)throw Error("El enlace no coincide con el botón de mapa aprobado para esta plantilla.");
      name=button.name;
      values=values.map(value=>String(value).replaceAll(map,"Ver mapa"));
      if(logistics)values.push([transport && "Transporte: "+transport,tips && "Recomendaciones: "+tips,address].filter(Boolean).join(" · "));
      extras.push({type:"button",sub_type:"url",index:"0",parameters:[{type:"text",text:map.slice(button.prefix.length)}]});
    } else if (logistics) values.push(logistics);
    if (media.kind !== "none") {
      if (!["document","image"].includes(media.kind) || new URL(media.url).protocol !== "https:") throw Error("Revisa el archivo de detalles del evento.");
      extras.push({type:"header",parameters:[{type:media.kind,[media.kind]:{link:media.url}}]});
    }
  } else {
    const directions = kind === "directions";
    const second = kind === "reminder2" && (w.templateEndings?.followup2?.[slotIndex(w,"followup2")] !== undefined || w.templateText?.followup2?.[slotIndex(w,"followup2")] || w.messageStyles?.followup2 !== undefined || w.flowVariants?.followup2 === undefined && !!process.env.META_FOLLOWUP2_TEMPLATES);
    const stage = directions ? "reminder" : second ? "followup2" : "followup";
    const index = slotIndex(w, directions ? "reminder" : kind.replace("reminder","followup"));
    const configured = second ? (generalEvent ? process.env.META_GENERAL_FOLLOWUP2_TEMPLATES : process.env.META_FOLLOWUP2_TEMPLATES) : generalEvent ? (directions ? process.env.META_GENERAL_REMINDER_TEMPLATES : process.env.META_GENERAL_FOLLOWUP_TEMPLATES) : directions ? process.env.META_EVENT_REMINDER_TEMPLATES : process.env.META_FOLLOWUP_TEMPLATES;
    const legacy = directions ? process.env.META_DIRECTIONS_TEMPLATE : process.env.META_REMINDER_TEMPLATE;
    name = JSON.parse(configured || "[]")[index] || (!second && !generalEvent && index === 0 ? legacy : undefined);
    const edited = templateOverride(w, stage, index);
    const ending=endingFor(w,stage,index);
    if(ending!==defaultEnding(stage))name=approvedCustom(w,stage,"none",stageCopy(w,stage,index),ending);
    else if (edited) name = approvedCustom(w, stage, "none", edited);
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
