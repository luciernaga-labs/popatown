import type { Ciudad, DibujoPuesto, OrigenDeParte, Suelo, Superficie } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import {
  type Anillo,
  alinear,
  cruzar,
  desplazar,
  engrosar,
  giro,
  orientar,
  recortarACaja,
  restar,
  restarCercanos,
  unir,
} from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { agrupar } from './agrupar.ts';
import { type CotaPuesta, ponerCota } from './cota.ts';

export interface ParteDeSuelo {
  readonly superficie: Suelo['superficie'] | 'bordillo' | 'base';
  /** Contornos y huecos, como los devuelve `malla/poligonos.ts`. */
  readonly anillos: readonly Anillo[];
  /** Metros sobre el terreno. Cero si tiene `cota`. */
  readonly nivel: number;
  /** Si está, manda sobre el terreno y el nivel. */
  readonly cota?: CotaPuesta;
  /** Si falta, es el de su superficie. */
  readonly color?: number;
  readonly dibujo?: Omit<DibujoPuesto, 'eje'> & { readonly eje: readonly Punto[] };
}

/** Recuerda de dónde salió, para poder guardarla sin lo que ya dice la ciudad. */
export interface ParteRepartida extends ParteDeSuelo {
  readonly de: OrigenDeParte;
}

/** Una zona de la ciudad con la altura y el dibujo como llegan en los datos. */
type Zona = Omit<ParteRepartida, 'dibujo' | 'cota'> & Pick<Suelo, 'cota' | 'dibujo'>;

const tieneAlturaPropia = ({ nivel, cota }: Zona | ParteDeSuelo) =>
  nivel !== 0 || cota !== undefined;

/** Lo que una zona dice de sí misma, sin sus formas. */
export const aspectoDe = ({ superficie, nivel = 0, cota, color, dibujo }: Suelo) => ({
  superficie,
  nivel,
  ...(cota === undefined ? {} : { cota }),
  ...(color === undefined ? {} : { color }),
  ...(dibujo ? { dibujo } : {}),
});

/** Pone en metros la altura y el dibujo de una zona. */
export const ubicar = (
  { dibujo, cota, ...zona }: Zona,
  proyeccion: Proyeccion,
): ParteRepartida => ({
  ...zona,
  ...(cota === undefined ? {} : { cota: ponerCota(cota, proyeccion) }),
  ...(dibujo
    ? { dibujo: { ...dibujo, eje: dibujo.eje?.map(proyeccion.aMetros) ?? HACIA_EL_ORIENTE } }
    : {}),
});

/** Medidas en metros, todas estimadas. */
export const NIVEL_CALZADA = -0.15;
const ANCHO_BORDILLO = 0.15;
const ANCHO_ANDEN = 1.5;
/** Una rendija más angosta entre dos calles es un descuadre del mapa, no un separador. */
const RENDIJA = 0.6;
/** Si hasta el muro falta menos que esto, el andén llega a él. */
const HUECO_HASTA_EL_MURO = 10;
/** Un espacio sin construir más angosto que esto es un patio o un callejón, no un lote. */
const LOTE_ANGOSTO = 12;
/** Para que el lote llegue hasta el fondo de sus rincones. */
const RINCON_DEL_LOTE = 5;
/** Para que una calle hundida no deje muros flotando. */
const LEJOS_DEL_MURO = 0.8;
/** La calzada se acerca más: si se apartara, su bordillo copiaría cada diente de las casas. */
const CALZADA_AL_MURO = 0.3;
/** Metros que tarda una calle en angostarse un metro. Con menos, a pie se ve como una panza del andén. */
const CIERRE = 14;
/** Metros. El bordillo dobla la esquina con la curva más abierta que quepa sin meterse en la casa. */
const RADIOS_DE_ESQUINA = [1.5, 1, 0.6, 0.4];
/** Metros cuadrados. Un rincón más pequeño es el de una curva abierta: redondearlo solo suma triángulos. */
const RINCON_MINIMO = 0.12;
/** Metros cuadrados. Los de una curva más cerrada son más pequeños: de ahí para abajo es lo que se pierde en las cuentas. */
const MIGAJA = 0.002;
/** Metros. Más ancho que lo que se pierde al redondear las cuentas de los polígonos. */
const HILO = 0.02;
/** Quiebres más pequeños no se notan y suman un tercio de los triángulos. */
const DETALLE_CALZADA = 0.05;
/** El borde de afuera del andén da contra las casas o los lotes: ahí se nota menos. */
const DETALLE_ANDEN = 0.12;
const RADIO_BASE = 1500;
const LADOS_BASE = 48;
/** Hasta donde llega el piso. */
export const HORIZONTE: Anillo = Array.from({ length: LADOS_BASE }, (_, i) => {
  const angulo = (i / LADOS_BASE) * Math.PI * 2;
  return { x: Math.cos(angulo) * RADIO_BASE, z: Math.sin(angulo) * RADIO_BASE };
});
const HACIA_EL_ORIENTE: readonly Punto[] = [
  { x: 0, z: 0 },
  { x: 1, z: 0 },
];

