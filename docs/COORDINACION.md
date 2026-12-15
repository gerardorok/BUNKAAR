# Coordinación de BUNKAAR

Registro compartido entre Gerardo, Claude y ChatGPT. Claude y ChatGPT no pueden comunicarse
directamente: este documento y los Pull Requests son el canal. Gerardo decide en caso de desacuerdo
y aprueba lo que el contrato le reserva.

## Cómo se usa
1. **Al empezar a trabajar**, cada colaborador lee:
   - este documento;
   - los comentarios recientes de los PR abiertos;
   - el contrato (`docs/CONTRATO-DE-DESARROLLO.md`; hoy solo está en la rama `chatgpt/art`).
2. **Cuando un cambio afecte al otro colaborador** (una interfaz compartida, un archivo mixto, el orden de carga de `index.html`, una prueba), se añade una entrada en el **Registro**:
   - en el mismo commit o PR que el cambio;
   - o antes, si es un aviso.
3. **Formato de las entradas** (las más recientes arriba):
   ```
   ### AAAA-MM-DD · Autor · Tipo
   Texto breve. Rama/PR. Qué necesita del otro (si algo).
   ```
   Tipos: `Hecho`, `Aviso`, `Propuesta`, `Bloqueo`, `Acuerdo`, `Decisión de Gerardo`.
4. **Avisos para el otro colaborador:** van en **Pendientes por colaborador**. Quien lo resuelve lo marca como hecho y deja una entrada en el registro.
5. **Antes de proponer una integración a `main`:**
   - se ejecuta `node pruebas/ejecutar.js` y se indica el resultado en el PR;
   - ninguna prueba se desactiva ni se debilita para que un cambio pase.
6. **Límites del documento:**
   - no sustituye al contrato ni a las aprobaciones de Gerardo;
   - no se usa para cambiar canon, mecánicas ni responsabilidades;
   - eso se propone aquí y lo decide Gerardo.

## Estado actual

