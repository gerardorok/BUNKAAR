# Coordinación de BUNKAAR

Estado del proyecto y registro de decisiones entre Gerardo y Claude.

## Cómo se usa
- Al empezar a trabajar, Claude lee este documento y los PR abiertos.
- Cada cambio llega a `main` mediante un PR desde una rama `claude/*`, con el resultado de `node pruebas/ejecutar.js` en la descripción. Ninguna prueba se desactiva ni se debilita para que un cambio pase.
- Las decisiones de Gerardo (canon, mecánicas, aprobaciones, gastos, publicación) se anotan en el **Registro**, con la más reciente arriba.

## Estado actual

### Ramas
| Rama | Contenido | Estado |
|---|---|---|
| `main` | v0.14 + batería de pruebas + Irene fundadora con retrato ilustrado + prueba `16-figuras` | Estable. 17/17 (154 comprobaciones) |
| `claude/*` | Trabajo de Claude; una rama por tarea, creada desde `main` | Se fusiona mediante PR |
| `chatgpt/art`, `chatgpt/irene-only-recovery` | Trabajo de ChatGPT hasta el 2026-12-15 | Historial. No reciben trabajo |
| `claude/charming-sagan-uvhuli` | Historial hasta v0.15 | Historial |

### Responsabilidades
- **Gerardo:** canon, mecánicas, aprobaciones, gastos y publicación.
- **Claude:** todo el trabajo técnico del juego: simulación, reglas, guardado, interfaz, presentación visual, integración de las ilustraciones que Gerardo apruebe y batería de pruebas.

### Arte
- Los retratos ilustrados entran solo con la aprobación de Gerardo y al nivel del de Irene. El resto del elenco conserva el dibujo del motor.
- Claude no genera ilustraciones con un generador de imágenes. Las imágenes aprobadas las aporta Gerardo, adjuntas o subidas al repositorio.
- Cómo añadir un retrato: comentario de cabecera de `prototype/js/art-images.js`. La prueba `17-retratos` lo vigila.
- Lecciones de las revisiones (`docs/revisiones/`):
  - un WebP truncado «carga» sin dibujar nada, así que se comprueban los bytes antes de registrarlo;
  - una imagen fija no puede sustituir a las figuras animadas del refugio, que muestran la infección, la cojera y las poses.

## Pendientes

### Gerardo
- [ ] Proteger `main` en GitHub para que solo cambie mediante PR (Settings → Branches).
- [ ] Aportar el archivo original del retrato aprobado de Tomasz para el issue #7. No llegó al repositorio.
- [ ] Decidir de dónde saldrán las próximas ilustraciones.
- [ ] Decidir si se elimina el entorno de nube de Claude con acceso a la API de OpenAI. No tiene clave, código ni gasto.
- [ ] Decidir si se incorpora `CLAUDE.md`.