/**
 * Reparte el piso sin que dos partes se monten: así no parpadean. Cada parte toma lo que pide
 * menos lo que ya tomaron las anteriores, y la base se queda con el resto.
 * Es lento: una ciudad grande lo trae hecho en `Ciudad.piso`, y si esto cambia hay que rehacerlo.
 */
export function repartirSuelo(ciudad: Ciudad, proyeccion: Proyeccion): ParteRepartida[] {
  const { edificios, vias, suelos = [], baldios } = ciudad;
  const aAnillo = (puntos: Suelo['contorno']) => puntos.map(proyeccion.aMetros);
  const contornos = edificios.flatMap(({ contorno }) => orientar([aAnillo(contorno)]));
  const cercaDeMuros = desplazar(contornos, LEJOS_DEL_MURO);
  const zonas = repartirZonas(suelos, aAnillo, cercaDeMuros).map((zona) =>
    ubicar(zona, proyeccion),
  );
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

  const partes: ParteRepartida[] = [];
  let ocupado: Anillo[] = [];
  /** Varias a la vez solo si no se montan entre ellas, como las zonas: cada unión repasa la ciudad entera. */
  const poner = (...nuevas: readonly ParteRepartida[]) => {
    const libres = nuevas.flatMap((parte) => {
      const anillos = restarCercanos(parte.anillos, ocupado);
      return anillos.length > 0 ? [{ ...parte, anillos }] : [];
    });
    if (libres.length === 0) return;
    partes.push(...libres);
    ocupado = unir([...ocupado, ...libres.flatMap(({ anillos }) => anillos)]);
  };
  const hundidas = () => partes.filter(({ nivel }) => nivel < 0).flatMap(({ anillos }) => anillos);

  poner(...zonas.filter(tieneAlturaPropia));
  // Un andén puede cubrir la calle entera: la calzada se abre paso por él.
  const cerradas = zonas.filter(({ superficie }) => superficie !== 'anden');
  const muros = desplazar(contornos, CALZADA_AL_MURO, 'redondas');
  const reservado = unir([...muros, ...cerradas.flatMap(({ anillos }) => anillos)]);
  // Las curvas se miden contra la casa en punta: así no se le arriman a la esquina. Solo la más cerrada puede.
  const enPunta = desplazar(contornos, CALZADA_AL_MURO);
  const calzada = restar(
    redondearEsquinas(trazarCalzada(vias, aAnillo), enPunta, muros),
    reservado,
  ).map((anillo) => alinear(anillo, DETALLE_CALZADA));
  poner({
    de: 'calzada',
    superficie: 'calzada',
    nivel: NIVEL_CALZADA,
    anillos: cerrarRendijas(calzada, unir(hundidas()), reservado),
  });
  // De aquí en adelante todo va a ras: lo hundido ya no cambia.
  const hondo = unir(hundidas());
  const alrededor = (metros: number) => desplazar(hondo, metros);
  poner({ de: 'bordillo', superficie: 'bordillo', nivel: 0, anillos: alrededor(ANCHO_BORDILLO) });

  const aRas = zonas.filter((zona) => !tieneAlturaPropia(zona));
  const esBlanda = ({ superficie }: ParteDeSuelo) =>
    superficie === 'pasto' || superficie === 'tierra';
  poner(...aRas.filter((zona) => !esBlanda(zona)));
  for (const superficie of ['piedra', 'anden', 'tierra', 'pasto'] as const) {
    poner({ de: superficie, superficie, nivel: 0, anillos: franjas(superficie) });
  }
  poner(...aRas.filter(esBlanda));
  const andenes = alrededor(ANCHO_BORDILLO + ANCHO_ANDEN);
  const cerrados = desplazar(
    desplazar([...andenes, ...contornos], HUECO_HASTA_EL_MURO / 2),
    -HUECO_HASTA_EL_MURO / 2,
  );
  // Entre dos casas también cierra huecos, pero esos no son andén.
  const cercaDeLaCalle = alrededor(ANCHO_BORDILLO + ANCHO_ANDEN + HUECO_HASTA_EL_MURO);
  poner({
    de: 'anden',
    superficie: 'anden',
    nivel: 0,
    anillos: cruzar([...cerrados, ...andenes], cercaDeLaCalle).map((anillo) =>
      alinear(anillo, DETALLE_ANDEN),
    ),
  });
  if (baldios) {
    // El pasto que ya está cuenta como espacio: si no, entre él y el lote quedaría una tira pelada.
    const duras = partes.filter((parte) => !esBlanda(parte)).flatMap(({ anillos }) => anillos);
    const espacio = restar([HORIZONTE], [...duras, ...contornos]);
    const anchos = desplazar(
      desplazar(espacio, -LOTE_ANGOSTO / 2),
      LOTE_ANGOSTO / 2 + RINCON_DEL_LOTE,
    );
    poner(
      ubicar({ de: 'baldios', ...baldios, nivel: 0, anillos: cruzar(anchos, espacio) }, proyeccion),
    );
    // Lo que sobra junto a la calle es muy angosto para ser un lote: ahí también se pisa andén.
    poner({
      de: 'anden',
      superficie: 'anden',
      nivel: 0,
      anillos: restar(cercaDeLaCalle, contornos),
    });
  }
  partes.push({ de: 'base', superficie: 'base', nivel: 0, anillos: restar([HORIZONTE], ocupado) });
  return partes;
}

