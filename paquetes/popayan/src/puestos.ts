import {
  type Ambulante,
  type Ciudad,
  type Venta as Compras,
  type Coordenada,
  crearProyeccion,
  type FuenteDeHumo,
  type Negocio,
  type Objeto,
  type Paso,
  type Puesto,
  ponerEn,
} from '@popatown/core';
import { ALTO_BUTACO } from './objetos/carros.ts';
import { ALTO_BRASA } from './objetos/chuzos.ts';
import { ALTOS } from './objetos/puestos.ts';
import { ORIGEN } from './origen.ts';

/**
 * Los puestos de un día normal hacia las 4 p. m. La silla y el maíz parten de un plano de 2022; los
 * demás, de fotos del 29 de diciembre de 2026. La zona de cada uno sale de las fotos; el punto exacto,
 * los clientes y las rutinas son estimados. Se miden desde el parque y no desde las casas.
 */
const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
/** Un sitio medido desde el pie de un objeto: a la derecha de quien mira el frente, y hacia el frente. */
const junto = ({ en, giro }: Objeto, desde: readonly [x: number, z: number]): Coordenada =>
  aCoordenada(ponerEn(aMetros(en), giro, desde));

/** Las horas son supuestas: solo se sabe a qué hora abren los chuzos. */
const DE_VENTA: Negocio = {
  abre: 8.5,
  cierra: 18.5,
  domingos: { abre: 9.5, cierra: 17.5 },
};
/** Cuáles descansan y a qué horas van los demás en domingos y festivos también es supuesto. */
const ENTRE_SEMANA: Negocio = { ...DE_VENTA, domingos: false };

const silla: Objeto = {
  id: 'lustrabotas-1',
  modelo: 'silla-lustrabotas',
  en: aCoordenada({ x: 15.55, z: 1.15 }),
  giro: 199.8,
  negocio: 'lustrabotas',
};
const maiz: Objeto = {
  id: 'maiz-1',
  modelo: 'puesto-maiz',
  en: aCoordenada({ x: 10.2, z: 19.6 }),
  giro: 19.8,
  negocio: 'maiz',
};

const paso = (movimiento: Paso['movimiento'], segundos: number): Paso => ({ movimiento, segundos });

const oficios: readonly Puesto[] = [
  {
    id: 'lustra',
    personaje: 'lustrabotas',
    en: junto(silla, [0, 1.12]),
    giro: 19.8,
    asiento: ALTOS.lustrador,
    rutina: [paso('frotar', 9), paso('esperar', 3), paso('frotar', 7), paso('preparar', 4)],
    grupo: 'lustrada',
    negocio: 'lustrabotas',
    atiende: true,
  },
  {
    id: 'se-hace-lustrar',
    personaje: 'mayor',
    en: junto(silla, [0, 0.1]),
    giro: 199.8,
    asiento: ALTOS.cliente,
    grupo: 'lustrada',
    negocio: 'lustrabotas',
  },
  {
    id: 'vende-maiz',
    personaje: 'vendedora-de-maiz',
    en: junto(maiz, [0, 0]),
    giro: 19.8,
    asiento: ALTOS.maiz,
    rutina: [paso('esperar', 14), paso('preparar', 4), paso('entregar', 4)],
    negocio: 'maiz',
    atiende: true,
  },
];

type EnElCarro = readonly [x: number, z: number];
interface Venta {
  readonly id: string;
  readonly modelo: string;
  readonly x: number;
  readonly z: number;
  /** Hacia dónde quedan los clientes, en grados. */
  readonly giro: number;
  readonly vende: {
    readonly personaje: string;
    /** Metros desde el centro del carro. Si falta, va detrás. */
    readonly en?: EnElCarro;
    /** El modelo del butaco, si está sentado. */
    readonly butaco?: string;
    readonly rutina?: readonly Paso[];
  };
  /** Quien le conversa desde otro butaco. */
  readonly acompana?: {
    readonly personaje: string;
    readonly en: EnElCarro;
    readonly butaco: string;
  };
  /** Miran al carro y conversan entre ellos. */
  readonly clientes: readonly (readonly [personaje: string, en: EnElCarro])[];
  /** Si falta, las de casi todos. */
  readonly horas?: Negocio;
}

const ATENDER = [paso('esperar', 9), paso('preparar', 7), paso('entregar', 3)];

