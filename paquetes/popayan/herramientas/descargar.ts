/**
 * Baja de OpenStreetMap los edificios y las vías de una zona. Uso:
 * pnpm --filter @popatown/popayan datos oriente
 */
import { readFile, writeFile } from 'node:fs/promises';
import {
  type Coordenada,
  crearProyeccion,
  type Edificio,
  type Suelo,
  type Transito,
  type Via,
} from '@popatown/core';

/** Sur, oeste, norte, este. Cada zona va en su archivo y no repite lo de las anteriores. */
const ZONAS = {
  /** Unas seis cuadras alrededor del Parque Caldas. */
  centro: '2.4389,-76.6093,2.4449,-76.6033',
  /** Las calles 4 y 5 hasta la Licorera del Cauca. */
  oriente: '2.4390,-76.6033,2.4426,-76.5984',
  /** Al otro lado del río Molino, donde llega el Puente del Humilladero. */
  norte: '2.4449,-76.6062,2.4462,-76.6035',
  /** La calle 6 hasta la carrera 11, y de ahí hasta la Lotería del Cauca, con media cuadra de sobra. */
  occidente: '2.4407,-76.6119,2.4467,-76.6058',
  /** La carrera 2, de la calle 3 a la 1, con media cuadra de sobra. */
  nororiente: '2.4428,-76.6022,2.4440,-76.6008',
  /** La calle 7 entre las carreras 3 y 2, con lo que la une a la calle 6. */
  sur: '2.4380,-76.6043,2.4389,-76.6025',
};
const nombres = Object.keys(ZONAS) as (keyof typeof ZONAS)[];
const zona = nombres.find((nombre) => nombre === process.argv[2]);
if (!zona) throw new Error(`Falta la zona: ${nombres.join(' u ')}.`);
const CAJA = ZONAS[zona];
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const archivoDe = (nombre: string) => new URL(`../datos/${nombre}.json`, import.meta.url);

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
  // OpenStreetMap todavía marca en obra la carrera 7 al norte del parque.
  construction: 7,
};
/** Kilómetros por hora de cada tipo de vía, estimados: OpenStreetMap no los trae. Las demás no llevan carros. */
const VELOCIDADES: Readonly<Record<string, number>> = {
  primary: 30,
  secondary: 30,
  tertiary: 25,
  residential: 20,
  unclassified: 20,
};
const SENTIDOS: Readonly<Record<string, Transito['sentido']>> = {
  yes: 'ida',
  '-1': 'vuelta',
  no: 'ambos',
};
const ANCHO_SENDERO = 2.5;
/** Metros que un sendero puede salirse del parque: los del Parque Caldas llegan hasta la calle. */
const MARGEN_PARQUE = 20;

interface Elemento {
  readonly id: number;
  readonly tags?: Readonly<Record<string, string>>;
  readonly geometry?: Geometria;
  /** Solo en relaciones: los bordes de un edificio con patios. */
  readonly members?: readonly { role: string; geometry?: Geometria }[];
}

type Geometria = readonly { lat: number; lon: number }[];

const consulta = `[out:json][timeout:60];(way["building"](${CAJA});relation["building"](${CAJA});way["man_made"="works"](${CAJA});way["highway"~"^(${Object.keys(ANCHOS).join('|')}|footway)$"]["area"!="yes"](${CAJA});way["leisure"="park"](${CAJA}););out geom;`;
const elementos = await consultar(consulta);

/** Lo que ya bajaron las zonas anteriores. */
const conocidos = new Set<string>();
for (const anterior of nombres.slice(0, nombres.indexOf(zona))) {
  const { edificios, vias, suelos } = JSON.parse(await readFile(archivoDe(anterior), 'utf8')) as {
    [lista in 'edificios' | 'vias' | 'suelos']: readonly { id: string }[];
  };
  for (const { id } of [...edificios, ...vias, ...suelos]) conocidos.add(id);
}

