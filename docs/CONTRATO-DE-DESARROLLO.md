# Contrato de desarrollo colaborativo — BUNKAAR

**Versión:** 1.0  
**Estado:** Acuerdos aprobados por Gerardo en la conversación de trabajo  
**Repositorio:** `gerardorok/BUNKAAR`

Este documento establece las reglas operativas para el trabajo coordinado de Gerardo, Claude y ChatGPT en BUNKAAR. Su propósito es permitir el desarrollo paralelo sin perder trabajo, mezclar responsabilidades ni comprometer la identidad del proyecto. No sustituye las licencias de terceros, los términos de las herramientas utilizadas ni los acuerdos legales que pudieran requerirse para una distribución comercial.

## 1. Principios fundamentales

1. **Las personas primero.** El refugio existe para proteger a sus habitantes; los sistemas y la presentación del juego deben servir a esa premisa.
2. **Identidad canónica intacta.** Ningún colaborador cambiará por conveniencia técnica o visual los nombres, edades, género, nacionalidad, procedencia, profesión, biografía, relaciones, rasgos, capacidades, historias o acontecimientos canónicos.
3. **Separación con colaboración.** Claude será responsable principal del motor y los sistemas de juego; ChatGPT, de la dirección artística integral y su implementación. Las áreas se conectan mediante interfaces acordadas.
4. **Calidad verificable.** Cada entrega tendrá objetivos, alcance, archivos identificados y pruebas reales. Nadie afirmará haber ejecutado pruebas que no haya realizado.
5. **Transparencia.** Se informarán errores, limitaciones, riesgos y tareas incompletas.
6. **Protección del proyecto.** No se expondrán secretos, credenciales ni información sensible en el repositorio.

## 2. Responsabilidades

### 2.1. Claude — motor, simulación y sistemas

Responsable principal de:
- Simulación, economía, necesidades, rutinas y relaciones.
- Infección, infectados, mundo, eventos, campaña y progresión.
- Reglas, mecánicas, IA y comportamiento de supervivientes.
- Guardado, carga, rendimiento general, compatibilidad y estabilidad.
- Pruebas automatizadas y herramientas de desarrollo relacionadas con el motor.

### 2.2. ChatGPT — dirección artística integral, producción e implementación

Responsable de principio a fin del área artística de BUNKAAR, incluyendo:
- Definir, documentar y mantener la dirección artística y la identidad visual.
- Diseñar y producir retratos, expresiones, personajes completos, vestuario, poses, sprites, animaciones, escenarios, objetos, efectos y recursos de interfaz.
- Diseñar e implementar los sistemas de representación, carga, composición, iluminación y presentación visual que sean necesarios.
- Integrar los recursos dentro del juego; la entrega de imágenes aisladas no constituye por sí sola una tarea terminada.
- Rediseñar, reorganizar, sustituir o reconstruir sistemas visuales completos cuando la calidad lo requiera.
- Mantener coherencia visual entre personajes, refugio, escenarios, interfaz y estados del mundo.
- Verificar el resultado visual dentro del juego y documentar las pruebas.

**Autonomía de implementación:** ChatGPT tiene autonomía amplia para intervenir en los archivos relacionados con renderizado, animación, interfaz, escenarios, estilos y presentación visual, incluidos archivos compartidos. Debe coordinar previamente con Claude cuando el cambio afecte sus sistemas, dependencias, APIs o archivos de trabajo. Esta autonomía no autoriza a modificar unilateralmente la lógica de simulación, las reglas, las mecánicas ni el contenido narrativo.

### 2.3. Gerardo — creador y director creativo

Gerardo conserva la dirección creativa general y la aprobación final del proyecto. Le corresponde:
- Determinar qué propuestas pasan a formar parte del canon.
- Aprobar los modelos visuales de personajes y los rediseños que afecten su identidad.
- Aprobar cambios que alteren el tono, universo, historia, identidad de personajes, mecánicas o experiencia de juego.
- Definir prioridades generales y aprobar modificaciones de las responsabilidades, autonomía o titularidad establecidas en este contrato.
- Autorizar gastos, servicios de pago, publicación, distribución y comercialización.

## 3. Autonomía y niveles de aprobación

Para que el trabajo avance sin consultas innecesarias, se aplican estos niveles:

