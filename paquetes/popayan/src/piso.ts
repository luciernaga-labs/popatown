import type { PisoRecortado } from '@popatown/core';
import datos from '../datos/piso.json' with { type: 'json' };

/** El piso ya repartido. Lo escribe `pnpm piso`. Va aparte de la ciudad: así las pruebas y `pnpm dev` no usan uno viejo. */
// TypeScript lee las parejas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
export const piso = datos as unknown as PisoRecortado;
