import React from "react";
import AttachmentPreview from "./AttachmentPreview.jsx";
import {mapLink,validMap} from "./event-details.js";
import "./event-map.css";

export default function EventDetailContent({ event, stage, index, children }) {
  if (stage !== "eventDetails" && stage !== "reminder") return children;
  const variant=index ?? event.messageStyles?.[stage] ?? 0;
  const details=stage==="eventDetails" && event.eventDetailContent?.[variant];
  const text=typeof children==="string" ? children : "";
  const map=mapLink(event,stage,variant);
  return <>
    {details?.media && <AttachmentPreview media={details.media}/>}
    {text ? text.split(/(https?:\/\/[^\s]+)/g).map((part,i)=>{
      if(!/^https?:\/\//i.test(part))return part;
      const href=part.replace(/[.,;!?)]+$/,"");
      return <React.Fragment key={i}><a href={href} target="_blank" rel="noopener noreferrer">Ver enlace</a>{part.slice(href.length)}</React.Fragment>;
    }) : children}
    {details?.address && <p>{details.address}</p>}
    {validMap(map) && <a className="eventMapAction" href={map} target="_blank" rel="noopener noreferrer">Ver mapa</a>}
  </>;
}
