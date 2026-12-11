import React, { useState } from "react";
import { plans, quote } from "./pricing.js";
import "./pricing.css";

const money = n => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);
function Slider({ label, value, change, min = 0, max }) {
  return <label className="price-slider"><span>{label}<b>{value}</b></span>
    <input type="range" min={min} max={max} value={value} onChange={e=>change(Number(e.target.value))}/>
  </label>;
}

export default function Pricing({ enter }) {
  const [planner, setPlanner] = useState(false);
  const [count, setCount] = useState("180");
  const [followups, setFollowups] = useState(1);
  const [reminders, setReminders] = useState(1);
  const [personalized, setPersonalized] = useState(false);
  const [events, setEvents] = useState(3);
  const [selection, setSelection] = useState(null);
  const invites = Number(count);
  const valid = Number.isSafeInteger(invites) && invites > 0 && invites <= 1000000;
  const quotes = plans.map(plan => quote(plan, { invites, followups, reminders, personalized, events, planner }));
  const best = quotes.reduce((best, q, i) => q.eligible && (best === -1 || q.total < quotes[best].total) ? i : best, -1);
  function edit(setter, value) { setter(value); setSelection(null); }
  function choose(i) {
    setSelection(i);
    requestAnimationFrame(()=>document.getElementById("price-order")?.focus());
  }
  return <section id="paquetes" className="mv-packages"><div className="mv-shell price-section">
    <h2>Calcula el precio de <em>tu evento.</em></h2>
    <div className="mv-choice" role="group" aria-label="Tipo de paquete">{["Para mi evento","Para planners"].map((label,i)=><button key={label} aria-pressed={planner===Boolean(i)} onClick={()=>edit(setPlanner,Boolean(i))}>{label}</button>)}</div>
    <p>{planner ? "Arma una bolsa de eventos del mismo tamaño. El precio base por evento tiene 15 % de descuento." : "Elige cuántos contactos recibirán tu invitación. Una familia con varios lugares cuenta como una invitación."}</p>
    <div className="price-calc"><div className="price-controls">
      <label className="price-count">Invitaciones por evento<input type="number" min="1" max="1000000" value={count} onChange={e=>edit(setCount,e.target.value)}/></label>
      <input aria-label="Ajustar invitaciones por evento" type="range" min="1" max="1000" value={valid ? Math.min(invites,1000) : 1} onChange={e=>edit(setCount,e.target.value)}/>
      {planner && <Slider label="Eventos en tu bolsa" value={events} min={1} max={20} change={n=>edit(setEvents,n)}/>}
      <Slider label="Seguimientos a quienes siguen pendientes" value={followups} max={3} change={n=>edit(setFollowups,n)}/>
      <Slider label="Recordatorios a quienes confirmaron" value={reminders} max={2} change={n=>edit(setReminders,n)}/>
      <label className="price-design"><input type="checkbox" checked={personalized} onChange={e=>edit(setPersonalized,e.target.checked)}/> Invitación personalizada con foto o PDF</label>
    </div><div className="price-result" aria-live="polite">
      {valid && best>=0 ? <><small>Paquete recomendado</small><h3>{plans[best].name}</h3><strong>{money(quotes[best].total)} MXN</strong>
        <p>{planner ? events+" evento(s) × " : ""}{money(quotes[best].base)} de base por evento. {quotes[best].extra>0 && (invites-400)+" invitaciones adicionales × $3 por evento."} {personalized && (quotes[best].design ? "Diseño personalizado +$90 por evento." : "Diseño personalizado incluido.")}</p>
        <button onClick={()=>choose(best)}>Elegir este paquete</button></> : <p>Escribe entre 1 y 1,000,000 de invitaciones.</p>}
    </div></div>
    <div className="price-plans">{plans.map((plan,i)=><article key={plan.name}>
      <h3>{plan.name}</h3><p>Hasta <b>{plan.capacity}</b> invitaciones por evento</p>
      <strong>{money(quotes[i].base)} MXN</strong><small>Base por evento</small>
      <ul><li>{plan.followups} {plan.followups===1?"seguimiento":"seguimientos"}</li><li>{plan.reminders===0?"Sin recordatorios":plan.reminders+" "+(plan.reminders===1?"recordatorio":"recordatorios")}</li>
      <li>{plan.capacity>=300?"Diseño personalizado incluido":"Diseño personalizado por $90 más"}</li>
      {plan.capacity===400 && <li>$3 por invitación a partir de la 401</li>}</ul>
      <button disabled={!valid || !quotes[i].eligible} onClick={()=>choose(i)}>{valid && quotes[i].eligible?"Elegir "+plan.name:"No cubre tu selección"}</button>
    </article>)}</div>
    {selection!==null && <div id="price-order" tabIndex="-1" className="price-order"><h3>Resumen del pedido</h3>
      <p>{plans[selection].name} · {quotes[selection].quantity} evento(s) · {count} invitaciones por evento · {followups} seguimiento(s) · {reminders} recordatorio(s){personalized?" · Diseño personalizado":""}</p>
      <strong>Total: {money(quotes[selection].total)} MXN</strong><p>Compra de prueba. Puedes continuar al registro sin realizar un cargo.</p>
      <button className="mv-primary" onClick={enter}>Simular compra y empezar</button></div>}
    <small>Precios de demostración en pesos mexicanos.</small>
  </div></section>;
}
