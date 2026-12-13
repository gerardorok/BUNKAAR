# BUNKAAR

**Gestión de refugios · supervivencia · estrategia · RPG narrativo** en un apocalipsis zombi contemporáneo.
Vista lateral 2D de un búnker subterráneo donde cada superviviente tiene un pasado, un presente y un futuro.

> El refugio existe para proteger a los personajes, no al revés.

![Prólogo del prototipo v0.3: la misión guiada sobre el refugio](screenshots/v03-tutorial.png)

## Contenido

| Ruta | Qué es |
|---|---|
| [`docs/GDD.md`](docs/GDD.md) | Documento de diseño. La sección 12 describe el prototipo v0.3 |
| [`docs/CAMPANA.md`](docs/CAMPANA.md) | Sistema de campaña: cómo se añaden bloques, condiciones y consecuencias disponibles |
| [`docs/BLOQUE-0-BORRADOR.md`](docs/BLOQUE-0-BORRADOR.md) | **Bloque 0 (prólogo), pendiente de aprobación del director creativo** |
| [`prototype/`](prototype) | Prototipo jugable (HTML5 Canvas, sin dependencias ni compilación) |
| [`screenshots/`](screenshots) | Capturas de v0.3 (`v03-*`), v0.2 (`v02-*`) y v0.1 |

## Jugar

Abre `prototype/index.html` en un navegador moderno: en el móvil Android en horizontal o en el escritorio. También puedes servir la carpeta con `python3 -m http.server`. No hay que instalar nada.

- **Mover:** arrastra con un dedo (o con el ratón o las flechas) · **Zoom:** pellizca (o usa la rueda)
- **Seleccionar:** toca una sala o a una persona
- **Construir:** pulsa *Construir*, elige una instalación o *Excavar*, toca el lugar y confirma
- **Tiempo:** ❚❚ pausa · ▶ normal · ▶▶ ×3 (`Espacio` alterna la pausa)
- **Barra inferior:** Refugio · Construir · Campaña · Misiones · Gente · Relaciones · Mapa · Investigar · Recursos
- **Menú ☰:** guardar, omitir el tutorial o mostrar sus pistas, pantalla completa, nueva partida y el estado del prototipo

La partida empieza con un búnker pequeño e incompleto: cinco personas, cinco salas y muy pocos recursos. **No hay niveles ni experiencia:** el juego avanza por una campaña narrativa en bloques de misiones, y cada decisión queda registrada para siempre. El prólogo (Bloque 0) es el tutorial: se aprende jugando y se puede omitir. Cada superviviente se descubre poco a poco, sus relaciones cambian y su muerte es permanente.

> **Contenido narrativo en borrador.** Solo existe el Bloque 0, pendiente de aprobación. El Bloque 1 y los siguientes los diseña el director creativo, uno por uno.

Las partidas guardadas de v0.2 no se cargan en v0.3: el formato de guardado ha cambiado.

## Capturas v0.3 (móvil, 863 × 360)

| Comienzo del prólogo | Campaña | Llegada |
|---|---|---|
| ![](screenshots/v03-prologo.png) | ![](screenshots/v03-campana.png) | ![](screenshots/v03-llegada.png) |
| **Historias** | **Relaciones** | **Muerte permanente** |
| ![](screenshots/v03-historia.png) | ![](screenshots/v03-relaciones.png) | ![](screenshots/v03-muerte.png) |

Todo el contenido narrativo (personajes, lugares ficticios, facciones) es original.
