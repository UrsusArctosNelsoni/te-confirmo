const rsvp="¿Confirmas tu asistencia?";
export const thanksClosings = new Map([
  ["Si hay algo que no puedas comer o necesitas transporte, avísanos por aquí.","Menú y transporte"],
  ["¿Tienes alguna alergia alimentaria? Cuéntanos para que podamos avisarle a cocina.","Alergias"],
  ["¿Hay algo que tú o alguien de tu grupo no pueda comer? Avísanos para tenerlo en cuenta.","Menú de tus acompañantes"],
  ["Si prefieres un menú vegetariano, escríbenos y lo pedimos para ti.","Opción vegetariana"],
  ["¿Necesitas ayuda para llegar? Escríbenos y vemos las opciones contigo.","Transporte al evento"],
  ["¿Te gustaría ir con nosotros de la iglesia al banquete? Avísanos para apartarte un lugar.","Traslado al banquete"],
  ["Si tienes dudas sobre cómo llegar, con gusto te compartimos la ubicación.","Cómo llegar"],
  ["Si necesitas algo antes del gran día, aquí estamos.","Una mano con los preparativos"],
  ["¡Qué alegría saber que vas a estar con nosotros!","Cierre cariñoso"],
  ["¡Nos vemos pronto!","Cierre breve"]
]);
export const endings={
  invite:[rsvp,"¿Nos acompañas?","¿Podemos contar contigo?"],
  followup:["¿Podrías confirmarnos si asistirás?","¿Nos acompañas?"],
  followup2:["¿Ya sabes si podrás acompañarnos?","¿Podrías confirmar hoy?"],
  thanks:[...thanksClosings.keys()],
  reminder:["¡Nos vemos pronto!","Si tienes alguna duda, escríbenos por aquí."],
  eventDetails:["¡Qué alegría que nos acompañes!","Guarda esta información para el día del evento."]
};
export const defaultEnding=stage=>["invite","thanks"].includes(stage)?endings[stage][0]:"";
export const endingFor=(event,stage,index)=>event.templateEndings?.[stage]?.[index] ?? defaultEnding(stage);
export const withEnding=(text,ending)=>ending ? text+"\n"+ending : text;
