import { abrirCalles, type Ciudad } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };
import { alumbrado, conFocos } from './alumbrado.ts';
import { animales } from './animales.ts';
import { aplicarRecetas } from './aplicar-recetas.ts';
import { arboles, especies } from './arboles/parque-caldas.ts';
import { biblioteca } from './fachadas/biblioteca.ts';
import { calle3 } from './fachadas/calle-3.ts';
import { calle3Carrera6 } from './fachadas/calle-3-carrera-6.ts';
import { calle4Carrera1 } from './fachadas/calle-4-carrera-1.ts';
import { calle4Carrera2 } from './fachadas/calle-4-carrera-2.ts';
import { calle4Carrera3 } from './fachadas/calle-4-carrera-3.ts';
import { calle4Carrera4 } from './fachadas/calle-4-carrera-4.ts';
import { calle4Carrera5 } from './fachadas/calle-4-carrera-5.ts';
import { conCalle4Carrera6 } from './fachadas/calle-4-carrera-6.ts';
import { calle4Carrera7 } from './fachadas/calle-4-carrera-7.ts';
import { calle5Carrera3 } from './fachadas/calle-5-carrera-3.ts';
import { calle5Carrera4 } from './fachadas/calle-5-carrera-4.ts';
import { calle5Carrera5 } from './fachadas/calle-5-carrera-5.ts';
import { calle5Carrera6 } from './fachadas/calle-5-carrera-6.ts';
import { calle5Carrera7 } from './fachadas/calle-5-carrera-7.ts';
import { carrera3 } from './fachadas/carrera-3.ts';
import { carrera4 } from './fachadas/carrera-4.ts';
import { carrera6, conCarrera6 } from './fachadas/carrera-6.ts';
import { carrera7 } from './fachadas/carrera-7.ts';
import { carrera8 } from './fachadas/carrera-8.ts';
import { conDesgaste } from './fachadas/desgaste.ts';
import { museoValencia } from './fachadas/museo-valencia.ts';
import { parqueCaldas } from './fachadas/parque-caldas.ts';
import { teatro } from './fachadas/teatro.ts';
import { gente } from './gente.ts';
import { objetosDeJardin } from './jardines.ts';
import { luz } from './luz.ts';
import { modelosDeLaErmita, objetosDeLaErmita } from './objetos/ermita.ts';
import { modelosDeJardin } from './objetos/jardines.ts';
import { modelos, objetos } from './objetos/parque-caldas.ts';
import { modelosDePuestos } from './objetos/puestos.ts';
import { oriente } from './oriente.ts';
import { ORIGEN } from './origen.ts';
import { paseo } from './paseo.ts';
import { humo, negocios, objetosDePuestos } from './puestos.ts';
import { plataformaDeLaBiblioteca } from './suelo/biblioteca.ts';
import { andenesDe, calles, franjasDe, porCuadras, sinCarros, sinTapadas } from './suelo/calles.ts';
import { dibujos } from './suelo/dibujos.ts';
import { subidaDeLaErmita } from './suelo/ermita.ts';
import { anillo, caminos, trazado } from './suelo/parque-caldas.ts';
import { franjasDeLaPlazoleta } from './suelo/plazoleta.ts';
import { terreno } from './terreno.ts';
import { trafico, vehiculos } from './vehiculos.ts';
import { viento } from './viento.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias, suelos } = centro as unknown as Required<
  Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>
>;

const viasDeCarros = sinCarros(
  sinTapadas(aplicarRecetas(porCuadras([...vias, ...oriente.vias]), calles)),
);
const contornoDeLaErmita = calle5Carrera3['edificio-94796859']?.contorno ?? [];

/** Tienen detalles medidos sobre su muro. Las de las calles 4 y 5 no van: su contorno ya respeta la calle. */
const casasFijas = new Set(Object.keys(parqueCaldas));

export const popayan: Ciudad = {
  id: 'popayan',
  nombre: 'Popayán',
  origen: ORIGEN,
  terreno,
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3.6,
    colores: {
      cielo: 0x7ea9dc,
      suelo: 0xb9b4a4,
      via: 0x6c6b63,
      muro: 0xf8f6f1,
      techo: 0x8c6350,
      carpinteria: 0x5a4034,
      hierro: 0x202224,
      piedra: 0xcfc6b6,
      bordillo: 0x6b6864,
      caraDeBordillo: 0x4a4845,
      superficies: { anden: 0x8f8a80, piedra: 0x8b8985, pasto: 0x6d7049 },
    },
    // Beige rosado, medido por Arte al pie de la Torre. La fuerza es la de la foto.
    desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 },
  },
  luz: { ...luz, alumbrado },
  viento,
  humo,
  // Los faroles nuevos de las calles 4 y 5 van apagados: parte de ellas queda fuera del mapa de luz.
  edificios: abrirCalles(
    aplicarRecetas([...edificios, ...oriente.edificios], {
      ...conCarrera6(conCalle4Carrera6(conFocos(conDesgaste(parqueCaldas)))),
      ...calle4Carrera5,
      ...calle4Carrera4,
      ...calle4Carrera3,
      ...calle4Carrera2,
      ...calle4Carrera1,
      ...calle5Carrera6,
      ...calle5Carrera5,
      ...calle5Carrera4,
      ...calle5Carrera3,
      ...calle5Carrera7,
      ...calle4Carrera7,
      ...carrera8,
      ...carrera4,
      ...carrera3,
      'edificio-558017228': teatro,
      ...carrera7,
      ...calle3,
      ...carrera6,
      ...calle3Carrera6,
      ...biblioteca,
      'conjunto-9900463': museoValencia,
    }),
    franjasDe(viasDeCarros),
    ORIGEN,
    casasFijas,
  ),
  vias: [...viasDeCarros, ...caminos],
  // Gana la última: el jardín tapa la explanada y el trazado tapa el jardín.
  suelos: [
    ...andenesDe(viasDeCarros),
    ...anillo,
    ...suelos,
    ...oriente.suelos,
    ...subidaDeLaErmita(contornoDeLaErmita),
    ...franjasDeLaPlazoleta,
    ...plataformaDeLaBiblioteca,
    ...trazado,
  ],
  vehiculos,
  trafico,
  dibujos,
  especies,
  arboles,
  modelos: { ...modelos, ...modelosDePuestos, ...modelosDeJardin, ...modelosDeLaErmita },
  objetos: [...objetos, ...objetosDePuestos, ...objetosDeJardin, ...objetosDeLaErmita],
  negocios,
  gente,
  animales,
  paseo,
  creditos: [
    {
      texto: '© Colaboradores de OpenStreetMap',
      enlace: 'https://www.openstreetmap.org/copyright',
    },
    {
      texto: 'Alturas: © DLR e.V. y Airbus, Copernicus GLO-30',
      enlace:
        'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
    },
  ],
};
