import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vector } from '../malla/malla.ts';

/** De dónde sale el color de un punto: uno de los tres que trae cada persona, o el suyo propio. */
export type Ranura = 'primero' | 'segundo' | 'tercero' | 'propio';
const RANURAS: readonly Ranura[] = ['primero', 'segundo', 'tercero', 'propio'];

/** Una vuelta alrededor del eje: qué tan lejos llega a los lados, adelante y atrás. */
export interface Aro {
  readonly y: number;
  readonly ancho: number;
  readonly adelante: number;
  /** Si falta, igual que adelante. */
  readonly atras?: number;
  readonly x?: number;
  readonly z?: number;
}

export const aro = (
  y: number,
  ancho: number,
  adelante = ancho,
  atras = adelante,
  z = 0,
  x = 0,
): Aro => ({
  y,
  ancho,
  adelante,
  atras,
  z,
  x,
});

/** El primero es el derecho del cuerpo, que mira hacia +z. */
export const LADOS = [-1, 1] as const;

interface Forma {
  readonly lados: number;
  /** 2 es un óvalo; con más, se va volviendo cuadrada. */
  readonly cuadrada?: number;
  readonly cierraAbajo?: boolean;
  readonly cierraArriba?: boolean;
}

/** Une aros, de abajo hacia arriba, en una superficie sin costuras: así la luz pasa suave de un lado al otro. */
export function envolver(
  aros: readonly Aro[],
  { lados, cuadrada = 2, cierraAbajo = false, cierraArriba = false }: Forma,
): BufferGeometry {
  const potencia = 2 / cuadrada;
  const curvar = (valor: number) => Math.sign(valor) * Math.abs(valor) ** potencia;
  const filas = aros.map(({ y, ancho, adelante, atras = adelante, x = 0, z = 0 }) =>
    Array.from({ length: lados }, (_, i): Vector => {
      const angulo = (i / lados) * Math.PI * 2;
      const [seno, coseno] = [curvar(Math.sin(angulo)), curvar(Math.cos(angulo))];
      return [x + seno * ancho, y, z + coseno * (coseno > 0 ? adelante : atras)];
    }),
  );
  const puntos = filas.flat();
  const indices = tejer(aros.length, lados, true);
  const tapar = (aro: Aro | undefined, fila: number, arriba: boolean) => {
    if (!aro) return;
    const centro = puntos.length;
    const { x = 0, y, z = 0, adelante, atras = adelante } = aro;
    puntos.push([x, y, z + (adelante - atras) / 2]);
    for (let i = 0; i < lados; i++) {
      const [a, b] = [fila * lados + i, fila * lados + ((i + 1) % lados)];
      indices.push(...(arriba ? [a, b, centro] : [b, a, centro]));
    }
  };
  if (cierraAbajo) tapar(aros[0], 0, false);
  if (cierraArriba) tapar(aros.at(-1), aros.length - 1, true);
  return cerrar(puntos, indices);
}

/** Une filas de puntos, cada una con los mismos. Van de abajo hacia arriba y de derecha a izquierda del cuerpo. */
export function tender(filas: readonly (readonly Vector[])[], cerrada = false): BufferGeometry {
  const lados = filas[0]?.length ?? 0;
  return cerrar(filas.flat(), tejer(filas.length, lados, cerrada));
}

function tejer(filas: number, lados: number, cerrada: boolean): number[] {
  const indices: number[] = [];
  for (let fila = 0; fila < filas - 1; fila++) {
    for (let i = 0; i < (cerrada ? lados : lados - 1); i++) {
      const [a, b] = [fila * lados + i, fila * lados + ((i + 1) % lados)];
      indices.push(a, b, b + lados, a, b + lados, a + lados);
    }
  }
  return indices;
}

function cerrar(puntos: readonly Vector[], indices: number[]): BufferGeometry {
  const malla = new BufferGeometry();
  malla.setAttribute('position', new Float32BufferAttribute(puntos.flat(), 3));
  malla.setIndex(indices);
  malla.computeVertexNormals();
  return malla;
}

/** Un óvalo macizo. */
export function bola(
  [rx, ry, rz]: Vector,
  [x, y, z]: Vector,
  lados = 8,
  filas = 4,
): BufferGeometry {
  const aros = Array.from({ length: filas - 1 }, (_, i): Aro => {
    const angulo = ((i + 1) / filas) * Math.PI;
    const radio = Math.sin(angulo);
    return { x, y: y - Math.cos(angulo) * ry, z, ancho: rx * radio, adelante: rz * radio };
  });
  const punta = (lado: number): Aro => ({
    x,
    y: y + lado * ry,
    z,
    ancho: 0.0001,
    adelante: 0.0001,
  });
  return envolver([punta(-1), ...aros, punta(1)], { lados });
}

/** Le pone color a una parte. El tono oscurece el de la persona, o es el color si es propio. En sRGB. */
export function pintar(malla: BufferGeometry, ranura: Ranura, tono = 0xffffff): BufferGeometry {
  const { count } = malla.getAttribute('position');
  const { r, g, b } = new Color().setHex(tono, SRGBColorSpace);
  const cual = RANURAS.indexOf(ranura) / (RANURAS.length - 1);
  const pinta = new Uint16Array(count * 4);
  for (let i = 0; i < count; i++) {
    pinta.set(
      [r, g, b, cual].map((valor) => Math.round(valor * 65535)),
      i * 4,
    );
  }
  malla.setAttribute('pinta', new BufferAttribute(pinta, 4, true));
  return malla;
}

