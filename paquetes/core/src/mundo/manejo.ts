// Limitar la curva por el agarre y soltar el volante más rápido de lo que se tuerce son ideas de Bogotown.
import type { Choques } from '../choques/choques.ts';
import { rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Pose } from '../transito/carro.ts';
import { type Bulto, rodear } from '../transito/esquivar.ts';
import { circulosDe } from '../transito/parqueados.ts';

/** Lo que se le pide al carro en un paso. */
export interface Pedales {
  /** De -1 a 1. Para atrás frena primero. */
  readonly adelante: number;
  /** De -1 a 1, positivo a la derecha. */
  readonly lado: number;
  /** Con toda. */
  readonly correr: boolean;
}

export interface Marcha {
  /** Metros por segundo. Negativa si va para atrás. */
  readonly velocidad: number;
  /** Radianes que están torcidas las llantas de adelante, positivos a la derecha. */
  readonly timon: number;
}

export interface Andando extends Marcha {
  readonly pose: Pose;
}

/** Lo que rodea al carro. */
export interface Via {
  readonly choques: Choques;
  /** Animales y puestos. */
  readonly estorbos: NonNullable<Parameters<Choques['mover']>[3]>;
  readonly carros: readonly Bulto[];
  /** Quienes caminan. Ante ellos frena solo. */
  readonly gente: readonly Punto[];
  /** Dónde empiezan las cebras por las que pasa gente: ahí para, si todavía alcanza a frenar. */
  readonly cebras?: readonly Punto[];
}

/** Lo que cambia entre manejar un carro y una moto. */
export interface Manera {
  /** Metros por segundo. */
  readonly normal: number;
  readonly conToda: number;
  readonly paraAtras: number;
  /** Metros por segundo al cuadrado, al arrancar y al soltar. */
  readonly arranque: number;
  readonly alSoltar: number;
  /** Radianes por segundo al torcer las llantas. */
  readonly torcer: number;
  /** Metros por segundo al cuadrado hacia el lado: a más velocidad, la curva sale más abierta. */
  readonly agarre: number;
}

export const EN_CARRO: Manera = {
  ...{ normal: 9, conToda: 14, paraAtras: 3, arranque: 4, alSoltar: 2.5, torcer: 2.4, agarre: 7 },
};
/** Más ágil: arranca antes y dobla más cerrado. Para atrás se empuja con los pies. */
export const EN_MOTO: Manera = {
  ...{ normal: 10, conToda: 15, paraAtras: 1.2, arranque: 6, alSoltar: 3, torcer: 3.4, agarre: 9 },
};
/** Metros por segundo al cuadrado. */
const FRENADO = 9;
/** Metros por segundo. Más lento, ya paró. */
const PARADO = 0.02;
/** Radianes. Lo más que tuercen las llantas, y por segundo al soltar. */
const TIMON = 0.65;
const SOLTAR = 4;
/** Parte del largo que hay entre las llantas de adelante y las de atrás. */
export const ENTRE_EJES = 0.6;
/** Metros que deja entre su costado y otro carro. Es más de lo que respeta el tráfico: así nadie lo atraviesa. */
const AIRE = 0.12;
/** Metros ante quien camina: a cada lado del carro y delante de la trompa. */
const RESPETO = 0.25;
const DISTANCIA = 0.9;
/** Metros de más al sacarlo de un muro, para que después sí quepa. */
const HOLGURA = 0.01;
/** Al sacar una punta se puede meter la otra: veces que se prueba. */
const ACOMODOS = 3;
/** Si un golpe le deja menos de esta parte de su velocidad, fue de frente. */
const DE_FRENTE = 0.35;
/** Qué tan rápido pierde, al resbalar, la velocidad que no alcanza a andar. */
const ROCE = 5;

/** Un paso del carro, con todo lo que lo puede detener. Nunca queda metido en algo. */
export function manejar(
  { pose, ...marcha }: Andando,
  pedales: Pedales,
  { largo, ancho }: Pick<Bulto, 'largo' | 'ancho'>,
  alrededor: Via,
  segundos: number,
  manera = EN_CARRO,
): Andando {
  // Un animal o un puesto que ya quedó debajo no lo amarra: puede irse.
  const circulos = circulosDe(pose, largo, ancho);
  const via = {
    ...alrededor,
    estorbos: alrededor.estorbos.filter(({ centro, radio }) =>
      circulos.every(({ x, z }) => Math.hypot(x - centro.x, z - centro.z) >= radio + ancho / 2),
    ),
  };
  const { velocidad: pide, timon } = conducir(marcha, pedales, largo, segundos, manera);
  const alcanza = largo / 2 + marcha.velocidad ** 2 / (2 * FRENADO);
  const paradas = (via.cebras ?? []).filter(
    ({ x, z }) => Math.hypot(x - pose.x, z - pose.z) >= alcanza,
  );
  const velocidad = anteLaGente(pide, pose, largo, ancho, [...via.gente, ...paradas]);
  if (velocidad === 0) return { pose, velocidad, timon };
  const metros = velocidad * segundos;
  const llega = acomodar(pose, avanzarPose(pose, metros, timon, largo), largo, ancho, via);
  const andado =
    (llega.x - pose.x) * Math.sin(pose.rumbo) - (llega.z - pose.z) * Math.cos(pose.rumbo);
  const nueva = trasElRoce(velocidad, andado / segundos, segundos);
  return { pose: llega, velocidad: nueva, timon };
}

