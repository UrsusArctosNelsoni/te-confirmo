import BannerPhoto from "./BannerPhoto.jsx";
import DateField from "./DateField.jsx";
import EventLogistics from "./EventLogistics.jsx";
import React, {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, Heart, Sparkles, Flower2, Cake, Utensils, Mic, CalendarDays, Upload} from "lucide-react";
import {eventTypes, dayOffset, mexicoDate} from "./portfolio.js";
import {fresh, dateLabel} from "./model.js";
import EventLocation from "./EventLocation.jsx";
import "./event-setup.css";

const icons = [Heart, Sparkles, Flower2, Cake, Utensils, Mic, CalendarDays];
const steps = ["Ocasión","Detalles","Invitados"];
export default function EventSetup({save,finish,back,Dialog}) {
  const [event,setEvent]=useState(fresh), [step,setStep]=useState(0), [lead,setLead]=useState(7);
  const [busy,setBusy]=useState(false), [error,setError]=useState("");
  const heading=useRef(null), saving=useRef(false);
  const today=mexicoDate();
  const deadline=event.date ? [today,dayOffset(event.date,-lead)].sort().at(-1) : "";
  useEffect(()=>{heading.current?.focus();},[step]);
  function details(e){
    e.preventDefault();
    if (!event.couple.trim() || !event.date || event.date<today) {
      setError("Escribe el nombre y elige una fecha a partir de hoy.");return;
    }
    setError("");setStep(2);
  }
  async function create(importNow){
    if(saving.current) return;
    saving.current=true;setBusy(true);setError("");
    try {
      if(await save({...event,couple:event.couple.trim(),venue:event.venue.trim(),deadline})){
        finish(importNow);
      }else setError("No se pudo guardar el evento. Tus datos siguen aquí para volver a intentarlo.");
    }finally{saving.current=false;setBusy(false);}
  }
  return <main className="tcSetup"><ol aria-label="Progreso">{steps.map((label,i)=><li key={label} aria-current={step===i?"step":undefined} className={i<=step?"reached":""}>{label}</li>)}</ol>
    <section><h1 ref={heading} tabIndex={-1}>{["¿Qué vas a organizar?","Los datos de tu evento","¿Tienes tu lista de invitados?"][step]}</h1>
    {step===0 && <div className="tcOccasions">{eventTypes.map((type,i)=>{const Icon=icons[i]||CalendarDays;return <button key={type} aria-pressed={event.eventType===type}
      onClick={()=>{setEvent({...event,eventType:type});setStep(1);}}><Icon size={24}/>{type}</button>;})}</div>}
    {step===1 && <form onSubmit={details}><label>{event.eventType==="Boda"?"Nombres de la pareja":"Nombre del evento"}<input required value={event.couple} placeholder={event.eventType==="Boda"?"Ej. Sofía y Santiago":"Ej. Los quince de Valentina"} onChange={e=>setEvent({...event,couple:e.target.value})}/></label>
      <div className="eventDateRow"><label>Fecha del evento<DateField required min={today} value={event.date} onChange={e=>setEvent({...event,date:e.target.value})}/></label>
      <fieldset><legend>Cierre de confirmaciones</legend><div>{[3,7,14].map(n=><button key={n} type="button" aria-pressed={lead===n} onClick={()=>setLead(n)}>{n} días antes</button>)}</div>
      {deadline && <small>Recibe respuestas hasta el {dateLabel(deadline)}.</small>}</fieldset></div>
      <details><summary>Agregar ubicación (opcional)</summary><EventLocation value={event} change={setEvent}/></details>
      <BannerPhoto setup event={event} Dialog={Dialog} notify={setError} savePhoto={(bannerPhoto,bannerCrop)=>{setEvent(prev=>({...prev,bannerPhoto,bannerCrop}));return true;}}/>
      <EventLogistics event={event} change={setEvent}/>
      <button className="primary" type="submit">Continuar <ArrowRight size={16}/></button></form>}
    {step===2 && <><p className="tcEventSummary"><strong>{event.couple}</strong> · {dateLabel(event.date)}</p><p>Importa tu archivo de Excel, CSV o Google Sheets. También puedes agregar invitados después desde tu panel.</p>
      <div className="tcFinish"><button disabled={busy} className="primary" onClick={()=>create(true)}><Upload size={17}/> Importar lista</button>
      <button disabled={busy} onClick={()=>create(false)}>Hacerlo después <ArrowRight size={16}/></button></div></>}
    {error && <p role="alert">{error}</p>}
    <button type="button" className="tcBack" disabled={busy} onClick={()=>{setError("");if(step)setStep(step-1);else back();}}><ArrowLeft size={15}/> Volver</button>
    </section></main>;
}
