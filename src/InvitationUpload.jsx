import React, { useEffect, useRef, useState } from "react";
import { dateLabel, mediaFor } from "./model.js";
import { db } from "./store.js";
import { drawInvitation, initialCrop } from "./invitation-art.js";

function readFile(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
function jpeg(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob =>
    blob ? resolve(blob) : reject(Error("No se pudo crear la imagen.")), "image/jpeg", .86));
}
async function fileUrl(blob, user, id, extension) {
  if (!user) return readFile(blob);
  const bucket = db.storage.from("invitations");
  const path = user.id + "/" + id + "/" + crypto.randomUUID() + "." + extension;
  const upload = await bucket.upload(path, blob, { contentType: blob.type });
  if (upload.error) throw upload.error;
  const result = await bucket.createSignedUrl(path, 365 * 86400);
  if (result.error) throw result.error;
  return result.data.signedUrl;
}

export default function InvitationUpload({ w, user, save, Dialog, close }) {
  const previous = w.sharedInvitation;
  const [source, setSource] = useState(() => {
    if (previous?.source) return previous.source;
    const current = mediaFor(w);
    return current.kind === "image" && !current.composed ? current.url : "";
  });
  const [image, setImage] = useState(null), [pdf, setPdf] = useState(null);
  const [crop, setCrop] = useState(previous?.crop || initialCrop);
  const [variant, setVariant] = useState(previous?.variant ?? 0);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const preview = useRef(null), generation = useRef(0), saveLock = useRef(false), drag = useRef(null);
  const date = dateLabel(w.date);
  useEffect(() => {
    if (!source) return;
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      await Promise.allSettled([document.fonts.load('italic 72px "Instrument Serif"'), document.fonts.load('32px "DM Sans"')]);
      if (active) setImage(img);
    };
    img.onerror = () => { if (active) setError("No se pudo abrir la foto. Elige otra imagen."); };
    img.src = source;
    return () => { active = false; };
  }, [source]);
  useEffect(() => {
    if (preview.current && image) drawInvitation(preview.current, image, crop, variant, w.couple, date);
  }, [image, crop, variant, w.couple, date]);

  function startDrag(e) {
    if (!image || busy) return;
    const frame = e.currentTarget.getBoundingClientRect();
    const scale = Math.max(frame.width / image.naturalWidth, frame.height / image.naturalHeight) * crop.zoom;
    drag.current = { crop, x:e.clientX, y:e.clientY, dx:image.naturalWidth * scale - frame.width,
      dy:image.naturalHeight * scale - frame.height };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e) {
    const d = drag.current;
    if (!d || busy) return;
    const clamp = n => Math.max(0, Math.min(1,n));
    setCrop({...d.crop, x:d.dx > 1 ? clamp(d.crop.x - (e.clientX-d.x)/d.dx) : d.crop.x,
      y:d.dy > 1 ? clamp(d.crop.y - (e.clientY-d.y)/d.dy) : d.crop.y});
  }
  async function choose(file) {
    if (!file) return;
    const version = ++generation.current;
    setError("");
    if (!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type) ||
      file.size > (user ? (file.type === "application/pdf" ? 8 : 5) : 1) * 1e6) {
      setError("Elige un JPG, PNG, WebP o PDF dentro del límite indicado."); return;
    }
    setImage(null); setSource(""); setPdf(null); setCrop(initialCrop);
    if (file.type === "application/pdf") { setPdf(file); return; }
    try {
      const url = await readFile(file);
      if (version === generation.current) setSource(url);
    } catch { if (version === generation.current) setError("No se pudo leer el archivo."); }
  }
  async function apply() {
    if (saveLock.current || (!pdf && !image)) return;
    saveLock.current = true; setBusy(true); setError("");
    try {
      let sharedInvitation;
      if (pdf) {
        sharedInvitation = { kind:"document", name:pdf.name, url:await fileUrl(pdf,user,w.id,"pdf") };
      } else {
        const canvas = document.createElement("canvas");
        drawInvitation(canvas,image,crop,variant,w.couple,date);
        const url = await fileUrl(await jpeg(canvas),user,w.id,"jpg");
        let original = source;
        if (source !== previous?.source) {
          const ratio = Math.min(1, 2160 / Math.max(image.naturalWidth, image.naturalHeight));
          canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          original = await fileUrl(await jpeg(canvas),user,w.id,"jpg");
        }
        sharedInvitation = { kind:"image", name:"Invitación.jpg", source:original, crop, variant, url };
      }
      if (await save({...w, sharedInvitation, templateMedia:{}})) close();
      else setError("No se guardó el archivo. Prueba con una foto más pequeña.");
    } catch { setError("No se pudo guardar el archivo. Intenta de nuevo."); }
    finally { saveLock.current = false; setBusy(false); }
  }
  return <Dialog title="Imagen o PDF de la invitación" close={()=>{if (!saveLock.current) close();}}>
    <fieldset className="sharedInvite" disabled={busy}>
      <label>Subir foto o PDF<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>choose(e.target.files?.[0])}/></label>
      <small>{user ? "Fotos hasta 5 MB y PDF hasta 8 MB." : "Archivos de hasta 1 MB en esta demo."}</small>
      {pdf ? <p>{pdf.name}</p> : image ? <>
        <canvas ref={preview} onPointerDown={startDrag} onPointerMove={moveDrag}
          onLostPointerCapture={()=>{drag.current=null;}} aria-label="Vista previa del recorte con nombre del evento y fecha" />
        <div className="tcChoiceGroup"><small>Estilo para todas las invitaciones</small><div>{["Clásico","Recuadro","A la derecha"].map((v,i)=><button type="button" key={v} aria-pressed={variant===i} onClick={()=>setVariant(i)}>{v}</button>)}</div></div>
        <label>Zoom
          <input type="range" min="1" max="3" step=".01" value={crop.zoom}
            onChange={e=>setCrop({...crop,zoom:Number(e.target.value)})}/>
        </label>
      </> : source ? <small>Cargando foto…</small> : null}
      {error && <p role="alert">{error}</p>}
      <small>Se aplicará a todas las plantillas de invitación y reemplazará sus archivos anteriores.</small>
      <button className="primary" disabled={busy || (!image && !pdf)} onClick={apply}>{busy ? "Guardando…" : "Aplicar a las invitaciones"}</button>
    </fieldset>
  </Dialog>;
}
