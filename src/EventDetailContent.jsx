import RichMessage from "./RichMessage.jsx";
import React from "react";
import AttachmentPreview from "./AttachmentPreview.jsx";

export default function EventDetailContent({ event, stage, index, children }) {
  const message = typeof children === "string" ? <RichMessage>{children}</RichMessage> : children;
  if (stage !== "eventDetails") return message;
  const details = event.eventDetailContent?.[index ?? event.messageStyles?.eventDetails ?? 0];
  const address = details?.address?.trim();
  return <>
    {details?.media && <AttachmentPreview media={details.media}/>}
    {message}
    {address && <p><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address)}
      target="_blank" rel="noopener noreferrer"><u>{address}</u></a></p>}
  </>;
}
