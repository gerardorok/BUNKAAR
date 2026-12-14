# Contrato de desarrollo colaborativo — BUNKAAR

Este documento establece cómo colaborar en BUNKAAR sin perder trabajo ni mezclar responsabilidades. Es una regla operativa; no modifica el diseño del juego ni convierte propuestas pendientes en decisiones aprobadas.

## 1. Principios no negociables

1. **Las personas primero.** El refugio existe para proteger a sus habitantes.
2. **Identidad canónica intacta.** No cambiar nombres, edades, género, nacionalidad, procedencia, profesión, biografía, relaciones, rasgos, capacidades, capítulos ni acontecimientos para resolver un problema visual o técnico.
3. **Separación de responsabilidades.** La lógica del juego y la representación visual se desarrollan por separado y se conectan mediante contratos explícitos.
4. **Cambios pequeños y verificables.** Cada entrega debe indicar archivos modificados, propósito, riesgos y pruebas ejecutadas. No afirmar que una prueba pasó si no se ejecutó.
5. **Nada de secretos en el repositorio.** No subir claves API, tokens, contraseñas ni credenciales.

## 2. Responsabilidades

### Claude — motor y sistemas

Responsable principal de:
- Simulación, economía, necesidades, rutinas, relaciones, infección y mundo.
- Reglas, eventos, campaña, progresión y lógica narrativa.
- IA y comportamiento de supervivientes e infectados.
- Guardado, carga, rendimiento general, compatibilidad y corrección de errores.
- Pruebas automatizadas y herramientas de desarrollo.

### ChatGPT — dirección artística y producción visual

Responsable principal de:
- Dirección artística, referencias, guías de estilo y criterios de calidad.
- Diseño y producción de retratos, expresiones, figuras, poses, sprites y fondos ilustrados.
- Preparación de recursos visuales y estructura de carpetas de arte.
- Integración visual aislada cuando exista una interfaz acordada y no requiera alterar la simulación.
- Revisión de consistencia visual entre personajes, retratos, figuras y escenarios.

### Gerardo — dirección creativa y aprobación

- Decide qué propuestas pasan a ser canon.
- Aprueba los modelos visuales de personajes antes de producirlos en serie.
- Aprueba cambios que afecten al tono, universo, historia, identidad de personajes o experiencia del jugador.

## 3. Propiedad de archivos y límites

La separación es por responsabilidad, no una autorización para reescribir cualquier archivo de una carpeta.

### Zona de Claude: lógica

Por defecto, Claude puede modificar:
- `prototype/js/sim*.js`
- `prototype/js/story.js` y `prototype/js/content/**`
- `prototype/js/config.js`
- `prototype/js/data.js` (solo cuando la tarea sea de datos o contenido aprobados; nunca para alterar identidades por conveniencia)
- pruebas, herramientas y documentación técnica del motor.

### Zona de ChatGPT: arte

Por defecto, ChatGPT puede añadir o modificar:
- `prototype/assets/**` (recursos visuales finales y pilotos aprobados)
- `docs/ARTE.md` (dirección y especificaciones visuales)
- archivos nuevos y aislados de carga/render de arte, por ejemplo `prototype/js/art-assets.js`, siempre que su API se acuerde antes.

ChatGPT no debe modificar por iniciativa propia:
- `sim*.js`, `story.js`, `config.js`, `data.js`, `content/**`, guardado ni reglas de juego.
- `prototype/index.html`, `world.js`, `ui*.js`, `art.js`, `art-comic.js`, `art-figure.js`, `art-looks.js` o `style.css` si el cambio puede afectar la integración o la interfaz compartida. Estos archivos requieren coordinación previa y un cambio acotado.

### Archivos compartidos

Los archivos de integración visual, interfaz y arranque se consideran **compartidos**. Antes de tocarlos, quien proponga el cambio debe:
1. explicar qué necesita cambiar y por qué;
2. identificar la API pública que conservará;
3. coordinarlo con el otro responsable;
4. aislar el cambio en un commit o PR pequeño.