/** Una calle que sale de un punto, y hacia dónde. */
interface Salida {
  readonly hacia: Punto;
  readonly ancho: number;
  /** Metros hasta donde vuelve a doblar. */
  readonly largo: number;
}

interface Encuentro {
  readonly en: Punto;
  readonly salidas: Salida[];
  /** Si ahí empieza o termina alguna calle. Si no, es solo una curva. */
  termina: boolean;
}

/**
 * La calzada de todas las calles. Donde varias se encuentran, cada una termina recta en el cruce y un
 * círculo del ancho de la más angosta llena la esquina: una punta redonda más ancha se saldría al frente.
 */
function trazarCalzada(vias: Ciudad['vias'], aAnillo: (puntos: Suelo['contorno']) => Anillo) {
  const calles = vias
    .filter(({ superficie = 'calzada' }) => superficie === 'calzada')
    .map(({ trazado, ancho }) => ({ linea: aAnillo(trazado), ancho }));
  const encuentros = new Map<string, Encuentro>();
  for (const { linea, ancho } of calles) {
    for (const [i, en] of linea.entries()) {
      const clave = `${Math.round(en.x * 10)},${Math.round(en.z * 10)}`;
      const encuentro = encuentros.get(clave) ?? { en, salidas: [], termina: false };
      encuentros.set(clave, encuentro);
      encuentro.termina ||= i === 0 || i === linea.length - 1;
      for (const otro of [linea[i - 1], linea[i + 1]]) {
        const largo = otro ? Math.hypot(otro.x - en.x, otro.z - en.z) : 0;
        if (!otro || largo === 0) continue;
        const hacia = { x: (otro.x - en.x) / largo, z: (otro.z - en.z) / largo };
        encuentro.salidas.push({ hacia, ancho, largo });
      }
    }
  }
  const puntas = [...encuentros.values()].flatMap(({ en, termina, salidas: [una, ...otras] }) => {
    if (!una || (otras.length === 1 && !termina)) return [];
    const { hacia, ancho } = otras.reduce((a, b) => (b.ancho < a.ancho ? b : a), una);
    // Un metro hacia la calle y no solo el punto: así el arco nace justo donde terminan sus bordes.
    return [{ linea: [en, { x: en.x + hacia.x, z: en.z + hacia.z }], ancho }];
  });
  const engrosarTodas = (lineas: readonly { linea: Anillo; ancho: number }[], rectas?: 'rectas') =>
    [...agrupar(lineas, ({ ancho }) => ancho)].flatMap(([ancho, suyas]) =>
      engrosar(
        suyas.map(({ linea }) => linea),
        ancho,
        rectas,
      ),
    );
  return unir([
    ...engrosarTodas(calles, 'rectas'),
    ...engrosarTodas(puntas),
    ...[...encuentros.values()].flatMap(angostar),
  ]);
}

/**
 * Donde una calle cambia de ancho sin que otra la cruce de lado a lado, el bordillo de enfrente daría un
 * escalón: la más ancha se va cerrando sobre la otra. Del lado por donde llega otra calle no hace falta.
 */
