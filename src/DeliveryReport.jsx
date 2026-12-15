import {pendingManualInvitation, needsManualInvitation} from "./phone.js";
import React,{useCallback,useEffect,useRef,useState} from "react";
import {db} from "./store.js";
import {checkPhone,sendablePhone} from "./phone.js";
import {flowSettings} from "./flow.js";
import {summarize,dateLabel,issueAdvice} from "./delivery-summary.js";
import "./delivery-report.css";

const exampleManualGuests=["Ana García","Sofía López","Miguel Hernández","Lucía Torres","Daniel Ruiz"].map((name,i)=>({
  id:"manual-"+i,name,phone:"+1202555010"+i
}));

function example() {
  const stamp="2027-02-23T16:00:00Z";
  const jobs=Array.from({length:195},(_,i)=>({id:i+1,guest:String(i),name:"Invitado "+(i+1),
    phone:"+52551000"+String(i).padStart(4,"0"),kind:"invite",state:i<5?"failed":"delivered",
    detail:i<5?"131026 · WhatsApp no pudo entregar el mensaje.":"",due:stamp,attempted_at:stamp}));
  return [...jobs,...jobs.slice(0,20).map((r,i)=>({...r,id:201+i,kind:"reminder1",state:"queued",due:"2027-03-23T16:00:00Z",attempted_at:null,detail:""}))];
}
async function request(event,body) {
  const {data}=await db.auth.getSession();
  const res=await fetch(body?"/api/campaign":"/api/campaign?view=deliveries&id="+encodeURIComponent(event.id),{
    method:body?"POST":"GET",cache:"no-store",headers:{"Content-Type":"application/json",Authorization:"Bearer "+data.session.access_token},
    ...(body && {body:JSON.stringify({id:event.id,revision:event.revision,...body})})});
  const result=await res.json();
  if(!res.ok)throw Error(result.error || "No se pudo consultar el historial.");
  return result;
}
export default function DeliveryReport({w,cloud,save,refreshKey,attention,closeAttention,onTotals}) {
  const [live,setLive]=useState(null),[sample,setSample]=useState(null),[expanded,expand]=useState("");
  const [drafts,setDrafts]=useState({}),[examplePhones,setExamplePhones]=useState({});
  const [notice,setNotice]=useState(""),[failure,setFailure]=useState(""),[busy,setBusy]=useState(false);
  const [sampleManual,setSampleManual]=useState([]);
  const seq=useRef(0);
  const refresh=useCallback(async()=>{
    if(!cloud)return;
    const token=++seq.current;
    try{const result=await request({id:w.id});if(token===seq.current){setLive(result.jobs);setFailure("");}}
    catch(e){if(token===seq.current)setFailure(e.message);}
  },[w.id,cloud]);
  const simulated=sample!==null;
  useEffect(()=>{if(simulated || !cloud)return;refresh();const timer=setInterval(refresh,15000);
    return()=>{seq.current++;clearInterval(timer);};},[refresh,refreshKey,simulated,cloud]);
  const guests=new Map(w.guests.map(g=>[g.id,g]));
  const rows=sample || (cloud?(live || []):(w.demoInvites||[]).map(id=>({id,guest:id,kind:"invite",state:"queued"})));
  const flow=flowSettings(w,!cloud);
  const groups=summarize(w,simulated?{rounds:1}:flow,rows);
  const heading=useRef(null);
  useEffect(()=>{
    if(attention && heading.current)heading.current.focus();
  },[attention]);
  useEffect(()=>{
    if(!simulated && cloud && (failure || live===null)){onTotals(null);return;}
    onTotals({issues:groups.reduce((n,g)=>n+g.issues.length,simulated?sampleManual.length:0),
      sent:rows.filter(r=>r.kind==="invite" && ["sent","delivered","read"].includes(r.state)).length,simulated});
  },[live,sample,sampleManual,failure,cloud,onTotals,w.demoInvites]);
  const manualGuests=simulated ? sampleManual : w.guests.filter(pendingManualInvitation);
  async function markContacted(guest) {
    if(simulated){setSampleManual(previous=>previous.filter(g=>g.id!==guest.id));return;}
    setBusy(true);
    try {
      await save({...w,guests:w.guests.map(g=>g.id===guest.id ? {...g,manuallyContactedPhone:g.phone} : g)});
    } finally {setBusy(false);}
  }
  const visible=attention?groups.filter(g=>g.issues.length):groups;
  const current=r=>simulated?{id:r.guest,name:r.name,phone:examplePhones[r.guest]??r.phone}:guests.get(r.guest);
  const typed=r=>drafts[r.id]??current(r)?.phone??r.phone;
  const changed=r=>typed(r)!==current(r)?.phone;
  function ready(r,phone=current(r)?.phone) {
    const g=current(r);
    if ((r.kind==="invite" || /^reminder[1-3]$/.test(r.kind)) && needsManualInvitation({phone})) return false;
    return r.retryAvailable!==false && r.state==="failed" && g && g.status!=="Declinado" &&
      sendablePhone({...g,phone}) && (!(r.kind==="receipt" || r.kind.startsWith("count:")) || phone===r.phone);
  }
  function validated(r) {
    const g=current(r);
    if(!g)throw Error("El invitado ya no está en la lista.");
    const result=checkPhone(typed(r),g.phoneCountry);
    if(result.error)throw Error(result.error);
    const others=simulated?sample.filter(x=>x.kind==="invite").map(current):w.guests;
    if(others.some(x=>x.id!==g.id && x.phone===result.number))throw Error("Este número ya pertenece a otro invitado.");
    return result.number;
  }
  async function act(list,send) {
    if(busy || !list.length)return;
    setBusy(true);setNotice("");
    try {
      const items=list.map(r=>({r,phone:validated(r)}));
      if(send && items.some(({r,phone})=>!ready(r,phone)))throw Error("Hay un destino que no admite reintentos.");
      if(send && !simulated && !window.confirm("¿Confirmas que tienes permiso para reenviar "+items.length+" mensaje(s) a estos destinos?"))return;
      const edits=new Map(items.filter(({r,phone})=>phone!==current(r).phone).map(({r,phone})=>[r.guest,phone]));
      let event=w;
      if(edits.size){
        if(simulated)setExamplePhones(prev=>({...prev,...Object.fromEntries(edits)}));
        else {
          if(!await save({...w,guests:w.guests.map(g=>edits.has(g.id)?{...g,phone:edits.get(g.id)}:g)}))return;
          event={...w,revision:w.revision+1};
        }
      }
      setDrafts(prev=>{const next={...prev};for(const {r} of items)delete next[r.id];return next;});
      if(!send){setNotice("Teléfono guardado.");return;}
      if(simulated){
        const sent=new Map(items.map(({r,phone})=>[r.id,phone]));
        setSample(old=>old.map(r=>sent.has(r.id)?{...r,phone:sent.get(r.id),state:"delivered",detail:""}:r));
        setNotice("Entrega simulada completada.");
      }else{
        const result=await request(event,{action:"retry",permission:true,attempts:items.map(({r,phone})=>({id:r.id,guest:r.guest,phone,due:r.due}))});
        setNotice("Reintentos programados: "+result.count+" de "+items.length+".");await refresh();
      }
    }catch(e){setNotice(e.message);}finally{setBusy(false);}
  }
  return <section className="panel deliveryReport"><div className="sectionTop"><h2 ref={heading} tabIndex={-1}>{attention?"Mensajes que requieren atención":"Resumen de envíos"}</h2><div className="actions">
    {attention && <button onClick={closeAttention}>Ver todos los envíos</button>}
    {cloud && !simulated && <button onClick={refresh}>Actualizar</button>}
    <button disabled={busy} onClick={()=>{setSample(simulated?null:example());setSampleManual(simulated?[]:exampleManualGuests);expand(simulated?"":"invite/2027-02-23");setDrafts({});setExamplePhones({});setNotice("");}}>{simulated?"Salir del ejemplo":"Ver ejemplo"}</button></div></div>
    {simulated && <p>Ejemplo · 200 invitaciones. Los reenvíos y el seguimiento manual se simulan en pantalla.</p>}
    {!simulated && failure && <p role="alert">{failure}</p>}
    {notice && <p role="status">{notice}</p>}
    {manualGuests.length>0 && <article className="deliveryBatch"><h3>Seguimiento manual · Estados Unidos</h3>
      <p>Contacta personalmente a estos invitados. Las invitaciones y los seguimientos automáticos por WhatsApp están desactivados para sus números.</p>
      <div className="deliveryScroll"><table><thead><tr><th>Invitado</th><th>Teléfono</th><th>Seguimiento</th></tr></thead>
      <tbody>{manualGuests.map(g=><tr key={g.id}><td>{g.name}</td><td>{g.phone}</td><td>
        <button disabled={busy} onClick={()=>markContacted(g)}>Marcar como contactado</button>
      </td></tr>)}</tbody></table></div></article>}
    {attention && !manualGuests.length && !visible.length && !failure && <p role="status">{cloud && !simulated && live===null?"Consultando envíos…":"No hay mensajes que requieran atención."}</p>}
    {visible.map(group=>{
      const corrected=group.issues.filter(r=>ready(r) && current(r).phone!==r.phone && !changed(r)).slice(0,1000);
      const days=[...group.sentDays].sort();
      const stamp=days.length?"Enviado el "+dateLabel(days[0])+(days.length>1?" · último envío el "+dateLabel(days.at(-1)):""):
        group.immediate?"Al programar la campaña":(group.planned?"Fecha prevista · ":"Programado para el ")+dateLabel(group.date);
      return <article className="deliveryBatch" key={group.key}><div className="deliveryLine"><div><h3>{group.name}</h3><p>{stamp}</p></div>
        <div className="deliveryCounts">
          {group.planned?<span>Por programar</span>:<>
            {group.success>0 && <strong className="deliveryOk">{group.success} con éxito</strong>}
            {group.pending>0 && <span>{group.pending} pendientes de envío</span>}
            {group.inTransit>0 && <span>{group.inTransit} en espera de entrega</span>}
            {attention && <strong>{group.issues.length} con problemas</strong>}
            {!attention && group.issues.length>0 && <button className="deliveryProblems" aria-expanded={expanded===group.key} onClick={()=>expand(expanded===group.key?"":group.key)}>{group.issues.length} con problemas</button>}
          </>}
        </div></div>
        {(attention || expanded===group.key) && group.issues.length>0 && <div className="deliveryIssues"><div className="sectionTop"><h4>Problemas de entrega</h4>
          <button disabled={busy || !corrected.length} onClick={()=>act(corrected,true)}>Reenviar corregidos ({corrected.length})</button></div>
          <div className="deliveryScroll"><table><thead><tr><th>Invitado</th><th>Motivo y acción</th><th>Teléfono</th><th>Reenvío</th></tr></thead>
          <tbody>{group.issues.map(r=><tr key={r.id}><td>{current(r)?.name || "Invitado eliminado"}</td>
            <td>{r.detail || ({uncertain:"Entrega sin verificar",skipped:"Envío omitido",failed:"Fallo de entrega"}[r.state] || r.state)}<small>{issueAdvice(r)}</small></td>
            <td>{r.state==="failed" && current(r)?<><input type="tel" aria-label={"Teléfono de "+current(r).name} value={typed(r)} onChange={e=>setDrafts({...drafts,[r.id]:e.target.value})}/>
              {changed(r) && <button disabled={busy} onClick={()=>act([r],false)}>Guardar</button>}</>:r.phone}</td>
            <td>{r.state==="failed" && current(r) && (r.retryAvailable===false?<small>Reenvíos pendientes de activación.</small>:
              <button disabled={busy || !ready(r,typed(r))} onClick={()=>act([r],true)}>{changed(r)?"Guardar y reenviar":"Reenviar"}</button>)}</td></tr>)}</tbody></table></div></div>}
      </article>;
    })}</section>;
}
