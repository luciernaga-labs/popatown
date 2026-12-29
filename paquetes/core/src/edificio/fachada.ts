import type { Estilo, Frente, Rumbo, Vano } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import type { Anillo } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';

const HACIA: Readonly<Record<Rumbo, Punto>> = {
  norte: { x: 0, z: -1 },
  sur: { x: 0, z: 1 },
  oriente: { x: 1, z: 0 },
  occidente: { x: -1, z: 0 },
};
const LARGO_MINIMO = 2;

/** Medidas en metros; la altura es la parte del piso que ocupa el vano. */
const VANOS: Readonly<Record<Vano, { ancho: number; desde: number; hasta: number }>> = {
  puerta: { ancho: 1.7, desde: 0, hasta: 0.72 },
  ventana: { ancho: 1.3, desde: 0.28, hasta: 0.72 },
  balcon: { ancho: 1.3, desde: 0.06, hasta: 0.74 },
  arco: { ancho: 1.7, desde: 0.1, hasta: 0.8 },
};

/** Pedazo recto de muro. `u` va a lo largo y `n` hacia la calle. */
export interface Tramo {
  readonly origen: Punto;
  readonly u: Punto;
  readonly n: Punto;
  readonly largo: number;
}

/** Los tramos del contorno que miran hacia un rumbo, en orden de un extremo al otro. */
export function buscarTramos(contorno: Anillo, mira: Rumbo): Tramo[] {
  const rumbo = HACIA[mira];
  return contorno
    .flatMap((a, i): Tramo[] => {
      const b = contorno[(i + 1) % contorno.length] ?? a;
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      if (largo < LARGO_MINIMO) return [];
      const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
      const n = { x: u.z, z: -u.x };
      return n.x * rumbo.x + n.z * rumbo.z > 0.7 ? [{ origen: a, u, n, largo }] : [];
    })
    .sort((a, b) => avance(a, rumbo) - avance(b, rumbo));
}

const avance = ({ origen }: Tramo, rumbo: Punto) => origen.x * -rumbo.z + origen.z * rumbo.x;

/** Reparte elementos a la misma distancia por todo el frente y dice en qué tramo cae cada uno. */
export function repartir(
  tramos: readonly Tramo[],
  cantidad: number,
  ancho: number,
): { tramo: Tramo; centro: number }[] {
  const total = tramos.reduce((suma, { largo }) => suma + largo, 0);
  return Array.from({ length: cantidad }, (_, i) => ((i + 0.5) / cantidad) * total).flatMap(
    (posicion) => {
      let resto = posicion;
      for (const tramo of tramos) {
        if (resto <= tramo.largo) {
          const margen = Math.min(ancho / 2 + 0.15, tramo.largo / 2);
          return [{ tramo, centro: Math.min(Math.max(resto, margen), tramo.largo - margen) }];
        }
        resto -= tramo.largo;
      }
      return [];
    },
  );
}

export function ponerFrente(
  malla: Malla,
  contorno: Anillo,
  frente: Frente,
  altura: number,
  { colores }: Estilo,
): void {
  const tramos = buscarTramos(contorno, frente.mira);
  const alturaPiso = altura / frente.pisos.length;

  for (const [nivel, { vano, cantidad }] of frente.pisos.entries()) {
    const { ancho, desde, hasta } = VANOS[vano];
    const base = nivel * alturaPiso;
    for (const { tramo, centro } of repartir(tramos, cantidad, ancho)) {
      const lado = [centro - ancho / 2, centro + ancho / 2] as const;
      const y = [base + desde * alturaPiso, base + hasta * alturaPiso] as const;
      ponerCaja(malla, tramo, lado, y, [0, 0.05], colores.carpinteria);
      if (vano === 'arco')
        ponerMedioPunto(malla, tramo, centro, ancho / 2, y[1], colores.carpinteria);
      if (vano === 'balcon') ponerBalcon(malla, tramo, lado, y[0], colores.hierro, colores.muro);
    }
    if (nivel > 0) {
      for (const tramo of tramos) {
        ponerCaja(
          malla,
          tramo,
          [0, tramo.largo],
          [base - 0.12, base + 0.06],
          [0, 0.12],
          colores.piedra,
        );
      }
    }
  }

  if (frente.columnas) {
    const { cantidad, pisos } = frente.columnas;
    const alto = pisos * alturaPiso;
    const radio = 0.32 + alto * 0.02;
    const vuelo = radio * 2 + 0.5;
    for (const { tramo, centro } of repartir(tramos, cantidad, radio * 2)) {
      const [x, , z] = ubicar(tramo, centro, 0, radio + 0.4);
      malla.revolucion(
        [x, 0, z],
        [
          [radio * 1.35, 0],
          [radio * 1.35, 0.4],
          [radio, 0.5],
          [radio * 0.88, alto - 0.7],
          [radio * 1.3, alto - 0.5],
        ],
        10,
        colores.muro,
      );
    }
    for (const tramo of tramos) {
      ponerCaja(malla, tramo, [0, tramo.largo], [alto - 0.55, alto], [0, vuelo], colores.muro);
    }
  }

  if (frente.reloj) ponerReloj(malla, tramos, (frente.pisos.length - 0.45) * alturaPiso, colores);
}

