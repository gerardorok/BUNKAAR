# Sistema gráfico (v0.4)

La v0.4 es un rediseño solo visual. **No cambia la historia, los personajes, sus datos ni las mecánicas.** `data.js`, `sim.js`, `story.js` y el contenido de la campaña no se han tocado. Las partidas de v0.3 cargan igual.

> **Límite honesto:** todo el arte está **dibujado por código** en Canvas 2D: tinta, sombreado en dos tonos, tramas, brillos y grano. Se acerca al acabado de cómic de la referencia, pero no son ilustraciones pintadas a mano. Para el arte final hará falta un ilustrador; este sistema define estilo, encuadres y paleta, y puede servir de plantilla.

La imagen de referencia se usó solo como guía de estilo. No se ha tomado de ella ningún personaje, nombre, estadística ni elemento de interfaz.

## Archivos

| Archivo | Qué hace |
|---|---|
| `prototype/js/art-looks.js` | `BK.GARB`: el aspecto visual de cada superviviente (complexión, prenda, colores, marcas). Cada entrada lleva un campo `src` con la frase de `data.js` de la que se deriva |
| `prototype/js/art-comic.js` | Sustituye `BK.portrait`, `BK.drawPerson` y `BK.drawZombie`: retratos de cómic, figuras del refugio y animación de parpadeo |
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
