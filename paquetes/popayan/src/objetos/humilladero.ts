import {
  crearAzar,
  crearProyeccion,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
} from '@popatown/core';
import { faroles } from '../fachadas/adornos.ts';
import { ORIGEN } from '../origen.ts';
import {
  ANCHO_DE_LA_CUSTODIA,
  ANCHO_DEL_HUMILLADERO,
  ANCHO_DEL_RIO,
  ARCO_DE_LA_CUSTODIA,
  ARCOS,
  type Arco,
  CUSTODIA,
  type Eje,
  ESCALERA_ORIENTAL,
  type Escalera,
  formaDe,
  GRUESO_DE_LA_CUSTODIA,
  GRUESO_DEL_HUMILLADERO,
  HUMILLADERO,
  medirEje,
  RIO,
} from '../suelo/humilladero.ts';

// Los muros, arcos y barandas de los dos puentes. En las fotos de Wikimedia Commons (en CREDITOS.md) se ven los arcos
// de medio punto con su aro de ladrillo, las pilastras, la cornisa, la baranda de remate redondo y los faroles negros.
// Las medidas son estimadas, por comparación con la gente. Las piezas van en metros del mapa, desde el pie de cada
// objeto: así un pedazo casa con el siguiente aunque el puente doble.

const LADRILLO = 0xc3a287;
const ROJIZO = 0xa56d50;
const ARO = 0xad7a5d;
const CLARO = 0xd2b79c;
const SOMBRA_DEL_ARCO = 0xa98a72;

const { aCoordenada } = crearProyeccion(ORIGEN);
/** Con este giro, la x del modelo va al oriente y la z al sur, como en el mapa. */
const COMO_EL_MAPA = 180;
/** Metros que los muros siguen bajo tierra. */
const BAJO_TIERRA = 1.6;

/** Un pedazo de puente alrededor de un punto de su eje. */
function tallerDe(eje: Eje, centro: number) {
  const { en, quiebres } = medirEje(eje);
  const pie = en(centro);
  /** Metros a lo largo, metros al oriente del eje y altura sobre el parque. */
  const punto = (s: number, lado: number, y: number): Medida => {
    const { x, z } = en(s, lado);
    return [x - pie.x, y - pie.altura, z - pie.z];
  };
  const piso = (s: number) => en(s).altura;
  /** Un bloque que sigue el puente. Su alto se cuenta desde el piso, o desde el parque si es una altura fija. */
  const bloque = (
    [desde, hasta]: readonly [number, number],
    [oeste, este]: readonly [number, number],
    abajo: (s: number) => number,
    arriba: (s: number) => number,
    color: number,
  ): Pieza => ({
    forma: 'casco',
    cortes: [desde, ...quiebres.filter((s) => s > desde + 0.01 && s < hasta - 0.01), hasta].map(
      (s) => [
        punto(s, oeste, abajo(s)),
        punto(s, este, abajo(s)),
        punto(s, este, arriba(s)),
        punto(s, oeste, arriba(s)),
      ],
    ),
    color,
  });
  return { pie, punto, piso, bloque, quiebres };
}

type Taller = ReturnType<typeof tallerDe>;

const ALTO_DE_BARANDA = 0.86;
const REMATE = 0.2;

