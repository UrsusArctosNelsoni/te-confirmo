import React, { useEffect, useRef } from "react";
import { BatteryFull, ChevronLeft, Flower2, Mic, Plus, Signal, Wifi } from "lucide-react";
import "./chat-preview-frame.css";

export const legacyPage = new URLSearchParams(window.location.search).get("version") === "1";

export default function ChatPreviewFrame({ children, scrollKey }) {
  const messages = useRef(null);
  useEffect(() => {
    if (scrollKey && messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [scrollKey]);
  if (legacyPage) return <div className="chat"><div className="chathead"><Flower2/> Te Confirmo <small>Vista previa</small></div>{children}</div>;
  return <section className="tcPreview" aria-label="Vista previa de WhatsApp en iPhone">
    <div className="tcPreviewScreen"><div className="tcPreviewStatus" aria-hidden="true">9:41 <i/><span><Signal/><Wifi/><BatteryFull/></span></div>
    <div className="tcPreviewContact"><ChevronLeft aria-hidden="true"/><b><Flower2 size={21}/></b><strong>Te Confirmo<small>Cuenta de empresa</small></strong></div>
    <div className="tcPreviewFlow" ref={messages}><div className="tcPreviewDay">Hoy</div>{children}</div>
    <div className="tcPreviewComposer" aria-hidden="true"><Plus size={18}/><i/><Mic size={17}/></div><div className="tcPreviewHome" aria-hidden="true"/>
    </div>
  </section>;
}
