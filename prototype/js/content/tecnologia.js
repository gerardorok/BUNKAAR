/* BUNKAAR · Árbol tecnológico (v0.10)
   Ocho ramas (encargo §9). Las nueve investigaciones de versiones anteriores se conservan con su id,
   su nombre y lo que desbloquean; se les asigna rama y, en algunos casos, un efecto extra.
   Campos: br rama · t escalón (1–4) · pts coste base · req condiciones · excl grupo de especialización
   (investigar una opción cierra la otra para siempre) · fx efectos (ver BK.FX_TXT) · recipe receta que abre · d texto. */
(function () {
'use strict';

BK.BRANCHES = {
  med: { n: 'Medicina', c: '#e26a6a', icon: 'med' },
  agr: { n: 'Agricultura', c: '#7fbf5a', icon: 'food' },
  con: { n: 'Construcción', c: '#d9a654', icon: 'hammer' },
  ene: { n: 'Energía', c: '#f2d14b', icon: 'power' },
  fab: { n: 'Fabricación', c: '#c98a5a', icon: 'mat' },
  def: { n: 'Defensa', c: '#b05a4a', icon: 'ammo' },
  tec: { n: 'Tecnología', c: '#5ab5d9', icon: 'globe' },
  sci: { n: 'Investigación científica', c: '#a58ae0', icon: 'flask' }
};

const OLD = BK.RESEARCH; // las nueve de siempre (config.js)
const keep = (id, o) => ({ ...OLD[id], ...o });

BK.RESEARCH = {
  /* ---------- Medicina ---------- */
  medicina: keep('medicina', { br: 'med', t: 1, fx: { heal: 0.5 } }),
  triaje: { br: 'med', t: 2, n: 'Triaje y sutura', pts: 45, req: [{ research: 'medicina' }], fx: { heal: 1, expDeath: 0.2 }, d: 'Clasificar heridos y cerrar heridas a tiempo.' },
  virologia: keep('virologia', { br: 'med', t: 2, fx: { infCare: 0.3 } }),
  trauma: { br: 'med', t: 3, n: 'Cirugía de trauma', pts: 120, excl: 'med', req: [{ research: 'triaje' }], fx: { heal: 1.5, expDeath: 0.35 }, d: 'Especialización: salvar a quien vuelve destrozado.' },
  preventiva: { br: 'med', t: 3, n: 'Medicina preventiva', pts: 120, excl: 'med', req: [{ research: 'virologia' }], fx: { infRisk: 0.25, infCare: 0.4 }, d: 'Especialización: protocolos para que la infección no entre.' },
  uci: { br: 'med', t: 4, n: 'Cuidados intensivos', pts: 220, req: [{ any: [{ research: 'trauma' }, { research: 'preventiva' }] }, { built: ['enfermeria'] }], fx: { heal: 1, infCare: 0.6 }, d: 'Monitores, oxígeno y turnos de noche en la Enfermería.' },

  /* ---------- Agricultura ---------- */
  filtros: keep('filtros', { br: 'agr', t: 1 }),
  hidroponia: keep('hidroponia', { br: 'agr', t: 2 }),
  compost: { br: 'agr', t: 2, n: 'Compostaje y aguas grises', pts: 45, req: [{ research: 'filtros' }], fx: { 'need.water': 0.1, 'prod.food': 0.1 }, d: 'Nada se tira: restos para abono, agua reutilizada.' },
  conservas: { br: 'agr', t: 2, n: 'Conservación de alimentos', pts: 55, req: [{ research: 'compost' }], fx: { 'need.food': 0.1 }, d: 'Salazón, secado y envasado al vacío.' },
  intensivo: { br: 'agr', t: 3, n: 'Cultivo intensivo', pts: 120, excl: 'agr', req: [{ research: 'hidroponia' }], fx: { 'prod.food': 0.35, 'need.water': -0.05 }, d: 'Especialización: máxima cosecha, más agua.' },
  huerto: { br: 'agr', t: 3, n: 'Huerto comunitario', pts: 120, excl: 'agr', req: [{ research: 'hidroponia' }], fx: { 'prod.food': 0.15, moral: 5, stress: 0.2 }, d: 'Especialización: cultivar juntos también cura.' },
  semillas: { br: 'agr', t: 4, n: 'Banco de semillas', pts: 220, req: [{ any: [{ research: 'intensivo' }, { research: 'huerto' }] }, { expedition: 'loc_lab_semillas' }], fx: { 'prod.food': 0.2, 'need.food': 0.1 }, d: 'Variedades resistentes del laboratorio del Talamí.' },

  /* ---------- Construcción ---------- */
  estructuras: keep('estructuras', { br: 'con', t: 1 }),
  perforacion: keep('perforacion', { br: 'con', t: 2 }),
  andamios: { br: 'con', t: 2, n: 'Andamiaje modular', pts: 50, req: [{ research: 'estructuras' }], fx: { buildSpeed: 0.25 }, d: 'Piezas que se montan y desmontan sin soldar.' },
  cuadrillas: { br: 'con', t: 3, n: 'Cuadrillas rápidas', pts: 120, excl: 'con', req: [{ research: 'andamios' }], fx: { parallel: 1, buildSpeed: 0.15 }, d: 'Especialización: más obras a la vez.' },
  solida: { br: 'con', t: 3, n: 'Obra sólida', pts: 120, excl: 'con', req: [{ research: 'andamios' }], fx: { digCost: 0.3, cap: 0.25 }, d: 'Especialización: excavar mejor y almacenar más.' },
  subterranea: { br: 'con', t: 4, n: 'Ingeniería subterránea', pts: 220, req: [{ any: [{ research: 'cuadrillas' }, { research: 'solida' }] }, { research: 'perforacion' }], fx: { buildSpeed: 0.3, digCost: 0.2, air: 4 }, d: 'Galerías ventiladas y obras más rápidas.' },

  /* ---------- Energía ---------- */
  aislamiento: { br: 'ene', t: 1, n: 'Aislamiento térmico', pts: 30, fx: { powerUse: 0.1 }, d: 'Menos calor perdido, menos consumo.' },
  redes: keep('redes', { br: 'ene', t: 2 }),
  baterias: keep('baterias', { br: 'ene', t: 2 }),
  solar: { br: 'ene', t: 3, n: 'Paneles solares', pts: 130, excl: 'ene', req: [{ research: 'redes' }], fx: { powerFlat: 12 }, d: 'Especialización: energía silenciosa desde la superficie, sin personal.' },
  biomasa: { br: 'ene', t: 3, n: 'Generador de biomasa', pts: 130, excl: 'ene', req: [{ research: 'redes' }], fx: { power: 0.3, noise: -0.3 }, d: 'Especialización: más potencia, pero hace ruido.' },
  redint: { br: 'ene', t: 4, n: 'Red inteligente', pts: 240, req: [{ any: [{ research: 'solar' }, { research: 'biomasa' }] }, { research: 'baterias' }], fx: { powerUse: 0.15, power: 0.1 }, d: 'Cada sala recibe solo la energía que usa.' },

  /* ---------- Fabricación ---------- */
  reciclaje: { br: 'fab', t: 1, n: 'Reciclaje de chatarra', pts: 30, req: [{ built: ['taller'] }], fx: { 'prod.mat': 0.25 }, d: 'Aprovechar lo que otros tiran.' },
  recarga: { br: 'fab', t: 2, n: 'Recarga de munición', pts: 45, req: [{ built: ['armeria'] }], fx: { 'prod.ammo': 0.4 }, recipe: 'municion', d: 'Vainas recuperadas, pólvora y plomo.' },
  piezas: { br: 'fab', t: 2, n: 'Fabricación de componentes', pts: 70, req: [{ research: 'reciclaje' }], recipe: 'componentes', d: 'Bobinas, rodamientos y cuadros eléctricos hechos en el taller.' },
  armas: { br: 'fab', t: 3, n: 'Línea de armas', pts: 130, excl: 'fab', req: [{ research: 'recarga' }], fx: { def: 6, expOdds: 4 }, d: 'Especialización: armas mejores para quien sale y quien se queda.' },
  herramientas: { br: 'fab', t: 3, n: 'Línea de herramientas', pts: 130, excl: 'fab', req: [{ research: 'piezas' }], fx: { buildSpeed: 0.2, vehWear: 0.4, 'prod.mat': 0.15 }, d: 'Especialización: herramientas para obras y vehículos.' },
  biodiesel: { br: 'fab', t: 4, n: 'Destilería de biodiésel', pts: 220, req: [{ any: [{ research: 'armas' }, { research: 'herramientas' }] }], recipe: 'combustible', d: 'Combustible a partir de restos de comida y aceite.' },

  /* ---------- Defensa ---------- */
  barricadas: { br: 'def', t: 1, n: 'Barricadas de superficie', pts: 25, fx: { def: 5 }, d: 'Coches volcados, sacos y alambre.' },
  vigias: { br: 'def', t: 2, n: 'Turnos de vigía', pts: 45, req: [{ research: 'barricadas' }], fx: { def: 4, threat: 0.1 }, d: 'Alguien siempre mira hacia afuera.' },
  defensa: keep('defensa', { br: 'def', t: 2 }),
  fortificacion: { br: 'def', t: 3, n: 'Fortificación', pts: 130, excl: 'def', req: [{ research: 'vigias' }], fx: { defMult: 0.25, fortify: 1 }, d: 'Especialización: resistir. Las salas de superficie aguantan mucho más.' },
  caza: { br: 'def', t: 3, n: 'Escuadras de caza', pts: 130, excl: 'def', req: [{ research: 'vigias' }], fx: { threat: 0.3, expOdds: 5 }, d: 'Especialización: salir a limpiar antes de que vengan.' },
  perimetro: { br: 'def', t: 4, n: 'Perímetro electrificado', pts: 240, req: [{ any: [{ research: 'fortificacion' }, { research: 'caza' }] }, { research: 'defensa' }], fx: { def: 15, powerExtra: 6 }, d: 'Una valla con corriente. Consume 6 kW.' },

  /* ---------- Tecnología ---------- */
  radio: { br: 'tec', t: 1, n: 'Radio de onda corta', pts: 30, fx: { radio: 0.15 }, d: 'Antenas caseras para escuchar más lejos.' },
  mecanica: { br: 'tec', t: 2, n: 'Mecánica de vehículos', pts: 45, req: [{ built: ['taller'] }], fx: { vehWear: 0.4 }, d: 'Motores que duran más con menos.' },
  cartografia: { br: 'tec', t: 2, n: 'Cartografía de Valdoria', pts: 55, req: [{ research: 'radio' }], fx: { expHours: 0.15 }, d: 'Mapas propios con rutas, puentes caídos y atajos.' },
  frecuencias: { br: 'tec', t: 3, n: 'Interceptación de frecuencias', pts: 130, excl: 'tec', req: [{ research: 'radio' }], fx: { newsAll: 1, trade: 0.15 }, d: 'Especialización: saber lo que pasa ahí fuera y negociar con ventaja.' },
  rutas: { br: 'tec', t: 3, n: 'Rutas seguras', pts: 130, excl: 'tec', req: [{ research: 'cartografia' }], fx: { expOdds: 6, expHours: 0.1 }, d: 'Especialización: caminos marcados y refugios de paso.' },
  repetidores: { br: 'tec', t: 4, n: 'Red de repetidores', pts: 220, req: [{ any: [{ research: 'frecuencias' }, { research: 'rutas' }] }, { built: ['comunicaciones'] }], fx: { radio: 0.2, trade: 0.1, expOdds: 3 }, d: 'Repetidores en las sierras: comunicación con media Valdoria.' },

  /* ---------- Investigación científica ---------- */
  metodo: { br: 'sci', t: 1, n: 'Método científico', pts: 25, fx: { 'prod.research': 0.15 }, d: 'Hipótesis, registro y comprobación.' },
  archivo: { br: 'sci', t: 2, n: 'Archivo y documentación', pts: 50, req: [{ built: ['biblioteca'] }], fx: { 'prod.research': 0.15 }, d: 'Todo lo que se sabe, ordenado y a mano.' },
  muestras: { br: 'sci', t: 2, n: 'Análisis de muestras', pts: 70, req: [{ research: 'metodo' }], fx: { infCare: 0.2, 'loot.research': 0.5 }, d: 'Lo que traen de fuera se estudia.' },
  hecate: { br: 'sci', t: 3, n: 'Estudio de Hécate', pts: 140, excl: 'sci', req: [{ research: 'muestras' }, { research: 'virologia' }], fx: { infRisk: 0.2, infCare: 0.4 }, d: 'Especialización: entender cómo avanza la infección.' },
  inversa: { br: 'sci', t: 3, n: 'Ingeniería inversa', pts: 140, excl: 'sci', req: [{ research: 'archivo' }], fx: { expLoot: 0.2, 'prod.mat': 0.1 }, d: 'Especialización: desmontar para aprender a fabricar.' },
  central: { br: 'sci', t: 4, n: 'Laboratorio central', pts: 260, req: [{ any: [{ research: 'hecate' }, { research: 'inversa' }] }, { built: ['investigacion'] }], fx: { 'prod.research': 0.3 }, d: 'Todos los equipos trabajan juntos.' }
};

/* textos de los efectos: [plantilla, es porcentaje] */
BK.FX_TXT = {
  'prod.food': ['Producción de comida', 1], 'prod.water': ['Producción de agua', 1], 'prod.mat': ['Producción de materiales', 1], 'prod.med': ['Producción de medicamentos', 1],
  'prod.ammo': ['Producción de munición', 1], 'prod.research': ['Puntos de investigación', 1], 'need.food': ['Consumo de comida', -1], 'need.water': ['Consumo de agua', -1],
  power: ['Energía producida', 1], powerFlat: ['kW sin personal', 0], powerUse: ['Consumo eléctrico', -1], powerExtra: ['kW de consumo', 0, true],
  cap: ['Capacidad de almacén', 1], buildSpeed: ['Velocidad de obra', 1], digCost: ['Coste de excavar', -1], parallel: ['obra a la vez', 0], air: ['plazas de aire', 0],
  heal: ['curación por hora en la Enfermería', 0], infCare: ['freno a la infección con cuidados', 0], infRisk: ['Riesgo de contagio', -1], expDeath: ['Riesgo de morir en una salida fallida', -1],
  def: ['defensa', 0], defMult: ['Defensa', 1], fortify: ['Las salas de superficie casi nunca caen', 2], threat: ['Crecimiento de la amenaza', -1],
  expOdds: ['% de éxito en expediciones', 0], expLoot: ['Botín de expediciones', 1], 'loot.research': ['Investigación traída de fuera', 1], expHours: ['Duración de los viajes', -1],
  moral: ['moral', 0], stress: ['Estrés diario', -1], noise: ['Ruido del refugio', -1], vehWear: ['Desgaste de la camioneta', -1], trade: ['Valor de tus ofertas al comerciar', 1],
  radio: ['Probabilidad diaria de oír lugares nuevos', 1], newsAll: ['Oyes todas las noticias del exterior', 2]
};

/* recetas de fabricación (una a la vez) */
BK.RECIPES = {
  municion: { n: 'Recargar munición', room: 'armeria', hours: 3, cost: { mat: 20 }, out: { ammo: 15 }, d: '20 materiales → 15 de munición' },
  componentes: { n: 'Fabricar componentes', room: 'taller', hours: 5, cost: { mat: 50 }, out: { items: { componentes: 1 } }, d: '50 materiales → 1 componente industrial' },
  combustible: { n: 'Destilar biodiésel', room: 'taller', hours: 4, cost: { food: 20, water: 10 }, out: { items: { combustible: 3 } }, d: '20 raciones y 10 de agua → 3 de combustible' }
};

/* ---------- dificultad ----------
   Cada parámetro tiene cuatro niveles. Los preajustes eligen un nivel para todos;
   la dificultad personalizada permite mezclarlos. */
BK.DIFF_LEVELS = ['Accesible', 'Normal', 'Dura', 'Extrema'];
BK.DIFF_PARAMS = {
  res: { n: 'Recursos iniciales', v: [1.5, 1, 0.8, 0.6], d: 'Comida, agua, materiales, medicinas y munición del día 1. Solo cuenta al empezar.' },
  need: { n: 'Consumo de comida y agua', v: [0.8, 1, 1.1, 1.25], d: 'Lo que come y bebe cada persona.' },
  threat: { n: 'Infectados y asaltos', v: [0.6, 1, 1.3, 1.7], d: 'Cuánto crece la amenaza y la fuerza de los asaltos nocturnos.' },
  exp: { n: 'Peligro de las expediciones', v: [10, 0, -6, -12], d: 'Puntos de probabilidad de éxito.' },
  loot: { n: 'Botín', v: [1.3, 1, 0.85, 0.7], d: 'Lo que traen las expediciones.' },
  inf: { n: 'Contagio', v: [0.6, 1, 1.25, 1.5], d: 'Probabilidad de que una herida o un contacto contagie.' },
  hostile: { n: 'Comunidades hostiles', v: [0.5, 1, 1.4, 1.8], d: 'Tributos, asaltos y represalias de otras comunidades.' },
  grace: { n: 'Tregua inicial', v: [12, 8, 6, 4], d: 'Días antes de que una comunidad pueda asaltar el refugio.', days: true },
  research: { n: 'Coste de investigar', v: [0.8, 1, 1.15, 1.3], d: 'Puntos que pide cada investigación.' }
};
BK.DIFF_PRESETS = {
  accesible: { n: 'Accesible', lv: 0, d: 'Para conocer la historia y a los personajes. Los errores se perdonan.' },
  normal: { n: 'Normal', lv: 1, d: 'La experiencia prevista: cada decisión pesa.' },
  dura: { n: 'Dura', lv: 2, d: 'Menos margen: recursos escasos, más asaltos y más contagio.' },
  extrema: { n: 'Extrema', lv: 3, d: 'Supervivencia extremadamente exigente. Perder a alguien será habitual.' }
};
})();
