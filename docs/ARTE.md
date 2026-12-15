# Sistema gráfico (v0.4 y v0.5)

La v0.4 es un rediseño solo visual. **No cambia la historia, los personajes, sus datos ni las mecánicas.** `data.js`, `sim.js`, `story.js` y el contenido de la campaña no se han tocado. Las partidas de v0.3 cargan igual.

> **Límite honesto:** todo el arte está **dibujado por código** en Canvas 2D: tinta, sombreado en dos tonos, tramas, brillos y grano. Se acerca al acabado de cómic de la referencia, pero no son ilustraciones pintadas a mano. Para el arte final hará falta un ilustrador; este sistema define estilo, encuadres y paleta, y puede servir de plantilla.

La imagen de referencia se usó solo como guía de estilo. No se ha tomado de ella ningún personaje, nombre, estadística ni elemento de interfaz.

## Archivos

| Archivo | Qué hace |
|---|---|
| `prototype/js/art-looks.js` | `BK.GARB`: el aspecto visual de cada superviviente (complexión, prenda, colores, marcas). Cada entrada lleva un campo `src` con la frase de `data.js` de la que se deriva |
| `prototype/js/art-comic.js` | Retratos de cómic (`BK.portrait`), parpadeo y, desde v0.5, `BK.ART.headSprite`: la cabeza del retrato a tamaño de figura |
| `prototype/js/art-figure.js` | v0.5: figuras del refugio (`BK.drawPerson`, `BK.drawZombie`) articuladas y animadas, y `BK.WORKSTYLE` (cómo trabaja cada tipo de sala) |
| `prototype/js/world.js` | Interiores: `bakeShell()` dibuja una vez por sala las paredes (hormigón, azulejo o chapa), tuberías, cables, conductos, suciedad y viñeta. Los objetos llevan contorno de tinta. Escaleras de mano verticales |
| `prototype/js/ui-story.js` | Ficha de personaje a pantalla completa (`BK.UI.openCard`) |
| `prototype/css/style.css` | Tema carbón y amarillo, textura de grano, ficha, pestañas |

## Retratos

- **Capas:** fondo, pelo trasero, torso con su prenda, orejas, cara, ojos, nariz, boca, barba, pelo delantero, accesorios y acabado (grano y viñeta).
- **Rasgos de la cara:** salen de una semilla por `id` (anchura de cara y mandíbula, ojos, nariz, boca), así que cada persona es siempre igual.
- **Estado de ánimo:** `BK.moodOf(p)` lo toma de las necesidades reales:
  - salud < 40 → herido;
  - moral < 30 → triste;
  - estrés > 72 → tenso;
  - sueño < 22 → cansado.
- **Muertos:** se muestran en gris oscurecido.
- **Animación:** parpadeo (`BK.animatePortrait`) y respiración por CSS en la ficha.
- **Caché:** los retratos se guardan por id, ánimo, tamaño y estado, así que no se redibujan en cada fotograma.

## Aspecto de cada personaje (`BK.GARB`)

Se deriva solo de lo que ya dice `data.js`. Algunos ejemplos:
- la bata y el parche de cinta de Nadia;
- el mono y el chaleco reflectante de Tomasz;
- el pelo con mechas, las gafas con cinta y el pañuelo de Lucía;
- los tatuajes y la grasa de Diego;
- el sombrero de paja de Hana;
- la chaqueta de cocinero de Yusuf.

Hay detalles que los datos no fijan y se han tomado como **elecciones gráficas neutras**: el color de los ojos, el color de algunas prendas o la complexión cuando el texto no la menciona. No son canon. El director creativo puede cambiarlos editando `art-looks.js`, sin tocar nada más.

## Figuras del refugio

- **Tamaño y dibujo:** unos 56 px, con miembros en dos segmentos y contorno de tinta. Usan la prenda y los colores de `BK.GARB`.
- **Poses:** de pie, andando, trabajando, hablando, sentado, tumbado y trepando (de espaldas, en la escalera).
- **Infectados:** usan la misma figura con piel y ropa degradadas.

## Interiores

- **Material de pared por tipo de sala:**
  - hormigón, con juntas y agujeros de encofrado;
  - azulejo, con piezas que faltan (enfermería, laboratorio, cocina…);
  - chapa remachada con óxido (sala eléctrica, taller, esclusa…).
