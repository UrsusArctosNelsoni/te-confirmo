import { admin, enabled, checked } from "../server/common.js";
import { purchase, packageSize, stripe } from "../server/billing.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const price = Number(process.env.PACKAGE_INVITE_CENTAVOS);
  if (
    !enabled() ||
    !process.env.STRIPE_SECRET_KEY ||
    !process.env.APP_ORIGIN ||
    !Number.isSafeInteger(price) ||
    price <= 0
  )
    return res
      .status(503)
      .json({ error: "El cobro de paquetes todavía no está habilitado." });
  try {
    const db = admin();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return res.status(401).end();
    const {
      data: { user },
    } = await db.auth.getUser(token);
    if (!user) return res.status(401).end();
    const w = checked(
      await db
        .from("weddings")
        .select("id,data")
        .eq("id", req.body.id)
        .eq("owner", user.id)
        .maybeSingle(),
    );
    if (!w) return res.status(404).end();
    const prior = await purchase(db, w.id);
    if (prior?.paid)
      return res.json({
        message: "Paquete pagado: " + prior.capacity + " invitaciones.",
      });
    if (prior?.session.status === "open")
      return res.json({ url: prior.session.url });
    const capacity = packageSize(w.data.guests.length);
    const total = capacity * price;
    if (!w.data.guests.length)
      return res
        .status(400)
        .json({ error: "Importa tu lista antes de comprar." });
    const session = await stripe(
      "checkout/sessions",
      {
        mode: "payment",
        "payment_method_types[0]": "card",
        "line_items[0][price_data][currency]": "mxn",
        "line_items[0][price_data][product_data][name]":
          "Te Confirmo · " + capacity + " invitaciones",
        "line_items[0][price_data][unit_amount]": String(total),
        "line_items[0][quantity]": "1",
        "metadata[wedding]": w.id,
        success_url: process.env.APP_ORIGIN,
        cancel_url: process.env.APP_ORIGIN,
      },
      "te-confirmo-" +
        w.id +
        "-" +
        (prior?.session_id || "first") +
        "-" +
        total,
    );
    const item = {
      wedding: w.id,
      session_id: session.id,
      capacity,
      total,
      paid: false,
    };
    const orders = db.from("purchases");
    const saved = await (
      prior
        ? orders
            .update(item)
            .eq("wedding", w.id)
            .eq("session_id", prior.session_id)
            .eq("paid", false)
        : orders.insert(item)
    )
      .select("session_id")
      .maybeSingle();
    if (saved.error?.code === "23505" || (!saved.data && !saved.error))
      return res
        .status(409)
        .json({
          error:
            "El paquete acaba de cambiar. Consulta de nuevo para continuar.",
        });
    checked(saved);
    return res.json({ url: session.url });
  } catch {
    return res
      .status(502)
      .json({ error: "No se pudo consultar el pago. Intenta de nuevo." });
  }
}
