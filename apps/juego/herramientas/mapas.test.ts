import { readdirSync, readFileSync } from 'node:fs';
import { type Dato, leerMapa, type MapaLiviano } from '@popatown/core';
import { expect, test } from 'vitest';
import { aligerarMapa } from './mapas.ts';

const DATOS = new URL('../../../paquetes/popayan/datos/', import.meta.url);
const mapas = readdirSync(DATOS).filter((archivo) => archivo !== 'piso.json');

test.each(mapas)('%s se publica corto y se lee idéntico', (archivo) => {
  const texto = readFileSync(new URL(archivo, DATOS), 'utf8');
  const codigo = aligerarMapa(texto);
  const [, escrito = ''] = /leerMapa\((.*)\);\n$/s.exec(codigo) ?? [];
  const liviano: MapaLiviano = JSON.parse(escrito);
  const original: Dato = JSON.parse(texto);
  expect(JSON.stringify(leerMapa(liviano)) === JSON.stringify(original)).toBe(true);
  expect(codigo.length).toBeLessThan(texto.length);
});
