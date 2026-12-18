# Irene como marioneta ilustrada (prueba de concepto)

Rama `feature/irene-rig`. Solo afecta a **la figura de Irene dentro del búnker**. No cambian su retrato,
su ficha, sus datos ni la campaña. Los demás personajes y los infectados se siguen dibujando por código.

## Qué hace
- `prototype/js/art-sprites.js` carga las 6 piezas de `prototype/img/personajes/irene/rig/`:
  torso, cabeza, muslo, espinilla con bota, brazo y antebrazo con mano.
- Expone `BK.drawSpriteRig(c, x, y, L, o)`, con la misma firma que `BK.drawPerson`.
- No inventa poses. Usa las del motor (`art-figure.js`):
  - misma `pose()`;
  - misma IK de cadera → rodilla → tobillo;
  - mismos ángulos de hombro → codo → mano;
  - misma inclinación (`lean`), respiración (`breathe`), cabeceo (`tilt`), ánimo (cansancio, miedo, alegría…) y utilería (llave, cucharón, caja, libro, fusil).
- Cada pieza:
  - se ancla en su pivote;
  - se gira hacia la articulación siguiente;
  - se escala para que su hueso mida lo que mide en `bodyOf` (`B.thigh`, `B.shin`, `B.upper`, `B.fore`, `B.torso`).
- La cabeza va en el cuello del torso, con la misma escala que el torso.
- Orden de dibujo, de atrás adelante:
  1. brazo lejano;
  2. pierna lejana;
  3. pierna cercana (muslo encima de la espinilla);
  4. torso;
  5. cabeza;
  6. brazo cercano, encima de la sisa oscura del torso.
- Lado lejano: las mismas piezas oscurecidas a 0.62, calculadas una sola vez al cargar.
- Mirando a la izquierda (`dir < 0`) se voltea la figura entera.
- Se dibuja en las poses de perfil: de pie, caminar, correr, trabajar (todas las variantes por sala), hablar, celebrar y consolar.
- Sentada, tumbada y trepando siguen con el dibujo por código, porque no hay piezas para esas vistas.

## Rendimiento (Android)
- Las piezas se precargan al arrancar. Cada una se reduce a la mitad sucesivamente (1/2 … 1/64), en versión normal y oscurecida, una sola vez.
- Al dibujar se elige el tamaño que cubre lo que se ve en pantalla. Así se evita el parpadeo de reducir 500 px a 20 px y se ahorra trabajo.
- La figura pasa por la misma caché de fotogramas que el resto (`frameOf`). En el juego normal cuesta lo mismo que antes: una imagen por fotograma.
- No se crean lienzos por fotograma. La prueba 18 lo comprueba.
- Refugio completo en el navegador de pruebas: 40–43 FPS con la marioneta frente a 42–47 en `main`. Es el margen de ruido de la medición.
- No se ha medido en un teléfono real.

## Respaldo
El juego vuelve al dibujo por código, sin romperse, en estos casos:
- falta una pieza o está dañada;
- una pieza está mal definida en el registro;
- falla algo al dibujar.

En todos ellos el juego muestra un aviso en consola y vacía la caché de fotogramas. `BK.SPRITE_RIG = false` apaga la marioneta, que es lo que usan las comparativas.

## Pivotes: no llegó `pivots.json`
Solo llegaron el README y las 6 PNG. No llegaron ni el zip `bunkaar_irene_rig_package.zip` ni `irene/pivots.json`. Los pivotes se midieron sobre la transparencia de cada pieza: el centro de la sección en cada articulación. Están en `RIGS.irene` dentro de `art-sprites.js` (píxeles de la PNG recibida).

| Pieza | Tamaño recibido | Pivote proximal | Pivote distal / anclaje |
|---|---|---|---|
| torso | 255×605 | cadera (125, 545) | cuello (104, 15); hombro (88, 165); cabeza (108, 30) |
| cabeza | 285×320 | base del cuello (150, 300) | — |
| muslo | 165×595 | cadera (78, 48) | rodilla (62, 575) |
| espinilla | 213×492 | rodilla (67, 30) | tobillo (58, 420) |
| brazo | 145×332 | hombro (70, 40) | codo (74, 305) |
| antebrazo | 126×477 | codo (51, 25) | muñeca (64, 335) |

**Las piezas no llegaron a una resolución común.** Unidades del motor por píxel al ajustar cada hueso:
- muslo: ≈0.034;
- antebrazo: ≈0.035;
- espinilla: ≈0.044;
- brazo: ≈0.046;
- torso: ≈0.045.

Por eso no se pudo usar «un solo factor de escala por personaje»: cada hueso se escala por separado. Así las articulaciones coinciden, pero el grosor de piezas vecinas no siempre casa (ver la rodilla). Cuando llegue el `pivots.json` original con las PNG a resolución completa, basta con sustituir los números de `RIGS.irene`.

