import { doblar, type Hueso, unir } from '../gente/andar.ts';
import { suavizar } from '../gente/persona.ts';
import type { Vector } from '../malla/malla.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Andanza, andar, lugarEnElCiclo } from './andanza.ts';

/** Metros, para un perro mediano. El dibujo usa las mismas; los demás las multiplican por su talla. */
export const PERRO = {
  lomo: 0.4,
  /** Del centro a cada par de patas. */
  hombros: 0.19,
  cadera: -0.2,
  lado: 0.065,
  /** De arriba a abajo en cada pata. */
  brazo: 0.2,
  pierna: 0.215,
} as const;

export interface PosturaDePerro {
  readonly tronco: Hueso;
  readonly cabeza: Hueso;
  readonly cola: Hueso;
  readonly muslos: readonly Hueso[];
  readonly patas: readonly Hueso[];
  /** De 0, de pie, a 1, echado. */
  readonly echado: number;
  /** De 0 a 1: cuánto ha bajado la cabeza para dormir. */
  readonly dormido: number;
}

/** Segundos en echarse o levantarse, y en bajar la cabeza cuando ya se echó. */
const ECHARSE = 1.6;
const DORMIRSE = 3;
/** Segundos entre una vez que levanta la cabeza y la siguiente, y los que mira. */
const SIESTA = 45;
const VIGILA = 16;
/** Metros por ciclo de cuatro pasos caminando, y lo que se alarga por cada metro por segundo. */
const ZANCADA = 0.52;
const SE_ALARGA = 0.24;
/** Metros que una pata alcanza a barrer en el piso, y la parte más larga del ciclo en que está ahí. */
const BARRIDO = 0.36;
const APOYO = 0.64;
/** Metros por segundo, para uno mediano: desde donde deja de caminar y hasta donde ya trota del todo. */
const TROTA = [1.3, 2.4] as const;
/** Radianes que levanta el cuerpo al sentarse. */
const SENTARSE = 0.73;
const ALZADA = 0.07;
/** En qué parte del ciclo va cada pata: una a la vez, como camina un perro. */
const PATAS = [
  { atras: true, lado: -1, fase: 0 },
  { atras: false, lado: -1, fase: 0.25 },
  { atras: true, lado: 1, fase: 0.5 },
  { atras: false, lado: 1, fase: 0.75 },
] as const;
/** Círculos que ocupa a lo largo del cuerpo, de atrás hacia adelante. */
const BULTOS = [-0.22, 0.08, 0.38];
const GROSOR = 0.2;

/** Metros por ciclo a esa rapidez. */
export const zancadaDe = (rapidez: number, talla: number) =>
  Math.max(ZANCADA, ZANCADA + SE_ALARGA * (rapidez / talla - 0.8)) * talla;

/** Lo que no se puede pisar. */
export function bultosDe(andanza: Andanza, segundos: number, talla = 1) {
  const { x, z, rumbo } = andar(andanza, segundos);
  return BULTOS.map((parte) => parte * talla).map((adelante) => ({
    centro: { x: x + Math.sin(rumbo) * adelante, z: z - Math.cos(rumbo) * adelante } as Punto,
    radio: GROSOR * talla,
  }));
}

/** De 0 a 1: cuánto se ha echado. */
export function cuantoEchado(andanza: Andanza, segundos: number): number {
  const { turno: largo, ciclo } = andanza;
  const [turnos, andando] = ciclo;
  const turno = Math.floor(segundos / largo);
  const lugar = lugarEnElCiclo(andanza, turno);
  if (lugar < andando) return 0;
  const lleva = (lugar - andando) * largo + segundos - turno * largo;
  const falta = (turnos - andando) * largo - lleva;
  return suavizar(Math.min(lleva / ECHARSE, falta / ECHARSE, 1));
}

/** El segundo desde donde se ve igual pero ya se va a parar. Si no está echado, el mismo. */
export function despertar(andanza: Andanza, segundos: number): number {
  const { turno: largo, ciclo } = andanza;
  const turno = Math.floor(segundos / largo);
  const lugar = lugarEnElCiclo(andanza, turno);
  if (lugar < ciclo[1]) return segundos;
  return Math.max(segundos, (turno + ciclo[0] - lugar) * largo - ECHARSE);
}

