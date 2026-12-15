import FloorItemEditor from "./FloorItemEditor.jsx";
import SeatReview from "./SeatReview.jsx";
import React,{useEffect,useRef,useState} from "react";
import {Armchair,Bath,DoorOpen,Flag,Flower2,Gift,GripVertical,Grid,Maximize,Minus,Music,Plus,Square,Users,Utensils,Wine} from "lucide-react";
import Choice from "./Choice.jsx";
import {objects,tables,occupied,partySize,assignParty,renumber} from "./seating.js";
import {unit,tableTypes,groups,outlineColor,chairPositions,maxChairSymbols,size,footprint,rotationVector,defaultRoom,roomShapes,equalSides,curvedRoom,insideRoom,boundary,fits,align,preset,typeKey,placementError,hasSpaceForNewItem} from "./venue.js";
import "./seating.css";

const icons={"Pista de baile":Grid,"Escenario":Flag,"Cabina de DJ":Music,"Mesa de regalos":Gift,"Barra":Wine,"Bufé":Utensils,"Baños":Bath,"Entrada principal":DoorOpen,"Salida de emergencia":DoorOpen,"Cocina":Utensils,"Sala lounge":Armchair,"Planta":Flower2};
const transfer="application/x-teconfirmo-seating";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function startDrag(e,data){e.dataTransfer.setData(transfer,JSON.stringify(data));e.dataTransfer.effectAllowed="copyMove";}
function SymbolShape({item,used=0,mini=false}){
  const [w,h]=size(item),table=item.kind==="table",round=["round","cocktail"].includes(item.shape);
  const Icon=icons[item.kind]||Square;
  const weight=item.lineWeight ?? .8;
  const pattern=item.lineStyle==="dotted" ? `0 ${4*weight}` : item.lineStyle==="dashed" ? `${5*weight} ${3*weight}` : "none";
  return <g className={table?"tableGlyph":"fixtureGlyph"} style={{"--item-outline":outlineColor(item),"--item-weight":weight,"--selected-weight":weight*1.875,"--item-pattern":pattern,"--item-cap":item.lineStyle==="dotted"?"round":"butt"}}>
    {table && chairPositions(item).map(([x,y],i)=>
      <circle key={i} cx={x} cy={y} r={3.4} className={i<Math.round(used*Math.min(1,maxChairSymbols/item.capacity))?"taken":"chair"}/> )}
    {round || ["Columna","Planta"].includes(item.kind)?<ellipse cx={w/2} cy={h/2} rx={w/2} ry={h/2}/>:
      item.shape==="half"?<path d={`M0,${h} A${w/2},${h} 0 0 1 ${w},${h} Z`}/>:
      <rect width={w} height={h} rx={item.shape==="honor"?16:4}/>}
    {!table && <Icon x={w/2-8} y={mini?h/2-8:Math.max(1,h/2-17)} width={16} height={16} fill="none" stroke="currentColor"/>}
    {!mini && <text x={w/2} y={table?h/2:h-5} textAnchor="middle">{item.name || (table?"Mesa "+item.number:item.kind)}</text>}
    {table && !mini && <text className="seatCount" x={w/2} y={h/2+13} textAnchor="middle">{used}/{item.capacity}</text>}
  </g>;
}

const outlinePaths = {
  rectangle: "M2 6h20v12H2z", square: "M4 4h16v16H4z",
  oval: "M2 12a10 6 0 1 0 20 0a10 6 0 1 0 -20 0",
  circle: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
  L: "M3 3h9v9h9v9H3z"
};
function outlineLabel({value,label}) {
  return <span className="floorOutlineLabel"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d={outlinePaths[value]} fill="#e7eee2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>{label}</span>;
}

