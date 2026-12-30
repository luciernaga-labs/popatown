import { crearProyeccion, elMasLargo, frentesDe, partir, type Rumbo } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

/** Metros. Más que eso ya se nota en los detalles, que se miden desde el centro del frente. */
const HOLGURA = 0.02;

type Medida = readonly [edificio: string, parte: number, mira: Rumbo, ...extremos: number[]];

/**
 * Los dos extremos de cada frente con receta, en metros al oriente y al sur del origen. Si un cambio
 * mueve uno a propósito, hay que volver a centrar sus detalles y corregirlo aquí.
 */
const FRENTES: readonly Medida[] = [
  ['conjunto-9820277', 0, 'norte', 43.75, 70.4, 67.38, 77.95],
  ['conjunto-9820279', 0, 'occidente', 25.37, 95.07, 32.88, 74.27],
  ['conjunto-9820279', 1, 'norte', 35.26, 67.68, 43.75, 70.4],
  ['conjunto-9820279', 1, 'occidente', 32.88, 74.27, 35.26, 67.68],
  ['conjunto-7969079', 1, 'occidente', 57.43, 3.74, 68.86, -30.56],
  ['conjunto-7969079', 1, 'norte', 68.86, -30.56, 101.16, -19.34],
  ['conjunto-7969079', 0, 'norte', 101.16, -19.34, 158.79, 0.68],
  ['conjunto-7969079', 0, 'oriente', 158.79, 0.68, 143.85, 45.54],
  ['conjunto-9820280', 0, 'norte', 4.97, 61.15, 24.9, 67.97],
  ['conjunto-9820281', 0, 'norte', -4.23, 58, 4.97, 61.15],
  ['conjunto-9820285', 0, 'norte', -55.73, 42.29, -32.22, 50.24],
  ['conjunto-9820285', 0, 'oriente', -32.22, 50.24, -41.88, 78.45],
  ['conjunto-9900464', 0, 'sur', 163.62, -8.24, 135.4, -18.04],
  ['conjunto-9900464', 0, 'oriente', 172.91, -35.38, 163.62, -8.24],
  ['conjunto-9900465', 0, 'sur', 135.4, -18.04, 117.91, -24.12],
  ['conjunto-9900466', 0, 'sur', 117.91, -24.12, 100.19, -30.27],
  ['conjunto-9900467', 0, 'sur', 100.19, -30.27, 75.55, -38.84],
  ['conjunto-9900467', 0, 'occidente', 75.55, -38.84, 82.44, -59.3],
  ['conjunto-10302745', 0, 'sur', 212.32, 7.55, 182.61, -2.32],
  ['conjunto-10302745', 1, 'sur', 182.61, -2.32, 170.28, -6.41],
  ['conjunto-10302745', 1, 'occidente', 170.28, -6.41, 179.88, -35.33],
  ['conjunto-10302745', 2, 'sur', 224.68, 11.66, 212.32, 7.55],
  ['conjunto-10302744', 0, 'sur', 259.48, 23.22, 224.68, 11.66],
  ['conjunto-10302744', 0, 'oriente', 274.73, -22.7, 259.48, 23.22],
  ['edificio-558019035', 0, 'norte', 184.18, 8.25, 227.76, 22.44],
  ['edificio-558019035', 1, 'norte', 178.47, 6.39, 184.18, 8.25],
  ['edificio-558019035', 1, 'occidente', 176.52, 12.07, 178.47, 6.39],
  ['edificio-558019035', 2, 'norte', 178.18, 8.28, 179.98, 7.36],
  ['edificio-558019035', 2, 'occidente', 177.55, 10.2, 178.18, 8.28],
  ['edificio-558019035', 3, 'occidente', 172.38, 24.36, 176.52, 12.07],
  ['conjunto-10302741', 0, 'sur', 325.76, 41.82, 269.19, 23.38],
  ['conjunto-10302741', 0, 'occidente', 269.19, 23.38, 292.72, -48.76],
  ['conjunto-10302741', 1, 'sur', 357.2, 52.08, 325.75, 41.83],
  ['conjunto-10302741', 2, 'occidente', 325.76, 41.82, 329.48, 30.41],
  ['conjunto-10302741', 3, 'occidente', 326.94, 38.21, 328.3, 34.03],
  ['conjunto-10302741', 3, 'oriente', 329.06, 34.28, 327.7, 38.46],
  ['conjunto-10302741', 4, 'occidente', 327.23, 37.31, 328.01, 34.93],
  ['conjunto-10302741', 4, 'oriente', 328.77, 35.18, 327.99, 37.56],
  ['conjunto-10303018', 0, 'norte', 261.93, 30.79, 308.44, 45.95],
  ['conjunto-10303018', 0, 'occidente', 246.38, 75.83, 260.72, 33.36],
  ['conjunto-10303017', 0, 'norte', 316.96, 48.74, 328.36, 52.45],
  ['conjunto-10303017', 1, 'norte', 328.37, 52.45, 339.26, 56],
  ['estimada-calle-4-norte-k3-1', 0, 'sur', 414.7, 69.29, 397.57, 63.75],
  ['estimada-calle-4-norte-k3-2', 0, 'sur', 434.68, 75.76, 414.7, 69.29],
  ['estimada-calle-4-norte-k3-3', 0, 'sur', 451.8, 81.3, 434.68, 75.76],
  ['estimada-calle-4-norte-k2-1', 0, 'sur', 485.11, 92.08, 461.32, 84.38],
  ['estimada-calle-4-norte-k2-2', 0, 'sur', 493.86, 94.91, 485.11, 92.08],
  ['estimada-calle-4-norte-k2-3', 0, 'sur', 504.14, 98.24, 493.86, 94.91],
  ['estimada-calle-4-norte-k2-4', 0, 'sur', 516.51, 102.24, 504.14, 98.24],
  ['estimada-calle-4-norte-k2-5', 0, 'sur', 524.59, 104.86, 516.51, 102.24],
  ['estimada-calle-4-norte-k2-6', 0, 'sur', 538.86, 109.48, 524.59, 104.86],
  ['estimada-calle-4-norte-k2-7', 0, 'sur', 552.56, 113.91, 538.86, 109.48],
  ['estimada-calle-4-norte-k1-1', 0, 'sur', 578.27, 122.23, 562.1, 117],
  ['estimada-calle-4-norte-k1-2', 0, 'sur', 591.59, 126.54, 578.27, 122.23],
  ['estimada-calle-4-norte-k1-3', 0, 'sur', 620.14, 135.77, 591.59, 126.54],
  ['estimada-calle-4-norte-k1-4', 0, 'sur', 639.17, 141.93, 620.14, 135.77],
  ['estimada-calle-4-norte-k1a-1', 0, 'sur', 647.61, 145.3, 639.7, 142.18],
  ['estimada-calle-4-norte-k1a-2', 0, 'sur', 666.68, 152.82, 647.61, 145.3],
  ['estimada-calle-4-sur-k3-1', 0, 'norte', 362.14, 62.8, 373.56, 66.5],
  ['estimada-calle-4-sur-k3-2', 0, 'norte', 373.56, 66.5, 385.93, 70.5],
  ['estimada-calle-4-sur-k3-3', 0, 'norte', 385.93, 70.5, 395.44, 73.58],
  ['estimada-calle-4-sur-k3-4', 0, 'norte', 395.44, 73.58, 409.71, 78.19],
  ['estimada-calle-4-sur-k3-5', 0, 'norte', 409.71, 78.19, 423.03, 82.5],
  ['estimada-calle-4-sur-k3-6', 0, 'norte', 423.03, 82.5, 432.55, 85.58],
  ['estimada-calle-4-sur-k3-7', 0, 'norte', 432.55, 85.58, 440.16, 88.04],
  ['estimada-calle-4-sur-k3-8', 0, 'norte', 440.16, 88.04, 448.72, 90.81],
  ['estimada-calle-4-sur-k2-1', 0, 'norte', 458.25, 93.89, 476.32, 99.74],
  ['estimada-calle-4-sur-k2-2', 0, 'norte', 476.32, 99.74, 483.93, 102.21],
  ['estimada-calle-4-sur-k2-3', 0, 'norte', 483.93, 102.21, 499.16, 107.14],
  ['estimada-calle-4-sur-k2-4', 0, 'norte', 499.16, 107.14, 510.57, 110.83],
  ['estimada-calle-4-sur-k2-5', 0, 'norte', 510.57, 110.83, 519.14, 113.6],
  ['estimada-calle-4-sur-k2-6', 0, 'norte', 519.14, 113.6, 533.41, 118.22],
  ['estimada-calle-4-sur-k2-7', 0, 'norte', 533.41, 118.22, 549.48, 123.42],
  ['estimada-calle-4-sur-k1-1', 0, 'norte', 559.02, 126.51, 583.76, 134.51],
  ['estimada-calle-4-sur-k1-2', 0, 'norte', 583.76, 134.51, 618.3, 145.69],
  ['conjunto-19746647', 0, 'sur', 396.76, 63.6, 363.86, 52.95],
  ['conjunto-9900472', 0, 'occidente', -23.46, -68.16, -11.74, -105.09],
  ['conjunto-9900472', 0, 'sur', 19.52, -54.47, -23.46, -68.16],
  ['conjunto-9900473', 0, 'sur', 65.3, -40.02, 35.4, -49.4],
  ['conjunto-9900487', 0, 'oriente', -59.06, -7.44, -71.84, 26.37],
  ['conjunto-9900487', 0, 'sur', -71.84, 26.37, -98.75, 16.2],
  ['conjunto-9900488', 0, 'oriente', -53.87, -21.15, -59.06, -7.44],
  ['conjunto-9900489', 0, 'oriente', -46.98, -39.38, -53.87, -21.15],
  ['conjunto-9900490', 0, 'norte', -65.7, -73.48, -38.05, -63.03],
  ['conjunto-9900490', 0, 'oriente', -38.05, -63.03, -46.98, -39.38],
  ['edificio-197016003', 0, 'norte', -33.68, 54.5, -8.29, 62.82],
  ['edificio-197016003', 3, 'norte', -27.74, 56.97, -14.54, 61.29],
  ['edificio-197016016', 0, 'norte', -63.29, 38.76, -55.45, 41.48],
  ['edificio-197016016', 0, 'occidente', -66.03, 46.75, -63.29, 38.76],
  ['edificio-197016016', 0, 'oriente', -55.45, 41.48, -58.18, 49.47],
  ['edificio-197016016', 0, 'sur', -58.18, 49.47, -66.03, 46.75],
  ['edificio-558076636', 0, 'occidente', 44.91, 50.84, 52.62, 27.69],
  ['edificio-558076636', 1, 'occidente', 39.2, 58.4, 49.77, 26.74],
  ['edificio-558076636', 1, 'sur', 59.47, 64.88, 39.2, 58.4],
  ['edificio-558076637', 0, 'occidente', 52.08, 27.51, 59.75, 4.68],
  ['edificio-558076637', 1, 'occidente', 49.77, 26.74, 57.43, 3.74],
  ['edificio-558077068', 0, 'sur', 129.91, 87.4, 59.47, 64.88],
  ['edificio-558082364', 0, 'norte', 74.99, 80.38, 123, 95.72],
  ['edificio-558082364', 0, 'oriente', 123, 95.72, 119.34, 105.85],
  ['edificio-558082364', 1, 'norte', 74.75, 81.13, 122.73, 96.46],
  ['edificio-558082364', 1, 'oriente', 122.73, 96.46, 119.34, 105.85],
  ['edificio-558082364', 2, 'oriente', 122.52, 100.17, 121.53, 102.79],
  ['edificio-558082364', 3, 'norte', 67.13, 78.69, 74.75, 81.13],
  ['edificio-558082364', 3, 'occidente', 64.64, 86.5, 67.13, 78.69],
  ['edificio-558082364', 3, 'oriente', 74.75, 81.13, 72.25, 88.97],
  ['edificio-558082364', 3, 'sur', 72.25, 88.97, 64.64, 86.5],
  ['edificio-712154931', 0, 'oriente', -29.77, -78.67, -32.5, -71.15],
  ['edificio-712154931', 0, 'sur', -32.5, -71.15, -49.4, -77.29],
  ['edificio-712154931', 1, 'oriente', -21.57, -101.3, -29.77, -78.67],
  ['edificio-712155047', 0, 'norte', -84.21, 28.76, -73.45, 32.89],
  ['edificio-712155047', 0, 'oriente', -72.59, 34.82, -77.75, 48.01],
  ['edificio-767338827', 0, 'sur', 35.4, -49.4, 19.52, -54.47],
  ['conjunto-10303008', 0, 'norte', 180.89, 113.96, 201.77, 120.51],
  ['conjunto-10303009', 0, 'norte', 155.86, 106.09, 180.89, 113.96],
  ['conjunto-10303012', 0, 'norte', 300.49, 150.86, 321.64, 157.32],
  ['conjunto-10303013', 0, 'norte', 275.64, 143.28, 300.49, 150.86],
  ['conjunto-10303016', 0, 'sur', 293.66, 138.28, 277.31, 133.28],
  ['conjunto-10303016', 1, 'sur', 277.31, 133.28, 266.69, 130.04],
  ['conjunto-7969080', 0, 'sur', 225.13, 117.32, 184.87, 104.67],
  ['conjunto-7969080', 1, 'norte', 227.76, 22.43, 257.19, 32.23],
  ['conjunto-7969080', 1, 'oriente', 257.19, 32.23, 247.51, 60.73],
  ['conjunto-7969080', 2, 'occidente', 135.45, 89.14, 139.55, 77.11],
  ['conjunto-7969080', 2, 'sur', 174.28, 101.33, 135.45, 89.14],
  ['conjunto-7969080', 3, 'sur', 184.87, 104.67, 174.28, 101.33],
  ['edificio-746033687', 0, 'norte', 201.76, 120.51, 215.51, 124.83],
  ['edificio-746033693', 0, 'norte', 129.46, 97.78, 155.86, 106.09],
  ['edificio-746033693', 0, 'occidente', 118.34, 129.82, 129.46, 97.78],
  ['edificio-746033718', 0, 'norte', 256.22, 137.35, 275.64, 143.28],
  ['edificio-746033719', 0, 'occidente', 234.17, 120.12, 240.58, 100.09],
  ['edificio-746033719', 0, 'sur', 266.69, 130.04, 234.17, 120.12],
  ['edificio-746033735', 0, 'occidente', 293.71, 138.29, 298.35, 124.6],
  ['edificio-746033735', 0, 'sur', 305.08, 141.77, 293.71, 138.29],
  ['edificio-746033736', 0, 'oriente', 330.86, 126.08, 323.6, 147.44],
  ['edificio-746033736', 0, 'sur', 323.6, 147.44, 305.1, 141.79],
  ['edificio-94796882', 0, 'norte', 228.1, 128.77, 256.22, 137.35],
  ['edificio-94796882', 0, 'occidente', 216.1, 162.54, 228.1, 128.77],
  ['edificio-94796882', 0, 'oriente', 256.22, 137.35, 251.15, 151.54],
  ['edificio-94796859', 0, 'norte', 391.48, 174.06, 425.74, 182.62],
  ['edificio-94796859', 1, 'occidente', 388.45, 182.94, 390.55, 173.83],
  ['edificio-94796859', 2, 'occidente', 388.98, 180.67, 390.03, 176.1],
  ['edificio-94796859', 2, 'oriente', 390.95, 176.31, 389.9, 180.88],
  ['edificio-94796859', 3, 'occidente', 387.4, 187.51, 388.45, 182.94],
  ['estimada-calle-5-norte-k3-1', 0, 'sur', 351.14, 155.19, 333.1, 150.2],
  ['estimada-calle-5-norte-k3-2', 0, 'sur', 361.07, 157.93, 351.14, 155.19],
  ['estimada-calle-5-norte-k3-3', 0, 'sur', 366.95, 159.57, 361.07, 157.93],
  ['estimada-calle-5-norte-k3-4', 0, 'sur', 378.33, 162.7, 366.95, 159.57],
  ['estimada-calle-5-norte-k3-5', 0, 'sur', 390.87, 166.17, 378.33, 162.7],
  ['estimada-calle-5-norte-k3-6', 0, 'sur', 406.3, 170.44, 390.87, 166.17],
  ['estimada-calle-5-norte-k3-7', 0, 'oriente', 424.19, 159.81, 420.18, 174.27],
  ['estimada-calle-5-norte-k3-7', 0, 'sur', 420.18, 174.27, 406.3, 170.44],
  ['estimada-calle-5-sur-k3-1', 0, 'norte', 330.39, 159.82, 345.43, 163.98],
  ['estimada-calle-5-sur-k3-1', 0, 'occidente', 322.92, 186.83, 330.39, 159.82],
  ['estimada-calle-5-sur-k3-2', 0, 'norte', 345.43, 163.98, 360.09, 168.04],
  ['estimada-calle-5-sur-k3-3', 0, 'norte', 360.09, 168.04, 373.59, 171.77],
  ['estimada-calle-5-sur-k3-4', 0, 'occidente', 370.82, 196.22, 373.68, 185.79],
  ['estimada-calle-5-sur-k3-4', 0, 'norte', 373.68, 185.79, 386.32, 189.3],
];

