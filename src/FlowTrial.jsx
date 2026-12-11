import React, { useState } from "react";
import ChatPreviewFrame from "./ChatPreviewFrame.jsx";
import AttachmentPreview from "./AttachmentPreview.jsx";
import { invite, details, mediaFor, question } from "./model.js";
import { stageMessage, stages } from "./journey.js";
import { scenario, slotStage, slotIndex } from "./flow.js";

export default function FlowTrial({ w, guest, demo }) {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
  const [seats, setSeats] = useState("");
  const [confirmed, setConfirmed] = useState(0);
  const [advanced, setAdvanced] = useState(0);
  const waiting = scenario(w, "silent", guest.seats, demo).sent;
  const prefix = waiting.filter(id => id === "invite" || Number(id.slice(8)) <= round);
  const nextFollowup = waiting[prefix.length];
  const route = scenario(w, String(round), guest.seats, demo);
  const tail = route.sent.slice(prefix.length);
  const askCount = tail.includes("count");
  const scheduled = tail.filter(id => id === "reminder" || id === "eventDetails");
  const nextScheduled = scheduled[advanced];
  function message(id) {
    const stage = slotStage(id);
    return <div className="bubble" key={id}>{id === "invite" ? <>
      <AttachmentPreview media={mediaFor(w)}/>{invite(w,guest)}<p>{details(w)}</p><strong>{question}</strong>
    </> : stageMessage(w,{...guest,confirmed},stage,slotIndex(w,id)).body}</div>;
  }
  function reset() { setRound(0); setAnswer(""); setSeats(""); setConfirmed(0); setAdvanced(0); }
  return <>
    <ChatPreviewFrame scrollKey={(round || answer) && [round,answer,confirmed,advanced].join("-")}>
      {prefix.map(message)}
      {!answer && <div className="replyKeys">
        <button onClick={()=>{setAnswer("Sí"); if(guest.seats===1)setConfirmed(1);}}>Sí, confirmo</button>
        <button onClick={()=>setAnswer("No")}>No podré ir</button>
      </div>}
      {answer && <p className="tcAnswer">{answer==="Sí"?"Sí, confirmo":"No podré ir"}</p>}
      {answer==="Sí" && askCount && <div className="bubble">¿Cuántos lugares confirmas? Responde del 1 al {guest.seats}.</div>}
      {answer==="Sí" && askCount && !confirmed && <form className="replyTrial" onSubmit={e=>{e.preventDefault();setConfirmed(Number(seats));}}>
        <label>Lugares confirmados<input type="number" required min="1" max={guest.seats} step="1" value={seats} onChange={e=>setSeats(e.target.value)}/></label>
        <button>Confirmar lugares</button></form>}
      {confirmed>0 && <>{askCount && <p className="tcAnswer">{confirmed}</p>}
        {tail.includes("thanks") && message("thanks")}{scheduled.slice(0,advanced).map(message)}</>}
    </ChatPreviewFrame>
    <div className="fbTrialControls" aria-live="polite">
      {!answer && nextFollowup && <button onClick={()=>setRound(Number(nextFollowup.slice(8)))}>Simular sin respuesta · Seguimiento {nextFollowup.slice(8)}</button>}
      {confirmed>0 && nextScheduled && <button onClick={()=>setAdvanced(advanced+1)}>Avanzar a {stages[nextScheduled].label.toLowerCase()}</button>}
      {answer==="No" && <p>Asistencia declinada. Fin del flujo.</p>}
      {answer==="Sí" && !askCount && !confirmed && <p>Se alcanzó el límite de mensajes antes de preguntar cuántos lugares asistirán.</p>}
      {confirmed>0 && !nextScheduled && <p>Fin de la ruta · {confirmed} {confirmed===1?"lugar confirmado":"lugares confirmados"}.</p>}
      <button onClick={reset}>Reiniciar demo</button>
    </div>
  </>;
}
