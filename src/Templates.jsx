import ChatPreviewFrame, { legacyPage } from "./ChatPreviewFrame.jsx";
import React, { useState } from "react";
import {
  Check,
  FileText,
  Flower2,
  Search,
  Image as Picture,
  MessageCircle,
} from "lucide-react";
import { templates, question, details, invite, mediaFor, customIndex, customFields, customError, dateLabel } from "./model.js";
import { stages, selection, stageMessage } from "./journey.js";
import { db } from "./store.js";

const styles = [
  "Clásicas",
  "Cercanas",
  "Clásicas",
  "Modernas",
  "Festivas",
  "Clásicas",
  "Festivas",
  "Cercanas",
  "Festivas",
  "Modernas",
  "Cercanas",
  "Personalizadas",
];
const samplePdf = "/samples/invitacion-maria-andres.pdf";
const samplePdfUrl = () => new URL(samplePdf, window.location.origin).href;
const modeNames = {
  none: "Solo texto",
  image: "Imagen",
  document: "Documento PDF",
};

export function InvitationPreview({ w, g, media = mediaFor(w), onReply }) {
  const [answer, setAnswer] = useState(""),
    [count, setCount] = useState(""),
    [confirmed, setConfirmed] = useState(null),
    [busy, setBusy] = useState(false);
  async function reply(n) {
    setBusy(true);
    try {
      if (!onReply || await onReply(n)) setConfirmed(n);
    } finally { setBusy(false); }
  }
  return (
    <ChatPreviewFrame scrollKey={answer && answer + (confirmed ?? "")}>
      {g ? (
        <>
          <div className="bubble">
            {media.kind === "image" && media.url && (
              <img
                className="inviteImage"
                src={media.url}
                alt="Imagen de la invitación"
              />
            )}
            {media.kind === "document" && media.url && (
              <div className="documentCard">
                {media.url === samplePdfUrl() && (
                  <img
                    src="/samples/invitacion-portada.png"
                    alt="Portada de la invitación de María y Andrés"
                  />
                )}
                <div className="filePreview">
                  <FileText />
                  <strong>{media.name || "Invitación.pdf"}</strong>
                  {(/^(https:\/\/|data:application\/pdf;base64,)/i.test(
                    media.url,
                  ) ||
                    media.url === samplePdfUrl()) && (
                    <a
                      href={media.url}
                      target="_blank"
                      rel="noreferrer"
                      download={
                        media.url.startsWith("data:")
                          ? media.name || "Invitación.pdf"
                          : undefined
                      }
                    >
                      Ver PDF
                    </a>
                  )}
                </div>
              </div>
            )}
            {invite(w, g)}
            <p>{details(w)}</p>
            <strong>{question}</strong>
            <span>10:24 ✓✓</span>
            <div className="replyKeys">
              {["Sí", "No"].map((value) => (
                <button
                  key={value}
                  aria-pressed={answer === value}
                  disabled={busy}
                  onClick={() => {
                    setConfirmed(null);
                    setAnswer(value);
                    setCount("");
                    if (value === "No") void reply(0);
                    else if (g.seats === 1) void reply(1);
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          {answer && !legacyPage && <p className="tcAnswer">{answer}{confirmed > 0 && g.seats > 1 ? " · " + confirmed + " de " + g.seats : ""}</p>}
          {answer && (
            <div role="status" className="replyTrial">
              {confirmed === 0 ? "Asistencia declinada."
                : confirmed > 0 ? <>
                  <small>Confirmación · {confirmed} de {g.seats}</small>
                  <p>{stageMessage(w, { ...g, confirmed }, "thanks").body}</p>
                </> : answer === "Sí" && g.seats > 1 ? <form onSubmit={(e) => {
                  e.preventDefault(); void reply(Number(count));
                }}>
                  <label>¿Cuántos lugares confirmas?
                    <input aria-label="Lugares de prueba" required type="number" min="1" max={g.seats}
                      step="1" value={count} placeholder={"1–" + g.seats}
                      onChange={(e) => setCount(e.target.value)} />
                  </label><button disabled={busy || !Number.isInteger(+count) || +count < 1 || +count > g.seats}>
                    Confirmar lugares</button>
                </form> : null}
            </div>
          )}
        </>
      ) : (
        <p>Importa un contacto para probar la invitación.</p>
      )}
    </ChatPreviewFrame>
  );
}

function TemplateArtwork({ w, media, index }) {
  const uploaded = media.kind === "image" && media.url;
  const cover = media.kind === "document" && media.url === samplePdfUrl();
  const thumbnail = "/invitations/design-" + (index + 1) + ".webp";
  const source = uploaded || (cover ? "/samples/invitacion-portada.png" : thumbnail);
  const [failed, setFailed] = useState("");
  const artwork = (uploaded || cover) && failed !== source;
  return <div className={"templateArtwork art" + (index % 3) + (artwork ? " actualArtwork" : "")}>
    <img src={failed === source ? thumbnail : source} loading="lazy"
      alt={artwork ? "Portada de la invitación" : ""}
      onError={() => setFailed(source)} />
    {!artwork && <div className="artCaption"><em>{w.couple}</em><span>{dateLabel(w.date)}</span></div>}
  </div>;
}

function CustomCopy({ stage, value, change }) {
  const ref = React.useRef(null);
  const error = customError(stage, value);
  function insert(field) {
    const box = ref.current, token = "{" + field + "}";
    const start = box.selectionStart, end = box.selectionEnd;
    const next = value.slice(0, start) + token + value.slice(end);
    if (next.length > 800) return;
    change(next);
    requestAnimationFrame(() => { box.focus(); box.setSelectionRange(start + token.length, start + token.length); });
  }
  return <div className="customCopy"><label>Tu mensaje
    <textarea ref={ref} rows={5} maxLength={800} value={value}
      onChange={e => change(e.target.value)} placeholder="Escribe con tus propias palabras…"/>
    </label>
    <div className="tokenChoices">{customFields[stage].map(field => <button type="button"
      key={field} aria-label={"Insertar " + field} onClick={() => insert(field)}>{"{" + field + "}"}</button>)}</div>
    <small>{value.length}/800 · Los campos se completan para cada invitado.</small>
    {value && error && <p role="alert">{error}</p>}
    {stage !== "thanks" && <small>Para enviarlo por WhatsApp, esta versión del texto requiere una plantilla aprobada.</small>}
  </div>;
}

function Editor({ w, stage, index, save, user, close, Dialog }) {
  const isInvite = stage === "invite";
  const custom = index === customIndex;
  const [copy, setCopy] = useState(w.customMessages?.[stage] || "");
  const [media, setMedia] = useState(mediaFor(w, index)),
    [person, setPerson] = useState(w.guests[0]?.id || ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const g = w.guests.find((x) => x.id === person) || {
    id: "example",
    name: "María José",
    seats: 2,
  };
  const draft = {
    ...w,
    ...(isInvite ? { design: index, templateMedia: { ...w.templateMedia, [index]: media } }
      : { messageStyles: { ...w.messageStyles, [stage]: index } }),
    ...(custom && { customMessages: { ...w.customMessages, [stage]: copy.trim() } }),
  };
  async function upload(file) {
    if (!file) return;
    const types =
      media.kind === "image"
        ? ["image/jpeg", "image/png"]
        : ["application/pdf"];
    if (
      !types.includes(file.type) ||
      file.size >
        (user ? Math.min(media.kind === "image" ? 5 : 8, 8) * 1e6 : 1e6)
    ) {
      setError(
        "Elige un archivo compatible de hasta " +
          (user ? (media.kind === "image" ? 5 : 8) : 1) +
          " MB.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      let url;
      if (user) {
        const ext = {
          "image/png": "png",
          "image/jpeg": "jpg",
          "application/pdf": "pdf",
        }[file.type];
        const bucket = db.storage.from("invitations"),
          path = user.id + "/" + w.id + "/" + crypto.randomUUID() + "." + ext;
        const result = await bucket.upload(path, file);
        if (result.error) throw result.error;
        const signed = await bucket.createSignedUrl(path, 365 * 86400);
        if (signed.error) throw signed.error;
        url = signed.data.signedUrl;
      } else
        url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      setMedia({ ...media, url, name: file.name });
    } catch {
      setError("No se pudo cargar el archivo. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  const local =
    !user &&
    /^data:(image\/(png|jpeg)|application\/pdf);base64,/.test(media.url);
  const valid =
    media.kind === "none" ||
    (!user && media.url === samplePdfUrl()) ||
    local ||
    /^https:\/\/[^\s/]+(?:\/|$)/i.test(media.url);
  return (
    <Dialog title={custom ? stages[stage].label + " personalizada" : templates[index][0]} close={close}>
      <div className="templateEditor">
        <div>
          {custom && <CustomCopy stage={stage} value={copy} change={setCopy}/>}
          {isInvite && <><label>
            Contenido de la invitación
            <select
              disabled={busy}
              value={media.kind}
              onChange={(e) => {
                setMedia({ kind: e.target.value, url: "", name: "" });
                setError("");
              }}
            >
              {Object.entries(modeNames).map(([v, k]) => (
                <option value={v} key={v}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {media.kind === "document" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMedia({
                  kind: "document",
                  url: samplePdfUrl(),
                  name: "Invitación · María y Andrés.pdf",
                });
                setError("");
              }}
            >
              Usar PDF de prueba · 3 páginas
            </button>
          )}
          {media.kind !== "none" && (
            <>
              <label>
                Subir {media.kind === "image" ? "imagen" : "documento PDF"}
                <input
                  disabled={busy}
                  type="file"
                  accept={
                    media.kind === "image"
                      ? "image/png,image/jpeg"
                      : "application/pdf"
                  }
                  onChange={(e) => upload(e.target.files?.[0])}
                />
              </label>
              <label>
                O usar un enlace HTTPS
                <input
                  type="url"
                  disabled={busy}
                  placeholder="https://…"
                  value={local ? "" : media.url}
                  onChange={(e) =>
                    setMedia({ ...media, url: e.target.value, name: "" })
                  }
                />
              </label>
              {media.name && <small>Archivo: {media.name}</small>}
            </>
          )}
          </>}
          <label>
            Destinatario de prueba
            <select
              aria-label="Destinatario de prueba"
              value={person}
              onChange={(e) => setPerson(e.target.value)}
            >
              {!w.guests.length && (
                <option value="">María José · Ejemplo</option>
              )}
              {w.guests.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {isInvite && <small>Prueba los botones sin cambiar la lista de invitados.</small>}
        </div>
        {isInvite ? <InvitationPreview key={person + index} w={draft} g={g} media={media} /> :
          <ChatPreviewFrame>
            <div className="bubble">{copy.trim() ? stageMessage(draft, { ...g, confirmed: g.confirmed || g.seats }, stage).body : "Tu mensaje aparecerá aquí."}</div>
          </ChatPreviewFrame>}
      </div>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={busy || (isInvite && !valid) || (custom && !!customError(stage, copy))}
        onClick={async () => {
          setBusy(true);
          try {
            if (await save(draft)) close();
            else
              setError(
                "No se pudo guardar. Prueba con un archivo más pequeño o un enlace.",
              );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Procesando…" : "Usar esta plantilla"}
      </button>
    </Dialog>
  );
}

export default function Gallery({ w, save, user, Dialog }) {
  const [stage, setStage] = useState("invite"),
    [query, Q] = useState(""),
    [group, F] = useState("Todas"),
    [open, O] = useState(null);
  const normalized = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const matches = templates
    .map(([name, text], index) => ({ name, text, index }))
    .filter(
      (t) =>
        (group === "Todas" || styles[t.index] === group) &&
        normalized(t.name + " " + (t.index === customIndex ? w.customMessages?.invite || "" : t.text)).includes(normalized(query.trim())),
    );
  const example = w.guests[0] || { name: "María José", seats: 2 };
  const stageOptions = (stages[stage].options || []).map(([title], index) => ({
    title, index, body: index === customIndex && !w.customMessages?.[stage] ? "Escribe tu propio mensaje para esta etapa." : stageMessage(w, { ...example, confirmed: example.confirmed || example.seats }, stage, index).body,
  })).filter(({ title, body }) => normalized(title + " " + body).includes(normalized(query.trim())));
  return (
    <section className="catalog">
      <div className="sectionTop">
        <div>
          <h2>Plantillas de mensajes</h2>
          <p>Elige un mensaje y pruébalo con los datos de tus invitados.</p>
        </div>
        <label className="catalogSearch">
          <Search size={17} />
          <input
            aria-label="Buscar plantillas"
            placeholder="Buscar plantillas"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
      </div>
      <div className="stageNav" aria-label="Etapas del mensaje">
        {Object.entries(stages).map(([key, item]) => <button key={key}
          aria-pressed={stage === key} onClick={() => { setStage(key); Q(""); O(null); }}>
          {item.label}</button>)}
      </div>
      <p>{stages[stage].audience}</p>
      {stage !== "invite" ? <div className="catalogGrid">
        {stageOptions.map(({ title, index, body }) => {
          const active = selection(w, stage) === index;
          return <article key={title}><div className="templateInfo"><div className="sectionTop">
            <h3>{title}</h3>{active && <small><Check size={14}/> En uso</small>}</div>
            <blockquote>{body}</blockquote>
            {index === customIndex ? <button onClick={() => O(index)}>{w.customMessages?.[stage] ? "Editar mensaje" : "Personalizar"}</button>
              : <button disabled={active} onClick={() => save({ ...w, messageStyles: { ...w.messageStyles, [stage]: index } })}>
              {active ? "Plantilla seleccionada" : "Usar " + title}</button>}
          </div></article>;
        })}
        {!stageOptions.length && <p>No hay plantillas con esa búsqueda.</p>}
      </div> : <>
      <div className="catalogFilters">
        {["Todas", "Clásicas", "Cercanas", "Modernas", "Festivas", "Personalizadas"].map((c) => (
          <button key={c} aria-pressed={group === c} onClick={() => F(c)}>
            {c}{" "}
            <small>
              {c === "Todas"
                ? templates.length
                : styles.filter((v) => v === c).length}
            </small>
          </button>
        ))}
      </div>
      <div className="catalogGrid">
        {matches.map(({ name, index }) => {
          const m = mediaFor(w, index);
          return (
            <article key={index}>
              <TemplateArtwork w={w} media={m} index={index}/>
              <div className="templateInfo">
                <div className="sectionTop">
                  <h3>{name}</h3>
                  {w.design === index && (
                    <small>
                      <Check size={14} /> En uso
                    </small>
                  )}
                </div>
                <p>
                  {index === customIndex && !w.customMessages?.invite ? "Escribe tu invitación y pruébala con los datos de tus invitados." : invite(
                    { ...w, design: index },
                    w.guests[0] || { name: "María José", seats: 2 },
                  )}
                </p>
                <div className="sectionTop">
                  <small>{modeNames[m.kind]}</small>
                  <button
                    onClick={() => O(index)}
                    aria-label={"Vista previa: " + name}
                  >
                    {index === customIndex ? "Personalizar" : "Vista previa"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!matches.length && <p>No hay plantillas con esa búsqueda.</p>}
      </>}
      {open !== null && (
        <Editor
          w={w}
          user={user}
          stage={stage}
          save={save}
          index={open}
          close={() => O(null)}
          Dialog={Dialog}
        />
      )}
    </section>
  );
}
