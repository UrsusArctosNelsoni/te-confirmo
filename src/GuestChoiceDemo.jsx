import React, {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Check, CheckCheck, List, X} from "lucide-react";
import {guestChoices, surveyReplyFor} from "./guest-choices.js";

export default function GuestChoiceDemo({w,index,count,body}) {
  const [history,setHistory]=useState([]);
  const [picker,setPicker]=useState(null);
  const [selected,setSelected]=useState(null);
  const thread=useRef(null);
  const trigger=useRef(null);
  const sheet=useRef(null);
  useEffect(()=>{
    if (picker) sheet.current?.querySelector("button")?.focus();
  },[picker]);
  useEffect(()=>{
    if (history.length) {
      const chat=thread.current?.closest(".tcPreviewFlow");
      if (chat) chat.scrollTop=chat.scrollHeight;
    }
  },[history]);

  const promptText=seat=>seat===1 ? body : "Elige el menú de la persona "+seat+".";
  function close() {setPicker(null);trigger.current?.focus();}
  function send() {
    if (!selected) return;
    const seat=picker.seat;
    const first=!history.some(entry=>entry.seat===seat);
    setHistory([...history,{seat,title:selected.title,first}]);
    close();
  }
  function prompt(seat) {
    const choices=guestChoices(w,index,seat,count);
    return <div className="bubble tcListMessage">
      <p>{promptText(seat)}</p>
      {choices && <small>{choices.footer.text}</small>}
      <time>10:24</time>
      {choices && <button type="button" className="tcListAction" aria-haspopup="dialog" onClick={e=>{
        trigger.current=e.currentTarget;
        setSelected(null);
        setPicker({seat,choices,screen:e.currentTarget.closest(".tcPreviewScreen")});
      }}><List aria-hidden="true"/>{choices.action.button}</button>}
    </div>;
  }
  return <div ref={thread} className="tcSurveyThread">
    {prompt(1)}
    {history.map((entry,i)=><React.Fragment key={i}>
      <div className="tcAnswer tcListAnswer"><blockquote><b>Te Confirmo</b><div>{promptText(entry.seat)}</div></blockquote>
        {entry.title}<time>10:24 <CheckCheck aria-label="Leído"/></time></div>
      {entry.first && (entry.seat<count ? prompt(entry.seat+1) : surveyReplyFor(w,index) && <div className="bubble tcListMessage"><p>{surveyReplyFor(w,index)}</p><time>10:24</time></div>)}
    </React.Fragment>)}
    {picker?.screen && createPortal(<div className="tcListBackdrop" onClick={close}>
      <section ref={sheet} className="tcListSheet" role="dialog" aria-modal="true" aria-label={picker.choices.action.button}
        onClick={e=>e.stopPropagation()} onKeyDown={e=>{
          if(e.key==="Escape"){e.stopPropagation();e.preventDefault();close();}
          if(e.key==="Tab"){
            const buttons=sheet.current.querySelectorAll("button:not(:disabled)");
            const first=buttons[0],last=buttons[buttons.length-1];
            if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}
            if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
          }
        }}>
        <header><button type="button" aria-label="Cerrar" onClick={close}><X/></button><strong>{picker.choices.action.button}</strong></header>
        {picker.choices.action.sections.map(section=><div key={section.title} className="tcListRows"><small>{section.title}</small>
          {section.rows.map(row=><button type="button" key={row.id} aria-pressed={selected?.id===row.id} onClick={()=>setSelected(row)}>
            {row.title}{selected?.id===row.id && <Check aria-hidden="true"/>}
          </button>)}</div>)}
        <button type="button" className="tcListSend" disabled={!selected} onClick={send}>Enviar</button>
      </section>
    </div>,picker.screen)}
  </div>;
}