/** Oscurece cada punto según dónde queda: las arrugas, lo que cae bajo un brazo y lo que da a la otra pierna. */
export function sombrear(
  malla: BufferGeometry,
  luzEn: (x: number, y: number, z: number) => number,
): BufferGeometry {
  const [puntos, pinta] = [malla.getAttribute('position'), malla.getAttribute('pinta')];
  for (let i = 0; i < puntos.count; i++) {
    const luz = Math.min(luzEn(puntos.getX(i), puntos.getY(i), puntos.getZ(i)), 1);
    pinta.setXYZ(i, pinta.getX(i) * luz, pinta.getY(i) * luz, pinta.getZ(i) * luz);
  }
  return malla;
}

/** Donde dos pedazos se tocan, la luz pasa de uno al otro: si no, se ve una costura en cada coyuntura. */
function unirLuz(malla: BufferGeometry): void {
  const [puntos, normales] = [malla.getAttribute('position'), malla.getAttribute('normal')];
  const juntos = new Map<string, number[]>();
  for (let i = 0; i < puntos.count; i++) {
    const clave = [puntos.getX(i), puntos.getY(i), puntos.getZ(i)]
      .map((valor) => Math.round(valor * 1e4))
      .join();
    juntos.set(clave, [...(juntos.get(clave) ?? []), i]);
  }
  for (const cuales of juntos.values()) {
    if (cuales.length < 2) continue;
    const suma = new Vector3();
    for (const i of cuales) suma.add(new Vector3().fromBufferAttribute(normales, i));
    const { x, y, z } = suma.normalize();
    // Lo que mira para otro lado, como el revés de una manga, queda igual.
    for (const i of cuales) {
      if (normales.getX(i) * x + normales.getY(i) * y + normales.getZ(i) * z > 0.5)
        normales.setXYZ(i, x, y, z);
    }
  }
}

export function juntar(...mallas: BufferGeometry[]): BufferGeometry {
  const junta = mergeGeometries(mallas);
  if (!junta) throw new Error('Las partes del cuerpo no se pueden unir');
  return junta;
}

/** Lo que cambia en la forma de alguien, de 0 a 1. */
export type Cambio = 'barriga' | 'curvas';
type Correr = (x: number, y: number, z: number) => Vector;

/**
 * Lo que todos llevan y lo que solo algunos, en una sola malla: cada persona dice qué se pone y lo demás
 * no se pinta. Los cambios dicen cuánto se corre cada punto en quien más los tiene.
 */
export function armarParte<Opcion extends string>(
  siempre: BufferGeometry,
  opciones: Readonly<Record<Opcion, BufferGeometry>>,
  cambios: Partial<Record<Cambio, Correr>> = {},
): ParteDelCuerpo {
  const nombres = Object.keys(opciones) as Opcion[];
  const mallas = [siempre, ...nombres.map((nombre) => opciones[nombre])];
  const malla = juntar(...mallas);
  unirLuz(malla);
  const deCual = mallas.flatMap((una, i) =>
    new Array<number>(una.getAttribute('position').count).fill(i),
  );
  const puntos = malla.getAttribute('position');
  const correr = (cambio: Cambio): Vector[] =>
    deCual.map(
      (_, i) =>
        cambios[cambio]?.(puntos.getX(i), puntos.getY(i), puntos.getZ(i)) ?? ([0, 0, 0] as const),
    );
  const barriga = correr('barriga');
  const llena = malla.clone();
  const lleno = llena.getAttribute('position');
  for (const [i, [x, y, z]] of barriga.entries()) {
    lleno.setXYZ(i, puntos.getX(i) + x, puntos.getY(i) + y, puntos.getZ(i) + z);
  }
  llena.computeVertexNormals();
  const [antes, despues] = [malla.clone(), llena];
  antes.computeVertexNormals();
  const [de, a] = [antes.getAttribute('normal'), despues.getAttribute('normal')];
  malla.setAttribute(
    'barriga',
    new Float32BufferAttribute(
      barriga.flatMap((v, i) => [...v, deCual[i] ?? 0]),
      4,
    ),
  );
  malla.setAttribute(
    'luzDeBarriga',
    new Float32BufferAttribute(
      deCual.flatMap((_, i) => [
        a.getX(i) - de.getX(i),
        a.getY(i) - de.getY(i),
        a.getZ(i) - de.getZ(i),
      ]),
      3,
    ),
  );
  malla.setAttribute('curvas', new Float32BufferAttribute(correr('curvas').flat(), 3));
  const triangulosDe = (una: BufferGeometry) => (una.getIndex()?.count ?? 0) / 3;
  return {
    malla,
    opciones: nombres,
    triangulos: (puestas) =>
      triangulosDe(siempre) +
      nombres
        .filter((nombre) => puestas.includes(nombre))
        .reduce((suma, nombre) => suma + triangulosDe(opciones[nombre]), 0),
  };
}

export interface ParteDelCuerpo {
  readonly malla: BufferGeometry;
  /** En el orden en que las reconoce el programa: la primera es la 1. */
  readonly opciones: readonly string[];
  /** Los que de verdad se pintan con esas opciones puestas. */
  triangulos(puestas: readonly string[]): number;
}

/** El número con el que alguien dice cuáles se pone: un bit por opción, y el primero es lo que todos llevan. */
export const escogerOpciones = ({ opciones }: ParteDelCuerpo, puestas: readonly string[]): number =>
  opciones.reduce((suma, nombre, i) => suma + (puestas.includes(nombre) ? 2 ** (i + 1) : 0), 1);
