# BUNKAAR · Infección y mordeduras (v0.8)

Este documento describe cómo funciona Hécate dentro del juego. Respeta lo que ya está en el GDD (§9): el virus se transmite sobre todo por **mordidas** y por **contacto con fluidos infectados**, y quien muere por Hécate se levanta. No añade biografías ni historia nueva a ningún personaje: las mordidas son consecuencia de lo que pasa en la partida.

Código: `prototype/js/sim-infection.js` (reglas) y `prototype/js/config.js` (`BK.VARIANTS`, `BK.ZONES`, `BK.NOISE`, `BK.INFECTION`, todo ajustable).

## 1. Una mordida no transforma al instante

Una exposición abre una **enfermedad** con una **carga** de 0 a 100 que cambia cada hora de juego.

| Etapa | Carga | Qué pasa |
|---|---|---|
| Incubación | 0–24 | Sin síntomas visibles. Una mordida oculta pasa desapercibida |
| Síntomas | 25–59 | Fiebre: la piel se ve más pálida y verdosa; empieza a perder salud |
| Grave | 60–84 | Pierde salud más rápido; tiembla en su sitio |
| Crisis | 85–99 | El director decide qué hacer (ver §3) |
| — | 100 | Muere por la infección y **se levanta** |

- **Si la carga baja a 0** (y han pasado al menos 12 horas), la persona **se recupera y sobrevive**. Queda registrado en su ficha («Sobrevivió a la infección»), sube su ánimo y el del refugio, y gana confianza si la cuidaste.
- **Gravedad** (1 a 3): depende de la variante que mordió y del azar. Cada hora suma 1,1 / 1,6 / 2,3 de carga. El contacto con fluidos suele ser más leve que una mordida.

## 2. Los cuidados frenan la carga

La ficha de la persona muestra la carga, la **tendencia por hora** («Empeora +1,6 por hora» o «Mejora −0,8 por hora») y qué cuidados está recibiendo. Así se entiende de un vistazo si se va a salvar.

| Cuidado | Resta por hora |
|---|---|
| Ingresada en la Enfermería | 0,5 + Medicina del mejor sanitario **asignado** a la Enfermería ÷ 5 + 0,25 por cada nivel de mejora de la sala |
| Medicamentos (gasta 0,2 por hora) | 1 en la Enfermería · 0,8 en la esclusa |
| Laboratorio con Virología investigada | 0,5 |
| Aislamiento en la esclusa | 0,3 |
| Descanso (en cama, aislado o dormido) | 0,25 |

Ejemplos: una mordida leve se cura con poco; una muy seria necesita un sanitario de verdad **y** medicamentos. Si los medicamentos se acaban a mitad del tratamiento, la tendencia cambia y se ve en la ficha. Los pacientes de la Enfermería ya no pasan hambre: les llevan la comida a la cama.

## 3. Decisiones del director

**Cuando se descubre una exposición** aparece un acontecimiento con estas opciones (las que no se pueden elegir aparecen desactivadas con el motivo):

- **Tratar en la enfermería**: requiere una Enfermería en funcionamiento. Es la mejor opción para salvar a alguien.
- **Aislar en la esclusa**: requiere la Esclusa. El tratamiento es más débil, pero si muere no hará daño a nadie. A sus amigos les duele verle encerrado.
- **Limpiar y cauterizar la mordida** (solo mordidas con carga menor a 30): requiere a otra persona con Medicina 5 o más. Le cuesta 25 de salud y mucho estrés, pero baja mucho la carga y la gravedad. Si se hace tarde, apenas sirve.
- **Vigilar y que siga con su vida**: sigue trabajando sin tratamiento y la carga sube.

Los cuidados se pueden cambiar en cualquier momento desde la ficha («Tratar», «Aislar», «Solo vigilar»).

**Cuando llega a crisis** aparece otro acontecimiento:

- **Atarle a la cama y seguir luchando**: sigue recibiendo cuidados; si muere, no se levanta suelto.
- **Quedarse a su lado y confiar**: sus amigos se acercan a esa persona y a ti; si muere, se levanta entre ustedes.
- **Poner fin a su sufrimiento**: muere ahora y no se levanta. Es una muerte por decisión tuya: sus amigos pierden confianza y ánimo, y el resto lo recuerda.

## 4. Mordidas ocultas

