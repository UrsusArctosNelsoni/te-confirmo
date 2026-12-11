import {selection} from "./journey.js";
export function flowSettings(w, demo = false) {
  const limit = Number.isInteger(w.flowLimit) ? Math.min(5,Math.max(2,w.flowLimit)) : 5;
  const thanks = w.flowThanks !== false;
  const directions = !!w.directions && (demo || (!!(w.link || w.venue) && limit >= 2 + Number(thanks)));
  const eventDetails = !!w.sendEventDetails && (demo || w.entitlements?.eventDetails === true)
    && (demo || limit > 1 + Number(thanks) + Number(directions));
  const rounds = Math.max(0, Math.min(3, w.rounds ?? 2, demo ? 3 : limit-1-Number(thanks)-Number(directions)-Number(eventDetails)));
  const days = [1,3,7,10].includes(w.flowDays) ? w.flowDays : 7;
  return {limit,thanks,directions,eventDetails,rounds,days};
}
export function slotStage(slot) {
  if (slot === "followup2") return slot;
  return slot.startsWith("followup") ? "followup" : slot;
}
export function slotIndex(w,slot) {
  if(slot==="invite") return w.design;
  if(/^followup3$/.test(slot) && Number.isInteger(w.flowVariants?.[slot])) return w.flowVariants[slot];
  return selection(w,slotStage(slot));
}
export function scenario(w,after,seats,demo = false) {
  const f=flowSettings(w,demo), path=["invite"];
  for(let i=1;i<=f.rounds && (after==="silent" || i<=Number(after));i++) path.push("followup"+i);
  if(after!=="silent" && after!=="decline"){
    if(seats>1) path.push("count");
    if(f.thanks) path.push("thanks");
    if(f.directions) path.push("reminder");
    if(f.eventDetails) path.push("eventDetails");
  }
  const connected = w.flowEmptySlots?.includes("invite") ? [] : path.filter(id => !w.flowEmptySlots?.includes(id));
  return {sent:connected.slice(0,f.limit),omitted:connected.slice(f.limit)};
}
