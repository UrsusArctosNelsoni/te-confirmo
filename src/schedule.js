import {needsManualInvitation} from "./phone.js";
import {flowSettings} from "./flow.js";
import {calendarError,calendarSlots,sendDate,sendRule} from "./send-calendar.js";
import {mexicoDate} from "./portfolio.js";

export function plan(w, now = new Date()) {
  const flow=flowSettings(w);
  const issue=calendarError(w,flow,now);
  if (issue) throw Error(issue);
  const jobs=[];
  for (const slot of calendarSlots(flow)) {
    const date=sendDate(w,slot,now);
    if (date<mexicoDate(now)) continue;
    const due=slot==="invite" && sendRule(w,slot).mode==="now" ? +now : Math.max(+now,Date.parse(date+"T10:00:00-06:00"));
    const kind=slot==="reminder" ? "directions" : slot.replace("followup","reminder");
    for (const g of w.guests) {
      if ((slot==="invite" || slot.startsWith("followup")) && needsManualInvitation(g)) continue;
      if (g.status==="Declinado" || ((slot==="invite" || slot.startsWith("followup")) && g.status!=="Pendiente")) continue;
      jobs.push({wedding:w.id,guest:g.id,phone:g.phone,kind,due:new Date(due).toISOString()});
    }
  }
  return jobs;
}
