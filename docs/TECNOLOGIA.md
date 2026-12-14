# Árbol tecnológico y dificultad (v0.10)

Este documento describe la investigación y la dificultad del prototipo. Corresponde al apartado «Investigación y desarrollo» de la sección 9 del encargo maestro. El código está en `prototype/js/content/tecnologia.js` (datos), `prototype/js/sim-tech.js` (efectos, especializaciones, fabricación y dificultad) y `prototype/js/ui-tech.js` (interfaz).

## 1. Cómo funciona la investigación

- Los puntos de investigación se producen en el Centro de mando, la Biblioteca, el Laboratorio, Comunicaciones y el Centro de investigación. Cuánto se produce depende de quién trabaja allí y de su capacidad de investigación.
- Se investiga **una cosa a la vez**. La investigación en curso se puede **pausar** y el progreso se conserva.
- Hay **49 investigaciones** en **8 ramas**: medicina, agricultura, construcción, energía, fabricación, defensa, tecnología e investigación científica.
- Cada rama tiene cuatro escalones: **básico**, **avanzado**, **especialización** y **culminación**.
- Muchas investigaciones piden algo más que otra investigación: una sala construida o una expedición concreta. Por ejemplo, el Banco de semillas exige haber saqueado el Laboratorio de semillas del Talamí.
- El árbol completo cuesta unos 4000 puntos en dificultad Normal (unos 5000 contando las especializaciones descartadas, que no se pueden investigar). No da tiempo a tenerlo todo pronto: hay que elegir prioridades.

## 2. Especializaciones: decisiones estratégicas

En el escalón de especialización, cada rama ofrece **dos caminos excluyentes**. Al completar uno, el otro queda **descartado para siempre** (se ve tachado). Mientras no se termine, se puede pausar y cambiar de idea. La decisión queda anotada en el registro y en la crónica.

| Rama | Camino A | Camino B |
|---|---|---|
| Medicina | Cirugía de trauma: curar a quien vuelve herido | Medicina preventiva: menos contagio y mejor freno a la infección |
| Agricultura | Cultivo intensivo: mucha más comida, algo más de agua | Huerto comunitario: menos comida extra, pero más moral y menos estrés |
| Construcción | Cuadrillas rápidas: una obra más a la vez | Obra sólida: excavar más barato y almacenar más |
| Energía | Paneles solares: 12 kW sin personal y sin ruido | Generador de biomasa: +30 % de energía, pero hace ruido y atrae infectados |
| Fabricación | Línea de armas: defensa y éxito en expediciones | Línea de herramientas: obras, materiales y vehículos |
| Defensa | Fortificación: resistir. Las salas de superficie casi nunca caen | Escuadras de caza: la amenaza crece más despacio y las salidas salen mejor |
| Tecnología | Interceptación de frecuencias: oír todas las noticias y comerciar con ventaja | Rutas seguras: expediciones más seguras y más cortas |
| Investigación científica | Estudio de Hécate: menos contagio y mejor freno a la infección | Ingeniería inversa: más botín y materiales |

## 3. Qué cambian de verdad

Todos los efectos actúan sobre la simulación. Ninguno es solo un número en pantalla.

| Efecto | Dónde actúa |
|---|---|
| Producción de comida, agua, materiales, medicamentos, munición e investigación | La producción de cada sala con personal |
| Consumo de comida y agua | Lo que come y bebe cada persona por hora |
| Energía producida, kW sin personal, consumo eléctrico | El balance eléctrico. Si falta energía, las salas se apagan por prioridad |
| Velocidad de obra, coste de excavar, obras a la vez, capacidad de almacén, plazas de aire | Construcción, excavación, ampliaciones y mejoras |
| Curación, freno a la infección, riesgo de contagio | La Enfermería, la carga de la infección con cuidados y la probabilidad de contagio en expediciones y asaltos |
| Defensa y crecimiento de la amenaza | Los asaltos nocturnos de infectados y los asaltos de otras comunidades |
| Éxito, botín, duración y riesgo de morir en expediciones | La preparación, el resultado y el viaje |
| Ruido, desgaste de la camioneta, comercio, radio y noticias | Sistemas del mundo abierto (v0.9) |

La sección **Investigación** muestra las mejoras activas sumadas.

## 4. Fabricación

Tres investigaciones abren recetas. Se fabrica una cosa a la vez, en su sala, y tarda unas horas. Si la sala deja de funcionar, la fabricación se pierde.

| Receta | Sala | Coste → resultado | Tiempo | La abre |
|---|---|---|---|---|
| Recargar munición | Armería | 20 materiales → 15 de munición | 3 h | Recarga de munición |
| Fabricar componentes | Taller mecánico | 50 materiales → 1 componente industrial | 5 h | Fabricación de componentes |
| Destilar biodiésel | Taller mecánico | 20 raciones y 10 de agua → 3 de combustible | 4 h | Destilería de biodiésel |

Los componentes se usan para la Planta eléctrica. El combustible se usa para la camioneta.

## 5. Las 49 investigaciones

¹ Existía antes de v0.10: conserva su nombre, su coste y lo que desbloqueaba. ✦ Especialización excluyente. Los puntos son los de dificultad Normal.

