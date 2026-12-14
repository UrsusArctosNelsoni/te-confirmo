import React from "react";
import {dialingCountries} from "./phone.js";

export default function DialCode({value,onChange}) {
  const selected=dialingCountries.find(option=>option.code===value);
  return <span className="dialCode">
    <span aria-hidden="true">{selected ? selected.flag+" "+selected.prefix : "🌐 +"}</span>
    <select aria-label="País y prefijo telefónico" value={value} onChange={e=>onChange(e.target.value)}>
      <option value="">Internacional (+)</option>
      {dialingCountries.map(({code,name,flag,prefix})=><option key={code} value={code}>{flag} {name} ({prefix})</option>)}
    </select>
  </span>;
}
