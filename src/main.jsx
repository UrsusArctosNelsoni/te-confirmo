import DateField from "./DateField.jsx";
import {pendingManualInvitation} from "./phone.js";
import EventLogistics from "./EventLogistics.jsx";
import DeliveryReport from "./DeliveryReport.jsx";
import EventDetailContent from "./EventDetailContent.jsx";
import Choice from "./Choice.jsx";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CircleAlert,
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
  uid,
  capacity,
  dateLabel,
  displayPhone,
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
import PlannerSidebar from "./PlannerSidebar.jsx";
import PlannerDashboard from "./PlannerDashboard.jsx";
import {eventTypes, mexicoDate, dayOffset} from "./portfolio.js";
import { flowSettings } from "./flow.js";
import FlowBuilder from "./FlowBuilder.jsx";
import SeatingPlan from "./SeatingPlan.jsx";
import {tables as seatingTables} from "./seating.js";
import GuestTable from "./GuestTable.jsx";
import Gallery, { InvitationPreview } from "./Templates.jsx";
import Profile from "./Profile.jsx";
import { plan } from "./schedule.js";
import { stages, selection, stageMessage } from "./journey.js";
import "./style.css";
import {previewDay} from "./preview-calendar.js";
import ChatPreviewFrame, { legacyPage } from "./ChatPreviewFrame.jsx";
import BannerPhoto,{CoverImage,coverSource} from "./BannerPhoto.jsx";
import EventLocation from "./EventLocation.jsx";
import EventSetup from "./EventSetup.jsx";
import AccountEntry from "./AccountEntry.jsx";
import MarketingV2 from "./MarketingV2.jsx";
const money = (n) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n);
const previewKey = legacyPage ? "te-confirmo.preview.v1" : "te-confirmo.local-account.v1";
const workspaceKey = chosen => chosen === "planner" ? previewKey : previewKey + ".individual";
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

      M(mapping(r[0]));
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  const data = React.useMemo(
    () => (rows ? review(rows.slice(1), map, w.guests) : []),
    [rows, map, w.guests],
  );
  const valid = data.filter(x => !x.error || x.error === "Revisa el teléfono");
  const flagged = valid.filter(x => x.phoneIssue);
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
            Sin país ni prefijo, los números de 10 dígitos se interpretan como mexicanos (+52). Para otros países, incluye el prefijo internacional o asigna la columna País del teléfono.
          </p>
          <div className="formGrid">
            {Object.entries(fields).map(([k, label]) => (
              <label key={k}>
                {label}
                <Choice
                  value={map[k]}
                  onChange={(e) => {
                    M({ ...map, [k]: Number(e.target.value) });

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
                </Choice>
              </label>
            ))}
          </div>
          {flagged.length > 0 && <details><summary>{flagged.length} teléfonos por revisar · envío bloqueado</summary>{flagged.map(x=><p key={x.line}>{x.g.name} · {x.g.phone || "Sin teléfono"} · {x.phoneIssue}</p>)}</details>}
          {valid.length < data.length && <p role="status">{data.length - valid.length} filas omitidas · {Array.from(new Set(data.filter(row => row.error && row.error !== "Revisa el teléfono").map(row => row.error))).join(", ")}</p>}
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
function WeddingForm({ w, save, close, user, remove }) {
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [deleting,setDeleting]=useState(false);
  const [deleteError,setDeleteError]=useState("");
  const [d, D] = useState({ ...w });
  const [automaticDeadline, setAutomaticDeadline] = useState(!w.deadline);
  const deadline = automaticDeadline
    ? (d.date ? dayOffset(d.date, -10) : "")
    : d.deadline;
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
  if(confirmDelete) return <Dialog title="¿Eliminar evento?" close={()=>{if(!deleting)setConfirmDelete(false);}}>
    <p>Se eliminará <strong>{w.couple}</strong> junto con su lista de invitados y sus envíos programados. Esta acción es permanente.</p>
    {deleteError && <p role="alert">{deleteError}</p>}
    <div className="actions">
      <button type="button" autoFocus disabled={deleting} onClick={()=>setConfirmDelete(false)}>Cancelar</button>
      <button type="button" disabled={deleting} style={{background:"#853d32",color:"white"}} onClick={async()=>{
        setDeleting(true);setDeleteError("");
        try {await remove(w);}
        catch(error){setDeleteError(error.message);setDeleting(false);}
      }}>{deleting?"Eliminando…":"Eliminar definitivamente"}</button>
    </div>
  </Dialog>;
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
      title={w.couple ? "Datos del evento" : "Crear evento"}
      close={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save({ ...d, deadline })) close();
        }}
      >
        <label>Tipo de evento<Choice value={d.eventType || "Boda"} onChange={e=>D({...d,eventType:e.target.value})}>{eventTypes.map(t=><option key={t}>{t}</option>)}</Choice></label>
        {fld("couple", (d.eventType || "Boda")==="Boda" ? "Nombres de la pareja" : "Nombre del evento", "text", true)}
        <div className="formGrid">
          <label>Fecha del evento<DateField required value={d.date} onChange={e=>D({...d,date:e.target.value})}/></label>
          <label>
            Fecha límite de RSVP
            <DateField
              required
              max={d.date}
              value={deadline}
              onChange={(e) => {
                setAutomaticDeadline(false);
                D({ ...d, deadline: e.target.value });
              }}
            />
          </label>
        </div>
        <EventLocation value={d} change={D}/>
      <EventLogistics event={d} change={D}/>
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
          {uploading ? "Subiendo archivo…" : "Guardar evento"}
        </button>
        {remove && <button type="button" style={{color:"#853d32"}} disabled={uploading} onClick={()=>{setDeleteError("");setConfirmDelete(true);}}>Eliminar evento</button>}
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
          {displayPhone(g.phone)} · {g.seats} lugares reservados
        </p>
        {g.email && <p>{g.email}</p>}
        {g.lastReply && <blockquote>“{g.lastReply}”</blockquote>}
        <label>
          Respuesta
          <Choice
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
          </Choice>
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
function Messages({ w, save, cloud, notify, editGuests,attention,closeAttention,onTotals }) {
  const [refreshKey, refreshReport] = useState(0);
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
        if (await save({ ...w, demoScheduled: jobs.length, demoInvites: [...new Set([...(w.demoInvites || []), ...jobs.filter(j => j.kind === "invite").map(j => j.guest)])] }))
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
      refreshReport(n=>n+1);
      notify("Programados: " + v.count + " mensajes.");
    } catch (e) {
      notify(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <><DeliveryReport w={w} cloud={cloud} save={save} refreshKey={refreshKey} attention={attention} closeAttention={closeAttention} onTotals={onTotals}/>
    <div className="split">
      <div className="panel">
        <h2>Preparar mensajes</h2>
        <label>
          Plantilla de invitación
          <Choice value={design} onChange={(e) => D(+e.target.value)}>
            {templates.map(([s], i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </Choice>
        </label>
        <label>
          Seguimientos antes del cierre
          <Choice value={rounds} onChange={(e) => R(+e.target.value)}>
            {[0, 1, 2, 3].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Choice>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={directions}
            onChange={(e) => V(e.target.checked)}
          />{" "}
          Enviar recordatorio con indicaciones a confirmados
        </label>
        <button onClick={() => {
          const next={...w,design,rounds,directions}, flow=flowSettings(next,!cloud);
          if(flow.rounds!==rounds || flow.directions!==directions) return notify("Revisa el límite de mensajes y los datos de ubicación en Flujo de mensajes.");
          return save(next);
        }}>
          Guardar configuración
        </button>
        <hr />
        <small>
          {cloud
            ? "Los envíos usan la última configuración guardada."
            : "Los cobros y envíos de este espacio se simulan en este dispositivo."}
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
          <Choice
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
          </Choice>
        </label>
        <label>Etapa del mensaje
          <Choice value={stage} onChange={(e) => setStage(e.target.value)}>
            {Object.entries(stages).filter(([key])=>key!=="eventDetails" || !cloud || w.entitlements?.eventDetails===true).map(([key, item]) => <option value={key} key={key}>{item.label}</option>)}
          </Choice>
        </label>
        {stage === "invite" ? <>
          <small>{cloud ? "Simula una respuesta sin modificar la lista real." : "Responde como invitado para actualizar la lista de esta demo."}</small>
          <InvitationPreview key={g?.id + ":" + design} w={{ ...w, design }} g={g}
            onReply={!cloud && g ? async (confirmed) => save({ ...w,
              guests: w.guests.map((guest) => guest.id === g.id ? { ...guest, confirmed,
                status: confirmed ? "Confirmado" : "Declinado", awaitingCount: false } : guest),
            }) : undefined}/>
        </> : g ? <ChatPreviewFrame day={previewDay(w,stage)}>
          <div className="bubble"><EventDetailContent event={w} stage={stage}>{stageMessage(w, { ...g, confirmed: g.confirmed || g.seats }, stage).body}</EventDetailContent></div>
          <small>{stages[stage].audience}</small></ChatPreviewFrame> : <p>Importa un contacto para ver el mensaje.</p>}

      </div>
    </div></>
  );
}
const HomePage = legacyPage ? Landing : MarketingV2;

function App() {
  const [session, S] = useState(null),
    [screen, A] = useState("home"),
    [role, setRole] = useState(""),
    [overview, setOverview] = useState(true),
    [portfolioFilter,setPortfolioFilter] = useState("Todos"),
    [editingProfile, editProfile] = useState(false),
    [list, L] = useState([]),
    [id, I] = useState(""),
    [tab, T] = useState("Invitados"),
    [phoneGuest,setPhoneGuest] = useState(null),
    [dialog, D] = useState(""),
    [guest, G] = useState(null),
    [search, Q] = useState(""),
    [filter, F] = useState("Todos"),
    [msg, N] = useState(""),
    [email, E] = useState("");
  const saving = React.useRef(false);
  const w = list.find((v) => v.id === id) || list[0];
  const [planId,setPlanId]=useState(()=>new URLSearchParams(location.search).get("plano"));
  useEffect(()=>{
    const sync=()=>setPlanId(new URLSearchParams(location.search).get("plano"));
    window.addEventListener("popstate",sync);
    return ()=>window.removeEventListener("popstate",sync);
  },[]);
  const [attention,setAttention]=useState(null);
  const [delivery,setDelivery]=useState(null);
  const eventId=w?.id;
  const cloud=screen==="cloud";
  const reportOpen=tab==="Mensajes";
  const inEvent=!!eventId && !planId && !editingProfile && !(role==="planner" && overview);
  const onTotals=React.useCallback(totals=>setDelivery({eventId,screen,totals}),[eventId,screen]);
  const totals=delivery && delivery.eventId===eventId && delivery.screen===screen ? delivery.totals : null;
  const counts=totals?.simulated && !reportOpen ? null : totals;
  const manualCount=counts?.simulated ? 0 : (w?.guests || []).filter(pendingManualInvitation).length;
  const attentionCount=counts ? counts.issues+manualCount : manualCount || null;
  useEffect(()=>{
    if(!inEvent || reportOpen)return;
    if(!cloud){onTotals({issues:0,sent:0});return;}
    let active=true,pending=false;
    async function refreshCounts(){
      if(pending)return;
      pending=true;
      try{
        const {data}=await db.auth.getSession();
        const response=await fetch("/api/campaign?view=attention&id="+encodeURIComponent(eventId),{
          headers:{Authorization:"Bearer "+data.session.access_token},cache:"no-store"});
        if(!response.ok)throw Error();
        const result=await response.json();
        if(active)onTotals(result);
      }catch{if(active)onTotals(null);}finally{pending=false;}
    }
    refreshCounts();
    const timer=setInterval(refreshCounts,15000);
    return ()=>{active=false;clearInterval(timer);};
  },[inEvent,reportOpen,cloud,eventId,onTotals]);
  function eventTab(value){
    setAttention(null);
    if(value==="Plano de mesas" && w){
      const url=new URL(location.href);
      url.searchParams.set("plano",w.id);
      history.pushState({...history.state,seatingPage:true},"",url);
      setPlanId(w.id);
    }else T(value);
    setOverview(false);
  }
  function leavePlan(){
    if(planId) I(planId);
    setOverview(false);
    if(history.state?.seatingPage){history.back();return;}
    const url=new URL(location.href);
    url.searchParams.delete("plano");
    history.replaceState(history.state,"",url);
    setPlanId(null);
  }
  function notify(s) {
    N(s);
  }
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => N(""), 8000);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    if (!db || !legacyPage) return;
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
  function openLocalWorkspace(chosen) {
    const stored = JSON.parse(localStorage.getItem(workspaceKey(chosen)) || "[]");
    const events = Array.isArray(stored) ? stored : [];
    setRole(chosen); L(events); I(events[0]?.id || ""); setOverview(true); setPortfolioFilter("Todos");
    editProfile(false); T("Invitados"); A("local");
    D(chosen === "individual" && !events.length ? "new" : "");
  }
  useEffect(() => {
    if (legacyPage) return;
    function route() {
      D(""); N("");
      const path=window.location.hash;
      if (path === "#/registro" || path === "#/ingresar") { A(path === "#/registro" ? "signup" : "login"); return; }
      if (path === "#/perfil") { A("local"); L([]); I(""); setRole(""); editProfile(true); return; }
      if (path === "#/espacio") {
        try {
          const chosen=sessionStorage.getItem(previewKey+".session");
          if (chosen === "planner" || chosen === "individual") { openLocalWorkspace(chosen); return; }
        } catch { notify("No se pudo abrir el espacio guardado en este navegador."); }
        window.location.replace("#/ingresar"); return;
      }
      A("home"); editProfile(false);
    }
    route(); window.addEventListener("hashchange",route);
    return ()=>window.removeEventListener("hashchange",route);
  },[]);
  function openCloud(ls, user) {
    const stored = user.user_metadata?.teConfirmoRole;
    const chosen = stored === "planner" || (stored === "individual" && ls.length <= 1) ? stored : "";
    L(ls); I(ls[0]?.id || ""); setRole(chosen); setOverview(true); setPortfolioFilter("Todos"); A("cloud");
    editProfile(!chosen);
    D(chosen === "individual" && !ls.length ? "new" : ""); T("Invitados"); Q(""); F("Todos");
  }
  function openDemoRole(chosen) {
    const key = chosen === "planner" ? previewKey : previewKey + ".individual";
    let ls = JSON.parse(localStorage.getItem(key) || "null");
    if (!Array.isArray(ls)) {
      ls = [sample()];
      if (chosen === "planner") {
        ls.push({ ...fresh(), couple: "Lucía & Daniel", date: "2027-09-18",
          deadline: "2027-09-11", venue: "Valle de Bravo" });
      }
    }
    if (chosen === "planner" && !localStorage.getItem(key+".eventExamples") && ls.some(e=>e.couple==="María & Andrés")) {
      const today=mexicoDate();
      const examples=[
        ["XV años","Los quince de Valentina","Salón Magnolia",5],
        ["Conferencia","Encuentro de diseño","Centro de convenciones",28],
        ["Cena","Cena de aniversario","Casa Oliva",-8]
      ].map(([eventType,couple,venue,days])=>({...sample(),eventType,couple,venue,date:dayOffset(today,days),deadline:dayOffset(today,days-3)}));
      ls=[...ls,...examples];
      localStorage.setItem(key, JSON.stringify(ls));
      localStorage.setItem(key+".eventExamples","1");
    }
    localStorage.setItem(key, JSON.stringify(ls));
    localStorage.setItem(previewKey + ".role", chosen);
    setRole(chosen); setOverview(true); setPortfolioFilter("Todos"); L(ls); I(ls[0]?.id || ""); editProfile(false); T("Invitados"); Q(""); F("Todos");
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
      if (screen === "local") {
        sessionStorage.setItem(previewKey+".session",chosen);
        if (window.location.hash === "#/espacio") openLocalWorkspace(chosen);
        else window.location.hash="/espacio";
        return;
      }
      if (screen === "demo") { openDemoRole(chosen); return; }
      if (chosen === "individual" && list.length > 1) throw Error("Esta cuenta administra varias bodas.");
      const { error } = await db.auth.updateUser({ data: { teConfirmoRole: chosen } });
      if (error) throw error;
      setRole(chosen); setOverview(true); setPortfolioFilter("Todos"); editProfile(false); D(chosen === "individual" && !list.length ? "new" : "");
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
      if (screen === "demo" || screen === "local")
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
  async function removeEvent(event) {
    if(saving.current) throw Error("Espera a que termine el guardado e inténtalo de nuevo.");
    saving.current=true;
    try {
      let remaining;
      if(screen==="cloud"){
        const result=await db.from("weddings").delete().eq("id",event.id)
          .eq("owner",session.user.id).eq("revision",event.revision).select("id").maybeSingle();
        if(result.error) throw Error("No se pudo eliminar el evento. Vuelve a intentarlo.");
        if(!result.data) throw Error("El evento cambió. Actualiza la lista antes de eliminarlo.");
        remaining=list.filter(item=>item.id!==event.id);
      }else{
        const key=workspaceKey(role);
        const stored=JSON.parse(localStorage.getItem(key) || "[]");
        remaining=stored.filter(item=>item.id!==event.id);
        localStorage.setItem(key,JSON.stringify(remaining));
      }
      L(remaining);I(remaining[0]?.id || "");D("");T("Invitados");
      setOverview(true);setPortfolioFilter("Todos");setAttention(null);setDelivery(null);setPhoneGuest(null);
      notify("Evento eliminado.");
    }finally{saving.current=false;}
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
  const planEvent=list.find(event=>event.id===planId);
  if(planEvent && ["local","demo","cloud"].includes(screen) && role && !editingProfile){
    return <SeatingPlan key={planEvent.id} w={planEvent} save={save} onBack={leavePlan}/>;
  }
  const creatingIndividual = !legacyPage && role === "individual" && dialog === "new";
  const close = () => D("");
  const confirmed = w?.guests.reduce((n, g) => n + g.confirmed, 0) || 0,
    seats = w?.guests.reduce((n, g) => n + g.seats, 0) || 0;
  return (
    <>
      {screen === "home" ? (
        <HomePage
          enter={legacyPage ? demo : ()=>{window.location.hash="/registro";}}
          account={async () => {
            if (!legacyPage) { window.location.hash="/ingresar"; return; }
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
      ) : screen === "signup" || screen === "login" ? <AccountEntry mode={screen}/> : (
        <>
          <header>
            <button className="brandBtn" onClick={() => legacyPage ? A("home") : window.location.hash="inicio"}>
              <Logo />
            </button>
            <nav className="workspaceNav">
              {role && role !== "planner" && !editingProfile && <button onClick={() => editProfile(true)}>Mi perfil</button>}
              <span className="pill">
                {screen === "cloud" ? "Mi cuenta" : screen === "local" ? "Mi espacio" : "Demo local"}
              </span>
              <button
                onClick={async () => {
                  if (screen === "cloud") await db.auth.signOut();
                  if (screen === "local") { sessionStorage.removeItem(previewKey+".session");window.location.hash="inicio"; }
                  L([]);
                  A("home");
                }}
              >
                Salir
              </button>
            </nav>
          </header>
          {editingProfile ? <Profile current={role} multiple={screen === "cloud" && list.length > 1}
            submit={chooseProfile} cancel={() => editProfile(false)} /> : creatingIndividual ? <EventSetup Dialog={Dialog} save={save}
              back={()=>{D("");window.location.hash="/perfil";}}
              finish={importNow=>{T("Invitados");D(importNow ? "import" : "");}}/> : <div className={role === "planner" ? "plannerShell" : undefined}>
            {role === "planner" && <PlannerSidebar events={list} event={w} overview={overview} filter={portfolioFilter}
              showPortfolio={value=>{setPortfolioFilter(value);setOverview(true);}}
              showConfirmations={()=>eventTab("Invitados")} showSeating={()=>eventTab("Plano de mesas")}
              chooseEvent={value=>{I(value);T("Invitados");setOverview(false);}}
              create={()=>D("new")} settings={()=>{if(w)D("details");}} profile={()=>editProfile(true)}/>}
            <main className="desk">
            {role === "planner" && overview ? <PlannerDashboard filter={portfolioFilter} setFilter={setPortfolioFilter} events={list} create={()=>D("new")} refresh={reload}
              open={eventId=>{I(eventId);T("Invitados");setOverview(false);}}/> : <>
            {role !== "planner" && <div className="deskbar"><strong>Mi evento</strong></div>}
            {w ? (
              <>
                <div className="banner">
                  <CoverImage src={coverSource(w)} crop={w.bannerCrop}/>
                  <BannerPhoto key={w.id} event={w} Dialog={Dialog} notify={notify} savePhoto={(bannerPhoto,bannerCrop)=>save({...w,bannerPhoto,bannerCrop})}/>
                  <div className="eyebrow">
                    <i /> {w.eventType || "Boda"}
                  </div>
                  <h1>{w.couple}</h1>
                  <p>
                    <CalendarDays size={16} />
                    {dateLabel(w.date)} <MapPin size={16} />
                    {w.city || w.venue || "Ciudad por definir"}
                  </p>
                  <button onClick={() => D("details")}>
                    Editar evento <ArrowUpRight size={15} />
                  </button>
                </div>
                <div className="stats eventStats">
                  {[
                    [
                      Mail,
                      w.guests.length,
                      "Invitaciones",
                      (counts ? counts.sent+" enviadas · " : "") + (w.guests.length ? "Paquete de "+capacity(w.guests.length) : "Sin invitados"),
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
                  <button type="button" className={"attentionCard"+(attentionCount>0?" needsAttention":"")}
                    onClick={()=>{eventTab("Mensajes");setAttention({eventId});}}>
                    <CircleAlert size={18} aria-hidden="true"/><small>Requiere atención</small>
                    <strong>{attentionCount ?? "—"}</strong>
                    <span>{manualCount ? `${manualCount} por contactar manualmente` : counts ? (counts.issues ? "Ver mensajes con problemas" : "Sin problemas de envío") : "Consultar estado de envíos"}{counts?.simulated?" · Ejemplo":""}</span>
                  </button>
                </div>
                <div className="tabs workspaceFolders" role="group" aria-label="Secciones del evento">
                  {["Invitados", ...(role === "planner" ? [] : ["Plano de mesas"]), "Plantillas", "Flujo de mensajes", "Mensajes"].map((x) => (
                    <button
                      className={tab === x ? "active" : ""}
                      aria-pressed={tab === x}
                      key={x}
                      onClick={() => eventTab(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Flujo de mensajes" ? <FlowBuilder Dialog={Dialog} key={w.id} w={w} save={save} demo={screen !== "cloud"}/> : tab === "Plantillas" ? (
                  <Gallery
                    key={w.id}
                    w={w}
                    save={save}
                    user={screen === "cloud" ? session?.user : null}
                    Dialog={Dialog}
                  />
                ) : tab === "Mensajes" ? (
                  <Messages
                    attention={attention?.eventId===w.id ? attention : null} closeAttention={()=>setAttention(null)} onTotals={onTotals}
                    editGuests={id=>{setPhoneGuest(id);T("Invitados");}}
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
                                "Ciudad",
                                "Mesa",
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
                                g.city || "",
                                seatingTables(w).find(t=>t.id===g.tableId)?.number ?? "",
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
                    <GuestTable key={w.id} w={w} save={save} cloud={screen === "cloud"} notify={notify}
                      phoneGuest={phoneGuest} clearPhoneGuest={()=>setPhoneGuest(null)} reload={reload} packages={() => T("Mensajes")} edit={g => { G(g); D("guest"); }} />

                  </div>
                )}
              </>
            ) : (
              <button onClick={() => D("new")}>Crear mi primer evento</button>
            )}
          </>}</main></div>}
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
      {!creatingIndividual && ["new", "details"].includes(dialog) && (
        <WeddingForm
          user={screen === "cloud" ? session?.user : null}
          w={dialog === "new" ? fresh() : w}
          remove={dialog === "details" ? removeEvent : undefined}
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
