# Vida diaria de los habitantes (v0.6)

Código: `prototype/js/sim-life.js`. Lo usan `sim.js` (a dónde va cada persona), `world.js` (pose, emoción y globos de diálogo), `art-figure.js` y `art-comic.js` (cuerpo y cara) y la interfaz (estado en la lista y en la ficha).

## Qué hace

Cuando alguien no está asignado a una tarea forzada (expedición, cuarentena, construcción), decide solo qué hacer. Cada 2 minutos de juego compara opciones según sus necesidades, su horario, su personalidad, sus relaciones y lo que pasa en el refugio:

| Actividad | Cuándo la elige | Efecto real |
|---|---|---|
| Dormir | Dentro de su horario de sueño o con el sueño muy bajo | Recupera sueño (el ritmo lo pone sim.js) |
| Comer | Con hambre, o a la hora de comer si hace rato que no come | +85 de hambre por hora comiendo. El hambre ya **no** se rellena sola si el sistema de vida está activo |
| Trabajar | En su turno (8–18 h, adelantado o retrasado según lo disciplinado que sea) | La producción de la sala cuenta solo a quien está trabajando de verdad en ella |
| Echar una mano | Hay una sala sin nadie o con gente fuera de turno | Produce al 60 %. Mejora la relación con quien trabaja allí |
| Conversar | Le falta compañía y es sociable. Elige con quién según la relación y la compatibilidad, y el otro puede negarse | +34 de compañía por hora. Cambia la relación entre los dos (sube, o baja si discuten) |
| Reunirse | Por la tarde (19–22.5 h) en la sala de reuniones o en el comedor | Igual que conversar, en grupo |
| Visitar a un enfermo | Un amigo está en la enfermería | Alivia al enfermo y sube la relación |
| Tiempo libre | Sin nada urgente | Baja algo el estrés. Cada persona tiene su afición, tomada de su ficha (ver abajo) |
| Estar a solas | Personas solitarias, de duelo o con mucho estrés | Baja el estrés |
| Superficie (Mateo) | Su ficha dice «Se escapa a la superficie» | Lucía se angustia mientras él no está |
| Ajedrez (Irene y Tomasz) | De 3:30 a 5 de la mañana | Su ficha: «Ajedrez a las 4 de la mañana» |

**Necesidad nueva: Compañía.** Baja con las horas sin hablar con nadie, más rápido en las personas sociables. Si llega a menos de 20, baja la moral.

## Personalidad

Seis ejes: sociable, disciplina, cuidado de los demás, irritabilidad, ansiedad y soledad.

- **Origen:** salen de los rasgos que ya tiene cada personaje en `data.js`. Por ejemplo, «Reservada» baja lo sociable y «Protectora» sube el cuidado. Quien no tiene rasgos usa su campo `psych`.
- **Variación:** una pequeña variación fija por persona hace que dos personas con los mismos rasgos no se comporten igual.
- **Cambios con el tiempo:** la personalidad cambia con lo que vive. Si alguien es herido en un asalto, sube su ansiedad. Si pierde a un amigo, sube su soledad. Cada cambio queda anotado en su evolución psicológica.

## Emociones visibles

Alegría, enojo, miedo, tristeza y cansancio cambian la postura, la animación y la cara de la figura:

- **Alegría:** postura erguida y pequeños saltos.
- **Enojo:** manos en la cintura, o gestos amplios al discutir.
- **Miedo:** encogimiento, temblor, manos al pecho o a la boca.
- **Tristeza:** cabeza baja y brazos caídos.
- **Cansancio:** encorvado.

**Qué las provoca:**

- celebraciones por una investigación terminada o una expedición que vuelve bien;
- asaltos (miedo durante 2–3 días);
- llegadas (las personas ansiosas se inquietan);
- muertes (tristeza en los amigos);
- discusiones;
- falta de sueño.

## Conversaciones

Las conversaciones salen en globos sobre las cabezas, con un máximo de 4 a la vez para no tapar la pantalla.

**Temas:** dependen de la situación real del refugio:

- escasez de comida, agua o energía;
- hacinamiento;
- duelo;
- miedo tras un asalto;
- noticias recientes;
- cansancio;
- trabajo;
- amistad.

También aparecen las frases propias de cada pareja que ya existían en `data.js`.

**Discusiones:** con relación mala, irritabilidad o estrés pueden terminar en discusión. La relación baja y, si hay alguien protector cerca, intenta mediar.

**Límite:** las frases genéricas están escritas sin añadir biografía ni hechos nuevos a nadie.

## Llegadas sin temporizador

- Quien llega espera en la puerta hasta que decides. No hay plazo y nadie se va por esperar.
- Investigar ya no cuesta tiempo.
- Entre una llegada y la siguiente pasan entre 2 y 4,5 días.

## Límites honestos

- Las rutinas son simulación por reglas y puntuaciones. No hay planificación a largo plazo ni memoria de conversaciones concretas.
- Las frases genéricas se eligen de listas. Pueden repetirse en partidas largas.
- **Aficiones que dependen de una sala:** la afición solo se muestra si esa sala existe (por ejemplo, el invernadero para Hana). Si no existe, la persona pasea, conversa o descansa.
- **Rendimiento:** en un Pixel 7 emulado, el juego va igual de fluido con el sistema de vida que sin él (unas 36 imágenes por segundo en ambos casos).
