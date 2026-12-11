import React, { useEffect, useRef } from "react";
import { BatteryFull, ChevronLeft, Flower2, Mic, Plus, Signal, Wifi } from "lucide-react";
import "./chat-preview-frame.css";
import { dayLabel, previewDay } from "./preview-calendar.js";

export const legacyPage = new URLSearchParams(window.location.search).get("version") === "1";

export function ReplyComposer({onSend,label="Mensaje",numeric=false,max,disabled=false,accept}) {
  const [text,setText]=React.useState("");
  const valid=numeric ? /^\d+$/.test(text.trim()) && Number(text)>=1 && Number(text)<=max : !!text.trim() && (!accept || accept(text.trim()));
  return <form className="tcTextComposer" onSubmit={e=>{e.preventDefault();if(valid && !disabled){onSend(text.trim());setText("");}}}>
    <input aria-label={label} placeholder={label} inputMode={numeric?"numeric":"text"} value={text} onChange={e=>setText(e.target.value)}/>
    <button type="submit" aria-label="Enviar mensaje" disabled={!valid || disabled}>➤</button>
  </form>;
}
export default function ChatPreviewFrame({ children, scrollKey, composer, day=previewDay() }) {
  const messages = useRef(null);
  useEffect(() => {
    if (scrollKey && messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [scrollKey]);
  return <div className="tcPhoneSlot"><section className="tcPreview" aria-label="Vista previa de WhatsApp en iPhone">
    <div className="tcPreviewScreen"><div className="tcPreviewStatus" aria-hidden="true">9:41 <i/><span><Signal/><Wifi/><BatteryFull/></span></div>
    <div className="tcPreviewContact"><ChevronLeft aria-hidden="true"/><b><Flower2 size={21}/></b><strong>Te Confirmo<small>Cuenta de empresa</small></strong></div>
    <div className="tcPreviewFlow" ref={messages}>{day!=null && <div className="tcPreviewDay">{dayLabel(day)}</div>}{children}</div>
    {composer || <div className="tcPreviewComposer" aria-hidden="true"><Plus size={18}/><i/><Mic size={17}/></div>}<div className="tcPreviewHome" aria-hidden="true"/>
    </div>
  </section></div>;
}
