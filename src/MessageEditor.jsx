import React, { useId } from "react";
import { customFields } from "./model.js";

export default function MessageEditor({ stage, value, change, error }) {
  const id = useId();
  return <div className="templateCopy">
    <label htmlFor={id}>Texto del mensaje</label>
    <textarea id={id} rows={6} maxLength={800} value={value}
      aria-invalid={Boolean(error)} aria-describedby={id + "-info"}
      onChange={e => change(e.target.value)}/>
    <div id={id + "-info"} className="templateCopyInfo">
      <small>{error || "Puedes mover los campos entre llaves junto con el texto."}</small>
      <small>{value.length}/800</small>
    </div>
    <details><summary>Campos disponibles</summary>
      <p>{customFields[stage].map(field => "{" + field + "}").join(" · ")}</p>
    </details>
    {value.includes("{nombre}") && !value.includes("{apellidos}") &&
      <button type="button" disabled={value.length + " {apellidos}".length > 800}
        onClick={() => change(value.replace("{nombre}", "{nombre} {apellidos}"))}>
        Añadir apellidos después del nombre
      </button>}
  </div>;
}
