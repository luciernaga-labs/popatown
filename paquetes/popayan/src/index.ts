import type { Ciudad } from '@popatown/core';
import { afluencia } from './afluencia.ts';
import { conFocos } from './alumbrado.ts';
import { animales, companero } from './animales.ts';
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
import { casas, suelosDelCentro, viasRectas } from './casas-y-calles.ts';
import { calle5Carrera3 } from './fachadas/calle-5-carrera-3.ts';
import { conCiegos } from './fachadas/ciegos.ts';
import { fachadasEstimadas } from './fachadas/estimadas.ts';
import { conVidrios } from './fachadas/vidrios.ts';
import { festivos } from './festivos.ts';
import { poblarCalles } from './gente.ts';
import { objetosDeJardin } from './jardines.ts';
import { lugares } from './lugares.ts';
import { muestra } from './muestra.ts';
import { nororiente } from './nororiente.ts';
import { arboleda, modelosDeLaArboleda } from './objetos/arboleda.ts';
import { modelosDeLaAvenida, objetosDeLaAvenida } from './objetos/avenida.ts';
import { modelosDeBailes } from './objetos/bailes.ts';
import { modelosDeLaCarrera11, objetosDeLaCarrera11 } from './objetos/carrera-11.ts';
import { modelosDeLaCasaMosquera, objetosDeLaCasaMosquera } from './objetos/casa-mosquera.ts';
import { modelosDelNegret, objetosDelNegret } from './objetos/edificio-negret.ts';
import { modelosDeLaErmita, objetosDeLaErmita } from './objetos/ermita.ts';
import { modelosDeLaGlorieta, objetosDeLaGlorieta } from './objetos/glorieta.ts';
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
import { oriente } from './oriente.ts';
import { paseo } from './paseo.ts';
import { humo, negocios, objetosDePuestos } from './puestos.ts';
import { modelosDeSemaforo, objetosDeSemaforo, semaforos } from './semaforos.ts';
import { sonidos } from './sonidos.ts';
import { cebras, suelosDeLaAvenida } from './suelo/avenida.ts';
import { plataformaDeLaBiblioteca } from './suelo/biblioteca.ts';
import { andenEscolar, senalesEscolares } from './suelo/calle-4-escolar.ts';
import { andenDeLaCalle4, senalesDeLaCalle4 } from './suelo/calle-4-occidente.ts';
import { andenesDe } from './suelo/calles.ts';
import { revestimientosDeLaBiblioteca } from './suelo/caras-de-la-biblioteca.ts';
import { andenDeLaCarrera6, senalesDeLaCarrera6 } from './suelo/carrera-6.ts';
import { andenDeLaMoneda, andenDelColegio, antejardinDelParqueadero } from './suelo/carrera-11.ts';
import { terrazaDelNegret } from './suelo/edificio-negret.ts';
import { subidaDeLaErmita } from './suelo/ermita.ts';
import { revestimientosDeLaHerreria, suelosDeLaHerreria } from './suelo/herreria.ts';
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
import { senalesDeLasCalles } from './suelo/pavimento.ts';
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
import { terreno } from './terreno.ts';
import { trafico, vehiculos } from './vehiculos.ts';

const contornoDeLaErmita = calle5Carrera3['edificio-94796859']?.contorno ?? [];

export { entradas } from './paseo.ts';

export const popayan: Ciudad = {
  id: 'popayan',
  nombre: 'Popayán',
  terreno,
  ...muestra,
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
    ...suelosDelCentro,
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
    ...modelosDeLaGlorieta,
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
    ...objetosDeLaGlorieta(viasRectas),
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
