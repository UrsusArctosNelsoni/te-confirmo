import { templates } from "../src/model.js";
import { admin, enabled, checked, plan, payload } from "../server/common.js";
import { purchase } from "../server/billing.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!enabled())
    return res.status(503).json({
      error: "Conecta WhatsApp Business y configura los envíos en Vercel.",
    });
  try {
    const db = admin();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return res.status(401).end();
    const {
      data: { user },
    } = await db.auth.getUser(token);
    if (!user) return res.status(401).end();
    const { id, revision, permission } = req.body || {};
    if (permission !== true)
      return res
        .status(400)
        .json({ error: "Confirma el permiso de los contactos." });
    const record = checked(
      await db
        .from("weddings")
        .select("data,revision")
        .eq("id", id)
        .eq("owner", user.id)
        .maybeSingle(),
    );
    if (!record) return res.status(404).end();
    if (record.revision !== revision)
      return res
        .status(409)
        .json({ error: "Actualiza la boda antes de programar." });
    const w = record.data;
    const order = await purchase(db, id);
    if (!order?.paid)
      return res
        .status(402)
        .json({ error: "Compra el paquete para programar esta boda." });
    if (w.guests.length > order.capacity)
      return res
        .status(409)
        .json({ error: "Tu lista supera el paquete contratado." });
    if (
      !Number.isInteger(w.rounds) ||
      w.rounds < 0 ||
      w.rounds > 3 ||
      !Number.isInteger(w.design) ||
      w.design < 0 ||
      w.design >= templates.length
    )
      return res.status(400).json({ error: "Revisa la configuración." });
    const jobs = plan(w);
    if (!jobs.length)
      return res.status(400).json({ error: "No hay invitaciones elegibles." });
    for (const kind of new Set(jobs.map((j) => j.kind)))
      payload(w, w.guests[0], kind);
    const count = checked(
      await db.rpc("schedule_wedding", {
        target: id,
        expected_revision: revision,
        scheduled: jobs,
      }),
    );
    return res.json({ count });
  } catch {
    return res.status(400).json({
      error:
        "Revisa las fechas, las plantillas aprobadas y la configuración de la campaña.",
    });
  }
}
