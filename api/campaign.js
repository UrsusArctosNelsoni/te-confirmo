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
    if (req.method === "GET" && req.query.view === "attention") {
      res.setHeader("Cache-Control","private, no-store");
      const count=()=>db.from("jobs").select("id",{count:"exact",head:true}).eq("wedding",id);
      const results=await Promise.all([
        count().in("state",["failed","uncertain","skipped"]).or('detail.is.null,detail.neq."Seguimiento manual (EE. UU.)"'),
        count().eq("kind","invite").in("state",["sent","delivered","read"])
      ]);
      for(const result of results)if(result.error)throw result.error;
      return res.json({issues:results[0].count,sent:results[1].count});
    }
    if (req.method === "GET" && req.query.view === "deliveries") {
      res.setHeader("Cache-Control","private, no-store");
      const jobs=[];
      for (let offset=0; ; offset+=500) {
        const page=checked(await db.from("jobs").select("*")
          .eq("wedding",id).order("id").range(offset,offset+499));
        for (const job of page) {
          const {id,guest,phone,kind,due,state,detail,attempted_at,failures,outbound}=job;
          jobs.push({id,guest,phone,kind,due,state,detail,attempted_at,failures,retryAvailable:Object.hasOwn(job,"failures"), text:outbound?.text?.body, template:outbound?.template?.name,
            values:outbound?.template?.components?.find(c=>c.type==="body")?.parameters?.map(p=>p.text)});
        }
        if (page.length<500) break;
      }
      return res.json({jobs});
    }
    if (req.method==="POST" && req.body.action==="retry") {
      if (record.revision!==revision) return res.status(409).json({error:"Actualiza el evento antes de reintentar."});
      const selected=req.body.attempts;
      if (!Array.isArray(selected) || !selected.length || selected.length>1000) return res.status(400).json({error:"Selecciona entre 1 y 1000 mensajes fallidos."});
      const attempts=[];
      for (const item of selected) {
        const guest=record.data.guests.find(g=>g.id===item.guest);
        if (!guest || !sendablePhone(guest) || guest.phone!==item.phone || !Number.isSafeInteger(item.id) || !Number.isFinite(Date.parse(item.due))) continue;
        attempts.push({id:item.id,due:item.due,phone:guest.phone,guest:guest.id});
      }
      const count=checked(await db.rpc("retry_failed_delivery",{target:id,owner_id:user.id,expected_revision:revision,attempts}));
      return res.json({count});
    }
    const order = await purchase(db, id);
    let failedCount=0;
    const states = {};
    const used = new Set();
    for (let offset = 0; ; offset += 500) {
      const rows = checked(await db.from("jobs").select("guest,phone,kind,state").eq("wedding", id)
        .order("id").range(offset, offset + 499));
      for (const job of rows) {
        if(job.state==="failed") failedCount++;
        used.add(job.phone);
        if (job.kind === "invite") states[job.guest] = job.state;
      }
      if (rows.length < 500) break;
    }
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "private, no-store");
      return res.json({ states, failedCount, remaining: Math.max(0, (order?.paid ? order.capacity : 0) - used.size), reservedPhones: [...used] });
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
