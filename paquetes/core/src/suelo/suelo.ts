import type { Ciudad, Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { type Lado, ladosDe, ponerMuro, ponerMuros, ponerPlano } from '../malla/planos.ts';
import { triangular, unir } from '../malla/poligonos.ts';
import { type Tramo, tramosDe } from './eje.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** En milímetros, la precisión con que se reparte el suelo. */
const clave = (lado: Lado): string =>
  lado.map(({ x, z }) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`).join(' ');

/** Metros por debajo de lo más hondo. */
const BAJO_EL_SUELO = 0.25;

/** Para los vértices sin dibujo. */
const LISO = -1;

/**
 * Devuelve tres números por vértice, para pintar el dibujo: metros a lo largo, metros a lo ancho y
 * cuál de `Ciudad.dibujos` es, o -1 si va liso.
 */
export function ponerSuelo(
  malla: Malla,
  partes: readonly ParteDeSuelo[],
  { colores }: Estilo,
  dibujos: NonNullable<Ciudad['dibujos']> = {},
): number[] {
  const claves = Object.keys(dibujos);
  const tendido: number[] = [];
  /** Anota el dibujo de los vértices que se acaban de poner. */
  const anotar = (cual = LISO, medir?: (x: number, y: number, z: number) => readonly number[]) => {
    for (let i = tendido.length; i < malla.posiciones.length; i += 3) {
      const [x = 0, y = 0, z = 0] = malla.posiciones.slice(i, i + 3);
      const [largo = 0, ancho = 0] = medir?.(x, y, z) ?? [];
      tendido.push(largo, ancho, cual);
    }
  };
  const { superficies = {}, bordillo = colores.piedra, caraDeBordillo = bordillo } = colores;
  const color: Readonly<Record<ParteDeSuelo['superficie'], number>> = {
    calzada: colores.via,
    anden: colores.suelo,
    piedra: colores.piedra,
    pasto: colores.suelo,
    tierra: colores.suelo,
    ...superficies,
    bordillo,
    base: colores.suelo,
  };
  const alturas = new Map(
    partes.flatMap(({ anillos, nivel }) =>
      anillos.flatMap(ladosDe).map((lado) => [clave(lado), nivel] as const),
    ),
  );
  for (const { superficie, anillos, nivel, color: propio, dibujo } of partes) {
    const cual = dibujo ? claves.indexOf(dibujo.cual) : LISO;
    // La moldura va en los costados; los demás dibujos, encima.
    const deCostado = dibujos[dibujo?.cual ?? '']?.tipo === 'moldura';
    if (cual === LISO || deCostado) {
      ponerPlano(malla, anillos, nivel, propio ?? color[superficie]);
      anotar();
    } else {
      const triangulos = triangular(anillos, []);
      for (const tramo of tramosDe(dibujo?.eje ?? [])) {
        for (const pedazo of triangulos.map(tramo.recortar)) {
          ponerPedazo(malla, pedazo, nivel, propio ?? color[superficie]);
        }
        anotar(cual, (x, _, z) => tramo.medir({ x, z }));
      }
    }
    if (nivel <= 0) continue;
    for (const lado of anillos.flatMap(ladosDe)) {
      const [a, b] = lado;
      // Un vecino igual o más alto tapa este costado.
      if ((alturas.get(clave([b, a])) ?? 0) >= nivel) continue;
      ponerMuro(malla, lado, [0, nivel], propio ?? bordillo);
      if (deCostado) anotar(cual, (x, y, z) => [Math.hypot(x - a.x, z - a.z), nivel - y]);
      else anotar();
    }
  }

  // Los bordes de lo hundido. Se recorren desde abajo, para no levantar un muro en el borde del mundo.
  const niveles = [...new Set([...partes.map(({ nivel }) => Math.min(nivel, 0)), 0])].sort(
    (a, b) => a - b,
  );
  for (const [i, arriba] of niveles.entries()) {
    const abajo = niveles[i - 1];
    if (abajo === undefined) continue;
    const hondo = unir(partes.filter(({ nivel }) => nivel <= abajo).flatMap((p) => p.anillos));
    for (const anillo of hondo)
      ponerMuros(malla, anillo.toReversed(), [abajo, arriba], caraDeBordillo);
  }

  // Donde se tocan dos partes puede quedar una rendija de menos de un píxel; esto evita que se vea el cielo.
  const base = partes.find(({ superficie }) => superficie === 'base');
  const [contorno] = base?.anillos ?? [];
  if (contorno) {
    ponerPlano(malla, [contorno], Math.min(...niveles) - BAJO_EL_SUELO, color.base);
  }
  anotar();
  return tendido;
}

/** Un triángulo recortado es convexo: se cubre con triángulos desde su primera punta. */
function ponerPedazo(
  malla: Malla,
  puntas: ReturnType<Tramo['recortar']>,
  y: number,
  color: number,
) {
  const [a, ...resto] = puntas;
  for (const [i, c] of resto.entries()) {
    const b = resto[i - 1];
    if (a && b) malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], [0, 1, 0], color);
  }
}
