import type { Arriba } from '../choques/arriba.ts';
import type { Choques } from '../choques/choques.ts';
import type { Ciudad, Companero, Vehiculo } from '../ciudad/contrato.ts';
import { giroCorto } from '../gente/persona.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type GestoDePerro, PERRO, zancadaDe } from './perro.ts';

type Estorbos = Parameters<Choques['mover']>[3];

/** Quien va con él, como quedó en este paso. */
export interface Dueno extends Punto {
  /** Radianes: hacia dónde va, que puede no ser hacia donde mira. */
  readonly rumbo: number;
  readonly arriba?: true;
}

export interface EstadoDeCompanero extends Punto {
  readonly rumbo: number;
  /** Metros por segundo. */
  readonly rapidez: number;
  readonly zancadas: number;
  /** De 0, de pie, a 1. */
  readonly sentado: number;
  /** Metros del piso debajo de él. */
  readonly altura: number;
  /** Si va por encima de un puente. */
  readonly arriba?: true;
  /** Si va en el carro con el dueño. Ahí `x` y `z` son los de donde se subió. */
  readonly subido?: true;
  /** Dónde quiere estar. */
  readonly puesto: Punto;
  /** De qué lado va: 1 es la derecha. */
  readonly lado: 1 | -1;
  /** Por dónde pasó el dueño desde que dejó de poder llegar derecho a él. */
  readonly huella: readonly Punto[];
  /** Dónde estaba el dueño en el paso anterior y cuándo se detuvo. */
  readonly dueno: Punto;
  /** Segundos que lleva quieto el dueño, y él sin poder avanzar. */
  readonly espera: number;
  readonly atascado: number;
  readonly paso: number;
}

/** Por dónde puede ir. */
export interface Terreno {
  /** Lo que estorba por el suelo o por encima de un puente. */
  choquesDe(arriba: boolean): Choques;
  quedaArriba(en: Punto, iba: boolean): boolean;
  alturaEn(en: Punto, arriba?: boolean): number;
  /** Cuánto sobresale el piso del terreno: un andén, más que la calle. */
  nivelEn(en: Punto): number;
}

/** El que acompaña, con lo que necesita para andar. */
export interface Acompanante extends Companero {
  readonly terreno: Terreno;
}

export interface Alrededor {
  readonly dueno: Dueno;
  /** Radianes: hacia dónde mira el dueño. */
  readonly mira: number;
  readonly segundos: number;
  readonly quietos: boolean;
  /** Lo que cambia de sitio: puestos, otros animales. */
  readonly estorbos: Estorbos;
  /** Si el dueño va manejando. */
  readonly enCarro?: boolean;
  /** Falta si no hay carros. */
  readonly calle?: Calle;
}

/** Los carros que haya por ahí, los que andan y los parqueados. */
export interface Calle {
  rodear(desde: Punto, hacia: Punto, radio: number): Punto;
  /** Si no hay ninguno a menos de ese margen. */
  libre(en: Punto, margen: number): boolean;
  /** Metros a por donde pasan. Es negativo si está en su camino. */
  alCarril(en: Punto): number;
}