/** La cornisa y las dos barandas de un pedazo. */
function borde(
  { bloque, piso, punto, quiebres }: Taller,
  [desde, hasta]: readonly [number, number],
  ancho: number,
  grueso: number,
  fino: boolean,
): Pieza[] {
  const barandas = [-1, 1].flatMap((lado): Pieza[] => {
    const [adentro, afuera] = [(ancho / 2) * lado, (grueso / 2) * lado];
    const mitad = (adentro + afuera) / 2;
    const franja = [Math.min(adentro, afuera), Math.max(adentro, afuera)] as const;
    const cortes = [desde, ...quiebres.filter((s) => s > desde && s < hasta), hasta];
    return [
      bloque(
        [desde, hasta],
        franja,
        (s) => piso(s) - 0.4,
        (s) => piso(s) + ALTO_DE_BARANDA,
        LADRILLO,
      ),
      {
        forma: 'tubo',
        puntos: cortes.map((s) => [
          punto(s, mitad, piso(s) + ALTO_DE_BARANDA + 0.02),
          REMATE + 0.03,
        ]),
        lados: fino ? 8 : 4,
        color: CLARO,
      },
    ];
  });
  const sale = grueso / 2 + 0.16;
  return [
    ...barandas,
    bloque(
      [desde, hasta],
      [-sale, sale],
      (s) => piso(s) - 0.42,
      (s) => piso(s) - 0.2,
      CLARO,
    ),
  ];
}

/** Un tramo macizo. El zócalo rojizo solo sale por la punta que da a un arco: por la otra sigue el puente. */
function macizo(
  { bloque, piso }: Taller,
  [desde, hasta]: readonly [number, number],
  grueso: number,
  suelo: number,
  daA: { readonly antes?: boolean; readonly despues?: boolean } = {},
): Pieza[] {
  const medio = grueso / 2;
  return [
    bloque(
      [desde, hasta],
      [-medio, medio],
      () => suelo - BAJO_TIERRA,
      (s) => piso(s) - 0.05,
      LADRILLO,
    ),
    bloque(
      [desde - (daA.antes ? 0.06 : 0), hasta + (daA.despues ? 0.06 : 0)],
      [-medio - 0.07, medio + 0.07],
      () => suelo - BAJO_TIERRA,
      (s) => Math.min(suelo + 0.75, piso(s) - 0.45),
      ROJIZO,
    ),
  ];
}

/** El arco con sus dos caras, su bóveda y el aro de ladrillo. */
function arco(taller: Taller, eje: Eje, cual: Arco, grueso: number, dovelas: number): Pieza[] {
  const { punto, piso } = taller;
  const { centro, medio, sube, arranque } = formaDe(eje, cual);
  /** El borde del arco, o el de su aro si crece un poco. */
  const curva = (crece: number, lado: number) =>
    Array.from({ length: dovelas + 1 }, (_, i): Medida => {
      const angulo = Math.PI * (1 - i / dovelas);
      return punto(
        centro + Math.cos(angulo) * (medio + crece),
        lado,
        arranque + Math.sin(angulo) * (sube + crece),
      );
    });
  const caras = [-1, 1].flatMap((lado): Pieza[] => {
    const plano = (grueso / 2) * lado;
    const arriba = Array.from({ length: dovelas + 1 }, (_, i): Medida => {
      const s = centro + Math.cos(Math.PI * (1 - i / dovelas)) * medio;
      return punto(s, plano, piso(s) - 0.05);
    });
    return [
      { forma: 'lamina', filas: [curva(0, plano), arriba], color: LADRILLO },
      {
        forma: 'lamina',
        filas: [curva(-0.01, plano + 0.05 * lado), curva(0.38, plano + 0.05 * lado)],
        color: ARO,
      },
    ];
  });
  return [
    ...caras,
    {
      forma: 'lamina',
      filas: [curva(0, -grueso / 2 - 0.05), curva(0, grueso / 2 + 0.05)],
      color: SOMBRA_DEL_ARCO,
    },
  ];
}

const FAROL = 0.62;
/** La misma caja de los faroles de pared, parada sobre la baranda. */
export const farol = ([x, y, z]: Medida): Pieza[] => {
  const detalle = faroles([0], 0, FAROL);
  const piezas = detalle.tipo === 'adorno' ? detalle.piezas : [];
  return [
    {
      forma: 'torno',
      pie: [x, y, z],
      perfil: [
        [0.09, 0],
        [0.03, 0.12],
        [0.03, 0.55],
      ],
      lados: 5,
      color: 0x1d1d1f,
    },
    ...piezas.flatMap((pieza): Pieza[] =>
      pieza.forma === 'torno' ? [{ ...pieza, pie: [x, y + 0.5, z] }] : [],
    ),
  ];
};

