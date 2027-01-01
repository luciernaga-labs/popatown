import type { LugarConocido } from '@popatown/core';

/**
 * Los sitios que la gente de Popayán ubica por su nombre. Los nombres son los de OpenStreetMap y los de las recetas de
 * cada edificio, sin siglas y con sus tildes. Los negocios no van, salvo los que ocupan un edificio histórico.
 */
export const lugares: readonly LugarConocido[] = [
  // --- El parque y su marco ---
  { nombre: 'Parque Caldas', partes: ['anillo-explanada'], alcance: 3 },
  { nombre: 'Catedral', partes: ['edificio-197016003', 'atrio-catedral'] },
  { nombre: 'Torre del Reloj', partes: ['edificio-197016016'], alcance: 7 },
  { nombre: 'Palacio Arzobispal', partes: ['conjunto-9820285'] },
  { nombre: 'Alcaldía de Popayán', partes: ['conjunto-7969079'] },
  { nombre: 'Gobernación del Cauca', partes: ['conjunto-9900472'] },

  // --- Hacia el río ---
  { nombre: 'Panteón de los Próceres', partes: ['edificio-712154914'] },
  { nombre: 'Teatro Guillermo Valencia', partes: ['edificio-558017228'] },
  { nombre: 'Museo Guillermo Valencia', partes: ['conjunto-9900463'] },
  { nombre: 'Casa Mosquera', partes: ['conjunto-9900462'] },
  {
    nombre: 'Biblioteca del Banco de la República',
    partes: ['edificio-558017227', 'plaza-biblioteca-empedrado-junto-a-la-biblioteca'],
  },
  {
    nombre: 'Puente del Humilladero',
    partes: [
      'puente-del-humilladero',
      'humilladero-plaza-norte',
      'humilladero-plaza-sur',
      'humilladero-explanada',
    ],
    alcance: 6,
  },
  { nombre: 'Puente de la Custodia', partes: ['puente-de-la-custodia'], alcance: 4 },
  { nombre: 'Reloj de Sol', partes: ['humilladero-disco-del-reloj'] },
  { nombre: 'Hotel La Herrería', partes: ['edificio-712154870'] },
  { nombre: 'Lotería del Cauca', partes: ['edificio-556832996'] },
  { nombre: 'Edificio Edgar Negret', partes: ['edificio-556832998'] },

  // --- Hacia el occidente ---
  {
    nombre: 'Iglesia de San Francisco',
    partes: ['edificio-197022286', 'san-francisco-plazoleta', 'san-francisco-plataforma'],
  },
  { nombre: 'Hotel Dann Monasterio', partes: ['conjunto-9900484'] },
  { nombre: 'Escuela Taller', partes: ['edificio-556832992'] },
  { nombre: 'Casa de la Moneda', partes: ['edificio-556809931'], alcance: 14 },
  { nombre: 'Casa Museo Guillermo León Valencia', partes: ['calle-5-museo-valencia'] },
  { nombre: 'Casa Museo Negret', partes: ['conjunto-10400735'] },
  { nombre: 'Iglesia de San José', partes: ['edificio-238624950', 'san-jose-atrio'] },

  // --- Hacia el sur y el oriente ---
  { nombre: 'Iglesia de San Agustín', partes: ['edificio-558023042'] },
  { nombre: 'Iglesia de La Encarnación', partes: ['edificio-558082364'] },
  { nombre: 'Colegio Mayor del Cauca', partes: ['conjunto-7969313'] },
  { nombre: 'Teatro Bolívar', partes: ['calle-7-sur-k3-1'] },
  { nombre: 'Casa de la Cultura', partes: ['conjunto-10303008'] },
  {
    nombre: 'Iglesia de Santo Domingo',
    partes: ['edificio-558019035', 'plazoleta-santo-domingo'],
  },
  { nombre: 'Universidad del Cauca', partes: ['conjunto-7969080'] },
  { nombre: 'Museo de Arte Religioso', partes: ['conjunto-10302745'] },
  { nombre: 'Iglesia del Carmen', partes: ['conjunto-10302741'] },
  { nombre: 'Palacio Nacional', partes: ['conjunto-19746648', 'palacio-plazoleta'] },
  {
    nombre: 'La Ermita',
    partes: ['edificio-94796859', 'ermita-pie', 'ermita-atrio', 'ermita-descanso-del-costado'],
  },
];