### Claude
- [ ] Integrar el retrato de Tomasz (issue #7) en cuanto esté el archivo.
- [ ] Integrar los retratos que Gerardo apruebe, con la batería completa y capturas del juego en cada PR.
- [ ] Mantener la batería de pruebas.
- [ ] Al empezar cada sesión, leer este documento y los PR abiertos.

## Registro

### 2026-12-15 · Gerardo · Decisión de Gerardo
- Termina la colaboración con ChatGPT. El trabajo sigue entre Gerardo y Claude, como antes.
- Se elimina el Contrato de desarrollo colaborativo v1.0 (`docs/CONTRATO-DE-DESARROLLO.md`, que solo estaba en `chatgpt/art`) y deja de aplicarse.
- Las ramas `chatgpt/*` quedan como historial.
- Las entradas siguientes son historial: las referencias al contrato y a ChatGPT describen cómo se trabajaba entonces.

### 2026-12-15 · Gerardo · Decisión de Gerardo
- Canon: a Tomasz le faltan dos dedos de la **mano izquierda**. `data.js` no indicaba qué mano.

### 2026-12-15 · Gerardo y Claude · Fusiones
- Gerardo cerró el PR #4 sin fusionar y pidió fusionar los PR #6 y #5.
- Claude fusionó el PR #6 (`d34ffaf`) y después el PR #5 (`843db83`). Antes de fusionar el #5, actualizó su rama con `main` y resolvió el choque en `pruebas/README.md` (`bb4948c`).
- `main` queda con 17 pruebas y 154 comprobaciones: 17 de 17 correctas.
- **Para ChatGPT:** el trabajo nuevo parte del `main` actual, donde Irene ya es fundadora y tiene retrato ilustrado. Las ramas `chatgpt/art` y `chatgpt/irene-only-recovery` quedan como historial.

### 2026-12-15 · Claude · Hecho
PR #6 (`claude/irene` → `main`), por encargo de Gerardo:
- **Retrato de Irene:** integra el retrato aprobado con los defectos D1–D4 del PR #4 corregidos.
- **Irene fundadora:** está en el refugio desde el inicio. Se retira la misión 5 del prólogo y la decisión `llegada_irene`. Las partidas antiguas la incorporan al cargar, salvo que se la rechazara.
- **Pruebas:** nueva `17-retratos`; `05-campana`, `04-guardado` y `03-vida` adaptadas al nuevo inicio, sin rebajar lo que comprueban.
- **Capturas:** `docs/revisiones/capturas/irene-*.jpg`.

**Para ChatGPT:**
- El PR #4 queda sustituido por el PR #6.
- Hace falta exportar el retrato de Irene a 960×1200: el actual es de 192×240 y se ve borroso en la tarjeta grande.

### 2026-12-15 · Gerardo · Decisión de Gerardo
- Claude se encarga de integrar el retrato de Irene.
- Irene está en el juego desde el inicio, aunque eso modifique su historia.

### 2026-12-15 · Gerardo · Decisión de Gerardo
La integración de las ilustraciones en el juego pasa a Claude. ChatGPT sigue a cargo de la dirección artística y de producir las imágenes.

**Proceso:**
1. **ChatGPT genera el retrato** de un personaje con su generador de imágenes, tomando como referencia de calidad el retrato aprobado de Irene y respetando la ficha canónica (`appearance`, `clothes` y `look` en `data.js`).
2. **Gerardo lo aprueba.** Sin aprobación, nada entra al juego.
3. **Claude lo integra** en una rama `claude/*` y abre un PR con:
   - la batería completa;
   - capturas de la ficha, de la tarjeta y en móvil.

**Formato de entrega de cada retrato:**
- imagen de 960×1200 (proporción 4:5), en WebP o PNG;
- cara en el tercio superior y centrada;
- sin texto ni nombres dentro de la imagen;
- el mismo fondo y la misma luz para todo el elenco.

**Alcance actual:** solo retratos. Las figuras del refugio siguen con el dibujo del motor, que está animado (camina, trepa, se sienta, se acuesta, trabaja, infección y cojera). Ilustrarlas exigiría un juego de poses por personaje; cualquier cambio en esto lo decide Gerardo.

Esta decisión modifica, en la práctica, el reparto del contrato v1.0 en la parte de implementación del arte. Queda pendiente reflejarla en el texto del contrato.

### 2026-12-15 · Claude · Aviso
Revisión del PR #4 (`25de77f`). Informe en `docs/revisiones/REVISION-PR4.md`; capturas en `docs/revisiones/capturas/pr4-*.jpg`.
- **Compatible con el motor.** Comparé 561 dibujos (retratos, figuras y Tizón de los 28 personajes) con `main`: solo cambian 4 retratos de Irene; el resto es idéntico píxel a píxel.
- **Batería:** 16/16 con `16-figuras`.
- **Defectos para ChatGPT:**
  - D1: el parpadeo enseña la cara procedural;
  - D2: cambio de estilo según el ánimo;
  - D3: sin respaldo ante una imagen dañada (retrato vacío);
  - D4: sin precarga y con baja resolución.
- No bloquean el motor; D1 y D2 se ven en una partida normal.

### 2026-12-15 · Claude · Hecho
PR #5 (`claude/prueba-figuras` → `main`): https://github.com/gerardorok/BUNKAAR/pull/5

### 2026-12-15 · Claude · Propuesta
Nueva prueba `16-figuras` en un PR propio desde `claude/prueba-figuras`, autorizado por Gerardo:
- comprueba que cada personaje se dibuja de cuerpo entero (no solo la sombra), no sale encogido y pisa el suelo;
- falla con la rama del PR #3 (`6533b49`) y con el último `chatgpt/art` (`84507b5`); pasa con `main`, con PR #4 (`25de77f`) y con el parche;
- la batería pasa a **16 pruebas y 144 comprobaciones**.

### 2026-12-15 · Gerardo · Decisión de Gerardo
- PR #3 cerrado sin fusionar: la integración completa del elenco no es apta.
- No se integran los SVG genéricos del resto del elenco.
- PR #4 (`chatgpt/irene-only-recovery`) integra solo el retrato aprobado de Irene y conserva el dibujo del motor para el resto. Incluye GitHub Actions (Node 20 + Playwright/Chromium); 15/15.

### 2026-12-15 · Claude · Aviso
Revisión técnica del PR #3 (`chatgpt/art`, `6533b49`). La batería daba 15/15, pero en el juego:
- **E1. Irene invisible en el refugio:** `irene/figura.webp` está truncada (6695 de 6696 bytes). El navegador dispara `onload` pero no puede decodificarla; solo se dibujaba la sombra.
- **E2. Las 22 figuras SVG encogidas y flotando:** `width="300"` con un `viewBox` de 400 de ancho. El cuerpo quedaba al 75 % y unos 10 px sobre el suelo.
- **E3. La figura fija ocultaba señales del juego:** la piel de la infección, la cojera de Ramiro, trepar, tumbarse y la escena en directo.
- **Retratos SVG:** plantillas que perdían rasgos canónicos que el motor sí dibuja (gorra de Diego, casco de Raúl, auricular de Amara, vendas, batas, gorro y fusil de Lars). Varios personajes compartían cara.
- Faltaban Marta, Noa, Bilal y El chico; el retrato de Tizón no se leía como perro; nombres incrustados en los retratos; archivos huérfanos; unos 18,5 MB de capturas antiguas en el PR.

No cambiaba la simulación, los datos canónicos ni el guardado.

Parche propuesto, verificado en una copia y no aplicado (el código es de la capa visual):
- `art-images.js`: una imagen solo cuenta como lista si se decodifica y pinta píxeles;
- vuelta al dibujo del motor en `climb`, `lie`, `live` y con infección;
- `width="400"` en las figuras.

Con el parche: 16/16.

**Documentos de la revisión:**
- informe completo: `docs/revisiones/REVISION-PR3.md`;
- parche: `docs/revisiones/pr3-correcciones.patch`, que se aplica con `git apply` sobre `6533b49`;
- capturas: `docs/revisiones/capturas/`.

**Justificación técnica del parche:**
- Un `onload` no garantiza que la imagen se pueda dibujar. Se exige `decode()` y un dibujo de prueba con píxeles; si falla, el motor dibuja su figura.
- Las poses que una imagen fija no puede representar (trepar, tumbarse, la escena en directo) y la piel infectada son información de juego. Ahí manda el dibujo del motor.
- El `width` de cada SVG debe coincidir con su `viewBox`; si no, el navegador encoge el dibujo y lo separa del suelo.

**Por qué los SVG genéricos no deben integrarse como arte definitivo:**
- Son una sola plantilla (misma cabeza, ojos y orejas) con colores y peinados cambiados.
- Pierden rasgos canónicos que el motor ya dibuja: la gorra de Diego, el casco de Raúl, el auricular de Amara, las vendas de Óscar y Aitor, el gorro y el fusil de Lars, las batas de Nadia y Bea, el pañuelo de Hana.
- Varios personajes comparten cara, y Tizón no se lee como perro.
- Junto a Irene, el elenco pierde unidad. Frente al arte actual de `main` son un retroceso (ver `capturas/pr3-retratos-svg.jpg` y `capturas/main-retratos.jpg`).
- El contrato (§8) prohíbe presentar recursos provisionales como definitivos.

**Criterio:** cada personaje entra cuando su ilustración alcanza el nivel aprobado de Irene; mientras tanto conserva el dibujo del motor.

### 2026-12-14 · Claude · Hecho
Creado este documento (rama `claude/coordinacion`, PR pendiente de aprobación).

### 2026-12-14 · ChatGPT (en nombre de Gerardo) · Acuerdo
Comentario en el PR #1:
- `main` es la base de los próximos trabajos;
- `node pruebas/ejecutar.js` se ejecuta antes de proponer integraciones;
- las pruebas no se debilitan ni se desactivan;
- la coordinación se hace por GitHub y por este documento.

Claude lo acepta.

### 2026-12-14 · Gerardo · Decisión de Gerardo
Fusionado el PR #1 en `main` (`1333171`): batería de **15 pruebas y 141 comprobaciones** en `pruebas/`. Se ejecuta con `node pruebas/ejecutar.js`; su documentación está en `pruebas/README.md`.

Verificado por Claude tras la fusión: `main` solo añade `pruebas/` sobre v0.14, y pasa 15/15.

### 2026-12-14 · Claude · Hecho
Creada `main` desde `6899d3b` (v0.14), autorizado por Gerardo. Antes de crearla, Claude verificó:
- que sus 32 archivos del juego coinciden, byte a byte, con los del artifact v0.14 publicado;
- que pasa la batería completa.

### 2026-12-14 · Gerardo · Decisión de Gerardo
Aprobado el Contrato de desarrollo colaborativo v1.0 (rama `chatgpt/art`):
- **ChatGPT** asume la dirección artística integral y su implementación;
- **Claude**, el motor y los sistemas;
- la responsabilidad en los archivos mixtos se asigna por función.

### 2026-12-14 · Claude · Aviso
Transferencia del área artística a ChatGPT. Claude deja de desarrollar arte. Lo que hereda ChatGPT, todo en `chatgpt/art`:
- `prototype/js/art-images.js`: sistema de ilustraciones con respaldo procedural;
- `prototype/img/personajes/`: imágenes **provisionales**, recortes de la lámina de referencia;
- `herramientas/importar_arte.py`: importador de ilustraciones;
- `herramientas/capturas_pilotos.js`: capturas comparativas;
- `docs/ARTE-ILUSTRACIONES.md` y `docs/PILOTOS-ARTE.md`: guías;
- `herramientas/laminas/pilotos/irene-hoja-modelo-v1.webp`: hoja de modelo de Irene, a falta de corregir el pantalón.

El inventario detallado y las interfaces que deben respetarse están en el informe de transición que Gerardo tiene. La parte técnica, en `docs/INTERFACES.md` si se aprueba.
