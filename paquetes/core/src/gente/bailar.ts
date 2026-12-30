import type { Baile, Figura } from '../ciudad/contrato.ts';
import { sumar } from '../malla/malla.ts';
import {
  alcanzar,
  armar,
  type Codo,
  CUERPO,
  type Cuerpo,
  ESTIRADO,
  type Pie,
  type Postura,
} from './andar.ts';
import { AL_BAILAR, correr } from './formacion.ts';
import { suavizar } from './persona.ts';
import { DE_PIE, type Mano } from './quedarse.ts';
import type { Sitio } from './sitio.ts';

/** Lo que alguien necesita saber para bailar con su grupo. */
export type Coreografia = Pick<Baile, 'pulso' | 'figuras'>;

/** Cada figura empieza y termina de pie en su lugar: así van en cualquier orden. */
const GOLPES = 8;

/** Metros a la derecha y adelante de su lugar. */
type Pisada = readonly [lado: number, adelante: number];

/** Cómo queda el cuerpo en un golpe. Lo que falte vuelve al reposo. */
interface Pose {
  readonly izquierdo?: Pisada;
  readonly derecho?: Pisada;
  /** Las dos manos, si van iguales. */
  readonly manos?: Mano;
  readonly manoIzquierda?: Mano;
  readonly manoDerecha?: Mano;
  /** En vueltas completas hacia la derecha. */
  readonly giro?: number;
  /** Cuánto dobla las rodillas, en partes de la altura. */
  readonly baja?: number;
  /** Llega a este golpe con un salto. */
  readonly salta?: true;
}

const ARRIBA: Mano = [0.16, 0.6, 0.06];
const AL_LADO: Mano = [0.44, 0.29, 0.03];
const AL_FRENTE: Mano = [0.1, 0.27, 0.32];
const AL_PECHO: Mano = [0.05, 0.22, 0.13];
const EN_LA_CADERA: Mano = [0.135, 0.05, 0.02];
const AL_HOMBRO: Mano = [0.17, 0.34, 0.09];
const CRUZADA: Mano = [-0.1, 0.25, 0.2];
const ABAJO: Mano = [0.2, -0.04, 0.12];

/** Las siete poses de los golpes 1 a 7. En el 8 todos vuelven al reposo. */
type Poses = readonly [Pose, Pose, Pose, Pose, Pose, Pose, Pose];

