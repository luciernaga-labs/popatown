import type { PuntaDeRevestimiento, Revestimiento } from '@popatown/core';
import {
  ALA,
  ANCHO_DE_LA_CUSTODIA,
  ANCHO_DEL_HUMILLADERO,
  ARCO_DE_LA_CUSTODIA,
  ARCOS,
  type Arco,
  CUSTODIA,
  coordenada,
  type Eje,
  ESCALERA_ORIENTAL,
  formaDe,
  GRUESO_DE_LA_CUSTODIA,
  GRUESO_DEL_HUMILLADERO,
  HUMILLADERO,
  medirEje,
} from './humilladero.ts';

// Los muros de ladrillo del Humilladero y de la Custodia, y los que llegan a ellos. En las fotos propias del
// proyecto (diciembre de 2026) el ladrillo es crema tirando a gris, muy disparejo y más rojo abajo; cada arco lleva una
// rosca ancha de ladrillos parados; entre arcos sube una pilastra más clara, y la baranda termina en lomo.

const DIBUJO = 'ladrillo-viejo';
const LADRILLO = 0xc3b7a5;
const ROJIZO = 0xab9080;
const ROSCA = 0xcdc2b1;
const PILASTRA = 0xcec4b4;
const BOVEDA = 0xa0988e;
const LOMO = 0x9a8b7f;
const CORNISA = 0xa69c8f;

const ALTO_DE_BARANDA = 0.86;
const ALTO_DE_ZOCALO = 0.8;
/** Metros que los muros siguen bajo tierra. */
const BAJO_TIERRA = 1.6;
/** Metros bajo el piso: ahí empieza la cornisa y terminan las pilastras. */
const BAJO_LA_CORNISA = 0.4;

interface Hechura {
  readonly id: string;
  readonly eje: Eje;
  /** Metros entre las barandas y de afuera a afuera. */
  readonly ancho: number;
  readonly grueso: number;
}

type Rango = readonly [desde: number, hasta: number];
type Altura = (s: number) => number;

