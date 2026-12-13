import {sendablePhone} from "../src/phone.js";
import { templates } from "../src/model.js";
import { admin, enabled, checked, plan, payload } from "../server/common.js";
import { purchase } from "../server/billing.js";
export default async function handler(req, res) {
  if (!["POST", "GET"].includes(req.method)) return res.status(405).end();
  if (req.method === "POST" && !enabled())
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
    const { id, revision, permission, guestIds } = (req.method === "GET" ? req.query : req.body) || {};
    if (req.method === "POST" && permission !== true)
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
    const order = await purchase(db, id);
    const states = {};
    const used = new Set();
    for (let offset = 0; ; offset += 500) {
      const rows = checked(await db.from("jobs").select("guest,phone,kind,state").eq("wedding", id)
        .order("id").range(offset, offset + 499));
      for (const job of rows) {
        used.add(job.phone);
        if (job.kind === "invite") states[job.guest] = job.state;
      }
      if (rows.length < 500) break;
    }
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "private, no-store");
      return res.json({ states, remaining: Math.max(0, (order?.paid ? order.capacity : 0) - used.size), reservedPhones: [...used] });
    }
    if (record.revision !== revision)
      return res
        .status(409)
        .json({ error: "Actualiza la boda antes de programar." });
    let w = record.data;
    if (!order?.paid)
      return res
        .status(402)
        .json({ error: "Compra el paquete para programar esta boda." });
    if (guestIds === undefined && w.guests.length > order.capacity)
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
    if (guestIds !== undefined) {
      if (!Array.isArray(guestIds) || !guestIds.length) return res.status(400).json({ error: "Selecciona invitados pendientes." });
      const requested = new Set(guestIds);
      const guests = w.guests.filter(g => requested.has(g.id) && g.status === "Pendiente" && !states[g.id]);
      if (!guests.length) return res.json({ count: 0 });
      if (new Set([...used, ...guests.map(g => g.phone)]).size > order.capacity)
        return res.status(409).json({ error: "Actualiza la lista y revisa el saldo del paquete." });
      w = { ...w, guests };
    }
    if (w.guests.some(g=>g.status!=="Declinado" && !sendablePhone(g))) return res.status(400).json({error:"Corrige los teléfonos marcados antes de programar el envío."});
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
