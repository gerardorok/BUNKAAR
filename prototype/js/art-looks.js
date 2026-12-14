/* BUNKAAR — dirección de arte: aspecto visual de cada superviviente.
   SOLO describe cómo se dibuja a cada personaje; no cambia quién es.
   Cada entrada se deriva de los datos existentes (look, appearance, clothes, job, edad) de data.js;
   el campo «src» cita el texto del que sale. Lo que los datos no especifican (corte de cara,
   color de ojos…) es una elección gráfica neutra, no un rasgo narrativo, y puede cambiarse aquí.

   build:   slim | avg | heavy | petite
   top:     tee | tank | sweater | labcoat | overall | hoodie | cardigan | shirt | chef | jacket | coat
   under:   color de la prenda interior visible (si la hay)
   marks:   eyebags · choppy (pelo cortado a cuchillo) · streaks (canas) · fringe (pelo sobre los ojos)
            tape-glasses · grease (gorra grasienta) · tattoo-arms · straw-hat · torn-hood · tape-patch
            hivis (chaleco reflectante) · smile · scarf-neck · lined (arrugas marcadas) · sling (correa de fusil)
   eyes:    color de iris (elección gráfica)  */
window.BK = window.BK || {};
BK.GARB = {
  irene:  { build: 'slim', top: 'sweater', color: '#6b6357', under: '#6f8f93', marks: ['eyebags'], eyes: '#4a3526',
            src: 'Delgada, ojeras profundas · Pijama sanitario verde azulado bajo un suéter de lana de hombre, dos tallas más grande' },
  nadia:  { build: 'slim', top: 'labcoat', marks: ['choppy', 'tape-patch'], eyes: '#5d7a8c',
            src: 'Alta, pelo rubio cortado a cuchillo · Bata de laboratorio remendada con cinta americana' },
  tomasz: { build: 'heavy', top: 'overall', marks: ['hivis', 'lined'], eyes: '#5a6470',
            src: 'Corpulento, barba gris · Mono de trabajo y chaleco reflectante descolorido' },
  mateo:  { build: 'slim', top: 'hoodie', marks: ['fringe', 'torn-hood'], eyes: '#3a2a1e', young: true,
            src: 'Flaco, pelo en los ojos · Sudadera granate con la capucha rota' },
  lucia:  { build: 'avg', top: 'cardigan', marks: ['streaks', 'tape-glasses', 'scarf-neck'], scarf: '#7a5a44', eyes: '#4a3a2a',
            src: 'Pelo largo con canas, lentes pegados con cinta adhesiva · Cárdigan marrón y pañuelo' },
  ramiro: { build: 'avg', top: 'shirt', marks: ['lined'], eyes: '#3a2c22',
            src: 'Bigote, espalda recta · Camisa verde oliva sin insignias' },
  diego:  { build: 'avg', top: 'tank', marks: ['tattoo-arms', 'grease'], eyes: '#2e2018',
            src: 'Brazos tatuados, gorra grasienta · Camiseta de tirantes y pantalón cargo' },
  hana:   { build: 'petite', top: 'tee', marks: ['straw-hat', 'lined'], eyes: '#2e2420',
            src: 'Menuda, pelo blanco, sombrero de paja colgado a la espalda · Delantal de jardinera' },
  yusuf:  { build: 'avg', top: 'chef', marks: ['smile'], eyes: '#2e2018',
            src: 'Sonrisa ancha · Chaquetilla blanca, delantal' },
  samira: { build: 'slim', top: 'tee', marks: [], eyes: '#2e2018', src: 'Pañuelo y delantal (look de v0.1)' },
  oscar:  { build: 'avg', top: 'tee', marks: [], eyes: '#3a2a1e', src: 'Venda (look de v0.1)' },
  vale:   { build: 'avg', top: 'tee', marks: [], eyes: '#2e2018', src: 'Coleta (look de v0.1)' },
  kofi:   { build: 'avg', top: 'shirt', marks: [], eyes: '#24180f', src: 'Lentes (look de v0.1)' },
  amara:  { build: 'avg', top: 'tee', marks: [], eyes: '#24180f', src: 'Auriculares (look de v0.1)' },
  pau:    { build: 'avg', top: 'tee', marks: [], eyes: '#4a3a2a', src: 'Barba (look de v0.1)' },
  elena:  { build: 'avg', top: 'tee', marks: [], eyes: '#4a3a2a', src: 'Pelo largo (look de v0.1)' },
  jonas:  { build: 'heavy', top: 'tee', marks: [], eyes: '#5d7a8c', src: 'Camionero (look de v0.1)' },
  ines:   { build: 'slim', top: 'tee', marks: [], eyes: '#3a2a1e', src: 'Atleta (look de v0.1)' },
  raul:   { build: 'avg', top: 'tee', marks: [], eyes: '#2e2018', src: 'Casco de minero (look de v0.1)' },
  bea:    { build: 'avg', top: 'coat', marks: [], eyes: '#4a3a2a', src: 'Abrigo claro y lentes (look de v0.1)' },
  guard:  { build: 'avg', top: 'jacket', marks: ['sling'], eyes: '#5d7a8c', src: 'Gorro, barba, fusil (look de v0.1)' },
  chema:  { build: 'avg', top: 'shirt', marks: ['lined'], eyes: '#4a4a4a', src: 'Calvo, bigote blanco (look de v0.1)' },
  aitor:  { build: 'slim', top: 'tee', marks: [], eyes: '#3a2a1e', src: 'Venda (look de v0.1)' }
};
