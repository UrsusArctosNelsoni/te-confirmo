import React, { useState } from "react";
import { ArrowDown, ArrowRight, Check, ChevronDown, Flower2, ListChecks, Menu, MessageCircle, Sheet, X } from "lucide-react";
import { eventExamples } from "./events.js";
import PhoneDemo from "./PhoneDemo.jsx";
import "./marketing-v2.css";

const tiers = [100, 200, 300, 400, 500];
const audiences = {
  planner: {
    title: "Cada evento, con su propia lista.",
    description: "Cambia de boda desde tu panel. Consulta quién confirmó, cuántos lugares usará y qué necesita para asistir. Cuando te pidan el corte para el banquete, exporta la lista para abrirla en Excel.",
    heading: "Boda de María y Andrés",
    rows: [["Familia Torres", "2 de 3", "Confirmado"], ["Ana Sofía", "1 de 1", "Confirmado"], ["Diego y Camila", "—", "Pendiente"]],
  },
  family: {
    title: "Todo tu evento en una sola vista.",
    description: "Si organizas tu boda, los XV de tu hija o un cumpleaños familiar, una lista compartida en tantos chats se vuelve difícil de seguir. Reúne las respuestas en tu panel y consulta los lugares que ya están confirmados.",
    heading: "Los XV de Renata",
    rows: [["Familia Luna", "3 de 4", "Confirmado"], ["Tía Lucía", "1 de 1", "Confirmado"], ["Sofía y Ana", "—", "Pendiente"]],
  },
};
const steps = [
  [Sheet, "Importa tu lista", "Sube tu Excel o importa desde Google Sheets. Revisa nombres, teléfonos y los lugares reservados para cada familia."],
  [MessageCircle, "Prepara los mensajes", "Elige una invitación, agrega una imagen o un PDF y mira cómo la recibirá cada invitado. Define tus seguimientos."],
  [ListChecks, "Cierra el número de lugares", "Consulta confirmaciones parciales, pendientes y necesidades de traslado o alimentación. Exporta el corte cuando lo necesites."],
];

function Brand() {
  return <span className="mv-brand"><Flower2 size={25} strokeWidth={1.55} aria-hidden="true"/>Te Confirmo<span>.</span></span>;
}

