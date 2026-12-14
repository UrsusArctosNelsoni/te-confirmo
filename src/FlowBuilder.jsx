import {calendarError, calendarSlots, presets, sendDate, sendRule, slotNames} from "./send-calendar.js";
import {mexicoDate} from "./portfolio.js";
import "./send-calendar.css";
import EventDetailContent from "./EventDetailContent.jsx";
import {dayLabel,previewDay} from "./preview-calendar.js";
import FlowTrial from "./FlowTrial.jsx";
import Choice from "./Choice.jsx";
import React,{useId,useState} from "react";
import {ArrowDown,CheckCheck,ChevronDown,SlidersHorizontal,GitBranch,GripVertical,Trash2} from "lucide-react";
import {templates,invite,question,mediaFor} from "./model.js";
import {stages,stageMessage,favorites,selectTemplate} from "./journey.js";
import {flowSettings,slotStage,slotIndex} from "./flow.js";
import AttachmentPreview from "./AttachmentPreview.jsx";
import "./flow-builder.css";

function Bubble({w,g,stage,index,slot}) {
  const event={...w,design:index};
  return <div className="fbChat"><div className="tcPreviewDay">{dayLabel(previewDay(w,slot))}</div><div className="fbBubble">
    {stage==="invite" ? <><AttachmentPreview media={mediaFor(event)}/><p>{invite(event,g)}</p><b>{question}</b></> :
      <EventDetailContent event={w} stage={stage} index={index}>{stageMessage(w,{...g,confirmed:g.seats},stage,index).body || "Personaliza este mensaje en Plantillas."}</EventDetailContent>}
    <small>10:24 <CheckCheck size={13}/></small>
    {stage==="invite" && <div className="fbReplies">Sí, confirmo　 ·　 No podré ir</div>}
  </div></div>;
}

function SendCalendar({event,flow,onChange}) {
  const today=mexicoDate();
  function update(slot,rule) {
    onChange({sendCalendar:{...event.sendCalendar,[slot]:rule}});
  }
  return <section className="sendCalendar"><h3>Calendario de envíos</h3>
    <p>Las fechas se aplican al programar nuevas invitaciones. Los envíos con fecha salen a partir de las 10:00 h de Ciudad de México. Las etapas cuya fecha ya pasó se omiten.</p>
    {calendarSlots(flow).map(slot=>{
      const rule=sendRule(event,slot), date=sendDate(event,slot), title=slotNames[slot];
      return <div className="sendCalendarRow" key={slot}><strong>{title}</strong>
        <select aria-label={"Programación de "+title} value={rule.mode==="before"?rule.days:rule.mode} onChange={e=>{
          const v=e.target.value;
          update(slot,v==="now"?{mode:"now"}:v==="date"?{mode:"date",date:date||today}:{mode:"before",days:Number(v)});
        }}>
          {slot==="invite" && <option value="now">Al programar la campaña</option>}
          {presets.map(n=><option key={n} value={n}>{n} {n===1?"día":"días"} antes del evento</option>)}
          <option value="date">Fecha específica</option>
        </select>
        <input type="date" aria-label={"Fecha de "+title} value={date} max={slot==="invite" || slot.startsWith("followup")?event.deadline:event.date} onChange={e=>update(slot,{mode:"date",date:e.target.value})}/>
        {date && date<today && <small>Fecha pasada</small>}
      </div>;
    })}
    {flow.thanks && <small>Agradecimiento · al confirmar la asistencia.</small>}
  </section>;
}

function CountSetting({label, values, selected, onChange}) {
  const group = useId();
  return <fieldset className="fbCountSetting">
    <legend>{label}</legend>
    <div className="fbSegments">
      {values.map(value => <label key={value}>
        <input type="radio" name={group} value={value} checked={value === selected} onChange={() => onChange(value)}/>
        <span>{value}</span>
      </label>)}
    </div>
  </fieldset>;
}