Si no hay Esclusa, una persona puede **callarse** una mordida (más probable si es ansiosa o reservada, menos si confía mucho en ti; los menores nunca la ocultan). No aparece nada hasta que llegan los **síntomas**: entonces se descubre, los demás se fían menos de esa persona y se abre la decisión. Con una Esclusa construida, la revisión al volver detecta siempre la mordida.

## 5. Quien muere por la infección se levanta

- **Atado** o **aislado en la esclusa**: se levanta sin hacer daño y lo abaten.
- **En el exterior**: se registra en la crónica.
- **En cualquier otro caso**: aparece un **infectado suelto** dentro del refugio (un corredor) en el nivel donde murió. Persigue a la persona más cercana de su nivel, ataca cada cierto tiempo (herida y posible mordida) y los adultos cercanos pelean con su Combate; con Armería y munición, disparan. Si no queda nadie en su nivel, un grupo armado baja a buscarlo. Tiene una barra de vida sobre la cabeza.

## 6. Variantes (GDD §9.1)

| Variante | Peligro | Mordida infecta | Fluidos | Cómo se ve y se mueve |
|---|---|---|---|---|
| **Errante** | Bajo | 35 % | — | Lento, verde grisáceo, en grupo |
| **Corredor** | Alto | 50 % | — | Infectado reciente, piel aún rosada, corre |
| **Ahogado** | Medio | 45 % | 5 % | Azulado, ropa empapada, gotea, más lento |
| **Bilis** | Medio | 25 % | 18 % | Hinchado, pústulas y una neblina verdosa: contagia a quien está cerca aunque no lo muerda |
| **Susurrante** | Muy alto | 45 % | — | Delgado y alto, con capucha |

Mudas y Colmena (variantes excepcionales del GDD) **no están implementadas**.

## 7. Zonas: dónde hay infectados

Cada lugar del mapa tiene una **densidad** y una mezcla de variantes (se ven en el Mapa, junto a cada lugar conocido):

| Lugar | Densidad | Predominan |
|---|---|---|
| Alrededores del refugio | Baja | Errantes |
| Gasolinera de la Ruta 32 | Baja (zona relativamente tranquila) | Errantes |
| Desguace de la carretera de Peñalba | Moderada | Errantes, Bilis |
| Alcarria Vieja | Alta | Errantes, Corredores, Bilis |
| Puente Caspio | Alta | Corredores |
| Repetidor de la sierra | Muy alta | Susurrantes |
| Embalse de Las Tejas | Extrema (territorio extremadamente peligroso) | Ahogados |

Qué cambia la presencia de infectados:

- **Densidad de la zona**: ajusta la probabilidad de éxito de la expedición y decide qué variante hiere a quien vuelve herido.
- **Actividad humana**: cada salida **agita** la zona (más con Asalto, poco con Sigilo). La agitación baja con los días. Se avisa al preparar la expedición.
- **Noche**: salir de noche resta probabilidad, más donde hay corredores.
- **Ruido del refugio**: generadores, planta eléctrica, taller, armería, gimnasio, defensas y la propia gente hacen ruido. Más ruido, más asaltos nocturnos y más fuertes. Se ve en el Refugio («Ruido del refugio»).
- **Amenaza**: con más amenaza, los asaltos y los infectados de la superficie incluyen corredores y, más adelante, bilis.

## 8. Dónde se expone la gente

- **Expediciones**: cada herido puede haber sido mordido (según la variante de la zona). Cerca de bilis y ahogados, cualquiera del equipo puede recibir fluidos, más si la salida fracasa.
- **Asaltos nocturnos**: cada herido puede haber sido mordido.
- **Infectado suelto dentro del refugio**.

## Límites honestos de esta versión

- La enfermedad por hacinamiento sigue siendo aparte y no es Hécate.
- El infectado suelto no cambia de nivel ni abre puertas; la gente no huye de él: sigue su rutina y los adultos cercanos pelean.
- Las expediciones se resuelven con una tirada; no hay combate visible fuera del refugio.
- El retrato de la ficha no cambia con la infección (sí la figura en el refugio).
- El arte es procedimental (dibujado por código), como en el resto del prototipo; las variantes son la misma figura base con otro color, proporción y animación.
- Los números están pensados para que se entienda y haya decisiones, no ajustados con muchas partidas: conviene probarlos jugando.
