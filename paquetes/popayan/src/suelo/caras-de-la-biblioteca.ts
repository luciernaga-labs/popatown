import type { PuntaDeRevestimiento, Revestimiento } from '@popatown/core';
import { coordenada, DE_PIEDRA, type Metros } from './humilladero.ts';
import {
  ANCHO_DEL_BORDILLO,
  ANTES_DE_LA_ESQUINA,
  alPieDeLaBiblioteca,
  alPieDeLaLosa,
  alPieDelMuro,
  alturaDeLaLosa,
  BASE_DE_LA_REJA,
  BASE_DEL_PATIO,
  BORDE_DE_LA_BIBLIOTECA,
  BORDE_DE_LA_LOSA,
  CIMA,
  CONCRETO,
  contrahuellasAtravesadas,
  EJE_DE_LA_BASE,
  ENTRADA,
  enLasAtravesadas,
  FIN_DEL_MURO,
  FRANJA,
  GRADAS_DE_LA_PUERTA,
  gradasLargas,
  HUELLA,
  JARDIN_DE_LAS_PALMAS,
  LARGO_DE_LAS_ATRAVESADAS,
  linea,
  PIEDRA,
  type Plano,
} from './plaza-de-la-biblioteca.ts';

// Lo que va parado en la plaza de la biblioteca: contrahuellas, bordillos y pies de muro. El piso solo levanta sus
// costados desde el terreno, y aquí casi todo queda más abajo.

type Altura = number | Plano;
interface Cara {
  readonly id: string;
  /** Quien la mira la ve correr de `desde`, a su izquierda, a `hasta`. */
  readonly desde: Metros;
  readonly hasta: Metros;
  readonly abajo: Altura;
  readonly arriba: Altura;
  readonly color: number;
  readonly dibujo: 'losa' | 'mamposteria';
}
/** Metros que sale de su piso: donde el piso ya trae costado, no titila contra él. */
const AFUERA = 0.005;
/** Metros que un pie de muro se mete tras el costado que arranca en el terreno: a ras queda una raya clara. */
const SOBRE_EL_TERRENO = 0.04;
const enAltura = (altura: Altura, en: Metros) => (typeof altura === 'number' ? altura : altura(en));
const cara = ({ id, desde, hasta, abajo, arriba, color, dibujo }: Cara): Revestimiento => {
  const { en, largo } = linea(desde, hasta);
  const fila = (altura: Altura) =>
    [0, largo].map((avance): PuntaDeRevestimiento => {
      const suya = enAltura(altura, en(avance, 0));
      return {
        en: coordenada(en(avance, AFUERA)),
        altura: suya,
        enDibujo: [avance, suya - enAltura(abajo, en(avance, 0))],
      };
    });
  return { id: `plaza-biblioteca-${id}`, filas: [fila(abajo), fila(arriba)], color, dibujo };
};
const DE_CONCRETO = { color: CONCRETO[1], dibujo: 'losa' } as const;
const DE_BORDILLO = { color: PIEDRA, dibujo: 'losa' } as const;
const DE_MURO = { color: DE_PIEDRA.color, dibujo: 'mamposteria' } as const;

const { en: juntoALaLosa, largo: LARGO_DE_LA_LOSA } = BORDE_DE_LA_LOSA;
const { en: juntoALaBiblioteca } = BORDE_DE_LA_BIBLIOTECA;

const atravesadas = contrahuellasAtravesadas.flatMap(({ alNorte, arriba, abajo }, i) => [
  cara({
    id: `contrahuella-atravesada-${i + 1}`,
    desde: enLasAtravesadas(LARGO_DE_LAS_ATRAVESADAS, alNorte),
    hasta: enLasAtravesadas(0, alNorte),
    abajo,
    arriba,
    ...DE_CONCRETO,
  }),
  // La punta de esa grada, contra el jardín de la biblioteca, que queda más abajo.
  ...(i > 0
    ? [
        cara({
          id: `punta-atravesada-${i}`,
          desde: enLasAtravesadas(0, alNorte),
          hasta: enLasAtravesadas(0, alNorte - HUELLA),
          abajo: alPieDeLaBiblioteca,
          arriba,
          ...DE_CONCRETO,
        }),
      ]
    : []),
]);

const largas = [
  { cota: FRANJA, orilla: 0, muere: LARGO_DE_LA_LOSA },
  ...gradasLargas.map(({ cota, huella: [, orilla], muere: [, muere] }) => ({
    cota,
    orilla,
    muere,
  })),
].map(({ cota, orilla, muere }, i) =>
  cara({
    id: `contrahuella-larga-${i + 1}`,
    desde: juntoALaLosa(muere, -orilla),
    hasta: juntoALaLosa(orilla === 0 ? 0 : ANTES_DE_LA_ESQUINA, -orilla),
    abajo: alPieDeLaLosa,
    arriba: cota,
    ...DE_CONCRETO,
  }),
);