function angostar({ en, salidas }: Encuentro): Anillo[] {
  return salidas.flatMap(({ hacia, ancho, largo: cuadra }) => {
    const deFrente = salidas.find((otra) => punto(hacia, otra.hacia) < -0.97);
    if (!deFrente || deFrente.ancho <= ancho) return [];
    const alLado = { x: -hacia.z, z: hacia.x };
    const largo = Math.min((deFrente.ancho - ancho) * CIERRE, cuadra);
    return [1, -1].flatMap((lado) => {
      if (salidas.some((otra) => punto(alLado, otra.hacia) * lado > 0.5)) return [];
      const orilla = (deFrente.ancho / 2) * lado;
      return orientar([
        [
          en,
          // La esquina exacta de la más ancha: con el rumbo de la angosta quedaría una rendija entre las dos.
          { x: en.x + deFrente.hacia.z * orilla, z: en.z - deFrente.hacia.x * orilla },
          {
            x: en.x + hacia.x * largo + (alLado.x * ancho * lado) / 2,
            z: en.z + hacia.z * largo + (alLado.z * ancho * lado) / 2,
          },
          { x: en.x + hacia.x * largo, z: en.z + hacia.z * largo },
        ],
      ]);
    });
  });
}

const punto = (a: Punto, b: Punto) => a.x * b.x + a.z * b.z;

/**
 * Llena en curva los rincones de la calzada, que son las esquinas de los andenes. Si la curva se mete en
 * una casa, prueba con una más cerrada: cortada contra el muro dejaría una punta.
 */
function redondearEsquinas(
  calzada: Anillo[],
  muros: readonly Anillo[],
  ultimos: readonly Anillo[],
): Anillo[] {
  const conCaja = (anillos: readonly Anillo[]) =>
    anillos.map((anillo) => ({ anillo, caja: cajaDe(anillo) }));
  const [topes, ultimosTopes] = [conCaja(muros), conCaja(ultimos)];
  const caben = (
    cerca: Anillo[],
    [radio, ...menores]: readonly number[],
    minimo: number,
  ): Anillo[] => {
    if (radio === undefined) return [];
    const redonda = desplazar(desplazar(cerca, radio), -radio, 'redondas');
    // Los rincones de una manzana quedan unidos por hilos de un centímetro: así se sueltan.
    return restar(redonda, desplazar(cerca, HILO)).flatMap((rincon) => {
      if (Math.abs(giro(rincon)) / 2 < minimo) return [];
      const caja = cajaDe(rincon);
      const vecinos = (menores.length > 0 ? topes : ultimosTopes).filter((tope) =>
        seTocan(tope.caja, caja),
      );
      const choca = cruzar(
        [rincon],
        vecinos.map(({ anillo }) => anillo),
      );
      if (choca.length === 0) return [rincon];
      // Unida otra vez: al recortar, una calle y sus manzanas quedan como anillos sueltos.
      return caben(unir(recortarACaja(cerca, ampliar(caja, radio))), menores, MIGAJA);
    });
  };
  return unir([
    ...calzada,
    ...desplazar(caben(calzada, RADIOS_DE_ESQUINA, RINCON_MINIMO), HILO * 1.5),
  ]);
}

const ampliar = ({ x0, x1, z0, z1 }: Caja, metros: number): Caja => ({
  x0: x0 - metros,
  x1: x1 + metros,
  z0: z0 - metros,
  z1: z1 + metros,
});

/** Deja a cada zona solo lo que se ve de ella. Las hundidas no llegan hasta los muros. */
function repartirZonas(
  suelos: readonly Suelo[],
  aAnillo: (puntos: Suelo['contorno']) => Anillo,
  cercaDeMuros: Anillo[],
): Zona[] {
  const grupos: (Zona & { readonly anillos: Anillo[] })[] = [];
  for (const [de, suelo] of suelos.entries()) {
    const { contorno, huecos = [], nivel = 0, cota, superficie, color, dibujo } = suelo;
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
      grupos.push({ de, anillos, ...aspectoDe(suelo) });
    }
  }
  /** Por montones que no se tocan: juntar cada zona con la ciudad entera tardaba la mitad del reparto. */
  let montones: { readonly caja: Caja; readonly anillos: Anillo[] }[] = [];
  const deArribaAbajo = [
    ...grupos.filter(tieneAlturaPropia).toReversed(),
    ...grupos.filter((grupo) => !tieneAlturaPropia(grupo)).toReversed(),
  ];
  return deArribaAbajo.map((grupo) => {
    const caja = cajaDe(grupo.anillos.flat());
    const cercanos = montones.filter((monton) => seTocan(monton.caja, caja));
    const encima = cercanos.flatMap((monton) => monton.anillos);
    const anillos = restarCercanos(
      grupo.anillos,
      grupo.nivel < 0 ? [...encima, ...cercaDeMuros] : encima,
    );
    if (anillos.length > 0) {
      // Unidas y no solo en lista: así las vecinas comparten puntas, y de eso depende qué costados se ven.
      const juntos = unir([...encima, ...anillos]);
      montones = montones.filter((monton) => !cercanos.includes(monton));
      montones.push({ caja: cajaDe(juntos.flat()), anillos: juntos });
    }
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
