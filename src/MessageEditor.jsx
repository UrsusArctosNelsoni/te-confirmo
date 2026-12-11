import React, { useState } from "react";

export default function MessageEditor({ value, change, standard }) {
  const parts = value.split(/(\{\w+\})/);
  const [notice, setNotice] = useState("");

  function updateText(index, text) {
    if (/[{}]/.test(text)) {
      setNotice("Las llaves están reservadas para los campos de la plantilla.");
      return;
    }
    const next = parts.map((part, i) => i === index ? text : part).join("");
    if (next.length > 800) {
      setNotice("El mensaje admite hasta 800 caracteres.");
      return;
    }
    change(next);
    setNotice("");
  }

  return <fieldset className="fixedCopy">
    <legend>Texto del mensaje</legend>
    <small>{standard ? "Edita el texto alrededor de los campos de la plantilla." : "Escribe tu mensaje."}</small>
    {value.includes("{nombre}") && !value.includes("{apellidos}") && <button type="button"
      disabled={value.length + " {apellidos}".length > 800}
      onClick={()=>{change(value.replace("{nombre}", "{nombre} {apellidos}"));setNotice("");}}>
      Añadir apellidos después del nombre
    </button>}
    <div className="messageParts">{parts.map((part, i) => {
      if (i % 2) {
        if (standard.includes(part)) return <span key={i} className="fixedToken">{part}</span>;
        return <button type="button" key={i} className="fixedToken" aria-label={"Quitar " + part}
          onClick={() => {const next=parts.slice();next[i]="";if(part==="{apellidos}")next[i-1]=next[i-1].replace(/ $/,"");change(next.join(""));setNotice("");}}>{part} ×</button>;
      }
      return <div key={i} className="messageSegment" data-text={part + " "}>
        <textarea rows={1} cols={1} aria-label={"Texto del mensaje, parte " + (i / 2 + 1)}
          value={part} onChange={e => updateText(i, e.target.value)}/>
      </div>;
    })}</div>
    <small>{value.length}/800</small>
    {notice && <p role="status">{notice}</p>}
  </fieldset>;
}
