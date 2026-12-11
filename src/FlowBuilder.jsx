import Choice from "./Choice.jsx";
import React,{useState} from "react";
import {ArrowDown,CheckCheck,GitBranch,GripVertical,Trash2} from "lucide-react";
import {templates,invite,details,question,mediaFor} from "./model.js";
import {stages,stageMessage,favorites,selectTemplate} from "./journey.js";
import {flowSettings,slotStage,slotIndex,scenario} from "./flow.js";
import AttachmentPreview from "./AttachmentPreview.jsx";
import "./flow-builder.css";

function Bubble({w,g,stage,index}) {
  const event={...w,design:index};
  return <div className="fbChat"><div className="fbBubble">
    {stage==="invite" ? <><AttachmentPreview media={mediaFor(event)}/>{invite(event,g)}<p>{details(event)}</p><b>{question}</b></> :
      stageMessage(w,{...g,confirmed:g.seats},stage,index).body || "Personaliza este mensaje en Plantillas."}
    <small>10:24 <CheckCheck size={13}/></small>
    {stage==="invite" && <div className="fbReplies">Sí, confirmo　 ·　 No podré ir</div>}
  </div></div>;
}

export default function FlowBuilder({w,save,demo}) {
  const [changes,change]=useState({}),[slot,select]=useState("invite"),[guestId,guest]=useState(w.guests[0]?.id || ""),
    [after,reply]=useState("0"),[drag,dragging]=useState(""),[busy,working]=useState(false),[notice,note]=useState("");
  const draft={...w,...changes}, f=flowSettings(draft,demo);
  const g=w.guests.find(x=>x.id===guestId)||{name:"Ana Torres",firstName:"Ana",seats:2};
  const enabled=["invite",...Array.from({length:f.rounds},(_,i)=>"followup"+(i+1)),...(f.thanks?["thanks"]:[]),...(f.directions?["reminder"]:[]),...(f.eventDetails?["eventDetails"]:[])];
  const slots=demo ? ["invite","followup1","followup2",...(f.rounds===3?["followup3"]:[]),"reminder","eventDetails","thanks"] : enabled;
  const empty=draft.flowEmptySlots || [];
  const connected=id=>enabled.includes(id) && !empty.includes(id);
  const active=slots.includes(slot)?slot:"invite",stage=slotStage(active);
  const options=stage==="invite"?templates:stages[stage].options;
  function title(id){return id==="count"?"Pregunta de lugares":id.startsWith("followup") ? "Seguimiento "+id.slice(8) : stages[slotStage(id)].label;}
  function patch(value){change(old=>({...old,...value}));note("");}
  function assign(id,src,index){
    if(!favorites(draft,src).includes(index) || slotStage(id)!==src || !Number.isInteger(index) || index<0 || index>=templates.length) return;
    const wiring={flowEmptySlots:empty.filter(key=>key!==id)};
    if(!enabled.includes(id)){
      if(id.startsWith("followup")){
        wiring.rounds=Number(id.slice(8));
        for(let n=f.rounds+1;n<wiring.rounds;n++){
          const skipped="followup"+n;
          if(!wiring.flowEmptySlots.includes(skipped)) wiring.flowEmptySlots.push(skipped);
        }
      } else if(id==="thanks") wiring.flowThanks=true;
      else if(id==="reminder") wiring.directions=true;
      else if(id==="eventDetails") wiring.sendEventDetails=true;
    }
    if(id==="followup3") patch({...wiring,flowVariants:{...draft.flowVariants,[id]:index}});
    else {
      const next=selectTemplate(draft,src,index);
      patch({...wiring,design:next.design,messageStyles:next.messageStyles,templateFavorites:next.templateFavorites});
    }
    select(id);
  }
  function card(id){
    const src=slotStage(id),idx=slotIndex(draft,id);
    return <article key={id} className={"fbNode"+(active===id?" selected":"")+(drag===src?" drop":"")}
      onDragOver={e=>{if(drag===src)e.preventDefault();}} onDrop={e=>{e.preventDefault();dragging("");try{const item=JSON.parse(e.dataTransfer.getData("application/x-teconfirmo"));assign(id,item.stage,item.index);}catch{}}}>
      <div className="fbNodeHead"><strong>{title(id)}</strong>{connected(id) && <button type="button" aria-label={"Quitar plantilla de "+title(id)} onClick={()=>{patch({flowEmptySlots:[...empty,id]});select(id);}}><Trash2 size={15}/></button>}</div>
      {connected(id) ? <>
      <small>{(src==="invite"?templates:stages[src].options)[idx][0]}</small>
      <Bubble w={draft} g={g} stage={src} index={idx}/></> : <button type="button" className="fbEmpty" onClick={()=>select(id)}>Arrastra una plantilla aquí para conectar esta etapa</button>}
    </article>;
  }
  const outcome=/^\d+$/.test(after)&&Number(after)>f.rounds?"0":after;
  const route=scenario(draft,outcome,g.seats,demo);
  const maxRounds=demo?3:f.limit-1-Number(f.thanks)-Number(f.directions)-Number(f.eventDetails);
  return <section className="flowBuilder"><div className="sectionTop"><div><h2>Flujo de mensajes</h2>
    <p>Elige qué recibe cada invitado según su respuesta.</p></div><button className="primary" disabled={busy || !Object.keys(changes).length} onClick={async()=>{
      if(!demo && enabled.some(id=>!connected(id))){note("Conecta las etapas vacías o desactívalas antes de guardar.");return;}
      working(true);try{if(await save({...draft,rounds:f.rounds,directions:f.directions,sendEventDetails:f.eventDetails})){change({});note("Flujo guardado.");}}finally{working(false);}
    }}>Guardar flujo</button></div>
    <div className="fbSettings"><label>Mensajes máximos por invitación<Choice value={f.limit} onChange={e=>patch({flowLimit:+e.target.value})}>{[2,3,4,5].map(n=><option key={n}>{n}</option>)}</Choice></label>
      <label>Seguimientos sin respuesta<Choice value={f.rounds} onChange={e=>patch({rounds:+e.target.value})}>{Array.from({length:Math.min(3,maxRounds)+1},(_,n)=><option key={n}>{n}</option>)}</Choice></label>
      <label className="check"><input type="checkbox" checked={f.thanks} onChange={e=>patch({flowThanks:e.target.checked})}/> Agradecer al confirmar</label>
      <label className="check"><input type="checkbox" checked={f.directions} disabled={!demo && (!(w.venue||w.link)||f.limit<2+Number(f.thanks))} onChange={e=>patch({directions:e.target.checked})}/> Recordar el evento</label>
      {(demo || w.entitlements?.eventDetails === true) && <label className="check"><input type="checkbox" checked={f.eventDetails}
        disabled={!demo && f.limit <= 1 + Number(f.thanks) + Number(f.directions)}
        onChange={e=>patch({sendEventDetails:e.target.checked})}/> Compartir detalles del evento · complemento opcional</label>}
      {f.eventDetails && <><label>Indicaciones de transporte<textarea value={draft.arrivalTransport || ""} onChange={e=>patch({arrivalTransport:e.target.value})}/></label>
        <label>Recomendaciones<textarea value={draft.arrivalTips || ""} onChange={e=>patch({arrivalTips:e.target.value})}/></label></>}
      {f.directions && <label>Días antes del evento<Choice value={f.days} onChange={e=>patch({flowDays:+e.target.value})}>{[1,3,7,10].map(n=><option key={n}>{n}</option>)}</Choice></label>}</div>
    <label>Vista previa para<Choice value={g.id||""} onChange={e=>guest(e.target.value)}>{!w.guests.length && <option value="">Ana Torres · Ejemplo</option>}{w.guests.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Choice></label>
    <div className="fbWorkspace"><div className="fbCanvas">{card("invite")}<div className="fbFork"><GitBranch size={16}/> Respuesta del invitado</div>
      <div className="fbBranches"><section><h3>Sin respuesta</h3>{f.rounds>0 && <small>En intervalos iguales antes del cierre de RSVP.</small>}{Array.from({length:demo?Math.max(2,f.rounds):f.rounds},(_,i)=><React.Fragment key={i}><ArrowDown size={18}/>{card("followup"+(i+1))}</React.Fragment>)}
        <small>{f.rounds?"Si confirma en un seguimiento, continúa por la ruta de confirmación.":"Sin seguimientos programados."}</small></section>
      <section><h3>Confirma</h3>{g.seats>1 && <div className="fbService"><small>Si responde «Sí» sin indicar cuántos asisten</small><div className="fbBubble">¿Cuántos lugares confirmas? Responde del 1 al {g.seats}.</div></div>}
        {slots.includes("thanks") && card("thanks")}{slots.includes("reminder") && <><small>{f.days} días antes · solo confirmados</small>{card("reminder")}</>}
        {slots.includes("eventDetails") && <><small>1 día antes · solo confirmados</small>{card("eventDetails")}</>}
        {!demo && !f.thanks && !f.directions && !f.eventDetails && <small>Confirmación registrada.</small>}</section></div>
      <div className="fbEnd">Declina → termina el flujo.</div></div>
      <aside className="fbBank"><label>Plantillas para<Choice value={active} onChange={e=>select(e.target.value)}>{slots.map(id=><option key={id} value={id}>{title(id)}</option>)}</Choice></label>
      <p>Tus favoritas de esta etapa. Puedes cambiarlas en Plantillas.</p><div className="fbLibrary">{favorites(draft,stage).map(index=><article key={stage+index} draggable onDragStart={e=>{dragging(stage);e.dataTransfer.setData("application/x-teconfirmo",JSON.stringify({stage,index}));e.dataTransfer.effectAllowed="copy";}} onDragEnd={()=>dragging("")}>
      <div className="fbNodeHead"><strong><GripVertical size={14}/>{options[index][0]}</strong><button className="templateSelect" disabled={connected(active) && slotIndex(draft,active)===index} onClick={()=>assign(active,stage,index)}>{connected(active) && slotIndex(draft,active)===index?"Seleccionada":"Usar"}</button></div><div className="fbSummary">{stage==="invite" && <AttachmentPreview artworkOnly media={mediaFor({...draft,design:index})}/>}<p className="fbExcerpt">{stage==="invite"?invite({...draft,design:index},g):stageMessage(draft,{...g,confirmed:g.seats},stage,index).body}</p></div></article>)}</div></aside></div>
    <section className="fbTest"><h3>Probar una ruta</h3><Choice aria-label="Respuesta simulada" value={outcome} onChange={e=>reply(e.target.value)}>
      <option value="0">Confirma al recibir la invitación</option>{Array.from({length:f.rounds},(_,i)=><option key={i} value={i+1}>Confirma tras el seguimiento {i+1}</option>)}<option value="silent">Nunca responde</option><option value="decline">Declina la invitación</option></Choice>
      <p>{route.sent.map(title).join(" → ") || "Conecta la invitación para iniciar el flujo."}</p><strong>{route.sent.length} de {f.limit} mensajes</strong>
      {route.omitted.length>0 && <p>El límite deja fuera: {route.omitted.map(title).join(", ")}.</p>}
      <small>El ejemplo de varias plazas incluye la pregunta de lugares. Cada salida consume un mensaje; las respuestas del invitado y estas pruebas no consumen saldo.</small></section>
    {notice && <p role="status">{notice}</p>}</section>;
}