/** Pone puntas y muros a lo largo de un eje: `s` son metros desde su comienzo y `lado`, metros al oriente. */
function tallerDe(eje: Eje, id: string) {
  const { en, quiebres, largo } = medirEje(eje);
  const revestimientos: Revestimiento[] = [];
  const punta = (
    s: number,
    lado: number,
    altura: number,
    enDibujo: PuntaDeRevestimiento['enDibujo'],
  ): PuntaDeRevestimiento => {
    const { x, z } = en(s, lado);
    return { en: coordenada([x, z]), altura, enDibujo };
  };
  /** Las filas van hacia el norte y se ven desde el oriente. Con `alReves`, desde el occidente. */
  const tender = (
    filas: readonly (readonly PuntaDeRevestimiento[])[],
    color: number,
    alReves = false,
  ) => {
    revestimientos.push({
      id: `${id}-${revestimientos.length + 1}`,
      filas: alReves ? filas.map((fila) => fila.toReversed()) : filas,
      color,
      dibujo: DIBUJO,
    });
  };
  const paradas = ([desde, hasta]: Rango) => [
    desde,
    ...quiebres.filter((s) => s > desde + 0.01 && s < hasta - 0.01),
    hasta,
  ];
  /**
   * Una banda a lo largo. `perfil` va de abajo hacia arriba: a cuántos metros del eje y a qué altura. Las hiladas la
   * siguen, o van a nivel aunque el muro suba.
   */
  const banda = (
    rango: Rango,
    lado: 1 | -1,
    perfil: readonly (readonly [lejos: number, altura: Altura])[],
    color: number,
    aNivel = false,
  ) => {
    let alto = 0;
    const [s0] = rango;
    const filas = perfil.map(([lejos, altura], i) => {
      const antes = perfil[i - 1];
      alto += antes ? Math.hypot(lejos - antes[0], altura(s0) - antes[1](s0)) : 0;
      return paradas(rango).map((s) =>
        punta(s, lejos * lado, altura(s), [s, aNivel ? altura(s) : alto]),
      );
    });
    tender(filas, color, lado < 0);
  };
  /** Un saliente que abraza el muro por tres caras: una pilastra, su capitel, su zócalo. */
  const saliente = (
    [desde, hasta]: Rango,
    lado: 1 | -1,
    [muro, afuera]: Rango,
    alturas: readonly Altura[],
    color: number,
  ) => {
    const planta = [
      [desde, muro],
      [desde, afuera],
      [hasta, afuera],
      [hasta, muro],
    ] as const;
    const base = alturas[0]?.(desde) ?? 0;
    const filas = alturas.map((altura) =>
      planta.map(([s, lejos], i) =>
        punta(s, lejos * lado, altura(s), [s + lejos * (i < 2 ? -1 : 1), altura(s) - base]),
      ),
    );
    const [tapa] = filas.slice(-1);
    tender(filas, color, lado < 0);
    // La cara de arriba, que se ve desde el puente y desde las gradas.
    if (tapa?.[0] && tapa[1] && tapa[2] && tapa[3]) {
      tender(
        [
          [tapa[1], tapa[2]],
          [tapa[0], tapa[3]],
        ],
        color,
        lado < 0,
      );
    }
  };
  /** El lomo de ladrillos atravesados con que termina un muro. */
  const lomo = (rango: Rango, [oeste, este]: Rango, altura: Altura, sube: number) => {
    const partes = 4;
    const medio = (este - oeste) / 2;
    const filas = Array.from({ length: partes + 1 }, (_, i) => {
      const angulo = (i / partes) * Math.PI;
      return paradas(rango).map((s) =>
        punta(
          s,
          (oeste + este) / 2 + Math.cos(angulo) * medio,
          altura(s) + Math.sin(angulo) * sube,
          [(i / partes) * (medio * 2 + sube), s],
        ),
      );
    });
    tender(filas, LOMO);
  };
  return {
    revestimientos,
    punta,
    tender,
    banda,
    saliente,
    lomo,
    largo,
    piso: (s: number) => en(s).altura,
  };
}

type Taller = ReturnType<typeof tallerDe>;

/** Las dos barandas de un pedazo, con su cornisa. */
function barandas({ banda, lomo, piso }: Taller, rango: Rango, { ancho, grueso }: Hechura) {
  const [adentro, afuera] = [ancho / 2, grueso / 2];
  const sobre =
    (metros: number): Altura =>
    (s) =>
      piso(s) + metros;
  for (const lado of [1, -1] as const) {
    banda(
      rango,
      lado,
      [
        [afuera, sobre(-BAJO_LA_CORNISA)],
        [afuera + 0.13, sobre(-BAJO_LA_CORNISA + 0.08)],
        [afuera + 0.13, sobre(-0.2)],
        [afuera, sobre(-0.14)],
      ],
      CORNISA,
    );
    // La cara de adentro mira hacia el otro lado.
    const [cerca, lejos] = lado > 0 ? [adentro, afuera] : [-afuera, -adentro];
    banda(
      rango,
      lado > 0 ? -1 : 1,
      [
        [-adentro, sobre(-0.05)],
        [-adentro, sobre(ALTO_DE_BARANDA)],
      ],
      LADRILLO,
    );
    lomo(rango, [cerca - 0.05, lejos + 0.05], sobre(ALTO_DE_BARANDA), 0.17);
  }
}

