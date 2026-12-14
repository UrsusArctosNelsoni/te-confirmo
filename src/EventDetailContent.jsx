import React from "react";
import AttachmentPreview from "./AttachmentPreview.jsx";

export default function EventDetailContent({ event, stage, index, children }) {
  if (stage !== "eventDetails") return children;
  const details = event.eventDetailContent?.[index ?? event.messageStyles?.eventDetails ?? 0];
  const address = details?.address?.trim();
  const body=typeof children==="string" ? children.split(/(https?:\/\/[^\s]+)/g).map((part,i)=>{
    if(!/^https?:\/\//i.test(part))return part;
    const url=part.replace(/[.,;!?)]+$/,"");
    return <React.Fragment key={i}><a href={url} target="_blank" rel="noopener noreferrer"><u>Ver mapa</u></a>{part.slice(url.length)}</React.Fragment>;
  }) : children;
  return <>
    {details?.media && <AttachmentPreview media={details.media}/>}
    {body}
    {address && <p><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address)}
      target="_blank" rel="noopener noreferrer"><u>{address}</u></a></p>}
  </>;
}
