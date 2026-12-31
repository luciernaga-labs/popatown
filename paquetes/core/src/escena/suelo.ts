import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { cajaDe } from '../malla/cajas.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { franjasDeCalzada } from '../suelo/pavimento.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { ponerRevestimientos } from '../suelo/revestimientos.ts';
import { type CalzadaPuesta, empezarSuelo } from '../suelo/suelo.ts';
import type { Donde } from '../suelo/terreno.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { gastarPavimento } from './pavimento.ts';
import { pintarPisos } from './pisos.ts';
import { compartirPuntas } from './puntas.ts';

/** Parte del trabajo que se va en armar la malla. Lo demás es pintar los dibujos. */
const ARMADO = 0.5;
/** Metros. Lo que falta se pone por franjas de oriente a occidente, con un respiro entre una y otra. */
const FRANJA = 80;

export interface SueloEnEscena {
  /** Dos mallas desde el comienzo: la segunda queda vacía hasta que se completa. */
  readonly grupo: Group;
  /** Otras dos, iguales, con las calles. Va hundida: no le da sombra a nada. Vacío si la ciudad no pide pavimento. */
  readonly calzada: Group;
  /** Pone lo que faltaba. Entre un paso y otro llama a `ceder`. */
  completar(ceder: () => Promise<void>): Promise<void>;
}

/**
 * Arma el piso que se ve al entrar y pinta sus dibujos. Entre un paso y otro llama a `ceder`, con la parte que
 * lleva. Lo demás espera a `completar`, para que quien entra no espere por las calles que no ve.
 */
export async function crearSuelo(
  relieve: Relieve,
  { estilo, vias, dibujos = {}, revestimientos = [] }: Ciudad,
  proyeccion: Proyeccion,
  ceder: (parte: number) => Promise<void>,
  alaVista: Donde,
): Promise<SueloEnEscena> {
  const conPavimento = estilo.pavimento !== undefined;
  const franjas = conPavimento ? franjasDeCalzada(vias, proyeccion) : [];
  const poner = empezarSuelo(relieve.partes, estilo, dibujos, relieve, relieve.puentes, franjas);
  const listaDeDibujos = Object.values(dibujos);
  const crearCalzada = (): CalzadaPuesta | undefined =>
    conPavimento ? { malla: new Malla(), tendido: [], vias: [] } : undefined;
  const geometriaDe = (malla: Malla, tendido: readonly number[], vias?: readonly number[]) => {
    const geometria = aGeometria(malla);
    if (vias) geometria.setAttribute('via', new Float32BufferAttribute(vias, 4));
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
  const calles = crearCalzada();
  poner(malla, tendido, alaVista, calles);
  revestir(malla, tendido, [...alEntrar]);
  const cerca = geometriaDe(malla, tendido);
  const callesCerca = calles && geometriaDe(calles.malla, calles.tendido, calles.vias);
  await ceder(ARMADO);
  const [material, deCalzada] = [crearMaterial(), crearMaterial()];
  const materiales = conPavimento ? [material, deCalzada] : [material];
  await pintarPisos(materiales, listaDeDibujos, (parte) => ceder(ARMADO + (1 - ARMADO) * parte));
  gastarPavimento(deCalzada);
  const lejos = new Mesh(new BufferGeometry(), material);
  const callesLejos = new Mesh(new BufferGeometry(), deCalzada);
  lejos.visible = callesLejos.visible = false;
  const grupo = new Group();
  grupo.add(new Mesh(cerca, material), lejos);
  const calzada = new Group();
  if (callesCerca) calzada.add(new Mesh(callesCerca, deCalzada), callesLejos);
  calzada.traverse((malla) => {
    malla.receiveShadow = true;
  });

  return {
    grupo,
    calzada,
    async completar(ceder) {
      const [malla, tendido]: [Malla, number[]] = [new Malla(), []];
      const calles = crearCalzada();
      const bordes = relieve.partes.flatMap(({ superficie, anillos }) =>
        superficie === 'calzada' ? anillos.flatMap((anillo) => anillo.map(({ x }) => x)) : [],
      );
      const [desde, hasta] = bordes.reduce(
        ([menor, mayor], x) => [Math.min(menor, x), Math.max(mayor, x)],
        [0, 0],
      );
      for (let x = hasta - FRANJA; x > desde; x -= FRANJA) {
        poner(malla, tendido, ({ x1 }) => x1 > x, calles);
        await ceder();
      }
      poner(malla, tendido, undefined, calles);
      revestir(
        malla,
        tendido,
        revestimientos.filter((uno) => !alEntrar.has(uno)),
      );
      await ceder();
      if (calles && calles.malla.posiciones.length > 0) {
        callesLejos.geometry = geometriaDe(calles.malla, calles.tendido, calles.vias);
        callesLejos.visible = true;
        await ceder();
      }
      if (malla.posiciones.length === 0) return;
      lejos.geometry = geometriaDe(malla, tendido);
      lejos.visible = true;
      await ceder();
    },
  };
}