interface Hechura {
  readonly eje: Eje;
  readonly ancho: number;
  readonly grueso: number;
}

/** Un arco con media pila a cada lado y, si las lleva, la pilastra que lo separa del siguiente. */
function pedazo(
  { eje, ancho, grueso }: Hechura,
  cual: Arco,
  adornos: { readonly pilastra: boolean; readonly farol: boolean },
) {
  const { enZ } = medirEje(eje);
  const [desde, hasta] = [enZ(cual.desde), enZ(cual.hasta)];
  const { centro, medio, arranque, suelo } = formaDe(eje, cual);
  const taller = tallerDe(eje, centro);
  const { bloque, piso, punto } = taller;
  const medir = (fino: boolean): Pieza[] => {
    const piezas = [
      ...macizo(taller, [desde, centro - medio], grueso, suelo, { despues: true }),
      ...macizo(taller, [centro + medio, hasta], grueso, suelo, { antes: true }),
      ...arco(taller, eje, cual, grueso, fino ? 14 : 7),
      ...borde(taller, [desde, hasta], ancho, grueso, fino),
    ];
    if (adornos.pilastra) {
      const sale = grueso / 2 + 0.2;
      const entre = [hasta - 0.5, hasta + 0.5] as const;
      piezas.push(
        bloque(
          entre,
          [-sale, sale],
          () => suelo - BAJO_TIERRA,
          (s) => piso(s) - 0.42,
          LADRILLO,
        ),
        bloque(
          entre,
          [-sale - 0.07, sale + 0.07],
          () => suelo - BAJO_TIERRA,
          () => suelo + 0.8,
          ROJIZO,
        ),
      );
      if (fino) {
        piezas.push(
          bloque(
            [entre[0] - 0.08, entre[1] + 0.08],
            [-sale - 0.08, sale + 0.08],
            () => arranque - 0.12,
            () => arranque + 0.12,
            CLARO,
          ),
        );
      }
    }
    if (fino) {
      // La imposta: de donde arranca el arco a cada lado.
      const sale = grueso / 2 + 0.08;
      for (const jamba of [
        [desde + 0.02, centro - medio + 0.08],
        [centro + medio - 0.08, hasta - 0.02],
      ] as const) {
        piezas.push(
          bloque(
            jamba,
            [-sale, sale],
            () => arranque - 0.1,
            () => arranque + 0.08,
            CLARO,
          ),
        );
      }
    }
    if (adornos.farol) {
      const lado = (ancho + grueso) / 4;
      for (const uno of [-lado, lado]) {
        piezas.push(...farol(punto(hasta - 0.3, uno, piso(hasta) + ALTO_DE_BARANDA + REMATE)));
      }
    }
    return piezas;
  };
  return {
    pie: taller.pie,
    modelo: { piezas: medir(true), lejos: [{ desde: 45, piezas: medir(false) }] },
  };
}

/** Metros que tapa la punta de la baranda. */
const SALE_EL_PILAR = 0.08;

/** Los extremos sin arco. */
function rampaDe({ eje, ancho, grueso }: Hechura, desde: number, hasta: number, suelo: number) {
  const taller = tallerDe(eje, (desde + hasta) / 2);
  const medir = (fino: boolean) => [
    ...macizo(taller, [desde, hasta], grueso, suelo),
    ...borde(taller, [desde, hasta], ancho, grueso, fino),
    // El pilar de la entrada.
    ...[-1, 1].map((lado) =>
      taller.bloque(
        desde === 0 ? [-SALE_EL_PILAR, 0.6] : [hasta - 0.6, hasta + SALE_EL_PILAR],
        lado < 0 ? [-grueso / 2 - 0.06, -ancho / 2 + 0.06] : [ancho / 2 - 0.06, grueso / 2 + 0.06],
        (s) => taller.piso(s) - 0.4,
        (s) => taller.piso(s) + 1.3,
        CLARO,
      ),
    ),
  ];
  return {
    pie: taller.pie,
    modelo: { piezas: medir(true), lejos: [{ desde: 45, piezas: medir(false) }] },
  };
}

