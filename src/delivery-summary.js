const mexicoDay=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Mexico_City",year:"numeric",month:"2-digit",day:"2-digit"});
import {sendDate,sendRule,calendarSlots,slotNames} from "./send-calendar.js";

const slots={directions:"reminder",receipt:"thanks",reminder1:"followup1",reminder2:"followup2",reminder3:"followup3"};
const names={...slotNames,thanks:"Agradecimiento",count:"Pregunta de lugares"};
const format=new Intl.DateTimeFormat("es-MX",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
export const dateLabel=date=>date ? format.format(new Date(date+"T12:00:00Z")) : "Fecha sin registrar";
export function summarize(event,flow,jobs) {
  const groups=new Map(), observed=new Set();
  function get(slot,date) {
    const key=slot+"/"+date;
    if(!groups.has(key)) groups.set(key,{key,slot,date,name:names[slot] || slot,success:0,pending:0,inTransit:0,issues:[],sentDays:new Set()});
    return groups.get(key);
  }
  for(const job of jobs) {
    if (job.state === "skipped" && job.detail === "Seguimiento manual (EE. UU.)") continue;
    const slot=job.kind.startsWith("count:")?"count":slots[job.kind] || job.kind;
    const first=job.failures?.[0];
    const origin=first?.due || first?.attempted_at || job.due;
    const group=get(slot,origin?mexicoDay.format(new Date(origin)):"");
    observed.add(slot);
    if(["delivered","read"].includes(job.state))group.success++;
    else if(["sent","accepted"].includes(job.state))group.inTransit++;
    else if(["queued","processing"].includes(job.state))group.pending++;
    else group.issues.push(job);
    if(job.attempted_at && ["accepted","sent","delivered","read"].includes(job.state))group.sentDays.add(mexicoDay.format(new Date(job.attempted_at)));
  }
  for(const slot of calendarSlots(flow)) {
    if(observed.has(slot))continue;
    const immediate=sendRule(event,slot).mode==="now";
    const group=get(slot,immediate?"":sendDate(event,slot));
    group.planned=true;
    group.immediate=immediate;
  }
  return [...groups.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
}
export function issueAdvice(job) {
  if(job.state==="uncertain")return "Verifica la entrega con el invitado antes de cualquier nuevo envío.";
  if(job.state==="skipped")return "Revisa el consentimiento, la respuesta del invitado y las reglas de envío.";
  if(/131026|teléfono|phone|number/i.test(job.detail || ""))return "Verifica el prefijo y que el número tenga WhatsApp.";
  if(/template|plantilla|1320/i.test(job.detail || ""))return "Revisa la plantilla aprobada antes de volver a enviar.";
  return "Verifica el destino y revisa el motivo antes de reintentar.";
}
