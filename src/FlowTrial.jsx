import GuestChoiceDemo from "./GuestChoiceDemo.jsx";
import EventDetailContent from "./EventDetailContent.jsx";
import React, { useState } from "react";
import ChatPreviewFrame, {ReplyComposer} from "./ChatPreviewFrame.jsx";
import {previewDay,dayLabel} from "./preview-calendar.js";
import AttachmentPreview from "./AttachmentPreview.jsx";
import { invite, mediaFor, invitationEnding } from "./model.js";
import { catalogEvent, stageMessage, stages } from "./journey.js";
import { scenario, slotStage, slotIndex } from "./flow.js";

export default function FlowTrial({ w, guest, demo }) {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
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
  function respond(yes) {setAnswer(yes?"Sí":"No");if(yes && guest.seats===1)setConfirmed(1);}
  const yes=v=>/^(sí|si|confirmo|sí, confirmo)$/i.test(v);
  const no=v=>/^(no|no podré ir)$/i.test(v);
  const input=answer==="Sí" && askCount && !confirmed ? <ReplyComposer key="count" numeric max={guest.seats} label={"Lugares (1–"+guest.seats+")"} onSend={v=>setConfirmed(Number(v))}/> : !answer && round>0 ? <ReplyComposer key="rsvp" label="Sí o no" accept={v=>yes(v)||no(v)} onSend={v=>respond(yes(v))}/> : null;
  const days={...w,rounds:Math.max(0,waiting.length-1, w.rounds ?? 2)};
  let previousDay=null;
  function message(id) {
    const planned=previewDay(days,id);
    const date=id==="thanks"?previousDay:Math.max(previousDay ?? planned,planned);
    const separator=date!==previousDay;previousDay=date;
    const stage = slotStage(id);
    if (id==="thanks") return <GuestChoiceDemo key={id} w={w} index={slotIndex(w,id)} count={confirmed} body={stageMessage(catalogEvent(w,stage,slotIndex(w,id)),{...guest,confirmed},stage,slotIndex(w,id)).body}/>;
    return <React.Fragment key={id}>{separator && <div className="tcPreviewDay">{dayLabel(date)}</div>}<div className="bubble">{id === "invite" ? <>
      <AttachmentPreview media={mediaFor(w)}/><p>{invite(w,guest)}</p>{invitationEnding(w,guest) && <strong>{invitationEnding(w,guest)}</strong>}
    </> : <EventDetailContent event={w} stage={stage} index={slotIndex(w,id)}>{stageMessage(w,{...guest,confirmed},stage,slotIndex(w,id)).body}</EventDetailContent>}{id==="invite" && !answer && <div className="replyKeys"><button onClick={()=>respond(true)}>Sí, confirmo</button><button onClick={()=>respond(false)}>No podré ir</button></div>}</div></React.Fragment>;
  }
  function reset() { setRound(0); setAnswer(""); setConfirmed(0); setAdvanced(0); }
  return <>
    <ChatPreviewFrame day={null} composer={input} scrollKey={[round,answer,confirmed,advanced].join("-")}>
      {prefix.map(message)}
      {answer && <p className="tcAnswer">{answer==="Sí"?"Sí, confirmo":"No podré ir"}</p>}
      {answer==="Sí" && askCount && <div className="bubble">¿Cuántos lugares confirmas? Responde del 1 al {guest.seats}.</div>}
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
