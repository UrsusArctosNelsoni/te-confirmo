import React, {useId,useRef,useState} from "react";
import {CalendarDays,ChevronLeft,ChevronRight} from "lucide-react";
import Choice from "./Choice.jsx";

const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat("es-MX",{month:"long"}).format(new Date(2020,i,1)));
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const parse=value=>new Date(value+"T12:00:00");
const label=new Intl.DateTimeFormat("es-MX",{day:"numeric",month:"long",year:"numeric"});

export default function DateField({value="",min,max,onChange,required,disabled,...props}) {
  const trigger=useRef(null),panel=useRef(null),id=useId();
  const [month,setMonth]=useState(new Date()),[open,setOpen]=useState(false);
  const year=month.getFullYear(),m=month.getMonth();
  const first=new Date(year,m,1),last=new Date(year,m+1,0);
  const selectable=day=>(!min||day>=min)&&(!max||day<=max);
  const start=min?parse(min).getFullYear():Math.min(year,new Date().getFullYear()-100);
  const end=max?parse(max).getFullYear():Math.max(year,new Date().getFullYear()+100);
  function changeMonth(y,n){
    const target=iso(new Date(y,n,1));
    const bounded=min && target<min?min:max && target>max?max:target;
    setMonth(parse(bounded));
  }
  function show(){
    const today=iso(new Date());
    const initial=value || (min && today<min?min:max && today>max?max:today);
    setMonth(parse(initial));
    const r=trigger.current.getBoundingClientRect(),el=panel.current;
    el.style.left=Math.max(8,Math.min(r.left,innerWidth-320))+"px";
    el.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-360))+"px";
    el.showPopover(); setOpen(true);
    requestAnimationFrame(()=>el.querySelector('[aria-pressed="true"],.tcDays button:not(:disabled)')?.focus());
  }
  function pick(next){onChange({target:{value:next}});panel.current.hidePopover();trigger.current.focus();}
  return <span className="tcDate">
    <button type="button" ref={trigger} {...props} disabled={disabled} className="tcChoice" aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      onClick={()=>open?panel.current.hidePopover():show()}><span>{value?label.format(parse(value)):"Seleccionar fecha"}</span><CalendarDays size={17}/></button>
    <input type="date" tabIndex={-1} aria-hidden="true" className="tcValidation" disabled={disabled} required={required} min={min} max={max} value={value||""} onChange={()=>{}} onInvalid={e=>{e.preventDefault();show();}}/>
    <span id={id} ref={panel} popover="auto" role="dialog" aria-label={props["aria-label"]||"Elegir fecha"} className="tcCalendar" onToggle={e=>setOpen(e.currentTarget.matches(":popover-open"))}>
      <span className="tcMonths">
        <button type="button" aria-label="Mes anterior" disabled={min && iso(first)<=min} onClick={()=>changeMonth(year,m-1)}><ChevronLeft size={16}/></button>
        <Choice aria-label="Mes" value={m} onChange={e=>changeMonth(year,Number(e.target.value))}>{months.map((name,i)=><option key={name} value={i}>{name}</option>)}</Choice>
        <Choice aria-label="Año" value={year} onChange={e=>changeMonth(Number(e.target.value),m)}>{Array.from({length:end-start+1},(_,i)=><option key={i}>{start+i}</option>)}</Choice>
        <button type="button" aria-label="Mes siguiente" disabled={max && iso(last)>=max} onClick={()=>changeMonth(year,m+1)}><ChevronRight size={16}/></button>
      </span>
      <span className="tcDays">{["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(d=><small key={d}>{d}</small>)}
        {Array.from({length:(first.getDay()+6)%7},(_,i)=><span key={"blank"+i}/>)}
        {Array.from({length:last.getDate()},(_,i)=>{const day=new Date(year,m,i+1),key=iso(day);
          return <button type="button" key={key} aria-label={label.format(day)} aria-pressed={key===value} disabled={!selectable(key)} onClick={()=>pick(key)}>{i+1}</button>;
        })}
      </span>
      {!required && value && <button type="button" onClick={()=>pick("")}>Borrar fecha</button>}
    </span>
  </span>;
}