const { desde, hasta, fondo, sobre } = JARDIN_DE_LAS_PALMAS;
const [ORILLA, FIN] = [fondo + ANCHO_DEL_BORDILLO / 2, hasta + ANCHO_DEL_BORDILLO / 2];
const bordillo = (
  [
    [juntoALaBiblioteca(desde, ORILLA), juntoALaBiblioteca(FIN, ORILLA)],
    [juntoALaBiblioteca(FIN, ORILLA), juntoALaBiblioteca(FIN, 0)],
  ] as const
).map(([izquierda, derecha], i) =>
  cara({
    id: `cara-del-bordillo-${i + 1}`,
    desde: izquierda,
    hasta: derecha,
    abajo: alPieDeLaBiblioteca,
    arriba: (en) => alPieDeLaBiblioteca(en) + sobre,
    ...DE_BORDILLO,
  }),
);

/** El pie del costado norte de la biblioteca, con la base de la reja que sobresale. */
const SALE = BASE_DE_LA_REJA.ancho / 2;
const pieDeLaBiblioteca = (
  [
    [juntoALaBiblioteca(0, 0), juntoALaBiblioteca(BASE_DE_LA_REJA.desde, 0)],
    [juntoALaBiblioteca(BASE_DE_LA_REJA.desde, 0), juntoALaBiblioteca(BASE_DE_LA_REJA.desde, SALE)],
    [juntoALaBiblioteca(BASE_DE_LA_REJA.desde, SALE), juntoALaBiblioteca(hasta, SALE)],
    [juntoALaBiblioteca(hasta, SALE), juntoALaBiblioteca(hasta, 0)],
    [juntoALaBiblioteca(hasta, 0), juntoALaBiblioteca(23.3, 0)],
  ] as const
).map(([izquierda, derecha], i) =>
  cara({
    id: `pie-de-la-biblioteca-${i + 1}`,
    desde: izquierda,
    hasta: derecha,
    abajo: alPieDeLaBiblioteca,
    arriba: SOBRE_EL_TERRENO,
    ...DE_MURO,
  }),
);

/** Solo las que quedan más abajo que el terreno: las demás ya traen su costado. */
const puerta = GRADAS_DE_LA_PUERTA.filter(({ cota }) => cota <= 0).flatMap(({ cota, fondo }, i) =>
  (
    [
      [juntoALaBiblioteca(ENTRADA.desde, 0), juntoALaBiblioteca(ENTRADA.desde, fondo)],
      [juntoALaBiblioteca(ENTRADA.desde, fondo), juntoALaBiblioteca(ENTRADA.hasta, fondo)],
      [juntoALaBiblioteca(ENTRADA.hasta, fondo), juntoALaBiblioteca(ENTRADA.hasta, 0)],
    ] as const
  ).map(([izquierda, derecha], lado) =>
    cara({
      id: `cara-de-la-puerta-${i + 1}-${lado + 1}`,
      desde: izquierda,
      hasta: derecha,
      abajo: alPieDeLaBiblioteca,
      arriba: cota,
      ...DE_BORDILLO,
    }),
  ),
);

const pieDelMuro = (() => {
  const { en, largo } = linea(FIN_DEL_MURO, [CIMA.occidente, CIMA.z]);
  return cara({
    id: 'pie-del-muro-alto',
    desde: en(0, 0.25),
    hasta: en(largo, 0.25),
    abajo: alPieDelMuro,
    arriba: SOBRE_EL_TERRENO,
    ...DE_MURO,
  });
})();

const baseDelPatio = EJE_DE_LA_BASE.slice(1).map((lejos, i) => {
  const { en, largo } = linea(EJE_DE_LA_BASE[i] ?? lejos, lejos);
  return cara({
    id: `cara-de-la-base-${i + 1}`,
    desde: en(largo + 0.1, -BASE_DEL_PATIO.afuera),
    hasta: en(0, -BASE_DEL_PATIO.afuera),
    abajo: alturaDeLaLosa,
    arriba: BASE_DEL_PATIO.alto,
    ...DE_MURO,
  });
});

export const revestimientosDeLaBiblioteca: readonly Revestimiento[] = [
  ...atravesadas,
  ...largas,
  ...bordillo,
  ...pieDeLaBiblioteca,
  ...puerta,
  pieDelMuro,
  ...baseDelPatio,
];
