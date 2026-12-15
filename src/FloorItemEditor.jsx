import React,{useEffect,useMemo,useLayoutEffect,useRef,useState} from "react";
import {assignParty,objects,partySize} from "./seating.js";
import {size,unit,footprint,fits} from "./venue.js";

const normalizeAngle=degrees=>((degrees%360)+360)%360;

const palette=[
  ["Gris","#f4f4f0","#dedfd9","#bec3ba","#9aa398"],
  ["Arena","#f6eddc","#f1dcaf","#e7c482","#d5ac66"],
  ["Coral","#fae9e4","#f4cdc2","#edb1a3","#dc9285"],
  ["Rosa","#f7e8ef","#efcfdf","#e4b2cb","#d397b9"],
  ["Lavanda","#efebf6","#ddd3ee","#c7b8e2","#b09bd1"],
  ["Azul","#e8f1fa","#d0e3f6","#afcfe9","#8eb7d8"],
  ["Turquesa","#e4f4f1","#c5e7e2","#a3d6cd","#80bfb5"],
  ["Verde","#e6efe3","#ccdfc6","#b1cda7","#93b788"]
];

export default function FloorItemEditor({item,event,room,anchor,onPreview,save,close}){
  const dialog=useRef(null);
  const table=item.kind==="table",equal=table && ["round","cocktail","square"].includes(item.shape);
  const title=table?"Mesa "+item.number:item.kind;
  const [name,setName]=useState(item.name || ""),[color,setColor]=useState(item.color || (table?"#e6efe3":"#f6eddc"));
  const [angleDraft,setAngleDraft]=useState(null);
  const angle=angleDraft ?? item.angle ?? 0;
  const [dims,setDims]=useState(()=>size(item).map(n=>Number((n/unit).toFixed(4))));
  const [removed,setRemoved]=useState([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  useLayoutEffect(()=>{
    const el=dialog.current;el.show();
    const position=()=>{
      const rect=el.getBoundingClientRect();
      const board=anchor.board.getBoundingClientRect();
      const left=anchor.dockRight ? board.right-rect.width-12 : board.left+12;
      el.style.left=Math.max(8,Math.min(left,innerWidth-rect.width-8))+"px";
      el.style.top=Math.max(8,Math.min(board.top+12,innerHeight-rect.height-8))+"px";
    };
    position();const observer=new ResizeObserver(position);observer.observe(el);observer.observe(anchor.board);
    window.addEventListener("resize",position);window.addEventListener("scroll",position,true);
    return ()=>{observer.disconnect();window.removeEventListener("scroll",position,true);window.removeEventListener("resize",position);el.close();};
  },[anchor]);
  useEffect(()=>{
    if(busy)return;
    function dismissOutside(e){
      if(!dialog.current?.contains(e.target))close();
    }
    document.addEventListener("pointerdown",dismissOutside,true);
    return ()=>document.removeEventListener("pointerdown",dismissOutside,true);
  },[busy,close]);
  const seated=event.guests.filter(g=>g.tableId===item.id && !removed.includes(g.id));
  const seats=seated.reduce((count,g)=>count+partySize(g),0);
  const revised=useMemo(()=>{
    if(dims.some(v=>!Number.isFinite(Number(v)) || Number(v)<.1 || Number(v)>100) || angle==="")return null;
      const revised={...item,name:name.trim(),color,angle:normalizeAngle(Number(angle)),dimensions:dims.map(Number)};
      const [ow,oh]=footprint(item),[nw,nh]=footprint(revised);
      revised.x=item.x+(ow-nw)/2;revised.y=item.y+(oh-nh)/2;
    return revised;
  },[item,name,color,angle,dims]);
  useLayoutEffect(()=>{
    if(revised)onPreview({item:revised,seats});
  },[revised,seats,onPreview]);
  useLayoutEffect(()=>()=>onPreview(null),[onPreview]);
  function dimension(index,value){setDims(previous=>equal?[value,value]:previous.map((n,i)=>i===index?value:n));}
  async function apply(e){
    e.preventDefault();if(busy)return;
    setError("");setBusy(true);
    try{
      if(!revised || !fits(revised,room))throw Error("El elemento debe quedar dentro del salón con estas medidas y orientación.");
      let next={...event,floorPlan:objects(event).map(i=>i.id===item.id?revised:i)};
      for(const g of event.guests){
        if(g.tableId===item.id && removed.includes(g.id))next=assignParty(next,g.id,null);
      }
      if(await save(next))close();
      else setError("No se guardaron los cambios. Inténtalo de nuevo.");
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <dialog ref={dialog} className="floorItemEditor" aria-label={"Editar "+title} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();if(!busy)close();}}} onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <form onSubmit={apply}><h3>{title}</h3>
      <label>Nombre<input autoFocus maxLength={60} value={name} placeholder={title} onChange={e=>setName(e.target.value)}/></label>
      <fieldset className="floorPalette"><legend>Color</legend><div>
        {[1,2,3,4].map(tone=>palette.map(([name,...shades])=>{
          const hex=shades[tone-1],label=name+" · tono "+tone;
          return <button key={hex} type="button" aria-label={label} title={label} aria-pressed={color===hex}
            style={{backgroundColor:hex}} onClick={()=>setColor(hex)}>{color===hex?"✓":""}</button>;
        }))}
      </div></fieldset>
      <div className="editDims">{(equal?[item.shape==="square"?"Lado":"Diámetro"]:["Ancho","Fondo"]).map((label,i)=><label key={label}>{label} (m)<input required type="number" step="any" min=".1" max="100" value={dims[i]} onChange={e=>dimension(i,e.target.value)}/></label>)}</div>
      <details><summary>Girar · {angle}°</summary>
        <div className="actions" style={{flexWrap:"wrap",marginBlock:8}}>
          <button type="button" onClick={()=>setAngleDraft(normalizeAngle(Number(angle)-90))}>↶ 90° a la izquierda</button>
          <button type="button" onClick={()=>setAngleDraft(normalizeAngle(Number(angle)+90))}>↷ 90° a la derecha</button>
        </div>
        <label>Ángulo (°)<input required type="number" step="1" value={angle} onChange={e=>setAngleDraft(e.target.value)}/></label>
        <button type="button" onClick={()=>setAngleDraft(0)}>Restablecer a 0°</button>
      </details>
      {table && <section><strong>Invitados · {seats}/{item.capacity} lugares</strong>
        {seated.length ? <ul className="editGuests">{seated.map(g=><li key={g.id}>
          <span>{g.name} · {partySize(g)}</span>
          <button type="button" aria-label={"Quitar de la mesa a "+g.name} onClick={()=>setRemoved(ids=>[...ids,g.id])}>Quitar</button>
        </li>)}</ul> : <p>Sin invitados asignados.</p>}
        <small>Para agregar invitados, arrástralos desde el panel derecho hasta la mesa.</small>
      </section>}
      {error && <small role="alert">{error}</small>}
      <div className="actions"><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="primary" disabled={busy}>Guardar</button></div>
    </form>
  </dialog>;
}