const edificios: Edificio[] = [];
const vias: Via[] = [];
const suelos: Suelo[] = [];
const senderos: Via[] = [];
let omitidos = 0;
for (const elemento of elementos.toSorted((a, b) => a.id - b.id)) {
  const { id, tags = {}, geometry = [] } = elemento;
  const nombre = tags['name'];
  const ancho = ANCHOS[tags['highway'] ?? ''];
  if (tags['building'] || tags['man_made'] === 'works') {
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
  } else if (tags['leisure'] === 'park') {
    const [contorno] = leerAnillos(elemento);
    if (contorno) suelos.push({ id: `suelo-${id}`, superficie: 'pasto', contorno });
  } else if (tags['highway'] === 'footway') {
    // Los de pasto parecen bordes de prado, no senderos.
    if (tags['surface'] === 'grass') continue;
    const trazado = geometry.map(aCoordenada);
    senderos.push({ id: `via-${id}`, trazado, ancho: ANCHO_SENDERO, superficie: 'piedra' });
  } else if (ancho) {
    const transito = leerTransito(tags);
    vias.push({
      id: `via-${id}`,
      ...(nombre && { nombre }),
      trazado: geometry.map(aCoordenada),
      ancho,
      // El mapa solo dice que están pavimentadas; la losa se vio en fotos.
      ...(tags['highway'] === 'pedestrian' && { superficie: 'piedra' as const }),
      ...(transito && { transito }),
    });
  }
}

vias.push(...senderos.filter(({ trazado }) => suelos.some((parque) => estaEn(parque, trazado))));
const nuevos = <Fila extends { readonly id: string }>(filas: readonly Fila[]) =>
  filas.filter(({ id }) => !conocidos.has(id));

// Una línea por elemento: así un cambio a una casa se lee fácil en un PR.
const lista = (filas: readonly unknown[]) =>
  `[\n${filas.map((fila) => `    ${JSON.stringify(fila)}`).join(',\n')}\n  ]`;
await writeFile(
  archivoDe(zona),
  `{\n  "edificios": ${lista(nuevos(edificios))},\n  "vias": ${lista(nuevos(vias))},\n  "suelos": ${lista(nuevos(suelos))}\n}\n`,
);

const conAltura = nuevos(edificios).filter(({ altura, pisos }) => altura || pisos).length;
console.log(
  `${nuevos(edificios).length} edificios (${conAltura} con altura o pisos), ${nuevos(vias).length} vías y ${nuevos(suelos).length} parques.`,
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

/** Las vías que no dicen su sentido son casi todas entradas a predios: quedan sin carros. */
function leerTransito(tags: Readonly<Record<string, string>>): Transito | undefined {
  // Una glorieta va en un solo sentido aunque no lo diga: así lo define OpenStreetMap.
  const sentido = SENTIDOS[tags['oneway'] ?? (tags['junction'] === 'roundabout' ? 'yes' : '')];
  const velocidad = VELOCIDADES[tags['highway'] ?? ''];
  return sentido && velocidad
    ? { sentido, velocidad: Math.round((velocidad / 3.6) * 10) / 10 }
    : undefined;
}

function leerMedida(texto: string | undefined): number | undefined {
  const valor = Number.parseFloat(texto ?? '');
  return valor > 0 ? valor : undefined;
}

/** Si todos los puntos caen en la caja del parque, con un margen. */
function estaEn({ contorno }: Suelo, trazado: readonly Coordenada[]): boolean {
  const [origen = [0, 0]] = contorno;
  const { aMetros } = crearProyeccion(origen);
  const borde = contorno.map(aMetros);
  const xs = borde.map(({ x }) => x);
  const zs = borde.map(({ z }) => z);
  return trazado
    .map(aMetros)
    .every(
      ({ x, z }) =>
        x > Math.min(...xs) - MARGEN_PARQUE &&
        x < Math.max(...xs) + MARGEN_PARQUE &&
        z > Math.min(...zs) - MARGEN_PARQUE &&
        z < Math.max(...zs) + MARGEN_PARQUE,
    );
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