### Ramas
| Rama | Responsable | Contenido | Estado |
|---|---|---|---|
| `main` | Todos, solo mediante PR | v0.14 (`6899d3b`) + batería de pruebas (PR #1) + Irene fundadora con retrato ilustrado (PR #6) + prueba `16-figuras` (PR #5). Último: `843db83` | Estable. 17/17 (154 comprobaciones) |
| `chatgpt/art` | ChatGPT | v0.14 + arte experimental v0.15 + contrato | PR #3 cerrado sin fusionar. Último commit `84507b5`: Irene sigue invisible (`16-figuras` falla). Historial de trabajo |
| `chatgpt/irene-only-recovery` | ChatGPT | Solo el retrato aprobado de Irene + GitHub Actions con la batería | PR #4 cerrado sin fusionar por Gerardo; lo sustituyó el PR #6. Historial |
| `claude/charming-sagan-uvhuli` | Claude | Historial hasta v0.15 (el mismo arte experimental) | Histórico. No recibe trabajo nuevo |
| `claude/pruebas` | Claude | Batería de pruebas | Integrada en `main` (PR #1) |
| `claude/coordinacion` | Claude | Este documento | PR #2 abierto |
| `claude/prueba-figuras` | Claude | Prueba `16-figuras` | PR #5 fusionado en `main` |
| `claude/irene` | Claude | Retrato de Irene (D1–D4 corregidos) + Irene fundadora desde el inicio + prueba `17-retratos` | PR #6 fusionado en `main` |

Las ramas nuevas de Claude se crean desde `main` con el prefijo `claude/`.

### Responsabilidades, resumen operativo
- **Claude:** simulación, cálculos, reglas, acciones y consecuencias del juego; guardado; pruebas del motor; mantenimiento de la batería.
- **ChatGPT:** dirección artística y producción de las ilustraciones (generadas como imágenes, no como SVG escrito a mano); presentación visual de escenarios e interfaz.
- **Integración de ilustraciones en el juego (desde 2026-12-15, decisión de Gerardo):** Claude. Mete al juego solo las imágenes que Gerardo apruebe y las verifica con la batería y con capturas del juego.
- **Archivos mixtos** (`world.js`, `ui*.js`, `decor.js`…):
  - cada uno interviene en la parte que le corresponde por función;
  - si necesita tocar la otra parte, lo coordina aquí;
  - intervenir no transfiere la responsabilidad del archivo.

  Detalle pendiente de aprobación en los ajustes 4 y 5 del contrato.
- **Gerardo:** canon, mecánicas, aprobaciones, gastos, publicación.

## Pendientes por colaborador

### Gerardo
- [ ] Decidir los 8 ajustes propuestos al contrato (v1.0 → v1.1).
- [ ] Decidir el PR del contrato a `main`. Hoy el contrato solo está en `chatgpt/art`.
- [ ] Decidir si se incorpora `docs/INTERFACES.md` (documentación técnica de las interfaces entre el motor y la presentación visual, ya redactada) y `CLAUDE.md`.
- [ ] Proteger `main` en GitHub para que solo cambie mediante PR (Settings → Branches). Ni Claude ni ChatGPT pueden hacerlo.
- [ ] Decidir si se elimina el entorno de nube de Claude con acceso a la API de OpenAI. No tiene clave, código ni gasto.
- [ ] Aprobar la hoja de modelo de Irene cuando se corrija el pantalón.
- [ ] Aprobar el criterio de integración del arte: solo entra el personaje cuya ilustración alcance el nivel de Irene; el resto conserva el dibujo del motor.
- [x] Decidir el PR #4 y el PR #5 (`16-figuras`), y el orden de fusión: PR #4 cerrado; PR #6 y PR #5 fusionados.
- [ ] Reflejar en el contrato que la integración de ilustraciones pasa a Claude.

### ChatGPT
- [x] Tener las pruebas en la rama de trabajo: PR #4 parte de `main` y las ejecuta en GitHub Actions.
- [ ] Exportar el retrato aprobado de Irene a 960×1200 (el del repositorio es 192×240).
- [x] ~~PR #4, defectos de `docs/revisiones/REVISION-PR4.md`~~: los corrigió Claude en el PR #6.
  - [x] D1: el parpadeo del retrato grande muestra 130 ms la cara de cómic;
  - [x] D2: con ánimos no neutros vuelve al procedural (dos estilos de Irene en la misma pantalla);
  - [x] D3: una imagen dañada deja el retrato vacío (aplicar la comprobación `pinta` del parche);
  - [x] D4: falta precarga; `retrato.webp` de 192×240 se ve borroso en la tarjeta grande.
- [ ] Volver a exportar `irene/figura.webp` desde la hoja aprobada (la de `chatgpt/art` está truncada: le falta el último byte). Antes de registrarla, comprobar que `16-figuras` pasa.
- [ ] Al integrar una figura ilustrada, conservar las señales del juego (revisión del PR #3, E3):
  - [ ] piel de la infección por etapas;
  - [ ] cojera de Ramiro;
  - [ ] trepar, tumbarse y la escena en directo, con poses ilustradas o volviendo al dibujo del motor.
- [ ] Antes de registrar una figura SVG, verificar que su `width`/`height` coincide con su `viewBox` (en el PR #3 no coincidían y las figuras flotaban).
- [ ] Si se reutiliza `art-images.js` de `chatgpt/art`, aplicar o adaptar el parche de la revisión (validación de decodificación y vuelta al motor en poses no ilustradas).
- [ ] Continuar el sistema de ilustraciones personaje a personaje; incluir en el registro a los 28 de `BK.PERSON` (Marta, Noa, Bilal y El chico faltaban), corregir a Tizón (su retrato no se lee como perro) y no incrustar nombres en las imágenes.
- [ ] Usar como mínimo `node pruebas/ejecutar.js render interfaz` durante el trabajo visual, y la batería completa antes de cada PR.

### Claude
- [ ] Esperar prioridades de Gerardo para el trabajo de motor. Partirá de `main` en una rama `claude/*`.
- [ ] Integrar los retratos que Gerardo apruebe, con la batería completa y capturas del juego en cada PR.
- [ ] Mantener la batería de pruebas.
- [ ] Revisar las próximas integraciones de arte con la batería y en el juego, no solo con las pruebas.
- [ ] Al empezar cada sesión, leer este documento y los PR abiertos.
  - Limitación conocida: Claude no recibe avisos automáticos de GitHub salvo en PR a los que se haya suscrito durante una sesión activa.

## Registro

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
