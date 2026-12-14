# Ambientación: Valdoria, país ficticio

> **Estado: APROBADA Y APLICADA en v0.7.** La dirección creativa aprobó Valdoria tal como está aquí.
> Para las preguntas abiertas se siguieron las recomendaciones: existe el norte bilingüe y se mantienen los orígenes extranjeros reales.
> El mapa del juego ya dibuja la geografía ficticia (Altomira, Cordillera de Arnés, Litoral de Levantina, río Talamí).
> Esta propuesta no cambia a ninguna persona, nombre propio, edad, relación ni hecho de su historia. Solo sustituye **lugares**.

## 1. Idea general

**República de Valdoria** (gentilicio: *valdoriano / valdoriana*). Es un país hispanohablante ficticio, grande y diverso.

- **Norte (Cordillera de Arnés):** región montañosa y bilingüe. Tiene su propia lengua regional, lo que explica apellidos como Etxeberria, Roig o Bru sin cambiarlos.
- **Interior (Altomira):** meseta seca de cerros y embalses. El refugio está aquí. Sustituye a Aragón y al Bajo Aragón.
- **Costa (Litoral de Levantina):** puertos, huertas y ciudades grandes. Fue la primera ruta de huida por mar.
- **Capital (Puerto Albar):** la ciudad más grande, en la costa central. Allí se rompió el gobierno.
- **Río Talamí:** el gran río que cruza Altomira. Sustituye al Ebro.

Es un país de llegada: hay migrantes de muchos lugares (Siria, Ghana, Japón, México, Chile, Suecia, Polonia…). Por eso los orígenes extranjeros de los personajes **se mantienen tal cual**: Kioto, Marsella, Uppsala, Katowice, Lagos, Lisboa, Puebla, Valparaíso, Kumasi, Leipzig y Bergen.

### Colapso progresivo (para ordenar los textos existentes, sin hechos nuevos)

1. Brotes en la capital.
2. Evacuación por la costa.
3. Caída de las ciudades del interior.
4. Refugios aislados en Altomira, que es donde empieza el juego.

## 2. Tabla de sustitución

| Actual | Propuesta | Tipo | Dónde aparece |
|---|---|---|---|
| España | Valdoria | país | data.js (orígenes ×12+) |
| Española / Español (nacionalidad) | Valdoriana / Valdoriano | gentilicio | data.js, config.js |
| Aragón | Altomira | región | config.js (regiones de expediciones), art.js (mapa) |
| Bajo Aragón | Bajo Altomira | comarca | config.js, acontecimientos.js |
| Zaragoza | San Lorenzo del Talamí | capital regional | data.js, config.js, world.js (rótulo), acontecimientos.js, mapa |
| Teruel | Peñalba | ciudad del sur de Altomira | data.js, config.js, mapa |
| Huesca | Valdecruz | ciudad del norte de Altomira | data.js, acontecimientos.js |
| Calatayud | Cerro Moreno | pueblo del interior | data.js, acontecimientos.js |
| Alcañiz | Alcarria Vieja | pueblo cercano al refugio | config.js, mapa |
| Caspe | Puente Caspio | polígono industrial | config.js, data.js, acontecimientos.js, mapa |
| Mequinenza (embalse) | Embalse de Las Tejas | embalse | config.js, data.js, mapa |
| Ebro | Río Talamí | río | data.js, art.js |
| N-232 | Ruta 32 | carretera | config.js, bloque0.js, acontecimientos.js |
| Lleida | Montserrat del Norte | ciudad de la Cordillera de Arnés | data.js (Mateo, Lucía), config.js, mapa |
| Girona | Santa Eulalia de Arnés | ciudad del norte | data.js (Pau) |
| Pamplona | Iruñea Alta | ciudad del norte | data.js (Aitor) |
| Tudela | Ribera Baja | pueblo de la ribera | data.js (Ramiro) |
| Soria | Pinares | ciudad pequeña del interior | data.js (Inés) |
| Barcelona | Puerto Levante | ciudad costera grande | data.js (Nadia, Hana), acontecimientos.js |
| Valencia | Huertas de Levantina | ciudad costera | data.js (Diego), acontecimientos.js |
| Picassent | Penal de Picachos | prisión | data.js, acontecimientos.js |
| Madrid | Puerto Albar | capital | data.js (Valentina), acontecimientos.js |
| Getafe | Getares (barrio de Puerto Albar) | barrio | data.js (Óscar) |
| Bilbao | Bahía Gris | ciudad portuaria del norte | data.js (Kofi), acontecimientos.js |
| Polígono de Plaza | Polígono La Plaza | lugar | data.js (Tizón). Se puede dejar igual porque es genérico. |

**Criterios de los nombres:**

- Suenan a español latinoamericano.
- No corresponden a ciudades reales conocidas, o son lo bastante genéricos para no situar el juego en España.
- Cada uno conserva el papel del original: capital, costa, norte bilingüe o pueblo cercano.

Todos se pueden cambiar uno por uno.

## 3. Qué NO cambia

- Nombres, apellidos, edades, profesiones, relaciones y secretos de los personajes.
- Los hechos de cada historia. Por ejemplo, «huyó de Barcelona por la costa» pasa a «huyó de Puerto Levante por la costa», con la misma huida y el mismo medio.
- Orígenes fuera de España.
- La estructura de misiones y expediciones. Solo cambian sus rótulos de lugar.

## 4. Qué haría falta al aplicarla

1. Sustituir los textos de la tabla en: data.js, config.js, content/bloque0.js, content/acontecimientos.js, world.js (rótulo del mapa de fondo) y art.js.
2. **Mapa:** hoy `art.js` dibuja el contorno real de Aragón y coloca los lugares con coordenadas reales. Hay que dibujar un contorno ficticio de Altomira con el río Talamí, para que el mapa no sea reconocible como España.
3. Revisar las voces: «Español correcto con acento nórdico» (Nadia) pasaría a «Habla bien español, con acento nórdico». No es un lugar, pero se ajusta al tono latinoamericano.
4. Actualizar docs/CAMPANA.md y docs/BLOQUE-0-BORRADOR.md con los nuevos nombres.

## 5. Preguntas abiertas para la dirección creativa

1. ¿Te gusta el nombre **Valdoria**? Alternativas: *Sierralta*, *República de Ocampo*, *Tierra Alba*.
2. ¿Quieres que el norte bilingüe exista? Justifica los apellidos catalanes y vascos de Pau, Lucía, Mateo y Aitor sin tocarlos.
3. ¿Se mantienen los orígenes extranjeros reales (Kioto, Marsella…)? Mi recomendación es que sí: el país es ficticio, pero el resto del mundo es el real.
