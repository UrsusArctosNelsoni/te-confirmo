import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Flower2,
  Check,
  MessageCircle,
  Users,
  CalendarDays,
  Leaf,
  Upload,
  Download,
  Plus,
  Search,
  ChevronLeft,
  Mail,
  MapPin,
  Send,
  Menu,
  X,
} from "lucide-react";
import {
  templates,
  weddingAttachment,
  customIndex,
  uid,
  capacity,
  dateLabel,
  invite,
  fields,
  mapping,
  review,
  fresh,
  sample,
  csvFile,
} from "./model";
import { matrix, fromSheets } from "./import";
import { db, loadCloud, saveCloud } from "./store";
import AttachmentPreview from "./AttachmentPreview.jsx";
import Gallery, { InvitationPreview } from "./Templates.jsx";
import Profile from "./Profile.jsx";
import { plan } from "./schedule.js";
import { stages, selection, stageMessage } from "./journey.js";
import "./style.css";
import ChatPreviewFrame, { legacyPage } from "./ChatPreviewFrame.jsx";
import MarketingV2 from "./MarketingV2.jsx";
const money = (n) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n);
const previewKey = "te-confirmo.preview.v1";
function download(name, rows) {
  const url = URL.createObjectURL(
    new Blob([csvFile(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const Logo = () => (
  <span className="logo">
    <Flower2 size={29} strokeWidth={1.5} /> Te Confirmo
    <span className="dot">.</span>
  </span>
);
function Landing({ enter, account }) {
  return (
    <>
      <header>
        <Logo />
        <nav>
          <a href="#proceso">Cómo funciona</a>
          <a href="#paquetes">Paquetes</a>
          <button onClick={account}>
            Mi cuenta <ArrowUpRight size={15} />
          </button>
        </nav>
      </header>
      <main className="home">
        <section className="hero">
          <div className="heroText">
            <div className="eyebrow">
              <i /> Confirmaciones de boda por WhatsApp
            </div>
            <h1>
              Tu lista de invitados,
              <br />
              <em>en buenas manos.</em>
            </h1>
            <p>
              Invita a cada familia, reúne sus respuestas y conoce el número de
              lugares confirmados para el gran día.
            </p>
            <div className="actions">
              <button className="primary" onClick={enter}>
                Explorar la demo <ArrowRight />
              </button>
              <button className="plain" onClick={account}>
                Crear mi cuenta <ArrowUpRight size={16} />
              </button>
            </div>
          </div>
          <div className="photo">
            <img src="/wedding.jpg" alt="Celebración de boda al aire libre" />
            <div className="photoCard">
              <span className="icon">
                <Check />
              </span>
              <div>
                <small>Confirmación recibida</small>
                <strong>Ana Sofía · 2 lugares</strong>
              </div>
            </div>
          </div>
        </section>
        <section id="proceso">
          <div className="sectionTop">
            <div>
              <div className="eyebrow">Para parejas y wedding planners</div>
              <h2>
                De tu hoja de cálculo al <em>sí, ahí estaré.</em>
              </h2>
            </div>
          </div>
          <div className="features">
            {[
              [
                Upload,
                "Importa tu lista",
                "Sube Excel o CSV, o importa una hoja de Google. Revisa nombres, teléfonos y lugares antes de continuar.",
              ],
              [
                MessageCircle,
                "Previsualiza cada invitación",
                "Elige una plantilla o escribe tu mensaje y mira cómo lo recibirá cada familia en WhatsApp.",
              ],
              [
                Users,
                "Sigue cada respuesta",
                "Consulta lugares confirmados, alimentación, transporte y respuestas que necesitan tu atención.",
              ],
            ].map(([Icon, t, d]) => (
              <article key={t}>
                <Icon />
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="paquetes">
          <div className="eyebrow">Paquetes por invitación</div>
          <h2>
            Un contacto, <em>una invitación.</em>
          </h2>
          <p>
            Una familia con cuatro lugares utiliza una invitación. Para 180
            familias, elige el paquete de 200.
          </p>
          <div className="tiers">
            {[100, 200, 300, 400, "500+"].map((n) => (
              <div key={n}>
                <strong>{n}</strong>
                <span>invitaciones</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Logo />
        <span>Confirmaciones para bodas en México</span>
      </footer>
    </>
  );
}
function Dialog({ title, close, children }) {
  const ref = React.useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="dialogHead">
        <h2>{title}</h2>
        <button aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Importer({ w, save, close }) {
  const [corrections, setCorrections] = useState({}),
    [page, setPage] = useState(0);
  const [rows, R] = useState(null),
    [map, M] = useState({}),
    [url, U] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  async function read(fn) {
    B(true);
    E("");
    try {
      const r = await fn();
      R(r);
      setCorrections({});
      setPage(0);
      M(mapping(r[0]));
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  const data = React.useMemo(
    () => (rows ? review(rows.slice(1), map, w.guests, corrections) : []),
    [rows, map, w.guests, corrections],
  );
  const valid = data.filter((x) => !x.error);
  return (
    <Dialog title="Importar invitados" close={close}>
      {!rows ? (
        <>
          <p>
            Usa la primera hoja de Excel o un archivo CSV con encabezados.
            Conservamos nombres compuestos y ambos apellidos.
          </p>
          <label className="drop">
            <Upload /> Seleccionar Excel o CSV
            <input
              type="file"
              accept=".csv,.xlsx,.tsv"
              disabled={busy}
              onChange={(e) =>
                e.target.files[0] && read(() => matrix(e.target.files[0]))
              }
            />
          </label>
          <button
            className="plain"
            onClick={() =>
              download("plantilla.csv", [
                [
                  "Nombre",
                  "Apellidos",
                  "WhatsApp",
                  "Lugares",
                  "Alimentación",
                  "Transporte",
                ],
                ["Ana Sofía", "Torres", "520000000001", "2", "", ""],
              ])
            }
          >
            <Download size={16} /> Descargar plantilla
          </button>
          <p>
            <a href="/samples/guest-list.xlsx" download>
              Descargar lista de prueba (.xlsx)
            </a>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              read(() =>
                fromSheets(url, e.nativeEvent.submitter?.value === "private"),
              );
            }}
          >
            <label>
              Enlace de Google Sheets
              <input
                type="url"
                required
                value={url}
                placeholder="https://docs.google.com/spreadsheets/…"
                onChange={(e) => U(e.target.value)}
              />
            </label>
            <small>
              Para hojas privadas, descarga Excel desde Google Sheets y sube el
              archivo.
            </small>
            <button disabled={busy}>Leer hoja</button>
            {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <button value="private" disabled={busy}>
                Conectar una hoja privada
              </button>
            )}
          </form>
        </>
      ) : (
        <>
          <p>
            Relaciona las columnas. Los teléfonos repetidos o inválidos quedan
            fuera de la importación.
          </p>
          <div className="formGrid">
            {Object.entries(fields).map(([k, label]) => (
              <label key={k}>
                {label}
                <select
                  value={map[k]}
                  onChange={(e) => {
                    M({ ...map, [k]: Number(e.target.value) });
                    setCorrections({});
                    setPage(0);
                  }}
                >
                  <option value={-1}>
                    {k === "seats" ? "Usar 1 lugar" : "Omitir columna"}
                  </option>
                  {rows[0].map((v, i) => (
                    <option key={i} value={i}>
                      {v || "Columna " + (i + 1)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <h3>
            {valid.length} listas · {data.length - valid.length} por revisar
          </h3>
          <p>
            Revisa la separación sugerida. Abre un nombre para corregirlo antes
            de importar.
          </p>
          <div className="scroll">
            {data.slice(page * 20, (page + 1) * 20).map((x) => (
              <details key={x.line}>
                <summary>
                  {x.g.originalName || "Sin nombre"} ·{" "}
                  {x.error || x.g.seats + " lugar(es)"}
                </summary>
                <small>
                  Original: {x.g.originalName} · {x.g.phone} · {x.g.email}
                </small>
                <div className="formGrid">
                  {Object.entries({
                    firstName: "Primer nombre",
                    additionalNames: "Otros nombres",
                    firstSurname: "Primer apellido",
                    secondSurname: "Segundo apellido",
                  }).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input
                        value={x.g[key]}
                        onChange={(e) => {
                          const value = e.target.value;
                          setCorrections((old) => ({
                            ...old,
                            [x.line - 2]: { ...old[x.line - 2], [key]: value },
                          }));
                        }}
                      />
                    </label>
                  ))}
                </div>
              </details>
            ))}
          </div>
          {data.length > 20 && (
            <div className="actions">
              <button disabled={page === 0} onClick={() => setPage(page - 1)}>
                Anterior
              </button>
              <span>
                {page + 1} / {Math.ceil(data.length / 20)}
              </span>
              <button
                disabled={(page + 1) * 20 >= data.length}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </button>
            </div>
          )}
          <button className="plain" onClick={() => R(null)}>
            Elegir otro archivo
          </button>
          <button
            className="primary"
            disabled={busy || !valid.length}
            onClick={async () => {
              B(true);
              if (
                await save({
                  ...w,
                  guests: [...w.guests, ...valid.map((x) => x.g)],
                })
              )
                close();
              B(false);
            }}
          >
            Importar {valid.length} invitaciones
          </button>
        </>
      )}
      {busy && <p role="status">Procesando…</p>}
      {err && <p role="alert">{err}</p>}
    </Dialog>
  );
}
function WeddingForm({ w, save, close, user }) {
  const [d, D] = useState({ ...w });
  const [uploading, setUploading] = useState(false),
    [fileError, setFileError] = useState("");
  async function attach(file) {
    if (!file) return;
    if (
      !["application/pdf", "image/png", "image/jpeg"].includes(file.type) ||
      file.size > (user ? 8e6 : 1e6)
    ) {
      setFileError(`Elige PDF, JPG o PNG de hasta ${user ? 8 : 1} MB.`);
      return;
    }
    setUploading(true);
    setFileError("");
    try {
      if (!user) {
        const url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        D(old => ({ ...old, attachment: url, attachmentName: file.name }));
        return;
      }
      const path =
        user.id +
        "/" +
        w.id +
        "/" +
        crypto.randomUUID() +
        "." +
        { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg" }[
          file.type
        ];
      const bucket = db.storage.from("invitations");
      const upload = await bucket.upload(path, file);
      if (upload.error) throw upload.error;
      const signed = await bucket.createSignedUrl(path, 365 * 24 * 3600);
      if (signed.error) throw signed.error;
      D((old) => ({ ...old, attachment: signed.data.signedUrl, attachmentName: file.name }));
    } catch {
      setFileError(
        "No pudimos subir el archivo. Vuelve a intentarlo o pega un enlace.",
      );
    } finally {
      setUploading(false);
    }
  }
  const fld = (k, l, type = "text", required = false) => (
    <label>
      {l}
      <input
        type={type}
        required={required}
        value={k === "attachment" && d[k]?.startsWith("data:") ? "" : d[k] || ""}
        onChange={(e) => D({ ...d, [k]: e.target.value, ...(k === "attachment" && { attachmentName: "" }) })}
      />
    </label>
  );
  return (
    <Dialog
      title={w.couple ? "Datos de la boda" : "Crear una boda"}
      close={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(d)) close();
        }}
      >
        {fld("couple", "Nombres de la pareja", "text", true)}
        <div className="formGrid">
          {fld("date", "Fecha de la boda", "date", true)}
          <label>
            Fecha límite de RSVP
            <input
              type="date"
              required
              max={d.date}
              value={d.deadline}
              onChange={(e) => D({ ...d, deadline: e.target.value })}
            />
          </label>
        </div>
        {fld("venue", "Lugar de celebración")}
        {fld("link", "Sitio de la boda o enlace al mapa", "url")}
        {fld("attachment", "Enlace a invitación PDF o imagen", "url")}
        {(
          <label>
            Subir PDF o imagen
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={uploading}
              onChange={(e) => attach(e.target.files?.[0])}
            />
            <small>{user ? "El enlace de descarga para los invitados dura un año." : "Archivo de prueba de hasta 1 MB."}</small>
          </label>
        )}
        <AttachmentPreview media={weddingAttachment(d)} />
        {fileError && <p role="alert">{fileError}</p>}
        <button className="primary" disabled={uploading}>
          {uploading ? "Subiendo archivo…" : "Guardar boda"}
        </button>
      </form>
    </Dialog>
  );
}
function GuestForm({ g, save, close }) {
  const [v, V] = useState({ ...g });
  return (
    <Dialog title={g.name} close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save({ ...v, awaitingCount: false })) close();
        }}
      >
        <p>
          {g.phone} · {g.seats} lugares reservados
        </p>
        {g.email && <p>{g.email}</p>}
        {g.lastReply && <blockquote>“{g.lastReply}”</blockquote>}
        <label>
          Respuesta
          <select
            aria-label="Respuesta"
            value={v.status}
            onChange={(e) =>
              V({
                ...v,
                status: e.target.value,
                confirmed: e.target.value === "Confirmado" ? v.seats : 0,
              })
            }
          >
            {["Pendiente", "Confirmado", "Declinado", "Revisar"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Lugares confirmados
          <input
            type="number"
            required
            min={v.status === "Confirmado" ? 1 : 0}
            max={v.seats}
            disabled={v.status !== "Confirmado"}
            value={v.confirmed}
            onChange={(e) => V({ ...v, confirmed: Number(e.target.value) })}
          />
        </label>
        {[
          ["diet", "Alimentación"],
          ["ride", "Transporte"],
        ].map(([k, l]) => (
          <label key={k}>
            {l}
            <input
              value={v[k] || ""}
              onChange={(e) => V({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
        <button className="primary">Guardar respuesta</button>
      </form>
    </Dialog>
  );
}
function Messages({ w, save, cloud, notify }) {
  const [person, P] = useState(w.guests.find((g) => g.status === "Pendiente")?.id || w.guests[0]?.id || ""),
    [stage, setStage] = useState("invite"),
    [design, D] = useState(w.design),
    [rounds, R] = useState(w.rounds),
    [directions, V] = useState(w.directions),
    [consent, C] = useState(false),
    [busy, B] = useState(false);
  const g = w.guests.find((x) => x.id === person) || w.guests[0];
  async function pay() {
    if (!cloud) {
      if (await save({ ...w, demoCapacity: capacity(w.guests.length) }))
        notify("Paquete de prueba activo. No se realizó ningún cobro.");
      return;
    }
    B(true);
    try {
      const { data } = await db.auth.getSession();
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({ id: w.id }),
      });
      const v = await res.json();
      if (!res.ok) throw Error(v.error);
      if (v.url) location.assign(v.url);
      else notify(v.message);
    } catch (e) {
      notify(e.message);
    } finally {
      B(false);
    }
  }
  async function launch() {
    if (!cloud) {
      try {
        if (!(w.demoCapacity >= w.guests.length)) throw Error("Revisa el paquete de prueba primero.");
        const jobs = plan(w);
        if (!jobs.length) throw Error("No hay invitaciones elegibles.");
        if (await save({ ...w, demoScheduled: jobs.length }))
          notify("Programación de prueba: " + jobs.length + " mensajes. No se realizan envíos.");
      } catch (e) { notify(e.message); }
      return;
    }
    B(true);
    try {
      const { data } = await db.auth.getSession();
      const res = await fetch("/api/campaign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({
          id: w.id,
          revision: w.revision,
          permission: consent,
        }),
      });
      const v = await res.json();
      if (!res.ok) throw Error(v.error);
      notify("Programados: " + v.count + " mensajes.");
    } catch (e) {
      notify(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="split">
      <div className="panel">
        <h2>Preparar mensajes</h2>
        <label>
          Plantilla de invitación
          <select value={design} onChange={(e) => D(+e.target.value)}>
            {templates.map(([s], i) => (
              <option key={s} value={i} disabled={i === customIndex && !w.customMessages?.invite}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Seguimientos antes del cierre
          <select value={rounds} onChange={(e) => R(+e.target.value)}>
            {[0, 1, 2, 3].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={directions}
            onChange={(e) => V(e.target.checked)}
          />{" "}
          Enviar recordatorio con indicaciones a confirmados
        </label>
        <button onClick={() => save({ ...w, design, rounds, directions })}>
          Guardar configuración
        </button>
        <hr />
        <small>
          {cloud
            ? "Los envíos usan la última configuración guardada."
            : "Demo local · Los cobros y envíos se simulan en este dispositivo."}
        </small>
            <button disabled={busy || !g} onClick={pay}>
              Revisar paquete de {capacity(w.guests.length)} invitaciones
            </button>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => C(e.target.checked)}
              />{" "}
              Tengo permiso de estos contactos para enviar mensajes por
              WhatsApp.
            </label>
            <button
              className="primary"
              disabled={
                !consent ||
                !g ||
                busy ||
                design !== w.design ||
                rounds !== w.rounds ||
                directions !== w.directions
              }
              onClick={launch}
            >
              <Send size={15} /> Programar envíos
            </button>
      </div>
      <div className="panel">
        <label>
          Vista previa para
          <select
            aria-label="Vista previa para"
            value={g?.id || ""}
            onChange={(e) => P(e.target.value)}
          >
            {!g && <option>Importa un contacto</option>}
            {w.guests.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>Etapa del mensaje
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            {Object.entries(stages).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}
          </select>
        </label>
        {stage === "invite" ? <>
          <small>{cloud ? "Simula una respuesta sin modificar la lista real." : "Responde como invitado para actualizar la lista de esta demo."}</small>
          <InvitationPreview key={g?.id + ":" + design} w={{ ...w, design }} g={g}
            onReply={!cloud && g ? async (confirmed) => save({ ...w,
              guests: w.guests.map((guest) => guest.id === g.id ? { ...guest, confirmed,
                status: confirmed ? "Confirmado" : "Declinado", awaitingCount: false } : guest),
            }) : undefined}/>
        </> : g ? <ChatPreviewFrame>
          <div className="bubble">{stageMessage(w, { ...g, confirmed: g.confirmed || g.seats }, stage).body}</div>
          <small>{stages[stage].audience}</small></ChatPreviewFrame> : <p>Importa un contacto para ver el mensaje.</p>}

      </div>
    </div>
  );
}
const HomePage = legacyPage ? Landing : MarketingV2;

function App() {
  const [session, S] = useState(null),
    [screen, A] = useState("home"),
    [role, setRole] = useState(""),
    [editingProfile, editProfile] = useState(false),
    [list, L] = useState([]),
    [id, I] = useState(""),
    [tab, T] = useState("Invitados"),
    [dialog, D] = useState(""),
    [guest, G] = useState(null),
    [search, Q] = useState(""),
    [filter, F] = useState("Todos"),
    [msg, N] = useState(""),
    [email, E] = useState("");
  const saving = React.useRef(false);
  const w = list.find((v) => v.id === id) || list[0];
  function notify(s) {
    N(s);
  }
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => N(""), 8000);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, nextSession) => {
      S(nextSession);
      if (event === "SIGNED_OUT") { A("home"); L([]); D(""); setRole(""); editProfile(false); }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
    if (session) {
      loadCloud()
        .then((ls) => {
          if (active) {
            openCloud(ls, session.user);
          }
        })
        .catch((e) => notify(e.message));
    }
    return () => {
      active = false;
    };
  }, [session?.user.id]);
  function openCloud(ls, user) {
    const stored = user.user_metadata?.teConfirmoRole;
    const chosen = stored === "planner" || (stored === "individual" && ls.length <= 1) ? stored : "";
    L(ls); I(ls[0]?.id || ""); setRole(chosen); A("cloud");
    editProfile(!chosen);
    D(chosen && !ls.length ? "new" : ""); T("Invitados"); Q(""); F("Todos");
  }
  function openDemoRole(chosen) {
    const key = chosen === "planner" ? previewKey : previewKey + ".individual";
    let ls = JSON.parse(localStorage.getItem(key) || "null");
    if (!Array.isArray(ls) || !ls.length) {
      ls = [sample()];
      if (chosen === "planner") {
        ls.push({ ...fresh(), couple: "Lucía & Daniel", date: "2027-09-18",
          deadline: "2027-09-11", venue: "Valle de Bravo" });
      }
    }
    localStorage.setItem(key, JSON.stringify(ls));
    localStorage.setItem(previewKey + ".role", chosen);
    setRole(chosen); L(ls); I(ls[0].id); editProfile(false); T("Invitados"); Q(""); F("Todos");
  }
  function demo() {
    try {
      const stored = localStorage.getItem(previewKey + ".role");
      if (stored === "planner" || stored === "individual") openDemoRole(stored);
      else { setRole(""); L([]); editProfile(true); }
      A("demo"); D("");
    } catch { notify("El navegador no permite abrir la demo local."); }
  }
  async function chooseProfile(chosen) {
    try {
      if (screen === "demo") { openDemoRole(chosen); return; }
      if (chosen === "individual" && list.length > 1) throw Error("Esta cuenta administra varias bodas.");
      const { error } = await db.auth.updateUser({ data: { teConfirmoRole: chosen } });
      if (error) throw error;
      setRole(chosen); editProfile(false); D(list.length ? "" : "new");
    } catch (e) { notify(e.message); }
  }
  async function save(next) {
    if (saving.current) return false;
    saving.current = true;
    try {
      if (role === "individual" && list.length && !list.some((x) => x.id === next.id))
        throw Error("Tu perfil individual ya tiene una boda.");
      const v = screen === "cloud" ? await saveCloud(next, session.user) : next;
      const ls = list.some((x) => x.id === v.id)
        ? list.map((x) => (x.id === v.id ? v : x))
        : [v, ...list];
      if (screen === "demo")
        localStorage.setItem(role === "planner" ? previewKey : previewKey + ".individual", JSON.stringify(ls));
      L(ls);
      I(v.id);
      notify("Cambios guardados");
      return true;
    } catch (e) {
      notify(e.message);
      return false;
    } finally {
      saving.current = false;
    }
  }
  async function reload() {
    try {
      if (screen === "cloud") L(await loadCloud());
      else {
        const stored = localStorage.getItem(role === "planner" ? previewKey : previewKey + ".individual");
        if (stored) L(JSON.parse(stored));
      }
      notify("Respuestas actualizadas");
    } catch (e) {
      notify(e.message);
    }
  }
  const close = () => D("");
  const confirmed = w?.guests.reduce((n, g) => n + g.confirmed, 0) || 0,
    seats = w?.guests.reduce((n, g) => n + g.seats, 0) || 0;
  const filtered =
    w?.guests.filter(
      (g) =>
        (filter === "Todos" || filter === g.status) &&
        (g.name + " " + g.phone).toLowerCase().includes(search.toLowerCase()),
    ) || [];
  return (
    <>
      {screen === "home" ? (
        <HomePage
          enter={demo}
          account={async () => {
            if (session) {
              try {
                const ls = await loadCloud();
                openCloud(ls, session.user);
              } catch (e) {
                notify(e.message);
              }
            } else D("account");
          }}
        />
      ) : (
        <>
          <header>
            <button className="brandBtn" onClick={() => A("home")}>
              <Logo />
            </button>
            <nav className="workspaceNav">
              {role && !editingProfile && <button onClick={() => editProfile(true)}>Mi perfil</button>}
              <span className="pill">
                {screen === "cloud" ? "Mi cuenta" : "Demo local"}
              </span>
              <button
                onClick={async () => {
                  if (screen === "cloud") await db.auth.signOut();
                  L([]);
                  A("home");
                }}
              >
                Salir
              </button>
            </nav>
          </header>
          {editingProfile ? <Profile current={role} multiple={screen === "cloud" && list.length > 1}
            submit={chooseProfile} cancel={() => editProfile(false)} /> : <main className="desk">
            {role === "planner" ? <div className="deskbar">
              <label>
                Mis bodas{" "}
                <select
                  aria-label="Seleccionar boda"
                  value={w?.id || ""}
                  onChange={(e) => {
                    I(e.target.value);
                    Q("");
                    F("Todos");
                  }}
                >
                  {list.map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.couple}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={() => D("new")}>
                <Plus size={16} /> Nueva boda
              </button>
            </div> : <div className="deskbar"><strong>Mi boda</strong></div>}
            {w ? (
              <>
                <div className="banner">
                  <div className="eyebrow">
                    <i /> Panel de la boda
                  </div>
                  <h1>{w.couple}</h1>
                  <p>
                    <CalendarDays size={16} />
                    {dateLabel(w.date)} <MapPin size={16} />
                    {w.venue || "Lugar por definir"}
                  </p>
                  <button onClick={() => D("details")}>
                    Editar boda <ArrowUpRight size={15} />
                  </button>
                </div>
                <div className="stats">
                  {[
                    [
                      Mail,
                      w.guests.length,
                      "Invitaciones",
                      w.guests.length
                        ? "Paquete de " + capacity(w.guests.length)
                        : "Sin invitados",
                    ],
                    [
                      Users,
                      confirmed + " / " + seats,
                      "Lugares confirmados",
                      "De los lugares reservados",
                    ],
                    [
                      MessageCircle,
                      w.guests.filter((g) => g.status === "Pendiente").length,
                      "Pendientes",
                      "Invitaciones por confirmar",
                    ],
                  ].map(([Icon, num, title, detail]) => (
                    <div key={title}>
                      <Icon size={18} />
                      <small>{title}</small>
                      <strong>{num}</strong>
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>
                <div className="tabs">
                  {["Invitados", "Plantillas", "Mensajes"].map((x) => (
                    <button
                      className={tab === x ? "active" : ""}
                      key={x}
                      onClick={() => T(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Plantillas" ? (
                  <Gallery
                    key={w.id}
                    w={w}
                    save={save}
                    user={screen === "cloud" ? session?.user : null}
                    Dialog={Dialog}
                  />
                ) : tab === "Mensajes" ? (
                  <Messages
                    key={w.id}
                    w={w}
                    save={save}
                    cloud={screen === "cloud"}
                    notify={notify}
                  />
                ) : (
                  <div className="panel">
                    <div className="sectionTop">
                      <h2>Lista de invitados</h2>
                      <div className="actions">
                        <button
                          onClick={() =>
                            download("confirmaciones.csv", [
                              [
                                "Nombre completo",
                                "Primer nombre",
                                "Otros nombres",
                                "Primer apellido",
                                "Segundo apellido",
                                "Correo electrónico",
                                "WhatsApp",
                                "Lugares",
                                "Confirmados",
                                "Estado",
                                "Alimentación",
                                "Transporte",
                              ],
                              ...w.guests.map((g) => [
                                g.name,
                                g.firstName,
                                g.additionalNames,
                                g.firstSurname,
                                g.secondSurname,
                                g.email,
                                g.phone,
                                g.seats,
                                g.confirmed,
                                g.status,
                                g.diet,
                                g.ride,
                              ]),
                            ])
                          }
                        >
                          <Download size={16} /> Exportar
                        </button>
                        <button className="primary" onClick={() => D("import")}>
                          <Upload size={16} /> Importar lista
                        </button>
                      </div>
                    </div>
                    <div className="tools">
                      <label>
                        <Search size={17} />
                        <input
                          aria-label="Buscar invitados"
                          placeholder="Buscar nombre o teléfono"
                          value={search}
                          onChange={(e) => Q(e.target.value)}
                        />
                      </label>
                      <select
                        aria-label="Filtrar por respuesta"
                        value={filter}
                        onChange={(e) => F(e.target.value)}
                      >
                        {[
                          "Todos",
                          "Pendiente",
                          "Confirmado",
                          "Declinado",
                          "Revisar",
                        ].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                      <button onClick={reload}>Actualizar</button>
                    </div>
                    <div className="tableWrap">
                      <table>
                        <thead>
                          <tr>
                            {[
                              "Invitado",
                              "Lugares",
                              "Respuesta",
                              "Confirmados",
                              "",
                            ].map((x, i) => (
                              <th key={i}>{x}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((g) => (
                            <tr key={g.id}>
                              <td>
                                <strong>{g.name}</strong>
                                <small>{g.phone}</small>
                              </td>
                              <td>{g.seats}</td>
                              <td>
                                <span className={"state " + g.status}>
                                  {g.status}
                                </span>
                              </td>
                              <td>{g.confirmed}</td>
                              <td>
                                <button
                                  aria-label={"Revisar a " + g.name}
                                  onClick={() => {
                                    G(g);
                                    D("guest");
                                  }}
                                >
                                  <ArrowUpRight size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!filtered.length && (
                      <p>
                        {w.guests.length
                          ? "No hay coincidencias."
                          : "Importa tu lista para comenzar."}
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <button onClick={() => D("new")}>Crear mi primera boda</button>
            )}
          </main>}
        </>
      )}
      {dialog === "account" && (
        <Dialog title="Mi cuenta" close={close}>
          {db ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const { error } = await db.auth.signInWithOtp({
                  email,
                  options: { emailRedirectTo: location.origin },
                });
                notify(error ? error.message : "Revisa tu correo para entrar.");
              }}
            >
              <label>
                Correo electrónico
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => E(e.target.value)}
                />
              </label>
              <button className="primary">Recibir enlace de acceso</button>
            </form>
          ) : (
            <>
              <p>
                La vista previa guarda bodas de prueba en este navegador.
                Explora el flujo con invitados ficticios.
              </p>
              <button className="primary" onClick={demo}>
                Abrir demo
              </button>
            </>
          )}
        </Dialog>
      )}
      {["new", "details"].includes(dialog) && (
        <WeddingForm
          user={screen === "cloud" ? session?.user : null}
          w={dialog === "new" ? fresh() : w}
          save={save}
          close={close}
        />
      )}
      {dialog === "import" && <Importer w={w} save={save} close={close} />}
      {dialog === "guest" && (
        <GuestForm
          g={guest}
          close={close}
          save={(v) =>
            save({ ...w, guests: w.guests.map((g) => (g.id === v.id ? v : g)) })
          }
        />
      )}
      {msg && (
        <div className="toast" role="status" onClick={() => N("")}>
          {msg}
        </div>
      )}
    </>
  );
}
if (import.meta.env.VITE_GOOGLE_CLIENT_ID) {
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  document.head.appendChild(script);
}
createRoot(document.getElementById("root")).render(<App />);
