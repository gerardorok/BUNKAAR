# BUNKAAR v0.14 · Qué hizo Claude con la entrega «rediseño visual estructural»

## Integrado
- `prototype/js/world.js`: elementos focales por tipo de sala (paneles, cristal, cruz médica, cultivo, maquinaria…). Sin solapes con rótulos ni muebles.
- `prototype/js/ui-live.js`: capa cercana con volumen, vegetación y cascotes en primer plano. Conserva la corrección del aviso «Llegada».
- `prototype/js/art-figure.js`: nuevas proporciones de las personas (más hombros, torso y brazos) y nuevas escalas por variante de infectado. Sin recortes en PC ni en móvil.

## Retirado por Claude (de `art-figure.js`, dentro de `BK.drawZombie`)
- **«Silueta secundaria»**: formas planas fijas pintadas detrás del cuerpo. No siguen la animación (piernas, brazos, inclinación) y se ven como recortes de cartón detrás del infectado, sobre todo en el ahogado y la bilis.
- **«Heridas y rasgos de lectura rápida»**: marcas en coordenadas fijas. Al animarse el cuerpo quedan flotando fuera de él: rayas rojas al lado del torso, líneas blancas junto a la cabeza del susurrante y la barra negra.

Comparación en `herramientas/laminas/infectados.png` (versión integrada).

## Cómo hacerlo bien la próxima vez
Las marcas deben dibujarse **dentro del render del cuerpo**, usando las posiciones de las articulaciones que calcula la pose (`poseBase`, y `torso()`, `head()` y `arm()` dentro de `drawLive`). Por ejemplo, con un `o.zv` (variante) que `drawLive` lea para:
- pintar heridas dentro de `torsoPath` con `clip()`;
- cambiar la forma del torso de la bilis (más barriga, con `B.belly`);
- encorvar más al susurrante (`R.lean` y `R.tilt`) y alargarle los brazos (`B.upper`, `B.fore`).

Así todo se mueve con la animación y entra en la caché de fotogramas.

## Observación
En la escena en directo, los «cascotes» de primer plano (triángulo con poste) se leen como conos o tiendas más que como escombros.
Conviene darles formas irregulares (bloques, varillas, losas inclinadas).

## Validación
21 pruebas Playwright sin errores. Láminas regeneradas. Capturas en PC y móvil.
