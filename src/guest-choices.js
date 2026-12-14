import {endingFor, thanksClosings} from "./message-ending.js";

const options = [
  ["veg", "Vegetariano"],
  ["fish", "Pescado"],
  ["none", "Sin restricciones"],
  ["other", "Otro"]
];

export function guestChoices(w, index, seat, count) {
  const closing = endingFor(w, "thanks", index);
  if (!thanksClosings.has(closing) && !/men[uú]|comida|aliment|alerg|platillo|dieta|vegetarian|pescado/i.test(closing)) return null;
  const rows = options.map(([id,title]) => ({id: "pref:"+seat+":food."+id, title}));
  return {
    footer: {text: count>1 ? "Persona "+seat+" de "+count+" · Elige una opción." : "Elige una opción."},
    action: {button:"Elegir menú", sections:[{title:"Preferencia alimentaria",rows}]}
  };
}

export const surveyReplies = [
  ["Cálida", "¡Gracias por compartir tus preferencias! Las tendremos en cuenta al preparar el menú."],
  ["Breve", "¡Gracias! Ya registramos tu respuesta."],
  ["Cercana", "¡Gracias por contarnos! Nos dará mucho gusto compartir la mesa contigo."],
  ["Formal", "Gracias por responder. Hemos registrado tus preferencias para el banquete."]
];

export function surveyReplyFor(w,index) {
  return w.surveyReplies?.[index] ?? surveyReplies[0][1];
}
