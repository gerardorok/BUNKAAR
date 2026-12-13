/* BUNKAAR — datos del prototipo (día 412 del colapso).
   Todo el contenido narrativo es ficticio. */
window.BK = window.BK || {};

/* ---------- Geometría del refugio ---------- */
BK.COLX = [16, 258, 514, 822, 1064, 1320];
BK.COLW = [236, 250, 236, 236, 250, 236];
BK.LVL_Y = [196, 348, 500, 652, 804];
BK.LVL_H = 140;
BK.SHAFT = { x: 756, w: 60 };

/* type: clave visual · power: consumo · staff: puestos */
BK.ROOMS = [
  // Nivel 1 — Acceso y mando
  { id: 'esclusa', type: 'airlock', name: 'Esclusa y descontaminación', lvl: 0, col: 0, power: 4, staff: 2, desc: 'Única entrada. Escáner térmico, ducha química y celda de observación de 48 h.' },
  { id: 'mando', type: 'command', name: 'Centro de mando', lvl: 0, col: 1, power: 6, staff: 2, desc: 'Cámaras exteriores, control de puertas y decisiones del director.' },
  { id: 'comms', type: 'radio', name: 'Comunicaciones', lvl: 0, col: 2, power: 5, staff: 1, desc: 'Escucha de frecuencias. Requiere la antena de superficie intacta.' },
  { id: 'armeria', type: 'armory', name: 'Armería', lvl: 0, col: 3, power: 2, staff: 1, desc: 'Armas, munición y llaves. Quien tiene la llave tiene poder.' },
  { id: 'taller', type: 'workshop', name: 'Taller mecánico', lvl: 0, col: 4, power: 7, staff: 2, desc: 'Reparación de vehículos y fabricación de piezas para la planta.' },
  { id: 'almacen', type: 'storage', name: 'Almacén norte', lvl: 0, col: 5, power: 1, staff: 0, desc: 'Materiales, herramientas y reservas de emergencia.' },
  // Nivel 2 — Vida común
  { id: 'dorm1', type: 'dorm', name: 'Dormitorio A', lvl: 1, col: 0, power: 2, staff: 0, desc: '8 literas. Aquí sigue el casillero de Sergio Leal.' },
  { id: 'dorm2', type: 'dorm', name: 'Dormitorio B · familias', lvl: 1, col: 1, power: 2, staff: 0, desc: 'Cortinas para la privacidad. Huele a café de achicoria.' },
  { id: 'reuniones', type: 'meeting', name: 'Sala de reuniones', lvl: 1, col: 2, power: 2, staff: 0, desc: 'Asambleas, juicios y el Muro de los Ausentes. Suministro intermitente.' },
  { id: 'cocina', type: 'kitchen', name: 'Cocina', lvl: 1, col: 3, power: 6, staff: 2, desc: 'Convierte cosechas y latas en raciones. Un buen guiso sube la moral.' },
  { id: 'comedor', type: 'mess', name: 'Comedor', lvl: 1, col: 4, power: 2, staff: 0, desc: 'Donde nacen amistades, romances y rumores.' },
  { id: 'biblio', type: 'library', name: 'Biblioteca y documentación', lvl: 1, col: 5, power: 2, staff: 1, desc: 'Libros, mapas y el archivo de los objetos personales recuperados.' },
  // Nivel 3 — Cuerpo y ciencia
  { id: 'enfermeria', type: 'infirmary', name: 'Enfermería', lvl: 2, col: 0, power: 5, staff: 2, desc: '3 camas. Sin medicamentos, los heridos empeoran.' },
  { id: 'lab', type: 'lab', name: 'Laboratorio científico', lvl: 2, col: 1, power: 9, staff: 1, desc: 'Celda de contención con el espécimen K-7. Variantes del virus.' },
  { id: 'investigacion', type: 'research', name: 'Centro de investigación', lvl: 2, col: 2, power: 6, staff: 1, desc: 'Proyectos tecnológicos, médicos y tácticos.' },
  { id: 'gimnasio', type: 'gym', name: 'Gimnasio y entrenamiento', lvl: 2, col: 3, power: 1, staff: 1, desc: 'Entrena combate y descarga estrés.' },
  { id: 'invernadero', type: 'greenhouse', name: 'Invernadero hidropónico', lvl: 2, col: 4, span: 2, power: 10, staff: 2, desc: 'Luz de cultivo 18 h al día. La comida fresca reduce la apatía.' },
  // Nivel 4 — Sistemas vitales
  { id: 'electrica', type: 'power', name: 'Planta eléctrica', lvl: 3, col: 0, span: 2, power: -60, staff: 2, desc: 'Dos generadores diésel y un banco de baterías. Todo depende de ella.' },
  { id: 'ventilacion', type: 'vent', name: 'Ventilación y filtros', lvl: 3, col: 2, power: 6, staff: 1, desc: 'Sin aire filtrado, el CO₂ sube y aparecen pesadillas y discusiones.' },
  { id: 'agua', type: 'water', name: 'Purificación de agua', lvl: 3, col: 3, power: 7, staff: 1, desc: 'Ósmosis inversa desde el acuífero. Filtros al 41 %.' },
  { id: 'almacen2', type: 'storage', name: 'Almacén sur · víveres', lvl: 3, col: 4, power: 3, staff: 0, desc: 'Cámara fría y despensa.' },
  { id: 'build1', type: 'build', name: 'Espacio excavado', lvl: 3, col: 5, power: 0, staff: 0, desc: 'Listo para construir.' },
  // Nivel 5 — Profundidad
  { id: 'excav', type: 'dig', name: 'Excavación en curso', lvl: 4, col: 0, power: 3, staff: 1, desc: 'Ampliación hacia el nivel 5. Progreso 63 %.' },
  { id: 'sellada', type: 'sealed', name: 'Sección C — sellada', lvl: 4, col: 2, power: 0, staff: 0, desc: 'Ya estaba sellada cuando llegasteis. Algunas noches se oye algo al otro lado.' }
];