Ningún responsable debe sobrescribir cambios ajenos ni hacer cambios masivos de formato en archivos compartidos.

## 4. Contrato entre motor y arte

- El arte recibe los datos existentes del personaje y los representa; no inventa ni corrige datos narrativos.
- La capa visual puede leer identificadores, apariencia y estados ya existentes, pero no debe escribir sobre el estado de simulación.
- El motor no debe depender de que una ilustración concreta exista para ejecutar una regla de juego.
- Si falta un recurso, debe existir un fallback visual seguro (arte procedural actual, silueta o marcador neutro), sin bloquear la partida.
- Los recursos deben tener nombres estables basados en identificadores internos, no en nombres visibles susceptibles de cambiar.
- Retrato, expresiones y figura de cuerpo entero deben corresponder al mismo modelo aprobado del personaje.
- Antes de integrar un formato nuevo de sprites, atlas, animación o carga de imágenes, se acuerdan dimensiones, pivotes, escala, transparencia, estados y nombres.

## 5. Dirección visual y canon

- Referencias de estilo sirven como guía de acabado, no como fuente de identidad o contenido.
- Evitar anatomía plástica, caras genéricas, ojos exagerados, ruido decorativo, rayas repetitivas en pelo/ropa y sombras geométricas arbitrarias.
- Priorizar anatomía natural, rasgos individualizados, iluminación coherente, materiales creíbles y siluetas legibles.
- La diversidad física y cultural debe ser intencional y coherente con las fichas canónicas.
- Un piloto de personaje debe aprobarse antes de producir el resto del elenco.
- No sustituir arte aprobado por una variante sin revisión de Gerardo.

## 6. Git y flujo de integración

- Rama de referencia actual: `claude/charming-sagan-uvhuli`.
- Rama de trabajo visual: `chatgpt/art`.
- Claude debe trabajar en su rama de motor habitual y no incorporar cambios visuales sin revisar el PR correspondiente.
- No trabajar directamente sobre la rama de referencia para tareas nuevas.
- Cada responsable debe hacer commits pequeños, descriptivos y limitados a su zona.
- La integración se hace mediante Pull Request hacia la rama acordada, nunca copiando archivos completos encima de trabajo más reciente.
- Antes de integrar: revisar diff, confirmar que no hay cambios fuera de alcance y ejecutar las pruebas pertinentes.
- Si dos ramas modifican el mismo archivo, detener la integración y resolver el conflicto conjuntamente; no elegir una versión automáticamente.
- No hacer force-push sobre ramas compartidas.

## 7. Pruebas y criterios de aceptación

Toda entrega debe incluir:
- objetivo del cambio;
- archivos añadidos/modificados/eliminados;
- comprobación manual realizada;
- pruebas automatizadas ejecutadas y resultado real;
- capturas antes/después cuando el cambio sea visual;
- limitaciones conocidas y tareas pendientes.

Para cambios artísticos, revisar al menos:
- rostro y silueta a tamaño real de juego;
- coherencia entre retrato y figura;
- cuatro estados emocionales cuando correspondan;
- transparencia y bordes del recurso;
- legibilidad en móvil y PC;
- rendimiento y fallback cuando falte el recurso.

Para cambios del motor, revisar:
- pruebas existentes;
- guardado y carga;
- comportamiento sin recursos gráficos nuevos;
- no regresión de las funciones que no eran objetivo del cambio.

## 8. Regla de seguridad

Las claves API se guardan únicamente en el gestor seguro de secretos del entorno que las necesite, con proyecto separado, permisos mínimos y límite de gasto. Nunca se pegan en chats, commits, archivos de configuración versionados ni capturas.

## 9. Regla final

Si una tarea exige cruzar responsabilidades, se acuerda antes de modificar el archivo compartido. Ante la duda, se conserva el comportamiento actual y se pregunta antes de alterar el canon o una API.
