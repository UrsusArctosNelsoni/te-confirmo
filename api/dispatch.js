import {needsManualInvitation} from "../src/phone.js";
import {guestChoices,surveyReplyFor} from "../src/guest-choices.js";
import {sendablePhone} from "../src/phone.js";
import {flowSettings} from "../src/flow.js";
import { selection, stageMessage } from "../src/journey.js";
import { admin, enabled, checked, payload } from "../server/common.js";
export default async function handler(req, res) {
  if (
    !enabled() ||
    req.headers.authorization !== "Bearer " + process.env.CRON_SECRET
  )
    return res.status(403).end();
  const db = admin();
  const batch = checked(await db.rpc("claim_jobs"));
  await Promise.all(
    batch.map(async (j) => {
      const finish = async (state, detail, meta_id = null) =>
        checked(
          await db
            .from("jobs")
            .update({ state, detail, meta_id })
            .eq("id", j.id),
        );
      let attempted = false;
      try {
        const { data: w } = checked(
          await db.from("weddings").select("data").eq("id", j.wedding).single(),
        );
        const g = w.guests.find((x) => x.id === j.guest);
        const stop = checked(
          await db
            .from("optouts")
            .select("phone")
            .eq("phone", j.phone)
            .maybeSingle(),
        );
        const flow=flowSettings(w);
        const companion = /^preferences:(\d+)$/.exec(j.kind);
        const acknowledgment = j.kind==="preference_ack";
        const receipt = j.kind==="receipt" || Boolean(companion) || acknowledgment;
        const confirmedOnly = j.kind==="directions" || j.kind==="eventDetails";
        if ((j.kind==="eventDetails" && !flow.eventDetails) || (receipt && !flow.thanks) || (j.kind==="directions" && !flow.directions) || (j.kind.startsWith("reminder") && Number(j.kind.slice(8))>flow.rounds)) return await finish("skipped","Disabled in message flow");
        if ((j.kind==="invite" || /^reminder[1-3]$/.test(j.kind)) && g && needsManualInvitation(g))
          return await finish("skipped", "Seguimiento manual (EE. UU.)");
        const countPrompt = j.kind.startsWith("count:");
        const end = new Date(
          (confirmedOnly || receipt ? w.date : w.deadline) + "T23:59:59-06:00",
        );
        if (
          !g || !sendablePhone(g) ||
          g.phone !== j.phone ||
          stop ||
          Date.now() > +end ||
          g.status === "Declinado"
        )
          return await finish("skipped", "Ineligible");
        if (
          countPrompt &&
          (!g.awaitingCount ||
            g.status !== "Pendiente" ||
            Date.now() - Date.parse(g.lastReplyAt) >= 86400000)
        )
          return await finish(
            "skipped",
            "Seat count already resolved or expired",
          );
        if (g.awaitingCount && j.kind.startsWith("reminder"))
          return await finish("skipped", "Awaiting seat count");
        if (confirmedOnly && g.status !== "Confirmado") {
          if (g.status === "Pendiente" || g.status === "Revisar") {
            checked(
              await db
                .from("jobs")
                .update({
                  state: "queued",
                  due: new Date(Date.now() + 3600000).toISOString(),
                })
                .eq("id", j.id),
            );
            return;
          }
          return await finish("skipped", "RSVP");
        }
        if (
          receipt &&
          (g.status !== "Confirmado" ||
            Date.now() - Date.parse(g.lastReplyAt) >= 24 * 3600000)
        )
          return await finish("skipped", "Service window or RSVP changed");
        if (
          !countPrompt &&
          !confirmedOnly && !receipt &&
          g.status !== "Pendiente"
        )
          return await finish("skipped", "RSVP");
        const seat = companion ? Number(companion[1]) : 1;
        const choices = receipt && !acknowledgment && guestChoices(w,selection(w,"thanks"),seat,g.confirmed);
        if (companion && (!choices || seat>g.confirmed)) return await finish("skipped","Guest preferences changed");
        if (acknowledgment && !j.outbound?.text?.body) return await finish("skipped","No acknowledgment configured");
        const body = j.outbound ? {...j.outbound,to:g.phone.slice(1)} : countPrompt
          ? {
              messaging_product: "whatsapp",
              to: g.phone.slice(1),
              type: "text",
              text: {
                body:
                  (w.eventType && w.eventType !== "Boda" ? "¡Gracias! ¿Cuántos lugares confirmas para " : "¡Gracias! ¿Cuántos lugares confirmas para la boda de ") +
                  w.couple +
                  "? Responde con un número del 1 al " +
                  g.seats +
                  ".",
              },
            }
          : choices ? {
              messaging_product:"whatsapp", to:g.phone.slice(1), type:"interactive",
              interactive:{type:"list", body:{text:companion ? "Elige el menú de la persona "+seat+"." : stageMessage(w,g,"thanks").body}, ...choices}
            } : receipt
            ? {
                messaging_product: "whatsapp",
                to: g.phone.slice(1),
                type: "text",
                text: {
                  body: stageMessage(w, g, "thanks").body,
                },
              }
            : payload(w, g, j.kind);
        if (!checked(await db.rpc("reserve_flow_send",{job_id:j.id}))) return await finish("skipped","Interaction limit reached");
        if (Object.hasOwn(j,"outbound")) checked(await db.from("jobs").update({outbound:body,...(choices && {survey_ack:j.survey_ack ?? surveyReplyFor(w,selection(w,"thanks"))}),attempted_at:new Date().toISOString()}).eq("id",j.id));
        attempted = true;
        const r = await fetch(
          "https://graph.facebook.com/" +
            process.env.META_GRAPH_VERSION +
            "/" +
            process.env.META_PHONE_NUMBER_ID +
            "/messages",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + process.env.META_ACCESS_TOKEN,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(12000),
          },
        );
        const v = await r.json();
        if (!r.ok) return checked(await db.from("jobs").update({state:"failed", detail:["WhatsApp " + (v.error?.code || r.status), v.error?.message].filter(Boolean).join(" · ").slice(0,500), budget_reserved:false}).eq("id",j.id));
        if (!v.messages?.[0]?.id) throw Error();
        await finish("accepted", null, v.messages[0].id);
      } catch {
        await finish(attempted ? "uncertain" : "failed", "Review before retry");
      }
    }),
  );
  return res.json({ processed: batch.length });
}
