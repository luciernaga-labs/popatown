/** Baja de OpenStreetMap los edificios y las vías del centro. Uso: pnpm --filter @popatown/popayan datos */
import { writeFile } from 'node:fs/promises';
import type { Coordenada, Edificio, Via } from '@popatown/core';

// Sur, oeste, norte, este: unas seis cuadras alrededor del Parque Caldas.
const CAJA = '2.4389,-76.6093,2.4449,-76.6033';
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const DESTINO = new URL('../datos/centro.json', import.meta.url);

/** Ancho en metros de cada tipo de vía, estimado: OpenStreetMap casi nunca lo trae. */
const ANCHOS: Readonly<Record<string, number>> = {
  primary: 9,
  secondary: 8,
  tertiary: 7,
  residential: 6,
  unclassified: 6,
  living_street: 5,
  pedestrian: 5,
  service: 4,
};

interface Elemento {
  readonly id: number;
  readonly tags?: Readonly<Record<string, string>>;
  readonly geometry?: Geometria;
  /** Solo en relaciones: los bordes de un edificio con patios. */
  readonly members?: readonly { role: string; geometry?: Geometria }[];
}

type Geometria = readonly { lat: number; lon: number }[];

const consulta = `[out:json][timeout:60];(way["building"](${CAJA});relation["building"](${CAJA});way["highway"~"^(${Object.keys(ANCHOS).join('|')})$"]["area"!="yes"](${CAJA}););out geom;`;
const elementos = await consultar(consulta);

const edificios: Edificio[] = [];
const vias: Via[] = [];
let omitidos = 0;
for (const elemento of elementos.toSorted((a, b) => a.id - b.id)) {
  const { id, tags = {}, geometry = [] } = elemento;
  const nombre = tags['name'];
  const ancho = ANCHOS[tags['highway'] ?? ''];
  if (tags['building']) {
    const [contorno, ...patios] = leerAnillos(elemento);
    if (!contorno) {
      omitidos++;
      continue;
    }
    const altura = leerMedida(tags['height']);
    const pisos = leerMedida(tags['building:levels']);
    edificios.push({
      id: `${elemento.members ? 'conjunto' : 'edificio'}-${id}`,
      ...(nombre && { nombre }),
      contorno,
      ...(patios.length > 0 && { patios }),
      ...(altura && { altura }),
      ...(pisos && { pisos }),
    });
  } else if (ancho) {
    vias.push({
      id: `via-${id}`,
      ...(nombre && { nombre }),
      trazado: geometry.map(aCoordenada),
      ancho,
    });
  }
}

// Una línea por elemento: así un cambio a una casa se lee fácil en un PR.
const lista = (filas: readonly unknown[]) =>
  `[\n${filas.map((fila) => `    ${JSON.stringify(fila)}`).join(',\n')}\n  ]`;
await writeFile(DESTINO, `{\n  "edificios": ${lista(edificios)},\n  "vias": ${lista(vias)}\n}\n`);

const conAltura = edificios.filter(({ altura, pisos }) => altura || pisos).length;
console.log(
  `${edificios.length} edificios (${conAltura} con altura o pisos) y ${vias.length} vías.`,
);

/** Prueba los servidores en orden hasta que uno responda. */
async function consultar(texto: string): Promise<readonly Elemento[]> {
  const fallos: unknown[] = [];
  for (const servidor of SERVIDORES) {
    try {
      const respuesta = await fetch(servidor, {
        method: 'POST',
        headers: { 'User-Agent': 'descarga-osm/1.0' },
        body: new URLSearchParams({ data: texto }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!respuesta.ok) throw new Error(`${servidor} respondió ${respuesta.status}`);
      const { elements, remark } = (await respuesta.json()) as {
        elements: readonly Elemento[];
        remark?: string;
      };
      // Overpass avisa en `remark` cuando corta la consulta y manda datos incompletos.
      if (remark || elements.length === 0) throw new Error(`${servidor}: ${remark ?? 'sin datos'}`);
      return elements;
    } catch (error) {
      fallos.push(error);
    }
  }
  throw new AggregateError(fallos, 'Ningún servidor de OpenStreetMap respondió.');
}

if (omitidos > 0) console.log(`${omitidos} edificios omitidos: su borde viene en varias partes.`);

function leerMedida(texto: string | undefined): number | undefined {
  const valor = Number.parseFloat(texto ?? '');
  return valor > 0 ? valor : undefined;
}

function aCoordenada({ lat, lon }: Geometria[number]): Coordenada {
  return [lon, lat];
}

/** El contorno primero y luego los patios. Vacío si el borde no viene en una sola pieza cerrada. */
function leerAnillos({ geometry = [], members }: Elemento): Coordenada[][] {
  const partes = members ?? [{ role: 'outer', geometry }];
  const bordes = partes.filter(({ role }) => role === 'outer');
  const huecos = partes.filter(({ role }) => role === 'inner');
  if (bordes.length !== 1 || !bordes[0]?.geometry?.length) return [];
  const anillos = [...bordes, ...huecos].map(({ geometry: puntos = [] }) =>
    puntos.map(aCoordenada),
  );
  const cerrados = anillos.every((anillo) => String(anillo[0]) === String(anillo.at(-1)));
  return cerrados ? anillos.map((anillo) => anillo.slice(0, -1)) : [];
}