/* ---------- Recursos ---------- */
BK.RES = [
  { k: 'pob', label: 'Población', val: '23', sub: '2 fuera', icon: 'people' },
  { k: 'food', label: 'Alimentos', val: '412', sub: '−6/h', icon: 'food', warn: false },
  { k: 'water', label: 'Agua', val: '1 380 L', sub: '+12/h', icon: 'water' },
  { k: 'power', label: 'Electricidad', val: '92 %', sub: '60/65 kW', icon: 'power', warn: true },
  { k: 'mat', label: 'Materiales', val: '274', sub: '+3/h', icon: 'mat' },
  { k: 'med', label: 'Medicamentos', val: '18', sub: 'crítico', icon: 'med', bad: true },
  { k: 'ammo', label: 'Munición', val: '346', sub: '9 mm · 12 g', icon: 'ammo' }
];

/* ---------- Supervivientes ----------
   look: skin, hair, hs (estilo de pelo), shirt, pants, coat (bata/chaqueta), acc (accesorios)
   act: walk | work | sit | sleep | talk | patient | guard | elevator  */
BK.PEOPLE = [
  {
    id: 'irene', name: 'Irene', surname: 'Valcárcel Mora', age: 41, gender: 'Mujer', nat: 'Española',
    origin: 'Zaragoza, España', job: 'Enfermera (según ella)', role: 'Enfermería', importance: 'Protagonista',
    room: 'enfermeria', act: 'work', at: 0.62, arrived: 'Día 377',
    look: { skin: '#d9a98a', hair: '#3b2a22', hs: 'bun', shirt: '#6f8f93', pants: '#3d4a52', coat: null, acc: ['scar'] },
    appearance: 'Delgada, ojeras profundas, una cicatriz de quemadura en el antebrazo izquierdo que tapa siempre con la manga.',
    clothes: 'Pijama sanitario verde azulado bajo un jersey de lana de hombre, dos tallas más grande.',
    voice: 'Habla bajo y rápido, con vocabulario clínico. Cuando miente, se vuelve más precisa.',
    traits: ['Competente', 'Reservada', 'Protectora', 'Culpable'],
    strengths: 'Sangre fría ante heridas graves; triage excelente.', weaknesses: 'Insomnio, desconfianza, no delega.',
    fears: 'Que alguien de su pasado la encuentre.', phobia: 'Los sótanos de hospital (ironía que ella misma reconoce).',
    values: 'Salvar al que se pueda, aunque cueste el resto.', beliefs: 'Agnóstica. Cree en los protocolos.',
    aspiration: 'Volver a ver a su hija, Alba, aunque sepa que es casi imposible.',
    secret: 'Trabajó en la planta 4 del Hospital Clínico San Lázaro durante el ensayo del antiviral VR-9.',
    conflict: 'Ha salvado a muchos. También seleccionó a quién no salvar para La Cosecha.',
    extreme: 'Se vuelve fría y táctica; puede tomar decisiones terribles sin consultar.',
    skills: { combate: 3, inteligencia: 8, liderazgo: 5, medicina: 9, ingenieria: 2, negociacion: 6, exploracion: 4, investigacion: 7 },
    needs: { hambre: 62, sed: 70, sueno: 22, higiene: 55, salud: 81, estres: 78, moral: 41, social: 30, privacidad: 35, seguridad: 48, pertenencia: 37 },
    psych: 'Ansiedad alta · insomnio', status: 'Agotada',
    relations: [
      { id: 'nadia', type: 'Tensión', v: -35, note: 'Nadia cree reconocerla del hospital. Irene lo niega.' },
      { id: 'tomasz', type: 'Amistad', v: 48, note: 'Juegan al ajedrez cuando ninguno puede dormir.' },
      { id: 'ramiro', type: 'Desconfianza', v: -20, note: 'Él revisó su mochila al llegar. No lo olvida.' },
      { id: 'mateo', type: 'Afecto', v: 55, note: 'Le recuerda a su hija. Le cura las manos cortadas del taller.' }
    ],
    chapters: [
      { t: 'I · La enfermera de la gasolinera', open: true, text: 'Llegó sola, a pie, con un botiquín de campaña perfectamente ordenado y una mentira pequeña: dijo que venía de Huesca. En su primera noche suturó a Óscar a la luz de una linterna sin que le temblara el pulso.' },
      { t: 'II · Alba', open: true, text: 'En una conversación con Tomasz, a las 4 de la madrugada, habló de su hija. Alba tenía 12 años en el primer brote. Irene la dejó con su exmarido en Teruel «para tres días». Fue la última vez.' },
      { t: 'III · La quemadura', open: true, text: 'Mateo dibujó a Irene sin manga. Ella rompió el dibujo. Después le pidió perdón y le contó que la quemadura se la hizo «apagando un incendio en un lugar donde no debía estar».' },
      { t: 'IV · La Cosecha', open: false, hint: 'Ganar su confianza (>60) o encontrar su brazalete en la expedición al Ebro.' },
      { t: 'V · Planta 4, San Lázaro', open: false, hint: 'Misión principal: «Lo que quedó en San Lázaro».' },
      { t: 'VI · ¿?', open: false, hint: 'Depende de cómo termine el capítulo V.' }
    ],
    memories: [
      { n: 'Foto plastificada', d: 'Una niña con un diente menos delante de la basílica del Pilar. Detrás: «Alba, 2019».', found: true },
      { n: 'Pulsera de identificación', d: 'Paciente 0417 · Planta 4 · VR-9. No es la suya.', found: true },
      { n: 'Brazalete rojo de tela', d: '—', found: false },
      { n: 'Grabación de voz', d: '—', found: false }
    ],
    missions: [{ n: 'Lo que quedó en San Lázaro', s: 'Disponible' }, { n: 'La señal de Teruel', s: 'Bloqueada' }],
    timeline: [
      { d: 'Colapso · día 0', t: 'Turno de noche en el Hospital Clínico San Lázaro. Ingresa el paciente 0417.' },
      { d: 'Colapso · día 31', t: 'Deja a Alba con su padre en Teruel «para tres días».' },
      { d: 'Años 1–3', t: 'Laguna. Ella dice que «vagó». Otros dicen otra cosa.' },
      { d: 'Refugio · día 377', t: 'Llega al refugio. Aceptada con condiciones.' },
      { d: 'Refugio · día 401', t: 'Salva la pierna de Óscar tras la emboscada del polígono.' },
      { d: 'Refugio · día 412', t: 'Evita responder a Nadia sobre Zaragoza.' }
    ]
  },
  {
    id: 'nadia', name: 'Nadia', surname: 'Lindqvist', age: 36, gender: 'Mujer', nat: 'Sueca',
    origin: 'Uppsala, Suecia', job: 'Viróloga', role: 'Laboratorio', importance: 'Protagonista',
    room: 'lab', act: 'work', at: 0.66, arrived: 'Día 290',
    look: { skin: '#f0cdb8', hair: '#d8c290', hs: 'short', shirt: '#55606a', pants: '#2f3438', coat: '#d9dcd6', acc: ['glasses'] },
    appearance: 'Alta, pelo rubio cortado a cuchillo, manos agrietadas de lejía.', clothes: 'Bata de laboratorio remendada con cinta americana.',
    voice: 'Español correcto con acento nórdico; frases cortas; humor muy seco.',
    traits: ['Brillante', 'Obsesiva', 'Honesta', 'Fría'], strengths: 'Entiende el virus mejor que nadie vivo en 300 km.', weaknesses: 'Antepone el estudio a las personas.',
    fears: 'Morir antes de terminar.', phobia: 'Ninguna declarada.', values: 'La verdad, aunque destruya.', beliefs: 'Luterana no practicante.',
    aspiration: 'Una vacuna. O al menos, entender por qué K-7 no la mira como a los demás.', secret: 'Lleva 3 semanas exponiéndose a muestras de K-7 sin protección para medir su reacción.',
    conflict: 'Sabe que su experimento con K-7 pone en riesgo a todos.', extreme: 'Se aísla y deja de comer.',
    skills: { combate: 2, inteligencia: 10, liderazgo: 3, medicina: 7, ingenieria: 4, negociacion: 3, exploracion: 2, investigacion: 10 },
    needs: { hambre: 30, sed: 52, sueno: 40, higiene: 48, salud: 64, estres: 60, moral: 58, social: 20, privacidad: 75, seguridad: 52, pertenencia: 40 },
    psych: 'Obsesión', status: 'Concentrada',
    relations: [{ id: 'irene', type: 'Sospecha', v: -35, note: 'Está segura de haberla visto en San Lázaro.' }, { id: 'hana', type: 'Respeto', v: 40, note: 'Comparten el café de achicoria y el silencio.' }],
    chapters: [
      { t: 'I · La científica del ferry', open: true, text: 'Llegó en un grupo que huía de Barcelona por la costa. Pidió un microscopio antes que una cama.' },
      { t: 'II · K-7', open: true, text: 'Capturó ella misma al espécimen K-7 en la expedición a Mequinenza. K-7 lleva un anillo de casada.' },
      { t: 'III · La reunión de Ginebra', open: false, hint: 'Descifrar su cuaderno en el Centro de investigación.' }
    ],
    memories: [{ n: 'Cuaderno de campo', d: 'Notas en sueco. Un nombre se repite: «San Lázaro».', found: true }],
    missions: [{ n: 'Muestras de la variante Bilis', s: 'Disponible' }],
    timeline: [{ d: 'Colapso · mes 2', t: 'Asiste en Ginebra a la reunión de emergencia de la OMS.' }, { d: 'Refugio · día 290', t: 'Llega al refugio.' }, { d: 'Refugio · día 333', t: 'Captura a K-7 en Mequinenza.' }]
  },
  {
    id: 'tomasz', name: 'Tomasz', surname: 'Wójcik', age: 58, gender: 'Hombre', nat: 'Polaca',
    origin: 'Katowice, Polonia', job: 'Ingeniero eléctrico (minería)', role: 'Planta eléctrica', importance: 'Recurrente',
    room: 'electrica', act: 'work', at: 0.25, arrived: 'Día 1 · fundador',
    look: { skin: '#e3b796', hair: '#9a948a', hs: 'bald', shirt: '#46523a', pants: '#2d2a25', coat: null, acc: ['beard', 'vest'] },
    appearance: 'Corpulento, barba gris, una mano con dos dedos menos.', clothes: 'Mono de trabajo y chaleco reflectante descolorido.',
    voice: 'Lento, bromista, mezcla polaco cuando se enfada.',
    traits: ['Paciente', 'Testarudo', 'Leal'], strengths: 'Puede mantener vivo cualquier motor.', weaknesses: 'Bebe a escondidas el alcohol de la enfermería.',
    fears: 'Que la planta falle por su culpa.', phobia: 'Claustrofobia (lleva 30 años bajo tierra y la oculta).', values: 'El trabajo bien hecho.', beliefs: 'Católico.',
    aspiration: 'Enseñar el oficio a Mateo antes de que le falle el corazón.', secret: 'Tiene una angina de pecho que no ha contado.',
    conflict: 'Su mujer se quedó en Polonia. Cree que la abandonó.', extreme: 'Se queda en su puesto aunque esté en peligro.',
    skills: { combate: 4, inteligencia: 7, liderazgo: 6, medicina: 1, ingenieria: 10, negociacion: 4, exploracion: 3, investigacion: 5 },
    needs: { hambre: 55, sed: 60, sueno: 35, higiene: 40, salud: 58, estres: 50, moral: 66, social: 70, privacidad: 50, seguridad: 70, pertenencia: 85 },
    psych: 'Estable', status: 'Trabajando',
    relations: [{ id: 'mateo', type: 'Mentor', v: 72, note: 'Le enseña a soldar.' }, { id: 'irene', type: 'Amistad', v: 48, note: 'Ajedrez a las 4 de la mañana.' }],
    chapters: [{ t: 'I · El minero que llegó primero', open: true, text: 'Tres años después del colapso, encontró el búnker abandonado buscando gasóleo. Fue él quien encendió la luz por primera vez.' }, { t: 'II · Ewa', open: false, hint: 'Reparar la radio de largo alcance.' }],
    memories: [{ n: 'Medalla de santa Bárbara', d: 'Patrona de los mineros. Gastada de tanto tocarla.', found: true }],
    missions: [{ n: 'Turbina de Ribarroja', s: 'Bloqueada' }], timeline: [{ d: 'Colapso · día 9', t: 'Última llamada con Ewa, en Katowice.' }, { d: 'Refugio · día 1', t: 'Encuentra el búnker abandonado.' }, { d: 'Refugio · día 12', t: 'Enciende el generador.' }]
  },
  {
    id: 'mateo', name: 'Mateo', surname: 'Ferrer Solís', age: 16, gender: 'Hombre', nat: 'Española',
    origin: 'Lleida, España', job: 'Estudiante', role: 'Aprendiz de taller', importance: 'Protagonista',
    room: 'biblio', act: 'sit', at: 0.55, arrived: 'Día 140',
    look: { skin: '#e2b08c', hair: '#1f1a17', hs: 'messy', shirt: '#8a3b2e', pants: '#3a4150', coat: null, acc: ['hoodie'] },
    appearance: 'Flaco, pelo en los ojos, dedos manchados de grafito.', clothes: 'Sudadera granate con la capucha rota.',
    voice: 'Monosílabos con los adultos; con Tizón habla sin parar.',
    traits: ['Observador', 'Sensible', 'Impulsivo'], strengths: 'Memoria visual; recuerda caras y caminos.', weaknesses: 'Se escapa a la superficie.',
    fears: 'Olvidar la cara de su padre.', phobia: 'Ninguna.', values: 'Que nadie sea olvidado.', beliefs: 'No sabe.',
    aspiration: 'Dibujar a todos los habitantes para que alguien los recuerde.', secret: 'Ha encontrado una rendija hacia la Sección C.',
    conflict: 'Quiere ir de expedición; su madre se niega.', extreme: 'Huye o se esconde.',
    skills: { combate: 2, inteligencia: 7, liderazgo: 2, medicina: 1, ingenieria: 4, negociacion: 3, exploracion: 6, investigacion: 4 },
    needs: { hambre: 45, sed: 60, sueno: 58, higiene: 38, salud: 90, estres: 44, moral: 62, social: 52, privacidad: 30, seguridad: 60, pertenencia: 64 },
    psych: 'Duelo', status: 'Dibujando',
    relations: [{ id: 'lucia', type: 'Madre', v: 60, note: 'La quiere. Le asfixia.' }, { id: 'tomasz', type: 'Mentor', v: 72, note: 'Su abuelo adoptivo.' }],
    chapters: [{ t: 'I · El cuaderno', open: true, text: 'Cada habitante tiene una página. Las de los muertos están coloreadas.' }, { t: 'II · La rendija', open: false, hint: 'Seguir a Mateo de noche.' }],
    memories: [{ n: 'Dibujo: «El hombre del ascensor»', d: 'Sergio Leal, sonriendo. Hecho el día de su muerte.', found: true }],
    missions: [{ n: 'Lo que hay detrás de la Sección C', s: 'Oculta' }], timeline: [{ d: 'Colapso · día 20', t: 'Pierde a su padre. No recuerda cómo.' }, { d: 'Refugio · día 140', t: 'Llega con su madre.' }, { d: 'Refugio · día 410', t: 'Ve morir a Sergio Leal en el pozo del ascensor.' }]
  },
  {
    id: 'lucia', name: 'Lucía', surname: 'Solís Bru', age: 44, gender: 'Mujer', nat: 'Española', origin: 'Lleida, España', job: 'Profesora de historia', role: 'Biblioteca', importance: 'Recurrente',
    room: 'biblio', act: 'work', at: 0.2, arrived: 'Día 140',
    look: { skin: '#e8bc9b', hair: '#5a3a26', hs: 'long', shirt: '#5f6d4a', pants: '#2e2c2a', coat: '#7b6a55', acc: ['glasses'] },
    appearance: 'Pelo largo con canas, gafas pegadas con esparadrapo.', clothes: 'Cárdigan marrón y pañuelo.', voice: 'Pausada, didáctica.',
    traits: ['Organizada', 'Sobreprotectora', 'Justa'], strengths: 'Mantiene el archivo y las asambleas.', weaknesses: 'Miedo paralizante cuando Mateo no está.',
    fears: 'Perder a Mateo.', phobia: 'Oscuridad total.', values: 'Memoria y educación.', beliefs: 'Católica.', aspiration: 'Una escuela.', secret: 'Mató a su marido infectado delante de Mateo. Él no lo recuerda.',
    conflict: 'Mateo quiere salir.', extreme: 'Bloqueo.', skills: { combate: 2, inteligencia: 8, liderazgo: 6, medicina: 2, ingenieria: 1, negociacion: 7, exploracion: 2, investigacion: 7 },
    needs: { hambre: 58, sed: 66, sueno: 50, higiene: 60, salud: 78, estres: 55, moral: 52, social: 60, privacidad: 40, seguridad: 45, pertenencia: 70 }, psych: 'Ansiedad', status: 'Catalogando',
    relations: [{ id: 'mateo', type: 'Hijo', v: 90, note: '' }], chapters: [{ t: 'I · La profesora', open: true, text: 'Organizó la primera asamblea del refugio con una pizarra y tiza de yeso.' }], memories: [], missions: [], timeline: []
  },
  {
    id: 'ramiro', name: 'Ramiro', surname: 'Castell Ugarte', age: 52, gender: 'Hombre', nat: 'Española', origin: 'Tudela, España', job: 'Ex guardia civil', role: 'Jefe de seguridad', importance: 'Recurrente',
    room: 'armeria', act: 'talk', at: 0.4, dir: 1, arrived: 'Día 30',
    look: { skin: '#cfa07e', hair: '#2b2b2b', hs: 'buzz', shirt: '#3f4a3a', pants: '#2a2e2a', coat: null, acc: ['moustache', 'holster'] },
    appearance: 'Bigote, espalda recta, cojea de la pierna derecha.', clothes: 'Camisa verde oliva sin insignias.', voice: 'Seco, frases imperativas.',
    traits: ['Disciplinado', 'Autoritario', 'Valiente'], strengths: 'Tácticas, tiro, interrogatorios.', weaknesses: 'No soporta que le contradigan.',
    fears: 'El caos.', phobia: 'Ninguna.', values: 'Orden, ley, jerarquía.', beliefs: 'Católico.', aspiration: 'Que el refugio sea un cuartel.', secret: 'Esconde una pistola fuera del inventario.',
    conflict: 'Diego le recuerda a todos los que detuvo.', extreme: 'Usa la fuerza.', skills: { combate: 8, inteligencia: 6, liderazgo: 7, medicina: 3, ingenieria: 2, negociacion: 4, exploracion: 6, investigacion: 4 },
    needs: { hambre: 60, sed: 58, sueno: 64, higiene: 70, salud: 72, estres: 68, moral: 50, social: 40, privacidad: 55, seguridad: 30, pertenencia: 55 }, psych: 'Irritable', status: 'Discutiendo',
    relations: [{ id: 'diego', type: 'Rivalidad', v: -62, note: 'La llave del arsenal.' }], chapters: [{ t: 'I · El último agente', open: true, text: 'Mantuvo un control de carretera en Tudela 19 días después de que dejaran de contestar por radio.' }], memories: [], missions: [], timeline: []
  },
  {
    id: 'diego', name: 'Diego', surname: '«Gancho» Arribas', age: 38, gender: 'Hombre', nat: 'Española', origin: 'Valencia, España', job: 'Mecánico · ex presidiario', role: 'Taller', importance: 'Recurrente',
    room: 'armeria', act: 'talk', at: 0.62, dir: -1, arrived: 'Día 88',
    look: { skin: '#c48f6a', hair: '#151515', hs: 'cap', shirt: '#6b6f72', pants: '#30343a', coat: null, acc: ['tattoo'] },
    appearance: 'Brazos tatuados, gorra grasienta.', clothes: 'Camiseta de tirantes y pantalón cargo.', voice: 'Rápido, sarcástico, generoso con los críos.',
    traits: ['Ingenioso', 'Rebelde', 'Generoso'], strengths: 'Hace funcionar cualquier vehículo.', weaknesses: 'Orgullo; reacciona a la autoridad.',
    fears: 'Volver a estar encerrado.', phobia: 'Las celdas (la esclusa le provoca ataques).', values: 'Lealtad entre iguales.', beliefs: 'Ninguna.', aspiration: 'Un taller propio. Una familia.', secret: 'Pasó la cuarentena de la esclusa con un ataque de pánico que nadie vio.',
    conflict: 'Ramiro.', extreme: 'Explota.', skills: { combate: 6, inteligencia: 6, liderazgo: 4, medicina: 2, ingenieria: 8, negociacion: 5, exploracion: 7, investigacion: 2 },
    needs: { hambre: 50, sed: 48, sueno: 60, higiene: 30, salud: 80, estres: 72, moral: 45, social: 62, privacidad: 50, seguridad: 50, pertenencia: 40 }, psych: 'Tenso', status: 'Discutiendo',
    relations: [{ id: 'ramiro', type: 'Rivalidad', v: -62, note: '' }, { id: 'mateo', type: 'Amistad', v: 50, note: 'Le deja usar la moto.' }], chapters: [{ t: 'I · Gancho', open: true, text: 'Salió de Picassent el día que abrieron todas las puertas. No sabe si fue un indulto o un abandono.' }], memories: [], missions: [], timeline: []
  },
  {
    id: 'hana', name: 'Hana', surname: 'Sato', age: 67, gender: 'Mujer', nat: 'Japonesa', origin: 'Kioto, Japón · vivía en Barcelona', job: 'Botánica jubilada', role: 'Invernadero', importance: 'Recurrente',
    room: 'invernadero', act: 'work', at: 0.3, arrived: 'Día 290',
    look: { skin: '#ecc9a8', hair: '#c9c6c0', hs: 'bob', shirt: '#7c8a5a', pants: '#3b3a33', coat: null, acc: ['apron'] },
    appearance: 'Menuda, pelo blanco, sombrero de paja colgado a la espalda.', clothes: 'Delantal de jardinera.', voice: 'Habla a las plantas en japonés.',
    traits: ['Serena', 'Sabia', 'Terca'], strengths: 'Rendimiento del invernadero +30 %.', weaknesses: 'Física frágil.',
    fears: 'Morir lejos del mar.', phobia: 'Ninguna.', values: 'Paciencia.', beliefs: 'Sintoísmo familiar.', aspiration: 'Un cerezo en el nivel 5.', secret: 'Guarda semillas de cerezo en un sobre.',
    conflict: 'Sus nietos estaban en Tokio.', extreme: 'Calma a los demás.', skills: { combate: 1, inteligencia: 8, liderazgo: 5, medicina: 4, ingenieria: 3, negociacion: 6, exploracion: 2, investigacion: 8 },
    needs: { hambre: 66, sed: 72, sueno: 70, higiene: 75, salud: 60, estres: 25, moral: 80, social: 60, privacidad: 60, seguridad: 66, pertenencia: 80 }, psych: 'En paz', status: 'Cosechando',
    relations: [{ id: 'nadia', type: 'Respeto', v: 40, note: '' }], chapters: [{ t: 'I · Semillas', open: true, text: 'Atravesó el Garraf con una maleta de semillas y nada más.' }], memories: [], missions: [], timeline: []
  },
  {
    id: 'yusuf', name: 'Yusuf', surname: 'Haddad', age: 47, gender: 'Hombre', nat: 'Siria', origin: 'Alepo, Siria · Marsella', job: 'Cocinero, dueño de restaurante', role: 'Cocina', importance: 'Secundario',
    room: 'cocina', act: 'work', at: 0.35, arrived: 'Día 199',
    look: { skin: '#b9845f', hair: '#222', hs: 'short', shirt: '#e6e1d6', pants: '#2b2b2b', coat: null, acc: ['apron', 'beard'] },
    appearance: 'Sonrisa ancha, quemaduras viejas en las manos.', clothes: 'Chaquetilla blanca, delantal.', voice: 'Canta mientras cocina.',
    traits: ['Alegre', 'Hospitalario'], strengths: 'Raciones +20 % moral.', weaknesses: 'Llora cuando nadie mira.', fears: 'Otra guerra.', phobia: 'Ruidos de helicóptero.', values: 'La mesa compartida.', beliefs: 'Musulmán.', aspiration: 'Reabrir su restaurante.', secret: 'Ya huyó de un fin del mundo antes.', conflict: '', extreme: 'Cuida de todos.',
    skills: { combate: 3, inteligencia: 6, liderazgo: 5, medicina: 2, ingenieria: 2, negociacion: 7, exploracion: 4, investigacion: 2 },
    needs: { hambre: 80, sed: 70, sueno: 60, higiene: 70, salud: 85, estres: 30, moral: 75, social: 80, privacidad: 50, seguridad: 60, pertenencia: 78 }, psych: 'Estable', status: 'Cocinando',
    relations: [], chapters: [{ t: 'I · Dos huidas', open: true, text: 'Alepo, 2015. Marsella, día 40. Ha aprendido a cocinar con lo que hay.' }], memories: [], missions: [], timeline: []
  },
  { id: 'samira', name: 'Samira', surname: 'Haddad', age: 19, gender: 'Mujer', nat: 'Francesa', origin: 'Marsella, Francia', job: 'Estudiante de enfermería', role: 'Cocina', importance: 'Secundario', room: 'cocina', act: 'work', at: 0.72,
    look: { skin: '#c99470', hair: '#1c1412', hs: 'scarf', shirt: '#7b4f5e', pants: '#2c2a30', coat: null, acc: ['apron'] }, psych: 'Estable', status: 'Pelando patatas', skills: { combate: 2, inteligencia: 7, liderazgo: 3, medicina: 5, ingenieria: 2, negociacion: 5, exploracion: 3, investigacion: 4 } },
  { id: 'oscar', name: 'Óscar', surname: 'Benítez', age: 24, gender: 'Hombre', nat: 'Española', origin: 'Getafe, España', job: 'Repartidor', role: 'Explorador', importance: 'Secundario', room: 'comedor', act: 'talk', at: 0.35, dir: 1,
    look: { skin: '#d6a47f', hair: '#3a2a1c', hs: 'messy', shirt: '#2f5c6e', pants: '#3a3a3a', coat: null, acc: ['bandage'] }, psych: 'Enamorado', status: 'Con Valentina', skills: { combate: 5, inteligencia: 5, liderazgo: 3, medicina: 1, ingenieria: 3, negociacion: 4, exploracion: 8, investigacion: 2 } },
  { id: 'vale', name: 'Valentina', surname: 'Ruiz Aceves', age: 30, gender: 'Mujer', nat: 'Mexicana', origin: 'Puebla, México · Madrid', job: 'Bombera', role: 'Entrenamiento', importance: 'Secundario', room: 'comedor', act: 'talk', at: 0.52, dir: -1,
    look: { skin: '#c28c66', hair: '#1a1210', hs: 'ponytail', shirt: '#a0532e', pants: '#2b3036', coat: null, acc: [] }, psych: 'Animada', status: 'Con Óscar', skills: { combate: 7, inteligencia: 6, liderazgo: 6, medicina: 5, ingenieria: 4, negociacion: 5, exploracion: 7, investigacion: 3 } },
  { id: 'kofi', name: 'Kofi', surname: 'Mensah', age: 40, gender: 'Hombre', nat: 'Ghanesa', origin: 'Kumasi, Ghana · Bilbao', job: 'Ingeniero hidráulico', role: 'Purificación', importance: 'Secundario', room: 'agua', act: 'work', at: 0.45,
    look: { skin: '#6e4630', hair: '#141010', hs: 'buzz', shirt: '#2e5a78', pants: '#25282c', coat: null, acc: ['glasses'] }, psych: 'Preocupado', status: 'Cambiando filtros', skills: { combate: 3, inteligencia: 8, liderazgo: 4, medicina: 2, ingenieria: 9, negociacion: 5, exploracion: 3, investigacion: 6 } },
  { id: 'amara', name: 'Amara', surname: 'Okafor', age: 33, gender: 'Mujer', nat: 'Nigeriana-británica', origin: 'Lagos · Lisboa', job: 'Controladora aérea', role: 'Comunicaciones', importance: 'Recurrente', room: 'comms', act: 'work', at: 0.45,
    look: { skin: '#5e3b2a', hair: '#120c0a', hs: 'afro', shirt: '#4a3f5e', pants: '#26252b', coat: null, acc: ['headset'] }, psych: 'Alerta', status: 'Escuchando la banda 7', skills: { combate: 3, inteligencia: 8, liderazgo: 6, medicina: 2, ingenieria: 6, negociacion: 7, exploracion: 3, investigacion: 6 } },
  { id: 'pau', name: 'Pau', surname: 'Roig', age: 31, gender: 'Hombre', nat: 'Española', origin: 'Girona, España', job: 'Informático', role: 'Centro de mando', importance: 'Secundario', room: 'mando', act: 'work', at: 0.3,
    look: { skin: '#e9c0a0', hair: '#7a4b2a', hs: 'short', shirt: '#394a5a', pants: '#2a2a2a', coat: null, acc: ['beard'] }, psych: 'Nervioso', status: 'Vigilando cámaras', skills: { combate: 3, inteligencia: 8, liderazgo: 3, medicina: 1, ingenieria: 7, negociacion: 3, exploracion: 2, investigacion: 7 } },
  { id: 'elena', name: 'Elena', surname: 'Navarro', age: 29, gender: 'Mujer', nat: 'Española', origin: 'Teruel, España', job: 'Veterinaria', role: 'Embarazada · 7 meses', importance: 'Recurrente', room: 'dorm2', act: 'sit', at: 0.6,
    look: { skin: '#e2b494', hair: '#8b5a2b', hs: 'long', shirt: '#8a7a9a', pants: '#3a3540', coat: null, acc: ['pregnant'] }, psych: 'Esperanza', status: 'Descansando', skills: { combate: 2, inteligencia: 7, liderazgo: 4, medicina: 6, ingenieria: 2, negociacion: 5, exploracion: 3, investigacion: 5 } },
  { id: 'jonas', name: 'Jonas', surname: 'Becker', age: 45, gender: 'Hombre', nat: 'Alemana', origin: 'Leipzig, Alemania', job: 'Camionero', role: 'Turno de noche', importance: 'Secundario', room: 'dorm1', act: 'sleep', at: 0.18,
    look: { skin: '#e8c3a6', hair: '#b08a5a', hs: 'short', shirt: '#5a4a3a', pants: '#333', coat: null, acc: [] }, psych: 'Cansado', status: 'Durmiendo', skills: { combate: 5, inteligencia: 4, liderazgo: 3, medicina: 1, ingenieria: 5, negociacion: 3, exploracion: 6, investigacion: 1 } },
  { id: 'ines', name: 'Inés', surname: 'Calvo', age: 27, gender: 'Mujer', nat: 'Española', origin: 'Soria, España', job: 'Atleta · fisioterapeuta', role: 'Gimnasio', importance: 'Secundario', room: 'gimnasio', act: 'work', at: 0.45,
    look: { skin: '#ddb091', hair: '#2a1d14', hs: 'ponytail', shirt: '#334a3a', pants: '#1e2226', coat: null, acc: [] }, psych: 'Estable', status: 'Entrenando', skills: { combate: 6, inteligencia: 5, liderazgo: 4, medicina: 4, ingenieria: 2, negociacion: 4, exploracion: 6, investigacion: 2 } },
  { id: 'raul', name: 'Raúl', surname: 'Ortega', age: 34, gender: 'Hombre', nat: 'Chilena', origin: 'Valparaíso, Chile', job: 'Minero', role: 'Excavación', importance: 'Secundario', room: 'excav', act: 'work', at: 0.55,
    look: { skin: '#c2906c', hair: '#1a1a1a', hs: 'helmet', shirt: '#6a5a3a', pants: '#34302a', coat: null, acc: [] }, psych: 'Inquieto', status: 'Oye golpes', skills: { combate: 5, inteligencia: 4, liderazgo: 3, medicina: 1, ingenieria: 6, negociacion: 2, exploracion: 5, investigacion: 1 } },
  { id: 'bea', name: 'Beatriz', surname: 'Montes', age: 50, gender: 'Mujer', nat: 'Española', origin: 'Huesca, España', job: 'Jueza de paz', role: 'Investigación', importance: 'Secundario', room: 'investigacion', act: 'work', at: 0.5,
    look: { skin: '#e6bea0', hair: '#4b4b4b', hs: 'bob', shirt: '#5b4b3b', pants: '#2b2b2b', coat: '#d9dcd6', acc: ['glasses'] }, psych: 'Estable', status: 'Descifrando cuaderno', skills: { combate: 2, inteligencia: 9, liderazgo: 7, medicina: 1, ingenieria: 3, negociacion: 8, exploracion: 2, investigacion: 8 } },
  { id: 'guard', name: 'Lars', surname: 'Ødegaard', age: 39, gender: 'Hombre', nat: 'Noruega', origin: 'Bergen, Noruega', job: 'Pescador', role: 'Vigía de superficie', importance: 'Secundario', room: 'surface', act: 'guard', at: 0,
    look: { skin: '#eac4a8', hair: '#c88a4a', hs: 'beanie', shirt: '#4a4f3a', pants: '#2a2a2a', coat: '#3c4434', acc: ['beard', 'rifle'] }, psych: 'Alerta', status: 'Vigilando la puerta norte', skills: { combate: 7, inteligencia: 5, liderazgo: 3, medicina: 2, ingenieria: 3, negociacion: 2, exploracion: 7, investigacion: 2 } },
  { id: 'chema', name: 'Chema', surname: 'Ruiz', age: 61, gender: 'Hombre', nat: 'Española', origin: 'Calatayud, España', job: 'Electricista', role: 'Ascensor', importance: 'Secundario', room: 'shaft', act: 'elevator', at: 0,
    look: { skin: '#d8a888', hair: '#e8e4dc', hs: 'bald', shirt: '#5a5236', pants: '#2b2b2b', coat: null, acc: ['moustache'] }, psych: 'Cansado', status: 'Subiendo filtros', skills: { combate: 3, inteligencia: 5, liderazgo: 2, medicina: 1, ingenieria: 7, negociacion: 3, exploracion: 2, investigacion: 2 } },
  { id: 'aitor', name: 'Aitor', surname: 'Etxeberria', age: 22, gender: 'Hombre', nat: 'Española', origin: 'Pamplona, España', job: 'Estudiante de Medicina', role: 'Paciente', importance: 'Secundario', room: 'enfermeria', act: 'patient', at: 0.25,
    look: { skin: '#e8c0a0', hair: '#4a3020', hs: 'short', shirt: '#9aa3a0', pants: '#555', coat: null, acc: ['bandage'] }, psych: 'Fiebre', status: 'Herido · fiebre 39,2', skills: { combate: 3, inteligencia: 7, liderazgo: 3, medicina: 6, ingenieria: 2, negociacion: 3, exploracion: 4, investigacion: 5 } },
  { id: 'tizon', name: 'Tizón', surname: '', age: 4, gender: 'Perro', nat: '—', origin: 'Polígono de Plaza', job: 'Perro', role: 'De todos', importance: 'Secundario', room: 'biblio', act: 'dog', at: 0.7,
    look: { skin: '#2a2420' }, psych: 'Feliz', status: 'Junto a Mateo', skills: { combate: 3, inteligencia: 3, liderazgo: 0, medicina: 0, ingenieria: 0, negociacion: 0, exploracion: 9, investigacion: 0 } }
];