### Medicina

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Medicina de campaña ¹ | 20 | — | Permite la Enfermería aunque nadie del refugio sea sanitario. · +0,5 curación por hora en la Enfermería |
| Avanzado | Triaje y sutura | 45 | Medicina de campaña | +1 curación por hora en la Enfermería · Riesgo de morir en una salida fallida −20 % |
| Avanzado | Virología básica ¹ | 60 | Medicina de campaña · Biblioteca | Necesaria para el Laboratorio. · +0,3 freno a la infección con cuidados |
| Especialización | Cirugía de trauma ✦ | 120 | Triaje y sutura | +1,5 curación por hora en la Enfermería · Riesgo de morir en una salida fallida −35 % |
| Especialización | Medicina preventiva ✦ | 120 | Virología básica | Riesgo de contagio −25 % · +0,4 freno a la infección con cuidados |
| Culminación | Cuidados intensivos | 220 | Cirugía de trauma o Medicina preventiva · Enfermería | +1 curación por hora en la Enfermería · +0,6 freno a la infección con cuidados |

### Agricultura

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Filtros de carbón activo ¹ | 15 | — | Desbloquea la Purificación de agua y la Ventilación. |
| Avanzado | Hidroponía ¹ | 30 | Filtros de carbón activo | Necesaria para el Invernadero. |
| Avanzado | Compostaje y aguas grises | 45 | Filtros de carbón activo | Consumo de agua −10 % · Producción de comida +10 % |
| Avanzado | Conservación de alimentos | 55 | Compostaje y aguas grises | Consumo de comida −10 % |
| Especialización | Cultivo intensivo ✦ | 120 | Hidroponía | Producción de comida +35 % · Consumo de agua +5 % |
| Especialización | Huerto comunitario ✦ | 120 | Hidroponía | Producción de comida +15 % · +5 moral · Estrés diario −20 % |
| Culminación | Banco de semillas | 220 | Cultivo intensivo o Huerto comunitario · saquear el Laboratorio de semillas del Talamí | Producción de comida +20 % · Consumo de comida −10 % |

### Construcción

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Refuerzo estructural ¹ | 20 | — | Dormitorios grandes, gran almacén y sala de entrenamiento. |
| Avanzado | Perforación profunda ¹ | 35 | Refuerzo estructural | Permite excavar los niveles 4, 5 y 6. |
| Avanzado | Andamiaje modular | 50 | Refuerzo estructural | Velocidad de obra +25 % |
| Especialización | Cuadrillas rápidas ✦ | 120 | Andamiaje modular | +1 obra a la vez · Velocidad de obra +15 % |
| Especialización | Obra sólida ✦ | 120 | Andamiaje modular | Coste de excavar −30 % · Capacidad de almacén +25 % |
| Culminación | Ingeniería subterránea | 220 | Cuadrillas rápidas o Obra sólida · Perforación profunda | Velocidad de obra +30 % · Coste de excavar −20 % · +4 plazas de aire |

### Energía

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Aislamiento térmico | 30 | — | Consumo eléctrico −10 % |
| Avanzado | Red eléctrica reforzada ¹ | 40 | Taller mecánico | Planta eléctrica y Centro de investigación. |
| Avanzado | Almacenamiento de energía ¹ | 80 | Red eléctrica reforzada | Necesaria para el Banco de baterías. |
| Especialización | Paneles solares ✦ | 130 | Red eléctrica reforzada | +12 kW sin personal |
| Especialización | Generador de biomasa ✦ | 130 | Red eléctrica reforzada | Energía producida +30 % · Ruido del refugio +30 % |
| Culminación | Red inteligente | 240 | Paneles solares o Generador de biomasa · Almacenamiento de energía | Consumo eléctrico −15 % · Energía producida +10 % |

### Fabricación

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Reciclaje de chatarra | 30 | Taller mecánico | Producción de materiales +25 % |
| Avanzado | Recarga de munición | 45 | Armería | Producción de munición +40 % · Receta: 20 materiales → 15 de munición |
| Avanzado | Fabricación de componentes | 70 | Reciclaje de chatarra | Receta: 50 materiales → 1 componente industrial |
| Especialización | Línea de armas ✦ | 130 | Recarga de munición | +6 defensa · +4 % de éxito en expediciones |
| Especialización | Línea de herramientas ✦ | 130 | Fabricación de componentes | Velocidad de obra +20 % · Desgaste de la camioneta −40 % · Producción de materiales +15 % |
| Culminación | Destilería de biodiésel | 220 | Línea de armas o Línea de herramientas | Receta: 20 raciones y 10 de agua → 3 de combustible |

### Defensa

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Barricadas de superficie | 25 | — | +5 defensa |
| Avanzado | Turnos de vigía | 45 | Barricadas de superficie | +4 defensa · Crecimiento de la amenaza −10 % |
| Avanzado | Defensas de superficie ¹ | 90 | Armería | Necesaria para el Puesto de defensa. |
| Especialización | Fortificación ✦ | 130 | Turnos de vigía | Defensa +25 % · Las salas de superficie casi nunca caen |
| Especialización | Escuadras de caza ✦ | 130 | Turnos de vigía | Crecimiento de la amenaza −30 % · +5 % de éxito en expediciones |
| Culminación | Perímetro electrificado | 240 | Fortificación o Escuadras de caza · Defensas de superficie | +15 defensa · +6 kW de consumo |

