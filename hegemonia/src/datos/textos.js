/* Textos: convierte cada acontecimiento del motor en un titular. El humor va en la segunda línea; el dato, en la primera. */
import { B } from './balance.js';
import { COUNTRIES } from './paises.js';
import { PROVINCES } from './provincias.js';

export const N = id => COUNTRIES[id]?.name ?? id;
const P = id => PROVINCES[id]?.name ?? id;
const pick = (e, list) => list[e.id % list.length];

export const TREATY = { alianza: 'alianza', pacto: 'pacto de no agresión', comercio: 'tratado comercial', paz: 'paz' };
export const AREA = {
  eco: { name: 'Economía', does: '+12 % de ingresos por nivel', joke: 'Menos discursos, más facturas.' },
  mil: { name: 'Ejército', does: '+7 % de combate, −5 % de mantenimiento', joke: 'Las botas nuevas también desfilan.' },
  tec: { name: 'Tecnología', does: '+5 % de ingresos y de combate, +6 % de producción', joke: 'Ahora el trámite se cae en línea.' },
  inf: { name: 'Infraestructura', does: '+12 % de capacidad, +1 de alcance, mejor defensa', joke: 'La autopista se inaugura por cuarta vez.' },
  dip: { name: 'Diplomacia', does: '+0,7 de influencia por turno, +1 tratado comercial, más confianza', joke: 'Más embajadas, más canapés.' }
};
export const TERRAIN = { llano: 'Llanura', desierto: 'Desierto', selva: 'Selva', montana: 'Montaña', urbano: 'Urbano' };
export const TAG = { capital: 'Capital', puerto: 'Puerto', industria: 'Centro industrial', mina: 'Zona minera', corredor: 'Corredor de transporte' };
export const STATUS = {
  nacional: { name: 'Territorio nacional', does: 'Rinde al 100 %.' },
  ocupado: { name: 'Territorio ocupado', does: 'Rinde el 35 %, cuesta dinero cada turno y exige guarnición.' },
  anexionado: { name: 'Territorio anexionado', does: 'Incorporado formalmente. Rinde el 80 %, sin coste de ocupación.' },
  disputado: { name: 'Territorio disputado', does: 'Hubo combate reciente: rinde la mitad.' }
};
export const HOW = { ocupada: 'Ocupada por', recuperada: 'Recuperada por', liberada: 'Liberada por', anexionada: 'Anexionada por', cedida: 'Cedida en la paz a', devuelta: 'Devuelta en la paz por', sublevada: 'Se sublevó y volvió a' };
export const OBJECTIVE = {
  crecimiento: { name: 'Milagro económico', does: 'Multiplica tus ingresos iniciales', fmt: v => '×' + v.toFixed(2).replace('.', ',') },
  vanguardia: { name: 'Vanguardia tecnológica', does: 'Niveles de tecnología sobre la media continental', fmt: v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1).replace('.', ',') },
  expansion: { name: 'Expansión territorial', does: 'Valor de tierra extranjera frente a la tuya. Lo ocupado cuenta la mitad', fmt: v => Math.round(v * 100) + ' %' },
  llaves: { name: 'Llaves del continente', does: 'Controla llaves (rombos dorados) que no eran tuyas', fmt: v => String(v) },
  influencia: { name: 'Influencia regional', does: 'Tu influencia frente a la media continental', fmt: v => '×' + v.toFixed(2).replace('.', ',') },
  coalicion: { name: 'Gran coalición', does: 'Alianzas mantenidas 3 turnos o más', fmt: v => String(v) },
  lider_ingresos: { name: 'Primera economía' }, lider_ejercito: { name: 'Primer ejército' }, lider_tecnologia: { name: 'Primera en tecnología' }, lider_influencia: { name: 'Primera en influencia' },
  perdidas: { name: 'Territorio nacional perdido' }
};
/* Cómo se le quita cada fuente de puntos a quien está por ganar */
export const STOP = {
  crecimiento: 'Ocúpale provincias ricas o corta tu comercio con él.', vanguardia: 'Sube tu tecnología: puntúa su ventaja sobre la media.',
  expansion: 'Recupera o libera lo que conquistó.', llaves: 'Quítale una de las llaves del mapa.', influencia: 'Baja si pierde tratados o reputación.',
  coalicion: 'Declárale la guerra: el aliado que no acuda, deja de serlo.', lider_ingresos: 'Gana más que él, o hazle ganar menos.',
  lider_ejercito: 'Ten más divisiones, o destrúyele las suyas.', lider_tecnologia: 'Iguálalo: con empate, nadie puntúa.', lider_influencia: 'Supera su influencia con tratados y diplomacia.'
};
export const ENDING = {
  hegemonia: 'Alcanzó la meta de hegemonía y la sostuvo.', dominacion: 'Controla el 40 % de la riqueza del continente.',
  tiempo: 'Terminó la partida con más puntos de hegemonía.', ultimo: 'No queda nadie más en pie.', derrota: 'Tu país se quedó sin territorio.'
};

