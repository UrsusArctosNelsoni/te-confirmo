import React,{useState} from "react";
import {assignedSlots,partySize,excessSeats,releaseSeats} from "./seating.js";
import "./seat-review.css";

function ReviewParty({event,guest,save}) {
  const [selected,setSelected]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const assigned=partySize(guest), excess=excessSeats(guest);
  async function apply(){
    setBusy(true);
    try {
      if(!await save(releaseSeats(event,guest.id,selected))) setError("No se guardó el cambio. Inténtalo de nuevo.");
    } catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  return <details><summary><strong>{guest.name}</strong> · {assigned-excess} confirmados · {assigned} asignados</summary>
    <fieldset disabled={busy}><legend>Elige {excess===1?"1 lugar":excess+" lugares"} para liberar</legend>
      {assignedSlots(guest).map(n=><label key={n}><input type="checkbox" checked={selected.includes(n)}
        onChange={e=>setSelected(e.target.checked?[...selected,n]:selected.filter(v=>v!==n))}/>
        {n===1?guest.name:"Acompañante "+(n-1)}</label>)}
    </fieldset>
    <button type="button" disabled={busy || selected.length!==excess} onClick={apply}>Liberar lugares seleccionados</button>
    {error && <p role="alert">{error}</p>}
  </details>;
}

export default function SeatReview({event,save}){
  const guests=event.guests.filter(g=>excessSeats(g)>0);
  if(!guests.length)return null;
  return <section className="seatReview" aria-label="Revisar lugares asignados"><strong>Revisar lugares asignados</strong>
    {guests.map(g=><ReviewParty key={[g.id,g.tableId,g.seats,g.status,g.confirmed,...(g.releasedSeatNumbers||[])].join("/")} event={event} guest={g} save={save}/>)}
  </section>;
}
