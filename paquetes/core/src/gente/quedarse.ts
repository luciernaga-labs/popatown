import { sumar, type Vector } from '../malla/malla.ts';
import {
  alcanzar,
  armar,
  CUERPO,
  type Cuerpo,
  ENCORVADO,
  ERGUIDO,
  ESTIRADO,
  mirar,
  PIES_ABIERTOS,
  type Pie,
  type Postura,
} from './andar.ts';
import type { Gesto } from './gesto.ts';
import { type Atencion, atender } from './notar.ts';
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
/** Las dos manos sostienen el celular al frente del pecho. */
const CON_CELULAR: Mano = [0.03, 0.2, 0.16];
const CON_CELULAR_SENTADO: Mano = [0.035, 0.13, 0.19];
/** En radianes: cuánto baja la cara para mirar el celular, o lo que tiene entre manos. */
const MIRA_EL_CELULAR = 0.5;
const MIRA_LO_QUE_HACE = 0.32;
/** Cuánto se corre la cadera de quien descansa en un pie, en partes de la altura. */
const DESCANSO = 0.019;
const { sin, cos, PI } = Math;

/** De pie o sentado en su sitio, con lo que estén haciendo las manos y la cabeza. */
export function quedarse(
  { recorrido, charla, rutina }: Pick<Ocupante, 'recorrido' | 'charla' | 'rutina'>,
  cuerpo: Cuerpo,
  gesto: Gesto,
  atencion?: Atencion,
): Postura {
  const { altura, ancho, encorvado = 0, manera = 0.5, celular = false } = cuerpo;
  const { asiento } = recorrido;
  const { segundos, movimiento, fuerza, habla, mirada } = gesto;
  const sentada = asiento !== undefined;
  const quieta = sentada ? EN_LAS_PIERNAS : DE_PIE;
  const conCelular = sentada ? CON_CELULAR_SENTADO : CON_CELULAR;
  const bracear = alcanzar(altura, (lado, { cadera, frente, derecha }) => {
    // Unos lo sostienen con las dos manos y otros solo con la derecha.
    const reposo = celular && (lado > 0 || manera > 0.5) ? conCelular : quieta;
    const suelta = mezclar(reposo, alHablar(gesto, lado, reposo), habla);
    const [afuera, arriba, adelante] = mezclar(suelta, alTrabajar(gesto, lado, suelta), fuerza);
    return sumar(
      sumar(sumar(cadera, derecha, lado * afuera * altura * ancho), [0, 1, 0], arriba * altura),
      frente,
      adelante * altura,
    );
  });
  const t = segundos + manera * 60;
  const trabaja = rutina !== undefined;
  // Al sentarse, unos se recuestan y otros se echan hacia adelante.
  const alSentarse = sentada && !trabaja ? (manera - 0.45) * 0.24 : 0;
  const inclinacion =
    ERGUIDO +
    ENCORVADO * encorvado +
    alSentarse +
    0.007 * sin(t * 1.5) +
    (movimiento === 'frotar' ? 0.42 * fuerza : 0);
  const { pies, bajada, ladoPie } = apoyarse(recorrido, altura, trabaja ? 0.5 : manera);
  // Descansa en un pie un buen rato y después en el otro.
  const enUnPie = Math.tanh(3 * sin(t * 0.23)) * DESCANSO;
  return armar(cuerpo, lugarDe(recorrido), {
    bajada,
    pies,
    bracear,
    sentada,
    inclinacion,
    mirada: atender(celular ? mirada * 0.25 : mirada, atencion?.giro, atencion),
    agacha: atender(
      agachar(gesto, { conversa: charla !== undefined, celular }),
      atencion?.baja,
      atencion,
    ),
    ladeo: sentada ? 0 : enUnPie * (trabaja ? 0.4 : 1),
    ...(ladoPie === undefined ? {} : { ladoPie }),
  });
}

/** Cuánto baja la cara: hacia lo que hace, hacia el celular o para decir que sí. */
function agachar(
  { segundos, movimiento, fuerza, habla }: Gesto,
  { conversa, celular }: { readonly conversa: boolean; readonly celular: boolean },
): number {
  // De vez en cuando levanta la cara.
  if (celular) return MIRA_EL_CELULAR * (0.5 + 0.5 * Math.tanh(4 * (sin(segundos * 0.41) + 0.6)));
  const haciendo =
    movimiento === 'esperar' || movimiento === 'entregar' ? 0 : MIRA_LO_QUE_HACE * fuerza;
  if (!conversa) return haciendo;
  const asiente = Math.max(sin(segundos * 0.9), 0) * (0.5 + 0.5 * sin(segundos * 5)) * 0.16;
  return haciendo + asiente * (1 - habla) + 0.04 * sin(segundos * 3.7) * habla;
}

const lugarDe = ({ x, z, nivel, rumbo }: Sitio) => ({ x, y: nivel, z, rumbo, ritmo: 0 });

/** Un pie va más adelante que el otro según la manera de cada quien. */
function apoyarse(sitio: Sitio, altura: number, manera: number) {
  const { asiento, nivel, rumbo } = sitio;
  const uno = (lado: number, adelante: number, y: number, abierto: number): Pie => {
    const [x, , z] = sumar([sitio.x, 0, sitio.z], mirar(rumbo), adelante * altura);
    return { ...lugarDe(sitio), x, z, y, rumbo: rumbo + lado * abierto, alzada: 0, cabeceo: 0 };
  };
  const paso = (manera - 0.5) * 0.05;
  if (asiento === undefined) {
    const pies = [
      uno(-1, paso, nivel, PIES_ABIERTOS),
      uno(1, -paso, nivel, PIES_ABIERTOS),
    ] as const;
    return { pies, bajada: -ESTIRADO * altura };
  }
  const { adelante, lado } = asiento < ASIENTO_COMODO * 0.8 ? PIES_EN_ASIENTO_BAJO : PIES;
  const y = nivel + Math.max(asiento - ASIENTO_COMODO, 0);
  const pies = [
    uno(-1, adelante + paso, y, PIES_ABIERTOS / 2),
    uno(1, adelante - paso, y, PIES_ABIERTOS / 2),
  ] as const;
  return {
    pies,
    bajada: (CUERPO.cadera - SOBRE_EL_ASIENTO) * altura - asiento,
    ladoPie: lado,
  };
}

/** Una mano acompaña lo que dice; la otra se le une a ratos. */
function alHablar({ segundos }: Gesto, lado: number, reposo: Mano): Mano {
  const vaiven = sin(segundos * 3.1);
  const gesto: Mano = [
    0.09 + 0.02 * sin(segundos * 1.7),
    0.15 + 0.025 * vaiven,
    0.17 + 0.02 * sin(segundos * 2.3),
  ];
  return lado > 0 ? gesto : mezclar(reposo, gesto, 0.45 + 0.45 * sin(segundos * 0.8));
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
