# Sistema de campaña de BUNKAAR (v0.3)

Este documento explica cómo progresa el juego y cómo se añade contenido narrativo sin tocar el motor.

El refugio **no sube de nivel**. No hay barra de experiencia ni puntos para desbloquear salas. El juego avanza a través de una **campaña narrativa dividida en bloques**. Cada bloque agrupa varias misiones relacionadas. Lo que cambia el mundo son las decisiones del jugador, y quedan registradas para siempre.

## 1. Piezas del sistema

| Sistema | Archivo | Qué hace |
|---|---|---|
| Condiciones | `js/story.js` (`BK.cond`) | Preguntas sobre el estado de la partida: población, instalaciones, investigación, objetos, decisiones pasadas, relaciones, muertes, lugares… |
| Consecuencias | `js/story.js` (`BK.applyEffects`) | Cambios permanentes: recursos, personas que llegan, mueren o se van, relaciones, confianza, lugares, comunidades, amenaza, salas destruidas… |
| Registro | `S.story.decisions`, `S.story.chronicle` | Cada decisión y cada acontecimiento importante. Se guarda en la partida y cualquier misión puede consultarlo |
| Campaña | `js/story.js` + `js/content/bloque*.js` | Bloques → misiones → objetivos → decisión → consecuencias |
| Acontecimientos | `js/content/acontecimientos.js` | Llegadas, episodios personales y sucesos del refugio, con sus condiciones de activación |
| Personajes | `js/data.js` + `js/story.js` | Descubrimiento progresivo, confianza, relaciones dinámicas, evolución psicológica, capítulos personales |
| Muerte | `js/sim.js` (`BK.die`) + `js/story.js` | Muerte permanente con duelo, culpa, cambios de relaciones e historias inconclusas |
| Construcción | `js/config.js` (`req` del catálogo) | Las instalaciones dependen de investigación, otras salas, objetos, personas con la capacidad necesaria o hitos de campaña |

## 2. Cómo se añade un bloque nuevo

1. Crea un archivo nuevo, por ejemplo `prototype/js/content/bloque1.js`.
2. Añade una línea en `index.html` después de `bloque0.js`: `<script src="js/content/bloque1.js"></script>`.
3. Registra el bloque con la plantilla de abajo. No hace falta tocar el motor.

```js
BK.registerBlock({
  id: 'b1', order: 1, status: 'borrador',          // 'borrador' hasta que el director lo apruebe
  n: 'Nombre del bloque',
  context: 'Contexto narrativo que se muestra al empezar.',
  goal: 'Objetivo general del bloque.',
  characters: ['irene', 'ramiro'],                   // personajes implicados
  unlock: [{ blockDone: 'b0' }, { pop: 8 }],          // requisitos de desbloqueo
  onStart: [ /* consecuencias al empezar */ ],
  missions: [
    {
      id: 'b1m1', n: 'Nombre de la misión', who: ['irene'],
      brief: 'Texto breve de la misión.',
      requires: { missionDone: 'b0m5' },             // opcional; por defecto, la misión anterior terminada
      needsAlive: ['irene'],                          // si muere o se va, la misión fracasa
      objectives: [
        { t: 'Texto del objetivo', cond: { built: 'enfermeria' } },
        { t: 'Otro objetivo', cond: { trust: ['irene', 40] } }
      ],
      decision: {                                     // opcional: decisión al cumplir los objetivos
        id: 'b1_algo', q: 'Pregunta', text: 'Situación',
        options: [
          { id: 'a', t: 'Opción A', d: 'Qué puede pasar', effects: [{ trust: ['irene', 10] }] },
          { id: 'b', t: 'Opción B', d: '…', cond: { built: 'esclusa' }, effects: [{ leave: ['irene', 'Se fue.'] }] }
        ]
      },
      onStart: [], onDone: [], onFail: []
    }
  ],
  complete: null,                                      // condición extra para cerrar el bloque
  rewards: [],                                         // consecuencias al completarlo
  consequences: 'Resumen de lo que cambia en el mundo.'
});
```

Una misión sin decisión se completa al cumplir sus objetivos, y sus `onDone` deben tener alguna consecuencia. Una misión con decisión se detiene hasta que el jugador elige. La elección queda en `S.story.decisions[id]`.

## 3. Condiciones disponibles

Una lista `[a, b]` significa *a y b*. `{ any: [a, b] }` significa *a o b*. `{ not: a }` niega `a`.

| Clave | Ejemplo | Se cumple si… |
|---|---|---|
| `pop` | `{ pop: 8 }` | hay al menos 8 habitantes |
| `built` / `placed` | `{ built: 'taller' }` | hay una sala terminada (o una obra iniciada) de ese tipo |
| `builtCount` / `tier` / `staffed` | `{ tier: ['mando', 3] }` | número de salas, nivel de mejora, sala con personal |
| `research` | `{ research: 'medicina' }` | investigación completada |
| `item` / `res` | `{ item: ['antena', 1] }`, `{ res: { food: 50 } }` | objetos o recursos disponibles |
| `flag` / `noFlag` | `{ flag: 'k7' }` | marca de historia activa |
| `decision` / `noDecision` | `{ decision: ['llegada_irene', 'reject'] }` | se tomó esa decisión (u opción concreta) |
| `blockDone` / `blockActive` | `{ blockDone: 'b0' }` | estado de un bloque |
| `missionDone` / `missionFailed` | `{ missionDone: 'b0m4' }` | estado de una misión |
| `expedition` / `expeditionSent` / `expReturned` / `expeditions` | `{ expedition: 'caspe' }` | expediciones completadas, enviadas, de vuelta, total |
| `person` / `inside` / `dead` / `gone` / `known` | `{ dead: 'mateo' }` | vive en el refugio, está dentro, murió, se marchó, ha pasado por el refugio |
| `rel` / `relBelow` | `{ rel: ['yusuf', 'samira', 60] }` | relación entre dos personas |
| `trust` | `{ trust: ['irene', 40] }` | confianza de alguien en el director |
| `days` / `daysIn` / `hour` | `{ daysIn: ['diego', 2] }` | días de partida, días de alguien en el refugio, hora |
| `skill` | `{ skill: ['medicina', 6] }` | alguien presente tiene esa capacidad |
| `did` / `counter` | `{ did: ['assigned', 1] }` | el jugador hizo la acción desde que empezó la misión (o en total) |
| `eventDone` | `{ eventDone: 'irene' }` | acontecimiento resuelto |
| `idleMax` / `deaths` | `{ idleMax: 0 }` | adultos sin puesto, muertes totales |
| `place` / `community` | `{ place: 'caspe' }` | lugar descubierto en el mapa, comunidad conocida |