### Tecnología

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Radio de onda corta | 30 | — | Probabilidad diaria de oír lugares nuevos +15 % |
| Avanzado | Mecánica de vehículos | 45 | Taller mecánico | Desgaste de la camioneta −40 % |
| Avanzado | Cartografía de Valdoria | 55 | Radio de onda corta | Duración de los viajes −15 % |
| Especialización | Interceptación de frecuencias ✦ | 130 | Radio de onda corta | Oyes todas las noticias del exterior · Valor de tus ofertas al comerciar +15 % |
| Especialización | Rutas seguras ✦ | 130 | Cartografía de Valdoria | +6 % de éxito en expediciones · Duración de los viajes −10 % |
| Culminación | Red de repetidores | 220 | Interceptación de frecuencias o Rutas seguras · Comunicaciones | Probabilidad diaria de oír lugares nuevos +20 % · Valor de tus ofertas al comerciar +10 % · +3 % de éxito en expediciones |

### Investigación científica

| Escalón | Investigación | Puntos | Requisitos | Efecto |
|---|---|---|---|---|
| Básico | Método científico | 25 | — | Puntos de investigación +15 % |
| Avanzado | Archivo y documentación | 50 | Biblioteca | Puntos de investigación +15 % |
| Avanzado | Análisis de muestras | 70 | Método científico | +0,2 freno a la infección con cuidados · Investigación traída de fuera +50 % |
| Especialización | Estudio de Hécate ✦ | 140 | Análisis de muestras · Virología básica | Riesgo de contagio −20 % · +0,4 freno a la infección con cuidados |
| Especialización | Ingeniería inversa ✦ | 140 | Archivo y documentación | Botín de expediciones +20 % · Producción de materiales +10 % |
| Culminación | Laboratorio central | 260 | Estudio de Hécate o Ingeniería inversa · Centro de investigación | Puntos de investigación +30 % |

## 6. Dificultad

Al empezar una partida se elige entre **Accesible**, **Normal**, **Dura**, **Extrema** o **Personalizada**. La personalizada permite fijar cada aspecto por separado en cualquiera de los cuatro niveles.

| Aspecto | Accesible | Normal | Dura | Extrema |
|---|---|---|---|---|
| Recursos iniciales | ×1,5 | ×1 | ×0,8 | ×0,6 |
| Consumo de comida y agua | ×0,8 | ×1 | ×1,1 | ×1,25 |
| Infectados y asaltos (crecimiento de la amenaza y fuerza de los asaltos) | ×0,6 | ×1 | ×1,3 | ×1,7 |
| Éxito de las expediciones | +10 % | ±0 | −6 % | −12 % |
| Botín | ×1,3 | ×1 | ×0,85 | ×0,7 |
| Contagio | ×0,6 | ×1 | ×1,25 | ×1,5 |
| Comunidades hostiles (tributos, asaltos, represalias) | ×0,5 | ×1 | ×1,4 | ×1,8 |
| Tregua inicial antes de que una comunidad asalte el refugio | 12 días | 8 días | 6 días | 4 días |
| Coste de investigar | ×0,8 | ×1 | ×1,15 | ×1,3 |

- La dificultad se puede cambiar en cualquier momento desde el menú ☰, salvo los recursos iniciales. El cambio queda anotado en el registro y en la crónica.
- La muerte de un personaje es permanente en todas las dificultades.
- Las partidas guardadas de versiones anteriores cargan en Normal.

**Prueba de equilibrio.** Hice 12 días sin intervenir, con comida y agua repuestas, tres partidas por nivel. Medias:

| | Asaltos nocturnos | Contagios | Muertes | Amenaza final |
|---|---|---|---|---|
| Accesible | 0,3 | 0 | 0 | 2,0 |
| Normal | 1,7 | 0,3 | 1 | 2,8 |
| Dura | 1 | 0,7 | 0,7 | 3,3 |
| Extrema | 2 | 2 | 1,7 | 4,5 |

Son pocas partidas y el azar pesa, pero la tendencia es clara. El equilibrio fino requiere partidas reales.

## Límites honestos de esta versión

- **Ninguna investigación añade salas ni gráficos nuevos.** Los efectos son reales, pero no cambian el aspecto del refugio. Por ejemplo, los paneles solares o la valla electrificada no se ven en la superficie.
- Las recetas no ocupan a una persona concreta: basta con que la sala funcione.
- El árbol es amplio pero lineal dentro de cada rama. Solo hay requisitos cruzados en algunos nodos; por ejemplo, el Estudio de Hécate pide Virología básica.
- El «Estudio de Hécate» solo mejora el tratamiento y la prevención. **No hay cura ni vacuna**: eso sería una decisión de historia que corresponde al director creativo.
- El equilibrio está ajustado a ojo, con pruebas automáticas cortas. Faltan partidas largas reales.
