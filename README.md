# BUNKAAR

**Gestión de refugios · supervivencia · estrategia · RPG narrativo** en un apocalipsis zombi contemporáneo.
Vista lateral 2D de un búnker subterráneo donde cada superviviente tiene un pasado, un presente y un futuro.

> El refugio existe para proteger a los personajes, no al revés.

![Refugio del prototipo v0.5 en el móvil](screenshots/v05-movil.png)

> En este repositorio vive también **[HEGEMONÍA](hegemonia/)**, un juego de estrategia geopolítica independiente de BUNKAAR.

## Contenido

| Ruta | Qué es |
|---|---|
| [`docs/GDD.md`](docs/GDD.md) | Documento de diseño. La sección 12 describe el prototipo (v0.3; el arte de v0.4 está en ARTE.md) |
| [`docs/ARTE.md`](docs/ARTE.md) | Sistema gráfico (v0.4 y v0.5): retratos, figuras animadas, salas y la distribución de la interfaz en Android y PC |
| [`docs/CAMPANA.md`](docs/CAMPANA.md) | Sistema de campaña: cómo se añaden bloques, condiciones y consecuencias disponibles |
| [`docs/REFUGIO.md`](docs/REFUGIO.md) | Niveles del refugio (v0.7) y cómo cambia cada sala al mejorarse |
| [`docs/V011.md`](docs/V011.md) | v0.11: equipamiento, tren y mar, exploración en directo, aprendizaje, decoración, llegadas por varios caminos, colapso por regiones y selva |
| [`docs/TECNOLOGIA.md`](docs/TECNOLOGIA.md) | Árbol tecnológico y dificultad (v0.10): ramas, especializaciones, efectos, fabricación y niveles de dificultad |
| [`docs/MUNDO.md`](docs/MUNDO.md) | Mundo abierto y comunidades (v0.9): regiones, lugares, saqueo, transporte, encuentros y diplomacia |
| [`docs/INFECCION.md`](docs/INFECCION.md) | Infección y mordeduras (v0.8): etapas, cuidados, decisiones, variantes y zonas |
| [`docs/VIDA.md`](docs/VIDA.md) | Vida diaria de los habitantes (v0.6): rutinas, personalidad, conversaciones, emociones y llegadas sin plazo |
| [`docs/PAIS-PROPUESTA.md`](docs/PAIS-PROPUESTA.md) | Ambientación: Valdoria, el país ficticio del juego (aprobada y aplicada en v0.7), con la tabla de lugares |
| [`docs/BLOQUE-0-BORRADOR.md`](docs/BLOQUE-0-BORRADOR.md) | **Bloque 0 (prólogo), pendiente de aprobación del director creativo** |
| [`prototype/`](prototype) | Prototipo jugable (HTML5 Canvas, sin dependencias ni compilación) |
| [`screenshots/`](screenshots) | Capturas de v0.11 (`v11-*`), v0.10 (`v10-*`), v0.9 (`v09-*`), v0.8 (`v08-*`), v0.7 (`v07-*`), v0.6 (`v06-*`), v0.5 (`v05-*`), v0.4 (`v04-*`), v0.3 (`v03-*`), v0.2 (`v02-*`) y v0.1 |

## Jugar

Abre `prototype/index.html` en un navegador moderno: en el móvil Android en horizontal o en el escritorio. También puedes servir la carpeta con `python3 -m http.server`. No hay que instalar nada.

- **Mover:** arrastra con un dedo (o con el ratón o las flechas) · **Zoom:** pellizca (o usa la rueda)
- **Seleccionar:** toca una sala o a una persona
- **Construir:** pulsa *Construir*, elige una instalación o *Excavar*, toca el lugar y confirma
- **Tiempo:** ❚❚ pausa · ▶ normal · ▶▶ ×3 (`Espacio` alterna la pausa)
- **Secciones:** Refugio · Construir · Campaña · Gente · Mapa · Investigar · Misiones · Relaciones · Recursos
  - **Android:** barra vertical a la izquierda; las tres últimas están en *Más*. Medicinas, munición e investigación están en el indicador *+3* del HUD
  - **PC (≥ 1100 × 600):** panel lateral con todas las secciones, la lista de supervivientes con su salud y su estrés, y la misión en curso
- **Teclado:** `1`–`9` secciones · `B` construir · `P` o `Espacio` pausa · `F` rápido · `M` menú · `+`/`−` zoom · flechas · `Esc` cerrar
- **Menú ☰:** guardar, omitir el tutorial o mostrar sus pistas, pantalla completa, nueva partida y el estado del prototipo

