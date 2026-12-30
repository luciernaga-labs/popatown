import type { Ciudad, Suelo, Superficie } from '../ciudad/contrato.ts';
import {
  type Anillo,
  alinear,
  desplazar,
  engrosar,
  orientar,
  restar,
  restarCercanos,
  unir,
} from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { type CotaPuesta, ponerCota } from './cota.ts';

export interface ParteDeSuelo {
  readonly superficie: Superficie | 'bordillo' | 'base';
  /** Contornos y huecos, como los devuelve `malla/poligonos.ts`. */
  readonly anillos: readonly Anillo[];
  /** Metros sobre el terreno. Cero si tiene `cota`. */
  readonly nivel: number;
  /** Si está, manda sobre el terreno y el nivel. */
  readonly cota?: CotaPuesta;
  /** Si falta, es el de su superficie. */
  readonly color?: number;
  readonly dibujo?: { readonly cual: string; readonly eje: readonly Punto[] };
}

/** Una zona de la ciudad con el dibujo como llega en los datos. */
type Zona = Omit<ParteDeSuelo, 'dibujo' | 'cota'> & Pick<Suelo, 'cota' | 'dibujo'>;

const tieneAlturaPropia = ({ nivel, cota }: Zona | ParteDeSuelo) =>
  nivel !== 0 || cota !== undefined;

/** Medidas en metros, todas estimadas. */
export const NIVEL_CALZADA = -0.15;
const ANCHO_BORDILLO = 0.2;
const ANCHO_ANDEN = 1.5;
/** Una rendija más angosta entre dos calles es un descuadre del mapa, no un separador. */
const RENDIJA = 0.6;
/** Para que una calle hundida no deje muros flotando. */
const LEJOS_DEL_MURO = 0.8;
/** Quiebres más pequeños no se notan y suman un tercio de los triángulos. */
const DETALLE_CALZADA = 0.05;
const RADIO_BASE = 1500;
const LADOS_BASE = 48;
const HACIA_EL_ORIENTE: readonly Punto[] = [
  { x: 0, z: 0 },
  { x: 1, z: 0 },
];

/**
 * Reparte el piso sin que dos partes se monten: así no parpadean. Cada parte toma lo que pide
 * menos lo que ya tomaron las anteriores, y la base se queda con el resto.
 */
export function repartirSuelo(ciudad: Ciudad, proyeccion: Proyeccion): ParteDeSuelo[] {
  const { edificios, vias, suelos = [] } = ciudad;
  const aAnillo = (puntos: Suelo['contorno']) => puntos.map(proyeccion.aMetros);
  const contornos = edificios.flatMap(({ contorno }) => orientar([aAnillo(contorno)]));
  const cercaDeMuros = desplazar(contornos, LEJOS_DEL_MURO);
  const zonas = repartirZonas(suelos, aAnillo, cercaDeMuros).map(({ dibujo, cota, ...zona }) => ({
    ...zona,
    ...(cota === undefined ? {} : { cota: ponerCota(cota, proyeccion) }),
    ...(dibujo
      ? {
          dibujo: {
            cual: dibujo.cual,
            eje: dibujo.eje?.map(proyeccion.aMetros) ?? HACIA_EL_ORIENTE,
          },
        }
      : {}),
  }));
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
  /** Varias a la vez solo si no se montan entre ellas, como las zonas: cada unión repasa la ciudad entera. */
  const poner = (...nuevas: readonly ParteDeSuelo[]) => {
    const libres = nuevas.flatMap((parte) => {
      const anillos = restarCercanos(parte.anillos, ocupado);
      return anillos.length > 0 ? [{ ...parte, anillos }] : [];
    });
    partes.push(...libres);
    ocupado = unir([...ocupado, ...libres.flatMap(({ anillos }) => anillos)]);
  };
  const hundidas = () => partes.filter(({ nivel }) => nivel < 0).flatMap(({ anillos }) => anillos);

  poner(...zonas.filter(tieneAlturaPropia));
  // Un andén puede cubrir la calle entera: la calzada se abre paso por él.
  const cerradas = zonas.filter(({ superficie }) => superficie !== 'anden');
  const reservado = unir([...cercaDeMuros, ...cerradas.flatMap(({ anillos }) => anillos)]);
  const calzada = restar(franjas('calzada'), reservado).map((anillo) =>
    alinear(anillo, DETALLE_CALZADA),
  );
  poner({
    superficie: 'calzada',
    nivel: NIVEL_CALZADA,
    anillos: cerrarRendijas(calzada, unir(hundidas()), reservado),
  });
  const alrededor = (metros: number) => desplazar(unir(hundidas()), metros);
  poner({ superficie: 'bordillo', nivel: 0, anillos: alrededor(ANCHO_BORDILLO) });

  const aRas = zonas.filter((zona) => !tieneAlturaPropia(zona));
  const esBlanda = ({ superficie }: ParteDeSuelo) =>
    superficie === 'pasto' || superficie === 'tierra';
  poner(...aRas.filter((zona) => !esBlanda(zona)));
  for (const superficie of ['piedra', 'anden', 'tierra', 'pasto'] as const) {
    poner({ superficie, nivel: 0, anillos: franjas(superficie) });
  }
  poner(...aRas.filter(esBlanda));
  poner({ superficie: 'anden', nivel: 0, anillos: alrededor(ANCHO_BORDILLO + ANCHO_ANDEN) });
  const base = Array.from({ length: LADOS_BASE }, (_, i) => {
    const angulo = (i / LADOS_BASE) * Math.PI * 2;
    return { x: Math.cos(angulo) * RADIO_BASE, z: Math.sin(angulo) * RADIO_BASE };
  });
  poner({ superficie: 'base', nivel: 0, anillos: [base] });
  return partes;
}

