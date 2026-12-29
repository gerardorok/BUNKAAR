/* Provincias: datos fijos. Cada fila agrupa divisiones administrativas reales (Natural Earth, dominio público).
   Para añadir una provincia basta con una fila nueva y volver a ejecutar «npm run mapa».

   id · nombre · terreno · valor económico · industria · [recurso, cantidad] · fortificación inicial · rasgos · [ciudad, lon, lat] · divisiones reales
   El prefijo del id es el país de origen. Rasgos: capital, puerto, industria, mina, corredor. */

const P = (id, name, terrain, eco, ind, res, fort, tags, city, members) => ({
  id, name, terrain, eco, ind,
  resKind: res[0], res: res[1], fort,
  tags: tags ? tags.split(' ') : [],
  origin: id.slice(0, 3).toUpperCase(),
  city: { name: city[0], lon: city[1], lat: city[2] },
  members: members.split('|')
});

export const PROVINCE_LIST = [
  // ───────── México
  P('mex-centro', 'Valle de México', 'urbano', 7, 3, ['alimentos', 1], 1, 'capital industria', ['Ciudad de México', -99.13, 19.43], 'Distrito Federal|México|Morelos|Hidalgo|Tlaxcala|Puebla'),
  P('mex-noroeste', 'Noroeste', 'desierto', 3, 2, ['minerales', 2], 0, 'puerto mina', ['Hermosillo', -110.96, 29.07], 'Baja California|Baja California Sur|Sonora'),
  P('mex-norte', 'Chihuahua y Durango', 'desierto', 3, 1, ['minerales', 2], 0, 'corredor', ['Chihuahua', -106.08, 28.63], 'Chihuahua|Durango'),
  P('mex-noreste', 'Noreste', 'desierto', 5, 3, ['energía', 1], 0, 'industria corredor', ['Monterrey', -100.31, 25.67], 'Coahuila|Nuevo León|Tamaulipas'),
  P('mex-bajio', 'El Bajío', 'llano', 4, 2, ['alimentos', 1], 0, 'industria', ['Querétaro', -100.39, 20.59], 'Guanajuato|Querétaro|Aguascalientes|San Luis Potosí|Zacatecas'),
  P('mex-occidente', 'Occidente', 'montana', 4, 2, ['alimentos', 2], 0, 'puerto', ['Guadalajara', -103.35, 20.67], 'Jalisco|Colima|Nayarit|Sinaloa|Michoacán'),
  P('mex-golfo', 'Golfo', 'llano', 3, 1, ['petróleo', 3], 0, 'puerto', ['Veracruz', -96.13, 19.17], 'Veracruz|Tabasco'),
  P('mex-sur', 'Sierra del Sur', 'montana', 2, 0, ['minerales', 1], 0, '', ['Oaxaca', -96.72, 17.07], 'Guerrero|Oaxaca'),
  P('mex-chiapas', 'Chiapas', 'selva', 2, 0, ['energía', 2], 0, 'corredor', ['Tuxtla Gutiérrez', -93.12, 16.75], 'Chiapas'),
  P('mex-yucatan', 'Península de Yucatán', 'selva', 3, 0, ['petróleo', 1], 0, 'puerto', ['Mérida', -89.62, 20.97], 'Campeche|Yucatán|Quintana Roo'),

  // ───────── Guatemala
  P('gtm-centro', 'Ciudad de Guatemala y Sur', 'montana', 6, 2, ['alimentos', 1], 1, 'capital industria', ['Ciudad de Guatemala', -90.51, 14.63], 'Guatemala|Sacatepéquez|Chimaltenango|Escuintla|Santa Rosa|Jutiapa|Jalapa|El Progreso'),
  P('gtm-altiplano', 'Altiplano Occidental', 'montana', 3, 1, ['alimentos', 2], 0, '', ['Quetzaltenango', -91.52, 14.84], 'San Marcos|Huehuetenango|Quiché|Totonicapán|Quezaltenango|Sololá|Retalhuleu|Suchitepéquez'),
  P('gtm-verapaces', 'Verapaces e Izabal', 'selva', 3, 1, ['minerales', 1], 0, 'puerto', ['Cobán', -90.37, 15.47], 'Alta Verapaz|Baja Verapaz|Izabal|Zacapa|Chiquimula'),
  P('gtm-peten', 'Petén', 'selva', 2, 0, ['petróleo', 1], 0, '', ['Flores', -89.9, 16.93], 'Petén'),

  // ───────── Belice
  P('blz-cayo', 'Belmopán y Cayo', 'selva', 3, 1, ['alimentos', 1], 1, 'capital', ['Belmopán', -88.77, 17.25], 'Cayo'),
  P('blz-costa', 'Ciudad de Belice', 'urbano', 4, 1, ['alimentos', 1], 1, 'puerto', ['Ciudad de Belice', -88.2, 17.5], 'Belize'),
  P('blz-norte', 'Orange Walk y Corozal', 'llano', 2, 1, ['alimentos', 2], 1, 'industria', ['Orange Walk', -88.56, 18.08], 'Orange Walk|Corozal'),
  P('blz-sur', 'Toledo y Stann Creek', 'selva', 1, 0, ['energía', 1], 1, 'puerto', ['Dangriga', -88.22, 16.97], 'Toledo|Stann Creek'),

  // ───────── El Salvador
  P('slv-centro', 'San Salvador', 'urbano', 5, 2, ['alimentos', 1], 2, 'capital industria', ['San Salvador', -89.19, 13.69], 'La Libertad|San Salvador|Chalatenango|Cuscatlán|La Paz|Cabañas|San Vicente'),
  P('slv-occidente', 'Occidente Cafetalero', 'montana', 3, 1, ['alimentos', 2], 1, 'puerto', ['Santa Ana', -89.56, 13.99], 'Ahuachapán|Santa Ana|Sonsonate'),
  P('slv-oriente', 'Oriente', 'llano', 3, 1, ['energía', 1], 1, 'puerto', ['San Miguel', -88.18, 13.48], 'Usulután|San Miguel|Morazán|La Unión'),

  // ───────── Honduras
  P('hnd-centro', 'Tegucigalpa y Sur', 'montana', 4, 1, ['minerales', 1], 1, 'capital', ['Tegucigalpa', -87.2, 14.09], 'Francisco Morazán|Comayagua|La Paz|Valle|Choluteca|El Paraíso'),
  P('hnd-sula', 'Valle de Sula', 'llano', 4, 2, ['alimentos', 1], 0, 'puerto industria', ['San Pedro Sula', -88.03, 15.5], 'Cortés|Santa Bárbara|Copán|Ocotepeque|Lempira|Intibucá'),
  P('hnd-atlantida', 'Litoral Atlántico', 'selva', 2, 0, ['alimentos', 2], 0, 'puerto', ['La Ceiba', -86.79, 15.78], 'Atlántida|Colón|Yoro|Islas de la Bahía'),
  P('hnd-mosquitia', 'Olancho y La Mosquitia', 'selva', 2, 0, ['energía', 1], 0, '', ['Juticalpa', -86.22, 14.66], 'Olancho|Gracias a Dios'),

  // ───────── Nicaragua
  P('nic-pacifico', 'Pacífico', 'llano', 5, 2, ['alimentos', 2], 1, 'capital puerto', ['Managua', -86.25, 12.13], 'Managua|Masaya|Granada|Carazo|Rivas|León|Chinandega'),
  P('nic-norte', 'Las Segovias', 'montana', 3, 1, ['alimentos', 1], 0, '', ['Matagalpa', -85.92, 12.93], 'Nueva Segovia|Madriz|Estelí|Jinotega|Matagalpa'),
  P('nic-centro', 'Chontales y Río San Juan', 'selva', 2, 0, ['energía', 1], 0, 'corredor', ['Juigalpa', -85.37, 12.11], 'Boaco|Chontales|Rio San Juan'),
  P('nic-caribe', 'Costa Caribe', 'selva', 2, 0, ['minerales', 2], 0, 'puerto mina', ['Bluefields', -83.76, 12.01], 'Atlántico Norte|Atlántico Sur'),

  // ───────── Costa Rica
  P('cri-valle', 'Valle Central', 'montana', 7, 3, ['energía', 2], 1, 'capital industria', ['San José', -84.08, 9.93], 'San José|Cartago|Heredia|Alajuela'),
  P('cri-pacifico', 'Pacífico', 'selva', 4, 0, ['alimentos', 2], 0, 'puerto', ['Puntarenas', -84.83, 9.98], 'Guanacaste|Puntarenas'),
  P('cri-caribe', 'Limón', 'selva', 3, 1, ['alimentos', 1], 0, 'puerto', ['Limón', -83.03, 9.99], 'Limón'),

  // ───────── Panamá
  P('pan-canal', 'Zona del Canal', 'urbano', 8, 2, ['energía', 1], 1, 'capital puerto corredor', ['Ciudad de Panamá', -79.52, 8.98], 'Panama|Colón'),
  P('pan-azuero', 'Provincias Centrales', 'llano', 3, 1, ['alimentos', 2], 0, 'puerto', ['Santiago', -80.98, 8.1], 'Veraguas|Herrera|Los Santos|Coclé'),
  P('pan-chiriqui', 'Chiriquí y Bocas', 'montana', 3, 1, ['minerales', 1], 0, '', ['David', -82.43, 8.43], 'Bocas del Toro|Chiriquí|Ngöbe Buglé'),
  P('pan-darien', 'Darién', 'selva', 1, 0, ['energía', 1], 1, '', ['La Palma', -78.14, 8.41], 'Darién|Emberá|Kuna Yala'),

  // ───────── Cuba
  P('cub-habana', 'La Habana', 'urbano', 5, 2, ['energía', 1], 2, 'capital puerto', ['La Habana', -82.38, 23.13], 'Ciudad de la Habana|Mayabeque|Matanzas'),
  P('cub-occidente', 'Pinar del Río', 'montana', 2, 0, ['alimentos', 1], 1, 'puerto', ['Pinar del Río', -83.7, 22.42], 'Pinar del Río|Artemisa|Isla de la Juventud'),
  P('cub-centro', 'Las Villas', 'llano', 3, 1, ['alimentos', 1], 0, '', ['Santa Clara', -79.97, 22.41], 'Villa Clara|Cienfuegos|Sancti Spíritus'),
  P('cub-camaguey', 'Camagüey', 'llano', 2, 0, ['alimentos', 2], 0, 'puerto', ['Camagüey', -77.92, 21.38], 'Ciego de Ávila|Camagüey|Las Tunas'),
  P('cub-oriente', 'Oriente', 'montana', 3, 1, ['minerales', 2], 1, 'puerto mina', ['Santiago de Cuba', -75.82, 20.02], 'Holguín|Granma|Santiago de Cuba|Guantánamo'),

  // ───────── Haití
  P('hti-principe', 'Puerto Príncipe', 'urbano', 4, 1, ['alimentos', 1], 2, 'capital puerto', ['Puerto Príncipe', -72.34, 18.54], 'Ouest|Sud-Est'),
  P('hti-norte', 'Gran Norte', 'montana', 3, 1, ['minerales', 1], 1, 'puerto', ['Cabo Haitiano', -72.2, 19.76], 'Nord|Nord-Est|Nord-Ouest'),
  P('hti-artibonito', 'Artibonito', 'montana', 2, 0, ['alimentos', 2], 1, '', ['Gonaïves', -72.69, 19.45], "L'Artibonite|Centre"),
  P('hti-sur', 'Gran Sur', 'montana', 2, 0, ['alimentos', 1], 1, 'puerto', ['Les Cayes', -73.75, 18.2], "Sud|Grand'Anse|Nippes"),

  // ───────── República Dominicana
  P('dom-ozama', 'Santo Domingo', 'urbano', 6, 2, ['energía', 1], 1, 'capital puerto industria', ['Santo Domingo', -69.93, 18.48], 'Santo Domingo|Distrito Nacional|San Cristóbal|Monte Plata|Peravia|San José de Ocoa'),
  P('dom-cibao', 'El Cibao', 'montana', 4, 1, ['alimentos', 2], 0, 'puerto', ['Santiago', -70.69, 19.45], 'Santiago|La Vega|Puerto Plata|Espaillat|Hermanas|Duarte|María Trinidad Sánchez|Samaná|Valverde|Santiago Rodríguez|Monte Cristi|Dajabón|Monseñor Nouel|Sánchez Ramírez'),
  P('dom-este', 'El Este', 'llano', 3, 0, ['alimentos', 1], 0, 'puerto', ['La Romana', -68.97, 18.43], 'La Altagracia|El Seybo|Hato Mayor|San Pedro de Macorís|La Romana'),
  P('dom-sur', 'Enriquillo', 'desierto', 2, 0, ['minerales', 1], 1, '', ['Barahona', -71.1, 18.21], 'Azua|Barahona|Pedernales|Independencia|Bahoruco|San Juan|La Estrelleta'),

  // ───────── Puerto Rico
  P('pri-sanjuan', 'San Juan y el Este', 'urbano', 6, 2, ['energía', 1], 1, 'capital puerto industria', ['San Juan', -66.11, 18.45], 'San Juan|Bayamón|Carolina|Guaynabo|Cataño|Toa Baja|Toa Alta|Trujillo Alto|Loíza|Canóvanas|Río Grande|Luquillo|Fajardo|Ceiba|Naguabo|Humacao|Las Piedras|Juncos|Gurabo|Caguas|San Lorenzo|Aguas Buenas|Yabucoa|Vieques|Culebra'),
  P('pri-arecibo', 'Arecibo y el Norte', 'montana', 3, 1, ['alimentos', 1], 1, '', ['Arecibo', -66.72, 18.47], 'Arecibo|Hatillo|Camuy|Barceloneta|Florida|Manatí|Ciales|Morovis|Vega Baja|Vega Alta|Dorado|Corozal|Orocovis|Naranjito|Barranquitas|Comerío|Utuado|Jayuya'),
  P('pri-ponce', 'Ponce y el Sur', 'llano', 3, 1, ['alimentos', 1], 1, 'puerto', ['Ponce', -66.61, 18.01], 'Ponce|Juana Díaz|Villalba|Coamo|Santa Isabel|Salinas|Guayama|Arroyo|Patillas|Maunabo|Aibonito|Cayey|Cidra|Peñuelas|Guayanilla|Yauco|Guánica|Adjuntas'),
  P('pri-mayaguez', 'Mayagüez y el Oeste', 'montana', 2, 0, ['minerales', 1], 1, 'puerto', ['Mayagüez', -67.14, 18.2], 'Mayagüez|Añasco|Rincón|Aguada|Aguadilla|Isabela|Quebradillas|Moca|San Sebastián|Lares|Las Marías|Maricao|Hormigueros|Cabo Rojo|San Germán|Sabana Grande|Lajas'),

  // ───────── Colombia
  P('col-bogota', 'Bogotá y Alto Magdalena', 'montana', 7, 3, ['alimentos', 1], 1, 'capital industria', ['Bogotá', -74.08, 4.61], 'Bogota|Cundinamarca|Tolima|Huila'),
  P('col-antioquia', 'Antioquia y Eje Cafetero', 'montana', 5, 2, ['alimentos', 2], 0, 'industria', ['Medellín', -75.57, 6.25], 'Antioquia|Caldas|Risaralda|Quindío'),
  P('col-caribe', 'Caribe', 'llano', 4, 1, ['alimentos', 1], 0, 'puerto', ['Cartagena', -75.51, 10.4], 'Atlántico|Bolívar|Sucre|Córdoba|San Andrés y Providencia'),
  P('col-guajira', 'La Guajira y Magdalena', 'desierto', 2, 0, ['minerales', 2], 0, 'puerto mina', ['Santa Marta', -74.2, 11.24], 'La Guajira|Cesar|Magdalena'),
  P('col-santander', 'Los Santanderes', 'montana', 3, 1, ['petróleo', 1], 0, 'corredor', ['Bucaramanga', -73.12, 7.13], 'Santander|Norte de Santander|Boyacá'),
  P('col-pacifico', 'Pacífico', 'selva', 4, 1, ['alimentos', 1], 0, 'puerto', ['Cali', -76.53, 3.45], 'Chocó|Valle del Cauca|Cauca|Nariño'),
  P('col-llanos', 'Llanos Orientales', 'llano', 2, 0, ['petróleo', 2], 0, '', ['Villavicencio', -73.63, 4.14], 'Arauca|Casanare|Meta|Vichada'),
  P('col-amazonia', 'Amazonía colombiana', 'selva', 1, 0, ['energía', 1], 0, '', ['Florencia', -75.61, 1.61], 'Caquetá|Putumayo|Amazonas|Guaviare|Vaupés|Guainía'),

  // ───────── Venezuela
  P('ven-caracas', 'Caracas y Centro', 'urbano', 6, 2, ['alimentos', 1], 2, 'capital puerto industria', ['Caracas', -66.9, 10.49], 'Distrito Capital|Vargas|Miranda|Aragua|Carabobo'),
  P('ven-zulia', 'Zulia', 'llano', 3, 1, ['petróleo', 4], 1, 'puerto', ['Maracaibo', -71.64, 10.65], 'Zulia'),
  P('ven-andes', 'Los Andes', 'montana', 3, 1, ['alimentos', 1], 1, 'corredor', ['San Cristóbal', -72.23, 7.77], 'Táchira|Mérida|Trujillo'),
  P('ven-occidente', 'Centroccidente', 'llano', 3, 1, ['petróleo', 1], 0, 'puerto', ['Barquisimeto', -69.35, 10.07], 'Falcón|Lara|Yaracuy|Portuguesa'),
  P('ven-llanos', 'Los Llanos', 'llano', 2, 0, ['alimentos', 2], 0, '', ['San Fernando', -67.47, 7.89], 'Apure|Barinas|Guárico|Cojedes'),
  P('ven-oriente', 'Oriente', 'llano', 3, 1, ['petróleo', 4], 0, 'puerto', ['Barcelona', -64.69, 10.13], 'Anzoátegui|Monagas|Sucre|Nueva Esparta'),
  P('ven-guayana', 'Guayana', 'selva', 2, 1, ['minerales', 3], 0, 'mina', ['Ciudad Guayana', -62.65, 8.35], 'Bolívar|Delta Amacuro'),
  P('ven-amazonas', 'Amazonas', 'selva', 1, 0, ['energía', 1], 0, '', ['Puerto Ayacucho', -67.62, 5.66], 'Amazonas'),

  // ───────── Guyana (sin el Esequibo, que queda fuera del juego)
  P('guy-georgetown', 'Georgetown', 'urbano', 5, 1, ['petróleo', 2], 1, 'capital puerto', ['Georgetown', -58.16, 6.8], 'Demerara-Mahaica'),
  P('guy-demerara', 'Demerara Occidental', 'llano', 3, 1, ['alimentos', 2], 1, 'puerto', ['Vreed en Hoop', -58.2, 6.81], 'Essequibo Islands-West Demerara'),
  P('guy-linden', 'Linden y Alto Demerara', 'selva', 2, 1, ['minerales', 3], 0, 'mina industria', ['Linden', -58.31, 6.0], 'Upper Demerara-Berbice'),
  P('guy-berbice', 'Berbice', 'selva', 3, 0, ['alimentos', 2], 1, 'puerto', ['Nueva Ámsterdam', -57.52, 6.25], 'Mahaica-Berbice|East Berbice-Corentyne'),

  // ───────── Surinam
  P('sur-paramaribo', 'Paramaribo', 'urbano', 5, 2, ['petróleo', 1], 1, 'capital puerto industria', ['Paramaribo', -55.17, 5.83], 'Paramaribo|Wanica|Commewijne|Saramacca|Para'),
  P('sur-nickerie', 'Nickerie y Coronie', 'llano', 2, 0, ['alimentos', 2], 1, 'puerto', ['Nieuw Nickerie', -56.99, 5.94], 'Nickerie|Coronie'),
  P('sur-marowijne', 'Marowijne y Brokopondo', 'selva', 2, 1, ['minerales', 2], 0, 'mina', ['Moengo', -54.4, 5.62], 'Marowijne|Brokopondo'),
  P('sur-sipaliwini', 'Sipaliwini', 'selva', 1, 0, ['minerales', 2], 1, '', ['Apetina', -55.05, 3.5], 'Sipaliwini'),

  // ───────── Ecuador
  P('ecu-quito', 'Quito y Sierra Norte', 'montana', 5, 2, ['alimentos', 1], 1, 'capital', ['Quito', -78.52, -0.22], 'Pichincha|Imbabura|Carchi|Cotopaxi|Tungurahua'),
  P('ecu-guayas', 'Guayaquil', 'llano', 5, 2, ['alimentos', 2], 0, 'puerto industria', ['Guayaquil', -79.9, -2.19], 'Guayas|Santa Elena|Los Rios|El Oro|Galápagos'),
  P('ecu-manabi', 'Manabí y Esmeraldas', 'selva', 3, 0, ['alimentos', 1], 0, 'puerto', ['Manta', -80.71, -0.95], 'Manabi|Esmeraldas|Santo Domingo de los Tsáchilas'),
  P('ecu-austro', 'El Austro', 'montana', 3, 1, ['minerales', 1], 0, '', ['Cuenca', -79, -2.9], 'Azuay|Loja|Cañar|Chimborazo|Bolivar'),
  P('ecu-oriente', 'Oriente', 'selva', 2, 0, ['petróleo', 3], 0, '', ['Puyo', -78, -1.49], 'Sucumbios|Orellana|Napo|Pastaza|Morona Santiago|Zamora Chinchipe'),

  // ───────── Perú
  P('per-lima', 'Lima e Ica', 'desierto', 7, 3, ['alimentos', 1], 1, 'capital puerto industria', ['Lima', -77.04, -12.05], 'Lima|Lima Province|Callao|Ica'),
  P('per-norte', 'Costa Norte', 'desierto', 4, 1, ['alimentos', 2], 0, 'puerto', ['Trujillo', -79.03, -8.11], 'Tumbes|Piura|Lambayeque|La Libertad'),
  P('per-nororiente', 'Cajamarca y San Martín', 'montana', 2, 0, ['minerales', 2], 0, 'mina', ['Cajamarca', -78.51, -7.16], 'Cajamarca|Amazonas|San Martín'),
  P('per-loreto', 'Loreto', 'selva', 1, 0, ['petróleo', 1], 0, '', ['Iquitos', -73.25, -3.75], 'Loreto'),
  P('per-sierra', 'Sierra Central', 'montana', 3, 1, ['minerales', 2], 0, 'mina', ['Huancayo', -75.21, -12.07], 'Áncash|Huánuco|Pasco|Junín|Huancavelica|Ayacucho'),
  P('per-selva', 'Ucayali y Madre de Dios', 'selva', 1, 0, ['energía', 1], 0, '', ['Pucallpa', -74.55, -8.38], 'Ucayali|Madre de Dios'),
  P('per-cusco', 'Cusco y Puno', 'montana', 3, 0, ['energía', 2], 0, 'corredor', ['Cusco', -71.97, -13.53], 'Cusco|Apurímac|Puno'),
  P('per-sur', 'Arequipa y Tacna', 'desierto', 3, 1, ['minerales', 2], 0, 'puerto mina', ['Arequipa', -71.54, -16.41], 'Arequipa|Moquegua|Tacna'),

  // ───────── Bolivia
  P('bol-lapaz', 'La Paz', 'montana', 4, 1, ['minerales', 1], 2, 'capital', ['La Paz', -68.15, -16.5], 'La Paz'),
  P('bol-altiplano', 'Oruro y Potosí', 'montana', 3, 1, ['minerales', 4], 1, 'mina', ['Potosí', -65.75, -19.58], 'Oruro|Potosí'),
  P('bol-cochabamba', 'Cochabamba', 'montana', 3, 1, ['alimentos', 1], 0, 'corredor', ['Cochabamba', -66.16, -17.39], 'Cochabamba'),
  P('bol-santacruz', 'Santa Cruz', 'llano', 4, 1, ['alimentos', 2], 0, 'industria', ['Santa Cruz', -63.18, -17.78], 'Santa Cruz'),
  P('bol-chaco', 'Tarija y Chuquisaca', 'montana', 2, 0, ['energía', 3], 0, '', ['Tarija', -64.73, -21.53], 'Chuquisaca|Tarija'),
  P('bol-amazonia', 'Beni y Pando', 'selva', 1, 0, ['alimentos', 1], 0, '', ['Trinidad', -64.9, -14.83], 'Pando|El Beni'),

  // ───────── Brasil
  P('bra-brasilia', 'Brasilia y Goiás', 'llano', 5, 1, ['alimentos', 2], 1, 'capital corredor', ['Brasilia', -47.93, -15.78], 'Goiás|Distrito Federal'),
  P('bra-saopaulo', 'São Paulo', 'urbano', 8, 4, ['alimentos', 1], 0, 'puerto industria', ['São Paulo', -46.63, -23.55], 'São Paulo'),
  P('bra-rio', 'Río de Janeiro', 'urbano', 5, 1, ['petróleo', 3], 0, 'puerto', ['Río de Janeiro', -43.2, -22.91], 'Rio de Janeiro|Espírito Santo'),
  P('bra-minas', 'Minas Gerais', 'montana', 4, 2, ['minerales', 2], 0, 'mina industria', ['Belo Horizonte', -43.94, -19.92], 'Minas Gerais'),
  P('bra-parana', 'Paraná y Santa Catarina', 'llano', 4, 2, ['energía', 2], 0, 'puerto industria', ['Curitiba', -49.27, -25.43], 'Paraná|Santa Catarina'),
  P('bra-gaucho', 'Río Grande del Sur', 'llano', 4, 1, ['alimentos', 2], 1, 'puerto', ['Porto Alegre', -51.23, -30.03], 'Rio Grande do Sul'),
  P('bra-bahia', 'Bahía', 'llano', 3, 1, ['petróleo', 1], 0, 'puerto', ['Salvador', -38.5, -12.97], 'Bahia'),
  P('bra-nordeste', 'Nordeste', 'desierto', 4, 1, ['alimentos', 1], 0, 'puerto', ['Recife', -34.88, -8.05], 'Ceará|Rio Grande do Norte|Paraíba|Pernambuco|Alagoas|Sergipe'),
  P('bra-meionorte', 'Maranhão y Tocantins', 'llano', 2, 0, ['alimentos', 1], 0, 'puerto', ['São Luís', -44.3, -2.53], 'Maranhão|Piauí|Tocantins'),
  P('bra-para', 'Pará y Amapá', 'selva', 2, 0, ['minerales', 3], 0, 'puerto mina', ['Belém', -48.5, -1.46], 'Pará|Amapá'),
  P('bra-amazonas', 'Amazonas y Roraima', 'selva', 2, 1, ['energía', 1], 0, '', ['Manaos', -60.02, -3.12], 'Amazonas|Roraima'),
  P('bra-acre', 'Acre y Rondônia', 'selva', 1, 0, ['alimentos', 1], 0, '', ['Porto Velho', -63.9, -8.76], 'Acre|Rondônia'),
  P('bra-matogrosso', 'Mato Grosso', 'llano', 2, 0, ['alimentos', 3], 0, '', ['Cuiabá', -56.1, -15.6], 'Mato Grosso'),
  P('bra-pantanal', 'Mato Grosso del Sur', 'llano', 2, 0, ['alimentos', 2], 0, 'corredor', ['Campo Grande', -54.62, -20.45], 'Mato Grosso do Sul'),

  // ───────── Paraguay
  P('pry-asuncion', 'Asunción', 'llano', 5, 1, ['alimentos', 1], 2, 'capital', ['Asunción', -57.58, -25.28], 'Asunción|Central|Cordillera|Paraguarí|Ñeembucú'),
  P('pry-este', 'Alto Paraná e Itaipú', 'llano', 4, 2, ['energía', 4], 1, 'industria', ['Ciudad del Este', -54.61, -25.51], 'Alto Paraná|Itapúa|Caaguazú|Caazapá|Guairá|Misiones'),
  P('pry-norte', 'San Pedro y Amambay', 'selva', 2, 0, ['alimentos', 2], 1, 'corredor', ['Concepción', -57.43, -23.41], 'Concepción|Amambay|San Pedro|Canindeyú'),
  P('pry-chaco', 'Chaco Paraguayo', 'desierto', 2, 0, ['alimentos', 1], 2, '', ['Filadelfia', -60.03, -22.35], 'Boquerón|Alto Paraguay|Presidente Hayes'),

  // ───────── Uruguay
  P('ury-montevideo', 'Montevideo', 'urbano', 6, 2, ['alimentos', 1], 2, 'capital puerto', ['Montevideo', -56.19, -34.9], 'Montevideo|Canelones|San José|Florida'),
  P('ury-litoral', 'Litoral', 'llano', 4, 1, ['alimentos', 2], 1, 'industria', ['Salto', -57.96, -31.38], 'Artigas|Salto|Paysandú|Río Negro|Soriano|Colonia'),
  P('ury-norte', 'Tacuarembó y Norte', 'llano', 2, 0, ['alimentos', 2], 1, '', ['Tacuarembó', -55.98, -31.71], 'Rivera|Tacuarembó|Durazno|Flores|Cerro Largo'),
  P('ury-este', 'Punta del Este', 'llano', 3, 0, ['energía', 1], 1, 'puerto', ['Maldonado', -54.95, -34.91], 'Maldonado|Rocha|Treinta y Tres|Lavalleja'),

  // ───────── Argentina
  P('arg-bsas', 'Buenos Aires', 'urbano', 8, 3, ['alimentos', 2], 1, 'capital puerto industria', ['Buenos Aires', -58.42, -34.61], 'Ciudad de Buenos Aires|Buenos Aires'),
  P('arg-cordoba', 'Córdoba y San Luis', 'llano', 4, 2, ['alimentos', 2], 0, 'industria corredor', ['Córdoba', -64.18, -31.42], 'Córdoba|San Luis'),
  P('arg-santafe', 'Santa Fe', 'llano', 4, 1, ['alimentos', 2], 0, 'corredor', ['Rosario', -60.64, -32.95], 'Santa Fe'),
  P('arg-mesopotamia', 'Mesopotamia', 'selva', 3, 0, ['energía', 1], 0, '', ['Corrientes', -58.83, -27.47], 'Misiones|Corrientes|Entre Ríos'),
  P('arg-chaco', 'Chaco Argentino', 'selva', 1, 0, ['alimentos', 1], 0, '', ['Resistencia', -58.99, -27.45], 'Chaco|Formosa|Santiago del Estero'),
  P('arg-noa', 'Noroeste', 'montana', 2, 0, ['minerales', 2], 0, 'mina', ['Salta', -65.41, -24.79], 'Jujuy|Salta|Tucumán|Catamarca'),
  P('arg-cuyo', 'Cuyo', 'montana', 3, 1, ['minerales', 1], 0, 'corredor', ['Mendoza', -68.84, -32.89], 'Mendoza|San Juan|La Rioja'),
  P('arg-comahue', 'Pampa y Comahue', 'desierto', 2, 0, ['petróleo', 3], 0, '', ['Neuquén', -68.06, -38.95], 'La Pampa|Neuquén|Río Negro'),
  P('arg-patagonia', 'Patagonia', 'desierto', 2, 0, ['petróleo', 1], 0, 'puerto', ['Comodoro Rivadavia', -67.48, -45.86], 'Chubut|Santa Cruz|Tierra del Fuego'),

  // ───────── Chile
  P('chl-santiago', 'Santiago', 'montana', 7, 3, ['alimentos', 1], 1, 'capital industria', ['Santiago', -70.65, -33.45], "Región Metropolitana de Santiago|Libertador General Bernardo O'Higgins"),
  P('chl-nortegrande', 'Norte Grande', 'desierto', 4, 1, ['minerales', 4], 1, 'puerto mina', ['Antofagasta', -70.4, -23.65], 'Arica y Parinacota|Tarapacá|Antofagasta'),
  P('chl-nortechico', 'Norte Chico', 'desierto', 2, 0, ['minerales', 2], 1, 'mina', ['La Serena', -71.25, -29.9], 'Atacama|Coquimbo'),
  P('chl-valparaiso', 'Valparaíso', 'montana', 4, 1, ['alimentos', 1], 0, 'puerto', ['Valparaíso', -71.61, -33.05], 'Valparaíso'),
  P('chl-biobio', 'Maule y Biobío', 'montana', 3, 1, ['energía', 1], 0, 'puerto industria', ['Concepción', -73.05, -36.83], 'Maule|Ñuble|Bío-Bío'),
  P('chl-lagos', 'Araucanía y Los Lagos', 'selva', 2, 0, ['alimentos', 2], 0, 'puerto', ['Puerto Montt', -72.94, -41.47], 'La Araucanía|Los Ríos|Los Lagos'),
  P('chl-austral', 'Patagonia Chilena', 'montana', 1, 0, ['energía', 1], 0, 'puerto', ['Punta Arenas', -70.92, -53.16], 'Aisén del General Carlos Ibáñez del Campo|Magallanes y Antártica Chilena')
];

