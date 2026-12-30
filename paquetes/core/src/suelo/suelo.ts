import type { Ciudad, Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { type Lado, ladosDe, ponerMuro, ponerPlano } from '../malla/planos.ts';
import { type Anillo, sinHilos, triangular, unir } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { CotaPuesta } from './cota.ts';
import { type Tramo, tramosDe } from './eje.ts';
import type { PuentePuesto } from './puentes.ts';
import type { ParteDeSuelo } from './repartir.ts';
import { crearTerreno, type TerrenoPuesto } from './terreno.ts';

/** En milímetros, la precisión con que se reparte el suelo. */
const clave = (lado: Lado): string =>
  lado.map(({ x, z }) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`).join(' ');

/** Metros por debajo de lo más hondo. */
const BAJO_EL_SUELO = 0.25;

const PLANO = crearTerreno();

/** Verde pardo, como baja un río de montaña. */
const AGUA = 0x67705c;

/** Para los vértices sin dibujo. */
const LISO = -1;

/**
 * Devuelve tres números por vértice, para pintar el dibujo: metros a lo largo, metros a lo ancho y
 * cuál de `Ciudad.dibujos` es, o -1 si va liso.
 *
 * Cada parte se arma plana, cortada por donde se dobla el terreno, y luego sube a su altura.
 */
export function ponerSuelo(
  malla: Malla,
  partes: readonly ParteDeSuelo[],
  { colores }: Estilo,
  dibujos: NonNullable<Ciudad['dibujos']> = {},
  { terrenoEn, fondo, cortar, cortarLado }: TerrenoPuesto = PLANO,
  puentes: readonly PuentePuesto[] = [],
): number[] {
  const { posiciones } = malla;
  const verticeEn = (i: number) =>
    [posiciones[i] ?? 0, posiciones[i + 1] ?? 0, posiciones[i + 2] ?? 0] as const;
  let subidos = posiciones.length;
  /** Las normales siguen derechas: en una calle de 5 % la luz casi no cambia, y así no se notan los cortes. */
  const subir = (alturaEn: CotaPuesta = terrenoEn) => {
    for (; subidos < posiciones.length; subidos += 3) {
      const [x, y, z] = verticeEn(subidos);
      posiciones[subidos + 1] = y + alturaEn({ x, z });
    }
  };
  const claves = Object.keys(dibujos);
  const tendido: number[] = [];
  /** Anota el dibujo de los vértices que se acaban de poner. */
  const anotar = (cual = LISO, medir?: (x: number, y: number, z: number) => readonly number[]) => {
    for (let i = tendido.length; i < malla.posiciones.length; i += 3) {
      const [x, y, z] = verticeEn(i);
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
    agua: AGUA,
    ...superficies,
    bordillo,
    base: colores.suelo,
  };
  const vecinas = new Map(
    partes.flatMap((parte) =>
      parte.anillos.flatMap(ladosDe).map((lado) => [clave(lado), parte] as const),
    ),
  );
  const alturaDe = ({ cota, nivel }: Pick<ParteDeSuelo, 'cota' | 'nivel'>, punto: Punto) =>
    cota?.(punto) ?? terrenoEn(punto) + nivel;
  for (const parte of partes) {
    const { superficie, anillos, nivel, cota, color: propio, dibujo } = parte;
    /** Lo que tiene altura fija ya es un plano. */
    const pedazos = cota ? [anillos] : cortar(anillos);
    const cual = dibujo ? claves.indexOf(dibujo.cual) : LISO;
    // La moldura va en los costados; los demás dibujos, encima.
    const deCostado = dibujos[dibujo?.cual ?? '']?.tipo === 'moldura';
    if (cual === LISO || deCostado) {
      for (const pedazo of pedazos) {
        ponerPlano(malla, pedazo, nivel, propio ?? color[superficie]);
      }
      anotar();
    } else {
      const triangulos = pedazos.flatMap((pedazo) => triangular(pedazo, []));
      for (const tramo of tramosDe(dibujo?.eje ?? [])) {
        for (const pedazo of triangulos.map(tramo.recortar)) {
          ponerPedazo(malla, pedazo, nivel, propio ?? color[superficie]);
        }
        anotar(cual, (x, _, z) => tramo.medir({ x, z }));
      }
    }
    subir(cota);
    if (!cota && nivel <= 0) continue;
    if (cota && superficie === 'agua') {
      for (const lado of anillos.flatMap(ladosDe).flatMap(cortarLado)) {
        ponerOrilla(malla, lado, terrenoEn, cota, color.tierra);
      }
      subidos = posiciones.length;
      anotar();
      continue;
    }
    for (const { lado, recorrido } of anillos.flatMap(conRecorrido)) {
      const [a, b] = lado;
      // Un vecino igual o más alto tapa este costado.
      const vecina = vecinas.get(clave([b, a])) ?? { nivel: 0 };
      if (lado.every((punta) => alturaDe(vecina, punta) >= alturaDe(parte, punta))) continue;
      for (const pedazo of cortarLado(lado)) {
        if (cota) {
          const color = propio ?? bordillo;
          ponerCostado(malla, pedazo, terrenoEn, cota, color);
          continue;
        }
        ponerMuro(malla, pedazo, [0, nivel], propio ?? bordillo);
      }
      if (cota) subidos = posiciones.length;
      const alLado = (x: number, z: number) => recorrido + Math.hypot(x - a.x, z - a.z);
      if (deCostado && !cota) anotar(cual, (x, y, z) => [alLado(x, z), nivel - y]);
      else if (cota && dibujo?.costados) anotar(cual, (x, y, z) => [y, alLado(x, z)]);
      else anotar();
    }
    subir();
  }

  // Los bordes de lo hundido. Se recorren desde abajo, para no levantar un muro en el borde del mundo.
  const niveles = [...new Set([...partes.map(({ nivel }) => Math.min(nivel, 0)), 0])].sort(
    (a, b) => a - b,
  );
  for (const [i, arriba] of niveles.entries()) {
    const abajo = niveles[i - 1];
    if (abajo === undefined) continue;
    const hondo = sinHilos(
      unir(partes.filter(({ nivel }) => nivel <= abajo).flatMap((p) => p.anillos)),
    );
    for (const lado of hondo
      .flatMap((anillo) => ladosDe(anillo.toReversed()))
      .flatMap(cortarLado)) {
      ponerMuro(malla, lado, [abajo, arriba], caraDeBordillo);
    }
  }

  subir();
  anotar();

  for (const { eje, losas, color: propio, dibujo = '' } of puentes) {
    const cual = claves.indexOf(dibujo);
    for (const [i, tramo] of tramosDe(eje).entries()) {
      const losa = losas[i];
      if (!losa) continue;
      ponerPedazo(malla, losa.contorno, 0, propio);
      anotar(cual, (x, _, z) => tramo.medir({ x, z }));
      subir(losa.altura);
    }
  }

  // Donde se tocan dos partes puede quedar una rendija de menos de un píxel; esto evita que se vea el cielo.
  // Va plano, por debajo de todo: doblarlo con el terreno costaría miles de triángulos que nadie ve.
  const base = partes.find(({ superficie }) => superficie === 'base');
  const [contorno] = base?.anillos ?? [];
  if (contorno) {
    const aguas = partes.flatMap(({ superficie, cota }) =>
      superficie === 'agua' && cota ? [cota({ x: 0, z: 0 })] : [],
    );
    const hondo = Math.min(fondo + Math.min(...niveles), ...aguas) - BAJO_EL_SUELO;
    ponerPlano(malla, [contorno], hondo, color.base);
  }
  anotar();
  return tendido;
}

/** El costado de una zona de altura fija, del terreno hacia arriba. */
function ponerCostado(
  malla: Malla,
  [a, b]: Lado,
  terrenoEn: CotaPuesta,
  cota: CotaPuesta,
  color: number,
) {
  const [abajoA, abajoB] = [terrenoEn(a), terrenoEn(b)];
  // Donde el terreno la alcanza, la grada se entierra: no hay costado.
  const [arribaA, arribaB] = [Math.max(cota(a), abajoA), Math.max(cota(b), abajoB)];
  if (arribaA === abajoA && arribaB === abajoB) return;
  malla.cuadro(
    [a.x, abajoA, a.z],
    [a.x, arribaA, a.z],
    [b.x, arribaB, b.z],
    [b.x, abajoB, b.z],
    [b.z - a.z, 0, a.x - b.x],
    color,
  );
}

/** La orilla que baja del terreno al agua, vista desde el agua. */
function ponerOrilla(
  malla: Malla,
  [a, b]: Lado,
  terrenoEn: CotaPuesta,
  cota: CotaPuesta,
  color: number,
) {
  const [arribaA, arribaB] = [terrenoEn(a), terrenoEn(b)];
  malla.cuadro(
    [a.x, cota(a), a.z],
    [a.x, arribaA, a.z],
    [b.x, arribaB, b.z],
    [b.x, cota(b), b.z],
    [a.z - b.z, 0, b.x - a.x],
    color,
  );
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

/** Cada lado con los metros que van desde donde empieza el anillo: así su dibujo no arranca de cero en cada uno. */
function conRecorrido(anillo: Anillo): { lado: Lado; recorrido: number }[] {
  let recorrido = 0;
  return ladosDe(anillo).map((lado) => {
    const [a, b] = lado;
    const antes = recorrido;
    recorrido += Math.hypot(b.x - a.x, b.z - a.z);
    return { lado, recorrido: antes };
  });
}
