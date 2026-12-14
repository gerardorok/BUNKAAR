# BUNKAAR — Documento de diseño del juego (GDD) · v0.1

> **No estamos construyendo un juego en el que los personajes sirven al refugio.
> Estamos construyendo un juego en el que el refugio existe para proteger a los personajes.**

Videojuego 2D de gestión de refugios, supervivencia, estrategia y RPG narrativo ambientado en un apocalipsis zombi contemporáneo. Vista lateral transversal de un búnker subterráneo, tiempo continuo con pausa y aceleración, y una comunidad de supervivientes en la que cada persona tiene un pasado, un presente y un futuro que el jugador puede cambiar.

Prototipo jugable: [`prototype/index.html`](../prototype/index.html) · Capturas: [`screenshots/`](../screenshots)

---

## Índice

1. [Identidad del juego](#1-identidad-del-juego)
2. [El principio fundamental: cada superviviente tiene una historia](#2-el-principio-fundamental-cada-superviviente-tiene-una-historia)
3. [Sistema narrativo individual](#3-sistema-narrativo-individual)
4. [Los supervivientes no son recursos descartables](#4-los-supervivientes-no-son-recursos-descartables)
5. [Sistema de llegada de supervivientes](#5-sistema-de-llegada-de-supervivientes)
6. [Construcción y gestión del refugio](#6-construcción-y-gestión-del-refugio)
7. [Simulación de la comunidad](#7-simulación-de-la-comunidad)
8. [Misiones y expediciones](#8-misiones-y-expediciones)
9. [Enemigos, jefes y facciones](#9-enemigos-jefes-y-facciones)
10. [Dirección artística](#10-dirección-artística)
11. [Interfaz](#11-interfaz)
12. [El primer prototipo](#12-el-primer-prototipo)
13. [Hoja de ruta](#13-hoja-de-ruta)

---

## 1. Identidad del juego

| | |
|---|---|
| **Título de trabajo** | BUNKAAR |
| **Géneros** | Gestión de refugios · supervivencia postapocalíptica · estrategia · RPG narrativo · terror psicológico · expediciones |
| **Formato** | 2D completo. Escenarios y personajes dibujados a mano, animación por huesos 2D y sprites |
| **Perspectiva** | Lateral, corte transversal del refugio: todos los niveles y salas visibles a la vez, con zoom y desplazamiento |
| **Tiempo** | Continuo. Pausa, ×1, ×2, ×3,5. Toda decisión importante puede tomarse en pausa |
| **Papel del jugador** | **El director del refugio.** No es un personaje físico: es la voz que decide. Los habitantes hablan *de* él y *a* él, confían o desconfían de él |
| **Tono** | Oscuro, inquietante, dramático, psicológico y adulto. Sin humor de parodia. La esperanza existe, pero se paga |
| **Plataformas objetivo** | PC (ratón y teclado) primero; consola y tableta después |

### 1.1 El mundo

Mundo real contemporáneo. El virus **Hécate** apareció como una gripe estacional agresiva en el puerto de Huertas de Levantina y **evolucionó durante meses** antes del colapso:

| Fase | Momento | Qué pasó |
|---|---|---|
| **Gripe Hécate** | Colapso · mes 0 | Fiebre alta, convulsiones. Los hospitales se saturan. Ensayos urgentes de antivirales (VR-9 en el Hospital Clínico San Lázaro, San Lorenzo del Talamí) |
| **Variante neurológica** | Mes 2 | Pérdida de lenguaje y agresividad. Reunión de emergencia de la OMS en Ginebra. Cuarentenas urbanas |
| **Los que se levantan** | Mes 4 | Los fallecidos por Hécate se reaniman. Pánico, éxodos, ejércitos desbordados |
| **Colapso** | Mes 6–9 | Caen la red eléctrica, las comunicaciones y los gobiernos. Silencio de radio |
| **Los años mudos** | Años 1–3 | Grupos dispersos, comunidades violentas, primeras facciones |
| **El refugio** | Año 3–4 | Tomasz Wójcik encuentra un búnker industrial abandonado en el Bajo Altomira. Empieza el juego |

El contador de la partida es el **día del refugio** (la captura del prototipo es el día 412, año 4 del colapso).

### 1.2 Pilares de diseño

1. **Las personas primero.** Toda mecánica debe poder contarse como la historia de alguien.
2. **La información nunca es completa.** El jugador decide con datos parciales sobre personas que mienten, olvidan o callan.
3. **Las consecuencias son permanentes.** No hay recarga narrativa: muertes, traiciones y promesas se quedan.
4. **Sistemas conectados.** Electricidad → ventilación → estrés → conflictos → misiones. Nada funciona aislado.
5. **El exterior está muerto; el interior es frágil.** Contraste visual y emocional constante.

### 1.3 Qué toma y qué deja de la gestión de refugios clásica

Tomamos la **lectura de un vistazo**: corte transversal, salas como bloques, habitantes visibles trabajando. Dejamos el resto: no hay tono caricaturesco, los habitantes no son intercambiables, no se producen recursos tocando salas, no hay temporizadores de recompensa. La identidad propia está en el **realismo industrial europeo**, la **narrativa por capítulos de cada persona** y las **expediciones estratégicas** sobre un mapa real.

---

## 2. El principio fundamental: cada superviviente tiene una historia

### 2.1 Niveles de importancia narrativa

Ningún habitante es un número; no todos tienen el mismo peso.

| Nivel | Cantidad por partida | Contenido | Ejemplo del prototipo |
|---|---|---|---|
| **Figuras fundamentales** | 3–5 | Arco escrito a mano de 8–12 capítulos, enlazado con la trama principal del virus | Irene Valcárcel, Nadia Lindqvist |
| **Protagonistas** | 8–12 | Arco escrito de 5–8 capítulos, misiones personales, ramas y finales múltiples | Mateo Ferrer, Tomasz Wójcik |
| **Recurrentes** | 15–25 | Arco de 3–5 capítulos combinando módulos escritos y procedimentales | Ramiro, Diego, Hana, Amara |
| **Secundarios** | Ilimitado | Historia generada con módulos narrativos (pasado, pérdida, secreto, deseo) + 2–3 capítulos | Kofi, Inés, Jonas |

Un secundario puede **ascender**: si el jugador le dedica atención o vive algo extraordinario (sobrevivir solo a una expedición, salvar a un niño, perder a su pareja), el sistema le asigna nuevos módulos y capítulos.

### 2.2 Ficha del superviviente (modelo de datos)

| Bloque | Campos |
|---|---|
| **Identidad** | Nombre y apellidos · edad · género · nacionalidad · ciudad y país de procedencia · profesión anterior · apariencia · vestimenta característica · voz, expresiones y forma de hablar |
| **Antes del colapso** | Familia · infancia · educación · profesión · relaciones sentimentales · amistades · acontecimientos clave · sueños y aspiraciones |
| **Durante el colapso** | Cómo sobrevivió a los primeros brotes · qué perdió · a quién abandonó · decisiones difíciles · comunidades que conoció · traumas · cómo supo del refugio |
| **Psicología** | Rasgos · fortalezas · debilidades · miedos · fobias · valores · creencias · aspiraciones · **secretos** · conflictos internos · reacción ante situaciones extremas |
| **Capacidades** (0–10) | Combate · inteligencia · liderazgo · medicina · ingeniería · negociación · exploración · investigación (+ profesión y conocimientos especiales) |
| **Relaciones** | Amistad · rivalidad · romance · parentesco · enemistad · dependencia emocional · conflictos personales (valor −100 a +100 por par, y etiqueta) |
| **Estado** | 12 necesidades (§7), salud física, estado psicológico, trastornos |
| **Narrativa** | Capítulos · recuerdos (objetos) · misiones personales · línea de vida · nivel de confianza con el director |

Cada campo tiene un **estado de conocimiento**: *oculto*, *rumor*, *declarado* (lo que la persona dice), *confirmado*. El archivo muestra «Enfermera (según ella)» hasta que se confirma o se desmiente.

### 2.3 Ficha completa de ejemplo: Irene Valcárcel Mora

**Identidad.** 41 años, mujer, valdoriana, de San Lorenzo del Talamí. Dice ser enfermera de urgencias. Delgada, ojeras profundas, cicatriz de quemadura en el antebrazo izquierdo que siempre tapa. Pijama sanitario verde azulado bajo un suéter de lana de hombre, dos tallas más grande. Habla bajo y rápido, con vocabulario clínico; cuando miente, se vuelve más precisa.

**Antes del colapso.** Hija única de un ferroviario y una costurera del barrio de Delicias. Becada en Enfermería; especialización en cuidados intensivos. Casada a los 27, separada a los 36. Una hija, **Alba**. Soñaba con trabajar en cooperación internacional «cuando Alba fuera mayor». En el último año aceptó un puesto mejor pagado en la **planta 4 del Hospital Clínico San Lázaro**, dedicada a «ensayos clínicos».

**Durante el colapso.** Estaba de turno de noche cuando ingresó el paciente 0417 del ensayo VR-9. En el día 31 dejó a Alba con su exmarido en Peñalba «para tres días» y volvió al hospital. No volvió a verla. Pasó casi tres años con **La Cosecha**, una comunidad violenta que la protegía a cambio de que eligiera qué heridos merecían medicinas. Se marchó una noche quemando el almacén de la comunidad (la quemadura). Escuchó en la banda 7 un mensaje de Amara anunciando el refugio.

**Psicología.** Competente, reservada, protectora, culpable. *Fortaleza:* sangre fría ante heridas graves. *Debilidades:* insomnio, desconfianza, no delega. *Miedo:* que alguien de su pasado la encuentre. *Fobia:* los sótanos de hospital. *Valores:* salvar al que se pueda, aunque cueste el resto. *Secreto:* trabajó en el ensayo VR-9. *Conflicto interno:* ha salvado a muchos; también eligió a quién no salvar. *Bajo presión:* se vuelve fría y táctica y puede decidir cosas terribles sin consultar.

**Capacidades.** Combate 3 · Inteligencia 8 · Liderazgo 5 · Medicina 9 · Ingeniería 2 · Negociación 6 · Exploración 4 · Investigación 7.

**Relaciones.** Tomasz (amistad, ajedrez a las 4 de la mañana) · Mateo (afecto, le recuerda a Alba) · Nadia (tensión: cree reconocerla del hospital) · Ramiro (desconfianza: le registró la mochila al llegar).

**Arco narrativo** (6 capítulos, ramificado):

| Capítulo | Se desbloquea con | Contenido | Decisión y consecuencia |
|---|---|---|---|
| I · La enfermera de la gasolinera | Llegada | Llega sola, miente sobre su origen, sutura a Óscar sin pulso tembloroso | — |
| II · Alba | Conversación nocturna con Tomasz (ambos con insomnio) | Habla de su hija | Prometerle buscar a Alba abre la misión «La señal de Peñalba» |
| III · La quemadura | Mateo la dibuja sin manga | Rompe el dibujo, pide perdón, insinúa un incendio | Proteger a Mateo de su reacción o pedirle explicaciones (confianza ±) |
| IV · La Cosecha | Confianza > 60, o encontrar su brazalete rojo en la expedición al río Talamí | Confiesa su pasado | **Encubrirla** (Ramiro no debe saberlo) / **llevarla a juicio en asamblea** / **expulsarla** |
| V · Planta 4, San Lázaro | Misión principal | Guía al equipo a la planta 4; dentro está «La Madre», la paciente 0417 | Destruir o entregar a Nadia los registros VR-9 |
| VI · ¿? | Final del capítulo V | Tres finales: redención (se queda como médica del refugio), huida (se marcha a Peñalba; puede volver años después), sacrificio | Afecta a Mateo, a Nadia y a la trama principal |

---

## 3. Sistema narrativo individual

### 3.1 Descubrimiento progresivo

La historia **nunca** se revela entera al llegar. Canales de descubrimiento:

| Canal | Cómo funciona |
|---|---|
| **Conversaciones espontáneas** | Burbujas de diálogo entre habitantes en la misma sala. Algunas líneas contienen pistas (se marcan en el registro) |
| **Diálogos privados** | El director convoca a alguien a la Sala de reuniones. Coste: una hora de trabajo y un tema por día |
| **Interacciones con otros** | Lo que A cuenta de B. Puede ser verdad, rumor o calumnia |
| **Objetos personales** | Fotografías, cartas, pulseras, cuadernos. Se encuentran en taquillas, expediciones o tras una muerte |
| **Documentos** | Archivos recuperados (VR-9, actas, diarios) que la Biblioteca y el Centro de investigación descifran |
| **Confesiones** | Disparadas por estrés extremo, alcohol, fiebre o confianza alta |
| **Acontecimientos** | Un recién llegado reconoce a alguien; una voz en la radio; una pesadilla compartida |
| **Misiones personales** | Expediciones con una sola persona como eje |
| **Recuerdos desbloqueables** | Escenas ilustradas en blanco y negro que el jugador ve cuando un capítulo se completa |
| **Decisiones del director** | Cada capítulo tiene salidas que cambian a la persona y a quienes la rodean |

### 3.2 Estructura de un capítulo (datos)

```json
{
  "id": "irene_04_cosecha",
  "persona": "irene",
  "titulo": "IV · La Cosecha",
  "requisitos": {
    "cualquiera": [
      { "confianza_director": ">60" },
      { "objeto_en_inventario": "brazalete_rojo" }
    ],
    "todos": [ { "capitulo_completado": "irene_03_quemadura" }, { "vivo": "irene" } ]
  },
  "disparador": { "tipo": "dialogo_privado", "lugar": "reuniones", "hora": "22:00-04:00" },
  "escenas": ["irene_04_a", "irene_04_b"],
  "decisiones": [
    { "id": "encubrir",  "efectos": { "confianza.irene": 25, "secreto_compartido": "irene_cosecha", "riesgo.descubierto_por": ["ramiro", "nadia"] } },
    { "id": "asamblea",  "efectos": { "evento": "juicio_irene", "moral_comunidad": -5 } },
    { "id": "expulsar",  "efectos": { "abandona": "irene", "afecto.mateo": -40, "medicina_refugio": "sin_responsable" } }
  ],
  "recuerdo": "irene_mem_almacen_ardiendo"
}
```

Los capítulos **pueden caducar**: si la persona muere o se marcha, el capítulo pasa al estado *inconcluso* y puede heredarlo otra persona (Mateo puede terminar la historia de Sergio).

### 3.3 Confianza con el director

Cada habitante tiene una **confianza** (0–100) hacia el director, separada de su relación con los demás. Sube cumpliendo promesas, escuchando y protegiendo; baja con mentiras descubiertas, órdenes injustas, expulsiones de seres queridos y muertes evitables. Con poca confianza, la persona oculta información, desobedece en expediciones o conspira en asamblea.

### 3.4 Trama principal

La trama del virus no es una línea de misiones aparte: **se cuenta a través de las historias personales**. Irene (VR-9), Nadia (Ginebra y K-7), el espécimen K-7 (que reconoce a Nadia) y la Sección C sellada (¿quién construyó el búnker y qué guardaba?) son las cuatro piezas del misterio central. Si una figura fundamental muere, existe siempre un **camino alternativo** (otra persona, otro documento) para que la partida no quede bloqueada, pero la versión de la verdad que el jugador obtiene cambia.

---

## 4. Los supervivientes no son recursos descartables

### 4.1 Cuando alguien muere

| Efecto | Detalle |
|---|---|
| **La habitación recuerda** | Su litera y su taquilla conservan sus objetos. No se reasignan solas; el jugador decide cuándo |
| **Reacciones** | Cada persona con relación ≥ 30 entra en **duelo** (moral −, sueño −) con duración según el vínculo y su personalidad |
| **Familia** | Hijos huérfanos necesitan tutor; parejas pueden caer en depresión o en sed de venganza |
| **Funeral** | Evento programable en la Sala de reuniones. Quién asiste, quién habla y qué se dice afecta a la cohesión. No celebrarlo también tiene consecuencias |
| **El Muro de los Ausentes** | Pared de la Sala de reuniones con la foto de cada fallecido. Consultarla abre su archivo completo |
| **Conflictos** | Culpar a alguien (al director, a quien estaba a su lado, al que decidió la misión) |
| **Misiones inconclusas** | Sus capítulos y misiones personales quedan pendientes y pueden heredarse |
| **Generaciones** | Los niños nacidos en el refugio heredan apellidos, objetos y deudas. Una muerte en el año 4 puede explicar el carácter de alguien en el año 12 |

En el prototipo: Sergio Leal murió el día 410 en el pozo del ascensor. Su taquilla tiene una vela encendida, Mateo lo ha dibujado, Chema hace ahora todos los viajes del ascensor y su funeral está programado. Su carta está sin entregar.

### 4.2 Cómo se construye el apego

- **Caras y voces únicas**, nunca recicladas entre personajes importantes.
- **Rutinas reconocibles:** Hana habla a las plantas en japonés; Yusuf canta mientras cocina.
- **Pequeñas recompensas narrativas** frecuentes (una línea nueva, un dibujo, un objeto) en lugar de grandes revelaciones espaciadas.
- **Las relaciones se ven:** marcadores sobre las cabezas (historia nueva, conflicto, romance, herida, misterio).
- **Riesgo visible:** antes de enviar a alguien fuera, el juego recuerda quién depende de esa persona.

---

## 5. Sistema de llegada de supervivientes

Cada llegada es un **acontecimiento narrativo** con información incompleta. Desde v0.6 no tiene cuenta atrás: esperan en la puerta hasta que decides.

### 5.1 Composición de una llegada

| Variable | Valores |
|---|---|
| **Grupo** | Solo · pareja · con hijos · familia · desconocidos · grupo armado |
| **Estado** | Sano · herido · enfermo · infectado oculto · desnutrido · perseguido |
| **Lo que traen** | Información · objetos · radios · vehículos · enemigos detrás |
| **Intenciones** | Sinceras · ocultas · espías de una facción · huida de un crimen |
| **Urgencia** | Infectados acercándose · tormenta · facción persiguiéndolos · ninguna |

### 5.2 Decisiones

| Opción | Coste | Resultado |
|---|---|---|
| **Aceptar** | Recursos, riesgo desconocido | Nuevos habitantes con historias por descubrir |
| **Investigar** | Tiempo (la urgencia avanza); requiere a alguien con negociación o liderazgo | Revela 1–3 datos ocultos |
| **Condicionar** | Cuarentena en la esclusa, aceptar solo a parte del grupo, exigir armas, exigir trabajo | Compromiso con consecuencias propias |
| **Rechazar** | Moral y confianza de quienes simpatizan | Puede volver a aparecer: muerto, en otra facción o vengativo |

### 5.3 Ejemplo del prototipo: la puerta norte

Cuatro personas bajo la lluvia ácida: **Marta Ibáñez** (38, dice ser maestra, habla por todos), su hija **Noa** (9), **Bilal** (≈45, «su hermano», herido de bala, no se parecen) y un **chico sin nombre** (≈17) con una mochila militar de la Brigada de Saneamiento. Infectados a dos minutos de la puerta. Amara reconoce la voz de Marta de la banda 7. Investigar revela que Bilal los salvó en Puente Caspio y que el chico robó la mochila. Separar al grupo obliga a Lars a cerrar la puerta delante de Bilal; Marta no lo olvidará.

---

## 6. Construcción y gestión del refugio

### 6.1 Estructura

Búnker industrial de los años 70 ampliable **en horizontal y en vertical**. Cada nivel mide 3 módulos a cada lado de un **pozo central** con ascensor de carga y escalera de servicio. Las salas ocupan 1 o 2 módulos. Excavar nuevos niveles requiere tiempo, materiales y puede **descubrir cosas** (agua subterránea, galerías antiguas, la Sección C).

### 6.2 Instalaciones

| Instalación | Función | Personal | Depende de | Si falla |
|---|---|---|---|---|
| **Centro de mando** | Cámaras, puertas, alertas, asambleas de emergencia | 1–2 | Electricidad, comunicaciones | Llegadas y ataques sin aviso previo |
| **Esclusa y descontaminación** | Entrada única, escáner térmico, cuarentena | 1–2 | Electricidad, agua | Infecciones dentro del refugio |
| **Dormitorios** | Sueño, privacidad, pareja y familia | — | Ventilación | Insomnio, conflictos por espacio |
| **Cocina** | Transforma cosecha y conservas en raciones; calidad afecta a la moral | 1–2 | Electricidad, agua, almacén | Raciones frías: moral −, salud − |
| **Comedor** | Espacio social; donde nacen amistades, romances y rumores | — | Cocina | Menos relaciones, más aislamiento |
| **Enfermería** | Heridas, enfermedades, partos, cirugía | 1–2 | Electricidad, medicamentos | Los heridos empeoran; muertes evitables |
| **Laboratorio científico** | Estudio del virus y sus variantes, contención de especímenes | 1 | Electricidad (alta) | Riesgo de fuga del espécimen |
| **Centro de investigación** | Árbol tecnológico (médico, ingeniería, táctico, social) | 1–2 | Electricidad, Biblioteca | Sin progreso |
| **Planta eléctrica** | Generadores y baterías | 2 | Combustible, taller | Apagones en cascada |
| **Purificación de agua** | Ósmosis desde el acuífero | 1 | Electricidad, filtros | Sed, enfermedades |
| **Ventilación y filtros** | Aire respirable | 1 | Electricidad | CO₂ ↑ → pesadillas, irritabilidad, desmayos |
| **Almacenes** | Capacidad de recursos; cámara fría | — | Electricidad (frío) | Pérdidas por caducidad y robos |
| **Taller mecánico** | Piezas, reparaciones, vehículos de expedición | 1–2 | Electricidad, materiales | Averías sin reparar |
| **Armería** | Armas, munición, llaves; control del poder | 1 | — | Robos de armas, motines |
| **Comunicaciones** | Escucha de frecuencias, contacto con facciones, llegadas | 1 | Electricidad, antena de superficie | Ceguera informativa |
| **Biblioteca y documentación** | Archivo de objetos, documentos, educación de niños | 1 | — | Pistas sin descifrar |
| **Gimnasio** | Entrenamiento de combate y descarga de estrés | 1 | — | Habitantes más débiles y tensos |
| **Sala de reuniones** | Asambleas, juicios, funerales, diálogos privados, Muro de los Ausentes | — | Electricidad (baja) | Sin canal para resolver conflictos |
| **Invernadero** | Comida fresca; reduce apatía | 1–2 | Electricidad (alta), agua | Dependencia total de conservas |

### 6.3 Interdependencias

```
Combustible ─► PLANTA ELÉCTRICA ─┬─► Ventilación ─► calidad del aire ─► sueño, estrés
                                 ├─► Purificación ─► agua ─► Cocina, Invernadero, Enfermería
                                 ├─► Laboratorio ─► contención de K-7 (¡si se corta, se abre!)
                                 ├─► Comunicaciones ─► llegadas, facciones
                                 └─► Luz de salas ─► miedo nocturno, accidentes
Taller ─► piezas ─► Planta eléctrica, vehículos
Invernadero + Cocina ─► calidad de raciones ─► moral
Enfermería + medicamentos ─► supervivencia de heridos
Biblioteca + Investigación ─► descifrar documentos ─► capítulos de historia
```

En el prototipo la planta trabaja al 92 % y la **Sala de reuniones parpadea**: el sistema eléctrico ya está tocando a la comunidad.

---

## 7. Simulación de la comunidad

### 7.1 Necesidades (0–100)

| Necesidad | Baja con | Se cubre en | Por debajo de 25 |
|---|---|---|---|
| Hambre | Tiempo, trabajo físico | Comedor | Salud −, irritabilidad |
| Sed | Tiempo, calor | Comedor, Cocina | Salud −− |
| Sueño | Horas despierto, pesadillas | Dormitorios | Errores en el trabajo, accidentes |
| Higiene | Trabajo sucio, días | Esclusa (duchas) | Enfermedades, rechazo social |
| Salud | Heridas, enfermedad, hambre, sed | Enfermería | Muerte |
| Estado psicológico | Trauma, duelo, encierro | Conversación, ocio, terapia | Trastornos (§7.2) |
| Estrés | Peligro, conflicto, trabajo excesivo | Gimnasio, ocio, sueño | Estallidos, accidentes |
| Moral | Muertes, hambre, injusticia | Buena comida, victorias, celebraciones | Abandono del trabajo |
| Relaciones | Aislamiento | Comedor, trabajo en equipo | Apatía, depresión |
| Privacidad | Dormitorios saturados | Cortinas, salas privadas | Irritabilidad, conflictos de pareja |
| Seguridad | Ataques, rumores, armas fuera de control | Guardias, puertas, liderazgo | Paranoia, acaparamiento |
| Pertenencia | Exclusión, órdenes injustas | Asambleas, rituales, ser escuchado | Deserción, traición |

**Ejemplo de actualización por hora de juego:**

```
estrés += 2·peligro + 1,5·conflictos_cercanos + 0,8·(CO₂ − 1000 ppm)/100 − 3·ocio − 1·(sueño > 60)
moral  += 0,5·calidad_ración − 4·duelo + 2·confianza_director/100 − 1·injusticias_recientes
```

### 7.2 Trastornos y rasgos dinámicos

Insomnio · ataques de pánico · apatía · paranoia · duelo complicado · dependencia (alcohol, analgésicos) · culpa del superviviente · claustrofobia (oculta en Tomasz). Se tratan con tiempo, enfermería, conversaciones y personas concretas (Hana calma a los demás). Pueden convertirse en **rasgos permanentes** que cambian la ficha.

### 7.3 Rutinas autónomas

Cada habitante tiene un horario (trabajo, comidas, ocio, sueño) y **preferencias**: dónde come, con quién se sienta, qué hace en su tiempo libre. El director asigna puestos; la vida ocurre sola. Las preferencias rotas (separar a una pareja de turno) tienen coste.

### 7.4 Relaciones autónomas

Cada par de habitantes tiene **afinidad**, **confianza**, **atracción** y **tensión**. Coincidir en sala genera interacciones según personalidad. Umbrales disparan eventos: amistad, romance, discusión, pelea, traición, reconciliación, pareja estable, embarazo (Elena, 7 meses), nacimiento. Los conflictos pueden **escalar a la comunidad** (Diego y Ramiro dividen al refugio en dos bandos sobre quién controla la armería).

---

## 8. Misiones y expediciones

### 8.1 Mapa mundial

Mapa de Europa occidental dividido en **países → regiones → localizaciones**. Niebla de guerra que se abre explorando y escuchando la radio. Cada región tiene:

- **Localizaciones explorables** (hospitales, polígonos, cuarteles, presas, catedrales, puertos).
- **Comunidades** con las que comerciar, negociar o luchar.
- **Recursos** dominantes y escasos.
- **Amenazas** (densidad de infectados, variantes locales, jefe).
- **Acontecimientos** propios (tormentas, hordas migratorias, emisiones de radio).

Ejemplo: **Altomira** (región inicial: Refugio, Puente Caspio, Las Tejas, San Lorenzo del Talamí, Peñalba, Valdecruz) · **Litoral de Levantina (norte)** (Brigada de Saneamiento en Puerto Levante) · **Litoral de Levantina (sur)** (origen del brote) · **Puerto Albar** (zona muerta).

### 8.2 Preparación

| Elección | Efecto |
|---|---|
| **Participantes** (1–4) | Capacidades, relaciones entre ellos, conocimiento del lugar, puestos que quedan vacíos |
| **Equipamiento** | Armas de fuego, cuerpo a cuerpo, radio portátil, herramientas |
| **Consumibles** | Medicamentos, raciones, munición (se restan del refugio) |
| **Objetivo** | Principal y secundarios; prioridad si hay que elegir |
| **Aproximación** | Sigilo, asalto, negociación, distracción |

El panel calcula una **probabilidad estimada de regreso** y enumera los riesgos humanos («Ramiro y Diego no se cubrirán las espaldas»), no solo los numéricos.

### 8.3 Desarrollo

1. **Viaje** por el mapa con eventos aleatorios dependientes de la región.
2. **Aproximación**: reconocimiento, elección de entrada.
3. **Exploración** en vista lateral 2D de la localización por salas (misma gramática visual que el refugio).
4. **Encuentros**: diálogos, decisiones morales, combates.
5. **Combate táctico en tiempo pausable**: posiciones, sigilo, ruido, munición, órdenes por personaje. Las heridas persisten.
6. **Regreso**: los supervivientes vuelven heridos, enfermos, traumatizados, cambiados... o no vuelven.

### 8.4 Tipos de misión

**Principales** (trama del virus) · **secundarias** (recursos, contactos) · **personales** (una persona como eje: «La señal de Peñalba») · **de exploración** (abrir el mapa) · **acontecimientos especiales** (hordas, llegadas, tormentas, emisiones).

---

## 9. Enemigos, jefes y facciones

### 9.1 Infectados

| Tipo | Comportamiento | Contramedida |
|---|---|---|
| **Errantes** (clásicos) | Lentos, en grupo, atraídos por el ruido | Sigilo, cuerpo a cuerpo |
| **Corredores** | Infectados recientes, rápidos, se agotan | Puertas, trampas, cobertura |
| **Ahogados** | Saturados de agua, en sótanos y ríos; no se oyen hasta que están cerca | Luz, evitar zonas inundadas |
| **Bilis** (variante) | Hinchados; al reventar sueltan una nube que infecta | A distancia; máscaras de filtro |
| **Susurrantes** (variante) | Imitan voces humanas para atraer | Disciplina del grupo; personajes con alta voluntad |
| **Mudas** (excepcional) | Se desprenden de la piel y dejan una cáscara; no sienten dolor | Fuego |
| **Colmena** (excepcional) | Masa de infectados fusionados que bloquea edificios | Explosivos, investigación |

### 9.2 Jefes

| Jefe | Lugar | Identidad | Mecánica |
|---|---|---|---|
| **La Madre** | Hospital Clínico San Lázaro, San Lorenzo del Talamí | Paciente 0417 del ensayo VR-9. Dos metros y medio, camillas soldadas a la espalda | Llama a los infectados con un llanto; protege «a sus pacientes». La luz ultravioleta la ralentiza (investigación en el laboratorio). Irene la conoce |
| **El Organista** | Catedral de Valdecruz | Un sacerdote que se encerró con sus feligreses | Toca el órgano; el sonido dirige hordas. Silenciar los tubos uno a uno |
| **El Titán de Sagunto** | Altos hornos abandonados | Obrero metalúrgico fusionado con su traje térmico | Inmune al fuego; vulnerable al frío del agua |
| **La Novia** | Presa de Ribarroja | Una mujer que espera en la presa con su vestido | Susurrante suprema: imita la voz de los seres queridos de cada participante (usa los datos de su ficha) |

Derrotarlos exige **preparación** (investigación, equipo específico), **información** (capítulos de personajes, documentos) y **estrategia** (aproximación, roles).

### 9.3 Amenazas humanas

| Facción | Qué quiere | Relación posible |
|---|---|---|
| **La Cosecha** | Comunidad violenta del valle del Talamí que «cosecha» recursos y personas | Comercio forzado, guerra; Irene fue parte de ella |
| **Brigada de Saneamiento** | Restos militares en Puerto Levante que «limpian» zonas, infectados y no infectados | Alianza peligrosa, información sobre Hécate |
| **Los Hijos del Silencio** | Culto que cree que los infectados son almas en tránsito | Pueden liberar especímenes; ofrecen refugio a los desesperados |
| **Cooperativa del Talamí** | Agricultores y comerciantes en barcazas | Comercio de semillas, combustible y noticias |

---

## 10. Dirección artística

**Idea visual:** el exterior está muerto; dentro del refugio queda una luz frágil.

| Aspecto | Dirección |
|---|---|
| **Paleta del exterior** | Gris verdoso, ocre sucio, ceniza; único foco cálido: incendios en el horizonte. `#171a19` `#2f2f28` `#4d4332` `#25261f` |
| **Paleta del interior** | Hormigón y óxido `#3a352e` `#26241f` `#7a4a2a`; luz de lámpara cálida `#ffcf8a`. Cada sala tiene su color de luz: UV violeta en la esclusa, verde clínico en el laboratorio, magenta de cultivo en el invernadero, azul en el agua, rojo de emergencia en la Sección C |
| **Interfaz** | Negro carbón y hueso `#ddd6c6`; acento verde azulado oxidado `#6fb3a6` para acciones; ámbar `#e2a654` para avisos; rojo `#d0503f` para peligro; papel `#d8cfb9` para documentos e historia |
| **Iluminación** | Conos de luz desde el techo, viñeta oscura en cada sala, parpadeo ligado a la red eléctrica, brillo de pantallas y fuegos. La luz es un sistema, no decoración |
| **Arquitectura** | Industrial europea: paneles de hormigón, tuberías y cables que recorren los forjados, rejillas, pintura de seguridad amarilla y negra, óxido que chorrea |
| **Desgaste** | Manchas, óxido, cinta americana, remiendos, objetos personales que «ensucian» la funcionalidad |
| **Personajes** | Siluetas legibles a distancia: peinado, prenda y accesorio característicos. Retratos pintados con luz lateral, grano y ojeras |
| **Animación** | Ciclos individuales (cómo camina cada uno), gestos al hablar, trabajo con las manos, respiración en reposo; infectados con cojeras y tirones |
| **Efectos ambientales** | Lluvia ácida, niebla, polvo en suspensión, vapor de cocina, chispas, burbujas, lámparas que parpadean |
| **Tipografía** | Barlow Condensed (rótulos, cifras), Barlow (texto), Special Elite (documentos y capítulos mecanografiados) |

**v0.4:** el prototipo adopta un estilo de cómic realista dibujado por código (tinta, sombreado en dos tonos, tramas y grano), interiores con materiales propios por sala y escaleras de mano verticales entre niveles. Detalles y límites en [`ARTE.md`](ARTE.md).

**v0.5:** la interfaz se reorganiza sin quitar nada: en Android, barra lateral, HUD compacto, desplegables y secciones plegables; en PC, panel lateral con la lista de supervivientes y la misión en curso, y atajos de teclado. Los personajes se redibujan: retratos en tres cuartos y figuras articuladas animadas con la cara del retrato. Ver [`ARTE.md`](ARTE.md).

**v0.6:** los habitantes viven solos: rutinas, personalidad, conversaciones, emociones visibles y llegadas sin plazo. Ver [`VIDA.md`](VIDA.md).

---

## 11. Interfaz

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ BUNKAAR · Día · Hora · Clima │ Población Alimentos Agua Electricidad Materiales Medic. Munición │ Estado │ ❚❚ ▶ ▶▶ ▶▶▶ │
├──────────────────────────────────────────────────────────────────┬─────────────────────┤
│ [Notificación de llegada]          superficie · torre · puerta   │ ARCHIVO (rápido)    │
│ ┌───────┬───────┬───────┐ ║ ┌───────┬───────┬───────┐            │ retrato · estado    │
│ │ sala  │ sala  │ sala  │ ║ │ sala  │ sala  │ sala  │  Nivel 1   │ «Abrir archivo»     │
│ ├───────┼───────┼───────┤ ║ ├───────┼───────┴───────┤            ├─────────────────────┤
│ │  ...  │  ...  │  ...  │ ║ │  ...  │  sala doble   │  Nivel 2…5 │ ACONTECIMIENTOS     │
│ └───────┴───────┴───────┘ ║ └───────┴───────────────┘            ├─────────────────────┤
│                     pozo/ascensor                                │ MISIÓN DISPONIBLE   │
├──────────────────────────────────────────────────────────────────┴─────────────────────┤
│ Refugio │ Supervivientes │ Construcción │ Misiones │ Mapa │ Investigación │ Inventario │ Relaciones │ Acontecimientos │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Barra superior:** población, alimentos, agua, electricidad, materiales, medicamentos, munición (valor y tendencia), estado general y control del tiempo.
- **Paneles:** Refugio, Supervivientes, Construcción, Misiones, Mapa mundial, Investigación, Inventario, Relaciones, Acontecimientos.
- **Notificaciones con prioridad:** *crítica* (llegada, ataque, muerte: tarjeta persistente) · *narrativa* (nuevo capítulo, confesión: marcador sobre la persona y entrada en el registro) · *sistema* (energía, recursos: solo registro y color en la barra). Nunca más de una tarjeta crítica en pantalla; el resto se apila en el registro.
- **Marcadores sobre las cabezas:** ✎ historia nueva · ! conflicto · ♥ romance · + herida · ? misterio · ◆ recuerdo.
- **Archivo de supervivientes:** lista con filtros, ficha (identidad, psicología, capacidades, 11 necesidades), y pestañas de **Historia** (capítulos mecanografiados, bloqueados con su pista), **Recuerdos**, **Relaciones**, **Misiones personales** y **Acontecimientos de su vida**. Los datos no descubiertos aparecen como «Por descubrir» y el secreto como texto tachado.

---

## 12. El prototipo jugable (v0.3)

`prototype/index.html` es un juego jugable (HTML5 Canvas + DOM, sin dependencias ni compilación) para el navegador de un móvil Android en horizontal y para escritorio. La v0.2 añadió la construcción progresiva y los controles táctiles. **La v0.3 sustituye la progresión por niveles y experiencia por una campaña narrativa por bloques.** Guía técnica completa: [`CAMPANA.md`](CAMPANA.md). Bloque 0 pendiente de aprobación: [`BLOQUE-0-BORRADOR.md`](BLOQUE-0-BORRADOR.md).

### Arquitectura

| Archivo | Responsabilidad |
|---|---|
| `js/data.js` | Supervivientes: datos narrativos, aspecto, capacidades, capítulos y relaciones de partida |
| `js/config.js` | Equilibrio: cuadrícula, catálogo de instalaciones con requisitos, investigación, expediciones, lugares del mapa, amenaza |
| `js/art.js` | Arte procedural: personajes, retratos, iconos y mapas |
| `js/sim.js` | Simulación: cuadrícula, obras, economía, energía, necesidades, rutas, expediciones, muerte, guardado |
| `js/story.js` | Motor narrativo: condiciones, consecuencias, registro de decisiones y crónica, campaña por bloques, acontecimientos, llegadas, confianza, relaciones, descubrimiento, duelo, asaltos, accidentes, peleas, enfermedad, abandono |
| `js/content/*.js` | Contenido: bloques de campaña y acontecimientos. Añadir un bloque es añadir un archivo |
| `js/world.js` | Cámara táctil y render del refugio |
| `js/ui.js`, `js/ui-story.js` | Interfaz: HUD, construcción, salas, seguimiento de misión, campaña, misiones, decisiones, supervivientes, relaciones, mapa, investigación, recursos y refugio |

### Reglas principales

- **Sin niveles ni XP.** Los indicadores del refugio (población, aire, infraestructura, energía, moral, amenaza) se muestran en *Refugio* y no se confunden con el progreso de la historia.
- **Campaña:** bloques → misiones → objetivos → decisión → consecuencias permanentes. Cada decisión queda en un registro que las misiones y los acontecimientos posteriores pueden consultar.
- **Construcción libre condicionada:** cada instalación pide requisitos coherentes (investigación, otras salas, objetos de expediciones, alguien con la capacidad necesaria o hitos de campaña). Nada se bloquea por nivel. Las cuadrillas de obra simultáneas dependen de los talleres y del Centro de mando III.
- **Supervivientes:** el perfil se descubre por secciones con el tiempo y la confianza. Los capítulos personales se abren por confianza o por la campaña. Las relaciones son dinámicas. El registro psicológico guarda su evolución.
- **Muerte permanente** por expediciones, asaltos nocturnos, accidentes, peleas, enfermedad, hambre o sed, o consecuencias de la historia. Provoca duelo, culpa y cambios de relaciones, y deja historias inconclusas.
- **Llegadas:** acontecimientos con decisión (aceptar, investigar, cuarentena, dividir el grupo, rechazar), sin cuenta atrás desde v0.6.
- **Tutorial = prólogo:** las primeras misiones del Bloque 0 enseñan con acciones reales. Se pueden omitir sin romper la historia.
- **Guardado:** automático cada 20 s y al salir, y manual desde el menú. La clave es `bunkaar.save.v3`, así que las partidas de v0.2 no se cargan.

### Pendiente (marcado así también dentro del juego)

Bloque 1 y siguientes (los diseña el director creativo) · revisión de las llegadas y los episodios heredados · nacimientos · combate táctico · facciones jugables.

---

## 13. Hoja de ruta

| Hito | Contenido |
|---|---|
| **Prototipo 0.1** | Pantalla principal, archivo, llegada, preparación de expedición |
| **0.2 · Construcción y móvil** | Construcción progresiva por cuadrícula, excavación, investigación, expediciones, necesidades y energía en tiempo real, guardado, controles táctiles |
| **0.3 · Campaña** | Progresión por bloques narrativos, decisiones persistentes, descubrimiento de personajes, relaciones dinámicas, muerte permanente con consecuencias, prólogo como tutorial, interfaz renovada |
| **0.4 · Rediseño visual** | Retratos y figuras en estilo cómic, salas con materiales e iluminación propios, escaleras verticales, nueva ficha de personaje. Sin cambios de historia, datos ni mecánicas |
| **0.5 · Interfaz y personajes** | Interfaz compacta para Android con desplegables y paneles plegables, distribución propia para PC con panel lateral y atajos de teclado, retratos rehechos y figuras animadas con la misma cara que el retrato. Sin cambios de historia, datos ni mecánicas |
| **0.6 · Vida** | Habitantes autónomos: horarios de sueño y comida, turnos, ayuda, conversaciones según la situación, reuniones, visitas, aficiones de su ficha, personalidad que cambia con lo vivido, emociones visibles; llegadas sin temporizador; textos en español latinoamericano. Ver [`VIDA.md`](VIDA.md) |
| **0.7 · Refugio** | Cuatro niveles de refugio con hitos y obra de consolidación que abren instalaciones; salas con aspecto distinto en sus niveles I, II y III; ambientación en Valdoria. Ver [`REFUGIO.md`](REFUGIO.md) |
| **0.8 · Infección** | Mordidas y fluidos con enfermedad por etapas que se puede superar; decisiones médicas y morales; reanimación de quien muere por la infección; variantes Errante, Corredor, Ahogado, Bilis y Susurrante; zonas con densidad distinta; ruido del refugio. Ver [`INFECCION.md`](INFECCION.md) |
| **0.9 · Mundo** | Cinco regiones con hordas y tormentas; lugares por descubrir con existencias que se agotan; camioneta con combustible y desgaste, barcazas del río; encuentros en ruta; comunidades autónomas con comercio, ayuda, pactos, tributos y asaltos. Ver [`MUNDO.md`](MUNDO.md) |
| **0.10 · Tecnología y dificultad** | Árbol de 49 investigaciones en ocho ramas con especializaciones excluyentes y efectos reales en la simulación; fabricación de munición, componentes y biodiésel; dificultad Accesible, Normal, Dura, Extrema o personalizada en nueve aspectos. Ver [`TECNOLOGIA.md`](TECNOLOGIA.md) |
| **0.11 · Expediciones y mundo vivo** (este) | Equipamiento; draisina y lancha; exploración en directo con control de personajes; aprendizaje por la práctica; decoración de salas; llegadas por varios caminos (borrador); colapso progresivo por regiones y región selvática provisional. Ver [`V011.md`](V011.md) |
| **Siguientes fases** | Decidir la línea temporal (primeros días o 3-4 años después) · nombres de la región selvática · bloques narrativos |
| **Bloques 1…n** | Uno por uno, diseñados y aprobados por el director creativo |
| *Ideas de v0.1, sin aprobar:* **Expediciones** | Mapa de Altomira jugable, exploración lateral de San Lázaro, combate táctico pausable, «La Madre» |
| **Vertical slice** | 15 habitantes con historia, 3 llegadas escritas, 2 facciones, primer funeral, primera asamblea |
| **Producción** | Arte final, animación por huesos, voces (frases cortas en el idioma de origen de cada personaje), música adaptativa |
