import React,{useEffect,useMemo,useLayoutEffect,useRef,useState} from "react";
import {assignParty,objects,partySize} from "./seating.js";
import {outlineColor,size,unit,footprint,fits} from "./venue.js";

const normalizeAngle=degrees=>((degrees%360)+360)%360;

const palette=[
  ["Gris","#d9d9d9","#a6a6a6","#404040","#000000"],
  ["Rojo","#ffc7ce","#ff8080","#ff0000","#c00000"],
  ["Naranja","#fce4d6","#f4b183","#ffc000","#c65911"],
  ["Amarillo","#fff2cc","#ffe699","#ffff00","#bf9000"],
  ["Verde","#e2efda","#92d050","#00b050","#548235"],
  ["Celeste","#ddebf7","#9dc3e6","#00b0f0","#0070c0"],
  ["Azul","#d9e2f3","#8ea9db","#4472c4","#002060"],
  ["Morado","#e4dfec","#b4a7d6","#7030a0","#452460"]
];

export default function FloorItemEditor({item,event,room,anchor,onPreview,save,close}){
  const dialog=useRef(null);
  const table=item.kind==="table",equal=table && ["round","cocktail","square"].includes(item.shape);
  const title=table?"Mesa "+item.number:item.kind;
  const [name,setName]=useState(item.name || ""),[color,setColor]=useState(outlineColor(item));
  const [lineStyle,setLineStyle]=useState(item.lineStyle ?? "solid");
  const [lineWeight,setLineWeight]=useState(item.lineWeight ?? .8);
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
  const seated=event.guests.filter(g=>g.tableId===item.id && !removed.includes(g.id));
  const seats=seated.reduce((count,g)=>count+partySize(g),0);
  const revised=useMemo(()=>{
    if(dims.some(v=>!Number.isFinite(Number(v)) || Number(v)<.1 || Number(v)>100) || angle==="" || !Number.isInteger(Number(angle)))return null;
      const revised={...item,name:name.trim(),color,lineStyle,lineWeight,angle:normalizeAngle(Number(angle)),dimensions:dims.map(Number)};
      const [ow,oh]=footprint(item),[nw,nh]=footprint(revised);
      revised.x=item.x+(ow-nw)/2;revised.y=item.y+(oh-nh)/2;
    return revised;
  },[item,name,color,lineStyle,lineWeight,angle,dims]);
  useLayoutEffect(()=>{
    if(revised)onPreview({item:revised,seats});
  },[revised,seats,onPreview]);
  useLayoutEffect(()=>()=>onPreview(null),[onPreview]);
  function dimension(index,value){setDims(previous=>equal?[value,value]:previous.map((n,i)=>i===index?value:n));}
  const signature=JSON.stringify([name.trim(),color,lineStyle,lineWeight,Number(angle),dims.map(Number),removed]);
  const persisted=useRef(signature),writing=useRef(false),closing=useRef(false);
  const [revision,bump]=useState(0);
  const latest=useRef(null);
  const dirty=persisted.current!==signature;
  async function flush(){
    if(writing.current)return;
    const data=latest.current;
    if(data.signature===persisted.current){if(closing.current)close();return;}
    if(!data.revised || !fits(data.revised,room)){
      closing.current=false;
      setError("Revisa las medidas y el ángulo. El elemento debe quedar dentro del salón.");
      return;
    }
    writing.current=true;setBusy(true);setError("");
    try{
      let next={...data.event,floorPlan:objects(data.event).map(i=>i.id===item.id?data.revised:i)};
      for(const g of data.event.guests){
        if(g.tableId===item.id && data.removed.includes(g.id))next=assignParty(next,g.id,null);
      }
      if(!await data.save(next))throw Error("No se guardaron los cambios.");
      persisted.current=data.signature;
      if(closing.current && latest.current.signature===data.signature)close();
      else bump(n=>n+1);
    }catch(e){closing.current=false;setError(e.message);}
    finally{writing.current=false;setBusy(false);}
  }
  function finish(){
    closing.current=true;
    if(!writing.current)void flush();
  }
  useLayoutEffect(()=>{latest.current={event,revised,removed,signature,save,flush,finish};});
  useEffect(()=>{
    if(!dirty)return;
    const timer=setTimeout(()=>latest.current.flush(),350);
    return ()=>clearTimeout(timer);
  },[signature,revision,dirty]);
  useEffect(()=>{
    function dismissOutside(e){
      if(dialog.current?.contains(e.target))return;
      if(writing.current || latest.current.signature!==persisted.current){
        e.stopPropagation();
        e.preventDefault();
      }
      latest.current.finish();
    }
    document.addEventListener("pointerdown",dismissOutside,true);
    return ()=>document.removeEventListener("pointerdown",dismissOutside,true);
  },[]);
  return <dialog ref={dialog} className="floorItemEditor" aria-label={"Editar "+title} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();finish();}}} onCancel={e=>{e.preventDefault();finish();}}>
    <form onSubmit={e=>{e.preventDefault();void flush();}}><h3>{title}</h3>
      <label>Nombre<input autoFocus maxLength={60} value={name} placeholder={title} onChange={e=>setName(e.target.value)}/></label>
      <fieldset className="floorPalette"><legend>Color del contorno</legend><div>
        {[1,2,3,4].map(tone=>palette.map(([name,...shades])=>{
          const hex=shades[tone-1],label=name+" · tono "+tone;
          return <button key={hex} type="button" aria-label={label} title={label} aria-pressed={color===hex}
            style={{backgroundColor:hex,color:tone===4 || (tone===3 && [ "Gris","Rojo","Azul","Morado" ].includes(name)) ? "white" : "#17281e"}} onClick={()=>setColor(hex)}>{color===hex?"✓":""}</button>;
        }))}
      </div></fieldset>
      <fieldset className="floorWeights"><legend>Estilo del contorno</legend><div>
        {[["solid","Continua"],["dotted","Punteada"],["dashed","Guiones"]].map(([style,label])=><button key={style} type="button"
          aria-pressed={lineStyle===style} onClick={()=>setLineStyle(style)}><span aria-hidden="true" style={{background:"none",borderTop:"2px "+style+" currentColor"}}/>{label}</button>)}
      </div></fieldset>
      <fieldset className="floorWeights"><legend>Grosor del contorno</legend><div>
        {[[.8,"Fino"],[1.6,"Medio"],[3.2,"Grueso"]].map(([weight,label])=><button key={weight} type="button"
          aria-pressed={lineWeight===weight} onClick={()=>setLineWeight(weight)}><span aria-hidden="true" style={{height:weight*1.5}}/>{label}</button>)}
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
      <div className="actions"><small role="status">{busy?"Guardando…":dirty?"Cambios pendientes":"Guardado"}</small>
        {error && dirty && <button type="button" onClick={()=>void flush()}>Reintentar</button>}
        <button type="button" onClick={finish}>Cerrar</button>
        {error && !busy && <button type="button" onClick={close}>Descartar pendientes</button>}
      </div>
    </form>
  </dialog>;
}
