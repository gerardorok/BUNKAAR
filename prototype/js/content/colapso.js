/* BUNKAAR · Colapso progresivo por regiones y región selvática (v0.11)
   ESTADO: BORRADOR — nombres y cifras provisionales, pendientes de revisión del director creativo.

   1) Colapso progresivo. Cada región tiene un estado de orden social que avanza a su propio ritmo:
      Resiste (quedan patrullas, controles y autoridad local) → En colapso (saqueos, incendios, huidas) → Caída (no queda orden).
      Ritmo: las regiones densas caen antes; las rurales resisten más. rate = puntos por día (100 = siguiente etapa).
   2) Línea temporal: el GDD sitúa el inicio 3-4 años después del colapso; el brief §3 habla de los primeros días.
      PENDIENTE DE DECISIÓN. BK.COLLAPSE_START permite ambas: 'temprano' (primeros días: casi todo resiste aún) o
      'tardio' (todo caído desde el principio, como hasta la v0.10). Por defecto: 'temprano' (propuesta).
   3) Región selvática y tropical, al sur (nombre provisional). Clima: lluvias que alargan los viajes y tormentas frecuentes. */
(() => {
const BK = window.BK;
BK.COLLAPSE_START = 'temprano';
BK.ORDER_STAGES = [
  { n: 'Resiste', d: 'Quedan patrullas, controles y algo de autoridad local. Saquear es más difícil y hay menos que llevarse.', odds: -4, loot: 0.8 },
  { n: 'En colapso', d: 'Saqueos, incendios y gente huyendo. Las tiendas se vacían rápido.', odds: -2, loot: 1 },
  { n: 'Caída', d: 'No queda orden. Lo que nadie se llevó sigue ahí, pero los infectados se multiplican.', odds: 0, loot: 1.15, press: 3 }
];
/* etapa inicial (temprano) y puntos por día de cada región */
BK.REGION_ORDER = {
  bajo: { start: 0, rate: 9 }, talami: { start: 0, rate: 16 }, penalba: { start: 0, rate: 7 },
  arnes: { start: 0, rate: 8 }, levantina: { start: 1, rate: 22 }, selva: { start: 0, rate: 12 }
};

BK.REGIONS.selva = { n: 'Selva del Sur (provisional)', c: [-.5, 40.08], base: 3, nb: ['bajo', 'penalba'], climate: 'tropical',
  d: 'Valles húmedos y cálidos al sur, cubiertos de selva cerrada. Llueve casi a diario y los caminos se convierten en barro.',
  has: 'Comida (frutas, caza, cultivos abandonados) y plantas medicinales.', risk: 'Corredores entre la vegetación, ahogados en los ríos y susurrantes en la espesura.' };
BK.REGIONS.bajo.nb.push('selva'); BK.REGIONS.penalba.nb.push('selva');
Object.assign(BK.LOCATIONS, {
  selva_poblado: { n: 'Poblado del río (provisional)', type: 'pueblo', region: 'selva', p: [-.62, 40.14], risk: 3, stock: { food: 90, med: 8, mat: 30 }, mix: { corredor: 5, ahogado: 4, susurrante: 1 },
    d: 'Casas de madera sobre pilotes junto a un río crecido. La selva ya se está comiendo las calles.' },
  selva_estacion: { n: 'Estación biológica (provisional)', type: 'laboratorio', region: 'selva', p: [-.32, 40.05], risk: 3, stock: { med: 18, research: 20, food: 20 }, mix: { susurrante: 4, corredor: 4, errante: 2 },
    d: 'Un centro de investigación forestal con invernaderos y un herbario. Huele a humedad y a algo podrido.' }
});
})();
