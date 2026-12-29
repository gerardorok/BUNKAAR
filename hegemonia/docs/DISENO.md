# HEGEMONÍA · Diseño previo y plan de la Fase 1

> No gana necesariamente el país más fuerte. Gana el que mejor entiende el tablero.

Este documento responde a los diez puntos del prompt maestro (sección 24) antes de programar. Las cifras viven en un solo sitio, [`src/datos/balance.js`](../src/datos/balance.js); aquí se explican las reglas.

## Contradicciones detectadas y cómo se resuelven

| # | Contradicción | Resolución |
|---|---|---|
| 1 | Partidas de 10–15 minutos, 20 países y hasta 12 humanos. Con turnos por orden, cada jugador esperaría más de lo que juega. | **Turnos simultáneos.** Todos planifican a la vez con el mismo reloj y el motor resuelve todo junto. 20 turnos de 40 s son unos 13 minutos como máximo. |
| 2 | La guerra territorial está en la Fase 2, pero el anexo la declara «fundamental e irrenunciable». | **Se adelanta a la Fase 1**: provincias, guerra, ocupación, anexión y fronteras vivas. Aire, mar y espionaje siguen en la Fase 2. |
| 3 | «Impredecible» y «completamente determinista». | La incertidumbre sale de las **órdenes ocultas y simultáneas** de los demás, nunca de un dado. El pronóstico de batalla es exacto si el rival no mueve nada. |
| 4 | Un juego sin azar con IA determinista repite la partida si repites las decisiones. | La **variante de personalidades** se elige y se ve antes de empezar. Es configuración inicial, no azar (permitido en la sección 15). |
| 5 | «Mayor tolerancia a errores» de la IA principiante sin azar. | La IA principiante **razona peor** (umbrales prudentes, menos órdenes, no flanquea), no tira dados para fallar. |
| 6 | Inteligencia es una de las seis áreas de inversión, pero el espionaje llega en la Fase 2, y no puede haber botones sin efecto. | En la Fase 1 hay **cinco áreas**. Inteligencia aparece cuando haga algo. Hasta entonces la información militar es pública. |
| 7 | «El color cambia de inmediato» y turnos simultáneos. | Cambia en el instante de la resolución. La animación se dibuja encima de un estado ya definitivo: no retrasa nada. |
| 8 | Ocupar debe dar ventajas, pero no ser riqueza gratis. | Ocupar rinde poco, cuesta dinero y exige guarnición. Solo **anexionar** convierte la conquista en economía. |

## 1. Arquitectura técnica

```
src/datos/     países, provincias, geometría, balance, textos   (solo datos)
src/motor/     reglas: turno, economía, militar, territorio, diplomacia, objetivos   (sin DOM, sin reloj, sin azar)
src/ia/        decide órdenes leyendo el mismo estado que un humano; usa las mismas órdenes
src/partida/   anfitrión: reúne órdenes, llama a la IA, resuelve, guarda. En multijugador, esto es el servidor
src/ui/        mapa en canvas, paneles y avisos. Lee el estado y envía órdenes; nunca calcula resultados
```

- JavaScript con módulos ES, **sin dependencias en ejecución**. Funciona en ordenador y móvil.
- El estado es un objeto JSON. Mismo estado + mismas órdenes = mismo resultado, siempre. De ahí salen gratis el guardado, las repeticiones, las pruebas automáticas y el multijugador.
- El motor valida todo dos veces: al recibir la orden y al resolverla. La interfaz no puede hacer trampas.

**Camino al multijugador (Fase 5).** El anfitrión pasa a ejecutarse en un servidor. Los clientes envían órdenes, el servidor resuelve y reparte el estado con su huella (`stateHash`) para detectar desincronizaciones. Reconectar es volver a pedir el estado.

## 2. Mecánicas principales

Cada turno se reparten tres bienes escasos entre fines que compiten:

- **Dinero**: inversiones, tropas, mantenimiento, ayuda exterior y anexiones.
- **Recursos**: reclutar, fortificar y atacar. Una guerra larga los agota.
- **Capacidad industrial**: cuánto se puede construir **o** reclutar por turno. No se acumula.

Cinco áreas de inversión: Economía, Ejército, Tecnología, Infraestructura y Diplomacia. El coste se escala al tamaño del país para que desarrollarse cueste a todos un esfuerzo parecido.

## 3. Modelo de datos

```
estado
 ├ config        turnos, segundos, dificultad, variante, rivales activos…
 ├ turn, over
 ├ countries[id] money, res, dev{eco,mil,tec,inf,dip}, reputation, influence, ai{personality,memory}
 ├ provinces[id] owner, occupier, troops, fort, entrench, battleTurn, resistance, history[]
 ├ relations[a|b] trust, treaty (alianza | pacto | nada), trade, war, truceUntil
 ├ proposals[]   ofertas pendientes de respuesta
 └ log[]         acontecimientos (categoría, importancia, país, provincia, respuestas)
```

Lo fijo de cada provincia (nombre, geometría, país de origen, terreno, valores, puertos, minas) está en los datos y **no se copia** al estado. La situación de una provincia (nacional, ocupada, anexionada o disputada) **se calcula** a partir de propietario, ocupante y último combate; no se guarda aparte, así que no puede contradecirse.

20 países y 118 provincias: agrupaciones de estados y departamentos reales. La geometría se guarda como arcos compartidos entre provincias vecinas. Una frontera nacional es, literalmente, un arco cuyos dos lados tienen distinto dueño: cuando cambia el dueño, cambia la frontera.

## 4. Turnos

Durante el turno se planifican órdenes (se pueden cancelar) y se negocia (con efecto inmediato). Al pulsar «Terminar turno» o agotarse el reloj, el motor resuelve en este orden fijo:

1. Rupturas de tratados y declaraciones de guerra.
2. Mercado, inversiones, fortificaciones y pago de reclutas.
3. Movimientos propios (los refuerzos llegan **antes** del combate).
4. Combates, de mayor a menor fuerza atacante. Si dos ejércitos se atacan mutuamente, avanza solo el más fuerte.
5. Anexiones, resistencia en zonas ocupadas y llegada de reclutas.
6. Ingresos, mantenimiento y deserciones por impago.
7. Objetivos, puntos de hegemonía y final de partida.

Los empates se deshacen por identificador, nunca por azar.

## 5. Economía

`ingresos = Σ valor de provincia × situación × desarrollo × estabilidad + comercio − mantenimiento − ocupación`

| Situación | Rinde a quien la controla | Coste |
|---|---|---|
| Nacional | 100 % | — |
| Disputada | la mitad de lo que rendiría | — |
| Ocupada | 35 % | dinero cada turno y guarnición mínima; si falta, se subleva |
| Anexionada | 80 % | pago único y desgaste de reputación |

La **estabilidad** se calcula: baja al perder la capital, al tener provincias ocupadas y con guerras largas. Baja los ingresos y empuja a negociar. Si no se puede pagar el mantenimiento, las tropas desertan: nunca hay dinero negativo.

## 6. Militar

Una sola rama en la Fase 1 (terrestre, con desembarcos por rutas marítimas). Poder de cada bando:

- **Ataque**: tropas × doctrina y tecnología × logística (conexión con la capital) × flanqueo (atacar desde varias provincias) × penalización por desembarco.
- **Defensa**: (tropas + milicia local) × doctrina y tecnología × terreno × fortificación × infraestructura × atrincheramiento + apoyo de aliados vecinos.

Gana el mayor. Las bajas siguen la ley cuadrática de Lanchester: concentrar fuerzas sale mucho mejor que repartirlas. El defensor vencido se retira si tiene adónde; si está rodeado, se rinde.

## 7. Diplomacia

Fase 1: alianza, pacto de no agresión, tratado comercial, ayuda económica, guerra, paz (blanca o con cesión de lo ocupado) y ruptura.