export default function FlowBuilder({w,save,demo,Dialog}) {
  const [changes,change]=useState({}),[slot,select]=useState("invite"),[guestId,guest]=useState(w.guests[0]?.id || ""),
    [trial,setTrial]=useState(false),[drag,dragging]=useState(""),[busy,working]=useState(false),[notice,note]=useState("");
  const draft={...w,...changes}, f=flowSettings(draft,demo);
  const g=w.guests.find(x=>x.id===guestId)||{name:"Ana Torres",firstName:"Ana",seats:2};
  const enabled=["invite",...Array.from({length:f.rounds},(_,i)=>"followup"+(i+1)),...(f.thanks?["thanks"]:[]),...(f.directions?["reminder"]:[]),...(f.eventDetails?["eventDetails"]:[])];
  const slots=["invite","thanks","followup1","followup2",...(f.rounds===3?["followup3"]:[]),"reminder","eventDetails"].filter(id=>demo || enabled.includes(id));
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
      <Bubble w={draft} g={g} stage={src} index={idx} slot={id}/></> : <button type="button" className="fbEmpty" onClick={()=>select(id)}>Arrastra una plantilla aquí para conectar esta etapa</button>}
    </article>;
  }
  const maxRounds=demo?3:f.limit-1-Number(f.thanks)-Number(f.directions)-Number(f.eventDetails);
  return <section className="flowBuilder"><div className="sectionTop"><div><h2>Flujo de mensajes</h2>
    <p>Elige qué recibe cada invitado según su respuesta.</p></div><button className="primary" disabled={busy || !Object.keys(changes).length} onClick={async()=>{
      if(!demo && enabled.some(id=>!connected(id))){note("Conecta las etapas vacías o desactívalas antes de guardar.");return;}
      const issue=calendarError(draft,f); if(issue){note(issue);return;}
      working(true);try{if(await save({...draft,rounds:f.rounds,directions:f.directions,sendEventDetails:f.eventDetails})){change({});note("Flujo guardado.");}}finally{working(false);}
    }}>Guardar flujo</button></div>
    <details className="fbRules">
      <summary>
        <SlidersHorizontal size={19} aria-hidden="true"/>
        <span className="fbRuleOverview"><strong>Reglas de envío</strong>
          <span>Hasta {f.limit} mensajes por invitación, {f.rounds === 0 ? "sin seguimientos" : f.rounds === 1 ? "1 seguimiento" : f.rounds + " seguimientos"}.</span>
        </span>
        <span className="fbRuleAction"><span className="fbEditRules">Configurar</span><span className="fbCloseRules">Cerrar</span><ChevronDown size={16} aria-hidden="true"/></span>
      </summary>
      <div className="fbRuleEditor">
        <div className="fbLimits">
          <CountSetting label="Máximo de mensajes por invitación" values={[2,3,4,5]} selected={f.limit} onChange={flowLimit => patch({flowLimit})}/>
          <CountSetting label="Seguimientos sin respuesta" values={Array.from({length:Math.min(3,maxRounds)+1},(_,i)=>i)} selected={f.rounds} onChange={rounds => patch({rounds})}/>
        </div>
        <div className="fbAutomations">
          <h3>Mensajes automáticos</h3>
          <label className="fbSwitchLine"><span>Agradecer al confirmar</span>
            <input type="checkbox" role="switch" checked={f.thanks} onChange={e=>patch({flowThanks:e.target.checked})}/>
          </label>
          <div className="fbReminderRule">
            <label className="fbSwitchLine"><span>Recordar el evento</span>
              <input type="checkbox" role="switch" checked={f.directions} disabled={!demo && (!(w.venue||w.link)||f.limit<2+Number(f.thanks))} onChange={e=>patch({directions:e.target.checked})}/>
            </label>
          </div>
          {(demo || w.entitlements?.eventDetails === true) && <label className="fbSwitchLine"><span>Compartir detalles del evento</span>
            <input type="checkbox" role="switch" checked={f.eventDetails} disabled={!demo && f.limit <= 1 + Number(f.thanks) + Number(f.directions)} onChange={e=>patch({sendEventDetails:e.target.checked})}/>
          </label>}
          {f.eventDetails && <div className="fbDetailFields"><label>Indicaciones de transporte<textarea value={draft.arrivalTransport || ""} onChange={e=>patch({arrivalTransport:e.target.value})}/></label>
            <label>Recomendaciones<textarea value={draft.arrivalTips || ""} onChange={e=>patch({arrivalTips:e.target.value})}/></label></div>}
        </div>
      </div>
      <SendCalendar event={draft} flow={f} onChange={patch}/>
    </details>
    <label>Vista previa para<Choice value={g.id||""} onChange={e=>guest(e.target.value)}>{!w.guests.length && <option value="">Ana Torres · Ejemplo</option>}{w.guests.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Choice></label>
    <div className="fbWorkspace"><div className="fbCanvas">{card("invite")}<div className="fbFork"><GitBranch size={16}/> Respuesta del invitado</div>
      <div className="fbBranches"><section><h3>Sin respuesta</h3>{f.rounds>0 && <small>Según el calendario de envíos.</small>}{Array.from({length:demo?Math.max(2,f.rounds):f.rounds},(_,i)=><React.Fragment key={i}><ArrowDown size={18}/>{card("followup"+(i+1))}</React.Fragment>)}
        <small>{f.rounds?"Si confirma en un seguimiento, continúa por la ruta de confirmación.":"Sin seguimientos programados."}</small></section>
      <section><h3>Confirma</h3>{g.seats>1 && <div className="fbService"><small>Si responde «Sí» sin indicar cuántos asisten</small><div className="fbBubble">¿Cuántos lugares confirmas? Responde del 1 al {g.seats}.</div></div>}
        {slots.includes("thanks") && card("thanks")}{slots.includes("reminder") && <><small>{sendDate(draft,"reminder")} · solo confirmados</small>{card("reminder")}</>}
        {slots.includes("eventDetails") && <><small>{sendDate(draft,"eventDetails")} · solo confirmados</small>{card("eventDetails")}</>}
        {!demo && !f.thanks && !f.directions && !f.eventDetails && <small>Confirmación registrada.</small>}</section></div>
      <div className="fbEnd">Declina → termina el flujo.</div></div>
      <aside className="fbBank"><label>Plantillas para<Choice value={active} onChange={e=>select(e.target.value)}>{slots.map(id=><option key={id} value={id}>{title(id)}</option>)}</Choice></label>
      <p>Tus favoritas de esta etapa. Puedes cambiarlas en Plantillas.</p><div className="fbLibrary">{favorites(draft,stage).map(index=><article key={stage+index} draggable onDragStart={e=>{dragging(stage);e.dataTransfer.setData("application/x-teconfirmo",JSON.stringify({stage,index}));e.dataTransfer.effectAllowed="copy";}} onDragEnd={()=>dragging("")}>
      <div className="fbNodeHead"><strong><GripVertical size={14}/>{options[index][0]}</strong><button className="templateSelect" disabled={connected(active) && slotIndex(draft,active)===index} onClick={()=>assign(active,stage,index)}>{connected(active) && slotIndex(draft,active)===index?"Seleccionada":"Usar"}</button></div><Bubble w={draft} g={g} stage={stage} index={index} slot={active}/></article>)}</div></aside></div>
    <section className="fbTest"><h3>Probar una ruta</h3>
      <p>Responde como invitado y avanza por los mensajes de este flujo. La prueba no consume saldo.</p>
      <button disabled={!connected("invite")} onClick={()=>setTrial(true)}>Ver demo en vivo</button>
      {!connected("invite") && <small>Conecta una invitación para iniciar la demo.</small>}
    </section>
    {trial && <Dialog title="Demo del flujo" close={()=>setTrial(false)}><FlowTrial w={draft} guest={g} demo={demo}/></Dialog>}
    {notice && <p role="status">{notice}</p>}</section>;
}
