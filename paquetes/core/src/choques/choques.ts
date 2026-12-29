import type { Estorbos, Poste } from '../edificio/estorbos.ts';
import type { Lado } from '../malla/planos.ts';
import type { Punto } from '../mapa/proyeccion.ts';

export interface Choques {
  /**
   * Hasta dónde llega un círculo que quiere ir a un punto: resbala por lo que toca y no lo atraviesa.
   * `otros` son los estorbos que cambian de sitio.
   */
  mover(desde: Punto, hacia: Punto, radio: number, otros?: readonly Poste[]): Punto;
}

/** Metros. Lado de cada cuadro en que se reparten los estorbos, para mirar solo los cercanos. */
const CUADRO = 16;
/** Metros. Nadie que use estos choques es más ancho. */
const RADIO_MAXIMO = 1;
/** Metros. Tiene que ser menor que el radio: así el centro nunca alcanza a pasar al otro lado de un muro. */
const AVANCE = 0.15;
/** En una esquina, salir de un muro puede meterlo en el otro. */
const PASADAS = 3;
/** Metros. Lo que puede quedar metido después de las pasadas. */
const TOLERANCIA = 0.005;

interface Cuadro {
  readonly muros: Lado[];
  readonly postes: Poste[];
}

const NADA: Cuadro = { muros: [], postes: [] };

export function crearChoques({ muros, postes }: Estorbos): Choques {
  const cuadros = new Map<string, Cuadro>();
  const guardar = (puntos: readonly Punto[], margen: number, meter: (en: Cuadro) => void) => {
    const xs = puntos.map(({ x }) => x);
    const zs = puntos.map(({ z }) => z);
    const [x0, x1] = [indice(Math.min(...xs) - margen), indice(Math.max(...xs) + margen)];
    const [z0, z1] = [indice(Math.min(...zs) - margen), indice(Math.max(...zs) + margen)];
    for (let i = x0; i <= x1; i++) {
      for (let j = z0; j <= z1; j++) {
        const clave = `${i},${j}`;
        const cuadro = cuadros.get(clave) ?? { muros: [], postes: [] };
        cuadros.set(clave, cuadro);
        meter(cuadro);
      }
    }
  };
  for (const muro of muros) guardar(muro, RADIO_MAXIMO, (cuadro) => cuadro.muros.push(muro));
  for (const poste of postes) {
    guardar([poste.centro], poste.radio + RADIO_MAXIMO, (cuadro) => cuadro.postes.push(poste));
  }

  /** Saca el círculo de lo que esté tocando. Si no cabe, no devuelve nada. */
  const acomodar = (centro: Punto, radio: number, otros: readonly Poste[]): Punto | undefined => {
    const cuadro = cuadros.get(`${indice(centro.x)},${indice(centro.z)}`) ?? NADA;
    let en = centro;
    let metido = 0;
    const alejar = (de: Punto, minimo: number) => {
      const [dx, dz] = [en.x - de.x, en.z - de.z];
      const lejos = Math.hypot(dx, dz);
      if (lejos >= minimo || lejos === 0) return;
      metido = Math.max(metido, minimo - lejos);
      en = { x: de.x + (dx / lejos) * minimo, z: de.z + (dz / lejos) * minimo };
    };
    for (let pasada = 0; pasada <= PASADAS; pasada++) {
      metido = 0;
      for (const muro of cuadro.muros) alejar(masCerca(en, muro), radio);
      for (const poste of cuadro.postes) alejar(poste.centro, radio + poste.radio);
      for (const poste of otros) alejar(poste.centro, radio + poste.radio);
      if (metido <= TOLERANCIA) return en;
    }
    return undefined;
  };

  return {
    mover(desde, hacia, radio, otros = []) {
      const [dx, dz] = [hacia.x - desde.x, hacia.z - desde.z];
      const veces = Math.ceil(Math.hypot(dx, dz) / AVANCE);
      let en = desde;
      for (let i = 0; i < veces; i++) {
        en = acomodar({ x: en.x + dx / veces, z: en.z + dz / veces }, radio, otros) ?? en;
      }
      return en;
    },
  };
}

const indice = (metros: number) => Math.floor(metros / CUADRO);

function masCerca({ x, z }: Punto, [a, b]: Lado): Punto {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const parte = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(Math.max(parte, 0), 1);
  return { x: a.x + dx * t, z: a.z + dz * t };
}
