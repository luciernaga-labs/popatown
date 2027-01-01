import type { Modelo, Objeto } from '@popatown/core';
import datos from '../../datos/mobiliario.json' with { type: 'json' };
import { mobiliario } from './mobiliario.ts';
import { monumento } from './monumento.ts';

export const modelos: Readonly<Record<string, Modelo>> = { monumento, ...mobiliario };

/**
 * El monumento, 14 bancas de plaza, 28 de hierro, 24 faroles, 16 farolas de calle, dos canecas, un
 * bicicletero y 72 filas de luces de piso. En el archivo, `sitio` dice si el
 * lugar sale de un plano de 2022 o es estimado.
 */
// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
export const objetos = datos as unknown as readonly Objeto[];