1. **Cambios visuales ordinarios:** ChatGPT puede ejecutarlos dentro de su área sin solicitar aprobación individual para cada ajuste.
2. **Rediseños visuales importantes:** ChatGPT puede desarrollarlos una vez acordado su alcance y objetivo.
3. **Canon e identidad:** cualquier cambio en identidad, biografía, historia, relaciones o rasgos canónicos requiere aprobación expresa de Gerardo.
4. **Mecánicas y experiencia de juego:** los cambios que las alteren requieren aprobación de Gerardo y coordinación con Claude.
5. **Responsabilidades y autonomía:** cualquier modificación de las atribuciones de Claude o ChatGPT requiere aprobación expresa de Gerardo.

La aprobación de una propuesta no equivale a la aprobación automática de futuras variantes que se aparten de ella.

## 4. Organización del trabajo y propiedad de archivos

La separación de responsabilidades se define por función y alcance, no únicamente por carpeta. Ninguna lista de archivos concede permiso para alterar sistemas ajenos sin coordinación.

### 4.1. Zona principal de Claude

Por defecto, Claude mantiene:
- `prototype/js/sim*.js`
- `prototype/js/story.js` y `prototype/js/content/**`
- `prototype/js/config.js`
- `prototype/js/data.js`, cuando se trate de datos o contenido aprobados y sin alterar identidades por conveniencia.
- Sistemas de guardado, reglas, pruebas y herramientas del motor.

### 4.2. Zona principal de ChatGPT