/** Metros. El mismo del jugador: por donde él pasó, el perro cabe. */
const RADIO = 0.35;
/** Metros del centro a la cabeza y a la cadera, y lo que ocupan. */
const PUNTAS = [0.42, -0.3];
const PUNTA = 0.2;
/** Metros por segundo. En moto o en monopatín a toda se queda atrás y alcanza después. */
const MAXIMA = 7.5;
/** Metros por segundo al cuadrado. */
const EMPUJE = 9;
/** Radianes por segundo. */
const GIRO = 7;
const GIRO_QUIETO = 3;
/** Metros adelante y de lado. Más al lado no se vería en un celular parado, y más al centro estorbaría. */
const PUESTO = { caminando: [2.7, 0.75], rapido: [3.4, 0.95] } as const;
const DETRAS = [-1.3, 0.7] as const;
const RAPIDO = 3.5;
/** Metros entre los dos centros. Más cerca se quita. */
const ESPACIO = 0.85;
/** Metros por paso con que se quita, para que no se vea un salto. */
const AL_QUITARSE = 0.16;
/** Pasos entre una mirada alrededor y otra: es lo más costoso y no se nota. */
const CADA_MIRADA = 10;
/** Metros a los que busca si llega derecho. */
const ALCANCE = 12;
const ENTRE_HUELLAS = 0.4;
/** Metros entre un punto y otro al mirar si un carro se atraviesa. */
const ENTRE_MIRADAS = 0.8;
/** Metros a los que lo da por perdido, y segundos sin avanzar. Lo alcanza por otro lado cuando no lo miran. */
const PERDIDO = 30;
/** Metros. Tan lejos ya no se distingue, aunque quede al frente: una moto lo deja atrás en segundos. */
const NO_SE_VE = 70;
const ATASCADO = 2.5;
/** Segundos quieto el dueño antes de sentarse, y lo que tarda. */
const PACIENCIA = 1.4;
const SENTARSE = 0.7;
/** Metros que puede moverse el dueño sin que él se levante. */
const PACIENTE = 0.8;
/** Metros a los que se conforma con donde quedó. */
const CONFORME = 0.35;
/** Metros entre él y un carro: lo que hay del centro a la nariz. */
const AL_CARRO = 0.6;
/** Metros a los que se busca dónde bajarse del carro, hacia cuántos lados y cada cuántos pasos. */
const AL_BAJARSE = [1.3, 1.8, 2.4, 3.1, 3.9, 4.8];
const LADOS = 16;
const CADA_INTENTO = 30;
/** Metros por segundo con que sube y baja un andén. */
const ESCALAR = 1.8;

const entre = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
const hacia = ({ x, z }: Punto, rumbo: number, adelante: number, lado = 0): Punto => ({
  x: x + Math.sin(rumbo) * adelante + Math.cos(rumbo) * lado,
  z: z - Math.cos(rumbo) * adelante + Math.sin(rumbo) * lado,
});
const girar = (de: number, a: number) => giroCorto(a - de);
const rumboA = (de: Punto, a: Punto) => Math.atan2(a.x - de.x, de.z - a.z);
const acercar = (de: number, a: number, cuanto: number) =>
  de + Math.min(Math.max(a - de, -cuanto), cuanto);

/** Sentado a un lado, a la vista de quien empieza. */
export function traerCompanero(dueno: Dueno, { terreno }: Acompanante): EstadoDeCompanero {
  const { lugar, lado } = buscarPuesto(dueno, 1, 0, terreno, []);
  return aparecer(dueno, lugar, lado, terreno);
}

function aparecer(
  dueno: Dueno,
  en: Punto,
  lado: 1 | -1,
  terreno: Terreno,
  { zancadas, paso }: Pick<EstadoDeCompanero, 'zancadas' | 'paso'> = { zancadas: 0, paso: 0 },
): EstadoDeCompanero {
  const { x, z } = en;
  const arriba = terreno.quedaArriba(en, dueno.arriba === true);
  return {
    x,
    z,
    rumbo: rumboA(en, dueno),
    rapidez: 0,
    zancadas,
    sentado: 1,
    altura: terreno.alturaEn(en, arriba),
    ...(arriba && { arriba }),
    puesto: { x, z },
    lado,
    huella: [],
    dueno: { x: dueno.x, z: dueno.z },
    espera: PACIENCIA,
    atascado: 0,
    paso,
  };
}

