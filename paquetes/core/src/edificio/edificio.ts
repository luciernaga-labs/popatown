import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { quitarTapadas } from '../malla/macizos.ts';
import type { Malla } from '../malla/malla.ts';
import { ponerMuros, ponerPlano } from '../malla/planos.ts';
import { type Anillo, desplazar, giro, restar, unir } from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { cuerposMacizos } from './cuerpos.ts';
import { ponerCupula } from './cupula.ts';
import { ponerDetalles } from './detalle.ts';
import { ponerPisos } from './fachada.ts';
import type { HojaPuesta } from './hojas.ts';
import { GROSOR_MURO, muradasDe, ponerCuarto, ponerMurosDeCalle } from './pared.ts';
import {
  contornosDe,
  delanteDe,
  frentesDe,
  type Parte,
  partir,
  topeDelMuro,
  tramoDe,
} from './partes.ts';
import { ALERO, BAJO_LA_TEJA, CAIDA_ALERO, ponerTeja, SUBIDA_TEJA } from './techo.ts';

/** Metros de ancho del muro que tapa el techo. */
const GROSOR_ANTEPECHO = 0.3;

export function ponerEdificio(
  malla: Malla,
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
  /** Si viene, anota ahí dónde quedó cada hoja con dibujo. */
  hojas?: HojaPuesta[],
): void {
  const inicio = malla.posiciones.length;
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
    if (parte.desde > 0) ponerCieloRaso(malla, parte, partes, propio.colores.muro);
    ponerFrentes(malla, parte, propio, hojas);
  }

  const { fachada } = edificio;
  const [base] = partes;
  if (fachada?.cupula && base) {
    const colores = { ...estilo.colores, ...fachada.colores };
    ponerCupula(malla, fachada.cupula, base.altura, colores, proyeccion);
  }

  const mover = quitarTapadas(malla, inicio, cuerposMacizos(partes));
  malla.bloques.length = 0;
  for (const hoja of hojas ?? []) {
    hoja.desde = mover(hoja.desde);
    hoja.hasta = mover(hoja.hasta);
  }
}

/** Lo que un cuerpo montado vuela por fuera de lo que lo sostiene: el techo de un corredor sobre el andén. */
function ponerCieloRaso(malla: Malla, parte: Parte, partes: readonly Parte[], color: number): void {
  const { anillos, desde } = parte;
  const apoyos = partes
    .filter((otra) => otra.desde < desde && topeDelMuro(otra) >= desde)
    .flatMap((otra) => otra.anillos);
  const volado = apoyos.length > 0 ? restar(anillos, apoyos) : anillos;
  ponerPlano(malla, volado, desde, color, 'abajo');
}

/** Muros y techo. La teja sale de los muros, y se recorta donde topa con otra parte más alta. */
function ponerCuerpo(
  malla: Malla,
  parte: Parte,
  masAltas: readonly Anillo[],
  estilo: Estilo,
): void {
  const { anillos, desde, altura, acabado, recortada } = parte;
  const { muro } = estilo.colores;
  const plano = acabado?.techo === 'plano';
  const tope = plano ? altura : altura - BAJO_LA_TEJA;
  const muradas = muradasDe(parte);
  for (const anillo of anillos) {
    if (giro(anillo) > 0) ponerMurosDeCalle(malla, anillo, muradas, [desde, tope], muro);
    else ponerMuros(malla, anillo, [desde, tope], muro);
  }
  ponerCuarto(
    malla,
    () => desplazar(contornosDe(parte), -GROSOR_MURO),
    muradas,
    tope,
    estilo.colores.carpinteria,
  );
  if (plano) {
    ponerPlano(malla, anillos, altura, muro);
    return;
  }
  const alero = desplazar(anillos, ALERO);
  if (!recortada) {
    ponerTeja(malla, anillos, alero, altura, estilo, masAltas);
    return;
  }
  // El techo sigue derecho hasta la parte más alta y se corta contra ella. Si naciera del corte,
  // bajaría hacia ese muro.
  const entero = unir([...anillos, ...masAltas]);
  const aleroEntero = desplazar(entero, ALERO);
  const sinTeja = [
    ...masAltas,
    ...restar(aleroEntero, alero),
    ...delanteDe(parte, masAltas, ALERO),
  ];
  ponerTeja(malla, entero, aleroEntero, altura, estilo, unir(sinTeja));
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

  const muradas = muradasDe(parte);
  for (const anillo of calle) ponerMurosDeCalle(malla, anillo, muradas, [desde, tope], muro);
  for (const anillo of adentro) {
    ponerMuros(malla, anillo.toReversed(), [plano ? techo : techo - CAIDA_ALERO, tope], muro);
  }
  ponerPlano(malla, restar(calle, adentro), tope, muro);
  for (const patio of patios) {
    // Llega al cielo raso del alero. Más alto, asomaría por la teja donde el patio queda cerca del antepecho.
    ponerMuros(malla, patio, [desde, plano ? techo : techo - CAIDA_ALERO], muro);
  }
  if (plano) {
    ponerPlano(malla, restar(adentro, huecos), techo, muro);
    return;
  }
  const alero = restar(adentro, desplazar(huecos, -ALERO));
  ponerTeja(malla, anillos, alero, techo, estilo, masAltas);
}

function ponerFrentes(malla: Malla, parte: Parte, estilo: Estilo, hojas?: HojaPuesta[]): void {
  const { altura, acabado } = parte;
  if (!acabado) return;
  const conAlero = acabado.techo === 'teja' && !acabado.antepecho;
  const libre = conAlero ? altura - CAIDA_ALERO : altura;
  // Lo diseñado no cambia porque se estime el lado vecino.
  const miras = acabado.frentes.filter(({ estimado }) => !estimado).map(({ mira }) => mira);
  for (const frente of acabado.frentes) {
    const tramos = frentesDe(parte, frente.mira);
    if (frente.pisos.length > 0) ponerPisos(malla, tramos, frente, { altura, libre }, estilo);
    const tramo = tramoDe(parte, frente);
    if (tramo) ponerDetalles(malla, tramo, frente.detalles ?? [], miras, estilo, hojas);
  }
}