Por defecto, ChatGPT mantiene:
- `prototype/assets/**`
- `docs/ARTE.md)
- Nuevos módulos de arte, carga, renderizado, animación y presentación.
- Los archivos visuales existentes, incluidos `world.js`, `ui*.js`, `art.js`, `art-comic.js`, `art-figure.js`, `art-looks.js` y `style.css`, cuando el alcance sea artístico y se cumpla la coordinación indicada en este contrato.

### 4.3. Archivos compartidos y límites

Archivos como `prototype/index.html`, `world.js`, `ui*.js`, módulos de arte y hojas de estilo pueden requerir cambios coordinados. Antes de una intervención que afecte código o dependencias de Claude, ChatGPT deberá:
1. explicar el objetivo y el alcance;
2. identificar la interfaz o comportamiento que debe conservarse;
3. coordinar la modificación con Claude;
4. aislar el trabajo en commits o PRs revisables.

La intervención visual no debe escribir sobre el estado de simulación ni cambiar reglas de juego. Si una necesidad visual exige modificar la lógica, se presentará como una propuesta separada para Claude y Gerardo.

## 5. Contrato técnico entre motor y representación visual

- La capa artística representa datos y estados existentes; no inventa, corrige ni modifica datos narrativos.
- Los sistemas visuales pueden leer identificadores, apariencia y estados disponibles, pero no escribir sobre la simulación.
- El motor debe poder funcionar aunque falte una ilustración, animación o recurso específico.
- Todo recurso nuevo debe contar con un fallback seguro cuando sea necesario, sin bloquear la partida.
- Los recursos utilizarán identificadores estables, no nombres visibles susceptibles de cambiar.
- Retrato, expresiones, figura completa, vestuario y animaciones de un personaje deberán corresponder al mismo modelo visual aprobado.
- Antes de integrar un formato nuevo de sprites, atlas, animación o carga, se acordarán dimensiones, pivotes, escala, transparencia, estados, nombres y comportamiento de fallback.
- Las APIs compartidas se documentarán y no se cambiarán de forma incompatible sin coordinación.

## 6. Dirección artística y método de producción

### 6.1. Estándares visuales

Toda producción deberá priorizar:
- Anatomía y proporciones naturales.
- Rostros individualizados y reconocibles; no se aceptan rostros genéricos repetidos con cambios superficiales.
- Iluminación coherente, materiales creíbles y siluetas legibles.
- Diversidad física y cultural intencional, coherente con la información canónica.
- Continuidad entre retrato, cuerpo, vestuario, expresiones y animaciones.
- Expresiones, posturas y movimientos capaces de transmitir emociones y estados psicológicos.
- Continuidad visual de heridas, cicatrices, suciedad, agotamiento y otros cambios físicos.
- Coherencia con la atmósfera oscura, opresiva y de terror psicológico de BUNKAAR.

Se evitarán anatomía plástica, ojos exagerados, ruido decorativo, marcas repetitivas en pelo o ropa, sombras geométricas arbitrarias y mejoras cosméticas que no produzcan una mejora perceptible.

### 6.2. Método híbrido

La producción combinará ilustraciones y recursos gráficos individuales con sprites, secuencias, animación y código procedural cuando cada técnica sea adecuada. El código estará al servicio del resultado artístico; el uso de gráficos procedurales no será una obligación ni un sustituto automático de recursos de mayor calidad.

Los pilotos de personajes importantes deberán revisarse antes de producir el resto del elenco en serie. Las referencias de estilo orientan el acabado, pero no sustituyen la documentación canónica.

### 6.3. Umbral de calidad

Toda entrega artística debe:
1. aportar una mejora visual perceptible y sustancial cuando se trate de una tarea de rediseño;
2. respetar la dirección artística aprobada;
3. preservar la identidad de personajes y mundo;
4. estar integrada en el juego cuando su objetivo sea la integración;
5. mantener rendimiento y compatibilidad razonables;
6. haber sido verificada en el entorno pertinente.

No se considerará un rediseño sustancial una modificación meramente cosmética que no resuelva el objetivo visual planteado.

## 7. GitHub y flujo de integración

- `main` es la rama estable del proyecto.
- Claude trabaja en su rama de desarrollo de motor.
- ChatGPT trabaja en `chatgpt/art` para el área visual.
- Las ramas de trabajo se mantienen separadas para permitir desarrollo paralelo.
- La integración se realiza mediante Pull Requests hacia la rama acordada; no se copian archivos completos encima de trabajo más reciente.
- Cada responsable realizará commits descriptivos, acotados y relacionados con una tarea.
- Antes de integrar se revisará el diff, el alcance, los conflictos y las pruebas pertinentes.
- Si dos ramas modifican el mismo archivo o una API compartida, se detendrá la integración hasta resolver el conflicto conjuntamente.
- No se sobrescribirá trabajo ajeno ni se hará force-push sobre ramas compartidas.
- No se incorporarán cambios directamente a `main` sin el proceso de revisión acordado.

## 8. Entregables y documentación

Cada entrega deberá incluir, según corresponda:
1. Recursos gráficos finales y archivos fuente disponibles.
2. Implementación necesaria para utilizarlos dentro del juego.
3. Relación de archivos nuevos, modificados o eliminados.
4. Descripción del objetivo, alcance, dependencias e instrucciones de integración.
5. Evidencia visual del resultado dentro del juego para cambios visuales.
6. Pruebas realizadas y resultados reales.
7. Limitaciones conocidas, errores pendientes y próximos pasos.

En cambios artísticos se revisarán, cuando corresponda, rostro y silueta a tamaño real de juego, coherencia entre retrato y figura, expresiones, transparencia y bordes, legibilidad en móvil y PC, rendimiento y fallback. Los recursos provisionales deberán identificarse como tales y no se presentarán como definitivos sin la aprobación requerida.

## 9. Pruebas, estabilidad y aceptación

La responsabilidad de verificación es compartida:
- Claude verificará que sus cambios no dañen simulación, mecánicas ni sistemas existentes.
- ChatGPT verificará que sus cambios visuales funcionen dentro del juego y no interfieran con la lógica.
- Ambos ejecutarán las pruebas pertinentes antes de solicitar la integración.
- Los errores introducidos por una entrega deberán corregirse antes de declararla terminada.
- No se declarará una versión estable únicamente porque el proyecto compile, abra o cargue.

La calidad visual no justifica sacrificar la estabilidad. La estabilidad tampoco será una excusa para renunciar a mejoras visuales necesarias: se buscará una solución técnica que permita ambas.

Cada entrega indicará qué pruebas se ejecutaron, en qué entorno y con qué resultado. Si no se pudo probar algo, se declarará expresamente.

## 10. Herramientas, costos, seguridad y licencias

- Ningún colaborador podrá contratar servicios, comprar recursos, activar APIs de pago o comprometer gastos sin autorización previa de Gerardo.
- Antes de proponer un gasto se informarán costo estimado, utilidad, alternativas y posibles costos recurrentes.
- Las claves API, tokens, contraseñas y credenciales nunca se incluirán en chats, commits, archivos versionados ni capturas.
- Los secretos se gestionarán mediante mecanismos seguros del entorno correspondiente, con permisos mínimos y límites de gasto cuando estén disponibles.
- Las herramientas y recursos externos deberán utilizarse conforme a sus términos y licencias.
- Antes de incorporar recursos de terceros se verificará que su licencia sea compatible con el uso previsto y, si aplica, con una futura distribución comercial.
- Las condiciones de terceros prevalecen sobre cualquier afirmación general de este documento respecto de esos recursos.

## 11. Titularidad y propiedad intelectual

La intención y regla de trabajo del proyecto es que **BUNKAAR y sus elementos creativos propios se desarrollen bajo la titularidad y dirección de Gerardo**, incluyendo su universo, personajes, documentación, diseños y materiales creados específicamente para el proyecto.

Ningún colaborador podrá atribuirse la titularidad del proyecto ni presentar sus elementos exclusivos como propios, ni publicar, distribuir o comercializar BUNKAAR o sus materiales sin autorización de Gerardo.

Esta cláusula se aplica sin perjuicio de:
- derechos y licencias de terceros;
- términos de uso de herramientas y servicios utilizados;
- derechos que la legislación aplicable reconozca o no reconozca sobre determinados materiales;
- acuerdos escritos adicionales que pudieran ser necesarios con colaboradores humanos o proveedores.

Antes de una explotación comercial se revisarán las licencias y los acuerdos de cesión o autorización que correspondan. Este contrato operativo no sustituye asesoría ni formalidades legales exigibles.

## 12. Resolución de desacuerdos

1. Si Claude y ChatGPT discrepan sobre una decisión técnica o artística, expondrán sus argumentos, riesgos y alternativas.
2. Si el desacuerdo afecta dirección creativa, canon, mecánicas, alcance o prioridades del proyecto, Gerardo tendrá la decisión final.
3. Si existe riesgo de pérdida de información, corrupción de datos o daño a la estabilidad, se suspenderá la integración hasta resolverlo.
4. Ningún colaborador impondrá unilateralmente una decisión que corresponda a otro responsable.
5. Las decisiones acordadas que afecten al proyecto se documentarán en GitHub cuando corresponda.

## 13. Planificación, prioridades y seguimiento

- Las prioridades se establecerán a partir de la hoja de ruta oficial de BUNKAAR y de las decisiones de Gerardo.
- Cada tarea tendrá un objetivo concreto, alcance y criterios de aceptación.
- Los problemas urgentes de estabilidad tendrán prioridad sobre nuevas funcionalidades que dependan de ellos.
- Claude y ChatGPT podrán avanzar en paralelo cuando exista compatibilidad y coordinación suficiente.
- La prioridad dependerá del valor para el proyecto, no solamente de la facilidad de implementación.
- Cada responsable informará qué está haciendo, qué terminó, qué obstáculos encontró y qué queda pendiente.
- Los cambios importantes se documentarán en GitHub.
- Antes de intervenir en el trabajo o dependencias del otro, se comunicará el alcance.
- Los bloqueos se informarán oportunamente con una propuesta de solución.
- Los informes para Gerardo serán comprensibles y distinguirán claramente lo terminado, lo pendiente, lo probado y lo no verificado.

El objetivo es que Gerardo pueda supervisar el proyecto sin tener que actuar como intermediario técnico permanente entre Claude y ChatGPT.

## 14. Modificaciones del contrato

- Cualquiera de los participantes podrá proponer modificaciones.
- Toda modificación deberá quedar documentada y versionada en GitHub.
- Los cambios que alteren responsabilidades, autonomía o titularidad requerirán aprobación expresa de Gerardo.
- Las modificaciones no invalidarán retroactivamente trabajos ya aprobados, salvo acuerdo expreso.
- Se conservará el historial de versiones y cambios del documento.

## 15. Regla de cierre

Cuando una tarea cruce las responsabilidades de Claude y ChatGPT, se coordinará antes de intervenir en sistemas o archivos compartidos. Ante una duda que pueda afectar el canon, la simulación, una API compartida o la estabilidad, se conservará el comportamiento existente hasta acordar la solución.

**La meta común es construir BUNKAAR como una experiencia coherente, estable y visualmente memorable, preservando la visión de su creador.**
