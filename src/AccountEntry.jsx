import React from "react";
import { ArrowRight, Flower2, Users, CalendarDays } from "lucide-react";
import "./account-entry.css";

export default function AccountEntry({ mode }) {
  const signup=mode==="signup";
  return <div className="accountEntry"><header>
    <a href="#inicio" className="aeBrand"><Flower2/> Te Confirmo</a>
    <a href={signup?"#/ingresar":"#/registro"}>{signup?"Iniciar sesión":"Crear cuenta"}</a>
  </header><main>
    <section className="aeStory"><p>Confirmaciones por WhatsApp</p><h1>Un lugar para<br/><em>cada invitado.</em></h1>
      <div><Users size={20}/><span>De la lista de invitados al número de lugares confirmados.</span></div>
      <div><CalendarDays size={20}/><span>Organiza tu celebración o coordina varios eventos desde un solo panel.</span></div>
    </section>
    <section className="aeCard" aria-labelledby="ae-title"><Flower2 size={30}/><h2 id="ae-title">{signup?"Crea tu cuenta":"Inicia sesión"}</h2>
      <p>{signup?"Elige cómo organizas eventos y prepara tu primera invitación.":"Continúa al espacio de eventos de este navegador."}</p>
      <a className="aePrimary" href="#/perfil">{signup?"Continuar con mi perfil":"Continuar sin credenciales"} <ArrowRight size={17}/></a>
      <small>Acceso de prueba sin correo ni contraseña. Tus eventos se guardan en este navegador.</small>
      <div className="aeSwitch">{signup?"¿Ya tienes cuenta?":"¿Es tu primera vez?"} <a href={signup?"#/ingresar":"#/registro"}>{signup?"Inicia sesión":"Crea tu cuenta"}</a></div>
    </section></main></div>;
}