/** De frente se detiene de una. De lado resbala y pierde de a poco: si perdiera todo, se pegaría al bordillo. */
function trasElRoce(velocidad: number, real: number, segundos: number): number {
  const parte = real / velocidad;
  if (parte < DE_FRENTE) return parte > 0 ? real : 0;
  return velocidad - (velocidad - real) * Math.min(ROCE * segundos, 1);
}

/** Velocidad y timón tras unos segundos, sin mirar si algo estorba. */
export function conducir(
  { velocidad, timon }: Marcha,
  { adelante, lado, correr }: Pedales,
  largo: number,
  segundos: number,
  { normal, conToda, paraAtras, arranque, alSoltar, torcer, agarre } = EN_CARRO,
): Marcha {
  const meta = adelante > 0 ? adelante * (correr ? conToda : normal) : adelante * paraAtras;
  const frena = velocidad * adelante < 0;
  const acelera = Math.abs(meta) > Math.abs(velocidad) ? arranque : alSoltar;
  const nueva = acercar(velocidad, frena ? 0 : meta, (frena ? FRENADO : acelera) * segundos);
  const agarra = Math.atan((agarre * largo * ENTRE_EJES) / Math.max(nueva ** 2, 0.1));
  const tope = Math.min(TIMON, agarra);
  const tuerce = Math.min(Math.max(lado, -1), 1) * tope;
  const suelta = Math.abs(tuerce) < Math.abs(timon) || tuerce * timon < 0;
  return {
    velocidad: adelante === 0 && Math.abs(nueva) < PARADO ? 0 : nueva,
    timon: acercar(timon, tuerce, (suelta ? SOLTAR : torcer) * segundos),
  };
}

const acercar = (desde: number, hasta: number, cambio: number) =>
  desde + Math.min(Math.max(hasta - desde, -cambio), cambio);

/** Las llantas de atrás siguen derecho y las de adelante mandan, como en un carro de verdad. */
function avanzarPose({ x, z, rumbo }: Pose, metros: number, timon: number, largo: number): Pose {
  const entreEjes = largo * ENTRE_EJES;
  const atras = entreEjes / 2;
  const nuevo = rumbo + (metros / entreEjes) * Math.tan(timon);
  const medio = (rumbo + nuevo) / 2;
  return {
    x: x - Math.sin(rumbo) * atras + Math.sin(medio) * metros + Math.sin(nuevo) * atras,
    z: z + Math.cos(rumbo) * atras - Math.cos(medio) * metros - Math.cos(nuevo) * atras,
    rumbo: nuevo,
  };
}

/**
 * Hasta dónde llega. La trompa y la cola resbalan cada una por su lado, y de ahí sale hacia dónde queda
 * mirando: así contra un bordillo se endereza solo. Si doblando no cabe, prueba a seguir derecho; sin eso
 * se quedaría pegado a una esquina.
 */
function acomodar(desde: Pose, hacia: Pose, largo: number, ancho: number, via: Via): Pose {
  if (cabe(desde, hacia, largo, ancho, via)) return hacia;
  for (const quiere of [hacia, { ...hacia, rumbo: desde.rumbo }]) {
    let pose = quiere;
    for (let vez = 0; vez < ACOMODOS; vez++) {
      pose = resbalar(desde, pose, largo, ancho, via);
      if (cabe(desde, pose, largo, ancho, via)) return pose;
    }
  }
  return desde;
}

function resbalar(desde: Pose, hacia: Pose, largo: number, ancho: number, via: Via): Pose {
  const [antes, despues] = [circulosDe(desde, largo, ancho), circulosDe(hacia, largo, ancho)];
  const [trompa = desde, cola = desde] = [0, antes.length - 1].map((i) => {
    const [a, b] = [antes[i] ?? desde, despues[i] ?? hacia];
    const rodeando = rodear(a, b, ancho / 2 + AIRE, via.carros);
    return via.choques.mover(a, rodeando, ancho / 2 + HOLGURA, via.estorbos);
  });
  return {
    x: (trompa.x + cola.x) / 2,
    z: (trompa.z + cola.z) / 2,
    rumbo: rumboA(cola, trompa),
  };
}

/** Si el carro entero cabe ahí, y no se acerca más a otro que ya tenga al lado. */
function cabe(desde: Pose, en: Pose, largo: number, ancho: number, via: Via): boolean {
  const antes = circulosDe(desde, largo, ancho);
  return circulosDe(en, largo, ancho).every((circulo, i) => {
    if (!via.choques.cabe(circulo, ancho / 2, via.estorbos)) return false;
    const { x, z } = antes[i] ?? circulo;
    return rodear({ x, z }, circulo, ancho / 2 + AIRE, via.carros) === circulo;
  });
}

/** Lo más rápido que puede ir para alcanzar a parar antes de quien esté en su camino. */
function anteLaGente(
  velocidad: number,
  { x, z, rumbo }: Pose,
  largo: number,
  ancho: number,
  gente: readonly Punto[],
): number {
  const sentido = Math.sign(velocidad);
  const [sen, cos] = [Math.sin(rumbo) * sentido, Math.cos(rumbo) * sentido];
  let tope = Math.abs(velocidad);
  for (const alguien of gente) {
    const [dx, dz] = [alguien.x - x, alguien.z - z];
    const adelante = dx * sen - dz * cos;
    if (adelante < 0 || Math.abs(dx * cos + dz * sen) > ancho / 2 + RESPETO) continue;
    const libres = Math.max(0, adelante - largo / 2 - DISTANCIA);
    tope = Math.min(tope, Math.sqrt(2 * FRENADO * libres));
  }
  return tope * sentido;
}
