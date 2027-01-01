import { abrirCalles, type Ciudad, enderezarCalles } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };
import { afluencia } from './afluencia.ts';
import { alumbrado, conFocos } from './alumbrado.ts';
import { animales, companero } from './animales.ts';
import { aplicarRecetas, juntarRecetas } from './aplicar-recetas.ts';
import { especiesDeLaCarrera11, guayacanesDeLaCarrera11 } from './arboles/carrera-11.ts';
import { arbolesDelNegret } from './arboles/edificio-negret.ts';
import { arbolesDeLaHerreria } from './arboles/herreria.ts';
import { arbolesDelMolino } from './arboles/molino.ts';
import { arboles, especies } from './arboles/parque-caldas.ts';
import { arbolesDeLaPlaza } from './arboles/plaza-de-la-biblioteca.ts';
import { palmaDelHotel, palmasDeSanFrancisco } from './arboles/san-francisco.ts';
import { arbolesDelUlloa, especiesDelUlloa } from './arboles/ulloa.ts';
import { aves } from './aves.ts';
import { horariosDeBaile, objetosDeBailes } from './bailes.ts';
import { basurita } from './basurita.ts';
import { calle5Carrera3 } from './fachadas/calle-5-carrera-3.ts';
import { conCiegos } from './fachadas/ciegos.ts';
import { cuadras } from './fachadas/cuadras.ts';
import { fachadasEstimadas } from './fachadas/estimadas.ts';
import { hojas } from './fachadas/hojas.ts';
import { lotesDeLaCalle5 } from './fachadas/lotes-de-la-calle-5.ts';
import { lotesDeLaCalle6 } from './fachadas/lotes-de-la-calle-6.ts';
import { lotesDeLaCalle7 } from './fachadas/lotes-de-la-calle-7.ts';
import { lotesDeLaCalle7A } from './fachadas/lotes-de-la-calle-7-a.ts';
import { lotesDeLaCalle7B } from './fachadas/lotes-de-la-calle-7-b.ts';
import { lotesDeLaCalle7C } from './fachadas/lotes-de-la-calle-7-c.ts';
import { lotesDeLaCalle7D } from './fachadas/lotes-de-la-calle-7-d.ts';
import { lotesDeLaCarrera9 } from './fachadas/lotes-de-la-carrera-9.ts';
import { lotesDelMolino } from './fachadas/lotes-del-molino.ts';
import { lotesSinMapa } from './fachadas/lotes-sin-mapa.ts';
import { parqueCaldas } from './fachadas/parque-caldas.ts';
import { antesDeLaReja, puntaDelMapa } from './fachadas/portada-del-convento.ts';
import { recentrar } from './fachadas/recentrar.ts';
import { conVidrios } from './fachadas/vidrios.ts';
import { festivos } from './festivos.ts';
import { poblarCalles } from './gente.ts';
import { objetosDeJardin } from './jardines.ts';
import { lugares } from './lugares.ts';
import { luz } from './luz.ts';
import { nororiente } from './nororiente.ts';
import { norte } from './norte.ts';
import { arboleda, modelosDeLaArboleda } from './objetos/arboleda.ts';
import { modelosDeLaAvenida, objetosDeLaAvenida } from './objetos/avenida.ts';
import { modelosDeBailes } from './objetos/bailes.ts';
import { modelosDeLaCarrera11, objetosDeLaCarrera11 } from './objetos/carrera-11.ts';
import { modelosDeLaCasaMosquera, objetosDeLaCasaMosquera } from './objetos/casa-mosquera.ts';
import { modelosDelNegret, objetosDelNegret } from './objetos/edificio-negret.ts';
import { modelosDeLaErmita, objetosDeLaErmita } from './objetos/ermita.ts';
import { modelosDeLaHerreria, objetosDeLaHerreria } from './objetos/herreria.ts';
import { modelosDelHotel, objetosDelHotel } from './objetos/hotel-dann.ts';
import { modelosDelHumilladero, objetosDelHumilladero } from './objetos/humilladero.ts';
import { modelosDeJardin } from './objetos/jardines.ts';
import { modelosDeLaLadera, objetosDeLaLadera } from './objetos/ladera-del-reloj.ts';
import { modelosDeLaLoteria, objetosDeLaLoteria } from './objetos/loteria.ts';
import { modelosDelPalacio, objetosDelPalacio } from './objetos/palacio-nacional.ts';
import { modelos, objetos } from './objetos/parque-caldas.ts';
import { modelosDelParqueadero, objetosDelParqueadero } from './objetos/parqueadero-anarkos.ts';
import {
  horariosDeLaPlaza,
  modelosDeLaPlaza,
  objetosDeLaPlaza,
} from './objetos/plaza-de-la-biblioteca.ts';
import { modelosDePuestos } from './objetos/puestos.ts';
import { modelosDeSanFrancisco, objetosDeSanFrancisco } from './objetos/san-francisco.ts';
import { modelosDeSantoDomingo, objetosDeSantoDomingo } from './objetos/santo-domingo.ts';
import { modelosDeLaTerraza, objetosDeLaTerraza } from './objetos/terraza-del-colegio.ts';
import { occidente } from './occidente.ts';
import { oriente, puestasDesdeElEje } from './oriente.ts';
import { ORIGEN } from './origen.ts';
import { paseo } from './paseo.ts';
import { humo, negocios, objetosDePuestos } from './puestos.ts';
import { modelosDeSemaforo, objetosDeSemaforo, semaforos } from './semaforos.ts';
import { sonidos } from './sonidos.ts';
import {
  apartarLaQueBaja,
  cebras,
  salirPorLaEsquina,
  suelosDeLaAvenida,
  viasDeLaAvenida,
} from './suelo/avenida.ts';
import { plataformaDeLaBiblioteca } from './suelo/biblioteca.ts';
import { andenEscolar, senalesEscolares } from './suelo/calle-4-escolar.ts';
import { andenDeLaCalle4, correrLaCalle4, senalesDeLaCalle4 } from './suelo/calle-4-occidente.ts';
import { andenesDe, calles, franjasDe, porCuadras, sinCarros, sinTapadas } from './suelo/calles.ts';
import { alinearCasas, fijarEjes } from './suelo/calles-6-y-7.ts';
import { revestimientosDeLaBiblioteca } from './suelo/caras-de-la-biblioteca.ts';
import { andenDeLaCarrera6, senalesDeLaCarrera6 } from './suelo/carrera-6.ts';
import {
  andenDeLaMoneda,
  andenDelColegio,
  antejardinDelParqueadero,
  ensancharLaCarrera11,
  viasDeLaCarrera11,
} from './suelo/carrera-11.ts';
import { dibujos } from './suelo/dibujos.ts';
import { terrazaDelNegret } from './suelo/edificio-negret.ts';
import { subidaDeLaErmita } from './suelo/ermita.ts';
import {
  llegarDerechoAlCruce,
  revestimientosDeLaHerreria,
  suelosDeLaHerreria,
} from './suelo/herreria.ts';
import { suelosDelHotel } from './suelo/hotel-dann.ts';
import { CESPED, laderaDelMolino, puentes, suelosDelHumilladero } from './suelo/humilladero.ts';
import { rellanoDeLaCalle2, suelosDeLaLadera } from './suelo/ladera-del-reloj.ts';
import { revestimientosDelHumilladero } from './suelo/ladrillo.ts';
import { suelosDeLaLoteria } from './suelo/loteria.ts';
import { murales } from './suelo/murales.ts';
import { pradosDelOccidente, suelosDelOccidente } from './suelo/occidente.ts';
import { revestimientosDelMolino } from './suelo/orillas-del-molino.ts';
import { plazoletaDelPalacio } from './suelo/palacio-nacional.ts';
import { anillo, caminos, trazado } from './suelo/parque-caldas.ts';
import { suelosDelParqueadero } from './suelo/parqueadero-anarkos.ts';
import { senalesDeLasCalles, viasDeConcreto } from './suelo/pavimento.ts';
import { andenesDeLas6y7, calzadaDeLas6y7 } from './suelo/piso-calles-6-y-7.ts';
import { suelosDeLaPlaza } from './suelo/plaza-de-la-biblioteca.ts';
import { franjasDeLaPlazoleta } from './suelo/plazoleta.ts';
import {
  alPieDelMuro,
  plazoletaDeSanFrancisco,
  revestimientosDeSanFrancisco,
} from './suelo/san-francisco.ts';
import { atrioDeSanJose } from './suelo/san-jose.ts';
import { plazoletaDeSantoDomingo } from './suelo/santo-domingo.ts';
import { sur } from './sur.ts';
import { terreno } from './terreno.ts';
import { trafico, vehiculos } from './vehiculos.ts';
import { viento } from './viento.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias, suelos } = centro as unknown as Required<
  Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>
