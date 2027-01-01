import { abrirCalles, type Ciudad, enderezarCalles } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };
import { aplicarRecetas, juntarRecetas } from './aplicar-recetas.ts';
import { lotesDeLaAvenida } from './fachadas/avenida.ts';
import { cuadras } from './fachadas/cuadras.ts';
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
import { nororiente } from './nororiente.ts';
import { norte } from './norte.ts';
import { occidente } from './occidente.ts';
import { oriente, puestasDesdeElEje } from './oriente.ts';
import { ORIGEN } from './origen.ts';
import { apartarLaQueBaja, salirPorLaEsquina, viasDeLaAvenida } from './suelo/avenida.ts';
import { correrLaCalle4 } from './suelo/calle-4-occidente.ts';
import { calles, franjasDe, porCuadras, sinCarros, sinTapadas } from './suelo/calles.ts';
import { alinearCasas, fijarEjes } from './suelo/calles-6-y-7.ts';
import { ensancharLaCarrera11, viasDeLaCarrera11 } from './suelo/carrera-11.ts';
import { llegarDerechoAlCruce } from './suelo/herreria.ts';
import { viasDeConcreto } from './suelo/pavimento.ts';
import { sur } from './sur.ts';

/**
 * Las casas y las vías, ya enderezadas. Va aparte porque es lo que más demora en calcularse: el juego lo corre mientras
 * baja lo demás.
 */

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const {
  edificios,
  vias,
  suelos: suelosDelCentro,
} = centro as unknown as Required<Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>>;

const viasConAncho = aplicarRecetas(
  porCuadras([...vias, ...oriente.vias, ...norte.vias, ...occidente.vias, ...sur.vias]),
  { ...calles, ...viasDeLaAvenida, ...viasDeLaCarrera11 },
);
// Aparte: juntas, la receta del concreto taparía la del ancho.
const viasDeCarros = sinCarros(sinTapadas(aplicarRecetas(viasConAncho, viasDeConcreto)));
/** Tienen detalles medidos sobre su muro. Las de las calles 4 y 5 no van: su contorno ya respeta la calle. */
const casasFijas = new Set(Object.keys(parqueCaldas));

/** Las casas con su receta, ya en la línea de su calle. */
export const casas = alinearCasas(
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
        ...lotesDeLaAvenida,
        ...antesDeLaReja,
      ],
      juntarRecetas(cuadras),
    ),
    franjasDe(viasDeCarros),
    ORIGEN,
    casasFijas,
  ),
).map(recentrar);
const alEje = new Set([
  ...[...nororiente.edificios, ...lotesDeLaAvenida].map(({ id }) => id),
  ...puestasDesdeElEje,
]);
export const viasRectas = ensancharLaCarrera11(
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

export { suelosDelCentro };
