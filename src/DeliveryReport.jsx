import React,{useCallback,useEffect,useRef,useState} from "react";
import {db} from "./store.js";
import {checkPhone,sendablePhone} from "./phone.js";
import "./delivery-report.css";

const states={queued:"Programado",processing:"En proceso",accepted:"Aceptado por WhatsApp",sent:"Enviado",delivered:"Entregado",read:"Leído",failed:"Fallido",uncertain:"Por verificar",skipped:"Omitido"};
const kinds={invite:"Invitación",receipt:"Agradecimiento",directions:"Recordatorio",eventDetails:"Detalles del evento",reminder1:"Seguimiento 1",reminder2:"Seguimiento 2",reminder3:"Seguimiento 3"};
const stage=k=>k.startsWith("count:")?"Pregunta de lugares":kinds[k] || k;
const when=v=>v?new Date(v).toLocaleString("es-MX"):"—";
function example() {
  return Array.from({length:200},(_,i)=>({id:i+1,guest:String(i),name:"Invitado de ejemplo "+(i+1),
    phone:"+52551000"+String(i).padStart(4,"0"),kind:"invite",state:i<10?"failed":"delivered",
    detail:i<10?"Fallo de entrega simulado. Revisa el número.":"",text:"Hola, te invitamos a celebrar con nosotros. ¿Confirmas tu asistencia?",
    failures:[],due:new Date().toISOString()}));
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
export default function DeliveryReport({w,cloud,editGuests,refreshKey}) {
  const [live,setLive]=useState([]),[sample,setSample]=useState(null),[filter,setFilter]=useState("all"),[kind,setKind]=useState("all");
  const [page,setPage]=useState(0),[notice,setNotice]=useState(""),[failure,setFailure]=useState(""),[busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(null), [numbers,setNumbers]=useState({});
  const seq=useRef(0);
  const refresh=useCallback(async()=>{
    if(!cloud)return;
    const token=++seq.current;
    try{const result=await request({id:w.id});if(token===seq.current){setLive(result.jobs);setFailure("");}}
    catch(e){if(token===seq.current)setFailure(e.message);}
  },[w.id,cloud]);
  useEffect(()=>{if(sample)return;refresh();const timer=setInterval(refresh,30000);return()=>{seq.current++;clearInterval(timer);};},[refresh,refreshKey,!!sample]);
  const guests=new Map(w.guests.map(g=>[g.id,g]));
  const rows=sample || (cloud?live:(w.demoInvites||[]).map(id=>({id,guest:id,phone:guests.get(id)?.phone,kind:"invite",state:"queued"})));
  const current=r=>sample?{phone:numbers[r.id]??r.phone}:guests.get(r.guest);
  const eligible=r=>r.retryAvailable!==false && r.state==="failed" && current(r) && current(r).status!=="Declinado" && sendablePhone(current(r)) && (!(r.kind==="receipt" || r.kind.startsWith("count:")) || current(r).phone===r.phone);
  const group=rows.filter(r=>kind==="all" || kind===r.kind);
  const failed=group.filter(r=>r.state==="failed"), delivered=group.filter(r=>["delivered","read"].includes(r.state));
  const visible=group.filter(r=>filter==="all" || (filter==="received"?["delivered","read"].includes(r.state):r.state===filter));
  const last=Math.max(0,Math.ceil(visible.length/25)-1), currentPage=Math.min(page,last);
  async function retry() {
    if(busy || !confirm)return;
    setBusy(true);
    const ids=new Set(confirm.map(r=>r.id));
    try{
      let count;
      if(sample) {
        setSample(old=>old.map(r=>ids.has(r.id)?{...r,state:"delivered",phone:current(r).phone,detail:"",
          failures:[...r.failures,{phone:r.phone,detail:r.detail}]}:r));
        count=ids.size;
      } else {
        const result=await request(w,{action:"retry",permission:true,attempts:confirm.map(r=>({id:r.id,guest:r.guest,phone:current(r).phone,due:r.due}))});
        count=result.count;await refresh();
      }
      setNotice((sample?"Reintentos simulados: ":"Reintentos programados: ")+count+" de "+ids.size+".");
    }catch(e){setNotice(e.message);}finally{setBusy(false);setConfirm(null);}
  }
  return <section className="panel deliveryReport">
    <div className="sectionTop"><h2>Historial de envíos</h2><div className="actions">
      {cloud && !sample && <button onClick={refresh}>Actualizar</button>}
      <button onClick={()=>{setSample(sample?null:example());setFilter("all");setPage(0);setKind("all");setConfirm(null);setNotice("");setNumbers({});}}>{sample?"Salir del ejemplo":"Probar con datos de ejemplo"}</button>
    </div></div>
    {sample && <p>Simulación de 200 invitaciones. Los reintentos de este ejemplo se simulan en pantalla.</p>}
    {!sample && !cloud && <p>Actividad simulada del evento.</p>}
    {failure && !sample && <p role="alert">{failure}</p>}
    <div className="deliveryTools"><label>Mensaje<select value={kind} onChange={e=>{setKind(e.target.value);setPage(0);}}>
      <option value="all">Todas las etapas</option>{[...new Set(rows.map(r=>r.kind))].map(k=><option key={k} value={k}>{stage(k)}</option>)}</select></label>
      <label>Estado<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="all">Todos ({group.length})</option>
      <option value="received">Entregados o leídos ({delivered.length})</option>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    </div>
    {failed.length>0 && <div className="deliveryWarning" role="status"><strong>{failed.length} {failed.length===1?"mensaje fallido":"mensajes fallidos"}</strong>
      <button onClick={()=>{setFilter("failed");setPage(0);}}>Ver fallidos</button></div>}
    {filter==="failed" && failed.some(eligible) && <button onClick={()=>setConfirm(failed.filter(eligible).slice(0,1000))}>Reintentar fallidos ({Math.min(1000,failed.filter(eligible).length)})</button>}
    {confirm && <div className="deliveryWarning"><span>¿Tienes permiso para volver a enviar {confirm.length} mensaje(s) a los teléfonos actuales de estos invitados?</span>
      <button disabled={busy} onClick={retry}>Confirmar reintento</button><button disabled={busy} onClick={()=>setConfirm(null)}>Cancelar</button></div>}
    {notice && <p role="status">{notice}</p>}
    {visible.length ? <div className="deliveryScroll"><table><thead><tr>{["Invitado","Mensaje","Teléfono del envío","Estado","Detalle"].map(t=><th key={t}>{t}</th>)}</tr></thead>
    <tbody>{visible.slice(currentPage*25,currentPage*25+25).map(r=><tr key={r.id}>
      <td>{r.name || guests.get(r.guest)?.name || "Invitado eliminado"}</td><td>{stage(r.kind)}</td><td>{r.phone}</td><td>{states[r.state] || r.state}</td>
      <td><details><summary>Ver detalle</summary><p>Programado: {when(r.due)}{r.attempted_at && " · Intento: "+when(r.attempted_at)}</p>
        {r.text && <p>{r.text}</p>}{r.template && <p>Plantilla de WhatsApp: {r.template}{r.values?.length>0 && " · "+r.values.join(" · ")}</p>}
        {r.failures?.map((f,i)=><p key={i}>Intento fallido · {f.phone} · {f.detail || "Fallo de entrega"}</p>)}</details>
        {r.detail && <small>{r.detail}</small>}{r.state==="failed" && <>
          {sample?<input aria-label={"Corregir teléfono de "+r.name} defaultValue={current(r).phone} onChange={e=>{const phone=checkPhone(e.target.value).number;setNumbers({...numbers,[r.id]:phone});setConfirm(null);}}/>:
            <button onClick={()=>editGuests(r.guest)}>Corregir en Invitados</button>}
          <small>{eligible(r)?"Destino del reintento: "+current(r).phone:r.retryAvailable===false?"Reintentos pendientes de activación.":"Revisa el invitado y su teléfono."}</small>
          <button disabled={!eligible(r)||busy} onClick={()=>setConfirm([r])}>Reintentar</button></>}</td>
    </tr>)}</tbody></table></div>:<p>{rows.length?"No hay mensajes con estos filtros.":"Aún no hay envíos registrados."}</p>}
    {last>0 && <div className="deliveryTools"><button disabled={!currentPage} onClick={()=>setPage(currentPage-1)}>Anterior</button>
      <span>{currentPage+1} / {last+1}</span><button disabled={currentPage===last} onClick={()=>setPage(currentPage+1)}>Siguiente</button></div>}
  </section>;
}
