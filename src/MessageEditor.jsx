import React, {useRef, useState} from "react";
import {customFields} from "./model.js";

export default function MessageEditor({stage,value,change,standard}) {
  const parts = value.split(/(\{\w+\})/);
  const unused = customFields[stage].filter(field => !parts.includes("{"+field+"}"));
  const cursor = useRef(null), boxes = useRef([]);
  const [notice,setNotice] = useState("");
  function replace(index,text) {
    const tokens = [...text.matchAll(/\{(\w+)\}/g)].map(match=>match[1]);
    if (/[{}]/.test(text.replace(/\{\w+\}/g,"")) || tokens.some(field=>!unused.includes(field)) || new Set(tokens).size !== tokens.length) {
      setNotice("Elige un campo disponible."); return;
    }
    const next = parts.map((part,i)=>i===index ? text : part).join("");
    if (next.length>800) {setNotice("El mensaje admite hasta 800 caracteres.");return;}
    change(next); setNotice("");
    if (tokens.length) {
      const target = index + 2*tokens.length;
      requestAnimationFrame(()=>{const box=boxes.current[target]; box?.focus();box?.setSelectionRange(0,0);});
    }
  }
  function insert(field) {
    const last = parts.length-1;
    const pos = cursor.current;
    const index = pos && boxes.current[pos.index] ? pos.index : last;
    const text = parts[index], start = pos ? pos.start : text.length, end = pos ? pos.end : text.length;
    replace(index,text.slice(0,start)+"{"+field+"}"+text.slice(end));
  }
  function remember(i,box) {cursor.current={index:i,start:box.selectionStart,end:box.selectionEnd};}
  return <fieldset className="fixedCopy"><legend>Texto del mensaje</legend>
    <small>Arrastra un campo al texto o coloca el cursor y pulsa el campo que quieras agregar.</small>
    <div className="messageParts">{parts.map((part,i)=>{
      if (i%2) return standard.includes(part) ? <span key={i} className="fixedToken">{part}</span> :
        <button type="button" className="fixedToken" key={i} aria-label={"Quitar "+part} onClick={()=>{
          change(parts.filter((_,n)=>n!==i).join(""));cursor.current=null;setNotice("");
        }}>{part} ×</button>;
      return <div key={i} className="messageSegment" data-text={part+" "}>
        <textarea ref={box=>{boxes.current[i]=box;}} rows={1} cols={1} aria-label={"Texto del mensaje, parte "+(i/2+1)}
          value={part} onFocus={e=>remember(i,e.target)} onSelect={e=>remember(i,e.target)}
          onChange={e=>replace(i,e.target.value)}/>
      </div>;
    })}</div>
    {unused.length>0 && <div className="fieldPalette" aria-label="Campos disponibles">{unused.map(field=>
      <button key={field} type="button" draggable onClick={()=>insert(field)} onDragStart={e=>{
        e.dataTransfer.setData("text/plain","{"+field+"}");e.dataTransfer.effectAllowed="copy";
      }}>{"{"+field+"}"}</button>)}</div>}
    <small>{value.length}/800</small>{notice && <p role="status">{notice}</p>}
  </fieldset>;
}
