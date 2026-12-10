import React, { useState } from "react";
import { Heart, BriefcaseBusiness, Check, ArrowRight } from "lucide-react";

const roles = [
  ["individual", Heart, "Organizo mi evento", "Invitados, mensajes y confirmaciones para un solo evento."],
  ["planner", BriefcaseBusiness, "Soy planner de eventos", "Administra varios eventos y mantén cada lista y sus mensajes por separado."],
];
export default function Profile({ current, multiple, submit, cancel }) {
  const [role, choose] = useState(current || (multiple ? "planner" : ""));
  const [busy, setBusy] = useState(false);
  return <main className="profileSetup"><div className="eyebrow">Mi perfil</div>
    <h1>¿Cómo organizas tus eventos?</h1>
    <p>Elige tu espacio de trabajo.</p>
    <div className="roleChoices">{roles.map(([value, Icon, title, copy]) => (
      <button key={value} disabled={busy || (multiple && value === "individual")}
        aria-pressed={role === value} onClick={() => choose(value)}>
        <Icon size={26}/><strong>{title}</strong><span>{copy}</span>
        {role === value && <Check size={18}/>}
      </button>))}</div>
    {multiple && <p>Tu cuenta administra varios eventos y necesita el perfil de planner.</p>}
    <div className="actions"><button className="primary" disabled={!role || busy} onClick={async () => {
      setBusy(true); try { await submit(role); } finally { setBusy(false); }
    }}>Continuar <ArrowRight size={16}/></button>
    {current && <button disabled={busy} onClick={cancel}>Volver</button>}</div>
  </main>;
}
