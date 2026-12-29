import { doblar, type Hueso, unir } from '../gente/andar.ts';
import { suavizar } from '../gente/persona.ts';
import type { Vector } from '../malla/malla.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Andanza, andar, lugarEnElCiclo } from './andanza.ts';

/** Metros, para un perro mediano. El dibujo usa las mismas. */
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
/** Metros por ciclo de cuatro pasos, y la parte del ciclo en que cada pata está en el piso. */
const ZANCADA = 0.52;
const APOYO = 0.64;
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

/** Lo que no se puede pisar. */
export function bultosDe(andanza: Andanza, segundos: number) {
  const { x, z, rumbo } = andar(andanza, segundos);
  return BULTOS.map((adelante) => ({
    centro: { x: x + Math.sin(rumbo) * adelante, z: z - Math.cos(rumbo) * adelante } as Punto,
    radio: GROSOR,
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

/**
 * Cómo se ve en ese segundo de su propio reloj. `ganas` va de 0 a 1: baja cuando se detiene a esperar
 * que alguien pase, y ahí las patas vuelven a su sitio. `ahora` corre aunque él espere.
 */
export function posarPerro(
  andanza: Andanza,
  nivel: number,
  segundos: number,
  ganas: number,
  ahora: number,
): PosturaDePerro {
  const lugar = andar(andanza, segundos);
  const { x, z, rumbo, ritmo, andado, va } = lugar;
  const echado = cuantoEchado(andanza, segundos);
  const dormido = echado === 1 ? dormirse(andanza, segundos) : 0;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  /** De lado, hacia arriba y hacia adelante, desde el piso debajo del perro. */
  const girar = ([lado, alto, frente]: Vector): Vector => [
    lado * cos + frente * sen,
    alto,
    lado * sen - frente * cos,
  ];
  const poner = (en: Vector): Vector => {
    const [dx, dy, dz] = girar(en);
    return [x + dx, nivel + dy, z + dz];
  };
  const hueso = (en: Vector, arriba: Vector, frente: Vector): Hueso => ({
    origen: poner(en),
    arriba: girar(arriba),
    frente: girar(frente),
  });
  const mezclar = (a: number, b: number) => a + (b - a) * echado;

  const paso = Math.min(ritmo * ganas * 3, 1);
  const respira = Math.sin(ahora * (1.6 + 1.2 * (1 - echado))) * 0.004;
  const salto = Math.sin((andado / ZANCADA) * Math.PI * 4) * 0.008 * paso;
  const lomo = mezclar(PERRO.lomo, 0.13) + respira + salto;

  const patas = PATAS.map(({ atras, lado, fase }) => {
    const raiz = atras ? PERRO.cadera : PERRO.hombros;
    const ciclo = andado / ZANCADA + fase;
    const parte = ciclo - Math.floor(ciclo);
    const enElPiso = parte < APOYO;
    const vuela = (parte - APOYO) / (1 - APOYO);
    const recorrido = ZANCADA * APOYO;
    const atrasado = enElPiso ? 0.5 - parte / APOYO : suavizar(vuela) - 0.5;
    const arriba: Vector = [lado * PERRO.lado, lomo - 0.02, raiz];
    const abajo: Vector = [
      lado * mezclar(PERRO.lado, atras ? 0.13 : 0.075),
      0.02 + (enElPiso ? 0 : Math.sin(Math.PI * vuela) * ALZADA * paso),
      raiz + mezclar(atrasado * recorrido * paso - (atras ? 0.02 : 0), atras ? 0.28 : 0.39),
    ];
    // De pie el codo sale hacia atrás y la rodilla hacia adelante; echado, las dos se abren.
    const doblez: Vector = [lado * echado, 0.7 * echado, mezclar(atras ? 1 : -1, 0)];
    const { medio, fin } = doblar(arriba, abajo, doblez, PERRO.brazo, PERRO.pierna);
    return {
      muslo: hueso(arriba, unir(medio, arriba), [0, 0, 1]),
      pata: hueso(medio, unir(fin, medio), [0, 0.2, 1]),
    };
  });

  // Al llegar a un sitio lo huele un rato.
  const huele = echado === 0 && ritmo === 0 && ganas > 0.9 ? Math.max(0, Math.sin(va * 1.3)) : 0;
  const cabeceo = mezclar(0.1 + 0.75 * huele + Math.sin(ahora * 0.7) * 0.05, -0.1) + dormido * 0.75;
  const ladeo = Math.sin(ahora * 0.43) * 0.35 * (1 - dormido) * (1 - paso * 0.7);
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
  const meneo = Math.sin(ahora * 9) * 0.45 * (1 - echado);
  const caida = mezclar(0.1, -1);
  return {
    tronco: hueso([0, lomo, 0], [0, 1, 0], [0, 0, 1]),
    cabeza: hueso([0, lomo + 0.05, PERRO.hombros + 0.07], coronilla, mirada),
    cola: hueso(
      [0, lomo + 0.05, PERRO.cadera - 0.07],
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
  const parte = Math.min((lleva - ECHARSE - 2) / DORMIRSE, (falta - ECHARSE) / DORMIRSE, 1);
  return suavizar(Math.max(parte, 0));
}
