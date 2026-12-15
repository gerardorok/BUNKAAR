# Bloque 0 · Prólogo «La luz del búnker»: BORRADOR para aprobación

**Estado:** borrador. Está implementado y se puede jugar, pero espera la aprobación del director creativo.
**Archivo:** `prototype/js/content/bloque0.js`

Para no adelantar decisiones narrativas, este bloque solo usa hechos que ya estaban en el diseño: los fundadores, que Tomasz encontró el búnker y encendió la luz, y la gasolinera de la Ruta 32.

> **Cambio del 15/12/2026 (decisión de Gerardo):** Irene es fundadora y está en el refugio desde el inicio. Se retira la misión 5, «Una mujer en la puerta», y con ella la decisión `llegada_irene`. Su llegada (acontecimiento `irene` en `acontecimientos.js`) se conserva en el archivo, sin uso, por si se quiere recuperar. Sus cuatro primeras misiones son el tutorial: enseñan el juego con acciones reales y se pueden omitir.

| | |
|---|---|
| **Contexto** | Tres años después del colapso, Tomasz encontró el búnker buscando gasóleo y encendió la luz. Con él bajaron Lucía, Mateo, Ramiro, Yusuf e Irene. Tienen un generador, unas literas y agua para muy pocos días. |
| **Objetivo general** | Sobrevivir a los primeros días: asegurar el agua, organizar el trabajo, y salir a por suministros. |
| **Personajes** | Tomasz, Lucía, Mateo, Ramiro, Yusuf, Irene |
| **Desbloqueo** | Al empezar la partida |
| **Completar** | Las cuatro misiones terminadas (u omitidas, en el caso de las del tutorial) |

## Misiones

| # | Misión | Qué enseña o cuenta | Objetivos (acciones reales) | Consecuencia |
|---|---|---|---|---|
| 1 | Reconocer el búnker *(tutorial)* | Cámara y recursos | Arrastrar y pellizcar · abrir un recurso | Siguiente misión |
| 2 | Agua antes que nada *(tutorial)* | Construcción, tiempo, asignación | Construir un Pozo donde se quiera · acelerar el tiempo · asignar a alguien al pozo | Producción de agua (el pozo construido) |
| 3 | Quién hace qué *(tutorial)* | Fichas de personajes, mejoras, puestos | Abrir una historia · mejorar una sala · que ningún adulto quede sin puesto (obliga a construir otro lugar de trabajo) | Refugio organizado; un Taller suma una cuadrilla de obra |
| 4 | La gasolinera *(tutorial)* | Expediciones | Enviar la expedición a la Gasolinera Ruta 32 · esperar su regreso | Botín, gasolinera en el mapa, abre «Rebuscar en Alcarria Vieja» |

Al completar el bloque, la crónica registra «Bloque completado: «Prólogo · La luz del búnker»». Las partidas guardadas antes del cambio incorporan a Irene al cargarse, salvo que el jugador la hubiera rechazado o muerto. El **Bloque 1 no existe**: la pestaña Campaña lo muestra como «Pendiente de diseño».

## Contenido heredado de v0.1, convertido al sistema nuevo (también BORRADOR)

Estos textos ya existían en la v0.1. Se han convertido en acontecimientos con condiciones, pero no son decisiones narrativas nuevas. Todos llevan la etiqueta «Borrador» dentro del juego.

**Llegadas** (`js/content/acontecimientos.js`): después del prólogo y repartidas por días y población:

- Dos científicas del ferry (Nadia y Hana)
- Un mecánico con una moto (Diego)
- Un repartidor y una bombera
- Una joven que pregunta por Yusuf (Samira)
- Una controladora aérea y un ingeniero
- Una pareja con ella embarazada
- Un camionero y una atleta
- Tres supervivientes de una mina
- Un electricista y un pescador noruego
- El grupo de la puerta norte (Marta, Noa, Bilal y el chico)

**Episodios personales**, sacados de semillas que ya estaban en las relaciones de v0.1:

| Episodio | Se activa cuando… | Opciones |
|---|---|---|
| Ramiro reconoce a Diego | Ambos dentro y Diego lleva medio día | Hacerlo público · que quede entre ellos · hablar antes con Diego |
| La llave de la armería | Hay Armería y están Ramiro y Diego | Ramiro · Diego · el director |
| Yusuf y Samira | Ambos en el refugio | (reencuentro sin elección; los une y sube la moral) |
| «Yo te he visto antes» | Nadia lleva un día y está Irene | Pedir a Irene que lo aclare · no intervenir · hablar con Nadia |

**Capítulos cerrados de v0.1:** algunos personajes tienen capítulos cerrados con pistas que mencionan tramas futuras (por ejemplo, San Lázaro). El juego no los desbloquea. Los muestra como «Un acontecimiento de campaña aún no escrito» y presenta la pista antigua como «Nota de diseño de v0.1, sin aprobar».

## Preguntas para el director creativo

1. ¿Apruebas el prólogo tal como está, o quieres cambiar el contexto, el objetivo, las misiones o el orden?
2. ¿Irene debe ser la primera llegada? ¿Qué consecuencias de su aceptación o rechazo quieres que consulte el Bloque 1?
3. ¿Mantienes las llegadas y los episodios heredados, los reescribes o los quitas?
4. ¿Cuál es el contexto, el objetivo y el desbloqueo del Bloque 1? Lo implementaré solo cuando lo definas.
