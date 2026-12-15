# Revisión técnica del PR #3 — integración visual del elenco

**Rama:** `chatgpt/art` · **commit revisado:** `6533b49` · **base:** `main` (`1333171`)
**Revisor:** Claude (motor, simulación, pruebas) · **fecha:** 15/12/2026
**Alcance:** revisión y propuesta. No se fusionó nada, no se tocó `main` ni `chatgpt/art`.

> **Estado posterior (15/12/2026):**
> - Gerardo cerró el PR #3 sin fusionarlo, y ChatGPT abrió el PR #4, que integra solo el retrato de Irene (ver `REVISION-PR4.md`).
> - La prueba `16-figuras` está en el PR #5.
> - El último commit de `chatgpt/art` (`84507b5`) sigue con Irene invisible: `16-figuras` falla ahí.
>
> **Archivos de esta revisión:**
> - parche: `docs/revisiones/pr3-correcciones.patch`;
> - capturas: `docs/revisiones/capturas/pr3-*.jpg` y `main-retratos.jpg`.

---

## 1. Veredicto

**No está lista para fusionar.** La batería actual da 15/15, pero en el juego hay dos defectos visibles que las pruebas no detectaban:

1. **Irene, la referencia aprobada, es invisible en el refugio.** Solo se dibuja su sombra.
2. **Las 22 figuras SVG salen encogidas y flotando** sobre el suelo.

Además, la figura ilustrada **tapa señales del juego**:

- la piel de la infección;
- la cojera de Ramiro;
- trepar por la escalera.

Y los retratos SVG **pierden rasgos canónicos** que el arte actual sí muestra.

Las correcciones técnicas están hechas y verificadas en una copia, y quedan como **parche propuesto**. Aplicarlas en `chatgpt/art` le corresponde a ChatGPT (ver §7).

---

## 2. Qué cambia el PR (81 archivos, +724)

| Grupo | Archivos | Comentario |
|---|---|---|
| Código del juego | `prototype/js/art-images.js` (nuevo, 144 líneas) y `prototype/index.html` (+1 línea que lo carga) | Es todo el código. Capa visual. |
| Ilustraciones | 46 SVG (retrato y figura de 22 personas y de Tizón), los 7 WebP/PNG de Irene y 3 archivos antiguos de Tomasz | Ver §5. |
| Documentación | contrato, `ARTE-ILUSTRACIONES.md`, `PILOTOS-ARTE.md` | El contrato entraría a `main` por esta vía. |
| Herramientas y material | `importar_arte.py`, `capturas_pilotos.js`, la hoja de modelo de Irene y **18 capturas antiguas (~18,5 MB)** | No son parte del juego. |

## 3. Simulación y datos canónicos: no se alteraron

- **Ningún archivo de simulación, reglas, datos o interfaz cambia.** El diff contra `main` solo toca los grupos de arriba.
- **Sin cambios:**
  - `sim*.js`, `story.js`, `config.js`, `data.js` y `content/*`;
  - las fichas (`BK.PEOPLE`): nombres, rasgos, `look`, habilidades y relaciones;
  - el guardado.
- `art-images.js` solo envuelve tres funciones de dibujo: `BK.portrait`, `BK.drawPerson` y `BK.drawDog`.
  - No escribe en `BK.S`.
  - No escucha ni emite eventos.
  - Respeta el contrato de interfaces.

## 4. Pruebas

| Ejecución | Resultado |
|---|---|
| `node pruebas/ejecutar.js` sobre el PR | **15/15** (141 comprobaciones) |
| Prueba nueva `16-figuras` sobre `main` | pasa |
| Prueba nueva `16-figuras` sobre el PR | **falla**: Irene invisible y 22 figuras flotan |
| Batería completa + `16-figuras` con el parche | **16/16** |

**Por qué 15/15 no bastaba:** la prueba `02-render` solo comprueba que el lienzo "no esté vacío". La sombra de los pies ya cuenta como contenido, así que una figura invisible pasaba. La prueba `16-figuras` mide el alto real del cuerpo y si los pies tocan el suelo. Comprobé que falla con el PR y pasa con `main` y con el parche.

## 5. Hallazgos

### Errores (bloquean la integración)

**E1. Irene es invisible en el refugio y en la escena en directo.**