/** Deja a cada zona solo lo que se ve de ella. Las hundidas no llegan hasta los muros. */
function repartirZonas(
  suelos: readonly Suelo[],
  aAnillo: (puntos: Suelo['contorno']) => Anillo,
  cercaDeMuros: Anillo[],
): Zona[] {
  const grupos: (Zona & { readonly anillos: Anillo[] })[] = [];
  for (const { contorno, huecos = [], nivel = 0, cota, superficie, color, dibujo } of suelos) {
    const anillos = orientar([contorno, ...huecos].map(aAnillo));
    const anterior = grupos.at(-1);
    // Las seguidas que se ven igual van juntas: ahorra tiempo y las líneas entre ellas.
    if (
      anterior?.superficie === superficie &&
      anterior.nivel === nivel &&
      anterior.cota === cota &&
      anterior.color === color &&
      anterior.dibujo === dibujo
    ) {
      anterior.anillos.push(...anillos);
    } else {
      grupos.push({
        superficie,
        nivel,
        anillos,
        ...(cota === undefined ? {} : { cota }),
        ...(color === undefined ? {} : { color }),
        ...(dibujo ? { dibujo } : {}),
      });
    }
  }
  let encima: Anillo[] = [];
  const deArribaAbajo = [
    ...grupos.filter(tieneAlturaPropia).toReversed(),
    ...grupos.filter((grupo) => !tieneAlturaPropia(grupo)).toReversed(),
  ];
  return deArribaAbajo.map((grupo) => {
    const { nivel } = grupo;
    const anillos = restarCercanos(
      grupo.anillos,
      nivel < 0 ? [...encima, ...cercaDeMuros] : encima,
    );
    encima = unir([...encima, ...anillos]);
    return { ...grupo, anillos };
  });
}

/** Suma a la calzada las rendijas que la separan de otra calle: si no, un bordillo las cruzaría. */
function cerrarRendijas(calzada: Anillo[], otras: Anillo[], reservado: Anillo[]): Anillo[] {
  const calles = unir([...calzada, ...otras]);
  const cerradas = desplazar(desplazar(calles, RENDIJA / 2), -RENDIJA / 2);
  const rendijas = restar(cerradas, [...calles, ...reservado]);
  const lejos = restar(rendijas, desplazar(otras, RENDIJA));
  return unir([...calzada, ...restar(rendijas, lejos)]);
}