/** Lo que hace en un instante, sin importar quién lo decide. */
export interface GestoDePerro extends Punto {
  /** Radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** Zancadas que lleva. Con ellas van las patas. */
  readonly zancadas: number;
  /** Metros por segundo. */
  readonly rapidez: number;
  /** De 0 a 1: qué tan largo es el paso. Al parar, las patas vuelven a su sitio. */
  readonly paso: number;
  /** De 0 a 1. */
  readonly echado?: number;
  readonly dormido?: number;
  readonly sentado?: number;
  readonly huele?: number;
  /** Radianes que voltea la cabeza hacia su derecha y hacia arriba. Si falta, mira por ahí. */
  readonly mira?: { readonly lado: number; readonly alto: number };
}

/**
 * Cómo se ve en ese segundo de su propio reloj el que da vueltas por su círculo. `ganas` va de 0 a 1:
 * baja cuando se detiene a esperar que alguien pase. `ahora` corre aunque él espere.
 */
export function posarPerro(
  andanza: Andanza,
  nivel: number,
  segundos: number,
  ganas: number,
  ahora: number,
  talla = 1,
): PosturaDePerro {
  const { x, z, rumbo, ritmo, andado, va } = andar(andanza, segundos);
  const echado = cuantoEchado(andanza, segundos);
  const { velocidad } = andanza;
  return pararPerro(
    {
      x,
      z,
      rumbo,
      zancadas: andado / zancadaDe(velocidad, talla),
      rapidez: velocidad,
      paso: Math.min(ritmo * ganas * 3, 1),
      echado,
      dormido: echado === 1 ? dormirse(andanza, segundos) : 0,
      // Al llegar a un sitio lo huele un rato.
      huele: echado === 0 && ritmo === 0 && ganas > 0.9 ? Math.max(0, Math.sin(va * 1.3)) : 0,
    },
    nivel,
    ahora,
    talla,
  );
}

