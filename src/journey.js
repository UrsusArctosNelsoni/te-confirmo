import { seatLabel } from "./model.js";

export const stages = {
  invite: { label: "Invitación", audience: "Primer contacto con cada invitado." },
  followup: { label: "Seguimiento", audience: "Para quienes aún no responden, antes del cierre.", options: [
    ["Amable", "Hola, {nombre}. ¿Nos acompañas en la boda de {pareja}? Tienes {cupo} lugar(es) reservados. Por favor responde antes del {cierre}."],
    ["Última llamada", "{nombre}, estamos cerrando la lista de la boda de {pareja}. Tu invitación tiene {cupo} lugar(es). ¿Puedes confirmarnos antes del {cierre}?"],
  ] },
  reminder: { label: "Recordatorio", audience: "Indicaciones para quienes confirmaron, diez días antes de la boda o al confirmar después.", options: [
    ["Cómo llegar", "¡Nos vemos pronto, {nombre}! Para la boda de {pareja}, te compartimos cómo llegar: {ubicacion}."],
    ["Nos vemos allí", "{nombre}, ya casi llega el gran día de {pareja}. Guarda los detalles para tu llegada: {ubicacion}."],
  ] },
  thanks: { label: "Agradecimiento", audience: "Respuesta automática al confirmar el número de lugares.", options: [
    ["Cálido", "¡Gracias por confirmar, {nombre}! Nos hace mucha ilusión que nos acompañes en la boda de {pareja}. Registramos {confirmados}."],
    ["De parte de la pareja", "{nombre}, ¡qué alegría contar contigo! Con cariño, {pareja}. Tu confirmación es por {confirmados}."],
    ["Breve", "Gracias, {nombre}. Tu asistencia a la boda de {pareja} quedó confirmada: {confirmados}."],
  ] },
};
export const selection = (w, stage) => w.messageStyles?.[stage] ?? 0;
export function stageMessage(w, g, stage, index = selection(w, stage)) {
  const template = stages[stage]?.options?.[index]?.[1];
  if (!template) throw Error("Plantilla inválida.");
  const fields = { nombre: g.name, pareja: w.couple, cupo: String(g.seats),
    cierre: w.deadline, ubicacion: [w.venue, w.link].filter(Boolean).join(" · "),
    confirmados: seatLabel(g.confirmed) };
  const values = [];
  const body = template.replace(/\{(\w+)\}/g, (_, key) => {
    values.push(fields[key]);
    return fields[key];
  });
  const extra = stage === "thanks"
    ? " Si tienes restricciones alimentarias, responde «Dieta: …». Para indicar si necesitas traslado, responde «Transporte: …»."
    : "";
  return { body: body + extra, values };
}