/** Un pedazo de muro sin arco, con su zócalo. */
function macizo({ banda, piso }: Taller, rango: Rango, { grueso }: Hechura, suelo: number) {
  if (rango[1] - rango[0] < 0.01) return;
  const afuera = grueso / 2;
  for (const lado of [1, -1] as const) {
    const zocalo: Altura = (s) => Math.min(suelo + ALTO_DE_ZOCALO, piso(s) - BAJO_LA_CORNISA - 0.1);
    banda(
      rango,
      lado,
      [
        [afuera, zocalo],
        [afuera, (s) => piso(s) + ALTO_DE_BARANDA],
      ],
      LADRILLO,
      true,
    );
    banda(
      rango,
      lado,
      [
        [afuera + 0.07, () => suelo - BAJO_TIERRA],
        [afuera + 0.07, zocalo],
        [afuera, zocalo],
      ],
      ROJIZO,
    );
  }
}

function arco(taller: Taller, cual: Arco, { eje, grueso }: Hechura) {
  const { punta, tender, piso } = taller;
  const { centro, medio, sube, arranque, suelo, rosca } = formaDe(eje, cual);
  const partes = cual.luz > 9 ? 20 : 14;
  const angulos = Array.from({ length: partes + 1 }, (_, i) => Math.PI * (1 - i / partes));
  const enCurva = (angulo: number, crece: number) =>
    [
      centro + Math.cos(angulo) * (medio + crece),
      arranque + Math.sin(angulo) * (sube + crece),
    ] as const;
  /** Metros recorridos por el arco hasta cada parte. */
  const recorrido = (crece: number) => {
    let suma = 0;
    return angulos.map((angulo, i) => {
      const [s, y] = enCurva(angulo, crece);
      const [s0, y0] = enCurva(angulos[i - 1] ?? angulo, crece);
      suma += Math.hypot(s - s0, y - y0);
      return suma;
    });
  };
  const porLaMitad = recorrido(rosca / 2);
  const afuera = grueso / 2;
  for (const lado of [1, -1] as const) {
    const curva = (crece: number, sale: number, enDibujo: (i: number) => Rango) =>
      angulos.map((angulo, i) => {
        const [s, y] = enCurva(angulo, crece);
        return punta(s, (afuera + sale) * lado, y, enDibujo(i));
      });
    const alReves = lado < 0;
    tender(
      [
        angulos.map((angulo) => {
          const [s, y] = enCurva(angulo, 0);
          return punta(s, afuera * lado, y, [s, y]);
        }),
        angulos.map((angulo) => {
          const [s] = enCurva(angulo, 0);
          const y = piso(s) + ALTO_DE_BARANDA;
          return punta(s, afuera * lado, y, [s, y]);
        }),
      ],
      LADRILLO,
      alReves,
    );
    const suya = (crece: number) => (i: number) => [crece, porLaMitad[i] ?? 0] as const;
    tender(
      [
        curva(0, 0.05, suya(0)),
        curva(rosca, 0.05, suya(rosca)),
        curva(rosca, 0, suya(rosca + 0.05)),
      ],
      ROSCA,
      alReves,
    );
  }
  // La bóveda y las dos jambas, de un lado al otro. Se ven desde adentro.
  const metros = recorrido(0);
  const zocalo = Math.min(suelo + ALTO_DE_ZOCALO, arranque - 0.02);
  const perfil = [
    [centro - medio, zocalo, zocalo - arranque],
    ...angulos.map((angulo, i) => [...enCurva(angulo, 0), metros[i] ?? 0] as const),
    [centro + medio, zocalo, (metros.at(-1) ?? 0) + arranque - zocalo],
  ] as const;
  const fila = (lado: number) => perfil.map(([s, y, va]) => punta(s, lado, y, [lado, va]));
  tender([fila(-afuera - 0.05), fila(afuera + 0.05)], BOVEDA);
  const [oeste, este] = [-afuera - 0.07, afuera + 0.07];
  const jamba = (s: number, haciaElNorte: 1 | -1) => {
    const puntas = (lado: number) =>
      [
        [0.07, suelo - BAJO_TIERRA],
        [0.07, zocalo],
        [0, zocalo],
      ].map(([sale = 0, y = 0], i) =>
        punta(s + sale * haciaElNorte, lado, y, [lado, y + i * 0.02]),
      );
    tender([puntas(oeste), puntas(este)], ROJIZO, haciaElNorte < 0);
  };
  jamba(centro - medio, 1);
  jamba(centro + medio, -1);
}