- **Detalles comunes:** zócalo con franja de color por sala, manchas, grietas, tuberías con bridas, cables colgantes, conducto con rejilla en las salas anchas, chapa lagrimada en el suelo, chevrones de peligro en las salas de acero y un rótulo de posición (`P2-05`).
- **Rendimiento:** todo esto se pinta una vez en un lienzo aparte (`r.shell`) y luego se copia, así que no cuesta nada por fotograma. Medido en escritorio a 1600×900:

  | Vista | v0.3 | v0.4 |
  |---|---|---|
  | General | 60,7 fps | 60,7 fps |
  | Zoom | 59 fps | 57,3 fps |

## Escaleras

Son **escaleras de mano verticales** de acero: largueros, peldaños cada 9 px, aros de jaula de seguridad, trampillas en el techo y el suelo, y abrazaderas a la pared. No tienen peldaños horizontales con descansillos. Atraviesan los forjados entre niveles y suben desde la entrada a la superficie (rótulo «SALIDA ↑»). Los supervivientes trepan por ellas con la pose de escalada; en los ascensores se quedan de pie.

## Ficha de personaje

Usa solo datos y funciones que ya existían.
- **Cabecera:** retrato grande, nombre, puesto, sexo, edad, importancia y estado.
- **Pestaña Información:**
  - necesidades en barras;
  - rasgos, solo si ya se han descubierto;
  - confianza;
  - capacidades;
  - puesto, cama y fecha de llegada;
  - botones reales: Asignar, Quitar del puesto, Ver en el refugio.
- **Otras pestañas:** Quién es, Capítulos, Relaciones, Evolución y Recuerdos. Su contenido es el mismo que el del antiguo archivo.

**No hay nivel, experiencia ni equipamiento** en la ficha, porque el juego no tiene esos sistemas; mostrarlos sería simular algo que no existe. Si se aprueba un sistema de equipamiento, la ficha tiene sitio para él.

## Corrección incluida

En v0.3, construir un **almacén** hacía fallar el dibujado del refugio: la función `hash` no estaba definida. En v0.4 está corregido.


---

# v0.5: personajes e interfaz

La v0.5 es, como la v0.4, una fase **solo gráfica y de distribución**. No cambia la historia, el universo, los personajes (nombres, edades, profesiones, rasgos), la gestión, la construcción, la supervivencia ni la progresión. **No se ha quitado ninguna función:** todo lo que había sigue a uno o dos toques, ahora mejor ordenado.

## Retratos (`art-comic.js`, reescrito)

- **Vista de tres cuartos** con la cara girada a la derecha. Cráneo, mandíbula, pómulos, nariz y orejas siguen esa proyección, así que el volumen es coherente.
- **Luz de lámpara cálida desde la derecha** y un contraluz frío. Sombra de cómic con línea de terminador que sigue la forma de cara, cuello y ropa. Sombra bajo la mandíbula, tramas de puntos y grano.
- **Rostro:**
  - ojos con párpados, iris y brillo; los dos ojos se escorzan de forma distinta;
  - cejas según el estado de ánimo; nariz en perfil de tres cuartos; boca con comisuras;
  - arrugas según la edad, barba de varios días, bigote y barba donde los datos lo indican.
- **Pelo:** se dibuja por mechones, con brillo y líneas de tinta que siguen el flujo, y canas donde corresponde.
- **Ropa:** cada prenda de `BK.GARB` se dibuja con pliegues, costuras, texturas de tejido y desgaste. Tipos: punto, sarga, lona, algodón, bata, mono con chaleco reflectante, sudadera, chaqueta de cocinero, camisa con charreteras, chaqueta con correa de fusil, etc.
- **Estado:** la salud y el ánimo cambian la expresión. Con heridas aparecen moratones, corte y vendaje. Los caídos se muestran en gris.

## Figuras del refugio (`art-figure.js`, nuevo)

- **Cuerpo articulado:** caderas, rodillas (cinemática inversa de dos huesos), hombros, codos, torso y cabeza. Las extremidades son cápsulas afiladas con banda de sombra, brillo y contorno de tinta. Las proporciones dependen de la complexión y la edad.
- **La cabeza es el retrato.** `BK.ART.headSprite` dibuja la cabeza con el mismo código que la ficha, a varios tamaños de píxel. Así, el personaje de la ficha es el mismo que camina por el búnker: mismo pelo, gafas, barba, gorra o casco.
- **Ropa de cuerpo entero** a partir de los mismos datos que el retrato:
  - mangas cortas o largas, tatuajes, puños;
  - batas y abrigos con faldón, chaleco reflectante, delantal, bufanda, capucha, botones de cocinero;
  - cinturón y funda, fusil a la espalda, botas.