- **Confianza** entre cada par y **reputación** mundial. Atacar sin declarar guerra antes, romper un pacto o traicionar a un aliado cuestan cada vez más.
- Un aliado atacado pide ayuda. No acudir enfría la alianza y al final la rompe.
- Hay un máximo de alianzas, para que no se formen bloques invencibles.

## 8. Inteligencia artificial

Cada IA repite cuatro pasos: **leer** el tablero (amenazas, debilidades, líder), **elegir postura** (desarrollar, defender, expandir, contener al líder), **repartir** el presupuesto y **dar órdenes**. Las ocho personalidades cambian los pesos de todos los pasos. La memoria (plan de guerra, agravios) viaja en el estado.

La dificultad cambia **cómo razona**, no cuánto recibe: umbral de riesgo, número de ofensivas por turno, flanqueo, concentración previa de tropas, búsqueda de puntos y coordinación contra el líder. Ninguna recibe recursos extra.

## 9. Interfaz

Mapa a pantalla completa. Arriba, recursos, turno y reloj. A un lado (abajo en el móvil), un único panel que cambia según lo que tocas. Los avisos son visibles siempre y llevan sus respuestas incorporadas. Dos capas de color: política y de relaciones.

**Identidad**: el mapa escolar de papelería («división política, con nombres») llevado a un tablero de guerra. Los acontecimientos se cuentan como titulares de prensa.

| Situación | En el mapa |
|---|---|
| Nacional | color del país |
| Ocupada | color del ocupante con rayas del color del dueño legal |
| Anexionada | color sólido del nuevo dueño; la frontera histórica queda punteada |
| Disputada | trama roja y borde de frente activo |

## 10. Victoria

**Puntos de Hegemonía (PH)**, recalculados cada turno a partir del estado: se ganan y también se pierden.

- Objetivos por niveles medidos **contra el propio punto de partida** (crecimiento, tecnología, expansión, influencia, coalición): un país pequeño puede cumplirlos.
- Liderazgos absolutos: primera economía, primer ejército, primera tecnología, primera influencia.
- Penalización por provincias nacionales perdidas y por la capital.

Gana quien alcance la meta de PH **y la sostenga un turno más** (los demás reciben el aviso y pueden impedirlo), quien domine una gran parte del valor del mapa, o quien tenga más PH en el último turno.

## Riesgos de balance que se vigilan

| Riesgo | Freno |
|---|---|
| Bola de nieve del conquistador | coste de ocupación, guarniciones, sobreextensión, coaliciones contra el líder |
| Grandes contra pequeños | valores comprimidos (4 a 1, no 60 a 1), costes a escala, objetivos relativos |
| Encerrarse y no jugar | sin expansión ni diplomacia no se llega a la meta |
| Asalto oportunista en el último turno | lo ocupado puntúa la mitad que lo anexionado |
| Bloques imbatibles | máximo de alianzas y obligación de acudir |

`npm run simular` juega partidas completas solo con IA y mide victorias, supervivencia y duración por país.

## Decisiones que quedan en manos del director creativo

1. **Qué es América Latina.** Se usan los 20 Estados soberanos de lengua española, portuguesa y francesa, Haití incluido. Belice, Guyana, Surinam, Guayana Francesa y Puerto Rico se dibujan como zona neutral no jugable.
2. **Territorios en disputa real** (Malvinas, Esequibo). Quedan neutrales y fuera del juego. Convertirlos en contenido es una decisión editorial.
3. **Repositorio.** El juego vive en `hegemonia/`, aislado de BUNKAAR, y puede mudarse a un repositorio propio.
4. **Servidor para la Fase 5.** Pendiente; no condiciona nada de lo anterior.

## Plan de implementación de la Fase 1

1. Geometría real de provincias, arcos y vecindades.
2. Motor con pruebas automáticas.
3. IA que juega partidas completas contra sí misma; ajuste de balance con simulaciones.
4. Interfaz, reloj, avisos y guardado.
5. Verificación en navegador de los ocho pasos obligatorios del sistema territorial, en ordenador y móvil.
