import { writeFileSync } from 'node:fs';
import { crearProyeccion, recortarPiso } from '@popatown/core';
import { popayan } from '../src/index.ts';

/** Reparte el piso de la ciudad y lo guarda, para no hacerlo en cada visita. Uso: `pnpm piso`. */
const destino = new URL('../datos/piso.json', import.meta.url);
const piso = recortarPiso(popayan, crearProyeccion(popayan.origen));
writeFileSync(destino, `${JSON.stringify(piso)}\n`);
console.log(`Piso guardado: ${piso.partes.length} partes.`);
