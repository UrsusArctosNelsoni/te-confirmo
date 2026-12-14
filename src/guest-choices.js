import { endingFor, thanksClosings } from "./message-ending.js";

export function guestChoices(w, index, seat, count) {
  const closing = thanksClosings.get(endingFor(w, "thanks", index));
  const sections = [];
  function add(title, choices) {
    sections.push({title, rows: choices.map(([key,title])=>({id:"pref:"+seat+":"+key,title}))});
  }
  if (["Menú y transporte","Alergias","Menú de tus acompañantes","Opción vegetariana"].includes(closing)) {
    add("Restricción alimentaria", [["diet.none","Sin restricciones"],["diet.veg","Vegetariano"],["diet.nochicken","Sin pollo"],["diet.other","Otra (contactarme)"]]);
    if (closing !== "Alergias") add("Preferencia de platillo", [["meal.chicken","Pollo"],["meal.beef","Carne"],["meal.fish","Pescado"]]);
  }
  if (["Menú y transporte","Transporte al evento","Traslado al banquete"].includes(closing)) {
    add("Transporte", [["ride.yes","Necesito transporte"],["ride.no","Sin transporte"]]);
  }
  if (!sections.length) return null;
  if (seat<count) add("Acompañantes", [["next","Persona "+(seat+1)]]);
  return {footer:{text:"Persona "+seat+" de "+count+" · Elige una opción por sección."},action:{button:"Elegir opciones",sections}};
}