- `irene/figura.webp` (6695 bytes) está **truncado**: su cabecera declara 6696 bytes y le falta el último byte de la imagen.
- El navegador dispara "cargada" y da sus medidas (100×337), pero no puede decodificarla.
- `drawImage` no pinta nada, y el código, que solo mira `onload`, la da por buena. Resultado: sombra sin cuerpo.
- El commit `6533b49` ("preservar WebP de Irene") mantiene el archivo dañado.
- **Corrección de código (parche):** una imagen solo cuenta como lista si `decode()` funciona y un dibujo de prueba de 24×24 px tiene píxeles. Si no, el motor dibuja la figura de siempre.
- **Corrección de recurso (pendiente, ChatGPT):** volver a exportar `figura.webp` desde la hoja aprobada.

**E2. Las 22 figuras SVG salen encogidas y flotando.**

- Cada `figura.svg` declara `width="300"` con un `viewBox` de 400 de ancho.
- El navegador encoge el dibujo al 75 % y lo centra en vertical.
- El cuerpo termina a 82 de 620 px del borde inferior: unos 10 px sobre el suelo, y miden 68 en vez de 76.
- **Corrección (parche):** `width="400"` en las 22 figuras. Una línea por archivo; no cambia el dibujo.

**E3. La figura ilustrada tapa señales del juego.**

`drawPerson` ilustrado ignora el `look` que le pasa el motor y casi todas las opciones:

- **Infección:** el motor aclara y verdea la piel por etapas (`world.js`, v0.8). Con la figura fija, un infectado se ve sano. **Esto oculta información de juego.**
- **Trepar:** sube la escalera de pie, sin animación.
- **Tumbarse:** gira la figura 90°; queda como un tablón.
- **Escena en directo (`live`):** pierde la animación de combate.
- **Ramiro:** cojea de la pierna derecha (ficha canónica). La figura fija no cojea.
- **Emociones, sueño y herramientas de trabajo:** no se ven. La postura "sentado" solo aplasta la imagen al 82 %.

**Corrección (parche):**

- Con `climb`, `lie`, `live` o un `look` distinto del canónico (infección), se usa el dibujo del motor.
- De pie, andando, trabajando y sentado se sigue usando la ilustración.
- Esto conserva las señales, a cambio de que esos personajes cambien de estilo en esos momentos.

**La solución de fondo es artística:**

- poses o variantes ilustradas (sentado, tumbado, trepando);
- tinte de infección;
- cojera.

Eso es diseño de ChatGPT con aprobación tuya; yo no lo he inventado.

### Problemas de integración (no rompen el juego, pero deben resolverse)

- **I1. Faltan 4 personajes del juego en el registro.** Marta, Noa, Bilal y "El chico" (`config.js`) no están en `BK.ARTIMG`.
  - Siguen con el dibujo del motor, así que el elenco queda mezclado.
  - El PR habla de "24/24" porque cuenta `BK.PEOPLE`, pero el juego tiene **28** personas en `BK.PERSON`.
- **I2. Archivos huérfanos.** `tomasz/retrato.webp`, `tomasz/figura.png` e `irene/figura.png` ya no se usan; el registro de Tomasz apunta a SVG.
- **I3. Nombres incrustados en los retratos.** Cada `retrato.svg` lleva el nombre en texto (`<text font-family="serif">`).
  - Se ve en la ficha y depende de la fuente del dispositivo.
  - El juego ya pone el nombre en la interfaz.
- **I4. Tizón.**
  - Su retrato SVG parece un gato: orejas en punta y ojos redondos, sin hocico.
  - Su figura se dibuja siempre a 34×21, sin respetar la proporción de la imagen.
  - Al tumbarse solo se inclina 0,12 rad.
- **I5. Caché.** Las rutas no llevan versión (`?v=`). Si se reemplaza un SVG con el mismo nombre, Android puede seguir mostrando el anterior. Propuesta: un sufijo de versión en `DIR` o por recurso.
- **I6. Precarga.** Al arrancar se piden 51 imágenes, unos 80 KB en total porque los SVG son pequeños: aceptable en Android. Con ilustraciones finales, más pesadas, conviene precargar solo a los presentes en el refugio.
- **I7. Alcance del PR.** Incluye:
  - el contrato;
  - documentos y herramientas de pilotos;
  - la hoja de modelo;
  - 18 capturas antiguas (~18,5 MB) de una muestra ya superada.

  Recomiendo un PR solo con el juego y los recursos vigentes. El contrato puede ir en su propio PR.

### Compatible y correcto

- **Retratos (`BK.portrait`):**
  - carga perezosa con redibujo al terminar;
  - si falta la expresión, vuelve al retrato base;
  - si no hay imagen, vuelve al procedural;
  - el filtro de muerto y el tinte de herido funcionan;
  - el encuadre de miniaturas usa `face`;
  - el parpadeo de `animatePortrait` no rompe nada: con imagen simplemente no parpadea.
