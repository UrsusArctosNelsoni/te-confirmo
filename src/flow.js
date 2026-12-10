import {selection} from "./journey.js";
export function flowSettings(w) {
  const limit = Number.isInteger(w.flowLimit) ? Math.min(5,Math.max(2,w.flowLimit)) : 5;
  const thanks = w.flowThanks !== false;
  const directions = !!w.directions && !!(w.link || w.venue) && limit >= 2 + Number(thanks);
  const rounds = Math.max(0, Math.min(3, w.rounds ?? 2, limit-1-Number(thanks)-Number(directions)));
  const days = [1,3,7,10].includes(w.flowDays) ? w.flowDays : 7;
  return {limit,thanks,directions,rounds,days};
}
export function slotStage(slot) {
  return slot.startsWith("followup") ? "followup" : slot;
}
export function slotIndex(w,slot) {
  if(slot==="invite") return w.design;
  if(/^followup[23]$/.test(slot) && Number.isInteger(w.flowVariants?.[slot])) return w.flowVariants[slot];
  return selection(w,slotStage(slot));
}
export function scenario(w,after,seats) {
  const f=flowSettings(w), path=["invite"];
  for(let i=1;i<=f.rounds && (after==="silent" || i<=Number(after));i++) path.push("followup"+i);
  if(after!=="silent" && after!=="decline"){
    if(seats>1) path.push("count");
    if(f.thanks) path.push("thanks");
    if(f.directions) path.push("reminder");
  }
  return {sent:path.slice(0,f.limit),omitted:path.slice(f.limit)};
}
