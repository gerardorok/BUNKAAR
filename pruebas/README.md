# Pruebas de BUNKAAR

Batería automática con comprobaciones reales: cada prueba juega o fuerza una situación del juego
y verifica el resultado. Si algo no cumple, la prueba falla y dice qué comprobación no se cumplió.
Cualquier error de JavaScript en la página también la hace fallar.

**18 pruebas, 166 comprobaciones.** Se ejecutan con `node pruebas/ejecutar.js`.

## Requisitos
- Node 18 o superior.
- Playwright con Chromium:
  ```
  npm i -D playwright
  npx playwright install chromium
  ```
  En el entorno de nube de Claude ya vienen instalados.

## Uso
```
node pruebas/ejecutar.js                  # las 18 pruebas (unos 90 s)
node pruebas/ejecutar.js render interfaz  # solo las que contienen esos textos en el nombre
BK_DIR=/ruta/a/otra/copia/prototype node pruebas/ejecutar.js   # probar otra copia del juego
```
- El juego se sirve por HTTP desde un servidor local temporal, igual que cuando está publicado.
  Con `file://` el navegador bloquea la lectura de píxeles de las imágenes.
- Cada prueba empieza una partida limpia. Sale con código 1 si alguna falla.

## Qué cubre
| Prueba | Área | Responsable principal |
|---|---|---|
| 01-arranque | Carga en PC y móvil, fundadores, 28 personajes, interfaces compartidas presentes | Común |
| 02-render | Los 28 personajes: retrato con 7 ánimos, miniatura, muerto, figura en 9 poses (normal y escena en directo) y zombis; sin errores ni lienzos vacíos | ChatGPT |
| 03-vida | 4 días de vida diaria: nadie muere, las necesidades se mantienen en rango, hay actividades, conversaciones y relaciones | Claude |
| 04-guardado | Subir de nivel, guardar, recargar y recuperar el estado; los campos `_` no se guardan; partida nueva; partidas antiguas sin Irene (entra al cargar, salvo si se la rechazó) | Claude |
| 05-campana | Bloque 0 completo (4 misiones) con la interfaz táctil en móvil; Irene fundadora desde el inicio y presente tras recargar | Común |
| 06-infeccion | Mordida, evento, carga viral, etapas, conversión y errante | Claude |
| 07-expediciones | Envío con equipo, regreso, tren con combustible, fabricación | Claude |
| 08-directo | 36 escenas en directo jugadas por un bot y el flujo real con teclado | Común |
| 09-aprendizaje | La práctica sube capacidades, que persisten y se reinician | Claude |
| 10-tecnologia | Dificultad desde la ventana inicial, especializaciones exclusivas, efectos, armería, cambio a mitad de partida | Claude |
| 11-mundo | Exploración, 30 días de mundo, noticias, lugares, comercio con entrega diferida, guardado | Claude |
| 12-llegadas | Llegada encontrada en el camino y llegada atraída por la radio | Claude |
| 13-colapso | Colapso de regiones con los días, selva, persistencia | Claude |
| 14-decoracion | Coste, máximo por sala, moral y persistencia | Común (dibujo de ChatGPT, efecto de Claude) |
| 15-interfaz | PC y móvil: todos los paneles, fichas de habitantes y salas, archivo, expedición, comunidad y menú | ChatGPT |
| 16-figuras | Cada personaje se ve de cuerpo entero de pie (no solo su sombra), no sale encogido y pisa el suelo. Detecta imágenes que «cargan» pero no se dibujan y figuras desalineadas | Común (dibujo de ChatGPT, comprobación de Claude) |
| 17-retratos | Retratos ilustrados aprobados: precarga, se ven, no cambian de estilo al parpadear ni con el ánimo, muerto y miniatura, y una imagen dañada o que no es imagen vuelve al retrato del motor | Claude (integración del arte) |
| 18-marioneta | Marioneta ilustrada de Irene: precarga, sustituye al dibujo por código solo en las poses de perfil, sentada/tumbada/trepando siguen igual, los demás no cambian, se voltea, responde al ánimo, no crea lienzos por fotograma, y piezas ausentes, dañadas o un fallo al dibujar vuelven al dibujo por código | Claude (integración del arte) |

## Cuándo ejecutarlas
- **Antes de cada PR a `main`:** la batería completa debe pasar.
- **Cambios visuales:** como mínimo `render` e `interfaz`, y la batería completa antes del PR.
- **Cambios de motor:** como mínimo las pruebas del área afectada, y la batería completa antes del PR.