const { edificios, estilo } = popayan;
const proyeccion = crearProyeccion(popayan.origen);

test('cada frente medido sigue teniendo receta', () => {
  const sobran = FRENTES.filter(([id, numero, mira]) => {
    const edificio = edificios.find((uno) => uno.id === id);
    const parte = edificio && partir(edificio, estilo, proyeccion)[numero];
    return !parte?.acabado?.frentes.some((frente) => frente.mira === mira);
  });
  expect(sobran).toEqual([]);
});

test('ningún frente con receta se mueve', () => {
  const corridos = edificios.flatMap((edificio) =>
    partir(edificio, estilo, proyeccion).flatMap((parte, numero) =>
      (parte.acabado?.frentes ?? []).flatMap(({ mira }) => {
        const nombre = `${edificio.id}, parte ${numero}, al ${mira}`;
        const antes = FRENTES.find(
          ([id, otra, rumbo]) => id === edificio.id && otra === numero && rumbo === mira,
        );
        if (!antes) return [`${nombre}: falta medirlo`];
        const tramo = elMasLargo(frentesDe(parte, mira));
        if (!tramo) return [`${nombre}: ya no existe`];
        const { origen, u, largo } = tramo;
        const [, , , x0 = 0, z0 = 0, x1 = 0, z1 = 0] = antes;
        const metros = Math.max(
          Math.hypot(origen.x - x0, origen.z - z0),
          Math.hypot(origen.x + u.x * largo - x1, origen.z + u.z * largo - z1),
        );
        return metros > HOLGURA ? [`${nombre}: ${metros.toFixed(2)} m`] : [];
      }),
    ),
  );
  expect(corridos).toEqual([]);
});
