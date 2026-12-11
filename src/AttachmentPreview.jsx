import React, { useEffect, useState } from "react";
import { FileText } from "lucide-react";

// Share one rasterization between the gallery, editor, and message preview.
const covers = new Map();
async function renderCover(url) {
  const [pdf, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdf.getDocument({ url, isEvalSupported: false });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 900 / Math.max(original.width, original.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    await task.destroy();
  }
}
function coverFor(url) {
  if (!covers.has(url)) {
    if (covers.size >= 8) covers.delete(covers.keys().next().value);
    const result = renderCover(url);
    covers.set(url, result);
    result.catch(() => { if (covers.get(url) === result) covers.delete(url); });
  }
  return covers.get(url);
}
function PdfCover({ url }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    coverFor(url).then(src => { if (active) setResult(src); },
      () => { if (active) setResult(false); });
    return () => { active = false; };
  }, [url]);
  return result ? <img src={result} alt="Primera página del PDF" /> :
    <small role="status">{result === false ? "Portada no disponible" : "Cargando portada…"}</small>;
}
export default function AttachmentPreview({ media, artworkOnly = false }) {
  const { kind, url, name } = media;
  if (!url || kind === "none") return null;
  if (kind === "image") return <img className="inviteImage" src={url} alt="Imagen de la invitación" />;
  if (!/^(https:\/\/|data:application\/pdf;base64,)/i.test(url) && url !== new URL("/samples/invitacion-maria-andres.pdf", location.origin).href) return null;
  const cover = <PdfCover key={url} url={url} />;
  if (artworkOnly) return cover;
  return <div className="documentCard">{cover}<div className="filePreview">
    <FileText aria-hidden="true"/><strong>{name || "Invitación.pdf"}</strong>
    <a href={url} target="_blank" rel="noreferrer" download={url.startsWith("data:") ? name || "Invitación.pdf" : undefined}>Ver PDF</a>
  </div></div>;
}