/** Dónde va cada hueso. `nivel` es la altura del piso debajo de él. */
export function pararPerro(
  gesto: GestoDePerro,
  nivel: number,
  ahora: number,
  talla: number,
): PosturaDePerro {
  const { x, z, rumbo, zancadas, paso, echado = 0, dormido = 0, sentado = 0, huele = 0 } = gesto;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  /** De lado, hacia arriba y hacia adelante, desde el piso debajo del perro. */
  const girar = ([lado, alto, frente]: Vector): Vector => [
    lado * cos + frente * sen,
    alto,
    lado * sen - frente * cos,
  ];
  const poner = (en: Vector): Vector => {
    const [dx, dy, dz] = girar(en);
    return [x + dx * talla, nivel + dy * talla, z + dz * talla];
  };
  const hueso = (en: Vector, arriba: Vector, frente: Vector): Hueso => ({
    origen: poner(en),
    arriba: girar(arriba),
    frente: girar(frente),
  });
  const mezclar = (a: number, b: number) => a + (b - a) * echado;

  const rapidez = gesto.rapidez / talla;
  const trota = suavizar(Math.min(Math.max((rapidez - TROTA[0]) / (TROTA[1] - TROTA[0]), 0), 1));
  const zancada = zancadaDe(rapidez, 1);
  const apoyo = Math.min(BARRIDO / zancada, APOYO);
  const respira = Math.sin(ahora * (1.6 + 1.2 * (1 - echado))) * 0.004;
  const salto = Math.sin(zancadas * Math.PI * 4) * (0.008 + 0.014 * trota) * paso;
  const lomo = mezclar(PERRO.lomo, 0.1) + respira + salto;

  // Al sentarse los hombros se quedan arriba y la cadera baja al piso.
  const levanta = SENTARSE * sentado;
  const [subir, seguir] = [Math.sin(levanta), Math.cos(levanta)];
  /** Un punto del espinazo, a esos metros del centro y esos por encima. */
  const enElLomo = (largo: number, alto = 0): Vector => [
    0,
    lomo + 0.01 * sentado + (largo - PERRO.hombros) * subir + alto * seguir,
    PERRO.hombros - 0.03 * sentado + (largo - PERRO.hombros) * seguir - alto * subir,
  ];

  const patas = PATAS.map(({ atras, lado, fase }) => {
    const [, altoRaiz, raiz] = enElLomo(atras ? PERRO.cadera : PERRO.hombros);
    // Trotando van juntas las patas cruzadas.
    const ciclo = zancadas + fase + (atras ? 0 : 0.25 * trota);
    const parte = ciclo - Math.floor(ciclo);
    const enElPiso = parte < apoyo;
    const vuela = (parte - apoyo) / (1 - apoyo);
    const recorrido = zancada * apoyo;
    const atrasado = enElPiso ? 0.5 - parte / apoyo : suavizar(vuela) - 0.5;
    const arriba: Vector = [lado * PERRO.lado, altoRaiz - 0.02 * (1 - sentado), raiz];
    const dePie =
      raiz + mezclar(atrasado * recorrido * paso - (atras ? 0.02 : 0), atras ? 0.28 : 0.35);
    const abajo: Vector = [
      lado * (mezclar(PERRO.lado, atras ? 0.12 : 0.07) + (atras ? 0.05 * sentado : 0)),
      0.02 + (enElPiso ? 0 : Math.sin(Math.PI * vuela) * ALZADA * (1 + 0.6 * trota) * paso),
      dePie + (atras ? 0.17 : 0.03) * sentado,
    ];
    // De pie el codo sale hacia atrás y la rodilla hacia adelante; echado, las dos se abren.
    const doblez: Vector = [
      lado * ((atras ? 0.45 : 1) * echado + (atras ? 0.45 * sentado : 0)),
      (atras ? 0.9 : 0.2) * echado + (atras ? 0.8 * sentado : 0),
      mezclar(atras ? 1 : -1, 0),
    ];
    const { medio, fin } = doblar(arriba, abajo, doblez, PERRO.brazo, PERRO.pierna);
    return {
      muslo: hueso(arriba, unir(medio, arriba), [0, 0, 1]),
      pata: hueso(medio, unir(fin, medio), [0, 0.2, 1]),
    };
  });

  const cabeceo =
    dormido * 0.75 +
    (gesto.mira
      ? -gesto.mira.alto
      : mezclar(0.1 + 0.75 * huele + Math.sin(ahora * 0.7) * 0.05, -0.1));
  const ladeo =
    (gesto.mira?.lado ?? 0) +
    Math.sin(ahora * 0.43) * (gesto.mira ? 0.1 : 0.35) * (1 - dormido) * (1 - paso * 0.7);
  const mirada: Vector = [
    Math.sin(ladeo) * Math.cos(cabeceo),
    -Math.sin(cabeceo),
    Math.cos(ladeo) * Math.cos(cabeceo),
  ];
  const coronilla: Vector = [
    Math.sin(ladeo) * Math.sin(cabeceo),
    Math.cos(cabeceo),
    Math.cos(ladeo) * Math.sin(cabeceo),
  ];
  const meneo = Math.sin(ahora * 9) * 0.45 * (1 - echado) * (1 - 0.5 * trota);
  // Lo que levanta el cuerpo al sentarse no se lo lleva la cola, que queda en el piso.
  const caida = mezclar(0.1, -1) - 0.3 * sentado;
  return {
    tronco: hueso(enElLomo(0), [0, seguir, -subir], [0, subir, seguir]),
    cabeza: hueso(enElLomo(PERRO.hombros + 0.07, 0.05), coronilla, mirada),
    cola: hueso(
      enElLomo(PERRO.cadera - 0.07, 0.05),
      [0, Math.cos(caida), Math.sin(caida)],
      [Math.sin(meneo) * Math.cos(caida), Math.sin(caida), -Math.cos(meneo) * Math.cos(caida)],
    ),
    muslos: patas.map(({ muslo }) => muslo),
    patas: patas.map(({ pata }) => pata),
    echado,
    dormido,
  };
}

/** De 0 a 1: cuánto ha bajado la cabeza. La levanta un poco antes de pararse. */
function dormirse({ turno: largo, ciclo: [turnos, andando] }: Andanza, segundos: number): number {
  const ciclo = turnos * largo;
  const lleva = (((segundos % ciclo) + ciclo) % ciclo) - andando * largo;
  const falta = (turnos - andando) * largo - lleva;
  // En una siesta larga la levanta de rato en rato para mirar quién pasa.
  const cabecea = lleva % SIESTA;
  const parte = Math.min(
    (cabecea - ECHARSE - 2) / DORMIRSE,
    (falta - ECHARSE) / DORMIRSE,
    (SIESTA - VIGILA - cabecea) / DORMIRSE,
    1,
  );
  return suavizar(Math.max(parte, 0));
}
