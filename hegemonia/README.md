# HEGEMONÍA

Estrategia geopolítica por turnos simultáneos sobre el mapa de América Latina: 24 países, 134 provincias y ningún dado. Fase 1: prototipo jugable completo contra la IA.

**Para jugar**, abre [`jugar.html`](jugar.html) con doble clic. Es un solo archivo, sin instalación ni conexión, y funciona en ordenador y móvil.

## Cómo se juega

1. Elige país en el mapa o en la lista y pulsa «Gobernar».
2. En cada turno todos planifican a la vez. Reparte dinero, recursos y capacidad industrial entre inversión, tropas y diplomacia.
3. Toca una provincia extranjera vecina para preparar un ataque: verás tu porcentaje de éxito y qué tendría que hacer el rival para arruinarlo. No hay dados: el porcentaje mide si llegan sus refuerzos a tiempo.
4. Lo conquistado queda **ocupado**: rinde poco y exige guarnición. Tras dos turnos sin combates puedes **anexionarlo**.
5. Gana quien llegue a 70 puntos de hegemonía y los sostenga dos turnos, quien controle el 40 % de la riqueza del mapa o quien tenga más puntos al final. Cuando alguien llega a 70, una alerta detiene el reloj y explica cómo frenarlo.

Cada turno dura 1 minuto y 30 segundos (se puede cambiar o quitar el límite en las opciones) y termina antes si pulsas «Terminar turno».

Atajos: `1`–`5` pestañas, `T` terminar turno, `espacio` pausa, `R` mapa de relaciones, `+`/`−` zoom, `Esc` quitar selección.

## Desarrollo

| Orden | Qué hace |
|---|---|
| `npm install` | Instala las herramientas de construcción (el juego no usa dependencias) |
| `npm run construir` | Genera `jugar.html` a partir de `index.html` y `src/` |
| `npm test` | Pruebas del motor y de partidas completas |
| `npm run navegador` | Los 8 pasos del control territorial, la alerta de hegemonía y partidas enteras en un navegador real (necesita Playwright) |
| `npm run simular` | Equilibrio entre países y personalidades |
| `npm run dificultad` | Comprueba la escala de dificultad |
| `npm run calibrar` | Comprueba que el porcentaje de éxito anunciado se cumple |
| `npm run mapa` | Regenera la geometría desde Natural Earth |

Las reglas y las decisiones de diseño están en [`docs/DISENO.md`](docs/DISENO.md). Todas las cifras de balance viven en [`src/datos/balance.js`](src/datos/balance.js).

## Qué falta

- **Fase 2**: rama aérea y naval, espionaje e inteligencia, objetivos secretos, árbol tecnológico.
- **Fase 3**: sanciones, coaliciones con nombre, mediación, cumbres.
- **Fase 4**: editor de partidas.
- **Fase 5**: multijugador en línea. El motor ya admite varios humanos por partida; falta el servidor.

## Créditos

Geometría: [Natural Earth](https://www.naturalearthdata.com/) (dominio público), agrupada en provincias de juego. Tipografía: Archivo, de Omnibus-Type (SIL Open Font License 1.1, ver [`src/ui/ARCHIVO-OFL.txt`](src/ui/ARCHIVO-OFL.txt)).