const ventas: readonly Venta[] = [
  {
    id: 'obleas-1',
    modelo: 'obleas-azul',
    x: -14.2,
    z: -48.2,
    giro: 330,
    vende: { personaje: 'vendedor', rutina: ATENDER },
    clientes: [
      ['estudiante', [-0.6, 0.9]],
      ['hombre-jean', [0.15, 0.95]],
      ['nina', [0.65, 1.05]],
      ['mujer-jean', [1.25, 1.1]],
    ],
  },
  {
    id: 'raspados-1',
    modelo: 'triciclo-raspados',
    x: -24.6,
    z: -45.6,
    giro: 345,
    vende: {
      personaje: 'raspadero',
      rutina: [paso('esperar', 12), paso('girar', 10), paso('preparar', 5), paso('entregar', 4)],
    },
    // Los suyos van y vienen: están en `compras`.
    clientes: [],
  },
  {
    id: 'jugos-1',
    modelo: 'carro-verde',
    x: -19.4,
    z: -46.6,
    giro: 330,
    vende: { personaje: 'vendedora', rutina: ATENDER },
    clientes: [['estudiante', [-0.2, 0.9]]],
  },
  {
    id: 'obleas-2',
    modelo: 'obleas-acero',
    x: -40.2,
    z: -19.2,
    giro: 111,
    vende: {
      personaje: 'vendedora',
      en: [0.3, -0.75],
      butaco: 'butaco-gris',
      rutina: ATENDER,
    },
    acompana: { personaje: 'vendedor', en: [1.45, -0.55], butaco: 'butaco-blanco' },
    clientes: [
      ['hombre-jean', [-0.35, 0.9]],
      ['mujer-jean', [0.35, 0.95]],
    ],
  },
  {
    id: 'dulces-1',
    modelo: 'puesto-dulces',
    x: -30.4,
    z: -52.8,
    giro: 160,
    vende: { personaje: 'vendedora', rutina: ATENDER },
    clientes: [
      ['mujer-falda', [-0.6, 1.05]],
      ['nina', [0, 1.05]],
      ['mayor', [0.75, 1.1]],
    ],
  },
  // La caseta de periódicos, contra la Gobernación por la carrera 7. El sitio se vio en una foto; quien vende y
  // quien compra son supuestos.
  {
    id: 'periodicos-1',
    modelo: 'caseta-periodicos',
    x: -22.75,
    z: -73.2,
    giro: 287.7,
    vende: {
      personaje: 'vendedor',
      en: [2.45, 0.1],
      rutina: [paso('esperar', 14), paso('entregar', 3)],
    },
    clientes: [['mayor', [1.75, 0.85]]],
    horas: { abre: 6, cierra: 18 },
  },
  // Las sombrillas de colores entre el Palacio y la Torre.
  {
    id: 'sombrilla-1',
    modelo: 'puesto-verde',
    x: -56.8,
    z: 17.2,
    giro: 109,
    vende: { personaje: 'vendedor', rutina: ATENDER },
    clientes: [
      ['mujer-jean', [-0.4, 0.95]],
      ['hombre-jean', [0.3, 0.9]],
    ],
  },
  {
    id: 'sombrilla-2',
    modelo: 'puesto-rojo',
    x: -58.4,
    z: 21.4,
    giro: 109,
    vende: { personaje: 'vendedora', rutina: ATENDER },
    clientes: [
      ['mayor', [-0.35, 0.9]],
      ['mujer-falda', [0.35, 0.95]],
      ['estudiante', [1.05, 0.8]],
    ],
    horas: ENTRE_SEMANA,
  },
  {
    id: 'sombrilla-3',
    modelo: 'puesto-gajos',
    x: -54.2,
    z: 29.4,
    giro: 25,
    vende: { personaje: 'vendedor', en: [0, -0.75], butaco: 'butaco-gris', rutina: ATENDER },
    clientes: [
      ['estudiante', [-0.35, 0.9]],
      ['estudiante', [0.35, 0.95]],
      ['mujer-jean', [-1.05, 0.7]],
    ],
  },
  {
    id: 'sombrilla-4',
    modelo: 'puesto-azul',
    x: -49.6,
    z: 31.4,
    giro: 19,
    vende: { personaje: 'vendedora', rutina: ATENDER },
    clientes: [
      ['mujer-jean', [-0.3, 0.9]],
      ['nino', [0.3, 0.9]],
      ['hombre-jean', [0.95, 0.85]],
    ],
  },
  {
    id: 'sombrilla-5',
    modelo: 'puesto-rojo',
    x: -38.4,
    z: 35,
    giro: 19,
    vende: { personaje: 'vendedor', rutina: ATENDER },
    clientes: [
      ['mayor', [-0.35, 0.9]],
      ['mujer-falda', [0.35, 0.9]],
    ],
    horas: ENTRE_SEMANA,
  },
  {
    id: 'sombrilla-6',
    modelo: 'puesto-verde',
    x: -26.6,
    z: 39,
    giro: 19,
    vende: { personaje: 'vendedora', en: [0, -0.75], butaco: 'butaco-blanco', rutina: ATENDER },
    clientes: [
      ['hombre-jean', [-0.35, 0.95]],
      ['mujer-jean', [0.35, 0.9]],
    ],
  },
  {
    id: 'sombrilla-7',
    modelo: 'puesto-azul',
    x: -60,
    z: 25.6,
    giro: 80,
    vende: { personaje: 'vendedor', rutina: ATENDER },
    clientes: [
      ['mujer-jean', [-0.35, 0.95]],
      ['mayor', [0.35, 0.9]],
    ],
  },
  {
    id: 'sombrilla-8',
    modelo: 'puesto-gajos',
    x: -32.6,
    z: 37,
    giro: 19,
    vende: { personaje: 'vendedora', rutina: ATENDER },
    clientes: [
      ['estudiante', [-0.35, 0.9]],
      ['mujer-jean', [0.4, 0.95]],
    ],
    horas: ENTRE_SEMANA,
  },
  {
    id: 'sombrilla-9',
    modelo: 'puesto-rojo',
    x: -48.4,
    z: 24.4,
    giro: 275,
    vende: { personaje: 'vendedora', en: [0, -0.75], butaco: 'butaco-gris', rutina: ATENDER },
    clientes: [
      ['hombre-jean', [-0.35, 0.95]],
      ['mujer-falda', [0.35, 0.9]],
      ['nina', [0.95, 0.75]],
    ],
  },
];

