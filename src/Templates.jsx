import {guestChoices, surveyReplies, surveyReplyFor} from "./guest-choices.js";
import GuestChoiceDemo from "./GuestChoiceDemo.jsx";
import {thanksClosings,endings,endingFor,defaultEnding,withEnding} from "./message-ending.js";
import {LogisticsField} from "./EventLogistics.jsx";
import {detailFields,detailValues,detailNotes,detailError,detailStarters,mapButtonCopy,mapLink,validMap} from "./event-details.js";
import EventDetailContent from "./EventDetailContent.jsx";
import Choice from "./Choice.jsx";
import "./template-choices.css";
import MessageEditor from "./MessageEditor.jsx";
import InvitationUpload from "./InvitationUpload.jsx";
import AttachmentPreview from "./AttachmentPreview.jsx";
import ChatPreviewFrame, { ReplyComposer } from "./ChatPreviewFrame.jsx";
import {previewDay} from "./preview-calendar.js";
import React, { useState } from "react";
import {
  Check,
  Flower2,
  Search,
  Star,
  Image as Picture,
  MessageCircle,
} from "lucide-react";
import { templates, customError, invitationEnding, invite, mediaFor, templateOverride, eventCopy, dateLabel } from "./model.js";
import { stages, selection, stageMessage, previewBody, catalogEvent, favorites, selectTemplate } from "./journey.js";
import { db } from "./store.js";

const galleryStages = ["invite","thanks","followup","followup2","reminder","eventDetails"];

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
  "Cercanas",
];
const samplePdf = "/samples/invitacion-maria-andres.pdf";
const samplePdfUrl = () => new URL(samplePdf, window.location.origin).href;
const modeNames = {
  none: "Solo texto",
  image: "Imagen",
  document: "Documento PDF",
};

function InvitationContent({ w, g, media = mediaFor(w) }) {
  const ending = invitationEnding(w, g);
  return <>
    <AttachmentPreview media={media} />
    <p>{invite(w, g)}</p>
    {ending && <strong>{ending}</strong>}
  </>;
}

export function InvitationPreview({ w, g, media = mediaFor(w), onReply }) {
  const [answer, setAnswer] = useState(""),
    [confirmed, setConfirmed] = useState(null),
    [busy, setBusy] = useState(false);
  async function reply(n) {
    setBusy(true);
    try {
      if (!onReply || await onReply(n)) setConfirmed(n);
    } finally { setBusy(false); }
  }
  return (
    <ChatPreviewFrame day={previewDay(w)} composer={answer==="Sí" && g?.seats>1 && confirmed===null ? <ReplyComposer numeric max={g.seats} disabled={busy} label={"Lugares (1–"+g.seats+")"} onSend={v=>reply(Number(v))}/> : null} scrollKey={answer && answer + (confirmed ?? "")}>
      {g ? (
        <>
          <div className="bubble">
            <InvitationContent w={w} g={g} media={media} />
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
                    if (value === "No") void reply(0);
                    else if (g.seats === 1) void reply(1);
                  }}
                >
                  {value==="Sí"?"Sí, confirmo":"No podré ir"}
                </button>
              ))}
            </div>
          </div>
          {answer && <p className="tcAnswer">{answer}{confirmed > 0 && g.seats > 1 ? " · " + confirmed + " de " + g.seats : ""}</p>}
          {confirmed > 0 ? <GuestChoiceDemo key={g.id+":"+confirmed} w={w} index={selection(w,"thanks")} count={confirmed}
            body={stageMessage(w,{...g,confirmed},"thanks").body}/> : answer && (
            <div role="status" className="replyTrial">{confirmed === 0 ? "Asistencia declinada." : answer === "Sí" && g.seats > 1 ? <p>¿Cuántos lugares confirmas? Responde del 1 al {g.seats}.</p> : null}</div>
          )}
        </>
      ) : (
        <p>Importa un contacto para probar la invitación.</p>
      )}
    </ChatPreviewFrame>
  );
}

