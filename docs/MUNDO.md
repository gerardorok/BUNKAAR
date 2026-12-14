# Mundo abierto y comunidades (v0.9)

Este documento describe el mundo exterior del prototipo: regiones, lugares, exploración, saqueo, transporte, encuentros en ruta y comunidades que viven por su cuenta. Corresponde a las secciones 8 y 14 del encargo maestro y a la §9.3 del GDD. El código está en `prototype/js/content/mundo.js` (datos), `prototype/js/sim-world.js` (simulación) y `prototype/js/ui-world.js` (mapa y fichas).

## 1. Regiones

Valdoria se divide en cinco regiones. Cada una tiene su peligro base, sus tipos de infectados y un estado que cambia día a día.

| Región | Peligro base | Qué hay |
|---|---|---|
| Bajo Altomira | Bajo | El refugio, la gasolinera de la Ruta 32, Alcarria Vieja, Villaseca, el área de servicio |
| Ribera del Talamí | Alto | San Lorenzo del Talamí, Puente Caspio, la fábrica de conservas, el laboratorio de semillas, el embarcadero, el valle de Los Almendros, el Hospital Clínico San Lázaro |
| Sierra de Peñalba | Alto | El desguace, el repetidor, el cuartel abandonado, La Rinconada, la ermita |
| Cordillera de Arnés | Moderado | Valdecruz, el paso de Puerto Seco; tormentas frecuentes |
| Litoral de Levantina | Muy alto | Puerto Levante, el puerto pesquero de Calablanca |

Cada región tiene dos estados:

- **Presión de hordas (0–100).** Sube cuando una horda migratoria cruza la región y baja poco a poco. La Brigada de Saneamiento la reduce cuando barre una zona. Con presión alta las expediciones son más peligrosas y las comunidades de esa región pierden gente.
- **Tormenta.** Mientras dura, los viajes por la región son más lentos y algo más arriesgados.

Las regiones aparecen en el mapa con su nombre, su estado («En calma», «Agitada», «Horda», «tormenta») y un halo rojo donde hay hordas.

## 2. Lugares

Hay doce tipos de lugar: ciudad, pueblo, carretera, hospital, supermercado, fábrica, estación, base militar, instalación abandonada, laboratorio, refugio independiente y lugar especial.

- **Lugares con expedición propia.** La gasolinera, Alcarria Vieja, Puente Caspio, el desguace, el repetidor y Mequinenza conservan sus expediciones anteriores. Solo se les asignó región y tipo.
- **Lugares saqueables.** Cada uno tiene **existencias finitas** (raciones, medicamentos, materiales, munición, combustible) y una mezcla propia de infectados. Cada saqueo se lleva parte de lo que queda, y el lugar pasa de «casi intacto» a «agotado». Un lugar agotado se puede seguir visitando, pero no da nada.
- **Lugares que no se saquean.** El embarcadero, el valle de Los Almendros, la ermita y Puerto Levante son la base de una comunidad. El Hospital Clínico San Lázaro queda cerrado porque pertenece a la trama principal.

**Cómo se descubren:**

- **Explorar una región.** Es una expedición desde la ficha de la región. Revela los lugares ocultos más cercanos: dos, uno o ninguno según el resultado. También puede encontrar comunidades.
- **Escuchar la radio.** Cada día hay una probabilidad (mayor con la sala de comunicaciones) de oír hablar de un lugar nuevo.

## 3. Expediciones

La preparación sigue siendo la de siempre: equipo, suministros y forma de actuar. Ahora además:

- **Transporte.** Se elige **a pie**, **en la camioneta** (si la hay) o **en barcaza** (con la Cooperativa del Talamí, si hay acuerdo). El transporte cambia las horas de viaje, el riesgo y cuánto se puede cargar.
- **Condiciones del mundo.** La presión de hordas, las tormentas y la zona de infectados entran en las probabilidades, que se ven antes de enviar.
- **Habilidades.** Con ingeniería ≥ 5 en el equipo, se puede encontrar y arrancar un vehículo abandonado en ciertos lugares.
- **Encuentros en ruta.** A mitad de camino puede surgir una decisión: una horda que corta el paso, gente atrapada que pide ayuda, un alijo escondido, una patrulla de otra comunidad, una tormenta o una camioneta abandonada. Cada opción tiene consecuencias reales: tiempo, heridas, exposición a la infección, recursos, relaciones.

## 4. Transporte

| Medio | Estado en v0.9 |
|---|---|
| A pie | Disponible siempre |
| Camioneta | Se consigue en la ruta o en lugares con vehículos (con ingeniería ≥ 5). Gasta combustible por viaje y se desgasta. Se repara en el taller (25 materiales → +40 de estado). Si se rompe, queda inutilizable hasta repararla |
| Barcazas del río | Las ofrece la Cooperativa del Talamí con contacto y buena relación. Se pagan en raciones. Acortan los viajes por la Ribera |
| Tren | **No implementado.** Aparece en la ficha de transporte como «no disponible» |
| Mar | **No implementado** |

## 5. Comunidades

