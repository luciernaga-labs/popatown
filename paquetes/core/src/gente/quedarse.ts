import type { Vector } from '../malla/malla.ts';
import {
  alcanzar,
  armar,
  CUERPO,
  type Cuerpo,
  ESTIRADO,
  mirar,
  type Pie,
  type Postura,
  sumar,
} from './andar.ts';
import type { Gesto } from './gesto.ts';
import type { Ocupante, Sitio } from './sitio.ts';

/** Metros del asiento a los pies. Si el asiento es más alto, los pies quedan en un apoyo y no en el piso. */
export const ASIENTO_COMODO = 0.45;
/** De la cadera al asiento: el grosor de la pierna. Esta y las que siguen van en partes de la altura. */
const SOBRE_EL_ASIENTO = 0.05;
/** Del centro de la cadera al tobillo. */
const PIES = { adelante: 0.17, lado: 0.05 };
/** En un asiento bajo las rodillas suben y se abren, y los pies van más lejos. */
const PIES_EN_ASIENTO_BAJO = { adelante: 0.235, lado: 0.13 };

/** Dónde va la mano desde el centro de la cadera, en partes de la altura. */
export type Mano = readonly [afuera: number, arriba: number, adelante: number];

export const DE_PIE: Mano = [0.135, -0.045, 0.045];
const EN_LAS_PIERNAS: Mano = [0.06, 0.052, 0.16];
const { sin, cos, PI } = Math;

/** De pie o sentado en su sitio, con lo que estén haciendo las manos y la cabeza. */
export function quedarse({ recorrido }: Ocupante, cuerpo: Cuerpo, gesto: Gesto): Postura {
  const { altura, ancho } = cuerpo;
  const { asiento } = recorrido;
  const { movimiento, fuerza, habla, mirada } = gesto;
  const reposo = asiento === undefined ? DE_PIE : EN_LAS_PIERNAS;
  const bracear = alcanzar(altura, (lado, { cadera, frente, derecha }) => {
    const suelta = mezclar(reposo, alHablar(gesto, lado, reposo), habla);
    const [afuera, arriba, adelante] = mezclar(suelta, alTrabajar(gesto, lado, suelta), fuerza);
    return sumar(
      sumar(sumar(cadera, derecha, lado * afuera * altura * ancho), [0, 1, 0], arriba * altura),
      frente,
      adelante * altura,
    );
  });
  const inclinacion = 0.035 + (movimiento === 'frotar' ? 0.42 * fuerza : 0);
  const { pies, bajada, ladoPie } = apoyarse(recorrido, altura);
  return armar(cuerpo, lugarDe(recorrido), {
    bajada,
    pies: [pies, pies],
    bracear,
    sentada: asiento !== undefined,
    inclinacion,
    mirada,
    ...(ladoPie === undefined ? {} : { ladoPie }),
  });
}

const lugarDe = ({ x, z, nivel, rumbo }: Sitio) => ({ x, y: nivel, z, rumbo, ritmo: 0 });

function apoyarse(sitio: Sitio, altura: number) {
  const { asiento, nivel, rumbo } = sitio;
  const quieto: Pie = { ...lugarDe(sitio), alzada: 0, cabeceo: 0 };
  if (asiento === undefined) return { pies: quieto, bajada: -ESTIRADO * altura };
  const { adelante, lado } = asiento < ASIENTO_COMODO * 0.8 ? PIES_EN_ASIENTO_BAJO : PIES;
  const [x, , z] = sumar([sitio.x, 0, sitio.z], mirar(rumbo), adelante * altura);
  return {
    pies: { ...quieto, x, z, y: nivel + Math.max(asiento - ASIENTO_COMODO, 0) },
    bajada: (CUERPO.cadera - SOBRE_EL_ASIENTO) * altura - asiento,
    ladoPie: lado,
  };
}

/** Mueve una mano mientras habla; la otra sigue en reposo. */
function alHablar({ segundos }: Gesto, lado: number, reposo: Mano): Mano {
  if (lado < 0) return reposo;
  return [0.09, 0.15 + 0.02 * sin(segundos * 3.1), 0.17 + 0.02 * sin(segundos * 2.3)];
}

function alTrabajar({ movimiento, pasaron }: Gesto, lado: number, reposo: Mano): Mano {
  switch (movimiento) {
    case 'esperar':
      return reposo;
    case 'preparar': {
      const vaiven = sin(pasaron * 2 * PI * 0.8 + (lado > 0 ? 0 : 2));
      return [0.06 + 0.02 * vaiven, 0.12 + 0.015 * vaiven, 0.21 + 0.015 * vaiven];
    }
    case 'girar': {
      if (lado < 0) return [0.07, 0.13, 0.2];
      const angulo = pasaron * 2 * PI * 0.7;
      return [0.1, 0.2 + 0.045 * sin(angulo), 0.24 + 0.045 * cos(angulo)];
    }
    case 'frotar': {
      // Las dos manos llevan el trapo de un lado al otro.
      const vaiven = 0.045 * sin(pasaron * 2 * PI * 1.6);
      return [0.055 + lado * vaiven, 0.03, 0.3];
    }
    case 'voltear': {
      // Una mano va de chuzo en chuzo y baja en cada uno; la otra sostiene el siguiente.
      if (lado < 0) return [0.08, 0.1, 0.2];
      const baja = 0.03 * sin(pasaron * 2 * PI * 0.9);
      return [0.03 + 0.09 * sin(pasaron * 2 * PI * 0.15), 0.12 + baja, 0.28];
    }
    case 'abanicar': {
      if (lado < 0) return reposo;
      const vaiven = sin(pasaron * 2 * PI * 1.8);
      return [0.05 + 0.08 * vaiven, 0.1 + 0.015 * vaiven, 0.25];
    }
    case 'entregar':
      return lado < 0 ? reposo : [0.05, 0.2, 0.3];
  }
}

const mezclar = (a: Mano, b: Mano, parte: number): Mano => [
  a[0] + (b[0] - a[0]) * parte,
  a[1] + (b[1] - a[1]) * parte,
  a[2] + (b[2] - a[2]) * parte,
];

/** Hasta dónde llega la mano, para revisar que toque lo que debe. */
export const manoDe = ({ origen, arriba }: { origen: Vector; arriba: Vector }, altura: number) =>
  sumar(origen, arriba, -CUERPO.antebrazo * altura);