const GRANDE: Hechura = {
  eje: HUMILLADERO,
  ancho: ANCHO_DEL_HUMILLADERO,
  grueso: GRUESO_DEL_HUMILLADERO,
};
const CHIQUITO: Hechura = {
  eje: CUSTODIA,
  ancho: ANCHO_DE_LA_CUSTODIA,
  grueso: GRUESO_DE_LA_CUSTODIA,
};

type Puesto = { readonly pie: { readonly x: number; readonly z: number }; readonly modelo: Modelo };

const pedazos: Readonly<Record<string, Puesto>> = (() => {
  const grande = medirEje(HUMILLADERO);
  const chico = medirEje(CUSTODIA);
  const [primero, ultimo] = [ARCOS[0], ARCOS.at(-1)];
  if (!primero || !ultimo) return {};
  return {
    'humilladero-entrada': rampaDe(GRANDE, 0, grande.enZ(primero.desde), -5.9),
    ...Object.fromEntries(
      ARCOS.map((cual, i) => [
        `humilladero-arco-${i + 1}`,
        pedazo(GRANDE, cual, { pilastra: true, farol: i % 2 === 0 }),
      ]),
    ),
    'humilladero-rampa': rampaDe(GRANDE, grande.enZ(ultimo.hasta), grande.largo, -6),
    'custodia-sur': rampaDe(CHIQUITO, 0, chico.enZ(ARCO_DE_LA_CUSTODIA.desde), -8.6),
    'custodia-arco': pedazo(CHIQUITO, ARCO_DE_LA_CUSTODIA, { pilastra: false, farol: false }),
    'custodia-norte': rampaDe(CHIQUITO, chico.enZ(ARCO_DE_LA_CUSTODIA.hasta), chico.largo, -8.6),
  };
})();

/** Metros desde la primera grada hacia atrás: ahí el piso todavía está a la altura del centro. */
const ATRAS = 0.4;

/** La baranda de ladrillo de una escalera. `lados` son los que la llevan: 1 es a la derecha de quien baja. */
function barandaDeEscalera(
  { desde, hasta, ancho, alturas }: Escalera,
  lados: readonly (1 | -1)[],
): Puesto {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  const u = [(hasta[0] - desde[0]) / largo, (hasta[1] - desde[1]) / largo] as const;
  const en = (avance: number, lejos: number, y: number): Medida => [
    u[0] * (avance + ATRAS) - u[1] * lejos,
    y,
    u[1] * (avance + ATRAS) + u[0] * lejos,
  ];
  const baja = (avance: number) => ((alturas[1] - alturas[0]) * avance) / largo;
  const piezas = lados.flatMap((lado): Pieza[] => {
    // Un poco metida en las gradas: a ras, las dos caras parpadean.
    const [a, b] = [(ancho / 2 - 0.03) * lado, (ancho / 2 + 0.36) * lado];
    /** El machón tapa la punta cortada de la baranda. */
    const machon = (desde: number, hasta: number, piso: number): Pieza => ({
      forma: 'casco',
      cortes: [desde, hasta].map((avance) => [
        en(avance, a - 0.05 * lado, alturas[1] - 0.8),
        en(avance, b + 0.05 * lado, alturas[1] - 0.8),
        en(avance, b + 0.05 * lado, piso + 1.05),
        en(avance, a - 0.05 * lado, piso + 1.05),
      ]),
      color: CLARO,
    });
    const corte = (avance: number): Medida[] => [
      en(avance, a, alturas[1] - 0.8),
      en(avance, b, alturas[1] - 0.8),
      en(avance, b, baja(avance) + 0.72),
      en(avance, a, baja(avance) + 0.72),
    ];
    return [
      { forma: 'casco', cortes: [corte(0), corte(largo)], color: LADRILLO },
      {
        forma: 'tubo',
        puntos: [0, largo].map((avance) => [en(avance, (a + b) / 2, baja(avance) + 0.76), 0.22]),
        lados: 8,
        color: CLARO,
      },
      machon(-0.2, 0.3, 0),
      machon(largo - 0.3, largo + 0.2, alturas[1]),
    ];
  });
  return { pie: { x: desde[0] - u[0] * ATRAS, z: desde[1] - u[1] * ATRAS }, modelo: { piezas } };
}

