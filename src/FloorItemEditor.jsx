import React,{useLayoutEffect,useRef,useState} from "react";
import {assignParty,objects,partySize} from "./seating.js";
import {size,unit,footprint,fits} from "./venue.js";

export default function FloorItemEditor({item,event,room,anchor,save,close}){
  const dialog=useRef(null);
  const table=item.kind==="table",equal=table && ["round","cocktail","square"].includes(item.shape);
  const title=table?"Mesa "+item.number:item.kind;
  const [name,setName]=useState(item.name || ""),[color,setColor]=useState(item.color || (table?"#e6efe3":"#f6eddc"));
  const [dims,setDims]=useState(()=>size(item).map(n=>Number((n/unit).toFixed(4))));
  const [changes,setChanges]=useState({}),[query,setQuery]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  useLayoutEffect(()=>{
    const el=dialog.current;el.showModal();
    const position=()=>{
      const rect=el.getBoundingClientRect();
      el.style.left=Math.max(8,Math.min(anchor.left,innerWidth-rect.width-8))+"px";
      el.style.top=Math.max(8,Math.min(anchor.top,innerHeight-rect.height-8))+"px";
    };
    position();const observer=new ResizeObserver(position);observer.observe(el);
    window.addEventListener("resize",position);
    return ()=>{observer.disconnect();window.removeEventListener("resize",position);el.close();};
  },[anchor]);
  const checked=g=>changes[g.id]??(g.tableId===item.id);
  const seats=table?event.guests.reduce((n,g)=>n+(checked(g)?partySize(g):0),0):0;
  function dimension(index,value){setDims(previous=>equal?[value,value]:previous.map((n,i)=>i===index?value:n));}
  async function apply(e){
    e.preventDefault();if(busy)return;
    setError("");setBusy(true);
    try{
      const revised={...item,name:name.trim(),color,dimensions:dims.map(Number)};
      const [ow,oh]=footprint(item),[nw,nh]=footprint(revised);
      revised.x=item.x+(ow-nw)/2;revised.y=item.y+(oh-nh)/2;
      if(!fits(revised,room))throw Error("Las medidas sobrepasan el contorno del salón.");
      let next={...event,floorPlan:objects(event).map(i=>i.id===item.id?revised:i)};
      for(const g of event.guests){
        if(g.tableId===item.id && changes[g.id]===false)next=assignParty(next,g.id,null);
      }
      for(const g of event.guests){
        if(g.tableId!==item.id && changes[g.id]===true)next=assignParty(next,g.id,item.id);
      }
      if(await save(next))close();
      else setError("No se guardaron los cambios. Inténtalo de nuevo.");
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <dialog ref={dialog} className="floorItemEditor" aria-label={"Editar "+title} onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <form onSubmit={apply}><h3>{title}</h3>
      <label>Nombre<input autoFocus maxLength={60} value={name} placeholder={title} onChange={e=>setName(e.target.value)}/></label>
      <label>Color<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
      <div className="editDims">{(equal?[item.shape==="square"?"Lado":"Diámetro"]:["Ancho","Fondo"]).map((label,i)=><label key={label}>{label} (m)<input required type="number" step="any" min=".1" max="100" value={dims[i]} onChange={e=>dimension(i,e.target.value)}/></label>)}</div>
      {table && <details><summary>Invitados · {seats}/{item.capacity} lugares</summary>
        <input type="search" aria-label="Buscar invitado" placeholder="Buscar invitado" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="editGuests">{event.guests.filter(g=>(!g.tableId || g.tableId===item.id) && g.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(g=><label key={g.id}>
          <input type="checkbox" checked={checked(g)} onChange={e=>setChanges({...changes,[g.id]:e.target.checked})}/>{g.name} · {partySize(g)}
        </label>)}</div></details>}
      {error && <small role="alert">{error}</small>}
      <div className="actions"><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="primary" disabled={busy}>Guardar</button></div>
    </form>
  </dialog>;
}
