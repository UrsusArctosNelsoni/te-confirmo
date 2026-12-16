import {needsManualInvitation} from "./phone.js";
import DialCode from "./DialCode.jsx";
import {checkPhone,sendablePhone,editablePhone} from "./phone.js";
import SeatReview from "./SeatReview.jsx";
import {tables,assignParty,partySize} from "./seating.js";
import Choice from "./Choice.jsx";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2, User } from "lucide-react";
import { displayPhone, normalizePhone, review, splitName } from "./model.js";
import { db } from "./store.js";
import { plan } from "./schedule.js";
import "./guest-table.css";

function statusLabel({value,label}) {
  return value ? <span className={"state "+value}>{label}</span> : label;
}

const columns = [["given","Nombre(s)"],["family","Apellidos"],["phone","Teléfono"],["seats","Lugares"],["table","Mesa"],["delivery","Invitación"],["status","Respuesta"],["confirmed","Confirmados"],["diet","Dieta"],["city","Ciudad"]];
const labels = { queued:"Programada", processing:"En proceso", accepted:"Enviada", sent:"Enviada", delivered:"Entregada", read:"Leída", failed:"Falló", uncertain:"Verificar envío", skipped:"Omitida", demo:"Envío simulado" };
const blank = { given:"",family:"",phone:"",seats:"1",diet:"",city:"",phoneCountry:"MX" };
const normalize = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const collator = new Intl.Collator("es-MX", { numeric:true, sensitivity:"base" });

async function campaign(id, payload) {
  const { data } = await db.auth.getSession();
  const response = await fetch(payload ? "/api/campaign" : "/api/campaign?id="+encodeURIComponent(id), {
    method:payload ? "POST" : "GET", headers:{"Content-Type":"application/json", Authorization:"Bearer "+data.session.access_token},
    ...(payload && { body:JSON.stringify({ id, ...payload }) })
  });
  if (!response.ok) throw Error((await response.json().catch(() => ({}))).error || "No se pudo consultar la campaña.");
  return response.json();
}

function GuestPhone({guest}) {
  const {country,label,error}=guest.phoneCheck;
  const warning=error || (!sendablePhone(guest) && "Revisa y guarda el número internacional.");
  return <>
    {country && <span className="phoneRegion" title={label}>{country} </span>}
    {displayPhone(guest.phone)}
    {warning && <small className="phoneWarning">⚠ {warning}</small>}
  </>;
}