const montar = ({ id, modelo, x, z, giro, vende, acompana, clientes }: Venta) => {
  const carro: Objeto = { id, modelo, en: aCoordenada({ x, z }), giro, negocio: id };
  const sentar = (quien: string, en: EnElCarro, butaco: string | undefined) =>
    butaco === undefined
      ? { en: junto(carro, en), butacos: [] }
      : {
          en: junto(carro, en),
          asiento: ALTO_BUTACO,
          butacos: [{ ...carro, id: `butaco-${quien}`, modelo: butaco, en: junto(carro, en) }],
        };
  const { butacos, ...sitio } = sentar(`vende-${id}`, vende.en ?? [0, -0.62], vende.butaco);
  const vendedor: Puesto = {
    id: `vende-${id}`,
    personaje: vende.personaje,
    ...sitio,
    giro,
    ...(vende.rutina ? { rutina: vende.rutina } : {}),
    ...(acompana ? { grupo: `venta-${id}` } : {}),
    negocio: id,
    atiende: true,
  };
  const compania = acompana ? sentar(`acompana-${id}`, acompana.en, acompana.butaco) : undefined;
  const gente: Puesto[] = clientes.map(([personaje, en], i) => ({
    id: `cliente-${id}-${i + 1}`,
    personaje,
    en: junto(carro, en),
    // Miran al centro del carro, no todos de frente.
    giro: (giro + 180 + (Math.atan2(en[0], en[1] + 0.6) * -180) / Math.PI + 360) % 360,
    grupo: `clientes-${id}`,
    negocio: id,
  }));
  if (acompana && compania) {
    const { butacos: _, ...suyo } = compania;
    gente.push({
      id: `acompana-${id}`,
      personaje: acompana.personaje,
      ...suyo,
      giro,
      grupo: `venta-${id}`,
      negocio: id,
      atiende: true,
    });
  }
  return {
    objetos: [carro, ...butacos, ...(compania?.butacos ?? [])],
    gente: [vendedor, ...gente],
  };
};

export const negocios: NonNullable<Ciudad['negocios']> = {
  // Alejandro contó que abre «casi a las 5», del lado de la Catedral. El cierre, el punto exacto y los
  // clientes son supuestos.
  chuzos: { abre: 17, cierra: 21 },
  lustrabotas: { abre: 7, cierra: 18, domingos: { abre: 8, cierra: 14 } },
  maiz: { abre: 8, cierra: 17.5 },
  tinto: { abre: 6, cierra: 19 },
  ...Object.fromEntries(ventas.map(({ id, horas = DE_VENTA }) => [id, horas])),
};

