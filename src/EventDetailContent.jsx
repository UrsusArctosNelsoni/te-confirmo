import React from "react";
import AttachmentPreview from "./AttachmentPreview.jsx";
import {detailFields,detailMap} from "./event-details.js";
import "./event-map.css";

export default function EventDetailContent({ event, stage, index, children }) {
  if (stage !== "eventDetails") return children;
  const variant=index ?? event.messageStyles?.eventDetails ?? 0;
  const details=event.eventDetailContent?.[variant];
  const text=typeof children==="string" ? children : "";
  const map=detailMap(event,variant,text);
  const placeholder="["+detailFields.mapa+"]";
  const missing=text.includes(placeholder);
  const body=map ? text.replaceAll(map,"Ver mapa") : text;
  return <>
    {details?.media && <AttachmentPreview media={details.media}/>}
    {text ? body.replaceAll(placeholder,"Ver mapa").split(/(https?:\/\/[^\s]+)/g).map((part,i)=>{
      if(!/^https?:\/\//i.test(part))return part;
      const href=part.replace(/[.,;!?)]+$/,"");
      return <React.Fragment key={i}><a href={href} target="_blank" rel="noopener noreferrer">Ver enlace</a>{part.slice(href.length)}</React.Fragment>;
    }) : children}
    {details?.address && <p>{details.address}</p>}
    {map ? <a className="eventMapAction" href={map} target="_blank" rel="noopener noreferrer">Ver mapa</a>
      : missing && <span className="eventMapAction" aria-disabled="true" title="Agrega el enlace del mapa en los datos del evento">Ver mapa</span>}
  </>;
}
