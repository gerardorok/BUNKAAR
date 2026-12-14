/* BUNKAAR — Acontecimientos narrativos fuera de la campaña principal.
   ESTADO: BORRADOR. Son semillas ya presentes en v0.1 (llegadas y conflictos entre personajes),
   convertidas al nuevo sistema. Pendientes de revisión del director creativo.

   kind: 'arrival' (llegada con decisión) · 'episode' (historia personal) · 'system' (suceso del refugio)
   when: condición que lo activa (si falta o manual:true, solo lo activa una consecuencia { event: id })
   choices: [{ id, t, d, cond?, effects }] · on: { accept|investigate|quarantine|split|reject|perdida: [consecuencias] } */

/* ---------- Llegadas ---------- */
const ARR = [
  { id: 'irene', manual: true, people: ['irene'], title: 'Una mujer sola en la puerta',
    lead: 'Dice ser enfermera y venir de Valdecruz. Trae un botiquín de campaña perfectamente ordenado.',
    intel: ['Lleva un suéter de hombre dos tallas más grande.'], hidden: ['El botiquín tiene sellos del Hospital Clínico San Lázaro, de San Lorenzo del Talamí, no de Valdecruz.', 'Tiene una quemadura reciente en el antebrazo que no quiere enseñar.'],
    on: { accept: [{ psych: ['irene', 'Aceptada sin condiciones. No se lo esperaba.'] }], reject: [{ chron: 'La mujer del botiquín se alejó por la Ruta 32 sin mirar atrás.', kind: 'grief' }] } },
  { id: 'ferry', when: [{ blockDone: 'b0' }, { days: 1.4 }], people: ['nadia', 'hana'], title: 'Dos científicas del ferry',
    lead: 'Una viróloga sueca y una botánica japonesa que huyeron de Puerto Levante por la costa.',
    intel: ['Hana trae una maleta llena de semillas.'], hidden: ['Nadia pide un microscopio antes que una cama.', 'Nadia lleva un cuaderno en sueco donde se repite «San Lázaro».'] },
  { id: 'diego', when: [{ blockDone: 'b0' }, { days: 1.8 }], people: ['diego'], title: 'Un mecánico con una moto',
    lead: 'Brazos tatuados y una moto que suena como un tractor.', intel: ['Sabe reparar casi cualquier motor.'],
    hidden: ['Ramiro lo reconoce: lo detuvo hace años en Huertas de Levantina.', 'Salió de la Penal de Picachos el día que abrieron todas las puertas.'] },
  { id: 'pareja', when: [{ blockDone: 'b0' }, { days: 2.4 }], people: ['oscar', 'vale'], title: 'Un repartidor y una bombera',
    lead: 'Óscar cojea; Valentina lo carga a medias.', intel: ['Valentina fue bombera en Puerto Albar.'],
    hidden: ['Óscar conoce rutas seguras por todo el Bajo Altomira.', 'La cojera es un esguince, no un mordisco.'] },
  { id: 'samira', when: [{ blockDone: 'b0' }, { days: 2.7 }], people: ['samira'], title: 'Una joven con pañuelo',
    lead: 'Pregunta por un cocinero sirio llamado Yusuf.', intel: ['Estudiaba enfermería en Marsella.'], hidden: ['Es la hija de Yusuf. Él la daba por muerta.'] },
  { id: 'radio', when: [{ blockDone: 'b0' }, { days: 3.4 }, { pop: 8 }], people: ['amara', 'kofi'], title: 'Una controladora aérea y un ingeniero',
    lead: 'Llegan siguiendo una señal de radio que, dicen, emitía este búnker.', intel: ['Kofi es ingeniero hidráulico.'],
    hidden: ['Amara ha estado emitiendo en la banda 7 para atraer supervivientes.', 'Kofi perdió a su mujer en Bahía Gris y no duerme.'] },
  { id: 'elena', when: [{ blockDone: 'b0' }, { days: 4.3 }, { pop: 9 }], people: ['pau', 'elena'], title: 'Una pareja: ella está embarazada',
    lead: 'Elena está de siete meses. Pau no suelta un portátil sin batería.', intel: ['Elena es veterinaria.'], hidden: ['Pau tiene en el portátil copias de las cámaras de la Brigada.'] },
  { id: 'camionero', when: [{ blockDone: 'b0' }, { days: 4.8 }], people: ['jonas', 'ines'], title: 'Un camionero y una atleta',
    lead: 'Llegan en un camión cisterna vacío.', intel: ['El camión podría servir de depósito.'], hidden: ['Jonas cruzó media Europa buscando a su hijo.'] },
  { id: 'mineros', when: [{ blockDone: 'b0' }, { days: 5.5 }], people: ['raul', 'bea', 'aitor'], title: 'Tres supervivientes de una mina',
    lead: 'Un minero, una jueza de paz y un estudiante herido con fiebre.', intel: ['Aitor tiene una herida infectada.'],
    hidden: ['La herida de Aitor es de cristal, no de mordisco.', 'Beatriz presidió juicios en una comunidad de Valdecruz.'] },
  { id: 'chema', when: [{ blockDone: 'b0' }, { days: 6.3 }, { pop: 11 }], people: ['chema', 'guard'], title: 'Un electricista y un pescador noruego',
    lead: 'Lars trae un rifle de caza; Chema, una caja de herramientas.', intel: ['Lars ofrece hacer guardia en superficie.'], hidden: ['Chema trabajó en el mantenimiento de ascensores de Cerro Moreno.'] },
  { id: 'norte', when: [{ blockDone: 'b0' }, { days: 7.5 }, { pop: 12 }], people: ['marta', 'noa', 'bilal', 'chico'], split: ['marta', 'noa'], title: 'Cuatro personas en la puerta norte',
    lead: 'Una maestra, su hija, un hombre herido de bala y un chico que no habla.',
    intel: ['Traen una radio de la Guardia Nacional sintonizada en la banda 7.', 'La herida de Bilal es de bala, no de mordisco.'],
    hidden: ['El chico lleva la mochila de un soldado de la Brigada. No es suya.', 'Bilal no es el hermano de Marta: «Nos salvó en Puente Caspio. Le dispararon por ello».'] }
];
for (const a of ARR) BK.registerEvent({ kind: 'arrival', draft: true, window: 150, ...a });

