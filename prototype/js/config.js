/* BUNKAAR — configuración del juego: cuadrícula, catálogo, progresión, misiones y llegadas.
   Todas las cifras de equilibrio viven aquí. */
{
const BK = window.BK;

/* ---------- Cuadrícula ---------- */
BK.G = {
  COLS: 18, LEVELS: 6, CW: 80, M: 40,          // columnas, niveles, ancho de celda, margen lateral
  GROUND: 200, TOP: 224, PITCH: 152, RH: 138,  // suelo de superficie, primer nivel, paso entre niveles, alto de sala
  MIN_PER_SEC: 4                               // minutos de juego por segundo real a velocidad ×1
};
BK.G.W = BK.G.M * 2 + BK.G.COLS * BK.G.CW;
BK.G.H = BK.G.TOP + BK.G.LEVELS * BK.G.PITCH + 24;
BK.G.DEEP = 3;                     // a partir del nivel 4 (índice 3) hace falta «Perforación profunda»
BK.G.SEALED = { lvl: 4, cols: [8, 9, 10] };   // Sección C

/* ---------- Recursos ---------- */
BK.RESOURCES = [
  { k: 'food', label: 'Alimentos', icon: 'food', unit: 'raciones' },
  { k: 'water', label: 'Agua', icon: 'water', unit: 'L ×10' },
  { k: 'power', label: 'Electricidad', icon: 'power', unit: 'kW' },
  { k: 'mat', label: 'Materiales', icon: 'mat', unit: 'unidades' },
  { k: 'med', label: 'Medicamentos', icon: 'med', unit: 'dosis' },
  { k: 'ammo', label: 'Munición', icon: 'ammo', unit: 'cartuchos' }
];
BK.NEED = { food: 0.125, water: 0.25 };   // consumo por persona y hora

BK.ITEMS = {
  componentes: { n: 'Componentes industriales', d: 'Rodamientos, bobinas y cuadros eléctricos.' },
  equipo: { n: 'Equipo científico', d: 'Microscopio, centrífuga y material de laboratorio.' },
  antena: { n: 'Antena y emisor', d: 'Necesarios para la sala de comunicaciones.' },
  motor: { n: 'Motor de ascensor', d: 'Motor trifásico con reductora y cable de acero.' },
  planos: { n: 'Planos originales del búnker', d: 'Hallados tras abrir la Sección C.' }
};

/* ---------- Catálogo de instalaciones ----------
   w: celdas · maxW: ampliable hasta · cost: recursos · time: horas · slots: puestos · power: consumo (negativo = produce)
   prod: producción por trabajador y hora (o base si noStaff) · skill: capacidad que mejora el rendimiento
   req: requisitos (infraestructura, investigación, objetos, personas) · connector: une niveles */
BK.CATALOG = {
  entrada: { n: 'Acceso de superficie', w: 1, vis: 'stairs', connector: 'stairs', fixed: true, cost: {}, time: 0, power: 0,
    desc: 'Escalera original del búnker hacia la superficie.', fn: 'Une la superficie con los niveles 1 y 2.' },
  mando: { n: 'Centro de mando', w: 3, vis: 'command', unique: true, fixed: true, cost: { mat: 80 }, time: 4, slots: 2, power: 3, skill: 'liderazgo',
    prod: { research: 0.5 }, desc: 'Puesto del director: cámaras, puertas y registros.', fn: 'Genera investigación y coordina el refugio.', benefit: '+0,5 investigación/h por trabajador', upgrade: 'Nivel II y III: más investigación y +1 obra simultánea en nivel III' },
  dorm_prov: { n: 'Dormitorio provisional', w: 2, maxW: 3, vis: 'dorm', cost: { mat: 30 }, time: 2, power: 1, beds: 4,
    desc: 'Literas de obra y mantas militares.', fn: 'Camas para dormir.', benefit: '4 camas (por cada 2 celdas)', upgrade: 'Nivel II: +2 camas · Ampliable a 3 celdas' },
  almacen_s: { n: 'Almacén pequeño', w: 2, maxW: 3, vis: 'storage', cost: { mat: 25 }, time: 2, power: 0, store: 150,
    desc: 'Estanterías metálicas y palés.', fn: 'Aumenta la capacidad de alimentos, agua y materiales.', benefit: '+150 de capacidad', upgrade: 'Cada nivel +50 % · Ampliable' },
  pozo: { n: 'Pozo y depósito', w: 2, vis: 'well', cost: { mat: 30 }, time: 2, slots: 1, power: 2, skill: 'ingenieria', prod: { water: 4 },
    desc: 'Bomba manual reforzada sobre el acuífero.', fn: 'Suministro limitado de agua.', benefit: '+4 agua/h por trabajador' },
  generador: { n: 'Generador básico', w: 2, vis: 'generator', cost: { mat: 35 }, time: 2, slots: 1, power: -10, skill: 'ingenieria', staffBoost: true,
    desc: 'Grupo electrógeno diésel recuperado.', fn: 'Produce electricidad. Sin operario rinde a la mitad.', benefit: '10 kW (5 kW sin operario)' },
  escalera: { n: 'Escalera', w: 1, vis: 'stairs', connector: 'stairs', cost: { mat: 12 }, time: 1, power: 0,
    desc: 'Tramo de escalera de servicio.', fn: 'Conecta con la escalera o ascensor del nivel inferior o superior en la misma columna.', benefit: 'Permite excavar hacia abajo' },
  // Nivel 2 — Estabilización
  cocina: { n: 'Cocina', w: 3, maxW: 4, vis: 'kitchen', cost: { mat: 60 }, time: 3, slots: 2, power: 4, skill: 'negociacion', prod: { food: 3 }, cons: { water: 0.5 },
    req: [{ built: ['pozo', 'purificacion'] }], desc: 'Fogones, ollas y conservas.', fn: 'Transforma restos y cultivos en raciones.', benefit: '+3 raciones/h por trabajador (consume agua)', upgrade: 'Raciones de mejor calidad (+moral)' },
  comedor: { n: 'Comedor', w: 3, maxW: 6, vis: 'mess', cost: { mat: 40 }, time: 2, power: 1, seats: 8,
    req: [{ built: ['cocina'] }], desc: 'Mesas largas y un tablón de anuncios.', fn: 'Espacio social: mejora la moral y las relaciones.', benefit: 'Moral +, 8 plazas (por 3 celdas)' },
  enfermeria: { n: 'Enfermería', w: 3, maxW: 4, vis: 'infirmary', cost: { mat: 60 }, time: 3, slots: 2, power: 3, skill: 'medicina', beds: 0, heal: 4,
    req: [{ any: [{ skill: ['medicina', 6] }, { research: 'medicina' }] }], desc: 'Camas, monitor y botiquín.', fn: 'Cura heridos más rápido (consume medicamentos).', benefit: '+4 salud/h a cada herido' },
  taller: { n: 'Taller mecánico', w: 3, maxW: 4, vis: 'workshop', cost: { mat: 70 }, time: 3, slots: 2, power: 4, skill: 'ingenieria', prod: { mat: 2 },
    req: [{ skill: ['ingenieria', 6] }], desc: 'Banco, herramientas y chatarra.', fn: 'Recicla chatarra en materiales.', benefit: '+2 materiales/h por trabajador' },
  purificacion: { n: 'Purificación de agua', w: 3, vis: 'water', cost: { mat: 70 }, time: 3, slots: 2, power: 5, skill: 'ingenieria', prod: { water: 8 },
    req: [{ built: ['pozo'] }, { research: 'filtros' }], desc: 'Ósmosis inversa y depósitos.', fn: 'Gran producción de agua potable.', benefit: '+8 agua/h por trabajador' },
  esclusa: { n: 'Esclusa de descontaminación', w: 3, vis: 'airlock', unique: true, cost: { mat: 55 }, time: 3, slots: 1, power: 2, skill: 'medicina',
    req: [{ built: ['enfermeria'] }], desc: 'Ducha química y celda de observación.', fn: 'Permite poner en cuarentena a quienes llegan.', benefit: 'Desbloquea la opción «Cuarentena» en las llegadas' },
  // Nivel 3 — Consolidación
  dormitorio: { n: 'Dormitorio', w: 3, maxW: 6, vis: 'dorm', cost: { mat: 70 }, time: 3, power: 2, beds: 8,
    req: [{ research: 'estructuras' }], desc: 'Literas, taquillas y cortinas.', fn: 'Camas y algo de privacidad.', benefit: '8 camas (por 3 celdas)', upgrade: 'Nivel II: +privacidad (moral)' },
  invernadero: { n: 'Invernadero hidropónico', w: 3, maxW: 6, vis: 'greenhouse', cost: { mat: 90 }, time: 4, slots: 2, power: 6, skill: 'investigacion', prod: { food: 4 }, cons: { water: 1 },
    req: [{ built: ['purificacion'] }, { research: 'hidroponia' }], desc: 'Lámparas de cultivo y bandejas.', fn: 'Comida fresca. Reduce la apatía.', benefit: '+4 raciones/h por trabajador' },
  armeria: { n: 'Armería', w: 2, vis: 'armory', unique: true, cost: { mat: 60 }, time: 3, slots: 1, power: 1, skill: 'combate', prod: { ammo: 3 }, cons: { mat: 1 },
    req: [{ built: ['taller'] }], desc: 'Armeros y cajas de munición.', fn: 'Recarga munición a partir de materiales.', benefit: '+3 munición/h (consume 1 material)' },
  gimnasio: { n: 'Sala de entrenamiento', w: 2, vis: 'gym', cost: { mat: 45 }, time: 2, slots: 1, power: 1, skill: 'combate', calm: 2,
    req: [{ research: 'estructuras' }, { pop: 8 }], desc: 'Saco, pesas y muñeco de prácticas.', fn: 'Reduce el estrés de todos y entrena combate.', benefit: '−2 estrés/h en la comunidad con instructor' },
  planta: { n: 'Planta eléctrica', w: 4, vis: 'power', cost: { mat: 140 }, time: 6, slots: 2, power: -35, skill: 'ingenieria', staffBoost: true,
    req: [{ item: 'componentes', qty: 2 }, { research: 'redes' }], desc: 'Generadores industriales y cuadro de control.', fn: 'Electricidad a gran escala.', benefit: '35 kW', upgrade: '+40 % por nivel' },
  biblioteca: { n: 'Biblioteca y documentación', w: 3, vis: 'library', unique: true, cost: { mat: 50 }, time: 3, slots: 1, power: 1, skill: 'investigacion', prod: { research: 1 },
    desc: 'Libros, mapas y archivo de objetos.', fn: 'Investigación y memoria de la comunidad.', benefit: '+1 investigación/h por trabajador' },
  ascensor: { n: 'Ascensor', w: 1, vis: 'elevator', connector: 'elevator', cost: { mat: 40 }, time: 2, power: 2,
    req: [{ item: 'motor', qty: 1, once: true }], desc: 'Cabina de carga con motor.', fn: 'Conecta niveles; los habitantes se desplazan mucho más rápido.', benefit: 'Desplazamiento vertical ×3' },
  // Nivel 4 — Desarrollo
  laboratorio: { n: 'Laboratorio científico', w: 3, vis: 'lab', unique: true, cost: { mat: 120 }, time: 5, slots: 1, power: 8, skill: 'medicina', prod: { med: 0.5, research: 1 },
    req: [{ research: 'virologia' }, { item: 'equipo', qty: 1 }], desc: 'Celda de contención y campana de gases.', fn: 'Sintetiza medicamentos y estudia el virus.', benefit: '+0,5 medicamentos y +1 investigación/h' },
  comunicaciones: { n: 'Comunicaciones', w: 3, vis: 'radio', unique: true, cost: { mat: 80 }, time: 4, slots: 1, power: 5, skill: 'liderazgo', prod: { research: 0.5 }, req: [{ item: 'antena', qty: 1 }], desc: 'Radios, osciloscopio y mapa.', fn: 'Escucha frecuencias: más llegadas y misiones lejanas.', benefit: 'Llegadas más frecuentes y la misión principal' },
  investigacion: { n: 'Centro de investigación', w: 3, vis: 'research', unique: true, cost: { mat: 100 }, time: 4, slots: 2, power: 6, skill: 'investigacion', prod: { research: 2 }, req: [{ built: ['biblioteca'] }, { research: 'redes' }], desc: 'Pizarras, computadoras y servidores.', fn: 'Investigación avanzada.', benefit: '+2 investigación/h por trabajador' },
  ventilacion: { n: 'Ventilación y filtros', w: 2, vis: 'vent', cost: { mat: 70 }, time: 3, slots: 1, power: 5, skill: 'ingenieria', air: 14,
    req: [{ research: 'filtros' }], desc: 'Ventilador industrial y filtros.', fn: 'Aire respirable para comunidades grandes.', benefit: 'Aire para 14 personas (por unidad)' },
  reuniones: { n: 'Sala de reuniones', w: 3, vis: 'meeting', unique: true, cost: { mat: 60 }, time: 3, power: 1,
    req: [{ pop: 8 }], desc: 'Mesa larga y el Muro de los Ausentes.', fn: 'Asambleas y duelo: estabiliza la moral.', benefit: 'Moral + y menos estrés tras una muerte' },
  // Nivel 5 — Expansión
  almacen_g: { n: 'Gran almacén', w: 4, maxW: 6, vis: 'storage', cost: { mat: 150 }, time: 5, power: 2, store: 600,
    req: [{ built: ['almacen_s'] }, { research: 'estructuras' }], desc: 'Cámara fría y estanterías industriales.', fn: 'Infraestructura de gran capacidad.', benefit: '+600 de capacidad' },
  baterias: { n: 'Banco de baterías', w: 3, vis: 'battery', cost: { mat: 160 }, time: 5, power: -20,
    req: [{ built: ['planta'] }, { research: 'baterias' }], desc: 'Baterías de litio recuperadas.', fn: 'Estabiliza la red eléctrica.', benefit: '+20 kW sin personal' },
  defensa: { n: 'Puesto de defensa', w: 2, vis: 'defense', unique: true, cost: { mat: 130, ammo: 60 }, time: 5, slots: 2, power: 4, skill: 'combate', req: [{ research: 'defensa' }, { built: ['armeria'] }], desc: 'Cámaras térmicas, torreta y sacos terreros en superficie.', fn: 'Sistema de defensa complejo.', benefit: 'Más tiempo de reacción en las llegadas y misiones más seguras' }
};
BK.ORDER = Object.keys(BK.CATALOG).filter((k) => k !== 'entrada');
BK.TIER = { mult: [1, 1.4, 1.8], costMult: [0, 0.8, 1.4], timeMult: [0, 1, 1.5], level: [0, 1, 3] };
BK.EXCAVATE = { mat: 6, deepMat: 12, hours: 0.75 };

/* ---------- Obras simultáneas ----------
   Dependen de la infraestructura (talleres operativos y Centro de mando III) y del nivel IV del refugio. */
BK.PARALLEL = (S) => {
  if (!S) return 1;
  const talleres = S.rooms.filter((r) => r.type === 'taller' && r.state === 'ok').length;
  return 1 + Math.min(2, talleres) + (S.rooms.some((r) => r.type === 'mando' && r.tier >= 3 && r.state === 'ok') ? 1 : 0) + ((S.level || 1) >= 4 ? 1 : 0);
};
BK.TIER_REQ = [null, null, [{ built: ['taller'] }, { shelter: 3 }]];   // requisito extra para mejorar a nivel II / III

/* ---------- Nivel del refugio ----------
   La progresión general del refugio. Cada nivel se gana cumpliendo hitos reales (gente, salas operativas,
   mejoras, investigación) y pagando una obra de consolidación. Desbloquea instalaciones (campo «slv» de
   cada sala, ver SHELTER_UNLOCK) y capacidades. La campaña sigue mandando en la historia. */
BK.SHELTER = [
  null,
  { n: 'Búnker improvisado', d: 'Un búnker a medio terminar: frío, oscuro y con lo justo para pasar la noche.',
    gives: ['Salas básicas: mando, dormitorios provisionales, almacén, pozo, generador, cocina, comedor, enfermería y taller', 'Mejoras de sala hasta el nivel II'] },
  { n: 'Refugio estable', d: 'Las paredes aguantan, hay turnos y comida caliente. Ya no se vive al día.',
    req: [{ pop: 6 }, { roomsOk: 6 }, { tierCount: [2, 1] }], cost: { mat: 120 }, hours: 8,
    gives: ['Purificación de agua, esclusa, dormitorios de verdad, invernadero, armería, sala de entrenamiento, biblioteca y sala de reuniones'] },
  { n: 'Comunidad organizada', d: 'Hay normas, oficios y gente que enseña a otra gente. El refugio funciona sin ti.',
    req: [{ pop: 9 }, { roomsOk: 10 }, { researchCount: 3 }, { tierCount: [2, 3] }], cost: { mat: 260 }, hours: 12,
    gives: ['Planta eléctrica, ascensor, laboratorio, comunicaciones, centro de investigación, ventilación y gran almacén', 'Mejoras de sala hasta el nivel III'] },
  { n: 'Fortaleza subterránea', d: 'Un lugar del que otros hablan por la radio. Se puede defender y se puede crecer.',
    req: [{ pop: 12 }, { roomsOk: 15 }, { researchCount: 6 }, { tierCount: [3, 2] }], cost: { mat: 420, ammo: 40 }, hours: 16,
    gives: ['Banco de baterías y puesto de defensa', '+1 obra simultánea'] }
];
BK.SHELTER_UNLOCK = {
  purificacion: 2, esclusa: 2, dormitorio: 2, invernadero: 2, armeria: 2, gimnasio: 2, biblioteca: 2, reuniones: 2,
  planta: 3, ascensor: 3, laboratorio: 3, comunicaciones: 3, investigacion: 3, ventilacion: 3, almacen_g: 3,
  baterias: 4, defensa: 4
};
for (const [k, v] of Object.entries(BK.SHELTER_UNLOCK)) BK.CATALOG[k].slv = v;

/* ---------- Investigación ----------
   req: condiciones previas (otras investigaciones o infraestructura). hidden: solo aparece si se cumple «show». */
BK.RESEARCH = {
  filtros: { n: 'Filtros de carbón activo', pts: 15, d: 'Desbloquea la Purificación de agua y la Ventilación.' },
  estructuras: { n: 'Refuerzo estructural', pts: 20, d: 'Dormitorios grandes, gran almacén y sala de entrenamiento.' },
  medicina: { n: 'Medicina de campaña', pts: 20, d: 'Permite la Enfermería aunque nadie del refugio sea sanitario.' },
  hidroponia: { n: 'Hidroponía', pts: 30, req: [{ research: 'filtros' }], d: 'Necesaria para el Invernadero.' },
  perforacion: { n: 'Perforación profunda', pts: 35, req: [{ research: 'estructuras' }], d: 'Permite excavar los niveles 4, 5 y 6.' },
  redes: { n: 'Red eléctrica reforzada', pts: 40, req: [{ built: ['taller'] }], d: 'Planta eléctrica y Centro de investigación.' },
  virologia: { n: 'Virología básica', pts: 60, req: [{ research: 'medicina' }, { built: ['biblioteca'] }], d: 'Necesaria para el Laboratorio.' },
  baterias: { n: 'Almacenamiento de energía', pts: 80, req: [{ research: 'redes' }], d: 'Necesaria para el Banco de baterías.' },
  defensa: { n: 'Defensas de superficie', pts: 90, req: [{ built: ['armeria'] }], d: 'Necesaria para el Puesto de defensa.' }
};

/* ---------- Expediciones ----------
   Salidas al exterior a por recursos y objetos. Son gestión, no campaña: la campaña puede usarlas como objetivo.
   req: condiciones · place: lugar del mapa que se descubre · rew: botín si sale bien. */
BK.EXPEDITIONS = [
  { id: 'gasolinera', n: 'Gasolinera de la Ruta 32', region: 'Bajo Altomira', place: 'gasolinera', hours: 3, risk: 1, team: [1, 3],
    d: 'Una gasolinera saqueada a media hora a pie. Puede quedar comida en el almacén y chatarra en el taller.', rew: { mat: 60, food: 25 } },
  { id: 'chatarra', n: 'Rebuscar en Alcarria Vieja', region: 'Bajo Altomira', place: 'alcaniz', hours: 4, risk: 1, team: [1, 3], repeat: true,
    req: [{ expedition: 'gasolinera' }], d: 'Recolección por los barrios del sur. Repetible.', rew: { mat: 40, food: 12 } },
  { id: 'caspe', n: 'Polígono industrial de Puente Caspio', region: 'Altomira', place: 'caspe', hours: 6, risk: 2, team: [2, 4],
    req: [{ built: ['taller'] }], d: 'Naves industriales con maquinaria intacta. Corredores en la zona. Hacen falta herramientas para desmontar.', rew: { mat: 90, items: { componentes: 2 } } },
  { id: 'instituto', n: 'Instituto de Alcarria Vieja', region: 'Bajo Altomira', place: 'alcaniz', hours: 5, risk: 2, team: [2, 4],
    req: [{ expedition: 'chatarra' }], d: 'El laboratorio de ciencias quedó cerrado con llave.', rew: { med: 6, research: 10, items: { equipo: 1 } } },
  { id: 'desguace', n: 'Desguace de la carretera de Peñalba', region: 'Altomira', place: 'desguace', hours: 6, risk: 2, team: [2, 4],
    req: [{ built: ['taller'] }, { pop: 7 }], d: 'Un desguace con montacargas y grúas. Ideal para un motor de ascensor.', rew: { mat: 70, items: { motor: 1 } } },
  { id: 'repetidor', n: 'Repetidor de la sierra', region: 'Altomira', place: 'repetidor', hours: 8, risk: 3, team: [2, 4],
    req: [{ built: ['armeria'] }], d: 'Un repetidor en lo alto de la sierra. Susurrantes en el bosque: conviene ir armados.', rew: { items: { antena: 1 }, ammo: 30 } },
  { id: 'mequinenza', n: 'Embalse de Las Tejas', region: 'Altomira', place: 'mequinenza', hours: 8, risk: 3, team: [2, 4],
    req: [{ person: 'nadia' }], d: 'Ahogados en el agua. Nadia quiere capturar un espécimen vivo.', rew: { food: 40, med: 4 }, flag: { k7: 'nadia' } }
];
BK.APPROACHES = [{ n: 'Sigilo', m: 6 }, { n: 'Asalto', m: -4, ammo: 30 }, { n: 'Negociar', m: 0 }];

/* ---------- v0.8 · Infectados: variantes y zonas ----------
   El virus Hécate (GDD §9). Se transmite sobre todo por mordidas y por contacto con fluidos infectados.
   Una mordida no transforma al instante: provoca una enfermedad grave (sim-infection.js).
   bite: probabilidad de que una herida causada por esta variante sea una mordida infectada.
   fluid: probabilidad de contagio por fluidos para quien está cerca aunque no salga herido.
   danger: peso en la dificultad de una expedición o de un asalto. sev: gravedad típica de su mordida (1-3). */
BK.VARIANTS = {
  errante: { n: 'Errante', pl: 'Errantes', danger: 1, bite: 0.35, fluid: 0, sev: 1, d: 'Lentos y torpes. Van en grupo y los atrae el ruido. Peligrosos cuando son muchos.' },
  corredor: { n: 'Corredor', pl: 'Corredores', danger: 1.6, bite: 0.5, fluid: 0, sev: 2, d: 'Infectados recientes: rápidos y agresivos, pero se cansan pronto. Cazan mejor de noche.' },
  ahogado: { n: 'Ahogado', pl: 'Ahogados', danger: 1.4, bite: 0.45, fluid: 0.05, sev: 2, d: 'Pasaron mucho tiempo bajo el agua. Hinchados y silenciosos hasta que están encima.' },
  bilis: { n: 'Bilis', pl: 'Bilis', danger: 1.3, bite: 0.25, fluid: 0.18, sev: 3, d: 'Hinchados de fluidos. Al reventar sueltan una nube que contagia a quien la respira o la toca.' },
  susurrante: { n: 'Susurrante', pl: 'Susurrantes', danger: 1.8, bite: 0.45, fluid: 0, sev: 2, d: 'Imitan voces humanas para atraer a sus presas. Rara vez se ven antes de atacar.' }
};
/* dens: densidad de infectados (1 = relativamente seguro · 5 = territorio extremadamente peligroso).
   mix: proporción de variantes. Las expediciones repetidas agitan la zona (S.zones) y la vuelven más peligrosa. */
BK.ZONES = {
  refugio: { dens: 1, mix: { errante: 8, corredor: 1 }, d: 'Alrededores del búnker. Errantes sueltos; el ruido del refugio atrae más.' },
  gasolinera: { dens: 1, mix: { errante: 9, corredor: 1 }, d: 'Campo abierto y poca gente antes del brote: zona relativamente tranquila.' },
  alcaniz: { dens: 3, mix: { errante: 6, corredor: 2, bilis: 2 }, d: 'Pueblo con muchas casas cerradas. Bilis en los sótanos.' },
  caspe: { dens: 3, mix: { corredor: 6, errante: 4 }, d: 'Naves industriales. Los corredores se refugian dentro durante el día.' },
  desguace: { dens: 2, mix: { errante: 7, bilis: 3 }, d: 'Chatarra y charcos de aceite. Pocos, pero escondidos.' },
  repetidor: { dens: 4, mix: { susurrante: 5, errante: 3, corredor: 2 }, d: 'Bosque cerrado en la sierra. Se oyen voces donde no hay nadie.' },
  mequinenza: { dens: 5, mix: { ahogado: 7, errante: 3 }, d: 'Orillas del embalse. Ahogados bajo la superficie: territorio extremadamente peligroso.' }
};
BK.DENS_TXT = ['', 'Baja', 'Moderada', 'Alta', 'Muy alta', 'Extrema'];
/* ruido del refugio: atrae a los infectados de la superficie (más asaltos y más fuertes) */
BK.NOISE = { generador: 1.2, planta: 1.6, taller: 0.8, armeria: 0.6, gimnasio: 0.5, defensa: 0.4, perPerson: 0.15 };
/* infección: crecimiento de la carga viral por hora según la gravedad, y etapas */
BK.INFECTION = { grow: [0, 1.1, 1.6, 2.3], stages: [[0, 'Incubación'], [25, 'Síntomas'], [60, 'Grave'], [85, 'Crisis']], medPerHour: 0.2 };

/* ---------- Lugares del mapa (coordenadas lon/lat) ---------- */
BK.MAP_PLACES = {
  refugio: { n: 'Refugio', p: [-.13, 41.05], k: 'home', known: true, o: [-52, 14] },
  gasolinera: { n: 'Gasolinera Ruta 32', p: [-.05, 41.12], o: [2, -8] },
  alcaniz: { n: 'Alcarria Vieja', p: [-.13, 41.0], o: [6, 14] },
  caspe: { n: 'Puente Caspio', p: [-.04, 41.23] },
  desguace: { n: 'Desguace', p: [-.6, 40.75] },
  repetidor: { n: 'Repetidor', p: [-.45, 40.9] },
  mequinenza: { n: 'Las Tejas', p: [.3, 41.37] },
  zaragoza: { n: 'San Lorenzo del Talamí', p: [-.88, 41.65] },
  teruel: { n: 'Peñalba', p: [-1.1, 40.34] },
  lleida: { n: 'Montserrat del Norte', p: [.62, 41.62] }
};

/* ---------- Amenazas al refugio (sistema, no campaña) ---------- */
BK.THREAT = { start: 1, perDay: 0.15, firstDay: 3, nightChance: 0.05 };

/* ---------- Supervivientes iniciales y llegadas ---------- */
BK.START = {
  time: 8 * 60, // día 1, 08:00
  res: { food: 80, water: 60, mat: 180, med: 6, ammo: 40 },
  people: ['tomasz', 'lucia', 'mateo', 'ramiro', 'yusuf', 'irene'], // Irene, fundadora desde el inicio (decisión de Gerardo, 15/12/2026)
  jobs: { tomasz: 'generador', lucia: 'mando' },
  // [tipo, nivel, columna]
  rooms: [['entrada', 0, 1], ['escalera', 1, 1], ['mando', 0, 2], ['dorm_prov', 0, 5], ['generador', 0, 7]],
  dug: [[0, 9], [0, 10], [0, 11], [0, 12], [1, 2], [1, 3], [1, 4], [1, 5]]
};

/* Nuevas personas (grupo de la puerta norte) */
BK.PEOPLE.push(
  { id: 'marta', name: 'Marta', surname: 'Ibáñez', age: 38, gender: 'Mujer', nat: 'Valdoriana', origin: 'Puente Caspio, Valdoria', job: 'Maestra (según ella)', role: 'Recién llegada', importance: 'Recurrente',
    look: { skin: '#dcae8e', hair: '#3a2418', hs: 'long', shirt: '#6a5048', pants: '#33302c', acc: [] }, psych: 'Alerta', status: 'Protege a Noa', skills: { combate: 3, inteligencia: 7, liderazgo: 6, medicina: 2, ingenieria: 2, negociacion: 8, exploracion: 4, investigacion: 4 } },
  { id: 'noa', name: 'Noa', surname: 'Ibáñez', age: 9, gender: 'Niña', nat: 'Valdoriana', origin: 'Puente Caspio, Valdoria', job: 'Niña', role: 'Menor', importance: 'Secundario', child: true,
    look: { skin: '#e5b998', hair: '#3a2418', hs: 'ponytail', shirt: '#b0703a', pants: '#3a3540', acc: [] }, psych: 'Asustada', status: 'Con su radio de juguete', skills: { combate: 0, inteligencia: 5, liderazgo: 0, medicina: 0, ingenieria: 0, negociacion: 2, exploracion: 1, investigacion: 1 } },
  { id: 'bilal', name: 'Bilal', surname: 'Nasser', age: 45, gender: 'Hombre', nat: 'Libanesa', origin: 'Beirut · San Lorenzo del Talamí', job: 'Taxista', role: 'Recién llegado', importance: 'Secundario',
    look: { skin: '#a97a58', hair: '#1a1a1a', hs: 'buzz', shirt: '#3c4a52', pants: '#2a2a2a', acc: ['beard'] }, psych: 'Dolorido', status: 'Herida de bala', skills: { combate: 5, inteligencia: 5, liderazgo: 4, medicina: 2, ingenieria: 4, negociacion: 6, exploracion: 7, investigacion: 2 } },
  { id: 'chico', name: 'El chico', surname: '', age: 17, gender: 'Hombre', nat: '¿?', origin: '¿?', job: '¿?', role: 'Recién llegado', importance: 'Secundario',
    look: { skin: '#d0a080', hair: '#111', hs: 'hood', shirt: '#2f3a2f', pants: '#252a25', acc: [] }, psych: 'Mudo', status: 'No habla', skills: { combate: 6, inteligencia: 6, liderazgo: 1, medicina: 1, ingenieria: 3, negociacion: 1, exploracion: 8, investigacion: 2 } }
);

/* ---------- Conversaciones espontáneas ---------- */
BK.CHATTER = [
  { who: ['ramiro', 'diego'], lines: [['ramiro', 'La llave de la armería se queda conmigo.'], ['diego', '¿Y quién te ha nombrado sheriff?'], ['ramiro', 'El director.'], ['diego', 'El director no está aquí abajo con nosotros.']] },
  { who: ['oscar', 'vale'], lines: [['oscar', 'Mañana salgo a rebuscar.'], ['vale', 'Vuelve. Es una orden.'], ['oscar', '¿Desde cuándo das órdenes?'], ['vale', 'Desde ahora.']] },
  { who: ['yusuf', 'samira'], lines: [['yusuf', 'Comino, hija. Sin comino no hay alma.'], ['samira', 'No queda comino, papá.']] },
  { who: ['lucia', 'mateo'], lines: [['lucia', 'Mateo, ¿qué dibujas?'], ['mateo', 'Nada.'], ['lucia', '¿Me lo enseñas luego?']] },
  { who: ['irene', 'tomasz'], lines: [['tomasz', '¿Tampoco duermes?'], ['irene', 'Juega. Te toca mover.']] },
  { who: ['irene', 'nadia'], lines: [['nadia', 'Yo te he visto antes. En San Lorenzo del Talamí.'], ['irene', 'Te equivocas.']] },
  { who: ['tomasz', 'mateo'], lines: [['tomasz', 'Así no, muchacho. Suelda despacio.'], ['mateo', '¿Así?'], ['tomasz', 'Mejor.']] },
  { who: ['hana'], lines: [['hana', 'Ganbatte, pequeñas. Crezcan.']] },
  { who: ['raul'], lines: [['raul', '…¿Oyeron eso? Viene de abajo.']] }
];
BK.SMALLTALK = ['¿Cuánta agua nos queda?', 'Esta noche me toca guardia.', 'Extraño el sol.', 'Hay que excavar más.', 'Ese generador hace un ruido raro.', 'Necesitamos más camas.', 'Hoy soñé con el mar.', '¿Alguien vio mis lentes?'];
}
