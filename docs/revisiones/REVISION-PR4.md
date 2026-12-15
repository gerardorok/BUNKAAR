# Revisión técnica del PR #4: retrato aprobado de Irene

| | |
|---|---|
| **Rama** | `chatgpt/irene-only-recovery` |
| **Commit revisado** | `25de77f` |
| **Base** | `main` (`1333171`) |
| **Revisor** | Claude |
| **Fecha** | 15/12/2026 |
| **Alcance** | Solo revisión. No se fusionó ni se modificó el PR. |

## Veredicto

El PR #4 puede integrarse sin riesgo para el motor:
- solo cambia el retrato de Irene;
- el resto del elenco, Tizón, las figuras, las animaciones y la simulación quedan idénticos a `main` (comprobado píxel a píxel);
- pasa la batería completa (16/16 con `16-figuras`).

Tiene cuatro defectos visuales concretos, D1 a D4. Corregirlos le corresponde a ChatGPT. El D1 y el D2 se ven en una partida normal.

## Qué cambia

| Archivo | Cambio |
|---|---|
| `prototype/js/art-images.js` (nuevo, 71 líneas) | Envuelve `BK.portrait` solo para `id === 'irene'`. No toca `drawPerson`, `drawDog` ni el estado. |
| `prototype/img/personajes/irene/retrato.webp` | 192×240, 2558 bytes. Se decodifica bien. |
| `prototype/index.html` | +1 línea que carga `art-images.js` después de `art-figure.js`. |
| `.github/workflows/tests.yml` | Ejecuta `node pruebas/ejecutar.js` en cada PR a `main` y en cada push a `main` y `chatgpt/**`. |

## Comprobaciones realizadas

### 1. Nada más cambia: firmas de píxeles contra `main`

Comparé **561 dibujos**, generados con `main` y con el PR #4 en el mismo navegador:
- **retratos de los 28 personajes:** 8 ánimos, parpadeo, muerto y miniatura;
- **figuras de los 28 personajes:** 9 poses, en modo normal y en la escena en directo;
- **Tizón:** caminando y tumbado.

Resultado: solo difieren 4 dibujos, todos de Irene: retrato neutro, retrato contento, retrato de muerta y miniatura. **Las figuras, Tizón y los otros 27 personajes son idénticos a `main`.** No hay errores en consola.

### 2. Retrato en el juego

Se carga y se ve correctamente:
- en la ficha de PC (`capturas/pr4-ficha-irene.jpg`);
- en la tarjeta grande (`capturas/pr4-tarjeta-irene.jpg`);
- en la lista de supervivientes;
- en móvil (`capturas/pr4-movil-ficha.jpg`).

El encuadre de la miniatura (cara centrada) es correcto.

### 3. Pruebas

| Ejecución | Resultado |
|---|---|
| `node pruebas/ejecutar.js` con `BK_DIR` apuntando al PR #4 | 16 de 16 (incluye `16-figuras`, del PR #5) |
| GitHub Actions del propio PR | 15/15, según Gerardo |

### 4. Respaldo ante una imagen dañada

Sustituí `retrato.webp`, en una copia, por dos archivos dañados:
- el retrato cortado a 1500 bytes;
- la `figura.webp` truncada de `chatgpt/art`.

En los dos casos el retrato de Irene quedó **vacío** (0 píxeles visibles) en la ficha, la tarjeta y la lista. Ver D3.

## Defectos

### D1. Parpadeo: la cara ilustrada se cambia por la dibujada

- `BK.animatePortrait` (`art-comic.js`) redibuja el retrato grande con `blink: true` cada 2 a 6 segundos, durante 130 ms.
- El PR #4 manda `opt.blink` al dibujo procedural (`art-images.js`, línea 33).
- Resultado: en la tarjeta de Irene, la ilustración realista se convierte un instante en la cara de cómic con los ojos cerrados.
- Se registraron 2 parpadeos en 9 segundos; ver `capturas/pr4-parpadeo.jpg`.

Es un destello visible y repetido.

**Corrección sugerida:**
- para Irene ilustrada, no parpadear (ignorar `blink`: devolver sin redibujar);
- o, si se quiere parpadeo, usar una variante ilustrada con los ojos cerrados.

### D2. Cambio de estilo según el ánimo

- Con cualquier ánimo distinto de neutro o contento, el PR #4 vuelve al dibujo procedural (línea 33). Los ánimos afectados son triste, asustada, tensa, enojada, cansada y herida.
- El commit lo hace a propósito ("preservar gestos de Irene").
- Pero en la misma pantalla conviven las dos Irene. Ver `capturas/pr4-ficha-irene-triste.jpg`: la ficha muestra la cara dibujada y la lista la ilustración.
- Además, el tinte rojo de "herida" del código ilustrado nunca se aplica: "herida" siempre va al procedural.

**Corrección sugerida (decisión artística de ChatGPT con aprobación de Gerardo):**
- usar la ilustración en todos los ánimos y dejar que la interfaz comunique el ánimo (el texto "triste" ya aparece);
- o producir expresiones ilustradas aprobadas.

### D3. El respaldo no cubre imágenes dañadas

- La comprobación `decode()` + `naturalWidth > 0` no basta: Chromium decodifica la cabecera de un WebP truncado y se resuelve sin error.
- `drawImage` no pinta nada, y el código ya no vuelve al procedural.
- Hoy el archivo está bien, así que es un riesgo latente. Es el mismo fallo que dejó a Irene invisible en el PR #3.

**Corrección sugerida** (ya escrita y probada en `pr3-correcciones.patch`, función `pinta`): dibujar la imagen una vez en un lienzo de 24×24 y aceptarla solo si tiene píxeles visibles.

### D4. Sin precarga, y la resolución es baja

- **Precarga:** la imagen se pide la primera vez que se dibuja el retrato. La primera ficha o lista sale con la Irene procedural y cambia a la ilustrada al terminar la carga.
  - Corrección: llamar a `load()` al cargar el módulo.
- **Resolución:** `retrato.webp` mide 192×240. La tarjeta grande la muestra a unos 630×1070 px de pantalla, ampliada más de 3 veces, y se ve borrosa (`capturas/pr4-tarjeta-irene.jpg`).
  - Corrección: exportar desde la ilustración aprobada al menos a 768×960.

### Observaciones menores

- **Playwright sin versión fija:** el workflow instala la última versión con `npm install --no-save playwright`, así que una actualización puede cambiar resultados sin que cambie el código. Conviene fijar la versión.
- **`BK.ARTIMG` cambia de forma:** el PR #4 lo define congelado y con otra estructura que `chatgpt/art`. No lo usa nada del motor ni de `main`. Si en el futuro se reutiliza el código de `chatgpt/art`, hay que unificarlo.

## Contrato y separación de responsabilidades

- El PR #4 solo toca la capa visual (`art-images.js`, la imagen, una línea de `index.html`) y la integración continua.
- No modifica la simulación, las reglas, los datos canónicos, el guardado ni las pruebas.
- El workflow ejecuta la batería común sin debilitarla.
- `main` sigue en `1333171`, sin cambios.