/** Un paso. Mira a quien acompaña y nunca lo estorba: es él quien se quita. */
export function moverCompanero(
  antes: EstadoDeCompanero,
  alrededor: Alrededor,
  { pelaje: { talla }, terreno }: Acompanante,
): EstadoDeCompanero {
  const { dueno, mira, segundos, quietos, estorbos, enCarro, calle } = alrededor;
  if (enCarro) return antes.subido ? antes : subir(antes);
  if (antes.subido) return bajar(antes, alrededor, terreno);
  const lejos = entre(antes, dueno);
  if (quietos) {
    if (lejos < PUESTO.rapido[0] + 1.5 && lejos > ESPACIO) return antes;
    const { lugar, lado } = buscarPuesto(dueno, antes.lado, 0, terreno, estorbos, calle);
    return aparecer(dueno, lugar, lado, terreno);
  }
  const paso = antes.paso + 1;
  const corrio = antes.sentado < 1 ? entre(antes.dueno, dueno) : 0;
  const movido = entre(antes.dueno, dueno);
  const rapidezDelDueno = corrio / segundos;
  // Sentado guarda dónde quedó el dueño, para no levantarse por cualquier paso.
  if (antes.sentado === 1 && movido < PACIENTE && lejos > ESPACIO) return { ...antes, paso };

  const noLoVen = lejos > NO_SE_VE || Math.cos(girar(rumboA(dueno, antes), mira)) < 0.4;
  if (noLoVen && (lejos > PERDIDO || antes.atascado > ATASCADO)) {
    const atras = terreno
      .choquesDe(dueno.arriba === true)
      .mover(dueno, hacia(dueno, mira, -PUESTO.caminando[0]), RADIO, estorbos);
    if (entre(atras, dueno) > ESPACIO && (calle?.libre(atras, AL_CARRO) ?? true)) {
      return {
        ...aparecer(dueno, atras, antes.lado, terreno, { ...antes, paso }),
        sentado: 0,
        espera: 0,
      };
    }
  }

  const choques = terreno.choquesDe(antes.arriba === true);
  const seMueve = antes.sentado === 1 || corrio > 1e-4;
  const espera = seMueve ? 0 : antes.espera + segundos;
  let { puesto, lado, huella } = antes;
  if (paso % CADA_MIRADA === 0 || antes.sentado === 1) {
    if (seMueve) {
      ({ lugar: puesto, lado } = buscarPuesto(
        dueno,
        ladoDe(antes, dueno),
        rapidezDelDueno,
        terreno,
        estorbos,
        calle,
      ));
    }
    const llega =
      lejos < ALCANCE &&
      (antes.arriba === true) === (dueno.arriba === true) &&
      entre(choques.mover(antes, dueno, RADIO, estorbos), dueno) < 0.5 &&
      sinCarros(antes, dueno, calle);
    huella = llega ? [] : seguirHuella(huella, dueno);
  }
  const [primera] = huella;
  if (primera && entre(antes, primera) < ENTRE_HUELLAS) huella = huella.slice(1);
  const meta = huella[0] ?? (antes.atascado > 0.6 ? dueno : puesto);

  const falta = entre(antes, meta);
  const conforme =
    huella.length === 0 &&
    !seMueve &&
    lejos > ESPACIO + 0.1 &&
    (falta < CONFORME || antes.atascado > 0.6);
  const quiere = conforme
    ? 0
    : cuantoCorrer(antes, meta, dueno, rapidezDelDueno, huella.length > 0);
  // Mientras se levanta no camina.
  const sentado = Math.min(
    Math.max(
      antes.sentado + ((conforme && espera > PACIENCIA ? 1 : -1.6) * segundos) / SENTARSE,
      0,
    ),
    1,
  );
  const deMalas = girar(antes.rumbo, conforme ? rumboA(antes, dueno) : rumboA(antes, meta));
  const giro = (conforme ? GIRO_QUIETO : GIRO) * segundos * (1 - sentado);
  const vuelta = Math.min(Math.max(deMalas, -giro), giro);
  const rumbo = antes.rumbo + vuelta;
  const derecho = Math.max(Math.cos(deMalas - vuelta), 0);
  const rapidez = sentado > 0.3 ? 0 : acercar(antes.rapidez, quiere * derecho, EMPUJE * segundos);

  const quiereLlegar = hacia(antes, rumbo, rapidez * segundos);
  const rodeando = calle?.rodear(antes, quiereLlegar, RADIO) ?? quiereLlegar;
  const libre = apartar(
    choques.mover(antes, rodeando, RADIO, estorbos),
    dueno,
    antes.lado,
    mira,
    choques,
    estorbos,
  );
  const cabe = sacarPuntas(libre, rumbo, choques);
  // Un muro o el dueño pueden empujarlo hacia un carro: entre los dos se queda donde estaba.
  const en = calle && entre(cabe, rodeando) > 1e-6 ? calle.rodear(antes, cabe, RADIO) : cabe;
  const anduvo = entre(antes, en);
  const real = anduvo / segundos;
  const arriba = terreno.quedaArriba(en, antes.arriba === true);
  const piso = anduvo > 0 ? terreno.alturaEn(en, arriba) : antes.altura;
  const vaA = Math.min(real, MAXIMA);
  const girando = (Math.abs(vuelta) * 0.12 * talla) / zancadaDe(0, talla);
  return {
    x: en.x,
    z: en.z,
    rumbo,
    rapidez: Math.min(rapidez, real + EMPUJE * segundos),
    zancadas: antes.zancadas + anduvo / zancadaDe(vaA, talla) + girando,
    sentado,
    altura:
      Math.abs(piso - antes.altura) > 1 ? piso : acercar(antes.altura, piso, ESCALAR * segundos),
    ...(arriba && { arriba }),
    puesto,
    lado,
    huella,
    dueno: { x: dueno.x, z: dueno.z },
    espera,
    atascado: quiere > 0.5 && real < 0.25 ? antes.atascado + segundos : 0,
    paso,
  };
}

