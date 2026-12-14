# BUNKAAR · Guía para modificar el código (v0.11)

Este paquete contiene todo el código del prototipo y láminas con todo su arte. Está pensado para que otra IA (o una persona) proponga cambios y Claude los aplique, los pruebe y los publique.

## 1. Importante: el arte ES código

No hay imágenes, sprites ni archivos de dibujo. Todo lo que se ve se dibuja en tiempo real con la API Canvas 2D de JavaScript: retratos, personajes, infectados, salas, mapa y escena en directo. Para cambiar el aspecto de algo hay que modificar la función que lo dibuja. Las láminas de `herramientas/laminas/` muestran el resultado actual de cada función.

| Lámina | Qué muestra | Función que lo dibuja |
|---|---|---|
| `retratos.png` | Retrato de los 28 personajes | `BK.portrait` en `js/art-comic.js` |
| `figuras.png` | Cuerpo entero en 8 poses y 5 emociones | `BK.drawPerson` en `js/art-figure.js` (aspecto de cada personaje: `look` en `js/data.js` y `js/art-looks.js`) |
| `infectados.png` | 5 variantes de infectado y el perro | `BK.drawZombie` en `js/art-figure.js`, `BK.drawDog` en `js/art.js` |
| `salas-nivel2.png`, `salas-nivel3.png`, `decoracion.png` | Salas del refugio | `bakeShell` y `PROPS` en `js/world.js`; decoración en `BK.bakeDecor` de `js/decor.js` |
| `escena-directo-dia.png`, `escena-directo-noche-movil.png` | Exploración en directo | `buildScene`, `draw` y `drawBox` en `js/ui-live.js` |
| `mapa.png` | Mapa de Valdoria | `BK.drawMap` en `js/art.js` y su capa en `js/ui-world.js` |
| `ficha-personaje.png` | Interfaz (fichas y paneles) | `js/ui.js` y `css/style.css` |

`herramientas/galeria.html` vuelve a generar las láminas con el código actual. Se abre con `?s=retratos`, `?s=figuras` o `?s=infectados`.

## 2. Mapa de archivos (`prototype/`)

El orden de carga importa y está en `index.html`. Todo cuelga de un objeto global `window.BK`.

| Archivo | Líneas | Función |
|---|---|---|
| `index.html` | 75 | Estructura de la página y orden de los scripts |
| `css/style.css` | 896 | Todo el estilo de la interfaz (PC y móvil) |
| `js/data.js` | 216 | Personajes: nombre, historia, capacidades y aspecto (`look`). **No cambiar nombres ni historias sin autorización** |
| `js/config.js` | 255 | Catálogo de salas, recursos, expediciones de campaña, variantes de infectado y zonas |
| `js/art.js` | 357 | Arte base: mapa, iconos, perro y funciones antiguas de figura y retrato (sustituidas por art-comic y art-figure) |
| `js/art-looks.js` | 48 | Ropa y peinados |
| `js/art-comic.js` | 917 | **Retratos** estilo cómic |
| `js/art-figure.js` | 442 | **Figuras animadas** (poses, emociones, caché de fotogramas) e **infectados** |
| `js/sim.js` | 725 | Simulación central: tiempo, recursos, salas, obras, trabajos, necesidades, expediciones, guardado |
| `js/story.js` | 583 | Campaña, acontecimientos, llegadas, decisiones, crónica, confianza y relaciones |
| `js/sim-life.js` | 529 | Vida autónoma: horarios, conversaciones, emociones |
| `js/sim-infection.js` | 354 | Mordidas, fluidos, enfermedad, decisiones médicas |
| `js/content/bloque0.js` | 64 | Bloque 0 de la campaña (prólogo) |
| `js/content/acontecimientos.js` | 85 | Llegadas y episodios (borrador) |
| `js/content/mundo.js` | 109 | Regiones, lugares y comunidades de Valdoria |
| `js/content/colapso.js` | 35 | Colapso por regiones y región selvática (borrador) |
| `js/sim-world.js` | 574 | Reglas del mundo: saqueo, transporte, comunidades, noticias |
| `js/content/llegadas.js` | 62 | Llegadas por ruta, costa, radio o comunidad (borrador) |
| `js/content/tecnologia.js` | 131 | Árbol tecnológico y dificultad (datos) |
| `js/sim-tech.js` | 133 | Reglas de investigación, fabricación y dificultad |
| `js/content/equipo.js` | 46 | Equipamiento, draisina y lancha (datos) |
| `js/sim-exped.js` | 148 | Reglas del equipamiento y del transporte |
| `js/sim-live.js` | 218 | Exploración en directo: simulación |
| `js/sim-learn.js` | 70 | Aprendizaje por la práctica |
| `js/sim-collapse.js` | 57 | Reglas del colapso regional y del clima tropical |
| `js/world.js` | 1224 | **Dibujo del refugio**: salas, muebles, luces, superficie, personas en el búnker, cámara |
| `js/ui.js` | 602 | Interfaz principal: HUD, paneles, fichas, menú |
| `js/ui-story.js` | 644 | Interfaz de campaña, llegadas y preparación de expediciones |
| `js/ui-world.js` | 214 | Interfaz del mapa y del mundo |
| `js/ui-tech.js` | 133 | Interfaz de investigación y dificultad |
| `js/ui-live.js` | 207 | **Escena en directo**: dibujo, controles e interfaz |
| `js/decor.js` | 102 | Decoración de salas (datos, dibujo y ficha) |

## 3. Reglas para proponer cambios

1. **Devuelve archivos completos** con la misma ruta, por ejemplo `prototype/js/art-figure.js`, o un diff unificado (`diff -u`). No sirven fragmentos sueltos sin indicar dónde van.
2. **No cambies los nombres de las funciones públicas** (`BK.portrait`, `BK.drawPerson`, `BK.drawZombie`, `BK.drawMap`…), sus parámetros ni el orden de los scripts. Otros archivos dependen de ellos.
3. **Sin librerías externas ni imágenes nuevas.** Si quieres usar imágenes (PNG o SVG), dilo explícitamente: cambia la forma de trabajar y Claude lo adaptará.
4. **Rendimiento en Android.** Las figuras se guardan pre-renderizadas en caché (`frameOf` en `art-figure.js`) y las salas se dibujan una sola vez (`bakeShell`). Mantén ese esquema.
5. **Textos en español latinoamericano.** No cambies nombres propios, historias ni personajes sin autorización del director creativo.
6. **No inventes que algo funciona.** Si un botón no tiene efecto real, no lo añadas.

## 4. Cómo los aplica Claude

1. Revisa cada archivo recibido y lo compara con el actual.
2. Lo aplica en la rama de trabajo.
3. Ejecuta las 21 pruebas automáticas (Playwright) y vuelve a generar las láminas para comparar antes y después.
4. Te informa con honestidad de lo que funcionó, lo que no y lo que tuvo que corregir.
5. Con tu aprobación, hace commit, sube los cambios y republica el prototipo.

Para pedir un cambio basta con pegar en el chat el archivo modificado (o el diff), o subirlo como adjunto.
