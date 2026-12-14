import {defaultEnding,endingFor} from "./message-ending.js";
import {detailFields} from "./event-details.js";
import {checkPhone, normalizePhone} from "./phone.js";
export {normalizePhone} from "./phone.js";
export const templates = [
  [
    "Clásica",
    "Hola, {nombre}. {pareja} te invitan a celebrar su boda el {fecha}. Hemos reservado {lugares} para tu invitación.",
  ],
  [
    "Cercana",
    "¡Hola, {nombre}! Nos hará mucha ilusión verte en la boda de {pareja} el {fecha}. Tenemos {lugares} para ti y los tuyos.",
  ],
  [
    "Formal",
    "{nombre}, tenemos el gusto de invitarte al enlace de {pareja} el {fecha}. Tu invitación contempla {lugares}.",
  ],
  [
    "Breve",
    "Hola, {nombre}. Boda de {pareja} · {fecha}. Tu invitación incluye {lugares}.",
  ],
  [
    "Festiva",
    "¡Se casan {pareja}! {nombre}, te esperamos el {fecha} para celebrar. Hay {lugares} para tu invitación.",
  ],
  [
    "Jardín",
    "{nombre}, acompáñanos a la boda de {pareja} el {fecha}. Entre flores y brindis te esperan {lugares}.",
  ],
  [
    "Destino",
    "¡Prepara el viaje, {nombre}! La boda de {pareja} será el {fecha}. Hemos reservado {lugares} para esta escapada.",
  ],
  [
    "Íntima",
    "{nombre}, queremos compartir este día contigo. En la boda de {pareja}, el {fecha}, guardamos {lugares} para tu invitación.",
  ],
  [
    "Brindis",
    "{nombre}, levantemos las copas por {pareja} el {fecha}. Tu invitación incluye {lugares} para celebrar juntos.",
  ],
  [
    "Moderna",
    "{nombre}, guarda la fecha. {pareja} celebran su boda el {fecha} y han reservado {lugares} para tu invitación.",
  ],
  ["Sobremesa", "Hola, {nombre}. Hay {lugares} en nuestra mesa para celebrar la boda de {pareja} el {fecha}. ¡Ojalá puedas acompañarnos!"],
  ["Compañía", "{nombre}, el {fecha} celebraremos con {pareja}. Apartamos {lugares} para ti. ¿Nos acompañas?"],
];
export const customIndex = 11;
export const guestFields = ["apellidos","telefono","correo","lugares","confirmados","respuesta","alimentacion","transporte"];
const stageFields = {
  invite: ["nombre", "pareja", "fecha", "lugares"],
  followup: ["nombre", "pareja", "cupo", "cierre"],
  followup2: ["nombre", "pareja", "cupo", "cierre"],
  eventDetails: ["nombre", "pareja","fecha",...Object.keys(detailFields)],
  reminder: ["nombre", "pareja", "ubicacion"],
  thanks: ["nombre", "pareja", "confirmados"],
};
export const customFields = Object.fromEntries(Object.entries(stageFields).map(([stage, keys]) =>
  [stage, [...new Set([...keys, ...guestFields])]]));

export function messageFields(w, g) {
  const names = g.firstName ? g : splitName(g.name || "");
  return {
    nombre: [names.firstName, names.additionalNames].filter(Boolean).join(" "),
    pareja: w.couple, fecha: dateLabel(w.date), cierre: w.deadline || "",
    cupo: String(g.seats ?? 0), lugares: seatLabel(g.seats ?? 0),
    confirmados: seatLabel(g.confirmed ?? 0), ubicacion: [w.venue,w.link].filter(Boolean).join(" · "),
    apellidos: [names.firstSurname,names.secondSurname].filter(Boolean).join(" "),
    telefono: displayPhone(g.phone || ""), correo: g.email || "", respuesta: g.status || "",
    alimentacion: g.diet || "", transporte: g.ride || ""
  };
}
export function customError(stage, text) {
  if (!text?.trim()) return "Escribe tu mensaje.";
  if (text.length > 800) return "Usa hasta 800 caracteres.";
  const plain = text.replace(/\{(\w+)\}/g, (token, key) => customFields[stage].includes(key) ? "" : token);
  return /[{}]/.test(plain) ? "Usa los campos disponibles para esta etapa." : "";
}
export function eventCopy(w,text) {
  if (!w.eventType || w.eventType === "Boda") return text;
  return text.replaceAll("¡Se casan {pareja}!","¡Te esperamos en {pareja}!")
    .replaceAll("{pareja} te invitan a celebrar su boda","Te invitamos a {pareja}")
    .replaceAll("{pareja} celebran su boda","{pareja} tendrá lugar")
    .replaceAll("y han reservado","y hemos reservado")
    .replace(/(?:la boda de|el enlace de|la celebración de|El enlace de|La boda de) \{pareja\}/g,"{pareja}")
    .replaceAll("al enlace de {pareja}","a {pareja}").replaceAll("Boda de {pareja}","{pareja}").replaceAll("la boda","el evento");
}
export function templateOverride(w, stage, index) {
  const edited = w.templateText?.[stage]?.[index];
  if (edited !== undefined) return edited;
  if (index !== customIndex) return undefined;
  const legacy = stage === "followup2" && w.messageStyles?.followup2 === undefined && w.flowVariants?.followup2 === customIndex
    ? w.customMessages?.followup2 ?? w.customMessages?.followup : w.customMessages?.[stage];
  return legacy || undefined;
}
export const invitationText = w => templateOverride(w, "invite", w.design) ?? eventCopy(w,templates[w.design][1]);
export const question=defaultEnding("invite");
export function invitationEnding(w,g) {
  const fields=messageFields(w,g,"invite");
  return endingFor(w,"invite",w.design).replace(/\{(\w+)\}/g,(token,key)=>fields[key] ?? token);
}
export const details = (w) =>
  [
    w.venue,
    w.link,
    !w.sharedInvitation && w.templateMedia?.[w.design] === undefined && weddingAttachment(w).kind === "none" ? w.attachment : "",
  ]
    .filter(Boolean)
    .join(" · ") || "Consulta los detalles con la organización.";
