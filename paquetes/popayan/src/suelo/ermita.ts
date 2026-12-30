import {
  type Coordenada,
  crearProyeccion,
  engrosar,
  type PuntaDeRampa,
  type Punto,
  type Rampa,
  type Suelo,
} from '@popatown/core';
import { EN } from '../oriente.ts';
import { ORIGEN } from '../origen.ts';
import { desdeElMuro } from './sitio.ts';

// La subida de la Ermita, según la ficha 12. En las fotos se cuentan las gradas y se ve qué va en cada
// sitio; las medidas son estimadas.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** Los cantos. A ojo: con el mortero dan, de lejos, el gris de las fotos. */
const PIEDRA = 0x6a6a67;
/** Medido en los píxeles de una foto de Jimmy Suárez Campo (2015), con sol de tarde. */
const GRADA = 0x6d6b66;
/** Las piedras de los muros, más oscuras que las del piso. A ojo, contando con la junta clara. */
const MURO = 0x5f5952;
/** Los ladrillos parados que rematan la grada más baja de la puerta. A ojo, en las mismas fotos. */
const LADRILLO = 0x867063;
/** La línea que sube por la calle: una junta más honda. Estimado. */
const LINEA = 0x4b473f;
/** Las lajas del paso inclinado. Estimado. */
const LAJA = 0x7d7a74;

// Las mismas esquinas del contorno de OpenStreetMap.
const NOROCCIDENTE: Coordenada = [-76.6027984, 2.4403085];
const frente = desdeElMuro(NOROCCIDENTE, [-76.6028268, 2.4401856], 1);
const costado = desdeElMuro(NOROCCIDENTE, [-76.602482, 2.4402295], -1);

/** Metros sobre el parque: 7 gradas, el atrio y 3 gradas más arriba del pie de la subida. */
export const PISO_DE_LA_IGLESIA = 3.58;

/** Todo lo de aquí va en metros. Por el frente: de la puerta hacia la calle y del norte hacia el sur. */
const PUERTA = { huella: 0.35, alto: 0.16, descanso: 1, sur: 13 };
const ATRIO = { desde: 1.7, hasta: 11, sube: 0.45 };
const GRADAS = { cuantas: 7, huella: 0.33, alto: 0.175, sur: 10.2 };
/** La franja de lajas que cruza el atrio hacia las puertas. Se ve en la foto de 2015; el sitio es estimado. */
const LAJAS = { norte: 7, sur: 9.2 };
const PASO = { desde: 4.5, hasta: 13.2, norte: 10.6, sur: 12.6, pie: 1.44 };
const GRUESO_DEL_MURO = 0.4;
const ALTO_DEL_MURO = 0.5;
/** El del sur, frente a la casa cural, es más alto y lleva pilares que le salen por encima. */
const MURO_SUR = { alto: 0.9, pilar: 1.25, pilares: [2, 4.2, 6.4, 8.6, 10.8, 13] };
const PIE = ATRIO.hasta + GRADAS.huella * (GRADAS.cuantas - 1);
const ALTURA_DEL_ATRIO = PISO_DE_LA_IGLESIA - PUERTA.alto * 3;

/** Las esquinas de la iglesia no son rectas: sin esto queda una rendija junto a las gradas del costado. */
const SOLAPE = 0.1;

/** El borde norte se abre desde la esquina de la iglesia hasta la línea de las casas. */
const norteEn = (alejado: number) => (alejado / PIE) * 2.4;

const rampa = (desde: readonly [number, number], hasta: readonly [number, number]): Rampa => {
  const punta = ([alejado, altura]: readonly [number, number]): PuntaDeRampa => ({
    en: aCoordenada(frente(alejado, 0)),
    altura,
  });
  return { desde: punta(desde), hasta: punta(hasta) };
};
/** Sobre el atrio, que baja hacia la calle. */
const conElAtrio = (encima = 0) =>
  rampa(
    [ATRIO.desde, ALTURA_DEL_ATRIO + encima],
    [ATRIO.hasta, ALTURA_DEL_ATRIO - ATRIO.sube + encima],
  );
const alturaDelAtrio = (alejado: number) =>
  ALTURA_DEL_ATRIO - (ATRIO.sube * (alejado - ATRIO.desde)) / (ATRIO.hasta - ATRIO.desde);
const conElPaso = (encima = 0) =>
  rampa([PASO.desde, alturaDelAtrio(PASO.desde) + encima], [PASO.hasta, PASO.pie + encima]);