## 4. Consecuencias disponibles

| Clave | Ejemplo |
|---|---|
| `res`, `item` | `{ res: { food: -20 } }`, `{ item: ['antena', 1] }` |
| `flag`, `unflag` | `{ flag: 'seccionC' }` |
| `addPerson` | `{ addPerson: 'samira', quarantine: true, trustStart: 5 }` |
| `kill`, `leave` | `{ kill: ['ramiro', 'cubriendo la retirada'] }`, `{ leave: ['diego', 'Se llevó la moto.'] }` |
| `rel`, `trust` | `{ rel: ['ramiro', 'diego', -20] }`, `{ trust: ['*', -5] }` |
| `moral`, `stress` | `{ moral: -10 }` |
| `research` | `{ research: 'virologia' }` |
| `place`, `community` | `{ place: 'caspe' }`, `{ community: { id: 'x', n: 'Nombre', d: 'Descripción' } }` |
| `threat` | `{ threat: 1.5 }` |
| `destroy` | `{ destroy: 'invernadero', why: 'Incendio' }` |
| `event` | `{ event: 'id_de_acontecimiento' }` (lo dispara) |
| `reveal`, `chapter`, `psych` | `{ reveal: ['irene', 'secret'] }`, `{ chapter: ['irene', 3] }`, `{ psych: ['irene', 'Texto'] }` |
| `chron`, `say` | `{ chron: 'Texto para la crónica' }` |

## 5. Acontecimientos

```js
BK.registerEvent({
  id: 'id', kind: 'arrival' | 'episode' | 'system',
  when: [/* condición */],            // se activa solo cuando se cumple (sin when o con manual: true, solo desde una consecuencia { event })
  who: ['ramiro', 'diego'], title: '…', text: '…',
  choices: [{ id, t, d, cond?, effects }],          // episodios y sucesos
  // llegadas:
  people: ['nadia', 'hana'], lead: '…', intel: ['…'], hidden: ['…'], split: ['nadia'], window: 150,
  on: { accept: [], investigate: [], quarantine: [], split: [], reject: [], perdida: [] }
});
```

Las llegadas abren una decisión sin plazo (desde v0.6): aceptar, investigar (descubre los datos ocultos), cuarentena (requiere Esclusa), dividir el grupo o rechazar. La decisión queda registrada como `llegada_<id>`.

## 6. Personajes

- **Descubrimiento progresivo:** el perfil se divide en secciones (`BK.PROFILE`). Cada una se revela con una condición. Por defecto: personalidad al primer día, valores al segundo, *antes del colapso* con confianza 20, *durante* con 25, miedos con 35 (o 6 días), objetivo con 40, conflicto con 50. El secreto solo se revela con un acontecimiento. Cada personaje puede fijar sus propias reglas en `data.js` con `reveal: { clave: condición }`.
- **Campos sin texto:** si un campo del personaje no existe (por ejemplo `before`), el juego muestra «Pendiente de redacción» en lugar de inventarlo.
- **Capítulos personales:** el capítulo I se conoce al llegar. Los abiertos (`open: true`) se desbloquean con días en el refugio y confianza. Los cerrados esperan a la marca `cap_<id>_<n>`, que pondrá un bloque de campaña con `{ chapter: [id, n] }`. Un capítulo también puede tener `cond` propia.
- **Confianza:** sube con buena moral, cama y un puesto adecuado. Baja con moral baja, con rechazos a personas queridas y con muertes que el jugador provocó. Con moral y confianza muy bajas, una persona puede pedir marcharse.
- **Relaciones:** se basan en `data.js`, cambian con el trabajo compartido, las peleas, los duelos y las consecuencias, y afectan a las expediciones y a los conflictos (las hostilidades fuertes pueden acabar en peleas con heridos o muertos).

## 7. Muerte permanente

Las muertes pueden llegar por expediciones, asaltos nocturnos, accidentes de trabajo, peleas, enfermedad, hambre o sed, o por consecuencias de la historia. No hay resurrección. Al morir alguien:

- quienes tenían un vínculo fuerte (≥ 35) entran en duelo: moral −20, estrés +20 y −30 % de rendimiento durante 3 días;
- si la muerte fue consecuencia de una decisión del director, quienes tenían un vínculo muy fuerte (≥ 60) pierden confianza en él;
- los compañeros de expedición de alguien que murió quedan peor vistos por sus allegados;
- quienes comparten duelo se acercan entre sí;
- la crónica registra la muerte y cuántos capítulos de su historia quedan sin conocer;
- las misiones que necesitan a esa persona (`needsAlive`) fracasan y aplican su `onFail`.
