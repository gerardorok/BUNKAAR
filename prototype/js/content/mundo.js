/* BUNKAAR — v0.9 · El mundo exterior: regiones, lugares y comunidades.
   Datos, no reglas (las reglas están en sim-world.js). Todo se puede renombrar o ajustar aquí.
   · Regiones: dentro de Valdoria, alrededor del refugio (Altomira y sus vecinas).
   · Lugares: los de las expediciones ya existentes conservan su id; los nuevos son genéricos (renombrables).
   · Comunidades: las cuatro facciones del GDD §9.3. Los refugios independientes pequeños se generan durante la partida.
   p: [longitud, latitud] ficticias del mapa · risk 1-5 · stock: lo que se puede sacar en total (se agota). */
(() => {
const BK = window.BK;

BK.REGIONS = {
  bajo: { n: 'Bajo Altomira', c: [-.25, 40.98], base: 1, nb: ['talami', 'penalba'],
    d: 'Cerros secos, pueblos pequeños y carreteras secundarias alrededor del refugio. Había poca gente antes del brote: es la zona más tranquila.',
    has: 'Materiales y comida en pueblos, gasolineras y áreas de servicio.', risk: 'Errantes sueltos; empeora con el ruido del refugio.' },
  talami: { n: 'Ribera del Talamí', c: [-.4, 41.5], base: 3, nb: ['bajo', 'arnes', 'levantina'],
    d: 'Vega fértil a orillas del río Talamí: pueblos ribereños, granjas, fábricas y la ruta de las barcazas.',
    has: 'Comida, combustible y comercio por el río.', risk: 'Mucha población antes del brote: corredores y ahogados en la orilla.' },
  penalba: { n: 'Sierra de Peñalba', c: [-1.0, 40.55], base: 3, nb: ['bajo'],
    d: 'Bosques, montes y caminos de tierra hacia Peñalba.',
    has: 'Materiales, un cuartel abandonado y pueblos de montaña.', risk: 'Susurrantes en el bosque; caminos lentos.' },
  arnes: { n: 'Cordillera de Arnés', c: [.05, 42.0], base: 2, nb: ['talami'],
    d: 'Montañas y pasos altos; pueblos bilingües del norte.',
    has: 'Medicinas en los centros de salud de montaña.', risk: 'Tormentas que cierran los pasos.' },
  levantina: { n: 'Litoral de Levantina', c: [1.45, 40.95], base: 4, nb: ['talami'],
    d: 'Costa de puertos y ciudades grandes; fue la primera ruta de huida por mar.',
    has: 'Munición, medicinas y pesca.', risk: 'Ciudades densas: territorio muy peligroso.' }
};

/* tipos de lugar: icono del mapa y botín habitual (lo que dice la ficha) */
BK.LOC_TYPES = {
  ciudad: { n: 'Ciudad', g: '■' }, pueblo: { n: 'Pueblo', g: '▪' }, carretera: { n: 'Carretera', g: '═' }, hospital: { n: 'Hospital', g: '✚' },
  supermercado: { n: 'Supermercado', g: '◧' }, fabrica: { n: 'Fábrica', g: '⌂' }, estacion: { n: 'Estación', g: '⊟' }, base: { n: 'Base militar', g: '✦' },
  abandonada: { n: 'Instalación abandonada', g: '◌' }, laboratorio: { n: 'Laboratorio', g: '⚗' }, refugio: { n: 'Refugio independiente', g: '△' }, especial: { n: 'Lugar especial', g: '◆' }
};

/* lugares. Los que ya tenían expedición propia (gasolinera, alcaniz, caspe, desguace, repetidor, mequinenza) la conservan:
   aquí solo se les da región y tipo. scav: false = no se saquea como lugar genérico. */
BK.LOCATIONS = {
  gasolinera: { type: 'carretera', region: 'bajo', scav: false },
  alcaniz: { type: 'pueblo', region: 'bajo', scav: false },
  caspe: { type: 'fabrica', region: 'talami', scav: false },
  desguace: { type: 'abandonada', region: 'penalba', scav: false },
  repetidor: { type: 'especial', region: 'penalba', scav: false },
  mequinenza: { type: 'especial', region: 'talami', scav: false },
  zaragoza: { type: 'ciudad', region: 'talami', risk: 5, stock: { food: 120, med: 30, mat: 140, ammo: 40 }, mix: { corredor: 6, errante: 5, bilis: 2 },
    d: 'La capital de Altomira. Barrios enteros vacíos y calles cortadas. El Hospital Clínico San Lázaro queda al norte.' },
  teruel: { type: 'ciudad', region: 'penalba', risk: 4, stock: { food: 90, med: 18, mat: 120, ammo: 20 }, mix: { errante: 6, corredor: 3, susurrante: 1 },
    d: 'Ciudad de montaña al sur. Se vació pronto; quedan casas cerradas con llave.' },
  lleida: { type: 'ciudad', region: 'arnes', risk: 3, stock: { food: 80, med: 24, mat: 90 }, mix: { errante: 7, corredor: 2 },
    d: 'Ciudad del norte, al pie de la cordillera.' },
  super_villaseca: { n: 'Supermercado de Villaseca', type: 'supermercado', region: 'bajo', p: [-.42, 41.1], risk: 1, stock: { food: 110, med: 4 }, mix: { errante: 9, corredor: 1 },
    d: 'Estanterías volcadas, pero el almacén trasero tenía la persiana bajada.' },
  autopista: { n: 'Área de servicio de la Ruta 32', type: 'carretera', region: 'bajo', p: [.22, 41.02], risk: 1, stock: { food: 30, mat: 50, items: { combustible: 6 } }, mix: { errante: 9, corredor: 1 }, vehicle: true,
    d: 'Una gasolinera de autopista con taller y coches abandonados en el estacionamiento.' },
  centro_salud: { n: 'Centro de salud de Los Almendros', type: 'hospital', region: 'talami', p: [-.28, 41.45], risk: 2, stock: { med: 22, research: 5 }, mix: { errante: 6, corredor: 3 },
    d: 'Un centro de salud de pueblo. Lo saquearon a medias.' },
  conservas: { n: 'Fábrica de conservas del Talamí', type: 'fabrica', region: 'talami', p: [-.62, 41.5], risk: 2, stock: { food: 160, mat: 60 }, mix: { errante: 6, corredor: 3, bilis: 1 },
    d: 'Naves de conservas junto a la vega. Las latas no caducan pronto.' },
  estacion: { n: 'Estación de Puente Caspio', type: 'estacion', region: 'talami', p: [.08, 41.3], risk: 2, stock: { mat: 100, items: { componentes: 1 } }, mix: { corredor: 5, errante: 5 },
    d: 'Estación de tren con vagones de mercancías parados en la vía.' },
  lab_semillas: { n: 'Laboratorio de semillas del Talamí', type: 'laboratorio', region: 'talami', p: [-.1, 41.58], risk: 3, stock: { research: 25, med: 6, items: { equipo: 1 } }, mix: { errante: 5, bilis: 3, corredor: 2 },
    d: 'Un laboratorio agrario con cámaras frigoríficas y equipo científico.' },
  embarcadero: { n: 'Embarcadero del Talamí', type: 'especial', region: 'talami', p: [-.22, 41.36], risk: 1, scav: false, mix: { ahogado: 5, errante: 5 },
    d: 'Muelle de madera en la orilla del río, donde atracan las barcazas.' },
  almendros: { n: 'Valle de Los Almendros', type: 'refugio', region: 'talami', p: [-.72, 41.3], risk: 3, scav: false, mix: { errante: 7, corredor: 3 },
    d: 'Granjas valladas en el valle, con vigías en los silos.' },
  hospital_sl: { n: 'Hospital Clínico San Lázaro', type: 'hospital', region: 'talami', p: [-.8, 41.72], risk: 5, scav: false, lockedTxt: 'Demasiado peligroso para entrar por tu cuenta: pertenece a la trama principal.', mix: { corredor: 6, errante: 6 },
    d: 'El hospital del ensayo VR-9. Nadie que haya entrado ha salido para contarlo.' },
  cuartel: { n: 'Cuartel abandonado de la sierra', type: 'base', region: 'penalba', p: [-.78, 40.6], risk: 4, stock: { ammo: 120, med: 8, mat: 40 }, mix: { corredor: 5, errante: 4, susurrante: 1 },
    d: 'Un cuartel evacuado a toda prisa. Las puertas del polvorín siguen cerradas.' },
  rinconada: { n: 'La Rinconada', type: 'pueblo', region: 'penalba', p: [-1.28, 40.82], risk: 2, stock: { food: 60, mat: 80 }, mix: { errante: 7, susurrante: 2, corredor: 1 },
    d: 'Pueblo de montaña de calles empinadas.' },
  ermita: { n: 'Ermita de la Sierra', type: 'especial', region: 'penalba', p: [-1.34, 40.5], risk: 2, scav: false, mix: { errante: 6, susurrante: 4 },
    d: 'Una ermita en lo alto, con velas encendidas todas las noches.' },
  valdecruz: { n: 'Valdecruz', type: 'ciudad', region: 'arnes', p: [-.42, 42.12], risk: 4, stock: { food: 70, med: 30, mat: 80 }, mix: { errante: 6, corredor: 3, susurrante: 1 },
    d: 'Ciudad del norte. La catedral está cerrada; nadie se acerca a ella.' },
  puertoseco: { n: 'Paso de Puerto Seco', type: 'carretera', region: 'arnes', p: [.28, 41.88], risk: 2, stock: { mat: 50, food: 20, items: { combustible: 3 } }, mix: { errante: 8, corredor: 2 }, vehicle: true,
    d: 'Un puerto de montaña con una caravana de vehículos atrapada por la nieve.' },
  puertolevante: { n: 'Puerto Levante', type: 'ciudad', region: 'levantina', p: [2.15, 41.25], risk: 5, scav: false, mix: { corredor: 6, errante: 5, bilis: 2 },
    d: 'Ciudad costera grande. La Brigada de Saneamiento controla el puerto.' },
  calablanca: { n: 'Puerto pesquero de Calablanca', type: 'pueblo', region: 'levantina', p: [1.22, 40.78], risk: 3, stock: { food: 80, ammo: 20, mat: 40 }, mix: { ahogado: 5, errante: 4, corredor: 1 },
    d: 'Un pueblo de pescadores con la lonja intacta y barcas varadas.' }
};

/* comunidades del GDD §9.3. tr: agresividad, comercio y disposición a ayudar (0-1). rel: relación inicial contigo. */
BK.COMMUNITY_DEFS = {
  cooperativa: { n: 'Cooperativa del Talamí', home: 'embarcadero', d: 'Agricultores y comerciantes que viven en barcazas por el río Talamí.', wants: 'Comercian semillas, combustible y noticias.',
    pop: 22, stock: { food: 140, med: 6, mat: 60, ammo: 20, combustible: 10 }, prod: { food: 14, mat: 2, combustible: 0.5 }, tr: { agr: 0.1, trade: 0.9, help: 0.6 }, rel: 10, boats: true },
  cosecha: { n: 'La Cosecha', home: 'almendros', d: 'Comunidad violenta del valle del Talamí que «cosecha» recursos y personas.', wants: 'Comercio forzado o guerra.',
    pop: 30, stock: { food: 90, med: 10, mat: 80, ammo: 90 }, prod: { food: 8, mat: 3 }, tr: { agr: 0.85, trade: 0.3, help: 0.1 }, rel: -20 },
  brigada: { n: 'Brigada de Saneamiento', home: 'puertolevante', d: 'Restos militares que «limpian» zonas: de infectados y de no infectados.', wants: 'Alianza peligrosa; tienen información sobre Hécate.',
    pop: 40, stock: { food: 120, med: 40, mat: 100, ammo: 300 }, prod: { food: 12, ammo: 8, med: 1 }, tr: { agr: 0.6, trade: 0.4, help: 0.3 }, rel: -5, cleans: true },
  hijos: { n: 'Los Hijos del Silencio', home: 'ermita', d: 'Culto que cree que los infectados son almas en tránsito. Ofrecen refugio a los desesperados.', wants: 'Pueden liberar especímenes; acogen a quien ya no puede más.',
    pop: 18, stock: { food: 60, med: 4, mat: 30, ammo: 5 }, prod: { food: 8 }, tr: { agr: 0.2, trade: 0.3, help: 0.5 }, rel: 0, cult: true }
};

/* valor de cambio de cada recurso en el comercio (1 = una ración) */
BK.TRADE_VALUE = { food: 1, med: 6, mat: 0.8, ammo: 1.2, combustible: 5 };
BK.ITEMS.combustible = { n: 'Combustible', d: 'Bidones de gasoil para vehículos y generadores.' };

/* lugares nuevos en el mapa (para rutas, nombres y zonas de infectados) */
for (const [id, L] of Object.entries(BK.LOCATIONS)) {
  if (L.n && L.p && !BK.MAP_PLACES[id]) BK.MAP_PLACES[id] = { n: L.n, p: L.p };
  if (L.mix && !BK.ZONES[id]) BK.ZONES[id] = { dens: Math.max(1, Math.min(5, L.risk)), mix: L.mix, d: L.d };
}
for (const [id, R] of Object.entries(BK.REGIONS)) {
  const mix = { bajo: { errante: 8, corredor: 2 }, talami: { errante: 5, corredor: 4, ahogado: 2, bilis: 1 }, penalba: { errante: 5, susurrante: 3, corredor: 2 }, arnes: { errante: 7, corredor: 2 }, levantina: { corredor: 5, errante: 4, bilis: 2, ahogado: 2 } }[id];
  BK.ZONES['reg_' + id] = { dens: R.base, mix, d: R.d };
}
})();