## Uso para cada colaborador
**ChatGPT (presentación visual):**
1. Mientras trabaja: `node pruebas/ejecutar.js render interfaz`. Protegen el dibujo de los 28 personajes y todos los paneles y ventanas, en PC y móvil.
2. Antes de pedir la integración a `main`: `node pruebas/ejecutar.js` (todas).
3. Si un rediseño de la interfaz cambia algún identificador que usan las pruebas (`#bar [data-p]`, `#sheetB`, `#win`, `#bsOk`, `#cOk`, `#go`, `#lvGo` y otros), actualiza la prueba en el mismo PR y lo explica en la descripción.
4. Puede añadir pruebas visuales nuevas.

**Claude (motor y simulación):**
1. Mientras trabaja: las pruebas del área que toca (por ejemplo `node pruebas/ejecutar.js infeccion vida`).
2. Antes de pedir la integración: todas.
3. Mantiene la batería y ajusta las pruebas cuando cambia una regla aprobada, explicándolo en el PR.

**Los dos:**
- La descripción de cada PR incluye el resultado de la batería (la última línea, «N de 18 pruebas correctas») y el entorno donde se ejecutó.
- Ninguna prueba se desactiva, se salta ni se debilita para que un cambio pase.
- Si una prueba falla por azar del juego, se corrige la prueba para que compruebe la regla, no un resultado fijo, y se explica el motivo.

## Limitaciones
Qué **no** garantizan estas pruebas:
- **Calidad artística.** `02-render` comprueba que cada personaje se dibuja sin errores y que el lienzo no queda vacío, no que se vea bien. La calidad visual se revisa con capturas y la aprobación de Gerardo.
- **Equilibrio y diseño de juego.** Comprueban que las reglas funcionan (la infección avanza, el comercio entrega, la decoración sube la moral), no que las cifras sean las adecuadas.
- **Todo el contenido narrativo.** Se juega de forma completa el bloque 0 de la campaña y una muestra de acontecimientos, llegadas y encuentros, no todos los textos ni todas las ramas de decisión.
- **Navegadores y dispositivos reales.** Solo se usa Chromium. El móvil es una emulación de Pixel 7 apaisado: no hay pruebas en Safari, Firefox ni en un teléfono real.
- **Rendimiento.** No se miden los fotogramas por segundo ni el consumo de memoria.
- **Partidas largas.** Las simulaciones más largas son de unos 30 días de juego. No se prueban guardados de versiones antiguas del juego.
- **Azar.** Algunas pruebas fuerzan resultados (`a.odds = 100`, `Math.random`) o aceptan las variantes que permiten las reglas. Si el juego cambia esas reglas, la prueba debe actualizarse.
- **Tiempo de ejecución.** La batería tarda unos 75 s y usa un navegador sin ventana. En equipos lentos, algunas esperas podrían quedarse cortas.

## Cómo añadir una prueba
1. Crea `NN-nombre.prueba.js` y exporta `prueba(nombre, async ({ p, ev, ok, nota, paso }) => { … }, opciones)` (ver `lib.js`):
   - `ev(fn)` ejecuta código dentro del juego;
   - `ok(condición, texto)` registra una comprobación;
   - `paso(texto)` marca la etapa, para que una excepción diga dónde ocurrió;
   - `nota(texto)` añade información al informe.
2. Opciones:
   - `dispositivo` (por defecto PC 1400×800; `MOVIL` es un Pixel 7 apaisado);
   - `guia: true` para empezar con el prólogo;
   - `dificultad: true` para dejar abierta la ventana de dificultad.
3. Si una prueba depende del azar del juego, fuerza el resultado (`Math.random`, `a.odds = 100`) o tolera las variantes posibles. Una prueba que a veces falla no sirve.

## Verificación de la batería
- Se ejecutó 3 veces sobre v0.14 (`6899d3b`, la base de `main`) y 3 veces sobre la rama de arte en desarrollo. Resultado: 15 de 15 en las 6 ejecuciones, con 140 comprobaciones cada vez (hoy son 141: la comprobación del equipo de `07-expediciones` se dividió en dos al corregirla).
- Al incorporarla al repositorio apareció un fallo intermitente en `07-expediciones`. **Era un error de la prueba, no del juego:** exigía que el equipo volviera idéntico, pero las reglas permiten perderlo (2 % por pieza) o encontrar equipo nuevo (35 %). La prueba ahora comprueba esa regla. Después del cambio: 15 ejecuciones seguidas de esa prueba, con las tres variantes (igual, ganado y perdido), y 3 ejecuciones completas, todas correctas.
- Se comprobó que detecta errores: con un fallo introducido a propósito al dibujar a un personaje, fallaron las 15 pruebas, y la de render señaló al personaje.
- `16-figuras` se añadió tras la revisión del PR #3: allí la batería daba 15 de 15 con Irene invisible (su `figura.webp` estaba truncada y solo se dibujaba la sombra) y 22 figuras flotando. Se comprobó que falla con esa rama y pasa con `main` y con la rama corregida.
