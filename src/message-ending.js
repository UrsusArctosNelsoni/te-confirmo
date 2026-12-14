const rsvp="¿Confirmas tu asistencia?";
const diet="Si tienes restricciones alimentarias, responde «Dieta: …».";
const transport="Para indicar si necesitas traslado, responde «Transporte: …».";
export const endings={
  invite:[rsvp,"¿Nos acompañas?","¿Podemos contar contigo?"],
  followup:["¿Podrías confirmarnos si asistirás?","¿Nos acompañas?"],
  followup2:["¿Ya sabes si podrás acompañarnos?","¿Podrías confirmar hoy?"],
  thanks:[diet+" "+transport,diet,transport,"¡Nos vemos pronto!"],
  reminder:["¡Nos vemos pronto!","Si tienes alguna duda, escríbenos por aquí."],
  eventDetails:["¡Qué alegría que nos acompañes!","Guarda esta información para el día del evento."]
};
export const defaultEnding=stage=>["invite","thanks"].includes(stage)?endings[stage][0]:"";
export const endingFor=(event,stage,index)=>event.templateEndings?.[stage]?.[index] ?? defaultEnding(stage);
export const withEnding=(text,ending)=>ending ? text+"\n"+ending : text;
