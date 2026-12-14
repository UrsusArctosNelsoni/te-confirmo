import {dayOffset,mexicoDate} from "./portfolio.js";

export const presets = [1,2,3,7,10,12,14,21,30,60,90];
export const slotNames = {invite:"Invitación",followup1:"Seguimiento 1",followup2:"Seguimiento 2",followup3:"Seguimiento 3",reminder:"Recordatorio",eventDetails:"Detalles del evento"};

export function sendRule(event,slot) {
  const saved = event.sendCalendar?.[slot];
  if (saved) return saved;
  if (slot === "invite") return {mode:"now"};
  const offsets = {followup1:30,followup2:14,followup3:12,reminder:event.flowDays || 7,eventDetails:2};
  return {mode:"before",days:offsets[slot]};
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

export function sendDate(event,slot,now=new Date()) {
  const rule = sendRule(event,slot);
  if (slot==="invite" && rule.mode==="now") return mexicoDate(now);
  if (rule.mode==="date" && validDate(rule.date)) return rule.date;
  if (rule.mode==="before" && validDate(event.date) && presets.includes(rule.days)) return dayOffset(event.date,-rule.days);
  return "";
}

export function calendarSlots(flow) {
  return ["invite",...Array.from({length:flow.rounds},(_,i)=>"followup"+(i+1)),...(flow.directions?["reminder"]:[]),...(flow.eventDetails?["eventDetails"]:[])];
}

export function calendarError(event,flow,now=new Date()) {
  if (!validDate(event.date) || !validDate(event.deadline) || event.deadline>event.date) return "Revisa la fecha del evento y el cierre de RSVP.";
  const today=mexicoDate(now);
  let previous="";
  for (const slot of calendarSlots(flow)) {
    const date=sendDate(event,slot,now), name=slotNames[slot];
    if (!date) return "Elige una fecha válida para "+name+".";
    if (date>event.date) return name+" debe enviarse a más tardar el día del evento.";
    if ((slot==="invite" || slot.startsWith("followup")) && date>event.deadline) return name+" debe enviarse antes del cierre de RSVP o ese mismo día.";
    if (slot==="invite" && date<today) return "Elige una fecha de invitación de hoy en adelante.";
    if (slot!=="invite" && date<today) continue;
    if (previous && date<=previous) return name+" debe tener una fecha posterior al mensaje anterior.";
    previous=date;
  }
  return "";
}