const barandas: Readonly<Record<string, Puesto>> = {
  // Por el otro lado va pegada al muro.
  'baranda-escalera-oriental': barandaDeEscalera(ESCALERA_ORIENTAL, [-1]),
};

/** Una piedra de río, medio hundida. */
const piedra = (lados: number): Pieza => ({
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: [
    [0.62, -0.3],
    [0.7, 0.05],
    [0.45, 0.3],
    [0, 0.38],
  ],
  lados,
  color: 0x77746b,
});

export const modelosDelHumilladero: Readonly<Record<string, Modelo>> = {
  ...Object.fromEntries(
    Object.entries({ ...pedazos, ...barandas }).map(([id, { modelo }]) => [id, modelo]),
  ),
  'piedra-de-rio': { piezas: [piedra(7)], lejos: [{ desde: 25, piezas: [piedra(4)] }] },
};

/** Piedras y matas a lo largo del río. Dónde queda cada una es estimado. */
const orillas = RIO.slice(1).flatMap(([x1, z1], i): Objeto[] => {
  const [x0, z0] = RIO[i] ?? [x1, z1];
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const u = { x: (x1 - x0) / largo, z: (z1 - z0) / largo };
  const azar = crearAzar(1, 'orillas', String(i));
  return Array.from({ length: Math.round(largo / 1.6) }, (_, k): Objeto => {
    const esMata = k % 2 === 0;
    const lado = (azar() < 0.5 ? -1 : 1) * (ANCHO_DEL_RIO / 2 + 0.9 + azar() * 0.6);
    const avance = azar() * largo;
    return {
      id: `molino-orilla-${i + 1}-${k + 1}`,
      modelo: esMata ? 'mata' : 'piedra-de-rio',
      en: aCoordenada({
        x: x0 + u.x * avance - u.z * lado,
        z: z0 + u.z * avance + u.x * lado,
      }),
      giro: azar() * 360,
    };
  });
});

const MATAS_DEL_JARDIN = 26;
/** El jardín que bordea el camino de arriba, junto al pretil. */
const jardin = Array.from({ length: MATAS_DEL_JARDIN }, (_, i): Objeto => {
  const azar = crearAzar(1, 'jardin-del-humilladero', String(i));
  const parte = (i + azar() * 0.7) / MATAS_DEL_JARDIN;
  return {
    id: `humilladero-mata-${i + 1}`,
    modelo: 'mata',
    en: aCoordenada({ x: 101 + parte * 25, z: -224.4 + parte * 5.9 + azar() * 0.9 }),
    giro: azar() * 360,
  };
});

const enElMapa = ([id, { pie }]: readonly [string, Puesto]) => ({
  id,
  modelo: id,
  en: aCoordenada(pie),
  giro: COMO_EL_MAPA,
});

export const objetosDelHumilladero: readonly Objeto[] = [
  ...Object.entries(pedazos).map((uno) => ({ ...enElMapa(uno), enPuente: true })),
  ...Object.entries(barandas).map(enElMapa),
  ...orillas,
  ...jardin,
];