>;

const viasConAncho = aplicarRecetas(
  porCuadras([...vias, ...oriente.vias, ...norte.vias, ...occidente.vias, ...sur.vias]),
  { ...calles, ...viasDeLaAvenida, ...viasDeLaCarrera11 },
);
// Aparte: juntas, la receta del concreto taparía la del ancho.
const viasDeCarros = sinCarros(sinTapadas(aplicarRecetas(viasConAncho, viasDeConcreto)));
/** Tienen detalles medidos sobre su muro. Las de las calles 4 y 5 no van: su contorno ya respeta la calle. */
const casasFijas = new Set(Object.keys(parqueCaldas));

const casas = alinearCasas(
  abrirCalles(
    aplicarRecetas(
      [
        ...edificios,
        ...oriente.edificios,
        ...norte.edificios,
        ...occidente.edificios,
        ...nororiente.edificios,
        ...sur.edificios,
        ...lotesDelMolino,
        ...lotesDeLaCalle5,
        ...lotesDeLaCalle6,
        ...lotesDeLaCalle7,
        ...lotesDeLaCalle7C,
        ...lotesDeLaCalle7D,
        ...lotesDeLaCalle7B,
        ...lotesDeLaCalle7A,
        ...lotesSinMapa,
        ...lotesDeLaCarrera9,
        ...antesDeLaReja,
      ],
      juntarRecetas(cuadras),
    ),
    franjasDe(viasDeCarros),
    ORIGEN,
    casasFijas,
  ),
).map(recentrar);
const alEje = new Set([...nororiente.edificios.map(({ id }) => id), ...puestasDesdeElEje]);
const viasRectas = ensancharLaCarrera11(
  fijarEjes(
    enderezarCalles(
      viasDeCarros,
      // Las puestas desde el eje de su calle ya la dejan en la mitad. Contarlas solo correría las demás calles.
      [...casas.filter(({ id }) => !alEje.has(id)), puntaDelMapa],
      ORIGEN,
    )
      .map(apartarLaQueBaja)
      .map(salirPorLaEsquina)
      .map(llegarDerechoAlCruce)
      .map(correrLaCalle4),
  ),
);
const contornoDeLaErmita = calle5Carrera3['edificio-94796859']?.contorno ?? [];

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
      // La tierra solo se ve en la orilla del río: la de los jardines trae su color.
      superficies: { anden: 0x8f8a80, piedra: 0x8b8985, pasto: 0x6d7049, tierra: 0x6f634f },
    },
    // Beige rosado, medido por Arte al pie de la Torre. La fuerza es la de la foto.
    desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 },
    pavimento: { concreto: 0x8f8c83 },
    hojas,
  },
  luz: { ...luz, alumbrado },
  viento,
  humo,
  edificios: conFocos(conVidrios(conCiegos(casas))),
  fachadasEstimadas,
  lugares,
  livianas: basurita,
  vias: [...viasRectas, ...nororiente.vias, ...caminos],
  // Gana la última: el jardín tapa la explanada y el trazado tapa el jardín.
  suelos: [
    alPieDelMuro,
    ...andenesDeLas6y7,
    ...andenesDe(viasRectas),
    ...andenDeLaCalle4(viasRectas),
    ...andenEscolar(viasRectas),
    ...andenDeLaCarrera6(viasRectas),
    ...anillo,
    ...suelos,
    ...oriente.suelos,
    ...occidente.suelos,
    ...laderaDelMolino(viasRectas),
    ...pradosDelOccidente(viasRectas),
    ...suelosDeLaAvenida(viasRectas),
    ...suelosDelParqueadero,
    ...senalesDeLasCalles(viasRectas),
    ...senalesDeLaCalle4(viasRectas),
    ...senalesEscolares(viasRectas),
    ...senalesDeLaCarrera6(viasRectas),
    ...calzadaDeLas6y7,
    ...suelosDeLaLoteria,
    ...suelosDelHumilladero,
    ...rellanoDeLaCalle2(viasRectas),
    ...suelosDeLaLadera,
    ...suelosDelOccidente,
    ...andenDeLaMoneda(viasRectas),
    andenDelColegio(),
    ...antejardinDelParqueadero(viasRectas),
    ...subidaDeLaErmita(contornoDeLaErmita),
    ...franjasDeLaPlazoleta,
    ...atrioDeSanJose,
    ...plazoletaDeSantoDomingo,
    ...plataformaDeLaBiblioteca,
    ...suelosDeLaPlaza,
    ...plazoletaDelPalacio,
    ...plazoletaDeSanFrancisco,
    ...suelosDelHotel,
    ...suelosDeLaHerreria,
    ...terrazaDelNegret,
    ...trazado,
  ],
  baldios: { superficie: 'pasto', ...CESPED },
  puentes,
  revestimientos: [
    ...revestimientosDelHumilladero,
    ...revestimientosDelMolino,
    ...murales,
    ...revestimientosDeLaHerreria,
    ...revestimientosDeLaBiblioteca,
    ...revestimientosDeSanFrancisco,
  ],
  vehiculos,
  trafico,
  semaforos,
  cebras,
  dibujos,
  especies: { ...especies, ...especiesDeLaCarrera11, ...especiesDelUlloa },
  arboles: [
    ...arboles,
    ...arbolesDelMolino,
    ...palmasDeSanFrancisco,
    ...arbolesDeLaPlaza,
    ...guayacanesDeLaCarrera11(viasRectas),
    palmaDelHotel,
    ...arbolesDelNegret,
    ...arbolesDeLaHerreria,
    ...arbolesDelUlloa,
  ],
  modelos: {
    ...modelos,
    ...modelosDePuestos,
    ...modelosDeBailes,
    ...modelosDeJardin,
    ...modelosDeLaErmita,
    ...modelosDelPalacio,
    ...modelosDeSanFrancisco,
    ...modelosDelHotel,
    ...modelosDelNegret,
    ...modelosDelHumilladero,
    ...modelosDeLaTerraza,
    ...modelosDeLaArboleda,
    ...modelosDeLaLadera,
    ...modelosDeSantoDomingo,
    ...modelosDeLaPlaza,
    ...modelosDeSemaforo,
    ...modelosDeLaAvenida,
    ...modelosDeLaLoteria,
    ...modelosDeLaCarrera11,
    ...modelosDeLaCasaMosquera,
    ...modelosDeLaHerreria,
    ...modelosDelParqueadero,
  },
  objetos: [
    ...objetos,
    ...objetosDeLaCasaMosquera,
    ...objetosDeLaHerreria,
    ...objetosDePuestos,
    ...objetosDeBailes,
    ...objetosDeJardin,
    ...objetosDeLaErmita,
    ...objetosDelPalacio,
    ...objetosDeSanFrancisco,
    ...objetosDelHotel,
    ...objetosDelNegret,
    ...objetosDelHumilladero,
    ...objetosDeLaTerraza,
    ...arboleda,
    ...objetosDeLaLadera,
    ...objetosDeSantoDomingo,
    ...objetosDeLaPlaza,
    ...objetosDeSemaforo,
    ...objetosDeLaAvenida(viasRectas),
    ...objetosDeLaLoteria,
    ...objetosDeLaCarrera11(viasRectas),
    ...objetosDelParqueadero,
  ],
  negocios: { ...negocios, ...horariosDeBaile, ...horariosDeLaPlaza },
  gente: poblarCalles(viasRectas),
  afluencia,
  festivos,
  animales,
  companero,
  aves,
  paseo,
  sonidos,
  creditos: [
    {
      texto: '© OpenStreetMap',
      enlace: 'https://www.openstreetmap.org/copyright',
      aviso: 'Calles y edificios: © colaboradores de OpenStreetMap, con licencia ODbL.',
      siempreALaVista: true,
    },
    {
      texto: 'Alturas: © DLR e.V. y Airbus, Copernicus GLO-30',
      enlace:
        'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
      // La licencia dicta estas palabras y permite traducir la segunda frase.
      aviso:
        'Alturas: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Las organizaciones a cargo del programa Copernicus, por ley o por delegación, no asumen ninguna responsabilidad por el uso de Copernicus WorldDEM-30.',
    },
  ],
};
