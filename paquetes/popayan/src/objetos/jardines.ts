import { crearAzar, type Medida, type Modelo, type Pieza } from '@popatown/core';

/** Metros de largo de un pedazo de seto. Se pasan un poco para que no quede luz entre dos. */
export const LARGO_SETO = 1.2;

const VERDE_MATA = [0x5f7a3e, 0x78924c] as const;

/** Un seto bajo y recortado, con la tapa irregular. */
const bloques = (cuantos: number): Pieza[] => {
  const azar = crearAzar(1, 'seto', '');
  const largo = LARGO_SETO / cuantos;
  return Array.from({ length: cuantos }, (_, i): Pieza => {
    const alto = 0.36 + azar() * 0.05;
    return {
      forma: 'caja',
      centro: [(i + 0.5) * largo - LARGO_SETO / 2, alto / 2, (azar() - 0.5) * 0.04],
      medidas: [largo, alto, 0.46],
      tapa: [largo, 0.38],
      color: 0x55644a,
    };
  });
};

/** Hojas largas que salen del mismo pie y se doblan hacia afuera. */
const hojas = (cuantas: number): Pieza[] => {
  const azar = crearAzar(1, 'mata', '');
  return Array.from({ length: cuantas }, (_, i): Pieza => {
    const angulo = ((i + azar() * 0.6) / cuantas) * Math.PI * 2;
    const [x, z] = [Math.cos(angulo), Math.sin(angulo)];
    const [largo, alto] = [0.34 + azar() * 0.2, 0.4 + azar() * 0.25];
    const fila = (lejos: number, y: number, ancho: number): Medida[] =>
      [-ancho, ancho].map((lado) => [x * lejos - z * lado, y, z * lejos + x * lado]);
    return {
      forma: 'lamina',
      filas: [fila(0.03, 0, 0.03), fila(largo * 0.5, alto, 0.05), fila(largo, alto * 0.62, 0.006)],
      color: VERDE_MATA[i % 2] ?? VERDE_MATA[0],
    };
  });
};

export const modelosDeJardin = {
  seto: { piezas: bloques(5), lejos: [{ desde: 25, piezas: bloques(1) }] },
  mata: { piezas: hojas(11), lejos: [{ desde: 18, piezas: hojas(5) }] },
} as const satisfies Record<string, Modelo>;