const PASO = AL_BAILAR;
const FIGURAS: Readonly<Record<Figura, Poses>> = {
  descanso: [
    { manos: EN_LA_CADERA },
    { manos: EN_LA_CADERA },
    { manos: EN_LA_CADERA },
    { manos: EN_LA_CADERA },
    { manos: EN_LA_CADERA },
    { manos: EN_LA_CADERA },
    {},
  ],
  lados: [
    { derecho: [PASO, 0], manos: AL_LADO },
    { derecho: [PASO, 0], izquierdo: [PASO, 0], manos: AL_PECHO },
    { derecho: [PASO, 0], manos: AL_LADO },
    { manos: AL_PECHO },
    { izquierdo: [-PASO, 0], manos: AL_LADO },
    { izquierdo: [-PASO, 0], derecho: [-PASO, 0], manos: AL_PECHO },
    { izquierdo: [-PASO, 0], manos: AL_LADO },
  ],
  brazos: [
    { manoDerecha: ARRIBA, baja: 0.02 },
    { manos: ARRIBA },
    { manoDerecha: AL_HOMBRO, manoIzquierda: ARRIBA, baja: 0.03 },
    { manos: AL_HOMBRO, baja: 0.03 },
    { manoDerecha: AL_FRENTE, manoIzquierda: AL_HOMBRO },
    { manos: AL_FRENTE },
    { manos: CRUZADA, baja: 0.05 },
  ],
  ola: [
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manoDerecha: AL_LADO, baja: 0.03 },
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manos: AL_LADO },
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manoDerecha: ARRIBA, manoIzquierda: AL_LADO },
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manoDerecha: AL_LADO, manoIzquierda: ARRIBA },
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manoDerecha: ARRIBA, manoIzquierda: AL_LADO },
    { derecho: [0.2, 0], izquierdo: [-0.2, 0], manos: ABAJO, baja: 0.1 },
    { manos: ARRIBA },
  ],
  adelante: [
    { derecho: [0, PASO], manoIzquierda: AL_FRENTE, manoDerecha: EN_LA_CADERA },
    { derecho: [0, PASO], izquierdo: [0, PASO], manos: AL_PECHO, baja: 0.03 },
    { derecho: [0.18, PASO], izquierdo: [-0.18, PASO], manos: ABAJO, baja: 0.09 },
    { derecho: [0.18, PASO], izquierdo: [-0.18, PASO], manos: ARRIBA },
    { derecho: [0, PASO], izquierdo: [0, PASO], manos: AL_HOMBRO },
    { derecho: [0, PASO], manoDerecha: AL_FRENTE, manoIzquierda: EN_LA_CADERA },
    { manos: AL_PECHO, baja: 0.03 },
  ],
  vuelta: [
    { giro: 0.25, manos: AL_PECHO },
    { giro: 0.5, manos: AL_PECHO, baja: 0.02 },
    { giro: 0.75, manos: AL_LADO },
    { giro: 1, manos: AL_LADO },
    { giro: 1, derecho: [0.22, 0], izquierdo: [-0.22, 0], manos: EN_LA_CADERA, baja: 0.08 },
    { giro: 1, derecho: [0.22, 0], izquierdo: [-0.22, 0], manos: ARRIBA },
    { giro: 1, manos: AL_PECHO },
  ],
  salto: [
    { manos: ABAJO, baja: 0.09 },
    { manos: ARRIBA, salta: true },
    { manos: AL_HOMBRO, baja: 0.06 },
    { manoDerecha: ARRIBA, manoIzquierda: EN_LA_CADERA },
    { manoDerecha: EN_LA_CADERA, manoIzquierda: ARRIBA },
    { manos: ABAJO, baja: 0.09 },
    { manos: ARRIBA, salta: true },
  ],
};

/** Parte del golpe en que se mueve cada cosa. Los pies van uno tras otro: así alguno siempre apoya. */
const CUANDO = { izquierdo: [0.25, 0.65], derecho: [0.55, 1], cuerpo: [0.35, 1] } as const;
/** Cuánto sube un pie al cambiar de sitio, en partes de la altura que da un paso normal. */
const ALZADA = 1.6;
/** Más hacia afuera que al trabajar: las manos pasan por el frente y por arriba, y el codo no se voltea. */
const CODO: Codo = { abajo: 1, atras: 0.3, afuera: 0.6 };
/** Cuánto se abre el camino de una mano, por cada tanto que sube o baja. */
const ARCO = { afuera: 0.3, adelante: 0.2 };
/** Metros. */
const SALTO = 0.13;
/** Con cada golpe el cuerpo rebota, en partes de la altura. */
const REBOTE = 0.018;