- **Animaciones:**
  - de pie, con varias posturas de reposo (relajado, brazos cruzados, manos en los bolsillos, en jarras);
  - andar, y correr cuando el tiempo va a ▶▶;
  - subir y bajar escaleras de mano, visto de espaldas;
  - sentarse a comer, dormir (tumbado) y hablar (gesticula; quien escucha se gira hacia quien habla);
  - trabajar según la sala (`BK.WORKSTYLE`): teclear en consolas, herramienta en salas técnicas, cocinar, cuidar plantas, cargar cajas, atender en la enfermería, entrenar, leer, hacer guardia con el fusil.
- **Ramiro cojea:** sus datos dicen que «cojea de la pierna derecha», y la animación lo respeta.
- **Rendimiento:** cada pose se dibuja en un número fijo de fotogramas y se guarda en caché por personaje, pose y escala, con un límite de memoria. Medido en el navegador sin interfaz (Pixel 7, zoom 2,2) unos 43 FPS, frente a 44 en v0.4, con figuras mucho más detalladas. Sin dispositivo real no se ha medido en un Android físico.

## Interfaz: Android y PC

La disposición se elige por el tamaño de la ventana (`BK.layout`): **PC** a partir de 1100 × 600; **Android compacto** por debajo. Las funciones son las mismas en las dos y la identidad visual (carbón, amarillo, grano, tipografía condensada) no cambia.

**Siempre a la vista:**

- personas y camas, comida, agua, energía y materiales;
- obras en curso, reloj y velocidad;
- avisos importantes (infectados en la puerta, decisiones pendientes, expediciones);
- la misión en curso.

| | Android compacto | PC |
|---|---|---|
| HUD | 40 px, indicadores compactos. Medicinas, munición e investigación en el desplegable **+3**, que se pone en rojo si alguno lo está | 48 px, los ocho indicadores con su variación por hora |
| Secciones | Barra vertical de 58 px a la izquierda; deja libre la altura, que es lo que falta en horizontal. Misiones, Relaciones y Recursos en **Más**, con su aviso | Panel lateral de 236 px: las nueve secciones con etiqueta y número de atajo |
| Supervivientes | Sección *Gente* y ficha | Además, lista fija con retrato, actividad y barras de salud y estrés. Un clic abre su estado y centra la cámara |
| Misión en curso | Plegada en una línea; se despliega sola cuando cambia la misión o hay que decidir | Fija en la parte baja del panel lateral |
| Paneles | Hoja lateral estrecha (≤ 46 % del ancho) con texto de 12–14 px. La información secundaria (detalles de sala, capacidades, controles, estado del prototipo) va en secciones plegables que empiezan cerradas | Hoja de 410 px; las mismas secciones empiezan abiertas |
| Construcción | Barra inferior compacta; la barra lateral se oculta mientras dura el modo | La barra de construcción empieza a la derecha del panel lateral |
| Teclado | — | `1`–`9`, `B`, `P`/`Espacio`, `F`, `M`, `+`/`−`, flechas, `Esc` |

La cámara tiene en cuenta el ancho de la barra o del panel lateral (`BK.ui.insets().left`), así que el refugio nunca queda tapado al centrar o alejar. Cada sección plegable recuerda si la abriste.

**Corrección de paso:** en v0.4 el estilo de las barras de la ficha también se aplicaba a las barras de *Estado* del panel de cada persona, y ocultaba sus etiquetas (Comida, Agua…). Ya está corregido.

> **Límite honesto (igual que en v0.4):** retratos y figuras siguen siendo **arte procedural dibujado por código**, no ilustración pintada. La calidad sube mucho respecto a v0.4: volumen, luz, anatomía, ropa y animación. Aun así, no alcanza a un ilustrador profesional, y la imagen de referencia solo se ha usado como guía de estilo.

# Rediseño visual integral (primera entrega)

Solo cambia la imagen; mecánicas, datos, narrativa y simulación quedan igual. Capturas antes/después en `docs/capturas/rediseno/`.