- **Infectados y zombis:** `o.zombie` sigue usando el motor.
- **`BK.ART_IMAGES = false`** apaga todo el arte ilustrado.
- **Sin errores en consola, sin peticiones fallidas** (las de Tomasz quedaron resueltas) y sin lienzos "contaminados" al leer píxeles.

## 6. ¿Son los recursos lo bastante consistentes para el juego?

**No todavía.** Comparé en una hoja de contacto los 28 retratos del PR con los de `main`.

**Irene:** su retrato ilustrado es claramente superior y sirve de referencia. Su figura ilustrada no se puede valorar en el juego porque el archivo está dañado (E1).

**Los 22 SVG restantes son plantillas.** El mismo busto, cabeza ovalada, ojos de punto y orejas iguales, cambiando solo colores y el peinado básico.

- **Frente a Irene:** distancia enorme de acabado. Un pictórico realista junto a avatares planos rompe la unidad del elenco.
- **Frente al arte actual de `main`:** **es un retroceso.** Se pierden rasgos canónicos que el motor ya dibuja:
  - la gorra de Diego;
  - el casco de Raúl;
  - el auricular de Amara;
  - la venda de Óscar y de Aitor;
  - el gorro y el fusil de Lars;
  - las batas de Nadia y Bea;
  - el chaleco reflectante de Tomasz como chaleco, no como franjas;
  - el pañuelo de Hana.

  Varios personajes resultan casi indistinguibles (Diego, Elena, Ines, Jonas, Pau, Vale y Óscar comparten cara).
- **Tizón:** no se lee como perro.
- **Figuras:** son siluetas geométricas de 1,2 KB, casi idénticas entre sí, sin manos ni rostro legible a escala de juego.

El propio PR lo reconoce ("primera pasada… no se presentan como arte final"). El contrato (§8) pide no presentar recursos provisionales como definitivos.

**Recomendación:**

- Integrar ahora **solo a Irene**: retrato y una figura bien exportada.
- Mantener al resto con el arte actual del motor hasta que cada personaje tenga una ilustración de su nivel, igual que se planteó al aprobar las ilustraciones independientes ("personaje a personaje").
- El sistema de `art-images.js` ya lo permite: basta con no registrar a quien no tenga arte aprobado.

## 7. Qué corregí y qué queda pendiente

### Hecho (en una copia, sin tocar ramas)

- **Parche** `docs/revisiones/pr3-correcciones.patch`, que se aplica limpio sobre `6533b49`:
  - `art-images.js`: validación de decodificación y de píxeles (E1) y vuelta al motor en `climb`, `lie`, `live` e infección (E3);
  - las 22 `figura.svg`: `width="400"` (E2).
- **Prueba nueva** `16-figuras.prueba.js`: alto del cuerpo y apoyo en el suelo de los 27 personajes humanos.
- **Verificación:**
  - batería completa con el parche: 15/15, más 16-figuras;
  - Irene vuelve a verse con la figura del motor;
  - las figuras SVG miden 76 y pisan el suelo.

**Por qué no lo subí:** `art-images.js` y los recursos son de la capa visual, que el contrato asigna a ChatGPT. Propongo que ChatGPT aplique el parche (o su equivalente) en `chatgpt/art`. La prueba `16-figuras` es de mi área: está en el PR #5 (`claude/prueba-figuras`), autorizado por Gerardo.

### Pendiente

| Quién | Qué |
|---|---|
| ChatGPT | Volver a exportar `irene/figura.webp` (E1). Aplicar el parche o equivalente (E2, E3). Decidir el registro: solo Irene, o los 28 si hay arte del nivel acordado (I1, §6). Retirar huérfanos y nombres incrustados (I2, I3). Corregir a Tizón (I4). Versionar rutas (I5). Reducir el PR al juego (I7). Ejecutar `node pruebas/ejecutar.js` antes de pedir la fusión. |
| Claude | Hecho: `16-figuras` en el PR #5. Revisar las próximas integraciones de arte. |
| Gerardo | Hecho: PR #3 cerrado e integración solo de Irene (PR #4). Pendiente: decidir por qué vía entra el contrato a `main`. |

**Defecto previo (no lo causa el PR):** el retrato procedural de Noa, de 9 años, muestra sombreado de barba, también en `main`. Lo dejo anotado para la capa visual.
