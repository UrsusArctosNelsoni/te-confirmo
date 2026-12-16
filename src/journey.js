import {endingFor,withEnding} from "./message-ending.js";
import {detailFields,detailValues,detailNotes,detailStarters,mapButtonCopy,mapLink,eventDefaults} from "./event-details.js";
import { eventCopy, customIndex, messageFields, templateOverride } from "./model.js";

export const stages = {
  invite: { label: "Invitación", audience: "Primer contacto con cada invitado." },
  followup: { label: "Seguimiento 1", audience: "Para quienes aún no responden, antes del cierre.", options: [
    ["Amable", "Hola, {nombre}. ¿Nos acompañas en la boda de {pareja}? Tienes {cupo} lugar(es) reservados. Por favor responde antes del {cierre}."],
    ["Última llamada", "{nombre}, estamos cerrando la lista de la boda de {pareja}. Tu invitación tiene {cupo} lugar(es). ¿Puedes confirmarnos antes del {cierre}?"],
    ["Cuenta atrás", "{nombre}, falta poco para la boda de {pareja}. ¿Cuántos de tus {cupo} lugares usarás? Recibimos respuestas hasta el {cierre}."],
    ["A la mesa", "Hola, {nombre}. Estamos preparando las mesas para la boda de {pareja}. Apartamos {cupo} lugares para ti. ¿Nos confirmas antes del {cierre}?"],
    ["Una nota", "{nombre}, te escribimos de parte de {pareja}. Seguimos guardando {cupo} lugares para tu invitación. ¿Podrías responder antes del {cierre}?"],
    ["Entre amigos", "¡Hola, {nombre}! ¿Te animas a celebrar con {pareja}? Hay {cupo} lugares para tu grupo. Avísanos antes del {cierre}."],
    ["Formal", "Estimada familia de {nombre}, agradeceremos su respuesta para la boda de {pareja}. Su invitación incluye {cupo} lugares y el cierre es el {cierre}."],
    ["Lista final", "{nombre}, estamos completando la lista de {pareja}. ¿Con cuántos de tus {cupo} lugares contamos? Puedes responder hasta el {cierre}."],
    ["De viaje", "Hola, {nombre}. Si ya tienes tus planes para la boda de {pareja}, cuéntanos cuántos de tus {cupo} lugares ocuparás antes del {cierre}."],
    ["Breve", "{nombre}, ¿nos acompañas a celebrar con {pareja}? Lugares reservados: {cupo}. Fecha límite: {cierre}."],
    ["Con cariño", "Queremos saber si nos acompañarás, {nombre}. Para la boda de {pareja} guardamos {cupo} lugares. Con cariño, esperamos tu respuesta antes del {cierre}."],
    ["Saber de ti","Hola, {nombre}. ¿Ya sabes si podrás acompañarnos en la celebración de {pareja}? Tu respuesta nos ayuda a preparar todo."],
  ] },
  followup2: { label: "Seguimiento 2", audience: "Segundo contacto con quienes siguen sin responder.", options: [
    ["Antes del cierre","Hola, {nombre}. Estamos por cerrar la lista de {pareja}. ¿Contamos contigo? Responde antes del {cierre}."],
    ["Última consulta","{nombre}, ¿nos confirmas cuántos de tus {cupo} lugares vas a usar? Cerramos el {cierre}."],
    ["En una línea","{nombre}, ¿vienes a celebrar con {pareja}? Aún puedes responder hasta el {cierre}."],
    ["Tu mesa","{nombre}, nos falta tu respuesta para terminar las mesas de {pareja}. ¿Nos ayudas antes del {cierre}?"],
    ["En familia","Hola, {nombre}. Para preparar la llegada de tu familia, ¿cuántos lugares confirmas de los {cupo} reservados?"],
    ["Entre amigos","¡Hola, {nombre}! Estamos haciendo el último recuento para {pareja}. ¿Te sumas?"],
    ["Formal","{nombre}, agradeceremos tu confirmación final para {pareja} antes del {cierre}."],
    ["Preparativos","{nombre}, estamos afinando los preparativos de {pareja}. ¿Usarás tus lugares reservados?"],
    ["Planes de viaje","Hola, {nombre}. ¿Pudiste definir tus planes? Cuéntanos si te veremos en {pareja}."],
    ["Al instante","{nombre}, falta tu respuesta para {pareja}. Puedes confirmar o declinar aquí."],
    ["Con cariño","{nombre}, nos encantará verte. Si tus planes cambiaron, avísanos antes del {cierre}."],
    ["Cierre final","{nombre}, todavía puedes confirmar antes del {cierre}. ¿Reservamos tus lugares para celebrar con {pareja}?"],
  ] },
  reminder: { label: "Recordatorio", audience: "Indicaciones para quienes confirmaron, diez días antes de la boda o al confirmar después.", options: [
    ["Cómo llegar", "¡Nos vemos pronto, {nombre}! Para la boda de {pareja}, te compartimos cómo llegar: {ubicacion}."],
    ["Nos vemos allí", "{nombre}, ya casi llega el gran día de {pareja}. Guarda los detalles para tu llegada: {ubicacion}."],
    ["La ruta", "Hola, {nombre}. Para que planees tu ruta a la boda de {pareja}, aquí tienes el destino: {ubicacion}."],
    ["Guarda el lugar", "{nombre}, guarda esta ubicación para el día de la boda de {pareja}: {ubicacion}."],
    ["Cuenta atrás", "¡Falta poco, {nombre}! La celebración de {pareja} nos espera en {ubicacion}."],
    ["Encuentro", "{nombre}, este es nuestro punto de encuentro para celebrar a {pareja}: {ubicacion}."],
    ["Para tu viaje", "Buen viaje, {nombre}. Lleva a la mano los detalles de llegada para la boda de {pareja}: {ubicacion}."],
    ["La víspera", "Hola, {nombre}. Mientras preparas todo para celebrar con {pareja}, te dejamos la ubicación: {ubicacion}."],
    ["De los dos", "{nombre}, ¡qué gusto que vendrás! Con cariño, {pareja}. Aquí encontrarás el lugar de la celebración: {ubicacion}."],
    ["En tu agenda", "{nombre}, agrega a tu agenda el lugar de la boda de {pareja}: {ubicacion}."],
    ["Breve", "{nombre}, un recordatorio para la boda de {pareja}. Destino: {ubicacion}. ¡Hasta pronto!"],
    ["Destino a mano","{nombre}, te esperamos para celebrar con {pareja}. Guarda este punto de llegada para el día del evento: {ubicacion}."],
  ] },
  eventDetails: { label: "Detalles del evento", audience: "Complemento opcional para invitados confirmados.", options: [
    ["Ruta de llegada","Hola, {nombre}. Te compartimos cómo llegar a {pareja}."],
    ["Antes de salir","{nombre}, aquí tienes los detalles para planear tu salida."],
    ["Guía breve","{nombre}, guarda esta guía de llegada para {pareja}."],
    ["Encuentro","Nos vemos pronto, {nombre}. Estos son los datos de nuestro punto de encuentro."],
    ["En familia","{nombre}, comparte estas indicaciones con quienes te acompañan."],
    ["Todo listo","¡Todo listo para {pareja}! {nombre}, lleva estos datos a la mano."],
    ["Acceso","{nombre}, consulta las indicaciones de acceso para {pareja}."],
    ["Sin prisas","{nombre}, planea tu recorrido con estas recomendaciones."],
    ["Para el camino","Buen viaje, {nombre}. Te dejamos los detalles para llegar a {pareja}."],
    ["En tu agenda","{nombre}, guarda la información práctica de {pareja} en tu agenda."],
    ["Hasta pronto","¡Ya falta poco, {nombre}! Aquí tienes los últimos detalles de {pareja}."],
    ["Antes de llegar","{nombre}, te compartimos los últimos detalles de acceso para {pareja}. Tenlos a mano durante el trayecto."],
  ] },
  thanks: { label: "Agradecimiento", audience: "Respuesta automática al confirmar el número de lugares.", options: [
    ["Cálido", "¡Gracias por confirmar, {nombre}! Nos hace mucha ilusión que nos acompañes en la boda de {pareja}. Registramos {confirmados}."],
    ["De los dos", "{nombre}, ¡qué alegría contar contigo! Con cariño, {pareja}. Tu confirmación es por {confirmados}."],
    ["Breve", "Gracias, {nombre}. Tu asistencia a la boda de {pareja} quedó confirmada: {confirmados}."],
    ["Brindis", "{nombre}, ¡brindaremos juntos! Para la boda de {pareja} hemos anotado {confirmados}."],
    ["En familia", "Gracias, {nombre}. Nos alegra tenerte en la celebración de {pareja}. Tu familia tiene {confirmados} en la lista."],
    ["Nuestra mesa", "{nombre}, gracias por responder. La mesa de la boda de {pareja} contará con {confirmados} para tu invitación."],
    ["Formal", "{nombre}, agradecemos tu confirmación para el enlace de {pareja}. Quedan registrados {confirmados}."],
    ["Hasta pronto", "¡Nos vemos pronto, {nombre}! Gracias por acompañar a {pareja}. Tenemos confirmados para ti: {confirmados}."],
    ["Día especial", "{nombre}, gracias por compartir este día especial con {pareja}. En tu invitación figuran {confirmados}."],
    ["Una alegría", "¡Qué alegría, {nombre}! La boda de {pareja} contará con tu presencia. Anotamos {confirmados}."],
    ["En la lista", "Hola, {nombre}. Ya actualizamos la lista de {pareja} con tu respuesta: {confirmados}. ¡Gracias!"],
    ["Ya estás","¡Qué gusto, {nombre}! Anotamos {confirmados} para la celebración de {pareja}. Gracias por avisarnos."],
  ] },
};
export function selection(w, stage) {
  if (stage === "invite") return w.design ?? 0;
  return w.messageStyles?.[stage] ?? (stage === "followup2" ? w.flowVariants?.followup2 : undefined) ?? 0;
}