const MEDIA_PILASTRA = 0.4;

function pilastra({ saliente, piso }: Taller, s: number, { grueso }: Hechura, suelo: number) {
  const muro = grueso / 2;
  const entre = (mas: number): Rango => [s - MEDIA_PILASTRA - mas, s + MEDIA_PILASTRA + mas];
  const cornisa: Altura = (en) => piso(en) - BAJO_LA_CORNISA;
  const capitel: Altura = (en) => cornisa(en) - 0.26;
  for (const lado of [1, -1] as const) {
    saliente(entre(0), lado, [muro, muro + 0.13], [() => suelo + 0.7, capitel], PILASTRA);
    saliente(entre(0.09), lado, [muro, muro + 0.23], [capitel, cornisa], CORNISA);
    saliente(
      entre(0.07),
      lado,
      [muro, muro + 0.2],
      [() => suelo - BAJO_TIERRA, () => suelo + ALTO_DE_ZOCALO + 0.05],
      ROJIZO,
    );
    saliente(
      entre(0),
      lado,
      [muro, muro + 0.05],
      [(en) => piso(en) - 0.15, (en) => piso(en) + ALTO_DE_BARANDA],
      LADRILLO,
    );
  }
}

/** Un puente completo: arcos, pilas, pilastras entre arcos y barandas. */
function puenteDeLadrillo(
  hechura: Hechura,
  arcos: readonly Arco[],
  { pilastras }: { readonly pilastras: boolean },
): Revestimiento[] {
  const taller = tallerDe(hechura.eje, hechura.id);
  const { enZ } = medirEje(hechura.eje);
  let desde = 0;
  for (const [i, cual] of arcos.entries()) {
    const { centro, medio, suelo } = formaDe(hechura.eje, cual);
    macizo(taller, [desde, centro - medio], hechura, suelo);
    arco(taller, cual, hechura);
    desde = centro + medio;
    if (pilastras && i < arcos.length - 1) pilastra(taller, enZ(cual.hasta), hechura, suelo);
  }
  // Las puntas de las barandas, donde se entra.
  const { punta, tender, piso, largo } = taller;
  const [adentro, afuera] = [hechura.ancho / 2 - 0.05, hechura.grueso / 2 + 0.05];
  for (const [s, haciaElNorte] of [
    [0, false],
    [largo, true],
  ] as const) {
    for (const [oeste, este] of [
      [-afuera, -adentro],
      [adentro, afuera],
    ] as const) {
      const fila = (y: number) => [este, oeste].map((lado) => punta(s, lado, y, [lado, y]));
      const cima = piso(s) + ALTO_DE_BARANDA + 0.15;
      tender([fila(piso(s) - BAJO_LA_CORNISA), fila(cima)], LADRILLO, !haciaElNorte);
    }
  }
  const ultimo = arcos.at(-1);
  const suelo = ultimo ? formaDe(hechura.eje, ultimo).suelo : 0;
  macizo(taller, [desde, taller.largo], hechura, suelo);
  barandas(taller, [0, taller.largo], hechura);
  return taller.revestimientos;
}

/** Un muro de ladrillo con lomo. El eje lleva la altura de su borde, y `hasta` es a dónde llega por debajo. */
function muroDeLadrillo(
  id: string,
  eje: Eje,
  { grueso, hasta, lomo = 0.16 }: { grueso: number; hasta: number; lomo?: number },
): Revestimiento[] {
  const taller = tallerDe(eje, id);
  const { banda, punta, tender, piso, largo } = taller;
  const medio = grueso / 2;
  const todo: Rango = [0, largo];
  for (const lado of [1, -1] as const) {
    banda(
      todo,
      lado,
      [
        [medio, () => hasta],
        [medio, piso],
      ],
      LADRILLO,
      true,
    );
  }
  taller.lomo(todo, [-medio - 0.05, medio + 0.05], piso, lomo);
  for (const [s, alReves] of [
    [0, true],
    [largo, false],
  ] as const) {
    const fila = (y: number) => [medio, -medio].map((lado) => punta(s, lado, y, [lado, y]));
    tender([fila(hasta), fila(piso(s) + lomo * 0.7)], LADRILLO, alReves);
  }
  return taller.revestimientos;
}

