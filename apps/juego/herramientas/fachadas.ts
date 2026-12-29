/** Ayuda a escribir fachadas: mide edificios, compara mallas y toma capturas. La explica docs/guia-fachadas.md. */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import {
  alturaDe,
  crearProyeccion,
  type Edificio,
  elMasLargo,
  frentesDe,
  Malla,
  type Punto,
  partir,
  ponerEdificio,
  ponerTelas,
  type Rumbo,
  type Tramo,
} from '@popatown/core';
import type { Toma } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { tomarFotos } from './fotos.ts';

const USO = `Uso:
  pnpm fachadas cerca <longitud,latitud> [metros]
  pnpm fachadas medir <id>
  pnpm fachadas guardar
  pnpm fachadas comparar
  pnpm fachadas fotos <id> <norte|sur|oriente|occidente> <carpeta> [metros al muro]`;
const RUMBOS: readonly Rumbo[] = ['norte', 'sur', 'oriente', 'occidente'];
const GUARDADO = new URL('../../../.cache/fachadas.json', import.meta.url);
/** Altura de los ojos de quien camina. */
const OJOS = 1.65;

type Huellas = Record<string, { readonly triangulos: number; readonly huella: string }>;

const { edificios, estilo } = popayan;
const proyeccion = crearProyeccion(popayan.origen);

function salir(mensaje: string): never {
  console.error(mensaje);
  process.exit(2);
}

function buscar(id: string | undefined): Edificio {
  return edificios.find((edificio) => edificio.id === id) ?? salir(`No está ${id}.\n${USO}`);
}

function mallaDe(edificio: Edificio): Malla {
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, proyeccion);
  ponerTelas({ malla, suelto: [], afuera: [] }, edificio, estilo, proyeccion);
  return malla;
}

const contar = ({ posiciones }: Malla) => posiciones.length / 9;

function listarCerca([sitio = '', radio = '40']: readonly string[]): void {
  const [longitud = Number.NaN, latitud = Number.NaN] = sitio.split(',').map(Number);
  if (Number.isNaN(longitud + latitud)) salir(USO);
  const aqui = proyeccion.aMetros([longitud, latitud]);
  const filas = edificios
    .map((edificio) => ({
      edificio,
      metros: Math.min(...ladosDe(edificio).map(([a, b]) => distancia(aqui, a, b))),
    }))
    .filter(({ metros }) => metros <= Number(radio))
    .sort((a, b) => a.metros - b.metros);
  for (const { edificio, metros } of filas) {
    const receta = edificio.fachada ? 'con receta' : 'sin receta';
    console.log(`${edificio.id}  a ${metros.toFixed(0)} m, ${receta}  ${edificio.nombre ?? ''}`);
  }
}

function ladosDe({ contorno }: Edificio): readonly (readonly [Punto, Punto])[] {
  const puntos = contorno.map(proyeccion.aMetros);
  return puntos.map((punto, i) => [punto, puntos[(i + 1) % puntos.length] ?? punto]);
}

function distancia({ x, z }: Punto, a: Punto, b: Punto): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const avance = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  const parte = Math.min(1, Math.max(0, avance));
  return Math.hypot(x - a.x - dx * parte, z - a.z - dz * parte);
}

function tramosDe(edificio: Edificio, mira: Rumbo): readonly Tramo[] {
  return partir(edificio, estilo, proyeccion).flatMap((parte) => frentesDe(parte, mira));
}

function medir(edificio: Edificio): void {
  const triangulos = contar(mallaDe(edificio));
  console.log(`${edificio.id}: ${alturaDe(edificio, estilo)} m de alto, ${triangulos} triángulos`);
  for (const mira of RUMBOS) {
    const tramos = tramosDe(edificio, mira);
    const mayor = elMasLargo(tramos);
    for (const tramo of tramos) {
      const { origen, u, largo } = tramo;
      const izquierda = proyeccion.aCoordenada({
        x: origen.x + u.x * largo,
        z: origen.z + u.z * largo,
      });
      const puntas = [izquierda, proyeccion.aCoordenada(origen)].map(
        ([longitud, latitud]) => `${longitud.toFixed(7)},${latitud.toFixed(7)}`,
      );
      const nota = tramo === mayor && tramos.length > 1 ? '  <- aquí se miden los detalles' : '';
      console.log(`  ${mira}: ${largo.toFixed(1)} m, de ${puntas.join(' a ')}${nota}`);
    }
  }
}

