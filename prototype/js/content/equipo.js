/* BUNKAAR · Equipamiento de expedición y transporte por tren y mar (v0.11)
   Equipamiento: cada pieza es un objeto del inventario (S.items['g_'+id]). Se elige al preparar la salida,
   viaja con el equipo y vuelve con él (si la salida fracasa, puede perderse).
   Efectos: odds (+% éxito) · infRisk (−riesgo de contagio) · loot (botín extra por recurso) · lootAll (botín extra)
   · death (−riesgo de morir) · stir (agita la zona: ruido) · explore (+1 lugar al explorar) · live (efecto en la exploración en directo). */
(function () {
'use strict';

BK.GEAR = {
  cuerpo: { n: 'Armas cuerpo a cuerpo', d: 'Machetes, barras y hachas: silenciosas.', odds: 4, live: { dmg: 1.5 } },
  fuego: { n: 'Armas de fuego', d: 'Escopetas y pistolas. Muy eficaces, pero el ruido agita la zona. Necesitan 10 de munición.', odds: 8, stir: 0.6, ammo: 10, live: { gun: true } },
  proteccion: { n: 'Ropa de protección', d: 'Chaquetas de cuero, guantes gruesos y protectores de antebrazo.', infRisk: 0.4, live: { armor: 0.45 } },
  herramientas: { n: 'Herramientas de desmontaje', d: 'Palancas, llaves y sierras para abrir lo que otros dejaron cerrado.', loot: { mat: 0.3 }, live: { search: 1.6 } },
  mochilas: { n: 'Mochilas de carga', d: 'Pueden traer más de lo que encuentran.', lootAll: 0.15, live: { carry: 1.3 } },
  linternas: { n: 'Linternas', d: 'Ver antes de entrar. Más seguro y más útil al explorar.', odds: 3, explore: 1, live: { light: true } },
  radio: { n: 'Radio portátil', d: 'Pedir ayuda o avisar a tiempo: menos riesgo de morir si todo sale mal.', death: 0.3, odds: 2 }
};
for (const [k, g] of Object.entries(BK.GEAR)) BK.ITEMS['g_' + k] = { n: g.n, d: g.d, gear: true };

/* recetas de equipamiento (además de las del árbol tecnológico). always: sin investigación · research: la investigación que la abre */
Object.assign(BK.RECIPES, {
  g_cuerpo: { n: 'Forjar armas cuerpo a cuerpo', room: 'taller', hours: 3, cost: { mat: 25 }, out: { items: { g_cuerpo: 1 } }, d: '25 materiales → armas cuerpo a cuerpo', always: true },
  g_mochilas: { n: 'Coser mochilas de carga', room: 'taller', hours: 2, cost: { mat: 15 }, out: { items: { g_mochilas: 1 } }, d: '15 materiales → mochilas de carga', always: true },
  g_linternas: { n: 'Montar linternas', room: 'taller', hours: 2, cost: { mat: 20 }, out: { items: { g_linternas: 1 } }, d: '20 materiales → linternas', always: true },
  g_proteccion: { n: 'Confeccionar ropa de protección', room: 'taller', hours: 4, cost: { mat: 25, med: 1 }, out: { items: { g_proteccion: 1 } }, d: '25 materiales y 1 medicamento → ropa de protección', research: 'medicina' },
  g_herramientas: { n: 'Preparar herramientas de desmontaje', room: 'taller', hours: 3, cost: { mat: 30 }, out: { items: { g_herramientas: 1 } }, d: '30 materiales → herramientas de desmontaje', research: 'reciclaje' },
  g_fuego: { n: 'Reparar armas de fuego', room: 'armeria', hours: 5, cost: { mat: 40, ammo: 15 }, out: { items: { g_fuego: 1 } }, d: '40 materiales y 15 de munición → armas de fuego', research: 'recarga' },
  g_radio: { n: 'Armar una radio portátil', room: 'taller', hours: 4, cost: { mat: 10, items: { componentes: 1 } }, out: { items: { g_radio: 1 } }, d: '10 materiales y 1 componente → radio portátil', research: 'radio' }
});

/* dónde se puede encontrar equipamiento al saquear (probabilidad con éxito completo) */
BK.GEAR_FINDS = { base: ['fuego', 'proteccion'], hospital: ['proteccion'], fabrica: ['herramientas'], carretera: ['herramientas', 'linternas'], supermercado: ['mochilas', 'linternas'], estacion: ['herramientas', 'linternas'], pueblo: ['cuerpo', 'mochilas'], ciudad: ['cuerpo', 'linternas', 'radio'] };

/* ---------- tren y mar ----------
   Draisina: se repara en la Estación de Puente Caspio. Viaja por la línea férrea del Talamí.
   Lancha: se pone a flote en el puerto pesquero de Calablanca. Viaja por la costa. */
BK.FLEET = {
  rail: { n: 'Draisina motorizada', short: 'Draisina', where: 'estacion', need: { items: { componentes: 1 } }, skill: ['ingenieria', 4], fuel: 0.5, hours: 0.5, cargo: 1.3, odds: 3, stir: 0.1,
    d: 'Un vagón de mantenimiento con motor, por la línea férrea del Talamí. Rápido, silencioso y con mucha carga, pero solo llega a donde llegan las vías.' },
  sea: { n: 'Lancha pesquera', short: 'Lancha', where: 'calablanca', need: { items: { combustible: 2 } }, skill: ['ingenieria', 4], fuel: 1.5, hours: 0.6, cargo: 1.2, odds: 5, stir: 0,
    d: 'Una lancha de pesca recuperada en Calablanca. Evita los caminos por completo, pero gasta mucho combustible y no sale con tormenta.' }
};
/* la línea férrea y los lugares de costa */
BK.RAIL_LINE = ['estacion', 'caspe', 'conservas', 'zaragoza', 'mequinenza', 'lleida', 'puertolevante'];
BK.COAST = ['calablanca', 'puertolevante'];
})();