/** Lleva una posición del muro (a lo largo, altura, hacia la calle) al mundo. */
function ubicar({ origen, u, n }: Tramo, largo: number, y: number, fuera: number): Vector {
  return [origen.x + u.x * largo + n.x * fuera, y, origen.z + u.z * largo + n.z * fuera];
}

type Rango = readonly [desde: number, hasta: number];

function ponerCaja(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  [y0, y1]: Rango,
  [d0, d1]: Rango,
  color: number,
): void {
  const p = (s: number, y: number, d: number) => ubicar(tramo, s, y, d);
  const { u, n } = tramo;
  malla.cuadro(p(s0, y0, d1), p(s0, y1, d1), p(s1, y1, d1), p(s1, y0, d1), [n.x, 0, n.z], color);
  malla.cuadro(p(s0, y0, d0), p(s0, y1, d0), p(s0, y1, d1), p(s0, y0, d1), [-u.x, 0, -u.z], color);
  malla.cuadro(p(s1, y0, d0), p(s1, y1, d0), p(s1, y1, d1), p(s1, y0, d1), [u.x, 0, u.z], color);
  malla.cuadro(p(s0, y1, d0), p(s0, y1, d1), p(s1, y1, d1), p(s1, y1, d0), [0, 1, 0], color);
  malla.cuadro(p(s0, y0, d0), p(s0, y0, d1), p(s1, y0, d1), p(s1, y0, d0), [0, -1, 0], color);
}

function ponerBalcon(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  y: number,
  hierro: number,
  muro: number,
): void {
  const [desde, hasta] = [s0 - 0.25, s1 + 0.25];
  const vuelo = 0.5;
  const baranda = y + 1;
  ponerCaja(malla, tramo, [desde, hasta], [y - 0.16, y], [0, vuelo], muro);
  ponerCaja(malla, tramo, [desde, hasta], [baranda - 0.06, baranda], [vuelo - 0.06, vuelo], hierro);
  for (const s of [desde, hasta - 0.05]) {
    ponerCaja(malla, tramo, [s, s + 0.05], [baranda - 0.06, baranda], [0, vuelo], hierro);
  }
  const barras = 9;
  for (let i = 0; i <= barras; i++) {
    const s = desde + ((hasta - desde - 0.04) * i) / barras;
    ponerCaja(malla, tramo, [s, s + 0.04], [y, baranda], [vuelo - 0.05, vuelo - 0.01], hierro);
  }
}

function ponerMedioPunto(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  radio: number,
  y: number,
  color: number,
): void {
  ponerAbanico(malla, tramo, centro, y, radio, 0.05, Math.PI, 8, color);
}

function ponerReloj(
  malla: Malla,
  tramos: readonly Tramo[],
  y: number,
  colores: Estilo['colores'],
): void {
  for (const { tramo, centro } of repartir(tramos, 1, 2)) {
    ponerAbanico(malla, tramo, centro, y, 0.95, 0.1, Math.PI * 2, 24, colores.hierro);
    ponerAbanico(malla, tramo, centro, y, 0.78, 0.13, Math.PI * 2, 24, colores.muro);
    ponerCaja(
      malla,
      tramo,
      [centro - 0.04, centro + 0.04],
      [y, y + 0.6],
      [0.13, 0.16],
      colores.hierro,
    );
    ponerCaja(
      malla,
      tramo,
      [centro, centro + 0.42],
      [y - 0.04, y + 0.04],
      [0.13, 0.16],
      colores.hierro,
    );
  }
}

function ponerAbanico(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  y: number,
  radio: number,
  fuera: number,
  angulo: number,
  lados: number,
  color: number,
): void {
  const { n } = tramo;
  const p = (i: number) => {
    const a = (i / lados) * angulo;
    return ubicar(tramo, centro + Math.cos(a) * radio, y + Math.sin(a) * radio, fuera);
  };
  for (let i = 0; i < lados; i++) {
    malla.triangulo(ubicar(tramo, centro, y, fuera), p(i), p(i + 1), [n.x, 0, n.z], color);
  }
}
