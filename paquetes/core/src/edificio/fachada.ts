import type { Estilo, Frente, Vano } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { ponerAbanico, ponerCaja, type Rango, type Tramo } from './tramo.ts';

/** Medidas en metros; la altura es la parte del piso que ocupa el vano, con la curva del arco incluida. */
const VANOS: Readonly<Record<Vano, { ancho: number; desde: number; hasta: number }>> = {
  puerta: { ancho: 1.7, desde: 0, hasta: 0.72 },
  ventana: { ancho: 1.3, desde: 0.28, hasta: 0.72 },
  balcon: { ancho: 1.3, desde: 0.06, hasta: 0.74 },
  arco: { ancho: 1.7, desde: 0.1, hasta: 0.84 },
};
/** Muro que queda entre un vano y el alero. */
const DINTEL = 0.15;

/** Reparte elementos a la misma distancia por todo el frente y dice en qué tramo cae cada uno. */
export function repartir(tramos: readonly Tramo[], cantidad: number, ancho: number): Lugar[] {
  return colocar(
    tramos,
    Array.from({ length: cantidad }, (_, i) => (i + 0.5) / cantidad),
    ancho,
  );
}

interface Lugar {
  readonly tramo: Tramo;
  readonly centro: number;
}

/** Cada parte va de 0 a 1 a lo largo de todo el frente. */
function colocar(tramos: readonly Tramo[], partes: readonly number[], ancho: number): Lugar[] {
  const total = tramos.reduce((suma, { largo }) => suma + largo, 0);
  return partes.flatMap((parte) => {
    let resto = parte * total;
    for (const tramo of tramos) {
      if (resto <= tramo.largo || tramo === tramos.at(-1)) {
        const margen = Math.min(ancho / 2 + 0.15, tramo.largo / 2);
        return [{ tramo, centro: Math.min(Math.max(resto, margen), tramo.largo - margen) }];
      }
      resto -= tramo.largo;
    }
    return [];
  });
}

/** Dónde quedan las puertas o ventanas del primer piso. */
export function lugaresDe(tramos: readonly Tramo[], { pisos }: Frente, altura: number) {
  const [primero] = pisos;
  if (!primero) return [];
  const { ancho, desde } = VANOS[primero.vano];
  const base = desde * (altura / pisos.length);
  return repartir(tramos, primero.cantidad, ancho).map((lugar) => ({ ...lugar, ancho, base }));
}

/** `libre` es hasta dónde llega el muro sin que lo tape el alero. */
export function ponerPisos(
  malla: Malla,
  tramos: readonly Tramo[],
  frente: Frente,
  { altura, libre }: { readonly altura: number; readonly libre: number },
  { colores }: Estilo,
): void {
  const alturaPiso = altura / frente.pisos.length;

  for (const [nivel, { vano, cantidad }] of frente.pisos.entries()) {
    const { ancho, desde, hasta } = VANOS[vano];
    const base = nivel * alturaPiso;
    for (const { tramo, centro } of repartir(tramos, cantidad, ancho)) {
      const lado = [centro - ancho / 2, centro + ancho / 2] as const;
      const tope = Math.min(base + hasta * alturaPiso, libre - DINTEL);
      const y = [base + desde * alturaPiso, vano === 'arco' ? tope - ancho / 2 : tope] as const;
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