/* ---------- Episodios personales (semillas de v0.1) ---------- */
BK.registerEvent({
  id: 'ramiro_reconoce', kind: 'episode', draft: true, who: ['ramiro', 'diego'],
  when: [{ inside: 'ramiro' }, { inside: 'diego' }, { daysIn: ['diego', 0.5] }],
  title: 'Ramiro reconoce a Diego',
  text: 'Ramiro te aparta junto al generador. «Ese mecánico. Lo detuve yo, en Huertas de Levantina, hace años. Salió de Picachos el día que abrieron todas las puertas». Diego los está mirando desde el pasillo.',
  choices: [
    { id: 'publico', t: 'Que lo sepa todo el refugio', d: 'Ramiro gana confianza en ti. Diego, no.', effects: [{ trust: ['ramiro', 8] }, { trust: ['diego', -15] }, { rel: ['ramiro', 'diego', -15] }, { reveal: ['diego', 'before'] }, { psych: ['diego', 'Su pasado ya es público.'] }] },
    { id: 'privado', t: 'Que quede entre ustedes', d: 'Diego te lo agradecerá. Ramiro lo considera un error.', effects: [{ trust: ['diego', 10] }, { trust: ['ramiro', -6] }] },
    { id: 'hablar', t: 'Hablar primero con Diego', d: 'Escuchas su versión antes de decidir nada.', effects: [{ reveal: ['diego', 'before'] }, { trust: ['diego', 5] }, { rel: ['ramiro', 'diego', -5] }] }
  ]
});
BK.registerEvent({
  id: 'llave_armeria', kind: 'episode', draft: true, who: ['ramiro', 'diego'],
  when: [{ built: 'armeria' }, { inside: 'ramiro' }, { inside: 'diego' }],
  title: 'La llave de la armería',
  text: 'Ramiro: «La llave de la armería se queda conmigo». Diego: «¿Y quién te ha nombrado sheriff?». Los dos se vuelven hacia ti.',
  choices: [
    { id: 'ramiro', t: 'La guarda Ramiro', d: 'Orden y control. Diego se siente señalado.', effects: [{ trust: ['ramiro', 8] }, { trust: ['diego', -10] }, { rel: ['ramiro', 'diego', -10] }] },
    { id: 'diego', t: 'La guarda Diego', d: 'Un gesto de confianza. Ramiro no lo entenderá.', effects: [{ trust: ['diego', 12] }, { trust: ['ramiro', -12] }, { rel: ['ramiro', 'diego', -8] }] },
    { id: 'director', t: 'La guardas tú', d: 'Nadie gana, nadie pierde… del todo.', effects: [{ trust: ['ramiro', -3] }, { trust: ['diego', -3] }] }
  ]
});
BK.registerEvent({
  id: 'haddad', kind: 'episode', draft: true, who: ['yusuf', 'samira'],
  when: [{ inside: 'yusuf' }, { inside: 'samira' }],
  title: 'Yusuf y Samira',
  text: 'Yusuf deja caer la olla. Samira es su hija. La daba por muerta desde Marsella. Esa noche nadie en el comedor dice nada; solo se oye a Yusuf llorar y reír a la vez.',
  effects: [{ rel: ['yusuf', 'samira', 60] }, { moral: 6 }, { reveal: ['samira', 'before'] }, { psych: ['yusuf', 'Ha recuperado a su hija.'] }, { psych: ['samira', 'Ha encontrado a su padre.'] }]
});
BK.registerEvent({
  id: 'nadia_irene', kind: 'episode', draft: true, who: ['nadia', 'irene'],
  when: [{ inside: 'nadia' }, { inside: 'irene' }, { daysIn: ['nadia', 1] }],
  title: '«Yo te he visto antes»',
  text: 'En la cola de la cena, Nadia se queda mirando a Irene. «Yo te he visto antes. En San Lorenzo del Talamí». Irene responde sin levantar la vista: «Te equivocas».',
  choices: [
    { id: 'preguntar', t: 'Pedir a Irene que lo aclare', d: 'Irene se cierra. Nadia se siente respaldada.', effects: [{ trust: ['irene', -10] }, { trust: ['nadia', 5] }, { rel: ['nadia', 'irene', -5] }] },
    { id: 'callar', t: 'No intervenir', d: 'La tensión queda ahí, sin resolver.', effects: [{ rel: ['nadia', 'irene', -8] }] },
    { id: 'nadia', t: 'Hablar con Nadia a solas', d: 'Escuchas lo que Nadia cree recordar.', effects: [{ trust: ['nadia', 6] }, { reveal: ['nadia', 'during'] }] }
  ]
});