/* Condiciones de paz desde el punto de vista de quien lee */
export function peaceTerms(terms, me, other) {
  if (!terms?.winner) return 'Paz blanca: cada uno devuelve lo que ocupa.';
  return terms.winner === me ? `Te quedas las provincias que le ocupas a ${N(other)}.` : `${N(other)} se queda las provincias que te ocupa.`;
}

/* Devuelve { title, body } */
export function headline(e, me) {
  const [a, b, c] = e.who ?? [];
  switch (e.kind) {
    case 'inicio': return { title: `${N(a)} estrena gobierno`, body: 'El gabinete promete soberanía, prosperidad y puntualidad. Se aceptan dos de tres.' };
    case 'guerra': return { title: `${N(a)} declara la guerra a ${N(b)}`, body: e.helping ? 'Acude en auxilio de su aliado.' : e.surprise ? pick(e, ['Ataque sorpresa: el embajador se enteró por la radio.', 'Atacó primero y mandó la carta después.', 'Las tropas cruzaron antes que el comunicado.']) : pick(e, ['Las cancillerías ensayan caras de sorpresa.', 'Se suspenden los asados binacionales.', 'Los mapas escolares piden paciencia.']) };
    case 'traicion': return { title: `Traición: ${N(a)} ataca a su socio ${N(b)}`, body: pick(e, [`La ${TREATY[e.treaty] ?? 'alianza'} duró lo que un discurso.`, 'La foto del abrazo ya se vende como antigüedad.', 'El continente toma nota, y con tinta.']) };
    case 'batalla': {
      const where = P(e.prov), lossA = e.sent - e.attackersLeft, lossD = e.held - e.defendersLeft, nums = `Bajas: ${N(e.attacker)} ${lossA}, ${N(e.defender)} ${lossD}.`;
      if (!e.win) return { title: `${N(e.defender)} resiste en ${where}`, body: `${N(e.attacker)} se retira. ${nums}` };
      if (e.change === 'recuperada') return { title: `${N(e.attacker)} recupera ${where}`, body: `Campanas, cohetes y tres feriados. ${nums}` };
      if (e.change === 'liberada') return { title: `${N(e.attacker)} libera ${where}`, body: `Y la devuelve a su dueño, para asombro general. ${nums}` };
      return { title: `${N(e.attacker)} ocupa ${where}`, body: `${pick(e, ['Cambió la bandera; el precio del pan, no.', 'Los vecinos preguntan a quién se paga ahora la luz.', 'Primer decreto: aprender el himno nuevo.', 'La plaza central ya estrena estatua.'])} ${nums}` };
    }
    case 'choque': return { title: `Choque de frente entre ${N(a)} y ${N(b)}`, body: `Los dos avanzaban a la vez. ${N(b)} tuvo que replegarse en ${P(e.prov)}.` };
    case 'anexion': return { title: `${N(a)} anexiona ${P(e.prov)}`, body: `${N(b)} no lo reconoce, pero ya imprimieron los mapas.` };
    case 'sublevacion': return { title: `${P(e.prov)} se subleva`, body: `Expulsa a ${N(b)} y vuelve a ${N(a)}. Faltaba guarnición y sobraban cacerolas.` };
    case 'resistencia': return { title: `Resistencia en ${P(e.prov)}`, body: `Hacen falta ${e.need} divisiones o se sublevará el próximo turno.` };
    case 'colapso': return { title: `${N(a)} colapsa`, body: 'Se queda sin territorio. El gobierno en el exilio busca un local con wifi.' };
    case 'renacer': return { title: `${N(a)} renace`, body: 'Vuelve al mapa con una provincia y muchísima memoria.' };
    case 'paz': return { title: `${N(a)} y ${N(b)} firman la paz`, body: e.winner && e.moved?.length ? `${N(e.winner)} se queda con ${e.moved.map(P).join(', ')}.` : 'Cada uno vuelve a sus fronteras. Hay tregua por cinco turnos.' };
    case 'tratado': return { title: `${N(a)} y ${N(b)}: ${TREATY[e.treaty]}`, body: e.treaty === 'alianza' ? 'Si atacan a uno, el otro debe acudir.' : e.treaty === 'comercio' ? 'Los dos ganan dinero cada turno. La aduana no opina.' : 'Prometen no atacarse. Hay testigos.' };
    case 'ruptura': return { title: `${N(a)} rompe su ${TREATY[e.treaty]} con ${N(b)}`, body: pick(e, ['«No eres tú, es mi política exterior».', 'Devolvieron hasta los imanes de la nevera.']) };
    case 'abandono': return { title: `${N(a)} deja solo a ${N(b)}`, body: `No acudió contra ${N(c)}. La alianza queda rota.` };
    case 'auxilio': return { title: `${N(a)} acude en auxilio de ${N(b)}`, body: `Entra en guerra contra ${N(c)}. Hay palabras que sí se cumplen.` };
    case 'llamada': return { title: `${N(e.by)} te pide auxilio`, body: `${N(e.against)} le declaró la guerra a tu aliado. Si no acudes antes del turno ${e.until}, perderás la alianza y reputación.` };
    case 'oferta': return e.treaty === 'paz' ? { title: `${N(a)} propone la paz`, body: peaceTerms(e.terms, me, a) }
      : { title: `${N(a)} te propone ${e.treaty === 'alianza' ? 'una alianza' : e.treaty === 'pacto' ? 'un pacto de no agresión' : 'un tratado comercial'}`, body: pick(e, ['Manda flores, café y un borrador de doce páginas.', 'La oferta viene con foto y apretón de manos.', 'Su canciller asegura que esta vez va en serio.']) };
    case 'rechazo': return { title: a === me ? `Rechazaste la oferta de ${N(b)}` : `${N(a)} rechaza tu oferta de ${TREATY[e.treaty]}`, body: e.reason ? `Lo que más pesó: ${e.reason.toLowerCase()}.` : 'Agradecen el interés y piden no insistir.' };
    case 'ayuda': return { title: `${N(a)} envía ayuda a ${N(b)}`, body: `${e.n} de dinero y un cargamento de buena voluntad.` };
    case 'desercion': return { title: `Desertan ${e.n} divisiones de ${N(a)}`, body: 'No había con qué pagarles. El patriotismo tampoco acepta vales.' };
    case 'inversion': return { title: `${AREA[e.area].name} sube al nivel ${e.level}`, body: AREA[e.area].joke };
    case 'aspirante': return { title: a === me ? `Llegaste a la meta con ${e.ph} puntos` : `${N(a)} llega a la meta con ${e.ph} puntos`, body: a === me ? `Si los mantienes ${B.hold} turnos, ganas la partida. El continente acaba de aprenderse tu nombre.` : `Si los mantiene ${B.hold} turnos, gana la partida. Las embajadas no duermen.` };
    case 'aspirante_cae': return { title: a === me ? 'Bajaste de la meta' : `${N(a)} baja de la meta`, body: a === me ? 'La cuenta vuelve a empezar cuando la alcances otra vez.' : 'Su cuenta atrás se detiene. El continente respira y vuelve a conspirar.' };
    case 'final': return { title: `${N(a)} gana la partida`, body: ENDING[e.how] };
    default: return { title: e.kind, body: '' };
  }
}
/* Consejos del primer gobierno: aparecen como avisos en los primeros turnos */
export const TIPS = [
  { title: 'Primer paso: reparte el presupuesto', body: 'Abre Gobierno e invierte en un área. No alcanza para todas: ahí empieza la estrategia.', go: 'gobierno' },
  { title: 'Nadie gobierna solo', body: 'Toca un país vecino, abre la pestaña País y propón comercio o un pacto. Las alianzas duraderas dan puntos.', go: 'mundo' },
  { title: '¿Guerra? Primero la cuenta', body: 'Toca una provincia extranjera junto a tu frontera. Verás tu porcentaje de éxito y qué tendría que hacer el rival para arruinarlo.', go: 'provincia' },
  { title: 'Elige dos o tres objetivos', body: 'Nadie llega a la meta haciendo de todo. En Mundo ves qué puntúa y cuánto te falta para el siguiente nivel.', go: 'mundo' }
];