export default function SeatingPlan({w,save,onBack}){
  const items=objects(w), all=tables(w), room=w.seatingRoom || defaultRoom(items);
  const [editor,setEditor]=useState(null);
  const [editPreview,setEditPreview]=useState(null);
  const [settings,setSettings]=useState(false);
  const [resize,setResize]=useState(null);
  const [config,setConfig]=useState(null),[cap,setCap]=useState(""),[picked,pick]=useState(""),[selected,select]=useState("");
  const [search,find]=useState(""),[filter,setFilter]=useState("Todos"),[notice,tell]=useState(""),[busy,setBusy]=useState(false);
  const [camera,view]=useState({zoom:1,x:0,y:0}),[ghost,preview]=useState(null);
  const clipboard=useRef(null);
  const svg=useRef(null), world=useRef(null),gesture=useRef(null),lock=useRef(false);
  const [W,H]=[room.width*unit,room.depth*unit], item=items.find(i=>i.id===selected);
  async function persist(next,msg){
    if(lock.current)return;
    lock.current=true;setBusy(true);
    try{
      const saved=await save({...next,seatingRoom:next.seatingRoom || room});
      tell(saved?msg:"No se guardó el cambio. Inténtalo de nuevo.");
      return saved;
    }
    finally{lock.current=false;setBusy(false);}
  }
  async function resetLayout(){
    if(!window.confirm("¿Vaciar el plano de este evento? Se quitarán todas las mesas y elementos. Los invitados seguirán en la lista, sin mesa asignada. Se conservarán las medidas del salón y de los tipos de mesa.")) return;
    const guests=w.guests.map(g=>g.tableId?{...g,tableId:null}:g);
    if(await persist({...w,floorPlan:[],guests},"Plano restablecido.")){
      select("");pick("");setResize(null);setConfig(null);
      view({zoom:1,x:0,y:0});
    }
  }
  function point(x,y,node=world.current){const p=new DOMPoint(x,y).matrixTransform(node.getScreenCTM().inverse());return {x:p.x,y:p.y};}
  function zoom(factor,anchor={x:W/2,y:H/2}){
    view(c=>{const z=clamp(c.zoom*factor,.25,5),k=z/c.zoom;return {zoom:z,x:anchor.x-(anchor.x-c.x)*k,y:anchor.y-(anchor.y-c.y)*k};});
  }
  useEffect(()=>{
    const el=svg.current;
    const wheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),point(e.clientX,e.clientY,el));};
    el.addEventListener("wheel",wheel,{passive:false});return ()=>el.removeEventListener("wheel",wheel);
  },[W,H]);
  function paletteItem(key){
    const type=tableTypes.find(([shape])=>shape===key);
    const capacity=cap===""?type?.[2]:Number(cap);
    if(type && (!Number.isInteger(capacity)||capacity<1||capacity>999))return null;
    const proto=type?{kind:"table",shape:key,capacity}:{kind:key};
    return {...proto,dimensions:preset(proto,w.tableDimensions)};
  }
  function add(prototype,pos){
    const proto=paletteItem(prototype);
    if(!proto){tell("Elige entre 1 y 999 lugares.");return;}
    const obj={...proto,id:crypto.randomUUID(),...(proto.kind==="table" && {number:1+Math.max(0,...all.map(i=>i.number))})};
    const [a,b]=size(obj);
    let x,y;
    if(pos){x=Math.round(pos.x-a/2);y=Math.round(pos.y-b/2);}
    else {outer:for(y=16;y<H;y+=24){for(x=16;x<W;x+=24){if(fits(obj,room,x,y) && hasSpaceForNewItem({...obj,x,y},items))break outer;}}}
    const error=placementError({...obj,x,y},room);if(error){tell(error);return;}
    select(obj.id);pick("");persist({...w,floorPlan:[...items,{...obj,x,y}]},"Elemento agregado.");
  }
  async function clipboardShortcut(e){
    if(!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.defaultPrevented ||
      e.target.closest("input,textarea,select,[contenteditable=true],[role=listbox],.tcMenu") ||
      window.getSelection()?.toString()) return;
    const key=e.key.toLowerCase();
    if(key==="c" && item){
      e.preventDefault();
      clipboard.current=structuredClone(item);
      tell(item.kind==="table"?"Mesa copiada.":"Elemento copiado.");
      return;
    }
    if(key!=="v" || !clipboard.current) return;
    e.preventDefault();
    if(lock.current || e.repeat) return;
    const source=clipboard.current;
    const copy={...source,id:crypto.randomUUID()};
    if(copy.kind==="table") copy.number=1+Math.max(0,...all.map(t=>t.number));
    const [width,height]=footprint(copy);
    const clear=(x,y)=>fits(copy,room,x,y) && hasSpaceForNewItem({...copy,x,y},items) &&
      !items.some(i=>i.x===x && i.y===y);
    let spot=[[source.x+width+24,source.y],[source.x,source.y+height+24],
      [source.x-width-24,source.y],[source.x,source.y-height-24]].find(([x,y])=>clear(x,y));
    for(let y=8;!spot && y<=H-height;y+=24){
      for(let x=8;x<=W-width;x+=24){
        if(clear(x,y)){spot=[x,y];break;}
      }
    }
    if(!spot){tell("No se encontró espacio para la copia.");return;}
    [copy.x,copy.y]=spot;
    if(await persist({...w,floorPlan:[...items,copy]},copy.kind==="table"?"Mesa duplicada.":"Elemento duplicado.")){
      select(copy.id);pick("");setResize(null);
    }
  }
  function openEditor(i,node){
    if(lock.current)return;
    const rect=node.getBoundingClientRect();
    select(i.id);pick("");if(i.kind==="table")setSettings(false);const board=svg.current.closest(".floorPaper");
    const bounds=board.getBoundingClientRect();
    setEditor({id:i.id,board,dockRight:rect.left+rect.width/2<=bounds.left+bounds.width/2});
  }
  function assign(id,tableId){try{persist(assignParty(w,id,tableId),"Asignación guardada.");pick("");}catch(e){tell(e.message);}}
  function move(i,x,y){x=Math.round(x);y=Math.round(y);const error=placementError({...i,x,y},room);if(error){tell(error+" Se conservó la posición anterior.");return;}persist({...w,floorPlan:[...items.filter(o=>o.id!==i.id),{...i,x,y}]},"Posición guardada.");}
  function outsideVenue(p){
    return !insideRoom(room,p.x,p.y);
  }
  async function removeItem(i){
    const guests=w.guests.map(g=>g.tableId===i.id?{...g,tableId:null}:g);
    if(await persist({...w,floorPlan:items.filter(o=>o.id!==i.id),guests},"Elemento retirado.")){
      select("");setResize(null);
    }
  }
  function rotateTable(table,angle){
    const changed={...table,angle};
    const [oldW,oldH]=footprint(table),[newW,newH]=footprint(changed);
    const margin=8;
    changed.x=clamp(table.x+(oldW-newW)/2,margin,W-newW-margin);
    changed.y=clamp(table.y+(oldH-newH)/2,margin,H-newH-margin);
    if(!fits(changed,room)){tell("No hay espacio para girar la mesa aquí. Muévela hacia el centro del salón.");return;}
    persist({...w,floorPlan:items.map(i=>i.id===table.id?changed:i)},"Orientación guardada.");
  }
  function resized(d,p){
    const [a,b]=size(d.i),[sx,sy]=d.corner;
    const [localX,localY]=rotationVector(p.x-d.p.x,p.y-d.p.y,-(d.i.angle||0));
    const dx=localX*sx,dy=localY*sy;
    const equal=["round","cocktail","square"].includes(d.i.shape);
    const limit=n=>Math.max(.1,Math.min(100,Math.round(n/unit*100)/100));
    const width=limit(a+(equal && Math.abs(dy)>Math.abs(dx)?dy:dx));
    const depth=equal?width:limit(b+dy);
    const changed={...d.i,dimensions:[width,depth]};
    const [oldW,oldH]=footprint(d.i),[newW,newH]=footprint(changed);
    const [cx,cy]=rotationVector(sx*(width*unit-a)/2,sy*(depth*unit-b)/2,d.i.angle||0);
    return {...changed,x:d.i.x+(oldW-newW)/2+cx,y:d.i.y+(oldH-newH)/2+cy};
  }
  function down(e,i,corner){
    if(busy||gesture.current||e.button!==0)return;
    e.stopPropagation();(i ? e.currentTarget.closest(".floorItem") : svg.current).setPointerCapture(e.pointerId);
    if(i){e.currentTarget.closest(".floorItem")?.focus({preventScroll:true});const p=point(e.clientX,e.clientY);setResize(null);gesture.current={i,p,corner,sx:e.clientX,sy:e.clientY};select(i.id);}
    else {
      select("");setResize(null);
      gesture.current={pan:true,p:point(e.clientX,e.clientY,svg.current),camera};
    }
  }
  function startRotation(e,i){
    e.stopPropagation();
    if(busy || gesture.current || e.button!==0 || !e.isPrimary)return;
    const [width,height]=footprint(i);
    const cx=i.x+width/2,cy=i.y+height/2;
    const p=point(e.clientX,e.clientY);
    gesture.current={rotate:true,i,cx,cy,id:e.pointerId,start:Math.atan2(p.y-cy,p.x-cx)};
    svg.current.setPointerCapture(e.pointerId);
    setResize(null);
  }
  function rotationAt(d,p){
    const delta=Math.atan2(p.y-d.cy,p.x-d.cx)-d.start;
    const angle=(Math.round((d.i.angle||0)+delta*180/Math.PI)+720)%360;
    const changed={...d.i,angle};
    const [width,height]=footprint(changed);
    return {...changed,x:d.cx-width/2,y:d.cy-height/2};
  }
  function motion(e){
    const d=gesture.current;if(!d)return;
    if(d.rotate){
      if(d.id!==e.pointerId)return;
      const changed=rotationAt(d,point(e.clientX,e.clientY));
      preview({...changed,blocked:!fits(changed,room)});return;
    }
    if(d.pan){const p=point(e.clientX,e.clientY,svg.current);view({...d.camera,x:d.camera.x+p.x-d.p.x,y:d.camera.y+p.y-d.p.y});}
    else if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>3 || d.moved){d.moved=true;const p=point(e.clientX,e.clientY);const candidate=d.corner?resized(d,p):{...d.i,x:d.i.x+p.x-d.p.x,y:d.i.y+p.y-d.p.y};preview({...candidate,outside:!d.corner && outsideVenue(p),blocked:!!placementError(candidate,room)});}
  }
  function up(e){
    const d=gesture.current;
    if(d?.rotate && d.id!==e.pointerId)return;
    gesture.current=null;preview(null);
    if(d?.rotate){
      const changed=rotationAt(d,point(e.clientX,e.clientY));
      if(changed.angle===(d.i.angle||0))return;
      if(!fits(changed,room)){tell("El elemento debe quedar dentro del salón.");return;}
      persist({...w,floorPlan:items.map(i=>i.id===changed.id?changed:i)},"Orientación guardada.");return;
    }
    if(!d?.i)return;
    if(d.moved){const p=point(e.clientX,e.clientY);if(d.corner){const changed=resized(d,p);saveSize(typeKey(d.i),changed.dimensions,changed);}else if(outsideVenue(p))removeItem(d.i);else move(d.i,d.i.x+p.x-d.p.x,d.i.y+p.y-d.p.y);}
    else if(picked && d.i.kind==="table")assign(picked,d.i.id);
  }
  function applySize(e){
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const width=Number(fields.get("width"));
    const dimensions=[width,resize.equal?width:Number(fields.get("depth"))];
    if(dimensions.some(n=>!Number.isFinite(n)||n<=0))return;
    saveSize(resize.key,dimensions);
  }
  function saveSize(key,dimensions,changed){
    const plan=items.map(i=>i.kind==="table" && typeKey(i)===key?(changed?.id===i.id?changed:{...i,dimensions}):i);
    for(const i of plan.filter(i=>i.kind==="table" && typeKey(i)===key)){
      const error=placementError(i,room);
      if(error){tell("Mesa "+i.number+": "+error+" Se conservaron las medidas anteriores.");return;}
    }
    persist({...w,floorPlan:plan,tableDimensions:{...w.tableDimensions,[key]:dimensions}},"Medidas del tipo de mesa guardadas.");
    setResize(null);
  }
  async function changeRoom(e){
    e.preventDefault();const r={...config};for(const k of ["width","depth","cutWidth","cutDepth"])r[k]=Number(r[k]);
    if(equalSides(r.shape)) r.depth=r.width;
    if(r.shape==="L" && (r.cutWidth>=r.width || r.cutDepth>=r.depth)){tell("El recorte debe ser menor que el ancho y el fondo.");return;}
    if(items.some(i=>!fits(i,r))){tell("Hay elementos fuera de ese contorno. Amplía las medidas o mueve los elementos hacia el centro.");return;}
    if(await persist({...w,seatingRoom:r},"Dimensiones guardadas.")){setConfig(null);view({zoom:1,x:0,y:0});}
  }
  function tile(key,label){
    const proto=paletteItem(key);
    const [x,y]=proto?size(proto):[32,32];
    return <button key={key} draggable={!!proto && !busy} onDragStart={e=>startDrag(e,{prototype:key})} disabled={busy || !proto} onClick={()=>add(key)}>
      <svg viewBox={`-10 -10 ${x+20} ${y+20}`} aria-hidden="true">{proto && <SymbolShape item={proto} mini/>}</svg>
      <span>{label}{!proto?<small>Elige de 1 a 999 lugares</small>:proto.kind==="table" && <small>{proto.capacity} lugares{proto.capacity>maxChairSymbols?" · Vista simplificada":""}</small>}</span><GripVertical size={12}/></button>;
  }
  return <section className="floorStudio" onKeyDown={editor ? undefined : clipboardShortcut}>
    {editor && item && editor.id===item.id && <FloorItemEditor key={item.id} item={item} event={w} room={room} anchor={editor} onPreview={setEditPreview}
      save={next=>persist(next,"Cambios guardados.")} close={()=>setEditor(null)}/>}
    <header><button onClick={onBack}>← Volver al evento</button><div><h2>Plano de mesas</h2><small>{room.width} × {room.depth} m · Salón {(roomShapes[room.shape] || roomShapes.rectangle).replace(/^./,c=>c.toLowerCase())}</small></div>
    <div className="floorZoom"><button aria-label="Reducir zoom" onClick={()=>zoom(1/1.25)}><Minus size={16}/></button><output>{Math.round(camera.zoom*100)}%</output><button aria-label="Aumentar zoom" onClick={()=>zoom(1.25)}><Plus size={16}/></button><button aria-label="Encajar plano" onClick={()=>view({zoom:1,x:0,y:0})}><Maximize size={16}/></button></div>
    {w.couple && <strong className="floorEventName" title={w.couple}>{w.couple}</strong>}
    </header>
    <div className="floorColumns"><aside className="floorPalette"><h3>Elementos</h3><p>Arrastra o toca para colocar.</p>
      <details open><summary>Mesas</summary><label>Lugares por mesa<input type="number" placeholder="Según la forma" min="1" max="999" value={cap} onChange={e=>setCap(e.target.value)}/></label>{tableTypes.map(([key,name])=>tile(key,"Mesa "+name.toLowerCase()))}</details>
      {Object.entries(groups).map(([name,list])=><details key={name}><summary>{name}</summary>{list.map(key=>tile(key,key))}</details>)}</aside>
    <div className="floorPaper"><svg ref={svg} className="floorCanvas" aria-label="Plano del salón" viewBox={`-24 -24 ${W+48} ${H+48}`}
      onPointerDown={e=>down(e)} onPointerMove={motion} onPointerUp={up} onLostPointerCapture={()=>{gesture.current=null;preview(null);}} onPointerCancel={()=>{gesture.current=null;preview(null);}}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();let d;try{d=JSON.parse(e.dataTransfer.getData(transfer));}catch{return;}if(d.prototype)add(d.prototype,point(e.clientX,e.clientY));if(d.party){const id=e.target.closest("[data-table]")?.dataset.table;if(id)assign(d.party,id);else tell("Suelta la invitación sobre una mesa.");}}}>
      <defs><pattern id="venue-meter-grid" width={unit/4} height={unit/4} patternUnits="userSpaceOnUse"><rect width={unit/4} height={unit/4} fill="#fffefa"/><circle cx="5" cy="5" r=".65" fill="#bacbbd"/></pattern></defs>
      <g ref={world} transform={`translate(${camera.x} ${camera.y}) scale(${camera.zoom})`}><g fill="url(#venue-meter-grid)" stroke="#879a89" strokeWidth="2">{room.shape==="circle" ? <circle cx={W/2} cy={H/2} r={W/2}/> : curvedRoom(room.shape) ? <ellipse cx={W/2} cy={H/2} rx={W/2} ry={H/2}/> : <polygon points={boundary(room)}/>}</g>
      {/* Keep the captured SVG node in place throughout the drag. */}
      {items.map(i=>{const draft=editor?.id===i.id && editPreview?.item.id===i.id ? editPreview : null;
        const pos=ghost?.id===i.id?ghost:(draft?.item || i);
        const [width,height]=size(pos),[boxW,boxH]=footprint(pos);
        return <g key={i.id} role="button" tabIndex="0" aria-label={i.name || (i.kind==="table"?"Mesa "+i.number:i.kind)} data-table={i.kind==="table"?i.id:undefined} className={"floorItem"+(selected===i.id?" chosen":"")+(ghost?.id===i.id && ghost.blocked?" blocked":"")}
        transform={`translate(${pos.x+boxW/2} ${pos.y+boxH/2}) rotate(${pos.angle||0}) translate(${-width/2} ${-height/2})`} onPointerDown={e=>down(e,i)} onDoubleClick={e=>openEditor(i,e.currentTarget)} onKeyDown={e=>{if(e.key==="F2"){e.preventDefault();openEditor(i,e.currentTarget);return;}if(e.key==="Enter"){select(i.id);if(picked&&i.kind==="table")assign(picked,i.id);}const step={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(step){e.preventDefault();move(i,i.x+step[0],i.y+step[1]);}}}><rect x="0" y="0" width={width} height={height} fill="transparent"/><SymbolShape item={pos} used={draft?.seats ?? occupied(w,i.id)}/>
        {selected===i.id && <g transform={`translate(${width/2} 0)`} style={{cursor:"grab"}} onPointerDown={e=>startRotation(e,i)}>
          <title>Arrastra para girar</title><line y1="0" y2="-13" stroke="#326a50" pointerEvents="none"/>
          <circle cy="-21" r="11" fill="transparent"/>
          <g transform="translate(0 -21)" pointerEvents="none" fill="none" stroke="#326a50" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 6 -2 A 6.4 6.4 0 1 0 5 4"/><path d="M 6 -7 L 6 -2 L 1 -2"/>
          </g>
        </g>}
        {selected===i.id && i.kind==="table" && [[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sy])=>{
          return <g key={sx+","+sy} className="floorHandle" style={{cursor:sx===sy?"nwse-resize":"nesw-resize"}} transform={`translate(${sx<0?0:width} ${sy<0?0:height})`} onPointerDown={e=>down(e,i,[sx,sy])}><rect x="-6" y="-6" width="12" height="12" fill="transparent"/><rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx=".8" fill="white" stroke="#326a50"/></g>;
        })}</g>;})}</g></svg>
      <div className="floorCaption">{gesture.current?.rotate && ghost ? `Giro: ${ghost.angle}°` : ghost?.outside?"Suelta para retirar del plano":ghost?.dimensions && gesture.current?.corner?"Suelta para aplicar las medidas a todas las mesas de este tipo.":items.some(i=>i.kind==="table" && i.capacity>maxChairSymbols)?`Vista simplificada: las mesas de más de ${maxChairSymbols} lugares muestran ${maxChairSymbols} sillas. El contador indica la ocupación real.`:"Arrastra fuera del salón para retirar un elemento."}</div></div>
    <aside className="floorGuests"><div className="floorSwitch"><button aria-pressed={!settings} onClick={()=>setSettings(false)}>Invitados</button><button aria-pressed={settings} onClick={()=>setSettings(true)}>Ajustes</button></div>{settings?<div className="floorInspector"><h3>Plano del salón</h3><div><button onClick={()=>{tell("");setConfig(config?null:{...room});}}>Medidas del salón</button><button disabled={busy||all.length<2} onClick={()=>{try{persist({...w,floorPlan:align(items,room)},"Mesas alineadas por filas.");}catch(e){tell(e.message);}}}>Autoalinear</button><button disabled={busy||all.length<2} onClick={()=>persist(renumber(w),"Mesas renumeradas.")}>Renumerar</button><button disabled={busy||!items.length} onClick={resetLayout}>Restablecer plano</button></div>    {config && <form className="floorConfig" onSubmit={changeRoom}><label>Contorno<Choice renderLabel={outlineLabel} value={config.shape} onChange={e=>setConfig({...config,shape:e.target.value})}>{Object.entries(roomShapes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</Choice></label>
      {Object.entries({width:config.shape==="circle"?"Diámetro (m)":config.shape==="square"?"Lado (m)":"Ancho (m)",...(!equalSides(config.shape) && {depth:"Fondo (m)"}),...(config.shape==="L" && {cutWidth:"Ancho del recorte (m)",cutDepth:"Fondo del recorte (m)"})}).map(([key,label])=><label key={key}>{label}<input type="number" required min=".1" max="500" step=".1" value={config[key]} onChange={e=>setConfig({...config,[key]:e.target.value})}/></label>)}<button disabled={busy}>Aplicar medidas</button>{notice && <small>{notice}</small>}</form>}
<h3>Selección</h3>{item?<><strong>{item.kind==="table"?"Mesa "+item.number:item.kind}</strong>{item.kind==="table" && <label>Orientación de la mesa
      <Choice disabled={busy} value={item.angle||0} onChange={e=>rotateTable(item,Number(e.target.value))}>
        {item.angle%15>0 && <option value={item.angle}>{item.angle}°</option>}
        {Array.from({length:24},(_,i)=><option key={i} value={i*15}>{i*15}°</option>)}
      </Choice></label>}{item.kind==="table" && <button onClick={()=>setResize({key:typeKey(item),name:tableTypes.find(t=>t[0]===item.shape)?.[1]||"Mesa",capacity:item.capacity,equal:["round","square","cocktail"].includes(item.shape),round:item.shape!=="square",dims:size(item).map(n=>Number((n/unit).toFixed(2)))})}>Medidas de este tipo</button>}<button disabled={busy} onClick={()=>removeItem(item)}>Retirar</button></>:<small>Selecciona una mesa o un elemento del plano.</small>}    {resize && <form key={resize.key} className="floorConfig" onSubmit={applySize}><strong>{resize.name} · {resize.capacity} lugares</strong>
      {(resize.equal?[resize.round?"Diámetro (m)":"Lado (m)"]:["Largo (m)","Fondo (m)"]).map((label,index)=><label key={label}>{label}<input type="number" required min=".1" max="100" step=".01" name={index===0?"width":"depth"} defaultValue={resize.dims[index]}/></label>)}
      <button disabled={busy}>Aplicar a todas las de este tipo</button><button type="button" onClick={()=>setResize(null)}>Cancelar</button></form>}
</div>:<><SeatReview event={w} save={save}/><p>{w.guests.filter(g=>g.tableId).length} asignados · {w.guests.filter(g=>!g.tableId).length} sin asignar</p><input placeholder="Buscar invitado" aria-label="Buscar invitado" value={search} onChange={e=>find(e.target.value)}/>
      <Choice value={filter} onChange={e=>setFilter(e.target.value)}>{["Todos","Sin asignar","Asignados"].map(v=><option key={v}>{v}</option>)}</Choice>
      {picked && <button onClick={()=>assign(picked,"")}>Dejar sin mesa</button>}
      {w.guests.filter(g=>g.name.toLowerCase().includes(search.toLowerCase()) && (filter==="Todos"||(filter==="Asignados")===!!g.tableId)).map(g=><button key={g.id} draggable onDragStart={e=>startDrag(e,{party:g.id})} aria-pressed={picked===g.id} onClick={()=>{pick(picked===g.id?"":g.id);tell("Toca una mesa para asignar esta invitación.");}}><Users size={16}/><span>{g.name}<small>{all.find(i=>i.id===g.tableId)?"Mesa "+all.find(i=>i.id===g.tableId).number:"Sin asignar"} · {partySize(g)} lugares</small></span></button>)}</>}</aside></div>
    <p className="floorNotice" role="status">{notice}</p></section>;
}
