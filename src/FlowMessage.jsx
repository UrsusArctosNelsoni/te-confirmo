import React from "react";
import AttachmentPreview from "./AttachmentPreview.jsx";
import EventDetailContent from "./EventDetailContent.jsx";
import GuestChoiceDemo from "./GuestChoiceDemo.jsx";
import {invite,mediaFor,invitationEnding} from "./model.js";
import {previewBody} from "./journey.js";

export default function FlowMessage({event,guest,stage,index,interactive=false}) {
  if(stage==="invite"){
    const invitation={...event,design:index};
    const ending=invitationEnding(invitation,guest);
    return <><AttachmentPreview media={mediaFor(invitation)}/><p>{invite(invitation,guest)}</p>{ending && <strong>{ending}</strong>}</>;
  }
  const body=previewBody(event,guest,stage,index) || "Personaliza este mensaje en Plantillas.";
  if(interactive && stage==="thanks")return <GuestChoiceDemo w={event} index={index} count={guest.confirmed} body={body}/>;
  return <EventDetailContent event={event} stage={stage} index={index}>{body}</EventDetailContent>;
}
