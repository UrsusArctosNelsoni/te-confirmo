import React,{useRef,useState} from "react";
import {GripVertical, LayoutGrid, Users, Music, DoorOpen, Bath, Move, Trash2} from "lucide-react";
import Choice from "./Choice.jsx";
import {objects,tables,occupied,partySize,assignParty,renumber} from "./seating.js";
import "./seating.css";

const fixtures={"Pista de baile":LayoutGrid,"Cabina de DJ":Music,"Baños":Bath,"Entrada principal":DoorOpen};
const shapes={rectangle:"Rectangular",round:"Redonda",square:"Cuadrada"};
const payload="application/x-teconfirmo-seating";
function drag(e,data){e.dataTransfer.setData(payload,JSON.stringify(data));e.dataTransfer.effectAllowed="move";}
function read(e){try{return JSON.parse(e.dataTransfer.getData(payload));}catch{return null;}}

export default function SeatingPlan({w,save}){
  const board=useRef(null), pending=useRef(false);
  const [shape,setShape]=useState("rectangle"),[capacity,setCapacity]=useState("8"),customCapacity=useRef(null);
  const [picked,pick]=useState(""),[selected,select]=useState(""),[search,find]=useState("");
  const [notice,tell]=useState(""),[busy,setBusy]=useState(false);
  const items=objects(w), tableList=tables(w), item=items.find(i=>i.id===selected);
  const group=w.guests.find(g=>g.id===picked);
  const height=Math.max(540,...items.map(i=>i.y+100));
  async function persist(next,message){
    if(pending.current)return;
    pending.current=true;setBusy(true);
    try{if(await save(next))tell(message);else tell("No se guardó el cambio. Revisa el aviso e inténtalo de nuevo.");}
    finally{pending.current=false;setBusy(false);}
  }
  function add(kind){
    const seats=Number(capacity==="custom"?customCapacity.current.value:capacity);
    if(kind==="table" && (!Number.isSafeInteger(seats)||seats<1||seats>999)){tell("Elige una capacidad de 1 a 999 lugares.");return;}
    let n=0;
    while(items.some(i=>Math.abs(i.x-(30+(n%5)*148))<120 && Math.abs(i.y-(30+Math.floor(n/5)*100))<80))n++;
    const object={id:crypto.randomUUID(),kind,x:30+(n%5)*148,y:30+Math.floor(n/5)*100,
      ...(kind==="table" && {shape,capacity:seats,number:Math.max(0,...tableList.map(t=>t.number))+1})};
    select(object.id);pick("");persist({...w,floorPlan:[...items,object]},"Elemento agregado.");
  }
  function move(id,x,y){
    const bound=(v,max)=>Math.round(Math.max(0,Math.min(v,max)));
    persist({...w,floorPlan:items.map(i=>i.id===id?{...i,x:bound(x,board.current.clientWidth-124),y:bound(y,height-82)}:i)},"Posición guardada.");
  }
  function assign(id,tableId){
    try {const next=assignParty(w,id,tableId);persist(next,tableId?"Invitación asignada.":"Asignación retirada.");}
    catch(e){tell(e.message);}
  }
  function remove(){
    if(item.kind==="table" && occupied(w,item.id)){tell("Mueve las invitaciones de esta mesa antes de retirarla.");return;}
    persist({...w,floorPlan:items.filter(i=>i.id!==item.id)},"Elemento retirado.");select("");
  }
  function drop(e){
    e.preventDefault();const data=read(e);if(!data)return;
    if(data.item){const r=board.current.getBoundingClientRect();move(data.item,e.clientX-r.left-data.dx,e.clientY-r.top-data.dy);}
    else if(data.party)tell("Suelta la invitación sobre una mesa.");
  }
  return <section className="seatPlan"><header className="sectionTop"><div><h2>Plano de mesas</h2>
    <p>{tableList.length} mesas · {w.guests.filter(g=>g.tableId).length} de {w.guests.length} invitaciones asignadas</p></div>
    <button disabled={busy || tableList.length<2} onClick={()=>persist(renumber(w),"Mesas renumeradas por filas, de izquierda a derecha.")}>Renumerar por filas</button></header>
    <div className="seatTools"><label>Forma de mesa<Choice value={shape} onChange={e=>setShape(e.target.value)}>{Object.entries(shapes).map(([key,name])=><option key={key} value={key}>{name}</option>)}</Choice></label>
    <label>Capacidad<Choice aria-label="Capacidad de la mesa" value={capacity} onChange={e=>setCapacity(e.target.value)}>
      {[1,2,4,6,8,10,12,16,20].map(n=><option key={n} value={n}>{n}</option>)}<option value="custom">Otra</option></Choice></label>
    {capacity==="custom" && <label>Lugares<input type="number" min="1" max="999" ref={customCapacity} defaultValue="8"/></label>}
    <button className="primary" disabled={busy} onClick={()=>add("table")}>Agregar mesa</button>
    {Object.entries(fixtures).map(([name,Icon])=><button key={name} disabled={busy} onClick={()=>add(name)}><Icon size={15}/> {name}</button>)}</div>
    <p className="seatHint" role="status">{notice || "Arrastra una invitación a una mesa. También puedes seleccionar la invitación y tocar su mesa."}</p>
    <div className="seatWorkspace"><div><div className="seatScroll"><div ref={board} className="seatBoard" style={{height,minWidth:Math.max(780,...items.map(i=>i.x+124))}}
      aria-label="Plano del salón" onDragOver={e=>e.preventDefault()} onDrop={drop}
      onClick={e=>{if(e.target===board.current && item && !group){const r=board.current.getBoundingClientRect();move(item.id,e.clientX-r.left-60,e.clientY-r.top-36);}}}>
      {items.map(i=>{const table=i.kind==="table",Icon=fixtures[i.kind] || Users;
        return <button key={i.id} disabled={busy} type="button" draggable className={"seatObject "+(table?i.shape:"fixture")} aria-pressed={selected===i.id}
          style={{left:i.x,top:i.y}} onDragStart={e=>{const r=e.currentTarget.getBoundingClientRect();drag(e,{item:i.id,dx:e.clientX-r.left,dy:e.clientY-r.top});}}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{const data=read(e);if(table && data?.party){e.preventDefault();e.stopPropagation();assign(data.party,i.id);}}}
          onKeyDown={e=>{const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(delta){e.preventDefault();move(i.id,i.x+delta[0],i.y+delta[1]);}}}
          onClick={()=>{if(group && table){assign(group.id,i.id);return;}select(i.id);pick("");tell("Toca un punto del plano para mover el elemento o usa las flechas.");}}>
          <Icon size={16}/><strong>{table?"Mesa "+i.number:i.kind}</strong>{table && <small>{occupied(w,i.id)} / {i.capacity} lugares</small>}</button>;})}
      {!items.length && <p>Agrega la primera mesa para comenzar.</p>}
    </div></div>
    {item && <div className="seatSelection"><Move size={16}/><strong>{item.kind==="table"?"Mesa "+item.number:item.kind}</strong>
      {item.kind==="table" && <span>{w.guests.filter(g=>g.tableId===item.id).map(g=>g.name).join(", ") || "Sin invitados"}</span>}
      <button disabled={busy} onClick={remove}><Trash2 size={15}/> Retirar del plano</button></div>}</div>
    <aside><h3>Invitaciones</h3><input aria-label="Buscar invitación" placeholder="Buscar invitación" value={search} onChange={e=>find(e.target.value)}/>
      {group && <button disabled={busy} onClick={()=>{assign(group.id,"");pick("");}}>Dejar sin mesa · {group.name}</button>}
      <div className="seatGuests">{w.guests.filter(g=>g.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(g=>{
        const table=tableList.find(i=>i.id===g.tableId);
        return <button key={g.id} disabled={busy} draggable onDragStart={e=>drag(e,{party:g.id})} aria-pressed={picked===g.id}
          onClick={()=>{pick(picked===g.id?"":g.id);select("");tell("Selecciona una mesa para esta invitación.");}}>
          <GripVertical size={14}/><span><strong>{g.name}</strong><small>{table?"Mesa "+table.number:"Sin asignar"} · {partySize(g)} lugares</small></span></button>;})}</div></aside></div>
    </section>;
}
