export const eventTypes = ["Boda","XV años","Primera comunión","Cumpleaños","Cena","Conferencia","Otro evento"];

export function mexicoDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA",{ timeZone:"America/Mexico_City", year:"numeric", month:"2-digit", day:"2-digit" }).format(now);
}
export function dayOffset(date, days) {
  return new Date(Date.parse(date+"T12:00:00Z") + days*86400000).toISOString().slice(0,10);
}
export function eventSummary(event, today) {
  const daysTo = date => date ? Math.round((Date.parse(date+"T12:00:00Z") - Date.parse(today+"T12:00:00Z"))/86400000) : Infinity;
  const days = daysTo(event.date), deadline = daysTo(event.deadline);
  const pending = event.guests.filter(g => ["Pendiente","Revisar"].includes(g.status));
  const waiting = pending.reduce((sum,g) => sum + Number(g.seats || 0),0);
  const confirmed = event.guests.reduce((sum,g) => sum + Number(g.confirmed || 0),0);
  const reviews = pending.filter(g=>g.status==="Revisar").length;
  const finished = days < 0;
  const attention = !finished && (reviews>0 || (pending.length>0 && (days<=7 || deadline<=7)));
  return {event,days,deadline,waiting,confirmed,reviews,contacts:pending.length,
    status:finished?"Finalizado":attention?"Requiere atención":"En curso"};
}