/** Se sube con el dueño. */
function subir({ arriba: _, ...perro }: EstadoDeCompanero): EstadoDeCompanero {
  return { ...perro, subido: true, rapidez: 0, sentado: 0, huella: [], espera: 0, atascado: 0 };
}

/**
 * Aparece junto al dueño, que ya se bajó, lejos de los carros y de por donde pasan. Si no hay dónde, sigue
 * adentro y lo intenta otra vez: mientras tanto el dueño habrá caminado.
 */
function bajar(
  antes: EstadoDeCompanero,
  { dueno, mira, estorbos, calle }: Alrededor,
  terreno: Terreno,
): EstadoDeCompanero {
  const paso = antes.paso + 1;
  // Recién bajado la espera viene en cero.
  if (antes.espera > 0 && paso % CADA_INTENTO !== 0) return { ...antes, paso };
  const choques = terreno.choquesDe(false);
  const sitios = AL_BAJARSE.flatMap((metros) =>
    Array.from({ length: LADOS }, (_, i) => {
      const giro = (i / LADOS) * Math.PI * 2;
      return {
        en: hacia(dueno, mira + giro, metros),
        // Mejor cerca y a la vista.
        peso: metros - Math.cos(giro),
      };
    }),
  ).toSorted((a, b) => a.peso - b.peso);
  const libre = sitios.find(({ en }) => {
    if (calle?.libre(en, AL_CARRO) === false) return false;
    if (entre(choques.mover(dueno, en, RADIO, estorbos), en) > 0.01) return false;
    if (entre(sacarPuntas(en, rumboA(en, dueno), choques), en) > 0.01) return false;
    return (calle?.alCarril(en) ?? 1) > RADIO;
  });
  if (!libre) return { ...antes, paso, espera: 1 };
  return aparecer(dueno, libre.en, antes.lado, terreno, { ...antes, paso });
}

