/* Países jugables. Añadir uno: una fila aquí y sus provincias en provincias.js.
   dev = niveles iniciales de economía, ejército, tecnología, infraestructura y diplomacia. */
const C = (id, name, color, personality, troops, money, res, dev, rivals, friends, motto, blurb) => ({
  id, name, color, personality, troops, money, res,
  dev: { eco: dev[0], mil: dev[1], tec: dev[2], inf: dev[3], dip: dev[4] },
  rivals, friends, motto, blurb
});

export const COUNTRY_LIST = [
  C('MEX', 'México', '#0b8a63', 'comercial', 28, 40, 14, [1, 1, 1, 0, 1], ['GTM'], ['CUB'],
    'Ahorita lo resolvemos.', 'Economía enorme, frontera larga y una definición flexible de la palabra «ahorita». Nadie sabe si eso es una amenaza o un plazo.'),
  C('GTM', 'Guatemala', '#35c3b4', 'defensiva', 17, 20, 8, [0, 2, 0, 1, 1], ['MEX'], ['SLV', 'HND'],
    'Tierra de volcanes, y ninguno pide permiso.', 'Rodeada de montañas y de vecinos. Su diplomacia es como su café: cargada y servida temprano.'),
  C('SLV', 'El Salvador', '#2f5fd0', 'militarista', 13, 14, 7, [0, 2, 0, 1, 0], ['HND'], ['GTM'],
    'Pequeño, compacto y con prisa.', 'El país más chico del tablero continental. Se cruza en una mañana, siempre que uno venga invitado.'),
  C('HND', 'Honduras', '#7fd0ea', 'oportunista', 12, 13, 8, [0, 1, 0, 0, 1], ['SLV'], ['GTM', 'NIC'],
    'Cinco estrellas, según la bandera.', 'Tres vecinos, dos mares y mucha paciencia. Espera el momento en que los demás se distraigan.'),
  C('NIC', 'Nicaragua', '#7d5bd6', 'aislacionista', 15, 18, 9, [0, 2, 0, 1, 0], ['CRI'], ['CUB', 'VEN'],
    'Lagos, volcanes y el teléfono descolgado.', 'Lleva dos siglos con el plano de un canal en el cajón. Cualquier día lo abre.'),
  C('CRI', 'Costa Rica', '#f2705c', 'diplomatica', 8, 18, 6, [1, 0, 1, 0, 2], ['NIC'], ['PAN', 'URY'],
    'Pura vida, poca infantería.', 'Cambió los cuarteles por escuelas y le salió bien. En este tablero, eso es audacia o temeridad.'),
  C('PAN', 'Panamá', '#f4a3c4', 'comercial', 9, 24, 6, [2, 0, 0, 1, 1], [], ['CRI', 'COL'],
    'Puente del mundo, corazón del peaje.', 'Tiene un canal. Los demás tienen que hacer fila.'),
  C('CUB', 'Cuba', '#c4342d', 'defensiva', 14, 10, 9, [0, 2, 1, 0, 0], [], ['VEN', 'NIC', 'MEX'],
    'Resolver también es una industria pesada.', 'Una isla con más médicos que repuestos. Desembarcar en ella siempre pareció más fácil en el plano.'),
  C('HTI', 'Haití', '#4a49b8', 'defensiva', 13, 13, 7, [0, 1, 0, 0, 1], ['DOM'], ['CUB', 'VEN'],
    'Primeros en ser libres. Llevamos ventaja.', 'La primera república independiente de América Latina derrotó a Napoleón. No se impresiona fácilmente.'),
  C('DOM', 'República Dominicana', '#f28a2e', 'comercial', 14, 22, 7, [1, 1, 0, 1, 1], ['HTI'], ['PAN'],
    'Todo incluido, menos la rendición.', 'Turismo, béisbol y música a un volumen que ya cuenta como guerra electrónica.'),
  C('COL', 'Colombia', '#f6c42c', 'oportunista', 24, 24, 12, [1, 1, 0, 0, 0], ['VEN', 'NIC'], ['PAN', 'PER'],
    'El riesgo es que te quieras quedar.', 'Dos océanos, tres cordilleras y ninguna carretera recta. Conquistarla exige, sobre todo, frenos nuevos.'),
  C('VEN', 'Venezuela', '#8f2f52', 'expansionista', 28, 30, 18, [0, 2, 0, 0, 1], ['COL'], ['CUB', 'NIC', 'BOL'],
    'Sobra petróleo. Lo demás se conversa.', 'Reservas gigantes y presupuesto en suspenso. Llena el tanque de cualquiera, si se queda a escuchar el discurso.'),
  C('ECU', 'Ecuador', '#8aa52a', 'diplomatica', 15, 18, 9, [0, 0, 1, 1, 1], ['PER'], ['CHL', 'COL'],
    'En la mitad del mundo y de todos los líos.', 'Tiene costa, sierra y selva a tres horas de distancia. Los invasores suelen traer la ropa equivocada.'),
  C('PER', 'Perú', '#c2417c', 'tecnologica', 22, 24, 13, [1, 1, 0, 0, 1], ['ECU', 'CHL'], ['BOL', 'COL'],
    'El ceviche no se negocia.', 'Un imperio logístico desde hace quinientos años. Cambia de gabinete más rápido que de menú.'),
  C('BOL', 'Bolivia', '#b98a1c', 'expansionista', 18, 18, 13, [0, 1, 0, 0, 1], ['CHL'], ['PER', 'VEN', 'ARG'],
    'La Armada está lista. Falta el mar.', 'Litio, gas y una marina que entrena en el Titicaca. Tiene un pendiente con el océano y muy buena memoria.'),
  C('BRA', 'Brasil', '#5fbf4a', 'expansionista', 32, 36, 20, [1, 1, 1, 0, 0], ['ARG'], ['URY'],
    'O maior do mundo, según fuentes locales.', 'Un continente dentro de otro. Cuando despierta tiemblan diez fronteras; cuando juega la selección, descansan todas.'),
  C('PRY', 'Paraguay', '#e25fa0', 'aislacionista', 17, 18, 10, [0, 2, 0, 1, 1], [], ['URY', 'BOL'],
    'Tranquilo, con tereré y con represa.', 'Exporta electricidad y discreción. Ya se enfrentó a tres vecinos a la vez: no lo recomienda, pero sabe cómo es.'),
  C('URY', 'Uruguay', '#a99be8', 'diplomatica', 13, 20, 8, [1, 1, 1, 1, 1], [], ['PRY', 'CRI', 'CHL'],
    'Tres millones de personas y ningún apuro.', 'Vive entre dos gigantes con un termo bajo el brazo. Lo subestiman desde 1950.'),
  C('ARG', 'Argentina', '#6fb7ee', 'oportunista', 25, 27, 15, [1, 1, 1, 0, 1], ['BRA'], ['BOL', 'URY'],
    'Condenados al éxito, con recurso de apelación.', 'Le sobran talento, carne y economistas. Cada inversor llega enamorado y se va con una anécdota.'),
  C('CHL', 'Chile', '#e4502f', 'tecnologica', 22, 30, 13, [1, 1, 1, 1, 1], ['BOL'], ['ECU', 'URY'],
    'Largo, angosto y al día con los papeles.', 'Cobre, orden y temblores. Defender cuatro mil kilómetros de costa exige ser ordenado hasta para el pánico.')
];
export const COUNTRIES = Object.fromEntries(COUNTRY_LIST.map(c => [c.id, c]));
export const COUNTRY_IDS = COUNTRY_LIST.map(c => c.id);