function sacarHuellas(): Huellas {
  return Object.fromEntries(
    edificios.map((edificio) => {
      const malla = mallaDe(edificio);
      const huella = createHash('sha1')
        .update(JSON.stringify([malla.posiciones, malla.normales, malla.colores]))
        .digest('hex');
      return [edificio.id, { triangulos: contar(malla), huella }];
    }),
  );
}

const sumar = (huellas: Huellas) =>
  Object.values(huellas).reduce((total, { triangulos }) => total + triangulos, 0);

async function guardar(): Promise<void> {
  const huellas = sacarHuellas();
  await mkdir(new URL('.', GUARDADO), { recursive: true });
  await writeFile(GUARDADO, JSON.stringify(huellas));
  console.log(`Guardados ${edificios.length} edificios, ${sumar(huellas)} triángulos.`);
}

async function comparar(): Promise<void> {
  const texto = await readFile(GUARDADO, 'utf8').catch(() =>
    salir('No hay nada guardado. Primero: pnpm fachadas guardar'),
  );
  const antes = JSON.parse(texto) as Huellas;
  const ahora = sacarHuellas();
  const ids = [...new Set([...Object.keys(antes), ...Object.keys(ahora)])];
  const distintos = ids.filter((id) => antes[id]?.huella !== ahora[id]?.huella);
  for (const id of distintos) {
    console.log(`${id}: ${antes[id]?.triangulos ?? 0} -> ${ahora[id]?.triangulos ?? 0}`);
  }
  console.log(
    `Total: ${sumar(antes)} -> ${sumar(ahora)}. Iguales: ${ids.length - distintos.length}.`,
  );
}

/** Tres vistas a la altura de los ojos y una desde el aire, siempre en los mismos sitios. */
async function fotografiar([id, rumbo, carpeta, metros = '12']: readonly string[]): Promise<void> {
  const edificio = buscar(id);
  const mira = RUMBOS.find((uno) => uno === rumbo);
  const tramo = mira && elMasLargo(tramosDe(edificio, mira));
  if (!tramo || !carpeta) salir(USO);
  const { origen, u, n, largo } = tramo;
  /** `lado` va del centro a la derecha de quien mira. */
  const sitio = (lado: number, fuera: number) =>
    proyeccion.aCoordenada({
      x: origen.x + u.x * (largo / 2 - lado) + n.x * fuera,
      z: origen.z + u.z * (largo / 2 - lado) + n.z * fuera,
    });
  const lejos = Number(metros);
  const alto = alturaDe(edificio, estilo);
  const vistas: Readonly<Record<string, Toma>> = {
    frente: { desde: sitio(0, lejos), altura: OJOS, hacia: sitio(0, 0), alturaHacia: alto / 2 },
    cerca: { desde: sitio(-2, 4), altura: OJOS, hacia: sitio(0, 0), alturaHacia: 2.5 },
    sesgo: {
      desde: sitio(-largo / 2 - 4, 4),
      altura: OJOS,
      hacia: sitio(largo / 4, 0),
      alturaHacia: alto / 2,
    },
    aire: { desde: sitio(0, 16), altura: alto + 6, hacia: sitio(0, 0), alturaHacia: alto / 2 },
  };
  await mkdir(carpeta, { recursive: true });
  const rutas = await tomarFotos(vistas, `${carpeta}/${id}-${mira}`);
  console.log(rutas.join('\n'));
}

const [orden, ...datos] = process.argv.slice(2);
if (orden === 'cerca') listarCerca(datos);
else if (orden === 'medir') medir(buscar(datos[0]));
else if (orden === 'guardar') await guardar();
else if (orden === 'comparar') await comparar();
else if (orden === 'fotos') await fotografiar(datos);
else salir(USO);