/** Si entre los dos no se atraviesa un carro. */
function sinCarros(desde: Punto, hasta: Punto, calle: Calle | undefined): boolean {
  if (!calle) return true;
  const partes = Math.ceil(entre(desde, hasta) / ENTRE_MIRADAS);
  return Array.from({ length: partes }, (_, i) => (i + 1) / (partes + 1)).every((parte) =>
    calle.libre(
      { x: desde.x + (hasta.x - desde.x) * parte, z: desde.z + (hasta.z - desde.z) * parte },
      0,
    ),
  );
}

/** Sigue del lado en que ya viene. Si no se sabe, del que traía. */
function ladoDe(perro: EstadoDeCompanero, dueno: Dueno): 1 | -1 {
  const aLaDerecha =
    (perro.x - dueno.x) * Math.cos(dueno.rumbo) + (perro.z - dueno.z) * Math.sin(dueno.rumbo);
  return Math.abs(aLaDerecha) < 0.4 ? perro.lado : aLaDerecha > 0 ? 1 : -1;
}

/** El primer sitio libre, y ojalá en el mismo andén: adelante a un lado, al otro, o detrás. */
function buscarPuesto(
  dueno: Dueno,
  lado: 1 | -1,
  rapidez: number,
  { choquesDe, nivelEn }: Terreno,
  estorbos: Estorbos,
  calle?: Calle,
): { readonly lugar: Punto; readonly lado: 1 | -1 } {
  const choques = choquesDe(dueno.arriba === true);
  const [adelante, alLado] = rapidez > RAPIDO ? PUESTO.rapido : PUESTO.caminando;
  const otro = lado === 1 ? -1 : 1;
  const opciones = [
    { lado, en: [adelante, alLado * lado] },
    { lado: otro, en: [adelante, alLado * otro] },
    { lado, en: [DETRAS[0], DETRAS[1] * lado] },
    { lado: otro, en: [DETRAS[0], DETRAS[1] * otro] },
  ] as const;
  const nivel = nivelEn(dueno) - 0.05;
  let sirve: { readonly lugar: Punto; readonly lado: 1 | -1 } | undefined;
  for (const opcion of opciones) {
    const [frente, costado] = opcion.en;
    const deseo = hacia(dueno, dueno.rumbo, frente, costado);
    const lugar = choques.mover(dueno, deseo, RADIO, estorbos);
    if (entre(lugar, deseo) > 0.3 || calle?.libre(lugar, RADIO) === false) continue;
    if (dueno.arriba || nivelEn(lugar) >= nivel) return { lugar, lado: opcion.lado };
    sirve ??= { lugar, lado: opcion.lado };
  }
  const atras = hacia(dueno, dueno.rumbo, DETRAS[0]);
  return sirve ?? { lugar: choques.mover(dueno, atras, RADIO, estorbos), lado };
}

function seguirHuella(huella: readonly Punto[], { x, z }: Punto): readonly Punto[] {
  const ultima = huella.at(-1);
  return ultima && entre(ultima, { x, z }) < ENTRE_HUELLAS ? huella : [...huella, { x, z }];
}

/** Metros por segundo para alcanzar su puesto, que también se mueve. */
function cuantoCorrer(
  perro: Punto,
  meta: Punto,
  dueno: Dueno,
  rapidezDelDueno: number,
  porLaHuella: boolean,
): number {
  if (porLaHuella) return Math.min(Math.max(rapidezDelDueno * 1.3, entre(perro, dueno), 2), MAXIMA);
  const falta = entre(perro, meta);
  const alineado = falta > 0 ? Math.cos(girar(dueno.rumbo, rumboA(perro, meta))) : 0;
  return Math.min(Math.max(rapidezDelDueno * alineado + falta * 2.2, 0), MAXIMA);
}