/* Fuera del refugio (expedición) */
BK.AWAY = [
  { name: 'Marco Bellini', job: 'Ex militar', where: 'Expedición · Caspe', eta: '6 h' },
  { name: 'Leire Goñi', job: 'Topógrafa', where: 'Expedición · Caspe', eta: '6 h' }
];

/* Diálogos espontáneos (pares en la misma sala) */
BK.CHATTER = {
  armeria: [['ramiro', 'La llave se queda conmigo. Fin.'], ['diego', '¿Y quién te ha nombrado sheriff?'], ['ramiro', 'El director.'], ['diego', 'El director no está aquí abajo con nosotros.']],
  comedor: [['oscar', 'Mañana salgo con Marco a Caspe.'], ['vale', 'Vuelve. Es una orden.'], ['oscar', '¿Desde cuándo das órdenes?'], ['vale', 'Desde ahora.']],
  cocina: [['yusuf', 'Comino, hermana. Sin comino no hay alma.'], ['samira', 'No queda comino desde el día 200, papá.']],
  biblio: [['lucia', 'Mateo, ¿qué dibujas?'], ['mateo', 'Nada.'], ['lucia', '¿Otra vez el ascensor?']],
  enfermeria: [['aitor', '¿Dónde aprendiste a suturar así?'], ['irene', 'Duerme, Aitor.']],
  lab: [['nadia', 'Te ha mirado otra vez. Solo a mí.']],
  excav: [['raul', '…¿Habéis oído eso? Viene de la Sección C.']]
};

