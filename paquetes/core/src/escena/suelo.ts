import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { cajaDe } from '../malla/cajas.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { ponerRevestimientos } from '../suelo/revestimientos.ts';
import { empezarSuelo } from '../suelo/suelo.ts';
import type { Donde } from '../suelo/terreno.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { pintarPisos } from './pisos.ts';
import { compartirPuntas } from './puntas.ts';

/** Parte del trabajo que se va en armar la malla. Lo demás es pintar los dibujos. */
const ARMADO = 0.5;
/** Metros. Lo que falta se pone por franjas de oriente a occidente, con un respiro entre una y otra. */
const FRANJA = 80;

export interface SueloEnEscena {
  /** Dos mallas desde el comienzo: la segunda queda vacía hasta que se completa. */
  readonly grupo: Group;
  /** Pone lo que faltaba. Entre un paso y otro llama a `ceder`. */
  completar(ceder: () => Promise<void>): Promise<void>;
}

/**
 * Arma el piso que se ve al entrar y pinta sus dibujos. Entre un paso y otro llama a `ceder`, con la parte que
 * lleva. Lo demás espera a `completar`, para que quien entra no espere por las calles que no ve.
 */
export async function crearSuelo(
  relieve: Relieve,
  { estilo, dibujos = {}, revestimientos = [] }: Ciudad,
  proyeccion: Proyeccion,
  ceder: (parte: number) => Promise<void>,
  alaVista: Donde,
): Promise<SueloEnEscena> {
  const poner = empezarSuelo(relieve.partes, estilo, dibujos, relieve, relieve.puentes);
  const listaDeDibujos = Object.values(dibujos);
  const geometriaDe = (malla: Malla, tendido: readonly number[]) => {
    const geometria = aGeometria(malla);
    if (listaDeDibujos.length > 0) {
      geometria.setAttribute('piso', new Float32BufferAttribute(tendido, 3));
    }
    return compartirPuntas(geometria);
  };

  const alEntrar = new Set(
    revestimientos.filter(({ filas }) =>
      alaVista(cajaDe(filas.flatMap((fila) => fila.map(({ en }) => proyeccion.aMetros(en))))),
    ),
  );
  /** Los muros con dibujo van con el piso que tienen al lado. */
  const revestir = (malla: Malla, tendido: number[], cuales: typeof revestimientos) => {
    const suyos = ponerRevestimientos(malla, { revestimientos: cuales, dibujos }, proyeccion);
    for (const dato of suyos) tendido.push(dato);
  };

  const [malla, tendido]: [Malla, number[]] = [new Malla(), []];
  poner(malla, tendido, alaVista);
  revestir(malla, tendido, [...alEntrar]);
  const cerca = geometriaDe(malla, tendido);
  await ceder(ARMADO);
  const material = crearMaterial();
  await pintarPisos(material, listaDeDibujos, (parte) => ceder(ARMADO + (1 - ARMADO) * parte));
  const lejos = new Mesh(new BufferGeometry(), material);
  lejos.visible = false;
  const grupo = new Group();
  grupo.add(new Mesh(cerca, material), lejos);

  return {
    grupo,
    async completar(ceder) {
      const [malla, tendido]: [Malla, number[]] = [new Malla(), []];
      const bordes = relieve.partes.flatMap(({ superficie, anillos }) =>
        superficie === 'calzada' ? anillos.flatMap((anillo) => anillo.map(({ x }) => x)) : [],
      );
      const [desde, hasta] = bordes.reduce(
        ([menor, mayor], x) => [Math.min(menor, x), Math.max(mayor, x)],
        [0, 0],
      );
      for (let x = hasta - FRANJA; x > desde; x -= FRANJA) {
        poner(malla, tendido, ({ x1 }) => x1 > x);
        await ceder();
      }
      poner(malla, tendido);
      revestir(
        malla,
        tendido,
        revestimientos.filter((uno) => !alEntrar.has(uno)),
      );
      await ceder();
      if (malla.posiciones.length === 0) return;
      lejos.geometry = geometriaDe(malla, tendido);
      lejos.visible = true;
      await ceder();
    },
  };
}