## Iluminación (`world.js`)
- **Mapa de luz por sala.** Cada sala calcula, a ¼ de resolución, un mapa de luz con su penumbra propia (`ATMOS`) más los charcos de luz de sus lámparas. Se aplica con `multiply` sobre la sala ya dibujada, personas incluidas. Se recalcula solo si cambia el tamaño, el nivel o la energía de la sala, o si aparece una fuente de luz nueva.
- **Brillos de la utilería.** Mientras se dibujan los muebles, `glow()` guarda sus brillos (`GLOWQ`) en lugar de pintarlos. Pantallas, fuegos, pilotos y lámparas de cultivo se suman después del mapa de luz: iluminan la sala y no quedan oscurecidos.
- **Personalidad por zona.** Enfermería en blanco frío, laboratorio en verde, invernadero en magenta, planta eléctrica y generador en ámbar, agua y pozo en azul, esclusa en violeta y dormitorios en luz cálida y baja.
- **Precariedad por nivel.** Las salas de nivel I tienen bombilla colgante y parpadeo ocasional; las de nivel III, luminaria de tubo.
- **Efectos discretos** (solo con zoom ≥ 0,6): motas de polvo en los haces, vapor en la cocina, neblina en la esclusa y la ventilación, chispas ocasionales en la planta eléctrica y el taller, goteo en el agua y esporas en el invernadero.

## Materiales
- Chorreones de humedad bajo el techo (más en salas de nivel I y en salas húmedas), manchas de salitre y moho, mugre en el zócalo, suelo gastado y grano fino.
- La utilería tiene volumen: arista superior iluminada y sombra hacia la base.
- **Grupo electrógeno nuevo** (`genset`): bancada, motor con aletas, radiador, volante con cubierta, cuadro con manómetros y mancha de aceite.

## Figuras
- **De espaldas (trepando)**, la prenda exterior y el chaleco reflectante también se ven. Antes desaparecían: Tomasz perdía su chaleco, y Lucía y Nadia su cárdigan y su bata.

## Interfaz
- Acabado de chapa gastada en el HUD, los paneles y las ventanas: grano, biseles en los botones y profundidad en las tarjetas. Las medidas y la distribución no cambian.
- **Corrección en Android horizontal:** los retratos de la lista lateral de la ficha se encimaban. Ahora la lista se desplaza.

# Rediseño visual integral (segunda entrega): utilería

- **Primitivas con volumen** (`world.js`, antes de `PROPS`), con luz cenital, aristas, tornillería, desgaste y óxido:
  - `vbox`: caja metálica o de madera;
  - `cyl`: depósito, bidón o bombona;
  - `pipe`: tubería con bridas;
  - `valve`: volante de válvula;
  - `screenFrame`: cristal y barrido de pantalla;
  - `plank`: madera con veta;
  - `blanket`: manta con pliegues;
  - `crateW`: caja de transporte;
  - `drum`: bidón metálico;
  - `cable`: cable colgante;
  - `table` y `chair`: mesa y silla de tubo;
  - `puddle`: charco o mancha en el suelo;
  - `paper`: hoja clavada.
- **Utilería base redibujada en todas las salas.** Se conservan las posiciones y los tamaños, así que las variantes de nivel I y III siguen encajando. `crate` usa ahora `crateW`.
- **Generador básico (nivel I)** rehecho: carcasa, motor, alternador, depósito, chasis de tubo, escape flexible al techo, bidones y regleta.
- **Generador de nivel III en salas estrechas:** el armario de protecciones va más alto y compacto para no tapar el volante del grupo. Ya ocurría antes del rediseño.

## Rendimiento
- **Nivel de detalle según el zoom:**
  - menos de 0,8: rellenos planos;
  - de 0,8 a 1,6: volumen en bandas sólidas;
  - 1,6 o más: degradados, desgaste y óxido.
- **Utilería en imagen por sala (zoom < 1,6):** se guarda en una imagen alineada al píxel y se renueva en fotogramas alternos, así que la animación sigue a unos 30 FPS. De cerca se dibuja en cada fotograma.
- **Sombra del techo** dentro del mapa de luz, en lugar de una capa aparte.

## Irene vuelve a su dibujo original
Por decisión del director creativo, Irene se dibuja de nuevo con el motor, en estilo cómic, como el resto del elenco. El retrato ilustrado se conserva en `img/personajes/irene/retrato.webp` y se puede reactivar con una línea en `art-images.js`. La prueba 17 comprueba que Irene usa el dibujo de cómic y sigue probando el mecanismo de retratos ilustrados, con la imagen registrada solo durante la prueba.
