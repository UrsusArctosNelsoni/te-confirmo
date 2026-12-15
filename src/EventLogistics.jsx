import React,{useId,useRef,useState} from "react";
import {Clock} from "lucide-react";
import {detailFields,eventDefaults} from "./event-details.js";
import {clockParts,clockText} from "./event-time.js";
import "./event-logistics.css";

const initialTime={hour:"12",minute:"00",period:"PM"};
const hours=Array.from({length:12},(_,i)=>String(i+1));
const minutes=Array.from({length:60},(_,i)=>String(i).padStart(2,"0"));
const placeholders={iglesia:"Ej. Parroquia de San José",direccion_iglesia:"Calle, número y ciudad",recinto:"Ej. Hacienda Santa Rosa",salida:"Ej. Atrio de la iglesia",mapa:"https://…"};

function TimeField({label,value,onChange}) {
  const id=useId(), trigger=useRef(null), panel=useRef(null);
  const [draft,setDraft]=useState(initialTime);
  const [open,setOpen]=useState(false);
  function show() {
    setDraft(clockParts(value) || initialTime);
    const el=panel.current, rect=trigger.current.getBoundingClientRect();
    el.showPopover();
    el.style.left=Math.max(8,Math.min(rect.left,innerWidth-el.offsetWidth-8))+"px";
    el.style.top=Math.max(8,Math.min(rect.bottom+4,innerHeight-el.offsetHeight-8))+"px";
    requestAnimationFrame(()=>{
      for(const input of el.querySelectorAll("input:checked")){
        const list=input.closest(".eventClockOptions");
        list.scrollTop=input.parentElement.offsetTop;
      }
      el.querySelector("input:checked")?.focus({preventScroll:true});
    });
  }
  function finish(text) {
    onChange(text);
    panel.current.hidePopover();
    trigger.current.focus();
  }
  return <fieldset className="eventClock"><legend>{label}</legend>
    <button className="tcChoice" type="button" ref={trigger} aria-label={label+" · "+(value || "Seleccionar hora")}
      aria-expanded={open} aria-controls={id} aria-haspopup="dialog"
      onClick={()=>panel.current.matches(":popover-open")?panel.current.hidePopover():show()}>
      <span>{value || "Seleccionar hora"}</span><Clock size={18} aria-hidden="true"/>
    </button>
    <div className="eventClockPanel" ref={panel} id={id} popover="auto" role="dialog" aria-label={label}
      onToggle={e=>setOpen(e.currentTarget.matches(":popover-open"))}>
      <strong>{clockText(draft)}</strong>
      <div className="eventClockColumns">
        {[["hour","Hora",hours],["minute","Minutos",minutes],["period","Periodo",["AM","PM"]]].map(([key,title,options])=>
          <fieldset key={key}><legend>{title}</legend><div className="eventClockOptions">
            {options.map(part=><label key={part}><input type="radio" name={id+key} value={part}
              checked={draft[key]===part} onChange={()=>setDraft({...draft,[key]:part})}/><span>{part}</span></label>)}
          </div></fieldset>)}
      </div>
      <footer><button type="button" disabled={!value} onClick={()=>finish("")}>Borrar</button>
        <button type="button" className="primary" onClick={()=>finish(clockText(draft))}>Listo</button></footer>
    </div>
  </fieldset>;
}

export function LogisticsField({field,value="",onChange}) {
  const label=detailFields[field];
  return field.startsWith("hora_")?<TimeField label={label} value={value} onChange={onChange}/>:
    <label>{label}<input type={field==="mapa"?"url":"text"} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholders[field]}/></label>;
}

export default function EventLogistics({event,change}) {
  const values=eventDefaults(event);
  return <details className="eventLogistics"><summary>Ceremonia, recepción y transporte (opcional)</summary>
    <div className="formGrid">{Object.keys(detailFields).map(key=><LogisticsField key={key} field={key} value={values[key]}
      onChange={value=>change({...event,logisticsFields:{...event.logisticsFields,[key]:value}})}/>)}
      <label>Indicaciones de transporte<textarea value={event.arrivalTransport || ""} onChange={e=>change({...event,arrivalTransport:e.target.value})}/></label>
      <label>Recomendaciones<textarea value={event.arrivalTips || ""} onChange={e=>change({...event,arrivalTips:e.target.value})}/></label>
    </div></details>;
}
