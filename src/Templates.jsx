import React, { useState } from "react";
import {
  Check,
  FileText,
  Flower2,
  Search,
  Image as Picture,
  MessageCircle,
} from "lucide-react";
import { templates, question, details, invite, mediaFor } from "./model.js";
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
    <div className="chat">
      <div className="chathead">
        <Flower2 /> Te Confirmo <small>Vista previa</small>
      </div>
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
    </div>
  );
}

function Editor({ w, index, save, user, close, Dialog }) {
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
    design: index,
    templateMedia: { ...w.templateMedia, [index]: media },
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
    <Dialog title={templates[index][0]} close={close}>
      <div className="templateEditor">
        <div>
          <label>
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
          <small>Prueba los botones sin cambiar la lista de invitados.</small>
        </div>
        <InvitationPreview key={person + index} w={draft} g={g} media={media} />
      </div>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={busy || !valid}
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
        normalized(t.name + " " + t.text).includes(normalized(query.trim())),
    );
  const example = w.guests[0] || { name: "María José", seats: 2 };
  const stageOptions = (stages[stage].options || []).map(([title], index) => ({
    title, index, body: stageMessage(w, { ...example, confirmed: example.confirmed || example.seats }, stage, index).body,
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
            <button disabled={active} onClick={() => save({ ...w, messageStyles: { ...w.messageStyles, [stage]: index } })}>
              {active ? "Plantilla seleccionada" : "Usar " + title}</button>
          </div></article>;
        })}
        {!stageOptions.length && <p>No hay plantillas con esa búsqueda.</p>}
      </div> : <>
      <div className="catalogFilters">
        {["Todas", "Clásicas", "Cercanas", "Modernas", "Festivas"].map((c) => (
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
              <div className={"stationery tone" + (index % 5)}>
                {m.kind === "image" && m.url ? (
                  <img src={m.url} alt="Imagen seleccionada" />
                ) : (
                  <>
                    <Flower2 size={23} />
                    <em>{w.couple}</em>
                  </>
                )}
              </div>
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
                  {invite(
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
                    Vista previa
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
          save={save}
          index={open}
          close={() => O(null)}
          Dialog={Dialog}
        />
      )}
    </section>
  );
}