export const PROVINCES = Object.fromEntries(PROVINCE_LIST.map(p => [p.id, p]));

/* Llaves del continente: posiciones estratégicas que cuentan para un objetivo público */
export const KEYS = {
  'mex-noreste': 'Frontera Norte', 'cub-habana': 'Llave del Golfo', 'pan-canal': 'Canal de Panamá', 'ven-zulia': 'Petróleo del Zulia',
  'col-antioquia': 'Eje Andino', 'bra-para': 'Boca del Amazonas', 'bol-altiplano': 'Triángulo del Litio', 'chl-nortegrande': 'Cobre de Atacama',
  'pry-este': 'Represa de Itaipú', 'arg-bsas': 'Río de la Plata', 'hnd-sula': 'Istmo Centroamericano', 'per-norte': 'Costa del Pacífico'
};

/* Rutas marítimas: permiten mover tropas y desembarcar (con penalización) entre provincias sin frontera terrestre. */
export const SEA_LINKS = [
  ['cub-occidente', 'mex-yucatan'], ['cub-habana', 'mex-golfo'], ['cub-oriente', 'hti-norte'], ['cub-centro', 'hnd-atlantida'],
  ['hti-sur', 'col-guajira'], ['dom-ozama', 'ven-occidente'], ['dom-este', 'ven-oriente'],
  ['slv-oriente', 'nic-pacifico'], ['slv-occidente', 'mex-chiapas'], ['nic-caribe', 'col-caribe'], ['cri-caribe', 'cub-camaguey'],
  ['pan-canal', 'col-caribe'], ['pan-azuero', 'ecu-manabi'], ['cri-pacifico', 'ecu-guayas'], ['mex-occidente', 'gtm-centro'],
  ['ury-montevideo', 'arg-bsas'], ['ury-este', 'bra-parana'], ['arg-patagonia', 'ury-este'],
  ['per-lima', 'chl-valparaiso'], ['per-norte', 'ecu-manabi'], ['bra-para', 'ven-guayana'],
  ['pri-mayaguez', 'dom-este'], ['pri-ponce', 'ven-oriente'], ['pri-sanjuan', 'cub-oriente'],
  ['guy-georgetown', 'ven-oriente'], ['blz-sur', 'hnd-sula']
];
