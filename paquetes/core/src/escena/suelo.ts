import { type BufferGeometry, Float32BufferAttribute, Group, type Material, Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { buscarBajoTecho } from '../edificio/bajo-techo.ts';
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
import { crearPisos, type PisosPintados } from './pisos.ts';
import { compartirPuntas } from './puntas.ts';

/** Parte del trabajo que se va en armar la malla. Lo demás es pintar los dibujos. */
const ARMADO = 0.5;
/** Metros. Lo que falta se pone por franjas de oriente a occidente, con un respiro entre una y otra. */
const FRANJA = 80;

export interface SueloEnEscena {
  /** Tiene sus dos mallas desde el comienzo, vacías: la segunda es para lo que se completa después. */
  readonly grupo: Group;
  /** Otras dos, iguales, con las calles. Va hundida: no le da sombra a nada. Vacío si la ciudad no pide pavimento. */
  readonly calzada: Group;
  /**
   * Arma el piso de ahí y pinta los dibujos que salen en la pantalla, según `seMira`. Entre un paso y otro llama a
   * `ceder`, con la parte que lleva. Lo demás espera a lo que devuelve, para que quien entra no espere por las
   * calles que no ve.
   */
  levantar(
    ceder: (parte: number) => Promise<void>,
    alaVista: Donde,
    seMira?: Donde,
  ): Promise<CompletarSuelo>;
}

/** Pone lo que faltaba. Entre un paso y otro llama a `ceder`. */
export type CompletarSuelo = (ceder: () => Promise<void>) => Promise<void>;

/** Deja listos los materiales y las mallas, sin nada adentro: `levantar` es lo que demora. */
export function crearSuelo(
  relieve: Relieve,
  { edificios, estilo, vias, dibujos = {}, revestimientos = [] }: Ciudad,
  proyeccion: Proyeccion,
  pisos: PisosPintados | undefined = crearPisos(Object.values(dibujos)),
): SueloEnEscena {
  const conPavimento = estilo.pavimento !== undefined;
  const crearCalzada = (): CalzadaPuesta | undefined =>
    conPavimento ? { malla: new Malla(), tendido: [], vias: [] } : undefined;
  const geometriaDe = (malla: Malla, tendido: readonly number[], vias?: readonly number[]) => {
    const geometria = aGeometria(malla);
    if (vias) geometria.setAttribute('via', new Float32BufferAttribute(vias, 4));
    if (pisos) geometria.setAttribute('piso', new Float32BufferAttribute(tendido, 3));
    return compartirPuntas(geometria);
  };
  const [material, deCalzada] = [crearMaterial(), crearMaterial()];
  for (const uno of [material, deCalzada]) pisos?.vestir(uno);
  gastarPavimento(deCalzada);
  // Vacías, pero con los mismos datos que tendrán: de eso depende el programa que arma la tarjeta.
  const crearMalla = (suyo: Material, vias?: readonly number[]) => {
    const malla = new Mesh(geometriaDe(new Malla(), [], vias), suyo);
    malla.visible = false;
    malla.receiveShadow = true;
    return malla;
  };
  const llenar = (malla: Mesh, geometria: BufferGeometry) => {
    malla.geometry = geometria;
    malla.visible = true;
  };
  const [cerca, lejos] = [crearMalla(material), crearMalla(material)];
  cerca.castShadow = lejos.castShadow = true;
  const [callesCerca, callesLejos] = [crearMalla(deCalzada, []), crearMalla(deCalzada, [])];
  const grupo = new Group().add(cerca, lejos);
  const calzada = new Group();
  if (conPavimento) calzada.add(callesCerca, callesLejos);

  return {
    grupo,
    calzada,
    async levantar(ceder, alaVista, seMira = alaVista) {
      const franjas = conPavimento ? franjasDeCalzada(vias, proyeccion) : [];
      const poner = empezarSuelo(
        relieve.partes,
        estilo,
        dibujos,
        relieve,
        relieve.puentes,
        franjas,
        buscarBajoTecho(edificios, estilo, proyeccion),
      );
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
      llenar(cerca, geometriaDe(malla, tendido));
      if (calles) llenar(callesCerca, geometriaDe(calles.malla, calles.tendido, calles.vias));
      await ceder(ARMADO);
      const primeros = new Set<number>();
      anotarDibujos(primeros, malla, tendido, seMira);
      if (calles) anotarDibujos(primeros, calles.malla, calles.tendido, seMira);
      await pisos?.pintar((parte) => ceder(ARMADO + (1 - ARMADO) * parte), primeros);

      return async (ceder) => {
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
        await pisos?.pintar(ceder);
        if (calles && calles.malla.posiciones.length > 0) {
          llenar(callesLejos, geometriaDe(calles.malla, calles.tendido, calles.vias));
          await ceder();
        }
        if (malla.posiciones.length === 0) return;
        llenar(lejos, geometriaDe(malla, tendido));
        await ceder();
      };
    },
  };
}

/** Anota cuáles dibujos usan los triángulos de ahí. Lo liso lleva -1, que no es ninguno. */
function anotarDibujos(
  cuales: Set<number>,
  { posiciones }: Malla,
  tendido: readonly number[],
  donde: Donde,
): void {
  for (let i = 0; i < tendido.length; i += 9) {
    const cual = tendido[i + 2] ?? -1;
    if (cual < 0 || cuales.has(cual)) continue;
    const puntas = [0, 3, 6].map((k) => ({
      x: posiciones[i + k] ?? 0,
      z: posiciones[i + k + 2] ?? 0,
    }));
    if (donde(cajaDe(puntas))) cuales.add(cual);
  }
}
