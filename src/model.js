export const templates = [
  [
    "Clásica",
    "Hola, {nombre}. {pareja} te invitan a celebrar su boda el {fecha}. Tienes {lugares} lugar(es) reservado(s). ¿Cuántas personas asistirán?",
  ],
  [
    "Cercana",
    "¡Hola, {nombre}! Nos hará mucha ilusión verte en la boda de {pareja} el {fecha}. Reservamos {lugares} lugar(es) para ti. ¿Nos confirmas cuántos asistirán?",
  ],
  [
    "Formal",
    "{nombre}, tenemos el gusto de invitarte al enlace de {pareja} el {fecha}. Hemos reservado {lugares} lugar(es). Agradecemos tu confirmación de asistencia.",
  ],
  [
    "Breve",
    "¡Hola, {nombre}! Boda de {pareja} · {fecha}. Tu invitación incluye {lugares} lugar(es). ¿Cuántos confirmamos?",
  ],
  [
    "Festiva",
    "¡Se casan {pareja}! {nombre}, te esperamos el {fecha} para celebrar. Hay {lugares} lugar(es) para ti. ¿Quién nos acompaña?",
  ],
];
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
  return templates[w.design][1].replace(
    /\{(nombre|pareja|fecha|lugares)\}/g,
    (_, k) =>
      ({
        nombre: g.name,
        pareja: w.couple,
        fecha: dateLabel(w.date),
        lugares: g.seats,
      })[k],
  );
}
export function normalizePhone(value) {
  let n = String(value ?? "").replace(/[\s.()\-]/g, "");
  if (/^\d{10}$/.test(n)) return "+52" + n;
  if (/^\+?521\d{10}$/.test(n)) return "+52" + n.slice(-10);
  if (/^52\d{10}$/.test(n)) return "+" + n;
  return /^\+[1-9]\d{7,14}$/.test(n) ? n : "";
}
export const fields = {
  name: "Nombre / nombre completo",
  surname: "Apellidos",
  phone: "WhatsApp",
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
  surname: ["apellidos", "apellido", "last name", "surname"],
  phone: [
    "telefono",
    "celular",
    "whatsapp",
    "phone",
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
export function review(rows, map, existing = []) {
  const seen = new Set(existing.map((g) => g.phone));
  return rows.map((row, i) => {
    const get = (k) => String(row[map[k]] ?? "").trim();
    const name = [get("name"), get("surname")].filter(Boolean).join(" "),
      phone = normalizePhone(get("phone")),
      seats = Number(get("seats") || 1);
    const error = !name
      ? "Falta nombre"
      : !phone
        ? "Revisa el teléfono"
        : !Number.isSafeInteger(seats) || seats < 1 || seats > 999
          ? "Revisa los lugares"
          : seen.has(phone)
            ? "Teléfono duplicado"
            : "";
    if (!error) seen.add(phone);
    return {
      line: i + 2,
      error,
      g: {
        id: uid(),
        name,
        phone,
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
  id: uid(),
  couple: "",
  date: "",
  deadline: "",
  venue: "",
  link: "",
  attachment: "",
  design: 0,
  rounds: 1,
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
    phone: "+52000000000" + i,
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
