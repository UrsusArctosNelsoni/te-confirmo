const rsvp="¿Confirmas tu asistencia?";
export const thanksClosings = new Map([
  [
    "¿Qué opción de menú prefieres?",
    "Preferencia de menú"
  ],
  [
    "¿Tienes alguna alergia alimentaria? Si es así, selecciona la opción Otro para que podamos contactarte.",
    "Alergias"
  ],
  [
    "¿Nos ayudas a elegir el menú de cada persona que te acompaña?",
    "Menú de tus acompañantes"
  ],
  [
    "¿Prefieres un menú vegetariano? Elige la opción que mejor te quede.",
    "Opción vegetariana"
  ],
  [
    "¿Hay algo que debamos tener en cuenta al preparar tu comida?",
    "Restricciones alimentarias"
  ],
  [
    "¿Qué te gustaría comer en el banquete?",
    "Menú del banquete"
  ],
  [
    "¿Qué opción de comida te viene mejor?",
    "Elección de platillo"
  ],
  [
    "Estamos organizando la comida. ¿Nos compartes tu preferencia?",
    "Para la cocina"
  ],
  [
    "Queremos que disfrutes el menú. ¿Qué opción prefieres?",
    "Un menú para ti"
  ],
  [
    "¿Alguna preferencia para la comida?",
    "Pregunta breve"
  ]
]);

const previousClosings = new Map([
  [
    "Si hay algo que no puedas comer o necesitas transporte, avísanos por aquí.",
    "¿Qué opción de menú prefieres?"
  ],
  [
    "¿Tienes alguna alergia alimentaria? Cuéntanos para que podamos avisarle a cocina.",
    "¿Tienes alguna alergia alimentaria? Si es así, selecciona la opción Otro para que podamos contactarte."
  ],
  [
    "¿Hay algo que tú o alguien de tu grupo no pueda comer? Avísanos para tenerlo en cuenta.",
    "¿Nos ayudas a elegir el menú de cada persona que te acompaña?"
  ],
  [
    "Si prefieres un menú vegetariano, escríbenos y lo pedimos para ti.",
    "¿Prefieres un menú vegetariano? Elige la opción que mejor te quede."
  ],
  [
    "¿Necesitas ayuda para llegar? Escríbenos y vemos las opciones contigo.",
    "¿Hay algo que debamos tener en cuenta al preparar tu comida?"
  ],
  [
    "¿Te gustaría ir con nosotros de la iglesia al banquete? Avísanos para apartarte un lugar.",
    "¿Qué te gustaría comer en el banquete?"
  ],
  [
    "Si tienes dudas sobre cómo llegar, con gusto te compartimos la ubicación.",
    "¿Qué opción de comida te viene mejor?"
  ],
  [
    "Si necesitas algo antes del gran día, aquí estamos.",
    "Estamos organizando la comida. ¿Nos compartes tu preferencia?"
  ],
  [
    "¡Qué alegría saber que vas a estar con nosotros!",
    "Queremos que disfrutes el menú. ¿Qué opción prefieres?"
  ],
  [
    "¡Nos vemos pronto!",
    "¿Alguna preferencia para la comida?"
  ]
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
export function endingFor(event,stage,index) {
  const saved = event.templateEndings?.[stage]?.[index] ?? defaultEnding(stage);
  return stage === "thanks" ? previousClosings.get(saved) ?? saved : saved;
}
export const withEnding=(text,ending)=>ending ? text+"\n"+ending : text;