## Lo que se ve bien
- **Cabeza y cara.** Se lee perfectamente a la distancia del juego: el moño y el perfil la hacen reconocible al instante.
- **Caminata y carrera.** La IK del motor funciona tal cual con las piezas: las botas pisan el suelo, el balanceo de brazos y el rebote del cuerpo son naturales.
- **Posturas de trabajo** (agacharse en el invernadero, cargar cajas, consola, taller). Salen solas de las poses existentes.
- **Ánimo.** El cansancio, el miedo y la alegría cambian la postura igual que en el dibujo por código.
- **Lado lejano oscurecido.** Da profundidad sin coste por fotograma.

## Lo que se ve mal (anotado, sin retocar las piezas)
1. **Escalón en la rodilla** (problema 1 del paquete). Se nota más por la diferencia de resolución entre muslo y espinilla. Con la espinilla encima, el escalón queda a la vista; con el muslo encima (lo elegido), asoma un poco su corte recto.
2. **Cadera.** Cuando el muslo sube mucho (agacharse, correr), su borde superior recto asoma por delante del faldón de la camisa.
3. **La bota gira con la espinilla.** No hay pie separado, así que al despegar y al apoyar la suela se inclina. El dibujo por código la mantenía casi plana.
4. **Cara fija.** No parpadea, no duerme con los ojos cerrados y no cambia de expresión; el ánimo solo se ve en la postura. Siempre está de perfil, mientras que el dibujo por código usa la cabeza 3/4 del retrato.
5. **Ropa distinta a la del dibujo por código.** Las piezas tienen pantalón verde azulado; el `look` de Irene tiene pantalón oscuro. No se cambió nada: la ropa de las piezas es la del ilustrador.
6. **Estilo mezclado.** Junto a los demás personajes, dibujados por código, Irene se ve pintada y algo más delgada. Es el resultado esperado de probar con un solo personaje.
7. **Infección y vendajes no se ven.** El tinte de piel por etapa de infección y los accesorios (`bandage`…) no se aplican a las piezas, porque la piel está pintada en la imagen.
8. **Manga del brazo cercano abultada.** Su borde superior se marca sobre el torso.
9. **Luz pintada fija.** Al voltear la figura, la luz de las piezas también cambia de lado.

## Poses que faltan (siguen con el dibujo por código)
- Sentada (comedor, comer).
- Tumbada (dormir, paciente en la enfermería).
- Trepando por la escalera de mano (vista de espaldas).
- Cualquier vista frontal o 3/4.

## Piezas a pedir al ilustrador para las siguientes tandas
1. **Los archivos originales.** Las 6 PNG a resolución completa y a la misma escala, más `pivots.json`.
2. **Rodilla.** Muslo y espinilla al mismo grosor en la unión, con el final del muslo redondeado (o una pieza de rodilla aparte que tape la unión).
3. **Cadera.** Borde superior del muslo redondeado, o tapado por un faldón de camisa algo más largo.
4. **Bota separada**, con pivote en el tobillo, para mantener la suela plana.
5. **Mano separada del antebrazo**: abierta y cerrada sujetando, para herramientas.
6. **Variantes de cabeza** (mismo perfil y mismo pivote):
   - ojos cerrados (parpadeo y dormir);
   - cansada;
   - miedo;
   - alegría;
   - dolor.
7. **Espalda**, para trepar: cabeza de espaldas con el moño, torso de espaldas, brazos y piernas vistos por detrás.
8. **Sentada**: muslo en escorzo y torso algo inclinado; o una pieza de cadera y muslo sentado.
9. **Tumbada**: cuerpo entero tumbado o torso visto desde arriba.
10. **Torso sin la sisa oscura**, o una pieza de hombro que la cubra siempre.
11. **Piel en capa separada** (o una máscara de piel) para poder teñirla con la infección.

## Archivos
- `prototype/js/art-sprites.js`: carga, caché por tamaños, oscurecido, dibujo y respaldo.
- `prototype/js/art-figure.js`, cambios mínimos:
  - desvío a la marioneta al principio de `drawLive`;
  - la utilería a dos manos pasa a una función `heldProps` compartida;
  - `BK.FIG` expone `bodyOf`, `pose`, `ik`, `fk`, `prop`, `heldProps` y el vaciado de la caché.
  
  Los demás personajes se dibujan igual: la prueba 18 compara píxel a píxel.
- `prototype/img/personajes/irene/rig/*.png`: piezas tal como llegaron, sin retocar.
- `pruebas/18-marioneta.prueba.js`: 12 comprobaciones.
- Capturas en `docs/capturas/irene-rig/`:
  - `juego-comparativa.jpg`: de pie, caminando y trabajando en el juego, piezas frente a código;
  - `caminata.gif`: ciclo de caminata en el juego, piezas frente a código;
  - `poses.jpg` y `poses-2.jpg`: todas las poses (trabajos por sala, celebrar, consolar, cansancio y miedo), arriba piezas y abajo código;
  - `uniones-de-cerca.jpg`: rodilla, cadera y hombro de cerca.
