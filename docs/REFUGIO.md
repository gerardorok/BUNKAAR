# Niveles del refugio y mejoras visibles (v0.7)

El código está en estos archivos:

- `prototype/js/config.js`: `BK.SHELTER`, `BK.SHELTER_UNLOCK` y `BK.TIER_REQ`.
- `prototype/js/sim.js`: `BK.shelterInfo` y `BK.levelUp`.
- `prototype/js/world.js`: el aspecto de cada sala según su nivel.
- Hojas de la interfaz:
  - «Nivel del refugio» (`level`) en `ui.js`;
  - el resumen en la hoja «Refugio» de `ui-story.js`.

## Nivel del refugio

El refugio tiene cuatro niveles. Cada nivel se gana de dos formas a la vez:

- cumpliendo **hitos reales** que el juego comprueba: personas, instalaciones terminadas, salas mejoradas e investigaciones;
- pagando una **obra de consolidación**, que ocupa una cuadrilla de obra mientras dura.

| Nivel | Nombre | Hitos | Obra | Abre |
|---|---|---|---|---|
| I | Búnker improvisado | Inicio | — | Salas básicas (mando, dormitorio provisional, almacén pequeño, pozo, generador, cocina, comedor, enfermería, taller) · mejoras de sala hasta II |
| II | Refugio estable | 6 habitantes · 6 instalaciones terminadas · 1 sala en nivel II | 120 materiales · 8 h | Purificación, esclusa, dormitorio, invernadero, armería, sala de entrenamiento, biblioteca, sala de reuniones |
| III | Comunidad organizada | 9 habitantes · 10 instalaciones · 3 investigaciones · 3 salas en nivel II | 260 materiales · 12 h | Planta eléctrica, ascensor, laboratorio, comunicaciones, centro de investigación, ventilación, gran almacén · mejoras de sala hasta III |
| IV | Fortaleza subterránea | 12 habitantes · 15 instalaciones · 6 investigaciones · 2 salas en nivel III | 420 materiales + 40 munición · 16 h | Banco de baterías, puesto de defensa · +1 obra simultánea |

**Requisitos de las salas.** Los que ya tenía cada sala siguen valiendo: investigación, otras salas, objetos de expediciones, capacidades de las personas y campaña. El nivel del refugio se suma a ellos.

**Campaña.** La historia sigue avanzando por la campaña de bloques. El Bloque 0 solo usa salas de nivel I, así que el prólogo funciona igual que antes.

**Aviso.** Cuando se cumplen los hitos del siguiente nivel aparece un aviso (una sola vez por nivel) y el botón «Refugio N» de la barra de construcción se ilumina.

**Partidas guardadas anteriores.** Al cargarlas, el nivel se calcula a partir de lo que ya está construido. No se quita nada.

## Mejoras visibles de las salas

Cada sala tiene tres niveles de mejora (I, II, III) y cada nivel se ve distinto.

**En todas las salas (paredes, luz y suelo):**

| | Nivel I · deteriorada | Nivel II · arreglada | Nivel III · terminada |
|---|---|---|---|
| Paredes | Manchas, óxido y muchas grietas. Un hueco con la roca a la vista, un tablón apuntalando, un plástico pegado con cinta y un charco | Menos suciedad. Zócalo pintado con el color de la sala | Paneles limpios y pintados, sin óxido. Placa de «SALIDA» |
| Luz | Bombilla desnuda colgando de un cable; sala más oscura | Lámpara de techo | Tubo largo; sala más iluminada |
| Cables y suelo | Cables colgando. Chapa estriada | Cables recogidos. Chapa estriada | Bandeja de cables. Suelo liso con línea de seguridad |

**Salas con cambios propios:**

| Sala | Nivel I | Nivel II | Nivel III |
|---|---|---|---|
| Enfermería | Catres de campaña, suero colgado de un clavo, cruz pintada a mano, caja de primeros auxilios y farol | Camas de hospital, gotero y monitor | Además: lámpara quirúrgica, cortinas entre camas, bombonas de oxígeno y un segundo monitor |
| Dormitorios | Tendedero con ropa, colchones manchados y un cubo | Cortina y riel (como antes) | Además: lámparas de lectura encendidas, fotos en la pared y alfombra |
| Taller | Puerta sobre caballetes, herramientas en clavos, montón de chatarra | Tablero de herramientas, banco y moto | Torno con el plato girando, barras de acero, polipasto y chispas de soldadura |
| Generador | Grupo electrógeno portátil que vibra, manguera de escape humeando, bidones y cable por el suelo | Generador industrial | Además: armario de protecciones con pilotos, bandeja de cable apantallado y aviso de alta tensión |
| Cocina | Hornillos de camping sobre cajas, olla y garrafas | Fogones y despensa | Además: campana extractora con ventilador, nevera y utensilios colgados |
| Comedor | Tablones sobre cajas, cubos como taburetes, velas y un menú escrito a mano | Mesas y bancos | Además: guirnalda de bombillas, plantas en latas y dibujos de los niños |
| Sala de reuniones | Igual que la de nivel II | Muro de los Ausentes | Además: guirnalda de bombillas, plantas y dibujos |

El resto de salas cambian por las paredes, la luz y el suelo descritos arriba.

## Límites honestos

- Todo el arte es procedural, dibujado por código. No hay ilustraciones pintadas a mano.
- **No hay personalización estética** (colores, decoración libre). El brief la pide, pero queda pendiente.
- **No hay más de tres niveles de mejora por sala.**
- **Los niveles IV del refugio y III de las salas no tienen salas nuevas** más allá de las que ya existían en el catálogo.
