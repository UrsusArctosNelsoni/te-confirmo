import Choice from "./Choice.jsx";
import React, {useState} from "react";
import { ArrowUpRight, CalendarDays, CircleAlert, Plus } from "lucide-react";
import {dateLabel} from "./model.js";
import {eventSummary,eventTypes,mexicoDate} from "./portfolio.js";
import "./planner-dashboard.css";

export default function PlannerDashboard({events,open,create,refresh,filter,setFilter}) {
  const [type,setType]=useState(""), [search,setSearch]=useState("");
  const summaries=events.map(e=>eventSummary(e,mexicoDate())).sort((a,b)=>a.days-b.days);
  const attention=summaries.filter(s=>s.status==="Requiere atención");
  const statuses=["Todos","Requiere atención","En curso","Finalizado"];
  const visible=summaries.filter(({event,status})=>(filter==="Todos"||filter===status) &&
    (!type || (event.eventType||"Boda")===type) &&
    (event.couple+" "+(event.venue||"")).toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es")));
  function timing(s) {
    if (s.days===0) return "El evento es hoy.";
    if (s.days<=7) return "El evento es en "+s.days+(s.days===1?" día.":" días.");
    if (s.deadline<0) return "El plazo de confirmación ya cerró.";
    if (s.deadline===0) return "Hoy cierra la confirmación.";
    return s.deadline<=7 ? "El cierre de RSVP es en "+s.deadline+" días." : "";
  }
  return <section className="portfolio">
    <div className="portfolioHead"><div><small>Panel del organizador</small><h1>Mis eventos</h1></div>
      <button className="primary" onClick={create}><Plus size={17}/> Nuevo evento</button></div>
    <div className="portfolioStats">{statuses.map((s,i)=><button key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>
      <span>{["Total de eventos","Requieren atención","En curso","Finalizados"][i]}</span><strong>{i?summaries.filter(e=>e.status===s).length:summaries.length}</strong></button>)}</div>
    {!!attention.length && <section className="portfolioAlerts"><h2><CircleAlert size={20}/> Atención pendiente</h2>{attention.map(s=>
      <button key={s.event.id} onClick={()=>open(s.event.id)}><span><b>{s.event.couple}</b> · {timing(s)} {s.waiting} lugares por confirmar en {s.contacts} invitaciones.{s.reviews>0 && " Respuestas por revisar: "+s.reviews+"."}</span><ArrowUpRight size={17}/></button>)}</section>}
    <section className="panel"><div className="sectionTop"><h2>Eventos</h2><button onClick={refresh}>Actualizar</button></div>
      <div className="portfolioFilters"><input aria-label="Buscar evento" placeholder="Buscar evento o sede" value={search} onChange={e=>setSearch(e.target.value)}/>
        <Choice aria-label="Tipo de evento" value={type} onChange={e=>setType(e.target.value)}><option value="">Todos los tipos</option>{eventTypes.map(t=><option key={t}>{t}</option>)}</Choice></div>
      {visible.map(({event:e,status,confirmed,waiting})=><button key={e.id} className="portfolioRow" onClick={()=>open(e.id)}>
        <span><small>{e.eventType||"Boda"}</small><strong>{e.couple}</strong><small><CalendarDays size={13}/> {dateLabel(e.date)}{e.venue && " · "+e.venue}</small></span>
        <span><b>{confirmed}</b> lugares confirmados<br/>{waiting} por confirmar</span><span className="portfolioState">{status}</span><ArrowUpRight size={17}/></button>)}
      {!visible.length && <p>{events.length?"No hay eventos con estos filtros.":"Crea tu primer evento para administrar sus invitaciones."}</p>}
    </section></section>;
}