export function favorites(w, stage) {
  const active = selection(w, stage);
  return [...new Set([active, ...(w.templateFavorites?.[stage] || [])])].slice(0, 3);
}

export function selectTemplate(w, stage, index) {
  const previous = selection(w, stage);
  const prior = favorites(w, stage);
  const kept = prior.includes(index) || prior.length < 3 ? prior : prior.filter(i => i !== previous);
  return {
    ...w,
    ...(stage === "invite" ? { design: index } : { messageStyles: { ...w.messageStyles, [stage]: index } }),
    ...(stage === "followup2" && index === customIndex && { customMessages: { ...w.customMessages, followup2: templateOverride(w, stage, index) } }),
    templateFavorites: { ...w.templateFavorites, [stage]: [...new Set([index, ...kept])].slice(0, 3) }
  };
}
export function catalogEvent(w,stage,index) {
  if(stage!=="eventDetails" || templateOverride(w,stage,index)!==undefined)return w;
  return {...w,templateText:{...w.templateText,eventDetails:{...w.templateText?.eventDetails,[index]:detailStarters[index]}}};
}

export function stageCopy(w,stage,index) {
  const template=stages[stage]?.options?.[index]?.[1];
  if(template===undefined)throw Error("Plantilla inválida.");
  const copy=withEnding(templateOverride(w,stage,index) ?? eventCopy(w,template),endingFor(w,stage,index));
  return stage==="eventDetails" || stage==="reminder" ? mapButtonCopy(copy,mapLink(w,stage,index)) : copy;
}
export function stageMessage(w, g, stage, index = selection(w, stage)) {
  const fields = messageFields(w, g, stage);
  if(stage==="eventDetails") Object.assign(fields,detailValues(w,index));
  if(stage==="reminder")fields.ubicacion=eventDefaults(w).recinto || w.venue || "el recinto del evento";
  const values = [];
  const body = stageCopy(w,stage,index).replace(/\{(\w+)\}/g, (_, key) => {
    if (stage==="eventDetails" && key in detailFields && !fields[key]) return "["+detailFields[key]+"]";
    if (!Object.hasOwn(fields, key)) return "{" + key + "}";
    values.push(fields[key]);
    return fields[key];
  });
  const [transport,tips]=detailNotes(w,index);
  const logistics = stage === "eventDetails" ? [
    transport && "Transporte: " + transport,
    tips && "Recomendaciones: " + tips
  ].filter(Boolean) : [];
  return { body: [body, ...logistics].join("\n"), values };
}

export function previewBody(event,guest,stage,index) {
  return stageMessage(catalogEvent(event,stage,index),guest,stage,index).body;
}
