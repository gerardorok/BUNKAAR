# Pruebas de BUNKAAR

Batería automática con comprobaciones reales: cada prueba juega o fuerza una situación del juego
y verifica el resultado. Si algo no cumple, la prueba falla y dice qué comprobación no se cumplió.
Cualquier error de JavaScript en la página también la hace fallar.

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
node pruebas/ejecutar.js                  # las 15 pruebas (unos 75 s)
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
| 04-guardado | Subir de nivel, guardar, recargar y recuperar el estado; los campos `_` no se guardan; partida nueva | Claude |
| 05-campana | Bloque 0 completo con la interfaz táctil en móvil, hasta la llegada de Irene y la persistencia de la decisión | Común |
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

## Cuándo ejecutarlas
- **Antes de cada PR a `main`:** la batería completa debe pasar.
- **Cambios visuales:** como mínimo `render` e `interfaz`, y la batería completa antes del PR.
- **Cambios de motor:** como mínimo las pruebas del área afectada, y la batería completa antes del PR.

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
- Se ejecutó 3 veces sobre v0.14 (`6899d3b`, la base de `main`) y 3 veces sobre la versión v0.15 experimental. Resultado: 15 de 15 en las 6 ejecuciones, con 140 comprobaciones cada vez.
- Al incorporarla al repositorio apareció un fallo intermitente en `07-expediciones`. **Era un error de la prueba, no del juego:** exigía que el equipo volviera idéntico, pero las reglas permiten perderlo (2 % por pieza) o encontrar equipo nuevo (35 %). La prueba ahora comprueba esa regla. Después del cambio: 15 ejecuciones seguidas de esa prueba, con las tres variantes (igual, ganado y perdido), y 3 ejecuciones completas, todas correctas.
- Se comprobó que detecta errores: con un fallo introducido a propósito al dibujar a un personaje, fallaron las 15 pruebas, y la de render señaló al personaje.
