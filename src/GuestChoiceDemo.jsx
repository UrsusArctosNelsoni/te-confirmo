import React, {useState} from "react";
import {guestChoices,surveyReplyFor} from "./guest-choices.js";

export default function GuestChoiceDemo({w,index,count,seat=1}) {
  const [open,setOpen]=useState(false);
  const [answers,setAnswers]=useState([]);
  const choices=guestChoices(w,index,seat,count);
  if (!choices) return null;
  return <>
    <div className="bubble">
      {seat>1 && <p>Elige el menú de la persona {seat}.</p>}
      <small>{choices.footer.text}</small>
      <div className="replyKeys"><button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>{choices.action.button}</button></div>
      {open && choices.action.sections.map(section=><div key={section.title}><strong>{section.title}</strong>
        {section.rows.map(row=><div className="replyKeys" key={row.id}><button type="button" onClick={()=>{
          setAnswers(previous=>[...previous,row]);setOpen(false);
        }}>{row.title}</button></div>)}</div>)}
    </div>
    {answers.map((row,i)=><p key={i} className="tcAnswer">{row.title}</p>)}
    {answers.length>0 && seat===count && surveyReplyFor(w,index) && <div className="bubble"><p>{surveyReplyFor(w,index)}</p></div>}
    {answers.length>0 && seat<count && <GuestChoiceDemo w={w} index={index} count={count} seat={seat+1}/>}
  </>;
}
