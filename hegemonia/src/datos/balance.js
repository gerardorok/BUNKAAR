/* Todas las cifras de equilibrio del juego. Ninguna regla lleva números escondidos en otro sitio. */
export const B = {
  turns: 20,                 // turnos por partida
  seconds: 90,               // segundos por turno
  startFactor: { escasos: 0.6, normales: 1, abundantes: 1.6 },

  /* ── Inversión ── coste = (base + step·nivel) · escala del país · factor del área */
  areas: ['eco', 'mil', 'tec', 'inf', 'dip'],
  maxLevel: 5,
  invest: { base: 10, step: 12, factor: { eco: 1, mil: 0.95, tec: 1.15, inf: 0.9, dip: 0.85 }, sizeRef: 20, sizeMin: 0.55 },
  buildCap: { eco: 0.35, inf: 0.35, mil: 0, tec: 0, dip: 0 },   // parte de la capacidad industrial inicial que ocupa la obra

  effects: {
    eco: { income: 0.12 },
    tec: { income: 0.05, production: 0.06, combat: 0.05 },
    mil: { combat: 0.07, upkeep: -0.05 },
    inf: { capacity: 0.12, defense: 0.04, logistics: 0.03, range: 1, production: 0.05 },
    dip: { influence: 0.7, trust: 0.6, tradeSlots: 1, penalty: -0.08 }
  },

  /* ── Economía ── */
  capacityBase: 2,
  yields: { nacional: 1, ocupado: 0.35, anexionado: 0.8 },
  disputed: 0.5,             // multiplicador adicional si hubo combate reciente
  resYield: 0.6,             // recursos por punto de producción de la provincia
  occupyCost: 1.5,           // dinero por provincia ocupada y turno
  overextend: 0.03,          // mantenimiento extra por provincia extranjera
  upkeep: 0.5,               // dinero por división y turno
  desertion: 2,              // dinero impagado que hace desertar a una división
  trade: { flat: 1.5, share: 0.03, slots: 2 },
  market: { buy: 3, sell: 1, limit: 10 },
  stability: { capital: 25, province: 6, provinceMax: 30, warFree: 3, warTurn: 2, warMax: 20, floor: 0.5 },

  /* ── Tropas ── */
  recruit: { money: 3, res: 1, cap: 1 },
  fort: { money: 6, res: 2, cap: 2, max: 4, bonus: 0.12 },
  militia: { base: 1, perEco: 0.34 },       // milicia local de las provincias nacionales
  range: 2,                                  // alcance de los movimientos propios, en provincias
  attackSupply: 3,                           // divisiones por unidad de recursos al atacar
  terrain: { llano: 1, desierto: 1.1, selva: 1.25, montana: 1.3, urbano: 1.25 },
  entrench: { bonus: 0.1, max: 2 },
  flank: { bonus: 0.12, max: 3 },
  sea: 0.7,                                  // eficacia de un desembarco
  isolated: 0.75,                            // atacar desde una provincia sin conexión con la capital
  noCapital: 0.88,                           // eficacia general sin capital
  allySupport: 0.25,                         // parte de las tropas aliadas vecinas que apoya la defensa
  attackerRetreat: [0.25, 0.35],             // supervivientes de un ataque fallido: a + b·(ataque/defensa)
  defenderLoss: 0.5,                         // bajas del defensor que resiste: a·(ataque/defensa)²
  defenderRetreat: 0.45,                     // parte de los vencidos que logra replegarse
  /* Porcentaje de éxito de un ataque. No interviene en el combate, que no tiene azar: mide cuántas veces reacciona a tiempo el rival.
     Riesgo de que lleguen los refuerzos justos = first|other · (1 − (faltan − 1) / alcance)^curve, según se esté ya en guerra o no y según
     sea o no su frontera más presionada. Medido con «npm run calibrar» sobre miles de ataques en partidas de IA. */
  odds: { war: { first: 0.74, other: 0.37 }, peace: { first: 0.14, other: 0.05 }, curve: 4, luck: 0.07, fade: 0.18, min: 0.01, max: 0.98 },

  /* ── Territorio ── */
  garrison: { base: 1, perEco: 0.34 },
  resistLimit: 2,                            // turnos sin guarnición suficiente antes de sublevarse
  disputedTurns: 1,                          // turnos que una provincia sigue disputada tras un combate
  annex: { turns: 2, base: 6, perEco: 4, reputation: 7, trust: 6 },

  /* ── Diplomacia ── */
  trust: { start: 50, rival: -16, friend: 12, neighbor: 0 },
  reputation: { start: 60, recover: 1 },
  slots: { alianza: 3, pacto: 3 },
  truce: 5,
  callTurns: 2,
  drift: 2,
  aid: { amount: 10, trust: 9, max: 3 },     // ayuda económica: dinero por envío (a escala), confianza ganada, envíos por turno
  penalties: {
    war: { reputation: 6, trust: 45 },
    surprise: { reputation: 6 },
    pacto: { reputation: 16, trust: 25 },
    alianza: { reputation: 28, trust: 45 },
    comercio: { reputation: 2, trust: 12 },
    abandon: { reputation: 8, trust: 25 },
    witness: 0.35                             // parte de la pérdida de reputación que cada testigo resta en confianza
  },
  grudge: { war: 12, betrayal: 22, help: 8 },  // huella permanente en la confianza de base
  influence: { base: 1, alianza: 1, comercio: 0.4, pacto: 0.2 },

  /* ── Victoria ── */
  goal: 70,                  // PH necesarios
  hold: 2,                   // turnos que hay que sostenerlos
  domination: 0.4,           // parte del valor económico del mapa
  objectives: {
    crecimiento: { tiers: [1.4, 1.9, 2.5], pts: [10, 20, 30] },
    vanguardia: { tiers: [0.6, 1.2, 2], pts: [10, 20, 30] },            // niveles por encima de la media continental
    expansion: { tiers: [0.1, 0.25, 0.45], pts: [12, 25, 40], occupied: 0.5 },
    llaves: { tiers: [1, 2, 3], pts: [10, 20, 30] },                        // solo cuentan las que no eran tuyas
    influencia: { tiers: [1.2, 1.5, 1.9], pts: [8, 16, 25], pad: 10 },   // veces la media continental
    coalicion: { tiers: [1, 2, 3], pts: [4, 8, 12], minTurns: 3 }
  },
  leaders: { ingresos: 10, ejercito: 10, tecnologia: 10, influencia: 10 },
  lost: { province: 5, capital: 10 }
};

