import {
  type Coordenada,
  crearProyeccion,
  engrosar,
  type Punto,
  type Suelo,
  type Transito,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';

/** En metros. La calzada es lo que sobra. */
interface Cuadra {
  readonly entreMuros: number;
  /** El de cada lado, con su bordillo. */
  readonly anden: number;
  /** Va a ras y toda en losa, sin bordillo. */
  readonly peatonal?: true;
  /** Solo si OpenStreetMap no dice que pasan carros. */
  readonly transito?: Transito;
  /** Si falta, sigue el de OpenStreetMap. */
  readonly trazado?: readonly Coordenada[];
}

/**
 * Las cuadras que llegan al Parque Caldas y las de las calles 4 y 5 hacia el oriente. Los ejes van centrados entre los contornos de
 * OpenStreetMap, que dejan las calles más angostas de lo que son. Solo la calle 4 occidental tiene
 * medida de foto; las demás son supuestos.
 */
export const cuadras: Readonly<Record<string, Cuadra>> = {
  // Calle 4, de la carrera 8 a la 7
  'via-673991252': {
    entreMuros: 9.8,
    anden: 1.3,
    trazado: [
      [-76.606582, 2.4424564],
      [-76.6074631, 2.4427619],
    ],
  },
  // Calle 3, de la carrera 6 a la 5. En los datos una acera entra y sale: el eje va recto entre las dos.
  'via-36979218-mosquera': {
    entreMuros: 8.4,
    anden: 1.4,
    trazado: [
      [-76.6053956, 2.4430681],
      [-76.6045191, 2.4427655],
    ],
  },
  // La plazoleta de la biblioteca y el museo. Empieza en el andén de la calle 3 para no cortarlo.
  'via-32405492-plazoleta': {
    entreMuros: 13.1,
    anden: 2,
    peatonal: true,
    trazado: [
      [-76.6053786, 2.4430906],
      [-76.6052308, 2.443529],
    ],
  },
  // Calle 4, de la carrera 3 a la 1. Supone que sigue igual de ancha.
  'via-350309002': { entreMuros: 9.8, anden: 1.3 },
  // Calle 4, de la carrera 6 a la 5
  'via-1598003913': {
    entreMuros: 10,
    anden: 1.5,
    trazado: [
      [-76.6048387, 2.4418964],
      [-76.6056929, 2.4421929],
    ],
  },
  // Calle 4, de la carrera 5 a la 4. El andén y su losa siguen los de la cuadra anterior: supuestos.
  'via-673991255': {
    entreMuros: 9.2,
    anden: 1.3,
    trazado: [
      [-76.6039687, 2.4416148],
      [-76.6048433, 2.4419051],
    ],
  },
  // Calle 4, de la carrera 4 a la 3. Igual.
  'via-1598012300': {
    entreMuros: 9.2,
    anden: 1.3,
    trazado: [
      [-76.6030856, 2.4413541],
      [-76.6039427, 2.4416334],
    ],
  },
  // Calle 5, de la carrera 8 a la 7
  'via-673991259': {
    entreMuros: 10,
    anden: 1.5,
    trazado: [
      [-76.6077826, 2.4419025],
      [-76.6069105, 2.4415971],
    ],
  },
  // Calle 5, de la carrera 6 a la 5
  'via-1597080368': {
    entreMuros: 10,
    anden: 1.5,
    trazado: [
      [-76.6060151, 2.4413164],
      [-76.6051429, 2.4410379],
    ],
  },
  // Calle 5, de la carrera 5 a la 4 y de la 4 a la 3. En las fotos hay unos 10 u 11 m entre muros, con ±15 %.
  // Los contornos del mapa bailan hasta 3,6 m; este eje sigue derecho, como el de OpenStreetMap.
  'via-172705872': {
    entreMuros: 10,
    anden: 1.5,
    trazado: [
      [-76.6051429, 2.4410379],
      [-76.6042589, 2.4407603],
    ],
  },
  'via-673991256': {
    entreMuros: 10,
    anden: 1.5,
    trazado: [
      [-76.6042589, 2.4407603],
      [-76.6033706, 2.4404895],
    ],
  },
  // Carrera 8, de la calle 5 hacia el norte. Medida contra un bus en fotos de 2016 junto a San José: 7,2 m, con
  // ±12 %. El andén es lo que sobra para que pasen los carros. Que siga igual de angosta después de la calle 4 es un supuesto.
  'via-39649708': { entreMuros: 7.2, anden: 0.8 },
  // Carrera 4, de la calle 4 a la 5. En trece fotos de 2016 hay 9,8 m entre muros, con ±1 m, y andenes de unos 2.
  // OpenStreetMap la dejaba en 3,7 m junto a la calle 4.
  'via-673991134': {
    entreMuros: 9.6,
    anden: 1.8,
    trazado: [
      [-76.6039561, 2.4416359],
      [-76.6042577, 2.4407687],
    ],
  },
  // Carrera 3, de la calle 5 a la 4. En diez fotos de 2018 hay entre 8,7 y 9,8 m entre muros y andenes de 1,5 a 2;
  // en los contornos del mapa caben 9,4.
  'via-1598011866': {
    entreMuros: 9.4,
    anden: 1.7,
    trazado: [
      // La esquina exacta de los datos: corrida, deja un hilo de bordillo atravesado en la boca de la Ermita.
      [-76.6033706, 2.4404895],
      [-76.6030802, 2.4413616],
    ],
  },
  // Carrera 7, de la calle 3 a la 4. OpenStreetMap la tiene en obra, pero ya pasan carros, según Alejandro
  // (30-dic-2026). Van hacia el sur, como en el resto de la carrera, y salen por la calle 4.
  // Entre los contornos del mapa hay de 8,3 a 10,7 m. El eje sigue al teatro, y lo que falta sale de la acera occidental.
  'via-1473865885': {
    entreMuros: 9.4,
    anden: 1.9,
    transito: { sentido: 'ida', velocidad: 6.9 },
    trazado: [
      [-76.6062749, 2.443317],
      [-76.6064503, 2.4428259],
      [-76.6065815, 2.4424616],
    ],
  },
  // Calle 3, de la carrera 7 a la 6. Es lo que cabe entre la Facultad de Artes y la acera de la biblioteca. En las
  // fotos de kaxtillo (2016) se ve una calzada de dos carros. El teatro queda 2 m más atrás.
  'via-36979218-teatro': {
    entreMuros: 9.4,
    anden: 1.6,
    trazado: [
      [-76.6062681, 2.4433094],
      [-76.6061661, 2.443289],
      [-76.6054558, 2.443071],
      [-76.6053993, 2.4430563],
    ],
  },
  // Calle 3, de la carrera 5 a la 4, por el Acueducto. En fotos de 2008 a 2020 se ven unos 9,5 m entre muros, con
  // ±1; los contornos del mapa dejan de 11 a 12, y aquí no se corren las casas hacia la calle.
  'via-36979218-acueducto': {
    entreMuros: 11,
    anden: 2.2,
    trazado: [
      [-76.6045191, 2.4427655],
      [-76.6036523, 2.4425033],
    ],
  },
  // Calle 3, de la carrera 4 a la 3, por el Palacio Nacional. En las fotos hay unos 10 m entre muros, con ±1. El eje
  // va paralelo al Palacio, y sus gradas ocupan el andén.
  'via-36979218': {
    entreMuros: 10,
    anden: 2,
    trazado: [
      [-76.6036497, 2.4425118],
      [-76.6036203, 2.4425057],
      [-76.6028244, 2.4422461],
      [-76.6027819, 2.4422287],
    ],
  },
  // Carrera 11, la diagonal de la calle 5 a la 4. En fotos de kaxtillo (2016) pasa un carro junto a una fila de
  // parqueados: unos 6,9 m de calzada, con ±10 %. En el mapa quedan de 5 a 6,7 m entre casas: se corren las dos aceras.
  'via-713160687': {
    entreMuros: 9.2,
    anden: 1.2,
    trazado: [
      [-76.6109536, 2.443208],
      [-76.6100432, 2.4436228],
    ],
  },
  // Carrera 7, de la calle 5 a la 7
  'via-673991258': {
    entreMuros: 12.4,
    anden: 2,
    trazado: [
      [-76.6068997, 2.4415866],
      [-76.6072324, 2.4407242],
      [-76.607515, 2.4399721],
    ],
  },
  // Carrera 6, de la calle 4 a la 3
  'via-172705877': {
    entreMuros: 11.8,
    anden: 2,
    trazado: [
      [-76.605692, 2.4422032],
      [-76.6054043, 2.4430566],
    ],
  },
  // Carrera 6, de la calle 6 a la 5
  'via-673991257': {
    entreMuros: 10.8,
    anden: 2,
    trazado: [
      [-76.6066255, 2.4396613],
      [-76.6063299, 2.4404424],
      [-76.6060152, 2.4413227],
    ],
  },
};

export const calles: Readonly<Record<string, Partial<Via>>> = {
  ...Object.fromEntries(
    Object.entries(cuadras).map(([id, { entreMuros, anden, peatonal, transito, trazado }]) => [
      id,
      {
        ancho: entreMuros - anden * 2,
        ...(peatonal && { superficie: 'piedra' as const }),
        ...(transito && { transito }),
        ...(trazado && { trazado }),
      },
    ]),
  ),
  // Calle 5, de la carrera 3 a la 2: la subida de la Ermita es solo para caminar, según Alejandro
  // (29-dic-2026). La piedra va hundida entre sus dos andenes: la pone `ermita.ts`.
  'via-566815061': { superficie: 'piedra' },
  // Entrada de carros a un lote de la calle 5 que hoy tapa el edificio de la esquina: sin su primer tramo,
  // que partía el andén.
  'via-746033720': {
    trazado: [
      [-76.6040866, 2.4408186],
      [-76.6040759, 2.4408374],
      [-76.6040584, 2.4408427],
      [-76.6039351, 2.4408039],
      [-76.6039096, 2.4408065],
      [-76.6038962, 2.4408199],
      [-76.603801, 2.4410357],
    ],
  },
};

/**
 * Por donde OpenStreetMap deja pasar carros y hoy solo se camina, según Alejandro (29-dic-2026):
 * la subida de la Ermita, por la calle 5 de la carrera 3 a la 2.
 */
const SOLO_A_PIE = new Set(['via-566815061']);

export const sinCarros = (vias: readonly Via[]): Via[] =>
  vias.map((via) => {
    if (!SOLO_A_PIE.has(via.id)) return via;
    const { transito: _, ...resto } = via;
    return resto;
  });

/** La entrada del parqueadero de la calle 5: hoy queda bajo la casa roja, y su rampa partía el andén. */
const BAJO_UNA_CASA = new Set(['via-712155050', 'via-712155051']);

/** El sendero del Puente de la Custodia: ahora lo dibujan el puente y sus dos entradas. */
const BAJO_UN_PUENTE = new Set(['via-201169459', 'via-201169460']);

/** El pasillo del parqueadero del Anarkos: lo dibuja el lote entero, con sus dos entradas. */
const EN_UN_PARQUEADERO = new Set(['via-1382379400']);

const TAPADAS = [BAJO_UNA_CASA, BAJO_UN_PUENTE, EN_UN_PARQUEADERO];

export const sinTapadas = (vias: readonly Via[]): Via[] =>
  vias.filter(({ id }) => !TAPADAS.some((tapadas) => tapadas.has(id)));

interface Corte {
  readonly en: Coordenada;
  /** Cuántos puntos del trazado quedan antes. */
  readonly tras: number;
  /** El id de lo que queda antes. Lo demás conserva el suyo. */
  readonly antes: string;
}

/** Vías que OpenStreetMap lleva con un solo ancho por donde aquí cambia. Los cortes van en el orden del trazado. */
const CORTES: Readonly<Record<string, readonly Corte[]>> = {
  // La carrera 4, en la calle 4: solo de ahí a la calle 5 está medida.
  'via-673991134': [{ en: [-76.6039544, 2.4416353], tras: 6, antes: 'via-673991134-norte' }],
  // La calle 3, en las carreras 7, 6, 5 y 4.
  'via-36979218': [
    { en: [-76.6062681, 2.4433094], tras: 5, antes: 'via-36979218-occidente' },
    { en: [-76.6053993, 2.4430563], tras: 7, antes: 'via-36979218-teatro' },
    { en: [-76.6045148, 2.442778], tras: 8, antes: 'via-36979218-mosquera' },
    { en: [-76.6036497, 2.4425118], tras: 9, antes: 'via-36979218-acueducto' },
  ],
  // El camino que sube entre la biblioteca y el museo, hasta donde terminan los dos.
  'via-32405492': [{ en: [-76.6052308, 2.443529], tras: 1, antes: 'via-32405492-plazoleta' }],
};

/** Hay que cortarlas antes de ponerles su ancho. */
export const porCuadras = (vias: readonly Via[]): Via[] =>
  vias.flatMap((via) => {
    const cortes = CORTES[via.id] ?? [];
    /** Lo que hay entre dos cortes, con el sitio de los dos. */
    const tramo = (desde: Corte | undefined, hasta: Corte | undefined) => [
      ...(desde ? [desde.en] : []),
      ...via.trazado
        .slice(desde?.tras ?? 0, hasta?.tras)
        .filter(([lon, lat]) => lon !== desde?.en[0] || lat !== desde.en[1]),
      ...(hasta ? [hasta.en] : []),
    ];
    return [
      ...cortes.map((corte, i) => ({
        ...via,
        id: corte.antes,
        trazado: tramo(cortes[i - 1], corte),
      })),
      { ...via, trazado: tramo(cortes.at(-1), undefined) },
    ];
  });

/** Las cuadras de muro a muro. Una partida por `enderezarCalles` sigue siendo la misma cuadra. */
export const franjasDe = (vias: readonly Via[]) =>
  vias.flatMap(({ id, trazado }) => {
    const cuadra = cuadras[id.replace(/\/\d+$/, '')];
    return cuadra ? [{ id, trazado, ancho: cuadra.entreMuros }] : [];
  });

/** Metros que el andén sigue por debajo de los muros: donde una casa queda más atrás, o el eje se corrió, no falta piso. */
const BAJO_EL_MURO = 2.5;

/** Metros que se pasa de cada punta: así dos cuadras que casi siguen derecho no dejan una rendija. */
const TRASLAPO = 0.4;

/** Los andenes de esas cuadras, con las hiladas de losa a lo largo de la calle, como en la foto. */
export function andenesDe(vias: readonly Via[]): Suelo[] {
  const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
  return franjasDe(vias).flatMap(({ id, trazado, ancho }) =>
    engrosar([alargar(trazado.map(aMetros), TRASLAPO)], ancho + BAJO_EL_MURO * 2, 'rectas').map(
      (anillo) => ({
        id: `anden-${id}`,
        superficie: 'anden' as const,
        contorno: anillo.map(aCoordenada),
        dibujo: { cual: 'losa', eje: trazado },
      }),
    ),
  );
}

function alargar(linea: readonly Punto[], metros: number): Punto[] {
  const correr = (punta: Punto, vecino: Punto) => {
    const largo = Math.hypot(punta.x - vecino.x, punta.z - vecino.z) || 1;
    return {
      x: punta.x + ((punta.x - vecino.x) / largo) * metros,
      z: punta.z + ((punta.z - vecino.z) / largo) * metros,
    };
  };
  return linea.map((punto, i) => {
    const vecino = i === 0 ? linea[1] : i === linea.length - 1 ? linea[i - 1] : undefined;
    return vecino ? correr(punto, vecino) : punto;
  });
}