/** Cómo se ve alguien del grupo en ese segundo. Sale solo del tiempo: por eso van todos iguales. */
export function bailar(
  { x, z, nivel, rumbo }: Sitio,
  { pulso, figuras }: Coreografia,
  cuerpo: Cuerpo,
  segundos: number,
): Postura {
  const { altura, ancho } = cuerpo;
  const golpe = (segundos * pulso) / 60;
  const total = figuras.length * GOLPES;
  const enElBaile = golpe - Math.floor(golpe / total) * total;
  const poses = FIGURAS[figuras[Math.floor(enElBaile / GOLPES)] ?? 'descanso'];
  const enLaFigura = enElBaile % GOLPES;
  const cual = Math.floor(enLaFigura);
  const parte = enLaFigura - cual;
  const [antes, despues] = [poses[cual - 1] ?? {}, poses[cual] ?? {}];

  const avance = ([desde, hasta]: readonly [number, number]) =>
    suavizar(Math.min(Math.max((parte - desde) / (hasta - desde), 0), 1));
  const delCuerpo = avance(CUANDO.cuerpo);
  // Una vuelta completa es el mismo rumbo: al terminar la figura nadie se desenrosca.
  const giroAntes = antes.giro ?? 0;
  const giroDespues = despues.giro ?? Math.round(giroAntes);
  const giroEn = (t: number) => rumbo + mezclar(giroAntes, giroDespues, t) * Math.PI * 2;
  const aire = despues.salta ? SALTO * Math.sin(Math.PI * delCuerpo) : 0;

  const pisar = (cualPie: 'izquierdo' | 'derecho'): Pie => {
    const t = avance(CUANDO[cualPie]);
    const [a, b] = [antes[cualPie] ?? EN_SU_LUGAR, despues[cualPie] ?? EN_SU_LUGAR];
    const seMueve = a[0] !== b[0] || a[1] !== b[1] || giroAntes !== giroDespues;
    const punto = correr({ x, z }, rumbo, [mezclar(a[0], b[0], t), mezclar(a[1], b[1], t)]);
    return {
      ...punto,
      y: nivel + aire,
      rumbo: giroEn(t),
      ritmo: 1,
      alzada: seMueve ? ALZADA * Math.sin(Math.PI * t) : 0,
      cabeceo: 0,
    };
  };
  const pies = [pisar('izquierdo'), pisar('derecho')] as const;
  const centro = { x: (pies[0].x + pies[1].x) / 2, z: (pies[0].z + pies[1].z) / 2 };

  const doblado =
    mezclar(antes.baja ?? 0, despues.baja ?? 0, delCuerpo) +
    REBOTE * Math.sin(Math.PI * parte) ** 2;
  // Con los pies abiertos la cadera baja lo que haga falta para que las piernas alcancen el piso.
  const abierto = Math.hypot(pies[0].x - centro.x, pies[0].z - centro.z);
  const pierna = (CUERPO.muslo + CUERPO.pierna) * altura * 0.999;
  const alcance =
    CUERPO.cadera * altura - CUERPO.tobillo * altura - Math.sqrt(pierna ** 2 - abierto ** 2);
  const bajada = Math.max(doblado * altura - ESTIRADO * altura, alcance);

  const mano = (pose: Pose, lado: number) =>
    (lado < 0 ? pose.manoIzquierda : pose.manoDerecha) ?? pose.manos ?? DE_PIE;
  const bracear = alcanzar(
    altura,
    (lado, { cadera, frente, derecha }) => {
      const [a, b] = [mano(antes, lado), mano(despues, lado)];
      // En línea recta, una mano que sube o baja pasaría pegada al hombro y el codo daría un latigazo.
      const arco = Math.abs(b[1] - a[1]) * Math.sin(Math.PI * delCuerpo);
      const afuera = mezclar(a[0], b[0], delCuerpo) + arco * ARCO.afuera;
      const arriba = mezclar(a[1], b[1], delCuerpo);
      const adelante = mezclar(a[2], b[2], delCuerpo) + arco * ARCO.adelante;
      return sumar(
        sumar(sumar(cadera, derecha, lado * afuera * altura * ancho), [0, 1, 0], arriba * altura),
        frente,
        adelante * altura,
      );
    },
    CODO,
  );
  return armar(
    cuerpo,
    { ...centro, y: nivel + aire, rumbo: giroEn(delCuerpo), ritmo: 1 },
    { bajada, pies, bracear, inclinacion: 0.035 + doblado },
  );
}

const EN_SU_LUGAR: Pisada = [0, 0];
const mezclar = (a: number, b: number, parte: number) => a + (b - a) * parte;
