export function clockParts(value = "") {
  const match=String(value).trim().match(/^(\d{1,2})(?::([0-5]\d))?\s*(?:([ap])\.?\s*m\.?)?$/i);
  if(!match)return null;
  const hour=Number(match[1]), period=match[3]?.toLowerCase();
  if(period ? hour<1 || hour>12 : hour>23)return null;
  return {hour:String(hour%12 || 12),minute:match[2] || "00",period:period ? period.toUpperCase()+"M" : hour<12 ? "AM":"PM"};
}
export function clockText({hour,minute,period}) {
  if(!hour || !minute || !period)return "";
  return hour+":"+minute+" "+(period==="AM"?"a. m.":"p. m.");
}