export default function GuestTable({ w, save, cloud, notify, reload, packages, edit, phoneGuest, clearPhoneGuest }) {
  const [pageSize,setPageSize]=useState(25);
  const [page,setPage]=useState(0);
  const [zoom,setZoom]=useState(100);
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState({ key:"", dir:1 }), [draft, setDraft] = useState(null), [error, setError] = useState("");
  const [ledger, setLedger] = useState(null), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false);
  const [cell,setCell]=useState(null), [cellError,setCellError]=useState("");
  useEffect(()=>{
    const guest=w.guests.find(g=>g.id===phoneGuest);
    if(guest) setCell({id:guest.id,key:"phone",...editablePhone(guest.phone,guest.phoneCountry)});
    if(phoneGuest) clearPhoneGuest();
  },[phoneGuest]);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    if (!cloud) return;
    const sequence = ++request.current;
    try {
      const current = await campaign(w.id);
      if (sequence === request.current) setLedger(current);
    } catch (e) { if (sequence === request.current) { setLedger(null); notify(e.message); } }
  }, [cloud, w.id]);
  useEffect(() => { refresh(); return () => { ++request.current; }; }, [refresh]);
  const states = cloud ? ledger?.states : Object.fromEntries((w.demoInvites || []).map(id => [id,"demo"]));
  const remaining = cloud ? ledger?.remaining : Math.max(0,(w.demoCapacity || 0) - new Set(w.demoInvites || []).size);
  const reserved = new Set(ledger?.reservedPhones || []);
  let free = remaining || 0;
  const targets = w.guests.filter(g => {
    if (needsManualInvitation(g) || !sendablePhone(g) || !states || states[g.id] || g.status !== "Pendiente") return false;
    if (reserved.has(g.phone)) return true;
    if (free <= 0) return false;
    free--; reserved.add(g.phone); return true;
  });
  const tableList=tables(w);
  const guestRows = w.guests.map(g => {
    const parts = g.firstName ? g : splitName(g.name || "");
    return { ...g, phoneCheck:checkPhone(g.phone,g.phoneCountry), original:g, table:tableList.find(t=>t.id===g.tableId)?.number, given:[parts.firstName,parts.additionalNames].filter(Boolean).join(" "),
      family:[parts.firstSurname,parts.secondSurname].filter(Boolean).join(" "),
      delivery:needsManualInvitation(g) && !states?.[g.id] ? (g.manuallyContactedPhone===g.phone?"Contactado manualmente":"Seguimiento manual") : states ? (states[g.id] ? labels[states[g.id]] || "Verificar envío" : "Sin enviar") : "Sin verificar" };
  });
  const options = {
    table: [["none","Sin asignar"], ...tableList.map(t=>[String(t.number),"Mesa "+t.number])],
    status: [...new Set(guestRows.map(g=>g.status).filter(Boolean))].sort(collator.compare).map(v=>[v,v]),
    delivery: [...new Set(guestRows.map(g=>g.delivery))].sort(collator.compare).map(v=>[v,v])
  };
  const rows = guestRows.filter(row => Object.entries(filters).every(([key,value]) => {
    if (!value) return true;
    if (key === "table") return String(row.table ?? "none") === value;
    if (options[key] || key === "seats" || key === "confirmed") return String(row[key] ?? 0) === value;
    if (key === "phone") {
      const digits = value.replace(/\D/g,"");
      return normalize(row.email).includes(normalize(value)) ||
        (!!digits && /^[+\d\s().-]+$/.test(value) && String(row.phone ?? "").replace(/\D/g,"").includes(digits));
    }
    return normalize(row[key]).includes(normalize(value).trim());
  }));
  function columnFilter(key,label) {
    const props = {
      className:"guestColumnFilter", "aria-label":"Filtrar por "+label,
      value:filters[key] || "", onChange:e=>{setPage(0);setFilters({...filters,[key]:e.target.value});}
    };
    if (options[key]) return <Choice {...props} menuWidth={190} renderLabel={key==="status" ? statusLabel : undefined}><option value="">Todos</option>
      {options[key].map(([v,text])=><option key={v} value={v}>{text}</option>)}</Choice>;
    const numeric = key==="seats" || key==="confirmed";
    return <input {...props} type={numeric?"number":"search"} min={numeric?0:undefined}
      placeholder={numeric?"N.º":key==="phone"?"Tel. o correo":"Buscar"}/>;
  }
  if (sort.key) rows.sort((a,b) => sort.dir * collator.compare(String(a[sort.key] ?? ""),String(b[sort.key] ?? "")));
  const limit=pageSize || Math.max(1,rows.length);
  const lastPage=Math.max(0,Math.ceil(rows.length/limit)-1);
  const currentPage=Math.min(page,lastPage);
  const start=currentPage*limit;
  const visibleRows=rows.slice(start,start+limit);
  useEffect(()=>{
    if(!phoneGuest)return;
    const index=rows.findIndex(row=>row.id===phoneGuest);
    if(index>=0)setPage(Math.floor(index/limit));
  },[phoneGuest]);
  const committing=useRef(false);
  function startEdit(row,key,target){
    if(busy)return;
    if(committing.current || cellError && cell)return;
    const initial=key==="phone"?editablePhone(row.phone,row.phoneCountry):{value:String(key==="table"?row.tableId||"":row[key]??"")};
    const style=target && window.getComputedStyle(target);
    const width=target && target.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    setCell({id:row.id,key,width,...initial});setCellError("");
  }
  async function commitCell(row,key){
    if(committing.current || busy || !cell)return;
    const value=cell.value.trim();
    const initial=key==="phone"?editablePhone(row.phone,row.phoneCountry):{value:String(key==="table"?row.tableId||"":row[key]??"")};
    if(value===initial.value && cell.country===initial.country){setCell(null);setCellError("");return;}
    committing.current=true;
    setBusy(true);
    try {
      let next=w;
      if(key==="table") next=assignParty(w,row.id,value);
      else {
        const guest={...row.original};
        if(key==="seats"){
          const seats=Number(value);
          if(!Number.isInteger(seats)||seats<1||seats>999)throw Error("Elige entre 1 y 999 lugares.");
          if(seats<Number(guest.confirmed||0))throw Error("Revisa los lugares confirmados antes de reducir la reserva.");
          guest.seats=seats;
          if(guest.releasedSeatNumbers){
            guest.releasedSeatNumbers=guest.releasedSeatNumbers.filter(n=>n<=seats);
            if(!partySize(guest)){guest.tableId=null;guest.releasedSeatNumbers=[];}
          }
        }else if(key==="status"){
          guest.status=value;
          guest.confirmed=value==="Confirmado"?guest.seats:0;
          guest.awaitingCount=false;
        }else if(key==="confirmed"){
          const count=Number(value);
          if(!value || !Number.isInteger(count) || count<0 || count>guest.seats)throw Error("Elige entre 0 y "+guest.seats+" lugares.");
          guest.confirmed=count;
          guest.status=count>0?"Confirmado":guest.status==="Confirmado"?"Pendiente":guest.status;
          guest.awaitingCount=false;
        }else if(key==="diet" || key==="city"){
          guest[key]=value;
        }else if(key==="phone"){
          guest.phoneCountry=cell.country;
          const checked=checkPhone(value,guest.phoneCountry);
          guest.phone=checked.number;
          if(!guest.phone)throw Error(checked.error);
          if(w.guests.some(g=>g.id!==row.id && normalizePhone(g.phone)===guest.phone))throw Error("Teléfono duplicado.");
        }else{
          const given=key==="given"?value:row.given, family=key==="family"?value:row.family;
          if(!given)throw Error("Escribe el nombre del invitado.");
          Object.assign(guest,splitName(given,family||"—"));
          if(!family)guest.firstSurname="";
          guest.name=[given,family].filter(Boolean).join(" ");
        }
        next={...w,guests:w.guests.map(g=>g.id===guest.id?guest:g)};
        if(key==="seats" && guest.tableId)next=assignParty(next,guest.id,guest.tableId);
      }
      if(await save(next))setCell(null);
      else setCellError("No se guardó el cambio. Inténtalo de nuevo.");
    }catch(error){setCellError(error.message);}finally{committing.current=false;setBusy(false);}
  }
  function cellEditor(row,key,label){
    function update(patch){setCell(current=>current && {...current,...patch});setCellError("");}
    function cancel(){setCell(null);setCellError("");}
    const props={"aria-label":label,"aria-invalid":!!cellError,autoFocus:true,value:cell.value,
      onChange:e=>{const value=e.target.value;const parsed=key==="phone" && /^\+/.test(value) && checkPhone(value);
        update(parsed?.country?editablePhone(value,parsed.country):{value});}};
    return <form className="inlineGuestEdit" style={cell.width && key!=="status"?{width:cell.width}:undefined} onSubmit={e=>{e.preventDefault();commitCell(row,key);}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))commitCell(row,key);}}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing)return;
        if(e.key==="Escape"){e.preventDefault();cancel();}
        if(e.key==="Enter" && !e.target.closest("button, .tcMenu")){e.preventDefault();commitCell(row,key);}
      }}>
      {key==="phone" && <DialCode value={cell.country} onChange={country=>update({country})}/>}
      {key==="table"?<Choice {...props} menuWidth={190}><option value="">Sin asignar</option>{tableList.map(t=><option key={t.id} value={t.id}>Mesa {t.number}</option>)}</Choice>:
       key==="status"?<Choice {...props} menuWidth={190} renderLabel={statusLabel}>{["Pendiente","Confirmado","Declinado","Revisar"].map(s=><option key={s}>{s}</option>)}</Choice>:
        <input {...props} readOnly={busy} type={key==="phone"?"tel":"text"} inputMode={["seats","confirmed"].includes(key)?"numeric":undefined}/>}
      {cellError && <small role="alert">{cellError}</small>}
    </form>;
  }
  async function add() {
    if (!draft || busy) return;
    const { g, error:problem } = review([[draft.given,draft.family,draft.phone,draft.seats,draft.phoneCountry]],
      { name:0,surname:1,phone:2,seats:3,phoneCountry:4 },w.guests)[0];
    if (!draft.given.trim() || (problem && problem!=="Revisa el teléfono")) { setError(!draft.given.trim() ? "Escribe el nombre del invitado." : problem); return; }
    const parts = splitName(draft.given, draft.family || "—");
    Object.assign(g,parts,{city:draft.city.trim(),diet:draft.diet.trim(),firstSurname:draft.family ? parts.firstSurname : "", name:[draft.given.trim(),draft.family.trim()].filter(Boolean).join(" ")});
    setBusy(true);
    try { if (await save({...w,guests:[g,...w.guests]})) {
      setDraft(null); setError(""); setPage(0); setFilters({}); setSort({key:"",dir:1});
    } } finally { setBusy(false); }
  }
  async function removeGuest(g) {
    if (busy || !window.confirm("¿Eliminar a " + g.name + " de la lista de invitados?")) return;
    setBusy(true);
    try {
      await save({ ...w, guests:w.guests.filter(guest => guest.id !== g.id) });
    } finally { setBusy(false); }
  }
  function trash(label, action) {
    return <span className="guestTrashZone"><button type="button" className="guestTrash" aria-label={label}
      title={label} disabled={busy} onClick={action}><Trash2 size={16} aria-hidden="true"/></button></span>;
  }
  async function send() {
    if (busy || !targets.length) return;
    setBusy(true);
    try {
      if (cloud) {
        const result = await campaign(w.id,{revision:w.revision,permission:true,guestIds:targets.map(g=>g.id)});
        await refresh(); notify(result.count ? "Nuevas invitaciones programadas." : "Estas invitaciones ya estaban programadas.");
      } else {
        plan({...w,guests:targets});
        if (!await save({...w,demoInvites:[...new Set([...(w.demoInvites || []),...targets.map(g=>g.id)])]})) return;
        notify("Envío simulado para "+targets.length+" contactos.");
      }
      setConfirm(false);
    } catch(e) { notify(e.message); } finally { setBusy(false); }
  }
  return <div className="guestGrid"><SeatReview event={w} save={save}/>
    {ledger?.failedCount>0 && <div className="deliveryWarning" role="status"><strong>Mensajes fallidos: {ledger.failedCount}</strong><button onClick={packages}>Ver historial de envíos</button></div>}
    <div className="actions"><button onClick={() => { setError(""); setDraft(draft || {...blank}); }}><Plus size={15}/> Nuevo invitado</button>
      <button disabled={busy || !targets.length} onClick={() => setConfirm(true)}>Enviar pendientes ({targets.length})</button>
      <small>{remaining == null ? "Consultando saldo…" : remaining+" invitaciones disponibles"}</small>
      <button onClick={async()=>{await reload(); await refresh();}}>Actualizar</button>
      {Object.values(filters).some(Boolean) && <button onClick={()=>{setPage(0);setFilters({});}}>Limpiar filtros</button>}
      {remaining === 0 && <button onClick={packages}>Ver paquete</button>}
    </div>
    {confirm && <div className="actions"><span>{cloud ? "Confirmo que tengo permiso para contactar a" : "Simular el envío a"} {targets.length} destinatarios pendientes.</span>
      <button disabled={busy || !targets.length} onClick={send}>{cloud ? "Confirmar y programar" : "Simular envío"}</button><button disabled={busy} onClick={() => setConfirm(false)}>Cancelar</button></div>}
    <div className="guestViewControls">
      <label>Invitados por página <Choice aria-label="Invitados por página" value={String(pageSize)} onChange={e=>{setPageSize(Number(e.target.value));setPage(0);}}>
        {[25,50,75,100,0].map(n=><option key={n} value={String(n)}>{n || "Todos"}</option>)}
      </Choice></label>
      <div role="group" aria-label="Paginación">
        <button type="button" aria-label="Página anterior" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>‹</button>
        <span aria-live="polite">{rows.length?start+1:0}–{Math.min(start+limit,rows.length)} de {rows.length}</span>
        <button type="button" aria-label="Página siguiente" disabled={currentPage===lastPage} onClick={()=>setPage(currentPage+1)}>›</button>
      </div>
      <div role="group" aria-label="Zoom de la tabla">
        <button type="button" aria-label="Reducir zoom" disabled={zoom<=50} onClick={()=>setZoom(zoom-10)}>−</button>
        <span aria-live="polite">{zoom}%</span>
        <button type="button" aria-label="Aumentar zoom" disabled={zoom>=150} onClick={()=>setZoom(zoom+10)}>+</button>
      </div>
    </div>
    <div className="tableWrap"><table className={zoom < 100 ? "compactGuestTable" : undefined} style={{"--guest-magnification":Math.max(1,zoom/100),"--guest-density":(zoom-50)/50}}><thead><tr>{columns.map(([key,label])=><th scope="col" key={key} className={key==="status"?"guestStatusColumn":undefined} aria-sort={sort.key===key ? sort.dir===1 ? "ascending":"descending":"none"}>
      <button type="button" onClick={()=>setSort({key,dir:sort.key===key ? -sort.dir:1})}>{label} {sort.key===key ? sort.dir===1 ? "↑":"↓":"↕"}</button>{columnFilter(key,label)}</th>)}<th scope="col">Acciones</th></tr></thead>
    <tbody>{draft && <><tr className="guestDraft" onKeyDown={e=>{if(e.key==="Enter" && e.target.tagName==="INPUT"){e.preventDefault();void add();}}}>
      {["given","family","phone"].map((key,i) => <td key={key}>
        {key==="phone" && <DialCode value={draft.phoneCountry} onChange={phoneCountry=>setDraft({...draft,phoneCountry})}/>}
        <input className="guestCellEditor" aria-label={columns[i][1]}
          placeholder={key === "phone" ? "+52 55 1234 5678" : columns[i][1]} autoFocus={i===0}
          required={key!=="family"} type={key==="phone" ? "tel":"text"}
          value={draft[key]} onChange={e=>{setError("");const value=e.target.value;const parsed=key==="phone" && /^\+/.test(value) && checkPhone(value);
            if(parsed?.country){const phone=editablePhone(value,parsed.country);setDraft({...draft,phone:phone.value,phoneCountry:phone.country});}
            else setDraft({...draft,[key]:value});}}
          />
        {key==="phone" && <><small>{draft.phone ? (checkPhone(draft.phone,draft.phoneCountry).error || checkPhone(draft.phone,draft.phoneCountry).label) : ""}</small></>}
      </td>)}
      <td><Choice className="guestSeatPicker" aria-label="Lugares" value={draft.seats}
        onChange={e=>setDraft({...draft,seats:e.target.value})}>
        {Array.from({length:999},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</Choice></td>
      <td/><td>Sin enviar</td><td>Pendiente</td><td>0</td><td><input className="guestCellEditor" aria-label="Dieta" value={draft.diet} onChange={e=>setDraft({...draft,diet:e.target.value})}/></td>
      <td><input className="guestCellEditor" aria-label="Ciudad" value={draft.city} onChange={e=>setDraft({...draft,city:e.target.value})}/></td>
      <td><div className="guestRowActions"><button type="button" className="guestSave" onClick={add} disabled={busy}>Guardar</button>
        {trash("Descartar nuevo invitado",()=>{setDraft(null);setError("");})}</div></td>
    </tr>{error && <tr className="guestDraft"><td colSpan={columns.length+1}><strong role="alert">{error}</strong></td></tr>}</>}
    {visibleRows.map(g=><tr key={g.id}>{columns.map(([key,label])=>{
      if(cell?.id===g.id && cell.key===key)return <td key={key}>{cellEditor(g,key,label)}</td>;
      const editable=key!=="delivery";
      return <td key={key} className={[key==="phone"?"guestPhone":"",editable?"editableGuestCell":""].join(" ")}
        tabIndex={editable?0:undefined} aria-label={editable?label+" de "+g.name:undefined}
        title={key==="diet" && g.diet ? g.diet : editable?"Clic para editar":undefined}
        onClick={editable?e=>startEdit(g,key,e.currentTarget):undefined}
        onKeyDown={editable?e=>{if(e.key==="Enter"||e.key==="F2"){e.preventDefault();startEdit(g,key,e.currentTarget);}}:undefined}>
        <div className="guestValue"><span style={{"--word-length": Math.max(1,...String(g[key] ?? "").split(/\s+/).map(word=>word.length))}}>{key==="table"?(g.table?"Mesa "+g.table:""):key==="status"?<span className={"state "+g.status}>{g.status}</span>:
          key==="given"?<strong>{g.given}</strong>:key==="phone"?<GuestPhone guest={g}/>:g[key]??""}</span></div>
      </td>;})}<td><div className="guestRowActions"><button type="button" className="guestName" aria-label={"Detalles de "+g.name} title="Detalles del invitado" onClick={()=>edit(g.original)}><User size={15}/></button>{trash("Eliminar a "+g.name,()=>removeGuest(g.original))}</div></td>
    </tr>)}</tbody></table></div>
    {!rows.length && <p>{w.guests.length?"No hay coincidencias.":"Agrega un invitado o importa tu lista."}</p>}
  </div>;
}
