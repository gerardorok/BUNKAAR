# BUNKAAR v0.13 · Qué hizo Claude con las entregas v0.12 y v0.13

## Integrado tal cual (revisado línea por línea)
- `prototype/css/style.css` (v0.12)
- `prototype/js/art-comic.js` (v0.12)
- `prototype/js/art-figure.js` (v0.13)
- `prototype/js/world.js` (v0.13)
- `prototype/js/ui-live.js` (v0.13) + una corrección de Claude (abajo)

## Corrección añadida por Claude en `prototype/js/ui-live.js`
Fallo previo (no causado por la entrega): el aviso «Llegada» de la exploración en directo podía perderse si otra
ventana se abría encima. Ahora el aviso se vuelve a ofrecer a los 4 segundos si no se eligió nada.
Cambios: el manejador `BK.on('live-ready', …)` marca `a._pending` y `a._shownT`, y un nuevo `BK.on('tick', …)` lo reofrece.
**Si modificas `ui-live.js`, parte de esta versión (la de este ZIP) para no perder la corrección.**

## Validación
- 21 pruebas Playwright sin errores. Capturas antes/después en PC y móvil: sin desbordes del HUD.
- Láminas regeneradas en `herramientas/laminas/`.

## Observación para la próxima entrega
Los cambios de v0.12–v0.13 son muy sutiles a tamaño de juego (casi no se notan). Para un cambio visible hace falta
modificar la forma (anatomía y proporciones en `BK.drawPerson`, rostro y rasgos en `BK.portrait`, siluetas de
infectados en `BK.drawZombie`, muebles y estructura de salas en `world.js`), no solo el acabado.
