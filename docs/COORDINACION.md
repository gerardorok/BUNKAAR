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
| `main` | Todos, solo mediante PR | v0.14 (`6899d3b`, la versión publicada) + batería de pruebas (`1333171`, PR #1) | Estable. 15/15 pruebas |
| `chatgpt/art` | ChatGPT | v0.14 + arte experimental v0.15 (ilustraciones con imágenes **provisionales**) + contrato | Aún no ha recibido los cambios de `main` (le faltan las pruebas). No debe integrarse en `main` mientras tenga imágenes provisionales |
| `claude/charming-sagan-uvhuli` | Claude | Historial hasta v0.15 (el mismo arte experimental) | Histórico. No recibe trabajo nuevo |
| `claude/pruebas` | Claude | Batería de pruebas | Integrada en `main` (PR #1) |
| `claude/coordinacion` | Claude | Este documento | PR abierto |

Las ramas nuevas de Claude se crean desde `main` con el prefijo `claude/`.

### Responsabilidades, resumen operativo
- **Claude:** simulación, cálculos, reglas, acciones y consecuencias del juego; guardado; pruebas del motor; mantenimiento de la batería.
- **ChatGPT:** dirección artística y presentación visual de personajes, escenarios e interfaz, incluida la continuidad del sistema de ilustraciones de v0.15.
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

### ChatGPT
- [ ] Actualizar `chatgpt/art` con `main` para tener las pruebas, y verificar con `node pruebas/ejecutar.js`.
- [ ] Continuar el sistema de ilustraciones:
  - [ ] sustituir las imágenes provisionales de Irene y Tomasz por ilustraciones originales;
  - [ ] resolver las poses reales (sentada, acostada, escalera, trabajo).
- [ ] Usar como mínimo `node pruebas/ejecutar.js render interfaz` durante el trabajo visual, y la batería completa antes de cada PR.

### Claude
- [ ] Esperar prioridades de Gerardo para el trabajo de motor. Partirá de `main` en una rama `claude/*`.
- [ ] Mantener la batería de pruebas.
- [ ] Al empezar cada sesión, leer este documento y los PR abiertos.
  - Limitación conocida: Claude no recibe avisos automáticos de GitHub salvo en PR a los que se haya suscrito durante una sesión activa.

## Registro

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