function TemplateArtwork({ w, media, index }) {
  if (media.url && media.kind !== "none") return <div className={"templateArtwork actualArtwork" + (media.kind === "image" ? " photoArtwork" : "")}>
    <AttachmentPreview media={media} artworkOnly />
  </div>;
  return <div className={"templateArtwork art" + (index % 3)}>
    <img src={"/invitations/design-" + (index + 1) + ".webp"} loading="lazy" alt="" />
    <div className="artCaption"><em>{w.couple}</em><span>{dateLabel(w.date)}</span></div>
  </div>;
}

function Editor({ w, stage, index, save, user, close, Dialog }) {
  const isInvite = stage === "invite";
  const isDetails = stage === "eventDetails";
  const hasMap=isDetails || stage==="reminder";
  const [reminderMap,setReminderMap]=useState(()=>mapLink(w,"reminder",index));
  const savedDetails = w.eventDetailContent?.[index];
  const [address, setAddress] = useState(savedDetails?.address ?? "");
  const [fields,setFields]=useState(savedDetails?.fields || {});
  const [transport,setTransport]=useState(()=>detailNotes(w,index)[0] || "");
  const [tips,setTips]=useState(()=>detailNotes(w,index)[1] || "");
  const standard = isDetails ? detailStarters[index] : eventCopy(w, isInvite ? templates[index][1] : stages[stage].options[index][1]);
  const [copy, setCopy] = useState(() => {const initial=templateOverride(w,stage,index) ?? standard;return hasMap ? mapButtonCopy(initial,mapLink(w,stage,index)) : initial;});
  const choices=endings[stage];
  const [ending,setEnding]=useState(()=>endingFor(w,stage,index));
  const [custom,setCustom]=useState(()=>Boolean(ending && !choices.includes(ending)));
  const [surveyReply,setSurveyReply]=useState(()=>surveyReplyFor(w,index));
  const closingText={...w.templateEndings?.[stage]};
  if(ending===defaultEnding(stage))delete closingText[index]; else closingText[index]=ending;
  const complete=withEnding(copy,ending);
  const info={...savedDetails,address,fields,transport:transport===(w.arrivalTransport || "") ? undefined : transport,tips:tips===(w.arrivalTips || "") ? undefined : tips};
  const fieldValues=detailValues({...w,eventDetailContent:{...w.eventDetailContent,[index]:info}},index);
  const attachedMap=isDetails ? fieldValues.mapa || "" : reminderMap;
  const copyError = (hasMap && attachedMap.trim() && !validMap(attachedMap.trim()) && "Escribe un enlace válido al mapa.") || customError(stage,copy) || (ending!==defaultEnding(stage) && customError(stage,complete)) || (isDetails && detailError(complete,fieldValues));
  const stageText = { ...w.templateText?.[stage] };
  if (isDetails || copy !== standard || templateOverride({...w, templateText: undefined}, stage, index)) stageText[index] = copy;
  else delete stageText[index];
  const [initialMedia] = useState(() => isDetails ? savedDetails?.media ?? {kind:"none",url:""} : mediaFor(w, index));
  const [media, setMedia] = useState(initialMedia),
    [person, setPerson] = useState(w.guests[0]?.id || ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const g = w.guests.find((x) => x.id === person) || {
    id: "example",
    name: "María José",
    seats: 2,
  };
  const previewCount = g.confirmed || g.seats;
  const draft = {
    ...(isInvite ? w : selectTemplate(w, stage, index)),
    ...(isInvite ? { design: index, templateMedia: media === initialMedia ? w.templateMedia : { ...w.templateMedia, [index]: media } }
      : { messageStyles: { ...w.messageStyles, [stage]: index } }),
    ...(isDetails && {eventDetailContent: {...w.eventDetailContent, [index]: {...info, media}}}),
    ...(stage==="reminder" && {reminderMaps:{...w.reminderMaps,[index]:reminderMap}}),
    ...(stage==="thanks" && {surveyReplies:{...w.surveyReplies,[index]:surveyReply}}),
    templateEndings:{...w.templateEndings,[stage]:closingText},
    templateText: {...w.templateText, [stage]:stageText},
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
    <Dialog title={(isInvite ? templates : stages[stage].options)[index][0]} close={close}>
      <div className="templateEditor">
        <div>
          <MessageEditor stage={stage} value={copy} change={setCopy} error={copyError} original={standard} onReset={()=>{setCustom(false);setEnding(defaultEnding(stage));setSurveyReply(surveyReplies[0][1]);}}/>
          <label>Mensaje de cierre
            <Choice value={custom?"custom":ending} onChange={e=>{
              const v=e.target.value;setCustom(v==="custom");setEnding(v==="custom"?"":v);
            }}>
              <option value="">Sin mensaje de cierre</option>
              {choices.map(text=><option key={text} value={text}>{stage==="thanks" ? thanksClosings.get(text) : text}</option>)}
              <option value="custom">Escribir mi propio cierre</option>
            </Choice>
          </label>
          {custom && <label>Tu mensaje de cierre<textarea value={ending} maxLength={800} onChange={e=>setEnding(e.target.value)}/></label>}
          {!custom && ending && <div className="tcClosingPreview" role="status">
            <small>Vista previa del cierre</small>
            <p>{ending}</p>
          </div>}
          {stage==="thanks" && guestChoices(draft,index,1,1) && <>
            <label>Respuesta automática al completar el menú
              <Choice value={surveyReply} onChange={e=>setSurveyReply(e.target.value)}>
                {surveyReplies.map(([title,text])=><option key={title} value={text}>{title}</option>)}
                <option value="">Sin respuesta automática</option>
              </Choice>
            </label>
            {surveyReply && <div className="tcClosingPreview" role="status"><small>Después de la última respuesta</small><p>{surveyReply}</p></div>}
          </>}
          {hasMap && <LogisticsField field="mapa" value={attachedMap} onChange={value=>isDetails?setFields({...fields,mapa:value}):setReminderMap(value)}/>}
          {isDetails && Object.keys(detailFields).filter(key=>key!=="mapa" && complete.includes("{"+key+"}")).map(key=>
            <LogisticsField key={key} field={key} value={fieldValues[key]} onChange={value=>setFields({...fields,[key]:value})}/>)} 
          {isDetails && <details><summary>Indicaciones adicionales</summary>
            <label>Transporte<input value={transport} onChange={e=>setTransport(e.target.value)}/></label>
            <label>Recomendaciones<textarea value={tips} onChange={e=>setTips(e.target.value)}/></label></details>}
          {isDetails && <label>Dirección (opcional)<input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Calle, número, ciudad"/></label>}
          {(isDetails || (isInvite && !w.sharedInvitation)) && <><fieldset className="tcChoiceGroup"><legend>{isDetails ? "Archivo adjunto" : "Contenido de la invitación"}</legend>
            <div>{Object.entries(modeNames).map(([kind,label])=><button key={kind} type="button" disabled={busy}
              aria-pressed={media.kind===kind} onClick={()=>{if(media.kind!==kind){setMedia({kind,url:"",name:""});setError("");}}}>{label}</button>)}</div>
          </fieldset>
          {!isDetails && media.kind === "document" && (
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
          <label>Destinatario de prueba
            <Choice aria-label="Destinatario de prueba" value={g.id} onChange={e=>setPerson(e.target.value)} disabled={!w.guests.length}>
              {w.guests.length ? w.guests.map(guest=><option key={guest.id} value={guest.id}>{guest.name}</option>) :
                <option value={g.id}>María José · Ejemplo</option>}
            </Choice>
          </label>
          {isInvite && <small>Prueba los botones sin cambiar la lista de invitados.</small>}
        </div>
        {isInvite ? <InvitationPreview key={person + index} w={draft} g={g} media={media} /> :
          <ChatPreviewFrame day={previewDay(w,stage === "thanks" ? "invite" : stage)}>
            {stage === "thanks" && <>
              <div className="bubble"><InvitationContent w={w} g={g} /></div>
              <p className="tcAnswer">{previewCount > 1 ? "Sí, confirmo " + previewCount + " lugares." : "Sí, confirmo mi lugar."}</p>
            </>}
            {stage!=="thanks" && <div className="bubble"><EventDetailContent event={draft} stage={stage} index={index}>{copy.trim() ? stageMessage(draft, { ...g, confirmed: previewCount }, stage, index).body : "Tu mensaje aparecerá aquí."}</EventDetailContent></div>}
            {stage==="thanks" && <GuestChoiceDemo key={JSON.stringify([g.id,ending,index,previewCount])} w={draft} index={index} count={previewCount} body={copy.trim() ? stageMessage(draft,{...g,confirmed:previewCount},stage,index).body : "Tu mensaje aparecerá aquí."}/>}
          </ChatPreviewFrame>}
      </div>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary templateApply"
        disabled={busy || Boolean(copyError) || (custom && !ending.trim()) || ((isInvite || isDetails) && !valid)}
        onClick={async () => {
          setBusy(true);
          try {
            if (await save(isInvite ? {...draft,design:w.design} : {...w,...(stage==="thanks" && {surveyReplies:draft.surveyReplies}),templateEndings:draft.templateEndings,templateText:draft.templateText,...(stage==="reminder" && {reminderMaps:draft.reminderMaps}),...(isDetails && {eventDetailContent: draft.eventDetailContent})})) close();
            else
              setError(
                "No se pudo guardar. Prueba con un archivo más pequeño o un enlace.",
              );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Procesando…" : "Guardar cambios"}
      </button>
    </Dialog>
  );
}

export default function Gallery({ w, save, user, Dialog }) {
  const [stage, setStage] = useState("invite"),
    [query, Q] = useState(""),
    [group, F] = useState("Todas"),
    [open, O] = useState(null), [uploadOpen, setUploadOpen] = useState(false);
  const normalized = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const category = stage === "followup2" ? "followup" : stage === "eventDetails" ? "reminder" : stage;
  const stageStyles = {
    invite: styles,
    followup: ["Cercanas","Clásicas","Modernas","Festivas","Cercanas","Festivas","Clásicas","Modernas","Modernas","Modernas","Cercanas","Cercanas"],
    reminder: ["Clásicas","Cercanas","Modernas","Clásicas","Festivas","Modernas","Cercanas","Festivas","Cercanas","Modernas","Modernas","Cercanas"],
    thanks: ["Cercanas","Cercanas","Modernas","Festivas","Cercanas","Festivas","Clásicas","Cercanas","Clásicas","Festivas","Modernas","Cercanas"]
  }[category];
  const matches = templates
    .map(([name, text], index) => ({ name, text, index }))
    .filter(
      (t) =>
        (group === "Todas" || styles[t.index] === group) &&
        normalized(t.name + " " + (templateOverride(w, "invite", t.index) ?? t.text)).includes(normalized(query.trim())),
    );
  const example = w.guests[0] || { name: "María José", seats: 2 };
  const stageOptions = (stages[stage].options || []).map(([title], index) => ({
    title, index, body: previewBody(w, { ...example, confirmed: example.confirmed || example.seats }, stage, index),
  })).filter(({ title, body, index }) => (group === "Todas" || stageStyles[index] === group) && normalized(title + " " + body).includes(normalized(query.trim())));
  const starred = favorites(w, stage);
  const activeIndex = selection(w, stage);
  function cardActions(index, name) {
    const active = index === activeIndex;
    function useTemplate() {
      const selected=catalogEvent(w,stage,index);
      if(stage==="eventDetails" && detailError(mapButtonCopy(templateOverride(selected,stage,index) || ""),detailValues(w,index))){O(index);return;}
      save(selectTemplate(selected, stage, index));
    }
    return <div className="sectionTop templateActions">
      <button type="button" className="templateSelect" disabled={active} onClick={useTemplate}
        aria-label={(active ? "Seleccionada: " : "Usar ") + name}>{active ? "Seleccionada" : "Usar"}</button>
      <button type="button" onClick={() => O(index)} aria-label={"Editar " + name}>Editar</button>
    </div>;
  }
  function star(index, name) {
    const current = starred.includes(index);
    const locked = index === activeIndex || (!current && starred.length >= 3);
    return <button type="button" className="favoriteStar" disabled={locked} aria-pressed={current}
      aria-label={(current ? "Favorita: " : "Marcar como favorita: ") + name}
      title={index === activeIndex ? "La plantilla seleccionada siempre es favorita" : locked ? "Quita otra favorita para agregar esta" : current ? "Quitar de favoritas" : "Agregar a favoritas"}
      onClick={() => save({...w, templateFavorites:{...w.templateFavorites,[stage]:current ? starred.filter(i=>i!==index) : [...starred,index]}})}>
      <Star size={22} fill={current ? "currentColor" : "none"}/>
    </button>;
  }
  return (
    <section className="catalog">
      <div className="sectionTop">
        <div>
          <h2>Plantillas de mensajes</h2>
          <p>Elige un mensaje y pruébalo con los datos de tus invitados.</p>
        </div>
        <div className="catalogTools">
          {stage === "invite" && <button type="button" onClick={()=>setUploadOpen(true)}>{mediaFor(w).kind === "image" ? "Ajustar foto o cambiar archivo" : "Subir foto o PDF"}</button>}
          <label className="catalogSearch">
          <Search size={17} />
          <input
            aria-label="Buscar plantillas"
            placeholder="Buscar plantillas"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </label></div>
      </div>
      <div className="stageNav" aria-label="Etapas del mensaje">
        {galleryStages.filter(key=>key!=="eventDetails" || !user || w.entitlements?.eventDetails===true).map(key => <button key={key}
          aria-pressed={stage === key} onClick={() => { setStage(key); F("Todas"); Q(""); O(null); }}>
          {stages[key].label}</button>)}
      </div>
      <p>{stages[stage].audience} {stage==="eventDetails" && "Actívalo en Flujo de mensajes."}</p>
      <small>Favoritas para el flujo: {starred.length} de 3. La seleccionada cuenta como favorita.</small>
      <div className="catalogFilters">
        {["Todas", "Clásicas", "Cercanas", "Modernas", "Festivas"].map((c) => (
          <button key={c} aria-pressed={group === c} onClick={() => F(c)}>
            {c}{" "}
            <small>
              {c === "Todas"
                ? templates.length
                : stageStyles.filter((v) => v === c).length}
            </small>
          </button>
        ))}
      </div>
      {stage !== "invite" ? <div className="catalogGrid">
        {stageOptions.map(({ title, index, body }) => {
          const active = selection(w, stage) === index;
          return <article key={title}><div className="templateInfo"><div className="templateHeading">
            <h3>{title}</h3>{star(index,title)}{active && <small><Check size={14}/> <span>En uso</span></small>}</div>
            <blockquote><EventDetailContent event={w} stage={stage} index={index}>{body}</EventDetailContent></blockquote>
            {cardActions(index, title)}
          </div></article>;
        })}
        {!stageOptions.length && <p>No hay plantillas con esa búsqueda.</p>}
      </div> : <>
      <div className="catalogGrid">
        {matches.map(({ name, index }) => {
          const m = mediaFor(w, index);
          return (
            <article key={index}>
              <div className="templateCover">
                <TemplateArtwork w={w} media={m} index={index}/>
                {star(index,name)}
              </div>
              <div className="templateInfo">
                <div className="templateHeading">
                  <h3>{name}</h3>
                  {w.design === index && (
                    <small>
                      <Check size={14} /> <span>En uso</span>
                    </small>
                  )}
                </div>
                <p>
                  {invite(
                    { ...w, design: index },
                    w.guests[0] || { name: "María José", seats: 2 },
                  )} {invitationEnding({...w,design:index},example)}
                </p>
                {cardActions(index, name)}
              </div>
            </article>
          );
        })}
      </div>
      {!matches.length && <p>No hay plantillas con esa búsqueda.</p>}
      </>}
      {uploadOpen && <InvitationUpload w={w} user={user} save={save} Dialog={Dialog} close={()=>setUploadOpen(false)}/>}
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
