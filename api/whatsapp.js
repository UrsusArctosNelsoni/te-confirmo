import { createHmac, timingSafeEqual } from "node:crypto";
import { admin, checked } from "../server/common.js";
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  if (req.method === "GET") {
    if (
      process.env.META_VERIFY_TOKEN &&
      req.query["hub.mode"] === "subscribe" &&
      req.query["hub.verify_token"] === process.env.META_VERIFY_TOKEN
    )
      return res.status(200).send(req.query["hub.challenge"]);
    return res.status(403).end();
  }
  if (req.method !== "POST" || !process.env.META_APP_SECRET)
    return res.status(403).end();
  const parts = [];
  let size = 0;
  for await (const p of req) {
    size += p.length;
    if (size > 2000000) return res.status(413).end();
    parts.push(p);
  }
  const raw = Buffer.concat(parts);
  const received = String(req.headers["x-hub-signature-256"] || "");
  const expected =
    "sha256=" +
    createHmac("sha256", process.env.META_APP_SECRET).update(raw).digest("hex");
  if (
    !/^sha256=[a-f0-9]{64}$/.test(received) ||
    !timingSafeEqual(Buffer.from(received), Buffer.from(expected))
  )
    return res.status(403).end();
  try {
    const db = admin();
    for (const e of JSON.parse(raw).entry || [])
      for (const change of e.changes || []) {
        const v = change.value;
        if (v.metadata?.phone_number_id !== process.env.META_PHONE_NUMBER_ID)
          continue;
        for (const m of v.messages || []) {
          const choice = m.interactive?.list_reply?.id;
          const reply = choice ||
            { rsvp_yes: "Sí", rsvp_no: "No" }[
              m.button?.payload ?? m.interactive?.button_reply?.id
            ] ||
            m.text?.body ||
            m.button?.text ||
            m.interactive?.button_reply?.title ||
            "[Mensaje multimedia]";
          checked(
            await db.rpc(choice ? "record_guest_choice" : "record_reply", {
              msg: m.id,
              sender: "+" + m.from,
              reply,
              context_id: m.context?.id || null,
              received: new Date(Number(m.timestamp) * 1000).toISOString(),
            }),
          );
        }
        for (const s of v.statuses || []) {
          if (["sent", "delivered", "read", "failed"].includes(s.status))
            checked(
              await db
                .from("jobs")
                .update({ state: s.status, ...(s.status==="failed" && {detail:[s.errors?.[0]?.code,s.errors?.[0]?.title].filter(Boolean).join(" · ") || "WhatsApp informó un fallo de entrega.",budget_reserved:false}) })
                .eq("meta_id", s.id)
                .in(
                  "state",
                  s.status === "sent" ? ["accepted"] : s.status === "read" ? ["accepted","sent","delivered"] : ["accepted","sent"],
                ),
            );
        }
      }
    return res.status(200).end();
  } catch {
    return res.status(500).end();
  }
}