export function weddingAttachment(w) {
  const url = w.attachment || "";
  if (/^data:(application\/pdf|image\/(?:jpeg|png));base64,/i.test(url)) {
    return { kind: url.startsWith("data:image/") ? "image" : "document", url, name: w.attachmentName };
  }
  const ext = url.split(/[?#]/)[0];
  if (/^https:\/\//i.test(url) && /\.(pdf|jpe?g|png|webp)$/i.test(ext)) {
    let name = ext.split("/").pop();
    try { name = decodeURIComponent(name); } catch {}
    return { kind: /\.pdf$/i.test(ext) ? "document" : "image", url, name: w.attachmentName || name };
  }
  return { kind: "none", url: "" };
}
export function mediaFor(w, design = w.design) {
  const shared = w.sharedInvitation;
  if (shared?.kind === "document") return shared;
  if (shared?.kind === "image" && (shared.url || shared.urls?.[shared.variant ?? 0])) {
    return { kind: "image", url: shared.url || shared.urls[shared.variant ?? 0], name: shared.name, composed: true };
  }
  return w.templateMedia?.[design] || weddingAttachment(w);
}
export const uid = () => crypto.randomUUID();
export function capacity(n) {
  return n <= 400 ? Math.max(100, Math.ceil(n / 100) * 100) : Math.max(500, n);
}
export const dateLabel = (s) =>
  s
    ? new Intl.DateTimeFormat("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(s + "T12:00:00Z"))
    : "fecha por definir";
export function invite(w, g) {
  const fields = messageFields(w, g, "invite");
  return invitationText(w).replace(/\{(\w+)\}/g, (token,key) => fields[key] ?? token);
}
export function displayPhone(value) {
  const number = normalizePhone(value);
  if (/^\+52\d{10}$/.test(number)) {
    const local = number.slice(3);
    const area = /^(33|55|56|81)/.test(local) ? 2 : 3;
    return "+52 " + local.slice(0, area) + " " + local.slice(area, -4) + " " + local.slice(-4);
  }
  if (/^\+1\d{10}$/.test(number)) {
    return "+1 " + number.slice(2, 5) + " " + number.slice(5, 8) + " " + number.slice(8);
  }
  return value || "";
}
export const fields = {
  name: "Nombre / nombre completo",
  surname: "Apellidos",
  email: "Correo electrónico",
  city: "Ciudad",
  phone: "WhatsApp",
  phoneCountry: "País del teléfono (opcional)",
  seats: "Lugares reservados",
  diet: "Alimentación",
  ride: "Transporte",
};
const aliases = {
  name: [
    "nombre completo",
    "nombre",
    "invitado",
    "name",
    "full name",
    "first name",
  ],
  city: ["ciudad","city","localidad"],
  email: ["email", "email address", "e-mail", "correo", "correo electronico"],
  surname: ["apellidos", "apellido", "last name", "surname"],
  phoneCountry: ["pais del telefono","phone country","pais del numero"],
  phone: [
    "telefono",
    "celular",
    "whatsapp",
    "phone",
    "phone number",
    "mobile number",
    "numero de telefono",
    "movil",
    "telefono celular",
  ],
  seats: [
    "lugares",
    "lugares reservados",
    "boletos",
    "pases",
    "tickets",
    "seats",
    "number of guests",
    "guest count",
    "numero de invitados",
    "invitados",
  ],
  diet: ["alimentacion", "dieta", "alergias", "dietary restrictions"],
  ride: ["transporte", "transportation"],
};
const clean = (s) =>
  String(s)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function mapping(header) {
  return Object.fromEntries(
    Object.keys(fields).map((k) => [
      k,
      header.findIndex((v) => aliases[k].includes(clean(v))),
    ]),
  );
}
// A full name is inherently ambiguous. Keep the original and offer a correction at import.
const particles = new Set([
  "de",
  "del",
  "la",
  "las",
  "los",
  "da",
  "das",
  "do",
  "dos",
  "van",
  "von",
  "der",
  "den",
  "di",
]);
const pairedGivenNames = new Set([
  "ana sofia",
  "ana maria",
  "ana paula",
  "maria jose",
  "maria fernanda",
  "maria luisa",
  "maria elena",
  "maria teresa",
  "maria del carmen",
  "maria de los angeles",
  "jose luis",
  "jose maria",
  "jose antonio",
  "jose de jesus",
  "juan carlos",
  "juan pablo",
  "luis angel",
  "luis miguel",
]);
function nameUnits(text) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const units = [];
  for (let i = 0; i < tokens.length; i++) {
    let unit = tokens[i];
    while (i + 1 < tokens.length && particles.has(clean(tokens[i])))
      unit += " " + tokens[++i];
    units.push(unit);
  }
  return units;
}
export function splitName(raw, suppliedSurname = "") {
  const comma = raw.split(",");
  const inverted = comma.length === 2 && !suppliedSurname;
  const givenText = inverted ? comma[1] : raw;
  const units = nameUnits(givenText);
  let family = nameUnits(suppliedSurname || (inverted ? comma[0] : ""));
  if (!suppliedSurname && !inverted && units.length > 1) {
    const knownPair = pairedGivenNames.has(clean(units.slice(0, 2).join(" ")));
    const take = Math.min(2, Math.max(0, units.length - (knownPair ? 2 : 1)));
    family = take ? units.splice(-take) : [];
  }
  return {
    firstName: units[0] || "",
    additionalNames: units.slice(1).join(" "),
    firstSurname: family[0] || "",
    secondSurname: family.slice(1).join(" "),
  };
}
export const greetingName = (g) =>
  [g.firstName, g.additionalNames].filter(Boolean).join(" ") || g.name;
export function review(rows, map, existing = [], corrections = {}) {
  const seen = new Set(existing.map((g) => normalizePhone(g.phone)).filter(Boolean));
  return rows.map((row, i) => {
    const get = (k) => String(row[map[k]] ?? "").trim();
    const originalName = [get("name"), get("surname")]
      .filter(Boolean)
      .join(" ");
    const parts = {
      ...splitName(get("name"), get("surname")),
      ...corrections[i],
    };
    const name = Object.values(parts)
        .map((x) => x.trim())
        .filter(Boolean)
        .join(" "),
      phoneCountry = get("phoneCountry"),
      checkedPhone = checkPhone(get("phone"),phoneCountry),
      phone = checkedPhone.number,
      seats = Number(get("seats") || 1);
    const error = !name
      ? "Falta nombre"
      : !Number.isSafeInteger(seats) || seats < 1 || seats > 999
          ? "Revisa los lugares"
          : phone && seen.has(phone)
            ? "Teléfono duplicado"
            : !phone ? "Revisa el teléfono" : "";
    if (!error) seen.add(phone);
    return {
      phoneIssue: checkedPhone.error,
      line: i + 2,
      error,
      g: {
        id: uid(),
        name,
        originalName,
        ...parts,
        email: get("email"),
        city: get("city"),
        phone: phone || get("phone"),
        phoneCountry,
        seats,
        diet: get("diet"),
        ride: get("ride"),
        status: "Pendiente",
        confirmed: 0,
      },
    };
  });
}
export const fresh = () => ({
  countryCode: "MX", regionCode: "CMX", city: "Ciudad de México", address: "",
  id: uid(),
  couple: "",
  date: "",
  deadline: "",
  venue: "",
  link: "",
  attachment: "",
  design: 0,
  rounds: 2,
  directions: true,
  guests: [],
});
export function sample() {
  const w = {
    ...fresh(),
    couple: "María & Andrés",
    date: "2027-05-22",
    deadline: "2027-05-15",
    venue: "San Miguel de Allende",
    design: 1,
  };
  const names = [
    "Ana Sofía Torres",
    "Diego Martínez",
    "Valentina Cruz",
    "Santiago Pérez",
    "Camila Flores",
    "Emiliano Ruiz",
    "Lucía Herrera",
    "Mateo Salas",
  ];
  w.guests = names.map((name, i) => ({
    id: uid(),
    name,
    phone: "+1202555010" + i,
    seats: i === 2 ? 4 : 2,
    confirmed: i < 3 ? 2 : 0,
    status: i < 3 ? "Confirmado" : i === 7 ? "Declinado" : "Pendiente",
    diet: i === 1 ? "Vegetariano" : "",
    ride: i === 0 ? "Sí" : "",
  }));
  return w;
}
export function csvFile(rows) {
  const escape = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@\-\t\r]/, (m) => "'" + m)
      .replaceAll('"', '""') +
    '"';
  return "\uFEFF" + rows.map((r) => r.map(escape).join(",")).join("\r\n");
}

export const seatLabel = (n) => (n === 1 ? "1 lugar" : n + " lugares");
