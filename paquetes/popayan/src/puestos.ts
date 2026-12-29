import {
  type Coordenada,
  crearProyeccion,
  type Objeto,
  type Paso,
  type Puesto,
  ponerEn,
} from '@popatown/core';
import { ALTOS } from './objetos/puestos.ts';
import { ORIGEN } from './origen.ts';

/**
 * Los puestos de un día normal a las 9 de la mañana. Los sitios parten de un plano de 2022 que marca
 * vendedores sin decir qué vende cada uno: el reparto, las horas y las rutinas son estimados.
 */
const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
/** Un sitio medido desde el pie de un objeto: a la derecha de quien mira el frente, y hacia el frente. */
const junto = ({ en, giro }: Objeto, desde: readonly [x: number, z: number]): Coordenada =>
  aCoordenada(ponerEn(aMetros(en), giro, desde));

const carro: Objeto = {
  id: 'raspados-1',
  modelo: 'carro-raspados',
  en: aCoordenada({ x: 22.7, z: 5.4 }),
  giro: 19.8,
};
const silla: Objeto = {
  id: 'lustrabotas-1',
  modelo: 'silla-lustrabotas',
  en: aCoordenada({ x: 15.55, z: 1.15 }),
  giro: 199.8,
};
const maiz: Objeto = {
  id: 'maiz-1',
  modelo: 'puesto-maiz',
  en: aCoordenada({ x: 10.2, z: 19.6 }),
  giro: 19.8,
};

export const objetosDePuestos: readonly Objeto[] = [carro, silla, maiz];

const paso = (movimiento: Paso['movimiento'], segundos: number): Paso => ({ movimiento, segundos });

export const puestos: readonly Puesto[] = [
  {
    id: 'vende-raspados',
    personaje: 'raspadero',
    en: junto(carro, [0, -0.62]),
    giro: 19.8,
    rutina: [paso('esperar', 12), paso('girar', 10), paso('preparar', 5), paso('entregar', 4)],
  },
  {
    id: 'lustra',
    personaje: 'lustrabotas',
    en: junto(silla, [0, 1.12]),
    giro: 19.8,
    asiento: ALTOS.lustrador,
    rutina: [paso('frotar', 9), paso('esperar', 3), paso('frotar', 7), paso('preparar', 4)],
    grupo: 'lustrada',
  },
  {
    id: 'se-hace-lustrar',
    personaje: 'mayor',
    en: junto(silla, [0, 0.1]),
    giro: 199.8,
    asiento: ALTOS.cliente,
    grupo: 'lustrada',
  },
  {
    id: 'vende-maiz',
    personaje: 'vendedora',
    en: junto(maiz, [0, 0]),
    giro: 19.8,
    asiento: ALTOS.maiz,
    rutina: [paso('esperar', 14), paso('preparar', 4), paso('entregar', 4)],
  },
];
