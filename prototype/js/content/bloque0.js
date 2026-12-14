/* BUNKAAR — Campaña · Bloque 0 · Prólogo
   ESTADO: BORRADOR pendiente de aprobación del director creativo.
   Solo usa personajes y hechos ya establecidos (los cinco fundadores y la llegada de Irene).
   Sus cuatro primeras misiones son el tutorial: se aprenden con acciones reales y se pueden omitir.

   Plantilla de bloque (copiar para crear el siguiente, en un archivo nuevo de esta carpeta):
   BK.registerBlock({
     id, order, n, status: 'borrador' | 'aprobado',
     context, goal, characters: [ids],
     unlock: condición,                    // cuándo empieza el bloque
     onStart: [consecuencias],
     missions: [{
       id, n, brief, who: [ids], guide?: true,
       requires?: condición,               // por defecto: la misión anterior terminada
       needsAlive?: [ids],                 // si muere o se va alguien, la misión fracasa (onFail)
       objectives: [{ t, cond, hl? }],     // hl: elemento de la interfaz que se resalta en el tutorial
       decision?: { id, q, text, options: [{ id, t, d, cond?, effects: [consecuencias] }] },
       onStart?, onDone?, onFail?: [consecuencias]
     }],
     complete?: condición extra, rewards: [consecuencias], consequences: 'texto'
   });
   Condiciones y consecuencias disponibles: ver docs/CAMPANA.md */
BK.registerBlock({
  id: 'b0', order: 0, status: 'borrador',
  n: 'Prólogo · La luz del búnker',
  context: 'Tres años después del colapso, Tomasz encontró este búnker buscando gasóleo y encendió la luz. Con él bajaron Lucía, Mateo, Ramiro y Yusuf. Tienen un generador, unas literas y agua para muy pocos días.',
  goal: 'Sobrevivir a los primeros días: asegurar el agua, organizar el trabajo, salir a por suministros y decidir quién puede entrar.',
  characters: ['tomasz', 'lucia', 'mateo', 'ramiro', 'yusuf', 'irene'],
  unlock: null,
  missions: [
    { id: 'b0m1', n: 'Reconocer el búnker', who: ['tomasz'], guide: true,
      brief: 'Tomasz: «Antes de tocar nada, mira lo que tenemos. Y lo que nos falta».',
      objectives: [
        { t: 'Recorre el refugio: arrastra con un dedo y pellizca para acercar o alejar', cond: { did: ['cam', 12] } },
        { t: 'Consulta un recurso tocando su indicador superior', cond: { did: ['res-open', 1] }, hl: '#res' }
      ] },
    { id: 'b0m2', n: 'Agua antes que nada', who: ['lucia'], guide: true,
      brief: 'Lucía: «Con lo que queda en los bidones no llegamos al jueves». Hay espacio excavado de sobra: tú decides dónde.',
      objectives: [
        { t: 'Construye un Pozo y depósito donde prefieras', cond: { placed: 'pozo' }, hl: '#bar [data-p="build"]' },
        { t: 'Acelera el tiempo con ▶▶ para que avance la obra', cond: { did: ['speed-fast', 1] }, hl: '#speed' },
        { t: 'Cuando esté terminado, asigna a alguien al pozo (toca a una persona → Asignar)', cond: { staffed: 'pozo' } }
      ] },
    { id: 'b0m3', n: 'Quién hace qué', who: ['ramiro', 'yusuf', 'mateo'], guide: true,
      brief: 'Ramiro: «Aquí abajo nadie se queda mirando». Hay más manos que puestos de trabajo.',
      objectives: [
        { t: 'Abre la ficha de un superviviente y lee lo que sabes de él', cond: { did: ['archive-open', 1] }, hl: '#bar [data-p="people"]' },
        { t: 'Mejora una instalación terminada (tócala → Mejorar)', cond: { did: ['upgrade-started', 1] } },
        { t: 'Que ningún adulto se quede sin puesto (construye otro lugar de trabajo si hace falta)', cond: { idleMax: 0 } }
      ] },
    { id: 'b0m4', n: 'La gasolinera', who: ['ramiro'], guide: true,
      brief: 'Ramiro: «Si no salimos, acabaremos comiéndonos las latas del perro». La gasolinera de la Ruta 32 está a media hora a pie.',
      objectives: [
        { t: 'Envía una expedición a la Gasolinera de la Ruta 32', cond: { expeditionSent: 'gasolinera' }, hl: '#bar [data-p="expeditions"]' },
        { t: 'Espera su regreso (acelera el tiempo si quieres)', cond: { expReturned: 'gasolinera' } }
      ] },
    { id: 'b0m5', n: 'Una mujer en la puerta', who: ['irene', 'ramiro'],
      brief: 'Al caer la tarde, alguien golpea la reja de la puerta norte. Es la primera persona desconocida que llega al búnker.',
      onStart: [{ event: 'irene' }],
      objectives: [{ t: 'Decide qué hacer con la mujer de la puerta', cond: { eventDone: 'irene' } }] }
  ],
  rewards: [],
  consequences: 'La decisión sobre Irene queda registrada y la consultarán los bloques futuros.'
});
