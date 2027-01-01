import { type ALaMano, crearAzar } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import {
  A_LO_LARGO,
  aMetrosDelLote,
  type EnElLote,
  FILAS,
  HACIA_LA_CARRERA_5,
  PUESTO,
} from '../suelo/parqueadero-anarkos.ts';

// Los que están guardados en el parqueadero del Anarkos. Cuántos y cuáles es un supuesto.

/** Qué parte de los puestos está ocupada. Con más, se acabaría el cupo de parqueados que se dibujan a la vez. */
const OCUPACION = 0.17;
/** Unos entran de frente y otros en reversa. */
const EN_REVERSA = 0.3;
const CARROS = ['compacto', 'sedan', 'camioneta', 'compacto', 'campero', 'sedan'] as const;
const MOTOS = [
  'motoSola',
  'automaticaSola',
  'motoSola',
  'deportivaSola',
  'automaticaSola',
] as const;
/** Junto a la reja de la calle 6. */
const FILA_DE_MOTOS = { desde: 16, cada: 1.4, alSur: 7.5, cuantas: 9 } as const;

const puesto = (vehiculo: string, en: EnElLote, giro: number): ALaMano[] =>
  enElMapa([aMetrosDelLote(en)]).map((sitio) => ({
    vehiculo,
    en: sitio,
    giro: giro % 360,
    aLaHora: true,
  }));

const carros = FILAS.flatMap(({ desde, pasillo }, fila) =>
  Array.from({ length: A_LO_LARGO.puestos }, (_, i) => i).flatMap((i) => {
    const azar = crearAzar(7, 'anarkos', `${fila} ${i}`);
    if (azar() > OCUPACION) return [];
    const cual = CARROS[Math.floor(azar() * CARROS.length)] ?? 'sedan';
    const haciaLaCarrera5 = pasillo > 0 === azar() < EN_REVERSA;
    return puesto(
      cual,
      [desde + PUESTO.hondo / 2, A_LO_LARGO.desde + (i + 0.5) * PUESTO.ancho + 0.06],
      HACIA_LA_CARRERA_5 + (haciaLaCarrera5 ? 0 : 180),
    );
  }),
);

const motos = Array.from({ length: FILA_DE_MOTOS.cuantas }, (_, i) =>
  puesto(
    MOTOS[i % MOTOS.length] ?? 'motoSola',
    [FILA_DE_MOTOS.desde + i * FILA_DE_MOTOS.cada, FILA_DE_MOTOS.alSur],
    HACIA_LA_CARRERA_5 + 90,
  ),
).flat();

export const parqueadosEnElAnarkos: readonly ALaMano[] = [...carros, ...motos];
