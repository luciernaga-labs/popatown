import type { Ciudad, Suelo, Superficie } from '../ciudad/contrato.ts';
import {
  type Anillo,
  alinear,
  desplazar,
  engrosar,
  orientar,
  restar,
  unir,
} from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

export interface ParteDeSuelo {
  readonly superficie: Superficie | 'bordillo' | 'base';
  /** Contornos y huecos, como los devuelve `malla/poligonos.ts`. */
  readonly anillos: readonly Anillo[];
  /** Altura en metros. */
  readonly nivel: number;
}

/** Medidas en metros, todas estimadas. */
export const NIVEL_CALZADA = -0.15;
const ANCHO_BORDILLO = 0.2;
const ANCHO_ANDEN = 1.5;
/** Para que una calle hundida no deje muros flotando. */
const LEJOS_DEL_MURO = 0.8;
/** Quiebres más pequeños no se notan y suman un tercio de los triángulos. */
const DETALLE_CALZADA = 0.05;
const RADIO_BASE = 1500;
const LADOS_BASE = 48;

/**
 * Reparte el piso sin que dos partes se monten: así no parpadean. Cada parte toma lo que pide
 * menos lo que ya tomaron las anteriores, y la base se queda con el resto.
 */
export function repartirSuelo(ciudad: Ciudad, proyeccion: Proyeccion): ParteDeSuelo[] {
  const { edificios, vias, suelos = [] } = ciudad;
  const aAnillo = (puntos: Suelo['contorno']) => puntos.map(proyeccion.aMetros);
  const contornos = edificios.flatMap(({ contorno }) => orientar([aAnillo(contorno)]));
  const cercaDeMuros = desplazar(contornos, LEJOS_DEL_MURO);
  const zonas = suelos
    .map(({ superficie, contorno, huecos = [], nivel = 0 }) => ({
      superficie,
      nivel,
      anillos: orientar([contorno, ...huecos].map(aAnillo)),
    }))
    .toReversed();
  /** Une por ancho y luego todo: `engrosar` recibe un solo ancho. */
  const franjas = (superficie: Superficie) => {
    const propias = vias.filter((via) => (via.superficie ?? 'calzada') === superficie);
    const anchos = [...new Set(propias.map(({ ancho }) => ancho))];
    return unir(
      anchos.flatMap((ancho) =>
        engrosar(
          propias.filter((via) => via.ancho === ancho).map(({ trazado }) => aAnillo(trazado)),
          ancho,
        ),
      ),
    );
  };

  const partes: ParteDeSuelo[] = [];
  let ocupado: Anillo[] = [];
  const poner = (superficie: ParteDeSuelo['superficie'], nivel: number, zona: Anillo[]) => {
    const anillos = restar(zona, ocupado);
    if (anillos.length === 0) return;
    partes.push({ superficie, nivel, anillos });
    ocupado = unir([...ocupado, ...anillos]);
  };
  const hundidas = () => partes.filter(({ nivel }) => nivel < 0).flatMap(({ anillos }) => anillos);

  for (const { superficie, nivel, anillos } of zonas.filter((zona) => zona.nivel !== 0)) {
    poner(superficie, nivel, nivel < 0 ? restar(anillos, cercaDeMuros) : anillos);
  }
  const reservado = [...cercaDeMuros, ...zonas.flatMap(({ anillos }) => anillos)];
  const calzada = restar(franjas('calzada'), unir(reservado));
  poner(
    'calzada',
    NIVEL_CALZADA,
    calzada.map((anillo) => alinear(anillo, DETALLE_CALZADA)),
  );
  poner('bordillo', 0, desplazar(unir(hundidas()), ANCHO_BORDILLO));
  for (const superficie of ['piedra', 'anden', 'tierra', 'pasto'] as const) {
    poner(superficie, 0, franjas(superficie));
  }
  for (const { superficie, anillos } of zonas.filter((zona) => zona.nivel === 0)) {
    poner(superficie, 0, anillos);
  }
  poner('anden', 0, desplazar(unir(hundidas()), ANCHO_BORDILLO + ANCHO_ANDEN));
  poner('base', 0, [
    Array.from({ length: LADOS_BASE }, (_, i) => {
      const angulo = (i / LADOS_BASE) * Math.PI * 2;
      return { x: Math.cos(angulo) * RADIO_BASE, z: Math.sin(angulo) * RADIO_BASE };
    }),
  ]);
  return partes;
}
