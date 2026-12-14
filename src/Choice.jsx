import React,{Children,useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {ChevronDown,Check} from "lucide-react";
import "./choice.css";
const fold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export default function Choice({children,value,onChange,disabled,renderLabel,triggerLabel,menuWidth,required,className="",placeholder="Seleccionar",...props}){
  const ref=useRef(null),popup=useRef(null),search=useRef(null),id=useId();
  const [open,setOpen]=useState(false),[query,setQuery]=useState(""),[pos,setPos]=useState(null),[idx,setIdx]=useState(0);
  const options=Children.toArray(children).filter(React.isValidElement).map(el=>{
    const label=Children.toArray(el.props.children).join("");
    return {label,value:String(el.props.value??label),disabled:el.props.disabled};
  });
  const selected=options.find(o=>o.value===String(value));
  const matches=options.filter(o=>fold(o.label).includes(fold(query)));
  function show(){setQuery("");setIdx(Math.max(0,options.findIndex(o=>o===selected)));setOpen(true);}
  function close(){setOpen(false);ref.current?.focus();}
  function pick(o){if(!o||o.disabled)return;onChange?.({target:{value:o.value}});close();}
  useLayoutEffect(()=>{
    if(!open)return;
    function place(){const r=ref.current.getBoundingClientRect(),below=innerHeight-r.bottom-8,above=r.top-8;
      const up=below<190&&above>below;
      setPos({left:Math.max(4,Math.min(r.left,innerWidth-Math.max(r.width,menuWidth||0)-4)),width:Math.min(innerWidth-8,Math.max(r.width,menuWidth||0)),maxHeight:Math.max(90,Math.min(310,up?above:below)),...(up?{bottom:innerHeight-r.top+3}:{top:r.bottom+3})});}
    place();window.addEventListener("resize",place);window.addEventListener("scroll",place,true);
    return ()=>{window.removeEventListener("resize",place);window.removeEventListener("scroll",place,true);};
  },[open]);
  useEffect(()=>{if(open&&pos)(search.current||popup.current)?.focus();},[open,!!pos]);
  useEffect(()=>{if(!open)return;const outside=e=>{if(!ref.current?.contains(e.target)&&!popup.current?.contains(e.target))setOpen(false);};
    document.addEventListener("pointerdown",outside);document.addEventListener("focusin",outside);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);};},[open]);
  useEffect(()=>{if(open)document.getElementById(id+"-"+idx)?.scrollIntoView({block:"nearest"});},[open,idx,query]);
  function keys(e){
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();}
    if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)){e.preventDefault();setIdx(i=>e.key==="Home"?0:e.key==="End"?matches.length-1:Math.max(0,Math.min(matches.length-1,i+(e.key==="ArrowDown"?1:-1))));}
    if(e.key==="Enter"){e.preventDefault();pick(matches[idx]);}
    if(e.key==="Tab"){close();}
  }
  return <><button type="button" ref={ref} {...props} className={"tcChoice "+className} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} disabled={disabled}
    onClick={()=>open?close():show()} onKeyDown={e=>{if(e.key==="ArrowDown"){e.preventDefault();show();}}}><span>{triggerLabel ?? (selected ? (renderLabel ? renderLabel(selected) : selected.label) : placeholder)}</span><ChevronDown size={15}/></button>
    {required && <input className="tcValidation" aria-hidden="true" tabIndex={-1} value={value??""} required onChange={()=>{}} onInvalid={e=>{e.preventDefault();ref.current?.focus();show();}}/>}
    {open&&pos&&createPortal(<div ref={popup} className="tcMenu" style={pos} onKeyDown={keys} tabIndex={-1}>
      {options.length>9 && <input ref={search} autoComplete="off" aria-label="Buscar opción" placeholder="Buscar…" value={query} onChange={e=>{setQuery(e.target.value);setIdx(0);}}/>}
      <div role="listbox" id={id} aria-label={props["aria-label"]||"Opciones"}>{matches.map((o,i)=><button key={o.value+"-"+i} id={id+"-"+i} role="option" aria-selected={o.value===String(value)}
        type="button" tabIndex={-1} disabled={o.disabled} className={idx===i?"focused":""} onClick={()=>pick(o)}>{renderLabel ? renderLabel(o) : o.label}{o.value===String(value)&&<Check size={14}/>}</button>)}
        {!matches.length&&<small>Sin coincidencias</small>}</div></div>,ref.current.closest("[popover],.inlineGuestEdit,dialog[open]")||document.body)}</>;
}