const conLasGradas = (encima: number) =>
  rampa(
    [ATRIO.hasta, alturaDelAtrio(ATRIO.hasta) + encima],
    [PIE, alturaDelAtrio(ATRIO.hasta) - GRADAS.alto * GRADAS.cuantas + encima],
  );

type Borde = number | ((alejado: number) => number);
const en = (borde: Borde, alejado: number) => (typeof borde === 'number' ? borde : borde(alejado));

/** Una franja del frente, entre dos distancias al muro y entre dos bordes. */
const franja = (
  id: string,
  [cerca, lejos]: readonly [number, number],
  [norte, sur]: readonly [Borde, Borde],
  resto: Partial<Pick<Suelo, 'superficie' | 'nivel' | 'cota' | 'color' | 'dibujo'>>,
): Suelo => ({
  id: `ermita-${id}`,
  superficie: 'piedra',
  contorno: [
    frente(cerca, en(norte, cerca)),
    frente(lejos, en(norte, lejos)),
    frente(lejos, en(sur, lejos)),
    frente(cerca, en(sur, cerca)),
  ].map(aCoordenada),
  ...resto,
});

const adentroDelMuro = (alejado: number) => norteEn(alejado) + GRUESO_DEL_MURO;
const empedrado = (eje: readonly Coordenada[]) => ({ cual: 'empedrado', eje });
const HACIA_LA_CALLE = [frente(0, 5), frente(20, 5)].map(aCoordenada);
/** Muro de la misma piedra redonda, pegada con mortero. */
const DE_PIEDRA = {
  color: MURO,
  dibujo: { ...empedrado(HACIA_LA_CALLE), costados: true },
} as const;

/** Los ladrillos van parados en el canto de la grada y de frente por encima. */
const SARDINEL = {
  color: LADRILLO,
  dibujo: { cual: 'ladrillito', eje: HACIA_LA_CALLE, costados: true },
} as const;

const calle = [EN.calle5k3, EN.calle5k2].map(aMetros);
const BAJO_EL_ANDEN = -0.15;
/** Entre bordillos: lo mismo que mide la calle en los datos. */
const ANCHO = 8;
/** Metros desde el eje de cada carrera donde empieza y donde termina la piedra. El final es estimado. */
const [TRAS_LA_CARRERA_3, ANTES_DE_LA_CARRERA_2] = [4, 3];

function empedrarCalle(): readonly Suelo[] {
  const [a, b] = calle;
  if (!a || !b) return [];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const enLaCalle = (metros: number) => ({
    x: a.x + ((b.x - a.x) * metros) / largo,
    z: a.z + ((b.z - a.z) * metros) / largo,
  });
  const eje = [enLaCalle(TRAS_LA_CARRERA_3), enLaCalle(largo - ANTES_DE_LA_CARRERA_2)];
  // Pegada al bordillo hasta donde se acaba el andén, y de ahí a la esquina del muro.
  const linea = [
    ...curva(enLaCalle(TRAS_LA_CARRERA_3), frente(19.2, 0.8)),
    frente(PIE + 0.4, norteEn(PIE)),
  ];
  const deLaCalle = { superficie: 'piedra', nivel: BAJO_EL_ANDEN } as const;
  const piedras = engrosar([eje], ANCHO, 'rectas').map(
    (anillo): Suelo => ({
      ...deLaCalle,
      id: 'ermita-calle',
      contorno: anillo.map(aCoordenada),
      color: PIEDRA,
      dibujo: empedrado(eje.map(aCoordenada)),
    }),
  );
  // Las dos bocas siguen siendo de los carros que cruzan. Sin esto quedarían a ras, como toda calle peatonal.
  const bocas = [
    [0, TRAS_LA_CARRERA_3],
    [largo - ANTES_DE_LA_CARRERA_2, largo],
  ].flatMap(([desde = 0, hasta = 0], i) =>
    engrosar([[enLaCalle(desde), enLaCalle(hasta)]], ANCHO, 'rectas').map(
      (anillo): Suelo => ({
        id: `ermita-boca-${i + 1}`,
        superficie: 'calzada',
        contorno: anillo.map(aCoordenada),
        nivel: BAJO_EL_ANDEN,
      }),
    ),
  );
  return [
    ...bocas,
    ...piedras,
    // Lo que queda entre las casas y las gradas. Estimado.
    franja('pie', [PIE - 1, 19], [1, 15.3], {
      ...deLaCalle,
      color: PIEDRA,
      dibujo: empedrado(eje.map(aCoordenada)),
    }),
    ...engrosar([linea], 0.12, 'rectas').map(
      (anillo): Suelo => ({
        ...deLaCalle,
        id: 'ermita-linea',
        contorno: anillo.map(aCoordenada),
        color: LINEA,
      }),
    ),
  ];
}

