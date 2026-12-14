import {sendDate} from "./send-calendar.js";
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
  const key=slot==="followup" ? "followup1" : slot==="thanks" ? "invite" : slot;
  return parseDay(sendDate(w,key,now)) ?? dayNumber(now);
}
export function dayLabel(day,now=new Date()) {
  const today=dayNumber(now);
  if(day===today) return "Hoy";
  if(day===today-1) return "Ayer";
  return new Intl.DateTimeFormat("es-MX",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(day*DAY);
}