/* ── Personalidades de la IA: pesos que intervienen en todas sus decisiones ── */
export const PERSONALITIES = {
  expansionista: { name: 'Expansionista', agg: 1.2, risk: 1.04, army: 1.15, eco: 1.25, mil: 1.1, tec: 1, inf: 0.9, dip: 0.9, sociable: -2, loyalty: 0.8, hint: 'Ve fronteras y piensa en sugerencias.' },
  militarista: { name: 'Militarista', agg: 1.15, risk: 1, army: 1.3, eco: 1.25, mil: 1.3, tec: 1, inf: 0.8, dip: 0.8, sociable: -3, loyalty: 1, hint: 'Desfila los martes, por si acaso.' },
  oportunista: { name: 'Oportunista', agg: 1.05, risk: 1, army: 1, eco: 1.1, mil: 0.9, tec: 0.9, inf: 0.9, dip: 0.9, sociable: 3, loyalty: 0.5, hint: 'Amigo de todos hasta nuevo aviso.' },
  diplomatica: { name: 'Diplomática', agg: 0.5, risk: 1.12, army: 0.85, eco: 0.95, mil: 0.7, tec: 0.9, inf: 0.8, dip: 1.15, sociable: 2, loyalty: 1.4, hint: 'Resuelve todo con una cumbre y café.' },
  comercial: { name: 'Comercial', agg: 0.65, risk: 1.08, army: 0.9, eco: 1.4, mil: 0.7, tec: 1.1, inf: 0.9, dip: 1.15, sociable: 6, loyalty: 1, hint: 'Todo tiene precio, y hay descuento por volumen.' },
  tecnologica: { name: 'Tecnológica', agg: 0.65, risk: 1.08, army: 0.9, eco: 1.1, mil: 0.8, tec: 2.2, inf: 0.9, dip: 0.8, sociable: 2, loyalty: 1.1, hint: 'Tiene un plan a veinte años y una aplicación.' },
  aislacionista: { name: 'Aislacionista', agg: 0.45, risk: 1.12, army: 1, eco: 1.35, mil: 0.9, tec: 1.4, inf: 1, dip: 0.9, sociable: -3, loyalty: 1, hint: 'Agradece que no llamen.' },
  defensiva: { name: 'Defensiva', agg: 0.55, risk: 1.12, army: 1.12, eco: 1.1, mil: 1, tec: 1.05, inf: 1.1, dip: 1, sociable: 2, loyalty: 1.2, hint: 'Nadie pasa sin tocar el timbre.' }
};
export const PERSONALITY_ORDER = Object.keys(PERSONALITIES);

/* ── Dificultad: cambia cómo razona la IA, nunca lo que recibe ── */
export const DIFFICULTIES = {
  principiante: { name: 'Principiante', offers: 2, projects: 1, ratio: 1.9, maxAttacks: 1, flank: false, mass: false, reserve: 1.3, spend: 0.4, score: 0.2, contain: false, coordinate: false, warDesire: 0.55, hint: 'Prudente y despistada: ataca poco, por un solo lado, y deja dinero sin gastar.' },
  normal: { name: 'Normal', offers: 2, projects: 2, ratio: 1.4, maxAttacks: 2, flank: true, mass: false, reserve: 1, spend: 0.9, score: 0.6, contain: false, coordinate: false, warDesire: 1, hint: 'Juega con sentido común y cumple lo que firma, casi siempre.' },
  experto: { name: 'Experto', offers: 3, projects: 5, ratio: 1.22, maxAttacks: 4, flank: true, mass: true, reserve: 0.85, spend: 1, score: 1, contain: true, coordinate: false, warDesire: 1.1, hint: 'Concentra tropas antes de atacar y frena a quien va ganando.' },
  extremo: { name: 'Extremo', offers: 4, projects: 5, ratio: 1.12, maxAttacks: 8, flank: true, mass: true, reserve: 0.7, spend: 1, score: 1.3, contain: true, coordinate: true, warDesire: 1.2, hint: 'Coordina a sus aliados y huele la debilidad a tres fronteras.' }
};
