import Choice from "./Choice.jsx";
import React, {useEffect, useRef, useState} from "react";
import {LayoutGrid, GitBranch, LayoutDashboard, CircleAlert, CalendarDays, CircleCheck, Plus, Users, Layers, MessageCircle, Settings2, UserRound, PanelLeftClose, PanelLeftOpen, Menu, X} from "lucide-react";
import "./planner-sidebar.css";

const portfolio = [
  ["Todos","Mis eventos",LayoutDashboard],["Requiere atención","Requieren atención",CircleAlert],
  ["En curso","En curso",CalendarDays],["Finalizado","Finalizados",CircleCheck]
];
const tabs = [["Invitados",Users],["Plano de mesas",LayoutGrid],["Plantillas",Layers],["Flujo de mensajes",GitBranch],["Mensajes",MessageCircle]];

export default function PlannerSidebar({events,event,overview,filter,tab,showPortfolio,showTab,chooseEvent,create,settings,profile}) {
  const [compact,setCompact] = useState(()=>{try{return localStorage.getItem("tc.planner.compact")==="1";}catch{return false;}});
  const dialog=useRef(null);
  useEffect(()=>{
    const query=window.matchMedia("(min-width: 901px)");
    const resize=()=>{if(query.matches && dialog.current?.open) dialog.current.close();};
    query.addEventListener("change",resize);
    return ()=>query.removeEventListener("change",resize);
  },[]);
  function toggle(){
    setCompact(!compact);
    try{localStorage.setItem("tc.planner.compact",compact?"0":"1");}catch{}
  }
  function navigation(mobile){
    const collapsed=!mobile && compact;
    function go(action){if(mobile) dialog.current.close();action();}
    function item(label,Icon,action,active=false,disabled=false){
      return <button type="button" key={label} className="psItem" aria-label={label} title={collapsed?label:undefined}
        aria-current={active?"page":undefined} disabled={disabled} onClick={()=>go(action)}>
        <Icon size={18} aria-hidden="true"/><span>{label}</span></button>;
    }
    return <><div className="psTop"><strong>Espacio de planner</strong><button type="button"
      aria-label={mobile?"Cerrar menú":compact?"Expandir menú":"Contraer menú"} title={mobile?"Cerrar menú":compact?"Expandir menú":"Contraer menú"}
      aria-expanded={mobile || !compact} onClick={mobile?()=>dialog.current.close():toggle}>
      {mobile?<X size={18}/>:compact?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button></div>
      <nav aria-label="Navegación del planner"><div className="psGroup">{portfolio.map(([key,label,Icon])=>item(label,Icon,()=>showPortfolio(key),overview && filter===key))}
      {item("Nuevo evento",Plus,create)}</div>
      <div className="psGroup">{collapsed?item("Seleccionar evento",CalendarDays,toggle,false,!events.length):
        <label>Evento seleccionado<Choice value={event?.id || ""} disabled={!events.length} onChange={e=>go(()=>chooseEvent(e.target.value))}>
          {!events.length && <option value="">Sin eventos</option>}{events.map(e=><option key={e.id} value={e.id}>{e.couple}</option>)}</Choice></label>}
        {tabs.map(([label,Icon])=>item(label,Icon,()=>showTab(label),!overview && tab===label,!event))}
        {item("Datos del evento",Settings2,settings,false,!event)}</div>
      <div className="psGroup">{item("Mi perfil",UserRound,profile)}</div></nav></>;
  }
  return <><aside className={"psDesktop psPanel"+(compact?" psCompact":"")}>{navigation(false)}</aside>
    <div className="psMobile"><button type="button" onClick={()=>dialog.current.showModal()} aria-haspopup="dialog"><Menu size={18}/> Menú del planner</button></div>
    <dialog ref={dialog} aria-label="Menú del planner" className="psDrawer psPanel" onClick={e=>{if(e.target===dialog.current && e.clientX>dialog.current.getBoundingClientRect().right)dialog.current.close();}}>{navigation(true)}</dialog></>;
}
