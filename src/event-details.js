export const detailFields = {
  iglesia:"Nombre de la iglesia", hora_misa:"Hora de la misa", direccion_iglesia:"Dirección de la iglesia",
  recinto:"Nombre del recinto", hora_recepcion:"Hora de la recepción", mapa:"Enlace al mapa del recinto",
  salida:"Punto de salida del transporte", hora_salida:"Hora de salida del transporte",
};

const originalStarters = [
  "Hola, {nombre}. Nos vemos el {fecha} a las {hora_misa} en {iglesia}, en {direccion_iglesia}. Después de la misa te esperamos a las {hora_recepcion} en {recinto} para el banquete. Aquí tienes el mapa: {mapa}. ¡Qué alegría compartir este día contigo!",
  "{nombre}, tendremos transporte de la iglesia al banquete. Al terminar la misa, acércate a {salida}. El autobús sale a las {hora_salida} rumbo a {recinto}. ¡Nos vemos pronto!",
  "Hola, {nombre}. Te esperamos el {fecha} en {recinto}. La recepción comienza a las {hora_recepcion}. Guarda la ubicación para el camino: {mapa}.",
  "{nombre}, la misa será a las {hora_misa} en {iglesia}. La dirección es {direccion_iglesia}. Nos encantará verte allí.",
  "Hola, {nombre}. Si vienen en familia, compárteles el mapa para que todos lleguen a {recinto}: {mapa}. Los esperamos a las {hora_recepcion}.",
  "¡Ya falta poco, {nombre}! El {fecha} nos reuniremos en {recinto} a las {hora_recepcion}. Aquí puedes consultar la ruta: {mapa}.",
  "{nombre}, para llegar a la recepción, busca {recinto} en este mapa: {mapa}. Si tienes dudas al llegar, escríbenos por aquí.",
  "Hola, {nombre}. Te sugerimos salir con tiempo para llegar a {iglesia} antes de las {hora_misa}. La misa será en {direccion_iglesia}.",
  "{nombre}, si vas a tomar el transporte, nos reuniremos en {salida} a las {hora_salida}. Si prefieres llegar por tu cuenta, esta es la ubicación de {recinto}: {mapa}.",
  "Hola, {nombre}. Anota los horarios del {fecha}: misa a las {hora_misa} en {iglesia} y banquete a las {hora_recepcion} en {recinto}.",
  "¡Nos vemos pronto, {nombre}! Te esperamos en {recinto} a las {hora_recepcion}. Gracias por acompañarnos en este día tan especial.",
  "{nombre}, aquí tienes la ubicación de {recinto} para el {fecha}: {mapa}. La recepción empieza a las {hora_recepcion}. ¡Buen viaje!"
];

export const detailStarters = originalStarters.map(copy=>mapButtonCopy(copy));

export function eventDefaults(event,address=event.address) {
  const legacyVenue=event.address===undefined && event.venue!==event.city ? event.venue || "" : "";
  return {recinto:legacyVenue,mapa:event.link || (address ? "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(address) : ""),...event.logisticsFields};
}

export function detailValues(event,index) {
  const content=event.eventDetailContent?.[index] || {};
  return {...eventDefaults(event,content.address || event.address),...content.fields};
}

export function detailError(copy,fields) {
  for(const key of Object.keys(detailFields)){
    if(!copy.includes("{"+key+"}"))continue;
    if(!fields[key]?.trim())return "Completa el campo «"+detailFields[key]+"».";
    if(key==="mapa" && !/^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(fields[key].trim()))return "Escribe un enlace válido al mapa.";
  }
  return "";
}

export function detailNotes(event,index) {
  const content=event.eventDetailContent?.[index];
  return [content?.transport ?? event.arrivalTransport,content?.tips ?? event.arrivalTips];
}

export function mapLink(event,stage,index) {
  if(stage==="eventDetails")return (detailValues(event,index).mapa || "").trim();
  if(stage==="reminder")return (event.reminderMaps?.[index] ?? eventDefaults(event).mapa ?? "").trim();
  return "";
}

export function validMap(link) {
  try {return ["https:","http:"].includes(new URL(link).protocol);} catch {return false;}
}

// Older saved messages can still contain the inline map token.
export function mapButtonCopy(copy,link="") {
  const body=link ? copy.replaceAll(link,"{mapa}") : copy;
  return body
    .replace(/(?:Aquí tienes el mapa|Guarda la ubicación para el camino|Aquí puedes consultar la ruta):\s*\{mapa\}\.?\s*/gi,"")
    .replace(" en este mapa: {mapa}", "")
    .replace(/\s*:\s*\{mapa\}/g,"")
    .replace(/\{mapa\}\.?/g,"")
    .replace(/ +([.,!])/g,"$1").trim();
}
