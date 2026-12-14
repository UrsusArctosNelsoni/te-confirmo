import Choice from "./Choice.jsx";
import React,{useState} from "react";
import {detailFields,eventDefaults} from "./event-details.js";
import {clockParts,clockText} from "./event-time.js";
import "./event-logistics.css";

const empty={hour:"",minute:"",period:""};
const hours=Array.from({length:12},(_,i)=>String(i+1));
const minutes=Array.from({length:60},(_,i)=>String(i).padStart(2,"0"));
const placeholders={iglesia:"Ej. Parroquia de San José",direccion_iglesia:"Calle, número y ciudad",recinto:"Ej. Hacienda Santa Rosa",salida:"Ej. Atrio de la iglesia",mapa:"https://…"};

function TimeField({label,value,onChange}) {
  const [draft,setDraft]=useState(null);
  const time=draft?.source===value ? draft.parts : clockParts(value) || empty;
  function select(key,part) {
    const next=part ? {...time,[key]:part} : empty;
    const text=clockText(next);
    setDraft({source:text,parts:next});
    onChange(text);
  }
  const started=!!(time.hour || time.minute || time.period);
  return <fieldset className="eventClock"><legend>{label}</legend><div>
    {[["hour","Hora",hours],["minute","Minutos",minutes],["period","AM/PM",["AM","PM"]]].map(([key,title,options])=>
      <Choice key={key} aria-label={label+" · "+title} value={time[key]} required={started} onChange={e=>select(key,e.target.value)}>
        <option value="">{title}</option>{options.map(v=><option key={v} value={v}>{v}</option>)}
      </Choice>)}</div>
    {value && !clockParts(value) && <small>Hora guardada: {value}</small>}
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