const asador: Objeto = {
  id: 'chuzos-asador',
  modelo: 'asador-chuzos',
  en: aCoordenada({ x: -21.6, z: 35.2 }),
  giro: 199,
  negocio: 'chuzos',
};
export const humo: readonly FuenteDeHumo[] = [
  {
    id: 'chuzos-humo',
    en: asador.en,
    altura: ALTO_BRASA + 0.1,
    radio: 0.3,
    negocio: 'chuzos',
  },
];
const chuzos = {
  objetos: [
    asador,
    { ...asador, id: 'chuzos-brasa', modelo: 'brasa-chuzos' },
    { ...asador, id: 'chuzos-mesa', modelo: 'mesa-chuzos', en: junto(asador, [-1.3, 0]) },
  ],
  gente: [
    {
      id: 'vende-chuzos',
      personaje: 'vendedora-de-chuzos',
      en: junto(asador, [0, -0.62]),
      giro: 199,
      rutina: [
        paso('voltear', 9),
        paso('abanicar', 6),
        paso('voltear', 5),
        paso('entregar', 3),
        paso('abanicar', 7),
        paso('esperar', 3),
      ],
      negocio: 'chuzos',
      atiende: true,
    },
    ...(
      [
        ['mujer-jean', [0.05, 1.15], 14],
        ['hombre-jean', [0.85, 1.05], -22],
      ] as const
    ).map(
      ([personaje, en, giro], i): Puesto => ({
        id: `cliente-chuzos-${i + 1}`,
        personaje,
        en: junto(asador, en),
        giro: 19 + giro,
        grupo: 'clientes-chuzos',
        negocio: 'chuzos',
      }),
    ),
  ] satisfies readonly Puesto[],
};

const montadas = [...ventas.map(montar), chuzos];
export const objetosDePuestos: readonly Objeto[] = [
  silla,
  maiz,
  ...montadas.flatMap(({ objetos }) => objetos),
];
export const puestos: readonly Puesto[] = [...oficios, ...montadas.flatMap(({ gente }) => gente)];

/** El vendedor de tinto. La foto lo muestra frente a la Gobernación; el recorrido es estimado. */
export const ambulantes: readonly Ambulante[] = [
  {
    id: 'vende-tinto',
    personaje: 'vendedora',
    modelo: 'carrito-tinto',
    desde: aCoordenada({ x: -5, z: -47.2 }),
    hasta: aCoordenada({ x: 18.5, z: -39.9 }),
    negocio: 'tinto',
  },
];

const en = (x: number, z: number): Coordenada => aCoordenada({ x, z });

/**
 * A quienes se les ve comprar. No hay video de cómo sirven: los gestos, los tiempos, la fila, cuántos llegan y
 * por dónde caminan son estimados. Los sabores son los de los frascos del triciclo.
 */
export const compras: readonly Compras[] = [
  {
    id: 'raspados',
    negocio: 'raspados-1',
    vende: 'vende-raspados-1',
    prepara: 'girar',
    vuelta: [
      en(-25.05, -46.5),
      en(-23.7, -48),
      en(-22, -49.4),
      en(-17, -49.8),
      en(-15.6, -50.4),
      en(-16.6, -51.2),
      en(-22, -51.6),
      en(-25.2, -51.8),
      en(-26.2, -50.8),
    ],
    fila: 3,
    clientes: [
      { personaje: 'nino', descansa: en(-19.2, -52.7) },
      { personaje: 'mujer-falda', descansa: en(-13.7, -51.2) },
      { personaje: 'estudiante', descansa: en(-17.5, -52.4) },
      { personaje: 'hombre-jean', descansa: en(-21, -52.8) },
    ],
    segundos: { prepara: 11, dura: 55 },
    lleva: { forma: 'colmado', vaso: 0xf4f4f0, contenido: [0xc8323c, 0xe07a2c, 0x7c3a78] },
  },
  {
    id: 'tintos',
    negocio: 'tinto',
    vende: 'vende-tinto',
    prepara: 'preparar',
    vuelta: [
      en(17.1, -39.3),
      en(16.6, -37.9),
      en(13, -38.3),
      en(9.5, -39.3),
      en(6.2, -40.3),
      en(4.9, -41.4),
      en(5.6, -42.5),
      en(7.3, -42.35),
    ],
    fila: 3,
    clientes: [
      { personaje: 'mayor', descansa: en(13.4, -36.8) },
      { personaje: 'hombre-jean', descansa: en(9.9, -38) },
      { personaje: 'mujer-jean', descansa: en(6.4, -39.1) },
    ],
    segundos: { prepara: 5, dura: 50 },
    lleva: { forma: 'raso', vaso: 0xf4f4f0, contenido: [0x2a160c] },
  },
];