/** Sale derecho por la calle y se va corriendo hacia la esquina del muro, como en la foto. */
function curva(desde: Punto, hasta: Punto): readonly Punto[] {
  const [a, b] = calle;
  if (!a || !b) return [desde, hasta];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [x, z] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  const avance = (hasta.x - desde.x) * x + (hasta.z - desde.z) * z;
  const corrimiento = (hasta.z - desde.z) * x - (hasta.x - desde.x) * z;
  return Array.from({ length: 13 }, (_, i) => {
    const parte = i / 12;
    const lado = corrimiento * parte * parte * (3 - 2 * parte);
    return {
      x: desde.x + x * avance * parte - z * lado,
      z: desde.z + z * avance * parte + x * lado,
    };
  });
}

/** Las largas del costado norte, desde donde acaban las de la puerta. La calle sube junto a ellas y las va enterrando, de abajo hacia arriba. */
const DEL_COSTADO = { huella: 0.32, alto: 0.158, hasta: [36.1, 30, 24.5, 20.5] };
const LARGO_DEL_COSTADO = 36.1;
/**
 * Entre el muro y la primera grada queda un descanso empedrado. Se ve en una foto de 2025; mide a ojo un
 * metro junto al atrio y se va cerrando hacia arriba, para no salirse a la mitad de la calle.
 */
const descansoEn = (alOriente: number) => 0.95 - 0.65 * (alOriente / LARGO_DEL_COSTADO);

/** Una franja del costado: hasta dónde sale desde el descanso y hasta dónde llega hacia el oriente. */
const franjaDelCostado = (desde: number, sale: number, hasta: number) =>
  [
    costado(0, desde),
    costado(0, hasta),
    costado(descansoEn(hasta) + sale, hasta),
    costado(descansoEn(desde) + sale, desde),
  ].map(aCoordenada);

const ALTO_DEL_DESCANSO = PISO_DE_LA_IGLESIA - 0.05;
/** De la más baja a la más alta: cada una sigue por debajo de la siguiente y no quedan rendijas. */
const gradasDelCostado: readonly Suelo[] = [
  ...DEL_COSTADO.hasta
    .map(
      (hasta, i): Suelo => ({
        id: `ermita-costado-${i + 1}`,
        superficie: 'piedra',
        contorno: franjaDelCostado(-ATRIO.desde, DEL_COSTADO.huella * (i + 1), hasta),
        cota: ALTO_DEL_DESCANSO - DEL_COSTADO.alto * (i + 1),
        color: GRADA,
      }),
    )
    .toReversed(),
  {
    id: 'ermita-descanso-del-costado',
    superficie: 'piedra',
    contorno: franjaDelCostado(0, 0, LARGO_DEL_COSTADO),
    cota: ALTO_DEL_DESCANSO,
    color: PIEDRA,
    dibujo: empedrado([costado(0, 0), costado(0, LARGO_DEL_COSTADO)].map(aCoordenada)),
  },
];

const gradasDelFrente = Array.from({ length: GRADAS.cuantas - 1 }, (_, i) =>
  franja(
    `grada-${i + 1}`,
    [ATRIO.hasta + i * GRADAS.huella, ATRIO.hasta + (i + 1) * GRADAS.huella],
    [adentroDelMuro, GRADAS.sur],
    { cota: alturaDelAtrio(ATRIO.hasta) - GRADAS.alto * (i + 1), color: GRADA },
  ),
);

const muro = (
  id: string,
  tramo: readonly [number, number],
  bordes: readonly [Borde, Borde],
  cota: Rampa,
) => franja(`muro-${id}`, tramo, bordes, { cota, ...DE_PIEDRA });

/** Los pilares bajos donde arrancan los dos muros de las gradas. */
const pilar = (id: string, norte: number) =>
  franja(`pilar-${id}`, [PIE - 0.05, PIE + 0.45], [norte - 0.05, norte + 0.45], {
    cota: PASO.pie + 0.95,
    ...DE_PIEDRA,
  });