/* Acontecimientos recientes */
BK.EVENTS = [
  { h: '21:44', c: 'arrive', t: '<b>Cuatro personas</b> en la puerta norte. Uno sangra.' },
  { h: '21:31', c: 'story', t: '<b>Irene</b> ha evitado responder cuando <b>Nadia</b> le preguntó por Zaragoza.', tag: 'Nuevo indicio' },
  { h: '21:12', c: 'conflict', t: '<b>Diego</b> y <b>Ramiro</b> discuten en la armería por la llave del arsenal.' },
  { h: '20:58', c: 'memory', t: '<b>Mateo</b> ha terminado el dibujo «El hombre del ascensor».', tag: 'Recuerdo de Sergio Leal' },
  { h: '20:40', c: 'system', t: 'Planta eléctrica al 92 %. <b>Sala de reuniones</b> con suministro intermitente.' },
  { h: '20:15', c: 'good', t: '<b>Hana</b>: primera cosecha de tomates del invernadero. Moral +4.' },
  { h: '19:50', c: 'grief', t: 'Funeral de <b>Sergio Leal</b> mañana a las 08:00. 6 habitantes han pedido asistir.' },
  { h: '19:20', c: 'love', t: '<b>Óscar</b> y <b>Valentina</b> pasan otra noche hablando en el comedor.' },
  { h: '18:02', c: 'system', t: '<b>Raúl</b> informa de golpes rítmicos tras la Sección C.' }
];

