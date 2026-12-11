const DAY=86400000;
function dayNumber(date) {
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/DAY;
}
function parseDay(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const ms=Date.parse(value+"T00:00:00Z");
  return Number.isFinite(ms)?ms/DAY:null;
}
export function previewDay(w={},slot="invite",now=new Date()) {
  const today=dayNumber(now), event=parseDay(w.date) ?? today+60;
  const deadline=Math.min(parseDay(w.deadline) ?? event-7,event);
  const reminder=event-(w.flowDays || 7);
  const start=Math.min(today,deadline-1,reminder-1);
  if(slot==="eventDetails") return event-1;
  if(slot==="reminder") return reminder;
  if(slot.startsWith("followup")) return start+Math.floor((deadline-start)*(Number(slot.slice(8)) || 1)/((w.rounds ?? 2)+1));
  return start;
}
export function dayLabel(day,now=new Date()) {
  const today=dayNumber(now);
  if(day===today) return "Hoy";
  if(day===today-1) return "Ayer";
  return new Intl.DateTimeFormat("es-MX",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(day*DAY);
}