/** Donde se juntan el muro del norte, las gradas de la puerta y las del costado. En las fotos es el más alto. */
const pilarDeLaEsquina = franja('pilar-esquina', [1.25, 2], [-0.2, 0.55], {
  cota: PISO_DE_LA_IGLESIA + 0.4,
  ...DE_PIEDRA,
});

const pilaresDelSur = MURO_SUR.pilares.map((alejado, i) =>
  franja(
    `pilar-sur-${i + 1}`,
    [alejado - 0.25, alejado + 0.25],
    [PASO.sur - 0.06, PUERTA.sur + 0.06],
    {
      cota: alejado > PASO.desde ? conElPaso(MURO_SUR.pilar) : conElAtrio(MURO_SUR.pilar),
      ...DE_PIEDRA,
    },
  ),
);

/** Dos mojones de piedra con cabeza redonda, juntos al pie de las gradas. */
export const SITIOS_DE_LOS_MOJONES = [0.75, 1.3].map((alSur) =>
  aCoordenada(frente(PIE + 0.25, norteEn(PIE) + alSur)),
);

/** El farol negro que está sobre el muro del norte, junto a las gradas. */
export const SITIO_DEL_FAROL = aCoordenada(
  frente(ATRIO.hasta + 0.4, norteEn(ATRIO.hasta + 0.4) + GRUESO_DEL_MURO / 2),
);

const NORTE = [norteEn, adentroDelMuro] as const;
const CENTRO = [GRADAS.sur, PASO.norte] as const;
const SUR = [PASO.sur, PUERTA.sur] as const;
const piedra = { color: PIEDRA, dibujo: empedrado(HACIA_LA_CALLE) };

/** Donde dos se cruzan gana la última. `iglesia` es su contorno: la casa se para en esa zona. */
export const subidaDeLaErmita = (iglesia: readonly Coordenada[]): readonly Suelo[] => [
  ...empedrarCalle(),
  franja('atrio', [ATRIO.desde, ATRIO.hasta], [adentroDelMuro, GRADAS.sur], {
    ...piedra,
    cota: conElAtrio(),
  }),
  franja('atrio-sur', [ATRIO.desde, PASO.desde], [GRADAS.sur, PASO.sur], {
    ...piedra,
    cota: conElAtrio(),
  }),
  franja('lajas', [ATRIO.desde, ATRIO.hasta], [LAJAS.norte, LAJAS.sur], {
    cota: conElAtrio(),
    color: LAJA,
    dibujo: { cual: 'losa', eje: HACIA_LA_CALLE },
  }),
  ...gradasDelFrente,
  franja('paso', [PASO.desde, PASO.hasta], [PASO.norte, PASO.sur], {
    cota: conElPaso(),
    color: LAJA,
    dibujo: { cual: 'losa', eje: HACIA_LA_CALLE },
  }),
  muro('norte', [ATRIO.desde, ATRIO.hasta], NORTE, conElAtrio(ALTO_DEL_MURO)),
  muro('norte-gradas', [ATRIO.hasta, PIE], NORTE, conLasGradas(ALTO_DEL_MURO)),
  muro('centro', [PASO.desde, ATRIO.hasta], CENTRO, conElAtrio(ALTO_DEL_MURO)),
  muro('centro-gradas', [ATRIO.hasta, PIE], CENTRO, conLasGradas(ALTO_DEL_MURO)),
  muro('sur', [ATRIO.desde, PASO.desde], SUR, conElAtrio(MURO_SUR.alto)),
  muro('sur-paso', [PASO.desde, PASO.hasta], SUR, conElPaso(MURO_SUR.alto)),
  ...pilaresDelSur,
  pilar('norte', norteEn(PIE)),
  pilar('centro', GRADAS.sur),
  ...gradasDelCostado,
  ...[2, 1, 0].map((baja) =>
    franja(
      `puerta-${baja + 1}`,
      [0, PUERTA.descanso + PUERTA.huella * baja],
      [-SOLAPE, PUERTA.sur],
      {
        cota: PISO_DE_LA_IGLESIA - PUERTA.alto * baja,
        ...(baja === 2 ? SARDINEL : { color: GRADA }),
      },
    ),
  ),
  pilarDeLaEsquina,
  {
    id: 'ermita-piso',
    superficie: 'piedra',
    contorno: iglesia,
    cota: PISO_DE_LA_IGLESIA,
    color: GRADA,
  },
];