/** La baranda de la escalera del oriente, por el lado que da al prado, y el muro que la une con el puente. */
const barandaDelOriente = (() => {
  const { desde, hasta, ancho, alturas } = ESCALERA_ORIENTAL;
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  const u = [(hasta[0] - desde[0]) / largo, (hasta[1] - desde[1]) / largo] as const;
  const lejos = ancho / 2 + 0.17;
  const en = (avance: number, altura: number) =>
    [
      desde[0] + u[0] * avance + u[1] * lejos,
      desde[1] + u[1] * avance - u[0] * lejos,
      altura + 0.82,
    ] as const;
  const arriba = en(-0.3, alturas[0]);
  const puente = medirEje(HUMILLADERO);
  const cara = puente.en(puente.enZ(arriba[1]), GRUESO_DEL_HUMILLADERO / 2 - 0.1);
  return muroDeLadrillo(
    'baranda-del-oriente',
    [
      [cara.x, cara.z, arriba[2]],
      arriba,
      en(0.2, alturas[0]),
      en(largo, alturas[1]),
      en(largo + 0.4, alturas[1]),
    ],
    { grueso: 0.42, hasta: alturas[1] - 0.8 },
  );
})();

/** La trasera de las casas del oriente, sin revocar. Solo se ve una esquina en la foto: el resto es estimado. */
const culata = (() => {
  const [NORTE, ESQUINA, SUR] = [
    [201.4, -248.7],
    [183.5, -255.1],
    // Hasta el fondo de la casita blanca.
    [172.7, -224.9],
  ] as const;
  const [ABAJO, ARRIBA] = [-5.9, 0.2];
  return (
    [
      [ESQUINA, SUR],
      [NORTE, ESQUINA],
    ] as const
  ).map(([[x0, z0], [x1, z1]], i): Revestimiento => {
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const [ux, uz] = [(x1 - x0) / largo, (z1 - z0) / largo];
    const fila = (altura: number) =>
      [-0.15, largo + 0.15].map(
        (s): PuntaDeRevestimiento => ({
          en: coordenada([x0 + ux * s - uz * 0.15, z0 + uz * s + ux * 0.15]),
          altura,
          enDibujo: [s, altura - ABAJO],
        }),
      );
    return {
      id: `culata-del-oriente-${i + 1}`,
      filas: [fila(ABAJO), fila(ARRIBA)],
      color: 0xb59482,
      dibujo: 'ladrillo-a-la-vista',
    };
  });
})();

export const revestimientosDelHumilladero: readonly Revestimiento[] = [
  ...puenteDeLadrillo(
    {
      id: 'ladrillo-del-humilladero',
      eje: HUMILLADERO,
      ancho: ANCHO_DEL_HUMILLADERO,
      grueso: GRUESO_DEL_HUMILLADERO,
    },
    ARCOS,
    { pilastras: true },
  ),
  ...puenteDeLadrillo(
    {
      id: 'ladrillo-de-la-custodia',
      eje: CUSTODIA,
      ancho: ANCHO_DE_LA_CUSTODIA,
      grueso: GRUESO_DE_LA_CUSTODIA,
    },
    [ARCO_DE_LA_CUSTODIA],
    { pilastras: false },
  ),
  ...muroDeLadrillo('ladrillo-del-ala', ALA, { grueso: 0.5, hasta: -6.6 }),
  ...barandaDelOriente,
  ...culata,
];