La partida empieza con un búnker pequeño e incompleto: cinco personas, cinco salas y muy pocos recursos. **No hay experiencia de personaje:** la historia avanza por una campaña narrativa en bloques de misiones, y cada decisión queda registrada para siempre. El refugio, en cambio, sube de nivel (I a IV) con hitos reales y abre nuevas instalaciones. El prólogo (Bloque 0) es el tutorial: se aprende jugando y se puede omitir. Cada superviviente se descubre poco a poco, sus relaciones cambian y su muerte es permanente.

> **Contenido narrativo en borrador.** Solo existe el Bloque 0, pendiente de aprobación. El Bloque 1 y los siguientes los diseña el director creativo, uno por uno.

Las partidas guardadas de v0.2 no se cargan en v0.3 ni en las versiones siguientes. Las de v0.3 a v0.10 cargan en v0.11 (en ellas el mundo empieza ya caído): los datos nuevos (compañía, emociones, nivel del refugio, zonas, mundo exterior, dificultad) se crean al cargar; la dificultad queda en Normal.

## v0.12–v0.13 · Primera pasada de rediseño visual (propuesta externa, revisada e integrada)

Cambios propuestos por ChatGPT y aplicados tras revisión. Interfaz con paleta más sobria e industrial y HUD más compacto en móvil (`style.css`). Retratos con viñeta más profunda, luz cálida focal y rebote frío (`art-comic.js`). Costuras y pliegues en la ropa de las figuras (`art-figure.js`). Desgaste horneado en las salas (`world.js`). Velo atmosférico, grano de suelo y polvo en la exploración en directo (`ui-live.js`). Son retoques sutiles: no cambian la forma de los personajes ni el estilo de fondo. Al integrarlos se corrigió además un fallo propio: el aviso de llegada de la exploración en directo podía perderse si otra ventana lo tapaba.

## v0.11 · Expediciones en directo, vida y un mundo que se derrumba

Las expediciones llevan **equipamiento** (armas, protección, herramientas, mochilas, linternas, radio) que se fabrica o se encuentra y se puede perder. Hay **draisina** por la vía del Talamí y **lancha** por la costa. Al llegar a un lugar de saqueo puedes **tomar el control**: una escena lateral donde mueves al grupo, registras contenedores, peleas o disparas (ruido) y sales cuando quieres; lo que pasa ahí decide el botín, las heridas, las mordidas y las muertes. Las **capacidades suben con la práctica**. Las salas se pueden **decorar** (se ve y sube la moral). Las llegadas pueden darse **en ruta, en la costa, por radio o por aviso de una comunidad** (borrador). Cada región **colapsa a su ritmo** (resiste → en colapso → caída) y aparece una **región selvática provisional** al sur. Detalles, pruebas y límites en [`docs/V011.md`](docs/V011.md).

![Exploración en directo](screenshots/v11-directo.png)

## v0.10 · Árbol tecnológico y dificultad

La investigación pasa de 9 temas sueltos a un árbol de 49 en ocho ramas: medicina, agricultura, construcción, energía, fabricación, defensa, tecnología e investigación científica. Cada rama tiene una **especialización excluyente**: al completar un camino, el otro se descarta para siempre. Así el refugio acaba siendo distinto en cada partida. Los efectos son reales: producción, consumo, energía, obras, curación, infección, defensa, expediciones, comercio y vehículos. Algunas investigaciones abren recetas de fabricación (munición, componentes, biodiésel). Al empezar se elige la dificultad: Accesible, Normal, Dura, Extrema o Personalizada, con nueve aspectos ajustables. Se puede cambiar después desde el menú. Detalles y límites en [`docs/TECNOLOGIA.md`](docs/TECNOLOGIA.md).

![Elección de dificultad y árbol tecnológico](screenshots/v10-tecnologia.png)

## v0.9 · Mundo abierto y comunidades

Valdoria se divide en cinco regiones con su propio peligro, sus hordas migratorias y sus tormentas. Hay lugares por descubrir, explorando o escuchando la radio: ciudades, pueblos, supermercados, fábricas, una estación, un cuartel o un laboratorio. Cada lugar tiene existencias que se agotan al saquearlo. Las expediciones pueden ir a pie, en una camioneta que gasta combustible y se desgasta, o en las barcazas de la Cooperativa del Talamí, y en el camino surgen decisiones. Las cuatro comunidades del GDD viven por su cuenta: producen, pasan hambre, comercian entre ellas, se atacan, crecen o se dispersan. Con ellas se puede comerciar, regalar, pedir ayuda, pactar o asaltar, y ellas también llaman a la puerta. El tren y el mar llegaron en v0.11. Detalles y límites en [`docs/MUNDO.md`](docs/MUNDO.md).