/* Llegada pendiente */
BK.ARRIVAL = {
  title: 'Llegada en la puerta norte',
  lead: 'Cuatro personas esperan bajo la lluvia ácida. Lars las tiene a tiro desde la torre.',
  group: [
    { n: 'Marta Ibáñez', d: '38 · dice ser maestra. Habla por todos.', look: { skin: '#dcae8e', hair: '#3a2418', hs: 'long', shirt: '#6a5048' } },
    { n: 'Noa', d: '9 · su hija. No suelta una radio de juguete.', look: { skin: '#e5b998', hair: '#3a2418', hs: 'ponytail', shirt: '#b0703a' }, kid: true },
    { n: 'Bilal', d: '¿45? · «su hermano». Herida en el costado. No se parecen.', look: { skin: '#a97a58', hair: '#1a1a1a', hs: 'buzz', shirt: '#3c4a52' }, hurt: true },
    { n: 'Sin nombre', d: '¿17? · mochila militar de la Brigada. No habla.', look: { skin: '#d0a080', hair: '#111', hs: 'hood', shirt: '#2f3a2f' } }
  ],
  intel: ['Traen una radio de la Guardia Civil sintonizada en la banda 7.', 'Amara reconoce la voz de Marta: habló en esa banda hace 9 días.', 'La herida de Bilal es de bala, no de mordisco (escáner térmico).'],
  timer: 134
};

/* Misión disponible */
BK.MISSION = {
  kind: 'Misión principal',
  title: 'Lo que quedó en San Lázaro',
  region: 'Zaragoza · Aragón, España',
  dist: '2 días de viaje',
  risk: 'Alto', riskN: 4,
  desc: 'El Hospital Clínico San Lázaro conserva la planta 4 sellada. Allí se probó el antiviral VR-9 en los primeros meses. Nadia cree que sus registros pueden explicar a K-7. Irene no quiere que nadie vaya.',
  threats: ['Horda en el sótano', 'La Cosecha patrulla la zona', 'Jefe: «La Madre»'],
  rewards: ['Medicamentos', 'Archivos VR-9', 'Capítulo IV–V de Irene'],
  recommended: ['irene', 'vale', 'ramiro', 'nadia'],
  approaches: ['Sigilo nocturno', 'Asalto por el parking', 'Negociar con La Cosecha']
};
