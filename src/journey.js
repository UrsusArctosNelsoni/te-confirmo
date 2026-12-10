import { eventCopy, customIndex, seatLabel } from "./model.js";

export const stages = {
  invite: { label: "Invitación", audience: "Primer contacto con cada invitado." },
  followup: { label: "Seguimiento", audience: "Para quienes aún no responden, antes del cierre.", options: [
    ["Amable", "Hola, {nombre}. ¿Nos acompañas en la boda de {pareja}? Tienes {cupo} lugar(es) reservados. Por favor responde antes del {cierre}."],
    ["Última llamada", "{nombre}, estamos cerrando la lista de la boda de {pareja}. Tu invitación tiene {cupo} lugar(es). ¿Puedes confirmarnos antes del {cierre}?"],
    ["Cuenta regresiva", "{nombre}, falta poco para la boda de {pareja}. ¿Cuántos de tus {cupo} lugares usarás? Recibimos respuestas hasta el {cierre}."],
    ["A la mesa", "Hola, {nombre}. Estamos preparando las mesas para la boda de {pareja}. Apartamos {cupo} lugares para ti. ¿Nos confirmas antes del {cierre}?"],
    ["Una nota", "{nombre}, te escribimos de parte de {pareja}. Seguimos guardando {cupo} lugares para tu invitación. ¿Podrías responder antes del {cierre}?"],
    ["Entre amigos", "¡Hola, {nombre}! ¿Te animas a celebrar con {pareja}? Hay {cupo} lugares para tu grupo. Avísanos antes del {cierre}."],
    ["Formal", "Estimada familia de {nombre}, agradeceremos su respuesta para la boda de {pareja}. Su invitación incluye {cupo} lugares y el cierre es el {cierre}."],
    ["Lista final", "{nombre}, estamos completando la lista de {pareja}. ¿Con cuántos de tus {cupo} lugares contamos? Puedes responder hasta el {cierre}."],
    ["De viaje", "Hola, {nombre}. Si ya tienes tus planes para la boda de {pareja}, cuéntanos cuántos de tus {cupo} lugares ocuparás antes del {cierre}."],
    ["Breve", "{nombre}, ¿nos acompañas a celebrar con {pareja}? Lugares reservados: {cupo}. Fecha límite: {cierre}."],
    ["Con cariño", "Queremos saber si nos acompañarás, {nombre}. Para la boda de {pareja} guardamos {cupo} lugares. Con cariño, esperamos tu respuesta antes del {cierre}."],
    ["Personalizada", ""],
  ] },
  reminder: { label: "Recordatorio", audience: "Indicaciones para quienes confirmaron, diez días antes de la boda o al confirmar después.", options: [
    ["Cómo llegar", "¡Nos vemos pronto, {nombre}! Para la boda de {pareja}, te compartimos cómo llegar: {ubicacion}."],
    ["Nos vemos allí", "{nombre}, ya casi llega el gran día de {pareja}. Guarda los detalles para tu llegada: {ubicacion}."],
    ["La ruta", "Hola, {nombre}. Para que planees tu ruta a la boda de {pareja}, aquí tienes el destino: {ubicacion}."],
    ["Guarda el lugar", "{nombre}, guarda esta ubicación para el día de la boda de {pareja}: {ubicacion}."],
    ["Cuenta regresiva", "¡Falta poco, {nombre}! La celebración de {pareja} nos espera en {ubicacion}."],
    ["Punto de encuentro", "{nombre}, este es nuestro punto de encuentro para celebrar a {pareja}: {ubicacion}."],
    ["Para tu viaje", "Buen viaje, {nombre}. Lleva a la mano los detalles de llegada para la boda de {pareja}: {ubicacion}."],
    ["La víspera del festejo", "Hola, {nombre}. Mientras preparas todo para celebrar con {pareja}, te dejamos la ubicación: {ubicacion}."],
    ["De parte de la pareja", "{nombre}, ¡qué gusto que vendrás! Con cariño, {pareja}. Aquí encontrarás el lugar de la celebración: {ubicacion}."],
    ["En tu agenda", "{nombre}, agrega a tu agenda el lugar de la boda de {pareja}: {ubicacion}."],
    ["Breve", "{nombre}, un recordatorio para la boda de {pareja}. Destino: {ubicacion}. ¡Hasta pronto!"],
    ["Personalizada", ""],
  ] },
  thanks: { label: "Agradecimiento", audience: "Respuesta automática al confirmar el número de lugares.", options: [
    ["Cálido", "¡Gracias por confirmar, {nombre}! Nos hace mucha ilusión que nos acompañes en la boda de {pareja}. Registramos {confirmados}."],
    ["De parte de la pareja", "{nombre}, ¡qué alegría contar contigo! Con cariño, {pareja}. Tu confirmación es por {confirmados}."],
    ["Breve", "Gracias, {nombre}. Tu asistencia a la boda de {pareja} quedó confirmada: {confirmados}."],
    ["Brindis", "{nombre}, ¡brindaremos juntos! Para la boda de {pareja} hemos anotado {confirmados}."],
    ["En familia", "Gracias, {nombre}. Nos alegra tenerte en la celebración de {pareja}. Tu familia tiene {confirmados} en la lista."],
    ["Nuestra mesa", "{nombre}, gracias por responder. La mesa de la boda de {pareja} contará con {confirmados} para tu invitación."],
    ["Formal", "{nombre}, agradecemos tu confirmación para el enlace de {pareja}. Quedan registrados {confirmados}."],
    ["Nos vemos pronto", "¡Nos vemos pronto, {nombre}! Gracias por acompañar a {pareja}. Tenemos confirmados para ti: {confirmados}."],
    ["Día especial", "{nombre}, gracias por compartir este día especial con {pareja}. En tu invitación figuran {confirmados}."],
    ["Una alegría", "¡Qué alegría, {nombre}! La boda de {pareja} contará con tu presencia. Anotamos {confirmados}."],
    ["Lista confirmada", "Hola, {nombre}. Ya actualizamos la lista de {pareja} con tu respuesta: {confirmados}. ¡Gracias!"],
    ["Personalizada", ""],
  ] },
};
export const selection = (w, stage) => w.messageStyles?.[stage] ?? 0;
export function stageMessage(w, g, stage, index = selection(w, stage)) {
  const template = index === customIndex ? w.customMessages?.[stage] || "" : stages[stage]?.options?.[index]?.[1];
  if (template === undefined) throw Error("Plantilla inválida.");
  const fields = { nombre: g.name, pareja: w.couple, cupo: String(g.seats),
    cierre: w.deadline, ubicacion: [w.venue, w.link].filter(Boolean).join(" · "),
    confirmados: seatLabel(g.confirmed) };
  const values = [];
  const body = (index === customIndex ? template : eventCopy(w,template)).replace(/\{(\w+)\}/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) return "{" + key + "}";
    values.push(fields[key]);
    return fields[key];
  });
  const extra = stage === "thanks"
    ? " Si tienes restricciones alimentarias, responde «Dieta: …». Para indicar si necesitas traslado, responde «Transporte: …»."
    : "";
  return { body: body + extra, values };
}