export default function MarketingV2({ enter, account }) {
  const [role, setRole] = useState("planner");
  const [menu, setMenu] = useState(false);
  const [event, setEvent] = useState(eventExamples[0]);
  const [contacts, setContacts] = useState("180");
  const count = Number(contacts);
  const validCount = Number.isSafeInteger(count) && count > 0;
  const recommended = validCount ? tiers.find(t => count <= t) || 500 : null;
  const tierLabel = t => t === 500 ? "500+" : String(t);
  const audience = audiences[role];
  return <div className="mv-page" id="inicio">
    <header className="mv-header"><div className="mv-shell mv-navwrap">
      <a className="mv-brandlink" href="#inicio" aria-label="Te Confirmo, inicio"><Brand/></a>
      <nav className={'mv-navlinks' + (menu ? ' is-open' : '')} id="mv-links" aria-label="Secciones de la página">
        {[["Cómo funciona","proceso"],["Para quién","personas"],["Paquetes","paquetes"]].map(([label,id])=><a key={id} href={'#'+id} onClick={()=>setMenu(false)}>{label}</a>)}
      </nav>
      <div className="mv-head-actions"><button type="button" className="mv-login" onClick={account}>Iniciar sesión</button><button type="button" className="mv-primary mv-signup" onClick={enter}>Crear cuenta <ArrowRight size={15}/></button><button type="button" className="mv-menu" aria-controls="mv-links" aria-expanded={menu} aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={()=>setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button></div>
    </div></header>
    <main className="mv-main">
      <section className="mv-shell mv-hero" aria-labelledby="mv-title">
        <div className="mv-hero-copy">
          <p className="mv-kicker"><span className="mv-hairline"/>Confirmaciones por WhatsApp</p>
          <h1 id="mv-title">{event.lead}<br/><em>{event.accent}</em></h1>
          <p className="mv-intro">{event.intro}</p>
          <div className="mv-actions"><button className="mv-primary" onClick={enter}>Crear mi cuenta <ArrowRight size={17}/></button><a className="mv-link" href="#proceso">Ver cómo funciona <ArrowDown size={15}/></a></div>
          <div className="mv-eventline" role="group" aria-label="Tipo de evento">{eventExamples.map(item => <button type="button" key={item.label} aria-pressed={event === item} onClick={() => setEvent(item)}>{item.label}</button>)}</div>
        </div>
        <div className="mv-theater"><img key={event.label} src={event.photo} onError={e => { e.currentTarget.onerror = null; const fallback = `/invitations/design-${event.design}.webp`; if (e.currentTarget.getAttribute("src") !== fallback) e.currentTarget.src = fallback; }} alt="" className="mv-theater-photo" fetchPriority="high"/><div className="mv-screenarea"><PhoneDemo key={event.label} event={event}/></div></div>
      </section>
      <section id="proceso" className="mv-workflow"><div className="mv-shell">
        <div className="mv-section-heading"><p className="mv-kicker">Cómo funciona</p><h2>De la primera invitación <em>al último sí.</em></h2></div>
        <div className="mv-steps">{steps.map(([Icon,title,copy])=><article key={title}><Icon size={25} strokeWidth={1.5}/><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </div></section>
      <section id="personas" className="mv-shell mv-audiences">
        <div className="mv-audience-copy"><p className="mv-kicker">Tu espacio de organización</p>
          <div className="mv-choice" role="group" aria-label="Elige tu perfil">{[["planner","Soy planner"],["family","Organizo mi evento"]].map(([key,label])=><button key={key} aria-pressed={role===key} onClick={()=>setRole(key)}>{label}</button>)}</div>
          <h2>{audience.title}</h2><p>{audience.description}</p><button className="mv-textbtn" onClick={enter}>Crear mi espacio <ArrowRight size={16}/></button>
        </div>
        <div className="mv-guestcard" aria-label="Ejemplo de lista de invitados"><div className="mv-guestimage" style={{backgroundImage:'url(/invitations/design-'+(role==="planner"?11:5)+'.webp)'}}/><div className="mv-guestbody"><small>Ejemplo de lista</small><h3>{audience.heading}</h3><div className="mv-guestrow mv-tablehead"><span>Invitación</span><span>Lugares</span><span>Estado</span></div>{audience.rows.map(([name,seats,status])=><div className="mv-guestrow" key={name}><strong>{name}</strong><span>{seats}</span><span className={'mv-status '+(status==="Pendiente"?'mv-pending':'')}><i/>{status}</span></div>)}</div></div>
      </section>
      <section id="paquetes" className="mv-packages"><div className="mv-shell mv-packageinner">
        <div><p className="mv-kicker">Paquetes por invitación</p><h2>Un paquete para<br/><em>cada lista.</em></h2><p>Una invitación llega a un contacto por WhatsApp. Si ese contacto tiene cuatro lugares reservados, cuenta como una sola invitación para tu paquete.</p></div>
        <div className="mv-calculator"><label htmlFor="mv-count">¿A cuántos contactos vas a invitar?</label><input id="mv-count" type="number" value={contacts} min="1" step="1" onChange={e=>setContacts(e.target.value)} inputMode="numeric"/>
          <div className="mv-tierlist" aria-label="Tamaños de paquete">{tiers.map(t=><span key={t} className={t===recommended?"selected":""}>{tierLabel(t)}</span>)}</div>
          <div className="mv-recommend" role="status">{validCount ? <><Check size={16}/> Paquete de {tierLabel(recommended)} invitaciones</> : "Ingresa un número entero mayor a cero."}</div>
          <button className="mv-primary" onClick={enter}>Crear mi cuenta <ArrowRight size={16}/></button>
        </div>
      </div></section>
      <section className="mv-shell mv-faq"><h2>Antes de <em>enviar.</em></h2><div>{[
        ["¿Se puede confirmar solo una parte de los lugares?","Sí. Si una familia tiene varios lugares, puede indicar cuántos ocupará. La lista registra esa cantidad para el conteo final."],
        ["¿Qué pasa si alguien sigue sin responder?","Puedes preparar seguimientos para los invitados pendientes y elegir cuántas rondas enviar antes de la fecha límite."],
        ["¿Puedo probar el recorrido antes de enviar invitaciones?","Sí. Desde tu espacio puedes revisar una invitación y probar las respuestas antes de programar los mensajes."],
      ].map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={17}/></summary><p>{a}</p></details>)}</div></section>
    </main>
    <footer className="mv-footer"><div className="mv-shell"><a href="#inicio" aria-label="Volver al inicio"><Brand/></a><div><button onClick={enter}>Crear mi cuenta <ArrowRight size={15}/></button></div></div></footer>
  </div>;
}
