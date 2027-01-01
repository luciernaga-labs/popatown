import type { Detalle } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { ladosDe, ponerMuro, ponerMuros } from '../malla/planos.ts';
import { type Anillo, alinear, orientar, triangular } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Parte, tramoDe } from './partes.ts';
import { type Rango, type Tramo, ubicar } from './tramo.ts';
import { type De, ladosDelArco, trazarVano } from './trazo.ts';

/** Metros de muro que se ven en un vano abierto. */
export const GROSOR_MURO = 0.5;

/** Un vano que corta el muro. El borde va a lo largo del tramo en `x` y hacia arriba en `z`. */
export interface Hueco {
  readonly vano: De<'vano'>;
  readonly centro: number;
  readonly borde: Anillo;
}

/** Un muro con sus vanos hondos o abiertos. */
export interface Fachada {
  readonly tramo: Tramo;
  readonly huecos: readonly Hueco[];
}

export const esHondo = (detalle: Detalle): detalle is De<'vano'> =>
  detalle.tipo === 'vano' && (detalle.abierto === true || detalle.fondo !== undefined);

export function huecoEn(centro: number, vano: De<'vano'>): Hueco {
  const { ancho, base, alto, forma = 'recto' } = vano;
  const lados = ladosDelArco(forma, ancho);
  const trazo = trazarVano(forma, ancho, alto, lados);
  // Al milímetro, como corta Clipper: así el muro y los costados del hueco comparten el filo.
  const [borde = []] = orientar([
    trazo.map(
      ([lado, sube]): Punto => ({ x: milimetros(centro - lado), z: milimetros(base + sube) }),
    ),
  ]);
  return { vano, centro, borde };
}

const milimetros = (metros: number) => Math.round(metros * 1000) / 1000;

export const huecosDe = ({ largo }: Tramo, detalles: readonly Detalle[]): Hueco[] =>
  detalles.filter(esHondo).flatMap((vano) => vano.en.map((en) => huecoEn(largo / 2 - en, vano)));

/** Los muros de la parte que tienen algún hueco. */
export const muradasDe = (parte: Parte): Fachada[] =>
  (parte.acabado?.frentes ?? []).flatMap((frente) => {
    const tramo = tramoDe(parte, frente);
    const huecos = tramo ? huecosDe(tramo, frente.detalles ?? []) : [];
    return tramo && huecos.length > 0 ? [{ tramo, huecos }] : [];
  });

/** La que empieza en ese punto. */
export const muradaEn = (muradas: readonly Fachada[], { x, z }: Punto): Fachada | undefined =>
  muradas.find(({ tramo: { origen } }) => Math.hypot(origen.x - x, origen.z - z) < 0.001);

/** Una pared plana menos sus huecos. */
export function ponerPared(
  malla: Malla,
  tramo: Tramo,
  borde: Anillo,
  huecos: readonly Hueco[],
  color: number,
): void {
  const { n } = tramo;
  const p = ({ x, z }: Punto) => ubicar(tramo, x, z, 0);
  for (const [a, b, c] of triangular(
    [borde],
    huecos.map((hueco) => hueco.borde),
  )) {
    if (a && b && c) malla.triangulo(p(a), p(b), p(c), [n.x, 0, n.z], color);
  }
}

/** Los muros de la calle. Los que no tienen huecos quedan lisos. */
export function ponerMurosDeCalle(
  malla: Malla,
  anillo: Anillo,
  muradas: readonly Fachada[],
  alturas: Rango,
  color: number,
): void {
  if (muradas.length === 0) {
    ponerMuros(malla, anillo, alturas, color);
    return;
  }
  for (const lado of ladosDe(alinear(anillo))) {
    const murada = muradaEn(muradas, lado[0]);
    if (murada)
      ponerPared(
        malla,
        murada.tramo,
        rectangulo(murada.tramo.largo, alturas),
        murada.huecos,
        color,
      );
    else ponerMuro(malla, lado, alturas, color);
  }
}

const rectangulo = (largo: number, [y0, y1]: Rango): Anillo => [
  { x: 0, z: y0 },
  { x: largo, z: y0 },
  { x: largo, z: y1 },
  { x: 0, z: y1 },
];

/**
 * El cuarto que se ve por los vanos abiertos: los muros por dentro, con los mismos huecos, el piso en
 * el vano más bajo y el techo en el tope del muro. Es oscuro, como se ve de afuera un cuarto sin luz.
 */
export function ponerCuarto(
  malla: Malla,
  /** Solo se pregunta si hay un cuarto que mostrar: casi ninguna casa lo tiene. */
  contornoDeAdentro: () => readonly Anillo[],
  muradas: readonly Fachada[],
  tope: number,
  color: number,
): void {
  const abiertas = muradas
    .map(({ tramo, huecos }) => ({ tramo, huecos: huecos.filter(({ vano }) => vano.abierto) }))
    .filter(({ huecos }) => huecos.length > 0);
  if (abiertas.length === 0) return;
  const adentro = contornoDeAdentro();
  const piso = Math.min(...abiertas.flatMap(({ huecos }) => huecos.map(({ vano }) => vano.base)));

  for (const anillo of adentro) {
    for (const lado of ladosDe(alinear(anillo))) {
      const [a, b] = lado;
      const abierta = abiertas.find(
        ({ tramo }) => esLaCaraDeAdentro(tramo, a) && esLaCaraDeAdentro(tramo, b),
      );
      if (!abierta) {
        ponerMuro(malla, [b, a], [piso, tope], color);
        continue;
      }
      const { tramo, huecos } = abierta;
      const { u, n } = tramo;
      const corrido = (a.x - tramo.origen.x) * u.x + (a.z - tramo.origen.z) * u.z;
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      const mover = (hueco: Hueco): Hueco => ({
        ...hueco,
        borde: hueco.borde.map(({ x, z }) => ({ x: x - corrido, z })),
      });
      // Mirada desde el cuarto, la normal va al revés.
      const cara: Tramo = { origen: a, u, n: { x: -n.x, z: -n.z }, largo };
      ponerPared(malla, cara, rectangulo(largo, [piso, tope]), huecos.map(mover), color);
    }
  }
  for (const [a, b, c] of triangular(adentro, [])) {
    if (!a || !b || !c) continue;
    const en = ({ x, z }: Punto, y: number) => [x, y, z] as const;
    malla.triangulo(en(a, piso), en(b, piso), en(c, piso), [0, 1, 0], color);
    malla.triangulo(en(a, tope), en(b, tope), en(c, tope), [0, -1, 0], color);
  }
}

const esLaCaraDeAdentro = ({ origen, n }: Tramo, { x, z }: Punto) =>
  Math.abs((x - origen.x) * n.x + (z - origen.z) * n.z + GROSOR_MURO) < 0.03;