![Mapa de Valdoria y ficha de comunidad](screenshots/v09-mundo.png)

## v0.8 · Infección y mordeduras

Una mordida ya no es solo una herida. Hécate provoca una enfermedad que avanza por etapas (incubación, síntomas, grave, crisis) y que **se puede superar**: enfermería, un sanitario de guardia, medicamentos y descanso frenan la infección. Tú decides si tratar, aislar en la esclusa, cauterizar la herida a tiempo o dejar que siga con su vida; y, si llega la crisis, si atarle a la cama, quedarse a su lado o poner fin a su sufrimiento. Quien muere por la infección se levanta, y si nadie lo previó, hay un infectado suelto dentro del refugio. Alguien puede ocultar una mordida. Hay cinco variantes de infectados y cada zona tiene su densidad; las salidas repetidas agitan una zona y el ruido del refugio atrae asaltos. Detalles y límites en [`docs/INFECCION.md`](docs/INFECCION.md).

![Infección: decisión, ficha, variantes e infectado suelto](screenshots/v08-infeccion.png)

## v0.7 · Niveles del refugio y Valdoria

El refugio tiene cuatro niveles (Búnker improvisado → Refugio estable → Comunidad organizada → Fortaleza subterránea). Cada uno se gana con hitos reales y una obra de consolidación, y abre nuevas instalaciones. Las salas se ven distintas en cada nivel de mejora: una enfermería de catres y suero colgado de un clavo no se parece a una con lámpara quirúrgica y oxígeno. El juego transcurre en **Valdoria**, un país ficticio. Detalles en [`docs/REFUGIO.md`](docs/REFUGIO.md) y [`docs/PAIS-PROPUESTA.md`](docs/PAIS-PROPUESTA.md).

![Salas en sus niveles I, II y III](screenshots/v07-niveles.png)

## v0.6 · Vida de los habitantes

Los habitantes ya no esperan órdenes para vivir: duermen en su horario, comen a sus horas, trabajan en su turno, echan una mano donde falta gente, conversan sobre lo que pasa en el refugio, se reúnen por la tarde, visitan a los enfermos y se dedican a lo que les gusta según su ficha. Su personalidad (sacada de sus rasgos) cambia sus decisiones y evoluciona con lo que viven. Las emociones se ven en la cara y en el cuerpo. Las llegadas ya no tienen plazo. Detalles y límites en [`docs/VIDA.md`](docs/VIDA.md).

![Vida diaria en el refugio](screenshots/v06-vida.png)

## Capturas v0.5 (interfaz y personajes)

| Android (Pixel 7, horizontal) | Desplegables |
|---|---|
| ![](screenshots/v05-movil-sala.png) | ![](screenshots/v05-movil-desplegables.png) |

![PC: panel lateral con supervivientes y ficha de estado](screenshots/v05-pc.png)

![Personajes en el refugio](screenshots/v05-personajes.png)

## Capturas v0.4 (estilo cómic)

| Ficha de personaje | Capítulos |
|---|---|
| ![](screenshots/v04-ficha.png) | ![](screenshots/v04-ficha-capitulos.png) |
| **Escalera vertical entre niveles** | **Interiores** |
| ![](screenshots/v04-escalera.png) | ![](screenshots/v04-salas.png) |

![Galería de retratos](screenshots/v04-retratos.png)

La captura de interiores es una demostración: las salas se colocaron por script para enseñarlas todas a la vez, no salen de una partida real. Todo el arte está generado por código: no hay ilustraciones pintadas a mano.

## Capturas v0.3 (móvil, 863 × 360)

| Comienzo del prólogo | Campaña | Llegada |
|---|---|---|
| ![](screenshots/v03-prologo.png) | ![](screenshots/v03-campana.png) | ![](screenshots/v03-llegada.png) |
| **Historias** | **Relaciones** | **Muerte permanente** |
| ![](screenshots/v03-historia.png) | ![](screenshots/v03-relaciones.png) | ![](screenshots/v03-muerte.png) |

Todo el contenido narrativo (personajes, lugares ficticios, facciones) es original.
