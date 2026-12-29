import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { ponerMuros, ponerPlano } from '../malla/planos.ts';
import { type Anillo, desplazar, giro, restar } from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { ponerCupula } from './cupula.ts';
import { ponerDetalles } from './detalle.ts';
import { ponerPisos } from './fachada.ts';
import { contornosDe, frentesDe, type Parte, partir, topeDelMuro } from './partes.ts';
import { ALERO, BAJO_LA_TEJA, CAIDA_ALERO, ponerTeja, SUBIDA_TEJA } from './techo.ts';
import { elMasLargo } from './tramo.ts';

/** Metros de ancho del muro que tapa el techo. */
const GROSOR_ANTEPECHO = 0.3;

export function ponerEdificio(
  malla: Malla,
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
): void {
  const partes = partir(edificio, estilo, proyeccion);
  for (const parte of partes) {
    const { altura, acabado } = parte;
    const masAltas = partes
      .filter((otra) => topeDelMuro(otra) > altura && otra.desde < altura + SUBIDA_TEJA)
      .filter((otra) => otra !== parte)
      .flatMap(({ anillos }) => anillos);
    const propio = { ...estilo, colores: { ...estilo.colores, ...acabado?.colores } };
    if (acabado?.antepecho) ponerCajaConAntepecho(malla, parte, masAltas, propio);
    else ponerCuerpo(malla, parte, masAltas, propio);
    ponerFrentes(malla, parte, propio);
  }

  const { fachada } = edificio;
  const [base] = partes;
  if (fachada?.cupula && base) {
    const colores = { ...estilo.colores, ...fachada.colores };
    ponerCupula(malla, fachada.cupula, base.altura, colores, proyeccion);
  }
}

/** Muros y techo. La teja sale de los muros, y se recorta donde topa con otra parte más alta. */
function ponerCuerpo(
  malla: Malla,
  { anillos, desde, altura, acabado }: Parte,
  masAltas: readonly Anillo[],
  estilo: Estilo,
): void {
  const { muro } = estilo.colores;
  const plano = acabado?.techo === 'plano';
  const tope = plano ? altura : altura - BAJO_LA_TEJA;
  for (const anillo of anillos) ponerMuros(malla, anillo, [desde, tope], muro);
  if (plano) ponerPlano(malla, anillos, altura, muro);
  else ponerTeja(malla, anillos, desplazar(anillos, ALERO), altura, estilo, masAltas);
}

/**
 * El muro de la calle sube y esconde el techo. La teja queda más baja, con su cima a la altura del
 * edificio, y solo conserva el alero hacia los patios.
 */
function ponerCajaConAntepecho(
  malla: Malla,
  parte: Parte,
  masAltas: readonly Anillo[],
  estilo: Estilo,
): void {
  const { anillos, desde, altura, acabado } = parte;
  const { muro } = estilo.colores;
  const tope = topeDelMuro(parte);
  const calle = contornosDe(parte);
  const adentro = desplazar(calle, -GROSOR_ANTEPECHO);
  const patios = anillos.filter((anillo) => giro(anillo) <= 0);
  const huecos = patios.map((patio) => patio.toReversed());
  const plano = acabado?.techo === 'plano';
  const techo = plano ? altura : altura - SUBIDA_TEJA;

  for (const anillo of calle) ponerMuros(malla, anillo, [desde, tope], muro);
  for (const anillo of adentro) {
    ponerMuros(malla, anillo.toReversed(), [plano ? techo : techo - CAIDA_ALERO, tope], muro);
  }
  ponerPlano(malla, restar(calle, adentro), tope, muro);
  for (const patio of patios) {
    ponerMuros(malla, patio, [desde, plano ? techo : techo - BAJO_LA_TEJA], muro);
  }
  if (plano) {
    ponerPlano(malla, restar(adentro, huecos), techo, muro);
    return;
  }
  const alero = restar(adentro, desplazar(huecos, -ALERO));
  ponerTeja(malla, anillos, alero, techo, estilo, masAltas);
}

function ponerFrentes(malla: Malla, parte: Parte, estilo: Estilo): void {
  const { altura, acabado } = parte;
  if (!acabado) return;
  const conAlero = acabado.techo === 'teja' && !acabado.antepecho;
  const libre = conAlero ? altura - CAIDA_ALERO : altura;
  const miras = acabado.frentes.map(({ mira }) => mira);
  for (const frente of acabado.frentes) {
    const tramos = frentesDe(parte, frente.mira);
    if (frente.pisos.length > 0) ponerPisos(malla, tramos, frente, { altura, libre }, estilo);
    const tramo = elMasLargo(tramos);
    if (tramo) ponerDetalles(malla, tramo, frente.detalles ?? [], miras, estilo);
  }
}
