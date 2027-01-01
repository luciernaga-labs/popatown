import { crearAzar, crearProyeccion, type DibujoPuesto, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { circulo, cuadro } from './baldosas.ts';
import { alMuro, type Calle, calle6, calle7, enLaCuadra } from './calles-6-y-7.ts';
import type { dibujos } from './dibujos.ts';
import { EN_LA_CALZADA, type EnLaCalle } from './pintura.ts';

// El piso de las calles 6 y 7, de la carrera 2 a la 11, como en fotos de Mapillary de kaxtillo (2016 y 2020),
// augusto_ibarra (2016) y paolaguzman (2021). Qué hay en cada cuadra es visto; el sitio exacto y las medidas son
// estimados. Donde no hay foto el andén queda liso y la calzada, normal: calle 6 entre las carreras 2 y 3, 4 y 5, 7 y 9
// y 10 y 11; calle 7 entre las carreras 6 y 9, y su acera norte entre la 2 y la 3.

const { aCoordenada } = crearProyeccion(ORIGEN);

/** Las cuadras se nombran por su carrera de menor número. Los metros se cuentan desde ella, hacia el occidente. */
type Carrera = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | '10A';
const CARRERAS: readonly Carrera[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, '10A'];
type Acera = 'norte' | 'sur';

function enCuadra(calle: Calle, carrera: Carrera) {
  const i = CARRERAS.indexOf(carrera);
  const [a, b, medidas] = [calle.esquinas[i], calle.esquinas[i + 1], calle.cuadras[i]];
  if (!a || !b || !medidas) throw new Error(`${calle.nombre} no tiene esa cuadra`);
  const nombre = `${calle.nombre.toLowerCase().replace(' ', '-')}-carrera-${carrera}`;
  const orilla = medidas.calzada / 2;
  const signo = { norte: 1, sur: -1 } as const;
  const poner = (puntas: readonly EnLaCalle[]) =>
    puntas.map(([avance, lado]) => aCoordenada(enLaCuadra(calle, i, avance, lado)));
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  return {
    nombre,
    largo,
    orilla,
    /** Lo que va del bordillo al muro. */
    hondo: alMuro(calle, i) - orilla,
    /** Metros a lo largo y metros al norte del eje. */
    enCalzada: poner,
    /** Metros a lo largo y metros del bordillo hacia las casas. */
    enAnden: (acera: Acera, puntas: readonly EnLaCalle[]) =>
      poner(puntas.map(([avance, adentro]) => [avance, (orilla + adentro) * signo[acera]])),
    /** El dibujo empieza en el bordillo: así su junta larga no queda en la mitad del andén. */
    eje: (acera: Acera, adentro = BORDILLO) =>
      poner([
        [0, (orilla + adentro) * signo[acera]],
        [largo, (orilla + adentro) * signo[acera]],
      ]),
  };
}
type EnCuadra = ReturnType<typeof enCuadra>;

/** Metros. Lo que ocupa el bordillo. */
const BORDILLO = 0.15;
/** Metros que el piso se mete por debajo de los muros, para no dejar rendijas. */
const BAJO_EL_MURO = 0.2;

// --- Los andenes ---

const CONCRETO = 0x918f88;
const LADRILLO_ROJIZO = 0x8a6658;
const BALDOSA_ROJIZA = 0x8d6e65;
const LADRILLO_AMARILLO = 0xa6966b;
const LOSA_GRIS = 0x8a8881;

interface Piso {
  readonly cual: keyof typeof dibujos;
  readonly color: number;
}
const concreto: Piso = { cual: 'concreto-con-juntas', color: CONCRETO };
const concretoRoto: Piso = { cual: 'concreto-roto', color: CONCRETO };
const losa: Piso = { cual: 'losa', color: LOSA_GRIS };
const ladrilloRojizo: Piso = { cual: 'ladrillito', color: LADRILLO_ROJIZO };

/** Una pieza de andén con dibujo, sobre esa acera. */
function solado(
  id: string,
  cuadra: EnCuadra,
  acera: Acera,
  { cual, color }: Piso,
  puntas: readonly EnLaCalle[],
): Suelo {
  const dibujo: DibujoPuesto = { cual, eje: cuadra.eje(acera) };
  return {
    id: `anden-${cuadra.nombre}-${id}`,
    superficie: 'anden',
    contorno: cuadra.enAnden(acera, puntas),
    color,
    dibujo,
  };
}

/** La acera completa de una cuadra, de esquina a esquina y del bordillo al muro. */
const acera = (calle: Calle, carrera: Carrera, cual: Acera, piso: Piso): Suelo => {
  const cuadra = enCuadra(calle, carrera);
  const ancho = cuadra.hondo + BAJO_EL_MURO;
  return solado(cual, cuadra, cual, piso, cuadro(0, 0, cuadra.largo, ancho));
};

/**
 * Metros que la plazoleta se mete más allá de la línea de las casas. Estimado: en las fotos se ve muy ancha, pero no hay
 * con qué medirla.
 */
export const FONDO_DE_LA_PLAZOLETA = 5;

/** Del bordillo para adentro: la franja de ladrillo amarillo, la losa gris y la baldosa rojiza. */
function plazoleta(): Suelo[] {
  const cuadra = enCuadra(calle7, 5);
  const fondo = cuadra.hondo + FONDO_DE_LA_PLAZOLETA;
  const franja = (id: string, piso: Piso, [a, b]: readonly [number, number]) =>
    solado(id, cuadra, 'norte', piso, cuadro(0, a, cuadra.largo, b - a));
  return [
    franja('ladrillo', { cual: 'ladrillito', color: LADRILLO_AMARILLO }, [0, 0.75]),
    franja('losa', losa, [0.75, 2.4]),
    franja('baldosa', { cual: 'baldosa-lisa', color: BALDOSA_ROJIZA }, [2.4, fondo]),
  ];
}

/** Hasta la reja del colegio, que no va paralela a la calle. */
function andenDelUlloa(): Suelo {
  const cuadra = enCuadra(calle7, 3);
  const reja = { en: [0, 86.6], hondo: [9.15, 6.85] } as const;
  return solado('norte', cuadra, 'norte', ladrilloRojizo, [
    [0, 0],
    [cuadra.largo, 0],
    [cuadra.largo, reja.hondo[1]],
    [reja.en[1], reja.hondo[1]],
    [reja.en[0], reja.hondo[0]],
  ]);
}

/** La entrada de un parqueadero: el andén baja en cemento hasta la calle y el bordillo se pierde. */
function rampa(id: string, cuadra: EnCuadra, acera: Acera, [a, b]: readonly [number, number]) {
  const cemento = { superficie: 'anden', color: 0xa19e95 } as const;
  const abre = 0.45;
  return [
    {
      id: `rampa-${cuadra.nombre}-${id}`,
      ...cemento,
      contorno: cuadra.enAnden(acera, [
        [a - abre, 0],
        [b + abre, 0],
        [b, cuadra.hondo + BAJO_EL_MURO],
        [a, cuadra.hondo + BAJO_EL_MURO],
      ]),
    },
    sobreElBordillo(`rampa-${cuadra.nombre}-${id}-bordillo`, cuadra, acera, [a, b], cemento.color),
  ];
}

/** Un pedazo de bordillo de otro color. Va apenas más alto: el gris se pone solo y le ganaría el sitio. */
const sobreElBordillo = (
  id: string,
  cuadra: EnCuadra,
  acera: Acera,
  [a, b]: readonly [number, number],
  color: number,
): Suelo => ({
  id,
  superficie: 'piedra',
  nivel: 0.01,
  contorno: cuadra.enAnden(acera, cuadro(a, 0.02, b - a, BORDILLO - 0.02)),
  color,
});

const TIERRA = 0x6a5c4a;

const de4a5 = enCuadra(calle7, 4);
const de9a10 = enCuadra(calle7, 9);

/** Después van los andenes de otras calles: en las esquinas mandan ellos. */
export const andenesDeLas6y7: readonly Suelo[] = [
  acera(calle6, 3, 'norte', concreto),
  acera(calle6, 3, 'sur', concreto),
  acera(calle6, 5, 'norte', losa),
  acera(calle6, 5, 'sur', losa),
  acera(calle6, 6, 'norte', losa),
  acera(calle6, 6, 'sur', losa),
  acera(calle6, 9, 'norte', concretoRoto),
  acera(calle6, 9, 'sur', concretoRoto),
  acera(calle7, 2, 'sur', concreto),
  andenDelUlloa(),
  acera(calle7, 3, 'sur', concreto),
  acera(calle7, 4, 'norte', losa),
  acera(calle7, 4, 'sur', concretoRoto),
  // El bordillo partido de la acera sur.
  ...[18, 52].map((avance, i) =>
    sobreElBordillo(
      `bordillo-partido-${i + 1}`,
      de4a5,
      'sur',
      [avance, avance + 0.6 + i * 0.2],
      TIERRA,
    ),
  ),
  ...plazoleta(),
  acera(calle7, 5, 'sur', concreto),
  acera(calle7, 9, 'norte', concretoRoto),
  acera(calle7, 9, 'sur', concretoRoto),
  // El tramo de ladrillo: en las fotos no se ve bien frente a cuál casa queda.
  solado(
    'ladrillo',
    de9a10,
    'norte',
    ladrilloRojizo,
    cuadro(63.4, 0, 16.3, de9a10.hondo + BAJO_EL_MURO),
  ),
  // El portón verde del norte queda en el hueco entre dos casas; el naranja del sur, por su orden entre ellas.
  ...rampa('norte', de9a10, 'norte', [52.1, 56.4]),
  ...rampa('sur', de9a10, 'sur', [53.5, 57.5]),
  acera(calle7, 10, 'norte', concreto),
  acera(calle7, 10, 'sur', concreto),
  acera(calle7, '10A', 'norte', concreto),
  acera(calle7, '10A', 'sur', concreto),
];

// --- La calzada ---

const HIERRO = 0x4b4a47;
const CEMENTO = 0x85837c;
const ASFALTO_NUEVO = 0x4f4f4b;

const enLaCalzada = (
  id: string,
  { nombre, enCalzada }: EnCuadra,
  puntas: readonly EnLaCalle[],
  resto: Pick<Suelo, 'color' | 'dibujo'>,
): Suelo => ({ id: `${id}-${nombre}`, ...EN_LA_CALZADA, contorno: enCalzada(puntas), ...resto });

/** Un borde quebrado, como el de un hueco o un remiendo hecho a mano. */
function quebrado(
  semilla: string,
  [x, z]: EnLaCalle,
  [largo, ancho]: readonly [number, number],
  puntas: number,
): EnLaCalle[] {
  const azar = crearAzar(7, 'hueco', semilla);
  return circulo([0, 0], 1, puntas).map(([a, b]) => {
    const radio = 0.72 + azar() * 0.5;
    return [x + (a * radio * largo) / 2, z + (b * radio * ancho) / 2];
  });
}

/** El asfalto perdido. Con `tierra`, lo que se asoma en el fondo. */
function hueco(
  cual: number,
  cuadra: EnCuadra,
  en: EnLaCalle,
  [largo, ancho]: readonly [number, number],
  tierra?: 'con tierra',
): Suelo[] {
  const borde = (id: string, parte: number, puntas: number, color: number) =>
    enLaCalzada(
      `hueco-${cual}${id}`,
      cuadra,
      quebrado(`${cuadra.nombre} ${cual}`, en, [largo * parte, ancho * parte], puntas),
      { color },
    );
  return [borde('', 1, 7, 0x55524c), ...(tierra ? [borde('-tierra', 0.66, 5, TIERRA)] : [])];
}

const remiendo = (
  cual: number,
  cuadra: EnCuadra,
  en: EnLaCalle,
  [largo, ancho]: readonly [number, number],
) =>
  enLaCalzada(
    `remiendo-${cual}`,
    cuadra,
    cuadro(en[0] - largo / 2, en[1] - ancho / 2, largo, ancho),
    { color: ASFALTO_NUEVO },
  );

const tapa = (cual: number, cuadra: EnCuadra, en: EnLaCalle, radio: number) =>
  enLaCalzada(`tapa-${cual}`, cuadra, circulo(en, radio, 8), { color: HIERRO });

/** La reja por donde se va el agua, contra el bordillo. */
function sumidero(cuadra: EnCuadra, acera: Acera, avance: number): Suelo[] {
  const lado = acera === 'norte' ? 1 : -1;
  const contra = (a: number, b: number, largo: number, ancho: number) =>
    cuadro(avance + a, lado * (cuadra.orilla - b), largo, -lado * ancho);
  return [
    enLaCalzada('sumidero-marco', cuadra, contra(0, 0.02, 1, 0.5), { color: CEMENTO }),
    ...Array.from({ length: 3 }, (_, i) =>
      enLaCalzada(`sumidero-ranura-${i + 1}`, cuadra, contra(0.14 + i * 0.28, 0.1, 0.16, 0.34), {
        color: 0x1c1c1d,
      }),
    ),
  ];
}

/**
 * El resalto y la cebra frente al Ulloa, en la mitad de la cuadra: el sitio es estimado. El resalto va pintado y no
 * sube: sus dos faldas son más oscuras que el lomo.
 */
function pasoDelUlloa(): Suelo[] {
  const cuadra = enCuadra(calle7, 3);
  const medio = cuadra.orilla - 0.25;
  const atravesado = (desde: number, largo: number) => cuadro(desde, -medio, largo, medio * 2);
  const eje = cuadra.enCalzada([
    [51.2, -medio],
    [51.2, medio],
  ]);
  return [
    enLaCalzada('cebra-borrada', cuadra, atravesado(50, 2.4), {
      dibujo: { cual: 'cebra-borrada', eje },
    }),
    ...[0x45443f, 0x85837a, 0x45443f].map((color, i) =>
      enLaCalzada(`resalto-${i + 1}`, cuadra, atravesado(54 + i * 0.45, 0.45), { color }),
    ),
  ];
}

const calle6De3a4 = enCuadra(calle6, 3);
const calle6De9a10 = enCuadra(calle6, 9);
const de2a3 = enCuadra(calle7, 2);
const de3a4 = enCuadra(calle7, 3);
const de5a6 = enCuadra(calle7, 5);
const de10a10A = enCuadra(calle7, 10);
const de10Aa11 = enCuadra(calle7, '10A');

/** La raya amarilla del costado sur. En las fotos se ven marcas amarillas, pero no su forma completa. */
const rayaAmarilla = (cuadra: EnCuadra, desde: number, largo: number) =>
  enLaCalzada('raya-amarilla', cuadra, cuadro(desde, 0.35 - cuadra.orilla, largo, 0.12), {
    dibujo: {
      cual: 'pintura-amarilla',
      eje: cuadra.enCalzada([
        [desde, 0.41 - cuadra.orilla],
        [desde + largo, 0.41 - cuadra.orilla],
      ]),
    },
  });

export const calzadaDeLas6y7: readonly Suelo[] = [
  ...sumidero(calle6De3a4, 'norte', 6),
  // El parche redondo que quedó levantado.
  enLaCalzada('parche-redondo', calle6De9a10, circulo([38, 0.5], 1, 10), {
    color: ASFALTO_NUEVO,
  }),
  // Tierra y basura contra el bordillo: aquí solo la tierra.
  ...[14, 37, 66].map((avance, i) =>
    enLaCalzada(
      `tierra-${i + 1}`,
      de2a3,
      quebrado(`tierra ${i}`, [avance, 0.3 - de2a3.orilla], [3.6 + i * 0.8, 0.5], 6),
      { color: TIERRA },
    ),
  ),
  tapa(1, de2a3, [101, 0.8], 0.45),
  ...hueco(1, de3a4, [22, 1.5], [1.1, 0.8], 'con tierra'),
  ...hueco(2, de3a4, [35.5, -1.1], [1.5, 0.9], 'con tierra'),
  ...hueco(3, de3a4, [68, 0.9], [0.9, 0.7]),
  ...hueco(4, de3a4, [81, -1.7], [1.3, 1], 'con tierra'),
  ...pasoDelUlloa(),
  ...hueco(1, de5a6, [8.5, 1.2], [1.2, 0.9]),
  ...hueco(2, de5a6, [12, -1.3], [0.9, 0.7]),
  ...hueco(3, de5a6, [17.5, 0.4], [1.4, 0.8], 'con tierra'),
  rayaAmarilla(de5a6, 8, 30),
  tapa(1, de9a10, [100.5, 0.7], 0.34),
  tapa(2, de9a10, [104, -0.9], 0.34),
  // La esquina nororiental de la carrera 10.
  ...sumidero(de9a10, 'norte', 95),
  tapa(1, de10a10A, [88, 0.4], 0.45),
  remiendo(1, de10Aa11, [60, 0.9], [3, 1.6]),
  remiendo(2, de10Aa11, [64.5, -1], [2.2, 2]),
];
