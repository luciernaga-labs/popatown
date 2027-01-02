import {
  alAlcance,
  circulosDe,
  crearCalles,
  crearChoquesDeCalzada,
  crearFirme,
  crearMundo,
  type Mundo,
  metrosEntre,
  type Parqueado,
  type Punto,
  parquear,
  subirse,
} from '@popatown/core';
import { popayan } from '../index.ts';
import { choques } from './calle.ts';
import { proyeccion, relieve } from './ciudad.ts';
import { conSirio } from './sirio.ts';

// Para las pruebas: la calle con Sirio y con los carros y las motos que se pueden manejar.

const calles = crearCalles(popayan, proyeccion);
const { trafico } = popayan;
if (!calles || !trafico) throw new Error('Popayán se quedó sin carros');
export const { red, vehiculos } = calles;
export const parqueados = parquear(calles, trafico, crearChoquesDeCalzada(relieve, choques));
export const conCarros = {
  ...conSirio,
  calles,
  manejo: { firme: crearFirme(relieve), inicio: parqueados },
};
export const QUIETO = { adelante: 0, lado: 0, rumbo: 0, correr: false };
export const esMoto = ({ vehiculo }: Parqueado) => vehiculos[vehiculo]?.clase === 'moto';

/** Se para a esos metros del vehículo, del lado donde haya campo, y se sube. */
export function montar(vehiculo: Parqueado, metros: number): Mundo | undefined {
  const { x, z, rumbo } = vehiculo;
  const parado = [-1, 1]
    .map((lado) => ({
      x: x + Math.cos(rumbo) * metros * lado,
      z: z + Math.sin(rumbo) * metros * lado,
      rumbo,
    }))
    .find((en) => choques.cabe(en, 0.35));
  if (!parado) return undefined;
  const mundo = { ...crearMundo(popayan, conCarros), jugador: parado };
  const cual = alAlcance(mundo, conCarros).find(({ id }) => id === vehiculo.id);
  const encima = subirse(mundo, conCarros, cual, 0);
  if (!encima.jugador.carro) throw new Error(`No se pudo subir al ${vehiculo.id}`);
  return encima;
}

/** Metros de un punto al borde de un carro. */
export const alCarro = (en: Punto, { vehiculo, ...pose }: Omit<Parqueado, 'id' | 'tono'>) => {
  const { largo = 0, ancho = 0 } = vehiculos[vehiculo] ?? {};
  return Math.min(...circulosDe(pose, largo, ancho).map((uno) => metrosEntre(uno, en))) - ancho / 2;
};
