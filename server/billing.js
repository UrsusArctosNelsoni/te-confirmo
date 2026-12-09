import { checked } from "./common.js";
export function packageSize(n) {
  return n <= 400 ? Math.max(100, Math.ceil(n / 100) * 100) : Math.max(500, n);
}
export async function stripe(path, body, key) {
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY,
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body ? new URLSearchParams(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const v = await res.json();
  if (!res.ok) throw Error("Error de conexión con Stripe.");
  return v;
}
export async function purchase(db, wedding) {
  const order = checked(
    await db.from("purchases").select("*").eq("wedding", wedding).maybeSingle(),
  );
  if (!order || order.paid) return order;
  const session = await stripe(
    "checkout/sessions/" + encodeURIComponent(order.session_id),
  );
  if (
    session.payment_status === "paid" &&
    session.amount_total === order.total &&
    session.currency === "mxn" &&
    session.metadata.wedding === wedding
  ) {
    checked(
      await db
        .from("purchases")
        .update({ paid: true })
        .eq("session_id", session.id),
    );
    return { ...order, paid: true };
  }
  return { ...order, session };
}
