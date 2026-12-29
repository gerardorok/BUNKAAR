/* Iconos de trazo, 24×24 */
const D = {
  dinero: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.4 5.8 4.4 0 1.3-1.3 2.1-3 2.1-1.4 0-2.5-.6-3-1.7M12 6v12"/>',
  recursos: '<path d="M12 3.2 20 7.6v8.8l-8 4.4-8-4.4V7.6zM4 7.6l8 4.4 8-4.4M12 12v8.8"/>',
  industria: '<path d="M3.5 20.5v-9l5 3v-3l5 3V4.5h4l1 16zM7.5 17.5h1M12 17.5h1"/>',
  reloj: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.8h5"/>',
  pausa: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>', sigue: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  tropas: '<path d="M4 14.5c0-5 3.3-8.5 8-8.5s8 3.5 8 8.5zM2.8 14.5h18.4M8 14.5V18l4 1.8 4-1.8v-3.5"/>',
  escudo: '<path d="M12 3 5 5.8v5.4c0 4.4 2.9 8 7 9.8 4.1-1.8 7-5.4 7-9.8V5.800z"/>',
  ataque: '<path d="m5 5 11 11M19 5 8 16M5 5l.4 3M5 5l3 .4M19 5l-.4 3M19 5l-3 .4M6 14.500l3.500 3.500M18 14.500 14.500 18M7.700 16.300 4.500 19.500M16.300 16.300l3.200 3.200"/>',
  mover: '<path d="M4 12h14M13 6.500l5.500 5.500-5.500 5.500"/>',
  tratado: '<path d="M6 3.500h9l3.500 3.500v13.500H6zM9 9h6M9 12.500h6M9 16h3"/>',
  comercio: '<path d="M4 8.500h14M14.500 5l3.500 3.500-3.500 3.500M20 15.500H6M9.500 12 6 15.500 9.500 19"/>',
  alianza: '<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/>',
  gobierno: '<path d="M3.500 9.500 12 4l8.500 5.500zM5.500 9.500v8M10 9.500v8M14 9.500v8M18.500 9.500v8M3.500 20h17"/>',
  mundo: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
  avisos: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 8.500h7M7 12h7M7 15.500h4"/>',
  ordenes: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 1.500-2M4 12l1 1 1.500-2M4 18l1 1 1.500-2"/>',
  meta: '<path d="M6 21V4M6 4.500h12l-2.500 4 2.500 4H6"/>', critica: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.200v.3"/>',
  casa: '<path d="M4 11.500 12 4.500l8 7M6.500 10v9.500h11V10"/>', capas: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500zM3.500 12.500 12 17l8.500-4.500M3.500 16.300 12 20.800l8.500-4.500"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', cerrar: '<path d="m6 6 12 12M18 6 6 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  llave: '<path d="M12 3.500 20.500 12 12 20.500 3.500 12z" fill="#ffcf24"/>', estrella: '<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z" fill="currentColor"/>',
  eco: '<path d="M4 19.500h16M6.500 16v-4M11 16V8M15.500 16v-6M20 16V4.500"/>', tec: '<rect x="7" y="7" width="10" height="10" rx="1.500"/><path d="M10 3.500V7M14 3.500V7M10 17v3.500M14 17v3.500M3.500 10H7M3.500 14H7M17 10h3.500M17 14h3.500"/>', inf: '<path d="M8.500 3.500 4 20.500M15.500 3.500 20 20.500M12 4v3M12 10.500v3M12 17v3"/>'
};
D.mil = D.tropas; D.dip = D.tratado; D.informativa = D.avisos; D.diplomatica = D.tratado; D.economica = D.dinero; D.militar = D.ataque;
export const icon = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[k]}</svg>`;