/** Lo corre hacia su lado si el dueño se le viene encima. */
function apartar(
  en: Punto,
  dueno: Punto,
  lado: 1 | -1,
  mira: number,
  choques: Choques,
  estorbos: Estorbos,
): Punto {
  const lejos = entre(en, dueno);
  if (lejos >= ESPACIO) return en;
  const corre = Math.min(ESPACIO - lejos, AL_QUITARSE) / 2;
  const afuera = lejos > 0.01 ? rumboA(dueno, en) : mira;
  return choques.mover(en, hacia(hacia(en, afuera, corre), mira, 0, corre * lado), RADIO, estorbos);
}

/** Que ni la cabeza ni la cadera se metan en un muro: si tocan, se corre todo él. */
function sacarPuntas(en: Punto, rumbo: number, choques: Choques): Punto {
  let queda = en;
  for (const adelante of PUNTAS) {
    const punta = hacia(queda, rumbo, adelante);
    // Desde el centro: por el lado de allá de un muro no hay nada que lo devuelva.
    const cabe = choques.mover(queda, punta, PUNTA);
    if (entre(cabe, punta) < 0.01) continue;
    queda = choques.mover(
      queda,
      { x: queda.x + cabe.x - punta.x, z: queda.z + cabe.z - punta.z },
      RADIO,
    );
  }
  return queda;
}

/** Entre dos pasos, para dibujar sin tirones. */
export function entreCompanero(
  a: EstadoDeCompanero,
  b: EstadoDeCompanero,
  parte: number,
): EstadoDeCompanero {
  if (a === b || a.subido || b.subido || entre(a, b) > 1) return b;
  const mezclar = (x: number, y: number) => x + (y - x) * parte;
  return {
    ...b,
    x: mezclar(a.x, b.x),
    z: mezclar(a.z, b.z),
    rumbo: a.rumbo + girar(a.rumbo, b.rumbo) * parte,
    zancadas: mezclar(a.zancadas, b.zancadas),
    sentado: mezclar(a.sentado, b.sentado),
    altura: mezclar(a.altura, b.altura),
  };
}

/** Radianes que voltea la cabeza hacia donde va el carro, y metros que el cuello sube de la ventana. */
const AL_VIENTO = 0.95;
const SOBRE_LA_PUERTA = 0.1;
/** Metros del lomo a la base del cuello, y del centro a ella: en uno mediano. */
const CUELLO = { alto: PERRO.lomo + 0.05, adelante: PERRO.hombros + 0.07 };

/**
 * De copiloto, con la cabeza por fuera de la ventana. `alto` son los metros de sus patas sobre la calle: el
 * cuerpo queda dentro del carro y no se ve.
 */
export function asomarse(
  { x, z, rumbo }: Punto & { readonly rumbo: number },
  { derecha, alto, adelante }: NonNullable<Vehiculo['ventana']>,
  talla: number,
): { readonly gesto: GestoDePerro; readonly alto: number } {
  const lado = Math.sign(derecha) || 1;
  const centro = derecha - lado * (CUELLO.adelante * talla - 0.02);
  return {
    gesto: {
      ...hacia({ x, z }, rumbo, adelante, centro),
      rumbo: rumbo + (lado * Math.PI) / 2,
      zancadas: 0,
      rapidez: 0,
      paso: 0,
      mira: { lado: -lado * AL_VIENTO, alto: 0.05 },
    },
    alto: alto + SOBRE_LA_PUERTA - CUELLO.alto * talla,
  };
}

/** Junta lo que necesita el que acompaña, si la ciudad tiene uno. */
export const reunirCompanero = (
  { companero }: Pick<Ciudad, 'companero'>,
  { partes, alturaEn }: Pick<Relieve, 'partes' | 'alturaEn'>,
  choques: Choques,
  arriba?: Arriba,
): Acompanante | undefined =>
  companero && {
    ...companero,
    terreno: {
      choquesDe: (porArriba) => (porArriba && arriba ? arriba.choques : choques),
      quedaArriba: (en, iba) => arriba?.quedaArriba(en, iba) ?? false,
      alturaEn,
      nivelEn: (en) => nivelEn(partes, en),
    },
  };