Las cuatro facciones de la §9.3 del GDD viven por su cuenta:

| Comunidad | Base | Carácter |
|---|---|---|
| Cooperativa del Talamí | Embarcadero del Talamí | Comerciante, pacífica, con barcazas |
| La Cosecha | Valle de Los Almendros | Agrícola y agresiva cuando pasa hambre |
| Brigada de Saneamiento | Puerto Levante | Militar. Limpia regiones de infectados y desprecia a los cultos |
| Los Hijos del Silencio | Ermita de la Sierra | Culto. Atrae a la gente desmoralizada |

Cada comunidad tiene población, existencias, producción, rasgos (agresividad, comercio, ayuda), una relación con el refugio (−100 a 100), relaciones con las demás y un estado (Estable, Creciendo, Hambre, Dispersada).

**Lo que hacen solas, cada día:**

- Producen y consumen. Crecen si les sobra comida y pasan hambre si les falta.
- Pierden gente con las hordas de su región.
- Comercian entre ellas.
- La Brigada barre regiones y a veces ataca al culto.
- Las comunidades agresivas y hambrientas asaltan a sus vecinos y, desde el día 8, también al refugio si saben dónde está y es más débil que ellas.
- Si se quedan sin gente, se **dispersan** y los supervivientes se unen a la comunidad más cercana.
- Aparecen **refugios independientes** nuevos (hasta cuatro a la vez).

Todo esto se cuenta en **Noticias del exterior**. Las noticias lejanas solo llegan con la sala de comunicaciones o por la radio.

**Lo que puedes hacer con ellas (desde su ficha en el mapa):**

- **Llamar por radio** para establecer contacto.
- **Visitar.** Es una expedición de negociación que da contacto y mejora la relación.
- **Comerciar.** Ofreces y pides recursos con un valor de cambio por tipo. La comunidad acepta o rechaza según su relación y lo que necesita. Lo pactado llega tras el tiempo de viaje.
- **Regalar** recursos para mejorar la relación.
- **Pedir ayuda**, una vez cada dos días.
- **Pactar:** pacto de no agresión o alianza. Los aliados suman defensa cuando atacan el refugio. Un pacto también se puede romper.
- **Asaltar.** Es una expedición de ataque: botín, pero la relación cae a −60 y lo más probable es que haya represalias.

**Lo que hacen contigo (acontecimientos con decisión):** ofrecer un trato, pedir ayuda cuando pasan hambre, exigir un tributo, ofrecer una limpieza a cambio de recursos (Brigada), intentar llevarse a alguien desmoralizado (Hijos del Silencio) y mandar exploradores que descubren el refugio. Las comunidades más agresivas no mandan exploradores antes del día 7, y nadie asalta el refugio antes del día 8.

## 6. Mapa

La sección **Mapa** muestra Valdoria entera:

- regiones con su estado y halos de horda;
- lugares conocidos;
- comunidades como triángulos coloreados según la relación;
- equipos en camino.

Al tocar una región, un lugar o una comunidad se abre su ficha con acciones reales. El botón **Ampliar el mapa** lo abre a pantalla completa con todos los nombres. Debajo están las listas de regiones, lugares, comunidades, transporte, tipos de infectados y amenaza.

## 7. Nombres nuevos (provisionales)

Para poblar el mapa se inventaron nombres de lugar que no estaban en el GDD ni en la propuesta de Valdoria. Son provisionales y se pueden cambiar en `prototype/js/content/mundo.js` y `prototype/js/config.js`:

- Ribera del Talamí y Sierra de Peñalba (regiones);
- Villaseca, Los Almendros, La Rinconada, Paso de Puerto Seco, Calablanca;
- Ermita de la Sierra, Embarcadero del Talamí;
- la fábrica de conservas y el laboratorio de semillas del Talamí, el cuartel abandonado de la sierra, el área de servicio de la Ruta 32.

Los nombres de las comunidades son los del GDD.

## Límites honestos de esta versión

- **No hay control directo fuera del refugio.** Las expediciones se resuelven por tiempo y probabilidad, con decisiones en ruta. No se maneja a los personajes en el exterior.
- **No hay tren ni transporte por mar.** Solo hay camioneta y barcazas del río.
- **No se elige equipamiento** por persona. No existe un sistema de equipamiento.
- **Las comunidades no envían personajes nuevos al refugio.** Para eso habría que inventar personajes, y eso le corresponde al director creativo. Los Hijos del Silencio sí pueden llevarse a alguien del refugio.
- Las comunidades no tienen personajes con nombre ni diálogo propio. Sus mensajes son textos de sistema.
- El arte del mapa y de las fichas es procedural (dibujado por código).
- **Pregunta abierta sobre la cronología.** El GDD sitúa el inicio en el año 3–4 después del colapso, mientras que el §3 del encargo habla de los primeros días y de regiones que colapsan en momentos distintos. Esta versión no cambia la cronología: las regiones tienen hordas y tormentas variables, pero no un «colapso» progresivo. Hace falta decidir cuál de las dos vale.
